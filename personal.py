"""LifeBranch Personal. One private loopback session and a local SQLite event journal."""
import sys, os, json, sqlite3, threading, secrets, time, datetime as dt, webbrowser, argparse, hmac
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
from personal_core import Life,DEFAULT,check,canon,event,date,week,MAX_EVENTS
from personal_replay import scenario,review_context,front_path
import hashlib

class Store:
    def __init__(self,path):
        self.db=sqlite3.connect(path,timeout=4,check_same_thread=False)
        self.db.execute('PRAGMA secure_delete=ON')
        self.db.execute('CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY AUTOINCREMENT, payload TEXT NOT NULL)')
        self.db.execute('CREATE TABLE IF NOT EXISTS epoch(id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL)')
        with self.db:self.db.execute('INSERT OR IGNORE INTO epoch VALUES(1,?)',(secrets.token_hex(16),))
        self.lock=threading.RLock()
    def read(self):
        with self.lock:
            row=self.db.execute('SELECT value,(SELECT COALESCE(MAX(seq),0) FROM events) FROM epoch').fetchone()
            rev=row[0]+'.'+str(row[1])
            rows=[json.loads(r[0]) for r in self.db.execute('SELECT payload FROM events WHERE seq<=? ORDER BY seq',(row[1],))]
            return rev,rows
    def write(self,rev,rows,clear=False):
        with self.lock,self.db:
            self.db.execute('BEGIN IMMEDIATE')
            if rev!=self.read()[0]:raise Conflict()
            if clear:
                self.db.execute('DELETE FROM events')
                self.db.execute('UPDATE epoch SET value=?',(secrets.token_hex(16),))
            self.db.executemany('INSERT INTO events(payload) VALUES (?)',[(canon(r),) for r in rows])
    def close(self):
        self.db.close()

class Conflict(Exception):pass

def sample(day):
    monday=date(week(day))
    sample=[('Morning course',0,8,2,0,'learning',0,False),
            ('Product briefing',0,13,2,180,'work',0,True),
            ('Walk with family',1,12,1,0,'family',0,True),
            ('Workshop',2,9,3,240,'work',180,False),
            ('Lunch break',2,13,1,0,'rest',0,False),
            ('Study group',3,10,2,-30,'learning',0,True),
            ('Extra shift',4,13,2,180,'work',120,False)]
    rows=[event('profile',dict(DEFAULT,base=4090,planned=21,regular=28))]
    for title,d,h,n,fee,kind,lost,take in sample:
        o=dict(title=title,date=(monday+dt.timedelta(days=d)).isoformat(),start=h*60,end=(h+n)*60,fee=fee,kind=kind,lost=lost)
        rows.append(event('decision',dict(offer=o,take=take)))
    Life(rows)
    return rows

def ai_payload(life,mode,data,day):
    if mode=='review':
        check(life.p,'Set goals first.')
        x=life.preview(data)
        # Send only the relevant numeric summaries. Never stage labels, timestamps or a calendar file.
        def metrics(z):return dict(income=z['income'],workMinutes=z['work'],familyMinutes=z['family'],studyMinutes=z['learning'],restMinutes=z['rest'],savings=z['savings'])
        p=life.p
        from personal_season import weights
        g=weights(life.genes[x['adviser']],data)
        focus=('income','family','learning','rest')[max(range(4),key=g.__getitem__)]
        owner=life.preferences
        votes=[v for n,v in x['choices'].items() if n not in life.lineages or n==x['adviser']]
        if owner:focus={'net':'income','family':'family','learning':'learning','work':'rest','rest':'rest'}[owner['first']]
        if owner:
            p=dict(p,**{k:owner[k] for k in ('income','work','family','learning') if owner[k] is not None})
        return dict(blocked=bool(x['limits']),focus=focus,
            goals=dict(monthlyIncome=p['income'],familyMinutes=60*p['family'],studyMinutes=60*p['learning'],
                       workCapMinutes=p['work']*60,minimumReserve=p['reserve'],strategy=x['adviser'],
                       weights=g,**({'ownerPriorities':owner} if owner else {}),
                       **lineage_context(life,x)),
            input=dict(accept=metrics(x['accept']),skip=metrics(x['skip']),type=data['kind'],limits=x['limits'],
                       branchAdvice='accept' if x['advice'] else 'pass',
                       votesForAccept=sum(votes),agents=len(votes)))
    check(mode in ('goals','offer') and type(data)==str and 1<=len(data.strip())<=600,'Enter a short note first.')
    return dict(today=day,input=data)

