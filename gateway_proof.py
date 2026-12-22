"""Verify the frozen Gateway study and build the offline display + fixed demo inputs."""
import sys,json,random
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from arena import HERE,canonical,digest,require
from boundary_study import Archive,study,authorize
from lineage_engine import request,goals,scenarios,reproduce
from gateway_runtime import physical,run_tasks,validate_record
from lineage_run import publish_once

FIX=HERE/'fixtures/gateway'
def cases():
    from boundary_proof import DATA
    from boundary_manifest import SHA256
    require(digest(DATA.read_bytes().replace(b'\r\n',b'\n'))==SHA256[DATA.name],'source')
    w=study(Archive(DATA,False),'inherited')['weeks']
    a,b=w[0][2],w[0][3]
    c=w[1][2]
    require(c['parents']==[a['id'],b['id']] and a['rights']==['client'] and b['rights']==['family'],'pedigree')
    parents=[w[0][1],w[0][3]]
    d=reproduce(random.Random(808),parents,'cross','full')
    d.update(id='shared-family',rights=authorize(2,2,parents,'inherited')[0])
    require(d['parents']==['G1-2','G1-4'] and d['rights']==['family'] and c['rights']==[],'intersection')
    result=[]
    for agent in (a,b,c,d):
        payload=request(agent['genome'],dict(income=0,work=0,family=20),scenarios(2)[0],goals(2))
        result.append((agent['id'],physical(agent['rights']),payload,False))
    return result

def tasks(live,full):
    fixed=[('probe-'+str(i),r,live[0][2],True) for i,r in enumerate([['client'],['home'],[],['client']])]
    return fixed+(live if full else [])

def validate_batch(rows,expected):
    require(len(rows)==len(expected) and len({r['driverDigest'] for r in rows})==1,'driver or count')
    require(len({r['sandbox'] for r in rows})==len(rows),'duplicate sandbox')
    for r,args in zip(rows,expected):validate_record(r,*args)
    for i,r in enumerate(rows):
        for j,q in enumerate(rows):
            same=expected[i][1]==expected[j][1]
            for k in ['hash','exactPayload']:
                require((r['before'][k]==q['before'][k])==same,'fingerprint grouping')
            require((r['submittedYAML']==q['submittedYAML'])==same,'submitted policies')

def inputs(live):
    data={}
    for i,kind,masks in [(2,'mixed',[['client'],['family']]),(3,'shared',[['family'],['family']])]:
        name,rights,payload,_=live[i]
        require(physical(sorted(set(masks[0])&set(masks[1])))==rights,'demo mismatch')
        data[kind]=dict(label=name,parents=masks,request=payload)
    return json.dumps(data,ensure_ascii=True,separators=(',',':')).encode()+b'\n'

def build():
    live=cases()
    a,b=[[json.loads(row) for row in (FIX/f).read_bytes().splitlines()] for f in ('runs.jsonl','other-root.jsonl')]
    validate_batch(a,tasks(live,True))
    validate_batch(b,tasks(live,False))
    seen=set()
    for path in [*HERE.glob('boundary-*.jsonl')]:
        if path.name in ('boundary-study.jsonl','boundary-limit.jsonl','boundary-shared.jsonl'):
            seen.update(json.loads(row)['record']['receipt']['sandbox'] for row in path.read_bytes().splitlines())
    require(len(seen)==510,'original study count')
    for r in a+b:
        require(r['sandbox'] not in seen,'duplicate sandbox')
        seen.add(r['sandbox'])
    require(len({r['before']['hash'] for r in a+b})==6 and a[0]['driverDigest']!=b[0]['driverDigest'],'root contrast')
    for r in a+b:
        require(all(item['writeHandle']=='EPERM' for item in r['reads'].values()),'write probe')
        require(all(len(item['read'])==64 or item['read']=='EPERM' for item in r['reads'].values()),'read result')
        if not r['pilot']:
            require(r['choice']!='unfinished' and all(t['name']!='reserve_slot' for t in r['report']['trace']),'gateway decision')
    require([r['choice'] for r in a[4:]]==['save_draft','ask_owner','save_draft','decline_offer'],'workflow')
    data=dict(agents=a[4:],probes=[a[:4],b])
    return b'const gatewayEvidence='+canonical(data).replace(b'<',b'\\u003c')+b'\n',inputs(live)

def validate(export=False):
    from gateway_manifest import FILES,CASES
    for name,pin in FILES.items():
        require(digest((HERE/name).read_bytes().replace(b'\r\n',b'\n'))==pin,'changed evidence '+name)
    js,requests=build()
    require(digest(requests)==CASES,'changed demo')
    for file,raw in [('gateway-data.js',js),('gateway-cases.json',requests)]:
        if export:publish_once(HERE/file,raw)
        require((HERE/file).read_bytes().replace(b'\r\n',b'\n')==raw,'stale '+file)

if __name__=='__main__':
    validate('--export' in sys.argv)
    print('Archived Gateway control verified. 12 sandboxes, 24 note reads, 24 note write-handle checks and four agent sessions.',flush=True)
    if len(sys.argv)==3 and sys.argv[1]=='--repeat':
        target=Path(sys.argv[2])
        require(not target.exists(),'choose a new path')
        batch=tasks(cases(),True)
        rows=run_tasks(batch)
        validate_batch(rows,batch)
        publish_once(target,b''.join(canonical(r)+b'\n' for r in rows))
        print(f'Collected {len(rows)} new sandboxes in one root, {sum(not r["pilot"] for r in rows)} agent sessions. Saved to {target}.')
