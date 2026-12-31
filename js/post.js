// Picture finishing: ambient occlusion, bloom, sun shafts, filmic colour.
// The city is drawn once; everything here works from that picture and its depth.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({
  uniforms, defines, vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, depthTest: false, depthWrite: false,
});
const target = (filter = THREE.LinearFilter) => new THREE.WebGLRenderTarget(4, 4, {
  type: THREE.HalfFloatType, depthBuffer: false, minFilter: filter, magFilter: filter,
});

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.ao = true;
    this.samples = 4;
    this.scene = null;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(tri); this.quad.frustumCulled = false;
    const full = renderer.extensions.has('EXT_color_buffer_float'); // some phones only draw to half floats, which end at 65504
    this.lin = new THREE.WebGLRenderTarget(4, 4, { type: full ? THREE.FloatType : THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.aoA = target(THREE.NearestFilter); this.aoB = target(THREE.NearestFilter);
    this.bloom = [0, 1, 2, 3].map(() => [target(), target()]);
    this.rays = target(); this.raysB = target();

    this.mLin = pass({ tD: { value: null }, nf: { value: new THREE.Vector2() } }, `uniform sampler2D tD; uniform vec2 nf;
      void main(){ float d=texelFetch(tD,min(ivec2(gl_FragCoord.xy)*2,textureSize(tD,0)-1),0).x; gl_FragColor=vec4(d>=.99999?6e4:nf.x*nf.y/(nf.y-d*(nf.y-nf.x)),0.,0.,1.); }`);
    this.mAO = pass({ tD: { value: null }, iP: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2() }, proj: { value: 1 } }, /* glsl */`
      uniform sampler2D tD; uniform mat4 iP; uniform vec2 res; uniform float proj;
      vec3 vp(vec2 u){ float z=texture2D(tD,u).x; return vec3((u*2.-1.)*vec2(iP[0][0],iP[1][1])*z,-z); }
      void main(){
        if(texture2D(tD,vUv).x>5e4){ gl_FragColor=vec4(1.,5000.,0.,1.); return; }
        vec3 P=vp(vUv); vec2 px=1./res;
        vec3 r=vp(vUv+vec2(px.x,0.))-P,l=P-vp(vUv-vec2(px.x,0.)),t=vp(vUv+vec2(0.,px.y))-P,b=P-vp(vUv-vec2(0.,px.y));
        vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
        float phi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
        float sum=0.;
        // Two sizes at once: tight contact shadows, then wide shade between buildings.
        for(int i=0;i<NS;i++){
          bool wide=(i&1)==1; float R=wide?4.2:.8; float R2=R*R;
          float k=(float(i)+.5)/float(NS); float a=phi+float(i)*2.39996;
          vec2 o=vec2(cos(a),sin(a))*max(k*min(R*proj/-P.z,res.y*.22),1.5)*px;
          vec3 v=vp(vUv+o)-P; float vv=dot(v,v); float f=max(1.-vv/R2,0.);
          sum+=f*max(dot(v,n)-.012+P.z*.0014,0.)/(sqrt(vv)+.02)*(wide?1.15:1.5);
        }
        gl_FragColor=vec4(clamp(1.-sum*2.75/float(NS),0.,1.),-P.z,0.,1.);
      }`, { NS: 16 });

    this.ssr = 0; this.refA = target(); this.refB = target();
    // Wet ground mirrors what is on screen: follow each reflected ray through the depth picture.
    this.mRef = pass({ t: { value: null }, tD: { value: null }, P: { value: new THREE.Matrix4() }, iP: this.mAO.uniforms.iP, up: { value: new THREE.Vector3() }, time: { value: 0 } }, /* glsl */`
      uniform sampler2D t,tD; uniform mat4 P,iP; uniform vec3 up; uniform float time;
      void main(){ float m=1.-texture2D(t,vUv).a, z=texture2D(tD,vUv).x; gl_FragColor=vec4(0.); if(m<.03||z>400.) return;
        vec3 p=vec3((vUv*2.-1.)*vec2(iP[0][0],iP[1][1])*z,-z), v=normalize(p); float j=fract(52.98*fract(dot(gl_FragCoord.xy+time*37.,vec2(.0671,.00584))));
        vec3 n=normalize(up+vec3(fract(j*7.3)-.5,(fract(j*3.7)-.5),0.)*(1.-m)*.11); vec3 r=reflect(v,n); float s=.25+j*.3, last=0.; 
        for(int i=0;i<STEPS;i++){ vec3 q=p+r*s; if(q.z>-.3) break; vec4 c=P*vec4(q,1.); vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) break; float d=-q.z-texture2D(tD,u).x;
          if(d>0.&&d<(s-last)*1.6+.5){ float a=last,b=s; for(int k=0;k<5;k++){ float h=(a+b)*.5; q=p+r*h; c=P*vec4(q,1.); u=c.xy/c.w*.5+.5; if(-q.z-texture2D(tD,u).x>0.) b=h; else a=h; }
            vec2 e=smoothstep(vec2(0.),vec2(.12,.10),u)*smoothstep(vec2(0.),vec2(.12,.04),1.-u); float f=.10+.90*pow(1.-max(dot(-v,up),0.),3.2); gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(9.)),1.)*(m*f*e.x*e.y*exp(-s*.006)); return; }
          last=s; s=s*GROW+.12; } }`, { STEPS: 26, GROW: '1.17' });

    this.mBlur = pass({ t: { value: null }, dir: { value: new THREE.Vector2() } }, /* glsl */`
      uniform sampler2D t; uniform vec2 dir;
      void main(){ vec2 c=texture2D(t,vUv).xy; float s=c.x*1.5,w=1.5;
        for(int i=-3;i<=3;i++){ if(i==0) continue; vec2 q=texture2D(t,vUv+dir*float(i)).xy;
          float k=exp(-float(i*i)*.12)*max(0.,1.-abs(q.y-c.y)/(.25+c.y*.03)); s+=q.x*k; w+=k; }
        gl_FragColor=vec4(s/w,c.y,0.,1.); }`);

    this.mDown = pass({ t: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 0 } }, /* glsl */`
      uniform sampler2D t; uniform vec2 px; uniform float cut;
      void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; c+=min(texture2D(t,vUv+o*px).rgb,vec3(24.)); } c*=.25;
        if(cut>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(cut,cut*2.2,l); } gl_FragColor=vec4(c,1.); }`);

    this.mGauss = pass({ t: { value: null }, dir: { value: new THREE.Vector2() } }, /* glsl */`
      uniform sampler2D t; uniform vec2 dir;
      void main(){ vec4 c=texture2D(t,vUv)*.227; c+=(texture2D(t,vUv+dir*1.385)+texture2D(t,vUv-dir*1.385))*.316;
        c+=(texture2D(t,vUv+dir*3.23)+texture2D(t,vUv-dir*3.23))*.0703; gl_FragColor=c; }`);

    this.mRays = pass({ t: { value: null }, tD: { value: null }, sun: { value: new THREE.Vector2() }, k: { value: 0 } }, /* glsl */`
      uniform sampler2D t,tD; uniform vec2 sun; uniform float k;
      void main(){ vec2 st=(sun-vUv)/22.*.9; vec2 u=vUv+st*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 s=vec3(0.); float w=1.;
        for(int i=0;i<22;i++){ if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) s+=step(.99999,texture2D(tD,u).x)*min(texture2D(t,u).rgb,vec3(3.))*w; w*=.94; u+=st; }
        gl_FragColor=vec4(s/22.*k,1.); }`);

    this.mOut = pass({
      t: { value: null }, tD: { value: null }, tA: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, tR: { value: null }, tM: { value: null }, tL: { value: null }, back: { value: new THREE.Matrix4() }, mb: { value: new THREE.Vector3() },
      iP: this.mAO.uniforms.iP, aPx: { value: new THREE.Vector2() }, ao: { value: 1 }, view: { value: 0 }, time: { value: 0 }, expo: { value: 1 }, hurt: { value: 0 }, night: { value: 0 },
    }, /* glsl */`
      uniform sampler2D t,tD,tA,b0,b1,b2,b3,tR,tM,tL; uniform mat4 back; uniform vec3 mb; uniform mat4 iP; uniform vec2 aPx; uniform float ao,view,time,expo,hurt,night;
      vec3 T(vec2 u){ vec3 c=max(texture2D(t,u).rgb,0.); return c/(1.+max(c.r,max(c.g,c.b))); } const vec3 LU=vec3(.35,.55,.10);
      vec3 clean(vec2 u){ vec2 p=1./vec2(textureSize(t,0)); vec3 m=T(u),a=T(u+vec2(-.5,-.5)*p*1.4),b=T(u+vec2(.5,-.5)*p*1.4),c=T(u+vec2(-.5,.5)*p*1.4),d=T(u+vec2(.5,.5)*p*1.4); float A=dot(a,LU),B=dot(b,LU),C=dot(c,LU),D=dot(d,LU),mm=dot(m,LU),lo=min(mm,min(min(A,B),min(C,D))),hi=max(mm,max(max(A,B),max(C,D)));
        vec3 r=m; if(hi-lo>.035+hi*.09){ vec2 g=vec2(-((A+B)-(C+D)),(A+C)-(B+D)); float k=1./(min(abs(g.x),abs(g.y))+max((A+B+C+D)*.03,.008)); g=clamp(g*k,-6.,6.)*p; vec3 e=.5*(T(u+g*(-.1667))+T(u+g*.1667)),f=e*.5+.25*(T(u-g*.5)+T(u+g*.5)); float l=dot(f,LU); r=(l<lo||l>hi)?e:f; } else r=max(m+(m-(a+b+c+d)*.25)*.75,0.);
        r=min(r,vec3(.985)); return r/(1.-max(r.r,max(r.g,r.b))); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){
        vec2 c=vUv-.5; float r2=dot(c,c); vec3 col=clean(vUv);
        float d=texture2D(tD,vUv).x; vec4 p=iP*vec4(vUv*2.-1.,d*2.-1.,1.); float z=-p.z/p.w; vec4 rf=texture2D(tM,vUv);
        if(mb.x>0.&&z>mb.y){ vec4 o=back*vec4(vUv*2.-1.,d*2.-1.,1.); vec2 vel=(vUv-(o.xy/o.w*.5+.5))*mb.x; float L=length(vel); vel*=min(1.,.035/max(L,1e-5)); // motion blur
          if(L>.0008){ float w=1.,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5; for(int i=1;i<8;i++){ vec2 u=vUv-vel*((float(i)+j)/8.); if(texture2D(tL,u).x<mb.y) continue; col+=texture2D(t,u).rgb; rf+=texture2D(tM,u); w+=1.; } col/=w; rf/=w; } }
        col=col*(1.-min(rf.a,1.))+rf.rgb; float occ=1.;
        if(ao>0.&&d<.99999){ float s=0.,w=1e-4; vec2 g=vUv/aPx-.5, f=fract(g); g=(floor(g)+.5)*aPx;
          for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1); vec2 a=texture2D(tA,g+o*aPx).xy; vec2 m=mix(1.-f,f,o);
            float k=(m.x*m.y+.002)/(.02+abs(a.y-z)/(z*.05+.1)); s+=a.x*k; w+=k; }
          occ=mix(1.,pow(clamp(s/w,0.,1.),1.6),ao*exp(-z*.0045)); }
        if(view>.5){ gl_FragColor=vec4(vec3(pow(occ,1.1)),1.); return; }
        float l=dot(col,vec3(.3,.6,.1)); occ=mix(occ,1.,smoothstep(1.2,3.5,l)); col*=mix(vec3(occ),vec3(1.),.12*vec3(.9,.7,.8)*(1.-occ));
        col+=(texture2D(b0,vUv).rgb*.30+texture2D(b1,vUv).rgb*.26+texture2D(b2,vUv).rgb*.22+texture2D(b3,vUv).rgb*.2)*mix(.5,.95,night)+texture2D(tR,vUv).rgb;
        col=aces(col*expo);
        float g=dot(col,vec3(.3,.59,.11)); col=mix(vec3(g),col,1.1); col=mix(col,col*vec3(.97,1.0,1.03),(1.-g)*.5); col=mix(col,col*vec3(1.05,1.,.94),g*.6);
        col*=1.-r2*.62; col=mix(col,vec3(g*.9,g*.25,g*.2),hurt*smoothstep(.08,.5,r2));
        col=pow(col,vec3(1./2.2)); float gr=fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.9898,78.233)))*43758.5453)-.5; col+=gr*.013;
        gl_FragColor=vec4(col,1.);
      }`);
  }

  setSize(w, h, samples, aoTaps) {
    w = Math.max(16, w & ~1); h = Math.max(16, h & ~1); // even, so half-size passes line up exactly
    if (this.w === w && this.h === h && this.samples === samples && this.taps === aoTaps) return;
    this.w = w; this.h = h; this.samples = samples;
    if (this.taps !== aoTaps) { this.taps = aoTaps; this.mAO.defines.NS = aoTaps; this.mAO.needsUpdate = true; }
    if (this.main) { this.main.depthTexture.dispose(); this.main.dispose(); }
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples });
    this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const aw = Math.ceil(w / 2), ah = Math.ceil(h / 2);
    this.aoA.setSize(aw, ah); this.aoB.setSize(aw, ah); this.lin.setSize(aw, ah); this.refA.setSize(aw, ah); this.refB.setSize(aw, ah);
    this.bloom.forEach((p, i) => { const s = 4 << i; p.forEach(t => t.setSize(Math.max(2, w / s | 0), Math.max(2, h / s | 0))); });
    this.raysB.setSize(Math.max(2, w / 4 | 0), Math.max(2, h / 4 | 0)); this.rays.setSize(Math.max(2, w / 4 | 0), Math.max(2, h / 4 | 0));
  }

  draw(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.quad, this.cam); }

  render(scene, camera, o) {
    const r = this.r; r.info.autoReset = false; r.info.reset();
    r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    const depth = this.main.depthTexture;
    this.mAO.uniforms.iP.value.copy(camera.projectionMatrixInverse);
    this.mLin.uniforms.tD.value = depth; this.mLin.uniforms.nf.value.set(camera.near, camera.far); this.draw(this.mLin, this.lin);
    if (this.ao) {
      const u = this.mAO.uniforms;
      u.tD.value = this.lin.texture; u.res.value.set(this.aoA.width, this.aoA.height);
      u.proj.value = camera.projectionMatrix.elements[5] * .5 * this.aoA.height;
      this.draw(this.mAO, this.aoA);
      this.mBlur.uniforms.t.value = this.aoA.texture; this.mBlur.uniforms.dir.value.set(1 / this.aoA.width, 0); this.draw(this.mBlur, this.aoB);
      this.mBlur.uniforms.t.value = this.aoB.texture; this.mBlur.uniforms.dir.value.set(0, 1 / this.aoA.height); this.draw(this.mBlur, this.aoA);
    }
    if (this.ssr) {
      const u = this.mRef.uniforms; u.t.value = this.main.texture; u.tD.value = this.lin.texture; u.P.value.copy(camera.projectionMatrix); u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); u.time.value = o.time % 7; this.draw(this.mRef, this.refA);
      const g = this.mGauss.uniforms; g.t.value = this.refA.texture; g.dir.value.set(.6 / this.refA.width, 0); this.draw(this.mGauss, this.refB); g.t.value = this.refB.texture; g.dir.value.set(0, 1.25 / this.refA.height); this.draw(this.mGauss, this.refA);
    } else if (this.hadRef) { r.setRenderTarget(this.refA); r.setClearAlpha(0); r.clear(); r.setClearAlpha(1); } this.hadRef = this.ssr;
    this.vp = this.vp || new THREE.Matrix4(); const inv = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(), out = this.mOut.uniforms; out.back.value.multiplyMatrices(this.vp, inv); out.mb.value.set(o.blur || 0, o.near || 0, 0); out.tM.value = this.refA.texture; out.tL.value = this.lin.texture; this.vp.copy(inv).invert();
    let src = this.main;
    this.bloom.forEach(([a, b], i) => {
      const d = this.mDown.uniforms; d.t.value = src.texture; d.px.value.set(.5 / src.width * (i ? 1 : 2), .5 / src.height * (i ? 1 : 2)); d.cut.value = i ? 0 : 1.9;
      this.draw(this.mDown, a);
      const g = this.mGauss.uniforms;
      g.t.value = a.texture; g.dir.value.set(1 / a.width, 0); this.draw(this.mGauss, b);
      g.t.value = b.texture; g.dir.value.set(0, 1 / a.height); this.draw(this.mGauss, a);
      src = a;
    });
    const y = this.mRays.uniforms;
    y.t.value = this.main.texture; y.tD.value = depth; y.k.value = o.rays; y.sun.value.copy(o.sunUv);
    if (o.rays > .001) { this.draw(this.mRays, this.rays); const g = this.mGauss.uniforms; for (const k of [1, 2.2]) { g.t.value = this.rays.texture; g.dir.value.set(k / this.rays.width, 0); this.draw(this.mGauss, this.raysB); g.t.value = this.raysB.texture; g.dir.value.set(0, k / this.rays.height); this.draw(this.mGauss, this.rays); } }
    else if (this.hadRays) { r.setRenderTarget(this.rays); r.clear(); }
    this.hadRays = o.rays > .001;
    const u = this.mOut.uniforms;
    u.t.value = this.main.texture; u.tD.value = depth; u.tA.value = this.aoA.texture; u.tR.value = this.rays.texture;
    ['b0', 'b1', 'b2', 'b3'].forEach((k, i) => u[k].value = this.bloom[i][0].texture);
    u.aPx.value.set(1 / this.aoA.width, 1 / this.aoA.height);
    u.ao.value = this.ao ? 1 : 0; u.view.value = this.aoView ? 1 : 0; u.time.value = o.time % 10; u.expo.value = o.expo; u.hurt.value = o.hurt; u.night.value = o.night;
    this.draw(this.mOut, null);
  }
}
