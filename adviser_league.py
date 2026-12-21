"""Three rounds of role and feedback inheritance. Only synthetic summaries leave the engine."""
import json,sys,time,subprocess
from pathlib import Path
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from gen_advisers import propose
from runtime_paths import NODE
import actors,coach

def main():
    path=Path(sys.argv[1]).resolve()
    entries=[]
    with path.open('x') as f:f.write('[]')
    with actors.temporary_sessions() as tmp:
        coach.HOME=Path(tmp)
        for generation in range(3):
            tasks=json.loads(subprocess.check_output([NODE,root/'adviser_league.cjs',path]))['tasks']
            for task in tasks:
                start=time.monotonic()
                a=propose(task['role'],generation,task['context'])
                a.update(context=task['context'],seconds=round(time.monotonic()-start,2))
                print(generation,a['role'],a['edit'],flush=True)
                entries.append(a)
                path.write_text(json.dumps(entries,indent=2),encoding='utf8')
    subprocess.run([NODE,root/'adviser_league.cjs',path],stdout=subprocess.DEVNULL,check=True)
if __name__=='__main__':main()
