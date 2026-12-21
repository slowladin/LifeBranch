"""Only weights and the signs of five differences per strategy enter this gate."""
def check_week(x):
    if type(x)!=dict or set(x)!={'weights','signals'}:
        raise ValueError('Week schema')
    def vector(v,lo,hi):
        return type(v)==list and len(v)==5 and all(type(i)==int and lo<=i<=hi for i in v)
    if not vector(x['weights'],0,10) or not any(x['weights']):
        raise ValueError('Weights')
    if type(x['signals'])!=list or len(x['signals'])!=5 or not all(vector(r,-1,1) for r in x['signals']):
        raise ValueError('Signals')
    return x

def verify_week(packet):
    x=check_week(packet['week'])
    ids=packet['votes']
    if (type(ids)!=list or len(ids)!=2 or not all(type(v)==int and -1<=v<=4 for v in ids)
        or max(ids)<0 or ids[0]==ids[1]):
        raise ValueError('Votes')
    scores=[sum(v*w for v,w in zip(row,x['weights'])) for row in x['signals']]
    chosen=max([i for i in ids if i>=0],key=lambda i:scores[i])
    return dict(scores=scores,pick=chosen if scores[chosen]>0 else -1)

def advise(x,run):
    from council import recommend
    from isolation import check_policy
    check_week(x)
    votes=[]
    methods=[]
    for role in ('analyst','critic'):
        menu=[i for i in range(5) if i not in votes]
        prompt=('Pick one index. Output ONLY its integer. Cash,time,career,social,health weights '+str(x['weights'])+
                '. Changes vs baseline (-/0/+): '
                +('Find a strong alternative. ' if votes else 'Select a promising rule. ')+
                ' '.join(str(k+1)+'='+''.join('-0+'[v+1] for v in x['signals'][i]) for k,i in enumerate(menu))+
                '. Reply with ONE digit 1 to '+str(len(menu))+'.')
        result,method,_=recommend(run,role,prompt,menu,timeout=165)
        if type(result)!=int or result not in menu:
            result,method=-1,'invalid'
        votes.append(result)
        methods.append(method)
    if max(votes)<0:raise ValueError('No valid vote')
    verdict=check_policy(dict(week=x,votes=votes))
    return dict(**verdict,votes=votes,methods=methods)
