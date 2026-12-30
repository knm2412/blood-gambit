import { yard } from './yard.js';
// Bishop against pawn: how often the bishop wins, by each fighter's skill. -- <bishop level> [rounds]
import { Duel, Brain } from '../web/js/duel.js'; import { start } from '../web/js/rules.js';
const L = +(arguments[0] || 2), N = +(arguments[1] || 150), out = [];
for (const atk of [1, 0]) for (let P = 0; P < 5; P++) { let w = 0; for (let r = 0; r < N; r++) { const b = start().b; for (let i = 0; i < 64; i++) if (b[i] && Math.random() < .35) b[i] = 0; const from = 24 + (Math.random() * 8 | 0), to = 32 + (Math.random() * 8 | 0), A = atk ? 3 : 1, D = atk ? 1 : 3; b[from] = A; b[to] = -D;
  const d = new Duel({ a: [A, 1], d: [D, -1], local: [true, true], from, to, at: to, board: b }), me = atk ? 0 : 1, p = [0, 1].map(i => new Brain(i === me ? L : P)); d.land = yard; p.forEach((x, i) => x.I.yaw = d.f[i].yaw); d.lastI = [p[0].I, p[1].I];
  while (!d.over && d.t < 150) { d.step(1 / 40, [p[0].think(d, 0, 1 / 40), p[1].think(d, 1, 1 / 40)]); d.ev.length = d.out.length = 0; } if (d.winner === me) w++; } out.push(Math.round(w / N * 100)); }
print(`bishop level ${L}: attacking ${out.slice(0, 5).map(v => String(v).padStart(4)).join('')}   defending ${out.slice(5).map(v => String(v).padStart(4)).join('')}`);
