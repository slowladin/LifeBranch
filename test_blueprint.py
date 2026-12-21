"""Synthetic loopback test. Optional --live uses local OpenClaw inference."""
import sys,json,threading,urllib.request,urllib.error
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parent))
import serve,coach

def main():
    with serve.create() as server:
        thread=threading.Thread(target=server.serve_forever)
        thread.start()
        origin='http://'+server.host
        def call(data,key=server.key):
            req=urllib.request.Request(origin+'/blueprint',data=json.dumps(data).encode(),headers={
                'Origin':origin,'X-LifeBranch':key,'X-Run':'1122334455667788','Content-Type':'application/json'})
            try:
                with urllib.request.urlopen(req,timeout=80) as r:return r.status,json.load(r)
            except urllib.error.HTTPError as e:return e.code,None
        packet=dict(priority=1,mentions=[1,1,1,0,0,0,0],ranges=[[4000,-1,-1],[-1,35,-1],[-1,-1,40]]+[[-1]*3]*4)
        try:
            with patch.object(coach,'_local',return_value='family') as fake:
                assert call(packet,'wrong')[0]==403
                for bad in [dict(packet,mentions=[1,0,1,0,0,0,0]),dict(packet,mentions=[1,1,0,0,0,0,0]),dict(packet,text='arbitrary'),dict(packet,priority=True),dict(packet,mentions=[2]*7),dict(packet,ranges=[[5,-1,3]]*7)]:
                    assert call(bad)[0]==400
                fake.assert_not_called()
                assert call(packet)==(200,{'priority':1})
                assert fake.call_count==1
                server.next=0
                fake.return_value='family extra'
                assert call(packet)[0]==503
            if '--live' in sys.argv:
                server.next=0
                status,body=call(packet)
                assert status==200 and body['priority'] in [0,1,2]
                print('Live local synthetic priority',body['priority'])
        finally:
            server.shutdown()
            thread.join()
    print('PASS authenticated blueprint endpoint and numeric-only model boundary')

if __name__=='__main__':main()
