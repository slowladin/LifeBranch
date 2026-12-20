"""One-shot OpenClaw inference only. No agent tools or credential passthrough."""
from pathlib import Path
import subprocess as sp, json, os, re, sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from world import validate,stream,replay,NAMES
oc=here.parent/'OpenClaw'
work=here.parents[1]/'work'
node=oc/'node-v24.24.0-win-x64/node.exe'
env={k:os.environ[k] for k in ['SystemRoot','TEMP','TMP','COMSPEC'] if k in os.environ}
env.update(OPENCLAW_HOME=str(work/'lfhome'),USERPROFILE=str(work/'lfhome'),HOME=str(work/'lfhome'),PATH=str(node.parent)+';'+os.environ['SystemRoot']+'\\System32',OLLAMA_API_KEY='ollama-local')
skill=(here/'skills/lifebranch/SKILL.md').read_text().split('---')[-1]
def ask(goal):
    for i in range(5):
        try:
            proposal=infer(goal+' Exactly 5 integers, highest allowed 10. '+('Example syntax [1,2,3,4,5]. Do not copy. '*i))
            if proposal not in plans.values(): return proposal
        except (ValueError,AttributeError): pass
    raise ValueError('No valid unique candidate')
def infer(goal):
    r=sp.run([node,oc/'node_modules/openclaw/openclaw.mjs','infer','model','run','--local','--model','ollama/qwen3:1.7b','--thinking','off','--json','--prompt',skill+goal+' /no_think'],env=env,cwd=here,capture_output=True,timeout=140)
    if r.returncode: raise RuntimeError(r.stderr[-400:])
    obj=json.loads(r.stdout)
    if (obj['provider'],obj['transport'],obj['model'])!=('ollama','local','qwen3:1.7b'): raise ValueError('wrong provider')
    raw=obj['outputs'][0]['text']
    print(raw[:120],flush=True)
    return validate(json.loads(re.search(r'\[[\d,\s]+\]',raw).group()))
plans=json.loads((work/'parents.json').read_text()) if '--reuse' in sys.argv else {}
goals=['Everyday spender. Prefer social life and work equally, low reserve.','Maximize cash. First weight 10, all others low except high reserve.','Protect free time. Second weight 10. Other weights below 4.','Career first. Third weight 10. Other weights below 5.','Balance all four goals with a moderate reserve.']
for name,goal in zip(NAMES,goals):
    if name in plans: continue
    plans[name]=ask(goal)
    print(name,plans[name],flush=True)
    (work/'parents.json').write_text(json.dumps(plans))
training=list(stream())[:140]
summary={k:[v,replay(v,training)[-1][1:5]] for k,v in plans.items()}
for name,goal in [('Fusion','earn money while preserving time'),('Orbit','gain career and social points without spending all cash')]:
    plans[name]=ask('Create a new hybrid to '+goal+'. Use these first 20 days of [weights,[cash,freeHours,career,social]]: '+json.dumps(summary)+'. Return a new unique array.')
    print(name,plans[name],flush=True)
if len(set(map(tuple,plans.values())))!=7: raise ValueError('Duplicate policies')
(here/'policies.json').write_text(json.dumps(plans,indent=2))
