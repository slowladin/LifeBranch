"""Owner-defined lexicographic objectives and a two-dimensional empirical frontier."""
import datetime as dt
from personal_core import KINDS, breed, check, date, week, number, recommend, policy_features

AXES=('family','net','learning','rest','work')

def validate(settings,p):
    check(type(settings)==dict and set(settings)=={'first','second','income','family','learning','work'})
    a,b=settings['first'],settings['second']
    check(a in AXES and b in AXES and a!=b,'Choose two different objectives.')
    for key in ('income','family','learning'):
        x=settings[key]
        check(x is None or number(x,1000000 if key=='income' else 168),'Enter a whole, nonnegative minimum.')
    check(number(settings['work'],p['work'],p['regular']),'Work limit must fit between regular hours and your profile cap.')
    return settings

def vector(totals,settings):
    return tuple((-1 if k=='work' else 1)*totals[k] for k in (settings['first'],settings['second']))

def frontier(entries):
    """One stable representative per feasible coordinate, both coordinates maximized."""
    unique={}
    for point,candidate in entries:unique.setdefault(point,candidate)
    high=None
    for point in sorted(unique,reverse=True):
        if high is None or point[1]>high:
            high=point[1]
            yield point,unique[point]

def parent_pool(bank):
    """Keep distinct outcomes by Pareto layer, spreading slots across long layers."""
    points={}
    for gene,pair in bank.items():points.setdefault(pair,[]).append(gene)
    chosen=[]
    extras=[]
    while points and len(chosen)<64:
        layer=list(frontier((pair,group[-1]) for pair,group in points.items()))
        slots=64-len(chosen)
        if len(layer)>slots:
            layer=[layer[i*(len(layer)-1)//max(1,slots-1)] for i in range(slots)]
        for pair,gene in layer:
            chosen.append(gene)
            remaining=points.pop(pair)[:-1]
            if remaining:extras.append(remaining)
    while extras and len(chosen)<64:
        chosen.extend(group.pop() for group in extras)
        extras=[group for group in extras if group]
    return chosen[:64]

class Period:
    """Compile repeated chronological evaluations into local arrays. Decisions still use
    the existing features, limits and recommend rule. All prefix payments precede day 1.
    """
    def __init__(self,p,initial,start,end,events,fixed,settings):
        self.p=p
        self.settings=settings
        days=[(date(start)+dt.timedelta(days=i)).isoformat() for i in range((date(end)-date(start)).days+1)]
        weeks=list(dict.fromkeys(map(week,days)))
        months=list(dict.fromkeys(d[:7] for d in days))
        self.keys=(weeks,months)
        self.base=[[p['regular']*60+w,p['planned']*60+f,p['study']*60+l,r]
                   for w,f,l,r in (initial.time[d] for d in weeks)]
        self.cash=p['savings']+initial.balance
        self.income=[p['base']+initial.income[d] for d in months]
        self.events=[]
        for _,o,_ in events:
            day=o['date']
            a,b=o['start'],o['end']
            if any(a<y and b>x for x,y in fixed.get(day,[])):continue
            if o['kind']=='work' and b>p['cutoff']:continue
            self.events.append((weeks.index(week(day)),months.index(day[:7]),day,a,b,
                                KINDS.index(o['kind']),o['fee'],o['lost']))

    def evaluate(self,g,details=False):
        p=self.p
        hours=[row.copy() for row in self.base]
        income=self.income.copy()
        balance=self.cash
        busy=None
        total=[0,0,0,0]
        for w,m,day,a,b,k,fee,lost in self.events:
            t=hours[w]
            n=b-a
            if busy and busy[0]==day and a<busy[1]:continue
            if k==0 and t[0]+n>60*p['work']:continue
            if fee<0 and balance+fee<p['reserve']:continue
            before=max(0,t[1])
            after=max(0,t[1]+(n if k==1 else 0)-lost)
            if lost>before or sum(t)-t[1]+after+(0 if k==1 else n)>10080:continue
            rule=g
            if len(g)==4:
                from personal_season import context
                rule=g[context(day,lost)]
            if not recommend(rule,policy_features(p,n,fee,KINDS[k],income[m],before,after,t[2])):continue
            t[k]+=n
            t[1]-=lost
            total[k]+=n
            total[1]-=lost
            balance+=fee
            income[m]+=fee
            busy=(day,b)
        metrics=dict(zip(KINDS,total),net=balance-self.cash)
        if details:
            return dict(income=min(income),family=max(0,min(t[1] for t in hours)),
                        learning=min(t[2] for t in hours),work=max(t[0] for t in hours))
        return metrics,self.misses(hours,income)

    def misses(self,hours,income):
        s=self.settings
        misses=[]
        def record(key,index,actual,target):
            if target is not None and (actual>target if key=='work' else actual<target):
                misses.append(dict(key=key,period=index,actual=actual,target=target))
        for d,money in zip(self.keys[1],income):record('income',d,money,s['income'])
        for d,(w,f,l,_) in zip(self.keys[0],hours):
            record('work',d,w,60*s['work'])
            for k,v in [('family',max(0,f)),('learning',l)]:
                if s[k] is not None:record(k,d,v,60*s[k])
        return misses

def search(life,value,events,fixed,initial,genes):
    settings=validate(value['priorities'],life.p)
    keys=(settings['first'],settings['second'])
    unknown=any(value['rows'][i]['fee'] is None for i,_,_ in events)
    if unknown and ('net' in keys or settings['income'] is not None):
        return dict(settings=settings,reason='missing',front=[],checks={},tested=0,eligible=0),{}
    # The last quarter of scheduled days cannot influence breeding. The comparison
    # itself is retrospective and intentionally uses the entire selected interval.
    days=sorted({o['date'] for _,o,_ in events})
    cut=days[-max(1,len(days)//4)] if len(days)>=3 and len(events)>=6 else None
    all_days=Period(life.p,initial,value['start'],value['end'],events,fixed,settings)
    ancestry={}
    if cut:
        earlier=[e for e in events if e[1]['date']<cut]
        train=Period(life.p,initial,value['start'],(date(cut)-dt.timedelta(days=1)).isoformat(),
                     earlier,fixed,settings)
        # Changing a threshold or reversing an objective pair should compare
        # exactly the same candidates. Thresholds filter after breeding.
        pair=sorted(keys)
        order=dict(first=pair[0],second=pair[1])
        def score(g):
            metrics,_=train.evaluate(g)
            return vector(metrics,order)
        _,ancestry=breed([pair,[o for _,o,_ in earlier]],score,parent_pool)
    # Favor a familiar strategy when both objective coordinates tie.
    labels={}
    for name,g in genes.items():labels.setdefault(tuple(g),name)
    unique=dict.fromkeys([*labels,*ancestry])
    valid=[]
    checks={}
    closest=None
    coords={}
    for g in unique:
        metrics,miss=all_days.evaluate(g)
        if g in labels:
            for name,other in genes.items():
                if tuple(other)==g:
                    checks[name]=miss
                    if not miss:coords[name]=vector(metrics,settings)
        if not miss:valid.append((vector(metrics,settings),(g,metrics)))
        elif closest is None or len(miss)<len(closest):closest=miss
    trials={}
    rows=[]
    for rank,(_, (g,metrics)) in enumerate(frontier(valid),1):
        name=labels.get(g)
        if name is None:
            name='Trial '+str(len(life.trials)+1)+'.'+str(rank)
            trials[name]=dict(name=name,mode='priorities',source=value['source'],unknown=unknown,
                              genes=list(g),tested=len(ancestry),settings=settings,totals=metrics,
                              rank=rank,**ancestry[g])
        ties=[alias for alias,xy in coords.items() if alias!=name and xy==vector(metrics,settings)]
        rows.append(dict(name=name,totals=metrics,bounds=all_days.evaluate(g,True),ties=ties,
                         origin='Existing' if name in genes else
                         ('Offspring' if ancestry[g]['parents'] else 'Random candidate')))
    return dict(settings=settings,front=rows,checks=checks,tested=len(unique),generated=len(ancestry),
                eligible=len(valid),cut=cut,closest=closest if not valid else None,
                reason=None if valid else 'infeasible'),trials
