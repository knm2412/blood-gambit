import { yard } from './yard.js';
// Who wins when two equally good computer fighters meet? Prints the attacker's chance to win. Usage: -- <attacker kind> [rounds] [skill 0-4]
import { Duel, Brain, KIT } from '../web/js/duel.js'; import { start } from '../web/js/rules.js';
const A = +(arguments[0] || 1), N = +(arguments[1] || 60), LV = +(arguments[2] || 2), row = []; let time = 0, n = 0, burn = 0;
for (let D = 1; D <= 6; D++) { let w = 0; for (let r = 0; r < N; r++) { const b = start().b; for (let i = 0; i < 64; i++) if (b[i] && Math.random() < .35) b[i] = 0; const from = 24 + (Math.random() * 8 | 0), to = 32 + (Math.random() * 8 | 0); b[from] = A; b[to] = -D;
  const d = new Duel({ a: [A, 1], d: [D, -1], local: [true, true], from, to, at: to, board: b }), p = [new Brain(LV), new Brain(LV)]; d.land = yard; p.forEach((x, i) => x.I.yaw = d.f[i].yaw); d.lastI = [p[0].I, p[1].I];
  while (!d.over && d.t < 150) { d.step(1 / 40, [p[0].think(d, 0, 1 / 40), p[1].think(d, 1, 1 / 40)]); d.ev.length = d.out.length = 0; if (d.f.some(f => !Number.isFinite(f.x + f.hp + f.y))) throw 'bad number'; } if (d.winner === 0) w++; time += d.t; n++; if (d.t > 60) burn++; } row.push(w / N); }
print(KIT[A].name.padEnd(7) + row.map(v => (v * 100).toFixed(0).padStart(5)).join('') + `   avg ${(time / n).toFixed(0)}s, over a minute ${(burn / n * 100).toFixed(0)}%`);
