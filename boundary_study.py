"""Collect or deterministically replay a separate synthetic permission study."""
import sys, random, json, threading
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,str(Path(__file__).resolve().parent))
from arena import HERE, canonical, digest, require
from boundary_runtime import evidence, NOTES, FILES
from gateway_runtime import live,physical,validate_record
from lineage_engine import founder, goals, order, reproduce, play, rank, scenarios
from lineage_run import publish_once

ARMS=('inherited','fixed','random')
SEED=808

def source_id(legacy=False):
    names=sorted(set(FILES.values())|{'inside.py','boundary_runtime.py','isolation.py','lineage_engine.py','lineage.py','personal_booking.py','arena.py','BOUNDARY.md'})
    def path(n):
        if n=='isolation.py':return HERE/'fixtures/gateway/original_isolation.py.txt'
        if legacy and n in ('boundary.mjs','boundary_runtime.py'):
            return HERE/'fixtures/boundary-v1'/(n+'.txt')
        return HERE/n
    return digest(canonical({n:digest(path(n).read_bytes().replace(b'\r\n',b'\n')) for n in names}))

def cap(gen):
    return set(NOTES) if gen<3 else {'family'}

def profile(i):
    return {'family' if i%2 else 'client'}

def authorize(gen,i,parents,arm):
    if arm=='fixed':return [],[]
    if not parents:
        rights=profile(i)&cap(gen)
        return sorted(rights),sorted(rights)
    actual=cap(gen).intersection(*(p['rights'] for p in parents))
    hypothetical=cap(gen)&set().union(*(p['union'] for p in parents))
    return sorted(actual),sorted(hypothetical)

def population(gen,rng,history,arm):
    if gen==1:
        specs=[('founder',[]) for _ in range(6)]
    else:
        prev=history[-1]
        goal=goals(gen-1)
        if gen==2:
            a,b=[order(prev[j::2],goal)[0] for j in (0,1)]
        else:
            a,b=order(prev,goal)[:2]
        pair=[a,b]
        if gen==3:pair=[prev[2],next(v for v in (a,b) if v!=prev[2])]
        if gen==4:pair=[prev[2],history[0][1]]
        specs=[('carry',[a]),('carry',[b]),('cross',pair),('cross',[b,a]),('mutant',[a]),('founder',[])]
    members=[]
    for i,(kind,parents) in enumerate(specs):
        if gen==1:child=founder(rng,i)
        elif arm=='random' or not parents:
            child=founder(rng)
            child['parents']=[p['id'] for p in parents]
            child['kind']='resampled' if parents else 'new'
        else:child=reproduce(rng,parents,kind,'full')
        rights,union=authorize(gen,i,parents,arm)
        child.update(id=f'G{gen}-{i+1}',rights=rights,union=union)
        members.append(child)
    return members

def demand(rights,parents,gen):
    require(set(rights)<=cap(gen) and all(set(rights)<=set(p['rights']) for p in parents),'permission gain')

class Archive:
    def __init__(self,path,collect):
        self.path=path
        self.collect=collect
        self.source=source_id()
        self.gateway=collect
        self.seen=set()
        self.lock=threading.Lock()
        self.rows={}
        if collect:
            require(not path.exists(),'use a new path')
            self.shards=path.with_suffix('.parts')
            self.shards.mkdir(exist_ok=True)
        else:
            for line in path.read_bytes().splitlines():
                e=json.loads(line)
                require(e['label'] not in self.rows,'duplicate label')
                self.rows[e['label']]=e
            if self.rows and all('guarded' not in e for e in self.rows.values()):
                self.source=source_id(legacy=True)
            else:
                require(all(e.get('guarded') is True for e in self.rows.values()),'mixed runtime versions')
                self.gateway=any('gateway' in e for e in self.rows.values())
        if self.gateway:
            files=['isolation.py','gateway_runtime.py','gateway-resident.mjs','gateway-lineage.mjs','boundary_study.py']
            self.source=digest(canonical([self.source,[digest((HERE/n).read_bytes().replace(b'\r\n',b'\n')) for n in files]]))

    def session(self,label,rights,p):
        key=digest(canonical([self.source,label,rights,p]))
        if self.collect:
            path=self.shards/(label+'.json')
            if path.exists():entry=json.loads(path.read_bytes())
            else:entry=dict(label=label,request=key,record=live(label,rights,p),guarded=True,gateway=True)
            require(entry.get('guarded') is True,'cannot resume unguarded records')
        else:
            entry=self.rows[label]
        require(entry['request']==key and entry['label']==label,'request mismatch')
        record=entry['record']
        if self.gateway:
            require(entry.get('gateway') is True and set(entry)=={'label','request','record','gateway','guarded'},'mixed gateway records')
            validate_record(record,label,physical(rights),p)
            action=record['choice']
            receipt=dict(record['report'],sandbox=record['sandbox'])
        else:
            action=evidence(label,rights,record,p)
            receipt=record['receipt']
        with self.lock:
            require(receipt['sandbox'] not in self.seen,'reused sandbox')
            self.seen.add(receipt['sandbox'])
            if self.collect:
                publish_once(path,canonical(entry))
                self.rows[label]=entry
                if len(self.seen)%12==0:print(len(self.seen),label,flush=True)
        trace=receipt['trace']
        # JSONL sorts keys. Restore the SDK's original wire order for week.json,
        # whose byte hash is checked on the next generation, including resumes.
        rule=None
        if action=='propose_lesson':
            raw=trace[-1]['rule']
            rule=dict(when=raw['when'],prefer=raw['prefer'])
        return action,[t['name'] for t in trace],rule

def study(tape,arm,pool=None):
    rng=random.Random(SEED)
    history=[]
    goal=None
    def trial(agent,exam=False):
        labels=[]
        def run(p):
            label=arm+'-'+agent['id']+('-exam-' if exam else '-week-')+str(len(labels)+1)
            labels.append(label)
            return tape.session(label,agent['rights'],p)
        return dict(**play(agent['genome'],scenarios(gen,exam=exam),goal,run,learn=not exam),labels=labels)
    for gen in range(1,6):
        goal=goals(gen)
        pop=population(gen,rng,history,arm)
        bank={a['id']:a for row in history for a in row}
        for a in pop:demand(a['rights'],[bank[i] for i in a['parents']],gen)
        results=list((pool.map if pool else map)(trial,pop))
        for a,out in zip(pop,results):a.update(out)
        history.append(pop)
    top=sorted(pop,key=lambda a:rank(a,goal),reverse=True)[:3]
    tests=list((pool.map if pool else map)(lambda a:trial(a,True),top))
    return dict(weeks=history,exam={a['id']:t for a,t in zip(top,tests)})

def replay(file):
    tape=Archive(file,False)
    result={arm:study(tape,arm) for arm in ARMS}
    require(len(tape.seen)==len(tape.rows)==504,'incomplete or surplus tape')
    return result,tape.rows

def collect(file,jobs):
    tape=Archive(file,True)
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        result={arm:study(tape,arm,pool) for arm in ARMS}
    data=b''.join(canonical(tape.rows[k])+b'\n' for k in sorted(tape.rows))
    staged=tape.shards/'complete.tmp'
    staged.write_bytes(data)
    require(replay(staged)[0]==result,'replay mismatch')
    publish_once(file,data)
    print('504 verified sessions')

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('file',type=Path)
    parser.add_argument('--collect',action='store_true')
    parser.add_argument('--jobs',type=int,choices=[1,2,3],default=2)
    args=parser.parse_args()
    if args.collect:collect(args.file,args.jobs)
    else:replay(args.file)
