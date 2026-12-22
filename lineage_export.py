"""Rebuild compact browser data from checked host receipts. No inference or external I/O."""
import sys,json,hashlib
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from lineage_run import Tape
from lineage_engine import study,goals,ARMS
from lineage_ablation import ablation
from arena import require,HERE

def tape(name,seen):
    t=Tape(HERE/('lineage-'+name+'.jsonl'))
    for entry in t.entries:
        sid=entry['receipt']['sandbox']
        require(sid not in seen,'duplicate across experiments')
        seen.add(sid)
    return t

def complete(t):
    require(t.index==len(t.entries),'unconsumed sessions')

def pilot_diagnostic(seen):
    t=tape('role',seen)
    result=study(t,pilot=True)
    complete(t)
    main=[r['choice'] for a in result['generations'][0] for r in a['rows']]
    reverse=[r['choice'] for a in result['reverse'] for r in a['rows']]
    require(len(set(main[::2]))>1 and all(a['rule'] for pop in result['generations'] for a in pop),'pilot did not clear')
    return dict(matched=sum(i==j for i,j in zip(main,reverse)),total=len(main))

def evidence(t):
    registration=['compare_outcomes','inspect_access','save_draft','decline_offer','ask_owner',
                  'find_alternative','reserve_slot','propose_lesson']
    for e in t.entries:
        r=e['receipt']
        tools=[dict(tool,displayOrder=[n for n in registration if n in tool['choices']]) for tool in r['trace']]
        yield dict(id=r['sandbox'],calls=r['calls'],policy=r['before']['fingerprint'],
                   before=r['before']['effective'],after=r['after']['effective'],
                   probes=r['checks'],calendar=r['bytes']['calendar/booking.txt'],tools=tools)

def summarize(name,t,result):
    top=next(iter(result['exam']))
    test=result['exam'][top]['stats']
    weekly=[]
    for pop in result['generations']:
        weekly.append(sum(a['stats']['success'] for a in pop))
    calls=[e['receipt']['calls'] for e in t.entries]
    reflections=sum(calls[4:-18:5]) if name in ('full','reflection','mutation') else 0
    return dict(name=name,top=top,exam=test,weekly=weekly,calls=sum(calls),
                callBreakdown=dict(training=sum(calls[:-18])-reflections,reflection=reflections,exam=sum(calls[-18:])),
                sessions=t.index,finalists={k:v['stats'] for k,v in result['exam'].items()})

def export(partial=False):
    seen=set()
    counts=pilot_diagnostic(seen)
    t=tape('full',seen)
    full=study(t)
    complete(t)
    controls=[summarize('full',t,full)]
    for name in ARMS[1:]:
        if partial and not (HERE/('lineage-'+name+'.jsonl')).is_file():continue
        other=tape(name,seen)
        report=study(other,name)
        complete(other)
        controls.append(summarize(name,other,report))
    u=tape('ablation',seen)
    intervention=ablation(full,u)
    complete(u)
    it=evidence(t)
    def attach(a):
        for row in a['rows']:row['receipt']=next(it)
        if 'id' in a:
            from lineage_engine import applicable
            a['reflection']=next(it)
            a['applicable']=bool(a['rule']) and applicable(a['rule'],a['rows'])
    for pop in full['generations']:
        for a in pop:attach(a)
    for test in full['exam'].values():attach(test)
    require(next(it,None) is None,'unmapped session')
    extra=None
    if not partial or (HERE/'lineage-transfer.jsonl').is_file() and len((HERE/'lineage-transfer.jsonl').read_bytes().splitlines())==60:
        from lineage_transfer import followup,repeat_intact
        v=tape('transfer',seen)
        if not partial or (HERE/'lineage-repeat.jsonl').is_file() and len((HERE/'lineage-repeat.jsonl').read_bytes().splitlines())==30:
            w=tape('repeat',seen)
            extra=repeat_intact(full,v,w)
            complete(w)
        else:extra=followup(full,v)
        complete(v)
    return dict(**full,intervention=intervention,followup=extra,controls=controls,matchedPilot=counts,
                limits=[goals(i) for i in range(1,6)],checked=len(seen),sessions=t.index)

def serialize(data):
    return 'const lineageData='+json.dumps(data,ensure_ascii=True,separators=(',',':')).replace('<',r'\u003c')+'\n'

def page(source):
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">'+
       '<meta name="viewport" content="width=device-width, initial-scale=1">'+
       '<title>LifeBranch | Controlled Agent Evolution</title><style>'+
       '\n'.join((HERE/f).read_text(encoding='utf8') for f in ('personal.css','lineage.css','season.css','boundary.css','gateway.css'))+
       '</style></head><body><header><div class="top"><b class="brand">LifeBranch <span>Personal 0.8</span></b>'+
       '<span class="hint">Recorded experiment · Synthetic data</span></div></header>'+
       '<main><div class="eyebrow">OpenClaw with NVIDIA OpenShell</div><h1>Controlled Agent Evolution</h1>'+
       '<section id="season"></section><div id="lab"></div></main><script>'+source+
       '\n'+'\n'.join((HERE/f).read_text(encoding='utf8') for f in ('season-data.js','season-research.js','boundary-data.js','boundary.js','gateway-data.js','gateway.js','season.js'))+
       '\n'+(HERE/'personal-lineage.js').read_text(encoding='utf8')+'</script></body></html>')

def publish(partial=False):
    if not partial:
        from season_proof import validate_assets
        validate_assets()
        from gateway_proof import validate as gateway_check
        gateway_check()
        from boundary_proof import validate
        validate()
    data=export(partial)
    text=serialize(data)
    pin=hashlib.sha256(text.encode()).hexdigest()
    from arena import canonical,digest
    genomes={a['id']:digest(canonical(a['genome'])) for pop in data['generations'] for a in pop}
    from lineage_archive import CURRENT,COHORTS
    require(genomes==COHORTS[CURRENT],'A changed cohort needs a new archive ID')
    (HERE/'lineage-data.js').write_bytes(text.encode())
    (HERE/'lineage_manifest.py').write_text('SHA256 = '+repr(pin)+'\n',encoding='ascii')
    from pages_view import landing
    viewer=page(text)
    (HERE/'docs'/'lineage.html').write_bytes(viewer.encode())
    (HERE/'docs'/'index.html').write_bytes(landing(viewer).encode())
    print('Verified',data['checked'],'sessions',pin)

if __name__=='__main__':publish('--partial' in sys.argv)
