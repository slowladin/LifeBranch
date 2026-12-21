"""Read-only local dependency checks. Never downloads software or starts a model."""
import sys,json,http.client
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from runtime_paths import HERE,NODE,OC,BIN,STATE

def diagnose():
    yield 'Windows with CPython 3.10',sys.platform=='win32' and sys.version_info[:2]==(3,10)
    for name,p in [('Offline page',HERE/'LifeBranch.html'),('Node 24.24.0',NODE),
                   ('OpenClaw',OC/'node_modules/openclaw/openclaw.mjs'),('OpenShell CLI',BIN/'openshell.exe'),
                   ('OpenShell Gateway',BIN/'openshell-gateway.exe'),('MXC state',STATE/'gateway.toml')]:
        yield name,p.is_file()
    conn=http.client.HTTPConnection('127.0.0.1',11434,timeout=3)
    try:
        conn.request('GET','/api/tags')
        models=json.loads(conn.getresponse().read(1024*1024))['models']
        ready=any(x['name']=='qwen3:1.7b' for x in models)
    except Exception:ready=False
    finally:conn.close()
    yield 'Local Ollama with qwen3:1.7b',ready
if __name__=='__main__':
    ok=True
    for label,available in diagnose():
        print('[OK]' if available else '[MISSING]',label)
        ok=ok and available
    if not ok:
        print('See README.md for the AI kit layout and LIFEBRANCH_KIT_ROOT. For the offline planner open LifeBranch.html.')
        sys.exit(1)
