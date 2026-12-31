import * as THREE from 'three';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const art = p => (window.ART && window.ART[p]) || './art/' + p;
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Join shapes into one, so each kind of thing is a single draw. Each item: { g, m (matrix), gold, bone }
export function join(items) {
  let n = 0; const L = items.map(it => { const g = it.g.index ? it.g.toNonIndexed() : it.g.clone(); if (it.m) g.applyMatrix4(it.m); if (it.m && it.m.determinant() < 0) { for (const k of ['position', 'normal', 'uv', 'gold']) { const a = g.attributes[k]; if (!a) continue; const s = a.itemSize, r = a.array; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < s; j++) { const t = r[(i + 1) * s + j]; r[(i + 1) * s + j] = r[(i + 2) * s + j]; r[(i + 2) * s + j] = t; } } } n += g.attributes.position.count; return g; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2), G = new Float32Array(n), B = new Float32Array(n), C = new Float32Array(n); let o = 0;
  L.forEach((g, i) => { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) T.set(g.attributes.uv.array, o * 2); if (g.attributes.occ) C.set(g.attributes.occ.array, o); if (g.attributes.gold && typeof items[i].gold !== 'number') G.set(g.attributes.gold.array, o); else G.fill(items[i].gold || 0, o, o + c); B.fill(items[i].bone || 0, o, o + c); if (items[i].cape) for (let k = 0; k < c; k++) C[o + k] = items[i].cape(g.attributes.uv.getX(k), g.attributes.uv.getY(k)); o += c; });
  const g = new THREE.BufferGeometry(), A = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s)); A('position', P, 3); A('normal', N, 3); A('uv', T, 2); A('gold', G, 1); A('aBone', B, 1); A('aCape', C, 1); return weld(g);
}
// Points that are the same in every way become one, so the graphics chip works each out once.
function weld(g) {
  const L = Object.values(g.attributes), n = L[0].count, size = 1 << Math.ceil(Math.log2(n * 2 + 2)), tab = new Int32Array(size).fill(-1), I = new Uint32Array(n), src = new Uint32Array(n), Z = L.map(a => { const r = a.array, q = new Int32Array(r.length); for (let i = 0; i < r.length; i++) q[i] = Math.round(r[i] * (a === g.attributes.normal ? 500 : 20000)); return [q, a.itemSize]; }); let c = 0;
  for (let i = 0; i < n; i++) { let h = 17; for (const [q, s] of Z) for (let k = 0; k < s; k++) h = Math.imul(h ^ q[i * s + k], 0x5bd1e995) ^ h >>> 13; h = (h ^ h >>> 15) & size - 1; for (;;) { const t = tab[h]; if (t < 0) { tab[h] = c; src[c] = i; I[i] = c++; break; } const o = src[t]; let same = true; for (const [q, s] of Z) { for (let k = 0; k < s; k++) if (q[o * s + k] !== q[i * s + k]) { same = false; break; } if (!same) break; } if (same) { I[i] = t; break; } h = h + 1 & size - 1; } }
  const w = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, r = new Float32Array(c * s); for (let i = 0; i < c; i++) for (let j = 0; j < s; j++) r[i * s + j] = a.array[src[i] * s + j]; w.setAttribute(k, new THREE.BufferAttribute(r, s)); } w.setIndex(new THREE.BufferAttribute(I, 1)); return w;
}
const E0 = new THREE.Euler(), Q0 = new THREE.Quaternion();
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q0.setFromEuler(E0.set(rx, ry, rz)).clone(), new THREE.Vector3(sx, sy, sz));
// Lay a photo flat on every face, by the way it points.
export function boxUV(g, s) { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); const [a, b] = y > x && y > z ? [p.getX(i), p.getZ(i)] : x > z ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; u[i * 2] = a / s; u[i * 2 + 1] = b / s; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }

