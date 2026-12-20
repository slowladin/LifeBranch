from pathlib import Path
import json,sys
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from world import build, replay, stream, LABELS, OPTIONS
result=json.loads((root/'month.json').read_text())
assert result==build(json.loads((root/'policies.json').read_text()))
for b in result['branches']:
    assert len(b['trace'])==210 and all(t[-1]>=0 for t in b['trace'])
    assert b['trace'][51][0]=='Blocked input'
    assert replay(b['policy'],list(stream())[:140])==b['trace'][:140]

page=(root/'view.html').read_text(encoding='utf-8-sig')
for slot,name in [('__STORY_JS__','story.js'),('__STORY_HTML__','story.html'),('__STORY_CSS__','story.css'),('__ATLAS__','atlas.js'),('__SKIN__','skin.css'),('__CHOICE_JS__','choice.js'),('__CHOICE_CSS__','choice.css'),('__CHOICE_HTML__','choice.html'),('__FORK_CORE__','counterfactual.js'),('__CONDITIONS_HTML__','conditions.html'),('__CONDITIONS_CSS__','conditions.css'),('__RESILIENCE__','resilience.js'),('__CONDITIONS_JS__','conditions.js'),('__RECEIPT__','receipt.js'),('__FOLLOWUP__','followup.js'),('__PANEL__','panel.js'),('__EVOLUTION__','evolution.js')]:
    page=page.replace(slot,(root/name).read_text(encoding='utf-8-sig'))
field=json.loads((root/'field.json').read_text())
from audit import audit
from audit_stress import verify
report=audit(field)
secured=json.loads((root/'council-run.json').read_text())
if not __debug__:raise RuntimeError('Assertions required')
assert secured['events']==field['events'] and len(secured['branches'])==12
assert secured['branches'][:7]==field['branches'][:7]
audit(secured,protected=True)
proof=json.loads((root/'proof.json').read_text())
assert proof['synthetic'] is True and proof['checks']==dict(readFixture='allowed',appendFixture='PermissionError',readOutside='PermissionError',writeInputs='PermissionError')
if proof['experiment']!=report or proof['stress']!=verify():
    raise ValueError('Mismatch between the experiment and the OpenShell report. Re-audit with month_probe.py --proof.')
for slot,value in [('__SECURED__',secured),('__PROOF__',proof),('__BENCH__',json.loads((root/'bench.json').read_text())),('__TUNED__',json.loads((root/'refinement.json').read_text())),('__CATALOG__',[[name,*values] for name,values in zip(LABELS,OPTIONS)]),('__DATA__',result),('__FIELD__',field)]:
    page=page.replace(slot,json.dumps(value,separators=(',',':')).replace('<',r'\u003c'))
(root/'LifeBranch.html').write_text(page,encoding='utf8')
print('Recomputed 7 baseline ledgers, 12 baseline experiment and 12 council ledgers and 15,000 stress pairs. Built LifeBranch.html.')
