#!/usr/bin/python3
"""A pretend phone hosts, a computer joins; the phone is frozen for 20 seconds (another app) and must carry on."""
import sys,time,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page;from phone import Phone
a=Phone(9801,'q=6&test');b=Page(9802,'q=6&test',(480,270));bad=0
def ok(n,v):
    global bad;bad+=not v;print('ok  ' if v else 'FAIL',n)
def until(p,c,t=15):
    e=time.time()+t
    while time.time()<e:
        if p.js(c)==True:return True
        time.sleep(.2)
    return False
def move():
    w,o=(a,b) if a.js('G.S.turn===G.me') else (b,a);n=a.js('G.hist.length');w.js("G.play(G.moves.find(m=>m.c<0))");return until(o,f'G.hist.length==={n+1}&&!G.busy',12) and until(w,'!G.busy',5)
def freeze(s):a.w.call('Page.setWebLifecycleState',state='frozen');time.sleep(s);a.w.call('Page.setWebLifecycleState',state='active')
try:
    time.sleep(1.5);a.el('[data-a=host]');ok('phone gets a code',until(a,"/^[A-Z0-9]{6}$/.test(document.querySelector('#code').textContent)"));c=a.js("document.querySelector('#code').textContent");freeze(8);b.js(f"G.connect('{c}',false)")
    ok('computer joins after the phone was away sending the code',until(b,"G.mode==='chess'",20) and until(a,"G.mode==='chess'",5));time.sleep(3);ok('moves arrive',move() and move());freeze(20)
    ok('nobody is thrown out after 20 s away',not a.js('!!G.over') and not b.js('!!G.over'));ok('moves still arrive',move() and move());ok('same board',a.js('G.R.pack(G.S)')==b.js('G.R.pack(G.S)'))
finally:
    for p in(a,b):p.js('1');print('\n'.join(q for q in dict.fromkeys(p.w.log) if 'Ignored' not in q)[:800]);p.close()
    print('FAILED' if bad else 'PASS')
