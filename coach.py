"""Local inference adapter. Only bounded integer arrays reach the model."""
import json, os, re, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
OC = HERE.parent / 'OpenClaw'
NODE = OC / 'node-v24.24.0-win-x64' / 'node.exe'
HOME = HERE.parents[1] / 'work' / 'lifebranch-coach'
MODEL = 'ollama/qwen3:1.7b'

def vector(values, bounds):
    if type(values) is not list or len(values) != len(bounds):
        raise ValueError('bad vector')
    for x,(lo,hi) in zip(values,bounds):
        if type(x) is not int or not lo <= x <= hi:
            raise ValueError('bad integer')
    return values

def check(payload):
    if type(payload) is not dict or set(payload) != {'goal','parent','result','missed'}:
        raise ValueError('unexpected fields')
    vector(payload['goal'], [(0,100)]*4)
    vector(payload['parent'], [(0,10)]*5+[(0,3)])
    vector(payload['result'], [(-6000,7000),(0,45),(0,350),(0,350)])
    vector(payload['missed'], [(0,30)]*3)
    return payload

def propose(payload):
    check(payload)
    prompt = """Design a new strategy for a fictional 5-day calendar. Output ONLY a JSON array of SIX small integers [cash,time,career,social,reserve,rule]. First four weights are 0..10. Reserve is 0..10 hundreds of dollars. Rule must be 0,1,2 or 3. Rule 0 normal, 1 save two hours until offer four, 2 skip costs over $60, 3 skip unpaid activities of 3 or more hours. Accept if cashWeight*dollars + 20*(careerWeight*points + socialWeight*connections - timeWeight*hours)>0. Goal importance is [money,free time,career,social]. Parent result is change in those four metrics over the last five days. Missed counts are [time limit,cash limit,low value]. Improve the parent's strategy for the goal, change at least one weight. No explanation.
"""
    numeric=' '.join(k + ': ' + ', '.join(map(str,payload[k])) + '.' for k in ('goal','parent','result','missed'))
    raw=_local(prompt + numeric + ' Return only your new six integers as one JSON array.')
    match = re.fullmatch(r'(?:\x60{3}(?:json)?\s*)?(\[[\d,\s]+\])(?:\s*\x60{3})?', raw)
    if not match:
        return vector(json.loads(raw)['weights'],[(0,10)]*5+[(0,3)])
    return vector(json.loads(match.group(1)),[(0,10)]*5+[(0,3)])


def _local(prompt):
    home = str(HOME)
    env = {k:os.environ[k] for k in ('SystemRoot','TEMP','TMP','COMSPEC') if k in os.environ}
    env.update(OPENCLAW_HOME=home,HOME=home,USERPROFILE=home,
               PATH=str(NODE.parent)+';'+os.environ['SystemRoot']+'\\System32',
               OLLAMA_API_KEY='ollama-local',OLLAMA_HOST='127.0.0.1:11434',
               NO_PROXY='localhost,127.0.0.1')
    r = subprocess.run([NODE, OC/'node_modules/openclaw/openclaw.mjs','infer','model','run',
                        '--local','--model',MODEL,'--thinking','off','--json','--prompt',
                        prompt+' /no_think'],
                       env=env,cwd=HERE,capture_output=True,timeout=65,check=True)
    obj = json.loads(r.stdout)
    if (obj['provider'],obj['transport'],obj['model']) != ('ollama','local','qwen3:1.7b'):
        raise ValueError('unexpected provider')
    raw = obj['outputs'][0]['text'].strip()
    return raw

if __name__ == '__main__':
    print(json.dumps(propose(json.loads(sys.stdin.read()))))
