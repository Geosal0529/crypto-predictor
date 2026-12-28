// Soak test: phones play game after game on their own; the TV page's memory and DOM size are sampled.
// Run: node test/soak.js [minutes] [speed] [length s|m|l] [chance that a phone buzzes at each look, default 0.25]
// A low chance (for example 0.03) leaves many questions without any buzz, which exercises the replacement of unanswered questions and the automatic pause.
const { setup } = require('./lib');
(async () => {
  const MIN = +process.argv[2] || 8, FAST = +process.argv[3] || 6, LEN = process.argv[4] || 'm', PB = +process.argv[5] || 0.25;
  const T = await setup({ fast: FAST });
  const host = await T.host();
  const room = (await T.st(host)).room;
  const P = [];
  for (let i = 0; i < 4; i++) P.push(await T.player(room, 'آلي ' + (i + 1)));
  await host.waitForFunction(() => window.__host.state().players.length === 4);
  await host.evaluate(l => window.__host.control('len', l), LEN);
  for (const p of P) await p.evaluate(PB => { setInterval(() => {
    const b = document.querySelector('.buzz.on'); if (b && Math.random() < PB) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    const o = document.querySelectorAll('.popt:not([disabled])'); if (o.length && Math.random() < 0.5) o[Math.floor(Math.random() * o.length)].click();
    const s = document.querySelector('[data-act=start]'); if (s && Math.random() < 0.3) s.click();
    const r = document.querySelector('[data-act=resume]'); if (r && Math.random() < 0.3) r.click();      // the game pauses itself after five questions in a row with no buzz
  }, 120); }, PB);
  const sample = () => host.evaluate(() => { if (window.gc) window.gc(); const g = window.__host.state(); return { heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(2), nodes: document.getElementsByTagName('*').length, gid: g.gid, ph: g.ph, q: (g.qi + 1) + '/' + g.qs.length, swapped: g.sw || 0, shown: g.u || 0, paused: g.paused || 0, low: Math.min.apply(null, g.players.map(p => p.s)), ls: Object.keys(localStorage).reduce((a, k) => a + localStorage.getItem(k).length, 0) }; });
  const t0 = Date.now(), rows = []; let lowSeen = 0;      // lowSeen: the lowest score at any sample, over all the games (the phones answer at random, so scores go far below zero)
  while (Date.now() - t0 < MIN * 60000) { await T.sleep(30000); const s = await sample(); s.min = +((Date.now() - t0) / 60000).toFixed(1); rows.push(s); lowSeen = Math.min(lowSeen, s.low); console.log(JSON.stringify(s)); }
  const st = await T.st(host), sum = {}; st.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; });
  console.log('RESULT ' + JSON.stringify({ minutes: MIN, speed: FAST, length: LEN, games: st.gid, heapFirst: rows[1] ? rows[1].heapMB : rows[0].heapMB, heapLast: rows[rows.length - 1].heapMB, heapMax: Math.max.apply(null, rows.map(r => r.heapMB)), nodesMax: Math.max.apply(null, rows.map(r => r.nodes)), ledgerOK: st.players.every(p => (sum[p.id] || 0) === p.s), lowest: lowSeen, scores: st.players.map(p => p.s), powers: st.players.map(p => p.pk).join(','), errors: T.errors.filter(e => !/WebSocket connection/.test(e)).length }));
  await T.stop();
})().catch(e => { console.error(e); process.exit(1); });
