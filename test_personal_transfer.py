"""Source binding, out-of-sample trials, comparison protocol and negative cases."""
import unittest,sys,copy,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import transfer_study as ts
from personal_booking import inherited,reflection,verify_saved,rule_schema,validate_reflection,canonical,world_data,DRAFT,digest
from test_booking import fake,O
from personal import Store,App,sample,Life,booking_payload
from test_personal import cmd

def saved(name):
    return json.loads(Path(__file__).with_name(name+'.json').read_bytes())

class Transfer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report=saved('transfer-study')
        cls.p=cls.report['runs']['parentA']['input']
        cls.r=cls.report['runs']['parentA']['receipt']
        cls.rule=cls.report['runs']['ruleA']['receipt']
    def test_comparison(self):
        s=ts.validate(self.report)
        self.assertEqual(len(s['rules']),3)
        self.assertEqual(len({canonical(x) for x in s['rules'].values()}),1)
        self.assertEqual((s['selected'],s['confirmed']),('A',False))
        self.assertEqual([x['matched'] for x in s['test'].values()],[2,2])
        self.assertEqual(len({o['title'] for rows in s['offers'].values() for o in rows}),9)
    def test_competing_rules(self):
        from selection_study import validate
        r=saved('selection-study')
        s=validate(self.report,r)
        self.assertIsNone(s['selected'])
        self.assertEqual(len(s['arms']),4)
        self.assertEqual([x['matched'] for x in s['test'].values()],[3,2,2,1])
        self.assertEqual(len({t['sandbox'] for t in r['order'].values()}),6)
        for k in ('A','B','C'):
            self.assertNotEqual(r['order'][k+'original']['rule'],r['order'][k+'reverse']['rule'])
        r['summary']['selected']='Areverse'
        with self.assertRaises(ValueError):validate(self.report,r)
    def test_order_and_identity(self):
        from selection_study import validate
        r=saved('selection-study')
        for action in ('extra','swap'):
            x=copy.deepcopy(r)
            m=x['order']
            if action=='extra':m['extra']=m['Aoriginal']
            else:m['Boriginal'],m['Breverse']=m['Breverse'],m['Boriginal']
            with self.assertRaises(ValueError):validate(self.report,x)
        p=reflection(self.r,self.p)
        r=copy.deepcopy(self.rule)
        r.update(reverse=False,taskDigest=digest(canonical(dict(today='',blocked=False,focus=None,reverse=False,mode='reflect'))))
        validate_reflection(r,p)
        with self.assertRaises(ValueError):validate_reflection(r,dict(p,reverse=True))
        r['taskDigest']='0'*64
        with self.assertRaises(ValueError):validate_reflection(r,p)

    def test_approval_chain(self):
        r=saved('transfer-approval')
        l=ts.setup()
        chain=[r[k] for k in ('ancestor','proposal','draft','executor')]
        self.assertEqual(len({x['sandbox'] for x in chain}),4)
        ctx=r['context']
        self.assertEqual(ctx['adviser'],l.active())
        self.assertEqual(ctx['genes'],list(l.genes[l.active()]))
        self.assertEqual(ctx['priorities'],l.preferences)
        self.assertEqual(ctx['teacher'],ts.offers()['training'][0])
        self.assertEqual(ctx['offer'],ts.offers()['test'][0])
        p=booking_payload(l,ctx['teacher'],ts.DAY)
        rule=inherited(r['ancestor'],p,r['proposal'])
        q=booking_payload(l,ctx['offer'],ts.DAY,rule)
        self.assertNotEqual(p['slot'],q['slot'])
        self.assertEqual(r['draft']['outcome'],'save_draft')
        self.assertFalse(q['blocked'])
        verify_saved(r['draft'],q)
        commit=dict(slot=q['slot'],input={},blocked=False)
        verify_saved(r['executor'],commit,True)
        with self.assertRaises(ValueError):verify_saved(r['executor'],dict(commit,slot=p['slot']),True)
    def test_selection(self):
        score=dict(matched=1,finished=3,changed=0,denied=2,calls=12)
        for override in [{},{'matched':0,'denied':1},{'changed':1,'matched':2},
                         {'calls':10},{'finished':2,'matched':2},{'denied':3,'matched':2}]:
            self.assertIsNone(ts.select(dict(Base=score,X=dict(score,**override))))
        self.assertEqual(ts.select(dict(Base=score,Less=dict(score,denied=1),Best=dict(score,matched=2))),'Best')
    def test_binding(self):
        for k in ('date','start','end'):
            x=copy.deepcopy(self.p)
            x['slot'][k]=0
            with self.assertRaises(ValueError):inherited(self.r,x,self.rule)
        for k,v in [('advice','pass'),('outcome','ask_owner'),('actions',[])]:
            p=reflection(self.r,self.p)
            p['input'][k]=v
            with self.assertRaises(ValueError):validate_reflection(self.rule,p)
        for k in ['offer','slot','goals','title','sandbox','untrustedOffer']:
            self.assertNotIn(k,reflection(self.r,self.p)['input'])
    def test_reject_unsupported(self):
        for k,v in [('scope','pass'),('prefer','reserve_slot'),('when','granted'),('path','slot'),('prefer',False)]:
            r=copy.deepcopy(self.rule)
            r['rule'][k]=v
            r['bytes'][DRAFT]=digest(canonical(r['rule']))
            with self.assertRaises(ValueError):inherited(self.r,self.p,r)
        r=copy.deepcopy(self.rule)
        r['after']['revision']='0'
        with self.assertRaises(ValueError):inherited(self.r,self.p,r)
    def test_no_proposal_fallback(self):
        def runner(mode,p):
            if mode=='reflect':raise ValueError('bad proposal')
            return fake(mode,p)
        a=App(Store(':memory:'),runner=runner,demo=True)
        try:
            a.store.write(a.store.read()[0],sample(ts.DAY))
            id=cmd(a,'booking',O)['id']
            a.worker.join()
            r=cmd(a,'status',id)
            self.assertIsNone(r['proposal'])
            self.assertEqual(r['status'],'ready')
            with self.assertRaises(ValueError):cmd(a,'child',dict(ticket=r['ticket'],offer=dict(O,start=700,end=820,fee=550)))
            with self.assertRaises(ValueError):cmd(a,'ai',dict(mode='reflect',source='x'))
        finally:a.close()
    def test_bridge_and_floor(self):
        l=ts.setup()
        o=ts.offers()['training'][0]
        self.assertTrue(l.preview(o)['advice'])
        self.assertFalse(l.preview(o)['choices']['Balanced'])
        self.assertFalse(booking_payload(l,o,ts.DAY)['blocked'])
        l.change('preferences',dict(l.preferences,family=21))
        self.assertTrue(booking_payload(l,o,ts.DAY)['blocked'])
        self.assertTrue(l.preview(o)['advice'])
    def test_experiment_tamper(self):
        for key in ('ruleA','test0A'):
            rep=copy.deepcopy(self.report)
            rep['runs'][key]['input']['extra']=True
            with self.assertRaises(ValueError):ts.validate(rep)

if __name__=='__main__':unittest.main()
