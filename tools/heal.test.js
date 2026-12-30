// Health comes back after a few quiet seconds, stops at full, and any hit or fire starts the wait again.
import { Duel, blank, REST, HEAL } from '../web/js/duel.js'; let bad = 0; const ok = (n, v) => { print((v ? 'ok   ' : 'FAIL ') + n); if (!v) bad++; };
const d = new Duel({ a: [1, 1], d: [4, -1], local: [true, true], from: 28, to: 35, at: 35, board: new Array(64).fill(0) }), [a] = d.f, go = s => { for (let i = 0; i < s * 60; i++) d.step(1 / 60, [blank(), blank()]); }; go(4.6);
a.inv = 0; d.take(a, 50, {}, 1, 0); const low = a.hp; go(REST - .2); ok('nothing at first', a.hp === low); go(2.2); ok('then it climbs: +' + (a.hp - low).toFixed(0), Math.abs(a.hp - low - HEAL * 2) < 1 && a.healing);
d.take(a, 10, {}, 1, 0); const h = a.hp; go(REST - .2); ok('a hit starts the wait again', a.hp === h); go(20); ok('stops at full', a.hp === a.max && !a.healing); a.hp = 0; a.calm = 99; d.die(a); go(1); ok('the dead stay dead', a.hp === 0); print(bad ? bad + ' FAILED' : 'all good');
