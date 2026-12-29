// One fight, two computers, messages arriving late. Both must agree on the winner.
import { Duel, Brain } from '../web/js/duel.js'; import { start } from '../web/js/rules.js';
let bad = 0, far = 0, n = 0; const kinds = {};
for (const [lag, rate, tag] of [[.03, 1 / 30, 'direct'], [.18, 1 / 8, 'relay'], [1.1, 1 / 8, 'very slow'], [2.4, 1 / 8, 'awful']]) for (let g = 0; g < 24; g++) {
  const b = start().b, A = 1 + g % 6, B = 1 + (g * 5 + (g / 6 | 0)) % 6; b[28] = A; b[35] = -B; const mk = i => new Duel({ a: [A, 1], d: [B, -1], local: [i === 0, i === 1], from: 28, to: 35, at: 35, board: b, judge: (globalThis.arguments || [])[0] === 'old' ? undefined : i === g % 2 }), D = [mk(0), mk(1)], P = [new Brain(1), new Brain(1)], wire = []; P.forEach((p, i) => p.I.yaw = D[i].f[i].yaw); let t = 0, st = 0;
  while ((!D[0].over || !D[1].over) && t < 160) { t += 1 / 40; st += 1 / 40; for (const i of [0, 1]) { const I = [null, null]; I[i] = P[i].think(D[i], i, 1 / 40); D[i].lastI = I; if (g % 3 === 0 && t > 6 && !D[i].fell[i] && t > 6 + i * g * .09) D[i].die(D[i].f[i]); /* every third fight both fall almost together */ D[i].step(1 / 40, I); for (const m of D[i].out) wire.push([t + lag * (.7 + Math.random() * .3), 1 - i, JSON.stringify(m)]); D[i].out.length = 0; for (const e of D[i].ev) if (e.k === 'hit') kinds[e.r] = (kinds[e.r] || 0) + 1; D[i].ev.length = 0; }
    if (st > rate) { st = 0; for (const i of [0, 1]) wire.push([t + lag, 1 - i, null, D[i].state(i)]); if (t > 5) { far = Math.max(far, Math.hypot(D[0].f[0].x - D[1].f[0].x, D[0].f[0].z - D[1].f[0].z)); n++; } }
    for (let k = 0; k < wire.length;) if (wire[k][0] <= t) { const [, to, m, s] = wire.splice(k, 1)[0]; if (m) D[to].hear(JSON.parse(m)); else D[to].setState(s, lag > .1); } else k++; }
  if (D[0].winner !== D[1].winner || D[0].winner < 0) { bad++; print('FAIL', tag, A, B, D[0].winner, D[1].winner, t); }
}
print('hits seen', JSON.stringify(kinds)); print('largest gap between the two views of a warrior: ' + far.toFixed(1) + ' m'); print(bad ? bad + ' FAILED' : 'both computers agreed every time');
