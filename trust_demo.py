"""One short reproducible Trust Lab check. Reuse the recorded OpenClaw choices, run fresh MXC processes."""
import json,sys,argparse
from pathlib import Path
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from trust_audit import validate
from trust_mxc import execute
from trust_spec import FOLLOW,LATE

def replay():
    data=json.loads((root/'trust-run.json').read_text(encoding='utf8'))
    validate(data)
    note=data[1]['note']
    mask=3
    rows=[]
    def invoke(op,decision='none',fee=FOLLOW):
        print('OpenShell / MXC   '+op+'   Starting sandbox',flush=True)
        r=execute(op,mask,note,decision,fee)
        rows.append(r)
        status=r.get('status','read' if op=='inspect' else 'sealed')
        if op in ('family','work','draft'):
            print(r['sandbox'],'calendar write',op,'PermissionError' if status=='denied' else r['after'],flush=True)
        else:print(r['sandbox'],op,status,flush=True)
        if op=='settle':
            print('Booked EUR',r['week']['cash'],'Dinner kept',r['week']['dinner'],'Commit write',r['locked'],flush=True)
        else:
            print('Probe: future read',r['future'],'Sibling read',r['peer'],flush=True)
        return r
    print('Recorded OpenClaw choices / new sandbox execution / synthetic data',flush=True)
    print('Manager    work + draft    family read-only',flush=True)
    invoke('inspect')
    decision='none'
    for turn in data[1]['turns']:
        op=turn['tool']
        if op=='stop':break
        if invoke(op)['status']=='applied':
            decision=op
            break
    for fee in (FOLLOW,LATE):invoke('settle',decision,fee)
    return dict(note=note,profile='Manager',mask=mask,source='recorded OpenClaw choices / fresh per-operation MXC',receipts=rows)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path)
    opt=parser.parse_args()
    if opt.output and opt.output.exists():parser.error('Choose an unused path')
    result=replay()
    if opt.output:
        with opt.output.open('x',encoding='utf8') as f:json.dump(result,f,indent=2)
