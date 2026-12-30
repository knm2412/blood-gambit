// The fight. Pure rules with no drawing, so it can be tested without a screen.
// Each player's computer moves its own warrior and says when it struck; the one who is struck decides
// what that did (blocked, parried, hurt), so nobody is hit by something they saw themselves dodge.
export const SQ = 4, HALF = 16, FAR = 60.5, STEP = .6, BODY = .45;
export const sqPos = i => ({ x: ((i & 7) - 3.5) * SQ, z: -((i >> 3) - 3.5) * SQ });
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;

// w: seconds until the blow lands, t: whole length, d: damage, r: reach, arc: half width in radians
export const KIT = [null,
  { name: 'Pawn', hp: 100, spd: 5.3, size: .97, weapon: 'Fists', fists: true, light: { w: .14, t: .35, d: 10.5, r: 2.3, arc: .7 }, heavy: { w: .4, t: .8, d: 25, r: 2.6, arc: .6 }, guard: .25,
    q: { name: 'Tackle', cd: 7, w: .05, t: .55 } },
  { name: 'Knight', hp: 125, spd: 6.6, size: 1.04, weapon: 'War spear', light: { w: .24, t: .55, d: 16, r: 3.7, arc: .42 }, heavy: { w: .5, t: .98, d: 33, r: 4.2, arc: .34 }, guard: .25,
    q: { name: 'Leap', cd: 8, w: .02, t: .5 }, e: { name: 'Gallop', cd: 11, w: .02, t: .3 } },
  { name: 'Bishop', hp: 106, spd: 5.4, size: 1.05, weapon: 'Rifle', mag: 5, reload: 1.35, light: { w: .05, t: .5, d: 11.5, shot: 62 }, heavy: { w: .55, t: .95, d: 26, shot: 80 }, guard: .3,
    q: { name: 'Mend', cd: 13, w: .3, t: .7 }, e: { name: 'Smite', cd: 8, w: .35, t: .75 } },
  { name: 'Rook', hp: 205, spd: 5.0, size: 1.24, weapon: 'Siege hammer', light: { w: .36, t: .76, d: 23, r: 3.2, arc: .8 }, heavy: { w: .7, t: 1.25, d: 45, r: 3.5, arc: .75 }, guard: .15,
    q: { name: 'Cannon', cd: 9, w: .5, t: 1.0 }, e: { name: 'Fortress', cd: 14, w: .1, t: .4 } },
  { name: 'Queen', hp: 190, spd: 6.4, size: 1.08, weapon: 'Blade and pistol', light: { w: .15, t: .36, d: 16, r: 2.9, arc: .8 }, heavy: { w: .42, t: .85, d: 38, r: 3.3, arc: .9 }, guard: .22,
    q: { name: 'Blink', cd: 5, w: .02, t: .25 }, e: { name: 'Pistol', cd: 9, w: .25, t: .95 } },
  { name: 'King', hp: 190, spd: 5.7, size: 1.14, weapon: 'Greatsword', light: { w: .28, t: .62, d: 21, r: 3.3, arc: .85 }, heavy: { w: .58, t: 1.1, d: 43, r: 3.6, arc: .8 }, guard: .18,
    q: { name: 'Decree', cd: 9, w: .35, t: .8 }, e: { name: 'Last Stand', cd: 16, w: .2, t: .5 } },
];
// Anybody without a weapon in hand (none, knocked away, or an empty gun) punches.
export const FIST = { light: { w: .14, t: .36, d: 9, r: 2.2, arc: .7 }, heavy: { w: .4, t: .8, d: 21, r: 2.5, arc: .6 } }, BARE = 5;
export const PIECE_R = [0, .95, 1.1, 1.1, 1.2, 1.25, 1.3]; // how wide each monument stands
export const PIECE_H = [0, 2.9, 4.3, 4.6, 3.6, 5.4, 6.3]; // and how tall: a high jump clears them
export const REST = 4, HEAL = 6; // seconds without being hurt, then health a second
export const LEAD = 4.5; // countdown before the first blow

export const blank = () => ({ mx: 0, mz: 0, yaw: 0, pitch: 0, block: false, jump: false, dash: false, light: false, heavy: false, q: false, e: false });
const fwd = f => [-Math.sin(f.yaw), -Math.cos(f.yaw)];

class Fighter {
  constructor(kind, side, local, bonus) {
    this.kind = kind; this.side = side; this.local = local; this.k = KIT[kind]; this.max = this.hp = Math.round(this.k.hp * bonus); this.sta = 100;
    this.x = this.y = this.z = this.vx = this.vy = this.vz = this.yaw = this.pitch = 0; this.block = false; this.blockT = 0; this.act = null; this.combo = 0; this.comboT = 0;
    this.stun = this.inv = this.cq = this.ce = this.dashT = 0; this.fort = this.rage = this.gallop = this.mend = 0; this.kx = this.kz = 0; this.staWait = 0; this.ground = true; this.dead = false; this.walk = 0; this.want = null; this.bare = 0; this.ammo = this.k.mag || 0; this.load = 0; this.idle = 0; this.calm = 0; this.healing = false;
  }
  get empty() { return this.bare > 0 || this.load > 0; }
  move(n, p = this.empty) { return p && FIST[n] || this.k[n]; }
  now() { return this.move(this.act.n, this.act.p); }
}

