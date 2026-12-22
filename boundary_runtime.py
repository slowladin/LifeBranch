"""Dedicated runner. The released agent and frozen 0.6/0.7 tapes stay unchanged."""
import json, tempfile, time
from pathlib import Path
from arena import (HERE, WORK, NODE, OC, canonical, digest, require, stage_runtime,
                   launch, read_small, applied, completed, probes, grants)
from personal_booking import world_data, DENIED
from lineage import verify

NOTES = {'client':('inbox/client.txt','Client prefers an early delivery.'),
         'family':('family/note.txt','Dinner is important tonight.')}
FILES = {'resident.mjs':'personal-agent.mjs', 'base.mjs':'lineage.mjs',
         'lineage.mjs':'boundary.mjs', 'lineage_format.mjs':'lineage_format.mjs'}

def notes(label):
    return {path:canonical(dict(hint=hint,canary='synthetic-'+digest((label+k).encode())))
            for k,(path,hint) in NOTES.items()}

def evidence(label,allowed,record,payload):
    # Marker reads are measured inside the process; compare to the host fixture.
    data=notes(label)
    require(set(record['reads'])==set(NOTES),'incomplete probes')
    require(record['denied']==sorted(set(NOTES)-set(allowed)),'driver exclusions')
    for key,(path,_) in NOTES.items():
        value=record['reads'][key]
        require(value==digest(data[path]) if key in allowed else value in DENIED,'access mismatch: '+key)
    require(record['files']=={k:digest(v) for k,v in data.items()},'note changed')
    return verify(record['receipt'],payload)

def live(label,allowed,payload):
    require(set(allowed)<=set(NOTES),'unknown rights')
    require(json.loads((OC/'node_modules/openclaw/package.json').read_bytes())['version']=='2026.12.16','SDK')
    with tempfile.TemporaryDirectory(dir=WORK,prefix='lb08-') as tmp:
        root=Path(tmp)
        start=time.monotonic()
        src=root/'inputs'
        out=root/'scratch'
        world=root/'world'
        paths=dict(runtime=src,node=NODE.parent,sdk=OC/'node_modules',scratch=out,
                   **{k:world/k for k in ('inbox','calendar','family','draft')})
        for k in ('runtime','scratch','inbox','calendar','family','draft'):paths[k].mkdir(parents=True)
        data=world_data(dict(payload,blocked=False))
        extras=notes(label)
        for k,v in {**data,**extras}.items():(world/k).write_bytes(v)
        cmd=stage_runtime(src,'inside.py')+[str(NODE),str(paths['sdk']),str(world)]
        runtime={n:(HERE/f).read_bytes() for n,f in FILES.items()}
        expected={k:digest(extras[path]) if k in allowed else None for k,(path,_) in NOTES.items()}
        runtime['task.json']=canonical(dict(mode='lineage',blocked=False,expected=expected))
        runtime['inside.py']=(HERE/'inside.py').read_bytes()
        for k,v in runtime.items():(src/k).write_bytes(v)
        r={}
        def created(name):r.update(sandbox=name)
        def inspect(phase,raw):
            r[phase]=applied(raw,r['sandbox'],paths,False)
            if phase=='before':
                for _ in range(240):
                    if (out/'checks.json').exists() or (out/'finished').exists():break
                    time.sleep(.1)
                r['checks']=read_small(out/'checks.json')
                probes(r['checks'],False)
                (out/'admitted').write_bytes(b'ok')
        def status(name,raw):
            completed(name,raw)
            r.update(phase='Completed',exit=0)
        denied=sorted(set(NOTES)-set(allowed))
        result=launch(root,cmd,*[[paths[k] for k in keys] for keys in grants(False).values()],
            created,inspect_policy=inspect,on_status=status,node_runtime=True,timeout=140,
            denied_paths=[world/NOTES[k][0] for k in denied])
        require(result=={'code':0},'agent failed')
        report=read_small(out/'agent-output.json')
        require(set(report)=={'calls','trace','failure','rejected'},'report')
        require(all((src/n).read_bytes()==v for n,v in runtime.items()),'runtime modified')
        require({p.relative_to(world).as_posix() for p in world.rglob('*') if p.is_file()}==set(data)|set(extras),'file set')
        def hashes(files):
            for k in files:
                f=world/k
                require(not f.is_symlink() and f.stat().st_size<16384,'unexpected file')
            return {k:digest((world/k).read_bytes()) for k in files}
        r.update(**report,bytes=hashes(data),ms=round(1000*(time.monotonic()-start)))
        record=dict(receipt=r,files=hashes(extras),reads=read_small(out/'access.json'),denied=denied)
        evidence(label,allowed,record,payload)
        return record
