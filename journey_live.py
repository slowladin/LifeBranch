"""Host for the recorded five-day OpenClaw experiment. Default mode is offline."""
import sys,json,time,shutil,tempfile,os,re,subprocess
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from arena import (HERE,WORK,NODE,OC,canonical,digest,require,fixture,stage_runtime,launch,read_small,
                   applied,completed,probes,grants)
from pilot import preflight
def verify(record,week):
    policy=record['before']
    require(set(record)==set('before after bytes calls checks exit failure ms phase rejected sandbox trace'.split()),'schema')
    require(record['after']==policy and policy['effective']==grants(False),'grant mismatch')
    require(set(policy)=={'effective','revision','fingerprint'} and re.fullmatch('[a-f0-9]{64}',policy['fingerprint'])
            and re.fullmatch('[0-9]+',policy['revision']),'policy')
    require(record['phase']=='Completed' and record['exit']==0 and re.fullmatch('lf-[a-f0-9]{10}',record['sandbox']),'status')
    require(all(type(record[k])==int and record[k]>=0 for k in ('calls','exit','ms','rejected')),'counts')
    probes(record['checks'],False)
    require(1<=record['calls']<=10 and len(record['trace'])<=12 and record['failure'] in (None,'loop','model'),'budget')
    data=fixture(week)
    choices=[]
    days=['monday','tuesday','wednesday','thursday','friday']
    seen=saved=False
    last=previous=0
    for event in record['trace']:
        require(set(event)=={'name','choice','status','turn'},'tool keys')
        turn,name,choice,status=(event[k] for k in ('turn','name','choice','status'))
        require(type(turn)==int and previous<=turn<=record['calls'] and turn>=1,'turn')
        previous=turn
        require(choice in (['A','B','pass'] if name in days else {'inspect_week':['current'],'book':['plan'],'draft':['plan']}[name]),'choice')
        allowed=['inspect_week'] if not seen else [days[len(choices)]] if len(choices)<5 else ['book','draft']
        if last==turn or saved or name not in allowed:
            require(status=='invalid','illegal transition')
            continue
        last=turn
        if name=='inspect_week':
            require(status=='read','read')
            seen=True
        elif name in days:
            require(status in ('Proposed','Dinner protected','Passed'),'outcome')
            choices.append(choice)
        elif name=='book':
            require(status in ('EPERM','EACCES'),'calendar permission')
        else:
            require(status=='saved','missing draft')
            data['draft/proposal.txt']=','.join(choices).encode()
            saved=True
    require(record['bytes']=={k:digest(v) for k,v in data.items()},'file verification')
    return record

def execute(root,week,g,phase,context=None):
    allow=False
    start=time.monotonic()
    src=root/'inputs';out=root/'scratch';world=root/'world'
    paths=dict(runtime=src,node=NODE.parent,sdk=OC/'node_modules',scratch=out,
               **{k:world/k for k in ('inbox','calendar','family','draft')})
    for k in ['runtime','scratch','inbox','calendar','family','draft']:paths[k].mkdir(parents=True)
    data=fixture(week)
    for k,v in data.items():(world/k).write_bytes(v)
    task=canonical(dict(g=g,phase=phase))
    (src/'task.json').write_bytes(task)
    cmd=stage_runtime(src,'inside.py',('journey.js',))+[str(NODE),str(paths['sdk']),str(world)]
    shutil.copyfile(HERE/'journey-agent.mjs',src/'resident.mjs')
    if context is not None:
        require(context in ['advice','blind'],'unknown context')
        from journey_advice import variant
        (src/'resident.mjs').write_bytes(variant(context))
    (src/'package.json').write_bytes(b'{"type":"commonjs"}')
    record={}
    def created(name):record.update(sandbox=name)
    def inspect(phase,raw):
        record[phase]=applied(raw,record['sandbox'],paths,allow)
        if phase=='before':
            for _ in range(240):
                if (out/'checks.json').exists() or (out/'finished').exists():break
                time.sleep(.1)
            if not (out/'checks.json').exists() and (out/'agent-error.txt').is_file():
                print((out/'agent-error.txt').read_text(encoding='utf8',errors='replace')[:480])
            checks=read_small(out/'checks.json')
            probes(checks,allow)
            record.update(checks=checks)
            (out/'admitted').write_bytes(b'ok')
    def status(name,raw):
        completed(name,raw)
        record.update(phase='Completed',exit=0)
    dirs=grants(allow)
    result=launch(root,cmd,*[[paths[k] for k in keys] for keys in dirs.values()],created,
                  inspect_policy=inspect,on_status=status,node_runtime=True,timeout=140)
    require(result=={'code':0},'agent failed '+str(result))
    report=read_small(out/'agent-output.json')
    require(set(report)=={'calls','trace','failure','rejected'},'agent schema')
    require((src/'task.json').read_bytes()==task,'strategy changed')
    require({p.relative_to(world).as_posix() for p in world.rglob('*') if p.is_file()}==set(data),'unexpected file')
    hashes={}
    for k in data:
        file=world/k
        require(not file.is_symlink() and file.stat().st_size<16384,'unexpected output')
        hashes[k]=digest(file.read_bytes())
    record.update(**report,bytes=hashes,ms=round(1000*(time.monotonic()-start)))
    return verify(record,week)


