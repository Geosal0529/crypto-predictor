// A new build is published while a game is running. The display and the phones were loaded from the build before; in the middle of the
// game they are reloaded onto the new build one after another, some never, and the game goes on: same room, same players, same scores,
// same questions. The game after it is the first one put together by the new build. The static server of the tests reads its file on
// every request, so writing the new build over that file is what a publish is.
// Run: node test/upgrade.js <index.html of the build before> [index.html of the new build; default dist/index.html]
const fs = require('fs'), os = require('os'), path = require('path');
const OLD = process.argv[2], NEW = process.argv[3] || path.join(__dirname, '../dist/index.html');
if (!OLD || !fs.existsSync(OLD) || !fs.existsSync(NEW)) { console.log('usage: node test/upgrade.js <older build> [newer build]'); process.exit(2); }
const SERVED = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'upg-')), 'index.html');
fs.copyFileSync(OLD, SERVED);
process.env.DIST = SERVED;
const { setup } = require('./lib');
const labelOf = f => /<meta name="build" content="([^"]+)">/.exec(fs.readFileSync(f, 'utf8'))[1];
const LOLD = labelOf(OLD), LNEW = labelOf(NEW);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
(async () => {
  const FAST = 3;
  const T = await setup({ fast: FAST });                     // the real rules and the real lengths
  const host = await T.host({ width: 1280, height: 720 });
  const hs = () => T.st(host);
  const until = (fn, arg, timeout = 60000) => host.waitForFunction(fn, arg, { timeout, polling: 20 });
  const build = p => p.evaluate(() => document.querySelector('meta[name=build]').content);
  const press = p => p.evaluate(() => { const x = document.querySelector('.buzz'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
  const by = (s, n) => s.players.find(p => p.n === n);
  const sums = s => { const m = {}; s.led.forEach(e => { m[e.id] = (m[e.id] || 0) + e.d; }); return m; };
  const ledgerOK = s => { const m = sums(s); return s.players.every(p => (m[p.id] || 0) === p.s) && new Set(s.led.map(e => e.k)).size === s.led.length; };
  const plain = t => t.replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '').trim();
  const powers = p => p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.pwc[data-act=pw]'), b => b.getAttribute('data-v')).join(','));
  const key = s => s.qi + '.' + (s.rp || 0) + ':' + s.att;
  const ids = s => s.qs.map(q => q.id + '|' + q.q).join('\n');
  // the buzzers open on a question (or on a new attempt at it) that was not handled yet
  let seen = '';
  const nextOpen = async () => {
    await until(k => { const g = window.__host.state(); return g.ph === 'end' || (g.ph === 'open' && !g.paused && (g.qi + '.' + (g.rp || 0) + ':' + g.att) !== k); }, seen, 150000);
    const s = await hs(); if (s.ph !== 'end') seen = key(s); return s;
  };
  // one player buzzes and answers; resolves to the state once the answer is judged, or to null if the buzz was not taken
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
  // The display's first load of a build with languages: on the family's display no language was ever chosen, so the language screen comes
  // first. The tests' ?dev= address skips that screen; lang=ask asks for it, which is the same branch of the page's start-up. One tap on
  // العربية loads the display link again with the language in it, and the game that was running comes back.
  const reloadHost = async () => {
    await host.goto(host.url() + '&lang=ask');
    await host.waitForFunction(() => document.querySelectorAll('[data-l]').length === 6, null, { timeout: 15000 });
    const shown = await host.evaluate(() => ({ game: !!window.__host, names: Array.prototype.map.call(document.querySelectorAll('[data-l]'), b => b.textContent).join(' | ') }));
    await host.click('[data-l=ar]');
    await host.waitForFunction(() => window.__host && window.__host.state().room && !/lang=ask/.test(location.search), null, { timeout: 15000 });
    return shown;
  };
  const reloadPhone = async (p, n) => { await p.reload(); await p.waitForFunction(n => window.__player && window.__player.state() && window.__player.state().ps && window.__player.state().ps.length === n, n, { timeout: 15000 }); };

  log('builds: ' + LOLD + '  ->  ' + LNEW);
  log('1) a game starts on the build before');
  ok(LOLD !== LNEW, 'two different builds');
  let s = await hs(); const room = s.room;
  const A = await T.player(room, 'ليلى'), B = await T.player(room, 'سامي'), C = await T.player(room, 'تيتا');
  await until(() => window.__host.state().players.length === 3);
  ok((await build(host)) === LOLD && (await build(A)) === LOLD && (await build(B)) === LOLD && (await build(C)) === LOLD, 'the display and the three phones run ' + LOLD);
  ok((await host.evaluate(() => document.body.innerText)).includes(LOLD), 'and the display shows that label under the room code');
  await A.click('[data-act=len][data-v=s]'); await until(() => window.__host.state().len === 's');
  await A.click('[data-act=start]'); await T.waitPh(host, 'level');
  s = await hs(); const gid = s.gid, game1 = ids(s), n1 = s.qs.length, bank1 = s.qs.filter(q => !q.pk).map(q => q.id);
  ok(n1 === 30, 'a short game of 30 questions');
  // on record for the reader of the log: how the build before put the game together
  log('   the first stage of this game, by difficulty of its questions: ' + s.qs.filter(q => q.lv === 0).map(q => q.dl !== undefined ? q.dl : q.pk ? q.tr : 'bank').join(' '));
  s = await nextOpen(); ok(s.qi === 0, 'question 1 opens');
  s = await answer(A, 'ليلى', true); ok(s && by(s, 'ليلى').s > 0 && s.ph === 'reveal', 'ليلى answers question 1: ' + (s && by(s, 'ليلى').s));
  s = await nextOpen(); ok(s.qi === 1, 'question 2 opens');
  s = await answer(B, 'سامي', false); ok(s && s.qi === 1 && s.ph === 'open' && s.att === 1, 'سامي answers question 2 wrongly and it opens again for the others');
  seen = key(s);
  s = await answer(C, 'تيتا', true); ok(s && by(s, 'تيتا').s > 0 && s.ph === 'reveal', 'تيتا takes it: ' + (s && by(s, 'تيتا').s));
  s = await nextOpen(); ok(s.qi === 2, 'question 3 opens');
  ok(ledgerOK(s), 'every score equals its ledger');

  log('2) the new build is published in the middle of question 3; the game on the screens goes on untouched');
  fs.copyFileSync(NEW, SERVED);
  ok((await build(host)) === LOLD && (await build(B)) === LOLD, 'nothing changes on a page that is not reloaded');
  s = await answer(B, 'سامي', true); ok(s && s.ph === 'reveal' && by(s, 'سامي').ok === 1, 'question 3 is answered on the pages of the build before');
  const before = await hs();

  log('3) one phone is reloaded first: a phone of the new build with the display of the build before');
  await reloadPhone(B, 3);
  ok((await build(B)) === LNEW && (await build(host)) === LOLD, 'سامي\'s phone now runs ' + LNEW + ', the display still ' + LOLD);
  s = await hs(); ok(s.players.length === 3 && by(s, 'سامي').s === by(before, 'سامي').s && (await B.evaluate(() => window.__player.id)) === by(s, 'سامي').id, 'same player, same score');
  s = await nextOpen(); ok(s.qi === 3, 'question 4 opens');
  s = await answer(B, 'سامي', true); ok(s && s.ph === 'reveal' && by(s, 'سامي').ok === 2, 'the reloaded phone buzzes and answers question 4');

  log('4) the display is reloaded in the middle of question 5');
  s = await nextOpen(); ok(s.qi === 4, 'question 5 opens');
  const mid = await hs();
  const asked = await reloadHost();
  ok(!asked.game && asked.names.split(' | ').length === 6 && asked.names.indexOf('العربية') >= 0, 'the new build first asks this display for its language (' + asked.names + '), with no game behind the question');
  ok(/[?&]l=ar(&|$)/.test(new URL(host.url()).search) && (await host.evaluate(() => { try { return JSON.parse(localStorage.getItem('mq2.lang')); } catch (e) { return ''; } })) === 'ar', 'one tap on العربية: the display link loads again in Arabic, and the choice is kept on the device');
  s = await hs();
  ok((await build(host)) === LNEW && (await host.evaluate(() => document.querySelector('meta[name=build]').content)) === LNEW, 'the display now runs ' + LNEW);
  ok(s.room === room && s.gid === gid && s.players.length === 3 && s.players.every(p => by(mid, p.n) && by(mid, p.n).s === p.s && by(mid, p.n).id === p.id), 'same room, same game, same players and scores');
  ok(s.qi === 4 && (s.ph === 'open' || s.ph === 'show'), 'the same question is on the screen (' + s.ph + ')');
  ok(ids(s) === game1 && s.qs.length === n1, 'and the questions of the game are the ones it started with');
  ok((await build(A)) === LOLD && (await build(C)) === LOLD, 'two phones are still on ' + LOLD);
  await until(() => window.__host.state().ph === 'open'); s = await hs(); seen = key(s);
  s = await answer(C, 'تيتا', true); ok(s && s.ph === 'reveal' && by(s, 'تيتا').ok === 2, 'a phone of the build before buzzes and answers on the new display');
  ok(ledgerOK(s), 'every score equals its ledger');

  log('5) a question nobody buzzes on, from the game of the build before, on the new display');
  // question 6 now, whichever kind it is, and the first question of the other kind later: a generated question and a bank question must each
  // get a replacement of their own kind and difficulty (the build before may have put either kind at number 6)
  const silent = async (what, s) => {
    const qi = s.qi, q0 = s.qs[qi], rp0 = s.rp || 0;
    await until(([qi, rp]) => { const g = window.__host.state(); return g.qi === qi && (g.rp || 0) > rp && g.ph === 'open'; }, [qi, rp0], 90000);
    s = await hs(); seen = key(s); const q1 = s.qs[qi];
    ok(s.qi === qi && s.rp === rp0 + 1 && q1.q !== q0.q, what + ': question ' + (qi + 1) + ' is replaced under the same number');
    ok(q1.lv === q0.lv && !!q1.pk === !!q0.pk && (q0.pk ? q1.tr === q0.tr : true), 'the replacement is of the same stage and kind' + (q0.pk ? ' and degree (' + q0.tr + ')' : ''));
    if (!q0.pk) { const d = await host.evaluate(([a, b]) => { const QB = window.__host.dev.QB; return [QB.dif(a), QB.dif(b)]; }, [q0, q1]); ok(d[0] === d[1], 'bank question for bank question of the same difficulty (' + d.join(' and ') + ')'); }
    const who = [[C, 'تيتا'], [A, 'ليلى'], [B, 'سامي']];
    for (const [p, n] of who) { const r = await answer(p, n, true); if (r) { ok(r.ph === 'reveal', n + ' answers the replacement'); return r; } }
    ok(false, 'nobody could answer the replacement'); return hs();
  };
  s = await nextOpen(); const firstGen = !!s.qs[s.qi].pk; ok(s.qi === 5, 'question 6 opens, ' + (firstGen ? 'a generated one' : 'one from the bank'));
  s = await silent(firstGen ? 'generated' : 'bank', s);
  ok(ids(s).split('\n').filter((x, i) => x !== game1.split('\n')[i]).length === 1, 'nothing else in the game changed');

  log('5b) the rules of the new build take over the running game: a wrong answer now costs its value below zero too');
  // ليلى has the 100 points of question 1 and her phone still runs the build before
  const pw0 = (await hs()).players.map(p => JSON.stringify(p.pu)).join(' ');
  for (let k = 1; k <= 2; k++) {
    s = await nextOpen(); const v = [100, 200, 300][s.qs[s.qi].lv], was = by(s, 'ليلى').s;
    s = await answer(A, 'ليلى', false);
    ok(s && by(s, 'ليلى').s === was - v && s.ph === 'open' && s.att === 1, 'ليلى answers question ' + (s ? s.qi + 1 : '?') + ' wrongly: ' + was + ' -> ' + (s && by(s, 'ليلى').s));
    seen = key(s);
    s = await answer(k === 1 ? C : B, k === 1 ? 'تيتا' : 'سامي', true); ok(s && s.ph === 'reveal', 'and another player takes it');
  }
  s = await hs(); const low = by(s, 'ليلى').s;
  ok(low < 0, 'her score is below zero now: ' + low);
  await A.waitForFunction(t => document.querySelector('#hd .sc').textContent.indexOf(String(t)) >= 0, -low, { timeout: 8000 });
  ok((await build(A)) === LOLD && plain(await A.evaluate(() => document.querySelector('#hd .sc').textContent)) === '\u2212' + (-low), 'her phone, still on ' + LOLD + ', shows it with the minus first');
  ok((await host.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.side .row .sc'), e => e.textContent))).map(plain).includes('\u2212' + (-low)), 'and so does the ranking on the display');
  ok(ledgerOK(s), 'every score equals its ledger');
  ok(s.players.map(p => JSON.stringify(p.pu)).join(' ') === pw0, 'the powers this game handed out when it started are left as they were');

  log('6) the third phone is reloaded, the second one never; the game is played to its end');
  await reloadPhone(A, 3);
  ok((await build(A)) === LNEW && (await build(C)) === LOLD, 'ليلى on ' + LNEW + ', تيتا still on ' + LOLD);
  s = await hs(); const bankAt = s.qs.findIndex((q, i) => i > s.qi + 1 && !!q.pk !== firstGen && !q.gold);
  ok(bankAt > 0, 'a ' + (firstGen ? 'bank' : 'generated') + ' question is still to come (question ' + (bankAt + 1) + ')');
  const turn = [[A, 'ليلى'], [C, 'تيتا'], [B, 'سامي']];
  let maxQi = s.qi, back = 0, goldSeen = 0, goldPts = 0, goldWho = '', stages = new Set(), k = 0, didBank = 0;
  for (;;) {
    s = await nextOpen(); if (s.ph === 'end') break;
    if (s.qi < maxQi) back++; maxQi = Math.max(maxQi, s.qi); stages.add(s.qs[s.qi].lv);
    if (!didBank && s.qi === bankAt && !s.rp) { didBank = 1; await silent(firstGen ? 'bank' : 'generated', s); continue; }
    const q = s.qs[s.qi];
    let r = null;
    for (let j = 0; j < 3 && !r; j++) {
      const [p, n] = q.gold ? turn[(1 + j) % 3] : turn[(k + j) % 3];
      r = await answer(p, n, true);
      if (r && q.gold) { goldSeen++; goldWho = n; goldPts = by(r, n).s - by(s, n).s; }
    }
    if (!r) ok(false, 'question ' + (s.qi + 1) + ': nobody could buzz (scores ' + s.players.map(p => p.s).join('/') + ')');
    k++;
  }
  s = await hs();
  ok(s.ph === 'end' && s.qi === n1 - 1, 'the game reaches its end after question ' + n1);
  ok(didBank === 1, 'a question of the other kind from the old game was replaced on the way');
  ok(back === 0, 'the question number never went back');
  ok(stages.has(1) && stages.has(2), 'through the second and the third stage');
  ok(goldSeen === 1 && goldWho === 'تيتا' && goldPts >= 1000, 'the golden question came, and the phone of the build before took it: ' + goldWho + ' +' + goldPts);
  ok(ledgerOK(s), 'every score equals its ledger, no entry twice');
  ok(s.gid === gid && s.room === room, 'still the same game in the same room');
  const win = s.players.slice().sort((a, b) => b.s - a.s)[0];
  ok((await host.evaluate(() => document.body.innerText)).includes(win.n), 'the display shows the winner (' + win.n + ', ' + win.s + ')');
  await T.sleep(600);
  ok(/مبروك|المركز|انتهت/.test(await C.evaluate(() => document.getElementById('bd').innerText)), 'the phone of the build before shows the end of the game');
  log('   scores: ' + s.players.map(p => p.n + ' ' + p.s).join(', ') + '; questions replaced: ' + s.sw);

  log('7) the next game in the same room is the first one put together by the new build');
  await A.click('[data-act=start]'); await T.waitPh(host, 'level');
  s = await hs();
  ok(s.gid !== gid && s.room === room && s.players.length === 3 && s.players.every(p => p.s === 0), 'a new game, same room, same three players, scores at zero');
  ok(s.players.every(p => JSON.stringify(p.pu) === JSON.stringify({ x2: 1, fz: 1, sc: 0, im: 1, st: 0 })), 'and it hands out doubling, freeze and immunity only');
  const d2 = await host.evaluate(() => { const h = window.__host, QB = h.dev.QB; return h.state().qs.map(q => [q.lv, QB.dif(q), q.pk ? 1 : 0, q.dl]); });
  ok(d2.length === 30 && d2.every(x => x[3] !== undefined), '30 questions, each with its difficulty on record');
  const st = lv => d2.filter(x => x[0] === lv);
  ok([0, 1, 2].every(lv => [0, 1, 2].every(d => st(lv).some(x => x[1] === d))), 'every stage holds light, medium and hard questions: ' + [0, 1, 2].map(lv => st(lv).map(x => x[1]).join('')).join(' | '));
  ok(s.qs.filter(q => !q.pk).every(q => bank1.indexOf(q.id) < 0), 'no bank question of the first game comes again');
  s = await nextOpen(); ok(s.qi === 0, 'question 1 opens');
  s = await answer(C, 'تيتا', true); ok(s && s.ph === 'reveal' && by(s, 'تيتا').s > 0, 'the phone that was never reloaded answers it: ' + (s && by(s, 'تيتا').s));
  ok((await build(C)) === LOLD, 'that phone is still on ' + LOLD);
  ok((await powers(C)) === 'x2,fz,im' && (await powers(A)) === 'x2,fz,im' && (await powers(B)) === 'x2,fz,im', 'all three phones show the three powers, the one on ' + LOLD + ' too');
  s = await nextOpen(); const z = by(s, 'سامي').s, v7 = [100, 200, 300][s.qs[s.qi].lv];
  s = await answer(B, 'سامي', false); ok(s && z === 0 && by(s, 'سامي').s === -v7, 'in the new game a wrong answer at zero goes below zero: ' + (s && by(s, 'سامي').s));
  seen = key(s); s = await answer(A, 'ليلى', true); ok(s && s.ph === 'reveal', 'and the question goes to another player');
  ok(ledgerOK(s), 'every score equals its ledger');

  ok(T.errors.length === 0, 'no page errors: ' + T.errors.slice(0, 3).join(' | '));
  await T.stop();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