// A small block of tiling noise. Marble veins, flames and dust all read from it.
export function noise3() {
  const n = 48, r = rng(7), oct = [6, 12, 24].map(c => ({ c, v: Float32Array.from({ length: c ** 3 }, r) })), d = new Uint8Array(n ** 3 * 2), w = [.55, .3, .15];
  const at = (o, x, y, z) => { const c = o.c, X = x * c, Y = y * c, Z = z * c, i = X | 0, j = Y | 0, k = Z | 0, s = t => t * t * (3 - 2 * t), a = s(X - i), b = s(Y - j), e = s(Z - k), g = (p, q, t) => o.v[((p % c) * c + q % c) * c + t % c], l = lerp; return l(l(l(g(i, j, k), g(i + 1, j, k), a), l(g(i, j + 1, k), g(i + 1, j + 1, k), a), b), l(l(g(i, j, k + 1), g(i + 1, j, k + 1), a), l(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), a), b), e); };
  let q = 0; for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, t = z / n; let a = 0; for (let i = 0; i < 3; i++) a += w[i] * at(oct[i], u, v, t); d[q++] = a * 255; d[q++] = 255 * at(oct[1], (u + .37) % 1, (v + .71) % 1, (t + .13) % 1); }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export const U = { tN: { value: null }, uT: { value: 0 }, uCov: { value: new THREE.Vector4(0, 0, 0, 0) } }; // uCov: what has settled on everything that faces up, and how much
