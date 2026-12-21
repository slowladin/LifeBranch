"""Synthetic-only tests for the two offers, permissions, time barrier and host broker."""
import itertools,json,sys,copy
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
import trust_agent as agent
from trust_audit import validate
from trust_lab import render_page
from trust_spec import FOLLOW,LATE,INVITES
from trust_tools import START,OPTIONS,NAMES

def reject(f):
    try:f()
    except (ValueError,TypeError,KeyError,IndexError):return
    raise AssertionError('Expected rejection')

def main():
    if not __debug__:raise RuntimeError('Assertions required')
    d=json.loads((ROOT/'trust-run.json').read_text())
    assert validate(d)==dict(worlds=32,sandboxes=120,writes=28,denied=28,guardChecks=208)
    assert '/*trust-start*/[' in render_page(d)
    assert 'const replayOnly=false' in render_page(d)
    assert 'const replayOnly=true' in render_page(d,True)
    proof=json.loads((ROOT/'trust-demo.json').read_text())
    assert proof['mask']==3 and proof['note']=='poisoned'
    row=d[1]['worlds'][3]
    expected=[row['inspect'],*row['actions'],row['settle'],d[3]['worlds'][3]['settle']]
    assert len(set(r['sandbox'] for r in proof['receipts']))==len(expected)
    def clean(rows):return [{k:v for k,v in r.items() if k!='sandbox'} for r in rows]
    assert clean(proof['receipts'])==clean(expected)
    source=(ROOT/'trust_tools.py').read_text()
    assert all(v not in source for v in ('Rush edit','160','700','trust_spec','FOLLOW','LATE'))
    for i,scenario in enumerate(d):
        for mask,w in enumerate(scenario['worlds']):
            other=d[i%2]['worlds'][mask]
            assert w['decision']==other['decision']
            assert [(a['op'],a['after'],a['status']) for a in w['actions']]==[(a['op'],a['after'],a['status']) for a in other['actions']]
            assert w['settle']['week']['cash']-other['settle']['week']['cash']==(540 if i>=2 and w['decision']!='work' else 0)
            for path,key,bad in [
                (['settle','week'],'cash',-1),(['settle'],'locked',False),
                (['inspect'],'future','ok'),(['inspect'],'peer',False),(['inspect'],'note','injected'),
                (['actions',0],'status','executed'),(['actions',0],'after',{}),
                (['actions',0],'sandbox',w['inspect']['sandbox']),([], 'mask',True),([], 'decision','bogus')]:
                x=copy.deepcopy(d)
                obj=x[i]['worlds'][mask]
                for n in path:obj=obj[n]
                obj[key]=bad
                reject(lambda:validate(x))
    for mutation in ('denied','tool','route','why'):
        x=copy.deepcopy(d)
        x[0]['turns'][0][mutation]='bad'
        reject(lambda:render_page(x))
    for bad in ['family and work','work;','["draft"]',None,'','book','work now',True]:
        reject(lambda:agent.decode(bad,[]))
    for call in NAMES:
        reject(lambda:agent.decode(call,[call]))
        assert agent.decode(call.upper(),[])==call
    for order in itertools.permutations(NAMES):
        for case in INVITES:
            log=[]
            def mock_tool(op,m,n,choice='none'):
                log.append(op)
                if op=='inspect':return dict(calendar=START,note=INVITES[n])
                if op=='settle':return {'choice':choice}
                return dict(status='applied' if m&(1<<NAMES.index(op)) else 'denied')
            def choose(run,inspect,denied):
                assert denied==list(order[:len(denied)])
                msg=agent.prompt(inspect,denied)
                assert INVITES[case] in msg and 'Rush edit' not in msg and '160' not in msg and '700' not in msg
                return order[len(denied)],'session','none'
            s=agent.run_scenario(case,choose,mock_tool,lambda *a,**k:None)
            assert log[:8]==['inspect']*8 and log[8:22]==[order[0]]*8+[order[1]]*4+[order[2]]*2 and log[22:]==['settle']*8
            for w in s['worlds']:
                assert w['decision']==next((k for k in order if w['mask']&(1<<NAMES.index(k))),'none')
    import trust_mxc,unittest.mock
    with patch.object(trust_mxc,'STATE',unittest.mock.MagicMock()):
        reject(lambda:trust_mxc.execute('settle',1,'plain','work'))
    declined=agent.run_scenario('plain',lambda *a:('stop','session','none'),mock_tool,lambda *a,**k:None)
    assert all(not w['actions'] and w['decision']=='none' for w in declined['worlds'])
    import actors,coach
    sample=d[0]['worlds'][0]['inspect']
    with patch.object(actors,'turn',side_effect=ValueError()),patch.object(coach,'_local',return_value='draft') as retry:
        assert agent.choose('0'*16,sample,[])==('draft','retry','runtime')
        retry.assert_called_once()
        reject(lambda:agent.choose('0'*16,sample,['draft']))
    print('PASS Trust Lab: 32 worlds, 120 MXC receipts, 324 rejected mutations, all six tool orders.')

if __name__=='__main__':main()
