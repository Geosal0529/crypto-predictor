const { setup } = require('./lib');
(async () => {
  const T = await setup({ fast: 4 });
  const host = await T.host(); const st = () => T.st(host);
  const room = (await st()).room;
  const A = await T.player(room, 'A'), B = await T.player(room, 'B'), C = await T.player(room, 'C');
  await T.sleep(600);
  for (const [n, p] of [['B', B], ['C', C]]) await p.evaluate(n => {
    window.__log = []; const t0 = performance.now();
    ['pointerdown', 'pointerup', 'click', 'mousedown'].forEach(ev => document.addEventListener(ev, e => window.__log.push(ev + '@' + Math.round(performance.now() - t0) + ' ' + (e.target.className || e.target.tagName)), true));
    new MutationObserver(() => window.__log.push('dom@' + Math.round(performance.now() - t0) + ' ' + (document.querySelector('.buzz') ? document.querySelector('.buzz').className : 'nobuzz'))).observe(document.getElementById('bd'), { childList: true });
  }, n);
  await A.click('[data-act=start]');
  for (let round = 0; round < 3; round++) {
    await T.waitPh(host, 'open'); const t0 = Date.now();
    const tm = {};
    await Promise.all([B.click('.buzz.on').then(() => tm.B = Date.now() - t0), C.click('.buzz.on').then(() => tm.C = Date.now() - t0)]);
    await T.waitPh(host, 'ans'); const s = await st();
    console.log('round', round, 'clicks resolved', JSON.stringify(tm), 'host ans after', Date.now() - t0, 'who', s.players.find(p => p.id === s.who).n);
    for (const [n, p] of [['B', B], ['C', C]]) console.log('   ', n, (await p.evaluate(() => { const l = window.__log.slice(-9); window.__log = []; return l; })).join(' | '));
    await T.waitPh(host, ['reveal'], 30000); await T.waitPh(host, ['read', 'level', 'board']);
  }
  await T.stop();
})().catch(e => { console.error(e); process.exit(1); });
