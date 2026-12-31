#!/usr/bin/python3
"""A contact sheet of maps: from the chess view and from the ground, with their numbers. sheet.py OUT.jpg A 0-23   (set and range, or: name "Old Forest" ...)
Two at a time at most, so the Mac is not swamped."""
import sys,time,os,json,base64,fcntl,random;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
out=sys.argv[1];slot=None;t0=time.time()
while not slot:
    for i in range(2):
        f=open(f'/tmp/bg-sheet-{i}.lock','w')
        try:fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB);slot=f;break
        except OSError:f.close()
    else:time.sleep(1)
from look import Page
import tempfile,shutil,threading,http.server,functools
from look import Quiet
web=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'web');url=None;tmp=None
if len(sys.argv[2])==1: # leave the other sets out, so half-written files there do not matter
    tmp=tempfile.mkdtemp(prefix='bg-sheet-');shutil.copytree(web,tmp+'/w')
    for q in 'ABCD':
        if q!=sys.argv[2]:open(f'{tmp}/w/js/set{q}.js','w').write(f'export const {q} = [];')
    hs=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=tmp+'/w'));threading.Thread(target=hs.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{hs.server_port}/index.html'
W,T=460,288;P=Page(10000+os.getpid()%20000,'q=3&test',(W,T),url)
try:
    if P.js('!!window.G') is not True:print('GAME DID NOT START');print('\n'.join(dict.fromkeys(P.w.log))[:3000]);sys.exit(1)
    P.js('G.begin(1)');time.sleep(1.2)
    P.js("""(()=>{const p=G.post,old=p.render.bind(p);p.render=(s,c,...a)=>{if(window.EYE){c.fov=78;c.position.set(...EYE[0]);c.lookAt(...EYE[1]);c.updateProjectionMatrix();c.updateMatrixWorld()}else if(c.fov>70){c.fov=46;c.updateProjectionMatrix()}old(s,c,...a)}})()""")
    all_=P.js('G.MAPS.map(m=>m.name)');import collections;d=[n for n,c in collections.Counter(all_).items() if c>1];print('maps',len(all_),'SAME NAME: '+str(d) if d else '')
    if sys.argv[2]=='name':ids=[all_.index(n) for n in sys.argv[3:]]
    else:
        n0=P.js("(async()=>{const m=await import('bg/set%s');return G.MAPS.indexOf(m.%s[0])})()"%(sys.argv[2],sys.argv[2]));a,b=map(int,sys.argv[3].split('-'));cnt=P.js("(async()=>(await import('bg/set%s')).%s.length)()"%(sys.argv[2],sys.argv[2]));ids=[n0+i for i in range(a,min(b,cnt-1)+1)]
    cells=[]
    for i in ids:
        r=P.js("""(async()=>{const i=%d,t=performance.now();try{G.world.setMap(i)}catch(e){return 'BROKEN '+e.message+' '+(e.stack||'').split('\\n').slice(1,3).join(' ')}const ms=performance.now()-t;let tri=0,ob=0;G.scene.traverseVisible(o=>{if(o.isMesh){ob++;const g=o.geometry;tri+=(g.index?g.index.count:g.attributes.position.count)/3}});const f=G.world.land(i),n=62,ok=new Uint8Array(n*2*n*2),q=[],at=(x,z)=>(z+n)*n*2+x+n;let free=0,tot=0;for(let x=-n;x<n;x++)for(let z=-n;z<n;z++){const r=Math.max(Math.abs(x),Math.abs(z));if(r>20&&r<56){tot++;if(f(x,z)<90)free++}}q.push([18,0]);ok[at(18,0)]=1;let got=0,far=0;while(q.length){const[x,z]=q.pop(),y=f(x,z);const r=Math.max(Math.abs(x),Math.abs(z));if(r>20&&r<56)got++;far=Math.max(far,r);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b;if(Math.abs(X)>=n||Math.abs(Z)>=n||ok[at(X,Z)])continue;const Y=f(X,Z);if(Y>90||Y-y>5)continue;ok[at(X,Z)]=1;q.push([X,Z])}}return `${Math.round(ms)} ms, ${Math.round(tri/1000)}k triangles, ${ob} things, walkable ${Math.round(got/tot*100)}%%, out to ${far}`})()"""%i)
        print(i,all_[i],'|',r,flush=True);pics=[]
        for eye in('null','[[18,9,18],[-36,2,-32]]','[[-17,3.4,19],[16,6,62]]'):
            P.js('window.EYE='+eye);P.js("new Promise(r=>{let n=9;const f=()=>n--?requestAnimationFrame(f):r(1);f()})");pics.append(base64.b64encode(base64.b64decode(P.w.call('Page.captureScreenshot',format='jpeg',quality=80)['data'])).decode())
        cells.append((all_[i],pics))
    P.js('window.EYE=null');errs='\n'.join(dict.fromkeys(P.w.log))[:2500]
    P.w.call('Page.navigate',url='about:blank');time.sleep(.7);cols=2 if len(cells)<=0 else 2;w=290;rows=-(-len(cells)//cols);P.w.call('Emulation.setDeviceMetricsOverride',width=cols*(w*3+8),height=rows*int(w*T/W+18),deviceScaleFactor=1,mobile=False)
    P.js('document.body.style.cssText="margin:0;background:#111;color:#fff;font:13px Arial";document.body.innerHTML=%s'%json.dumps(''.join(f'<div style="float:left;width:{w*3+8}px;height:{int(w*T/W)+18}px"><div style="height:17px;overflow:hidden">{n}</div>'+''.join(f'<img style="width:{w}px" src="data:image/jpeg;base64,{p}">' for p in ps)+'</div>' for n,ps in cells)));time.sleep(.8);P.shot(out);print(errs or 'no errors','| %.0fs'%(time.time()-t0))
finally:
    P.close();tmp and shutil.rmtree(tmp,ignore_errors=True)
