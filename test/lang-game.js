// A whole game of the real short length on the real pages in each of the other languages: three phones play every question (the third
// is wrong whenever it is its turn), and at every question the display and the three phones are read: no Arabic letter may be on any of
// them, the page stays in the language of the room, and no page reports an error. At the end the points of every player are the sum of
// the lines of the ledger, the final screen names the winner, and five questions on the way were measured with the rules of
// test/screen-check.js (nothing cut, nothing outside the screen).
// Run: node build.js && node test/lang-game.js [languages, default en,sv,de,fr,es] [s|m|l, default s]   (about two minutes a language)
const { setup } = require('./lib');
const { CHECK } = require('./screen-check');
const LANGS = (process.argv[2] || 'en,sv,de,fr,es').split(','), LEN = process.argv[3] || 's';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const AR = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
(async () => {
  for (const lang of LANGS) {
    const T = await setup({ fast: 3, lang });
    const host = await T.host({ width: 1280, height: 720 });
    const hs = () => T.st(host);
    const until = (fn, arg, timeout = 60000) => host.waitForFunction(fn, arg, { timeout, polling: 20 });
    const press = p => p.evaluate(() => { const x = document.querySelector('.buzz'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
    const by = (s, n) => s.players.find(p => p.n === n);
    const key = s => s.qi + '.' + (s.rp || 0) + ':' + s.att;
    let seen = '';
    const nextOpen = async () => {
      await until(k => { const g = window.__host.state(); return g.ph === 'end' || (g.ph === 'open' && !g.paused && (g.qi + '.' + (g.rp || 0) + ':' + g.att) !== k); }, seen, 150000);
      const s = await hs(); if (s.ph !== 'end') seen = key(s); return s;
    };
    const answer = async (p, name, right) => {
      let s = await hs(); const k = key(s), pid = by(s, name).id;
      try { await p.waitForFunction(([n, rp, a]) => { const S = window.__player && window.__player.state(); return S && S.ph === 'open' && S.n === n && (S.rp || 0) === rp && (S.a || 0) === a; }, [s.qi + 1, s.rp || 0, s.att], { timeout: 3000, polling: 20 }); } catch (e) { return null; }
      await press(p);
      try { await until(([k, pid]) => { const g = window.__host.state(); return g.ph === 'ans' && g.who === pid && (g.qi + '.' + (g.rp || 0) + ':' + g.att) === k; }, [k, pid], 2500); } catch (e) { return null; }
      s = await hs(); const q = s.qs[s.qi]; let pick = q.ok;
      if (!right) for (let i = 0; i < 4; i++) if (i !== q.ok && s.x.indexOf(i) < 0) { pick = i; break; }
      await p.waitForSelector('.popt', { timeout: 6000 }); await p.click('.popt[data-v="' + pick + '"]');
      await until(k => { const g = window.__host.state(); return g.ph !== 'ans' || (g.qi + '.' + (g.rp || 0) + ':' + g.att) !== k; }, k, 8000);
      return hs();
    };
    // the words on a page as a reader sees them, with the texts the style sheet adds
    const words = page => page.evaluate(() => {
      let t = document.body.innerText + ' ' + document.title;
      [].forEach.call(document.body.querySelectorAll('*'), e => { ['::before', '::after'].forEach(ps => { const c = getComputedStyle(e, ps).content; if (c && c !== 'none' && c !== 'normal') t += ' ' + c; }); });
      [].forEach.call(document.body.querySelectorAll('[placeholder],[aria-label],[title]'), e => { t += ' ' + (e.getAttribute('placeholder') || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('title') || ''); });
      [].forEach.call(document.body.querySelectorAll('svg text'), e => { t += ' ' + e.textContent; });
      return { t, lang: document.documentElement.lang, dir: document.documentElement.dir };
    });
    const room = (await hs()).room;
    const N = ['Leila', 'Tom', 'Sami'];
    const P = [await T.player(room, N[0]), await T.player(room, N[1], { width: 320, height: 568 }), await T.player(room, N[2], { width: 360, height: 640 })];
    await until(() => window.__host.state().players.length === 3);
    const pages = [['display', host], ['phone ' + N[0], P[0]], ['phone ' + N[1], P[1]], ['phone ' + N[2], P[2]]];
    let arabic = 0, wrongLang = 0, read = 0, sample = '', measured = 0, layout = [];
    const look = async tag => {
      for (const [who, pg] of pages) {
        const w = await words(pg); read++;
        if (AR.test(w.t)) { arabic++; if (!sample) sample = tag + ' on the ' + who + ': ' + (w.t.match(/[^\n]{0,30}[\u0600-\u06FF][^\n]{0,40}/) || [''])[0]; }
        if (w.lang !== lang || w.dir !== 'ltr') wrongLang++;
      }
    };
    const measure = async tag => {
      const o = { ar: false, fit: true, minFont: 1280 * 0.0084, cutOk: '.row .nm, .bbar .nm, .rli span, .me .nm, .winner, .pchip, .slam', smallOk: '', boxOk: '', overOk: '.toast, .top, .slam', skip: '', arOk: '' };
      const a = await host.evaluate(CHECK, o), b = await P[1].evaluate(CHECK, Object.assign({}, o, { minFont: 10 }));
      measured++;
      a.bad.forEach(x => layout.push(tag + ' display: ' + x)); b.bad.forEach(x => layout.push(tag + ' small phone: ' + x));
    };
    await look('waiting room');
    await P[0].click('[data-act=len][data-v=' + LEN + ']'); await P[0].click('[data-act=start]');
    let s, turn = 0, qn = 0, right = 0, wrong = 0, none = 0;
    const total = await until(() => window.__host.state().qs.length).then(() => hs()).then(x => x.qs.length);
    const at = new Set([1, Math.round(total * 0.25), Math.round(total * 0.5), Math.round(total * 0.75), total - 1]);
    for (;;) {
      s = await nextOpen();
      if (s.ph === 'end') break;
      qn++;
      await look('question ' + (s.qi + 1));
      if (at.has(s.qi) && s.att === 0) await measure('question ' + (s.qi + 1) + ' (' + (s.qs[s.qi].pk || s.qs[s.qi].c) + ')');
      if (s.att === 0 && s.qi === 3 && !(s.rp)) { none++; continue; }      // one question is left without a buzz: its replacement comes
      const k = turn++ % 3, good = k !== 2;
      const r = await answer(P[k], N[k], good);
      if (r) { if (good) right++; else wrong++; await look('after the answer to question ' + (s.qi + 1)); }
      if (r && r.ph === 'reveal') await host.evaluate(() => window.__host.control('skip')).catch(() => {});
    }
    await T.sleep(900);
    await look('final screen'); await measure('final screen');
    s = await hs();
    const sums = {}; s.led.forEach(e => { sums[e.id] = (sums[e.id] || 0) + e.d; });
    ok(s.ph === 'end' && s.qi === total - 1, lang + ': the game of ' + total + ' questions was played to its end');
    ok(right >= total * 0.4 && wrong >= 3 && none === 1, lang + ': ' + right + ' right answers, ' + wrong + ' wrong ones, one question left without a buzz');
    ok(s.players.every(p => (sums[p.id] || 0) === p.s), lang + ': every player\'s points are the sum of the ledger (' + s.players.map(p => p.n + ' ' + p.s).join(', ') + ')');
    ok(arabic === 0, lang + ': no Arabic letter on the display or on a phone in ' + read + ' readings' + (sample ? ' | ' + sample : ''));
    ok(wrongLang === 0, lang + ': every page stayed in the language of the room, left to right (' + wrongLang + ')');
    ok(layout.length === 0, lang + ': ' + measured + ' screens measured on the way, nothing cut or out of place' + (layout.length ? ' | ' + layout.slice(0, 4).join(' | ') : ''));
    const win = s.players.slice().sort((a, b) => b.s - a.s)[0];
    ok((await host.evaluate(() => document.body.innerText)).includes(win.n), lang + ': the display names the winner (' + win.n + ')');
    const errs = T.errors.filter(e => !/WebSocket connection to/.test(e));
    ok(errs.length === 0, lang + ': no page errors ' + JSON.stringify(errs.slice(0, 3)));
    console.log(lang + ': ' + total + ' questions, ' + read + ' readings, scores ' + s.players.map(p => p.n + ' ' + p.s).join(', '));
    await T.stop();
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  if (fail) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
