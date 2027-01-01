// Every screen of the display and of the phones in each language, at the sizes people use: nothing is cut, nothing leaves the screen,
// no text lies over another text, a button holds its words, no letter is too small to read, and a page in another language shows no Arabic letter.
// The walk is a real game of three players (a leader, a younger player, an older one) whose clock is held at each screen while the display
// (16:9 and 4:3) and the three phones (390x844, 320x568, 360x640) are measured; then the same room with twenty players.
// A screenshot of every screen is saved for looking at.
// Run: node build.js && node test/lang-screens.js [languages, default ar,en,sv,de,fr,es] [folder for the screenshots, default test/shots/ls]
const fs = require('fs');
const { setup } = require('./lib');
const LANGS = (process.argv[2] || 'ar,en,sv,de,fr,es').split(','), out = process.argv[3] || (__dirname + '/shots/ls');
fs.mkdirSync(out, { recursive: true });
let pass = 0, fail = 0;
const problems = [];
const ok = (c, m) => { if (c) pass++; else { fail++; problems.push(m); console.log('  FAIL: ' + m); } };

const { CHECK, STILL } = require('./screen-check');

(async () => {
  for (const lang of LANGS) {
    const AR = lang === 'ar';
    const T = await setup({ fast: 1, lang, lens: 's:2.2.2.1' });
    const N = AR ? { L: 'سلمى', K: 'سامي', A: 'عبد الرحمن' } : { L: 'Salma', K: 'Sami', A: 'Alexander' };
    let seq = 0;
    const errsAt = () => T.errors.filter(e => !/WebSocket connection to|ERR_CONNECTION|Failed to load resource/.test(e)).length;
    // one page, one screen: measure, save the picture, report
    const one = async (page, tag, opt = {}) => {
      const kind = opt.kind || 'phone';
      const o = Object.assign({ ar: AR, fit: kind === 'tv', minFont: kind === 'tv' ? page.viewportSize().width * 0.0084 : 10,      // the display's smallest letters are 0.85 of its unit, a hundredth of its width
        cutOk: '.row .nm, .bbar .nm, .rli span, .me .nm, .winner, .pchip, .slam', smallOk: '', boxOk: '', overOk: '', skip: '', arOk: '' }, opt);
      delete o.kind;
      if (!(await page.evaluate(() => !!document.getElementById('ls-still')))) await page.addStyleTag({ content: STILL }).then(h => h.evaluate(e => { e.id = 'ls-still'; }));
      const m = await page.evaluate(CHECK, o);
      const file = lang + '-' + String(++seq).padStart(3, '0') + '-' + tag.replace(/[^a-z0-9]+/gi, '_') + '.png';
      await page.screenshot({ path: out + '/' + file });
      ok(m.lang === lang && m.dir === (AR ? 'rtl' : 'ltr'), lang + ' ' + tag + ': page language ' + m.lang + ', direction ' + m.dir);
      ok(m.texts > 0, lang + ' ' + tag + ': the screen has words (' + m.texts + ')');
      ok(m.bad.length === 0, lang + ' ' + tag + ' [' + file + ']: ' + m.bad.slice(0, 6).join(' | ') + (m.bad.length > 6 ? ' … +' + (m.bad.length - 6) : ''));
      return m;
    };
    // the display at 16:9 and at 4:3 (an iPad lying on its side)
    const tv = async (host, tag, opt = {}) => {
      await one(host, 'tv-' + tag, Object.assign({ kind: 'tv' }, opt));
      await host.setViewportSize({ width: 1024, height: 768 }); await T.sleep(250);
      await one(host, 'tv43-' + tag, Object.assign({ kind: 'tv' }, opt));
      await host.setViewportSize({ width: 1280, height: 720 }); await T.sleep(200);
    };
    const phones = async (P, tag, opt = {}) => { for (const k of Object.keys(P)) await one(P[k], k + '-' + tag, typeof opt === 'function' ? opt(k) : opt); };
    const hold = host => host.evaluate(() => { const G = window.__host.state(); G.dur = 600000; G.until = Date.now() + 600000; window.__host.control('mu', 0); });
    const due = host => host.evaluate(() => { const G = window.__host.state(); G.until = Date.now(); });
    const settle = () => T.sleep(450);
    try {
      /* ---------- before the room: language screen, start page, the display link on an upright phone ---------- */
      {
        const c1 = await T.browser.newContext({ viewport: { width: 1280, height: 720 } }), a = await c1.newPage();
        await a.goto(T.BASE + T.q.replace(/&l=[a-z]{2}/, '') + '&tv=1&lang=ask'); await T.sleep(400);
        // the language screen is shown in the language this device used last (Arabic on a new device); its six names are each in their own language
        const m = await a.evaluate(CHECK, { ar: true, fit: true, minFont: 11, cutOk: '', smallOk: '', boxOk: '', overOk: '', skip: '', arOk: '' });
        await a.screenshot({ path: out + '/' + lang + '-000-langscreen-tv.png' });
        ok(m.bad.length === 0, lang + ' language screen on the display: ' + m.bad.join(' | '));
        ok(await a.locator('[data-l]').count() === 6, lang + ': the language screen offers six languages');
        await a.click('[data-l="' + lang + '"]');
        await a.waitForFunction(l => /[?&]l=/.test(location.search) && document.documentElement.lang === l, lang, { timeout: 15000 });
        ok(new RegExp('[?&]l=' + lang + '(&|$)').test(new URL(a.url()).search) && !/lang=ask/.test(a.url()), lang + ': choosing the language reloads the display link with l=' + lang + ' (' + new URL(a.url()).search.replace(/dev=[^&]*/, 'dev=…') + ')');
        ok(await a.evaluate(() => JSON.parse(localStorage.getItem('mq2.lang'))) === lang, lang + ': the choice is stored on the device');
        await a.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
        ok(true, lang + ': the display starts after the choice');
        await c1.close();
        const c2 = await T.browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), b = await c2.newPage();
        await b.goto(T.BASE + T.q.replace(/&l=[a-z]{2}/, '') + '&lang=ask'); await T.sleep(400);
        const m2 = await b.evaluate(CHECK, { ar: true, fit: false, minFont: 10, cutOk: '', smallOk: '', boxOk: '', overOk: '', skip: '', arOk: '' });
        await b.screenshot({ path: out + '/' + lang + '-000-langscreen-phone.png' });
        ok(m2.bad.length === 0, lang + ' language screen on a small phone: ' + m2.bad.join(' | '));
        await c2.close();
        // the start page (no room, no display): on a phone and on a tablet
        for (const [wd, ht, tg] of [[320, 568, 'phone'], [390, 844, 'phone390'], [1024, 768, 'tablet']]) {
          const c = await T.browser.newContext({ viewport: { width: wd, height: ht }, isMobile: wd < 500, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage();
          await p.goto(T.BASE + T.q); await T.sleep(400);
          await one(p, 'start-' + tg, { arOk: '' });
          await c.close();
        }
        // the display link opened on an upright phone: the hint to turn it
        const c4 = await T.browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), d = await c4.newPage();
        await d.goto(T.BASE + T.q + '&tv=1'); await T.sleep(700);
        await one(d, 'tv-on-upright-phone', { fit: true, smallOk: '#stage' });      // the whole display is shown, small, with the hint to turn the phone under it
        await c4.close();
        // the connection check page
        const c5 = await T.browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), g = await c5.newPage();
        await g.goto(T.BASE + T.q + '&diag=1'); await T.sleep(900);
        await one(g, 'diag', { smallOk: '*' });
        await c5.close();
      }

      /* ---------- the room ---------- */
      const host = await T.host({ width: 1280, height: 720 });
      const room = (await T.st(host)).room;
      await settle();
      await tv(host, 'lobby-empty');
      // the join link carries the language, and a phone that opens the plain link follows the room
      const P = {};
      // the leader's phone was last used in another language: it must follow the language of the room
      {
        const ctx = await T.browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
        const page = await ctx.newPage(); page.on('pageerror', e => T.errors.push('player L: ' + e.message));
        await page.goto(T.BASE + T.q.replace(/&l=[a-z]{2}/, '') + '&r=' + room + (AR ? '&l=en' : '&l=ar'));
        await page.waitForFunction(l => document.documentElement.lang === l && !!document.getElementById('nm'), lang, { timeout: 15000 });
        ok(true, lang + ': a phone that opened the room in another language switched to the room\'s language');
        P.L = page;
      }
      await one(P.L, 'L-join');
      await P.L.fill('#nm', N.L); await P.L.click('#jf button');
      await host.waitForFunction(() => window.__host.state().players.length === 1); await settle();
      await one(P.L, 'L-lobby-leader');
      // who plays: every choice on the phone and what the display says about it
      await P.L.click('[data-act=whoopen]'); await settle();
      await one(P.L, 'L-who-group');
      for (const md of ['dad', 'mom', 'rel', 'sib', 'par']) {
        await P.L.click('[data-act=cfg][data-v="md:' + md + '"]');
        await host.waitForFunction(m => window.__host.state().md === m, md); await settle();
        await one(P.L, 'L-who-' + md);
        await one(host, 'tv-lobby-' + md, { kind: 'tv' });
      }
      await P.L.click('[data-act=whoclose]'); await settle();
      await one(P.L, 'L-lobby-parents');
      // our questions: empty list, the form, a saved question, the text copy, the paste screen
      await P.L.click('[data-act=myopen]'); await settle(); await T.sleep(500);
      await one(P.L, 'L-my-empty');
      await P.L.click('[data-act=myadd]'); await settle();
      await one(P.L, 'L-my-form');
      const Q = AR ? ['ما اسم قطة جدتي؟', 'لولو', 'ميمي', 'فلة', 'بسبس', 'سمّتها جدتي على اسم أغنية.'] : ['What is the name of grandma\'s cat?', 'Lulu', 'Mimi', 'Bella', 'Tiger', 'Grandma named her after a song.'];
      await P.L.fill('#myq', Q[0]); for (let i = 0; i < 4; i++) await P.L.fill('#my' + i, Q[i + 1]); await P.L.fill('#myx', Q[5]).catch(() => {});
      await P.L.click('[data-act=mysave]');
      await P.L.waitForSelector('.xli', { timeout: 10000 }); await settle();
      await one(P.L, 'L-my-list');
      await P.L.click('[data-act=mycopy]'); await settle();
      await one(P.L, 'L-my-copy');
      await P.L.click('[data-act=mypaste]'); await settle();
      await one(P.L, 'L-my-paste');
      await P.L.click('[data-act=myback], [data-act=mycancel], .back').catch(() => {}); await settle();
      await P.L.click('[data-act=myclose]').catch(() => {}); await settle();
      // two more players: a younger one on the smallest phone, an older one
      P.K = await T.player(room, '', { width: 320, height: 568 }); await one(P.K, 'K-join');
      await P.K.fill('#nm', N.K); await P.K.click('#jf button');
      P.A = await T.player(room, N.A, { width: 360, height: 640 });
      await host.waitForFunction(() => window.__host.state().players.length === 3); await settle();
      await one(P.K, 'K-lobby-older');
      await P.K.click('[data-act=kid][data-v="1"]');
      await host.waitForFunction(() => window.__host.state().players.filter(p => p.kid).length === 1); await settle();
      await one(P.K, 'K-lobby-kid'); await one(P.A, 'A-lobby'); await one(P.L, 'L-lobby-three');
      await tv(host, 'lobby-three');
      await host.click('[data-c=mix][data-v=iq]'); await settle(); await one(host, 'tv-lobby-logic-only', { kind: 'tv' });
      await host.click('[data-c=mix][data-v=mix]'); await settle();

      /* ---------- the game ---------- */
      await P.L.click('[data-act=len][data-v=s]'); await P.L.click('[data-act=start]');
      await T.waitPh(host, 'level'); await hold(host); await settle();
      await tv(host, 'level-1'); await phones(P, 'level-1');
      // question 1: a picture question; the younger player's head start, then open for all
      await host.evaluate(() => { const h = window.__host, G = h.state(), q = h.dev.IQ.gen('count', 0); q.lv = 0; q.ag = G.qs[0].ag; G.qs[0] = q; });
      await due(host); await T.waitPh(host, 'open'); await hold(host); await settle();
      await tv(host, 'q1-headstart'); await phones(P, 'q1-headstart', { fit: true });
      const hm = await host.evaluate(() => window.__host.engine.headMs());
      ok(hm > 0, lang + ': the younger player has a head start in this game (' + hm + ' ms)');
      await host.evaluate(() => { const h = window.__host, G = h.state(); G.dur = 600000; G.until = Date.now() + 600000 - h.engine.headMs() - 400; h.control('mu', 0); });
      await T.sleep(900);
      await tv(host, 'q1-open'); await phones(P, 'q1-open', { fit: true });
      // the older player buzzes: answer screen; a wrong answer reopens the question
      await P.A.click('.buzz.on'); await T.waitPh(host, 'ans'); await hold(host); await T.sleep(1500);
      await tv(host, 'q1-ans'); await phones(P, 'q1-ans', { fit: true });
      let s = await T.st(host);
      await P.A.click('[data-act=ans][data-v="' + ((s.qs[s.qi].ok + 1) % 4) + '"]');
      await host.waitForFunction(() => window.__host.state().ph === 'open' && window.__host.state().att === 1); await hold(host); await settle();
      await tv(host, 'q1-reopened'); await phones(P, 'q1-reopened', { fit: true });
      // the younger player answers right
      await P.K.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(1300);
      s = await T.st(host);
      await P.K.click('[data-act=ans][data-v="' + s.qs[s.qi].ok + '"]'); await T.waitPh(host, 'reveal'); await hold(host); await settle();
      await tv(host, 'q1-reveal-right'); await phones(P, 'q1-reveal-right', { fit: true });
      // question 2: a memory question (what must be kept in mind is shown first), then nobody buzzes: the question does not count
      await host.evaluate(() => { const h = window.__host, G = h.state(), e = h.dev.IQ.list.filter(x => x.f === 'mem')[0], q = h.dev.IQ.gen(e.pk, e.lo); q.lv = 0; q.ag = G.qs[1].ag; G.qs[1] = q; });
      await due(host); await host.waitForFunction(() => window.__host.state().qi === 1 && window.__host.state().ph === 'show'); await hold(host); await settle();
      await tv(host, 'q2-memorise'); await phones(P, 'q2-memorise', { fit: true });
      await due(host); await T.waitPh(host, 'open'); await hold(host); await settle();
      await tv(host, 'q2-open');
      await due(host); await T.waitPh(host, 'reveal'); await hold(host); await T.sleep(250);
      await one(host, 'tv-q2-nobody-toast', { kind: 'tv', overOk: '.toast, .top' });
      await T.sleep(600); await phones(P, 'q2-nobody', { fit: true });
      await T.sleep(3300); await tv(host, 'q2-nobody');
      // its replacement: the leader arms Double, buzzes and answers right
      await host.evaluate(() => { const h = window.__host, G = h.state(); if (G.nx) { const q = h.dev.QB.realize(h.dev.QB.items().filter(x => x.k === 'cap')[3]); q.lv = 0; q.ag = G.nx.ag; G.nx = q; } });
      await due(host); await host.waitForFunction(() => window.__host.state().ph === 'open' && window.__host.state().rp > 0, null, { timeout: 30000 }); await hold(host); await settle();
      await host.evaluate(() => { const G = window.__host.state(); G.until = Date.now() + 600000 - 20000; window.__host.control('mu', 0); }); await T.sleep(700);
      await tv(host, 'q2b-replacement');
      await P.L.click('.pwc[data-v=x2]'); await T.sleep(600);
      await one(P.L, 'L-double-armed', { fit: true });
      await P.L.click('.buzz.on'); await T.waitPh(host, 'ans'); await hold(host); await T.sleep(1500);
      await tv(host, 'q2b-ans-double'); await one(P.L, 'L-ans-double', { fit: true });
      s = await T.st(host);
      await P.L.click('[data-act=ans][data-v="' + s.qs[s.qi].ok + '"]'); await T.waitPh(host, 'reveal'); await hold(host); await settle();
      await tv(host, 'q2b-reveal-double'); await one(P.L, 'L-reveal-double', { fit: true });
      // the break between stages, then the card of stage 2
      await due(host); await T.waitPh(host, 'board'); await hold(host); await settle();
      await tv(host, 'board-1'); await phones(P, 'board-1');
      await due(host); await T.waitPh(host, 'level'); await hold(host); await settle();
      await tv(host, 'level-2'); await phones(P, 'level-2');
      // question 3: a flag with the longest country names; one player locked out, one frozen; the leader's phone: powers, target list, explain later, pause
      await host.evaluate(() => {
        const h = window.__host, G = h.state(), d = h.dev, fl = d.QB.items().filter(x => x.k === 'flag');
        const names = fl.map(it => { const q = d.QB.realize(it); return q.o[q.ok]; }).sort((a, b) => b.length - a.length);
        const q = d.QB.realize(fl[0]); q.o = names.slice(0, 4); q.ok = 0; q.lv = 1; q.ag = G.qs[2].ag; G.qs[2] = q;
        G.players[1].pen = 3;
      });
      await due(host); await T.waitPh(host, 'open'); await hold(host); await settle();
      await host.evaluate(() => { const G = window.__host.state(); G.players[2].fz = 1; G.until = Date.now() + 600000 - 20000; window.__host.control('mu', 0); }); await T.sleep(800);
      await tv(host, 'q3-flag-lockout-frozen'); await phones(P, 'q3-flag', { fit: true });
      await P.L.click('[data-act=pwhelp]'); await settle(); await one(P.L, 'L-powers-help');
      await P.L.click('[data-act=nopick]'); await settle();
      await P.L.click('.pwc[data-v=fz]'); await settle(); await one(P.L, 'L-freeze-targets');
      await P.L.click('[data-act=nopick]'); await settle();
      await P.L.click('[data-act=xl]'); await T.sleep(700); await one(P.L, 'L-explain-later-on', { fit: true });
      await P.L.click('[data-act=pause]'); await host.waitForFunction(() => window.__host.state().paused === 1); await settle();
      await tv(host, 'paused'); await phones(P, 'paused');
      await host.evaluate(() => { const G = window.__host.state(); G.paused = 2; window.__host.control('mu', 0); }); await settle();
      await tv(host, 'stopped-no-buzz'); await phones(P, 'stopped-no-buzz');
      await host.evaluate(() => { const G = window.__host.state(); G.paused = 1; window.__host.control('mu', 0); }); await T.sleep(200);
      await P.L.click('[data-act=resume]'); await host.waitForFunction(() => !window.__host.state().paused); await hold(host); await settle();
      await P.L.click('[data-act=skip]'); await T.waitPh(host, 'reveal'); await hold(host); await settle();
      await tv(host, 'q3-skipped'); await one(P.L, 'L-q3-skipped', { fit: true });
      // question 4: the longest written question of this language; the leader's time runs out, the older player answers wrong: nobody got it
      await host.evaluate(() => {
        const h = window.__host, G = h.state(), d = h.dev; let best = null;
        d.QB.items().forEach(it => { if (it.k === 'flag') return; const q = d.QB.realize(it); if (!q.vis && (!best || q.q.length + q.o.join('').length > best.q.length + best.o.join('').length)) best = q; });
        best.lv = 1; best.ag = G.qs[3].ag; G.qs[3] = best; G.players[2].fz = 0; G.players[1].pen = 0; G.players[1].bq = 0;
      });
      await due(host); await host.waitForFunction(() => window.__host.state().qi === 3 && window.__host.state().ph === 'open', null, { timeout: 30000 }); await hold(host);
      await host.evaluate(() => { const G = window.__host.state(); G.until = Date.now() + 600000 - 20000; window.__host.control('mu', 0); }); await T.sleep(800);
      await tv(host, 'q4-longest'); await phones(P, 'q4-longest', { fit: true });
      await P.L.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(300); await due(host);
      await host.waitForFunction(() => window.__host.state().ph === 'open' && window.__host.state().att === 1); await hold(host);
      await host.evaluate(() => { const G = window.__host.state(); G.until = Date.now() + 600000 - 20000; window.__host.control('mu', 0); }); await T.sleep(700);
      await tv(host, 'q4-time-ran-out'); await one(P.L, 'L-q4-my-time-ran-out', { fit: true });
      await P.A.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(1300);
      s = await T.st(host);
      await P.A.click('[data-act=ans][data-v="' + ((s.qs[s.qi].ok + 1) % 4) + '"]'); await T.waitPh(host, 'reveal'); await hold(host); await settle();
      await tv(host, 'q4-nobody-got-it'); await phones(P, 'q4-nobody-got-it', { fit: true });
      // stage 3: its card, the golden card, the golden question
      await due(host); await T.waitPh(host, 'board'); await hold(host); await settle();
      await tv(host, 'board-2'); await one(P.A, 'A-board-2');
      await due(host); await T.waitPh(host, 'level'); await hold(host); await settle();
      await tv(host, 'level-3'); await one(P.K, 'K-level-3');
      for (let i = 0; i < 40; i++) {
        s = await T.st(host);
        if (s.ph === 'level' && s.gi) break;
        if (s.ph === 'end') break;
        await due(host); await T.sleep(350);
        s = await T.st(host);
        if (s.ph === 'open' && !(s.qs[s.qi].gold)) { await host.evaluate(() => window.__host.control('skip')); await T.sleep(200); }
      }
      s = await T.st(host);
      ok(s.ph === 'level' && s.gi === 1, lang + ': the golden card came (' + s.ph + ')');
      await hold(host); await settle();
      await tv(host, 'gold-card'); await phones(P, 'gold-card');
      await due(host); await T.waitPh(host, 'open', 30000); await hold(host);
      await host.evaluate(() => { const G = window.__host.state(); G.until = Date.now() + 600000 - 20000; window.__host.control('mu', 0); }); await T.sleep(800);
      await tv(host, 'gold-open'); await phones(P, 'gold-open', { fit: true });
      await P.K.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(1300);
      s = await T.st(host);
      await P.K.click('[data-act=ans][data-v="' + s.qs[s.qi].ok + '"]'); await T.waitPh(host, 'reveal'); await hold(host); await settle();
      await tv(host, 'gold-reveal'); await one(P.K, 'K-gold-reveal', { fit: true });
      // the end: final screen, explanations on the display and on the phone, back to the waiting room
      await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end'); await T.sleep(1200);
      await tv(host, 'final'); await phones(P, 'final');
      // the same end with the scores of a whole game: the small phone wins with four digits, the last player is far below zero.
      // With three players the whole end screen must fit on each phone, the smallest one too.
      await host.evaluate(n => { const h = window.__host, G = h.state(), by = x => G.players.find(p => p.n === x); by(n.K).s = 5100; by(n.L).s = 4000; by(n.A).s = -2300; h.control('mu', 0); }, N);
      await T.sleep(900);
      await tv(host, 'final-big-scores'); await phones(P, 'final-big-scores', { fit: true });
      if (await P.L.locator('[data-act=rv][data-v=open]').count()) {
        await P.L.click('[data-act=rv][data-v=open]'); await host.waitForFunction(() => window.__host.state().rv >= 0); await settle();
        await tv(host, 'explanations'); await one(P.L, 'L-explanations-nav');
        await P.L.click('[data-act=rv][data-v=close]'); await settle();
      } else ok(false, lang + ': the leader\'s phone offers the explanations on the display');
      if (await P.L.locator('[data-act=xopen]').count()) { await P.L.click('[data-act=xopen]'); await settle(); await one(P.L, 'L-my-explanations'); await P.L.click('[data-act=xclose], .back').catch(() => {}); await settle(); }
      else ok(false, lang + ': the leader\'s phone lists its own explanations');
      await P.L.click('[data-act=lobby]'); await T.waitPh(host, 'lobby'); await settle();
      await tv(host, 'lobby-after-game'); await one(P.L, 'L-lobby-after-game');

      /* ---------- twenty players with long names ---------- */
      const topic = 'mq2/' + room + '/c', key = i => ('lskey' + i + 'xxxxxxxxxxxxxxxxxx').slice(0, 18);
      const long = i => (AR ? 'عبدالرحمن الطويل' : 'Maximiliane Long') .slice(0, 14) + (i < 10 ? ' ' + i : i);
      for (let i = 0; i < 17; i++) await T.raw(topic, { t: 'j', key: key(i), m: 'j' + i, n: long(i + 1) });
      await host.waitForFunction(() => window.__host.state().players.length === 20); await settle();
      await tv(host, 'lobby-twenty'); await one(P.L, 'L-lobby-twenty'); await one(P.K, 'K-lobby-twenty');
      await host.evaluate(() => { const g = window.__host.state(); g.players.forEach((p, i) => { p.s = (20 - i) * 150 - 900; }); });
      await P.L.click('[data-act=start]'); await T.waitPh(host, 'open', 30000); await hold(host);
      for (let i = 0; i < 17; i++) await T.raw(topic, { t: 'p', key: key(i), m: 'p' + Date.now() + i });
      await host.evaluate(() => { const g = window.__host.state(); g.players.forEach((p, i) => { p.s = (20 - i) * 150 - 900; }); g.players[5].pen = 2; g.players[5].bq = 1; g.players[6].fz = 1; g.until = Date.now() + 600000 - 20000; window.__host.control('mu', 0); }); await T.sleep(900);
      await tv(host, 'twenty-open'); await one(P.L, 'L-twenty-open', { fit: true });
      if (await P.L.locator('.pwc.av[data-v=fz]').count()) { await P.L.click('.pwc[data-v=fz]'); await settle(); await one(P.L, 'L-twenty-targets'); await P.L.click('[data-act=nopick]'); await settle(); }
      await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end'); await T.sleep(1200);
      await tv(host, 'twenty-final'); await one(P.L, 'L-twenty-final'); await one(P.K, 'K-twenty-final');
      // the language button in the waiting room leads back to the language screen.
      // (A waiting room drops a player it has not heard from for 40 seconds. The seventeen stand-in players send nothing by themselves,
      // so they report in here, as a real phone does every few seconds; else a slow run would lose some of them before the check below.)
      for (let i = 0; i < 17; i++) await T.raw(topic, { t: 'p', key: key(i), m: 'p' + Date.now() + 'b' + i });
      await host.evaluate(() => window.__host.control('lobby')); await T.waitPh(host, 'lobby'); await settle();
      const inRoom = await host.evaluate(() => window.__host.state().players.length);
      ok(inRoom === 20, lang + ': all twenty players are in the waiting room after the game (' + inRoom + ')');
      await host.click('[data-c=lang]');
      await host.waitForFunction(() => /lang=ask/.test(location.search) && document.querySelectorAll('[data-l]').length === 6, null, { timeout: 15000 });
      ok(true, lang + ': the language button in the waiting room opens the language screen');
      // another language is chosen there: the same room comes back in it, with its players, and their phones follow
      const other = AR ? 'en' : 'ar';
      await host.click('[data-l="' + other + '"]');
      await host.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
      // (The phones follow the room by loading their page again in the new language: each one leaves the waiting room for a moment and joins it again.
      // A count read in that moment is one short, which failed this check once in a full run; so the count is read when it is whole, or after fifteen seconds.)
      await host.waitForFunction(n => window.__host.state().players.length === n, inRoom, { timeout: 15000 }).catch(() => {});
      const back = await host.evaluate(() => ({ room: window.__host.state().room, n: window.__host.state().players.length, lang: document.documentElement.lang, dir: document.documentElement.dir, ph: window.__host.state().ph }));
      ok(back.room === room && back.n === inRoom && back.lang === other && back.ph === 'lobby', lang + ': after changing the language the same room is back with its players (' + JSON.stringify(back) + ')');
      for (const k of Object.keys(P)) {
        const sw = await P[k].waitForFunction(l => document.documentElement.lang === l && !!document.querySelector('.me'), other, { timeout: 20000 }).then(() => true, () => false);
        ok(sw, lang + ': phone ' + k + ' followed the room to ' + other + ' and is still in it');
      }
      await T.sleep(600);
      const o2 = { ar: other === 'ar', fit: true, minFont: 1280 * 0.0084, cutOk: '.row .nm, .bbar .nm, .rli span, .me .nm, .winner, .pchip, .slam', smallOk: '', boxOk: '', overOk: '', skip: '', arOk: other === 'ar' ? '' : '.pchip, .hint' };
      const m3 = await host.evaluate(CHECK, o2);
      await host.screenshot({ path: out + '/' + lang + '-999-lobby-in-' + other + '.png' });
      ok(m3.bad.length === 0, lang + ': the waiting room after the change to ' + other + ': ' + m3.bad.slice(0, 5).join(' | '));
    } catch (e) { ok(false, lang + ': the walk stopped: ' + String(e.message || e).split('\n')[0]); }
    const errs = T.errors.filter(e => !/WebSocket connection to|ERR_CONNECTION|Failed to load resource/.test(e));
    ok(errs.length === 0, lang + ': no page errors ' + JSON.stringify(errs.slice(0, 4)));
    console.log(lang + ': ' + seq + ' screens measured');
    await T.stop();
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  if (fail) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