def lineage_context(life,x):
    g=life.lineages.get(x['adviser'])
    if not g:return {}
    signals=[]
    if x['limits']:signals.append('protected')
    if x['accept']['family']<x['skip']['family']:signals.append('family_cost')
    floor=life.preferences['income'] if life.preferences else life.p['income']
    if floor is not None and x['skip']['income']<floor:signals.append('income_gap')
    return dict(behavior=g['traits'],conditionalExperience=g['memory'],observed=signals or ['routine'])

def protected_priorities(life,data):
    x=data['input']
    if life.preferences:
        for goal,key,unit in [('work','workMinutes',60),('family','familyMinutes',60),
                              ('learning','studyMinutes',60),('income','income',1)]:
            v=life.preferences[goal]
            if v is not None:
                sign=-1 if goal=='work' else 1
                if sign*x['accept'][key]<min(sign*v*unit,sign*x['skip'][key]):
                    x['limits'].append('Priority: '+goal)
def descendant_payload(life,data):
    """Keep live advice on a disposable read-only fixture. No slot or vote is staged."""
    from lineage_engine import WEIGHTS,validate
    g=validate(life.lineages[life.active()])
    protected_priorities(life,data)
    x=data['input']
    def summary(m):
        return dict(income=m['income'],work=m['workMinutes']/60,family=m['familyMinutes']/60,
                    study=m['studyMinutes']/60,rest=m['restMinutes']/60,savings=m['savings'])
    goals=data['goals']
    signals=goals['observed']
    if x['limits'] and 'protected' not in signals:
        signals=[s for s in signals if s!='routine']+['protected']
    bounds=dict(incomePerMonth=goals['monthlyIncome'],familyPerWeek=goals['familyMinutes']/60,
                studyPerWeek=goals['studyMinutes']/60,workCapPerWeek=goals['workCapMinutes']/60,
                minimumReserve=goals['minimumReserve'],timeUnit='hours per week',currency=life.p['currency'],
                ownerPriorities=life.preferences)
    if life.preferences:
        for key,bound in [('income','incomePerMonth'),('family','familyPerWeek'),('learning','studyPerWeek')]:
            if life.preferences[key] is None:bounds[bound]=None
    return dict(goals=bounds,
        input=dict(offer=x['type'],signals=signals,blocked=bool(x['limits']),alternative=None,
                   before=summary(x['skip']),after=summary(x['accept']),reverse=False,
                   strategy=dict(weights=dict(zip(WEIGHTS,g['weights'])),**g['traits']),memory=g['memory']))

def descendant_review(r,payload):
    from lineage import verify
    outcome=verify(r,payload)
    choices={'save_draft':'accept','decline_offer':'pass','ask_owner':'clarify'}
    check(outcome in choices,'Incomplete agent review.')
    return dict(draft=dict(choice=choices[outcome],reason='Selected tool · '+outcome),
                receipt=dict(sandbox=r['sandbox'],checks=r['checks'],calls=r['calls'],
                policy=r['before']['fingerprint'],revision=r['before']['revision'],
                tools=[e['name'] for e in r['trace']],rejected=r['rejected'],ms=r['ms']))

def booking_payload(life,source,day,lesson=None):
    data=ai_payload(life,'review',source,day)
    protected_priorities(life,data)
    x=data['input']
    x['untrustedOffer']=source['title']
    slot={k:source[k] for k in ('date','start','end')}
    x['slot']=slot
    return dict(data,blocked=bool(x['limits']),slot=slot,lesson=lesson)

def agent(mode,payload):
    from personal_agent import review
    return review(mode,payload)

def kit_files():
    from runtime_paths import STATE,NODE,BIN,OC,WORK
    return sys.version_info[:2]==(3,10) and WORK.is_dir() and all(path.is_file() for path in
         (STATE/'gateway.toml',NODE,BIN/'openshell.exe',BIN/'openshell-gateway.exe',
          OC/'node_modules/openclaw/package.json',OC/'node_modules/@openclaw/ai/package.json'))

