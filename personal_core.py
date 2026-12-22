"""Personal ledger. Facts and alternative branches never share mutable state."""
import datetime as dt
import hashlib, json, random, re
from bisect import insort
from collections import defaultdict

# Appetite for income, family, learning, recovery, cost of time, threshold for extra work.
START={'Balanced':(5,6,5,4,4,3),'Financial':(10,2,2,2,2,1),'Family':(3,10,3,4,5,4),
       'Career':(5,3,10,2,3,2),'Wellbeing':(3,5,3,10,7,5)}
KINDS=('work','family','learning','rest')
DEFAULT=dict(currency='EUR',income=4000,base=4270,work=40,regular=30,family=20,
             planned=22,learning=5,study=3,cutoff=1140,savings=5000,reserve=3000,focus='Balanced')
RANGES=dict(income=1000000,base=1000000,work=168,regular=168,family=168,planned=168,
            learning=168,study=168,cutoff=1440,savings=10000000,reserve=10000000)
MAX_EVENTS=1200

def check(ok,message='Invalid fields.'):
    if not ok:raise ValueError(message)

def number(x,hi,lo=0):
    return type(x)==int and lo<=x<=hi

def date(x):
    check(type(x)==str and re.fullmatch(r'\d{4}-\d\d-\d\d',x),'Use a calendar date.')
    try:d=dt.date.fromisoformat(x)
    except ValueError:raise ValueError('Invalid date.') from None
    check(2000<=d.year<=2100,'Use a date between 2000 and 2100.')
    return d

def week(x):
    day=date(x)
    return (day-dt.timedelta(days=day.weekday())).isoformat()

def profile(p):
    check(type(p)==dict and set(p)==set(DEFAULT) and p['currency'] in ('EUR','CZK','USD','GBP')
          and type(p['focus'])==str and p['focus'] in START and all(number(p[k],n) for k,n in RANGES.items()))
    check(p['regular']<=p['work'],'Regular work already exceeds the weekly cap.')
    check(p['regular']+max(p['planned'],p['family'])+max(p['study'],p['learning'])<=168,
          'Work, family and learning cannot fit in a week.')
    check(p['cutoff']>=60,'Choose a valid work cut-off.')
    return p

def offer(o):
    check(type(o)==dict and set(o)=={'date','start','end','fee','kind','title','lost'})
    date(o['date'])
    check(type(o['title'])==str and 0<len(o['title'].strip())<=96 and all(c.isprintable() for c in o['title']),
          'Enter a short, single-line title.')
    check(number(o['start'],1439) and number(o['end'],1440,o['start']+1),'End must be later on the same day.')
    check(number(o['fee'],1000000,-1000000) and o['kind'] in KINDS,'Check amount and category.')
    check(number(o['lost'],o['end']-o['start']) and (o['kind']!='family' or not o['lost']),
          'Family time displaced must fit the offer.')
    return o

class Ledger:
    def __init__(self):
        self.balance=0
        self.payments=[]
        self.income=defaultdict(int)
        self.time=defaultdict(lambda:[0,0,0,0])
        self.busy=defaultdict(list)
        self.moves=[]
    def metrics(self,p,day):
        w,f,l,r=self.time[week(day)]
        return dict(income=p['base']+self.income[day[:7]],work=60*p['regular']+w,
                    family=max(0,p['planned']*60+f),learning=p['study']*60+l,rest=r,
                    savings=p['savings']+sum(x for d,_,x in self.payments if d<=day))
    def covers(self,p,o):
        # Settle costs at the start and proceeds at the end of each slot.
        # A new earlier bill must also leave enough for already promised expenses.
        total=p['savings']
        inserted=False
        for day,at,fee in self.payments:
            if not inserted and (day,at)>(o['date'],o['start']):
                total+=o['fee']
                inserted=True
                if total<p['reserve']:return False
            total+=fee
            if inserted and total<p['reserve']:return False
        return inserted or total+o['fee']>=p['reserve']
    def take(self,o):
        day=o['date']
        minutes=o['end']-o['start']
        self.balance+=o['fee']
        if o['fee']:insort(self.payments,(day,o['end'] if o['fee']>0 else o['start'],o['fee']))
        self.income[day[:7]]+=o['fee']
        t=self.time[week(day)]
        t[KINDS.index(o['kind'])]+=minutes
        t[1]-=o['lost']
        self.busy[day].append((o['start'],o['end']))

