"""Second, independent ledger implementation. Uses only synthetic JSON, no imports beyond json."""
import json

def utility(a,b,weights):
    return sum((a[j+1]-b[j+1])*w/unit for j,(w,unit) in
               enumerate(zip(weights,(100,2,5,5)))) / sum(weights)

def simulate(event, row, policy, guard, idx):
    day,_,cost,duration,skill,connections,required=event
    _,balance,free,work,friends,hours=row
    income,time,career,social,floor=policy
    if required:
        hours=9 if day%7 in (6,0) else 5
        free+=hours
        reason='Fixed'
    elif not any((cost,duration,skill,connections)):
        reason='Blocked input'
    elif hours<duration:
        reason='No time'
    elif cost<0 and balance+cost<floor*100:
        reason='Cash reserve'
    elif income*cost/20 + career*skill + social*connections <= time*duration:
        reason='Below threshold'
    elif (isinstance(guard,list) and duration and idx%7 < guard[1] and hours-duration < guard[0]
          and (not guard[2] or cost < guard[2]) or guard==1 and idx%7<=3 and duration and hours-duration<2 or
          guard==2 and cost < -60 or guard==3 and duration>=3 and cost<=0):
        reason='Policy guard'
    else:
        reason='Accepted'
    if reason in ('Fixed','Accepted'):
        balance+=cost
        free-=duration
        work+=skill
        friends+=connections
        hours-=duration
    return [reason,balance,free,work,friends,hours]

def audit_council(b,events,prior):
    from laboratory import evaluate
    n=b['born']
    candidates=[x for x in prior.values() if not x.get('manual')]
    parent=prior[b['parent']]
    initial=['Start',400,0,0,0,0]
    opening=parent['trace'][n-36] if n>35 else initial
    def gains(a,z):return [a[j]-z[j] for j in range(1,5)]
    def score(p):return utility(p['trace'][n-1],p['trace'][n-36] if n>35 else initial,b['goal'])
    assert parent is max(candidates,key=score)
    peer=max([x for x in candidates if x is not parent],key=score)
    policies=[x['policy']+(x['guard'] if isinstance(x.get('guard'),list) else [x.get('guard',0)]) for x in candidates]
    history=[[e//7]+gains(parent['trace'][e-1],parent['trace'][e-36] if e>35 else initial) for e in range(parent.get('born',0)+35,n+1,35)]
    lessons=[]
    for j,x in enumerate(candidates):
        if not x.get('born'):continue
        origin=prior[x['parent']]
        i=x['born']+34
        lessons.append([x['born']//7]+gains(x['trace'][i],origin['trace'][i])+[candidates.index(origin),j])
    c=b['council']
    assert c['history']==history and c['lessons']==lessons and c['donor']==peer['name']
    x=dict(n=n,start=opening[1:],offers=[e[2:6] for e in events[n-35:n]],weights=b['goal'],policies=policies,
           parent=candidates.index(parent),donor=candidates.index(peer),history=history,lessons=lessons)
    verdict=evaluate(dict(facts=x,ideas=c['ideas']))
    assert len({tuple(v) for v in c['ideas']})==len(c['ideas'])
    assert all(c[k]==v for k,v in verdict.items()) and all(z is True for z in c['blocked']) and len(c['blocked'])==3
    assert b['missed']==c['missed'][:3] and b['policy']+b['guard']==c['ideas'][c['pick']]
    assert len(c['routes'])==len(c['methods'])==len(c['reasons'])==2
    assert sum(m in ('session','retry') for m in c['methods'])==len(c['ideas'])
    for m,r,f in zip(c['methods'],c['routes'],c['reasons']):
        assert r in ('session','retry','invalid') and m in (r,'duplicate','invalid')
        assert (f=='none' if r=='session' else f in ('timeout','runtime','format'))
    assert b['depth']==parent.get('depth',0)+1 and b['source']=='OpenClaw'

def audit(state,protected=False):
    events=state['events']
    branches=state['branches']
    initial=['Start',400,0,0,0,0]
    prior={}
    trials=[]
    assert len(events)==210
    assert all(e[0]==1+i//7 and e[6]==(i%7==0) for i,e in enumerate(events))
    for b in branches:
        name=b['name']
        assert name not in prior
        n=b.get('born',0)
        policy=b['policy']
        guard=b.get('guard',0)
        assert len(policy)==5 and all(type(x)==int and 0<=x<=10 for x in policy)
        if type(guard) is list:
            assert (b.get('manual')=='test' or b.get('council') or b['name']=='Adopted') and len(guard)==3 and all(type(x)==int for x in guard)
            assert 1<=guard[0]<=4 and 2<=guard[1]<=6 and 0<=guard[2]<=240
        else:
            assert type(guard) is int and guard in range(4)
        rows=[]
        if n:
            assert n==35*(len(trials)+1)
            if protected or 'council' in b:audit_council(b,events,prior)
            parent=prior[b['parent']]
            rows=parent['trace'][:n]
            assert rows==b['trace'][:n]
            w=b['goal']
            def last_five(candidate):
                trace=candidate['trace']
                return utility(trace[n-1],trace[n-36] if n>35 else initial,w)
            assert all(last_five(x)<=last_five(parent)+1e-8 for x in prior.values() if not x.get('manual'))
            hypothetical=rows[n-36] if n>35 else initial
            for i in range(n-35,n):
                hypothetical=simulate(events[i],hypothetical,policy,guard,i)
            assert abs(utility(hypothetical,rows[-1],w)-b['training'])<1e-7
        for i in range(n,len(events)):
            row=simulate(events[i],rows[-1] if rows else initial,policy,guard,i)
            assert row[-1]>=0 and row==b['trace'][i],(name,i,row,b['trace'][i])
            rows.append(row)
        assert rows==b['trace']
        if n:
            end=n+34
            old=parent['trace'][end]
            new=rows[end]
            trials.append(dict(name=name,source=b['source'],parent=parent['name'],day=n//7,
                               difference=[a-c for a,c in zip(new[1:5],old[1:5])],
                               score=round(utility(new,old,w),5)))
        prior[name]=b
    assert len(trials)==5
    return dict(events=len(events),ledgers=len(branches),verified=True,trials=trials)

if __name__=='__main__':
    with open(__file__[:-8]+'field.json',encoding='utf8') as f:
        print(json.dumps(audit(json.load(f))))
