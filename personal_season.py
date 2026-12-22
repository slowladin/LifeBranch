"""One local, chronological skill transfer per closed week. No network or model calls."""
from datetime import date as Date,timedelta
from hashlib import sha256
from personal_core import START,check,date,week,features,canon,recommend,event,MAX_EVENTS

LABELS=('Mon–Wed · no conflict','Mon–Wed · family conflict','Thu–Sun · no conflict','Thu–Sun · family conflict')

def context(day,lost):
    return int(date(day).weekday()>=3)*2+int(lost>0)

def weights(genome,o):
    return genome[context(o['date'],o['lost'])] if len(genome)==4 else genome

def stamp(x):
    return sha256(canon(x).encode()).hexdigest()

def due(life,today=None):
    if not life.p:return None
    now=week((today or Date.today()).isoformat())
    last=life.seasons[-1]['week'] if life.seasons else ''
    return min((w for w in life.observations if last<w<now),default=None)

def observe(life,o,x,take):
    monday=week(o['date'])
    if life.seasons and monday<=life.seasons[-1]['week']:return
    if x['limits']:return
    rows=life.observations.setdefault(monday,[])
    key=stamp({k:v for k,v in o.items() if k!='title'})
    if any(z['offerKey']==key for z in rows):return
    # Compare advice against the same observed state, never recompute it from future bookings.
    p=life.p
    bounds=life.preferences or p
    def loss(k):
        target=bounds[k]
        if target is None:return False
        target*=1 if k=='income' else 60
        a,b=x['accept'][k],x['skip'][k]
        return a>max(b,target) if k=='work' else a<min(b,target)
    gain={k:x['accept'][k]-x['skip'][k] for k in ('family','work','learning','rest')}
    gain['net']=o['fee']
    rows.append(dict(context=context(o['date'],o['lost']),features=list(features(p,o,x)),gain=gain,
                     take=take,risk=any(loss(k) for k in ('income','work','family','learning')),
                     index=len(life.history),date=o['date'],offerKey=key,parent=life.active(),
                     switches=len(life.switches),closed=len(life.seasons)))

def stats(blocks,rows):
    hits=risk=0
    for z in rows:
        take=recommend(blocks[z['context']],z['features'])
        hits+=take==z['take']
        risk+=take and z['risk']
    return dict(hits=hits,risk=risk,n=len(rows))

def rank(g,rows):
    s=stats(g,rows)
    return -s['risk'],s['hits']

def priorities(blocks,rows,prefs):
    axes=(prefs['first'],prefs['second']) if prefs else ('family','net')
    return [sum(z['gain'][k] for z in rows if recommend(blocks[z['context']],z['features']))*
            (-1 if k=='work' else 1) for k in axes]

def variants(genes):
    yield list(genes),None
    for i,x in enumerate(genes):
        for value in (x-1,x+1):
            if 0<=value<=10:
                v=list(genes)
                v[i]=value
                yield v,dict(index=i,value=value)

def propose(life,monday):
    # No test labels, future offers, or offer text in this step.
    first=life.observations[monday][0]
    prev=[s for s in life.seasons if s['epoch']==life.epoch and
          0<(date(monday)-date(s['week'])).days<=56]
    train=[z for s in prev for z in s['examples'] if z['index']<first['index']][-96:]
    if len(train)<4:return None
    parent=first['parent']
    if parent in life.weekly and life.weekly[parent]['epoch']!=life.epoch:return None
    g=life.genes[parent]
    base=list(g) if len(g)==4 else [g]*4
    candidates=[]
    for i in range(4):
        subset=[z for z in train if z['context']==i]
        if len(subset)<2:continue
        # Older snapshots can donate only in their original context, before expiry.
        pool={}
        for s in reversed(life.seasons[:first['closed']]):
            item=s['candidate']
            if (item and item['eligible'] and item['context']==i and item['until']>monday
                    and s['epoch']==life.epoch and item['name']!=parent):
                pool[item['name']]=item['blocks'][i]
        pool.update(START)
        incumbent=rank(base,subset)
        for donor,original in pool.items():
            for genes,mutation in variants(original):
                blocks=base.copy()
                blocks[i]=genes
                gain=rank(blocks,subset)
                if gain<=incumbent:continue
                changed=[z['index'] for z in subset if recommend(genes,z['features'])!=recommend(base[i],z['features'])]
                candidates.append((rank(blocks,train),i,donor,blocks,changed,mutation))
    if not candidates:return None
    _,i,donor,blocks,changed,mutation=max(candidates,key=lambda x:(x[0],x[-1] is None))
    return dict(name='Week '+str(len(life.seasons)+1),parent=parent,donor=donor,context=i,
                epoch=life.epoch,switches=first['switches'],
                label=LABELS[i],blocks=[list(g) for g in blocks],source=changed,trained=len(train),mutation=mutation,
                before=list(base[i]),until=(date(monday)+timedelta(days=35)).isoformat())

