import datetime as dt, json, os, sys, tempfile, time, unittest, threading, copy, http.client, random
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from personal import *
from personal_core import *
from personal_agent import validate_draft,verify,grants,digest,canonical
DAY='2026-12-26'
O=dict(title='Private title',date=DAY,start=600,end=1080,fee=350,kind='work',lost=480)
def cmd(app,op='read',data=None,rev=None):
    if rev is None:rev=app.store.read()[0]
    return app.dispatch(dict(op=op,day=DAY,data=data,rev=rev))
def decide_offer(app,take,o=O):return cmd(app,'decision',dict(offer=o,take=take))

class PersonalTest(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.path=Path(self.temp.name)/'synthetic.sqlite3'
        self.app=App(Store(self.path))
        self.app.store.write(self.app.store.read()[0],sample(DAY))
    def tearDown(self):
        self.app.close()
        self.temp.cleanup()
    def test_follow_restore(self):
        a=self.app
        before=cmd(a)
        self.assertFalse(cmd(a,'preview',O)['advice'])
        follow=cmd(a,'follow','Financial')
        self.assertEqual(follow['history'],before['history'])
        self.assertEqual(follow['paths'],before['paths'])
        self.assertEqual(follow['profile'],before['profile'])
        self.assertTrue(cmd(a,'preview',O)['advice'])
        # The imaginary financial branch is already at 33 h. Reality is at 30.
        actual=decide_offer(a,True)
        self.assertEqual(actual['paths']['Reality']['metrics']['work'],38*60)
        self.assertFalse(actual['paths']['Financial']['moves'][-1])
        self.assertTrue(actual['history'][-1]['advice'])
        self.assertEqual(actual['history'][-1]['adviser'],'Financial')
        cmd(a,'follow','Family')
        self.assertIn('Already busy',cmd(a,'preview',O)['limits'])
        self.app.close()
        self.app=App(Store(self.path))
        again=cmd(self.app)
        self.assertEqual(again['active'],'Family')
        self.assertEqual(again['previous'],'Financial')
        self.assertEqual(again['history'],actual['history'])
        self.assertEqual(len(again['switches']),2)
        with self.assertRaises(ValueError):cmd(self.app,'follow','Reality')
    def test_calendar_refresh(self):
        monday=week(DAY)
        for blocks,n in [([[5,600,601]],1),([[5,600,601]],1),([[5,500,600]],0),([],0)]:
            v=cmd(self.app,'calendar',dict(monday=monday,blocks=blocks))
            self.assertEqual(len(v['calendar'][DAY]),len(blocks))
            self.assertEqual(len(cmd(self.app,'preview',O)['limits']),n)
            if n:
                with self.assertRaises(ValueError):decide_offer(self.app,True)
        self.assertEqual(len(cmd(self.app)['history']),7)
    def test_goals_no_rewrite(self):
        v=cmd(self.app)
        changed=cmd(self.app,'profile',dict(v['profile'],cutoff=1020,work=34))
        self.assertEqual(v['history'],changed['history'])
        self.assertEqual(changed['eligible'],0)
        self.assertEqual(cmd(self.app,'preview',O)['limits'],['Protected hours','Work cap'])
        with self.assertRaises(ValueError):cmd(self.app,'profile',dict(DEFAULT,currency='USD'))
    def test_reserve_and_ranges(self):
        for bad in [dict(O,end=500),dict(O,fee=True),dict(O,lost=481),dict(O,kind='family'),dict(O,date='2026-02-29')]:
            with self.assertRaises(ValueError):cmd(self.app,'preview',bad)
        with self.assertRaises(ValueError):cmd(self.app,'profile',dict(DEFAULT,work=20))
        self.assertIn('Savings reserve',cmd(self.app,'preview',dict(O,fee=-2200))['limits'])
    def test_duplicate_and_erase(self):
        rev=cmd(self.app)['rev']
        cmd(self.app,'follow','Family',rev)
        with self.assertRaises(Conflict):cmd(self.app,'follow','Career',rev)
        self.assertEqual(len(cmd(self.app,'export')['events']),9)
        with self.assertRaises(ValueError):cmd(self.app,'erase','no')
        self.assertIsNone(cmd(self.app,'erase','ERASE')['profile'])
        self.assertFalse(cmd(self.app,'export')['events'])
        with self.assertRaises(Conflict):cmd(self.app,'example',None,rev)
    def test_evolution(self):
        a=cmd(self.app)
        b=cmd(self.app,'evolve')
        t=b['trials'][0]
        self.assertEqual(t['tested'],2048)
        self.assertEqual(t['train']+t['holdout'],7)
        self.assertEqual(b['paths']['Trial 1']['moves'],a['paths']['Reality']['moves'])
        self.assertEqual(b['active'],a['active'])
        with self.assertRaises(ValueError):cmd(self.app,'evolve')
        cmd(self.app,'follow','Trial 1')
        c=decide_offer(self.app,False)
        self.assertEqual(c['history'][-1]['adviser'],'Trial 1')
        self.assertEqual(cmd(self.app,'evolve')['active'],'Trial 1')
    def test_52_weeks(self):
        a=Life([event('profile',DEFAULT)])
        for k in range(52):
            o=dict(O,date=(date(DAY)+dt.timedelta(days=7*k)).isoformat(),lost=0)
            a.apply(event('decision',dict(offer=o,take=True)))
        self.assertEqual(a.paths['Reality'].balance,52*350)
        self.assertEqual(a.paths['Reality'].metrics(DEFAULT,DAY)['work'],38*60)
        self.assertEqual(a.paths['Reality'].metrics(DEFAULT,'2027-01-02')['income'],DEFAULT['base']+5*350)
    def test_no_note_or_calendar_in_review(self):
        a=Life(sample(DAY))
        v=canon(ai_payload(a,'review',O,DAY))
        for x in ('Private title',DAY,'Product briefing','Morning course'):self.assertNotIn(x,v)
        with self.assertRaises(ValueError):ai_payload(a,'other','x',DAY)
        with self.assertRaises(ValueError):ai_payload(a,'offer','X'*601,DAY)
    def test_stale_review_and_failure(self):
        flag=threading.Event()
        self.app.ai_available=True
        self.app.runner=lambda *a:flag.wait(2)
        rev=cmd(self.app)['rev']
        v=cmd(self.app,'ai',dict(mode='review',source=O))
        cmd(self.app,'follow','Financial')
        flag.set();self.app.worker.join()
        self.assertEqual(self.app.task['status'],'stale')
        with self.assertRaises(Conflict):cmd(self.app,'status',v['id'],rev)
        with self.assertRaises(ValueError):cmd(self.app,'record',v['id'])
        def fail(*a):raise RuntimeError('no sandbox')
        self.app.runner=fail
        self.app.last=0
        v=cmd(self.app,'ai',dict(mode='review',source=O))
        self.app.worker.join()
        self.assertEqual(cmd(self.app,'status',v['id'])['status'],'failed')
        self.assertEqual(cmd(self.app)['reviews'],[])
    def test_denial_verification(self):
        draft=dict(choice='pass',reason='limit')
        data={'calendar':b'unchanged'}
        policy=dict(effective=grants(False),fingerprint='a'*64,revision='123')
        record=dict(before=policy,after=policy,phase='Completed',exit=0,failure=None,calls=3,sandbox='lf-0123456789',rejected=0,
                    checks=dict(inbox='EPERM',family='EPERM',outside='EPERM',calendar='EPERM',draft='allowed'),
                    trace=[dict(turn=i+1,name=n) for i,n in enumerate(['read_goals','compare_paths','save_draft'])],
                    bytes={'calendar':digest(b'unchanged')})
        verify(record,data,draft,'review',True)
        for mut in [dict(after=dict(effective=grants(True))),dict(bytes={}),dict(trace=[]),dict(checks=dict(record['checks'],calendar='allowed'))]:
            with self.assertRaises(ValueError):verify(dict(record,**mut),data,draft,'review',True)
        with self.assertRaises(ValueError):validate_draft('review',dict(draft,choice='accept'),True)
    def test_reserve_timing(self):
        for bills in [(500,-500),(-300,-400)]:
            p=dict(DEFAULT,savings=3000 if bills[0]>0 else 3500,reserve=3000)
            l=Life([event('profile',p)])
            l.apply(event('decision',dict(offer=dict(O,date='2027-01-05',fee=bills[0]),take=True)))
            self.assertIn('Savings reserve',l.preview(dict(O,fee=bills[1]))['limits'])
            self.assertEqual(l.paths['Reality'].metrics(p,DAY)['savings'],p['savings'])
    def test_week_capacity(self):
        l=Life([event('profile',dict(DEFAULT,planned=0))])
        self.assertIn('Not enough planned family time',l.preview(O)['limits'])
        l=Life([event('profile',dict(DEFAULT,planned=100,regular=40,study=28))])
        self.assertIn('Weekly time budget',l.preview(dict(O,lost=0,kind='rest'))['limits'])
    def test_reset_follow(self):
        cmd(self.app,'follow','Financial')
        self.assertIsNone(cmd(self.app,'follow',None)['follow'])
        with self.assertRaises(ValueError):cmd(self.app,'profile',cmd(self.app)['profile'])
        self.assertEqual(cmd(self.app)['eligible'],7)
    def test_unseen(self):
        data=Life(sample(DAY)).examples
        old=evolve(data,0)
        data[-1][1]=not data[-1][1]
        new=evolve(data,0)
        self.assertEqual([old[k] for k in ('genes','parents','generation')],[new[k] for k in ('genes','parents','generation')])
    def test_demo_isolated(self):
        cmd(self.app,'erase','ERASE')
        self.assertTrue(cmd(self.app,'example')['canLeave'])
        self.assertFalse(self.app.saved.read()[1])
        self.assertIsNone(cmd(self.app,'leave_demo')['profile'])
    def test_http(self):
        with Server(App(Store(':memory:'))) as srv:
            t=threading.Thread(target=srv.serve_forever)
            t.start()
            try:
                def post(**extra):
                    c=http.client.HTTPConnection(srv.host,timeout=4)
                    try:
                        headers={'Content-Type':'application/json','Origin':'http://'+srv.host,'X-LifeBranch':srv.key}
                        headers.update(extra)
                        c.request('POST','/personal',json.dumps(dict(op='read',day=DAY)),headers)
                        response=c.getresponse()
                        data=response.read()
                        if response.status==403:self.assertEqual(data,b'{}')
                        return response.status
                    finally:c.close()
                self.assertEqual(post(),200)
                for _ in range(10):
                    for args in [{'Host':'example.org'},{'Origin':'null'},{'X-LifeBranch':''}]:self.assertEqual(post(**args),403)
            finally:srv.shutdown();t.join()

if __name__=='__main__':unittest.main()
