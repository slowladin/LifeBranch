"""Replay and negative tests for five-day grants and decisions."""
import sys,json,unittest,copy
from pathlib import Path
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from journey_live import replay,verify,canonical,digest
from journey_advice import check,variant

class JourneyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=json.loads((root/'journey-live.json').read_bytes())

    def test_population(self):
        data=replay(self.data)
        self.assertEqual(len(data['receipts']),49)
        trials=[p['trial'] for g in data['report']['generations'] for p in g['population']]
        self.assertEqual(len(trials),36)
        tests=[t for f in data['report']['finalists'] for t in f['exam']]
        self.assertEqual(len(tests),21)
        self.assertTrue(set(t['id'] for t in tests).isdisjoint(t['id'] for t in trials))
        allruns={t['sandbox']:t for t in tests+trials}
        self.assertEqual(len(allruns),49)
        self.assertEqual(sum(t['denied'] for t in allruns.values()),18)
        self.assertEqual(sum(t['saved'] and bool(t['denied']) for t in allruns.values()),15)
        self.assertTrue(all(d['pick']==d['action'] for t in allruns.values() for d in t['days']))

    def test_tampering(self):
        record=next(x['record'] for x in self.data['receipts'].values() if any(e['status']=='saved' for e in x['record']['trace']))
        for path in [('after','revision'),('before','effective','read_write',0),('checks','calendar'),
                     ('trace',0,'turn'),('trace',1,'name'),('trace',-1,'status'),('bytes','draft/proposal.txt'),
                     ('bytes','calendar/booking.txt'),('exit',),('phase',)]:
            data=copy.deepcopy(self.data)
            key=next(k for k,x in data['receipts'].items() if x['record']==record)
            r=data['receipts'][key]['record']
            dest=r
            for k in path[:-1]:dest=dest[k]
            dest[path[-1]]='altered'
            data['receipts'][key]['binding']=digest(canonical([key,r]))
            with self.subTest(path=path),self.assertRaises((ValueError,TypeError,KeyError)):replay(data)

    def test_no_result_override(self):
        data=copy.deepcopy(self.data)
        data['report']['generations'][0]['leader']=700
        with self.assertRaises(ValueError):replay(data)

    def test_variants(self):
        self.assertNotIn(b'job="+current',variant('advice'))
        self.assertIn(b"key==='suggestion'?undefined",variant('blind'))
        data=check(json.loads((root/'journey-advice.json').read_bytes()))
        self.assertEqual(set(data['blind']),set(data['advice']))
        first=next(iter(data['blind']))
        data['blind'][first]=data['advice'][first]
        with self.assertRaises(ValueError):check(data)

if __name__=='__main__':unittest.main()
