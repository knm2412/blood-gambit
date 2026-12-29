#!/usr/bin/python3
"""Milliseconds per picture at each quality level, on the board and in a fight (1440x900 window)."""
import sys,time,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page
M="new Promise(r=>{let n=0,t0;const g=G.renderer.getContext(),b=new Uint8Array(4),f=t=>{g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);if(!n++)t0=t;if(n>40)r(((t-t0)/40).toFixed(1));else requestAnimationFrame(f)};requestAnimationFrame(f)})"
F='(()=>{G.begin(1);const m={f:12,t:52,c:52,p:0};G.play(m)})()'
for q in sys.argv[1:] or '1 3':
    P=Page(9450+int(q),f'q={q}&test',(1440,900));P.w.call('Emulation.setDeviceMetricsOverride',width=1440,height=900,deviceScaleFactor=2,mobile=False)
    try:P.js('G.begin(1)');time.sleep(2.5);a=P.js(M);P.js(F);time.sleep(5.5);print(f'quality {q}: board {a} ms, fight {P.js(M)} ms')
    finally:P.close()
