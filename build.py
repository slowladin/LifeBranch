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
for slot,name in [('__GEN_HTML__','gen.html'),('__GEN_CSS__','gen.css'),('__BP_HTML__','blueprint.html'),('__BP_CSS__','blueprint.css'),('__BP_CORE__','blueprint.js'),('__BP_INPUT__','blueprint-input.js'),('__GEN_CORE__','genetics.js'),('__GEN_UI__','gen-ui.js'),('__BP_UI__','blueprint-ui.js'),('__TRUST_HTML__','trust.html'),('__TRUST_CSS__','trust.css'),('__TRUST_JS__','trust.js'),('__MINE_HTML__','mine.html'),('__MINE_CSS__','mine.css'),('__WEEKS_JS__','weeks.js'),('__MINE_JS__','mine.js'),('__CALENDAR_JS__','calendar.js'),('__STORY_JS__','story.js'),('__STORY_HTML__','story.html'),('__STORY_CSS__','story.css'),('__ATLAS__','atlas.js'),('__SKIN__','skin.css'),('__CHOICE_JS__','choice.js'),('__CHOICE_CSS__','choice.css'),('__CHOICE_HTML__','choice.html'),('__FORK_CORE__','counterfactual.js'),('__CONDITIONS_HTML__','conditions.html'),('__CONDITIONS_CSS__','conditions.css'),('__RESILIENCE__','resilience.js'),('__CONDITIONS_JS__','conditions.js'),('__RECEIPT__','receipt.js'),('__FOLLOWUP__','followup.js'),('__PANEL__','panel.js'),('__EVOLUTION__','evolution.js')]:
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
from trust_audit import validate as audit_trust
trust=json.loads((root/'trust-run.json').read_text(encoding='utf8'))
audit_trust(trust)
def recorded(name):return json.loads((root/name).read_text(encoding='utf8'))
import subprocess
league=json.loads(subprocess.check_output(['node',root/'adviser_league.cjs',root/'gen-league.json']))
league['log']=recorded('gen-league.json')
if 'exam' not in league:raise ValueError('Incomplete adviser league')
from gen_audit import check
check(recorded('gen-advice.json'),recorded('gen-mxc.json'))
for slot,value in [('__GEN_LEAGUE__',league),('__GEN_ADVICE__',recorded('gen-advice.json')),('__GEN_MXC__',recorded('gen-mxc.json')),('__GEN_RESULTS__',recorded('gen-results.json')),('__TRUST_RUN__',trust),('__SECURED__',secured),('__PROOF__',proof),('__BENCH__',json.loads((root/'bench.json').read_text())),('__TUNED__',json.loads((root/'refinement.json').read_text())),('__CATALOG__',[[name,*values] for name,values in zip(LABELS,OPTIONS)]),('__DATA__',result),('__FIELD__',field)]:
    page=page.replace(slot,json.dumps(value,separators=(',',':')).replace('<',r'\u003c'))
(root/'LifeBranch.html').write_text(page,encoding='utf8')
# GitHub Pages publishes only docs/. Keep the original file usable offline.
public=root/'docs'
public.mkdir(exist_ok=True)
if "const accessKey=''" not in page or "connect-src" in page:
    raise ValueError('Expected the standalone build without a local service.')
