"""Synthetic comparisons and differential checks against the reference ledger."""
import unittest, copy, random
import sys,datetime as dt
sys.path.insert(0,'.')
from personal import Life,sample
from personal_replay import *
lf=Life(sample('2026-12-22'))
def fixture03():
 v=dict(source='Fictional month',mode='priorities',start='2026-11-24',end='2026-12-21',rows=[],
        priorities=dict(first='family',second='net',income=4000,learning=None,family=None,work=40))
 for i in range(28):
    h,n,k,fee,lost,take=[(9,2,'learning',0,0,0),(12,3,'work',240,180,1),(14,1,'rest',0,0,0),(17,2,'family',0,0,1),(10,3,'work',95,180,1),(10,6,'work',400,360,0),(10,2,'learning',-30,0,1)][i%7]
    v['rows'].append(dict(date=(dt.date.fromisoformat(v['start'])+dt.timedelta(days=i)).isoformat(),start=h*60,end=(h+n)*60,kind=k,fee=fee,lost=lost,take=bool(take)))
 return v
from personal_frontier import frontier,Period,validate
from personal_replay import front_path
from personal import App, Store
from test_personal import DAY,cmd

class FrontierTests(unittest.TestCase):
    def setUp(self):
        self.v=fixture03()
        self.r=self.v['priorities']
    def test_exact_pareto(self):
        rng=random.Random(9217)
        for _ in range(100):
            pts=[(rng.randrange(-5,12),rng.randrange(-5,12)) for i in range(50)]
            truth={a for a in pts if not any(a!=b and a[0]<=b[0] and a[1]<=b[1] for b in pts)}
            result=list(frontier((p,i) for i,p in enumerate(pts)))
            self.assertEqual([p for p,i in result],sorted(truth,reverse=True))
            self.assertTrue(all(pts.index(p)==i for p,i in result))
    def test_priority_flip(self):
        a=scenario(lf,self.v)['priorities']
        self.assertEqual(a['front'][0]['name'],'Family')
        self.assertEqual(a['tested'],2053)
        self.assertEqual(a['front'][0]['totals']['net'],0)
        self.assertTrue(len(a['front'])>=3)
        self.r.update(first='net',second='family')
        b=scenario(lf,self.v)['priorities']
        self.assertEqual(b['front'][0]['name'],'Financial')
        self.assertEqual([x['totals'] for x in a['front']],list(reversed([x['totals'] for x in b['front']])))
    def test_after_goal_change(self):
        from personal_core import DEFAULT,event
        o=dict(date='2026-11-23',start=600,end=720,kind='work',fee=200,lost=120,title='Before')
        life=Life([event('profile',DEFAULT),event('decision',dict(offer=o,take=True)),
                   event('profile',dict(DEFAULT,planned=0))])
        self.v.update(source='Journal snapshot',end='2026-11-24',rows=[dict(self.v['rows'][0],kind='work',fee=300)])
        self.r.update(income=4500)
        z=scenario(life,self.v)
        top=z['priorities']['front'][0]
        self.assertEqual(top['totals']['net'],300)
        self.assertEqual(top['bounds']['family'],0)
        self.assertEqual(z['paths'][top['name']][-1]['net'],300)
    def test_tied_strategies(self):
        self.v.update(rows=self.v['rows'][:1])
        z=scenario(lf,self.v)['priorities']['front'][0]
        self.assertEqual(set([z['name'],*z['ties']]),set(START))
    def test_pinned_default(self):
        app=App(Store(':memory:'))
        self.addCleanup(app.close)
        app.store.write(app.store.read()[0],sample(DAY))
        self.r.update(learning=5)
        z=cmd(app,'replay',self.v)
        after=cmd(app,'pick',dict(token=z['token'],name='Balanced'))
        self.assertEqual(after['follow'],'Balanced')
        self.assertEqual(cmd(app,'profile',dict(after['profile'],focus='Family'))['active'],'Balanced')
    def test_saved_settings(self):
        from test_personal import O
        data=[]
        app=App(Store(':memory:'),runner=lambda mode,payload:data.append(payload) or {'draft':{}})
        self.addCleanup(app.close)
        app.store.write(app.store.read()[0],sample(DAY))
        cmd(app,'preferences',self.r)
        task=cmd(app,'ai',dict(mode='review',source=O))
        app.worker.join()
        self.assertEqual(data[0]['goals']['ownerPriorities'],self.r)
        cmd(app,'record',task['id'])
        self.assertEqual(cmd(app,'preferences',None)['reviews'][0]['priorities'],self.r)
    def test_required_study(self):
        self.r.update(learning=5)
        a=scenario(lf,self.v)['priorities']
        self.assertEqual(a['front'][0]['name'],'Balanced')
        self.assertEqual(a['front'][0]['totals']['net'],-120)
        self.assertEqual(len(a['checks']['Family']),5)
    def test_missing_and_infeasible(self):
        self.r.update(income=999999)
        z=scenario(lf,self.v)['priorities']
        self.assertEqual((z['reason'],z['front']),('infeasible',[]))
        self.v['rows'][3]['fee']=None
        self.assertEqual(scenario(lf,self.v)['priorities']['reason'],'missing')
        self.r.update(income=None,second='work')
        self.assertTrue(scenario(lf,self.v)['priorities']['front'])
    def test_edge_period(self):
        self.v['end']='2026-12-24'
        self.v['rows']=self.v['rows'][:2]
        self.r.update(learning=4)
        z=scenario(lf,self.v)['priorities']
        self.assertFalse(z['front'])
        self.assertEqual(z['generated'],0)
    def test_axes(self):
        from personal_frontier import AXES,vector
        for x in AXES:
            for y in AXES:
                if x==y:continue
                self.r.update(first=x,second=y)
                a=scenario(lf,self.v)['priorities']['front']
                pts=[vector(row['totals'],self.r) for row in a]
                self.assertTrue(pts)
                self.assertTrue(all(l[0]>r[0] and l[1]<r[1] for l,r in zip(pts,pts[1:])))
    def test_invalid(self):
        for bad in [dict(first='net'),dict(second='abc'),dict(work=41),dict(income=True),
                    dict(work=10),dict(family=-1),dict(learning=169),dict(secret='ignore')]:
            with self.assertRaises(ValueError):validate(dict(self.r,**bad),lf.p)
    def test_prefix_independent(self):
        a={}
        scenario(lf,self.v,a)
        # Breeding uses a fixed date split, changing a later payment cannot affect the generated pool.
        from unittest.mock import patch
        from personal_frontier import breed
        pools=[]
        def record(seed,score,select=None):
            result=breed(seed,score,select)
            pools.append(result[1])
            return result
        with patch('personal_frontier.breed',record):
            scenario(lf,self.v)
            self.v['rows'][-1]['fee']=900
            scenario(lf,self.v)
        self.assertEqual(pools[0],pools[1])
    def test_parity(self):
        rng=random.Random(238)
        for _ in range(24):
            for r in self.v['rows']:
                r.update(kind=rng.choice(KINDS),fee=rng.randint(-2500,3200),lost=0,take=False)
                if r['kind']=='work':r['lost']=rng.randrange(r['end']-r['start']+1)
            v=copy.deepcopy(self.v)
            v['rows']+=v['rows'][:4]+[dict(v['rows'][7],kind='fixed',lost=0,take=True,fee=None)]
            events,fixed=prepare(v)
            engine=Period(lf.p,starting_ledger(lf,v),v['start'],v['end'],events,fixed,self.r)
            for _ in range(30):
                g=tuple(rng.randint(1,10) for n in range(6))
                stats,miss=engine.evaluate(g)
                final=front_path(lf,v,dict(genes=g,totals=stats))[-1]
                self.assertEqual(final['net'],stats['net'])
    def test_pick(self):
        app=App(Store(':memory:'))
        self.addCleanup(app.close)
        app.store.write(app.store.read()[0],sample(DAY))
        initial=cmd(app)
        z=cmd(app,'replay',self.v)
        pick=dict(token=z['token'],name=z['priorities']['front'][1]['name'])
        self.assertTrue(pick['name'].startswith('Trial'))
        with self.assertRaises(ValueError):cmd(app,'pick',dict(pick,name='Reality'))
        with self.assertRaises(ValueError):cmd(app,'pick',dict(pick,genes=[10]*6))
        with self.assertRaises(ValueError):cmd(app,'front_path',dict(pick,input=dict(self.v,end='2026-12-30')))
        steps=cmd(app,'front_path',dict(pick,input=self.v))
        self.assertEqual(steps[-1]['net'],960)
        after=cmd(app,'pick',pick)
        self.assertEqual(after['active'],pick['name'])
        self.assertEqual(after['preferences'],self.r)
        self.assertEqual(after['history'],initial['history'])
        self.assertEqual(after['paths'][pick['name']]['moves'],initial['paths']['Reality']['moves'])
        with self.assertRaises(ValueError):cmd(app,'pick',pick)
        self.assertIsNone(cmd(app,'profile',dict(after['profile'],base=4050))['preferences'])
if __name__=='__main__':unittest.main()
