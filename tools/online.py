#!/usr/bin/python3
"""Two windowless browsers play each other over the real internet link. online.py [relay]"""
import sys,time,json,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page
relay='&relay' if 'relay' in sys.argv else '';port=9420+(10 if relay else 0);skip=int(sys.argv[2]) if len(sys.argv)>2 else 0
a=Page(port,'q=5&test'+relay,(480,270));b=Page(port+1,'q=5&test'+relay,(480,270));ok=True
def both(c):return a.js(c),b.js(c)
def until(c,t,want=(True,True)):
    e=time.time()+t
    while time.time()<e:
        r=both(c)
        if r==want:return True
        time.sleep(.2)
    print('  timed out:',c[:80],r);return False
try:
    code=a.js(f"(()=>{{const c=G.newCode({skip});G.connect(c,true);return c}})()");time.sleep(1);t=time.time();b.js(f"G.connect('{code}',false)")
    ok&=until("G.mode==='chess'",25);print('joined in %.1fs'%(time.time()-t),'colours',both('G.me'))
    if not relay:time.sleep(3);print('direct line',both('G.link.direct'))
    BOT="(()=>{if(window.bot)return;window.bot=setInterval(()=>{const d=G.duel;if(!d||d.over)return;if(!window.B||window.BD!==d){window.B=new G.Brain(2);window.BD=d;B.I.yaw=d.f[G.my].yaw}const I=B.think(d,G.my,.03);G.look(I.yaw,I.pitch);const k=G.inp.k;k.u=I.mz>.3;k.d=I.mz<-.3;k.l=I.mx<-.3;k.r=I.mx>.3;k.b=I.block;for(const n of['light','heavy','q','e','dash','jump'])if(I[n])G.inp.I[n]=true},30)})()"
    both(BOT);fights=0;end=time.time()+(75)
    while time.time()<end and fights<3 and not a.js('!!G.over'):
        w=a if a.js('G.S.turn===G.me') else b;n=a.js('G.hist.length')
        w.js("(()=>{if(G.busy||G.over||G.S.turn!==G.me)return;const c=G.moves.filter(m=>m.c>=0),l=c.length?c:G.moves;G.play(l[Math.random()*l.length|0])})()")
        time.sleep(.3)
        if a.js("!!G.duel") or w.js("!!G.duel"):
            fights+=1;until("!!G.duel",5);time.sleep(1.2);same=until("G.world.now===G.path[%d%%G.path.length]"%fights,6);w2=both('G.world.map.name');ok&=same and w2[0]==w2[1];print('fight map',w2,a.js("G.duel&&G.duel.f.map(f=>f.k.name).join(' v ')"));ok&=until("!G.duel&&!G.busy",70);print('   ended, moves',both('G.hist.slice(-1)[0]'),'direct',both('G.link&&G.link.direct'))
        else:ok&=until(f"G.hist.length>{n}&&!G.busy",8)
        ok&=len(set(both('G.world.now')))==1;s=both('G.R.pack(G.S)')
        if s[0]!=s[1]:ok=False;print('BOARDS DIFFER');break
    print('moves played',a.js('G.hist.length'),'fights',fights);a.js("G.link.close()");time.sleep(1.5);print('after one leaves, other sees:',b.js("G.over&&G.over.why"));print('PASS' if ok and fights else 'PROBLEM')
finally:
    for p in(a,b):p.js('1');print('\n'.join(dict.fromkeys(p.w.log)));p.close()
