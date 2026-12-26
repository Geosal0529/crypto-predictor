// Screens of the new flow at TV size and on phones: lobby with the leader's settings, stage card, the buzz moment over a picture, the golden card and question.
// Run: node test/flow-shots.js [outDir]
const { setup } = require('./lib');
(async () => {
  const out = process.argv[2] || '/tmp/flow';
  const T = await setup({ fast: 2, lens: 'm:1.1.2.2' });
  const host = await T.host({ width: 1280, height: 720 });
  const room = (await T.st(host)).room;
  const p1 = await T.player(room, 'ليلى'), p2 = await T.player(room, 'سامي', { width: 360, height: 640 }), p3 = await T.player(room, 'تيتا');
  await T.sleep(900);
  await host.screenshot({ path: out + '/01-lobby.png' }); await p1.screenshot({ path: out + '/02-phone-lobby-leader.png' });
  await p1.click('[data-act=cfg][data-v^="qt:"]:not([disabled]) >> nth=1'); await T.sleep(300);        // question time + 5
  await p1.click('[data-act=cfg][data-v^="at:"]:not([disabled]) >> nth=0'); await T.sleep(400);        // answer time - 1
  const cf = await host.evaluate(() => { const G = window.__host.state(); return [G.qt, G.ta, G.mix]; });
  console.log('settings after the leader changed them:', JSON.stringify(cf));
  await host.click('[data-c=mix][data-v=iq]'); await T.sleep(300);
  await host.screenshot({ path: out + '/03-lobby-changed.png' });
  await host.click('[data-c=mix][data-v=mix]'); await T.sleep(200);
  await p1.click('[data-act=start]');
  await T.waitPh(host, 'level'); await T.sleep(500);
  await host.screenshot({ path: out + '/04-level1.png' }); await p2.screenshot({ path: out + '/05-phone-level1.png' });
  await T.waitPh(host, ['show', 'open']);
  // a picture question, so that the buzz moment is judged over a picture
  await host.evaluate(() => { const h = window.__host, G = h.state(), q = h.dev.IQ.gen('count', 0); q.lv = 0; G.qs[G.qi] = q; h.control('mu', 0); });
  await T.waitPh(host, 'open'); await T.sleep(300);
  await host.screenshot({ path: out + '/06-open.png' });
  await p2.click('.buzz.on'); await T.waitPh(host, 'ans');
  await T.sleep(250); await host.screenshot({ path: out + '/07-buzz-250ms.png' });
  const cover = await host.evaluate(() => { const s = document.getElementById('slam').getBoundingClientRect(), v = document.querySelector('.vis').getBoundingClientRect(), o = document.querySelector('.opts').getBoundingClientRect(); return { slamBottom: Math.round(s.bottom), slamShown: getComputedStyle(document.getElementById('slam')).display, questionTop: Math.round(document.querySelector('.qtext').getBoundingClientRect().top), pictureTop: Math.round(v.top), optionsTop: Math.round(o.top) }; });
  console.log('buzz moment:', JSON.stringify(cover));
  await p2.screenshot({ path: out + '/08-phone-holder.png' });
  await T.sleep(1100); await host.screenshot({ path: out + '/09-ans-1350ms.png' });
  let s = await T.st(host);
  await p2.click(`[data-act=ans][data-v="${s.qs[s.qi].ok}"]`).catch(() => {});
  // play on to the golden card
  for (let i = 0; i < 150; i++) {
    s = await T.st(host);
    if (s.ph === 'level' && s.gi) break;
    if (s.ph === 'open') { await p1.click('.buzz.on').catch(() => {}); await T.sleep(300); s = await T.st(host); if (s.ph === 'ans') await p1.click(`[data-act=ans][data-v="${s.qs[s.qi].ok}"]`).catch(() => {}); }
    await T.sleep(400);
  }
  await T.sleep(500);
  await host.screenshot({ path: out + '/10-gold-card.png' }); await p3.screenshot({ path: out + '/11-phone-gold-card.png' });
  await T.waitPh(host, 'open', 30000); await T.sleep(300);
  s = await T.st(host); const g = s.qs[s.qi];
  console.log('golden question:', g.pk, 'gold', g.gold, 'tier', g.tr, 'open seconds at this speed', Math.round(s.dur * 2 / 1000));
  await host.screenshot({ path: out + '/12-gold-open.png' }); await p3.screenshot({ path: out + '/13-phone-gold-open.png' });
  await p3.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(1300);
  await host.screenshot({ path: out + '/14-gold-ans.png' }); await p3.screenshot({ path: out + '/15-phone-gold-holder.png' });
  await p3.click(`[data-act=ans][data-v="${g.ok}"]`); await T.waitPh(host, 'reveal'); await T.sleep(400);
  await host.screenshot({ path: out + '/16-gold-reveal.png' });
  console.log('scores', (await T.st(host)).players.map(p => p.n + '=' + p.s).join(' '), 'errors', JSON.stringify(T.errors));
  await T.stop();
})().catch(e => { console.error(e); process.exit(1); });
