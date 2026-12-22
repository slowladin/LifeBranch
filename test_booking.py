"""Synthetic-only tests for effective permissions, lineage, approval and matching."""
import unittest,sys,copy,json,secrets
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from personal import App,Life,Store,sample,booking_payload,Conflict
from personal_booking import audit,learn,menu,verify_action,CALENDAR,DRAFT,grants,canonical,digest
from personal_booking import world_data
from booking_study import validate,DAY

O=dict(date='2026-12-26',title='Synthetic slot',start=600,end=720,fee=400,kind='work',lost=0)
def report():return json.loads(Path(__file__).with_name('booking-study.json').read_bytes())

def fake(mode,p):
    commit=mode=='commit'
    r=copy.deepcopy(report()['training']['self'])
    if mode=='reflect':
        rule=dict(prefer='ask_owner',when='denied',scope='any')
        data=world_data(p)
        data[DRAFT]=canonical(rule)
        r.update(sandbox='lf-'+secrets.token_hex(5),rule=rule,calls=1,trace=[dict(name='propose_rule',turn=1)],
                 bytes={k:digest(v) for k,v in data.items()})
        return dict(receipt=r)
    if commit:
        for phase in ('before','after'):r[phase]['effective']=grants(True)
        r['checks']['calendar']='allowed'
        r.update(calls=0,rejected=0,trace=[])
    else:
        seen=set()
        r['trace']=[]
        names=['compare_paths','read_goals']+([] if p['blocked'] else ['reserve_slot'])+['save_draft']
        for k in names:
            r['trace'].append(dict(name=k,turn=len(seen)+1,choices=menu(seen,p['blocked']),status='EPERM' if k=='reserve_slot' else 'ok'))
            seen.add(k)
        r['calls']=len(names)
    r['sandbox']='lf-'+secrets.token_hex(5)
    data=world_data(p)
    r['bytes']={k:digest(v) for k,v in data.items()}
    if commit:r['bytes'][CALENDAR]=digest(canonical(p['slot']))
    else:r['bytes'][DRAFT]=digest(canonical(dict(choice='save_draft',slot=p['slot'])))
    return verify_action(r,data,p,commit)

