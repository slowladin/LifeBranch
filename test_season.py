"""Only disposable synthetic journals and the frozen synthetic receipts."""
import sys,json,unittest,random,tempfile,copy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from unittest.mock import patch
from personal import Store,App,Life,sample,ai_payload,Conflict
from personal_core import START,week,date,event
from personal_season import Date,timedelta,context,weights,summary,sample_weeks,close_week,adopt
from season_proof import export,HERE
from season_gate import Approval,audit,proposal

day=Date.today().isoformat()
def cmd(app,op='read',data=None,rev=None):
    return app.dispatch(dict(day=day,rev=rev or app.store.read()[0],op=op,data=data))
def app_for(file=':memory:'):
    app=App(Store(file),demo=True)
    app.store.write(app.store.read()[0],sample(day))
    return app
def fixture():
    rows=sample(day)
    return rows+sample_weeks(rows)
def receipts():
    obj=json.loads((HERE/'season-approval.json').read_bytes())
    match=next(json.loads(x)['receipt'] for x in (HERE/'season-study.jsonl').read_bytes().splitlines()
               if json.loads(x)['receipt']['sandbox']==export_id())
    return match,obj['offer'],obj['executor']
def export_id():
    return json.loads((HERE/'season-data.js').read_text().split('=',1)[1])['bridge']['agent']

