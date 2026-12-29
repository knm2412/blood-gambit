// The chess pieces: turned and carved stone, each a few metres tall.
import * as THREE from 'three';
import { join, M, clamp } from 'bg/util';

// Outline of a turned piece. 'g' after a point marks the band up to the next point as gold.
class Path {
  constructor() { this.p = []; this.g = []; this.gold = 0; }
  l(...a) { for (let i = 0; i < a.length; i += 2) { this.p.push([a[i], a[i + 1]]); this.g.push(this.gold); } return this; }
  c(cr, cy, r, y, n = 10) { const [r0, y0] = this.p[this.p.length - 1]; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; this.l(u * u * r0 + 2 * u * t * cr + t * t * r, u * u * y0 + 2 * u * t * cy + t * t * y); } return this; }
  bead(r, y0, y1, out, gold = 0, n = 6) { const was = this.gold; this.l(r, y0); this.gold = gold; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; this.l(r + Math.cos(a) * out, (y0 + y1) / 2 + Math.sin(a) * (y1 - y0) / 2); } this.gold = was; return this.l(r, y1); }
  ball(y, r, a0, a1, n = 14) { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; this.l(Math.max(0, Math.cos(a) * r), y + Math.sin(a) * r); } return this; }
  make(seg = 36) { const g = new THREE.LatheGeometry(this.p.map(q => new THREE.Vector2(...q)), seg), n = this.p.length, G = new Float32Array(g.attributes.position.count); for (let i = 0; i < G.length; i++) G[i] = this.g[i % n]; g.setAttribute('gold', new THREE.BufferAttribute(G, 1)); return g; }
}
const foot = (R, k = 1) => new Path().l(0, 0, R * .96, 0).l(R, .05).bead(R, .06, .30 * k, .07).l(R * .95, .32 * k).bead(R * .93, .34 * k, .42 * k, .045, 1).c(R * .92, .62 * k, R * .74, .72 * k).bead(R * .72, .72 * k, .86 * k, .06);

