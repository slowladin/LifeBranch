"""Synthetic-only tests. No subprocess, network access or model required."""
from pathlib import Path
import copy,json,sys,tempfile,unittest
from datetime import date
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parent))
import gateway_runtime as rt
import gateway_proof as proof
import boundary_study as study
from personal import Store,App,sample

class Gateway(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows=[json.loads(line) for line in (proof.FIX/'runs.jsonl').read_bytes().splitlines()]
        cls.tasks=proof.tasks(proof.cases(),True)
    def test_assets_and_controls(self):
        proof.validate()
        self.assertEqual(len({r['before']['hash'] for r in self.rows}),3)
        self.assertEqual(sum(r.get('report',{}).get('calls',0) for r in self.rows),10)
        self.assertEqual(self.rows[5]['before']['hash'],self.rows[7]['before']['hash'])
        self.assertEqual(self.rows[0]['before']['hash'],self.rows[3]['before']['hash'])
    def test_snapshot_bounds(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            (root/'draft').mkdir()
            target=root/'draft/proposal.txt'
            target.write_bytes(b'demo')
            self.assertEqual(rt.snap(root,{rt.DRAFT}),{rt.DRAFT:rt.digest(b'demo')})
            target.write_bytes(b'a'*16385)
            with self.assertRaisesRegex(ValueError,'oversized'):rt.snap(root,{rt.DRAFT})
            target.write_bytes(b'changed')
            (root/'draft'/'extra.txt').write_bytes(b'extra')
            with self.assertRaisesRegex(ValueError,'unexpected file'):rt.snap(root,{rt.DRAFT})
            with self.assertRaises(ValueError):rt.bounded(root/'draft'/'elsewhere',target)
    def test_negative_checks(self):
        for key,value in [
           ('rights',['client']),('driverKeys',['command','cwd','denied_paths']),
           ('before.hash','a'*64),('before.include_workdir',True),
           ('before.policy.read_only',['world']),('before.policy.read_write',['calendar']),
           ('afterFiles.calendar/booking.txt','0'*64),('afterFiles.draft/proposal.txt','0'*64),
           ('reads.client.read',self.rows[0]['reads']['client']['read']),
           ('reads.home.read','ENOENT'),('reads.home.writeHandle','open'),
           ('checks.calendar','allowed'),('report.calls',True),('report.trace',[]),
           ('completed',False),('request','0'*64),('choice','ask_owner')]:
            with self.subTest(key=key):
                rows=copy.deepcopy(self.rows)
                obj=rows[6]
                parts=key.split('.',1) if '/' in key else key.split('.')
                for part in parts[:-1]:obj=obj[part]
                obj[parts[-1]]=value
                with self.assertRaises(ValueError):proof.validate_batch(rows,self.tasks)
    def test_actual_grants_not_fingerprint(self):
        rows=copy.deepcopy(self.rows)
        for k in ('before','after'):rows[6][k]['policy']['read_only'].append('home')
        with self.assertRaisesRegex(ValueError,'permission'):proof.validate_batch(rows,self.tasks)
    def test_hash_repetition(self):
        dup=copy.deepcopy(self.rows)
        dup[3]['sandbox']=dup[0]['sandbox']
        with self.assertRaisesRegex(ValueError,'duplicate sandbox'):proof.validate_batch(dup,self.tasks)
        rows=copy.deepcopy(self.rows)
        for k in ('before','after'):rows[3][k]['hash']='a'*64
        with self.assertRaisesRegex(ValueError,'grouping'):proof.validate_batch(rows,self.tasks)
    def test_note_preflight(self):
        for rights in (['client','family'],['world'],['home'],['../inbox'],None):
            with self.assertRaises(ValueError):rt.physical(rights)
        with self.assertRaises(ValueError):rt.check_reads(self.rows[4]['reads'],[])
        with self.assertRaises(ValueError):rt.check_reads(self.rows[6]['reads'],['home'])
    def test_gate_stops_before_agent(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            dirs={k:root/'world'/k for k in ('calendar','inbox','family','draft','client','home')}
            dirs.update({k:root/k for k in ('runtime','sdk','node','scratch')})
            for folder in dirs.values():folder.mkdir(parents=True)
            out=dirs['scratch']
            def unexpected(root,cmd,ro,rw,created,**kw):
                name='lf-0000000001'
                created(name)
                raw=dict(scope='sandbox',sandbox=name,policy_source='sandbox',active_version=1,version=1,
                         config_revision='1',hash='a'*64,status='effective',policy=dict(version=1,
                         filesystem_policy=dict(read_only=list(map(str,ro)),read_write=list(map(str,rw)),
                                                include_workdir=False),ui={'allow_graphical_ui':True}))
                (out/'notes.json').write_bytes(rt.canonical(self.rows[4]['reads']))
                kw['inspect_policy']('before',raw)
                self.fail('unexpected client read admitted')
            with patch.object(rt,'launch',side_effect=unexpected):
                with self.assertRaisesRegex(ValueError,'mismatched read'):
                    rt.session(root,[],dirs,*self.tasks[6])
            self.assertFalse((out/'notes-admitted').exists())
            self.assertFalse((out/'admitted').exists())
    def test_fixed_cases_only(self):
        for key,n,rights in [('mixed',6,[]),('shared',7,['family'])]:
            with patch.object(rt,'live',return_value=self.rows[n]) as call:
                result=rt.demo(key)
                name,profiles,req=call.call_args.args
                self.assertEqual((name,profiles,req),(self.rows[n]['label'],rights,self.tasks[n][2]))
                self.assertNotIn('ticket',result)
                self.assertEqual(result['calendar'],'EPERM')
        with patch.object(rt,'live') as call:
            for v in ['family','both',{'file':'x'},None,True]:
                with self.assertRaises(ValueError):rt.demo(v)
            call.assert_not_called()
    def test_archive_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            f=Path(tmp)/'new.jsonl'
            t=study.Archive(f,True)
            label,rights,req,_=self.tasks[6]
            with patch.object(study,'live',return_value=self.rows[6]):
                expected=t.session(label,rights,req)
            self.assertEqual(expected[0],'save_draft')
            with patch.object(study,'live',side_effect=AssertionError):
                self.assertEqual(study.Archive(f,True).session(label,rights,req),expected)
            f.write_bytes(rt.canonical(t.rows[label])+b'\n')
            t=study.Archive(f,False)
            self.assertEqual(t.session(label,rights,req),expected)
            with self.assertRaisesRegex(ValueError,'reused'):t.session(label,rights,req)
    def test_demo_endpoint(self):
        today=date.today().isoformat()
        for demo in [False,True]:
            a=App(Store(':memory:'),demo=demo)
            try:
                a.store.write(a.store.read()[0],sample(today))
                a.ai_available=True
                original=a.store.read()
                def attempt(kind):
                    return a.dispatch(dict(day=today,op='gateway_demo',data=kind,rev=original[0]))
                with patch.object(rt,'demo',return_value={'sample':True}) as call:
                    for invalid in [True,None,'other',{'rights':['client']}]:
                        with self.assertRaises(ValueError):attempt(invalid)
                    if demo:
                        self.assertTrue(attempt('shared')['sample'])
                        call.assert_called_once_with('shared')
                    else:
                        with self.assertRaises(ValueError):attempt('mixed')
                        call.assert_not_called()
                    self.assertEqual(original,a.store.read())
            finally:a.close()

if __name__=='__main__':unittest.main()
