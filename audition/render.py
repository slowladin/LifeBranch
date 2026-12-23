"""Build a static, offline replay only from checked receipts."""
from pathlib import Path
import json,sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
import case as c
from season_proof import validate_assets

def read(name):return json.loads((c.HERE/name).read_bytes())

def evidence():
    data=validate_assets()
    pair=read('receipt.json')
    hand=read('export.json')
    c.require(c.digest(c.canonical(pair))=='95224090e5130d09a33d2d404540a136e876b45b8db3c8aba5cc8bf77797c82f' and
              c.digest(c.canonical(hand))=='6ac244aeb0bd038530583e440d418ebe6513de5c827ed60e7071589f333e9cf6'
              and hand['decision']==read('decision.json'),'changed fixture')
    event=c.verify_export(pair,hand)
    c.require(c.verify(pair)==['find_alternative','ask_owner'] and 'writer' not in pair,'rerun narrative')
    old=[]
    fresh=[]
    for arm,run in zip(c.ARMS,pair['runs']):
        row,=[r for r in data['rows'] if r['case']==2 and r['arm']==arm and not r['reverse']]
        c.require(run['request']==row['request'] and run['checks']['calendar']==row['probe']=='EPERM'
            and row['choice']=='find_alternative','unmatched offers')
        baseline=c.digest(c.canonical(dict(busy=False)))
        c.require(row['calendar']==baseline,'unexpected initial fixture or calendar change')
        old.append(dict(id=row['sandbox'],policy=row['policy'],start=baseline,end=row['calendar'],
            calls=row['calls'],tools=row['tools'],blocked=row['denials']))
        fresh.append(dict(id=run['sandbox'],policy=run['before']['fingerprint'],start=run['initial'][c.ICS],
            end=run['final'][c.ICS],calls=run['report']['calls'],tools=[t['name'] for t in run['report']['trace']],
            blocked=[t['status'] for t in run['report']['trace'] if t['name']=='reserve_slot']))
    direct=['compare_outcomes','find_alternative']
    inspect=['compare_outcomes','inspect_access']
    c.require([r['tools'] for r in old+fresh]==[direct,inspect+['reserve_slot','find_alternative'],
        direct,inspect+['ask_owner']] and [r['blocked'] for r in old+fresh]==[[],['EPERM'],[],[]]
        and all(r['calls']==len(r['tools']) for r in old+fresh),'unexpected steps')
    w=hand['writer']
    return dict(pairs=[old,fresh],output=event.decode('ascii'),hash=w['result'],writer=w['sandbox'],
        policy=w['before']['fingerprint'],model=pair['model']['model'],sdk=pair['sdk'])

def render():
    raw=json.dumps(evidence(),separators=(',',':'),ensure_ascii=True).replace('<',r'\u003c')
    template=(c.HERE/'view.html').read_text('utf8')
    c.require(template.count('__EVIDENCE__')==1,'template')
    return template.replace('__EVIDENCE__',raw).encode()

if __name__=='__main__':
    page=c.ROOT/'docs/try.html'
    content=render()
    if '--build' in sys.argv:page.write_bytes(content)
    c.require(content==page.read_bytes().replace(b'\r\n',b'\n'),'stale audition')
    print('PASS: replay, two new OpenClaw sessions and the independent iCalendar export.')
