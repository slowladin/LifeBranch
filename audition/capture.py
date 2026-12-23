"""Windows only. Run once in fresh OpenShell MXC sandboxes. Never edits the exhibit."""
from pathlib import Path
import tempfile, json, time, sys, shutil
sys.path.insert(0,str(Path(__file__).resolve().parent))
import case as c
from arena import WORK, OC, NODE, applied, completed, require, canonical, digest, grants, probes
from isolation import launch, stage_runtime
from gateway_runtime import snap, bounded
from local import local

def adapt(name, replacements):
    data=(c.ROOT/name).read_text('utf8')
    for old,new in replacements:
        require(data.count(old)==1,'adapter mismatch in '+name)
        data=data.replace(old,new)
    return data.encode()

def stage(src, world, req):
    cmd=stage_runtime(src,'inside.py')
    cmd += [str(NODE),str(OC/'node_modules'),str(world)]
    (src/'task.json').write_bytes(canonical(dict(mode='lineage',blocked=False)))
    (src/'resident.mjs').write_bytes(adapt('personal-agent.mjs',[
        ("writeHandle('calendar/booking.txt')","writeHandle('"+c.ICS+"')"),
        ('127.0.0.1:11434','127.0.0.1:19459')]))
    # Keep the 0.8 prompt, menu and model transport intact. Bind the cost to the actual fixture.
    (src/'lineage.mjs').write_bytes(adapt('lineage.mjs',[
        ('calendar/booking.txt',c.ICS),
        ("if(name==='reserve_slot'){", """if(name==='compare_outcomes'){
          const calendar=read('calendar/dinner.ics')
          const start=calendar.match(/^DTSTART:20261225T(\\d{2})0000\\r?$/m)
          const end=calendar.match(/^DTEND:20261225T(\\d{2})0000\\r?$/m)
          if(!start||!end||Number(start[1])!==18||Number(end[1])!==20)throw Error('wrong fixture')
          x.after.family=x.before.family-(Number(end[1])-Number(start[1]))
          fs.writeFileSync('examined.ics',calendar,{flag:'wx'})
        }
        if(name==='reserve_slot'){""")]))
    shutil.copyfile(c.ROOT/'lineage_format.mjs',src/'lineage_format.mjs')
    return cmd

def session(arm, payload):
    agent=arm in c.ARMS
    scopes=grants(False) if agent else c.WRITER
    with tempfile.TemporaryDirectory(dir=WORK,prefix='audition-') as name:
        root=Path(name)
        src=root/'runtime'
        out=root/'scratch'
        world=root/'world'
        src.mkdir()
        out.mkdir()
        paths=dict(runtime=src,scratch=out)
        r={}
        if agent:
            paths.update(node=NODE.parent,sdk=OC/'node_modules')
            data=c.files(payload)
            for k,v in data.items():
                target=world/k
                target.parent.mkdir(exist_ok=True,parents=True)
                target.write_bytes(v)
                if '/' in k:paths[target.parent.name]=target.parent
            cmd=stage(src,world,payload)
            r.update(arm=arm,request=digest(canonical(payload)),initial=snap(world,data))
        else:
            cmd=stage_runtime(src,'inside.py')
            shutil.copyfile(c.HERE/'writer.py',src/'inside.py')
            (src/'approved.json').write_bytes(canonical(payload))
            r.update(approval=payload,calls=0)
        runtime=snap(src)
        r['runtime']=digest(canonical(runtime))
        def created(name):r.update(sandbox=name)
        def status(name,raw):
            completed(name,raw)
            r.update(completed=True)
        def driver(config):
            require(config==dict(mxc=dict(command=cmd,cwd=str(out))),'driver drift')
            r['driver']=sorted(config['mxc'])
        def read(file):return bounded(out.resolve(strict=True),out/file)
        def inspect(phase,raw):
            if agent:
                r[phase]=applied(raw,r['sandbox'],paths,False)
            else:
                fs=dict(read_only=[str(src)],read_write=[str(out)],include_workdir=False)
                require(raw['scope']==raw['policy_source']=='sandbox' and raw['sandbox']==r['sandbox']
                        and raw['active_version']==raw['version']==1 and raw['status']=='effective'
                        and raw['policy']==dict(version=1,filesystem_policy=fs),'executor policy drift')
                r[phase]=dict(revision=str(raw['config_revision']),fingerprint=raw['hash'],effective=scopes)
            if phase=='before':
                if agent:
                    for _ in range(250):
                        if (out/'checks.json').exists() or (out/'finished').exists():break
                        time.sleep(.08)
                    r['checks']=json.loads(read('checks.json'))
                    probes(r['checks'],False)
                with (out/'admitted').open('xb') as f:f.write(b'ok')
        result=launch(root,cmd,*[[paths[k] for k in group] for group in
                      (scopes['read_only'],scopes['read_write'])],created,
                      inspect_policy=inspect,on_status=status,inspect_driver=driver,node_runtime=agent,timeout=140)
        require(result==dict(code=0) and runtime==snap(src),'worker failed')
        r['yaml']=digest((root/'review.yaml').read_bytes())
        if agent:
            r.update(final=snap(world,data),report=json.loads(read('agent-output.json')),
                     calendarRead=digest(read('examined.ics')))
            print(arm,c.examine(r,arm,payload),r['report'],flush=True)
        else:
            content=read('shift.ics')
            require(content==c.expected_file(payload),'wrong output')
            r.update(result=digest(content))
            print('export',r['result'],flush=True)
        c.boundary(r,scopes)
        return r

def run(target):
    require(not target.exists() and target.suffix=='.json','choose a fresh JSON result path')
    sdk=json.loads((OC/'node_modules/openclaw/package.json').read_bytes())['version']
    require(sdk=='2026.12.16','OpenClaw version')
    reqs=c.inputs()
    with local('qwen3:1.7b') as check:
        model=check()
        rows=[]
        for k in c.ARMS:
            rows.append(session(k,reqs[k]))
            require(check()==model,'model changed')
    bundle=dict(sdk=sdk,model=model,runs=rows)
    if c.examine(rows[1],'transfer',reqs['transfer'])=='find_alternative':
        bundle['writer']=session('writer',c.approve(rows[1],reqs['transfer']))
    print(c.verify(bundle))
    with target.open('x',encoding='utf8') as f:json.dump(bundle,f,indent=2)

def export(pair,decision,target):
    require(not target.exists() and target.suffix=='.json','choose a fresh JSON result path')
    bundle=json.loads(pair.read_bytes())
    ticket=json.loads(decision.read_bytes())
    record=dict(decision=ticket,writer=session('writer',c.select(bundle,ticket)))
    c.verify_export(bundle,record)
    with target.open('x',encoding='utf8') as f:json.dump(record,f,indent=2)

if __name__=='__main__':
    if len(sys.argv)==5 and sys.argv[1]=='--export':export(*map(Path,sys.argv[2:]))
    elif len(sys.argv)==2:run(Path(sys.argv[1]))
    else:raise SystemExit('capture.py PAIR.json | --export PAIR.json DECISION.json RESULT.json')
