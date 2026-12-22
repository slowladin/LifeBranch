"""Transient historical scenarios. Only a host-produced rule can cross into the journal."""
from personal_frontier import search
from personal_core import (START, KINDS, Ledger, breed, check, date, decide, features,
                           number, offer, options, recommend)

def prepare(value):
    check(type(value)==dict and set(value)==({'start','end','mode','rows','source'}|({'priorities'} if value.get('mode')=='priorities' else set())))
    check(value['source'] in ('Fictional month','Journal snapshot','Calendar','My decisions'))
    start,end=date(value['start']),date(value['end'])
    check(0<=(end-start).days<93,'Select between 1 and 93 days.')
    check(value['mode'] in ('learn','change','priorities'))
    rows=value['rows']
    check(type(rows)==list and 0<len(rows)<=650,'Add events or choose a range with up to 650 blocks.')
    fixed={}
    events=[]
    for i,r in enumerate(rows):
        check(type(r)==dict and set(r)=={'date','start','end','kind','fee','lost','take'})
        check(start<=date(r['date'])<=end and number(r['start'],1439)
              and number(r['end'],1440,r['start']+1) and type(r['take'])==bool)
        if r['kind']=='fixed':
            check(r['fee'] is None and r['lost']==0 and r['take'])
            fixed.setdefault(r['date'],[]).append((r['start'],r['end']))
            continue
        o={k:v for k,v in r.items() if k!='take'}
        if o['fee'] is None:o['fee']=0
        events.append((i,offer(dict(o,title='Replay')),r['take']))
    check(events,'Mark at least one decision as optional or add a missed opportunity.')
    check(len(events)<=250,'Use a shorter range with at most 250 optional decisions.')
    events.sort(key=lambda t:(t[1]['date'],t[1]['start'],t[0]))
    return events,fixed

def goal_gain(p,o,x):
    """Fixed owner objective in minute-equivalents, independent of candidate weights.
    Credit progress up to targets, give partial credit beyond them, charge for work.
    """
    a,b=x['accept'],x['skip']
    def progress(k,target):
        return min(target,a[k])-min(target,b[k])
    money=(o['fee']+3*progress('income',p['income']))*60//max(10,p['income']//120)
    family=a['family']-b['family']+3*progress('family',p['family']*60)
    study=a['learning']-b['learning']+3*progress('learning',p['learning']*60)
    rest=a['rest']-b['rest']
    gains=dict(Financial=money,Family=family,Career=study,Wellbeing=rest,Balanced=0)
    return sum(gains.values())+gains[p['focus']]-2*(a['work']-b['work'])

def fit(rows,mode,name,dates):
    # All rows are one-step counterfactuals on the owner's preceding history.
    # Split by day. Neither the ranking nor the RNG sees held-out choices.
    days=sorted(set(dates))
    if len(rows)<6 or len(days)<3:return None
    months=sorted({d[:7] for d in days})
    # Freeze boundaries from the schedule alone, before filtering for feasibility.
    # Avoid a one-day tail when a short range straddles a month boundary.
    split=[(i,j) for i in range(1,len(days)-1) for j in range(i+1,len(days))
           if dates[1]<days[i] and dates[-2]>=days[j]]
    if not split:return None
    preferred=[next(i for i,d in enumerate(days) if d.startswith(m)) for m in months[-2:]]
    if len(months)==3 and tuple(preferred) in split:i,j=preferred
    else:
        i,j=min(split,key=lambda pair:abs(pair[0]-len(days)*.5)+abs(pair[1]-len(days)*.75))
    cut1,cut2=days[i],days[j]
    train=[r for r in rows if r[0]<cut1]
    valid=[r for r in rows if cut1<=r[0]<cut2]
    test=[r for r in rows if cut2<=r[0]]
    if len(train)<2 or not valid or len(test)<2:return None
    def points(g,part):
        if mode=='learn':
            return sum(recommend(g,f)==take for _,f,take,_ in part)
        return sum(gain for _,f,_,gain in part if recommend(g,f))
    def score(g):
        return points(g,train),-sum(abs(x-y) for x,y in zip(g,START['Balanced']))
    pool,ancestry=breed([mode,train],score)
    # Stable tie break uses training rank only.
    g=max(pool,key=lambda genome:points(genome,valid))
    return dict(name=name,mode=mode,genes=list(g),tested=len(ancestry),train=len(train),
                matches=points(g,train),validation=len(valid),validScore=points(g,valid),
                holdout=len(test),hits=points(g,test),reference=points(START['Balanced'],test),
                real=sum(gain for _,_,take,gain in test) if mode=='change' else len(test),
                validationStart=cut1,testStart=cut2,**ancestry[g])

