"""Append one verified synthetic session per line. Resume by replaying the exact prefix."""
import json,sys,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from lineage_engine import study, ARMS
from lineage import verify, live
from arena import canonical, digest, require, HERE

class Tape:
    def __init__(self,path,collect=False):
        self.path=Path(path)
        self.collect=collect
        self.entries=[json.loads(line) for line in self.path.read_bytes().splitlines()] if self.path.exists() else []
        self.ids=set()
        self.index=0
        self.source=digest(b''.join((HERE/f).read_bytes().replace(b'\r\n',b'\n') for f in
           ['lineage.mjs','lineage_format.mjs','personal-agent.mjs','inside.py','personal_agent.py']))
    def __call__(self,p):
        key=digest(canonical(p))
        if self.index<len(self.entries):
            e=self.entries[self.index]
            require(e['request']==key and e['runtime']==self.source,'wrong inputs or runtime')
            r=e['receipt']
        else:
            require(self.collect,'missing session')
            r=live(p)
            e=dict(request=key,runtime=self.source,receipt=r)
        outcome=verify(r,p)
        require(r['sandbox'] not in self.ids,'reused sandbox')
        self.ids.add(r['sandbox'])
        if self.index==len(self.entries):
            with self.path.open('ab') as f:
                f.write(json.dumps(e,separators=(',',':')).encode()+b'\n')
                f.flush()
                os.fsync(f.fileno())
            self.entries.append(e)
            print(self.index+1,outcome,r['trace'][-1]['rule'] if outcome=='propose_lesson' else '',r['ms'],flush=True)
        self.index+=1
        return outcome,[t['name'] for t in r['trace']],r['trace'][-1]['rule'] if outcome=='propose_lesson' else None

def replay(path,arm,pilot=False,collect=False):
    tape=Tape(path,collect)
    result=study(tape,arm,pilot)
    require(tape.index==len(tape.entries),'extra sessions')
    return result

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('file',type=Path)
    parser.add_argument('--pilot',action='store_true')
    parser.add_argument('--arm',choices=ARMS,default='full')
    parser.add_argument('--collect',action='store_true')
    args=parser.parse_args()
    result=replay(args.file,args.arm,args.pilot,args.collect)
    for pop in result['generations']:
        print([(a['id'],a['stats']['income'],a['stats']['family']) for a in pop])
    print('Verified',args.file)
