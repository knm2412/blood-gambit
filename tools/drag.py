#!/usr/bin/python3
"""Drags pieces with real mouse events: a legal move, an illegal one, a capture, a promotion, a drag of the camera."""
import sys,time;from look import Page
P=Page(9455,'q=5&test',(1280,720),(sys.argv[1] or None) if len(sys.argv)>1 else None);ok=True
def xy(q):return P.js('(()=>{const v=new G.THREE.Vector3(((%d&7)-3.5)*4,.4,-((%d>>3)-3.5)*4).project(G.cam);return [(v.x+1)*640,(1-v.y)*360]})()'%(q,q))
def m(t,p,b=1):P.w.call('Input.dispatchMouseEvent',type=t,x=p[0],y=p[1],button='left',buttons=b,clickCount=1)
def drag(a,b):
    m('mouseMoved',a,0);m('mousePressed',a)
    for i in range(1,9):m('mouseMoved',[a[k]+(b[k]-a[k])*i/8 for k in(0,1)]);time.sleep(.03)
    P.js('new Promise(r=>{let n=12;const f=()=>n--?requestAnimationFrame(f):r(1);f()})')
def drop(b):m('mouseReleased',b,0);time.sleep(.5)
def see(n,c):
    global ok;r=P.js(c);ok&=r is True;print('ok ' if r is True else 'BAD',n,'' if r is True else r,flush=True)
def until(n,c,t=8):
    e=time.time()+t
    while time.time()<e and P.js(c) is not True:time.sleep(.1)
    see(n,c)
def setup(f):P.js('(()=>{G.begin(1);G.S=G.R.load("%s");G.setAuto&&0;G.view(0,.5,1)})()'%f);P.js("new Promise(r=>{let n=0,l=0,a='';const f=()=>{const b=G.cam.matrixWorld.elements.map(v=>v.toFixed(2)).join();l=a===b?l+1:0;a=b;if((n++>20&&l>8)||n>600)r(1);else requestAnimationFrame(f)};f()})")
try:
    setup('k7/8/8/8/8/8/PPP5/7K w - -');a,b=xy(8),xy(24);drag(a,b);see('piece follows the mouse','Math.abs(G.held().q.m.position.z-2)<2.5');P.shot(sys.argv[2]) if len(sys.argv)>2 else 0;drop(b);until('legal move played','G.S.b[24]===1&&G.S.b[8]===0')
    setup('k7/8/8/8/8/8/PPP5/7K w - -');b=xy(40);drag(xy(8),b);drop(b);see('illegal move goes home','G.S.b[8]===1&&G.S.b[40]===0&&G.S.turn===1');time.sleep(.5);see('piece is back on its square','!G.held()&&G.scene.getObjectsByProperty("isMesh",true).some(o=>o.userData.q&&o.userData.q.sq===8&&Math.abs(o.position.x+14)<.05&&Math.abs(o.position.z-10)<.05)')
    c=P.js('G.cam.position.x');drag([1100,600],[900,600]);drop([900,600]);time.sleep(.4);see('empty drag turns the camera','Math.abs(G.cam.position.x-(%f))>1'%c)
    setup('k7/8/8/8/8/1p6/PPP5/7K w - -');b=xy(17);drag(xy(8),b);drop(b);0;until('capture starts a fight','!!G.duel')
    setup('8/P7/8/8/8/8/8/k6K w - -');b=xy(56);drag(xy(48),b);0;drop(b);see('promotion asks which piece','!document.querySelector("#promo").classList.contains("hide")')
    print('PASS' if ok and not P.w.log else 'FAIL',P.w.log)
finally:P.close()
