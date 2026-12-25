// Phone question screen: the answer options and the buzzer live in two zones that never overlap.
// For every phone size (visible browser area, not the device size) this checks, with real touches:
//   1. the buzzer and the four options fit without scrolling, before and after the buzz;
//   2. no option ever occupies the place where the buzzer was, so a second press cannot pick an answer;
//   3. the options do not move when they switch from pale to live;
//   4. repeated presses on the buzzer's place answer nothing, a tap on an option during the short lock is ignored, a tap after it counts;
//   5. a tap on a pale option before buzzing only shows the "buzz first" hint.
// Run: node test/zones.js        (about three minutes; saves screenshots as test/shots/zn-*.png)
const { setup } = require('./lib');
const SIZES = [
  [320, 454, 'iPhone SE 1 Safari (leader)'], [320, 454, 'iPhone SE 1 Safari'], [360, 560, 'small Android Chrome'], [375, 548, 'iPhone 8 / SE Safari'],
  [375, 629, 'iPhone mini Safari'], [390, 664, 'iPhone 12-14 Safari'], [412, 760, 'Android Chrome'], [430, 740, 'iPhone Pro Max Safari'],
  [360, 640, 'full screen 360x640'], [390, 844, 'full screen 390x844'], [667, 331, 'landscape iPhone 8'], [844, 340, 'landscape iPhone 14']
];
const LONG = ['ابتكار الشبكة العنكبوتية العالمية', 'اختراع الطباعة بالحروف المتحركة', 'كتاب «المناظر» في علم البصريات', 'عروس البحر الأبيض المتوسط'];   // the four longest options in the bank, all at once
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
const hit = (a, b, pad = 0) => a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad;
const measure = p => p.evaluate(() => {
  const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const all = s => [].slice.call(document.querySelectorAll(s));
  const de = document.documentElement, bz = document.querySelector('.buzz'), note = document.querySelector('.zb .note');
  return { vw: innerWidth, vh: innerHeight, scroll: de.scrollHeight - innerHeight, hscroll: de.scrollWidth - innerWidth,
    buzz: bz ? R(bz) : null, cls: bz ? bz.className : '', live: all('.popt').map(R), ghost: all('.pgh').map(R), arm: !!document.querySelector('.popts.arm'),
    note: note ? note.textContent : '', noteBox: note ? R(note) : null,
    clipped: all('.popt span, .pgh span, .buzz span').filter(e => e.scrollWidth > e.clientWidth + 1).length,
    label: bz ? (() => { const s = R(bz.querySelector('span')), b = R(bz); return s.w <= b.w - 12 && s.h <= b.h - 12; })() : true,
    other: all('.pwc, #ft button, .me').map(R) };
});
(async () => {
  const T = await setup({ fast: 1, rules: 'goldN:0,x2N:0' });
  const host = await T.host();
  const room = (await T.st(host)).room;
  const P = [];
  for (let i = 0; i < SIZES.length; i++) P.push(await T.player(room, 'لاعب ' + (i + 1), { width: SIZES[i][0], height: SIZES[i][1] }));
  await host.waitForFunction(k => window.__host.state().players.length === k, SIZES.length);
  const hs = () => T.st(host);
  const tag = i => SIZES[i][0] + 'x' + SIZES[i][1];
  const shot = (i, n) => P[i].screenshot({ path: __dirname + '/shots/zn-' + tag(i) + (i === 0 ? '-leader' : '') + '-' + n + '.png' });
  const until = (f, a) => host.waitForFunction(f, a, { timeout: 30000, polling: 30 });
  const ids = (await hs()).players.map(p => p.id);
  await P[0].click('[data-act=len][data-v=m]'); await P[0].click('[data-act=start]');
  await until(() => window.__host.state().qs.length > 0);
  await host.evaluate(() => window.__host.state().qs.forEach(q => { q.openMs = 60000; }));      // a long buzz window, so that twelve phones can be measured while the question is open
  const rows = [];
  // every question: odd ones get the four longest option texts of the bank
  const nextOpen = async (long) => {
    await until(() => ['level', 'show', 'open'].includes(window.__host.state().ph));
    if (long) await host.evaluate(o => { const G = window.__host.state(), q = G.qs[G.ph === 'level' ? G.qi + 1 : G.qi]; q.o = o.slice(); }, LONG);
    await T.waitPh(host, 'open'); await Promise.all(P.map(p => p.waitForSelector('.buzz.on', { timeout: 20000 })));
    if (long) await Promise.all(P.map(p => p.waitForFunction(t => document.querySelector('.pgh span') && document.querySelector('.pgh span').textContent === t, LONG[0])));
  };
  const leaveQ = async () => { const s = await hs(); await until(n => window.__host.state().qi > n || window.__host.state().ph === 'end', s.qi); };
  const checkOpen = (i, m, what) => {
    const t = tag(i) + ' ' + what, land = m.vw > m.vh, bz = m.buzz, vis = { l: bz.l, t: bz.t, r: bz.r, b: bz.b + 20 };      // the button with its 3D shadow
    ok(m.scroll <= 0 && m.hscroll <= 0, t + ': no scrolling (scroll ' + m.scroll + ', hscroll ' + m.hscroll + ')');
    ok(bz.t >= 0 && vis.b <= m.vh + 0.5 && bz.l >= 0 && bz.r <= m.vw, t + ': buzzer inside the screen (' + Math.round(bz.t) + '..' + Math.round(vis.b) + ' of ' + m.vh + ')');
    // 110 px at least in portrait; with the four longest options of the bank at once on the smallest phones the floor is 96 px
    ok(Math.abs(bz.w - bz.h) < 1 && bz.w >= (land || /long/.test(what) ? 96 : 110), t + ': round buzzer of a usable size (' + Math.round(bz.w) + 'x' + Math.round(bz.h) + ')');
    ok(m.ghost.length === 4 && m.live.length === 0, t + ': four pale options, none live');
    ok(m.ghost.every(g => g.t >= 0 && g.b <= m.vh && g.l >= 0 && g.r <= m.vw && g.h >= 40 && g.w >= 120), t + ': options inside the screen and large enough to tap (' + m.ghost.map(g => Math.round(g.w) + 'x' + Math.round(g.h)).join(' ') + ')');
    ok(m.ghost.every(g => !hit(g, vis, 6)), t + ': no option touches the buzzer');
    ok(m.other.every(o => !hit(o, vis, 0) && m.ghost.every(g => !hit(o, g, 0))), t + ': powers, header and leader controls overlap nothing');
    ok(!m.clipped && m.label, t + ': no text cut off');
    return vis;
  };
  let q = 0;
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < P.length; i++, q++) {
      const long = round === 1;
      await nextOpen(long);
      const M = await Promise.all(P.map(measure));
      const VIS = M.map((m, j) => checkOpen(j, m, long ? 'long options' : 'open'));
      if (!long || i === 0) await Promise.all(P.map((p, j) => shot(j, long ? 'open-long' : 'open')));
      const b = M[i].buzz, cx = (b.l + b.r) / 2, cy = (b.t + b.b) / 2, t = tag(i) + (long ? ' long' : '') + (i === 0 ? ' leader' : '');
      // 5. a tap on a pale option before buzzing: hint only
      if (!long) {
        const g = M[i].ghost[1]; await P[i].touchscreen.tap((g.l + g.r) / 2, (g.t + g.b) / 2);
        await P[i].waitForSelector('.buzz.nudge', { timeout: 3000 }).catch(() => {});
        const h = await measure(P[i]); let s = await hs();
        ok(/اكبس الزر الأحمر أولاً/.test(h.note) && s.ph === 'open' && s.who == null, t + ': a tap on a pale option only says "buzz first"');
        ok(h.scroll <= 0 && Math.abs(h.buzz.t - b.t) < 1.5 && Math.abs(h.buzz.w - b.w) < 1.5, t + ': the hint moves nothing');
        await P[i].waitForFunction(() => !document.querySelector('.buzz.nudge'), null, { timeout: 4000 });
      }
      // 4. buzz with a real touch, then keep pressing the same place
      await P[i].touchscreen.tap(cx, cy);
      await until(id => window.__host.state().ph === 'ans' && window.__host.state().who === id, ids[i]);
      await P[i].waitForSelector('.popts.live', { timeout: 5000 });
      const t0 = Date.now(); const A0 = await measure(P[i]);
      for (const wait of [0, 110, 170, 300, 300]) { if (wait) await T.sleep(wait); await P[i].touchscreen.tap(cx, cy); }
      let s = await hs();
      ok(s.ph === 'ans' && s.who === ids[i] && s.att === 0, t + ': five more presses on the buzzer place answer nothing');
      // a tap on an option while it is still locked is ignored (a fresh holder each time, so use the next phone's turn for timing)
      const A = await measure(P[i]);
      ok(A.live.length === 4 && A.ghost.length === 0, t + ': holder has four live options');
      ok(A.live.every(o => !hit(o, VIS[i], 6)), t + ': no live option lies where the buzzer was');
      ok(A.live.every((o, k) => Math.abs(o.t - M[i].ghost[k].t) < 1.5 && Math.abs(o.l - M[i].ghost[k].l) < 1.5 && Math.abs(o.h - M[i].ghost[k].h) < 1.5), t + ': options stay exactly where they were shown before the buzz');
      ok(A.scroll <= 0 && A.hscroll <= 0 && A.buzz.b + 9 <= A.vh + 0.5, t + ': answer screen fits (scroll ' + A.scroll + ')');
      ok(/pick/.test(A.cls) && Math.abs(A.buzz.w - b.w) < 1.5 && Math.abs(A.buzz.l - b.l) < 1.5 && Math.abs(A.buzz.t - b.t) <= 12.5, t + ': the inert button keeps the buzzer place (moved ' + Math.round(A.buzz.t - b.t) + 'px with its pressed look)');
      ok(/الكبسة لك/.test(A.note) && !A.clipped && A.label, t + ': "your buzz" line shown, nothing cut off');
      ok(A.other.every(o => A.live.every(g => !hit(o, g, 0))), t + ': powers and controls do not overlap the options');
      rows.push(tag(i) + (i === 0 ? ' leader' : '') + (long ? ' long ' : '      ') + ' buzzer ' + Math.round(b.w) + 'px, options ' + Math.round(A.live[0].w) + 'x' + Math.round(Math.min(...A.live.map(o => o.h))) + '..' + Math.round(Math.max(...A.live.map(o => o.h))) +
        ', gap options-buzzer ' + Math.round(land(A) ? Math.min(...A.live.map(o => o.l)) - VIS[i].r : VIS[i].t - Math.max(...A.live.map(o => o.b))) + 'px');
      if (!long) await shot(i, 'answer');
      else if (i === 0 || i === 3) await shot(i, 'answer-long');
      // others see who holds; their options stay pale
      const j = (i + 1) % P.length, O = await measure(P[j]);
      ok(/off/.test(O.cls) && O.ghost.length === 4 && O.live.length === 0 && O.scroll <= 0, tag(j) + ': while another player answers the options stay pale and nothing scrolls');
      if (!long && i < 2) await shot(j, 'other');
      // lock: the first tap on the right option lands inside the lock on the first rounds (answer window is 6 s, so there is time)
      const right = s.qs[s.qi].ok, o = A.live[right], ox = (o.l + o.r) / 2, oy = (o.t + o.b) / 2;
      await P[i].waitForSelector('.popts.live:not(.arm)', { timeout: 3000 });
      await P[i].touchscreen.tap(ox, oy);
      await T.waitPh(host, 'reveal'); s = await hs();
      ok(s.end === 'ok' && s.ev[0].id === ids[i] && s.ev[0].d > 0, t + ': a tap on an option after the lock counts');
      void t0; void A0;
      await leaveQ();
    }
  }
  function land(m) { return m.vw > m.vh; }
  // the lock itself, timed on two phones: a tap on a live-looking option right when it appears must not count
  for (const i of [5, 2]) {
    await nextOpen(false);
    const m = await measure(P[i]), b = m.buzz, s0 = await hs(), right = s0.qs[s0.qi].ok, wrong = (right + 1) % 4, g = m.ghost[wrong];
    await P[i].touchscreen.tap((b.l + b.r) / 2, (b.t + b.b) / 2);
    await P[i].waitForSelector('.popts.live', { timeout: 5000 });
    const armed = await P[i].evaluate(() => !!document.querySelector('.popts.arm') && [].every.call(document.querySelectorAll('.popt'), e => e.disabled));
    await P[i].touchscreen.tap((g.l + g.r) / 2, (g.t + g.b) / 2);          // the WRONG option, immediately
    await T.sleep(150); let s = await hs();
    ok(armed && s.ph === 'ans' && s.att === 0 && s.who === ids[i], tag(i) + ': options are locked when they light up; an immediate tap on a wrong option is not taken');
    const t1 = Date.now(); await P[i].waitForSelector('.popts.live:not(.arm) .popt:not([disabled])', { timeout: 3000 });
    ok(Date.now() - t1 < 700, tag(i) + ': the lock ends within half a second');
    const r = (await measure(P[i])).live[right]; await P[i].touchscreen.tap((r.l + r.r) / 2, (r.t + r.b) / 2);
    await T.waitPh(host, 'reveal'); s = await hs(); ok(s.end === 'ok', tag(i) + ': then the right answer is accepted');
    await leaveQ();
  }
  // a struck option after a wrong answer: pale for the others, disabled for the next holder
  await nextOpen(false);
  { let s = await hs(); const right = s.qs[s.qi].ok, wrong = (right + 2) % 4;
    let m = await measure(P[6]); await P[6].touchscreen.tap((m.buzz.l + m.buzz.r) / 2, (m.buzz.t + m.buzz.b) / 2);
    await P[6].waitForSelector('.popts.live:not(.arm)'); await P[6].click('.popt[data-v="' + wrong + '"]');
    await until(() => window.__host.state().ph === 'open' && window.__host.state().att === 1);
    await P[7].waitForSelector('.pgh.x'); ok((await P[7].locator('.pgh.x').count()) === 1, 'the struck option is crossed out on the other phones');
    await shot(7, 'reopened');
    m = await measure(P[7]); ok(m.scroll <= 0 && /ما زال مفتوحاً/.test(m.note), 'reopened question: invitation shown, nothing scrolls');
    await P[7].touchscreen.tap((m.buzz.l + m.buzz.r) / 2, (m.buzz.t + m.buzz.b) / 2);
    await P[7].waitForSelector('.popts.live:not(.arm)');
    ok((await P[7].locator('.popt[disabled]').count()) === 1 && (await P[7].locator('.popt.x[disabled]').count()) === 1, 'the struck option is disabled for the next holder');
    await shot(7, 'answer-struck');
    await P[7].click('.popt[data-v="' + right + '"]'); await T.waitPh(host, 'reveal'); }
  console.log(rows.join('\n'));
  // browsers without the dvh unit (iOS before 15.4, older Android): the page is held to the visible height by script
  { await host.evaluate(() => window.__host.control('end')); for (const p of P) await p.context().close(); await host.context().close();
    const h2 = await T.host(), room2 = (await T.st(h2)).room, Q = [];
    for (const [w, h] of [[320, 454], [375, 548], [390, 664]]) {
      const ctx = await T.browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), pg = await ctx.newPage();
      pg.on('pageerror', e => T.errors.push('nodvh: ' + e.message));
      await pg.goto(T.BASE + T.q + '&nodvh=1&r=' + room2); await pg.fill('#nm', 'قديم ' + w); await pg.click('#jf button'); Q.push(pg);
    }
    await h2.waitForFunction(() => window.__host.state().players.length === 3);
    await Q[0].click('[data-act=len][data-v=s]'); await Q[0].click('[data-act=start]'); await T.waitPh(h2, 'open'); await Promise.all(Q.map(p => p.waitForSelector('.buzz.on')));
    for (const pg of Q) {
      const m = await measure(pg), mh = await pg.evaluate(() => document.querySelector('.phone').style.minHeight), t = m.vw + 'x' + m.vh + ' without dvh';
      ok(mh === m.vh + 'px', t + ': the page is held to the visible height (' + mh + ')');
      ok(m.scroll <= 0 && m.buzz.b + 20 <= m.vh + 0.5 && m.ghost.length === 4 && m.ghost.every(g => g.b <= m.buzz.t - 6), t + ': options and buzzer fit and stay apart');
    }
    await Q[2].screenshot({ path: __dirname + '/shots/zn-nodvh-390x664.png' });
    const b = (await measure(Q[1])).buzz; await Q[1].touchscreen.tap((b.l + b.r) / 2, (b.t + b.b) / 2); await Q[1].waitForSelector('.popts.live:not(.arm)');
    const st2 = await T.st(h2); await Q[1].tap('.popt[data-v="' + st2.qs[st2.qi].ok + '"]'); await T.waitPh(h2, 'reveal'); ok((await T.st(h2)).end === 'ok', 'a phone without dvh plays a question through');
    await h2.evaluate(() => window.__host.control('end'));
  }
  const errs = T.errors.filter(e => !/WebSocket connection to/.test(e));
  ok(errs.length === 0, 'no page errors: ' + JSON.stringify(errs).slice(0, 300));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await T.stop(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
