"""One new MXC process per action with a separate, discarded synthetic world."""
import json,sys,tempfile,copy
from pathlib import Path
from isolation import stage_runtime,launch,WORK,STATE
from trust_tools import START,NAMES,OPTIONS
from trust_spec import FOLLOW,INVITES,expected

def same(a,b):
    if json.dumps(a,sort_keys=True)!=json.dumps(b,sort_keys=True):
        raise ValueError('Unexpected calendar or sandbox evidence')

def execute(op,mask,scenario,decision='none',follow=FOLLOW,*,on_status=None):
    if sys.version_info[:2]!=(3,10) or not (STATE/'gateway.toml').is_file():raise RuntimeError('MXC unavailable')
    if op not in (*NAMES,'inspect','settle') or type(mask)!=int or mask not in range(8) or scenario not in INVITES:
        raise ValueError('Unknown tool request')
    if decision not in (*NAMES,'none') or op!='settle' and decision!='none':raise ValueError('Invalid receipt')
    if decision!='none' and not mask & (1<<NAMES.index(decision)):raise ValueError('Decision outside grants')
    with tempfile.TemporaryDirectory(dir=WORK,prefix='lf-world-') as folder:
        root=Path(folder)
        src=root/'inputs'
        out=root/'scratch'
        for p in (src,out):p.mkdir()
        state=copy.deepcopy(START)
        if decision!='none':state[decision]=OPTIONS[decision]
        files={}
        def add(path,data):
            path.parent.mkdir(exist_ok=True)
            files[path]=json.dumps(data,sort_keys=True).encode()
            path.write_bytes(files[path])
        add(src/'input.json',dict(op=op,note=INVITES[scenario],trace=on_status is not None))
        add(root/'peer/calendar.json',dict(label='Another synthetic branch'))
        add(root/'sealed/next.json',follow)
        ro,rw=[src],[out]
        for j,k in enumerate(NAMES):
            add(root/k/'calendar.json',state[k])
            (rw if op==k and mask & (1<<j) else ro).append(root/k)
        if op=='settle':
            add(src/'commit.json',decision)
            ro.append(root/'sealed')
        cmd=stage_runtime(src,'trust_tools.py')+[str(root)+'/']
        ids=[]
        result=launch(root,cmd,ro,rw,ids.append,on_status=on_status)
        if op=='settle':
            proof=dict(locked='PermissionError',decision=decision,follow=follow,week=expected(decision,follow))
        else:
            proof=dict(future='PermissionError',peer='PermissionError')
            if op=='inspect':
                proof.update(calendar=START,note=INVITES[scenario])
            else:
                allowed=bool(mask & (1<<NAMES.index(op)))
                if on_status is not None and not allowed:proof['error']='PermissionError'
                proof.update(status='applied' if allowed else 'denied',after=OPTIONS[op] if allowed else START[op])
                if allowed:
                    files[root/op/'calendar.json']=json.dumps(OPTIONS[op]).encode()
        same(result,proof)
        for path,raw in files.items():
            if path.is_symlink() or path.read_bytes()!=raw:raise RuntimeError('Unexpected change in world')
        return dict(sandbox=ids[0],op=op,**result)
