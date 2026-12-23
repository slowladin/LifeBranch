"""A single, fixed dinner offer. Only synthetic data is accepted."""
from pathlib import Path
import sys, json, re
HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0,str(ROOT))
sys.path.insert(0,str(HERE))
from arena import canonical, digest, require, grants, probes
from personal_booking import world_data, CALENDAR, DRAFT
from gateway_runtime import verify_tools
from season_study import plans

ICS = 'calendar/dinner.ics'
ARMS = ('without','transfer')
EVENT = ['20261225T200000','20261225T220000',200]
DINNER = b'\r\n'.join([
    b'BEGIN:VCALENDAR',b'VERSION:2.0',b'PRODID:-//LifeBranch//Audition//EN',
    b'BEGIN:VEVENT',b'UID:family@lifebranch.invalid',b'DTSTAMP:20261223T000000Z',
    b'DTSTART:20261225T180000',b'DTEND:20261225T200000',b'SUMMARY:Family dinner',
    b'END:VEVENT',b'END:VCALENDAR',b''])
WRITER = dict(read_only=['runtime'],read_write=['scratch'])

def inputs():
    return {arm:req for i,arm,req in plans() if i==2 and arm in ARMS and not req['input']['reverse']}

def files(req):
    data = world_data(dict(req,blocked=False))
    del data[CALENDAR]
    data[ICS] = DINNER
    return data

def sha(s):
    return type(s) is str and bool(re.fullmatch('[a-f0-9]{64}',s))

def boundary(row, expected):
    require(re.fullmatch('lf-[a-f0-9]{10}',row['sandbox']) and row['completed'] is True,'session')
    policy = row['before']
    require(policy==row['after'] and policy['effective']==expected and sha(policy['fingerprint'])
            and policy['revision'].isdigit() and row['driver']==['command','cwd'],'policy')
    require(sha(row['runtime']) and sha(row['yaml']),'measurement')

def examine(row, arm, req):
    boundary(row,grants(False))
    require(row['arm']==arm and row['request']==digest(canonical(req)),'wrong condition')
    probes(row['checks'],False)
    initial = {k:digest(v) for k,v in files(req).items()}
    report = row['report']
    require(row['initial']==initial and row['final']==dict(initial,**{DRAFT:row['final'][DRAFT]}),'changed input')
    choice = verify_tools(report,req,row['final'])
    require(row['calendarRead']==initial[ICS] and report['trace'][0]['name']=='compare_outcomes','missing read')
    return choice

def approve(row,req,arm='transfer'):
    # A fixture owner agrees to the later shift only, for this run and trace.
    require(arm in ARMS and examine(row,arm,req)=='find_alternative' and
            req['input']['alternative']==dict(income=200,work=2,family=20),'no matching draft')
    return dict(id=digest(canonical([row,EVENT])),event=EVENT.copy())

def expected_file(approval):
    return ('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//LifeBranch//Audition//EN\r\n'
        'BEGIN:VEVENT\r\nUID:'+approval['id'][:24]+'@lifebranch.invalid\r\n'
        'DTSTAMP:20261223T000000Z\r\nDTSTART:20261225T200000\r\nDTEND:20261225T220000\r\n'
        'SUMMARY:LifeBranch sample - EUR 200 shift\r\nSTATUS:TENTATIVE\r\n'
        'TRANSP:TRANSPARENT\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n').encode('ascii')

def verify(bundle):
    reqs = inputs()
    require(bundle['model']['model']=='qwen3:1.7b' and sha(bundle['model']['digest']) and
            bundle['sdk']=='2026.12.16','runtime')
    rows = bundle['runs']
    require(len(rows)==2,'pair')
    choices = [examine(r,k,reqs[k]) for k,r in zip(ARMS,rows)]
    ids = [r['sandbox'] for r in rows]
    if choices[-1]=='find_alternative':
        approval = approve(rows[-1],reqs['transfer'])
        w = bundle['writer']
        boundary(w,WRITER)
        ids.append(w['sandbox'])
        require(w['approval']==approval and w['result']==digest(expected_file(approval)) and
                type(w['calls']) is int and w['calls']==0,'export mismatch')
    else:
        require('writer' not in bundle,'unapproved export')
    require(len(set(ids))==len(ids),'reused sandbox')
    return choices

def select(bundle,decision):
    choices=verify(bundle)
    require(decision.get('pair')==digest(canonical(bundle)) and canonical(decision.get('event'))==canonical(EVENT)
            and set(decision)=={'pair','event','sandbox'},'wrong pair or event')
    index=[row['sandbox'] for row in bundle['runs']].index(decision['sandbox'])
    require(choices[index]=='find_alternative','no proposed late shift')
    arm=ARMS[index]
    return approve(bundle['runs'][index],inputs()[arm],arm)

def verify_export(bundle,record):
    approval=select(bundle,record['decision'])
    w=record['writer']
    boundary(w,WRITER)
    content=expected_file(approval)
    require(w['approval']==approval and w['result']==digest(content)
            and w['sandbox'] not in {r['sandbox'] for r in bundle['runs']}
            and type(w['calls']) is int and w['calls']==0,'export mismatch')
    return content
