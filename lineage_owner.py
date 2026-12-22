"""Fresh synthetic populations with owner-defined limits, separate from the frozen exhibit."""
import argparse,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from arena import require, canonical
from lineage_engine import ARMS
from lineage_batch import collect
from lineage_run import replay,publish_once

def validate_owner(x):
    require(type(x)==dict and set(x)=={'minimumIncome','minFamily','maxWork','priority'},'unexpected settings')
    require(x['priority'] in ('income','family'),'choose income or family')
    for k,upper in [('minimumIncome',1000000),('minFamily',20),('maxWork',168)]:
        require(type(x[k])==int and 0<=x[k]<=upper,'invalid '+k)
    return x

def run(folder,owner,arm,pilot,jobs,live):
    folder=Path(folder)
    settings=canonical(dict(owner=validate_owner(owner),arm=arm,pilot=pilot,protocol='personal-v1'))
    path=folder/'sessions.jsonl'
    config=folder/'settings.json'
    if live:
        folder.mkdir(parents=True,exist_ok=True)
        publish_once(config,settings)
    require(config.read_bytes()==settings,'choose a separate directory for each protocol')
    if live and not path.exists():collect(path,arm,pilot,jobs,owner=owner)
    result=replay(path,arm,pilot,owner=owner)
    for pop in result['generations']:
        print('Week',pop[0]['id'].split('-')[0],sum(a['stats']['success'] for a in pop),'met the targets')
    for name,e in result.get('exam',{}).items():print(name,e['stats'])
    report=folder/'report.json'
    if live:publish_once(report,canonical(result))
    require(report.is_file() and report.read_bytes()==canonical(result),'report mismatch')
    return result

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('--income',type=int,required=True,help='minimum extra fees in the simulated week')
    p.add_argument('--family',type=int,required=True,help='minimum remaining family hours (0..20)')
    p.add_argument('--work',type=int,required=True,help='maximum additional work hours')
    p.add_argument('--priority',choices=['income','family'],required=True)
    p.add_argument('--arm',choices=ARMS,default='full')
    p.add_argument('--pilot',action='store_true')
    p.add_argument('--jobs',type=int,choices=[1,2,3],default=1)
    p.add_argument('--collect',action='store_true',help='run the local Windows AI kit and record synthetic decisions')
    a=p.parse_args()
    settings=dict(minimumIncome=a.income,minFamily=a.family,maxWork=a.work,priority=a.priority)
    run(a.folder,settings,a.arm,a.pilot,a.jobs,a.collect)
