"""Only packaged, verified snapshot IDs can be followed. Never read a genome from a request."""
from pathlib import Path
import json
from personal_core import check
from lineage_engine import validate
from personal_frontier import Period,vector,frontier,validate as validate_priorities
from personal_replay import prepare,starting_ledger
from hashlib import sha256

def checked_script():
    from lineage_manifest import SHA256
    raw=Path(__file__).with_name('lineage-data.js').read_bytes().replace(b'\r\n',b'\n')
    check(sha256(raw).hexdigest()==SHA256,'Recorded cohort changed. Rebuild the verified catalog.')
    return raw

def catalog():
    cohort=json.loads(checked_script().decode('ascii').removeprefix('const lineageData='))
    return {a['id']:validate(a['genome']) for pop in cohort['generations'] for a in pop}

def lookup(key):
    check(type(key)==str and len(key)==4,'Select an agent from the recorded cohort.')
    bank=catalog()
    check(key in bank,'Unknown recorded agent.')
    return bank[key]

def rank_cohort(life,value):
    events,fixed=prepare(value)
    check(life.p and value['mode']=='priorities')
    settings=validate_priorities(value['priorities'],life.p)
    unknown=any(value['rows'][i]['fee'] is None for i,_,_ in events)
    if unknown and ('net' in (settings['first'],settings['second']) or settings['income'] is not None):
        return dict(rows=[],reason='missing')
    period=Period(life.p,starting_ledger(life,value),value['start'],value['end'],events,fixed,settings)
    rows=[]
    for name,g in catalog().items():
        if not name.startswith('G5-'):continue
        totals,misses=period.evaluate(g['weights'])
        rows.append(dict(id=name,totals=totals,misses=misses,point=vector(totals,settings)))
    boundary={p for p,_ in frontier((r['point'],r) for r in rows if not r['misses'])}
    for r in rows:r.update(front=not r['misses'] and r['point'] in boundary)
    rows.sort(key=lambda r:(r['front'],not r['misses'],r['point']),reverse=True)
    return dict(rows=rows,reason=None if boundary else 'limits')
