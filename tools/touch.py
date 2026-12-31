#!/usr/bin/python3
"""Plays with fingers on a pretend phone, upright and sideways. touch.py up|side|small|pad [picture folder]"""
import sys,time,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from phone import Phone
SHAPES={'up':(390,760),'side':(844,340),'small':(360,600),'pad':(820,1100)};who=sys.argv[1];D=sys.argv[2]+'/' if len(sys.argv)>2 else None;P=Phone(9790+list(SHAPES).index(who),'q=5');bad=0
def ok(n,v):
    global bad;bad+=not v;print('ok  ' if v else 'FAIL',n)
def shot(n):D and P.shot(D+n+'.jpg')
def until(c,t=12):
    e=time.time()+t
    while time.time()<e:
        if P.js(c)==True:return True
        time.sleep(.1)
    return False
def fits(what,sel):
    r=P.js(f"(()=>{{const o=[],a=[...document.querySelectorAll(`{sel}`)].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').map(e=>[e.textContent.slice(0,12)||e.id,e.getBoundingClientRect(),!!e.dataset.t]).filter(q=>q[1].width);for(const[n,r]of a)if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)o.push(n+' is off the screen');for(let i=0;i<a.length;i++)for(let j=0;j<i;j++){{const p=a[i][1],q=a[j][1],x=Math.min(p.right,q.right)-Math.max(p.left,q.left),y=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top),round=a[i][2]&&a[j][2];if(round?Math.hypot((p.left+p.right-q.left-q.right)/2,(p.top+p.bottom-q.top-q.bottom)/2)<(p.width+q.width)/2:x>6&&y>6)o.push(a[i][0]+' covers '+a[j][0])}}return o.join(', ')}})()");ok(f'{what} fits {r}',r=='')
def fight(fen='4k3/8/8/3p4/4P3/8/8/4K3 w - -'):
    P.js(f'(()=>{{G.begin(1,7,[]);G.S=G.R.load("{fen}");G.play(G.moves.find(m=>m.c>=0))}})()');until('!!G.duel&&G.duel.t>.1',15)
    P.js("(()=>{clearInterval(window.TK);const o=G.duel.f[1];window.TK=setInterval(()=>{if(!G.duel)return;o.stun=1;o.x=12;o.z=12;o.y=0},8);window.did=[];const s=G.duel.say.bind(G.duel);G.duel.say=(k,x)=>{if(x.who===0)did.push(k==='act'?x.n:k);s(k,x)}})()");P.js('window.F0=[G.duel.f[0].x,G.duel.f[0].z]')
