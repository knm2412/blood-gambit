// Playing with fingers. In a fight the left thumb walks, the right thumb looks and the buttons do the rest;
// on the board a finger picks and drags pieces, and two fingers turn and zoom.
const Q = new URLSearchParams(location.search);
export const TOUCH = Q.has('touch') || (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches);
const REACH = 50; // how far the walking thumb goes for full speed, in points

// o: { cv, inp, fighting(), press(a), lift(a), down(e), move(e), up(e), cancel(), pinch(zoom, dx, dy), wake() }
export function touchControls(o) {
  const { cv, inp } = o, html = document.documentElement, stick = document.querySelector('#stick'), knob = stick.firstElementChild, on = new Map(); // finger id -> what it is doing
  html.classList.add('touch');
  const fake = t => ({ clientX: t.clientX, clientY: t.clientY, button: 0, ctrlKey: false, target: cv }), board = () => [...on.values()].filter(f => f.k === 'board' || f.k === 'pair');
  const rest = () => { inp.sx = inp.sz = 0; stick.classList.remove('on'); };
  function walk(f, t) {
    let x = t.clientX - f.x0, y = t.clientY - f.y0; const L = Math.hypot(x, y) || 1; if (L > REACH * 1.5) { f.x0 = t.clientX - x / L * REACH * 1.5; f.y0 = t.clientY - y / L * REACH * 1.5; stick.style.translate = `${f.x0}px ${f.y0}px`; } // the circle follows a thumb that wanders off
    const m = Math.min(1, L / REACH), k = m < .16 ? 0 : (m - .16) / .84; inp.sx = x / L * k; inp.sz = -y / L * k; knob.style.translate = `${x / L * m * REACH}px ${y / L * m * REACH}px`;
  }
  const span = ([a, b]) => ({ d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  document.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) {
      const b = t.target.closest?.('[data-t]'); if (!b && t.target !== cv) continue; e.preventDefault();
      if (o.fighting()) {
        if (b) { b.classList.add('dn'); on.set(t.identifier, { k: 'button', a: b.dataset.t, b, x: t.clientX, y: t.clientY }); o.press(b.dataset.t); }
        else if (t.clientX < innerWidth * .42 && ![...on.values()].some(f => f.k === 'walk')) { on.set(t.identifier, { k: 'walk', x0: t.clientX, y0: t.clientY }); stick.style.translate = `${t.clientX}px ${t.clientY}px`; knob.style.translate = '0px 0px'; stick.classList.add('on'); }
        else on.set(t.identifier, { k: 'look', x: t.clientX, y: t.clientY });
      } else if (!b) {
        const had = board(); if (!had.length) { on.set(t.identifier, { k: 'board', x: t.clientX, y: t.clientY }); o.down(fake(t)); } else if (had.length === 1) { had[0].k = 'pair'; o.cancel(); on.set(t.identifier, { k: 'pair', x: t.clientX, y: t.clientY }); }
      }
    }
  }, { passive: false });
  document.addEventListener('touchmove', e => {
    const two = board(), was = two.length === 2 && span(two);
    for (const t of e.changedTouches) {
      const f = on.get(t.identifier); if (!f) continue; e.preventDefault();
      if (f.k === 'walk') walk(f, t); else if (f.k === 'board') o.move(fake(t)); else if (f.k !== 'pair' && o.fighting()) { inp.dx += (t.clientX - f.x) * 3; inp.dy += (t.clientY - f.y) * 2.6; } // the buttons turn you too, so you can aim while attacking
      f.x = t.clientX; f.y = t.clientY;
    }
    if (was && two.every(f => f.k === 'pair')) { const s = span(two); o.pinch(was.d / s.d, s.x - was.x, s.y - was.y); }
  }, { passive: false });
  const end = gone => e => {
    for (const t of e.changedTouches) {
      const f = on.get(t.identifier); if (!f) continue; on.delete(t.identifier); if (e.cancelable) e.preventDefault(); o.wake();
      if (f.k === 'walk') rest(); else if (f.k === 'button') { f.b.classList.remove('dn'); if (gone) inp.downAt = 0; o.lift(f.a); } else if (f.k === 'board') { if (gone || o.fighting()) o.cancel(); else o.up(fake(t)); } else if (f.k === 'pair') for (const q of board()) q.k = 'spent';
    }
  };
  document.addEventListener('touchend', end(false), { passive: false }); document.addEventListener('touchcancel', end(true), { passive: false });
  for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault()); // no page zoom on iPhone
  // Is a thumb steering or attacking right now?
  return { get busy() { let v = 0; for (const f of on.values()) v = Math.max(v, f.k === 'button' && f.a === 'light' ? 2 : f.k === 'look' || f.k === 'walk' ? 1 : 0); return v; } };
}

// Keeps the screen from going dark while the other player thinks.
let awake = null; export async function stayAwake(v) { try { if (!v) { awake?.release(); awake = null; } else if (!awake || awake.released) awake = await navigator.wakeLock?.request('screen'); } catch { } }
export function wholeScreen() { if (document.fullscreenElement || matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => { }); } catch { } }
