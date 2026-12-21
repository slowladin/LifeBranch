"""Offline negative checks for the recorded execution path."""
from pathlib import Path
import copy,json,sys
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parent))
import transfer

def main():
    actual=json.loads((transfer.ROOT/'transfer.json').read_text(encoding='utf8'))
    transfer.verify(actual)
    for raw in ['work','family','draft stop','draft\nwork','', 'draft.']:
        assert transfer.decode(raw)=='invalid'
    assert transfer.decode('stop')=='stop'
    changes=[
        ('plan','plans',2,'g',0,1),
        ('receipts',2,'mask',3),
        ('receipts',2,'worker','error','Other'),
        ('receipts',2,'worker','after',[]),
        ('receipts',3,'cli',1,'Phase: Failed'),
        ('receipts',3,'worker','sandbox',actual['receipts'][2]['worker']['sandbox']),
        ('receipts',4,'worker','week','cash',460),
        ('receipts',5,'worker','status','denied'),
        ('inference','raw','work'),
        ('inference','prompt','replaced')
    ]
    with patch.object(transfer,'plan',return_value=actual['plan']):
        for change in changes:
            broken=copy.deepcopy(actual)
            node=broken
            for key in change[:-2]:node=node[key]
            node[change[-2]]=change[-1]
            try:transfer.verify(broken)
            except ValueError:continue
            raise AssertionError(change)
    print('PASS: rejected ten altered transfer records and six invalid model replies')
if __name__=='__main__':main()
