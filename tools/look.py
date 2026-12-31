#!/usr/bin/python3 -I
"""Open the game in a windowless Chrome, run steps and save pictures. Used for testing only.
look.py <port> <query> <step>...   step: wait:SECONDS | js:CODE | shot:FILE | size:WxH"""
import sys,os,json,time,base64,socket,struct,subprocess,tempfile,shutil,urllib.request,threading,functools,http.server
class WS:
    def __init__(s,url):
        h,p=url[5:].split('/',1);a,b=h.split(':');s.s=socket.create_connection((a,int(b)));s.s.settimeout(60);s.s.sendall(f"GET /{p} HTTP/1.1\r\nHost: {h}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode());s.b=b''
        while b'\r\n\r\n' not in s.b:s.b+=s.s.recv(4096)
        s.b=s.b.split(b'\r\n\r\n',1)[1];s.n=0;s.log=[]
    def rd(s,n):
        while len(s.b)<n:
            d=s.s.recv(1<<16)
            if not d:raise EOFError
            s.b+=d
        r=s.b[:n];s.b=s.b[n:];return r
    def msg(s):
        o=b''
        while 1:
            a,b=s.rd(2);n=b&127
            if n==126:n=struct.unpack('>H',s.rd(2))[0]
            elif n==127:n=struct.unpack('>Q',s.rd(8))[0]
            o+=s.rd(n)
            if a&128:return json.loads(o)
    def call(s,m,**p):
        s.n+=1;d=json.dumps({'id':s.n,'method':m,'params':p}).encode();k=os.urandom(4);h=b'\x81'+(bytes([128|len(d)]) if len(d)<126 else b'\xfe'+struct.pack('>H',len(d)) if len(d)<65536 else b'\xff'+struct.pack('>Q',len(d)));s.s.sendall(h+k+bytes(c^k[i&3] for i,c in enumerate(d)))
        while 1:
            r=s.msg()
            if r.get('method')=='Runtime.exceptionThrown':e=r['params']['exceptionDetails'];s.log.append('ERROR '+e.get('exception',{}).get('description',e['text'])[:900]+f" @{e.get('lineNumber')}:{e.get('columnNumber')}")
            elif r.get('method')=='Runtime.consoleAPICalled' and r['params']['type'] in('error','warning','log'):s.log.append(r['params']['type']+' '+' '.join(str(a.get('value',a.get('description','')))[:1500] for a in r['params']['args']))
            elif r.get('method')=='Log.entryAdded' and r['params']['entry']['level']=='error':s.log.append('net '+r['params']['entry']['text']+' '+r['params']['entry'].get('url','')[:120])
            if r.get('id')==s.n:
                if 'error' in r:raise RuntimeError(r['error'])
                return r['result']
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
class Page:
    def __init__(s,port,query,size=(1280,720),file=None,before=None):
        s.dir=tempfile.mkdtemp(prefix='bg-look-');s.p=subprocess.Popen(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--headless=new',f'--remote-debugging-port={port}',f'--user-data-dir={s.dir}','--no-first-run','--mute-audio','--hide-scrollbars','--use-angle=metal','--disable-background-timer-throttling','--autoplay-policy=no-user-gesture-required','--remote-allow-origins=*',f'--window-size={size[0]},{size[1]}','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for i in range(120):
            try:l=json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json'));u=[x for x in l if x['type']=='page'][0]['webSocketDebuggerUrl'];break
            except Exception:time.sleep(.25)
        import atexit;atexit.register(lambda:s.p.poll() is None and s.p.kill());s.w=WS(u);[s.w.call(m) for m in('Runtime.enable','Page.enable','Log.enable')];s.w.call('Emulation.setDeviceMetricsOverride',width=size[0],height=size[1],deviceScaleFactor=1,mobile=False)
        if before:before()
        if not file:
            web=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'web');s.h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=web));threading.Thread(target=s.h.serve_forever,daemon=True).start();file=f'http://127.0.0.1:{s.h.server_port}/index.html'
        s.w.call('Page.navigate',url=file+'?'+query);t=time.time()
        while time.time()-t<60:
            if s.js('!!window.G')==True or any('SyntaxError' in q for q in s.w.log):break
            time.sleep(.3)
        else:s.w.log.append('ERROR never started')
        s.load=time.time()-t
    def js(s,c):
        r=s.w.call('Runtime.evaluate',expression=c,returnByValue=True,awaitPromise=True)
        if 'exceptionDetails' in r:return 'JS ERROR '+r['exceptionDetails'].get('exception',{}).get('description','')[:400]
        return r['result'].get('value')
    def shot(s,f):open(f,'wb').write(base64.b64decode(s.w.call('Page.captureScreenshot',format='jpeg',quality=88)['data']))
    def close(s):
        s.p.terminate();s.p.wait(10);shutil.rmtree(s.dir,ignore_errors=True)
if __name__=='__main__':
    P=Page(int(sys.argv[1]),sys.argv[2])
    try:
        print('loaded in %.1fs'%P.load)
        for a in sys.argv[3:]:
            k,v=a.split(':',1)
            if k=='wait':time.sleep(float(v));P.js('1')
            elif k=='js':print('>',P.js(v))
            elif k=='shot':P.shot(v)
        P.js('1')
    finally:
        print('\n'.join(dict.fromkeys(P.w.log)));P.close()