def starting_ledger(life,value):
    ledger=Ledger()
    if value['source']=='Journal snapshot':
        for item in life.history:
            if item['take'] and item['offer']['date']<value['start']:
                ledger.take(item['offer'])
    return ledger

from personal_season import weights

def replay_genes(life,trial):
    genes=dict(START)
    if life.active() not in genes:genes[life.active()]=life.genes[life.active()]
    if trial:genes[trial['name']]=tuple(trial['genes'])
    return genes

def scenario(life,value,private=None):
    events,fixed=prepare(value)
    p=life.p
    check(p,'Choose goals first.')
    samples=[]
    unknown=any(value['rows'][i]['fee'] is None for i,_,_ in events)
    def run(g):
        ledger=starting_ledger(life,value)
        steps=[]
        total=dict(net=0,work=0,family=0,learning=0,rest=0,minutes=0)
        for i,o,take in events:
            x=options(ledger,p,o,fixed)
            f=features(p,o,x)
            if g is None:
                if take:
                    check('Already busy' not in x['limits'],f'Row {i+1} overlaps a commitment. Check duplicates or mark it passed.')
                    check('Not enough planned family time' not in x['limits'] and 'Weekly time budget' not in x['limits'],
                          f'Row {i+1} exceeds available time. Check family displacement and baseline.')
                if not x['limits']:samples.append((o['date'],f,take,goal_gain(p,o,x)))
            else:take=decide(weights(g,o),f,x)
            if take:
                ledger.take(o)
                length=o['end']-o['start']
                total['net']+=o['fee']
                total[o['kind']]+=length
                total['family']-=o['lost']
                total['minutes']+=length
            steps.append(dict(take=take,limits=x['limits'],**total))
        return steps
    paths={'Reality':run(None)}
    if value['mode']=='priorities':
        genes=replay_genes(life,None)
        results,trials=search(life,value,events,fixed,starting_ledger(life,value),genes)
        if private is not None:private.update(trials)
        for name,g in genes.items():paths[name]=run(g)
        if results['front']:
            name=results['front'][0]['name']
            if name in trials:paths[name]=run(trials[name]['genes'])
        return dict(order=[i for i,_,_ in events],paths=paths,trial=None,priorities=results,
                    eligible=len(samples),fixed=len(value['rows'])-len(events),unknown=unknown)
    trial=fit(samples,value['mode'],'Trial '+str(len(life.trials)+1),[o['date'] for _,o,_ in events])
    if trial:trial.update(source=value['source'],unknown=unknown)
    genes=replay_genes(life,trial)
    for name,g in genes.items():paths[name]=run(g)
    return dict(order=[i for i,_,_ in events],paths=paths,trial=trial,eligible=len(samples),
                fixed=len(value['rows'])-len(events),unknown=unknown)

def front_path(life,value,trial):
    events,fixed=prepare(value)
    state=starting_ledger(life,value)
    total=dict(net=0,work=0,family=0,learning=0,rest=0,minutes=0)
    steps=[]
    for _,o,_ in events:
        x=options(state,life.p,o,fixed)
        take=decide(trial['genes'],features(life.p,o,x),x)
        if take:
            state.take(o)
            length=o['end']-o['start']
            total['net']+=o['fee']
            total[o['kind']]+=length
            total['family']-=o['lost']
            total['minutes']+=length
        steps.append(dict(take=take,limits=x['limits'],**total))
    check(all(total[k]==v for k,v in trial['totals'].items()),'Historical comparison mismatch.')
    return steps

def review_context(life,value,index,name,trial):
    """Recreate just the chosen branch's prefix. Never stage raw replay rows."""
    events,fixed=prepare(value)
    check(number(index,len(events)-1) and type(name)==str)
    life.genes=replay_genes(life,trial)
    check(name in life.genes)
    life.follow=name
    life.calendar=fixed
    ledger=life.paths['Reality']=starting_ledger(life,value)
    for i,o,_ in events[:index+1]:
        check(value['rows'][i]['fee'] is not None,'Confirm amounts through this decision before asking OpenClaw.')
        if i==events[index][0]:return o
        x=options(ledger,life.p,o,fixed)
        if decide(weights(life.genes[name],o),features(life.p,o,x),x):ledger.take(o)
