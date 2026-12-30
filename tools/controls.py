#!/usr/bin/python3
"""Changes controls with a real keyboard and mouse, plays with them, reloads, resets."""
import sys,time,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page
shot=sys.argv[1] if len(sys.argv)>1 else None;P=Page(9740,'test',(1100,690));bad=0
def ok(n,v):
    global bad;bad+=not v;print('ok  ' if v else 'FAIL',n)
def ev(t,x,y,b='left'):P.w.call('Input.dispatchMouseEvent',type=t,x=x,y=y,button=b,clickCount=1)
def click(x,y,b='left'):ev('mousePressed',x,y,b);ev('mouseReleased',x,y,b);time.sleep(.15)
def el(s,b='left'):x,y=P.js(f"(()=>{{const r=document.querySelector(`{s}`).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()");click(x,y,b)
def key(c,k,hold=.05):P.w.call('Input.dispatchKeyEvent',type='keyDown',code=c,key=k);time.sleep(hold);P.w.call('Input.dispatchKeyEvent',type='keyUp',code=c,key=k);time.sleep(.05)
name=lambda a:P.js(f"document.querySelector('#binds [data-b={a}] b').textContent")
def fight():
    P.js('(()=>{G.begin(1);G.S=G.R.load("4k3/8/8/3p4/4P3/8/8/4K3 w - -");G.play(G.moves.find(m=>m.c>=0))})()')
    for _ in range(60):
        if P.js('!!G.duel&&G.duel.t>.1'):break
        time.sleep(.15)
    P.js("(()=>{const o=G.duel.f[1];clearInterval(window.TK);window.TK=setInterval(()=>{if(!G.duel)return;o.stun=1;o.x=12;o.z=12},8)})()")
try:
    for _ in range(100):
        if P.js("(()=>{const r=document.querySelector('[data-a=help]').getBoundingClientRect();return document.elementFromPoint(r.x+20,r.y+r.height/2)?.dataset.a==='help'})()"):break
        time.sleep(.2)
    el('[data-a=help]');ok('page opens, jump is '+str(name('jump')),name('jump')=='Space')
    if shot:P.shot(shot+'controls.jpg')
    el('#binds [data-b=jump]');ok('asks for a key',name('jump')=='Press a key');key('KeyC','c');ok('jump is C',name('jump')=='C')
    el('#binds [data-b=q]');key('KeyE','e');ok('a used key swaps',name('q')=='E' and name('e')=='Q')
    el('#binds [data-b=b]');el('#binds [data-b=b]','right');ok('mouse button: '+str(name('b')),name('b')=='Two-finger click')
    el('#binds [data-b=light]');key('KeyV','v');el('#binds [data-b=dash]');key('Escape','Escape');ok('Escape keeps the old key',name('dash')=='Shift')
    P.js("(()=>{const l=document.querySelector('#look');l.value=2;l.dispatchEvent(new Event('input'))})()");el('[data-a=back]');ok('back to the menu',P.js("!document.querySelector('[data-p=home]').classList.contains('hide')"))
    fight();hint=P.js("document.querySelector('#keys').textContent");ok('hints follow: '+hint,'C twice' in hint and hint.startswith('V'))
    P.js('window.top_=0;setInterval(()=>{if(G.duel)top_=Math.max(top_,G.duel.f[0].y)},4)');key('Space',' ');time.sleep(.3);ok('Space does nothing now',P.js('top_')<.3)
    key('KeyC','c');time.sleep(.25)
    key('KeyC','c')
    if shot:P.shot(shot+'double.jpg')
    time.sleep(1.2);ok('C jumps, twice goes higher: %.1f m'%P.js('top_'),P.js('top_')>6.5)
    P.js('(()=>{const s=G.duel.say.bind(G.duel);window.did=[];G.duel.say=(k,o)=>{if(k==="act"&&o.who===0)did.push(o.n);s(k,o)}})()');time.sleep(1.2);key('KeyV','v');time.sleep(.6);key('KeyV','v',.5);time.sleep(.9);key('KeyE','e');time.sleep(.5);ok('V attacks, holding it is heavy, E is special 1: '+str(P.js('did')),P.js('did')==['light','heavy','q'])
    P.js("(()=>{const f=G.duel.f[0];f.hp=40;f.calm=3.9})()");time.sleep(1.4);h=P.js('G.duel.f[0].hp');ok('heals over time: %.0f'%h,h>43 and P.js("document.querySelector('#mine .hp').classList.contains('mend')"))
    if shot:P.shot(shot+'heal.jpg')
    P.w.call('Page.reload');time.sleep(5);el('[data-a=help]');ok('remembered after a reload',name('jump')=='C' and P.js("+document.querySelector('#look').value")==2);el('#kr');ok('reset works',name('jump')=='Space' and name('light')=='Click' and name('q')=='Q')
    P.js('G.begin(1)');time.sleep(2);el('#ck');ok('opens during chess',P.js("!document.querySelector('#menu').classList.contains('hide')&&G.mode==='chess'"));el('[data-a=back]');ok('and closes back to the board',P.js("document.querySelector('#menu').classList.contains('hide')&&G.mode==='chess'"))
finally:P.js('1');print('\n'.join(dict.fromkeys(P.w.log))[:900]);P.close();print('FAILED' if bad else 'PASS')
