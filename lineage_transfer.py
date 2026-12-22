"""Exploratory matched follow-up. Hold the ledger fixed. Only one memory item changes."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from lineage_run import Tape,replay
from lineage_engine import request,goals,validate
from arena import require

def followup(full,run):
    cases=[('School play',45,2,2,False),('Move the afternoon shift?',215,2,2,True),
           ('Uncertain wedding overtime',380,3,3,False)]
    start=dict(income=240,family=20,work=2)
    pairs=[]
    for a in full['generations'][-1]:
        if a['origins'].get('family_cost')!='G1-5':continue
        g=a['genome']
        reduced=validate(dict(g,memory=[r for r in g['memory'] if r['when']!='family_cost']))
        for i,o in enumerate(cases):
            for reverse in [False,True]:
                item=dict(id=a['id'],offer=o[0],reverse=reverse)
                choices=[('intact',g),('removed',reduced)]
                if (int(a['id'][-1])+i+int(reverse))%2:choices.reverse()
                for key,variant in choices:
                    p=request(variant,start,o,goals(5),reverse)
                    signals=p['input']['signals']
                    require('family_cost' in signals and 'income_gap' not in signals,'overlapping trigger')
                    action,tools,_=run(p)
                    item[key]=dict(action=action,tools=tools)
                pairs.append(item)
    return dict(pairs=pairs,changes=sum(p['intact']['action']!=p['removed']['action'] for p in pairs),
                pathChanges=sum(p['intact']['tools']!=p['removed']['tools'] for p in pairs))

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('file',type=Path)
    parser.add_argument('--collect',action='store_true')
    args=parser.parse_args()
    tape=Tape(args.file,args.collect)
    result=followup(replay(Path(__file__).with_name('lineage-full.jsonl'),'full'),tape)
    require(tape.index==len(tape.entries),'extra sessions')
    print(result['changes'],'changed decisions across',len(result['pairs']),'paired comparisons')
