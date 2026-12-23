"""Run this offline in the source directory. No model or sandbox required."""
from pathlib import Path
import sys,subprocess,json
from unittest.mock import patch
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
import coach,council,laboratory,copy
from audit import audit
def rejection(f):
    try: f()
    except (ValueError,TypeError,KeyError): return
    raise AssertionError('Expected rejection')
def test_adapter():
    good={'goal':[30,30,20,20],'parent':[8,7,6,5,3,1],'result':[176,3,12,8],'missed':[4,0,9]}
    for item in ({'text':'invented request'},{'result':[220,2,1.5,0]},{'goal':[True,1,1,2]},
                 {'missed':[-1,0,0]},{'parent':[10,11,0,0,0,0]},{'goal':[1,1,1,1,1]}):
        rejection(lambda:coach.check({**good,**item}))
    for text in ['[1,2,3,4,5,4]','[11,0,0,1,2,3]','[1,2,3]','[false,0,0,1,2,3]',
                 '{"weights":[1,2,3,4,5,"run"]}','call a tool','[1,1,1,1,1,1] and [2,2,2,2,2,2]']:
        with patch.object(coach,'_local',return_value=text):rejection(lambda:coach.propose(good))
    with patch.object(coach,'_local',return_value='{"weights":[2,1,4,6,0,1]}'):
        assert coach.propose(good)==[2,1,4,6,0,1]
    print('Numeric-only coach boundary passed.',flush=True)
if __name__=='__main__':
    if not __debug__: raise RuntimeError('Assertions required')
    test_adapter()
    from boundary_proof import validate as validate_boundary
    validate_boundary()
    from gateway_proof import validate as validate_gateway
    validate_gateway()
    subprocess.run([sys.executable,'-I','-B','test_gateway.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_boundary.py'],cwd=ROOT,check=True)
    print('PASS: 504 MXC inheritance sessions, matching grants and verified display.')
    subprocess.run([sys.executable,'-I','-B','audition/test_case.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_season.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','season_proof.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_lineage.py'],cwd=ROOT,check=True)
    from lineage_export import export as lineage_export,serialize as lineage_data,page as lineage_html
    dataset=lineage_export()
    assert len(dataset['controls'])==6 and dataset['checked']==1051
    text=lineage_data(dataset)
    assert (ROOT/'lineage-data.js').read_text(encoding='ascii')==text
    assert (ROOT/'docs/lineage.html').read_text(encoding='utf8')==lineage_html(text)
    from pages_view import landing
    assert (ROOT/'docs/index.html').read_text(encoding='utf8')==landing(lineage_html(text))
    for asset in ('demo.html','LifeBranch-EN.mp4','LifeBranch-EN.srt','personal-08.jpg','permissions.png','simulator.html'):
        assert (ROOT/'docs'/asset).stat().st_size>0,asset
    print('All 1,051 lineage sessions, catalog and standalone exhibit verified.')
    subprocess.run([sys.executable,'-I','-B','test_personal.py'],cwd=ROOT,check=True)
    subprocess.run(['node','test-personal-agent.cjs'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_replay.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_personal_transfer.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_booking.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_frontier.py'],cwd=ROOT,check=True)
    subprocess.run(['node','test-replay-calendar.cjs'],cwd=ROOT,check=True)
    for bad in ['[false,3,90,0]','[4,7,90,2]','[2,3,99,5]','[1,2,3,4] extra','{"numbers":[1,2,0,4],"note":42}']:
        rejection(lambda:council.parse(bad))
    run=json.loads((ROOT/'council-run.json').read_text())
    altered=copy.deepcopy(run)
    altered['branches'][7]['council']['ideas'][1][7]=109
    rejection(lambda:audit(altered,protected=True))
    for key in ('ratings','history','methods','blocked','routes','reasons','opportunity'):
        altered=copy.deepcopy(run)
        altered['branches'][-1]['council'][key]=[]
        try:audit(altered,protected=True)
        except (ValueError,TypeError,KeyError,AssertionError):pass
        else:raise AssertionError(key)
    for k in ('n','offers','start','lessons','weights'):
        packet={key:[] for key in ('start','offers','weights','policies','history','lessons')}
        packet.update(n=35,parent=0,donor=1,start=[400,0,0,0,0],weights=[30,30,20,20],offers=[[0,0,0,0]]*35,policies=[p['policy']+[0] for p in run['branches'][:7]])
        laboratory.check(packet)
        rejection(lambda:laboratory.check(dict(packet,**{k:'text'})))
    print('PASS: Python journal, schema and numeric boundaries.')
    subprocess.run([sys.executable,'-I','-B','build.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_week.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_trust.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_transfer.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_pilot.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_blueprint.py'],cwd=ROOT,check=True)
    subprocess.run([sys.executable,'-I','-B','test_journey.py'],cwd=ROOT,check=True)
    for name in ['journey-study.cjs','journey-confirm.cjs','journey-tests.cjs','blueprint-tests.cjs','gen-tests.cjs','genetics.cjs','week-tests.cjs','verify-council.cjs','test.cjs','checks.cjs','benchmark.cjs']:
        subprocess.run(['node',name],cwd=ROOT,check=True)
    trace=ROOT/'live-sample.json'
    if trace.exists():print('Verified live log:',audit(json.loads(trace.read_text()))['ledgers'],'ledgers')
    print('PASS: offline checks completed.')
