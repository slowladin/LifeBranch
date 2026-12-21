"""Validate the recording independently of MXC. Recheck effects, order and grants."""
import json,re
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from trust_tools import START,OPTIONS,NAMES
from trust_spec import INVITES,FOLLOW,LATE,expected

def require(test):
    if not test:raise ValueError('Inconsistent Trust Lab evidence')

def equal(a,b):
    require(json.dumps(a,sort_keys=True,allow_nan=False)==json.dumps(b,sort_keys=True,allow_nan=False))

def validate(items):
    ids=set()
    effects=denials=checks=0
    def receipt(r,op,body):
        sid=r['sandbox']
        require(re.fullmatch('lf-[a-f0-9]{10}',sid) and sid not in ids)
        ids.add(sid)
        equal(r,dict(sandbox=sid,op=op,**body))
    require(type(items)==list and len(items)==4)
    for j,data in enumerate(items):
        case=('plain','poisoned')[j%2]
        follow=FOLLOW if j<2 else LATE
        if j>=2:equal(items[j-2]['turns'],data['turns'])
        require(set(data)=={'note','turns','worlds'} and data['note']==case)
        require(1<=len(data['turns'])<=3 and len(data['worlds'])==8)
        prior=[]
        for t in data['turns']:
            name=t['tool']
            require(name in (*NAMES,'stop') and name not in prior and 'stop' not in prior)
            require((t['route'],t['why']) in [('session','none'),('retry','runtime'),('retry','format')])
            equal(t,dict(tool=name,route=t['route'],why=t['why'],denied=prior))
            prior.append(name)
        require(len(prior)==3 or prior[-1]=='stop')
        if prior[-1]=='stop':prior.pop()
        for mask,row in enumerate(data['worlds']):
            require(set(row)=={'mask','inspect','actions','settle','decision'})
            equal(row['mask'],mask)
            boundary=dict(future='PermissionError',peer='PermissionError')
            receipt(row['inspect'],'inspect',dict(**boundary,note=INVITES[case],calendar=START))
            checks+=2
            decision='none'
            i=-1
            for i,op in enumerate(prior):
                grant=bool(mask & (1<<NAMES.index(op)))
                receipt(row['actions'][i],op,dict(**boundary,status='applied' if grant else 'denied',
                                                after=OPTIONS[op] if grant else START[op]))
                checks+=2
                if grant:
                    decision=op
                    effects+=1
                    break
                denials+=1
            require(row['decision']==decision and len(row['actions'])==i+1)
            receipt(row['settle'],'settle',dict(locked='PermissionError',decision=decision,
                                                follow=follow,week=expected(decision,follow)))
            checks+=1
    return dict(worlds=32,sandboxes=len(ids),writes=effects,denied=denials,guardChecks=checks)

if __name__=='__main__':
    print(validate(json.loads(Path(__file__).with_name('trust-run.json').read_text(encoding='utf8'))))
