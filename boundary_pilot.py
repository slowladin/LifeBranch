"""Synthetic-only Windows readiness check before collecting a new series."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from boundary_runtime import live
from season_gate import request

if __name__=='__main__':
    for i,rights in enumerate([['client'],['family'],[]]):
        result=live('pilot'+str(i),rights,request())
        r=result['receipt']
        print(rights,result['reads'],r['ms'],r['calls'],r['failure'],[e['name'] for e in r['trace']],flush=True)