class Season(unittest.TestCase):
    def test_calendar_evidence(self):
        from season_proof import calendar_proof
        rec,_,ex=receipts()
        post=json.loads((HERE/'season-approval.json').read_bytes())['after']
        cards=calendar_proof(rec,ex,post)
        self.assertEqual(cards,export()['bridge']['cards'])
        self.assertEqual([x['mode'] for x in cards],['read_only','read_write','read_only'])
        self.assertEqual([x['start']!=x['end'] for x in cards],[False,True,False])
        self.assertEqual(cards[0]['booking'],'EPERM')
        for i,path,val in [(0,('trace',),[]),(0,('after','effective','read_write'),['calendar']),
                           (1,('calls',),1),(1,('initial','calendar/booking.txt'),'bad'),
                           (2,('checks','calendar'),'allowed'),(2,('bytes','calendar/booking.txt'),'wrong')]:
            values=copy.deepcopy([rec,ex,post])
            obj=values[i]
            for key in path[:-1]:obj=obj[key]
            obj[path[-1]]=val
            with self.assertRaises((ValueError,AssertionError)):calendar_proof(*values)

    def test_calendar_context(self):
        for i in range(7):
            for lost in [0,30]:
                self.assertEqual(context('2026-12-'+str(21+i),lost),2*(i>=3)+(lost>0))
    def test_adopt_restore_restart(self):
        with tempfile.TemporaryDirectory() as tmp:
            file=Path(tmp)/'synthetic.sqlite3'
            a=app_for(file)
            v=cmd(a,'weekly_sample')
            c=v['weekly']['recent'][-1]['candidate']
            self.assertEqual(c['result']['hits'],4)
            self.assertEqual(c['source'],[7,8,9,10])
            with self.assertRaises(ValueError):cmd(a,'follow_week','bad')
            out=cmd(a,'follow_week',c['id'])
            self.assertEqual(out['active'],'Week 2')
            self.assertEqual(out['history'],v['history'])
            self.assertEqual(out['paths']['Reality'],v['paths']['Reality'])
            with self.assertRaises(Conflict):cmd(a,'follow_week',c['id'],v['rev'])
            with self.assertRaises(ValueError):cmd(a,'follow_week',c['id'])
            a.close()
            a=App(Store(file),demo=True)
            self.assertEqual(cmd(a)['active'],'Week 2')
            restored=cmd(a,'follow',None)
            self.assertEqual(restored['active'],'Balanced')
            self.assertIsNone(restored['weekly']['available'])
            a.close()
    def test_active_block_and_protection(self):
        a=app_for()
        v=cmd(a,'weekly_sample')
        cmd(a,'follow_week',v['weekly']['available'])
        life=Life(a.store.read()[1])
        rng=random.Random(137)
        for i in range(240):
            o=dict(title='PRIVATE OMIT',kind='work',start=930,end=rng.choice([1050,1280]),
                   date='2027-01-'+str(rng.randrange(11,18)),lost=rng.choice([0,60]),fee=rng.randint(10,300))
            expected='Family' if context(o['date'],o['lost'])==3 else 'Balanced'
            x=life.preview(o)
            self.assertEqual(x['advice'],x['choices'][expected])
            self.assertFalse(x['limits'] and x['advice'])
            payload=ai_payload(life,'review',o,day)
            self.assertEqual(payload['goals']['weights'],START[expected])
            self.assertNotIn('PRIVATE',str(payload))
        a.close()
    def test_pause_limits_and_order(self):
        a=app_for()
        self.assertTrue(cmd(a,'weekly_auto',True)['weekly']['auto'])
        self.assertFalse(cmd(a,'weekly_auto',False)['weekly']['auto'])
        with self.assertRaises(ValueError):cmd(a,'weekly_auto',1)
        with self.assertRaises(ValueError):cmd(a,'close_week',week(day))
        v=cmd(a,'weekly_sample')
        with self.assertRaises(ValueError):cmd(a,'close_week',v['weekly']['recent'][0]['week'])
        with self.assertRaises(ValueError):cmd(a,'weekly_sample')
        a.close()
    def test_outcome_blind_fitting(self):
        rows=fixture()
        baseline=rows[-1]['data']['candidate']
        prior=copy.deepcopy(rows[:-1])
        prior[-1]['data']['take']=True
        other=close_week(Life(prior),rows[-1]['data']['week'])['data']['candidate']
        self.assertEqual(other['blocks'],baseline['blocks'])
        self.assertNotEqual(other['result'],baseline['result'])
    def test_parent_frozen_before_switch(self):
        rows=fixture()
        life=Life(rows[:-1]+[event('follow','Family')])
        snap=close_week(life,rows[-1]['data']['week'])
        self.assertEqual(snap['data']['candidate']['parent'],'Balanced')
        life.apply(snap)
        self.assertIsNone(summary(life)['available'])
    def test_duplicate_and_backfill(self):
        rows=fixture()
        base=rows[:8]
        # Enter the testing week first, then backfill older data.
        l=Life(base+rows[13:17]+rows[8:12])
        for i in [12,17]:
            r=close_week(l,rows[i]['data']['week'])
            self.assertIsNone(r['data']['candidate'])
            l.apply(r)
        l=Life(base+[rows[8]]*4+[rows[13]]*3)
        for i in [12,17]:
            r=close_week(l,rows[i]['data']['week'])
            self.assertEqual(len(r['data']['examples']),1)
            self.assertIsNone(r['data']['candidate'])
            l.apply(r)
    def test_tampered_snapshot(self):
        rows=fixture()
        rows[-1]['data']['candidate']['blocks'][3][0]=9999
        with self.assertRaises(ValueError):Life(rows)
    def test_later_week_can_borrow(self):
        # Starting three weeks earlier lets the previous winner act as a named donor.
        rows=fixture()
        old=copy.deepcopy(rows[8:12])
        for rec in old:
            o=rec['data']['offer']
            o['date']=(date(o['date'])-timedelta(days=7)).isoformat()
        life=Life(rows[:8]+old)
        life.apply(close_week(life,week(old[0]['data']['offer']['date'])))
        for x in rows[8:12]:life.apply(x)
        life.apply(close_week(life,rows[12]['data']['week']))
        for x in rows[13:17]:life.apply(x)
        c=close_week(life,rows[17]['data']['week'])['data']['candidate']
        self.assertEqual(c['donor'],'Week 2')
    def test_new_goals_and_late_edits(self):
        a=app_for()
        v=cmd(a,'weekly_sample')
        copy1=cmd(a,'decision',dict(offer=v['history'][-1]['offer'],take=True))
        self.assertEqual(copy1['weekly']['recent'],v['weekly']['recent'])
        p=dict(v['profile'],base=5000)
        self.assertIsNone(cmd(a,'profile',p)['weekly']['available'])
        with self.assertRaises(ValueError):cmd(a,'follow_week',v['weekly']['available'])
        a.close()
    def test_approval_scope(self):
        d,o,e=receipts()
        self.assertEqual(audit(d,o,e)['proposal'],o)
        repeat=next(r for r in export()['rows'] if r['case']==2 and r['arm']=='repeat' and not r['reverse'])
        twin=next(x for x in [json.loads(l)['receipt'] for l in (HERE/'season-study.jsonl').read_bytes().splitlines()] if x['sandbox']==repeat['sandbox'])
        self.assertEqual(proposal(twin)['slot'],o['slot'])
        with self.assertRaises(ValueError):audit(twin,proposal(twin),e)
        gate=Approval()
        def issue():
            x=gate.issue(d,'v1')
            return dict(ticket=x['ticket'],proposal=x['proposal'])
        z=issue()
        with patch('season_gate.time.monotonic',return_value=1e15):
            with self.assertRaises(ValueError):gate.consume(z,'v1')
        with self.assertRaises(ValueError):gate.consume(issue(),'v2')
        z=issue()
        z['proposal']['slot']['start']+=1
        with self.assertRaises(ValueError):gate.consume(z,'v1')
        z=issue()
        gate.consume(z,'v1')
        with self.assertRaises(ValueError):gate.consume(z,'v1')
        with self.assertRaises(ValueError):audit(d,o,dict(e,calls=1))
        with self.assertRaises(ValueError):audit(d,o,dict(e,sandbox=d['sandbox']))
        with self.assertRaises(ValueError):proposal(dict(d,bytes={}))
    def test_demo_boundary_and_decline(self):
        d,o,e=receipts()
        a=app_for()
        actions=[]
        def runner(mode,p):
            actions.append(mode)
            if mode=='lineage':return d
            self.assertEqual(p,dict(input={'proposalId':o['id']},blocked=False,slot=o['slot']))
            return dict(receipt=e)
        a.runner=runner;a.ai_available=True
        a.demo=False
        with self.assertRaises(ValueError):cmd(a,'season_run')
        a.demo=True
        def issue():
            out=cmd(a,'season_run')
            return dict(ticket=out['ticket'],proposal=out['proposal'])
        z=issue()
        cmd(a,'season_deny')
        with self.assertRaises(ValueError):cmd(a,'season_approve',z)
        z=issue()
        cmd(a,'follow','Family')
        with self.assertRaises(ValueError):cmd(a,'season_approve',z)
        z=issue()
        self.assertEqual(cmd(a,'season_approve',z)['executor'],e)
        with self.assertRaises(ValueError):cmd(a,'season_approve',z)
        self.assertEqual(actions.count('commit'),1)
        a.close()
    def test_study(self):
        d=export()
        self.assertEqual(d['counts'],dict(transfer=6,repeat=6,without=6,random=2,mutation=5))
        self.assertEqual(len(set(x['sandbox'] for x in d['rows'])),40)
if __name__=='__main__':unittest.main()
