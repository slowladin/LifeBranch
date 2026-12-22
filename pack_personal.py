"""Build the portable Windows folder from a clean CPython 3.10 install with PyInstaller."""
import sys, subprocess, tempfile, shutil
from pathlib import Path
src=Path(__file__).resolve().parent
sys.path.insert(0,str(src))
from isolation import stage_runtime
if __name__=='__main__':
    if sys.version_info[:2]!=(3,10) or sys.platform!='win32':
        raise SystemExit('Build on Windows with Python 3.10')
    dest=Path(sys.argv[1]).resolve()
    if (dest/'LifeBranch-Personal').exists():raise SystemExit('Choose a new output directory')
    dest.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory(dir=dest,prefix='lb-build-') as tmp:
        temp=Path(tmp)
        tree=temp/'mxc-runtime'
        tree.mkdir()
        stage_runtime(tree,'inside.py')
        args=[sys.executable,'-I','-B','-m','PyInstaller','--onedir','--noupx','--name','LifeBranch-Personal',
              '--log-level','WARN','--distpath',str(dest),'--workpath',str(temp/'out'),'--specpath',str(temp)]
        for f in ('personal.html','personal.css','personal.js','personal-replay.js','personal-frontier.js','calendar.js','personal-agent.mjs','booking.mjs','personal-booking.js','booking-study.json','booking-approval.json','transfer-study.json','selection-study.json','transfer-approval.json'):
            args+=['--add-data',str(src/f)+';.']
        for f in ('lineage-data.js','lineage.css','personal-lineage.js','lineage.mjs','lineage_format.mjs','gateway-cases.json','gateway-resident.mjs','gateway-lineage.mjs','gateway.css','gateway-data.js','gateway.js','boundary.js','boundary.css','boundary-data.js','season.css','season-data.js','season.js','weekly.js','season-research.js','season-draft.json'):
            args+=['--add-data',str(src/f)+';.']
        subprocess.run(args+[str(src/'personal.py')],check=True,cwd=src)
        out=dest/'LifeBranch-Personal'
        shutil.copytree(tree,out/'_internal'/'mxc-runtime')
        shutil.copyfile(Path(sys.base_prefix)/'LICENSE.txt',out/'PYTHON-LICENSE.txt')
        shutil.copyfile(src/'With-AI.cmd',out/'With-AI.cmd')
        (out/'Demo-AI.cmd').write_text('@echo off\ncall "%~dp0With-AI.cmd" --demo\n',encoding='ascii')
        (out/'Demo.cmd').write_text('@echo off\ncd /d "%~dp0"\nLifeBranch-Personal.exe --demo\n',encoding='ascii')
        for doc in ('PERSONAL.md','LINEAGE.md','SEASON.md','BOUNDARY.md','GATEWAY.md','PERMISSIONS.md'):
            if doc in ('PERMISSIONS.md','GATEWAY.md'):
                text=(src/doc).read_text(encoding='utf8').replace('docs/lineage.html','Explore-generations.html')
                (out/doc).write_bytes(text.encode())
            else:shutil.copyfile(src/doc,out/doc)
        shutil.copyfile(src/'docs'/'lineage.html',out/'Explore-generations.html')
        print('Built',out)
