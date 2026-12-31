#!/usr/bin/python3
"""Maps do not come back until the others were seen, and a bot reaches a player who left the board. newmaps.py [first map] [step] [how many]"""
import sys,time,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page
a,st,n=[int(v) for v in(sys.argv[1:]+['104','53','6'][len(sys.argv)-1:])]
P=Page(9600+a%90,'q=5&test',(480,300));bad=0
try:
    r=P.js("(()=>{localStorage.removeItem('bgseen');const all=[];for(let g=0;g<12;g++){G.begin(1);for(let k=0;k<9;k++){G.place(G.path[k]);all.push(G.path[k])}}return [all.length,new Set(all).size]})()");print('12 games of 9 maps:',r);bad+=r[0]!=r[1]
    for i in range(n):
        m=(a+i*st)%500;P.js("G.begin(1)");time.sleep(.8);P.js(f"G.path.fill({m});G.play({{f:12,t:52,c:52,p:0}})")
        for _ in range(60):
            if P.js('!!G.duel&&G.duel.t>.5'):break
            time.sleep(.25)
        q=P.js("""(()=>{const f=G.world.land(G.world.now),D=G.duel,me=D.f.find(x=>x.side===G.my)||D.f[0];for(let r=23;r<34;r++)for(let k=0;k<40;k++){const x=r*Math.sin(k),z=r*Math.cos(k),y=f(x,z);if(y<3&&y>-6&&[[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>Math.abs(f(x+a,z+b)-y)<1)){me.x=x;me.z=z;me.y=y;window.ME=me;window.HP=me.hp;return [G.world.map.name,Math.round(x),Math.round(z),+y.toFixed(1)]}}return null})()""")
        t=time.time();hit=False
        while time.time()-t<25 and not hit:hit=P.js('!G.duel||ME.hp<HP');time.sleep(.3)
        print('ok  ' if hit and q else 'BAD ',q,'reached after %.0f s'%(time.time()-t),flush=True);bad+=not(hit and q)
    print('PASS' if not bad else 'FAIL',P.w.log[:2])
finally:P.close()
