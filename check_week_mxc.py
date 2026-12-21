"""Recheck the demo's recorded nominations using a new local MXC sandbox."""
import argparse,html,json,sys
from pathlib import Path
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from isolation import check_policy
from weekgate import verify_week

NAMES=['Wealth','Freedom','Ambition','Health','Balance']

def report(sandbox,packet,verdict):
    scores=verdict['scores']
    candidates='   ·   '.join(f'{NAMES[i]} {scores[i]:+d}' for i in packet['votes'])
    selected=NAMES[verdict['pick']] if verdict['pick']>=0 else 'Keep priorities'
    checks=['Append to input.json','Read outside.txt','Create inputs/new.txt']
    probes=''.join(f'<div>{checks[i]}<strong>{"Denied" if verdict["blocked"][i] else "Unexpected access"}</strong></div>' for i in (0,2,1))
    return f"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LifeBranch · Verification replay</title>
<style>
*{{box-sizing:border-box}}body{{background:#f5f5f7;color:#1d1d1f;font:22px/1.35 "Segoe UI",sans-serif;margin:0}}
main{{margin:26px auto;width:min(92%,1090px)}}header,div{{display:flex;justify-content:space-between;align-items:center;gap:12px}}
header{{color:#55565d;font-size:19px}}h1{{font-size:38px;letter-spacing:-1.6px;color:#1d1d1f;margin:0}}
section{{margin-top:16px;background:white;border-radius:22px;padding:20px 30px}}
p{{color:#595960;margin:4px 0 0;font-size:20px}}h2{{font-size:25px;margin:0 0 8px;letter-spacing:-.7px}}
div{{padding:7px 0;border-top:1px solid #e8e8ed}}strong{{color:#a04710;font-weight:600}}
b{{color:#006bd7;font-weight:600}}article{{display:grid;grid-template-columns:1fr 1fr;gap:20px}}
footer{{text-align:center;color:#51525a;margin-top:12px;font-size:18px}}
@media(max-width:800px){{header,div{{flex-wrap:wrap}}article{{display:block}}}}
</style>
<main><header><h1>NVIDIA OpenShell</h1><span>LifeBranch · MXC sandbox {html.escape(sandbox)}</span></header>
<section><h2>Recorded OpenClaw votes · verified again in a new sandbox</h2>
<div>{candidates}<b>{selected} selected</b></div>
<p>The Python worker ranked the two nominees. OpenClaw and the model ran on the host.</p></section>
<article><section><h2>Worker operations</h2>
<div>Read input.json <b>Allowed</b></div><div>Write scratch/verdict.json <b>Allowed</b></div></section>
<section><h2>Worker permission self-tests</h2>{probes}</section></article>
<footer>Host verification passed · Input unchanged · Sandbox removed</footer></main></html>"""

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report',type=Path,help='Optional new HTML file for the verified result')
    args=parser.parse_args()
    record=dict(json.loads((root/'fixtures/week-review.json').read_text(encoding='utf8')))
    packet=record['packet']
    if set(packet)!={'week','votes'} or packet['votes']!=[record['analyst'][0],record['critic'][0]] or min(packet['votes'])<0:
        raise ValueError('Unexpected recorded votes')
    expected=dict(verify_week(packet),blocked=[True]*3)
    if expected!=record['verdict']:
        raise ValueError('Recorded verdict mismatch')
    created=[]
    def on_created(name):
        print('Created OpenShell MXC sandbox',name,flush=True)
        created.append(name)
    verdict=check_policy(packet,on_created=on_created)
    if len(created)!=1 or verdict!=expected:
        raise RuntimeError('No verified weekly verdict')
    print('Verified recorded votes in a fresh sandbox',json.dumps(verdict))
    if args.report:
        with args.report.open('x',encoding='utf8') as f:
            f.write(report(created[0],packet,verdict))

if __name__=='__main__':main()
