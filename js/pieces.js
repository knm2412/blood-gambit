// The chess pieces: turned and carved stone, each a few metres tall.
import * as THREE from 'three';
import { join, M, clamp } from 'bg/util';
import { crease } from 'bg/forge';

// Outline of a turned piece. 'g' after a point marks the band up to the next point as gold.
class Path {
  constructor() { this.p = []; this.g = []; this.gold = 0; }
  l(...a) { for (let i = 0; i < a.length; i += 2) { this.p.push([a[i], a[i + 1]]); this.g.push(this.gold); } return this; }
  c(cr, cy, r, y, n = 10) { const [r0, y0] = this.p[this.p.length - 1]; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; this.l(u * u * r0 + 2 * u * t * cr + t * t * r, u * u * y0 + 2 * u * t * cy + t * t * y); } return this; }
  bead(r, y0, y1, out, gold = 0, n = 6) { const was = this.gold; this.l(r, y0); this.gold = gold; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; this.l(r + Math.cos(a) * out, (y0 + y1) / 2 + Math.sin(a) * (y1 - y0) / 2); } this.gold = was; return this.l(r, y1); }
  ball(y, r, a0, a1, n = 14) { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; this.l(Math.max(0, Math.cos(a) * r), y + Math.sin(a) * r); } return this; }
  // flute: [count, from, to, depth] carves upright grooves into the stem. Hollows are remembered so they stay darker.
  make(seg = 44, flute) {
    for (let i = 1; i < this.p.length - 1;) { const [a, b, c] = [this.p[i - 1], this.p[i], this.p[i + 1]], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, off = Math.abs((b[0] - a[0]) * dy - (b[1] - a[1]) * dx) / l; if (off < .0055 && this.g[i] === this.g[i - 1] && this.g[i] === this.g[i + 1] && l < (flute ? .5 : .9)) { this.p.splice(i, 1); this.g.splice(i, 1); i++; } else i++; } // points that hardly bend the outline go
    const p = this.p, n = p.length, near = p.map(([r, y]) => { let up = 0, dn = 0; for (const [R, Y] of p) { const d = Y - y, l = Math.hypot(R - r, d); if (l < .02 || l > .9) continue; const s = Math.max(0, (R - r) / l) * (1 - l / .9); if (d > 0) up = Math.max(up, s); else dn = Math.max(dn, s); } return Math.min(1, (up + dn) * .75); });
    if (flute) seg = flute[0] * 4; const g = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg), c = g.attributes.position.count, G = new Float32Array(c), A = new Float32Array(c), P = g.attributes.position; for (let i = 0; i < c; i++) { G[i] = this.g[i % n]; A[i] = near[i % n]; if (flute) { const y = P.getY(i), k = clamp((y - flute[1]) / .18, 0, 1) * clamp((flute[2] - y) / .18, 0, 1); if (k > 0) { const h = Math.pow(Math.abs(Math.cos(Math.atan2(P.getX(i), P.getZ(i)) * flute[0] / 2)), .8) * Math.sqrt(k), f = 1 - flute[3] * h; P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); A[i] = Math.min(1, A[i] + h * .35); } } }
    g.attributes.uv.array.fill(0); g.setAttribute('gold', new THREE.BufferAttribute(G, 1)); g.setAttribute('occ', new THREE.BufferAttribute(A, 1)); return crease(g, 30); }
}
const foot = (R, k = 1) => new Path().l(0, 0, R * .97, 0).l(R, .03, R, .07).bead(R * .985, .08 * k, .30 * k, .065, 0, 7).l(R * .955, .31 * k, R * .955, .345 * k, R * .925, .35 * k).bead(R * .925, .355 * k, .44 * k, .042, 1, 5).l(R * .90, .445 * k, R * .90, .47 * k).c(R * .89, .65 * k, R * .745, .70 * k, 12).l(R * .745, .725 * k, R * .71, .73 * k).bead(R * .71, .735 * k, .86 * k, .062, 0, 6).l(R * .68, .865 * k);
const beads = (n, r, s, y) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return { g: new THREE.SphereGeometry(s, 6, 4), m: M(Math.sin(a) * r, y, Math.cos(a) * r), gold: 1 }; });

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
  const lk = p[1] * 7.5 + p[2] * 9 + Math.sin(p[1] * 3.1) * .8, w = (Math.abs(Math.sin(lk)) - .62) * .085 + Math.sin(lk * 2.3 + x * 9) * .012, m = Math.min(cap(q, V(0, 3.98, .12), V(0, 3.66, -.42), .10, .15, 1.25), cap(q, V(0, 3.66, -.42), V(0, 2.7, -.72), .15, .17, 1.25), cap(q, V(0, 2.7, -.72), V(0, 1.7, -.86), .17, .12, 1.25)) + w; // mane
  d = sm(d, m, .05); d = sm(d, cap(q, V(.03, 4.0, .16), V(.02, 3.72, .46), .075, .03) + w * .6, .04); return Math.max(d - strap(q) * .022, .86 - p[1]);
}
// The bridle: 1 inside a strap, 0 away from it.
function strap(q) { const y = q[1] - 3.52, z = q[2] - .2, t = y * -.64 + z * .768, h = y * .768 + z * .64, f = Math.min(Math.abs(t - .70) - .042, h > -.42 && t < .1 ? Math.abs(t + .01) - .040 : 9, t > -.02 && t < .72 ? Math.abs(h - .02 + t * .10) - .034 : 9, hyp(t - .70, h + .05) - .085, hyp(t, h - .02) - .085); return clamp(.5 - f / .10, 0, 1); }
const slot = f => { const g = new THREE.LatheGeometry(f, 48); return g; };
function mitre(p) { // bishop's hat with its slanted cut
  const r = hyp(p[0], p[2]), y = p[1]; const t = clamp(y / 1.25, 0, 1), R = .50 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t * 1.72 - .72), 2.1))) + .0; let d = (r - R) * .8; d = Math.max(d, -y, y - 1.25); const a = (p[2] * .62 + (y - .98) * .78); return cut(d, Math.max(Math.abs(a) - .045, -p[2] - .06), .02);
}
function crossGeo() { const s = new THREE.Shape(), w = .1, W = .19; s.moveTo(-W, 0); s.quadraticCurveTo(-w * .7, .3, -w, .36); s.quadraticCurveTo(-.25, .34, -.38, .26); s.lineTo(-.38, .66); s.quadraticCurveTo(-.25, .58, -w, .56); s.quadraticCurveTo(-w * .8, .7, -W, .92); s.lineTo(W, .92); s.quadraticCurveTo(w * .8, .7, w, .56); s.quadraticCurveTo(.25, .58, .38, .66); s.lineTo(.38, .26); s.quadraticCurveTo(.25, .34, w, .36); s.quadraticCurveTo(w * .7, .3, W, 0); const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -.05); return g; }

