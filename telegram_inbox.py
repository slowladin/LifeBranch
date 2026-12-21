"""Optional, pull-only adapter for a dedicated Telegram bot. No replies or actions."""
import http.client,json,os,re,threading,datetime

def parse_update(update,owner):
    try:
        m=update['message']
        if (m['chat']['type']!='private' or m['chat']['id']!=owner or m['from']['id']!=owner
            or m['from'].get('is_bot') or 'forward_origin' in m or 'via_bot' in m):return
        fields=m['text'].split()
        if len(fields)!=10 or fields[0]!='/offer' or fields[-1] not in ('accept','pass'):return
        date=datetime.date.fromisoformat(fields[1])
        def minutes(v):
            if not re.fullmatch(r'[0-2][0-9]:[0-5][0-9]',v):raise ValueError()
            return int(v[:2])*60+int(v[3:])
        start,end=map(minutes,fields[2:4])
        length,cash,c,s,h=map(int,fields[4:9])
        if not (0<=start<end<1440 and 1<=length<=end-start and abs(cash)<=1000000 and all(0<=v<=10 for v in (c,s,h))):return
        return [date.isoformat(),start,end,length,cash,c,s,h,fields[-1]=='accept']
    except (ValueError,TypeError,KeyError,AttributeError):return

class Inbox:
    def __init__(self):
        token=os.environ.get('LIFEBRANCH_BOT_TOKEN','')
        owner=int(os.environ.get('LIFEBRANCH_OWNER_ID','0'))
        if not re.fullmatch(r'[0-9]{5,20}:[A-Za-z0-9_-]{20,100}',token) or owner<=0:
            raise ValueError('Dedicated bot token and numeric private owner ID required')
        self.rows=[]
        self.stop=threading.Event()
        self.lock=threading.Lock()
        self.healthy=False
        self.thread=threading.Thread(target=self.poll,args=(token,owner),daemon=True)
        self.thread.start()
    def poll(self,token,owner):
        offset=0
        while not self.stop.is_set():
            obj=update=payload=row=None
            conn=http.client.HTTPSConnection('api.telegram.org',timeout=14)
            try:
                payload=json.dumps(dict(offset=offset,timeout=8,allowed_updates=['message'],limit=50))
                conn.request('POST','/bot'+token+'/getUpdates',payload,{'Content-Type':'application/json'})
                obj=json.loads(conn.getresponse().read(2097152))
                if obj['ok'] is not True:raise ValueError()
                with self.lock:
                    self.healthy=True
                    for update in obj['result']:
                        offset=max(offset,update['update_id']+1)
                        row=parse_update(update,owner)
                        if row:self.rows=(self.rows+[row])[-50:]
            except Exception:
                self.healthy=False
                self.stop.wait(15)
            finally:
                obj=update=payload=row=None
                conn.close()
    def clear(self):
        with self.lock:self.rows.clear()
    def snapshot(self):
        with self.lock:return dict(online=self.healthy,rows=list(self.rows))
    def close(self):
        self.stop.set()
        self.thread.join(timeout=16)
