"""Offline fixture, display and binding checks."""
import copy, sys, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import render
from render import read, c

class Audition(unittest.TestCase):
    def setUp(self):
        self.pair=read('receipt.json')
        self.record=read('export.json')

    def test_artifact(self):
        content=c.verify_export(self.pair,self.record)
        self.assertEqual(self.record['decision'],read('decision.json'))
        self.assertEqual(render.render(),(c.ROOT/'docs/try.html').read_bytes().replace(b'\r\n',b'\n'))
        self.assertNotIn(b'\n',content.replace(b'\r\n',b''))
        for term in (b'BEGIN:VEVENT',b'DTSTART:20261225T200000',b'DTEND:20261225T220000',
                     b'STATUS:TENTATIVE',b'TRANSP:TRANSPARENT'):
            self.assertEqual(content.count(term),1)
        for term in (b'ATTENDEE',b'ORGANIZER',b'METHOD:',b'VALARM',b'URL:'):
            self.assertNotIn(term,content)
        self.assertTrue(all(len(line)<=75 for line in content.splitlines()))

    def test_agents(self):
        for path,value in [
            ((0,'checks','calendar'),'allowed'),((0,'initial',c.ICS),'f'*64),
            ((1,'calendarRead'),'f'*64),((0,'final',c.ICS),'f'*64),
            ((1,'report','trace',2,'name'),'find_alternative'),
            ((0,'report','trace',0,'choices'),['find_alternative']),
            ((1,'before','effective','read_write'),['calendar']),
            ((0,'driver'),['command','cwd','denied_paths']),
            ((0,'report','trace',0,'turn'),0),((1,'arm'),'without'),
            ((1,'sandbox'),self.pair['runs'][0]['sandbox'])
        ]:
            with self.subTest(path=path):
                data=copy.deepcopy(self.pair)
                obj=data['runs']
                for key in path[:-1]:obj=obj[key]
                obj[path[-1]]=value
                with self.assertRaises(ValueError):c.verify(data)

    def test_no_substitution(self):
        for path,value in [
            (('decision','event',2),200.0),
            (('decision','event',0),'20261225T180000'),(('decision','event',2),240),
            (('decision','sandbox'),self.pair['runs'][1]['sandbox']),
            (('decision','pair'),'c'*64),(('writer','calls'),1),(('writer','result'),'0'*64),
            (('writer','sandbox'),self.pair['runs'][0]['sandbox']),
            (('writer','approval','id'),'1'*64),
            (('writer','after','effective','read_only'),['calendar','runtime'])
        ]:
            with self.subTest(path=path):
                data=copy.deepcopy(self.record)
                obj=data
                for key in path[:-1]:obj=obj[key]
                obj[path[-1]]=value
                with self.assertRaises(ValueError):c.verify_export(self.pair,data)

if __name__=='__main__':unittest.main()
