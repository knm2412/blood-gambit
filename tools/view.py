#!/usr/bin/python3
"""Does anything in a map stand between the chess camera and the board? White's side, Black's side and from above. view.py [from] [to]"""
import sys,time,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from look import Page
ids=[int(v) for v in sys.argv[2:]] if sys.argv[1:2]==['only'] else None;a=ids[0] if ids else int(sys.argv[1]) if len(sys.argv)>1 else 0;b=999 if ids else int(sys.argv[2]) if len(sys.argv)>2 else 999
P=Page(9700+a//10,'q=5&test',(960,600))
JS="""(async()=>{const T=await import('three');const g=G.world.build(%d),R=[];for(const[x,y,z]of EYES)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const o=new T.Vector3(x,y,z),t=new T.Vector3(i*7.4,.8,j*7.4);R.push([o,t.clone().sub(o).normalize(),o.distanceTo(t)])}
const A=new T.Vector3,B=new T.Vector3,C=new T.Vector3,h=new T.Vector3,ray=new T.Ray,top=Math.max(...EYES.map(e=>e[1])),far=Math.max(...EYES.map(e=>Math.abs(e[2]))),hit={};let over=0;const where={};g.updateMatrixWorld(true);
g.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position||o.isInstancedMesh)return;const p=o.geometry.attributes.position,I=o.geometry.index,m=o.matrixWorld,n=I?I.count:p.count,back=o.material.side===T.BackSide;if(o.material.visible===false)return;for(let t=0;t<n;t+=3){A.fromBufferAttribute(p,I?I.getX(t):t).applyMatrix4(m);B.fromBufferAttribute(p,I?I.getX(t+1):t+1).applyMatrix4(m);C.fromBufferAttribute(p,I?I.getX(t+2):t+2).applyMatrix4(m);
const X=(A.x+B.x+C.x)/3,Y=(A.y+B.y+C.y)/3,Z=(A.z+B.z+C.z)/3;if(Y>.25&&Y<14&&Math.abs(X)<16.4&&Math.abs(Z)<16.4){over++;const w=where[o.name]||=[9e9,-9e9,9e9,-9e9,9e9,-9e9];[X,Y,Z].forEach((v,i)=>{w[i*2]=Math.min(w[i*2],Math.round(v));w[i*2+1]=Math.max(w[i*2+1],Math.round(v))})}
if(Math.max(A.y,B.y,C.y)<1.5||Math.min(A.y,B.y,C.y)>top||Math.min(A.x,B.x,C.x)>17||Math.max(A.x,B.x,C.x)<-17||Math.min(A.z,B.z,C.z)>far||Math.max(A.z,B.z,C.z)<-far)continue;
R.forEach((r,k)=>{ray.origin.copy(r[0]);ray.direction.copy(r[1]);const q=ray.intersectTriangle(A,B,C,o.material.side!==T.DoubleSide,h);if(q&&h.distanceTo(r[0])<r[2]-.6&&!back)(hit[k/25|0]||=new Set).add(k)})}});G.world.setMap(0);
return Object.entries(hit).map(([k,s])=>['white','black','above'][k]+' '+s.size+' of 25').concat(over?[over+' bits over the board '+JSON.stringify(where)]:[])})()"""
try:
    P.js('G.begin(1)');time.sleep(1);E=[[0,39,29],[0,39,-29],[0,64,0]] # where the chess camera rests in a 16:10 window
    P.js('window.EYES='+str(E));N=P.js('G.MAPS.map(m=>m.name)');print('eyes',[[round(v) for v in e] for e in E]);bad=0
    for i in ids or range(a,min(b,len(N))):
        r=P.js(JS%i)
        if r:bad+=1;print('BLOCKED',i,N[i],r,flush=True)
    print(f'maps {a}-{min(b,len(N))}: {bad} blocked',P.w.log[:2])
finally:P.close()
