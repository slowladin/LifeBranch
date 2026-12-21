"""Local, tool-free OpenClaw sessions for bounded numeric hypotheses only."""
import os, json, subprocess, re
from coach import OC, NODE, HOME, MODEL
from pathlib import Path
import tempfile
SESSION_ROOT=HOME/'council'
def temporary_sessions():
    global SESSION_ROOT
    HOME.mkdir(exist_ok=True,parents=True)
    holder=tempfile.TemporaryDirectory(dir=HOME,prefix='service-',ignore_cleanup_errors=True)
    SESSION_ROOT=Path(holder.name)
    return holder

def turn(run,role,prompt,timeout=85):
    if not re.fullmatch('[a-f0-9]{16}',run) or role not in ('analyst','critic'):
        raise ValueError('invalid session')
    root=SESSION_ROOT/run/role
    workspace=root/'workspace'
    workspace.mkdir(exist_ok=True,parents=True)
    config=root/'protocol.json'
    expected=json.dumps({
            'agents':{'defaults':{'workspace':str(workspace),'skipBootstrap':True,'model':{'primary':MODEL}}},'memory':{'search':{'enabled':False}},
            'tools':{'deny':['*'],'toolSearch':False},
            'skills':{'allowBundled':[]}
        })
    if config.exists():
        if config.is_symlink() or config.read_text(encoding='utf8')!=expected:raise RuntimeError('Unexpected role configuration')
    else:
        with config.open('x',encoding='utf8') as f:f.write(expected)
    env={k:os.environ[k] for k in ('SystemRoot','TEMP','TMP','COMSPEC') if k in os.environ}
    env.update(OPENCLAW_HOME=str(root),HOME=str(root),USERPROFILE=str(root),
               OPENCLAW_CONFIG_PATH=str(config),OPENCLAW_STATE_DIR=str(root/'state'),
               PATH=str(NODE.parent)+';'+os.environ['SystemRoot']+'\\System32',
               OLLAMA_API_KEY='ollama-local',OLLAMA_HOST='127.0.0.1:11434',
               NO_PROXY='localhost,127.0.0.1',OPENCLAW_DISABLE_BONJOUR='1')
    r=subprocess.run([NODE,OC/'node_modules/openclaw/openclaw.mjs','agent','--local',
                      '--session-id','lf-'+run+'-'+role,'--model',MODEL,'--thinking','off',
                      '--timeout',str(timeout),'--json','--message',prompt+' /no_think'],
                     env=env,cwd=workspace,capture_output=True,timeout=timeout+20)
    if r.returncode: raise ValueError('No valid agent reply')
    return json.loads(r.stdout)
