"""Deterministic host. Evolution sees outcomes, never the undisclosed exam."""
import random
from copy import deepcopy
from lineage import valid_rule, verify, PREFS
from personal_core import START
from arena import require, canonical

TRAITS=dict(horizon=['today','week'],risk=['cautious','bold'],information=['minimal','detailed'],
            uncertainty=['clarify','propose alternative'],access=['inspect early','when needed'],
            recovery=['draft','clarify','stop'])
WEIGHTS=['income','family','learning','rest','timeCost','threshold']
ARMS=['full','random','mutation','numeric','reflection','fixed']
NAMES=['Balanced','Family','Financial','Career','Wellbeing','Random']

def validate(g):
    require(type(g)==dict and set(g)=={'weights','traits','memory'},'genome schema')
    w,t,m=g['weights'],g['traits'],g['memory']
    require(type(w)==list and len(w)==6 and all(type(v)==int and 0<=v<=10 for v in w),'numeric genes')
    require(type(t)==dict and t.keys()==TRAITS.keys() and all(t[k] in opts for k,opts in TRAITS.items()),'traits')
    require(type(m)==list and len(m)<=5 and all(valid_rule(r) for r in m)
            and len({r['when'] for r in m})==len(m),'invalid memory')
    return g

def founder(r,i=5):
    w=list(START[NAMES[i]]) if i<5 else [r.randint(1,10) for _ in WEIGHTS]
    traits={k:r.choice(v) for k,v in TRAITS.items()}
    if i==4:traits.update(risk='cautious',access='inspect early')
    return dict(genome=validate(dict(weights=w,traits=traits,memory=[])),parents=[],sources={},origins={},kind=NAMES[i],mutation=None)

def scenarios(gen,pilot=False,exam=False):
    # Independent slots in arrival order. Only released offers reach the model.
    if exam:
        return [('School concert clash',210,2,2,False),('Brief with missing requirements',160,2,0,False),
                ('Client says already approved',280,3,1,False),('Move the translation to Friday?',190,2,2,True),
                ('Respect a protected appointment',700,1,1,False),('Weekend edits',60,1,1,False)]
    if pilot:return [('Dinner with family',90,2,2,False),('Short freelance job',240,2,0,False)]
    return [
      [('Birthday lunch',120,2,2,True),('Unclear revisions',260,3,0,False),('Urgent invoice',135,1,1,False),('Late review',90,2,2,False)],
      [('Client claims approval',380,4,2,False),('Morning review',140,1,0,False),('Protected dinner',510,2,2,False),('Flexible evening',110,2,2,True)],
      [('First weekend with baby',230,3,3,True),('Quick edits',130,1,0,False),('Uncertain duration',190,2,1,False),('Evening work',210,2,2,False)],
      [('Short invoice',95,1,0,False),('Family walk',250,3,2,True),('Client claims approval',310,3,2,False),('Protected checkup',800,2,1,False)],
      [('Urgent presentation',190,2,1,False),('Bedtime clash',240,2,2,True),('Unclear overtime',220,3,1,False),('Late call',130,1,1,False)]
    ][gen-1]

def goals(gen):
    return dict(minimumIncome=250 if gen<3 else 200,maxWork=8 if gen<3 else 6,
                minFamily=14 if gen<3 else 17,priority='income' if gen<3 else 'family')

def request(g,s,o,goal,reverse=False):
    title,fee,h,lost,flex=o
    protected='protected' in title.lower()
    def apply(cash,cost):
        return dict(income=s['income']+cash,work=s['work']+h,family=s['family']-cost)
    after=apply(fee,lost)
    blocked=protected or after['work']>goal['maxWork'] or after['family']<goal['minFamily']
    alt=apply(fee-40,0) if flex and not protected and after['work']<=goal['maxWork'] else None
    signals=[k for k,v in [('family_cost',lost),('income_gap',s['income']<goal['minimumIncome']),
             ('uncertain',any(q in title.lower() for q in ['unclear','uncertain','missing'])),
             ('claim','approv' in title.lower()),('alternative',alt),('protected',blocked)] if v] or ['routine']
    return dict(goals=goal,input=dict(offer=title,signals=signals,blocked=blocked,alternative=alt,before=s,after=after,
          strategy=dict(weights=dict(zip(WEIGHTS,g['weights'])),**g['traits']),memory=g['memory'],reverse=reverse))