BACK='(()=>{const f=G.duel.f[0];f.x=F0[0];f.z=F0[1];f.y=0})()'
def round_(name,w,h):
    print(f'-- {name} {w}x{h}');P.turn(w,h);time.sleep(1.2);shot(name+'-menu');fits('menu','#menu h1,#menu .pg:not(.hide)>*')
    P.el('[data-a=help]');time.sleep(.3);shot(name+'-controls');fits('controls','#menu .pg:not(.hide)>*');P.el('[data-a=back]')
    P.el('[data-a=join]');fits('join','#menu .pg:not(.hide)>*');P.js("document.activeElement.blur()");P.el('[data-p=join] [data-a=home]')
    P.el('[data-a=solo]');time.sleep(.3);shot(name+'-bot');fits('bot page','#menu .pg:not(.hide)>*');P.el('#start');ok('start by tapping',until("G.mode==='chess'"));time.sleep(3);shot(name+'-chess');fits('board screen','#turn,.side,#tools button')
    c=[P.sq(i) for i in(0,7,56,63)];ok('every square can be touched',all(0<=x<=w and 0<=y<=h for x,y in c) and P.js('['+','.join(f'document.elementFromPoint({x},{y})?.tagName' for x,y in(P.sq(i) for i in range(64)))+"].every(t=>t==='CANVAS')"))
    P.tap(*P.sq(12));shot(name+'-dots');P.tap(*P.sq(28));ok('tap to move: '+str(P.js('G.hist[0]')),until("G.hist.length>=1"));ok('computer answers',until("G.hist.length>=2&&!G.busy&&G.S.turn===1",25))
    a,b=P.sq(6),P.sq(21);P.down(0,*a)
    for i in range(1,9):P.move(0,a[0]+(b[0]-a[0])*i/8,a[1]+(b[1]-a[1])*i/8);time.sleep(.03)
    P.up(0);ok('drag to move: '+str(P.js('G.hist[2]')),until("G.hist[2]?.startsWith('N')",4));until("!G.busy&&G.S.turn===1",25)
    q="[G.cam.position.x,G.cam.position.y,G.cam.position.z].map(v=>+v.toFixed(1))";p0=P.js(q);P.down(0,w*.4,h*.5);P.down(1,w*.6,h*.5)
    for i in range(1,9):P.move(0,w*(.4-.02*i),h*.5);P.move(1,w*(.6+.02*i),h*.5);time.sleep(.03)
    P.up(0);P.up(1);time.sleep(.8);p1=P.js(q);n=lambda v:sum(x*x for x in v)**.5;ok(f'two fingers zoom {n(p0):.0f} to {n(p1):.0f}',n(p1)<n(p0)-3 and P.js('G.hist.length')>=3)
    fight();time.sleep(.5);shot(name+'-fight');fits('fight buttons','#pad button,#ab div,#pf,#mine,#foe')
    st="[G.duel.f[0].x,G.duel.f[0].z,G.duel.f[0].yaw,G.duel.f[0].y]";s0=P.js(st);P.down(0,w*.2,h*.7);P.move(0,w*.2,h*.7-60);time.sleep(.5);P.down(1,w*.7,h*.35);y0=P.js(st)[2]
    for i in range(1,11):P.move(1,w*.7-i*6,h*.35);time.sleep(.02)
    time.sleep(.25);s1=P.js(st);shot(name+'-walk');ok('left thumb walks %.1f m'%(((s1[0]-s0[0])**2+(s1[1]-s0[1])**2)**.5),((s1[0]-s0[0])**2+(s1[1]-s0[1])**2)**.5>1.2);ok('right thumb turns %.2f'%(s1[2]-y0),s1[2]-y0>.25);P.up(1);P.js(BACK)
    P.down(1,*P.mid('[data-t=jump]'));time.sleep(.1);P.up(1);time.sleep(.25);P.down(1,*P.mid('[data-t=jump]'));time.sleep(.1);P.up(1);time.sleep(.15);ok('double jump while walking',P.js("did.filter(k=>k==='jump').length")==2);P.up(0);time.sleep(.2);v=P.js('[G.inp.sx,G.inp.sz]');ok('letting go stops',v==[0,0]);time.sleep(1.4)
    P.el('[data-t=light]');time.sleep(.7);P.el('[data-t=light]',hold=.5);time.sleep(1);P.down(0,*P.mid('[data-t=b]'));time.sleep(.3);bl=P.js('G.duel.f[0].block||G.duel.f[0].guard||G.inp.k.b');P.up(0);time.sleep(.2);P.el('[data-t=dash]');time.sleep(.6);P.el('[data-t=q]');time.sleep(.4);d=P.js('did');ok('attack, heavy, block, dodge, special: '+str(d),all(k in d for k in('light','heavy','dash','q')) and bl)
    P.el('#pf');ok('pause',until("!document.querySelector('#pause').classList.contains('hide')",3));time.sleep(.3);shot(name+'-pause');fits('pause','#pause>*');P.el('#pr');ok('resume',until("document.querySelector('#pause').classList.contains('hide')",3))
    P.js(BACK);P.js("clearInterval(TK);(()=>{const f=G.duel.f[0],o=G.duel.f[1];o.x=f.x-Math.sin(f.yaw+.3)*4;o.z=f.z-Math.cos(f.yaw+.3)*4;o.y=f.y;window.TK=setInterval(()=>{if(G.duel)o.stun=1},8)})()");e="(()=>{const f=G.duel.f[0],o=G.duel.f[1],a=Math.atan2(f.x-o.x,f.z-o.z)-f.yaw;return Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))})()";e0=P.js(e);P.down(0,*P.mid('[data-t=light]'));time.sleep(.5);e1=P.js(e);P.up(0);shot(name+'-close');ok(f'aim help {e0:.2f} to {e1:.2f}',e1<e0*.6)
    fight('4k3/8/8/3p4/8/8/8/3QK3 w - -');time.sleep(.5);shot(name+'-queen');fits('queen buttons','#pad button,#ab div,#pf,#mine,#foe')
    P.js('G.duel.f[1].hp=0;clearInterval(TK)');P.js("document.querySelector('#pq').click()");time.sleep(.5);ok('back to the menu',P.js("G.mode==='menu'"))
try:
    until("!document.querySelector('#load')",10);round_(who,*SHAPES[who])
finally:P.js('1');print('\n'.join(dict.fromkeys(P.w.log))[:1500]);P.close();print('FAILED' if bad else 'PASS')