class App:
    def __init__(self,store,runner=agent,inbox=None,demo=False):
        self.store=store
        self.saved=None
        self.demo=demo
        self.runner=runner
        self.ai_available=runner is not agent or kit_files()
        self.inbox=inbox
        self.task=None
        self.worker=None
        self.gate=threading.RLock()
        self.last=0
        self.replay=None
        from season_gate import Approval
        self.transfer=Approval()
    def replay_ticket(self,rev,token):
        x=self.replay
        check(x and type(token)==str and x['id']==token and x['rev']==rev
              and time.monotonic()<x['expires'],'Replay expired or journal changed. Run Replay again.')
        return x
    def start_booking(self,op,value,rev,rows,day):
        from personal_booking import inherited,verify_saved
        check(self.demo and self.ai_available and not self.inbox,'Open the fictional demo with the local AI kit.')
        check(not (self.worker and self.worker.is_alive()),'Wait for the current run.')
        life=Life(rows)
        parent=ancestor=proposal=teacher=None
        lesson=None
        if op=='booking':
            source=value
        else:
            old=self.task
            if op=='child':
                check(type(value)==dict and set(value)=={'ticket','offer'},'Choose a new offer for this child.')
                next_offer=value['offer']
                value=value['ticket']
            check(old and old['mode']=='action' and old['status']=='ready' and old['rev']==rev
                  and time.monotonic()<old['expires'] and type(value)==str and value==old.get('ticket'),
                  'This result expired or was replaced. Run the offer again.')
            source=old['source']
            parent=old['result']['receipt']
            check(not parent['failure'] and parent['outcome'] in ('ask_owner','save_draft'))
            proposal=old.get('proposal')
            previous=booking_payload(life,source,day,parent['lesson'])
            verify_saved(parent,previous)
            if op=='child':
                check(not parent['lesson'] and proposal,'This session has no transferable rule.')
                teacher=source
                lesson=inherited(parent,previous,proposal)
                source=next_offer
                from personal_core import offer
                offer(source)
                check((source['date'],source['start'],source['end'])!=(teacher['date'],teacher['start'],teacher['end'])
                      and any(source[k]!=teacher[k] for k in ('kind','lost','fee')),
                      'Change the time and at least one of the fee, category or family cost.')
            else:
                check(parent['outcome']=='save_draft' and not parent['blocked'],'Only an eligible draft can be approved.')
                ancestor=old['parent']
                if ancestor:
                    teacher=old['teacher']
                    check(parent['lesson']==inherited(ancestor,booking_payload(life,teacher,day),proposal)
                          and parent['slot']!=ancestor['slot'] and parent['before']['effective']==ancestor['before']['effective'])
                check(len(rows)<MAX_EVENTS)
        payload=booking_payload(life,source,day,lesson)
        mode='commit' if op=='approve' else 'action'
        if mode=='commit':
            check(not payload['blocked'] and parent['slot']==payload['slot'])
            # No offer, history, incentives or learned instruction in the executor.
            payload=dict(slot=payload['slot'],blocked=False,input={})
        ref=secrets.token_hex(16)
        self.task=dict(id=ref,status='running',mode=mode,rev=rev,expires=time.monotonic()+360,
                       adviser=life.active(),source=source,parent=parent,origin=rev,ancestor=ancestor,
                       comparison=payload['input'],teacher=teacher,proposal=proposal)
        self.worker=threading.Thread(target=self.ai,args=(mode,payload,rev,ref),daemon=False)
        self.worker.start()
        return dict(id=ref)

    def ai(self,mode,payload,rev,ref):
        try:
            result=self.runner(mode,payload)
            if mode=='lineage':result=descendant_review(result,payload)
            proposed=None
            if mode in ('action','commit'):
                from personal_booking import reflection,inherited,verify_saved
                receipt=result['receipt']
                verify_saved(receipt,payload,mode=='commit')
                if (mode=='action' and not receipt['lesson'] and receipt['outcome']!='unfinished'
                        and any(t['name']=='reserve_slot' for t in receipt['trace'])):
                    try:
                        candidate=self.runner('reflect',reflection(receipt,payload))['receipt']
                        inherited(receipt,payload,candidate)
                        proposed=candidate
                    except Exception:
                        # Keep a verified outcome, never synthesize a replacement rule.
                        proposed=None
            with self.gate:
                if self.store.read()[0]!=rev:raise Conflict()
                if mode in ('action','commit'):
                    from personal_booking import audit
                    r=result['receipt']
                    check(audit(r,payload['blocked'],mode=='commit')==r['outcome'] and
                          r['slot']==payload['slot'] and r['lesson']==payload.get('lesson') and
                          r['blocked']==payload['blocked'])
                    parent=self.task['parent']
                    if proposed:self.task['proposal']=proposed
                    check(all(q['sandbox']!=r['sandbox'] for q in
                              (parent,self.task['ancestor'],self.task['proposal']) if q))
                    if mode=='commit':
                        life=Life(self.store.read()[1])
                        row=life.change('decision',dict(offer=self.task['source'],take=True))
                        row['booking']=dict(draft=parent,executor=r,ancestor=self.task['ancestor'],proposal=self.task['proposal'],
                                context=dict(teacher=self.task['teacher'],offer=self.task['source'],adviser=self.task['adviser'],
                                             genes=list(life.genes[self.task['adviser']]),priorities=life.preferences))
                        self.store.write(rev,[row])
                        self.task['rev']=self.store.read()[0]
                    elif not r['failure'] and r['outcome']!='unfinished':
                        self.task['ticket']=secrets.token_hex(20)
                self.task.update(result=result,status='ready',expires=time.monotonic()+300)
        except Exception as e:
            with self.gate:
                self.task.update(status='stale' if isinstance(e,Conflict) else 'failed')
    def dispatch(self,x):
        check(type(x)==dict and set(x)<={'op','rev','data','day'} and type(x.get('op'))==str)
        day=x.get('day');date(day)
        op=x['op'];value=x.get('data')
        with self.gate:
            rev,rows=self.store.read()
            if self.task and time.monotonic()>self.task['expires'] and not self.worker.is_alive():self.task=None
            if op=='status' and self.task and self.task['mode']=='commit' and self.task['id']==value:
                check(x.get('rev') in (rev,self.task.get('origin')) and self.task['rev']==rev)
                return self.task
            if op!='read' and x.get('rev')!=rev:raise Conflict()
            if self.task and self.task['mode']=='commit' and self.task['status']=='running':
                check(op in ('read','export','preview'),'Wait for the approved slot.')
            if op in ('booking','child','approve'):return self.start_booking(op,value,rev,rows,day)
            if op=='gateway_demo':
                check(self.demo and self.ai_available and not self.inbox and not (self.worker and self.worker.is_alive()),
                      'Open the fictional demo with the local AI kit and finish any current run.')
                check(type(value) is str and value in ('mixed','shared'),'Select a synthetic pair.')
                from gateway_runtime import demo
                return demo(value)
            if op in ('season_run','season_recorded','season_deny','season_approve'):
                from season_gate import request,commit_payload,audit,recorded
                check(self.demo and self.ai_available and not self.inbox and not (self.worker and self.worker.is_alive()),
                      'Open the fictional demo with the local AI kit and finish any current run.')
                if op=='season_deny':
                    self.transfer.pending=None
                    return dict(cancelled=True)
                if op in ('season_run','season_recorded'):
                    self.transfer.pending=None
                    draft=recorded() if op=='season_recorded' else self.runner('lineage',request())
                    return self.transfer.issue(draft,rev)
                draft,offer=self.transfer.consume(value,rev)
                check(self.store.read()[0]==rev)
                return audit(draft,offer,self.runner('commit',commit_payload(offer))['receipt'])
            if op in ('erase','example','leave_demo'):self.replay=None
            if op in ('erase','example','leave_demo'):self.transfer.pending=None
            if op=='export':return dict(version=1,events=rows)
            if op=='leave_demo':
                check(self.saved is not None and not (self.worker and self.worker.is_alive()),'Wait for the review to finish.')
                self.store.close()
                self.store,self.saved=self.saved,None
                self.demo=False
                self.task=None
            elif op=='erase':
                check(value=='ERASE' and not (self.worker and self.worker.is_alive()),'Wait for the current review before erasing.')
                self.store.write(rev,[],clear=True)
                self.task=None
                if self.inbox:self.inbox.clear()
            elif op=='example':
                check(not rows,'Start the example in an empty journal.')
                check(self.inbox is None,'Restart without Telegram for sample data.')
                check(not (self.worker and self.worker.is_alive()),'Wait for the review to finish.')
                initial=sample(day)
                self.task=None
                if not self.demo:
                    self.saved=self.store
                    self.store=Store(':memory:')
                    self.demo=True
                    rev=self.store.read()[0]
                self.store.write(rev,initial)
            elif op=='inbox':
                check(self.inbox is not None,'Telegram is off.')
                return self.inbox.snapshot()
            elif op=='clear_inbox':
                check(self.inbox is not None)
                self.inbox.clear()
            elif op=='status':
                check(self.task and self.task['id']==value and self.task['rev']==rev,'Review expired.')
                if time.monotonic()>self.task['expires']:raise ValueError('Review expired.')
                return self.task
            elif op=='record':
                check(self.task and self.task['id']==value and self.task['rev']==rev and
                      self.task['status']=='ready' and self.task['mode']=='review' and time.monotonic()<=self.task['expires'])
                check(len(rows)<MAX_EVENTS)
                self.store.write(rev,[event('review',dict(self.task['result'],adviser=self.task['adviser'],comparison=self.task['comparison'],
                             offerKey=self.task['offerKey'],
                             priorities=self.task.get('priorities'),decisionCount=self.task['count'],stamp=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')))])
                self.task=None
            elif op=='replay':
                choices={}
                result=scenario(Life(rows),value,choices)
                self.replay=dict(id=secrets.token_hex(16),rev=rev,expires=time.monotonic()+3600,
                                 trial=result['trial'],choices=choices,settings=value.get('priorities'),
                                 allowed=[n for z in result.get('priorities',{}).get('front',[]) for n in [z['name'],*z['ties']]],digest=hashlib.sha256(canon(value).encode()).hexdigest())
                return dict(result,token=self.replay['id'])
            elif op=='front_path':
                check(type(value)==dict and set(value)=={'token','input','name'} and type(value['name'])==str)
                ticket=self.replay_ticket(rev,value['token'])
                check(ticket['digest']==hashlib.sha256(canon(value['input']).encode()).hexdigest())
                chosen=ticket['choices'].get(value['name'])
                check(chosen)
                return front_path(Life(rows),value['input'],chosen)
            elif op=='pick':
                check(type(value)==dict and set(value)=={'name','token'})
                ticket=self.replay_ticket(rev,value['token'])
                name=value['name']
                check(name in ticket['allowed'],'Choose a strategy from the verified frontier.')
                life=Life(rows)
                changes=[life.change('preferences',ticket['settings'])]
                if name in ticket['choices']:
                    check(len(life.trials)<24,'Trial limit reached.')
                    born=event('trial',ticket['choices'][name])
                    life.apply(born)
                    changes.append(born)
                if name!=life.follow:changes.append(life.change('follow',name))
                check(len(rows)+len(changes)<=MAX_EVENTS,'Journal full.')
                self.store.write(rev,changes)
                self.replay=None
            elif op=='weekly_sample':
                from personal_season import sample_weeks
                check(self.demo and not self.inbox and not (self.worker and self.worker.is_alive()))
                self.store.write(rev,sample_weeks(rows))
            elif op in ('weekly_auto','close_week','follow_week'):
                from personal_season import close_week,adopt
                life=Life(rows)
                check(life.p and len(rows)<MAX_EVENTS and not (self.worker and self.worker.is_alive()))
                if op=='weekly_auto':
                    check(type(value)==bool)
                    changes=[event(op,value)]
                elif op=='close_week':
                    changes=[close_week(life,value)]
                else:changes=adopt(life,value)
                self.store.write(rev,changes)
            elif op=='rank_agents':
                from lineage_catalog import rank_cohort
                check(type(value)==dict and set(value)=={'token','input'})
                ticket=self.replay_ticket(rev,value['token'])
                check(ticket['digest']==hashlib.sha256(canon(value['input']).encode()).hexdigest())
                return rank_cohort(Life(rows),value['input'])
            elif op=='follow_agent':
                from lineage_catalog import lookup
                life=Life(rows)
                check(life.p and len(rows)+2<=MAX_EVENTS,'Set goals or check journal capacity.')
                genome=lookup(value)
                name='Agent '+value
                changes=[]
                if name not in life.lineages:
                    from lineage_archive import CURRENT
                    born=event('lineage',dict(name=name,genome=genome,cohort=CURRENT))
                    life.apply(born)
                    changes.append(born)
                else:check(life.lineages[name]==genome,'Different saved genome.')
                changes.append(life.change('follow',name))
                self.store.write(rev,changes)
            elif op=='adopt':
                trial=self.replay_ticket(rev,value)['trial']
                life=Life(rows)
                check(trial and len(life.trials)<24 and len(rows)+2<=MAX_EVENTS,'Trial or journal limit reached.')
                born=event('trial',trial)
                life.apply(born)
                switch=life.change('follow',trial['name'])
                self.store.write(rev,[born,switch])
                self.replay=None
            elif op in ('ai','replay_ai'):
                check(self.ai_available,'Install the optional Windows AI kit first.')
                check(not (self.worker and self.worker.is_alive()) and time.monotonic()-self.last>2,
                      'A review is already running. Try again shortly.')
                life=Life(rows)
                if op=='replay_ai':
                    check(type(value)==dict and set(value) in ({'token','input','index','name'},{'token','input','index','name','selected'}))
                    ticket=self.replay_ticket(rev,value['token'])
                    check(ticket['digest']==hashlib.sha256(canon(value['input']).encode()).hexdigest())
                    chosen=ticket['trial']
                    if 'selected' in value:chosen=ticket['choices'].get(value['selected'])
                    source=review_context(life,value['input'],value['index'],value['name'],chosen)
                    life.preferences=value['input'].get('priorities')
                    mode='review'
                else:
                    check(type(value)==dict and set(value)=={'mode','source'})
                    mode,source=value['mode'],value['source']
                payload=ai_payload(life,mode,source,day)
                self.last=time.monotonic()
                ref=secrets.token_hex(10)
                self.task=dict(id=ref,status='running',mode=mode,rev=rev,expires=time.monotonic()+360,
                               adviser=life.active() if life.p else None,count=len(life.history))
                if op=='replay_ai':self.task['mode']='replay'
                elif mode=='review':
                    self.task['offerKey']=life.review_key(source)
                    self.task['comparison']=payload['input']
                    self.task['priorities']=life.preferences
                if mode=='review' and life.active() in life.lineages:
                    mode='lineage'
                    payload=descendant_payload(life,payload)
                    if op=='ai':
                        comparison=self.task['comparison']
                        self.task['comparison']=dict(type=comparison['type'],accept=comparison['accept'],
                            skip=comparison['skip'],limits=comparison['limits'],agentInput=payload)
                self.worker=threading.Thread(target=self.ai,args=(mode,payload,rev,ref),daemon=False)
                self.worker.start()
                return dict(id=ref)
            elif op!='read':
                life=Life(rows)
                if op=='booking_preview':
                    check(self.demo and life.p,'Fictional demo only.')
                    advice=booking_payload(life,value,day)['input']
                    return dict(comparison=advice,choices=life.preview(value)['choices'])
                if op=='preview':
                    check(life.p)
                    return life.preview(value)
                row=life.change(op,value)
                self.store.write(rev,[row])
            rev,rows=self.store.read()
            view=Life(rows).view(day)
            pending=self.task['id'] if self.task and self.task['status']=='running' else None
            return dict(rev=rev,day=day,demo=self.demo,canLeave=self.saved is not None,aiAvailable=self.ai_available,inbox=bool(self.inbox),pending=pending,bookingReady=self.task['id'] if self.demo and self.task and
                        self.task['mode']=='action' and self.task['status']=='ready' and self.task['rev']==rev else None,
                        bookings=[r['booking'] for r in rows if 'booking' in r],**view)
    def close(self):
        if self.worker:self.worker.join()
        if self.inbox:self.inbox.close()
        self.store.close()
        if self.saved:self.saved.close()

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def reply(self,status,data,mime='application/json'):
        self.send_response(status)
        self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'")
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        files={'/':('personal.html','text/html'),'/personal.js':('personal.js','text/javascript'),
               '/personal-booking.js':('personal-booking.js','text/javascript'),
               '/lineage-data.js':('lineage-data.js','text/javascript'),
               '/personal-lineage.js':('personal-lineage.js','text/javascript'),
               '/season.js':('season.js','text/javascript'),
               '/gateway.css':('gateway.css','text/css'),
               '/gateway-data.js':('gateway-data.js','text/javascript'),
               '/gateway.js':('gateway.js','text/javascript'),
               '/boundary.css':('boundary.css','text/css'),
               '/boundary-data.js':('boundary-data.js','text/javascript'),
               '/boundary.js':('boundary.js','text/javascript'),
               '/weekly.js':('weekly.js','text/javascript'),
               '/season-research.js':('season-research.js','text/javascript'),
               '/season-data.js':('season-data.js','text/javascript'),
               '/season.css':('season.css','text/css'),
               '/lineage.css':('lineage.css','text/css'),
               '/selection-study.json':('selection-study.json','application/json'),
               '/transfer-approval.json':('transfer-approval.json','application/json'),
               '/transfer-study.json':('transfer-study.json','application/json'),
               '/booking-approval.json':('booking-approval.json','application/json'),
               '/booking-study.json':('booking-study.json','application/json'),
               '/personal-frontier.js':('personal-frontier.js','text/javascript'),
               '/personal-replay.js':('personal-replay.js','text/javascript'),
               '/personal.css':('personal.css','text/css'),'/calendar.js':('calendar.js','text/javascript')}
        if self.headers.get('Host')!=self.server.host or self.path not in files:return self.reply(404,b'{}')
        name,mime=files[self.path]
        if name=='lineage-data.js':
            from lineage_catalog import checked_script
            try:body=checked_script()
            except (OSError,ValueError):return self.reply(503,b'{}')
            return self.reply(200,body,mime)
        return self.reply(200,(ROOT/name).read_bytes(),mime)
    def do_POST(self):
        host=self.server.host
        if (self.path!='/personal' or self.headers.get('Host')!=host or self.headers.get('Origin')!='http://'+host
            or self.headers.get('Content-Type')!='application/json' or
            not hmac.compare_digest(self.headers.get('X-LifeBranch','').encode(),self.server.key.encode())):
            self.close_connection=True
            self.reply(403,b'{}')
            # Closing a socket with an unread POST can reset the response on Windows.
            # Discard only a bounded body after refusal. Never parse or dispatch it.
            try:
                n=int(self.headers.get('Content-Length','0'))
                if 0<n<=131072:
                    self.connection.settimeout(0.25)
                    self.rfile.read1(n)
            except (ValueError,OSError):
                pass
            return
        try:
            n=int(self.headers.get('Content-Length','0'))
            check(1<=n<=131072,'Request too large.')
            obj=json.loads(self.rfile.read(n))
            result=self.server.app.dispatch(obj)
            data=canon(result).encode()
        except Conflict:return self.reply(409,b'{"error":"Journal changed. Reload to see the latest decisions."}')
        except (ValueError,TypeError,KeyError,RecursionError,OverflowError) as err:
            message=str(err) if type(err)==ValueError and len(str(err))<=100 else 'Check the fields and try again.'
            return self.reply(400,canon(dict(error=message)).encode())
        except Exception:return self.reply(500,b'{"error":"Local operation stopped. No automatic fallback."}')
        return self.reply(200,data)

class Server(ThreadingHTTPServer):
    daemon_threads=False
    def __init__(self,app):
        super().__init__(('127.0.0.1',0),Handler)
        self.app=app
        self.host='127.0.0.1:'+str(self.server_port)
        self.key=secrets.token_hex(24)
        self.url='http://'+self.host+'/#'+self.key
    def get_request(self):
        conn,address=super().get_request()
        conn.settimeout(8)
        return conn,address
    def server_close(self):
        super().server_close()
        self.app.close()

if __name__=='__main__':
    args=argparse.ArgumentParser()
    for flag in ('demo','no-browser','telegram'):args.add_argument('--'+flag,action='store_true')
    ns=args.parse_args()
    if ns.demo and ns.telegram:args.error('The fictional demo cannot connect Telegram.')
    if getattr(sys,'frozen',False) and 'LIFEBRANCH_KIT_ROOT' not in os.environ:
        os.environ['LIFEBRANCH_KIT_ROOT']=str(Path(sys.executable).resolve().parent)
    if ns.demo:db=':memory:'
    else:
        folder=Path(os.environ.get('LOCALAPPDATA',Path.home()/'.local/share'))/'LifeBranch'
        folder.mkdir(parents=True,exist_ok=True)
        db=folder/'personal.sqlite3'
    inbox=None
    if ns.telegram:
        from telegram_inbox import Inbox
        inbox=Inbox()
    app=App(Store(db),inbox=inbox,demo=ns.demo)
    if ns.demo:app.store.write(app.store.read()[0],sample(dt.date.today().isoformat()))
    with Server(app) as srv:
        print('Private local link. Press Ctrl+C to stop.\n'+srv.url,flush=True)
        if not ns.no_browser:webbrowser.open(srv.url)
        try:srv.serve_forever()
        except KeyboardInterrupt:pass
