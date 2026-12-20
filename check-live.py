import sys,subprocess as sp,threading
from pathlib import Path
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
import serve
original=serve.review
calls=[]
def stub(x,run):
    assert x['weights']==[30,30,20,20]
    calls.append((x,run))
    if len(calls)==1:raise RuntimeError('intentional refusal')
    assert calls[0]==calls[1]
    return original(x,run)
serve.review=stub
with serve.create() as s:
    th=threading.Thread(target=s.serve_forever,daemon=True)
    th.start()
    try: sp.run(['node',root/'browser-check.cjs','http://'+s.host+'/'],check=True,timeout=500)
    finally:s.shutdown()
assert not Path(s.sessions.name).exists()
