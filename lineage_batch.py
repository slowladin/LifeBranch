"""One append-only shard per agent. Only parallelize independent lives."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import argparse,json
from concurrent.futures import ThreadPoolExecutor
from lineage_run import Tape,replay,publish_once
from lineage_engine import study,ARMS
from lineage_ablation import ablation
from arena import require,canonical

class Batch:
    def __init__(self,path,pool):
        self.path=path
        self.store=path.with_suffix('.parts')
        self.store.mkdir(exist_ok=True)
        self.pool=pool
        self.entries=[]
        self.ids=set()
    def group(self,labels,fn):
        def worker(label):
            tape=Tape(self.store/(label+'.jsonl'),True)
            result=fn(tape,label)
            require(tape.index==len(tape.entries),'extra sessions')
            return result,tape
        results=[]
        for result,t in self.pool.map(worker,labels):
            require(not self.ids.intersection(t.ids),'reused sandbox')
            self.ids.update(t.ids)
            self.entries.extend(t.entries)
            results.append(result)
        print('Completed',labels,len(self.entries),flush=True)
        return results

def collect(path,arm,pilot,jobs,owner=None):
    require(not path.exists(),'use a fresh output name')
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        run=Batch(path,pool)
        marker=run.store/'protocol.json'
        require(marker.exists() or not any(run.store.iterdir()),'unversioned shards, choose a fresh path')
        publish_once(marker,canonical(dict(arm=arm,pilot=pilot,owner=owner,filename=path.name,version=1)))
        result=study(run,arm,pilot,owner=owner)
        # Keep the completed tape invisible until its replay passes.
        completed=run.store/'completed.tmp'
        with completed.open('wb') as f:
            for e in run.entries:f.write(json.dumps(e,separators=(',',':')).encode()+b'\n')
        require(result==replay(completed,arm,pilot,owner=owner),'replay mismatch')
        require(not path.exists(),'output appeared during collection')
        completed.rename(path)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('file',type=Path)
    parser.add_argument('--arm',choices=ARMS,default='full')
    parser.add_argument('--jobs',type=int,choices=[1,2,3],default=2)
    parser.add_argument('--pilot',action='store_true')
    parser.add_argument('--ablate',type=Path)
    args=parser.parse_args()
    if args.ablate:
        full=replay(args.ablate,'full')
        tape=Tape(args.file,True)
        print(ablation(full,tape))
        require(tape.index==len(tape.entries),'extra sessions')
    else:collect(args.file,args.arm,args.pilot,args.jobs)
    print('Completed',args.file)
