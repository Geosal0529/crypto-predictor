// Phone screens that list players: standings between questions, final screen, target chooser. Checks that the body starts below the header (no overlap).
const { setup } = require('./lib');
(async () => {
  const T = await setup({ fast: 3, rules: 'goldN:0,x2N:0' });
  const res = [];
  const check = async (p, tag) => {
    const m = await p.evaluate(() => { const h = document.getElementById('hd').getBoundingClientRect(), b = document.getElementById('bd'), f = b.firstElementChild.getBoundingClientRect(); return { hdBottom: Math.round(h.bottom), bdTop: Math.round(b.getBoundingClientRect().top), firstTop: Math.round(f.top), pos: getComputedStyle(b).position, cls: b.className }; });
    res.push(tag + ' ' + JSON.stringify(m) + (m.firstTop >= m.hdBottom && m.pos === 'static' ? ' OK' : ' OVERLAP'));
    await p.screenshot({ path: __dirname + '/shots/pb-' + tag + '.png' });
  };
  for (const n of [3, 12]) {
    const host = await T.host(); const room = (await T.st(host)).room; const P = [];
    for (let i = 0; i < n; i++) P.push(await T.player(room, 'لاعب ' + (i + 1), i % 2 ? { width: 360, height: 640 } : { width: 390, height: 844 }));
    await host.waitForFunction(k => window.__host.state().players.length === k, n);
    await P[0].click('[data-act=len][data-v=s]'); await P[0].click('[data-act=start]');
    await T.waitPh(host, 'open'); await P[1].waitForSelector('.buzz.on');
    if (await P[1].locator('.pwc.av[data-v=st]').count()) { await P[1].click('.pwc[data-v=st]'); await P[1].waitForSelector('.tgt'); await check(P[1], 'n' + n + '-picker'); await P[1].click('[data-act=nopick]'); }
    // nobody plays here, and a question nobody buzzes on is replaced instead of counted: the organiser's skip leads to the standings
    for (const stop = Date.now() + 120000; Date.now() < stop;) { const ph = (await T.st(host)).ph; if (ph === 'board') break; if (ph === 'open') await host.evaluate(() => window.__host.control('skip')); await T.sleep(100); }
    await T.waitPh(host, 'board', 20000); await P[1].waitForSelector('.rl'); await check(P[1], 'n' + n + '-board'); await check(P[0], 'n' + n + '-board-leader');
    await host.evaluate(() => window.__host.control('pause')); await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end'); await P[1].waitForSelector('.rl'); await check(P[1], 'n' + n + '-end'); await check(P[0], 'n' + n + '-end-leader');
    for (const p of P) await p.context().close(); await host.context().close();
  }
  const errs = T.errors.filter(e => !/WebSocket connection to/.test(e)), bad = res.filter(r => / OVERLAP$/.test(r)).length;
  console.log(res.join('\n')); console.log('errors', JSON.stringify(errs)); console.log(res.length - bad + ' passed, ' + (bad + errs.length) + ' failed');
  await T.stop(); if (bad || errs.length) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
