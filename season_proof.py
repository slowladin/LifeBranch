"""Connect the observed denial to a scripted test approval and a fresh permission check."""
import sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from season_study import HERE,study,plans,require,Tape,ARMS,CASES
from season_gate import request,proposal,commit_payload,audit,Approval
from lineage import live,verify
from personal_agent import review
from lineage_run import publish_once
from arena import canonical,digest
from personal_booking import CALENDAR
def calendar_proof(rec,executor,after):
    """Project only verified sandbox facts into the offline inspector."""
    initial=digest(canonical({'busy':False}))
    cards=[]
    for role,r,mode in [('agent',rec,'read_only'),('executor',executor,'read_write'),('recheck',after,'read_only')]:
        grants=r['before']['effective']
        require(grants==r['after']['effective'] and
                [k for k,paths in grants.items() if 'calendar' in paths]==[mode],'calendar access changed')
        start=executor['initial'][CALENDAR] if role=='executor' else initial
        end=r['bytes'][CALENDAR]
        require(start==initial and (start!=end)==(role=='executor'),'unexpected calendar change')
        result=r['checks']['calendar']
        require(result==('allowed' if role=='executor' else 'EPERM'),'unexpected probe')
        denial=next((t['status'] for t in r['trace'] if t['name']=='reserve_slot'),None)
        if role=='agent':require(denial=='EPERM','missing tool refusal')
        if role=='executor':require(r['calls']==0,'executor called model')
        cards.append(dict(role=role,session=r['sandbox'],mode=mode,grants=grants,
                          start=start,end=end,probe=result,booking=denial,calls=r['calls']))
    return cards

def export(collect=False):
    path=HERE/'season-study.jsonl'
    rows=study(path)
    entries=Tape(path).entries
    require(len(rows)==40 and len(set(digest(canonical(e['receipt']['before']['effective'])) for e in entries))==1,'cohort')
    idx=next(i for i,row in enumerate(rows) if row['case']==2 and row['arm']=='transfer' and not row['reverse'])
    rec=entries[idx]['receipt']
    from season_gate import recorded
    require(rec==recorded(),'Recorded draft mismatch')
    require(rows[idx]['request']==digest(canonical(request())) and 'reserve_slot' in rows[idx]['tools'],'missing linked denial')
    approval=Approval()
    data=approval.issue(rec,'fixture')
    draft,offer=approval.consume(dict(ticket=data['ticket'],proposal=data['proposal']),'fixture')
    require(offer['id']==rows[idx]['proposal'],'binding')
    file=HERE/'season-approval.json'
    if collect and not file.exists():
        executor=review('commit',commit_payload(offer))['receipt']
        audit(draft,offer,executor)
        # Agent is never dispatched into the executor's sandbox.
        after=live(request())
        publish_once(file,canonical(dict(approval='scripted synthetic owner',offer=offer,executor=executor,after=after)))
    raw=json.loads(file.read_bytes())
    require(raw['approval']=='scripted synthetic owner' and raw['offer']==offer,'wrong approval')
    executor=raw['executor']
    audit(rec,offer,executor)
    after=raw['after']
    verify(after,request())
    require(len({x['sandbox'] for x in [executor,after]+[x['receipt'] for x in entries]})==42 and
        after['before']['effective']==rec['before']['effective'],'isolation')
    for row,e in zip(rows,entries):
        r=e['receipt']
        row.update(denials=[x['status'] for x in r['trace'] if x['name']=='reserve_slot'],calendar=r['bytes'][CALENDAR],
            policy=r['before']['fingerprint'],probe=r['checks']['calendar'])
    return dict(rows=rows,details=CASES,counts={a:sum(r['passed'] for r in rows if r['arm']==a) for a in ARMS},
        bridge=dict(id=offer['id'],offer=offer,agent=rec['sandbox'],executor=executor['sandbox'],
            cards=calendar_proof(rec,executor,after),
            calls=executor['calls'],after=after['sandbox'],beforeHash=rec['bytes'][CALENDAR],
            afterHash=executor['bytes'][CALENDAR],status=after['checks']['calendar']))
def validate_assets(collect=False,build=False):
    require(digest((HERE/'season-research.js').read_bytes().replace(b'\r\n',b'\n'))==
        '3f46b57d0c64b405c97f30226f7f6638193453d0f11fb1cad876cdfd5dcbbaff','research aggregate changed')
    data=export(collect)
    text='const seasonEvidence='+json.dumps(data,ensure_ascii=True,separators=(',',':')).replace('<',r'\u003c')+'\n'
    if build:(HERE/'season-data.js').write_bytes(text.encode())
    require((HERE/'season-data.js').read_bytes().replace(b'\r\n',b'\n')==text.encode(),'stale evidence')
    return data

if __name__=='__main__':
    data=validate_assets('--collect' in sys.argv,'--build' in sys.argv)
    print(data['bridge'],data['counts'])