export const HEAD = {}; // small shapes the warriors' helmets borrow
export function buildPieces() {
  HEAD.horse = skin(horse, V(-.72, .8, -1.12), V(.72, 4.42, 1.45), .046); HEAD.mitre = skin(mitre, V(-.6, -.05, -.6), V(.6, 1.32, .6), .046); HEAD.cross = crease(crossGeo(), 40); { const p = HEAD.horse.attributes.position, G = new Float32Array(p.count); for (let i = 0; i < p.count; i++) G[i] = strap(V(Math.abs(p.getX(i)), p.getY(i), p.getZ(i))); HEAD.horse.setAttribute('gold', new THREE.BufferAttribute(G, 1)); }
  const G = [null];
  G[1] = join([{ g: foot(.92).c(.36, 1.0, .315, 1.66, 9).l(.35, 1.665, .35, 1.70).bead(.36, 1.705, 1.87, .175, 1, 7).l(.36, 1.88, .33, 1.885, .33, 1.92, .29, 1.93).ball(2.37, .5, -.93, Math.PI / 2, 15).make(44) }]);
  G[2] = join([{ g: foot(1.05).c(.8, .92, .6, .98).l(0, 1.0).make() }, { g: HEAD.horse }, ...beads(26, .80, .035, .915)]);
  G[3] = join([{ g: foot(1.02).c(.40, 1.15, .315, 2.52, 11).l(.35, 2.53, .35, 2.57).bead(.36, 2.575, 2.76, .215, 1, 7).l(.36, 2.77, .33, 2.775, .33, 2.80).bead(.33, 2.805, 2.94, .105, 0, 6).l(.29, 2.95, .29, 2.98, .36, 3.0, .36, 3.03, 0, 3.05).make(60, [14, 1.12, 2.44, .085]) }, { g: HEAD.mitre, m: M(0, 3.0, 0, 0, 0, 0, 1.06) }, { g: new THREE.TorusGeometry(.40, .032, 10, 44), m: M(0, 3.07, 0, Math.PI / 2, 0, 0), gold: 1 }, { g: new THREE.SphereGeometry(.13, 24, 18), m: M(0, 4.45, 0), gold: 1 }, { g: new THREE.TorusGeometry(.085, .028, 8, 24), m: M(0, 4.335, 0, Math.PI / 2, 0, 0), gold: 1 }]);
  const rk = [{ g: foot(1.12, 1.1).c(.70, 1.12, .665, 1.55, 8).l(.665, 1.56, .64, 1.57, .64, 1.60, .665, 1.61, .66, 1.98, .635, 1.99, .635, 2.02, .66, 2.03, .665, 2.28, .70, 2.29, .70, 2.32).bead(.69, 2.325, 2.47, .105, 1, 7).l(.70, 2.48, .70, 2.51).c(.73, 2.66, .92, 2.71, 7).l(.95, 2.72, .95, 2.79, .925, 2.80, .925, 3.10, .95, 3.11, .95, 3.20, .93, 3.22, .66, 3.22, .64, 3.2, .64, 2.98, 0, 2.96).make(48) }];
  for (let i = 0; i < 6; i++) { const s = new THREE.Shape(), a = Math.PI / 3 * i, h = .33; s.absarc(0, 0, .925, a - h, a + h, false); s.absarc(0, 0, .655, a + h, a - h, true); const g = new THREE.ExtrudeGeometry(s, { depth: .34, bevelEnabled: true, bevelSize: .022, bevelThickness: .035, bevelSegments: 3, curveSegments: 10 }); g.rotateX(-Math.PI / 2); rk.push({ g: crease(g, 35), m: M(0, 3.2, 0) }); }
  G[4] = join([...rk, ...beads(30, .945, .030, 2.955), ...Array.from({ length: 4 }, (_, i) => { const s = new THREE.Shape(), a = i * Math.PI / 2; s.moveTo(-.10, 0); s.lineTo(.10, 0); s.lineTo(.10, .30); s.quadraticCurveTo(.09, .42, 0, .50); s.quadraticCurveTo(-.09, .42, -.10, .30); s.lineTo(-.10, 0); const h = new THREE.Path(); h.moveTo(-.045, .06); h.lineTo(-.045, .30); h.quadraticCurveTo(-.04, .36, 0, .41); h.quadraticCurveTo(.04, .36, .045, .30); h.lineTo(.045, .06); h.lineTo(-.045, .06); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .015, bevelSegments: 2, curveSegments: 6 }); return { g: crease(g, 35), m: M(Math.sin(a) * .625, 1.66, Math.cos(a) * .625, 0, a, 0), gold: 1 }; })]); HEAD.tower = join(rk.slice(1));
  const crown = [], petal = (n, r, y, w, h, lean) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(-w * .95, h * .45, -w * .35, h * .62); s.quadraticCurveTo(-w * .15, h * .8, 0, h); s.quadraticCurveTo(w * .15, h * .8, w * .35, h * .62); s.quadraticCurveTo(w * .95, h * .45, w, 0); const g = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2, curveSegments: 5 }); crown.push({ g: crease(g, 40), m: M(Math.sin(a) * r, y, Math.cos(a) * r, 0, a, 0).multiply(M(0, 0, 0, lean, 0, 0)), gold: 1 }, { g: new THREE.SphereGeometry(.052, 8, 6), m: M(Math.sin(a) * (r + S1(lean) * h + .015), y + h * Math.cos(lean) + .035, Math.cos(a) * (r + S1(lean) * h + .015)), gold: 1 }); } }, S1 = Math.sin;
  petal(10, .575, 4.68, .165, .40, .24); G[5] = join([{ g: foot(1.14, 1.05).c(.42, 1.25, .345, 3.26, 11).l(.39, 3.27, .39, 3.31).bead(.40, 3.315, 3.52, .25, 1, 7).l(.40, 3.53, .36, 3.535, .36, 3.57).bead(.35, 3.575, 3.72, .125, 0, 6).l(.31, 3.73, .31, 3.78).c(.35, 4.15, .60, 4.54, 9).l(.635, 4.55, .635, 4.60).bead(.62, 4.605, 4.69, .035, 1, 6).l(.55, 4.70, .52, 4.66).ball(4.60, .52, .15, Math.PI / 2, 14).make(60, [16, 1.22, 3.16, .085]) }, ...beads(28, .655, .034, 3.415), ...crown, { g: new THREE.SphereGeometry(.15, 24, 18), m: M(0, 5.25, 0), gold: 1 }, { g: new THREE.TorusGeometry(.10, .03, 8, 24), m: M(0, 5.12, 0, Math.PI / 2, 0, 0), gold: 1 }]); HEAD.crown = join(crown);
  G[6] = join([{ g: foot(1.18, 1.1).c(.48, 1.35, .405, 3.60, 11).l(.45, 3.61, .45, 3.65).bead(.46, 3.655, 3.88, .27, 1, 7).l(.46, 3.89, .42, 3.895, .42, 3.93).bead(.41, 3.935, 4.09, .135, 0, 6).l(.37, 4.10, .37, 4.15).c(.41, 4.55, .655, 4.94, 9).l(.69, 4.95, .69, 5.0).bead(.67, 5.005, 5.11, .045, 1, 6).l(.66, 5.12, .64, 5.15).c(.50, 5.36, .16, 5.42, 12).l(0, 5.43).make(60, [16, 1.3, 3.5, .085]) }, ...beads(30, .735, .036, 3.767), ...beads(22, .70, .036, 5.055), { g: new THREE.TorusGeometry(.17, .035, 8, 28), m: M(0, 5.42, 0, Math.PI / 2, 0, 0), gold: 1 }, { g: HEAD.cross, m: M(0, 5.40, 0, 0, 0, 0, .95), gold: 1 }]);
  for (const g of G) if (g) g.computeBoundingSphere(); return G;
}
export const TALL = [0, 2.9, 4.35, 4.6, 3.6, 5.4, 6.3];