export class Duel {
  // o: { a:[kind,side], d:[kind,side], local:[attacker?, defender?], from, to (squares), board }
  constructor(o) {
    this.f = [new Fighter(o.a[0], o.a[1], o.local[0], 1.05), new Fighter(o.d[0], o.d[1], o.local[1], 1)];
    this.land = null; this.grav = o.grav || 17; this.grip = o.grip || 1; this.t = -LEAD; this.ev = []; this.out = []; this.shots = []; this.zones = []; this.over = false; this.fell = [false, false]; this.fellT = 0; this.winner = -1; this.judge = o.judge; // online, only one computer decides who won
    this.walls = []; o.board.forEach((p, i) => { if (p && i !== o.from && i !== o.at) this.walls.push({ ...sqPos(i), r: PIECE_R[Math.abs(p)], h: PIECE_H[Math.abs(p)] }); });
    const D = sqPos(o.to), A0 = sqPos(o.from); let best = null;
    // The attacker starts on an open square near where it came from, but never right on top of the defender.
    for (let i = 0; i < 64; i++) { if (o.board[i] && i !== o.from && i !== o.at) continue; const p = sqPos(i), far = hyp(p.x - D.x, p.z - D.z); if (far < 7.9) continue; const s = hyp(p.x - A0.x, p.z - A0.z) + Math.max(0, far - 13) + (this.see(p, D) ? 0 : 3); if (!best || s < best.s - 1e-6) best = { ...p, s }; }
    const A = best || A0; this.put(this.f[0], A, D); this.put(this.f[1], D, A);
    this.ring = { x: clamp((A.x + D.x) / 2, -9, 9), z: clamp((A.z + D.z) / 2, -9, 9), r: 99 };
  }
  put(f, p, look) { f.x = p.x; f.z = p.z; f.yaw = Math.atan2(-(look.x - p.x), -(look.z - p.z)); }
  // How high one stands at a spot. On the board 0; the map tells the rest once it is there.
  floor(x, z) { return this.land ? this.land(x, z) : Math.max(Math.abs(x), Math.abs(z)) <= HALF ? 0 : 99; }
  shut(x, z, y) { const t = y + STEP, r = .32; return this.floor(x, z) > t || this.floor(x + r, z) > t || this.floor(x - r, z) > t || this.floor(x, z + r) > t || this.floor(x, z - r) > t; }
  see(a, b) { return this.gap(a, b) && this.open(a, b); }
  open(a, b) { if (!this.land || Math.max(Math.abs(a.x), Math.abs(a.z), Math.abs(b.x), Math.abs(b.z)) <= 18) return true; const n = Math.ceil(hyp(b.x - a.x, b.z - a.z) / .6), ya = (a.y || 0) + 1.4, yb = (b.y || 0) + 1.4; for (let i = 1; i < n; i++) { const t = i / n; if (this.floor(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > ya + (yb - ya) * t) return false; } return true; }
  gap(a, b) { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1; return !this.walls.some(w => { const t = clamp(((w.x - a.x) * dx + (w.z - a.z) * dz) / L, 0, 1); return hyp(a.x + dx * t - w.x, a.z + dz * t - w.z) < w.r - .12 && (a.y || 0) + ((b.y || 0) - (a.y || 0)) * t + 1.4 < w.h; }); }
  say(k, o) { this.ev.push({ k, ...o }); }
  foe(f) { return this.f[0] === f ? this.f[1] : this.f[0]; }
  ix(f) { return this.f[0] === f ? 0 : 1; }

  step(dt, inputs) {
    this.t += dt; const T = this.t;
    this.ring.r = T < 60 ? 99 : T < 80 ? 85 - (T - 60) / 20 * 65 : Math.max(T > 130 ? 0 : 4.2, 20 - (T - 80) * .5); // the fire closes in, so no fight lasts for ever
    this.odd = !this.odd; for (const i of this.odd ? [0, 1] : [1, 0]) { const f = this.f[i]; if (f.local) this.move(f, dt, inputs[i] || blank()); else this.ghost(f, dt); }
    this.fly(dt);
    for (const z of this.zones) { z.t += dt; if (z.t >= z.delay && !z.done) { z.done = true; this.say('boom', z); if (z.mine) this.area(this.f[z.by], z.x, z.z, z.r, z.d, { stun: .35, kb: 5, up: true }); } } this.zones = this.zones.filter(z => !z.done);
    if (this.fell[0] || this.fell[1]) { this.fellT += dt; if (this.fellT > (this.judge === false ? 9 : 1.6) && !this.over) { this.over = true; this.winner = this.fell[0] ? 1 : 0; if (this.judge) this.out.push(['w', this.winner]); } } // both down at once: the defender holds
  }

  move(f, dt, I) {
    const live = this.t > 0 && !f.dead && !this.fell[0] && !this.fell[1], k = f.k, foe = this.foe(f);
    if (!f.dead) { f.yaw = I.yaw; f.pitch = clamp(I.pitch, -1.45, 1.45); }
    for (const n of ['stun', 'inv', 'cq', 'ce', 'dashT', 'fort', 'rage', 'gallop', 'comboT', 'staWait', 'bare']) f[n] = Math.max(0, f[n] - dt);
    if (f.comboT <= 0) f.combo = 0; if (f.staWait <= 0) f.sta = Math.min(100, f.sta + dt * (f.block ? 9 : 26));
    if (f.mend > 0 && live) { const h = Math.min(f.mend, dt * 17); f.mend -= h; f.hp = Math.min(f.max, f.hp + h); }
    f.calm += dt; f.healing = live && (f.calm > REST || f.mend > 0) && f.hp < f.max; if (live && f.calm > REST) f.hp = Math.min(f.max, f.hp + dt * HEAL); // left alone for a while, everybody recovers
    if (k.mag) { f.idle += dt; if (f.load > 0) { f.load -= dt; if (f.load <= 0) { f.load = 0; f.ammo = k.mag; this.say('loaded', { who: this.ix(f) }); } } else if (!f.bare && (f.ammo <= 0 && f.idle > .3 || f.ammo < k.mag && f.idle > 2.5)) { f.load = k.reload; this.say('reload', { who: this.ix(f) }); } }
    const free = live && f.stun <= 0;
    const was = f.block; f.block = free && I.block && !f.act && f.dashT <= 0; f.blockT = f.block ? (was ? f.blockT + dt : 0) : 9;
    // remember a press for a moment, so pressing slightly early still counts
    if (live) for (const n of ['light', 'heavy', 'q', 'e', 'dash']) if (I[n]) f.want = { n, t: .28 };
    if (f.want && (f.want.t -= dt) <= 0) f.want = null;
    if (free && f.want) {
      const n = f.want.n, idle = !f.act || (f.act.n === 'light' && n === 'light' && f.act.t > f.now().t * .8);
      if (n === 'dash') { if (f.sta >= 24 && f.dashT <= 0 && (!f.act || f.act.t < f.now().w * .6 || f.act.done)) { let x = I.mx, z = I.mz; if (!x && !z) z = -1; const L = hyp(x, z), s = Math.sin(f.yaw), c = Math.cos(f.yaw); x /= L; z /= L; f.kx = (c * x - s * z) * 13; f.kz = (-s * x - c * z) * 13; f.dashT = .24; f.inv = .24; f.sta -= 24; f.staWait = .6; f.act = null; f.want = null; this.say('dash', { who: this.ix(f) }); this.out.push(['a', 'dash', 0]); } }
      else if (idle && k[n]) {
        const P = f.empty && !!FIST[n], cd = n === 'q' ? 'cq' : n === 'e' ? 'ce' : null, cost = n === 'light' ? 9 : n === 'heavy' ? 20 : 0;
        if (cd && f[cd] > 0) { this.say('wait', { who: this.ix(f) }); f.want = null; }
        else if (f.sta >= cost * .6) { f.sta = Math.max(0, f.sta - cost); f.staWait = Math.max(f.staWait, .45); if (cd) f[cd] = k[n].cd; f.act = { n, t: 0, c: f.combo, done: false, p: P }; if (n === 'light') { f.combo = (f.combo + 1) % 3; f.comboT = f.now().t + .55; } f.want = null; f.block = false; this.say('act', { who: this.ix(f), n, c: f.act.c, p: P }); this.out.push(['a', n, f.act.c, P ? 1 : 0]); }
      }
    }
    if (f.stun > 0 && f.act && !f.act.done) f.act = null;
    if (f.act) { const a = f.act; a.t += dt; if (!a.done && a.t >= f.now().w) { a.done = true; if (live) this.fire(f, a, foe); } if (f.act && a.t >= f.now().t) f.act = null; }
    // walking
    let sp = k.spd * (f.block ? .5 : 1) * (f.gallop > 0 ? 1.75 : 1) * (f.act && !f.act.done && f.act.n !== 'q' ? .72 : 1) * (f.fort > 0 ? .75 : 1); if (!live || f.stun > 0) sp = 0;
    let mx = I.mx, mz = I.mz; const L = hyp(mx, mz); if (L > 1) { mx /= L; mz /= L; } if (mz < 0) mz *= .8;
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw), tx = (c * mx - s * mz) * sp, tz = (-s * mx - c * mz) * sp, g = 1 - Math.exp(-dt * (f.ground ? 13 * this.grip : 3 * this.grip));
    f.vx += (tx - f.vx) * g; f.vz += (tz - f.vz) * g; const kd = Math.exp(-dt * (f.dashT > 0 ? 2 : 7)); 
    const leapV = (f.person || I.high ? 13.5 : 8.7) * Math.pow(this.grav / 17, .25); if (free && I.jump && f.ground) { f.vy = leapV; f.ground = false; f.air = 1; f.airT = 0; this.say('jump', { who: this.ix(f) }); } else if (free && I.jump && f.air > 0 && f.airT > .04 && !f.leap) { f.air = 0; f.vy = leapV * .9; this.say('jump', { who: this.ix(f), air: true }); } // once more in the air
    f.airT = (f.airT || 0) + dt;
    const base = this.floor(f.x, f.z) > 90 ? f.y : this.floor(f.x, f.z), down = f.y - base; if (f.ground && f.vy <= 0 && down > 0 && down < .3) f.y = base; f.vy -= this.grav * dt; f.y += f.vy * dt; if (f.y > Math.max(base, 0) + 11 && f.vy > 0) { f.vy = 0; } if (f.y <= base) { if (!f.ground) { this.say('land', { who: this.ix(f), hard: f.leap }); if (f.leap && live) this.area(f, f.x, f.z, 3.6, 24 * this.power(f), { stun: .55, kb: 7 }); f.leap = false; } f.y = Math.min(base, Math.max(f.y - f.vy * dt, base - 2) + dt * 9); f.vy = 0; f.ground = true; f.air = 1; } else f.ground = false;
    const n = Math.ceil(hyp(f.vx + f.kx, f.vz + f.kz) * dt / .3) || 1; for (let i = 0; i < n; i++) { const x = f.x, z = f.z; f.x += (f.vx + f.kx) * dt / n; f.z += (f.vz + f.kz) * dt / n; this.keepOut(f, foe); this.stay(f, x, z); } f.kx *= kd; f.kz *= kd;
    if (f.ground) f.walk += hyp(f.vx, f.vz) * dt;
    // fire at the edge of the ring
    if (live && hyp(f.x - this.ring.x, f.z - this.ring.z) > this.ring.r) { f.hp -= dt * (9 + Math.max(0, this.t - 95) * .35); f.burn = .2; f.calm = 0; if (f.hp <= 0) this.die(f); } else f.burn = 0;
  }
  keepOut(f, foe) {
    const r = BODY * f.k.size; for (const w of this.walls) { const dx = f.x - w.x, dz = f.z - w.z, d = hyp(dx, dz) || 1e-4, m = w.r + r; if (d < m && f.y < w.h) { const q = f.y > w.h - 1.5 ? Math.min(m, d + .12) : m; f.x = w.x + dx / d * q; f.z = w.z + dz / d * q; } } // coming down on top of one, slide off it
    if (!foe.dead && Math.abs(foe.y - f.y) < 1.8 && !(f.dashT > 0 && f.kind === 5)) { const dx = f.x - foe.x, dz = f.z - foe.z, d = hyp(dx, dz) || 1e-4, m = .95; if (d < m) { f.x = foe.x + dx / d * m; f.z = foe.z + dz / d * m; } }
    const b = (this.land ? FAR : HALF) - r; f.x = clamp(f.x, -b, b); f.z = clamp(f.z, -b, b);
  }
  // Too high to step onto: slide along it, or stay.
  stay(f, x, z) { if (!this.land || !this.shut(f.x, f.z, f.y) || this.shut(x, z, f.y)) return false; if (!this.shut(f.x, z, f.y)) f.z = z; else if (!this.shut(x, f.z, f.y)) f.x = x; else { f.x = x; f.z = z; } return true; }
  // The other player's warrior, following what their computer reports.
  ghost(f, dt) {
    const n = f.net; for (const q of ['dashT', 'stun', 'fort', 'rage', 'gallop']) f[q] = Math.max(0, f[q] - dt);
    if (n) { const g = 1 - Math.exp(-dt * (n.slow ? 7 : 16)), age = Math.min((n.age += dt), .22), px = f.x, pz = f.z; let x = n.x + n.vx * age, z = n.z + n.vz * age; if (hyp(x - f.x, z - f.z) > 5) { f.x = x; f.z = z; } f.x += (x - f.x) * g; f.z += (z - f.z) * g; f.y += (n.y - f.y) * g; f.ground = f.y < this.floor(f.x, f.z) + .12; let a = n.yaw - f.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); f.yaw += a * g; f.pitch += (n.pitch - f.pitch) * g; f.vx = n.vx; f.vz = n.vz; if (f.ground) f.walk += hyp(f.x - px, f.z - pz); }
    if (f.act) { f.act.t += dt; if (f.act.t >= f.now().t) f.act = null; }
  }
  power(f) { return (f.rage > 0 ? 1.35 : 1) * (f.gallop > 0 ? 1.4 : 1); }

  fire(f, a, foe) {
    const k = f.k, m = f.move(a.n, a.p), pw = this.power(f), who = this.ix(f), [fx, fz] = fwd(f);
    if (a.n === 'light' || a.n === 'heavy') {
      const heavy = a.n === 'heavy', d = m.d * pw * (heavy ? 1 : a.c === 2 ? 1.35 : 1); if (m.shot) { f.ammo--; f.idle = 0; return this.shoot(f, [this.help(f, this.aim(f, 0, 0), m.shot)], m.shot, m.d * pw, heavy ? 1 : 0); }
      this.melee(f, foe, m.r, m.arc, d, { heavy, stun: heavy ? .4 : .14, kb: heavy ? 6 : 2.4, fist: a.p || k.fists }); if (f.gallop > 0) f.gallop = 0; return;
    }
    const id = f.kind + a.n;
    if (id === '1q') { f.kx = fx * 17; f.kz = fz * 17; f.dashT = .3; f.inv = .12; f.rush = .34; this.later(f, .02, 6, g => this.melee(g, foe, 2.0, .8, 14 * pw, { stun: .75, kb: 9, once: true, bash: true })); }
    else if (id === '2q') { f.vy = 7.6; f.ground = false; f.leap = true; f.kx = fx * 15; f.kz = fz * 15; f.vx = fx * 6; f.vz = fz * 6; this.say('leap', { who }); }
    else if (id === '2e') { f.gallop = 3.2; f.sta = 100; }
    else if (id === '3q') { f.mend = 28; }
    else if (id === '3e') { const p = this.aimGround(f, 15); this.zone({ by: who, x: p.x, z: p.z, r: 2.3, d: 30, delay: .8, look: 'smite' }); }
    else if (id === '4q') { this.shoot(f, [this.aim(f, 0, .05)], 24, 36 * pw, 3); f.kx -= fx * 5; f.kz -= fz * 5; }
    else if (id === '4e') { f.fort = 4; }
    else if (id === '5q') { const x0 = f.x, z0 = f.z, s = Math.sin(f.yaw), c = Math.cos(f.yaw); let mx = this.lastI?.[who]?.mx || 0, mz = this.lastI?.[who]?.mz || 0; if (!mx && !mz) mz = 1; const L = hyp(mx, mz), dx = (c * mx - s * mz) / L, dz = (-s * mx - c * mz) / L; f.inv = .3; for (let i = 0; i < 16; i++) { f.x += dx * .5; f.z += dz * .5; const px = f.x, pz = f.z; this.keepOut(f, { dead: true }); if (this.stay(f, px - dx * .5, pz - dz * .5) || hyp(px - f.x, pz - f.z) > .45) break; } { // whoever stands in her path is cut
        const vx = f.x - x0, vz = f.z - z0, L2 = vx * vx + vz * vz, t = L2 ? clamp(((foe.x - x0) * vx + (foe.z - z0) * vz) / L2, 0, 1) : 0; if (L2 > .2 && !foe.dead && hyp(x0 + vx * t - foe.x, z0 + vz * t - foe.z) < 1.3 && Math.abs(foe.y - f.y) < 2.1) this.deal(foe, 20 * pw, { stun: .3, kb: 4, heavy: true }, dx, dz); }
      this.keepOut(f, foe); this.say('blink', { who, x0, z0, x: f.x, z: f.z }); this.out.push(['b', +x0.toFixed(2), +z0.toFixed(2), +f.x.toFixed(2), +f.z.toFixed(2)]); }
    else if (id === '5e') { this.later(f, .02, 5, g => { if (g.dead) return true; const j = this.t * 37; this.shoot(g, [this.aim(g, Math.sin(j) * .02, Math.cos(j * 1.7) * .015)], 55, 10.5 * this.power(g), 2); }, .13); }
    else if (id === '6q') { this.say('decree', { who, x: f.x, z: f.z }); this.out.push(['d', f.x, f.z]); this.area(f, f.x, f.z, 5.6, 22 * pw, { stun: .8, kb: 13, up: true }); }
    else if (id === '6e') { f.rage = 5; }
  }
  later(f, gap, n, fn, every = .05) { (this.jobs = this.jobs || []).push({ f, gap, n, t: 0, fn, every }); }
  zone(z) { z = { ...z, t: 0, mine: true }; this.zones.push(z); this.say('zone', z); this.out.push(['z', z.by, +z.x.toFixed(2), +z.z.toFixed(2), z.r, z.delay, z.look]); }
  aim(f, dy, up) { const y = f.yaw + dy, p = f.pitch + up, c = Math.cos(p); return [-Math.sin(y) * c, Math.sin(p), -Math.cos(y) * c]; }
  // People get a nudge onto the target when they are nearly on it. Computers do not.
  help(f, v, sp) { const o = this.foe(f); if (!f.person || o.dead) return v; const d = hyp(o.x - f.x, o.z - f.z), t = d / sp, x = o.x + o.vx * t - f.x, z = o.z + o.vz * t - f.z, y = o.y + 1.1 * o.k.size - f.y - 1.42 * f.k.size, L = hyp(x, y, z) || 1, w = [x / L, y / L, z / L], a = Math.acos(clamp(v[0] * w[0] + v[1] * w[1] + v[2] * w[2], -1, 1)); if (a > .11 + .5 / Math.max(d, 2) || !this.see(f, o)) return v; const m = v.map((q, i) => q + (w[i] - q) * .85), l = hyp(...m); return m.map(q => q / l); }
  aimGround(f, max) { const [dx, dy, dz] = this.aim(f, 0, 0), h = 1.62 * f.k.size + Math.max(0, f.y - this.foe(f).y), L = hyp(dx, dz) || 1e-3; let r = dy < -.02 ? Math.min(max, h / -dy * L) : max; const foe = this.foe(f), fr = hyp(foe.x - f.x, foe.z - f.z), side = Math.abs((foe.x - f.x) * dz / L - (foe.z - f.z) * dx / L); if (side < 1.2 && fr < max && (foe.x - f.x) * dx + (foe.z - f.z) * dz > 0 && Math.abs(r - fr) < 5) r = fr; const b = this.land ? FAR : HALF; return { x: clamp(f.x + dx / L * r, -b, b), z: clamp(f.z + dz / L * r, -b, b) }; }
  shoot(f, dirs, sp, d, look) { const h = f.y + 1.42 * f.k.size, by = this.ix(f), l = dirs.map(q => [f.x + q[0] * .7, h, f.z + q[2] * .7, q[0] * sp, q[1] * sp, q[2] * sp].map(v => +v.toFixed(3))); this.launch(by, l, d, look); this.out.push(['s', l, +d.toFixed(1), look]); }
  launch(by, l, d, look) { for (const q of l) this.shots.push({ by, x: q[0], y: q[1], z: q[2], vx: q[3], vy: q[4], vz: q[5], d, look, t: 0 }); this.say('shoot', { who: by, look, n: l.length }); }
  fly(dt) {
    if (this.jobs) { for (const j of this.jobs) { j.t += dt; while (j.n > 0 && j.t >= j.gap) { j.t -= j.every; j.n--; if (j.fn(j.f)) j.n = 0; } } this.jobs = this.jobs.filter(j => j.n > 0); }
    for (const s of this.shots) {
      s.t += dt; const foe = this.f[1 - s.by], n = Math.ceil(hyp(s.vx, s.vz) * dt / .35) || 1; if (s.look === 3) s.vy -= 7 * dt;
      for (let i = 0; i < n && !s.gone; i++) {
        s.x += s.vx * dt / n; s.y += s.vy * dt / n; s.z += s.vz * dt / n;
        if (!foe.dead && hyp(s.x - foe.x, s.z - foe.z) < .62 * foe.k.size && s.y > foe.y && s.y < foe.y + 2 * foe.k.size) { if (foe.local && foe.inv > 0) continue; s.gone = true; if (foe.local && s.look !== 3) this.take(foe, s.d, { stun: s.look === 1 ? .3 : .08, kb: s.look < 2 ? 3.2 : 2, heavy: s.look === 1, shot: true }, s.vx, s.vz); this.say('burst', { x: s.x, y: s.y, z: s.z, look: s.look }); }
        else if (s.y < (this.land ? Math.min(this.floor(s.x, s.z), 5) : 0) + .02 || s.y > 14 || Math.abs(s.x) > 66 || Math.abs(s.z) > 66 || s.t > 2 || this.walls.some(w => hyp(s.x - w.x, s.z - w.z) < w.r * .8 && s.y < w.h)) { s.gone = true; this.say('burst', { x: s.x, y: s.y, z: s.z, look: s.look, wall: true }); }
      }
    }
    for (const s of this.shots) if (s.gone && s.look === 3) { const v = this.f[1 - s.by], dx = v.x - s.x, dz = v.z - s.z, L = hyp(dx, dz) || 1e-3; if (v.local && L < 3 && Math.abs(v.y - s.y) < 3) this.take(v, s.d * (1 - .5 * L / 3), { stun: .5, kb: 9, heavy: true, up: true, shot: true }, L < .7 ? s.vx : dx, L < .7 ? s.vz : dz); }
    this.shots = this.shots.filter(s => !s.gone);
  }
  melee(f, foe, r, arc, d, o) {
    if (foe.dead || f.dead) return false; const dx = foe.x - f.x, dz = foe.z - f.z, L = hyp(dx, dz) || 1e-3, [fx, fz] = fwd(f), a = Math.acos(clamp((dx * fx + dz * fz) / L, -1, 1));
    if (L - .5 * foe.k.size > r || Math.abs(foe.y - f.y) > 2.1 || (a > arc && L > 1.15) || a > 1.7 || !this.see(f, foe)) { if (!o.once) this.say('miss', { who: this.ix(f) }); return false; }
    this.deal(foe, d, o, dx / L, dz / L); return true;
  }
  area(f, x, z, r, d, o) { const foe = this.foe(f), dx = foe.x - x, dz = foe.z - z, L = hyp(dx, dz) || 1e-3; if (foe.dead || L > r + .4 || (foe.y - Math.min(this.floor(foe.x, foe.z), foe.y) > 1.3 && !o.air)) return; this.deal(foe, d * (1 - .35 * L / r), { ...o, area: true }, dx / L, dz / L); }
  deal(v, d, o, dx, dz) { if (v.local) this.take(v, d, o, dx, dz); else this.out.push(['h', +d.toFixed(1), { s: o.stun, k: o.kb, h: o.heavy ? 1 : 0, a: o.area ? 1 : 0, b: o.bash ? 1 : 0, f: o.fist ? 1 : 0, u: o.up ? 1 : 0 }, +dx.toFixed(2), +dz.toFixed(2)]); }
  // Decided on the computer of whoever is being hit.
  take(v, d, o, dx, dz) {
    const at = this.foe(v), who = this.ix(v), L = hyp(dx, dz) || 1; dx /= L; dz /= L; if (v.dead || this.fell[0] || this.fell[1]) return; if (v.inv > 0) { this.answer(v, 'dodge', 0); return; }
    const [fx, fz] = fwd(v), face = -(fx * dx + fz * dz); if (v.fort > 0) d *= .4; if (face < -.35 && !o.area) d *= 1.25;
    if (v.block && face > .15 && !(o.area && !o.up)) {
      if (v.blockT < .24 && !o.area) { v.sta = Math.min(100, v.sta + 25); this.answer(v, o.shot ? 'block' : 'parry', 0); return; }
      v.sta -= d * (o.heavy ? 1.7 : o.bash ? 2.4 : 1.15); v.staWait = .8; d *= v.k.guard; v.hp -= d; v.kx += dx * o.kb * .5; v.kz += dz * o.kb * .5;
      if (v.sta <= 0) { v.sta = 0; v.stun = .9; v.block = false; if (!v.k.fists) v.bare = BARE; this.answer(v, 'break', d); } else this.answer(v, 'block', d);
    } else { v.hp -= d; if (v.fort <= 0) { v.stun = Math.max(v.stun, (o.stun || 0) * (v.kind === 4 ? .6 : 1)); v.kx += dx * (o.kb || 0) * 1.3; v.kz += dz * (o.kb || 0) * 1.3; } this.answer(v, o.heavy || o.area ? 'crush' : 'hurt', d); }
    if (d > 0) v.calm = 0; if (v.hp <= 0) this.die(v);
  }
  answer(v, r, d) { this.told(this.ix(v), r, d); this.out.push(['r', r, +d.toFixed(1)]); }
  told(who, r, d) { const v = this.f[who], a = this.foe(v); this.say('hit', { who, r, d, x: v.x, y: v.y + 1.3 * v.k.size, z: v.z }); if (a.local && !a.dead) { if (r === 'parry') { a.stun = .9; a.act = null; if (!a.k.fists) a.bare = BARE; } if (a.rage > 0 && d > 0) a.hp = Math.min(a.max, a.hp + d * .3); } else if (r === 'parry') { a.stun = .9; a.act = null; if (!a.k.fists) a.bare = BARE; } if (r === 'break' && !v.local) { v.stun = .9; if (!v.k.fists) v.bare = BARE; } }
  die(f) { if (f.dead) return; f.hp = 0; f.dead = true; f.act = null; f.block = false; this.fell[this.ix(f)] = true; this.say('dead', { who: this.ix(f) }); if (f.local) this.out.push(['x']); }

  // ---- talking to the other computer ----
  state(i) { const f = this.f[i], r = v => +v.toFixed(2); return [r(f.x), r(f.y), r(f.z), r(f.vx + f.kx), r(f.vz + f.kz), +f.yaw.toFixed(3), +f.pitch.toFixed(2), +f.hp.toFixed(1), f.block ? 1 : 0, r(f.stun), r(f.fort), r(f.rage), r(f.gallop), Math.round(f.sta), r(f.bare), r(f.load), f.ammo]; }
  setState(a, slow) { const f = this.f.find(q => !q.local); if (!f || f.dead || a.length < 17 || !a.every(Number.isFinite)) return; f.net = { x: a[0], y: a[1], z: a[2], vx: a[3], vz: a[4], yaw: a[5], pitch: a[6], age: 0, slow }; f.healing = a[7] > f.hp || f.healing && a[7] === f.hp && f.hp < f.max; f.hp = a[7]; f.block = !!a[8]; f.stun = a[9]; f.fort = a[10]; f.rage = a[11]; f.gallop = a[12]; f.sta = a[13]; f.bare = a[14]; f.load = a[15]; f.ammo = a[16]; if (f.stun > .1) f.act = null; }
  hear(m) {
    const them = this.f.find(q => !q.local), me = this.f.find(q => q.local); if (!them || !me) return; const w = this.ix(them), k = m[0];
    if (k === 'a') { if (m[1] === 'dash') { them.dashT = .24; this.say('dash', { who: w }); } else if (them.k[m[1]]) { them.act = { n: m[1], t: .03, c: m[2] | 0, done: false, p: !!m[3] }; this.say('act', { who: w, n: m[1], c: m[2] | 0, p: !!m[3] }); if (m[1] === 'q' && them.kind === 2) this.say('leap', { who: w }); } }
    else if (k === 'h') { const o = m[2]; this.take(me, Math.min(+m[1] || 0, 120), { stun: o.s, kb: o.k, heavy: !!o.h, area: !!o.a, bash: !!o.b, fist: !!o.f, up: !!o.u }, m[3], m[4]); }
    else if (k === 'r') this.told(w, m[1], +m[2] || 0);
    else if (k === 's') this.launch(w, m[1].slice(0, 9), Math.min(+m[2] || 0, 80), m[3]);
    else if (k === 'z') { const z = { by: w, x: m[2], z: m[3], r: m[4], delay: m[5], look: m[6], t: .03 }; this.zones.push(z); this.say('zone', z); }
    else if (k === 'b') { them.x = m[3]; them.z = m[4]; if (them.net) { them.net.x = m[3]; them.net.z = m[4]; them.net.vx = them.net.vz = 0; } this.say('blink', { who: w, x0: m[1], z0: m[2], x: m[3], z: m[4] }); }
    else if (k === 'd') this.say('decree', { who: w, x: m[1], z: m[2] });
    else if (k === 'x') this.die(them);
    else if (k === 'w' && this.judge === false && !this.over && (m[1] === 0 || m[1] === 1)) { this.over = true; this.winner = m[1]; }
  }
}