def close_week(life,day):
    check(len(life.events)<MAX_EVENTS and len(life.seasons)<104,'Weekly archive full. Export the journal.')
    check(day and day==due(life),'Close the oldest completed week first.')
    return event('closed_week',snapshot(life,day))

def snapshot(life,day):
    c=propose(life,day)
    test=life.observations[day]
    if c:
        g=life.genes[c['parent']]
        baseline=list(g) if len(g)==4 else [g]*4
        c.update(result=stats(c['blocks'],test),reference=stats(baseline,test),simple=stats([START['Balanced']]*4,test))
        s=c['result']
        point=priorities(c['blocks'],test,life.preferences)
        c['dominated']=False
        for rule in [baseline]+[[x]*4 for x in START.values()]:
            rival=priorities(rule,test,life.preferences)
            if rival!=point and all(a>=b for a,b in zip(rival,point)) and not stats(rule,test)['risk']:
                c['dominated']=True
                break
        c['eligible']=(s['n']>=2 and not s['risk'] and not c['dominated'] and
                       s['hits']>c['reference']['hits'] and s['hits']>=c['simple']['hits'])
        c['id']=stamp([day,life.epoch,c])
    return dict(week=day,epoch=life.epoch,candidate=c,examples=test)

def latest(life):
    if not life.seasons:return None
    s=life.seasons[-1]
    c=s['candidate']
    if not c or s['epoch']!=life.epoch or not c['eligible'] or c['parent']!=life.active():return None
    if c['name'] in life.weekly or c['switches']!=len(life.switches):return None
    if Date.today()>=date(c['until']):return None
    return c

def adopt(life,token):
    c=latest(life)
    check(c and token==c['id'] and len(life.events)+2<=MAX_EVENTS,'This weekly candidate needs a new check.')
    birth=event('weekly_branch',dict(name=c['name'],id=c['id']))
    life.apply(birth)
    return [birth,life.change('follow',c['name'])]

def summary(life):
    c=latest(life)
    return dict(auto=life.automatic,due=due(life) if len(life.seasons)<104 else None,epoch=life.epoch,
        count=len(life.seasons),available=c['id'] if c else None,
        example=not life.seasons and all(w>=week(Date.today().isoformat()) for w in life.observations),
        recent=[dict(week=s['week'],n=len(s['examples']),candidate=s['candidate'],current=s['epoch']==life.epoch)
                for s in life.seasons[-6:]],branches=life.weekly)

def sample_weeks(rows):
    from personal_core import Life
    monday=date(week(Date.today().isoformat()))
    life=Life(rows)
    check(life.p and summary(life)['example'] and len(rows)+10<=MAX_EVENTS,'Use a fresh fictional journal.')
    added=[]
    for offset in (-14,-7):
        for i in range(4):
            item=dict(title='Dinner shift '+str(i+1),kind='work',start=900,end=1020,lost=60,
                      fee=[120,140,170,180][i]+(10 if offset==-7 else 0),
                      date=(monday+timedelta(days=offset+i+3)).isoformat())
            added.append(life.change('decision',dict(offer=item,take=False)))
        row=close_week(life,(monday+timedelta(days=offset)).isoformat())
        life.apply(row)
        added.append(row)
    return added
