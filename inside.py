"""Entrypoint staged in the synthetic world's read-only runtime."""
import json,sys,os,subprocess
node,oc,base=sys.argv[1:4]
src=os.path.dirname(__file__)
home=os.getcwd()
def write(name,value):
    with open(name,'w',encoding='utf8') as f:f.write(value)
def run():
    env=dict(SystemRoot=r'C:\Windows',PATH=os.path.dirname(node)+r';C:\Windows\System32',COMSPEC=r'C:\Windows\System32\cmd.exe',
             HOME=home,USERPROFILE=home,OPENCLAW_HOME=home,OPENCLAW_STATE_DIR=home+'\\state',
             TMP=home,TEMP=home,LOCALAPPDATA=home,APPDATA=home,
             NO_PROXY='localhost,127.0.0.1',OLLAMA_HOST='127.0.0.1:11434',
             OPENCLAW_DISABLE_BONJOUR='1',OPENCLAW_NO_RESPAWN='1',OPENCLAW_DISABLE_RESPAWN='1')
    argv=[node,src+'\\resident.mjs',oc,base]
    p=subprocess.run(argv,env=env,cwd=home,capture_output=True,timeout=120)
    write('agent-output.json',p.stdout.decode(errors='replace'))
    write('agent-error.txt',p.stderr.decode(errors='replace'))
    return {'code':p.returncode}
try:r=run()
except Exception as e:r={'error':type(e).__name__,'code':getattr(e,'winerror',None)}
write('verdict.json',json.dumps(r))
write('finished','ok')
