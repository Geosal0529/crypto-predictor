// Screenshots of every drawn pattern on the display (question and reveal), for looking at them. Run: node test/gallery.js [outDir] [pattern,pattern…]
const { setup } = require('./lib');
(async () => {
  const out = process.argv[2] || '/tmp/gal', only = process.argv[3] ? process.argv[3].split(',') : null;
  const T = await setup({ fast: 1 });
  const host = await T.host({ width: 1280, height: 720 });
  const room = (await T.st(host)).room;
  const p1 = await T.player(room, 'ليلى'); await T.player(room, 'سامي');
  await T.sleep(900);
  await p1.click('[data-act=start]');
  await T.waitPh(host, 'level');
  const list = await host.evaluate(() => window.__host.dev.IQ.list.map(e => [e.pk, e.lo, e.hi]));
  let n = 0; const shots = [];
  for (const [pk, lo, hi] of list) {
    if (only && !only.includes(pk)) continue;
    for (const tier of (lo === hi ? [hi] : [lo, hi])) {
      const info = await host.evaluate(([pk, tier]) => {
        const h = window.__host, G = h.state(), q = h.dev.IQ.gen(pk, tier);
        q.lv = Math.min(2, tier); if (tier === 3) q.gold = 1;
        G.qs[0] = q; G.qi = 0; G.ph = q.hide || q.steps ? 'show' : 'open'; G.x = []; G.ev = []; G.end = ''; G.who = null; G.att = 0; G.paused = 0; G.dur = 600000; G.until = Date.now() + 600000; G.nx = null;
        h.control('mu', 0);
        return { vis: !!(q.vis || q.steps), why: !!q.why, rev: !!q.rev, len: q.q.length, o: q.o.join(' | ') };
      }, [pk, tier]);
      await T.sleep(180);
      const tag = String(++n).padStart(3, '0') + '-' + pk.replace('.', '_') + '-' + tier;
      await host.screenshot({ path: `${out}/${tag}-a.png` }); shots.push(`${tag}-a`);
      await host.evaluate(() => { const h = window.__host, G = h.state(); G.ph = 'reveal'; G.end = 'time'; h.control('mu', 0); });
      await T.sleep(180);
      await host.screenshot({ path: `${out}/${tag}-b.png` }); shots.push(`${tag}-b`);
      const fit = await host.evaluate(() => { const m = document.getElementById('main').getBoundingClientRect(), c = document.querySelector('.qcard'), o = document.querySelector('.opts'), b = o ? o.getBoundingClientRect() : null; return { over: b ? Math.round(b.bottom - m.bottom) : 0, sw: c.scrollWidth > c.clientWidth + 1 }; });
      if (fit.over > 1 || fit.sw) console.log('OVERFLOW', pk, tier, JSON.stringify(fit), info.len);
    }
  }
  console.log('shots', shots.length, 'errors', JSON.stringify(T.errors));
  await T.stop();
})().catch(e => { console.error(e); process.exit(1); });
