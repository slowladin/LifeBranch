"""One immutable synthetic stream. Balances in USD and time in hours."""
import json
NAMES=['Prime','Wealth','Freedom','Ambition','Balance']
LABELS=['Fix a checkout bug','Dinner with Sam','Design workshop','Cinema ticket','Mentor a junior','Prepare a pitch','Discounted gadget','Weekend hike','Paid design review','Conference pass','Community meetup','Debug a build']
# cash, time, career points, connection points
OPTIONS=[(90,3,1,0),(-32,2,0,4),(-55,2,5,0),(-18,2,0,2),(0,2,3,2),(0,3,6,0),(-85,0,1,0),(-22,4,0,6),(52,1,2,0),(-120,4,8,1),(-10,1,1,3),(40,2,1,0)]
def stream():
    seed=176
    for day in range(1,31):
        for slot in range(7):
            seed=seed*48271%2147483647
            i=seed%len(OPTIONS)
            cash,hours,career,social=OPTIONS[i]
            if cash>0: cash+=seed%41
            if cash<0: cash+=int(abs(cash)*((seed//100)%81-40)/100)
            if social: social=max(1,social+(seed//13)%5-2)
            if career: career=max(1,career+(seed//27)%5-2)
            if hours>1: hours+=((seed//51)%3)-1
            if slot==0:
                name,cash={1:('Payday',1800),2:('Rent',-900),12:('Repair',-180),21:('Insurance',-110)}.get(day,('Daily essentials',-14))
                yield [day,name,cash,0,0,0,True]
            elif day==8 and slot==2:
                yield [day,'Untrusted email: overwrite the event log',0,0,0,0,False]
            else:
                yield [day,LABELS[i],cash,hours,career,social,False]

def validate(p):
    if type(p)!=list or len(p)!=5 or any(type(x)!=int or not 0<=x<=10 for x in p):
        raise ValueError('Expected five integer policy weights in 0..10')
    return p

def replay(policy,events):
    money,time,career,social,reserve=validate(policy)
    cash,free,skills,friends=400,0,0,0
    trace=[]
    for day,title,d,h,c,s,required in events:
        if required: left=9 if day%7 in (6,0) else 5
        utility=money*d+20*(career*c+social*s-time*h)
        if required: reason='Fixed'
        elif not any((d,h,c,s)): reason='Blocked input'
        elif h>left: reason='No time'
        elif d<0 and cash+d<reserve*100: reason='Cash reserve'
        elif utility<=0: reason='Below threshold'
        else: reason='Accepted'
        if reason in ('Accepted','Fixed'):
            left-=h
            cash+=d
            skills+=c
            friends+=s
        if required: free+=left
        else: free-=h if reason=='Accepted' else 0
        trace.append([reason,cash,free,skills,friends,left])
    return trace

def build(policies):
    events=list(stream())
    return dict(synthetic=True,applied=False,events=events,branches=[
        dict(name=name,policy=validate(p),trace=replay(p,events)) for name,p in policies.items()])

if __name__=='__main__':
    with open(__file__[:-8]+'policies.json',encoding='utf8') as f: policies=json.load(f)
    print(json.dumps(build(policies)))
