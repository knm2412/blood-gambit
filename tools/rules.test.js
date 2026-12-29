import * as R from '../web/js/rules.js';
const perft = (s, d) => { if (!d) return 1; let n = 0; for (const m of R.legal(s)) n += perft(R.make(s, m, true, false), d - 1); return n; };
const part = globalThis.arguments?.[0] || 'rules'; let bad = 0; const is = (what, a, b) => { if (a !== b) bad++; print((a === b ? 'ok   ' : 'FAIL ') + what + ' ' + a + (a === b ? '' : ' expected ' + b)); };
if (part === 'rules') {
is('start depth 4', perft(R.start(), 4), 197281);
is('kiwipete depth 3', perft(R.load('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 3), 97862);
is('endgame depth 4', perft(R.load('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'), 4), 43238);
is('promotion depth 3', perft(R.load('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -'), 3), 9467);
is('position 5 depth 3', perft(R.load('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -'), 3), 62379);
is('mate', R.result(R.load('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq -')).why, 'Checkmate');
is('stalemate', R.result(R.load('7k/5Q2/6K1/8/8/8/8/8 b - -')).why, 'Stalemate');
// losing a capture
let s = R.load('4k3/8/8/3p4/4P3/8/8/4K3 w - -'), m = R.legal(s).find(m => m.c >= 0), n = R.make(s, m, false);
is('failed attacker is gone', n.b[m.f], 0); is('defender stays', n.b[m.t], -1); is('turn passes', n.turn, -1);
// failing to take the checking piece leaves the king open to attack
s = R.load('4k3/8/8/8/8/8/3Pq3/3K4 w - -'); m = R.legal(s).find(m => m.c >= 0); n = R.make(s, m, false); is('a king that attacks and loses is gone', R.result(n).win, -1);
s = R.load('4k3/8/8/8/4r3/3P4/8/4K3 w - -'); m = R.legal(s).find(m => m.f === 19 && m.c >= 0); n = R.make(s, m, false);
const kk = R.legal(n).find(m => m.t === 4); is('king can then be struck', !!kk, true); is('and winning that ends it', R.result(R.make(n, kk)).win, -1); is('or the king holds', R.result(R.make(n, kk, false))?.win, 0 );
}
if (part === 'games') {
// whole games against itself with random fights
for (let g = 0; g < 3; g++) { let s = R.start(), i = 0, r; while (!(r = R.result(s)) && i++ < 200) { let mv; for (const x of R.think(s, g % 2)) mv = x; s = R.make(s, mv, mv.c < 0 || Math.random() < .6); } print('game ' + g + ': ' + i + ' moves, ' + (r ? r.why : 'unfinished')); }
for (const l of [3, 4]) { let t0 = Date.now(), gap = 0, p = t0; for (const x of R.think(R.load("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -"), l)) { const n = Date.now(); gap = Math.max(gap, n - p); p = n; } print("level " + l + " thinks " + (Date.now() - t0) + " ms, longest pause " + gap); }
}
print(bad ? bad + ' FAILED' : 'all good');
