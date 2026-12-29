#!/usr/bin/python3
"""What each part of the picture costs, by switching it off."""
import sys,time,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page
M="new Promise(r=>{let n=0,t0;const g=G.renderer.getContext(),b=new Uint8Array(4),f=t=>{g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);if(++n==6)t0=t;if(n>26)r(+((t-t0)/20).toFixed(1));else requestAnimationFrame(f)};requestAnimationFrame(f)})"
P=Page(9460,'q=1&test',(1440,900));P.w.call('Emulation.setDeviceMetricsOverride',width=1440,height=900,deviceScaleFactor=2,mobile=False)
T=[('all on','0','0'),('nothing drawn','G.scene.visible=false','G.scene.visible=true'),('no shadows redraw','G.renderer.shadowMap.autoUpdate=false','G.renderer.shadowMap.autoUpdate=true'),('no point lights','G.scene.traverse(o=>{if(o.isPointLight)o.visible=false})','G.scene.traverse(o=>{if(o.isPointLight)o.visible=true})'),('no reflections','G.LV[1][3]=0','G.LV[1][3]=1'),('no smoothing (MSAA)','G.LV[1][1]=0','G.LV[1][1]=4'),('no AO','G.post.ao=false','G.post.ao=true'),('all on again','0','0')]
try:
    P.js('G.begin(1)');time.sleep(2.5)
    for n,a,b in T:P.js(a);time.sleep(.5);print(f'{n:22}{P.js(M)} ms',flush=True);P.js(b)
    print(P.js('JSON.stringify(G.renderer.info.render)'))
finally:P.close()
