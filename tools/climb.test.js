// Somebody hiding on a block or far away in the room: do bots get to them? 
import { Duel, Brain, blank } from '../web/js/duel.js'; import { start } from '../web/js/rules.js'; let bad = 0;
for (const [name, h, x, z] of [['on a crate', .9, 26, 0], ['on a 3 m block', 3, 26, 5], ['on a 4.5 m roof', 4.5, -28, 20], ['in the far corner', -1.3, 55, -55]]) for (const kind of [1, 2, 4, 5, 6]) { let got = 0, sum = 0; const N = 8;
  for (let r = 0; r < N; r++) { const b = start().b; b[28] = 1; b[35] = -kind; const d = new Duel({ a: [1, 1], d: [kind, -1], local: [true, true], from: 28, to: 35, at: 35, board: b }); d.land = (X, Z) => { const q = Math.max(Math.abs(X), Math.abs(Z)); return q <= 16.05 ? 0 : q <= 18.2 ? .12 : q > 60 ? 99 : Math.abs(X - x) < 3 && Math.abs(Z - z) < 3 ? h : -1.3; };
    const p = new Brain(2), I = blank(); p.I.yaw = d.f[1].yaw; const m = d.f[0]; while (d.t < 45) { if (d.t < .05) { m.x = x; m.z = z; m.y = h; } m.hp = m.max; d.f[1].hp = d.f[1].max; const was = m.hp; d.step(1 / 40, [I, p.think(d, 1, 1 / 40)]); d.ev.length = d.out.length = 0; if (m.hp < was) { got++; sum += d.t; break; } } }
  if (got < N - 1) bad++; print(`${got < N - 1 ? 'FAIL' : 'ok  '} ${name}, kind ${kind}: hit ${got}/${N}, after ${(sum / (got || 1)).toFixed(1)} s`); }
print(bad ? bad + ' FAILED' : 'all good');
