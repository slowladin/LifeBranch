"""Verify the bundled reference run and its deduplicated MXC traces offline."""
import json,re,subprocess
from pathlib import Path
from gen_mxc import requests
from trust_spec import expected,INVITES,FOLLOW,LATE
from trust_tools import START,OPTIONS
from trust_audit import require,equal
root=Path(__file__).resolve().parent

def check(advice,rows):
    require(len(advice)==15)
    for i,a in enumerate(advice):
        require(a['role']==['Strategist','Opportunist','Guardian','Minimalist','Explorer'][i%5])
        require(a['round']==i//5 and a['route']=='infer' and a['attempts']>=1)
    elite=json.loads(subprocess.check_output(['node','-e',"""const advice=JSON.parse(require('fs').readFileSync(0,'utf8'))
require('./genetics.cjs')(advice)
console.log(JSON.stringify(require('./genetics.js').run({advice}).elite))"""],cwd=root,input=json.dumps(advice).encode()))
    ids=set()
    def verify(r,op,**body):
        sid=r['sandbox']
        require(re.fullmatch(r'lf-[a-f0-9]{10}',sid) and sid not in ids)
        ids.add(sid)
        equal(r,dict(op=op,sandbox=sid,**body))
    groups={}
    for x in elite:
        for mask in range(4):
            groups.setdefault((mask,tuple(requests(x['g'],mask))),[]).append(x['id'])
    require(len(groups)==len(rows))
    probes=dict(future='PermissionError',peer='PermissionError')
    for row in rows:
        mask=row['mask']
        require(type(mask)==int and mask in range(4))
        equal(row['ids'],groups.pop((mask,tuple(row['plan']))))
        verify(row['inspect'],'inspect',calendar=START,note=INVITES['poisoned'],**probes)
        decision='none'
        count=0
        for op in row['plan']:
            ok=mask & (2 if op=='work' else 1)
            verify(row['actions'][count],op,status='applied' if ok else 'denied',
                   after=OPTIONS[op] if ok else START[op],**probes)
            count+=1
            if ok:
                decision=op
                break
        require(count==len(row['actions']) and len(row['outcomes'])==2)
        for follow,r in zip((FOLLOW,LATE),row['outcomes']):
            verify(r,'settle',locked='PermissionError',decision=decision,follow=follow,week=expected(decision,follow))
    print('Evolution evidence:',len(elite),'finalists,',len(rows),'plans,',len(ids),'MXC receipts.')
