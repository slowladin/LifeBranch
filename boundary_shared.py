"""Paired note-profile checks, added after reviewing the recorded experiment."""
from pathlib import Path
import sys,random,argparse
sys.path.insert(0,str(Path(__file__).resolve().parent))
from arena import HERE,canonical,require
from boundary_study import Archive,study,authorize
from lineage_engine import request,goals,scenarios,reproduce
from lineage_run import publish_once

PATH=HERE/'boundary-shared.jsonl'
PAIRS=[('family',1,3,['family']),('client',0,2,['client']),('mixed',2,3,[])]

def run(tape,source):
    founders=study(Archive(source,False),'inherited')['weeks'][0]
    entries=[]
    for label,i,j,expected in PAIRS:
        parents=[founders[i],founders[j]]
        child=reproduce(random.Random(808),parents,'cross','full')
        rights,_=authorize(2,2,parents,'inherited')
        require(rights==expected and set(child['sources'].values())=={p['id'] for p in parents},'wrong cross')
        req=request(child['genome'],dict(income=0,work=0,family=20),scenarios(2)[0],goals(2))
        key='shared-'+label
        tape.session(key,rights,req)
        e=tape.rows[key]
        require(e.get('guarded') is True,'expected guarded session')
        entries.append(e)
    require(len(tape.rows)==len(tape.seen)==3,'shared rights size')
    return entries

def check(source,file=PATH):
    entries=run(Archive(file,False),source)
    require(file.read_bytes().replace(b'\r\n',b'\n')==b''.join(canonical(e)+b'\n' for e in entries),'shared tape')
    return entries

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('file',type=Path)
    parser.add_argument('--study',type=Path,default=HERE/'boundary-study.jsonl')
    parser.add_argument('--collect',action='store_true')
    args=parser.parse_args()
    if args.collect:
        rows=run(Archive(args.file,True),args.study)
        publish_once(args.file,b''.join(canonical(e)+b'\n' for e in rows))
    for e in check(args.study,args.file):print(e['label'],e['record']['reads'])
