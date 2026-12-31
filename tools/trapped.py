#!/usr/bin/python3
"""Every map: does it build, can one walk off the board, and is there anywhere one can drop into and never jump out of? trapped.py [from] [to]"""
import sys,time,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page
P=Page(9930+int(sys.argv[1] if len(sys.argv)>1 else 0)//10,'q=5&test',(320,200))
JS="""(async()=>{const i=%d,t=performance.now();let f;try{G.world.setMap(i);f=G.world.land(i)}catch(e){return {bad:e.message}}const ms=performance.now()-t,n=61,w=n*4,H=new Float32Array(w*w),UP=back=>back?6.5:9.6;
for(let z=0;z<w;z++)for(let x=0;x<w;x++)H[z*w+x]=f((x+.5)/2-n,(z+.5)/2-n);const s=n*2*w+n*2+30,run=back=>{const ok=new Uint8Array(w*w),q=[s];ok[s]=1;while(q.length){const k=q.pop(),x=k%%w,z=k/w|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b,j=Z*w+X;if(X<0||Z<0||X>=w||Z>=w||ok[j]||H[j]>90)continue;if((back?H[k]-H[j]:H[j]-H[k])>UP(back))continue;ok[j]=1;q.push(j)}}return ok},A=run(0),B=run(1);let stuck=0,got=0,at='';for(let k=0;k<w*w;k++)if(A[k]){got++;if(!B[k]){stuck++;at=[(k%%w)/2-n,(k/w|0)/2-n,H[k].toFixed(1)].join()}}
return {ms:Math.round(ms),got:Math.round(got/w/w*100),stuck,at,held:G.world.held().length}})()"""
T0=time.time()
try:
    P.js('G.begin(1)');time.sleep(1);N=P.js('G.MAPS.map(m=>m.name)');a=int(sys.argv[1]) if len(sys.argv)>1 else 0;b=min(len(N),int(sys.argv[2]) if len(sys.argv)>2 else 999);bad=0;ms=[]
    ids=[int(v) for v in sys.argv[3:]] or range(a,b)
    for i in ids:
        if (i-a)%10==0:print('..',i,'%.0fs'%(time.time()-T0),flush=True)
        r=P.js(JS%i)
        if not isinstance(r,dict) or r.get('bad'):bad+=1;print('BROKEN',i,N[i],r);continue
        ms.append((r['ms'],N[i]))
        if r['stuck']>1:bad+=1;print('STUCK',i,N[i],r['stuck'],'cells, e.g.',r['at'],flush=True)
        if r['got']<16:bad+=1;print('SMALL',i,N[i],r['got'],'%')
    print(f'{b-a} maps {a}-{b}, problems {bad}, slowest to build',sorted(ms,reverse=True)[:4]);print(P.w.log[:3])
finally:P.close()
