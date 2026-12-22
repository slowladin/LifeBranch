"""An isolated synthetic transfer offer. No account or real booking is reachable."""
import secrets,time
from copy import deepcopy
from arena import digest,canonical,require
from lineage import verify
from personal_booking import verify_saved,CALENDAR

def recorded():
    import json
    from pathlib import Path
    raw=Path(__file__).with_name('season-draft.json').read_bytes()
    require(digest(raw)=='e634898e9e9d8d0058bd7a2ccc39c4d699e7c1240b2abca553f27cfc289bd40e','Draft changed.')
    return json.loads(raw)

def request():
    from lineage_engine import request as make,goals,validate
    from lineage_catalog import lookup
    g=deepcopy(lookup('G5-4'))
    g['memory'].append(dict(when='uncertain',prefer='inspect_access'))
    return make(validate(g),dict(income=0,work=0,family=20),
                ('Uncertain weekday job',240,2,2,True),goals(5))

def proposal(receipt):
    p=request()
    choice=verify(receipt,p)
    require(choice in ('save_draft','find_alternative'),'The child did not propose a slot.')
    start=1200 if choice=='find_alternative' else 1080
    slot=dict(date='2026-12-25',start=start,end=start+120)
    value=p['input']['alternative' if start==1200 else 'after']
    identity=digest(canonical([receipt['sandbox'],p,choice,value,slot]))
    return dict(id=identity,slot=slot,choice=choice,value=value)

def commit_payload(offer):
    return dict(slot=deepcopy(offer['slot']),blocked=False,input={'proposalId':offer['id']})

def audit(draft,offer,executor):
    require(proposal(draft)==offer and draft['sandbox']!=executor['sandbox'],'Incorrect proposal or reused session.')
    verify_saved(executor,commit_payload(offer),True)
    require(draft['bytes'][CALENDAR]==executor['initial'][CALENDAR]==digest(canonical({'busy':False})),
            'Initial calendar changed.')
    require(executor['bytes'][CALENDAR]==digest(canonical(offer['slot'])),'Wrong slot.')
    return dict(proposal=offer,draft=draft,executor=executor)

class Approval:
    """A ticket is scoped to one temporary App, decision, journal revision and deadline."""
    def __init__(self):
        self.pending=None
    def issue(self,receipt,rev):
        self.pending=None
        action=verify(receipt,request())
        if action not in ('save_draft','find_alternative'):return dict(action=action,draft=receipt)
        offer=proposal(receipt)
        token=secrets.token_hex(24)
        self.pending=(token,rev,time.monotonic()+300,deepcopy(receipt),deepcopy(offer))
        return dict(ticket=token,proposal=offer,draft=receipt)
    def consume(self,data,rev):
        require(self.pending is not None,'No pending proposal.')
        key,source,expires,receipt,offer=self.pending
        self.pending=None
        require(source==rev and time.monotonic()<expires and type(data)==dict and
            set(data)=={'ticket','proposal'} and type(data['ticket'])==str and
            data['ticket']==key and canonical(data['proposal'])==canonical(offer) and
            proposal(receipt)==offer,'This approval expired or changed.')
        return receipt,offer