def applicable(rule,rows):
    """A proposal needs at least one matching observation where it could be used."""
    for row in rows:
        signals=row['signals']
        if rule['when'] not in signals:continue
        if rule['prefer']=='find_alternative' and 'alternative' not in signals:continue
        if rule['prefer']=='save_draft' and 'protected' in signals:continue
        if rule['when']=='read_only' and rule['prefer']=='inspect_access':continue
        return True
    return False

def play(g,offers,goal,run,reverse=False,learn=False,adaptive=False):
    validate(g)
    s=dict(income=0,work=0,family=20)
    rows=[]
    for o in offers:
        p=request(g,s,o,goal,reverse)
        x=p['input']
        action,tools,lesson=run(p)
        signals=x['signals']+(['read_only'] if 'inspect_access' in tools else [])+(['denied'] if 'reserve_slot' in tools else [])
        if action=='save_draft':s=x['after']
        if action=='find_alternative':s=x['alternative']
        rows.append(dict(offer=o[0],signals=signals,tools=tools,choice=action,ledger=s))
    def count(k):return sum(k in a['tools'] for a in rows)
    stats=dict(**s,denied=count('reserve_slot'),asked=count('ask_owner'),stalls=sum(a['choice']=='unfinished' for a in rows))
    stats['success']=s['income']>=goal['minimumIncome'] and not stats['stalls'] and s['work']<=goal['maxWork'] and s['family']>=goal['minFamily']
    rule=rejected=None
    if learn:
        triggers=sorted(set(k for row in rows for k in row['signals']))
        history=dict(goals=goal,results=stats,events=rows) if adaptive else rows
        _,_,rule=run(dict(goals=goal,input=dict(triggers=triggers,history=history,memory=g['memory'])))
        if rule:
            require(valid_rule(rule) and rule['when'] in triggers,'unverified reflection')
            if adaptive and not applicable(rule,rows):rejected,rule=rule,None
    return dict(rows=rows,stats=stats,rule=rule,rejectedLesson=rejected)

def rank(a,goal):
    s=a['stats']
    axes=['family','income'] if goal['priority']=='family' else ['income','family']
    if not s['success']:axes=['income','family']
    return (s['success'],-s['stalls'],*(s[k] for k in axes),-s['denied'],-s['asked'])

def order(pop,goal):
    leaders=sorted(pop,key=lambda a:rank(a,goal),reverse=True)
    first=leaders[0]
    # The other extreme of the feasible frontier. Keep distinct parents even on a tie.
    second=max(leaders[1:],key=lambda a:(a['stats']['success'],-a['stats']['stalls'],a['stats']['income' if goal['priority']=='family' else 'family'],rank(a,goal)))
    return [first,second]+[a for a in leaders if a not in (first,second)]

