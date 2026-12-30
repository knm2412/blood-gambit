import { yard } from './yard.js';
// how long is a bot out of your sight on a crowded board, and how long until it comes to you?
import { Duel, Brain } from '../web/js/duel.js'; import { start } from '../web/js/rules.js';
const lv=+(arguments[0]||1); let hid=0,tot=0,close=0,nc=0,far=0; for(let g=0;g<60;g++){const b=start().b,A=1+g%6,B=1+(g*5+(g/6|0))%6;b[28]=A;b[35]=-B;const d=new Duel({a:[A,1],d:[B,-1],local:[true,true],from:28,to:35,at:35,board:b}),p=new Brain(lv);d.land=yard;p.I.yaw=d.f[1].yaw;let first=0;const me=d.f[0];const tx=[-13,13,0,-9][g%4],tz=[9,6,13,-3][g%4];const I=Object.fromEntries(Object.keys(p.I).map(k=>[k,typeof p.I[k]==='number'?0:false]));
 while(!d.over&&d.t<38){if(d.t<.05){me.x=tx;me.z=tz} me.hp=me.max;d.f[1].hp=d.f[1].max;const q=p.think(d,1,1/40);d.step(1/40,[I,q]);d.ev.length=d.out.length=0;if(d.t>0){tot++;const see=d.see(d.f[0],d.f[1]),D=Math.hypot(d.f[0].x-d.f[1].x,d.f[0].z-d.f[1].z);if(!see)hid++;if(!first&&see&&D<(B===3?14:3.2))first=d.t;}} if(first){close+=first;nc++}else far++;}
print('hidden '+(hid/tot*100).toFixed(0)+'% of the time, reaches you in '+(close/nc).toFixed(1)+' s, never '+far+' of 60');
