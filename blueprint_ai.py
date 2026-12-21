"""Only structured numeric summaries reach the optional local model."""
import tempfile
from pathlib import Path
import coach

names=['income','family','work','exercise','learning','leisure','sleep']

def check_plan(packet):
    if type(packet)!=dict or set(packet)!={'priority','ranges','mentions'}:raise ValueError()
    priority,ranges,mentions=packet['priority'],packet['ranges'],packet['mentions']
    if type(priority)!=int or priority not in range(7):raise ValueError()
    if type(mentions)!=list or len(mentions)!=7 or any(type(n)!=int or n not in (0,1) for n in mentions) or not any(mentions):raise ValueError()
    if type(ranges)!=list or len(ranges)!=7:raise ValueError()
    for i,b in enumerate(ranges):
        if type(b)!=list or len(b)!=3:raise ValueError()
        coach.vector(b,[(-1,1000000 if i==0 else 24 if i==6 else 168)]*3)
        ns=[n for n in b if n>=0]
        if bool(mentions[i])!=bool(ns or priority==i):raise ValueError()
        if sorted(ns)!=ns:raise ValueError()
    return packet

def suggest(packet,parent):
    check_plan(packet)
    allowed=[k for k,m in zip(names,packet['mentions']) if m]
    ranges=' '.join(k+' '+str(b) for k,b in zip(names,packet['ranges']) if max(b)>=0)
    prompt=('A fictional calendar. Choose the main aspiration from the mentioned goals. '
            'The first preference is '+names[packet['priority']]+'. Minimum, target and maximum (-1 means unset): '+ranges+
            '. Income is monthly EUR. Time is weekly except nightly sleep. Pick exactly one word: '+', '.join(allowed)+'. Reply with exactly one word.')
    previous=coach.HOME
    with tempfile.TemporaryDirectory(dir=parent,ignore_cleanup_errors=True) as scratch:
        try:
            coach.HOME=Path(scratch)
            answer=coach._local(prompt).strip().lower().strip(' ."')
        finally:coach.HOME=previous
    if answer not in allowed:raise ValueError('Unrecognized priority')
    return {'priority':names.index(answer)}
