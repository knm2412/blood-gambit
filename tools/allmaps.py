#!/usr/bin/python3
"""True drawing cost of every map from inside a fight, slowest first (1440x900 Retina window). allmaps.py [quality] [from] [to]"""
import sys,time,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page
q=sys.argv[1] if len(sys.argv)>1 else '1'
P=Page(9470,f'q={q}&test',(1440,900));P.w.call('Emulation.setDeviceMetricsOverride',width=1440,height=900,deviceScaleFactor=2,mobile=False)
# Draw several pictures back to back and wait for the graphics chip, so the screen's 60 a second cannot hide the cost.
SET="""(()=>{const p=G.post,old=p.render.bind(p);p.render=(...a)=>{window.LA=a;old(...a)};
const g=G.renderer.getContext(),b=new Uint8Array(4),done=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b),raf=()=>new Promise(r=>requestAnimationFrame(r));
window.COST=async i=>{const t=performance.now();G.world.setMap(i);G.duel.f.forEach(f=>f.hp=9999);await raf();await raf();await raf();done();const load=performance.now()-t;const r=[];
for(let k=0;k<3;k++){const a=performance.now();for(let j=0;j<4;j++){G.renderer.shadowMap.needsUpdate=j%2==0;old(...LA)}done();r.push((performance.now()-a)/4);await raf()}
return [G.world.map.name,+r.sort((a,b)=>a-b)[1].toFixed(1),Math.round(load),G.world.now===i]}})()"""
try:
    P.js('G.begin(1)');time.sleep(1.5);P.js(SET);P.js('(()=>{const m={f:12,t:52,c:52,p:0};G.play(m)})()')
    for _ in range(50):
        if P.js('!!G.duel&&G.duel.t>-1'):break
        time.sleep(.2)
    R=[];end=time.time()+100
    L=P.js('G.MAPS.length');mix=sys.argv[2:3]==['mix'];o=int(sys.argv[3]) if mix and len(sys.argv)>3 else 0 # mix: old and new places in turn, so a busy Mac is as unfair to both
    ids=[v for k in range(45) for v in((1+(k*2+o)%99),100+(k*9+o)%(L-100))] if mix else range(int(sys.argv[2]) if len(sys.argv)>2 else 1,min(L,int(sys.argv[3]) if len(sys.argv)>3 else 9999))
    for i in ids:
        if not P.js('!!G.duel'):print('fight ended at',i);break
        r=P.js(f'COST({i})');isinstance(r,list) and r.append(i);R.append(r) if isinstance(r,list) else print(i,r)
        if time.time()>end:print('out of time at',i);break
    R.sort(key=lambda r:-r[1]);v=[r[1] for r in R]
    print(len(R),'maps; middle',v[len(v)//2],'ms; slowest:');[print('  ',*r) for r in R[:12]];print('over 16.7 ms:',sum(x>16.7 for x in v),'; map not shown:',[r[0] for r in R if not r[3]])
    if mix:
        for n,q in(('first 100',[r for r in R if r[4]<100]),('new 400',[r for r in R if r[4]>99])):v=sorted(r[1] for r in q);w=sorted(r[2] for r in q);print(n,len(v),'maps, drawing middle',v[len(v)//2],'worst',v[-1],'| first look middle',w[len(w)//2],'worst',w[-1])
    print('slowest first look (ms):',sorted(((r[2],r[0]) for r in R),reverse=True)[:5])
finally:
    P.js('1');print('\n'.join(dict.fromkeys(P.w.log))[:1500]);P.close()
