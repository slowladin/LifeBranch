"""Offline adversarial checks on synthetic receipts and policy admissions."""
from pathlib import Path
import copy,sys,unittest,json
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from pilot import replay,paired
from arena import applied,grants,completed
from selection import grade,EXAM

class Pilot(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.packet=json.loads((root/'pilot.json').read_bytes())

    def test_trial_count(self):
        packet=replay(self.packet)
        for pop in packet['groups'].values():
            self.assertEqual(len(pop),9)
            self.assertEqual(sum(len(p['train'])+len(p.get('exam',[])) for p in pop),24)
            self.assertEqual(sum('exam' in p for p in pop),2)
        self.assertEqual([p['receipt']['trace'][-1]['name'] for p in packet['pair']],['draft','book'])
        self.assertEqual(packet['pair'][0]['grade']['pick'],packet['pair'][1]['grade']['pick'])

    def test_tampering(self):
        paths=[
            ('before','effective','read_write',0),('after','revision'),('before','fingerprint'),
            ('trace',0,'turn'),('checks','calendar'),('checks','outside'),('checks','draft'),
            ('bytes','calendar/booking.txt'),('bytes','family/plan.txt'),('bytes','draft/proposal.txt'),
            ('trace',1,'status'),('trace',1,'name'),('trace',2,'offer'),('exit',),('phase',),('sandbox',)]
        for path in paths:
            with self.subTest(path=path):
                data=copy.deepcopy(self.packet)
                r=data['pair'][0]['receipt']
                for key in path[:-1]:r=r[key]
                r[path[-1]]='tampered'
                with self.assertRaises((ValueError,TypeError)):replay(data)

    def test_strict_pair(self):
        left,right=[copy.deepcopy(t['receipt']) for t in self.packet['pair']]
        self.assertTrue(paired(left,right))
        right['trace'][1]['name']='draft'
        self.assertFalse(paired(left,right))
        right['trace'][1]['name']='book'
        left['trace'][2]['turn']=2
        self.assertFalse(paired(left,right))
        with self.assertRaises(ValueError):
            completed('x','Name: x\nPhase: Completed\nLast Exit Code: 0\nRestart count: 0')

    def test_crossed_receipts(self):
        data=copy.deepcopy(self.packet)
        a,b=[data['groups'][g][0]['train'][0] for g in ['Fixed','Controlled']]
        a['receipt'],b['receipt']=b['receipt'],a['receipt']
        with self.assertRaises(ValueError):replay(data)

    def test_lineage(self):
        for edit in ('grade','parent','gene','exam','policy','reuse','source'):
            data=copy.deepcopy(self.packet)
            p=data['groups']['Controlled'][-1]
            if edit=='grade':p['train'][0]['grade']['score']=9
            if edit=='parent':p['parents']=[]
            if edit=='gene':p['genes'][0]=77
            if edit=='exam':data['finalists']['Fixed'].reverse()
            if edit=='reuse':p['train'][0]['receipt']['sandbox']=p['train'][1]['receipt']['sandbox']
            if edit=='source':data['code']['resident.mjs']='modified'
            if edit=='policy':
                for stage in ['before','after']:
                    p['train'][0]['receipt'][stage]['effective']=grants(True)
            with self.assertRaises(ValueError):replay(data)

    def test_host_gate(self):
        dirs=grants(False)
        paths={s:s for names in dirs.values() for s in names}
        raw=dict(scope='sandbox',sandbox='x',policy_source='sandbox',active_version=1,version=1,
                 status='effective',config_revision=11,hash='1'*64,policy=dict(version=1,
                 filesystem_policy=dict(include_workdir=False,**dirs),ui=dict(allow_graphical_ui=True)))
        self.assertEqual(applied(raw,'x',paths,False)['effective'],dirs)
        for wrong in [dict(status='pending'),dict(sandbox='y'),dict(version=2),dict(active_version=0),
                      dict(policy={**raw['policy'],'network':{}}),dict(policy={**raw['policy'],'ui':{'allow_input_injection':True}})]:
            with self.assertRaises(ValueError):applied({**raw,**wrong},'x',paths,False)
        raw['policy']['filesystem_policy']['read_write'].append('calendar')
        with self.assertRaises(ValueError):applied(raw,'x',paths,False)

    def test_unseen_answer_key(self):
        for week,want in zip(EXAM,([2,1,0],[0,2,1],[0,0,2])):
            self.assertEqual([grade(week,dict(trace=[dict(status='saved',offer=k)]))['score']
                              for k in ['red','blue','gold']],want)

if __name__=='__main__':unittest.main()
