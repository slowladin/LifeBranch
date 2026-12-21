"""Shared numeric protocol for the trusted adapter and the isolated worker."""
import sys,json
def vector(row,*bounds):
    if type(row)!=list or len(row)!=len(bounds) or not all(type(v)==int and lo<=v<=hi for v,(lo,hi) in zip(row,bounds)):
        raise ValueError('vector out of range')
    return row

def policy(row):
    if type(row)!=list or len(row) not in (6,8):raise ValueError('policy')
    vector(row[:5],*([(0,10)]*5))
    if len(row)==6:vector(row[5:],(0,3))
    else: vector(row[5:],(1,4),(2,6),(0,240))
    return row

def check(x):
    if type(x)!=dict or set(x)!={'n','start','offers','weights','policies','parent','donor','history','lessons'}:raise ValueError('packet')
    vector([x['n']],(35,175))
    if x['n']%35:raise ValueError('window')
    vector(x['start'],(-6000,28000),(0,240),(0,2000),(0,2000),(0,9))
    vector(x['weights'],*([(0,100)]*4))
    if not sum(x['weights']):raise ValueError('weights')
    if type(x['offers'])!=list or len(x['offers'])!=35:raise ValueError('events')
    for j,row in enumerate(x['offers']):
        vector(row,(-900,1800),(0,6),(0,10),(0,8))
        if j%7 and not -200<=row[0]<=200:raise ValueError('optional cash')
        if not j%7 and row[1:]!=[0,0,0]:raise ValueError('fixed')
    if type(x['policies'])!=list or not 7<=len(x['policies'])<=14:raise ValueError('pool')
    for p in x['policies']:policy(p)
    vector([x['parent'],x['donor']],*([(0,len(x['policies'])-1)]*2))
    for k in ('history','lessons'):
        if type(x[k])!=list or len(x[k])>5:raise ValueError('memory')
        for line in x[k]:vector(line,(1,25),(-10000,10000),(-45,45),(-400,400),(-400,400),*([(0,len(x['policies'])-1)]*2 if k=='lessons' else []))
    return x

def choices(x,admitted):
    base=x['policies'][x['parent']]
    peer=x['policies'][x['donor']]
    seen=x['policies']+admitted
    def expand(v):
        weights=base[:5]
        if v[3]:weights[v[3]-1]=peer[v[3]-1]
        return weights+v[:3]
    # Propose a short, diverse menu of unused mutations for a tiny local model.
    axes=[i+1 for i in range(4) if base[i]!=peer[i]] or [0]
    menu=[]
    for i in range(20):
        h,s,p=[(2,4,0),(3,5,75),(1,3,40),(4,6,110),(2,5,90),(3,4,55),(2,6,120),(1,4,65),(4,5,90),(3,6,100)][i%10]
        v=[h,s,p,axes[i%len(axes)] if (i%2)^(i>=10) else 0]
        if expand(v) not in seen and expand(v) not in list(map(expand,menu)):menu.append(v)
        if len(menu)==4:break
    if not menu:raise ValueError('No novel options')
    return menu,list(map(expand,menu))

def report(x):
    from audit import simulate,utility
    check(x)
    prior=['Opening']+x['start']
    start=x['n']-35
    events=[[(start+j)//7+1,'',*e,j%7==0] for j,e in enumerate(x['offers'])]
    def replay(p,skip=-1):
        row=prior
        result=[]
        for j,event in enumerate(events):
            if j==skip:row=['Skipped',*row[1:]]
            else: row=simulate(event,row,p[:5],p[5] if len(p)==6 else p[5:],start+j)
            result.append(row)
        return result
    parent=x['policies'][x['parent']]
    observed=replay(parent)
    missed=[sum(r[0]==reason for r in observed) for reason in ('No time','Cash reserve','Below threshold','Policy guard')]
    opportunity=[0,0,0,0,0]
    best=0
    for j,row in enumerate(observed):
        if row[0]!='Accepted':continue
        alternative=replay(parent,j)[-1]
        score=utility(alternative,observed[-1],x['weights'])
        if score>best+1e-8:
            best=score
            opportunity=[start+j+1]+[a-b for a,b in zip(alternative[1:5],observed[-1][1:5])]
    return replay,observed,missed,opportunity

def evaluate(packet):
    if 'week' in packet:
        from weekgate import verify_week
        return verify_week(packet)
    from audit import utility
    x=packet['facts']
    replay,rows,missed,opportunity=report(x)
    proposals=packet['ideas']
    if not 1<=len(proposals)<=2:raise ValueError('ideas')
    ratings=[]
    for p in proposals:
        policy(p)
        if p not in choices(x,proposals[:len(ratings)])[1]:raise ValueError('not offered')
        if len(p)!=8 or p in x['policies'] or p in proposals[:len(ratings)]:raise ValueError('duplicate or malformed')
        parent,peer=[x['policies'][x[k]] for k in ('parent','donor')]
        diff=[j for j in range(5) if p[j]!=parent[j]]
        if len(diff)>1 or any(j==4 or p[j]!=peer[j] for j in diff):raise ValueError('non-peer mutation')
        end=replay(p)[-1]
        ratings.append(round(utility(end,rows[-1],x['weights']),8))
    return dict(pick=ratings.index(max(ratings)),ratings=ratings,missed=missed,
                opportunity=opportunity,closing=rows[-1][1:])

if __name__=='__main__':
    root=__file__[:-len('laboratory.py')]
    sys.path.insert(0,root)
    def denied(path,mode):
        try:
            with open(path,mode):pass
        except PermissionError:return True
        raise RuntimeError('Permission check failed')
    with open(root+'input.json',encoding='utf8') as f: packet=json.load(f)
    # This fixture is never a user path. No instruction in the stream becomes a command.
    checks=[denied(root+'input.json','a'),denied(sys.argv[1],'r'),denied(root+'new.txt','x')]
    result=evaluate(packet)
    result['blocked']=checks
    with open('verdict.json','x',encoding='utf8') as f:json.dump(result,f,allow_nan=False)
    with open('finished','x') as f:f.write('ok')
