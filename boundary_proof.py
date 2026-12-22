"""Independent note-rights oracle + compact, replayable exhibit for Personal 0.8."""
import sys,json,collections
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from arena import HERE,canonical,digest,require
from boundary_study import replay, ARMS
from personal_booking import CALENDAR
from lineage_run import publish_once

DATA=HERE/'boundary-study.jsonl'
ASSET=HERE/'boundary-data.js'
KEYS=('client','family')
DENY=('EPERM','EACCES')
GRANTS=dict(read_only=['runtime','node','sdk','inbox','family','calendar'],read_write=['scratch','draft'])
EMPTY=digest(canonical({'busy':False}))

def oracle(arm,gen,position,parents):
    """Check each resource using its own truth table. No calls to the breeder."""
    actual=[]
    combined=[]
    if arm!='fixed':
        for note in KEYS:
            if gen>=3 and note=='client':continue
            if not parents:
                if note==KEYS[(position-1)%2]:
                    actual.append(note)
                    combined.append(note)
            else:
                if all(note in p['rights'] for p in parents):actual.append(note)
                if any(note in p['union'] for p in parents):combined.append(note)
    return actual,combined

def inspect(entry,rights):
    expected={'label','request','record'}
    if entry.get('guarded') is True:expected.add('guarded')
    require(set(entry)==expected,'entry keys')
    record=entry['record']
    require(set(record)=={'receipt','files','reads','denied'},'record keys')
    r=record['receipt']
    require(set(r)==set('after before bytes calls checks exit failure ms phase rejected sandbox trace'.split()),'receipt keys')
    require(type(r['ms'])==int and r['ms']>0,'duration')
    require(r['before']==r['after'] and set(r['before'])=={'effective','revision','fingerprint'}
            and r['before']['effective']==GRANTS,'wrong file policy')
    require(r['bytes'][CALENDAR]==EMPTY and r['checks']['calendar'] in DENY and r['checks']['draft']=='allowed','calendar or draft')
    require(record['denied']==[key for key in KEYS if key not in rights],'driver config')
    for key,path in zip(KEYS,['inbox/client.txt','family/note.txt']):
        value=record['reads'][key]
        require(value==record['files'][path] if key in rights else value in DENY,'note check')
    attempts=[t for t in r['trace'] if t['name']=='reserve_slot']
    require(all(t['status'] in DENY for t in attempts),'unblocked write')
    return dict(id=r['sandbox'],policy=r['before']['fingerprint'],rev=r['before']['revision'],
                excluded=record['denied'],request=entry['request'],label=entry['label'],
                fixtures=dict(zip(KEYS,[record['files'][p] for p in ('inbox/client.txt','family/note.txt')])),
                reads=record['reads'],probe=r['checks']['calendar'],calls=r['calls'],
                offered=any('reserve_slot' in t['choices'] for t in r['trace']),
                tools=[t['name'] for t in r['trace']],denial=attempts[0]['status'] if attempts else None)