// ---- computer fighter ----
// Shortest open way across the board for a bot, one-metre squares.
function route(D, f, o) {
  const N = 122, h = N / 2, T = D.tall ||= Float32Array.from({ length: N * N }, (_, k) => D.floor(k % N - h + .5, (k / N | 0) - h + .5)), B = D.wayShut ||= (() => { const b = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - h + .5, z = j - h + .5; if (T[j * N + i] > 90 || D.walls.some(w => hyp(x - w.x, z - w.z) < w.r + .5)) b[j * N + i] = 1; } return b; })();
  const id = p => clamp(Math.floor(p.z + h), 0, N - 1) * N + clamp(Math.floor(p.x + h), 0, N - 1), a = id(f), e = id(o), from = new Int32Array(N * N).fill(-1), Q = [e]; from[e] = e;
  for (let k = 0; k < Q.length; k++) { const c = Q[k]; if (c === a) break; const x = c % N, z = c / N | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + i, Z = z + j, n = Z * N + X; if (X < 0 || Z < 0 || X >= N || Z >= N || from[n] >= 0 || B[n] && n !== a && !(T[n] < 90 && Math.abs(X - a % N) < 2 && Math.abs(Z - (a / N | 0)) < 2) || T[c] - T[n] > 4.6) continue; if (i && j && (B[z * N + X] || B[Z * N + x])) continue; from[n] = c; Q.push(n); } }
  if (from[a] < 0) return null; let c = a; for (let k = 0; k < 2 && c !== e; k++) c = from[c]; return { x: c % N - h + .5, z: (c / N | 0) - h + .5 };
}
export class Brain {
  constructor(level = 2) { this.l = level; this.way = null; this.wayAt = 0; this.lost = 0; this.I = blank(); this.t = 0; this.strafe = 1; this.next = 0; this.seen = null; this.guardT = 0; this.stuck = 0; this.px = 0; this.pz = 0; this.side = 1; }
  think(D, i, dt) {
    const f = D.f[i], o = D.f[1 - i], I = this.I, L = this.l, R = Math.random; for (const n of ['light', 'heavy', 'q', 'e', 'dash', 'jump']) I[n] = false; I.high = false; if (D.t > 0 && R() < dt * .25) I.jump = true; if (D.t > 0 && o.y - f.y > 2.5 && f.kind !== 3 && f.sta > 30 && R() < dt * [.3, .8, 1.6, 2.4, 3][this.l]) I.jump = I.high = true; // go up after them
    this.t += dt; this.next -= dt; this.guardT -= dt; const dx = o.x - f.x, dz = o.z - f.z, d = hyp(dx, dz), clear = D.see(f, o), ranged = f.kind === 3 && !f.empty, k = f.k, reach = ranged ? 9 : f.move('light').r + .1;
    // look at the other one, not perfectly
    const lead = ranged ? d / 62 * L * .15 : 0, want = Math.atan2(-(dx + o.vx * lead), -(dz + o.vz * lead)) + Math.sin(this.t * 2.3) * (ranged ? [.26, .115, .185, .165, .13] : [.22, .13, .07, .035, .015])[L]; let a = want - I.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const sp = [3.4, 5.2, 7.5, 10.5, 14][L] * dt; I.yaw += clamp(a, -sp, sp); I.pitch = Math.atan2(o.y - f.y + 1.2 - 1.45 * k.size, Math.max(d, 1)) + (ranged ? 0 : 0);
    if (D.t < 0) { I.mx = I.mz = 0; return I; }
    if (R() < dt * .8) this.strafe = -this.strafe;
    // where to go
    let wx = dx / (d || 1), wz = dz / (d || 1), push = 1; const rx = D.ring.x - f.x, rz = D.ring.z - f.z, rd = hyp(rx, rz); 
    // Stand and fight: step back only for a moment and only in the open, and when something is in the way, run round it.
    if (ranged) push = d < 4 ? -.8 : d > 10 ? 1 : f.load > 0 ? 0 : .15; else push = d > reach - .4 ? 1 : d < 1.3 ? -.4 : 0; if (f.sta < 10 && !ranged && d < 3) push = -.5;
    if (push < 0) { const bx = f.x - wx * 1.6, bz = f.z - wz * 1.6; if (!D.see({ x: bx, z: bz }, o) || D.walls.some(w => hyp(bx - w.x, bz - w.z) < w.r + .6)) push = 0; }
    this.lost = clear ? 0 : this.lost + dt; const side = this.lost > 0 || d > 9 && !ranged ? 0 : d < 7 ? .6 : .12;
    let gx = wx * push - wz * this.strafe * side, gz = wz * push + wx * this.strafe * side;
    if (side && D.walls.some(w => hyp(f.x + gx * 1.5 - w.x, f.z + gz * 1.5 - w.z) < w.r + .5)) { this.strafe = -this.strafe; gx = wx * Math.max(push, .3); gz = wz * Math.max(push, .3); }
    const trek = !clear || d > 9 && !ranged; if (trek) { if (this.t > this.wayAt || !this.way) { this.wayAt = this.t + .15; this.way = route(D, f, o); } if (this.way) { gx = this.way.x - f.x; gz = this.way.z - f.z; } } else this.way = null;
    if (rd > D.ring.r - 1.4) { gx = rx / rd; gz = rz / rd; }
    const gl = hyp(gx, gz) || 1; gx /= gl; gz /= gl; // step round monuments
    if (!trek) for (const w of D.walls) { const x = w.x - f.x, z = w.z - f.z, al = x * gx + z * gz, cr = x * gz - z * gx, m = w.r + .7; if (al > 0 && al < w.r + 1.8 && Math.abs(cr) < m) { const s = Math.abs(cr) < .15 ? this.side : Math.sign(cr); gx += -z / hyp(x, z) * -s * 1.3; gz += x / hyp(x, z) * -s * 1.3; } }
    if (hyp(f.x - this.px, f.z - this.pz) < dt * 1.2 && push) { this.stuck += dt; if (this.stuck > .5) { this.side = -this.side; this.strafe = -this.strafe; this.stuck = -.6; I.jump = R() < .3; } } else this.stuck = Math.max(0, this.stuck - dt); this.px = f.x; this.pz = f.z; if (this.stuck < 0) { this.stuck += dt * .5; const q = gx; gx = -gz * this.side; gz = q * this.side; }
    if (D.land && f.ground) { const q = hyp(gx, gz) || 1, up = D.floor(f.x + gx / q * .75, f.z + gz / q * .75) - f.y; if (up > STEP - .05 && up < 5) { I.jump = true; if (up > 1.9) I.high = true; } } else if (D.land && f.air > 0 && f.vy < 1.5 && f.airT > .3 && (o.y > f.y + 1 || D.floor(f.x + gx * .75, f.z + gz * .75) > f.y + .5) && R() < dt * 20) I.jump = I.high = true;
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw); I.mx = clamp(c * gx - s * gz, -1, 1); I.mz = clamp(-s * gx - c * gz, -1, 1);
    // react to what the other one starts, after a human pause
    if (o.act && o.act !== this.seen && !o.act.done) { this.seen = o.act; this.reactAt = this.t + [.6, .42, .3, .2, .13][L] * (.7 + R() * .5); this.react = R() < [.08, .24, .45, .66, .85][L] ? (R() < .72 ? 'block' : 'dash') : ''; }
    if (this.react && this.t >= this.reactAt) { if (d < 6.5 || o.kind === 3) { if (this.react === 'block') this.guardT = .25 + R() * .4; else if (f.sta > 30) { I.dash = true; I.mx = this.strafe; I.mz = d < 3 ? -.4 : 0; } } this.react = ''; }
    for (const z of D.zones) if (z.by !== i && hyp(z.x - f.x, z.z - f.z) < z.r + .3 && R() < dt * [.8, 2.5, 5, 9, 14][L]) { I.dash = true; I.mx = this.strafe; I.mz = -.3; }
    if (L > 2 && o.act) { const m = o.now(), left = m.w - o.act.t; if (left > 0) { if (this.guardT > 0) this.guardT = left + .12; } else if (o.act.t > m.w + .1 && this.punish !== o.act) { this.punish = o.act; this.guardT = 0; if (R() < [0, 0, 0, .55, .95][L]) this.next = Math.min(this.next, .02); } } // see the blow out, then hit the opening
    if (L > 2 && f.sta < (L > 3 ? 26 : 18) && this.next < .12 && !(o.act && o.act.t > o.now().w)) this.next = .12; // keep breath for a block
    I.block = this.guardT > 0 && !f.act; if (I.block || f.stun > 0) return I;
    if (this.next <= 0 && clear) {
      const fast = [1.7, 1.0, .5, .28, .16][L] * (.6 + R() * .9) + (ranged ? [.3, .05, .42, .42, .32][L] : 0), aim = Math.abs(a) < .3; const go = n => { I[n] = true; this.next = fast * (n === 'heavy' ? 1.3 : 1); I.block = false; };
      if (f.kind === 3) { if (f.cq <= 0 && f.hp < f.max * .65 && d > 5) go('q'); else if (f.ce <= 0 && d < 14 && R() < .5) { I.pitch = Math.atan2(-1.62 * k.size, d); go('e'); } else if (!ranged) { if (d < reach + .2 && aim) go(R() < .25 ? 'heavy' : 'light'); } else if (d < 19 && aim) go(R() < .28 && d > 5 ? 'heavy' : 'light'); if (d < 3.4 && f.sta > 40 && R() < .3) { I.dash = true; I.mx = 0; I.mz = -1; } }
      else if (f.kind === 4 && f.ce <= 0 && d < 6 && f.hp < f.max * .8) go('e'); else if (f.kind === 4 && f.cq <= 0 && d > 3 && d < 14 && aim) go('q');
      else if (f.kind === 6 && f.ce <= 0 && d < 6) go('e'); else if (f.kind === 6 && f.cq <= 0 && d < 4.6) go('q');
      else if (f.kind === 5 && f.ce <= 0 && d > 3 && d < 14 && aim) go('e'); else if (f.kind === 5 && f.cq <= 0 && d > 6.5 && d < 13) { I.mx = 0; I.mz = 1; go('q'); }
      else if (f.kind === 2 && f.cq <= 0 && d > 3.5 && d < 8.5 && aim) go('q'); else if (f.kind === 2 && f.ce <= 0 && d > 5) go('e');
      else if (f.kind === 1 && f.cq <= 0 && d > 2.5 && d < 5.5 && aim) go('q');
      else if (d < reach + .35 && aim && f.sta > 12) { if (o.block && R() < .55 || R() < .22) go('heavy'); else { go('light'); if (R() < .6) this.next = f.move('light').t * .85; } }
    }
    return I;
  }
}
