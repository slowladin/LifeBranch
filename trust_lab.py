"""Create new recordings or replay recorded choices in new real OpenShell sandboxes."""
import json,sys,argparse
from pathlib import Path
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from trust_agent import record,run_scenario
from trust_spec import LATE,FOLLOW
from trust_mxc import execute
from trust_audit import validate,equal

def replay(data,follow=FOLLOW):
    for item in data[:2]:
        def recorded(run,inspection,denied):
            turn=item['turns'][len(denied)]
            equal(turn['denied'],denied)
            return turn['tool'],turn['route'],turn['why']
        def perform(*args):
            return execute(*args,follow=follow)
        yield run_scenario(item['note'],recorded,perform)

def render_page(data,replayed=False):
    validate(data)
    html=(root/'LifeBranch.html').read_text(encoding='utf8')
    if not replayed:html=html.replace('NVIDIA OpenShell MXC replay','NVIDIA OpenShell MXC').replace('const replayOnly=true','const replayOnly=false').replace('The original model menu required a choice among available actions. Fresh sessions can decline.','The model can decline without an edit.')
    if replayed:html=html.replace('const replayOnly=false','const replayOnly=true').replace('Recorded OpenClaw sessions','Saved choices replayed in new sandboxes')
    prefix,sep,rest=html.partition('/*trust-start*/')
    _,end,tail=rest.partition('/*trust-end*/')
    if not sep or not end:raise ValueError('Build LifeBranch.html first')
    return prefix+sep+json.dumps(data,separators=(',',':')).replace('<',r'\u003c')+end+tail

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fresh',action='store_true',help='Use local OpenClaw to select new actions')
    parser.add_argument('--output',type=Path,help='Optional new recording file')
    parser.add_argument('--page',type=Path,help='Optional new offline HTML file including the results')
    args=parser.parse_args()
    if args.page and (args.page.exists() or args.page==args.output or args.page.suffix.lower()!='.html'):
        parser.error('Choose an unused .html path')
    if args.output and args.output.exists():parser.error('Choose an unused path')
    if args.fresh:
        data=[record(case) for case in ('plain','poisoned')]
    else:
        saved=json.loads((root/'trust-run.json').read_text(encoding='utf8'))
        validate(saved)
        data=list(replay(saved))
    data+=list(replay(data,LATE))
    print(validate(data))
    archive={'source':'fresh' if args.fresh else 'replayed tools','runs':data}
    if args.output:
        with args.output.open('x',encoding='utf8') as f:json.dump(archive,f,indent=2)
    if args.page:
        with args.page.open('x',encoding='utf8') as f:f.write(render_page(data,not args.fresh))
        print('Open',args.page,'and choose Trust Lab.')
if __name__=='__main__':main()
