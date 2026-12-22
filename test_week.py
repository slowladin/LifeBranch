"""Synthetic-only tests. No OpenClaw, Telegram or other network service needed."""
import json,sys,time,threading,http.client,tempfile
from pathlib import Path
from unittest.mock import patch,MagicMock
sys.path.insert(0,str(Path(__file__).resolve().parent))
import serve,weekgate,telegram_inbox as tg
signal=dict(weights=[2,4,0,1,1],signals=[[1,-1,0,1,0],[1,1,0,0,0]]+[[0]*5]*3)
def test_week_protocol():
    import council,laboratory
    run='0123456789abcdef'
    def response(role,text):
        agent=dict(sessionId='lf-'+run+'-'+role,provider='ollama',model='qwen3:1.7b')
        meta=dict(agentMeta=agent,systemPromptReport={'tools':{'entries':[]}})
        return dict(meta=meta,payloads=[dict(text=text)])
    invalid=response('analyst','[1,3,40,0]')
    with patch.object(council,'turn',side_effect=[invalid,response('critic','1')]),patch.object(council,'_local',return_value='2') as retry,patch('isolation.check_policy',side_effect=laboratory.evaluate):
        result=weekgate.advise(signal,run)
        retry.assert_called_once()
        assert result==dict(votes=[1,0],methods=['retry','session'],scores=[-1,6,0,0,0],pick=1)
    with patch.object(council,'turn',return_value=invalid),patch.object(council,'_local',return_value='[1,3,40,0]') as retry:
        assert council.recommend(run,'analyst','test',[0,1])==(None,'invalid','format')
        assert council.recommend(run,'analyst','test',[[1,3,40,0]])==([1,3,40,0],'session','none')
        retry.assert_called_once()
    record=dict(json.loads((Path(__file__).parent/'fixtures/week-review.json').read_text()))
    computed=laboratory.evaluate(record['packet'])
    assert computed==dict(scores=[-10,-6,12,1,1],pick=3)
    assert record['verdict']==dict(computed,blocked=[True]*3)
    for votes in ([-1,-1],[1,1],[True,1],[5,0]):
        try:laboratory.evaluate(dict(week=signal,votes=votes))
        except ValueError:pass
        else:raise AssertionError('Invalid weekly vote accepted')

def test_votes():
    for bad in [dict(signal,secret='oops'),dict(signal,weights=[False]*5),dict(signal,weights=[0]*5),dict(signal,signals=[[0,0,0,0,2]]*5)]:
        try:weekgate.check_week(bad)
        except ValueError:pass
        else:raise AssertionError()
    assert weekgate.verify_week(dict(week=signal,votes=[0,1]))['pick']==1
    assert weekgate.verify_week(dict(week=signal,votes=[-1,0]))['pick']==-1
    with patch('council.recommend',side_effect=[(1,'session','none'),(0,'retry','format')]),patch('isolation.check_policy',side_effect=weekgate.verify_week):
        assert weekgate.advise(signal,'0'*16)['pick']==1
def test_bot():
    text='/offer 2026-12-21 17:00 20:00 60 120 2 0 0 pass'
    msg={'from':{'id':42},'chat':{'type':'private','id':42},'text':text}
    good={'message':msg,'update_id':123}
    row=tg.parse_update(good,42)
    assert row==['2026-12-21',1020,1200,60,120,2,0,0,False]
    for v in [dict(msg,text=text+' x'),dict(msg,text=text.replace('20:00','24:00')),dict(msg,chat={'id':42,'type':'group'}),dict(msg,via_bot={}),dict(msg,forward_origin={})]:
        assert tg.parse_update({'message':v},42) is None
    assert tg.parse_update(good,43) is None
    with patch.object(tg.threading.Thread,'start'),patch.dict(tg.os.environ,LIFEBRANCH_BOT_TOKEN='12345:'+'x'*26,LIFEBRANCH_OWNER_ID='42'),patch.object(tg.http.client,'HTTPSConnection') as conn:
        inbox=tg.Inbox()
        def receive(_):
            inbox.stop.set()
            return json.dumps(dict(ok=True,result=[good])).encode()
        conn.return_value.getresponse.return_value.read.side_effect=receive
        inbox.poll('dummy',42)
        assert inbox.snapshot()==dict(online=True,rows=[row])
        assert conn.return_value.request.call_count==1 and conn.return_value.request.call_args.args[1].endswith('/getUpdates')
def test_server():
    wait=threading.Event()
    def fake(payload,run):
        assert wait.wait(4)
        return weekgate.verify_week(dict(week=payload,votes=[0,1]))
    with tempfile.TemporaryDirectory() as temp,patch.object(serve,'temporary_sessions',return_value=MagicMock(name='sessions')) as sessions,patch.object(serve,'advise',side_effect=fake),serve.create() as srv:
        srv.sessions.name=temp
        t=threading.Thread(target=srv.serve_forever,daemon=True)
        t.start()
        def post(data,path='/week-review',origin=None,pair=''):
            c=http.client.HTTPConnection(srv.host,timeout=3)
            try:
                c.request('POST',path,json.dumps(data),{'Content-Type':'application/json','Origin':origin or 'http://'+srv.host,'X-Inbox':pair,'X-LifeBranch':srv.key,'X-Run':'b'*16})
                r=c.getresponse()
                return r.status,r.read()
            finally:c.close()
        try:
            for _ in range(20):
                assert post(signal,origin='https://invalid.example')[0]==403
            assert post(dict(signal,title='private'))[0]==400
            assert post({},'/inbox')[0]==404
            srv.inbox=MagicMock()
            assert post({},'/inbox')[0]==403
            srv.inbox.snapshot.return_value=dict(online=True,rows=[['2026-12-20'],['2026-12-21'],['2026-12-28']])
            status,items=post({'start':'2026-12-21'},'/inbox',pair=srv.inbox_key)
            assert status==200 and json.loads(items)['rows']==[['2026-12-21']]
            assert post({'clear':True},'/inbox',pair=srv.inbox_key)[0]==200
            srv.inbox.clear.assert_called_once()
            assert post(signal)[0]==202
            assert post(signal)[0]==429
            assert post({},'/week-status')[0]==202
            wait.set()
            srv.worker.join(3)
            status,result=post({},'/week-status')
            assert status==200 and json.loads(result)['pick']==1
            srv.jobs['b'*16]=(time.monotonic()-3601,200,result)
            assert post({},'/week-status')[0]==404
        finally:
            wait.set()
            srv.shutdown()
if __name__=='__main__':
    test_week_protocol()
    test_votes()
    test_bot()
    test_server()
    print('PASS numeric review, mocked Telegram and background server')
