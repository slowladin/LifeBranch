"""Ephemeral loopback UI. No generic file serving, commands or text prompts."""
import json, secrets, sys, threading, time, webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from laboratory import check
from council import review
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
    def server_close(self):
        super().server_close()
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

    def do_POST(self):
        if (self.path!='/proposal' or self.headers.get('Host')!=self.server.host
            or self.headers.get('Origin')!='http://'+self.server.host
            or self.headers.get('X-LifeBranch')!=self.server.key
            or self.headers.get('Content-Type')!='application/json'):
            return self.reply(403)
        try:
            self.connection.settimeout(4)
            size=int(self.headers.get('Content-Length','0'))
            if not 1<=size<=4096: return self.reply(400)
            run=self.headers.get('X-Run','')
            if not re.fullmatch('[a-f0-9]{16}',run):return self.reply(400)
            payload=check(json.loads(self.rfile.read(size)))
        except (ValueError,TypeError,OSError,RecursionError): return self.reply(400)
        if not self.server.gate.acquire(False): return self.reply(429)
        try:
            if time.monotonic()<self.server.next: return self.reply(429)
            self.server.next=time.monotonic()+2
            try: result=review(payload,run)
            except Exception as exc:
                print('Review stopped:',type(exc).__name__,flush=True)
                return self.reply(503)
            self.reply(200,json.dumps(result).encode())
        finally: self.server.gate.release()

def create():
    srv=LocalServer(('127.0.0.1',0),Handler)
    srv.gate=threading.Lock()
    srv.next=0
    srv.host='127.0.0.1:'+str(srv.server_port)
    srv.key=secrets.token_hex(24)
    srv.page=(root/'LifeBranch.html').read_bytes().replace(b"default-src 'none';",b"default-src 'none'; connect-src 'self';").replace(b"const accessKey=''",b"const accessKey='"+srv.key.encode()+b"'")
    return srv

if __name__=='__main__':
    with create() as srv:
        url='http://'+srv.host+'/'
        print(url,flush=True)
        if '--no-browser' not in sys.argv: webbrowser.open(url)
        print('Local OpenClaw simulation. Press Ctrl+C to stop.',flush=True)
        try: srv.serve_forever()
        except KeyboardInterrupt: pass