// ---- sculpting: shapes melted together, then skinned with a mesh ----
const V = (x, y, z) => [x, y, z], hyp = Math.hypot, mix = (a, b, t) => a + (b - a) * t;
const cap = (p, a, b, r0, r1, sx = 1) => { const px = p[0] * sx - a[0], py = p[1] - a[1], pz = p[2] - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hyp(px - bx * h, py - by * h, pz - bz * h) - mix(r0, r1, h); };
const sm = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }, cut = (a, b, k) => -sm(-a, b, k);
function skin(f, lo, hi, s) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), D = new Float32Array(n[0] * n[1] * n[2]), at = (i, j, k) => i + n[0] * (j + n[1] * k);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) D[at(i, j, k)] = f(V(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s));
  const id = new Int32Array(D.length).fill(-1), P = [], I = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = [0, 0, 0], b = [0, 0, 0]; a[(ax + 1) % 3] = b[(ax + 1) % 3] = u; a[(ax + 2) % 3] = b[(ax + 2) % 3] = v; b[ax] = 1; const d0 = D[at(i + a[0], j + a[1], k + a[2])], d1 = D[at(i + b[0], j + b[1], k + b[2])]; if (d0 < 0 === d1 < 0) continue; const t = d0 / (d0 - d1); x += mix(a[0], b[0], t); y += mix(a[1], b[1], t); z += mix(a[2], b[2], t); c++; }
    if (c) { id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s); }
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let ax = 0; ax < 3; ax++) {
    const o = [0, 0, 0]; o[ax] = 1; const d0 = D[at(i, j, k)], d1 = D[at(i + o[0], j + o[1], k + o[2])]; if (d0 < 0 === d1 < 0) continue; const u = [0, 0, 0], v = [0, 0, 0]; u[(ax + 1) % 3] = 1; v[(ax + 2) % 3] = 1;
    const q = [id[at(i - u[0] - v[0], j - u[1] - v[1], k - u[2] - v[2])], id[at(i - v[0], j - v[1], k - v[2])], id[at(i, j, k)], id[at(i - u[0], j - u[1], k - u[2])]]; if (q.some(z => z < 0)) continue; if (d0 < 0) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const g = new THREE.BufferGeometry(), N = new Float32Array(P.length), e = s * .5; for (let i = 0; i < P.length; i += 3) { const p = [P[i], P[i + 1], P[i + 2]], d = a => { const A = p.slice(), B = p.slice(); A[a] += e; B[a] -= e; return f(A) - f(B); }, x = d(0), y = d(1), z = d(2), L = hyp(x, y, z) || 1; N[i] = x / L; N[i + 1] = y / L; N[i + 2] = z / L; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); return g;
}
// A horse, looking along +z.
function horse(p) {
  const x = Math.abs(p[0]), q = [x, p[1], p[2]]; let d = cap(q, V(0, 1.0, .02), V(0, 2.0, -.22), .74, .60, 1.08);
  d = sm(d, cap(q, V(0, 2.0, -.22), V(0, 3.05, -.16), .60, .43, 1.12), .25); d = sm(d, cap(q, V(0, 3.05, -.16), V(0, 3.62, .1), .42, .34, 1.2), .2);
  d = sm(d, cap(q, V(0, 1.45, .42), V(0, 1.15, .4), .34, .4, .9), .3); // breast
  d = sm(d, cap(q, V(0, 3.52, .2), V(0, 2.92, .92), .36, .235, 1.18), .16); d = sm(d, cap(q, V(0, 2.92, .92), V(0, 2.72, 1.14), .235, .215, 1.08), .1); d = sm(d, cap(q, V(.13, 3.18, .3), V(.1, 2.98, .52), .27, .17), .12); // jaw and muzzle
  d = sm(d, cap(q, V(.2, 3.52, .44), V(.17, 3.22, .78), .10, .05), .09); // brow
  d = cut(d, cap(q, V(.33, 3.42, .52), V(.33, 3.38, .58), .085, .075), .05); d = sm(d, hyp(x - .275, p[1] - 3.405, p[2] - .54) - .078, .015); // eyes
  d = cut(d, cap(q, V(.17, 2.80, 1.24), V(.21, 2.86, 1.18), .05, .035), .04); // nostrils
  d = cut(d, cap(q, V(.30, 2.80, .80), V(.05, 2.60, 1.30), .022, .03), .035); d = cut(d, cap(q, V(.36, 3.05, .12), V(.30, 3.5, .1), .03, .03), .1); // mouth, cheek line
  let e = cap(q, V(.17, 3.86, .06), V(.22, 4.32, .10), .125, .02); e = cut(e, cap(q, V(.19, 3.98, .17), V(.225, 4.28, .16), .06, .01), .02); d = sm(d, e, .06);
  const w = Math.sin(p[1] * 11 + p[2] * 5) * .035, m = Math.min(cap(q, V(0, 3.98, .12), V(0, 3.66, -.42), .10, .15, 1.25), cap(q, V(0, 3.66, -.42), V(0, 2.7, -.72), .15, .17, 1.25), cap(q, V(0, 2.7, -.72), V(0, 1.7, -.86), .17, .12, 1.25)) + w; // mane
  d = sm(d, m, .05); d = sm(d, cap(q, V(.03, 4.0, .16), V(.02, 3.72, .46), .075, .03) + w * .6, .04); return Math.max(d, .86 - p[1]);
}
const slot = f => { const g = new THREE.LatheGeometry(f, 48); return g; };
function mitre(p) { // bishop's hat with its slanted cut
  const r = hyp(p[0], p[2]), y = p[1]; const t = clamp(y / 1.25, 0, 1), R = .50 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t * 1.72 - .72), 2.1))) + .0; let d = (r - R) * .8; d = Math.max(d, -y, y - 1.25); const a = (p[2] * .62 + (y - .98) * .78); return cut(d, Math.max(Math.abs(a) - .045, -p[2] - .06), .02);
}
function crossGeo() { const s = new THREE.Shape(), w = .1, W = .19; s.moveTo(-W, 0); s.quadraticCurveTo(-w * .7, .3, -w, .36); s.quadraticCurveTo(-.25, .34, -.38, .26); s.lineTo(-.38, .66); s.quadraticCurveTo(-.25, .58, -w, .56); s.quadraticCurveTo(-w * .8, .7, -W, .92); s.lineTo(W, .92); s.quadraticCurveTo(w * .8, .7, w, .56); s.quadraticCurveTo(.25, .58, .38, .66); s.lineTo(.38, .26); s.quadraticCurveTo(.25, .34, w, .36); s.quadraticCurveTo(w * .7, .3, W, 0); const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -.05); return g; }

