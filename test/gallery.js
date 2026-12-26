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
  let n = 0, bad = 0; const shots = [];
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
      // at the reveal: nothing inside the question card may leave the card's area, and the text line and the options must not run over each other.
      // (.opts itself carries a negative gutter margin, so its own box is skipped and its option boxes are checked instead)
      const fit = await host.evaluate(() => {
        const R = e => e.getBoundingClientRect(), m = R(document.getElementById('main')), c = document.querySelector('.qcard'), out = [];
        c.querySelectorAll('*').forEach(e => { if (e.classList && e.classList.contains('opts')) return; const x = R(e); if (!x.width || !x.height) return; if (e.closest && e.closest('svg') && e.tagName !== 'svg') return;
          if (x.left < m.left - 1 || x.right > m.right + 1 || x.bottom > m.bottom + 1 || x.top < m.top - 1) out.push(e.tagName + '.' + String(e.className.baseVal === undefined ? e.className : e.className.baseVal).slice(0, 24)); });
        const t = c.querySelector('.qtext'), v = c.querySelector('.vis, .why'), o = c.querySelector('.opts');
        const clash = (a, b2) => a && b2 && R(a).bottom > R(b2).top + 1;
        return { out: out.slice(0, 4), n: out.length, clash: clash(t, v) || clash(v, o) || clash(t, o), clip: t.scrollWidth > t.clientWidth + 1 };
      });
      if (fit.n || fit.clash || fit.clip) { bad++; console.log('OVERFLOW', pk, tier, JSON.stringify(fit), info.len); }
    }
  }
  console.log('shots', shots.length, 'layout problems', bad, 'errors', JSON.stringify(T.errors));
  await T.stop();
})().catch(e => { console.error(e); process.exit(1); });