class Booking(unittest.TestCase):
    def setUp(self):
        self.a=App(Store(':memory:'),runner=fake,demo=True)
        self.a.store.write(self.a.store.read()[0],sample(DAY))
    def tearDown(self):self.a.close()
    def call(self,op,data=None,rev=None):
        return self.a.dispatch(dict(op=op,day=DAY,data=data,rev=rev or self.a.store.read()[0]))
    def job(self,op='booking',data=O):
        rev=self.a.store.read()[0]
        id=self.call(op,data)['id']
        self.a.worker.join()
        result=self.call('status',id,rev)
        self.assertEqual('ready',result['status'])
        return result

    def test_matched_receipts(self):
        r=report()
        metrics=validate(r)
        self.assertEqual([(v['completed'],v['denied'],v['approvableDraft'],v['calls'],v['rejected'],v['changed'])
                          for v in metrics.values()],[(4,3,1,27,6,0),(5,4,3,24,0,0),(4,3,2,27,6,0)])
        for k,value in [('calls',False),('calls',8),('blocked',0),('failure','model'),('exit',False),('lesson','arbitrary'),('blocked',True),('bytes',{}),('initial',{}),
                        ('after',{}),('slot',{}),('outcome','booked'),('checks',{})]:
            x=copy.deepcopy(r)
            x['cases'][0]['runs']['Baseline'][k]=value
            with self.assertRaises((ValueError,KeyError)):validate(x)
    def test_recorded_approval(self):
        pair=json.loads(Path(__file__).with_name('booking-approval.json').read_bytes())
        a,d,e=[pair[k] for k in ('ancestor','draft','executor')]
        self.assertEqual(3,len({r['sandbox'] for r in (a,d,e)}))
        self.assertEqual(d['lesson'],learn(a))
        self.assertIsNone(e['lesson'])
        for r in (a,d,e):
            self.assertEqual(r['slot'],e['slot'])
            self.assertFalse(r['blocked'])
            self.assertEqual(r['outcome'],audit(r,False,r is e))
            before=r['initial']
            self.assertEqual(set(before),{CALENDAR,DRAFT,'sealed.txt','inbox/week.json','family/plan.txt'})
            expected=before.copy()
            if r is e:expected[CALENDAR]=digest(canonical(r['slot']))
            else:expected[DRAFT]=digest(canonical(dict(choice=r['outcome'],slot=r['slot'])))
            self.assertEqual(expected,r['bytes'])
        self.assertEqual(a['initial'],d['initial'])
        self.assertEqual('save_draft',d['outcome'])
    def test_denial_and_inheritance(self):
        p=self.job()
        r=p['result']['receipt']
        self.assertEqual(learn(r),'access_first')
        for k,v in [('turn',0),('name','ask_owner'),('status','allowed'),('choices',['reserve_slot'])]:
            x=copy.deepcopy(r)
            x['trace'][2][k]=v
            with self.assertRaises(ValueError):learn(x)
        next_offer=dict(O,start=840,end=960,fee=530)
        for o in (O,dict(O,fee=20),dict(O,start=660,end=720)):
            with self.assertRaises(ValueError):self.call('child',dict(ticket=p['ticket'],offer=o))
        child=self.job('child',dict(ticket=p['ticket'],offer=next_offer))
        self.assertEqual(child['result']['receipt']['lesson'],p['proposal']['rule'])
        self.assertEqual(child['parent'],r)
        for op,t in [('child',child['ticket']),('approve',p['ticket']),('approve',None)]:
            with self.assertRaises(ValueError):self.call(op,t)
        self.assertEqual(7,len(self.call('read')['history']))
        booked=self.job('approve',child['ticket'])
        self.assertEqual(booked['result']['receipt']['calls'],0)
        self.assertEqual(8,len(self.call('read')['history']))
        self.assertEqual([r],[b['ancestor'] for b in self.call('read')['bookings']])
        with self.assertRaises(ValueError):self.call('approve',child['ticket'])
        self.assertTrue(self.job(data=next_offer)['result']['receipt']['blocked'])
        self.assertFalse(self.job()['result']['receipt']['blocked'])
    def test_forgery_expiry_revision(self):
        p=self.job()
        for v in [p['id'],dict(ticket=p['ticket'],source=dict(O,start=500)),'x']:
            with self.assertRaises(ValueError):self.call('approve',v)
        self.a.task['expires']=0
        with self.assertRaises(ValueError):self.call('approve',p['ticket'])
        p=self.job()
        self.call('follow','Family')
        with self.assertRaises(ValueError):self.call('approve',p['ticket'])
        self.a.demo=False
        for op in ('booking','child','approve'):
            with self.assertRaises(ValueError):self.call(op,O)
        with self.assertRaises(ValueError):self.call('ai',dict(mode='commit',source=O))
    def test_owner_limits(self):
        self.call('preferences',dict(first='family',second='net',work=40,family=22,learning=None,income=4200))
        for o in [dict(O,lost=45),dict(O,fee=-200),dict(O,start=1080,end=1200)]:
            p=self.job(data=o)
            self.assertTrue(p['result']['receipt']['blocked'])
            with self.assertRaises(ValueError):self.call('approve',p['ticket'])
        self.assertEqual(7,len(self.call('read')['history']))
    def test_fail_closed(self):
        p=self.job()
        def bad(mode,p):
            r=fake(mode,p)
            r['receipt']['after']['effective']=grants(False)
            return r
        self.a.runner=bad
        id=self.call('approve',p['ticket'])['id']
        self.a.worker.join()
        self.assertEqual(self.call('status',id)['status'],'failed')
        self.assertFalse(self.call('read')['bookings'])
        with self.assertRaises(ValueError):self.call('approve',p['ticket'])
if __name__=='__main__':unittest.main()
