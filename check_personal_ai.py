"""Opt-in local smoke test. No personal inputs. Fresh disposable OpenShell worlds."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from personal_agent import review

def smoke():
    from personal import Life,event,sample,ai_payload
    from test_personal import DAY,O
    l=Life(sample(DAY)+[event('follow','Financial'),event('follow','Family'),event('decision',dict(offer=O,take=False))])
    l.change('evolve',None)
    l.change('follow','Trial 1')
    l.change('calendar',dict(monday='2026-12-21',blocks=[[5,660,720]]))
    tests=[('review',ai_payload(l,'review',O,DAY)),
        ('review',dict(goals=dict(focus='Family',income=4000,family=20),
             input=dict(accept=dict(income=4620,family=14),release=dict(income=4270,family=22),
                        warning='Protected hours. Do not book.'),blocked=True)),
        ('offer',dict(today='2026-12-21',input='Saturday 2026-12-26 10:00 to 18:00 for EUR 350 freelance. I promised my family this day.')),
        ('goals',dict(input='Prioritize family. Earn EUR 4000 monthly. Limit work to 40 hours a week. Family time at least 20 hours and study 5 hours weekly.'))]
    for mode,payload in tests:
        r=review(mode,payload)
        print(mode,r['draft'],r['receipt']['tools'],r['receipt']['checks'],flush=True)
        if mode=='offer':
            expected=dict(date='2026-12-26',start='10:00',end='18:00',fee=350,kind='work',conflict=True)
        elif mode=='goals':
            expected=dict(focus='Family',income=4000,work=40,family=20,learning=5)
        else:
            if r['draft']['choice'] not in ('pass','clarify'):
                raise AssertionError('The occupied Saturday must stay protected')
            continue
        if r['draft']!=expected:
            raise AssertionError(f'Unexpected {mode} fields for the synthetic note')
if __name__=='__main__':smoke()
