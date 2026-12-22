"""Ephemeral loopback UI. No generic file serving, commands or text prompts."""
import datetime, tempfile, json, secrets, sys, threading, time, webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from laboratory import check
from council import review
from blueprint_ai import check_plan,suggest
from weekgate import advise,check_week
from actors import temporary_sessions
class LocalServer(ThreadingHTTPServer):
    daemon_threads=False
    def __init__(self,*args):
        self.slots=threading.BoundedSemaphore(8)
        super().__init__(*args)
        self.sessions=temporary_sessions()
    def process_request(self,request,address):
        if not self.slots.acquire(False):
            self.shutdown_request(request)
            return
        request.settimeout(8)
        try:super().process_request(request,address)
        except BaseException:
            self.slots.release()
            raise
    def process_request_thread(self,*args):
        try:super().process_request_thread(*args)
        finally:self.slots.release()
    def service_actions(self):
        with self.job_lock:self.expire()
    def expire(self):
        for run,record in list(self.jobs.items()):
            if time.monotonic()-record[0]>3600:del self.jobs[run]
    def server_close(self):
        super().server_close()
        if getattr(self,'worker',None):self.worker.join()
        if getattr(self,'inbox',None):self.inbox.close()
        if hasattr(self,'sessions'):self.sessions.cleanup()

import re

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,status,content=b'',mime='application/json'):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Length',str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self):
        if self.path!='/' or self.headers.get('Host')!=self.server.host:
            return self.reply(404)
        self.reply(200,self.server.page,'text/html; charset=utf-8')

    def reject_post(self,status):
        # Windows can reset a connection with an unread request, hiding the error.
        self.close_connection=True
        self.reply(status)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if 0<size<=4096:
                self.connection.settimeout(0.25)
                self.rfile.read1(size)
        except (ValueError,OSError):
            pass
    def do_POST(self):
        if (self.path not in ('/blueprint','/proposal','/week-review','/week-status','/inbox') or self.headers.get('Host')!=self.server.host
            or self.headers.get('Origin')!='http://'+self.server.host
            or self.headers.get('X-LifeBranch')!=self.server.key
            or self.headers.get('Content-Type')!='application/json'):
            return self.reject_post(403)
        try:
            self.connection.settimeout(4)
            size=int(self.headers.get('Content-Length','0'))
            if not 1<=size<=4096: return self.reply(400)
            run=self.headers.get('X-Run','')
            if not re.fullmatch('[a-f0-9]{16}',run):return self.reject_post(400)
            raw=json.loads(self.rfile.read(size))
            if self.path=='/week-status':
                if raw!={}:return self.reply(400)
                with self.server.job_lock:
                    self.server.expire()
                    entry=self.server.jobs.get(run)
                if entry is None:return self.reply(404)
                return self.reply(entry[1],entry[2])
            if self.path=='/inbox':
                if not self.server.inbox:return self.reply(404)
                if not secrets.compare_digest(self.headers.get('X-Inbox',''),self.server.inbox_key):return self.reply(403)
                if raw=={'clear':True}:
                    self.server.inbox.clear()
                    return self.reply(200,b'{}')
                if type(raw)!=dict or set(raw)!={'start'}:return self.reply(400)
                start=datetime.date.fromisoformat(raw['start'])
                out=self.server.inbox.snapshot()
                out['rows']=[r for r in out['rows'] if 0<=(datetime.date.fromisoformat(r[0])-start).days<7]
                return self.reply(200,json.dumps(out).encode())
            payload=check_plan(raw) if self.path=='/blueprint' else check_week(raw) if self.path=='/week-review' else check(raw)
        except (ValueError,TypeError,OSError,RecursionError): return self.reply(400)
        if not self.server.gate.acquire(False): return self.reply(429)
        if time.monotonic()<self.server.next:
            self.server.gate.release()
            return self.reply(429)
        self.server.next=time.monotonic()+2
        if self.path=='/week-review':
            with self.server.job_lock:
                self.server.expire()
                if run in self.server.jobs or len(self.server.jobs)>=32:
                    self.server.gate.release()
                    return self.reply(409)
                self.server.jobs[run]=(time.monotonic(),202,b'{}')
            def task():
                try:
                    # The gate serializes all local model calls, including Alex.
                    import actors,coach
                    with tempfile.TemporaryDirectory(dir=self.server.sessions.name,ignore_cleanup_errors=True) as scratch:
                        prior=actors.SESSION_ROOT,coach.HOME
                        actors.SESSION_ROOT=coach.HOME=Path(scratch)
                        try:result=advise(payload,run)
                        finally:actors.SESSION_ROOT,coach.HOME=prior
                    status,data=200,json.dumps(result).encode()
                except Exception as exc:
                    print('Week review stopped:',type(exc).__name__,flush=True)
                    status,data=503,b'{}'
                finally:
                    with self.server.job_lock:
                        self.server.jobs[run]=(time.monotonic(),status,data)
                    self.server.gate.release()
            worker=threading.Thread(target=task,daemon=False)
            self.server.worker=worker
            worker.start()
            return self.reply(202,b'{}')
        try:
            try: result=suggest(payload,self.server.sessions.name) if self.path=='/blueprint' else review(payload,run)
            except Exception as exc:
                print('Model request stopped:',type(exc).__name__,flush=True)
                return self.reply(503)
            self.reply(200,json.dumps(result).encode())
        finally: self.server.gate.release()

def create():
    srv=LocalServer(('127.0.0.1',0),Handler)
    srv.jobs={}
    srv.inbox=None
    srv.inbox_key=secrets.token_hex(24)
    srv.job_lock=threading.Lock()
    srv.gate=threading.Lock()
    srv.next=0
    srv.host='127.0.0.1:'+str(srv.server_port)
    srv.key=secrets.token_hex(24)
    srv.page=(root/'LifeBranch.html').read_bytes().replace(b"default-src 'none';",b"default-src 'none'; connect-src 'self';").replace(b"const accessKey=''",b"const accessKey='"+srv.key.encode()+b"'")
    return srv

if __name__=='__main__':
    with create() as srv:
        if '--telegram' in sys.argv:
            from telegram_inbox import Inbox
            srv.inbox=Inbox()
            srv.page=srv.page.replace(b'const telegramEnabled=false',b'const telegramEnabled=true')
        url='http://'+srv.host+'/'
        if srv.inbox:url+='#mine-'+srv.inbox_key
        print(url,flush=True)
        if '--no-browser' not in sys.argv: webbrowser.open(url)
        print('Local OpenClaw simulation. Press Ctrl+C to stop.',flush=True)
        try: srv.serve_forever()
        except KeyboardInterrupt: pass
