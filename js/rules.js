// Chess rules, with one change: a capture has to be won in a fight. No drawing here.
export const NAMES = ['', 'Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King'];
const BACK = [4, 2, 3, 5, 6, 3, 2, 4];
const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const DI = [[1, 1], [1, -1], [-1, 1], [-1, -1]], OR = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = [...DI, ...OR];
const on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
export const sqName = i => 'abcdefgh'[i & 7] + ((i >> 3) + 1);

export function start() {
  const b = new Array(64).fill(0);
  for (let i = 0; i < 8; i++) { b[i] = BACK[i]; b[8 + i] = 1; b[48 + i] = -1; b[56 + i] = -BACK[i]; }
  const s = { b, turn: 1, castle: 15, ep: -1, half: 0, n: 1, seen: {} };
  s.seen[key(s)] = 1; return s;
}
export function load(fen) {
  const [p, t, c, e] = fen.split(' '), b = new Array(64).fill(0); let r = 7, f = 0;
  for (const ch of p) { if (ch === '/') { r--; f = 0; } else if (ch > '0' && ch < '9') f += +ch; else { const k = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1; b[r * 8 + f++] = ch < 'a' ? k : -k; } }
  const s = { b, turn: t === 'w' ? 1 : -1, castle: ['K', 'Q', 'k', 'q'].reduce((a, x, i) => a | (c.includes(x) ? 1 << i : 0), 0), ep: e && e !== '-' ? 'abcdefgh'.indexOf(e[0]) + (e[1] - 1) * 8 : -1, half: 0, n: 1, seen: {} };
  s.seen[key(s)] = 1; return s;
}
export function key(s) { return s.b.join() + s.turn + s.castle + ',' + s.ep; }
export const pack = s => JSON.stringify([s.b, s.turn, s.castle, s.ep, s.half, s.n, s.seen]);
export const unpack = t => { const [b, turn, castle, ep, half, n, seen] = JSON.parse(t); return { b, turn, castle, ep, half, n, seen }; };

export function attacked(b, sq, by) { // is sq attacked by side 'by'
  const f = sq & 7, r = sq >> 3;
  for (const d of [-1, 1]) if (on(f + d, r - by) && b[(r - by) * 8 + f + d] === by) return true;
  for (const [x, y] of KN) if (on(f + x, r + y) && b[(r + y) * 8 + f + x] === 2 * by) return true;
  for (const [i, [x, y]] of ALL.entries()) {
    let a = f + x, c = r + y, n = 1;
    while (on(a, c)) { const p = b[c * 8 + a] * by; if (b[c * 8 + a]) { if (p === 5 || p === (i < 4 ? 3 : 4) || (p === 6 && n === 1)) return true; break; } a += x; c += y; n++; }
  }
  return false;
}
export const kingAt = (b, side) => b.indexOf(6 * side);
export const inCheck = (s, side = s.turn) => { const k = kingAt(s.b, side); return k >= 0 && attacked(s.b, k, -side); };

