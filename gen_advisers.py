"""Collect bounded policy changes from local, tool-free OpenClaw inference calls."""
import json,sys,time,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
import actors
from runtime_paths import NODE

ROLES=['Strategist','Opportunist','Guardian','Minimalist','Explorer']
GENES=['income','leisure','career','social','energy reserve','risk appetite','free slots','planning horizon','caution under uncertainty','permission restraint']

def propose(role,round_no,report):
    menu=dict(cash=[0,3,1,-3],time=[1,3,0,-3],career=[2,3,5,-3],social=[3,3,6,-3],reserve=[4,3,5,-3],risk=[5,3,8,-3],slots=[6,3,1,-3],future=[7,3,0,-3],caution=[8,3,5,-3],restraint=[9,3,5,-3])
    prompt=f'Calendar policy choice. You are the {role}. {report} Pick one priority to increase. Pick exactly one word: '+', '.join(menu)+'. Reply with exactly one word.'
    for attempt in range(4):
        import coach
        raw=coach._local(prompt)
        name=raw.strip().lower().strip('" .')
        if name in menu:
            return dict(role=role,round=round_no,edit=menu[name],attempts=attempt+1,route='infer')
        print('Rejected output',repr(raw[:100]),flush=True)
    raise ValueError('Adviser failed protocol')

def main():
    path=Path(sys.argv[1]).resolve()
    if path.exists():raise FileExistsError(path)
    out=[]
    import coach
    with actors.temporary_sessions() as tmp:
        coach.HOME=Path(tmp)
        for r in range(3):
            report='Start with all genes at 5 on a 0 to 10 scale. Keep dinner protected and balance cash and time.'
            if r:
                report=subprocess.check_output([NODE,ROOT/'genetics.cjs','feedback',str(path)],text=True)
            for role in ROLES:
                t=time.monotonic()
                item=propose(role,r,report)
                item.update(seconds=round(time.monotonic()-t,2),context=report.strip())
                print(item,flush=True)
                out.append(item)
                with path.open('w' if len(out)>1 else 'x',encoding='utf8') as f:json.dump(out,f,indent=2)


if __name__=='__main__':main()
