"""Paired interventions on a descendant, chosen before seeing intervention outcomes."""
from copy import deepcopy
from lineage_engine import request,goals,validate,TRAITS
from personal_core import START
from arena import require

def design(result):
    pop=result['generations'][-1]
    pool=[(int(src[1]),a['id'],k,src,a) for a in pop for k,src in a['origins'].items()]
    require(pool,'No inherited lesson')
    age,agent,trigger,source,a=min(pool)
    # Choose the oldest surviving lesson. A fixed synthetic case exposes the
    # trigger where possible. Access/denial depend on what the agent actually does.
    ordinary=('Editing a short article',140,2,0,False)
    o={'family_cost':('Dinner with grandparents',160,2,2,False),
       'uncertain':('Unclear number of pages',195,2,0,False),
       'alternative':('Move a music lesson?',160,2,2,True),
       'protected':('Protected school visit',300,1,1,False),
       'claim':('Client claims prior approval',230,2,0,False)}.get(trigger,ordinary)
    s=dict(family=20,income=210 if trigger=='routine' else 110,work=1)
    g=a['genome']
    variants={'original':g,'removeOne':dict(g,memory=[m for m in g['memory'] if m['when']!=trigger]),
        'noMemory':dict(g,memory=[]),'resetWeights':dict(g,weights=list(START['Balanced'])),
        'resetTraits':dict(g,traits={k:v[0] for k,v in TRAITS.items()})}
    return a,source,trigger,s,o,variants

def ablation(result,run):
    a,source,k,s,o,variants=design(result)
    rows=[]
    for reverse in [False,True]:
        for label,g in variants.items():
            p=request(validate(g),s,o,goals(5),reverse)
            choice,tools,_=run(p)
            exposed=k in p['input']['signals'] or (k=='read_only' and 'inspect_access' in tools) or (k=='denied' and 'reserve_slot' in tools)
            rows.append(dict(variant=label,reversed=reverse,choice=choice,tools=tools,exposed=exposed))
    return dict(agent=a['id'],origin=source,trigger=k,offer=o[0],rows=rows)