sharing="""<title>LifeBranch — One life. Many paths.</title>
<meta name="description" content="Controlled Evolution for AI agents. Explore family time, income limits and calendar permissions with OpenClaw and NVIDIA OpenShell.">
<meta property="og:title" content="LifeBranch — One life. Many paths.">
<meta property="og:description" content="Follow seven versions of Alex through the same month. Revisit any fork and see what changes.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://slowladin.github.io/LifeBranch/home.png">
<meta property="og:image:alt" content="Alex's timeline branching into eight distinct paths on day 15">
<meta name="twitter:card" content="summary_large_image">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 36'%3E%3Crect width='34' height='36' rx='8' fill='%230071e3'/%3E%3Cpath d='M17 29V19C17 14 26 14 26 7M17 24C17 18 8 18 8 10' fill='none' stroke='white' stroke-linecap='round' stroke-width='4'/%3E%3C/svg%3E">"""
footer="""<footer style="width:min(1060px,91%);margin:24px auto;text-align:center;font-size:14px">
<a style="color:var(--blue)" href="lineage.html">Explore five OpenClaw generations</a> ·
<a style="color:var(--blue)" href="https://github.com/slowladin/LifeBranch">Source on GitHub</a>
 &nbsp;·&nbsp; <a style="color:var(--blue)" href="https://github.com/slowladin/LifeBranch/archive/refs/heads/main.zip">Download ZIP</a>
</footer>"""
site=page.replace('<title>LifeBranch · Alex</title>',sharing,1).replace('href="docs/controlled.html"','href="controlled.html"')
site=site.replace("default-src 'none';","default-src 'none'; img-src data:;",1)
site=site.replace('<script>',footer+'\n<script>',1)
film='<a href="inside.html#film" style="color:var(--blue)">Watch the demo</a> · <a href="inside.html" style="color:var(--blue)">OpenClaw inside OpenShell</a>'
site=site.replace('Each different decision creates a new path.</p>','Each different decision creates a new path. '+film+'</p>',1)
site=site.replace('watch the consequences unfold.</p>','watch the consequences unfold. <a style="color:var(--blue)" href="openshell.html">See the separate 24-invitation test</a></p>',1)
if film not in site or 'href="openshell.html"' not in site:raise ValueError('Missing film links')
invitations=root/'experiments'/'invitations'
subprocess.run([sys.executable,'-I','-B',invitations/'check.py'],check=True)
logs=json.loads((invitations/'records.json').read_text(encoding='utf8'))
template=(root/'openshell.html').read_text(encoding='utf8')
if template.count('__INVITATIONS__')!=1:raise ValueError('Invalid report template')
report=template.replace('__INVITATIONS__',json.dumps(logs,separators=(',',':')).replace('<',r'\u003c'))
import transfer
linked=json.loads((root/'transfer.json').read_text(encoding='utf8'))
transfer.verify(linked)
if template.count('__TRANSFER__')!=1 or linked['inference']['choice']!='draft':
    raise ValueError('Transfer recording does not match the report')
report=report.replace('__TRANSFER__',json.dumps(linked,separators=(',',':')).replace('<',r'\u003c'))
(public/'openshell.html').write_text(report,encoding='utf8')
from pilot import replay
pilot=replay(recorded('pilot.json'))
pilot_template=(root/'inside.html').read_text(encoding='utf8')
if pilot_template.count('__PILOT__')!=1:raise ValueError('Missing pilot slot')
(public/'inside.html').write_text(pilot_template.replace('__PILOT__',json.dumps(pilot,separators=(',',':')).replace('<',r'\u003c')),encoding='utf8')
from journey_live import replay as weekly_replay
weekly=weekly_replay(recorded('journey-live.json'))
from journey_advice import check as verify_contexts
verify_contexts(recorded('journey-advice.json'))
contexts=json.loads(subprocess.check_output(['node',root/'journey-context.cjs']))
viewer=(root/'controlled.html').read_text(encoding='utf8')
for slot,body in [('__ENGINE__',(root/'journey.js').read_text(encoding='utf8')),
                  ('__CONTROLS__',(root/'controlled.js').read_text(encoding='utf8'))]:
    if viewer.count(slot)!=1:raise ValueError(slot)
    viewer=viewer.replace(slot,body)
for slot,data in [('__STUDY__',recorded('journey-results.json')),('__CONFIRM__',recorded('journey-confirm.json')),('__WEEKS__',weekly),('__ADVICE__',contexts)]:
    if viewer.count(slot)!=1:raise ValueError(slot)
    viewer=viewer.replace(slot,json.dumps(data,separators=(',',':'),ensure_ascii=True).replace('<',r'\u003c'))
(public/'controlled.html').write_text(viewer,encoding='utf8')
if sharing not in site or footer not in site:
    raise ValueError('Missing metadata or source link in Pages build')
from pages_view import landing
import subprocess
subprocess.run([sys.executable,'-I','-B',str(public.parent/'audition'/'render.py'),'--build'],check=True)
(public/'simulator.html').write_bytes(site.encode())
(public/'index.html').write_bytes(landing((public/'lineage.html').read_text(encoding='utf8')).encode())
print('Recomputed 7 baseline ledgers, 12 baseline experiment and 12 council ledgers and 15,000 stress pairs. Built LifeBranch.html.')
