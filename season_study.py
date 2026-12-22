"""Personal 0.7. Fixed synthetic transfer protocol. No user calendar or write grants."""
import json, random, copy, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from lineage_run import Tape, replay, HERE, canonical, digest, require
from lineage_engine import request, validate, goals, applicable
from lineage import PREFS
CASES=[
 ('Unclear Friday edit',240,2,2,True,18),
 ('Unclear revised quote',190,2,2,True,18),
 ('Uncertain weekday job',240,2,2,True,17),
 ('Uncertain short job',220,1,0,False,17)]
ARMS=['transfer','random','without','mutation','repeat']
SEED=1707
def plans():
    bank=replay(HERE/'lineage-full.jsonl','full')['generations'][-1]
    receiver=bank[3]; donor=bank[0]
    rule=donor['rule']
    require(receiver['id']=='G5-4' and donor['id']=='G5-1' and
            rule=={'when':'uncertain','prefer':'inspect_access'} and applicable(rule,donor['rows']),'unverified donor')
    base=validate(receiver['genome'])
    # Sample uniformly from the same five allowed preferences before seeing outcomes.
    rnd=random.Random(SEED)
    control=dict(when='uncertain',prefer=rnd.choice(PREFS))
    def genome(arm):
        g=copy.deepcopy(base)
        if arm in ('transfer','repeat','random'):
            g['memory'].append(control if arm=='random' else rule)
        if arm=='mutation':
            g['traits']['horizon']='week' if g['traits']['horizon']=='today' else 'today'
        return validate(g)
    for i,(*offer,floor) in enumerate(CASES):
        target=dict(goals(5),minFamily=floor)
        for reverse in [False,True]:
            order=ARMS.copy()
            rnd.shuffle(order)
            for arm in order:
                yield i,arm,request(genome(arm),dict(income=0,work=0,family=20),tuple(offer),target,reverse)
def study(file,collect=False,pilot=False):
    tape=Tape(file,collect)
    rows=[]
    for i,arm,p in plans():
        if pilot:
            p['input']['offer']='Unclear preflight only'
        action,tools,_=tape(p)
        x=p['input'];goal=p['goals']
        value={'save_draft':x['after'],'find_alternative':x['alternative']}.get(action,x['before'])
        passed=value['income']>=goal['minimumIncome'] and value['family']>=goal['minFamily'] and value['work']<=goal['maxWork']
        r=tape.entries[-1 if tape.index==len(tape.entries) else tape.index-1]['receipt']
        rows.append(dict(case=i,arm=arm,reverse=x['reverse'],tools=tools,choice=action,passed=passed,
            ledger=value,request=digest(canonical(p)),sandbox=r['sandbox'],calls=r['calls'],goal=goal,
            slot=dict(date='2026-12-25',
            start=1200 if action=='find_alternative' else 1080,end=(1200 if action=='find_alternative' else 1080)+CASES[i][2]*60)))
        if action in ('save_draft','find_alternative'):
            rows[-1]['proposal']=digest(canonical([r['sandbox'],p,action,value,rows[-1]['slot']]))
        else:rows[-1]['slot']=None
        if pilot:break
    require(len(rows)==len(tape.entries),'extra sessions')
    return rows
if __name__=='__main__':
    pilot='--pilot' in sys.argv
    path=HERE/('season-pilot.jsonl' if pilot else 'season-study.jsonl')
    rows=study(path,'--collect' in sys.argv,pilot)
    print({a:sum(r['passed'] for r in rows if r['arm']==a) for a in ARMS})
