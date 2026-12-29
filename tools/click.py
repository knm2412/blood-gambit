#!/usr/bin/python3
"""Plays with a real mouse and keyboard in the packed file: menu, picking pieces, a capture, the fight, the end card, promotion."""
import sys,time,os,urllib.parse;d=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,d);from look import Page
P=Page(9441,'q=4',(1000,640),'file://'+urllib.parse.quote(os.path.join(os.path.dirname(d),'Blood Gambit.html')));bad=0
def ok(n,v):
    global bad;bad+=not v;print('ok  ' if v else 'FAIL',n)
def ev(t,x,y,b='left',n=1):P.w.call('Input.dispatchMouseEvent',type=t,x=x,y=y,button=b,clickCount=n)
def click(x,y):ev('mouseMoved',x,y,'none',0);time.sleep(.08);ev('mousePressed',x,y);ev('mouseReleased',x,y);time.sleep(.15)
def el(s):x,y=P.js(f"(()=>{{const r=document.querySelector(`{s}`).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()");click(x,y)
def sq(n,h=.05):i='abcdefgh'.index(n[0])+8*(int(n[1])-1);x,y=P.js(f"(()=>{{const p=new G.THREE.Vector3((({i}&7)-3.5)*4,{h},-(({i}>>3)-3.5)*4).project(G.cam);return [(p.x*.5+.5)*innerWidth,(.5-p.y*.5)*innerHeight]}})()");click(x,y)
def key(c,k,t='keyDown'):P.w.call('Input.dispatchKeyEvent',type=t,code=c,key=k)
def until(c,t):
    e=time.time()+t
    while time.time()<e:
        if P.js(c):return True
        time.sleep(.15)
    return False
def still(): # some pictures drawn and the camera at rest
    P.js("new Promise(r=>{let n=0,l=0,a='';const f=()=>{const b=G.cam.matrixWorld.elements.map(v=>v.toFixed(2)).join();l=a===b?l+1:0;a=b;if((n++>8&&l>5)||n>600)r(1);else requestAnimationFrame(f)};f()})")
def frames(n=6):P.js("new Promise(r=>{let n=%d;const f=()=>n--?requestAnimationFrame(f):r(1);f()})"%n)
try:
    ok('opens from one file',P.js('!!window.G'));time.sleep(1);frames(12);el('[data-a=solo]');el('[data-k=c][data-v="0"]');el('[data-k=f][data-v="2"]');ok('two separate difficulties',P.js('G.levels.join()')=='0,2');el('[data-k=f][data-v="0"]');el('#start');ok('game starts',until("G.mode==='chess'",4));time.sleep(2.2);still()
    sq('e2',1.6);frames();sq('e4');ok('pawn moved by clicking',until("G.S.b[28]===1",3));ok('computer answers',until("G.hist.length===2&&!G.busy",12))
    P.js('G.S=G.R.load("4k3/P7/8/3p4/4P3/8/8/4K3 w - -")');sq('e4');sq('d5');ok('capture starts a fight',P.js('!!G.duel'));ok('fight is on the next map',until('G.world.now===G.path[1]',3));ok('mouse is captured or asked for',until("document.pointerLockElement||document.querySelector('#cnt').textContent.includes('control')",6));until('G.duel&&G.duel.t>.1',9)
    x0=P.js('[G.duel.f[0].x,G.duel.f[0].z]');key('KeyW','w');time.sleep(.5);x1=P.js('[G.duel.f[0].x,G.duel.f[0].z]');key('KeyW','w','keyUp');ok('W walks',abs(x0[0]-x1[0])+abs(x0[1]-x1[1])>.5)
    P.js('window.far=setInterval(()=>{if(G.duel){const[a,b]=G.duel.f;b.x=a.x>0?-7:7;b.z=a.z>0?-7:7}},4)');time.sleep(1.2);P.js('window.my=0;setInterval(()=>{if(G.duel)my=Math.max(my,G.duel.f[0].y)},5)');[(key('Space',' '),time.sleep(.45),key('Space',' ','keyUp')) for _ in range(4) if not P.js('my>.3')];ok('Space jumps',P.js('my>.3'));key('Space',' ','keyUp');P.js('clearInterval(far)');time.sleep(.8);P.js('window.seen=[];setInterval(()=>{const a=G.duel&&G.duel.f[0].act;if(a)seen.push(a.n)},10);G.duel.f[1].hp=9999;G.duel.f[0].hp=9999');locked=P.js('!!document.pointerLockElement');print('     pointer captured in test browser:',locked)
    if locked:ev('mousePressed',500,300);ev('mouseReleased',500,300);time.sleep(.4)
    else:P.js('G.inp.I.light=true');time.sleep(.4)
    key('KeyQ','q');time.sleep(.6);key('KeyR','r');time.sleep(.9);s=P.js('[...new Set(seen)]');ok('click, Q and R attack: '+str(s),set(s)>={'light','q','heavy'})
    P.js('G.duel.f[0].hp=80;G.duel.f[1].hp=.1;G.duel.take(G.duel.f[1],50,{},1,0)');ok('winning takes the piece',until("G.mode==='chess'&&!G.busy",8) and P.js('G.S.b[35]')==1);ok('chess goes on in that map',P.js('G.world.now===G.path[1]'))
    P.js('G.S=G.R.load("8/P7/8/7k/8/8/8/4K3 w - -")');time.sleep(1.2);sq('a7');sq('a8');ok('promotion asks',P.js("!document.querySelector('#promo').classList.contains('hide')"));el('#promo [data-k="4"]');ok('promotes to a rook',until('G.S.b[56]===4',4))
    P.js('G.S=G.R.load("6k1/5ppp/8/8/8/8/8/R3K3 w - -")');time.sleep(.3);P.js('G.play(G.moves.find(m=>m.f===0&&m.t===56))');ok('checkmate ends it',until("G.over&&G.over.why==='Checkmate'",5));time.sleep(1.6);ok('end card',P.js("document.querySelector('#card h2').textContent")=='Victory');el('#again');time.sleep(.3);ok('play again swaps colours',P.js('G.me')==-1);ok('computer opens as White',until('G.S.turn===-1',12))
    print('PASS' if not bad else f'{bad} FAILED')
finally:P.js('1');print('\n'.join(dict.fromkeys(P.w.log)));P.close()
