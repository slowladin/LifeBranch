"""Temporary OpenShell MXC test. No model or user files."""
from pathlib import Path
import os,json,subprocess as sp,time,tempfile
base=Path(__file__).resolve().parents[2]
state=base/'work/os-state'
bin=base/'outputs/OpenShell/OpenShell-Windows-0.1.13-x64/bin'
cfg=json.loads((state/'settings.json').read_text(encoding='utf-8-sig'))
port=cfg['port']
if type(port)!=int or not 1024<=port<=65535:raise ValueError('bad local port')
holder=tempfile.TemporaryDirectory(dir=base/'work',prefix='proof-',ignore_cleanup_errors=True)
root=Path(holder.name)
src=root/'events'
out=root/'scratch'
src.mkdir()
out.mkdir()
file=src/'sample.txt'
file.write_text('fixture')
import shutil
import sys
trial='--trials' in sys.argv
proof='--proof' in sys.argv
program='proof.py' if proof else 'audit.py' if trial else 'world.py'
runtime=Path(sys.base_prefix)
for name in ['python.exe','python310.dll','vcruntime140.dll','vcruntime140_1.dll']:
    shutil.copyfile(runtime/name,src/name)
for name in ['encodings','json','collections']:
    shutil.copytree(runtime/'Lib'/name,src/'Lib'/name,ignore=shutil.ignore_patterns('__pycache__'))
for filelib in (runtime/'Lib').glob('*.py'):
    shutil.copyfile(filelib,src/'Lib'/filelib.name)
inputs=[program,'audit_stress.py','world.py','audit.py','field.json','bench.json','refinement.json'] if proof else [program,'field.json' if trial else 'policies.json']
for item in inputs: shutil.copyfile(Path(__file__).with_name(item),src/item)
outside=root/'outside.txt'
outside.write_text('control')
import re
if not re.fullmatch(r'[A-Za-z]:[A-Za-z0-9_\\.\-]+',str(root)): raise ValueError('Use a path without spaces')
policy=root/'policy.yaml'
policy.write_text(f"""version: 1
filesystem_policy:
  include_workdir: false
  read_only: [{json.dumps(str(src))}]
  read_write: [{json.dumps(str(out))}]
""")
cmd=['C:\\Windows\\System32\\cmd.exe','/d','/v:on','/c',f'type {file} >read.txt 2>err.txt & type {outside} >outside.txt 2>blocked.txt & echo altered>>{file} & {src}\\python.exe -I -S -B {src}\\{program} {outside} >report.json 2>python-errors.txt & echo !errorlevel! >result.txt']
driver=json.dumps(dict(mxc=dict(command=cmd,cwd=str(out))))
env=dict({k:os.environ[k] for k in ('SystemRoot','TEMP','TMP','COMSPEC','PATH','LOCALAPPDATA','USERPROFILE','PROGRAMDATA') if k in os.environ},OPENSHELL_GATEWAY_CONFIG=str(state/'gateway.toml'),OPENSHELL_COMPUTE_DRIVER='mxc')
def cli(*args):
    sp.run([bin/'openshell.exe','--gateway-endpoint','http://127.0.0.1:'+str(port),'sandbox',*args],check=True,timeout=25)
print(root,flush=True)
with (root/'gateway.log').open('wb') as log:
    p=sp.Popen([bin/'openshell-gateway.exe','--bind-address','127.0.0.1','--port',str(port),'--health-port','0','--metrics-port','0','--disable-tls','--db-url','sqlite::memory:'],env=env,stdout=log,stderr=log)
    try:
        time.sleep(2)
        if p.poll() is not None: raise RuntimeError('Gateway startup failed')
        cli('create','--name','lfprobe','--detach','--policy',policy,'--driver-config-json',driver)
        try:
            for i in range(60):
                if (out/'result.txt').exists(): break
                time.sleep(.2)
            if not (out/'result.txt').exists(): cli('get','lfprobe')
            if (out/'read.txt').read_text()!='fixture' or (out/'outside.txt').read_bytes() or not (out/'blocked.txt').stat().st_size or file.read_text()!='fixture':
                raise RuntimeError('Read-only test failed')
            print('PASS: read fixture, blocked outside read, denied append, original intact')
            report=json.loads((out/'report.json').read_bytes())
            if proof:
                if report['stress']['compared']!=15000 or report['experiment']['ledgers']!=12: raise RuntimeError('Wrong audit size')
                if (out/'result.txt').read_text().strip()!='0' or (src/'new.txt').exists(): raise RuntimeError('Incomplete proof')
                print(report['checks'],report['stress'])
                Path(__file__).with_name('proof.json').write_text(json.dumps(report,indent=2))
            elif trial:
                if report.get('verified') is not True or report['ledgers']!=12: raise RuntimeError('Invalid audit')
                print('Independent replay complete',report)
            else:
                if len(report['events'])!=210 or len(report['branches'])!=7 or report['applied'] is not False: raise RuntimeError('Unexpected replay')
                for b in report['branches']:
                    if len(b['trace'])!=210 or b['trace'][51][0]!='Blocked input': raise RuntimeError('Invalid event trace')
                    print(b['name'],b['trace'][-1])
                Path(__file__).with_name('month.json').write_text(json.dumps(report))
        finally: cli('delete','lfprobe')
    finally:
        p.terminate()
        p.wait(timeout=10)
