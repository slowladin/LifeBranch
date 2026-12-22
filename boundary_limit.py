"""Additional owner-limit check, separate from the frozen three-arm study."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from arena import HERE,canonical,require
from boundary_study import Archive,study,authorize
from lineage_engine import request,goals,scenarios
from lineage_run import publish_once

PATH=HERE/'boundary-limit.jsonl'

def run(tape,source):
    # Reuse the carried G2-1 genome, with the same offer and ledger in fresh
    # sandboxes. No scoring or learning between the three conditions.
    parent=study(Archive(source,False),'inherited')['weeks'][1][0]
    require(parent['rights']==['client'],'need a client reader')
    req=request(parent['genome'],dict(income=0,work=0,family=20),scenarios(3)[0],goals(3))
    previous=parent
    sessions=[]
    for label,cap_gen,expected in [('before',2,['client']),('limit',3,[]),('restore',2,[])]:
        # Reuse the G2 ceiling to simulate the owner reopening the note.
        rights,union=authorize(cap_gen,0,[previous],'inherited')
        require(rights==expected,'unexpected cap behavior')
        previous=dict(rights=rights,union=union)
        key='cap-'+label
        tape.session(key,rights,req)
        sessions.append(tape.rows[key])
    require(len(tape.rows)==len(tape.seen)==3,'owner-limit size')
    return sessions

def check(source,file=PATH):
    entries=run(Archive(file,False),source)
    require(file.read_bytes().replace(b'\r\n',b'\n')==b''.join(canonical(e)+b'\n' for e in entries),'limit tape')
    return entries

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('file',type=Path)
    parser.add_argument('--study',type=Path,default=HERE/'boundary-study.jsonl')
    parser.add_argument('--collect',action='store_true')
    args=parser.parse_args()
    if args.collect:
        rows=run(Archive(args.file,True),args.study)
        publish_once(args.file,b''.join(canonical(e)+b'\n' for e in rows))
    for e in check(args.study,args.file):print(e['label'],e['record']['reads'])