def options(state,p,o,calendar):
    day=o['date']
    before=state.metrics(p,day)
    after=before.copy()
    length=o['end']-o['start']
    after['income']+=o['fee']
    after['savings']+=o['fee']
    after[o['kind']]+=length
    after['family']=max(0,p['planned']*60+state.time[week(day)][1]+length*(o['kind']=='family')-o['lost'])
    limits=[]
    if any(a<o['end'] and b>o['start'] for a,b in state.busy[day]+calendar.get(day,[])):
        limits.append('Already busy')
    if o['kind']=='work':
        if o['end']>p['cutoff']:limits.append('Protected hours')
        if after['work']>60*p['work']:limits.append('Work cap')
    if o['fee']<0 and not state.covers(p,o):limits.append('Savings reserve')
    if o['lost']>before['family']:limits.append('Not enough planned family time')
    if sum(after[k] for k in KINDS)>168*60:limits.append('Weekly time budget')
    return dict(accept=after,skip=before,limits=limits)

def features(p,o,x):
    before=x['skip']
    return policy_features(p,o['end']-o['start'],o['fee'],o['kind'],before['income'],
                           before['family'],x['accept']['family'],before['learning'])

def policy_features(p,minutes,money,kind,income,prior,after,study):
    unit=max(10,p['income']//120)
    reduced=min(max(0,p['income']-income),max(0,money))
    credit=(money+2*reduced)*60//unit
    goal=p['family']*60
    family=after-prior+2*(max(0,goal-prior)-max(0,goal-after))
    learn=minutes*(kind=='learning')
    learn+=min(learn,max(0,p['learning']*60-study))
    return (credit,family,learn,minutes*(kind=='rest'),-minutes,-60)

def recommend(g,f):
    return sum(a*b for a,b in zip(g,f))>0

def decide(g,f,x):
    return not x['limits'] and recommend(g,f)

def canon(x):
    return json.dumps(x,ensure_ascii=True,allow_nan=False,sort_keys=True,separators=(',',':'))

def evolve(examples,count):
    """Fit preference agreement on past, feasible, nontrivial decisions only."""
    data=examples[-64:]
    check(len(data)>=6,'Log six available decisions under your current goals first.')
    size=max(2,len(data)//4)
    train,test=data[:-size],data[-size:]
    def hits(g,rows):
        return sum(recommend(g,f)==choice for f,choice in rows)
    # Agreement drives selection. Keep the final chronological slice unseen until selection.
    def score(g):
        return hits(g,train),-sum(abs(x-y) for x,y in zip(g,START['Balanced']))
    finalists,ancestry=breed(train,score)
    winner=finalists[0]
    return dict(name='Trial '+str(count+1),genes=list(winner),tested=len(ancestry),
                train=len(train),matches=hits(winner,train),holdout=size,hits=hits(winner,test),
                reference=hits(START['Balanced'],test),**ancestry[winner])

def breed(seed,score,select=None):
    rng=random.Random(int(hashlib.sha256(canon(seed).encode()).hexdigest()[:16],16))
    bank={}
    ancestry={}
    for generation in range(1,17):
        best=select(bank) if select else sorted(bank,key=bank.get,reverse=True)[:64]
        for slot in range(128):
            for attempt in range(120):
                if generation==1 or slot<24 or attempt>80:
                    g=tuple(rng.randint(1,10) for _ in range(6))
                    parents=[];cut=edit=None
                else:
                    a,b=rng.sample(best,2)
                    cut=rng.randrange(1,6)
                    z=list(a[:cut]+b[cut:])
                    edit=rng.randrange(6)
                    z[edit]=(z[edit]+rng.randint(0,8))%10+1
                    g=tuple(z)
                    parents=[list(a),list(b)]
                if g not in bank:break
            else:raise ValueError('Search exhausted.')
            bank[g]=score(g)
            ancestry[g]=dict(generation=generation,parents=parents,cut=cut,edit=edit)
    return (select(bank) if select else sorted(bank,key=bank.get,reverse=True)[:64]),ancestry

def calendar_days(payload):
    check(type(payload)==dict and set(payload)=={'monday','blocks'} and week(payload['monday'])==payload['monday'])
    first=date(payload['monday'])
    days={(first+dt.timedelta(days=i)).isoformat():[] for i in range(7)}
    check(type(payload['blocks'])==list and len(payload['blocks'])<=700)
    for row in payload['blocks']:
        check(type(row)==list and len(row)==3 and number(row[0],6) and number(row[1],1439) and number(row[2],1440,row[1]+1))
        days[(first+dt.timedelta(days=row[0])).isoformat()].append(row[1:])
    return days

class Life:
    def __init__(self,events):
        self.events=events
        self.p=None
        self.genes=dict(START)
        self.lineages={}
        self.lineageBirths={}
        self.paths={n:Ledger() for n in ['Reality',*START]}
        self.calendar={}
        self.history=[]
        self.examples=[]
        self.trials=[]
        self.switches=[]
        self.reviews=[]
        self.follow=None
        self.previous=None
        self.previousFollow=None
        self.last_train=0
        self.preferences=None
        self.epoch=0
        self.observations={}
        self.seasons=[]
        self.automatic=False
        self.weekly={}
        for row in events:self.apply(row)
    def active(self):
        return self.follow or self.p['focus']
    def apply(self,row):
        from personal_season import observe,weights
        kind,v=row['type'],row['data']
        if kind=='profile':
            profile(v)
            if self.p:
                check(self.p['currency']==v['currency'],'Currency is fixed after setup.')
                check(self.p!=v,'Goals have not changed.')
            self.p=v
            self.epoch+=1
            self.observations={}
            self.preferences=None
            self.examples=[]
            self.last_train=0
            return
        check(self.p,'Set your goals first.')
        if kind=='preferences':
            from personal_frontier import validate
            if self.preferences!=v:
                self.epoch+=1
                self.observations={}
            self.preferences=validate(v,self.p) if v is not None else None
        elif kind=='weekly_auto':
            check(type(v)==bool)
            self.automatic=v
        elif kind=='closed_week':
            from personal_season import snapshot
            check(self.observations and v['week']==min(self.observations)
                  and canon(v)==canon(snapshot(self,v['week'])),'Week snapshot changed.')
            self.seasons.append(v)
            self.observations.pop(v['week'])
        elif kind=='weekly_branch':
            import copy
            c=self.seasons[-1]['candidate']
            name=v['name']
            check(c and c['eligible'] and c['name']==name and c['id']==v['id'] and name not in self.genes
                  and c['epoch']==self.epoch and c['parent']==self.active() and c['switches']==len(self.switches))
            self.weekly[name]=c
            self.paths[name]=copy.deepcopy(self.paths['Reality'])
            self.lineageBirths[name]=len(self.history)
            self.genes[name]=tuple(tuple(block) for block in c['blocks'])
        elif kind=='calendar':
            self.calendar.update(calendar_days(v))
        elif kind=='lineage':
            import copy
            from lineage_engine import validate
            name=v['name']
            check(type(name)==str and re.fullmatch(r'Agent G[1-5]-[1-6]',name)
                  and name not in self.genes and set(v)=={'name','genome','cohort'},'Invalid agent.')
            g=validate(v['genome'])
            from lineage_archive import COHORTS
            check(type(v['cohort'])==str and COHORTS.get(v['cohort'],{}).get(name[6:])==
                  hashlib.sha256(canon(g).encode()).hexdigest(),'Changed agent snapshot.')
            self.lineages[name]=copy.deepcopy(g)
            self.lineageBirths[name]=len(self.history)
            self.paths[name]=copy.deepcopy(self.paths['Reality'])
            self.genes[name]=tuple(g['weights'])
        elif kind=='trial':
            # Born from Reality now, never from a hypothetical bank balance.
            import copy
            self.paths[v['name']]=copy.deepcopy(self.paths['Reality'])
            self.genes[v['name']]=tuple(v['genes'])
            self.trials.append(dict(v,born=len(self.history)))
            if 'mode' not in v:self.last_train=len(self.examples)
        elif kind=='follow':
            check((v is None and self.follow is not None) or
                  (type(v)==str and v in self.genes and v!=self.follow),'Select another branch.')
            self.previous=self.active()
            self.previousFollow=self.follow
            self.follow=v
            self.switches.append(dict(before=self.previous,after=self.active(),at=len(self.history),stamp=row['stamp']))
        elif kind=='decision':
            check(type(v)==dict and set(v)=={'offer','take'} and type(v['take'])==bool)
            o=offer(v['offer'])
            x=options(self.paths['Reality'],self.p,o,self.calendar)
            check(not v['take'] or not x['limits'],'This choice conflicts with a protected limit.')
            f=features(self.p,o,x)
            advice=decide(weights(self.genes[self.active()],o),f,x)
            observe(self,o,x,v['take'])
            if not x['limits']:self.examples.append([f,v['take']])
            for name,state in self.paths.items():
                if name=='Reality':yes=v['take']
                else:
                    own=options(state,self.p,o,self.calendar)
                    yes=decide(weights(self.genes[name],o),features(self.p,o,own),own)
                state.moves.append(yes)
                if yes:state.take(o)
            self.history.append(dict(v,adviser=self.active(),advice=advice,stamp=row['stamp'],
                                     limits=x['limits'],before=x['skip'],after=x['accept'],goals=self.p))
            if self.reviews:
                # This key never goes to the model. A receipt belongs to exactly
                # one offer, owner context and decision position in the journal.
                key=self.review_key(o,len(self.history)-1)
                for review in reversed(self.reviews):
                    if review.get('offerKey')==key:
                        self.history[-1]['opinion']=review['draft']['choice']
                        break
        elif kind=='review':self.reviews.append(v)
        else:raise ValueError('Unknown event.')
    def review_key(self,o,count=None):
        context=[o,self.active(),len(self.history) if count is None else count,
                 self.p,self.preferences,self.calendar.get(o['date'],[])]
        return hashlib.sha256(canon(context).encode()).hexdigest()
    def preview(self,o):
        from personal_season import weights
        offer(o)
        x=options(self.paths['Reality'],self.p,o,self.calendar)
        f=features(self.p,o,x)
        choices={n:decide(weights(g,o),f,x) for n,g in self.genes.items()}
        selected=self.active()
        contributions=[a*b for a,b in zip(weights(self.genes[selected],o),f)]
        return dict(**x,choices=choices,adviser=selected,advice=choices[selected],contributions=contributions)
    def view(self,day):
        from personal_season import summary
        date(day)
        p=self.p
        if not p:return dict(profile=None,defaults=DEFAULT)
        real=self.paths['Reality']
        return dict(profile=p,defaults=DEFAULT,weekly=summary(self),active=self.active(),previous=self.previous,
                    previousFollow=self.previousFollow,follow=self.follow,preferences=self.preferences,lineages=self.lineages,
                    lineageBirths=self.lineageBirths,
                    paths={n:dict(metrics=s.metrics(p,day),moves=s.moves,genes=self.genes.get(n))
                           for n,s in self.paths.items()},history=self.history,trials=self.trials,
                    reviews=self.reviews[-15:],switches=self.switches,eligible=len(self.examples),
                    newCount=len(self.examples)-self.last_train,calendar=self.calendar,
                    goals=[dict(stamp=e['stamp'],profile=e['data']) for e in self.events if e['type']=='profile'])
    def change(self,kind,value):
        check(len(self.events)<MAX_EVENTS,'Journal full. Export your history before resetting.')
        if kind=='evolve':
            check(self.p and len(self.examples)>self.last_train and len(self.trials)<24,'Log new choices before evolving again. Limit 24 trials.')
            value=evolve(self.examples,len(self.trials))
            kind='trial'
        else:check(kind in ('profile','follow','decision','calendar','preferences'))
        row=event(kind,value)
        self.apply(row)
        return row

def event(kind,data):
    return dict(type=kind,data=data,stamp=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'))
