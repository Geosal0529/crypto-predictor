// Phone layout with the power bar: small and normal screens, 3 and 20 players (target list of 19, pick-3 in the lobby).
// Reports whether the page scrolls, whether every control is inside the viewport, and saves screenshots.
const { setup } = require('./lib');
const SIZES = [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 390, height: 844 }];
(async () => {
  const T = await setup({ fast: 1, rules: 'goldN:0,x2N:0,open0:40' });
  const out = [], bad = [];
  const measure = async (p, tag) => {
    const m = await p.evaluate(() => {
      const de = document.documentElement, vh = window.innerHeight, vw = window.innerWidth, r = [];
      document.querySelectorAll('.pwc, .buzz, .popt, .pctl button, #ft button, .tgt, .pks button, .btn').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && (b.bottom > vh + 0.5 || b.top < -0.5 || b.left < -0.5 || b.right > vw + 0.5)) r.push(e.className + ':' + Math.round(b.top) + '-' + Math.round(b.bottom)); });
      const small = []; document.querySelectorAll('.pwc').forEach(e => { const b = e.getBoundingClientRect(); if (b.height < 38 || b.width < (e.classList.contains('hlp') ? 30 : 44)) small.push(Math.round(b.width) + 'x' + Math.round(b.height)); if (e.scrollWidth > e.clientWidth + 1) small.push('clipped ' + e.textContent); });
      return { scroll: de.scrollHeight - vh, hscroll: de.scrollWidth - vw, outside: r.length, first: r.slice(0, 3), small };
    });
    out.push(tag + ' scroll=' + m.scroll + ' hscroll=' + m.hscroll + ' outside=' + m.outside + (m.first.length ? ' ' + m.first.join(',') : '') + (m.small.length ? ' small:' + m.small.join(',') : ''));
    return m;
  };
  const shot = (p, n) => p.screenshot({ path: __dirname + '/shots/lp-' + n + '.png' });
  const press = p => p.evaluate(() => document.querySelector('.buzz').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  for (const n of [3, 20]) {
    const host = await T.host();
    const room = (await T.st(host)).room;
    const P = [];
    for (let i = 0; i < n; i++) P.push(await T.player(room, 'لاعب رقم ' + (i + 1) + ' الطويل', SIZES[i % 3]));
    await host.waitForFunction(k => window.__host.state().players.length === k, n);
    if (n === 20) for (let i = 1; i < 4; i++) { const m = await measure(P[i], 'n20 lobby pick ' + SIZES[i % 3].width + 'x' + SIZES[i % 3].height); if (m.outside && m.scroll <= 0) bad.push('lobby'); await shot(P[i], 'n20-lobby-' + i); }
    await measure(P[0], 'n' + n + ' leader lobby 320x568'); await shot(P[0], 'n' + n + '-leader-lobby');
    if (n === 20) {                      // the three phones under test pick the two targeted powers, so the 19-name target list can be measured
      for (let i = 0; i < 3; i++) for (const k of ['fz', 'st', 'im']) await P[i].click('.pks button[data-v=' + k + ']');
      await host.waitForFunction(() => window.__host.state().players.slice(0, 3).every(p => p.sel && p.sel.length === 3));
      await shot(P[1], 'n20-lobby-picked');
    }
    await P[0].click('[data-act=len][data-v=s]'); await P[0].click('[data-act=start]');
    await T.waitPh(host, 'open'); await Promise.all(P.slice(0, 3).map(p => p.waitForSelector('.buzz.on')));
    for (let i = 0; i < 3; i++) { const m = await measure(P[i], 'n' + n + ' open ' + SIZES[i].width + 'x' + SIZES[i].height + (i === 0 ? ' leader' : '')); if (m.scroll > 0 || m.outside || m.hscroll > 0 || m.small.length) bad.push('open ' + i); await shot(P[i], 'n' + n + '-open-' + i); }
    // target picker (freeze) on each size
    for (let i = 0; i < 3; i++) {
      const has = await P[i].locator('.pwc.av[data-v=fz]').count();
      const k = has ? 'fz' : 'st';
      if (!(await P[i].locator('.pwc.av[data-v=' + k + ']').count())) { out.push('n' + n + ' picker ' + i + ' skipped (no target power)'); continue; }
      await P[i].click('.pwc[data-v=' + k + ']'); await P[i].waitForSelector('.tgt');
      const m = await measure(P[i], 'n' + n + ' picker ' + SIZES[i].width + 'x' + SIZES[i].height);
      const reach = await P[i].evaluate(() => { const t = document.querySelectorAll('.tgt'), last = t[t.length - 1]; last.scrollIntoView(); const b = last.getBoundingClientRect(); window.scrollTo(0, 0); const k = document.querySelector('[data-act=nopick]').getBoundingClientRect(); return { n: t.length, lastVisible: b.bottom <= window.innerHeight && b.top >= 0, back: k.top >= 0 && k.bottom <= window.innerHeight, lastBottom: Math.round(b.bottom) }; });
      out.push('   targets=' + reach.n + ' lastReachable=' + reach.lastVisible + ' backVisibleWithoutScroll=' + reach.back + ' lastBottom=' + reach.lastBottom);
      if (!reach.lastVisible || !reach.back || m.hscroll > 0) bad.push('picker ' + i);
      await shot(P[i], 'n' + n + '-picker-' + i);
      await P[i].click('[data-act=nopick]');
    }
    // answer screen on the smallest phone
    await press(P[0]); await T.waitPh(host, 'ans'); await P[0].waitForSelector('.popt');
    let m = await measure(P[0], 'n' + n + ' answer 320x568 leader'); if (m.scroll > 0 || m.outside || m.hscroll > 0) bad.push('answer');
    await shot(P[0], 'n' + n + '-ans-0');
    m = await measure(P[1], 'n' + n + ' other holds 360x640'); if (m.scroll > 0 || m.outside) bad.push('other'); await shot(P[1], 'n' + n + '-other-1');
    for (const p of P) await p.context().close(); await host.context().close();
  }
  console.log(out.join('\n')); console.log(bad.length ? 'PROBLEMS: ' + bad.join(' | ') : 'all phone screens fit');
  console.log('errors', JSON.stringify(T.errors.filter(e => !/WebSocket connection to/.test(e))));
  await T.stop(); if (bad.length) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
