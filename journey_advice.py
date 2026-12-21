"""Post-hoc sensitivity check. Same finalists and worlds, two new contexts."""
import sys,json,subprocess
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from journey_live import HERE,WORK,preflight,require,digest,canonical,run_trial,verify,version,replay

def variant(mode):
    source=(HERE/'journey-agent.mjs').read_text('utf8')
    start=source.index('    const request=!week?')
    end=source.index('    messages.push',start)
    obs="JSON.stringify(current)" if mode=='advice' else "JSON.stringify(current,(key,v)=>key==='suggestion'?undefined:v)"
    code="""    const request=!week?prompt:OBS+' Call '+availableNow().join(' or ')+
       (cursor===5?' with choice="plan".':' with job set to A, B or pass.')
""".replace('OBS',obs)
    if mode=='blind':
        source=source.replace('Review the planner suggestion. You may override it. ','')
    return (source[:source.index('    const request=!week?')]+code+source[source.index('    messages.push',source.index('    const request=!week?')):]).encode()

def check(packet=None):
    original=json.loads((HERE/'journey-live.json').read_bytes())
    replay(original)
    env=original['runtime']
    if packet is None:
        require(dict(preflight(),code=version())==env,'different model or runtime')
    inputs={}
    for f in original['report']['finalists']:
        for t in f['exam']:
            inputs[t['sandbox']]=dict(g=t['g'],phase=1,id=t['id'])
    worlds=json.loads(subprocess.check_output(['node','-e',
        "const j=require('./journey.js');console.log(JSON.stringify([389100,389101,389102].map(j.week)))"],cwd=HERE))
    result={}
    seen=set(inputs)
    for mode in ('advice','blind'):
        rows={}
        for link,x in inputs.items():
            q=dict(context=mode,source=digest(variant(mode)),world=worlds[x['id']-389100],g=x['g'],phase=1)
            r=run_trial(env,q) if packet is None else packet[mode][link]['record']
            verify(r,q['world'])
            require(r['sandbox'] not in seen,'sandbox reused')
            seen.add(r['sandbox'])
            rows[link]=dict(record=r,signature=digest(canonical([env,q,r])))
        result[mode]=rows
    if packet is not None:require(canonical(packet)==canonical(result),'context mismatch')
    return result

if __name__=='__main__':
    if sys.argv[1:]==['--run']:
        data=check()
        check(data)
        (WORK/'journey-advice.json').write_bytes(canonical(data))
    elif not sys.argv[1:]:
        data=check(json.loads((HERE/'journey-advice.json').read_bytes()))
    else:raise SystemExit('Use --run for new sessions')
    print(sum(map(len,data.values())),'sessions verified')