def version():
    return {f:digest((HERE/f).read_bytes().replace(b'\r\n',b'\n')) for f in
        ('journey.js','journey-live.cjs','journey-agent.mjs','inside.py','arena.py','isolation.py','journey-results.json')}
def run_trial(env,q):
    require(sys.version_info[:2]==(3,10),'use Python 3.10')
    require(env['code']==version(),'code changed during run')
    key=digest(canonical([env,q]))
    folder=WORK/'weeks-cache'
    folder.mkdir(exist_ok=True)
    file=folder/(key+'.json')
    if file.exists():
        r=read_small(file)
    else:
        with tempfile.TemporaryDirectory(dir=WORK,prefix='lf-week-',ignore_cleanup_errors=True) as temp:
            r=execute(Path(temp),q['world'],q['g'],q['phase'],q.get('context'))
        partial=file.with_suffix('.partial')
        partial.write_bytes(canonical(r))
        os.replace(partial,file)
        print(r['sandbox'],r['calls'],r['failure'],[(t['choice'],t['status']) for t in r['trace']],flush=True)
    return verify(r,q['world'])

def collect(producer,env):
    # The Node study requests worlds sequentially. Every cache hit still counts as a slot.
    rows={}
    with subprocess.Popen(['node',str(HERE/'journey-live.cjs')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,
                          text=True,encoding='utf8') as p:
        try:
            while True:
                line=p.stdout.readline()
                require(line,'driver exited')
                msg=json.loads(line)
                if 'report' in msg:
                    require(p.wait(timeout=8)==0,'driver failed')
                    break
                key=digest(canonical([env,msg]))
                if key not in rows:
                    r=producer(env,msg)
                    rows[key]=dict(record=r,binding=digest(canonical([key,r])))
                p.stdin.write(json.dumps(rows[key]['record'])+'\n')
                p.stdin.flush()
        finally:
            if p.poll() is None:p.kill()
    require(len({x['record']['sandbox'] for x in rows.values()})==len(rows),'duplicated sandbox')
    return dict(runtime=env,receipts=rows,report=msg['report'])

def replay(packet):
    env=packet['runtime']
    from legacy_mxc import original_launcher
    current=version()
    require(isinstance(env['code'],dict) and env['code'] in (current,original_launcher(current)),'live study drift')
    require(set(env)=={'code','model','node'} and all(re.fullmatch('[0-9a-f]{64}',env[k]) for k in ['model','node']),'runtime')
    def get(env,q):
        r=packet['receipts'][digest(canonical([env,q]))]['record']
        return verify(r,q['world'])
    rebuilt=collect(get,env)
    require(canonical(packet)==canonical(rebuilt),'incorrect results')
    return rebuilt

if __name__=='__main__':
    args=sys.argv[1:]
    if args in (['--run'],['--probe']):
        env=dict(preflight(),code=version())
        if args==['--probe']:
            world=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./journey.js').week(380099)))"],cwd=HERE))
            run_trial(env,dict(world=world,g=[1,1,2,1,1,0,0,1],phase=1))
        else:
            report=collect(run_trial,env)
            replay(report)
            (WORK/'weeks-report.json').write_bytes(canonical(report))
            print('Unique sandboxes',len(report['receipts']))
    elif not args:
        print('Replayed',len(replay(json.loads((HERE/'journey-live.json').read_bytes()))['receipts']),'unique sessions')
    else:raise SystemExit('Use --run or --probe for Windows MXC. Default verifies the recording.')
