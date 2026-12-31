"""A pretend phone: the hidden browser with a phone's screen and real touch events."""
import time
from look import Page
class Phone(Page):
    def __init__(s,port,query='test',size=(390,760),scale=2):
        s.size=size;s.scale=scale;s.f={};s.query=query;Page.__init__(s,port,query,size,before=s.setup)
    def setup(s):s.turn(*s.size);s.w.call('Emulation.setTouchEmulationEnabled',enabled=True,maxTouchPoints=5);s.w.call('Emulation.setEmitTouchEventsForMouse',enabled=False)
    def turn(s,w,h):s.size=(w,h);s.w.call('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=s.scale,mobile=True)
    def _send(s,t):s.w.call('Input.dispatchTouchEvent',type=t,touchPoints=[{'x':x,'y':y,'id':i} for i,(x,y) in s.f.items()])
    def down(s,i,x,y):s.f[i]=(x,y);s._send('touchStart')
    def move(s,i,x,y):s.f[i]=(x,y);s._send('touchMove')
    def up(s,i):x,y=s.f.pop(i);s.w.call('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[{'x':x,'y':y,'id':i}])
    def tap(s,x,y,i=0,hold=.06):s.down(i,x,y);time.sleep(hold);s.up(i);time.sleep(.12)
    def mid(s,q):return s.js(f"(()=>{{const r=document.querySelector(`{q}`).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()")
    def el(s,q,**k):s.tap(*s.mid(q),**k)
    def sq(s,n):return s.js(f"(()=>{{const v=new G.THREE.Vector3(({n}%8-3.5)*4,0,(3.5-({n}>>3))*4).project(G.cam);return [(v.x*.5+.5)*innerWidth,(.5-v.y*.5)*innerHeight]}})()")