export function pseudo(s, capsOnly = false) {
  const { b, turn: t } = s, out = [], add = (f, to, c = -1, x) => {
    if (b[f] === t && (to >> 3) === (t > 0 ? 7 : 0)) for (const p of [5, 4, 3, 2]) out.push({ f, t: to, c, p }); else out.push({ f, t: to, c, p: 0, k: x || 0 });
  };
  for (let i = 0; i < 64; i++) {
    const p = b[i] * t; if (p <= 0) continue; const f = i & 7, r = i >> 3;
    if (p === 1) {
      const u = i + 8 * t;
      if (!capsOnly && u >= 0 && u < 64 && !b[u]) { add(i, u); if (r === (t > 0 ? 1 : 6) && !b[u + 8 * t]) add(i, u + 8 * t); }
      for (const d of [-1, 1]) if (on(f + d, r + t)) { const q = (r + t) * 8 + f + d; if (b[q] * t < 0) add(i, q, q); else if (q === s.ep) add(i, q, q - 8 * t); }
      continue;
    }
    const step = (x, y, far) => { let a = f + x, c = r + y; while (on(a, c)) { const q = c * 8 + a; if (b[q] * t > 0) break; if (b[q]) { add(i, q, q); break; } if (!capsOnly) add(i, q); if (!far) break; a += x; c += y; } };
    if (p === 2) KN.forEach(([x, y]) => step(x, y)); else if (p === 3) DI.forEach(([x, y]) => step(x, y, 1)); else if (p === 4) OR.forEach(([x, y]) => step(x, y, 1)); else ALL.forEach(([x, y]) => step(x, y, p === 5));
    if (p === 6 && !capsOnly) {
      const h = t > 0 ? 0 : 56, m = t > 0 ? 0 : 2;
      if (i === h + 4 && !attacked(b, i, -t)) {
        if (s.castle >> m & 1 && b[h + 7] === 4 * t && !b[h + 5] && !b[h + 6] && !attacked(b, h + 5, -t)) add(i, h + 6, -1, 1);
        if (s.castle >> m & 2 && b[h] === 4 * t && !b[h + 1] && !b[h + 2] && !b[h + 3] && !attacked(b, h + 3, -t)) add(i, h + 2, -1, 2);
      }
    }
  }
  return out;
}
const RIGHT = { 0: 2, 4: 3, 7: 1, 56: 8, 60: 12, 63: 4 };
// won=false: the attacker lost the fight. It is gone and the defender keeps its square.
export function make(s, m, won = true, track = true) {
  const b = s.b.slice(), t = s.turn, p = b[m.f], n = { b, turn: -t, castle: s.castle, ep: -1, half: s.half + 1, n: s.n + (t < 0 ? 1 : 0), seen: s.seen };
  b[m.f] = 0;
  if (won) {
    if (m.c >= 0) b[m.c] = 0; b[m.t] = m.p ? m.p * t : p;
    if (m.k) { const h = t > 0 ? 0 : 56; if (m.k === 1) { b[h + 7] = 0; b[h + 5] = 4 * t; } else { b[h] = 0; b[h + 3] = 4 * t; } }
    if (Math.abs(p) === 1 && Math.abs(m.t - m.f) === 16) n.ep = (m.t + m.f) / 2;
    n.castle &= ~(RIGHT[m.t] || 0);
  }
  n.castle &= ~(RIGHT[m.f] || 0);
  if (m.c >= 0 || Math.abs(p) === 1) n.half = 0;
  if (track) { const k = key(n); n.seen = m.c >= 0 || Math.abs(p) === 1 ? {} : { ...s.seen }; n.seen[k] = (n.seen[k] || 0) + 1; }
  return n;
}
export function legal(s, capsOnly) {
  const k = kingAt(s.b, s.turn);
  return pseudo(s, capsOnly).filter(m => {
    if (m.c >= 0 && Math.abs(s.b[m.c]) === 6) return true; // striking at the king itself is always allowed
    const n = make(s, m, true, false), q = m.f === k ? m.t : k; return !attacked(n.b, q, -s.turn);
  });
}
// null while the game goes on, otherwise { win: 1 | -1 | 0, why }
export function result(s) {
  if (kingAt(s.b, 1) < 0) return { win: -1, why: 'The White King has fallen' };
  if (kingAt(s.b, -1) < 0) return { win: 1, why: 'The Black King has fallen' };
  if (!legal(s).length) return inCheck(s) ? { win: -s.turn, why: 'Checkmate' } : { win: 0, why: 'Stalemate' };
  const left = s.b.filter(p => p && Math.abs(p) !== 6);
  if (!left.length || (left.length === 1 && [2, 3].includes(Math.abs(left[0])))) return { win: 0, why: 'Not enough pieces left' };
  if (s.half >= 100) return { win: 0, why: 'Fifty moves without a capture' };
  if (Object.values(s.seen).some(v => v >= 3)) return { win: 0, why: 'Same position three times' };
  return null;
}
const FILE = 'abcdefgh';
export function label(s, m, won = true) {
  if (m.k) return m.k === 1 ? 'O-O' : 'O-O-O'; const p = Math.abs(s.b[m.f]), L = ' NBRQK'[p - 1].trim(), cap = m.c >= 0;
  let dis = ''; if (p > 1 && p < 6) { const o = legal(s).filter(q => q.t === m.t && q.f !== m.f && Math.abs(s.b[q.f]) === p); if (o.length) dis = o.every(q => (q.f & 7) !== (m.f & 7)) ? FILE[m.f & 7] : o.every(q => q.f >> 3 !== m.f >> 3) ? (m.f >> 3) + 1 + '' : sqName(m.f); }
  const n = make(s, m, won), r = result(n);
  return (p === 1 && cap ? FILE[m.f & 7] : L) + dis + (cap ? (won ? 'x' : '†') : '') + sqName(m.t) + (won && m.p ? '=' + ' NBRQ'[m.p - 1] : '') + (r && r.why === 'Checkmate' ? '#' : inCheck(n) ? '+' : '');
}

