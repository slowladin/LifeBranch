"""Run a fixed Python worker inside a fresh, mandatory OpenShell MXC boundary."""
from pathlib import Path
import tempfile,subprocess as sp,os,sys,socket,time,json,shutil,re,secrets
from laboratory import evaluate
from runtime_paths import HERE,WORK,STATE,BIN

def check_policy(packet, *, on_created=None):
    if sys.version_info[:2]!=(3,10) or not (STATE/'gateway.toml').is_file():
        raise RuntimeError('OpenShell configuration unavailable')
    with tempfile.TemporaryDirectory(dir=WORK,prefix='lf-review-',ignore_cleanup_errors=True) as temp:
        return isolated(Path(temp),packet,on_created)

def isolated(root,packet,on_created=None):
    src=root/'inputs'
    out=root/'scratch'
    src.mkdir()
    out.mkdir()
    sentinel=root/'outside.txt'
    sentinel.write_text('fictional-control')
    raw=json.dumps(packet,allow_nan=False).encode()
    (src/'input.json').write_bytes(raw)
    cmd=stage_runtime(src,'laboratory.py',('audit.py','weekgate.py'))+[str(sentinel)]
    result=launch(root,cmd,[src],[out],on_created)
    if (src/'input.json').read_bytes()!=raw or (src/'new.txt').exists():raise RuntimeError('input modified')
    expected=dict(evaluate(packet),blocked=[True]*3)
    if json.dumps(result,sort_keys=True)!=json.dumps(expected,sort_keys=True):raise ValueError('verification mismatch')
    return result

def stage_runtime(src,script,extras=()):
    runtime=Path(sys.base_prefix)
    for name in ['python.exe','python310.dll','vcruntime140.dll','vcruntime140_1.dll']:
        shutil.copyfile(runtime/name,src/name)
    for lib in ['encodings','json','collections']:
        shutil.copytree(runtime/'Lib'/lib,src/'Lib'/lib,ignore=shutil.ignore_patterns('__pycache__'))
    for py in (runtime/'Lib').glob('*.py'):
        shutil.copyfile(py,src/'Lib'/py.name)
    for name in (script,*extras):
        shutil.copyfile(HERE/name,src/name)
    return [str(src/'python.exe'),'-I','-S','-B',str(src/script)]

def launch(root,cmd,readonly,writable,on_created=None,*,on_status=None,node_runtime=False,timeout=12,inspect_policy=None,denied_paths=(),inspect_driver=None):
    out=root/'scratch'
    policy=root/'review.yaml'
    policy.write_text('version: 1\nfilesystem_policy:\n  include_workdir: false\n  read_only: '+json.dumps(list(map(str,readonly)))+'\n  read_write: '+json.dumps(list(map(str,writable)))+'\n')
    if node_runtime:
        # Node imports USER32 during startup. Retain the MXC container's
        # handle isolation and prohibit both clipboard and input injection.
        with policy.open('a') as f:f.write('ui:\n  allow_graphical_ui: true\n  allow_input_injection: false\n')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    endpoint='http://127.0.0.1:'+str(port)
    env={k:os.environ[k] for k in ('SystemRoot','TEMP','TMP','COMSPEC','PATH','LOCALAPPDATA','USERPROFILE','PROGRAMDATA') if k in os.environ}
    env.update(OPENSHELL_GATEWAY_CONFIG=str(STATE/'gateway.toml'),OPENSHELL_COMPUTE_DRIVER='mxc')
    mxc={'command':cmd,'cwd':str(out)}
    if denied_paths:
        mxc['denied_paths']=[str(p) for p in denied_paths]
    driver=json.dumps({'mxc':mxc})
    if inspect_driver:inspect_driver(json.loads(driver))
    name='lf-'+secrets.token_hex(5)
    def cli(*args):
        return sp.run([BIN/'openshell.exe','--gateway-endpoint',endpoint,'sandbox',*args],
                      timeout=22,check=True,capture_output=True,env=env)
    def inspect(phase):
        if inspect_policy:
            p=sp.run([BIN/'openshell.exe','--gateway-endpoint',endpoint,'policy','get',name,'--full','-o','json'],
                     timeout=22,check=True,capture_output=True,env=env)
            inspect_policy(phase,json.loads(p.stdout))
    with (root/'gateway.log').open('wb') as log:
        proc=sp.Popen([BIN/'openshell-gateway.exe','--bind-address','127.0.0.1','--port',str(port),
                       '--health-port','0','--metrics-port','0','--disable-tls','--db-url','sqlite::memory:'],
                       env=env,stdout=log,stderr=log)
        try:
            for _ in range(70):
                if proc.poll() is not None:raise RuntimeError('Gateway exited')
                with socket.socket() as s:
                    s.settimeout(.12)
                    if s.connect_ex(('127.0.0.1',port))==0:break
                time.sleep(.1)
            else:raise TimeoutError('No gateway')
            cli('create','--name',name,'--detach','--policy',policy,'--driver-config-json',driver)
            try:
                if on_created is not None:on_created(name)
                inspect('before')
                for _ in range(int(timeout*10)):
                    if (out/'finished').exists() and (out/'finished').read_bytes()==b'ok':break
                    time.sleep(.1)
                else:
                    status=cli('get',name).stdout.decode(errors='replace')
                    raise RuntimeError('Worker incomplete '+str([x for x in status.splitlines() if 'Phase:' in x or 'Exit Code:' in x]))
                path=out/'verdict.json'
                if path.is_symlink() or path.stat().st_size>2048:raise ValueError('bad verdict')
                result=json.loads(path.read_bytes())
                inspect('after')
                if on_status is not None:
                    for _ in range(25 if inspect_policy else 1):
                        status=cli('get',name).stdout.decode(errors='replace')
                        if 'Phase: Completed' in status:break
                        time.sleep(.2)
                    on_status(name,status)
                return result
            finally:cli('delete',name)
        finally:
            proc.terminate()
            try:proc.wait(timeout=8)
            except sp.TimeoutExpired:proc.kill();proc.wait()
