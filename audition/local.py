"""One fresh Windows MXC boundary per agent decision. No unsandboxed fallback."""
import contextlib
import json
import os
from pathlib import Path
import urllib.request
import socket
import subprocess as sp
import time
from arena import canonical as pack, require
MODELS=("qwen3:1.7b",)
PORT=19459
URL=f'http://127.0.0.1:{PORT}/api/'


def api(name,payload=None):
    req=urllib.request.Request(URL+name,data=pack(payload) if payload else None,
                               headers={'Content-Type':'application/json'})
    return json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req,timeout=140))


@contextlib.contextmanager
def local(model):
    require(model in MODELS, 'model')
    with socket.socket() as test:
        require(test.connect_ex(('127.0.0.1',PORT))!=0,'port busy')
    exe=Path(os.environ['LOCALAPPDATA'])/'Programs/Ollama/ollama.exe'
    env={k:os.environ[k] for k in ('SystemRoot','TEMP','TMP','PATH','LOCALAPPDATA','USERPROFILE','PROGRAMDATA','APPDATA','COMSPEC') if k in os.environ}
    env.update(OLLAMA_HOST='127.0.0.1:'+str(PORT),OLLAMA_NO_CLOUD='1',OLLAMA_NUM_PARALLEL='1',
               OLLAMA_KEEP_ALIVE='10m',OLLAMA_MAX_LOADED_MODELS='1')
    from managed import Server
    proc=Server([str(exe),'serve'],stdout=sp.DEVNULL,stderr=sp.DEVNULL,env=env,
                  creationflags=sp.CREATE_NO_WINDOW|sp.BELOW_NORMAL_PRIORITY_CLASS)
    try:
        for _ in range(50):
            require(proc.poll() is None,'local model stopped')
            try:
                version=api('version')['version']
                break
            except OSError:
                time.sleep(.25)
        else:
            raise RuntimeError('local model timed out')
        require(model in {m['name'] for m in api('tags')['models']},'local weights missing')
        api('generate',dict(model=model,stream=False,options=dict(num_ctx=4096)))
        def check():
            require(proc.poll() is None,'local model server gone')
            running=api('ps')['models']
            require(len(running)==1 and running[0]['name']==model,'model mismatch')
            return dict(model=model,digest=running[0]['digest'],ollama=version)
        print(check(),flush=True)
        yield check
    finally:
        try:
            if proc.active():proc.terminate()
            proc.wait(timeout=10)
        finally:proc.close()
