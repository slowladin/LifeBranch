"""Fresh MXC session with a disposable calendar. No access to the profile DB, calendar or Telegram."""
import datetime, json, re, shutil, sys, tempfile, time
from pathlib import Path
from arena import (HERE,WORK,NODE,OC,canonical,digest,require,stage_runtime,launch,read_small,
                   applied,completed,probes,grants)

def validate_draft(mode,draft,blocked):
    require(type(draft)==dict,'draft type')
    if mode=='review':
        require(set(draft)=={'choice','reason'} and draft['choice'] in ('accept','pass','clarify')
                and draft['reason'] in ('limit','income','time','priorities','uncertain')
                and not (blocked and draft['choice']=='accept'),'invalid advice')
    elif mode=='offer':
        require(set(draft)=={'date','start','end','fee','kind','conflict'},'schema')
        require(type(draft['fee'])==int and abs(draft['fee'])<=1000000 and type(draft['conflict'])==bool
                and draft['kind'] in ('work','family','learning','rest'),'invalid fields')
        if draft['date']!='':datetime.date.fromisoformat(draft['date'])
        for key in ('start','end'):
            require(re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d|',draft[key]),'time')
    else:
        require(mode=='goals' and set(draft)=={'focus','family','learning','income','work'}
                and draft['focus'] in ('Family','Financial','Career','Wellbeing','Balanced'),'goals')
        for k in ('family','learning','income','work'):
            require(type(draft[k])==int and -1<=draft[k]<=(1000000 if k=='income' else 168),'range')

def verify(record,data,draft,mode,blocked,focus=None):
    require(record['before']==record['after'] and record['before']['effective']==grants(False),'grant drift')
    require(re.fullmatch(r'lf-[a-f0-9]{10}',record['sandbox']) and
            re.fullmatch(r'[a-f0-9]{64}',record['before']['fingerprint']) and
            re.fullmatch(r'[0-9]+',record['before']['revision']),'policy identity')
    require(type(record['rejected'])==int and 0<=record['rejected']<=8,'invalid rejection count')
    require(record['phase']=='Completed' and record['exit']==0 and record['failure'] is None,'state')
    probes(record['checks'],False)
    validate_draft(mode,draft,blocked)
    names=['read_goals','compare_paths','save_draft'] if mode=='review' else ['inspect_note','save_fields']
    if focus:
        require(mode=='review' and focus in ('income','family','learning','rest'),'unexpected review focus')
        names.insert(2,'goal_margin')
    trace=record['trace']
    require(type(record['calls'])==int and len(names)<=record['calls']<=8 and
            [e['name'] for e in trace]==names,'tools')
    last=0
    for e in trace:
        require(set(e)=={'turn','name'} and type(e['turn'])==int and last<e['turn']<=record['calls'],'turn')
        last=e['turn']
    require(record['bytes']=={k:digest(v) for k,v in data.items()},'resource mismatch')

def review(mode,payload):
    from runtime_paths import STATE
    require(sys.version_info[:2]==(3,10) and mode in ('review','offer','goals','action','commit','reflect','lineage'),'mode')
    require((STATE/'gateway.toml').is_file() and NODE.is_file(),'missing local kit')
    require(json.loads((OC/'node_modules/openclaw/package.json').read_bytes())['version']=='2026.12.16','OpenClaw version')
    with tempfile.TemporaryDirectory(dir=WORK,prefix='lf-private-') as tmp:
        return execute(Path(tmp),mode,payload)

def execute(root,mode,payload):
    start=time.monotonic()
    src=root/'inputs';out=root/'scratch';world=root/'world'
    paths=dict(runtime=src,node=NODE.parent,sdk=OC/'node_modules',scratch=out,
               **{k:world/k for k in ('inbox','calendar','family','draft')})
    for k in ('runtime','scratch','inbox','calendar','family','draft'):paths[k].mkdir(parents=True)
    blocked=bool(payload.get('blocked'))
    from personal_booking import prepare,verify_action,world_data,validate_reflection
    booking=mode in ('action','commit')
    commit=mode=='commit'
    require(not (commit and blocked),'protected slot')
    task=canonical(dict(mode=mode,blocked=blocked,focus=payload.get('focus'),today=payload.get('today',''),
                        **(prepare(payload) if booking else
                           {'reverse':payload.get('reverse') is True} if mode=='reflect' else {})))
    data=world_data(dict(payload,blocked=blocked))
    for k,v in data.items():(world/k).write_bytes(v)
    (src/'task.json').write_bytes(task)
    if getattr(sys,'frozen',False):
        shutil.copytree(HERE/'mxc-runtime',src,dirs_exist_ok=True)
        cmd=[str(src/'python.exe'),'-I','-S','-B',str(src/'inside.py')]
    else:cmd=stage_runtime(src,'inside.py')
    cmd+=[str(NODE),str(paths['sdk']),str(world)]
    shutil.copyfile(HERE/'personal-agent.mjs',src/'resident.mjs')
    shutil.copyfile(HERE/'booking.mjs',src/'booking.mjs')
    runtime={n:(src/n).read_bytes() for n in ('resident.mjs','booking.mjs','inside.py','task.json')}
    if mode=='lineage':
        for n in ('lineage.mjs','lineage_format.mjs'):
            runtime[n]=(HERE/n).read_bytes()
            (src/n).write_bytes(runtime[n])
    record={}
    def created(name):record.update(sandbox=name)
    def inspect(phase,raw):
        record[phase]=applied(raw,record['sandbox'],paths,commit)
        if phase=='before':
            for _ in range(240):
                if (out/'checks.json').exists() or (out/'finished').exists():break
                time.sleep(.1)
            checks=read_small(out/'checks.json')
            probes(checks,commit)
            record.update(checks=checks)
            (out/'admitted').write_bytes(b'ok')
    def status(name,raw):
        completed(name,raw)
        record.update(phase='Completed',exit=0)
    result=launch(root,cmd,*[[paths[k] for k in keys] for keys in grants(commit).values()],created,
                  inspect_policy=inspect,on_status=status,node_runtime=True,timeout=140)
    require(result=={'code':0},'agent failed')
    report=read_small(out/'agent-output.json')
    require(set(report)=={'calls','trace','failure','rejected'},'schema')
    require(all((src/n).read_bytes()==v for n,v in runtime.items()),'runtime modified')
    require({p.relative_to(world).as_posix() for p in world.rglob('*') if p.is_file()}==set(data),'unexpected file')
    hashes={}
    for k in data:
        file=world/k
        require(not file.is_symlink() and file.stat().st_size<16384,'unexpected output')
        hashes[k]=digest(file.read_bytes())
    if mode=='lineage':
        from lineage import verify
        record.update(**report,bytes=hashes,ms=round(1000*(time.monotonic()-start)))
        verify(record,payload)
        return record
    if mode=='reflect':
        record.update(**report,bytes=hashes,ms=round(1000*(time.monotonic()-start)),
                      rule=read_small(world/'draft/proposal.txt',512),reverse=payload.get('reverse') is True,taskDigest=digest(task))
        validate_reflection(record,payload)
        return dict(receipt=record)
    if booking:
        record.update(**report,bytes=hashes,ms=round(1000*(time.monotonic()-start)))
        return verify_action(record,data,payload,commit)
    if (world/'draft/proposal.txt').read_bytes()==b'empty':
        raise ValueError('No verified draft after '+str(report['calls'])+' turns, '+str(len(report['trace']))+' tools, '+str(report['rejected'])+' rejected calls.')
    draft=read_small(world/'draft/proposal.txt',2048)
    data['draft/proposal.txt']=json.dumps(draft,separators=(',',':'),ensure_ascii=False).encode()
    record.update(**report,bytes=hashes,ms=round(1000*(time.monotonic()-start)))
    verify(record,data,draft,mode,blocked,payload.get('focus'))
    return dict(draft=draft,receipt=dict(sandbox=record['sandbox'],checks=record['checks'],calls=record['calls'],
                policy=record['before']['fingerprint'],revision=record['before']['revision'],
                tools=[e['name'] for e in record['trace']],rejected=record['rejected'],ms=record['ms']))