export const HEAD = {}; // small shapes the warriors' helmets borrow
export function buildPieces() {
  HEAD.horse = skin(horse, V(-.72, .8, -1.12), V(.72, 4.42, 1.45), .056); HEAD.mitre = skin(mitre, V(-.6, -.05, -.6), V(.6, 1.32, .6), .045); HEAD.cross = crossGeo();
  const G = [null];
  G[1] = join([{ g: foot(.92).c(.34, 1.0, .33, 1.72).bead(.36, 1.74, 1.9, .16, 1).l(.3, 1.93).ball(2.36, .5, -.95, Math.PI / 2).make() }]);
  G[2] = join([{ g: foot(1.05).c(.8, .92, .6, .98).l(0, 1.0).make() }, { g: HEAD.horse, gold: 0 }]);
  G[3] = join([{ g: foot(1.02).c(.36, 1.2, .33, 2.62).bead(.36, 2.64, 2.8, .2, 1).l(.36, 2.82).bead(.32, 2.84, 2.96, .1).l(.3, 3.0, .34, 3.04, 0, 3.05).make() }, { g: HEAD.mitre, m: M(0, 3.0, 0, 0, 0, 0, 1.06) }, { g: new THREE.SphereGeometry(.14, 20, 14), m: M(0, 4.42, 0), gold: 1 }]);
  const rk = [{ g: foot(1.12, 1.1).c(.66, 1.15, .66, 2.3).bead(.68, 2.32, 2.46, .1, 1).c(.72, 2.6, .92, 2.72).l(.94, 2.76, .94, 3.2, .92, 3.22, .66, 3.22, .64, 3.2, .64, 2.98, 0, 2.96).make() }];
  for (let i = 0; i < 6; i++) { const s = new THREE.Shape(), a = Math.PI / 3 * i, h = .33; s.absarc(0, 0, .94, a - h, a + h, false); s.absarc(0, 0, .64, a + h, a - h, true); const g = new THREE.ExtrudeGeometry(s, { depth: .36, bevelEnabled: true, bevelSize: .018, bevelThickness: .03, bevelSegments: 2, curveSegments: 8 }); g.rotateX(-Math.PI / 2); rk.push({ g, m: M(0, 3.2, 0) }); }
  G[4] = join(rk); HEAD.tower = join(rk.slice(1));
  const cr = [{ g: foot(1.14, 1.05).c(.4, 1.3, .36, 3.35).bead(.4, 3.38, 3.56, .24, 1).l(.36, 3.6).bead(.34, 3.62, 3.76, .12).l(.32, 3.8).c(.36, 4.2, .62, 4.62).l(.62, 4.68, .5, 4.7).ball(4.62, .5, .2, Math.PI / 2, 10).make() }], crown = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; crown.push({ g: new THREE.ConeGeometry(.115, .42, 10), m: M(Math.sin(a) * .56, 4.8, Math.cos(a) * .56, Math.cos(a) * .22, 0, -Math.sin(a) * .22), gold: 1 }, { g: new THREE.SphereGeometry(.062, 10, 8), m: M(Math.sin(a) * .605, 5.03, Math.cos(a) * .605), gold: 1 }); }
  G[5] = join([...cr, ...crown, { g: new THREE.SphereGeometry(.17, 20, 14), m: M(0, 5.22, 0), gold: 1 }]); HEAD.crown = join(crown);
  G[6] = join([{ g: foot(1.18, 1.1).c(.46, 1.4, .42, 3.7).bead(.46, 3.72, 3.92, .26, 1).l(.42, 3.96).bead(.4, 3.98, 4.12, .13).l(.38, 4.16).c(.4, 4.6, .66, 5.02).bead(.62, 5.02, 5.14, .07, 1).c(.5, 5.34, .14, 5.42).l(0, 5.43).make() }, { g: HEAD.cross, m: M(0, 5.36, 0, 0, 0, 0, .95), gold: 1 }]);
  for (const g of G) if (g) g.computeBoundingSphere(); return G;
}
export const TALL = [0, 2.9, 4.35, 4.6, 3.6, 5.4, 6.3];