// Everything a side is made of. Board pieces are polished marble or obsidian; on warriors the same colours become steel plate.
// The shape says which material goes where: 0 stone or plate, 1 trim, 2 cloth, 2.2 leather, 2.35 wood, 3 steel, 3.15 steel with inlay, 3.3 dark iron, 4 light.
export function stone(side, { bones, gone } = {}) {
  const white = side > 0, worn = !!(bones || gone), m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: worn ? (white ? 1.35 : 1.9) : white ? 1.05 : 1.5 });
  m.userData.crack = { value: 0 }; m.userData.bones = { value: bones }; m.userData.wind = { value: new THREE.Vector3() }; m.userData.glow = { value: new THREE.Color(0, 0, 0) }; m.userData.gone = { value: 0 };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uCrack: m.userData.crack, uB: m.userData.bones, uWind: m.userData.wind, uGlow: m.userData.glow, uGone: m.userData.gone });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute float gold,aCape; varying float vGold,vOcc; varying vec3 vO; varying vec2 vT; uniform float uT; ${bones ? 'attribute float aBone; uniform mat4 uB[19]; uniform vec3 uWind;' : ''}`)
      .replace('#include <beginnormal_vertex>', bones ? 'mat4 bm=uB[int(aBone+.5)]; vec3 objectNormal=mat3(bm)*normal;' : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', bones ? `vec3 transformed=(bm*vec4(position,1.)).xyz; if(aCape>0.){ float c=aCape*aCape; transformed+=uWind*c+vec3(sin(uT*3.1+position.y*7.)*.05,0.,sin(uT*4.3+position.x*9.+position.y*5.)*.07)*c; } vOcc=0.; vT=uv; vGold=gold; vO=position*3.+aBone*3.7;`
        : gone ? '#include <begin_vertex>\n vOcc=0.; vT=uv; vGold=gold; vO=position*3.;' : '#include <begin_vertex>\n vOcc=aCape; vT=uv; vGold=gold; vO=(modelMatrix*vec4(position,0.)).xyz+modelMatrix[3].xyz*.37;');
    const wt = (a, b) => white ? a : b;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vGold,vOcc; varying vec3 vO; varying vec2 vT; uniform sampler3D tN; uniform float uCrack,uT,uGone; uniform vec3 uGlow; float rgh,mtl,bmp,inl;`)
      .replace('#include <color_fragment>', `float k=vGold, px=length(fwidth(vViewPosition)), near=1.-smoothstep(.0012,.0060,px${worn ? '' : '*.25'}); vec2 w0=texture(tN,vO*.085).rg; float fine=texture(tN,vO*.9).g; vec3 cl; mtl=0.; bmp=0.; inl=0.;
        float wear=clamp(length(fwidth(vNormal))/max(px,1e-5)*${worn ? '.0042' : '.03'},0.,1.)*(1.-smoothstep(.0015,.005,px${worn ? '' : '*.12'}));
        if(k<.5){ ${worn ? `float s=texture(tN,vO*vec3(8.,1.1,8.)).g, pit=texture(tN,vO*5.).r; cl=${wt('mix(vec3(.50,.48,.45),vec3(.78,.76,.72),fine*.6+w0.y*.4)', 'mix(vec3(.050,.050,.062),vec3(.135,.125,.14),fine*.6+w0.y*.4)')}*(.80+.35*s); rgh=${wt('.30', '.27')}+.22*fine+.12*(s-.5); mtl=1.; bmp=(pit*.6+s*.4)*.00022; cl=mix(cl,${wt('vec3(.95,.92,.86)', 'vec3(.42,.38,.38)')},wear*.7); rgh-=wear*.10;`
    : `vec2 w1=texture(tN,vO*.19+w0.xyx*.30).rg; float f=w1.x*.62+w0.x*.38, v0=pow(clamp(1.-abs(f-.5)*2.,0.,1.),${wt('30.', '40.')}), v1=pow(clamp(1.-abs(w1.y-.5)*2.,0.,1.),30.)*smoothstep(.40,.60,w0.y);
          cl=${wt('mix(vec3(.76,.71,.63),vec3(.93,.905,.85),smoothstep(.2,.75,w0.y)); cl=mix(cl,vec3(.30,.27,.26),v0*.62); cl=mix(cl,vec3(.52,.40,.24),v1*.42)', 'mix(vec3(.007,.007,.010),vec3(.040,.036,.046),w0.y*w0.y); cl=mix(cl,vec3(.17,.165,.185),v0*.55); cl=mix(cl,vec3(.085,.08,.095),v1*.4)')}; rgh=${wt('.13', '.09')}+.12*fine*fine+v0*.15; mtl=0.; cl*=.94+.12*fine; cl=mix(cl,${wt('vec3(.97,.95,.90)', 'vec3(.12,.11,.12)')},wear*.35);`} }
        else if(k<1.5){ float s=texture(tN,vO*${worn ? '4.' : '1.6'}).g; cl=${wt('mix(vec3(.72,.42,.13),vec3(1.,.74,.34),fine*.7+s*.3)', 'mix(vec3(.40,.105,.055),vec3(.80,.31,.17),fine*.7+s*.3)')}; mtl=1.; rgh=.20+.24*s; bmp=s*.0002; cl=mix(cl,${wt('vec3(1.,.88,.58)', 'vec3(1.,.55,.36)')},wear*.6); }
        else if(k<2.1){ vec3 g=vO*230.; float weave=sin(g.x+g.z*.6)*sin(g.y); cl=${wt('mix(vec3(.16,.018,.018),vec3(.30,.040,.030),fine)', 'mix(vec3(.055,.010,.018),vec3(.13,.020,.030),fine)')}*(1.+.18*weave*near); rgh=.86; bmp=weave*.00012; }
        else if(k<2.28){ float g=texture(tN,vO*6.).r, h=texture(tN,vO*2.3).g; cl=${wt('mix(vec3(.036,.018,.010),vec3(.135,.068,.035),h*.7+g*.3)', 'mix(vec3(.013,.011,.011),vec3(.058,.045,.042),h*.7+g*.3)')}; rgh=.44+.30*g; bmp=(g+h*.5)*.0009; cl=mix(cl,cl*2.2,wear*.5); }
        else if(k<2.6){ float a=texture(tN,vO*vec3(7.,.45,7.)).r, b=texture(tN,vO*vec3(2.4,.22,2.4)).g, g=abs(fract(a*2.6+b*2.2)-.5)*2.; cl=${wt('mix(vec3(.085,.032,.012),vec3(.33,.150,.058),g*.6+b*.4)', 'mix(vec3(.018,.010,.009),vec3(.085,.036,.024),g*.6+b*.4)')}; rgh=.26+.20*g; bmp=g*.00018; }
        else if(k<3.5){ float s=texture(tN,vO*vec3(11.,.6,11.)).g, t=texture(tN,vO*3.1).r; bool ir=k>3.22; cl=ir?${wt('mix(vec3(.17,.175,.19),vec3(.30,.30,.32),t)', 'mix(vec3(.055,.055,.065),vec3(.12,.115,.125),t)')}:${wt('mix(vec3(.62,.64,.68),vec3(.88,.90,.93),s*.6+t*.4)', 'mix(vec3(.20,.20,.24),vec3(.40,.39,.43),s*.6+t*.4)')}; mtl=1.; rgh=(ir?.36:.23)+.20*s+.10*t; bmp=(ir?t*.0006:s*.00010); cl=mix(cl,${wt('vec3(1.)', 'vec3(.72,.68,.68)')},wear*.6);
          if(k>3.08&&k<3.22){ float y=vT.y*1.6, x=vT.x*2.-1., a=sin(y*3.1416)*.52, d=min(abs(x-a),abs(x+a)), c=length(vec2(x,(fract(y+.5)-.5)*2.2)); d=min(d,abs(c-.20)); float w=fwidth(d)+.05; inl=1.-smoothstep(.10,.10+w,d); inl*=smoothstep(1.,.93,abs(x)); cl=mix(cl*.55,${wt('vec3(1.,.72,.30)', 'vec3(.95,.36,.18)')},inl); rgh=mix(rgh+.12,.22,inl); bmp+=inl*.0004; } }
        else { cl=vec3(0.); rgh=.1; }
        float grime=${worn ? 'texture(tN,vO*.33).r' : 'fine'}; cl*=mix(1.,.72+.45*grime,${worn ? '.9' : '.25'}); float occ=clamp(vOcc,0.,1.); cl*=1.-occ*${wt('.62', '.4')}; rgh+=occ*.22; diffuseColor.rgb=cl;
        ${worn ? 'if(uGone>0.&&fine*.6+w0.y*.4<uGone) discard;' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rgh,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mtl;')
      .replace('#include <normal_fragment_maps>', `if(near>0.&&bmp!=0.){ float h=bmp*near*${worn ? '1.' : '4.'}; vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),R1=cross(b,normal),R2=cross(normal,a); float d=dot(a,R1); vec3 g=sign(d)*(dFdx(h)*R1+dFdy(h)*R2); normal=normalize(abs(d)*normal-g); }`)
      .replace('#include <emissivemap_fragment>', `${worn ? 'float ck=1.-abs(texture(tN,vO*.23).g-.5)*2.; ck=smoothstep(.93-uCrack*.10,1.,ck)*uCrack*step(vGold,.5); totalEmissiveRadiance+=ck*vec3(3.4,.75,.10)*(1.+.3*sin(uT*5.+vO.y*3.));' : ''} if(vGold>3.6) totalEmissiveRadiance+=${wt('vec3(.5,1.3,2.8)', 'vec3(3.0,.38,.08)')}*(.35+pow(abs(dot(normalize(vNormal),normalize(vViewPosition))),2.)); totalEmissiveRadiance+=uGlow*(.25+pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.5)); if(uGone>0.) totalEmissiveRadiance+=vec3(4.,1.1,.2)*smoothstep(uGone+.05,uGone,fine*.6+w0.y*.4);`);
  };
  m.customProgramCacheKey = () => 'stone2' + side + !!bones + !!gone; if (bones) m.side = THREE.DoubleSide; return m;
}
export function boneDepth(bones) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = sh => { sh.uniforms.uB = { value: bones }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBone; uniform mat4 uB[19];').replace('#include <begin_vertex>', 'vec3 transformed=(uB[int(aBone+.5)]*vec4(position,1.)).xyz;'); }; d.customProgramCacheKey = () => 'bonedepth'; return d; }
