// Playing with somebody over the internet by a short code.
// Free public message services introduce the two computers (they only ever see scrambled bytes),
// then the computers talk directly. If a direct line is impossible, a message service carries the game instead.
// Every code is on all the services at once, so one that works is enough.
const SERVICES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
export const VERSION = 9; // both players need the same one
// Browsers nearly stop the timers of a hidden tab, and then the services hang up. A worker's timers keep going.
const every = (ms, f) => { try { const u = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = f; w.onerror = () => { w.terminate(); w.t = setInterval(f, ms); }; return () => { w.terminate(); clearInterval(w.t); }; } catch { const t = setInterval(f, ms); return () => clearInterval(t); } };
const LET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', enc = new TextEncoder(), dec = new TextDecoder();
const token = n => [...crypto.getRandomValues(new Uint8Array(n))].map(v => LET[v % LET.length]).join('');
export const newCode = () => token(6);
export const cleanCode = s => { const t = [...(s || '').toUpperCase()].map(c => c === 'O' || c === '0' ? 'Q' : 'IL1'.includes(c) ? 'J' : c).filter(c => LET.includes(c)).join(''); return t.length === 6 ? t : null; };

const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
class Mqtt { // just enough of MQTT 3.1.1
  constructor(url, topics, got, up, down) { Object.assign(this, { url, topics, got, up, down, dead: false, ready: false, tries: 0, redial: 0, beat: Date.now() }); this.dial(); }
  tick(now) { if (this.redial && now > this.redial) { this.redial = 0; this.dial(); } if (this.ready && now - this.beat > 12000) { this.beat = now; if (now - this.heard > 40000) this.ws.close(); else this.raw(0xc0, []); } }
  dial() {
    if (this.dead) return; const ws = this.ws = new WebSocket(this.url, 'mqtt'); ws.binaryType = 'arraybuffer'; this.box = new Uint8Array(0); const late = setTimeout(() => ws.close(), 15000);
    ws.onopen = () => this.raw(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('bg' + token(12))]);
    ws.onmessage = e => { this.heard = Date.now(); const n = new Uint8Array(this.box.length + e.data.byteLength); n.set(this.box); n.set(new Uint8Array(e.data), this.box.length); this.box = n; this.parse(() => clearTimeout(late)); };
    ws.onclose = () => { clearTimeout(late); if (this.ws !== ws || this.dead) return; this.ready = false; this.down?.(++this.tries); this.redial = Date.now() + Math.min(6000, 700 * this.tries); };
  }
  raw(kind, body) { if (this.ws.readyState !== 1) return; const h = [kind]; let n = body.length; do { let b = n & 127; n >>= 7; if (n) b |= 128; h.push(b); } while (n); const o = new Uint8Array(h.length + body.length); o.set(h); o.set(body, h.length); this.ws.send(o); }
  parse(ok) {
    for (;;) {
      const b = this.box; if (b.length < 2) return; let n = 0, at = 1, sh = 0; for (;;) { if (at >= b.length) return; if (at > 4) return this.ws.close(); n |= (b[at] & 127) << sh; sh += 7; if (!(b[at++] & 128)) break; }
      if (n > 1 << 18) return this.ws.close(); if (b.length < at + n) return; const body = b.subarray(at, at + n); this.box = b.slice(at + n); const k = b[0] >> 4;
      if (k === 2) { if (body[1]) return this.ws.close(); this.raw(0x82, [0, 1, ...this.topics.flatMap(t => [...str(t), 0])]); } else if (k === 9) { ok(); this.ready = true; this.tries = 0; this.up?.(); }
      else if (k === 3) { const l = body[0] << 8 | body[1]; this.got(dec.decode(body.subarray(2, 2 + l)), body.slice(2 + l)); }
    }
  }
  send(topic, data) { if (this.ready) { const t = str(topic), o = new Uint8Array(t.length + data.length); o.set(t); o.set(data, t.length); this.raw(0x30, o); } }
  stop() { this.dead = true; try { this.raw(0xe0, []); this.ws.close(); } catch { } }
}

