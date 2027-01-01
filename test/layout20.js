// Worst-case layout check: 20 players with 16-character names, injected as raw join messages.
const { setup } = require('./lib');
(async () => {
  const T = await setup({ fast: 4 });
  const host = await T.host();
  const room = (await T.st(host)).room, topic = 'mq2/' + room + '/c';
  const key = i => ('layoutkey' + i + 'xxxxxxxxxxxxxxxx').slice(0, 18);
  const ping = async () => { for (let i = 0; i < 20; i++) await T.raw(topic, { t: 'p', key: key(i), m: 'p' + Date.now() + i }); };
  for (let i = 0; i < 20; i++) await T.raw(topic, { t: 'j', key: key(i), m: 'j' + i, n: 'عبدالرحمن الطويل' + (i + 1) });
  await host.waitForFunction(() => window.__host.state().players.length === 20);
  await T.sleep(300);
  const lob = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(), go = document.getElementById('go').getBoundingClientRect(), ru = document.querySelector('.rules').getBoundingClientRect(), pc = document.querySelector('.pcount').getBoundingClientRect(); const chips = Array.prototype.map.call(document.querySelectorAll('.pchip'), c => c.getBoundingClientRect()); return { n: chips.length, inside: chips.every(c => c.left >= st.left && c.right <= st.right && c.bottom <= go.top + 2), go: go.bottom <= st.bottom, gap: pc.top - ru.bottom }; });
  console.log('lobby', JSON.stringify(lob));
  await host.screenshot({ path: __dirname + '/shots/v2-lobby20w.png' });
  await host.evaluate(() => { const g = window.__host.state(); g.players.forEach((p, i) => { p.s = (20 - i) * 150; }); window.__host.control('len', 's'); window.__host.control('start'); });
  await T.waitPh(host, 'open'); await ping();
  await host.evaluate(() => { const g = window.__host.state(); g.players[2].pen = 2; g.players[2].bq = 1; g.players[4].fs = 2; g.players[1].lk = 1; g.who = null; window.__host.control('len', 's'); });
  await T.raw(topic, { t: 'b', key: key(15), m: 'b1', k: 0, a: 0 }); await T.waitPh(host, 'ans'); await T.sleep(1100);
  const side = await host.evaluate(() => { const sd = document.getElementById('side').getBoundingClientRect(); return Array.prototype.map.call(document.querySelectorAll('.side .row,.side .more'), r => { const b = r.getBoundingClientRect(); return b.bottom <= sd.bottom && b.left >= sd.left && b.right <= sd.right; }); });
  console.log('side rows fit', side.length, side.every(Boolean));
  await host.screenshot({ path: __dirname + '/shots/v2-q20w.png' });
  await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end'); await T.sleep(300);
  const fin = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(); const r = Array.prototype.map.call(document.querySelectorAll('.brow'), b => b.getBoundingClientRect()); const names = Array.prototype.map.call(document.querySelectorAll('.brow .nm'), n => n.scrollWidth <= n.clientWidth + 1); const lb = document.querySelector('.lbrow .btn').getBoundingClientRect(), ag = document.getElementById('again').getBoundingClientRect(); return { n: r.length, inside: r.every(b => b.top >= st.top && b.bottom <= st.bottom && b.left >= st.left && b.right <= st.right), fullNames: names.filter(Boolean).length, lobbyBtn: lb.width > 0 && lb.top >= ag.bottom && lb.bottom <= st.bottom && lb.left >= st.left && lb.right <= st.right }; });
  console.log('final', JSON.stringify(fin));
  if (!fin.inside || !fin.lobbyBtn) { console.error('the final screen with twenty tied players is not in order'); process.exitCode = 1; }
  await host.screenshot({ path: __dirname + '/shots/v2-final20w.png' });
  // the stage strip in the header: a counter per stage in every usual game (since preview.15 the two buttons of the display sit beside it; a dot per question is left for tiny games),
  // between the game's name and the two buttons «إيقاف مؤقت» and «إنهاء اللعبة», which sit beside the room code
  for (const len of ['s', 'm', 'l']) {
    await host.evaluate(l => { window.__host.control('lobby'); window.__host.control('len', l); window.__host.control('start'); }, len);
    await T.waitPh(host, 'open'); await T.sleep(200);
    const top = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(), box = s => document.querySelector(s).getBoundingClientRect(), lg = box('.top .logo'), jn = box('.top .join'), cb = box('.top .ctlb'), ps = Array.prototype.slice.call(document.querySelectorAll('.top .pill')), r = ps.map(p => p.getBoundingClientRect()); return { n: window.__host.state().qs.length, clear: Math.min.apply(null, r.map(b => b.left)) >= cb.right && Math.max.apply(null, r.map(b => b.right)) <= lg.left && cb.left >= jn.right && jn.left >= st.left && lg.right <= st.right, buttons: document.querySelectorAll('.top .cb').length, oneLine: r.every(b => Math.abs(b.top - r[0].top) < 1), dots: document.querySelectorAll('.top .pill i').length, text: ps.map(p => p.textContent).join(' | ') }; });
    console.log('stage strip ' + len, JSON.stringify(top));
    if (!top.clear || !top.oneLine || top.buttons !== 2 || top.dots !== 0) { console.error('the header of a ' + len + ' game is not in order'); process.exitCode = 1; }
    await host.screenshot({ path: __dirname + '/shots/v2-strip-' + len + '.png' });
    await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end');
  }
  console.log('errors', JSON.stringify(T.errors));
  await T.stop();
})().catch(e => { console.error(e); process.exit(1); });