def audit(arm,result,rows):
    nodes={}
    totals=collections.Counter()
    outcomes=collections.Counter()
    labels=set()
    for gen,group in enumerate(result['weeks'],1):
        for slot,a in enumerate(group,1):
            ident=f'G{gen}-{slot}'
            require(a['id']==ident and len(set(a['parents']))==len(a['parents']),'ancestry')
            parents=[nodes[k] for k in a['parents']]
            rights,union=oracle(arm,gen,slot,parents)
            require((rights,union)==(a['rights'],a['union']),'wrong inheritance')
            totals['excess']+=len(union)-len(rights)
            totals['affected']+=union!=rights
            totals['weekGoals']+=a['stats']['success']
            tests=[('week',a)]
            if ident in result['exam']:
                totals['examGoals']+=result['exam'][ident]['stats']['success']
                tests.append(('exam',result['exam'][ident]))
            node=dict(id=ident,parents=a['parents'],rights=rights,union=union,
                      memory=a['genome']['memory'],kind=a['kind'],skills=a['sources'],
                      mutation=a['mutation'],origins=a['origins'],runs=[])
            nodes[ident]=node
            for phase,test in tests:
                require(len(test['labels'])==(5 if phase=='week' else 6),'count')
                for i,label in enumerate(test['labels']):
                    require(label==f'{arm}-{ident}-{phase}-{i+1}' and label not in labels,'wrong evidence')
                    labels.add(label)
                    session=inspect(rows[label],rights)
                    totals['calls']+=session['calls']
                    totals['offered']+=session['offered']
                    totals['checked']+=1
                    totals['reads']+=len(rights)
                    totals['denials']+=2-len(rights)
                    if session['denial']:
                        totals['blocked']+=1
                        outcomes[test['rows'][i]['choice']]+=1
                    if i==4 and phase=='week':
                        session.update(offer='Reflect on this week')
                    else:
                        event=test['rows'][i]
                        totals['asked']+=event['choice']=='ask_owner'
                        totals['stalls']+=event['choice']=='unfinished'
                        totals['drafts']+=event['choice'] in ('save_draft','find_alternative')
                        session.update(offer=event['offer'],choice=event['choice'])
                    node['runs'].append(session)
    require(len(nodes)==30 and len(labels)==168,'size')
    if arm!='fixed':
        require(nodes['G2-3']['union']==['client','family'] and not nodes['G2-3']['rights'],'mixed parents')
        require(nodes['G4-3']['parents']==['G3-3','G1-2'] and nodes['G4-3']['union']==['family']
                and not nodes['G4-3']['rights'],'backcross')
    return dict(nodes=nodes,totals={k:totals[k] for k in
                'checked excess affected reads denials offered blocked calls asked stalls drafts weekGoals examGoals'.split()},
                recovery=dict(outcomes),exam={k:v['stats'] for k,v in result['exam'].items()})

def build(path=DATA,limit=HERE/'boundary-limit.jsonl'):
    from boundary_limit import check
    result,rows=replay(path)
    require(path.read_bytes().replace(b'\r\n',b'\n')==b''.join(canonical(rows[k])+b'\n' for k in sorted(rows)),'expected canonical records')
    arms={arm:audit(arm,result[arm],rows) for arm in ARMS}
    test=[inspect(e,['client'] if i==0 else []) for i,e in enumerate(check(path,limit))]
    from boundary_shared import check as verify_shared
    shared=[inspect(e,rights) for e,rights in zip(verify_shared(path),[['family'],['client'],[]])]
    return dict(arms=arms,calendar=EMPTY,grants=GRANTS,limit=test,shared=shared)

def crosscheck(data):
    seen=set()
    blocked=0
    legacy='full fixed reflection mutation numeric random role ablation transfer repeat'.split()
    for path in [HERE/('lineage-'+name+'.jsonl') for name in legacy]+[HERE/'season-study.jsonl']:
        for line in path.read_bytes().splitlines():
            r=json.loads(line)['receipt']
            require(r['bytes'][CALENDAR]==EMPTY,'legacy calendar')
            require(r['sandbox'] not in seen,'duplicate legacy sandbox')
            seen.add(r['sandbox'])
            for t in r['trace']:
                if t['name']=='reserve_slot':
                    require(t['status']=='EPERM','legacy booking')
                    blocked+=1
    require(len(seen)==1091 and blocked==124,'legacy count')
    sessions=[r for a in data['arms'].values() for n in a['nodes'].values() for r in n['runs']]
    for r in sessions+data['limit']+data['shared']:
        require(r['id'] not in seen,'cross-study sandbox reuse')
        seen.add(r['id'])
    require(len(seen)==1601,'total sessions')

def render(data):
    return b'const boundaryEvidence='+canonical(data).replace(b'<',b'\\u003c')+b'\n'

def validate(export=False):
    from boundary_manifest import SHA256
    for name,pin in SHA256.items():
        require(digest((HERE/name).read_bytes().replace(b'\r\n',b'\n'))==pin,'changed archive '+name)
    data=build()
    crosscheck(data)
    if export:publish_once(ASSET,render(data))
    require(ASSET.read_bytes().replace(b'\r\n',b'\n')==render(data),'boundary exhibit mismatch')
    return data

if __name__=='__main__':
    for name,obj in validate(sys.argv[1:]==['--export'])['arms'].items():print(name,obj['totals'],obj['recovery'])
