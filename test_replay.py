"""Only generated calendar blocks, simulated offers and disposable journals."""
import datetime as dt, sys, unittest, random, copy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from personal import App, Store, Conflict, sample, Life, canon
from personal_replay import scenario, goal_gain
from test_personal import cmd, DAY

def make(i,**kwargs):
    day=(dt.date(2026,1,1)+dt.timedelta(days=i)).isoformat()
    row=dict(date=day,start=600,end=720,kind='work',take=True,lost=120,fee=45)
    row.update(kwargs)
    return row

def fixture(mode='change'):
    return dict(source='My decisions',start='2026-01-01',end='2026-03-31',mode=mode,rows=[
        make(i,fee=[75,140,20,0][i%4],take=i%5!=0) for i in range(90)])

class ReplayTest(unittest.TestCase):
    def setUp(self):
        self.payload=[]
        self.app=App(Store(':memory:'),runner=lambda mode,data:self.payload.append(data) or {'draft':{}})
        self.app.store.write(self.app.store.read()[0],sample(DAY))
        self.life=Life(sample(DAY))
    def tearDown(self):
        self.app.close()
    def test_compare(self):
        v=fixture()
        v['rows']=[make(0,fee=350,end=1080,lost=480)]
        z=scenario(self.life,v)
        self.assertTrue(z['paths']['Financial'][0]['take'])
        self.assertFalse(z['paths']['Family'][0]['take'])
        self.assertEqual(z['paths']['Reality'][0]['family'],-480)
        self.assertIsNone(z['trial'])
    def test_time_only(self):
        v=fixture()
        v['rows']=[make(0,fee=None)]
        self.assertTrue(scenario(self.life,v)['unknown'])
        v['rows'][0]['fee']=0
        self.assertFalse(scenario(self.life,v)['unknown'])
    def test_limits(self):
        v=fixture()
        v['rows']=[make(0,take=False),make(0,kind='fixed',fee=None,lost=0),
                   make(1,start=1200,end=1320),make(2,fee=-5000)]
        z=scenario(self.life,v)
        for k,steps in z['paths'].items():
            if k!='Reality':self.assertFalse(any(s['take'] for s in steps))
        v['rows'][0]['take']=True
        with self.assertRaisesRegex(ValueError,'overlaps'):scenario(self.life,v)
    def test_bad_values(self):
        for bad in [dict(end='2026-05-01'),dict(mode='evil'),dict(rows=[make(0,fee=True)]),
                    dict(rows=[make(0,title='Secret')]),dict(rows=[make(2,lost=121)]),
                    dict(rows=[make(91)]),dict(rows=[make(0)]*651),dict(rows=[])]:
            with self.assertRaises(ValueError):scenario(self.life,dict(fixture(),**bad))
    def test_order_and_no_lookahead(self):
        v=fixture()
        v['rows']=[make(3,fee=1000),make(2,fee=180)]
        z=scenario(self.life,v)
        self.assertEqual(z['order'],[1,0])
        v['rows'][0]['fee']=0
        b=scenario(self.life,v)
        for k,s in z['paths'].items():self.assertEqual(s[0],b['paths'][k][0])
    def test_holdout(self):
        for mode in ('learn','change'):
            v=fixture(mode)
            t=scenario(self.life,v)['trial']
            self.assertEqual((t['tested'],t['train'],t['validation'],t['holdout']),(2048,31,28,31))
            for r in v['rows'][59:]:
                r.update(fee=999,take=not r['take'])
            u=scenario(self.life,v)['trial']
            for k in ('genes','parents','generation','matches','validScore'):self.assertEqual(t[k],u[k])
    def test_different_objectives(self):
        v=fixture('learn')
        v['rows']=[make(i,take=False,kind='family',fee=0,lost=0) for i in range(20)]
        a=scenario(self.life,v)
        b=scenario(self.life,dict(v,mode='change'))
        self.assertFalse(a['paths']['Trial 1'][0]['take'])
        self.assertTrue(b['paths']['Trial 1'][0]['take'])
        self.assertEqual(a['trial']['hits'],5)
        self.assertEqual(b['trial']['hits'],600)
    def test_adopt(self):
        before=cmd(self.app)
        z=cmd(self.app,'replay',fixture())
        self.assertEqual(before,cmd(self.app))
        with self.assertRaises(ValueError):cmd(self.app,'adopt','forged')
        current=cmd(self.app,'adopt',z['token'])
        for key in ('profile','history','calendar','eligible','newCount'):
            self.assertEqual(before[key],current[key])
        self.assertEqual(current['active'],'Trial 1')
        self.assertEqual(current['paths']['Trial 1']['moves'],before['paths']['Reality']['moves'])
        self.assertNotIn('rows',current['trials'][0])
        with self.assertRaises(ValueError):cmd(self.app,'adopt',z['token'])
        self.assertEqual(cmd(self.app,'evolve')['trials'][1]['name'],'Trial 2')
    def test_stale(self):
        z=cmd(self.app,'replay',fixture())
        cmd(self.app,'follow','Financial')
        with self.assertRaises(ValueError):cmd(self.app,'adopt',z['token'])
    def test_ai_prefix(self):
        v=fixture()
        z=cmd(self.app,'replay',v)
        req=dict(input=v,token=z['token'],index=0,name='Trial 1')
        job=cmd(self.app,'replay_ai',req)
        self.app.worker.join()
        text=canon(self.payload)
        for word in ('2026','2025','Private','title','calendar'):self.assertNotIn(word,text)
        self.assertEqual(self.payload[0]['input']['skip']['income'],4090)
        self.assertEqual(self.payload[0]['goals']['weights'],tuple(z['trial']['genes']))
        with self.assertRaises(ValueError):cmd(self.app,'record',job['id'])
        v['rows'][0]['fee']=888
        self.app.last=0
        with self.assertRaises(ValueError):cmd(self.app,'replay_ai',req)
    def test_six_and_month_boundary(self):
        for n in (6,7,60,90):
            v=fixture('learn')
            v['rows']=v['rows'][:n]
            t=scenario(self.life,v)['trial']
            self.assertGreaterEqual(t['train'],2)
            self.assertGreaterEqual(t['validation'],1)
            self.assertGreaterEqual(t['holdout'],2)
    def test_late_exclusion(self):
        v=dict(fixture('learn'),rows=[make(i,lost=0,take=i%3==0,fee=i*10) for i in range(12)])
        t=scenario(self.life,v)['trial']
        v['rows'][-1]['fee']=-10000
        u=scenario(self.life,v)['trial']
        self.assertEqual(t['holdout']-1,u['holdout'])
        for k in ('genes','parents','train','testStart','validationStart'):self.assertEqual(t[k],u[k])
    def test_prefix(self):
        from personal_core import event, DEFAULT
        from personal_replay import review_context
        monday=dict(make(4,fee=300,lost=0,end=1080),title='Earlier')
        monday.pop('take')
        old=Life([event('profile',DEFAULT),event('decision',dict(offer=monday,take=True))])
        v=dict(fixture(),source='Journal snapshot',start='2026-01-06',
               rows=[make(5,lost=0,end=780,fee=400,take=False)])
        s=scenario(old,v)['paths']['Financial'][0]
        self.assertEqual(s['limits'],['Work cap'])
        self.assertEqual((s['work'],s['net']),(0,0))
        o=review_context(old,v,0,'Financial',None)
        self.assertEqual(old.preview(o)['skip']['work'],38*60)
    def test_same_voters(self):
        from personal_replay import review_context
        v=fixture()
        self.life.change('evolve',None)
        z=scenario(self.life,v)
        for name in ('Family','Trial 2'):
            l=copy.deepcopy(self.life)
            o=review_context(l,v,0,name,z['trial'])
            self.assertEqual(set(l.preview(o)['choices']),set(z['paths'])-{'Reality'})
    def test_provenance(self):
        v=fixture()
        v.update(source='Fictional month')
        v['rows'][3]['fee']=None
        z=cmd(self.app,'replay',v)
        t=cmd(self.app,'adopt',z['token'])['trials'][0]
        self.assertEqual(t['source'],'Fictional month')
        self.assertTrue(t['unknown'])
    def test_many_weeks(self):
        rng=random.Random(44)
        for _ in range(10):
            rows=[make(i,kind=rng.choice(('family','work','learning','rest')),fee=rng.randint(-200,500),
                       take=rng.choice([True,False]),lost=0) for i in range(15)]
            z=scenario(self.life,dict(fixture(),rows=rows))
            for steps in z['paths'].values():
                self.assertEqual(steps[-1]['net'],sum(r['fee'] for r,s in zip(rows,steps) if s['take']))
                self.assertEqual(steps[-1]['minutes'],sum(s['take']*120 for s in steps))
if __name__=='__main__':unittest.main()
