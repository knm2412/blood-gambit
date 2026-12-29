"""icon.py <out.png> .6 0: draws the app icon from the game's own knight and swords."""
import sys,time,base64;from look import Page
P=Page(9470,'q=5&test',(400,300))
r=P.js('''(async()=>{const T=G.THREE,{buildPieces}=await import('bg/pieces'),{arms}=await import('bg/forge'),{stone}=await import('bg/util');
const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(2048,2048);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const es=new T.Scene(),pan=(x,y,z,w,h,c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(...c),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};es.background=new T.Color(.05,.012,.014);pan(-6,5,4,5,7,[9,8.4,7.6]);pan(7,2,-2,3,8,[9,1.2,.7]);pan(0,8,0,6,6,[2.5,2.3,2.1]);pan(4,-1,7,3,3,[.9,.8,.7]);
const env=new T.PMREMGenerator(R).fromScene(es,.02).texture,s=new T.Scene();s.environment=env;s.environmentIntensity=.8;
const K=buildPieces()[2],k=new T.Mesh(K,stone(1));K.computeBoundingBox();const b=K.boundingBox,h=b.max.y-b.min.y;k.scale.setScalar(4.5/h);k.rotation.y=%s;k.position.y=-2.45;k.castShadow=k.receiveShadow=true;s.add(k);
for(const q of [-1,1]){const g=arms(6);g.computeBoundingBox();const c=g.boundingBox,L=[c.max.x-c.min.x,c.max.y-c.min.y,c.max.z-c.min.z],m=new T.Mesh(g,stone(1,{bones:undefined})),ax=L.indexOf(Math.max(...L));g.center();if(ax===2)g.rotateX(-Math.PI/2);if(ax===0)g.rotateZ(Math.PI/2);window.LL=[L,ax];const o=new T.Group();m.rotation.y=%s;o.add(m);o.rotation.z=q*.80;o.scale.setScalar(6.7/Math.max(...L));o.scale.x*=1.75;o.position.set(0,-.05,-2.0-q*.15);m.castShadow=m.receiveShadow=true;s.add(o)}
const d=new T.DirectionalLight(0xfff0dc,3.4);d.position.set(-4,6,6);d.castShadow=true;d.shadow.mapSize.set(2048,2048);d.shadow.camera.left=d.shadow.camera.bottom=-5;d.shadow.camera.right=d.shadow.camera.top=5;d.shadow.radius=6;d.shadow.normalBias=.03;s.add(d);const e=new T.DirectionalLight(0xff4a28,5);e.position.set(6,2,-4);s.add(e);
const cam=new T.PerspectiveCamera(24,1,.1,50);cam.position.set(0,.5,13);cam.lookAt(0,0,0);R.render(s,cam);
const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.scale(1,1);const X=100,W=824;g.save();g.beginPath();g.roundRect(X,X,W,W,185);g.clip();
let f=g.createRadialGradient(512,430,30,512,470,620);f.addColorStop(0,'#f0372b');f.addColorStop(.42,'#a90f17');f.addColorStop(1,'#2c0308');g.fillStyle=f;g.fillRect(0,0,1024,1024);
g.globalAlpha=.10;g.fillStyle='#000';for(let y=0;y<8;y++)for(let x=0;x<8;x++)if((x+y)&1)g.fillRect(X+x*103,X+y*103,103,103);g.globalAlpha=1;
g.shadowColor='rgba(20,0,2,.65)';g.shadowBlur=34;g.shadowOffsetY=16;g.drawImage(R.domElement,X-8,X-8,W+16,W+16);g.shadowColor='transparent';
f=g.createLinearGradient(0,X,0,X+W);f.addColorStop(0,'rgba(255,255,255,.16)');f.addColorStop(.35,'rgba(255,255,255,0)');f.addColorStop(.75,'rgba(0,0,0,0)');f.addColorStop(1,'rgba(20,0,4,.45)');g.fillStyle=f;g.fillRect(X,X,W,W);g.restore();
f=g.createLinearGradient(0,X,0,X+W);f.addColorStop(0,'rgba(255,190,160,.75)');f.addColorStop(1,'rgba(90,10,14,.6)');g.strokeStyle=f;g.lineWidth=5;g.beginPath();g.roundRect(X+2.5,X+2.5,W-5,W-5,183);g.stroke();return c.toDataURL('image/png')})()'''%(sys.argv[2],sys.argv[3]))
if r and r.startswith('data:'):open(sys.argv[1],'wb').write(base64.b64decode(r.split(',')[1]))
else:print(r)
print(P.js('JSON.stringify(window.LL)'),P.w.log);P.close()
