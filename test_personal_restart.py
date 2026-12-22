"""Check disk persistence in a fresh, synthetic OS profile only."""
import os,sys,subprocess,tempfile,threading,queue,json,http.client
from pathlib import Path
from contextlib import contextmanager
from urllib.parse import urlsplit
sys.path.insert(0,str(Path(__file__).resolve().parent))
from personal_core import DEFAULT
from test_personal import DAY,O
@contextmanager
def local(folder,exe):
    env=dict(os.environ,LOCALAPPDATA=str(folder))
    env.pop('LIFEBRANCH_KIT_ROOT',None)
    flags=getattr(subprocess,'CREATE_NO_WINDOW',0)
    args=[exe] if exe else [sys.executable,'-I','-B','-u',str(Path(__file__).with_name('personal.py'))]
    p=subprocess.Popen([*args,'--no-browser'],stdout=subprocess.PIPE,env=env,creationflags=flags)
    try:
        lines=queue.Queue()
        def get_url():
            p.stdout.readline()
            lines.put(p.stdout.readline().decode().strip())
        threading.Thread(target=get_url,daemon=True).start()
        url=urlsplit(lines.get(timeout=15))
        assert url.hostname=='127.0.0.1' and len(url.fragment)==48
        rev=None
        def call(op='read',data=None):
            nonlocal rev
            c=http.client.HTTPConnection(url.netloc,timeout=10)
            try:
                c.request('POST','/personal',json.dumps(dict(op=op,day=DAY,data=data,rev=rev)),
                          {'Content-Type':'application/json','Origin':'http://'+url.netloc,'X-LifeBranch':url.fragment})
                response=c.getresponse()
                obj=json.loads(response.read())
                if response.status!=200:raise ValueError(obj['error'])
                if 'rev' in obj:rev=obj['rev']
                return obj
            finally:c.close()
        yield call
    finally:
        p.terminate()
        p.wait(timeout=12)
        p.stdout.close()

def main(exe,previous=None):
    with tempfile.TemporaryDirectory() as temp:
        folder=Path(temp).resolve()
        with local(folder,previous or exe) as call:
            assert call()['profile'] is None
            assert call('example')['canLeave']
        with local(folder,previous or exe) as call:
            assert call()['profile'] is None
            call('profile',DEFAULT)
            call('follow','Financial')
            assert call('preview',O)['advice']
            r=call('decision',dict(offer=O,take=True))
            assert r['history'][0]['adviser']=='Financial'
        with local(folder,exe) as call:
            assert call()['history']==r['history']
            assert call()['active']=='Financial'
            call('follow','Family')
            assert 'Already busy' in call('preview',O)['limits']
            assert len(call('export')['events'])==4
            from test_replay import fixture
            replay=call('replay',fixture())
            call('adopt',replay['token'])
        with local(folder,exe) as call:
            snapshot=call()
            assert snapshot['history']==r['history'] and snapshot['active']=='Trial 1'
            assert snapshot['trials'][0]['mode']=='change'
            assert snapshot['trials'][0]['source']=='My decisions'
            assert len(call('export')['events'])==6
            from test_frontier import fixture03
            z=call('replay',fixture03())
            option=z['priorities']['front'][0]['name']
            call('pick',dict(token=z['token'],name=option))
        with local(folder,exe) as call:
            snapshot=call()
            assert snapshot['history']==r['history'] and snapshot['active']==option
            assert snapshot['preferences']==fixture03()['priorities']
            call('erase','ERASE')
        with local(folder,exe) as call:
            assert call()['profile'] is None and not call('export')['events']
        print('PASS: six launches, demo, upgrade, replay, preferences, follow, calendar, export and erase')
if __name__=='__main__':main(sys.argv[1] if len(sys.argv)>1 else None,sys.argv[2] if len(sys.argv)>2 else None)