// ---- computer player ----
const VAL = [0, 100, 320, 330, 500, 900, 20000];
// Rough chance that the first piece beats the second when both fight equally well. Measured with tools/balance.js.
export const ODDS = [null, // rows: attacker, columns: defender, both Pawn Knight Bishop Rook Queen King
  [0, .55, .22, .13, .05, .03, .12], [0, .8, .55, .42, .22, .14, .33], [0, .86, .62, .5, .66, .34, .62],
  [0, .95, .82, .5, .55, .18, .4], [0, .99, .92, .74, .87, .53, .9], [0, .91, .7, .36, .52, .17, .52]];
const centre = i => 3.5 - Math.max(Math.abs((i & 7) - 3.5), Math.abs((i >> 3) - 3.5));
function evaluate(s) {
  let v = 0; const b = s.b; let heavy = 0; for (const p of b) { const a = Math.abs(p); if (a > 1 && a < 6) heavy += VAL[a]; } const end = heavy < 2600;
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (!p) continue; const a = Math.abs(p), w = p > 0 ? 1 : -1, r = w > 0 ? i >> 3 : 7 - (i >> 3), c = centre(i); let q = VAL[a];
    if (a === 1) q += r * r * (end ? 3 : 1.2) + (c >= 2 ? 14 : 0) * (r > 2 ? 1.4 : .5); else if (a === 2) q += c * 14; else if (a === 3) q += c * 7 + (r > 0 ? 10 : 0); else if (a === 4) q += r === 6 ? 20 : 0; else if (a === 5) q += c * 2; else q += end ? c * 12 : (r === 0 && ((i & 7) > 5 || (i & 7) < 3) ? 32 : 0) - r * 16;
    v += q * w;
  }
  return v * s.turn;
}
const order = (s, l) => l.map(m => [m, m.c >= 0 ? 1000 + VAL[Math.abs(s.b[m.c])] - VAL[Math.abs(s.b[m.f])] / 10 : m.p ? 900 : 0]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
function quiet(s, a, b, d) {
  const v = evaluate(s); if (v >= b || d <= 0) return v; if (v > a) a = v;
  for (const m of order(s, pseudo(s, true))) { if (Math.abs(s.b[m.c]) === 6) return 19000; const n = make(s, m, true, false), q = -quiet(n, -b, -a, d - 1); if (q >= b) return q; if (q > a) a = q; }
  return a;
}
function search(s, d, a, b) {
  if (d <= 0) return quiet(s, a, b, 4);
  let any = false;
  for (const m of order(s, pseudo(s))) {
    if (m.c >= 0 && Math.abs(s.b[m.c]) === 6) return 19000 + d; const n = make(s, m, true, false); if (attacked(n.b, kingAt(n.b, s.turn), -s.turn)) continue;
    any = true; const v = -search(n, d - 1, -b, -a); if (v >= b) return v; if (v > a) a = v;
  }
  return any ? a : inCheck(s) ? -19000 - d : 0;
}
// Yields after each root move so the picture never stops. Captures are weighed by the odds of winning the fight.
// level: 0 rookie, 1 easy, 2 medium, 3 hard, 4 pro.
export function* think(s, level = 2) {
  const depth = [1, 1, 2, 3, 4][level], noise = [260, 70, 16, 4, 0][level], L = order(s, legal(s)); let best = null, top = -1e9; if (level === 0 && Math.random() < .5) { yield L[Math.random() * L.length | 0]; return; }
  function* deep(n, d) { if (d < 3) return -search(n, d, -1e6, 1e6); const R = order(n, legal(n)); if (!R.length) return inCheck(n) ? 19000 + d : 0; let a = -1e6; for (const m of R) { const v = -search(make(n, m, true, false), d - 1, -1e6, -a); if (v > a) a = v; if (-a < top - 60) break; yield null; } return -a; } // the first two moves are taken one at a time
  for (const m of L) {
    let v = yield* deep(make(s, m, true, false), depth - 1);
    if (m.c >= 0) { const A = Math.abs(s.b[m.f]), D = Math.abs(s.b[m.c]), p = ODDS[A]?.[D] ?? .5, lose = A === 6 ? -15000 : -search(make(s, m, false, false), Math.min(2, Math.max(0, depth - 2)), -1e6, 1e6); v = v * p + lose * (1 - p); }
    else { const r = make(s, m); if (r.seen[key(r)] > 1) v -= 40; }
    v += (Math.random() - .5) * noise; if (v > top) { top = v; best = m; } yield null;
  }
  yield best;
}
