import * as THREE from 'three';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const art = p => (window.ART && window.ART[p]) || './art/' + p;
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Join shapes into one, so each kind of thing is a single draw. Each item: { g, m (matrix), gold, bone }
export function join(items) {
  let n = 0; const L = items.map(it => { const g = it.g.index ? it.g.toNonIndexed() : it.g.clone(); if (it.m) g.applyMatrix4(it.m); if (it.m && it.m.determinant() < 0) { for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; if (!a) continue; const s = a.itemSize, r = a.array; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < s; j++) { const t = r[(i + 1) * s + j]; r[(i + 1) * s + j] = r[(i + 2) * s + j]; r[(i + 2) * s + j] = t; } } } n += g.attributes.position.count; return g; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2), G = new Float32Array(n), B = new Float32Array(n), C = new Float32Array(n); let o = 0;
  L.forEach((g, i) => { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) T.set(g.attributes.uv.array, o * 2); if (g.attributes.gold && items[i].gold === undefined) G.set(g.attributes.gold.array, o); else G.fill(items[i].gold || 0, o, o + c); B.fill(items[i].bone || 0, o, o + c); if (items[i].cape) for (let k = 0; k < c; k++) C[o + k] = items[i].cape(g.attributes.uv.getX(k), g.attributes.uv.getY(k)); o += c; });
  const g = new THREE.BufferGeometry(), A = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s)); A('position', P, 3); A('normal', N, 3); A('uv', T, 2); A('gold', G, 1); A('aBone', B, 1); A('aCape', C, 1); return g;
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
export const U = { tN: { value: null }, uT: { value: 0 } };
// Carved stone with veins, and metal wherever a shape is marked gold. Hurt warriors crack and glow.
export function stone(side, { bones, gone } = {}) {
  const white = side > 0, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: (white ? .85 : 1.25) * (bones ? 1.5 : 1) });
  m.userData.crack = { value: 0 }; m.userData.bones = { value: bones }; m.userData.wind = { value: new THREE.Vector3() }; m.userData.glow = { value: new THREE.Color(0, 0, 0) }; m.userData.gone = { value: 0 };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uCrack: m.userData.crack, uB: m.userData.bones, uWind: m.userData.wind, uGlow: m.userData.glow, uGone: m.userData.gone });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute float gold; varying float vGold; varying vec3 vO; uniform float uT; ${bones ? 'attribute float aBone,aCape; uniform mat4 uB[19]; uniform vec3 uWind; varying float vCape;' : ''}`)
      .replace('#include <beginnormal_vertex>', bones ? 'mat4 bm=uB[int(aBone+.5)]; vec3 objectNormal=mat3(bm)*normal;' : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', bones ? `vec3 transformed=(bm*vec4(position,1.)).xyz; vCape=aCape; if(aCape>0.){ float c=aCape*aCape; transformed+=uWind*c+vec3(sin(uT*3.1+position.y*7.)*.05,0.,sin(uT*4.3+position.x*9.+position.y*5.)*.07)*c; } vGold=gold; vO=position*3.+aBone*3.7;`
        : '#include <begin_vertex>\n vGold=gold; vO=(modelMatrix*vec4(position,0.)).xyz+modelMatrix[3].xyz*.37;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vGold; varying vec3 vO; uniform sampler3D tN; uniform float uCrack,uT,uGone; uniform vec3 uGlow; ${bones ? 'varying float vCape;' : ''} float vein0,chip;`)
      .replace('#include <color_fragment>', `vec3 q=vO*.085; vec2 w0=texture(tN,q).rg; vec2 w1=texture(tN,q*2.3+w0.x*.55).rg; float f=w1.x*.65+w0.x*.35; vein0=1.-abs(f-.5)*2.; vein0=pow(clamp(vein0,0.,1.),${white ? '22.' : '34.'}); float fine=texture(tN,vO*.9).g; chip=fine;
        vec3 st=${white ? 'mix(vec3(.80,.74,.64),vec3(.93,.90,.83),w0.y); st=mix(st,vec3(.34,.29,.25),vein0*.6)' : 'mix(vec3(.012,.012,.017),vec3(.05,.047,.056),w0.y*w0.y); st=mix(st,vec3(.36,.11,.045),vein0*.55)'};
        vec3 mt=${white ? 'vec3(.95,.66,.27)' : 'vec3(.62,.20,.11)'}*(.78+.3*fine); float g=step(.5,vGold)*step(vGold,1.5); diffuseColor.rgb=mix(st,mt,g);
        if(vGold>1.5) diffuseColor.rgb=${white ? 'mix(vec3(.15,.022,.02),vec3(.24,.04,.03),fine)' : 'mix(vec3(.05,.012,.02),vec3(.10,.02,.03),fine)'}*(vGold>2.5?0.:1.);
        if(vGold>2.1&&vGold<2.4) diffuseColor.rgb=${white ? 'mix(vec3(.085,.045,.024),vec3(.20,.115,.06),fine)' : 'mix(vec3(.016,.013,.013),vec3(.06,.046,.042),fine)'};
        if(vGold>2.5&&vGold<3.5) diffuseColor.rgb=${white ? 'vec3(.62,.64,.68)' : 'vec3(.23,.23,.27)'}*(.85+.25*fine);
        ${bones || gone ? 'if(uGone>0.&&fine*.6+w1.y*.4<uGone) discard;' : ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(${white ? '.30' : '.17'}+fine*.16,.24+fine*.2,step(.5,vGold)*step(vGold,1.5)); if(vGold>1.5) roughnessFactor=vGold>2.5?.36+fine*.14:vGold>2.1?.48+fine*.25:.92;`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=step(.5,vGold)*step(vGold,1.5)+step(2.5,vGold)*step(vGold,3.5); ${white ? '' : 'metalnessFactor=max(metalnessFactor,vein0*.6);'}`)
      .replace('#include <emissivemap_fragment>', `${bones || gone ? 'float ck=1.-abs(texture(tN,vO*.23).g-.5)*2.; ck=smoothstep(.93-uCrack*.10,1.,ck)*uCrack*step(vGold,.5); totalEmissiveRadiance+=ck*vec3(3.4,.75,.10)*(1.+.3*sin(uT*5.+vO.y*3.));' : ''} if(vGold>3.5) totalEmissiveRadiance+=${white ? 'vec3(1.2,2.3,4.2)' : 'vec3(4.4,.55,.12)'}; totalEmissiveRadiance+=uGlow*(.25+pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.5)); if(uGone>0.) totalEmissiveRadiance+=vec3(4.,1.1,.2)*smoothstep(uGone+.05,uGone,fine*.6+w1.y*.4);`);
  };
  m.customProgramCacheKey = () => 'stone' + side + !!bones + !!gone; if (bones) m.side = THREE.DoubleSide; return m;
}
export function boneDepth(bones) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = sh => { sh.uniforms.uB = { value: bones }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBone; uniform mat4 uB[19];').replace('#include <begin_vertex>', 'vec3 transformed=(uB[int(aBone+.5)]*vec4(position,1.)).xyz;'); }; d.customProgramCacheKey = () => 'bonedepth'; return d; }