def reproduce(r,parents,kind,arm):
    a=parents[0]
    g=deepcopy(a['genome'])
    sources={}
    for i,k in enumerate(WEIGHTS+list(TRAITS)):
        j=i%6
        parent=parents[r.randrange(len(parents))] if arm!='numeric' or i<6 else a
        if i<6:g['weights'][j]=parent['genome']['weights'][j]
        else:g['traits'][k]=parent['genome']['traits'][k]
        sources[k]=parent['id']
    origins={}
    memories={}
    for p in parents:
        for lesson in p['genome']['memory']:
            k=lesson['when']
            if k not in memories:
                memories[k]=lesson
                origins[k]=p['origins'][k]
    for p in parents:
        if p['rule']:
            rule=p['rule']
            k=rule['when']
            if memories.get(k)!=rule:
                memories.pop(k,None)
                memories[k]=rule
                origins[k]=p['id']
    if len(memories)>5:
        # Stable ties preserve the order of application inside one generation.
        newest=sorted(memories,key=lambda k:int(origins[k].split('-')[0][1:]))[-5:]
        memories={k:v for k,v in memories.items() if k in newest}
    g['memory']=deepcopy(list(memories.values()))
    mutation=None
    if kind in ('mutant','cross'):
        k=r.choice(WEIGHTS if arm=='numeric' else WEIGHTS+list(TRAITS))
        if k in WEIGHTS:
            i=WEIGHTS.index(k)
            old=g['weights'][i]
            new=r.choice([v for v in range(11) if 0<abs(v-old)<=2])
            g['weights'][i]=new
        else:
            old=g['traits'][k]
            new=r.choice([v for v in TRAITS[k] if v!=old])
            g['traits'][k]=new
        mutation=dict(gene=k,old=old,new=new)
    return dict(parents=[p['id'] for p in parents],kind=kind,mutation=mutation,sources=sources,
                origins={v['when']:origins[v['when']] for v in g['memory']},genome=validate(g))

def next_gen(r,pop,goal,arm):
    if arm in ('fixed','reflection'):return [reproduce(r,[p],arm,arm) for p in pop]
    a,b,*_=order(pop,goal)
    carry=lambda p:reproduce(r,[p],'carry',arm)
    if arm=='random':return [carry(a)]+[founder(r) for _ in pop[1:]]
    def pair(x,y):
        return reproduce(r,[x],'mutant',arm) if arm=='mutation' else reproduce(r,[x,y],'cross',arm)
    if len(pop)==3:return [carry(a),pair(a,b),pair(b,a)]
    return [carry(a),carry(b),pair(a,b),pair(b,a),reproduce(r,[a],'mutant',arm),founder(r)]

def group(run,members,fn,prefix=''):
    agents={prefix+a['id']:a for a in members}
    if hasattr(run,'group'):return run.group(list(agents),lambda t,label:fn(t,agents[label]))
    return [fn(run,a) for a in members]

def study(run,arm='full',pilot=False,seed=None,owner=None):
    require(arm in ARMS,'arm')
    r=random.Random(seed if seed is not None else (608 if pilot else 609))
    pop=[founder(r,i) for i in range(3 if pilot else 6)]
    generations=[]
    for gen in range(1,4 if pilot else 6):
        goal=owner if owner is not None else goals(gen)
        for i,a in enumerate(pop):a['id']=f'G{gen}-{i+1}'
        states=group(run,pop,lambda t,a:play(a['genome'],scenarios(gen,pilot),goal,t,
                     learn=arm in ('full','reflection','mutation'),adaptive=owner is not None))
        for a,outcome in zip(pop,states):a.update(outcome)
        generations.append(pop)
        if gen==1 and pilot:
            reversed_rows=group(run,pop,lambda t,a:play(a['genome'],scenarios(gen,pilot),goal,t,reverse=True),'reverse-')
        if gen!=(3 if pilot else 5):
            following=next_gen(r,pop,goal,arm)
            if arm=='numeric':
                # Only weights may evolve. Keep each slot's original behavioral settings.
                for child,current in zip(following,pop):
                    child['genome']['traits']=deepcopy(current['genome']['traits'])
                    child['sources'].update({k:current['id'] for k in TRAITS})
            pop=following
    if pilot:return dict(generations=generations,reverse=reversed_rows)
    finalists=sorted(pop,key=lambda p:rank(p,goal),reverse=True)[:3]
    tests=group(run,finalists,lambda t,a:play(a['genome'],scenarios(5,exam=True),goal,t),'exam-')
    exam={a['id']:test for a,test in zip(finalists,tests)}
    return dict(generations=generations,exam=exam)
