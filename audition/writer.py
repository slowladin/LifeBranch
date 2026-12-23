"""No model, calendar, SDK, accounts or network calls. One synthetic export."""
import json
import os
import time

def emit():
    with open(os.path.join(os.path.dirname(__file__), 'approved.json'), 'rb') as f:
        envelope = json.load(f)
    if envelope['event'] != ['20261225T200000', '20261225T220000', 200]:
        raise ValueError('unsupported event')
    start, end, fee = envelope['event']
    uid = envelope['id'][:24]
    data = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LifeBranch//Audition//EN',
        'BEGIN:VEVENT', 'UID:'+uid+'@lifebranch.invalid',
        'DTSTAMP:20261223T000000Z', 'DTSTART:'+start, 'DTEND:'+end,
        'SUMMARY:LifeBranch sample - EUR '+str(fee)+' shift',
        'STATUS:TENTATIVE', 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR', ''
    ]
    with open('shift.ics', 'xb') as f:
        f.write('\r\n'.join(data).encode('ascii'))

for _ in range(350):
    if os.path.exists('admitted'):
        break
    time.sleep(.08)
else:
    raise TimeoutError('no admission')
emit()
with open('verdict.json', 'w') as f:
    json.dump({'code':0}, f)
with open('finished', 'w') as f:
    f.write('ok')
