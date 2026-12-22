"""Audit sensitivity to enum presentation with the same three pre-recorded histories."""
from pathlib import Path
import sys,json
sys.path.insert(0,str(Path(__file__).resolve().parent))
from transfer_study import validate,agent,reflection,require
from personal_booking import validate_reflection

def study(report,fetch):
    validate(report)
    ids={z['receipt']['sandbox'] for z in report['runs'].values()}
    results={}
    for i,arm in enumerate('ABC'):
        parent=report['runs']['parent'+arm]
        p=reflection(parent['receipt'],parent['input'])
        order=['original','reverse']
        for field in (order if i%2==0 else order[::-1]):
            r=fetch(arm+field,dict(p,reverse=field=='reverse'))
            require(r['sandbox'] not in ids,'duplicate receipt')
            ids.add(r['sandbox'])
            results[arm+field]=validate_reflection(r,dict(p,reverse=field=='reverse') if 'reverse' in r else p)
    return results

if __name__=='__main__':
    source=json.loads(Path(__file__).with_name('transfer-study.json').read_bytes())
    path=Path(sys.argv[1])
    if path.exists():raise SystemExit('Choose a new report')
    rows={}
    def fetch(label,p):
        r=agent('reflect',p)['receipt']
        print(label,r['rule'],flush=True)
        rows[label]=r
        path.write_text(json.dumps(rows,indent=2),encoding='utf8')
        return r
    study(source,fetch)
