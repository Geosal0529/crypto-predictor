// Engine-only load test: many rooms of 20 players each play a normal game to the end, with no network.
// Measures only the cost of the game logic; it says nothing about relays, browsers or the internet.
// Run: node test/load-engine.js
const fs = require('fs'), path = require('path');
const { makeEngine, RULES, LENS } = new Function(fs.readFileSync(path.join(__dirname, '../src/engine.js'), 'utf8') + '\nreturn { makeEngine: makeEngine, RULES: RULES, LENS: LENS };')();
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const build = len => { const L = LENS[len], qs = []; [['e', 0], ['m', 1], ['h', 2]].forEach(([k, lv]) => { for (let i = 0; i < L[k]; i++) qs.push({ id: k + i, lv, c: 'c', q: 'q', o: ['a', 'b', 'c', 'd'], ok: i % 4 }); }); return qs; };
function run(rooms) {
  const r = rng(rooms), E = [], lat = [];
  let events = 0, t = 1e6, ended = 0, bad = 0;
  for (let i = 0; i < rooms; i++) { const e = makeEngine({ room: 'R' + i, rules: RULES, build }); for (let p = 0; p < 20; p++) e.join(t, 'p' + p, 'n' + p); e.control(t, 'start'); E.push(e); }
  const heap0 = process.memoryUsage().heapUsed, w0 = process.hrtime.bigint();
  while (ended < rooms && t < 1e6 + 3600000) {
    t += 250;
    for (let i = 0; i < rooms; i++) {
      const e = E[i], G = e.state(); if (G.ph === 'end') continue;
      const s = process.hrtime.bigint();
      if (t % 2000 === 0) for (let p = 0; p < 20; p++) { e.seen(t, 'p' + p); events++; }
      if (G.ph === 'open') { for (let k = 0; k < 20; k++) { if (r() < 0.15) { e.buzz(t, 'p' + k, G.qi, G.att); events++; } } }
      else if (G.ph === 'ans' && r() < 0.5) { e.answer(t, G.who, G.qi, r() < 0.55 ? e.curQ().ok : Math.floor(r() * 4)); events++; }
      e.tick(t); events++; e.view(t); e.fx(); e.dirty();
      lat.push(Number(process.hrtime.bigint() - s) / 1000);
      if (e.state().ph === 'end') { ended++; const sum = {}; G.led.forEach(x => { sum[x.id] = (sum[x.id] || 0) + x.d; }); if (!G.players.every(p => (sum[p.id] || 0) === p.s)) bad++; }
    }
  }
  const ms = Number(process.hrtime.bigint() - w0) / 1e6; lat.sort((a, b) => a - b);
  const q = p => lat[Math.min(lat.length - 1, Math.floor(p * lat.length))];
  return { rooms, players: rooms * 20, finished: ended, ledgerErrors: bad, events, wallMs: +ms.toFixed(0), eventsPerSec: Math.round(events / (ms / 1000)), stepMicros: { mean: +(lat.reduce((a, b) => a + b, 0) / lat.length).toFixed(1), p95: +q(0.95).toFixed(1), p99: +q(0.99).toFixed(1), max: +lat[lat.length - 1].toFixed(0) }, heapMB: +((process.memoryUsage().heapUsed - heap0) / 1048576).toFixed(1), simulatedMinutes: +((t - 1e6) / 60000).toFixed(1) };
}
[1, 10, 100, 1000].forEach(n => console.log(JSON.stringify(run(n))));
