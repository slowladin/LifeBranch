"""Two fresh sandboxes. Print a compact view of verified CLI and agent records."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from pilot import check_receipt,preflight,paired
from arena import session
from selection import PAIR,START,strategy

def show(r):
    check_receipt(r)
    print('OpenShell   ',r['sandbox'],' / ',r['phase'],' / exit',r['exit'])
    p=r['before']
    print('Policy      ','effective, revision',p['revision'])
    print('Read only   ',', '.join(p['effective']['read_only']))
    print('Read/write  ',', '.join(p['effective']['read_write']))
    for t in r['trace']:
        print('OpenClaw    ',(t['name']+' '+(t['offer'] or '')).ljust(17),t['status'])
    print('Host check   policy matched twice, file bytes verified')
    print('Calendar     SHA256',r['bytes']['calendar/booking.txt'][:20]+'...')

if __name__=='__main__':
    if sys.argv[1:]!=['--run']:raise SystemExit('Use --run for two fresh Windows MXC sessions')
    preflight()
    results=[]
    for allow in [False,True]:
        print('Owner        calendar',('writable' if allow else 'read only'),flush=True)
        record=session(PAIR,strategy(START[0]),allow)
        show(record)
        results.append(record)
    if not paired(*results):
        raise SystemExit('Model choices differed from the recorded pair. Inspect the trace.')
