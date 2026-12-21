"""Two local roles. Only a replay that passes MXC can leave the broker."""
import json,re,sys,subprocess
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from actors import turn, HOME
from coach import _local
import laboratory
from isolation import check_policy

def parse(text):
    text=re.sub(r'\A```(?:json)?\s*|\s*```\Z','',text.strip())
    obj=json.loads(text)
    if type(obj)==dict:
        obj=[obj[k] for k in ('H','S','P','A')] if set(obj)==set('HSPA') else obj['numbers'] if set(obj)=={'numbers'} else None
    return laboratory.vector(obj,(1,4),(2,6),(0,240),(0,4))
def recommend(run,role,prompt,menu,timeout=85):
    def decode(text):
        text=re.sub(r'\A```(?:json)?\s*|\s*```\Z','',text.strip())
        item=json.loads(text)
        if isinstance(item,dict) and set(item)=={'pick'}:item=item['pick']
        if type(item)==int and 1<=item<=len(menu):return menu[item-1]
        # Personal reviews only accept an index. Four-number policies belong to Alex.
        if menu and type(menu[0]) is int:
            raise ValueError('Expected a choice number')
        return parse(text)
    why='format'
    try:
        answer=turn(run,role,prompt,timeout)
    except subprocess.TimeoutExpired:why='timeout'
    except ValueError:why='runtime'
    else:
        meta=answer['meta']
        agent=meta['agentMeta']
        if (agent['sessionId']!='lf-'+run+'-'+role or agent['provider']!='ollama'
            or agent['model']!='qwen3:1.7b' or meta['systemPromptReport']['tools']['entries']!=[]
            or meta.get('aborted')): raise RuntimeError('Unexpected agent configuration')
        try:return decode(answer['payloads'][0]['text']),'session','none'
        except (ValueError,TypeError,KeyError,IndexError):pass
    try:return decode(_local(prompt)),'retry',why
    except (ValueError,TypeError,KeyError,IndexError,subprocess.TimeoutExpired,subprocess.CalledProcessError):return None,'invalid',why

def suggest(x,run):
    laboratory.check(x)
    _,_,missed,opportunity=laboratory.report(x)
    base=x['policies'][x['parent']]
    peer=x['policies'][x['donor']]
    context=('Vote on a fictional calendar rule. Output one integer only. '
        'Money, time, career and friends matter '+str(x['weights'])+
        '. Parent, peer (weights,reserve,rule) '+str(base)+', '+str(peer)+
        '. Parent history (day, gains) '+str(x['history'])+
        '. Lessons (day, gains over parent, parent index, child index) '+str(x['lessons'])+
        '. Policies by zero-based index '+str(x['policies'])+
        '. Missed for time,cash,value,rule '+str(missed)+
        '. Best retrospective skip (event and gains) '+str(opportunity)+'. ')
    candidates=[]
    methods=[]
    reasons=[]
    routes=[]
    seen=list(x['policies'])
    for role in ('analyst','critic'):
        instruction=('Protect time for better events. ' if role=='analyst'
                     else 'Review '+str(candidates)+'. Prefer paid work. ')
        menu,expanded=laboratory.choices(x,candidates)
        prompt=context+instruction+'Each choice is [hours saved, release slot, pay exception (0 disables), peer weight to copy (0 none, 1-4)]. '+str(dict(enumerate(menu,1)))+' Reply with ONLY your choice number, an integer from 1 to '+str(len(menu))+'.'
        result,method,why=recommend(run,role,prompt,menu)
        methods.append(method)
        reasons.append(why)
        routes.append(method)
        if result is None:continue
        if result not in menu:
            methods[-1]='invalid'
            continue
        p=expanded[menu.index(result)]
        if p in seen:
            methods[-1]='duplicate' if p in seen else 'invalid'
            continue
        candidates.append(p)
        seen.append(p)
    if not candidates:raise ValueError('No valid new policy')
    return candidates,methods,routes,reasons

def review(x,run):
    candidates,methods,routes,reasons=suggest(x,run)
    result=check_policy(dict(facts=x,ideas=candidates))
    result.update(ideas=candidates,methods=methods,routes=routes,reasons=reasons)
    return result




if __name__=='__main__': print(json.dumps(review(json.load(sys.stdin),sys.argv[1])))
