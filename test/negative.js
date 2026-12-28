// Scores below zero on the real pages: every place that prints a score, on the display at the sizes of a TV and of an iPad and on phones
// of three sizes, with long names and scores down to -14500 (the lowest a long game can reach). The scores are written straight into the
// state of the display, so this is a check of what the screens do with them, not of the rules (test/engine.test.js, test/e2e.js).
// Run: node build.js && node test/negative.js [folder for screenshots]
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
const plain = t => t.replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '').trim();
const NEG = n => '\u2212' + n, WRAP = n => '\u202a\u2212' + n + '\u202c';
(async () => {
  const out = process.argv[2] || (__dirname + '/shots');
  const T = await setup({ fast: 4, lens: 's:2.2.2.1,m:7.7.7.4,l:10.10.10.6' });
  const key = i => ('negkey' + i + 'xxxxxxxxxxxxxxxxxx').slice(0, 18);
  // a room of players joined by raw messages; the scores are set once the game runs, lowest score to the longest name of ordinary length
  const room = async (vp, names, scores) => {
    const host = await T.host(vp), code = (await T.st(host)).room, topic = 'mq2/' + code + '/c';
    for (let i = 0; i < names.length; i++) await T.raw(topic, { t: 'j', key: key(i), m: 'j' + i, n: names[i] });
    await host.waitForFunction(k => window.__host.state().players.length === k, names.length);
    await host.evaluate(() => { window.__host.control('len', 's'); window.__host.control('start'); });
    await T.waitPh(host, 'open');
    await host.evaluate(sc => { const g = window.__host.state(); g.players.forEach((p, i) => { p.s = sc[i]; }); window.__host.control('mu', 0); }, scores);
    await T.sleep(350);
    return host;
  };
  const toBoard = async host => { for (const stop = Date.now() + 90000; Date.now() < stop;) { const ph = (await T.st(host)).ph; if (ph === 'board') break; if (ph === 'open') await host.evaluate(() => window.__host.control('skip')); await T.sleep(80); } await T.waitPh(host, 'board', 20000); await T.sleep(500); };
  const side = host => host.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.side .row'), r => { const nm = r.querySelector('.nm').getBoundingClientRect(), b = r.getBoundingClientRect(), s = r.querySelector('.sc').getBoundingClientRect(); return { n: r.querySelector('.nm').textContent, t: r.querySelector('.sc').textContent, inside: s.left >= b.left - 0.5 && s.right <= b.right + 0.5, clear: s.right <= nm.left + 0.5, room: Math.round(nm.width) }; }));
  const bars = host => host.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.brow'), r => { const nm = r.querySelector('.nm'), bar = r.querySelector('.bbar').getBoundingClientRect(), s = r.querySelector('.sc').getBoundingClientRect(), row = r.getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect(); return { n: nm.textContent, t: r.querySelector('.sc').textContent, w: bar.width, track: row.width, cut: nm.scrollWidth > nm.clientWidth + 1, inside: s.left >= bar.left - 0.5 && s.right <= bar.right + 0.5, clear: s.right <= nm.getBoundingClientRect().left + 0.5, onScreen: row.left >= st.left - 0.5 && row.right <= st.right + 0.5 && row.bottom <= st.bottom + 0.5 }; }));
  const checkBars = (b, scores, tag) => {
    const want = scores.slice().sort((x, y) => y - x).map(x => x < 0 ? NEG(-x) : String(x));
    ok(b.map(x => plain(x.t)).join(' ') === want.join(' '), tag + ': scores in order, a minus before each one below zero: ' + b.map(x => plain(x.t)).join(' '));
    ok(b.filter(x => /\u2212/.test(x.t)).every(x => x.t === WRAP(plain(x.t).slice(1))), tag + ': each wrapped so that the minus stays on the left of its digits');
    ok(b.every(x => x.inside && x.clear && x.onScreen), tag + ': every score inside its bar and clear of the name, every row on the screen');
    const cut = b.filter(x => x.cut).map(x => x.n);
    ok(cut.every(n => n.length > 10), tag + ': no name of up to ten letters is cut off' + (cut.length ? ' (shortened: ' + cut.join(' | ') + ')' : ''));
    return b;
  };

  log('1. the display: ranking beside the question, standings between stages, final screen');
  const SETS = { 3: [1200, 0, -14500], 6: [2400, 900, 300, -300, -900, -1300], 10: [3200, 1500, 800, 300, 0, -100, -300, -900, -1300, -14500] };
  // the two lowest scores go to names of seven and nine letters: an ordinary name that is cut off beside its score is the failure this test is for
  const ORDER = { 3: ['عبدالرحمن الطويل', 'سامي', 'عبدالرحمن'], 6: ['عبدالرحمن الطويل', 'أم محمد الحلوة', 'ليلى', 'سامي', 'عبدالله', 'عبدالرحمن'], 10: ['عبدالرحمن الطويل', 'أم محمد الحلوة', 'جدو أبو سمير', 'نور', 'خالد', 'تيتا', 'ليلى', 'سامي', 'عبدالله', 'عبدالرحمن'] };
  for (const vp of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }]) {
    for (const n of [3, 6, 10]) {
      const tag = vp.width + 'x' + vp.height + ', ' + n + ' players';
      const names = ORDER[n], scores = SETS[n];
      const host = await room(vp, names, scores);
      const sd = await side(host);
      ok(sd.length === n && sd.every(x => x.inside && x.clear), tag + ': side ranking, every score inside its row and clear of the name');
      ok(sd.map(x => plain(x.t)).join(' ') === scores.map(x => x < 0 ? NEG(-x) : String(x)).join(' '), tag + ': side ranking in order: ' + sd.map(x => plain(x.t)).join(' '));
      await host.screenshot({ path: out + '/neg-side-' + vp.width + '-n' + n + '.png' });
      if (n === 6) {
        await toBoard(host);
        const b = checkBars(await bars(host), scores, tag + ', standings between stages');
        ok(b.every((x, i) => !i || x.w <= b[i - 1].w + 0.5) && b[0].w > b[n - 1].w, tag + ': a lower score never has a longer bar: ' + b.map(x => Math.round(x.w)).join(' '));
        await host.screenshot({ path: out + '/neg-board-' + vp.width + '-n' + n + '.png' });
      }
      await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end'); await T.sleep(450);
      const f = checkBars(await bars(host), scores, tag + ', final screen');
      ok(f.every((x, i) => !i || x.w <= f[i - 1].w + 0.5) && f[0].w > f[n - 1].w, tag + ': final screen, a lower score never has a longer bar: ' + f.map(x => Math.round(x.w)).join(' '));
      await host.screenshot({ path: out + '/neg-final-' + vp.width + '-n' + n + '.png' });
      await host.context().close();
    }
  }

  log('2. the display: everyone below zero, and a game with no score below zero');
  {
    let host = await room({ width: 1280, height: 720 }, ['نور', 'سامي', 'عبدالله'], [-100, -300, -1300]);
    await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end'); await T.sleep(450);
    const f = checkBars(await bars(host), [-100, -300, -1300], 'all below zero');
    ok(f[0].w > f[1].w && f[1].w > f[2].w, 'all below zero: the best of them has the longest bar: ' + f.map(x => Math.round(x.w)).join(' > '));
    const win = await host.evaluate(() => document.querySelector('.fin-r').textContent);
    ok(win.includes('برصيد ' + WRAP(100) + ' نقطة') && win.includes('نور'), 'all below zero: the winner is the one who lost least, and the screen says with which score');
    await host.screenshot({ path: out + '/neg-final-allneg.png' });
    await host.context().close();
    host = await room({ width: 1280, height: 720 }, ['نور', 'سامي', 'عبدالله'], [1200, 600, 0]);
    await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end'); await T.sleep(450);
    const g = await bars(host), pc = g.map(x => Math.round(100 * x.w / x.track));
    ok(pc.join(' ') === '90 60 30', 'no score below zero: the bars are as they were, 90, 60 and 30 percent: ' + pc.join(' '));
    await host.context().close();
  }

  log('3. phones: header, target list, standings and final screen');
  {
    const host = await T.host({ width: 1280, height: 720 }), code = (await T.st(host)).room, topic = 'mq2/' + code + '/c';
    const SIZES = [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 390, height: 844 }];
    const P = [await T.player(code, 'عبدالرحمن الطويل', SIZES[0]), await T.player(code, 'عبدالله', SIZES[1]), await T.player(code, 'سامي', SIZES[2])];
    await host.waitForFunction(() => window.__host.state().players.length === 3);
    const others = ['ليلى', 'أم محمد الحلوة', 'تيتا', 'جدو أبو سمير', 'نور', 'خالد', 'عبدالرحمن', 'ريم', 'هادي'];
    for (let i = 0; i < others.length; i++) await T.raw(topic, { t: 'j', key: key(i), m: 'j' + i, n: others[i] });
    await host.waitForFunction(() => window.__host.state().players.length === 12);
    const ping = async () => { for (let i = 0; i < others.length; i++) await T.raw(topic, { t: 'p', key: key(i), m: 'p' + Date.now() + i }); };
    await P[0].click('[data-act=len][data-v=s]'); await P[0].click('[data-act=start]');
    await T.waitPh(host, 'open'); await ping();
    const mine = [-14500, -1300, -300], rest = [3200, 1500, 800, 300, 0, -100, -300, -900, -2600];
    await host.evaluate(([mine, rest]) => {
      const g = window.__host.state();
      g.players.forEach((p, i) => { p.s = i < 3 ? mine[i] : rest[i - 3]; });
      g.players[0].pen = 3; g.players[0].bq = 1;                         // banned: this question and three more
      g.players[1].fs = 2; g.fzq.push({ t: g.players[1].id, by: g.players[2].id });      // two warnings, and a freeze on its way
      window.__host.control('mu', 0);
    }, [mine, rest]);
    await P[0].waitForFunction(() => /14500/.test(document.querySelector('#hd .sc').textContent)); await T.sleep(300);
    const head = p => p.evaluate(() => {
      const me = document.querySelector('.me').getBoundingClientRect(), sc = document.querySelector('.me .sc'), s = sc.getBoundingClientRect(), nm = document.querySelector('.me .nm').getBoundingClientRect(), sm = document.querySelector('.me .nm small'), b = sm.getBoundingClientRect();
      const txt = sm.textContent, cut = txt.indexOf(' · المركز'), r = document.createRange();
      let st = null; if (cut > 0) { r.setStart(sm.firstChild, 0); r.setEnd(sm.firstChild, cut); st = r.getBoundingClientRect(); }
      return { t: sc.textContent, lg: /\blg\b/.test(sc.className), inside: s.left >= me.left - 0.5 && s.right <= me.right + 0.5 && s.top >= me.top - 0.5 && s.bottom <= me.bottom + 0.5, clear: s.right <= nm.left + 0.5, small: txt, status: cut > 0 ? txt.slice(0, cut) : '', statusSeen: st ? st.left >= b.left - 0.5 && st.right <= b.right + 0.5 : null, hscroll: document.documentElement.scrollWidth - window.innerWidth, nameRoom: Math.round(nm.width) };
    });
    const WANT = [['محروم 4', NEG(14500)], ['إنذار 2 من 3 · تجميد قادم', NEG(1300)], ['', NEG(300)]];
    for (let i = 0; i < 3; i++) {
      const h = await head(P[i]), tag = SIZES[i].width + 'x' + SIZES[i].height;
      ok(plain(h.t) === WANT[i][1] && h.t === WRAP(-mine[i]), tag + ': header score ' + plain(h.t) + ', minus on the left');
      ok(h.inside && h.clear && h.hscroll <= 0, tag + ': the score is inside the header and clear of the name; the page is not wider than the phone');
      ok(h.lg === (String(mine[i]).length > 4), tag + ': a score of five characters or more is set smaller (' + h.lg + ')');
      ok(h.status === WANT[i][0], tag + ': status before the rank: «' + h.small + '»');
      if (WANT[i][0]) ok(h.statusSeen === true, tag + ': the whole status is visible beside the score (name room ' + h.nameRoom + ' px)');
      await P[i].screenshot({ path: out + '/neg-phone-' + SIZES[i].width + '-open.png' });
    }
    const rows = (p, sel) => p.evaluate(sel => Array.prototype.map.call(document.querySelectorAll(sel), r => { const b = r.getBoundingClientRect(), i = r.querySelector('i'), s = i.getBoundingClientRect(), nm = r.querySelector('span:not(.av)').getBoundingClientRect(); return { t: i.textContent, inside: s.left >= b.left - 0.5 && s.right <= b.right + 0.5 && s.top >= b.top - 0.5 && s.bottom <= b.bottom + 0.5, clear: s.right <= nm.left + 0.5, wide: b.right <= window.innerWidth + 0.5 && b.left >= -0.5 }; }), sel);
    const all = mine.concat(rest);
    for (let i = 0; i < 3; i++) {                 // the list of eleven targets, in two columns
      const tag = SIZES[i].width + 'x' + SIZES[i].height;
      await P[i].click('.pwc[data-v=fz]'); await P[i].waitForSelector('.tgt');
      const r = await rows(P[i], '.tgt');
      ok(r.length === 11 && r.every(x => x.inside && x.clear && x.wide), tag + ': target list of 11, every score inside its button and clear of the name');
      ok(r.filter(x => /\u2212/.test(x.t)).length === all.filter((x, j) => j !== i && x < 0).length && r.filter(x => /\u2212/.test(x.t)).every(x => x.t === WRAP(plain(x.t).slice(1))), tag + ': scores below zero in the list, minus on the left');
      await P[i].screenshot({ path: out + '/neg-phone-' + SIZES[i].width + '-targets.png' });
      await P[i].click('[data-act=nopick]'); await P[i].waitForSelector('.pwc');
    }
    const body = p => p.evaluate(() => document.getElementById('bd').textContent);
    const list = async (i, what) => {
      const tag = SIZES[i].width + 'x' + SIZES[i].height + ', ' + what, r = await rows(P[i], '.rli');
      ok(r.length === 12 && r.every(x => x.inside && x.clear && x.wide), tag + ': 12 rows, every score inside its row and clear of the name');
      ok(r.map(x => plain(x.t)).join(' ') === all.slice().sort((a, b) => b - a).map(x => x < 0 ? NEG(-x) : String(x)).join(' '), tag + ': in order down to ' + plain(r[r.length - 1].t));
      ok((await body(P[i])).includes(WRAP(-mine[i]) + ' نقطة'), tag + ': the sentence about the own score has the minus on the left of the number');
      ok((await P[i].evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, tag + ': the page is not wider than the phone');
    };
    await toBoard(host); await ping();
    for (let i = 0; i < 3; i++) { await P[i].waitForSelector('.rli'); await list(i, 'standings between stages'); await P[i].screenshot({ path: out + '/neg-phone-' + SIZES[i].width + '-board.png' }); }
    const tb = checkBars(await bars(host), all, '12 players on the display, standings in two columns');
    ok(tb.length === 12, '12 bars');
    await host.screenshot({ path: out + '/neg-board-1280-n12.png' });
    await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end'); await T.sleep(500);
    for (let i = 0; i < 3; i++) { await P[i].waitForSelector('.rli'); await list(i, 'final screen'); await P[i].screenshot({ path: out + '/neg-phone-' + SIZES[i].width + '-end.png' }); }
    checkBars(await bars(host), all, '12 players on the display, final screen in two columns');
    await host.screenshot({ path: out + '/neg-final-1280-n12.png' });
    for (const p of P) await p.context().close(); await host.context().close();
  }

  log('4. a wrong answer at zero, played on the pages');
  {
    const host = await T.host({ width: 1280, height: 720 }), code = (await T.st(host)).room;
    const A = await T.player(code, 'ليلى', { width: 360, height: 640 }), B = await T.player(code, 'سامي', { width: 360, height: 640 });
    await host.waitForFunction(() => window.__host.state().players.length === 2);
    await A.click('[data-act=len][data-v=s]'); await A.click('[data-act=start]'); await T.waitPh(host, 'open');
    const press = p => p.evaluate(() => { const x = document.querySelector('.buzz'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
    const wrong = s => { const q = s.qs[s.qi]; for (let i = 0; i < 4; i++) if (i !== q.ok && s.x.indexOf(i) < 0) return i; };
    let s, total = 0;
    for (let k = 1; k <= 3; k++) {
      await host.waitForFunction(() => { const g = window.__host.state(); return g.ph === 'open' && g.att === 0; }, null, { timeout: 60000 });
      await B.waitForSelector('.buzz.on'); await press(B); await T.waitPh(host, 'ans'); s = await T.st(host);
      const v = [100, 200, 300][s.qs[s.qi].lv]; total += v;
      await B.waitForSelector('.popt', { timeout: 6000 }); await B.click('.popt[data-v="' + wrong(s) + '"]');
      await host.waitForFunction(t => window.__host.state().players[1].s === -t, total, { timeout: 8000 });
      await B.waitForFunction(t => document.querySelector('#hd .sc').textContent.indexOf(String(t)) >= 0, total);
      ok(plain(await B.evaluate(() => document.querySelector('#hd .sc').textContent)) === NEG(total), 'wrong answer ' + k + ' of سامي: his phone shows ' + NEG(total));
      ok(plain((await side(host)).filter(x => x.n === 'سامي')[0].t) === NEG(total), 'and the display shows ' + NEG(total));
      await A.waitForSelector('.buzz.on'); await press(A); await T.waitPh(host, 'ans'); s = await T.st(host);
      await A.waitForSelector('.popt', { timeout: 6000 }); await A.click('.popt[data-v="' + s.qs[s.qi].ok + '"]'); await T.waitPh(host, ['reveal', 'board', 'level']);
      if (k === 1) { await B.waitForSelector('.delta.bad'); ok(plain(await B.locator('.delta.bad').innerText()) === NEG(v) && !/رصيدك صفر/.test(await body2(B)), 'the phone of the player who was wrong at zero shows the loss, not «no loss at zero»'); await B.screenshot({ path: out + '/neg-phone-wrong-at-zero.png' }); }
    }
    s = await T.st(host); const sum = {}; s.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; });
    ok(s.players.every(p => (sum[p.id] || 0) === p.s) && s.players[1].s === -total && s.players[1].s <= -300, 'three wrong answers in a row: ' + s.players[1].s + ', and every score equals its ledger');
    ok(s.players[1].pen === 3, 'three wrong first buzzes in a row still bring the ban on the first buzz');
    await A.context().close(); await B.context().close(); await host.context().close();
  }
  function body2(p) { return p.evaluate(() => document.getElementById('bd').innerText); }

  const errs = T.errors.filter(e => !/WebSocket connection to/.test(e));
  ok(errs.length === 0, 'no page errors: ' + errs.slice(0, 3).join(' ; '));
  await T.stop();
  log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log(pass + ' passed, ' + fail + ' failed (aborted)'); process.exit(1); });
