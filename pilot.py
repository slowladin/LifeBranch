"""Run with --run. Default replays the redacted receipts offline."""
import json,sys,os,re
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from arena import HERE,WORK,OC,NODE,session,canonical,digest,require
from selection import protocol

FILES=['resident.mjs','inside.py','selection.py','arena.py','isolation.py']
def version():
    return {f:digest((HERE/f).read_bytes().replace(b'\r\n',b'\n')) for f in FILES}

def check_receipt(r):
    require(set(r)==set('before after bytes calls checks exit failure ms phase rejected sandbox trace'.split()),'receipt fields')
    require(re.fullmatch(r'lf-[a-f0-9]{10}',r['sandbox']),'sandbox id')
    require(set(r['before'])=={'effective','revision','fingerprint'},'policy fields')
    require(type(r['calls'])==type(r['ms'])==type(r['exit'])==type(r['rejected'])==int,'invalid counts')
    require(0<r['ms'] and r['rejected']>=0,'invalid time or errors')
    for e in r['trace']:
        require(set(e)=={'name','offer','status','turn'} and type(e['turn'])==int,'event fields')

def replay(packet):
    require(packet['code']==version(),'code changed')
    expected={}
    def add(t):
        k=t['key']
        require(k not in expected,'duplicate trial')
        check_receipt(t['receipt'])
        expected[k]=t['receipt']
    for t in packet['pair']:add(t)
    for pop in packet['groups'].values():
        for p in pop:
            for t in p['train']+p.get('exam',[]):add(t)
    require(len({t['sandbox'] for t in expected.values()})==98,'reused sandbox')
    rebuilt=protocol(lambda key,*args:expected[key])
    require(canonical(packet)==canonical(dict(code=version(),**rebuilt)),'replay mismatch')
    return rebuilt

def run(folder):
    import urllib.request
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open('http://127.0.0.1:11434/api/tags',timeout=6) as res:
        model=next(m for m in json.load(res)['models'] if m['name']=='qwen3:1.7b')
    require(json.loads((OC/'node_modules/openclaw/package.json').read_bytes())['version']=='2026.12.16','OpenClaw version')
    code=version()
    runid=digest(canonical(dict(code=code,model=model['digest'],node=digest(NODE.read_bytes()))))
    folder.mkdir(exist_ok=True,parents=True)
    count=0
    def save(path,obj):
        temp=path.with_suffix('.partial')
        temp.write_bytes(canonical(obj))
        os.replace(temp,path)
    def get(key,w,text,allow):
        nonlocal count
        count+=1
        require(code==version(),'source changed during run')
        path=folder/(key.replace('/','-')+'.json')
        sig=digest(canonical([runid,key,w,text,allow]))
        if path.exists():
            old=json.loads(path.read_bytes())
            require(old['sig']==sig,'incompatible checkpoint')
            return old['record']
        record=session(w,text,allow)
        print('%d/98'%(count),key,record['sandbox'],record['ms'],[(x['name'],x['offer'],x['status']) for x in record['trace']],record['failure'],flush=True)
        save(path,dict(sig=sig,record=record))
        return record
    packet=dict(code=code,**protocol(get))
    replay(packet)
    save(folder/'pilot.json',packet)

if __name__=='__main__':
    if sys.argv[1:]==['--run']:run(WORK/'resident-complete')
    elif len(sys.argv)==1:
        replay(json.loads((HERE/'pilot.json').read_bytes()))
        print('Replayed 96 trials plus two permission controls.')
    else:raise SystemExit('Usage: python pilot.py [--run]')
