// Visual smoke for powers: three phones, golden question forced early, screenshots of the power bar and target picker.
const { setup } = require('./lib');
(async () => {
  const T = await setup({ fast: 2, rules: 'goldN:1,x2N:1' });
  const shot = (p, n) => p.screenshot({ path: __dirname + '/shots/v3-' + n + '.png' });
  const host = await T.host();
  const room = (await T.st(host)).room;
  const a = await T.player(room, 'سامي'), b = await T.player(room, 'ليلى'), c = await T.player(room, 'جورج');
  await host.waitForFunction(() => window.__host.state().players.length === 3);
  await a.click('[data-act=len][data-v=s]'); await a.click('[data-act=start]');
  await T.waitPh(host, 'open'); await T.sleep(300);
  await host.evaluate(() => { const g = window.__host.state(); g.qs[g.qi].gold = 1; window.__host.control('len', 's'); });
  await a.click('.pwc[data-v=x2]'); await a.waitForSelector('.pwc.on'); await T.sleep(250); await shot(a, 'ph-armed');
  await b.click('.pwc[data-v=fz]'); await b.waitForSelector('.tgt'); await shot(b, 'ph-picker'); await b.click('.tgt >> nth=0'); await T.sleep(400); await shot(b, 'ph-frozen-sent'); await shot(host, 'tv-toast');
  await a.evaluate(() => document.querySelector('.buzz').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  await T.waitPh(host, 'ans'); await T.sleep(1100); await shot(host, 'tv-ans-x2'); await shot(a, 'ph-ans-x2');
  let s = await T.st(host); await a.click('.popt[data-v="' + s.qs[s.qi].ok + '"]'); await T.waitPh(host, 'reveal'); await T.sleep(300); await shot(host, 'tv-reveal-gold');
  s = await T.st(host); console.log('scores', s.players.map(p => p.n + ':' + p.s + ' pu=' + JSON.stringify(p.pu) + (p.fz ? ' FZ' : '')).join(' | '), 'pending', JSON.stringify(s.fzq));
  await host.waitForFunction(() => window.__host.state().qi === 1 && window.__host.state().ph === 'open', null, { timeout: 20000 }); await T.sleep(300);
  s = await T.st(host); console.log('q2 frozen', s.players.filter(p => p.fz).map(p => p.n).join(','));
  await shot(host, 'tv-frozen'); await shot(a, 'ph-frozen');
  console.log('errors', JSON.stringify(T.errors));
  await T.stop();
})().catch(e => { console.error(e); process.exit(1); });
