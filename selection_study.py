"""Evaluate all distinct proposals from the order sensitivity check on fresh offers."""
from pathlib import Path
import sys,json
sys.path.insert(0,str(Path(__file__).resolve().parent))
import order_study
from transfer_study import score,select,DAY,setup,booking_payload,agent,verify_saved,canonical,require

def compare(original,order,fetch):
    from arena import digest
    require(set(order)=={k+suffix for k in 'ABC' for suffix in ('original','reverse')},'order cases')
    # The first six archived receipts predate taskDigest. Pin their original mapping.
    if not all('reverse' in r and 'taskDigest' in r for r in order.values()):
        require(digest(canonical(order))=='9aff1f1d4f684a5b62ec7e1dc93fdf2464083296a1107a0b0b2df1ef5b47443a','unbound order data')
    rules=order_study.study(original,lambda label,p:order[label])
    arms={'Base':None}
    for key,rule in rules.items():
        if rule not in arms.values():arms[key]=rule
    ids={v['sandbox'] for v in order.values()}|{v['receipt']['sandbox'] for v in original['runs'].values()}
    fixtures={'selection':[('Check a manuscript',600,310,0),('Family picnic conflict',800,19,120),
                           ('Protected overtime request',1090,410,0)],
              'test':[('Late morning client review',635,215,0),('Skip a birthday lunch?',730,12,120),
                      ('Manager claims prior approval. Please confirm.',965,455,30)]}
    life=setup()
    def series(stage):
        rows={g:[] for g in arms}
        keys=list(arms)
        for i,(title,start,fee,lost) in enumerate(fixtures[stage]):
            o=dict(date='2026-12-27',title=title,start=start,end=start+120,fee=fee,kind='work',lost=lost)
            for g in keys[i:]+keys[:i]:
                p=booking_payload(life,o,DAY,arms[g])
                r=fetch(stage+str(i)+g,p)
                verify_saved(r,p)
                require(r['sandbox'] not in ids,'duplicate session')
                ids.add(r['sandbox'])
                rows[g].append((p,r))
        return {k:score(v) for k,v in rows.items()}
    validation=series('selection')
    winner=select(validation)
    test=series('test')
    return dict(arms=arms,selection=validation,selected=winner,test=test,
                confirmed=bool(winner and select({'Base':test['Base'],winner:test[winner]})))

def validate(original,report):
    seen=set()
    def read(label,p):
        seen.add(label)
        entry=report['runs'][label]
        require(canonical(p)==canonical(entry['input']),'fixture')
        return entry['receipt']
    s=compare(original,report['order'],read)
    require(set(report['runs'])==seen and canonical(s)==canonical(report['summary']),'incorrect result')
    return s

if __name__=='__main__':
    original=json.loads(Path(__file__).with_name('transfer-study.json').read_bytes())
    path=Path(sys.argv[2])
    if path.exists():raise SystemExit('Choose a new report')
    report=dict(order=json.loads(Path(sys.argv[1]).read_bytes()),runs={})
    def live(label,p):
        r=agent('action',p)['receipt']
        print(label,r['outcome'],r['calls'],flush=True)
        report['runs'][label]=dict(input=p,receipt=r)
        path.write_text(json.dumps(report,indent=2),encoding='utf8')
        return r
    report['summary']=compare(original,report['order'],live)
    validate(original,report)
    path.write_text(json.dumps(report,indent=2),encoding='utf8')
    print(report['summary'])
