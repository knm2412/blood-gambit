#!/usr/bin/python3
"""Online play when the internet misbehaves. rough.py services | broken | hidden | public | drop | bad
broken: two of the three services are dead   hidden: the host's tab has its timers stopped for a while
services: join through each of the three message services   public: only internet addresses, as between two houses
drop: the direct line dies in a fight, then the message service hangs up   bad: slow, uneven link that loses messages"""
import sys,time,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page
kind=sys.argv[1];port={'broken':9540,'hidden':9550,'services':9500,'public':9510,'drop':9520,'bad':9530}[kind];rel='&relay' if kind in('services','bad','broken') else ''
a=Page(port,'q=5&test'+rel,(480,270));b=Page(port+1,'q=5&test'+rel,(480,270));ok=True
def both(c):return a.js(c),b.js(c)
def until(c,t,want=(True,True)):
    e=time.time()+t
    while time.time()<e:
        r=both(c)
        if r==want:return True
        time.sleep(.2)
    print('  timed out:',c[:80],r);return False
def join(skip=None):
    both('G.Link.only='+('undefined' if skip is None else str(skip)))
    code=a.js(f"(()=>{{const c=G.newCode();G.connect(c,true);return c}})()");time.sleep(1);t=time.time();b.js(f"G.connect('{code}',false)");r=until("G.mode==='chess'&&!!(G.link&&G.link.them)&&!G.over&&G.hist.length===0",25);print('service',skip,'joined' if r else 'DID NOT JOIN','%.1fs'%(time.time()-t),flush=True);time.sleep(1);return r
BOT="(()=>{if(window.bot)return;window.bot=setInterval(()=>{const d=G.duel;if(!d||d.over)return;if(!window.B||window.BD!==d){window.B=new G.Brain(2);window.BD=d;B.I.yaw=d.f[G.my].yaw}const I=B.think(d,G.my,.03);G.look(I.yaw,I.pitch);const k=G.inp.k;k.u=I.mz>.3;k.d=I.mz<-.3;k.l=I.mx<-.3;k.r=I.mx>.3;k.b=I.block;for(const n of['light','heavy','q','e','dash','jump'])if(I[n])G.inp.I[n]=true},30)})()"
def play(want,secs,mid=None):
    global ok
    both(BOT);fights=0;end=time.time()+secs
    while time.time()<end and fights<want and not a.js('!!G.over'):
        w=a if a.js('G.S.turn===G.me') else b;n=a.js('G.hist.length')
        w.js("(()=>{if(G.busy||G.over||G.S.turn!==G.me)return;const c=G.moves.filter(m=>m.c>=0),l=c.length?c:G.moves;G.play(l[Math.random()*l.length|0])})()");time.sleep(.3)
        if a.js('!!G.duel') or w.js('!!G.duel'):
            fights+=1;ok&=until('!!G.duel',8);time.sleep(1.5);print('fight on',both('G.world.map.name'),'direct',both('G.link.direct'),flush=True)
            if mid:mid(fights)
            ok&=until('!G.duel&&!G.busy',75);print('   ended, direct',both('G.link&&G.link.direct'),'trouble notice',both("!document.querySelector('#net').classList.contains('hide')"),flush=True)
        else:ok&=until(f'G.hist.length>{n}&&!G.busy',12)
        time.sleep(.6 if kind=='bad' else 0);s=both('G.R.pack(G.S)')
        if s[0]!=s[1]:
            time.sleep(3);s=both('G.R.pack(G.S)')
            if s[0]!=s[1]:ok=False;print('BOARDS DIFFER');break
    print('moves',both('G.hist.length'),'fights',fights);ok&=fights>0
try:
    if kind=='services':
        for s in range(3):
            j=join(s);ok&=j
            if j:
                w=a if a.js('G.S.turn===G.me') else b;t=time.time();w.js('G.play(G.moves[0])');ok&=until('G.hist.length===1',10);print('   a move arrived in %.1fs'%(time.time()-t))
            both("G.link&&G.link.close()");time.sleep(1)
    elif kind=='broken':
        for good in range(3):
            both("(()=>{window.WS0??=WebSocket;const S=['emqx','hivemq','mosquitto'];window.WebSocket=function(u,p){return new WS0(u.includes(S[%d])?u:'wss://127.0.0.1:9/',p)}})()"%good);print('only service',good,'alive:',end=' ');ok&=join();both("G.link&&G.link.close()");time.sleep(1)
        for p in(a,b):p.w.log[:]=[]
    elif kind=='hidden':
        # As in a tab left behind for minutes: its own timers stop. Longer than the services' patience of 45 seconds.
        code=a.js("(()=>{const c=G.newCode();G.connect(c,true);return c})()");time.sleep(9);a.js("window.setTimeout=window.setInterval=()=>0;for(let i=1;i<2000;i++){clearInterval(i)}");up='G.link.lines.map(l=>l.ready).join()';print('servers',a.js(up),flush=True);time.sleep(55);print('after a minute',a.js(up),'tries',a.js('G.link.lines.map(l=>l.tries).join()'));t=time.time();b.js(f"G.connect('{code}',false)");j=until('!!(G.link&&G.link.them)',15);ok&=j;print('joined %.1fs'%(time.time()-t))
        b.js("G.link.close()");time.sleep(1)
        b.js("(()=>{const c=G.newCode();window.C=c;G.connect(c,true);})()");time.sleep(2);a.js("(()=>{G.connect('ZZZZZZ',false)})()");time.sleep(13);print('wrong code says:',a.js("document.querySelector('#js').textContent"))
    elif kind=='public':
        # Throw away every home-network address, so only the way out through the router and back is left.
        both("(()=>{const P=RTCPeerConnection.prototype,o=P.setRemoteDescription;window.SEEN=[];P.setRemoteDescription=function(d){const l=d.sdp.split('\\r\\n');l.filter(x=>x.startsWith('a=candidate')).forEach(x=>SEEN.push(x.split(' ')[7]));return o.call(this,{type:d.type,sdp:l.filter(x=>!(x.startsWith('a=candidate')&&x.includes('typ host'))).join('\\r\\n')})}})()")
        ok&=join();time.sleep(7);print('address kinds seen',both('SEEN.join()'),'direct',both('G.link.direct'))
        print('path used',a.js("G.link.peer.getStats().then(s=>{const v=[...s.values()],p=v.find(x=>x.type==='candidate-pair'&&x.nominated);return p?v.find(x=>x.id===p.localCandidateId).candidateType+' to '+v.find(x=>x.id===p.remoteCandidateId).candidateType:'none, message service carries the game'})"));play(1,40)
    elif kind=='drop':
        ok&=join();time.sleep(3)
        def mid(n):
            if n==1:a.js('G.link.peer.close()');print('   cut the direct line mid-fight')
            if n==2:both('G.link.lines.forEach(l=>l.ws.close())');print('   hung up the message service mid-fight')
        play(2,60,mid)
    else:
        ok&=join()
        both("(()=>{const L=G.link,t=L.take.bind(L);L.take=p=>{if(Math.random()<.12)return;setTimeout(()=>t(p),150+Math.random()*350)}})()");play(2,60)
    print('PASS' if ok else 'PROBLEM')
finally:
    for p in(a,b):p.js('1');print('\n'.join(dict.fromkeys(p.w.log))[:1200]);p.close()
