"""Recompute all saved stress-test cells independently of JS. Synthetic inputs only."""
import json,sys
base=__file__[:-len('audit_stress.py')]
sys.path.insert(0,base)
from audit import simulate,utility
from world import LABELS,OPTIONS

def catalogue(seed):
    def draw(n):
        nonlocal seed
        seed=(seed*48271)%2147483647
        return seed%n
    while True:
        j=draw(len(LABELS))
        cash,h,c,s=OPTIONS[j]
        if cash>0: cash+=draw(41)
        if cash<0: cash+=int(abs(cash)*(draw(81)-40)/100)
        if h>1: h+=draw(3)-1
        if c: c=max(1,c+draw(5)-2)
        if s: s=max(1,s+draw(5)-2)
        yield LABELS[j],cash,h,c,s

def generate_conditions(source):
    conditions=[[] for _ in range(5)]
    for day in range(1,6):
        group=[[day,*next(source),False] for _ in range(6)]
        for idx,c in enumerate(conditions):
            c.append([day,'Essentials',-14,0,0,0,True])
            if idx in [1,2]: offers=sorted(group,key=lambda e:e[2]>0,reverse=idx==1)
            elif idx==3: offers=group[:3]+[[day,'Empty',0,0,0,0,False]]*3
            elif idx==4: offers=[[day,'Urgent',240,4,2,0,False]]+group[1:]
            else: offers=group
            c.extend(offers)
    return conditions

def ledger(events,guard):
    row=['Start',1700,0,0,0,0]
    for i,e in enumerate(events):
        row=simulate(e,row,[8,7,6,5,3],guard,i)
        assert row[5]>=0
    return row

def verify():
    with open(base+'bench.json') as f: bench=json.load(f)
    with open(base+'refinement.json') as f: model=json.load(f)
    assert model['validationSeed']!=model['trainingSeed']
    assert len(bench['grid'])==25 and len(bench['policies'])==len(bench['scores'])==3
    source=catalogue(model['trainingSeed'])
    samples=[[ (ev,ledger(ev,0)) for ev in generate_conditions(source)] for _ in range(200)]
    def train(rule):
        return [sum(utility(ledger(group[j][0],rule),group[j][1],[30,30,20,20]) for group in samples)/200 for j in range(5)]
    for h in model['history']:
        assert len(h)==8 and all(abs(score*1000-i)<=0.50000001 for score,i in zip(train(h[:3]),h[3:]))
    assert max(model['history'],key=lambda h:min(h[3:]))[:3]==model['rule']
    for k,item in zip([1]+list(range(10,241,10)),bench['grid']):
        assert item['rule']==model['rule'][:2]+[k]
        assert abs(min(train(item['rule']))-item['floor'])<1e-8
    assert bench['policies']==[[2,4,0],model['rule'],max(bench['grid'],key=lambda item:item['floor'])['rule']]
    count=bench['count']
    assert count==1000
    entries=[[[] for _ in range(5)] for _ in bench['policies']]
    source=catalogue(model['validationSeed'])
    for _ in range(count):
        for j,events in enumerate(generate_conditions(source)):
            control=ledger(events,0)
            for i,rule in enumerate(bench['policies']):
                trial=ledger(events,rule)
                score=utility(trial,control,[30,30,20,20])
                entries[i][j].append((score,[x-y for x,y in zip(trial[1:5],control[1:5])]))
    for i,by_env in enumerate(entries):
        for j,records in enumerate(by_env):
            cell=bench['scores'][i][j]
            scores=[s for s,_ in records]
            wins=sum(s>1e-8 for s in scores)
            losses=sum(s< -1e-8 for s in scores)
            assert [wins,losses,count-wins-losses]==[cell['wins'],cell['losses'],cell['ties']]
            assert abs(sum(scores)/count-cell['mean'])<1e-8
            assert abs(cell['worst']-min(scores))<1e-8 and abs(cell['best']-max(scores))<1e-8
            assert len(cell['change'])==4 and 0<=cell['bad']<count and 0<=cell['good']<count
            assert abs(scores[cell['bad']]-min(scores))<1e-8
            assert abs(scores[cell['good']]-max(scores))<1e-8
            assert abs(sorted(scores)[count//10]-cell['p10'])<1e-8
            for k,value in enumerate(cell['change']):
                assert abs(sum(d[k] for _,d in records)/count-value)<1e-8
    return dict(verified=True,compared=len(entries)*5*count,ledgers=(len(entries)+1)*5*count)
if __name__=='__main__': print(json.dumps(verify()))