export class Link {
  // on: { ready() code works, open() someone is here, msg(m), state(a, slow), quiet(seconds), bye(), trouble(text) }
  constructor(code, host, on) {
    Object.assign(this, { code, host, on, me: token(10), them: null, seq: 0, have: 0, wait: [], early: {}, last: 0, over: false, direct: false, slowAt: 0 }); this.begin().catch(() => this.on.trouble?.('Could not go online'));
  }
  async begin() {
    // Slow on purpose, so nobody can run through all the codes.
    const base = await crypto.subtle.importKey('raw', enc.encode(this.code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('blood gambit'), iterations: 250000 }, base, 384));
    this.key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']); if (this.over) return;
    this.topic = 'bldgmbt/' + [...bits.slice(0, 16)].map(v => v.toString(16).padStart(2, '0')).join('');
    const mine = this.topic + (this.host ? '/h' : '/g'); this.began = Date.now();
    this.lines = SERVICES.filter((_, i) => Link.only === undefined || Link.only === i).map((url, i) => { const l = new Mqtt(url, [mine], (t, d) => this.unseal(d, l), () => { this.on.ready?.(); if (!this.host && !this.them) this.post({ hi: 1, v: VERSION }); }, () => { if (!this.them && this.lines?.every(k => !k.ready && k.tries >= 2)) this.on.trouble?.('Cannot reach the internet. Still trying…'); }); return l; });
    this.timer = every(300, () => this.tick());
  }
  async post(p) { p.f = this.me; const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify(p)))), o = new Uint8Array(12 + d.length); o.set(iv); o.set(d, 12); const to = this.topic + (this.host ? '/g' : '/h'), one = this.them && this.via?.ready && Date.now() - this.viaAt < 5000; for (const l of this.lines) if (!one || l === this.via) l.send(to, o); }
  async unseal(d, line) { try { const p = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, this.key, d.slice(12)))); if (!this.them || p.f === this.them) { if (line !== this.via && !(Date.now() - this.viaAt < 1500)) this.via = line; if (line === this.via) this.viaAt = Date.now(); } this.take(p); } catch { } }
  take(p) {
    if (this.over || !p || typeof p.f !== 'string') return;
    if (!this.them) {
      if (this.host && p.hi) { if (p.v !== VERSION) { this.post({ old: p.f }); this.on.trouble?.('Both of you need to refresh the page'); return; } this.them = p.f; this.post({ yo: p.f }); this.opened(); } else if (!this.host && p.yo === this.me) { this.them = p.f; this.opened(); } else if (!this.host && p.old === this.me) { this.on.trouble?.('Both of you need to refresh the page'); this.close(); } else if (!this.host && p.full === this.me) { this.on.trouble?.('That game is already full'); this.close(); } return;
    }
    if (p.f !== this.them) { if (this.host && p.hi) this.post({ full: p.f }); return; }
    this.last = Date.now(); if (p.hi) { this.post({ yo: p.f }); return; } if (p.bye) { this.over = true; this.stop(); this.on.bye?.(); return; }
    if (p.a !== undefined) this.wait = this.wait.filter(q => q[0] > p.a);
    if (p.st) this.on.state?.(p.st, !p.d);
    if (p.s) { if (p.s > this.have && p.s < this.have + 500) this.early[p.s] = p.m; while (this.early[this.have + 1] !== undefined) { const m = this.early[++this.have]; delete this.early[this.have]; if (m && m.rtc) this.rtcIn(m.rtc); else this.on.msg?.(m); } this.pass({ a: this.have }); }
  }
  opened() { this.last = Date.now(); this.on.open?.(); if (this.host) this.rtcStart(); }
  pass(p) { if (this.direct && this.dc.readyState === 'open') { p.f = this.me; p.d = 1; this.dc.send(JSON.stringify(p)); } else this.post(p); }
  send(m) { if (this.over) return; this.wait.push([++this.seq, m, Date.now()]); this.pass({ s: this.seq, m, a: this.have }); }
  // Where my warrior is. Sent often and never repeated; the message service only takes a few a second.
  get rate() { return this.direct ? 1 / 30 : 1 / 7; }
  state(st) { if (this.over || !this.them) return; if (this.direct && this.du?.readyState === 'open') { if (this.du.bufferedAmount < 4000) this.du.send(JSON.stringify({ f: this.me, st, d: 1 })); } else this.post({ st }); }
  // The page was frozen (a phone went to another app): time asleep is not the other player's silence, and old lines may be dead.
  back() { const now = Date.now(), gone = now - (this.ticked || now); if (gone < 4000 || this.over) return; this.last += gone; this.ticked = now; for (const l of this.lines || []) { if (l.ready && now - (l.heard || 0) > 4000) l.ws.close(); if (l.redial) l.redial = now; } }
  tick() {
    this.back(); const now = this.ticked = Date.now(); for (const l of this.lines) l.tick(now); if (!this.them) { if (!this.host && now - (this.asked || 0) > 1200 && this.lines.some(l => l.ready)) { this.asked = now; this.post({ hi: 1, v: VERSION }); if ((this.n = (this.n || 0) + 1) === 9) this.on.trouble?.('Nobody there yet, still looking. Check the code, and both refresh the page.'); } return; }
    for (const q of this.wait.slice(0, 6)) if (now - q[2] > 800) { q[2] = now; this.pass({ s: q[0], m: q[1], a: this.have }); }
    if (now - (this.beat || 0) > 2000) { this.beat = now; this.pass({ a: this.have }); } const gap = (now - this.last) / 1000; if (gap > 5 && this.direct) this.direct = false; this.on.quiet?.(gap);
  }
  // ---- the direct line ----
  pc() { const pc = this.peer = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }); pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) this.direct = false; }; return pc; }
  wire(d) { if (d.label === 'r') this.dc = d; else this.du = d; const up = () => { if (this.dc?.readyState === 'open' && this.du?.readyState === 'open') this.direct = true; }; d.onopen = up; d.onclose = () => { this.direct = false; }; d.onmessage = e => { try { const p = JSON.parse(e.data); if (p.f === this.them) { this.direct ||= this.dc?.readyState === 'open' && this.du?.readyState === 'open'; this.take(p); } } catch { } }; up(); }
  async whole(pc) { if (pc.iceGatheringState !== 'complete') await new Promise(r => { const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); return { type: pc.localDescription.type, sdp: pc.localDescription.sdp }; }
  async rtcStart() { if (Link.relayOnly) return; try { const pc = this.pc(); this.wire(pc.createDataChannel('r')); this.wire(pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(); this.send({ rtc: await this.whole(pc) }); } catch { } }
  async rtcIn(d) { try { if (d.type === 'offer') { const pc = this.pc(); pc.ondatachannel = e => this.wire(e.channel); await pc.setRemoteDescription(d); await pc.setLocalDescription(); this.send({ rtc: await this.whole(pc) }); } else await this.peer.setRemoteDescription(d); } catch { } }
  stop() { this.timer?.(); setTimeout(() => { this.lines?.forEach(l => l.stop()); this.peer?.close(); }, 400); }
  close() { if (this.over) return; if (this.them) { this.pass({ bye: 1 }); if (this.direct) this.post({ bye: 1 }); } this.over = true; this.stop(); }
}
