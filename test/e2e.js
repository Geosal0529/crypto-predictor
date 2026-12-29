// End-to-end acceptance test: the real page in real browser contexts (one TV, up to 21 phones) over two local relays.
// Run: node build.js && node test/e2e.js
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : -1; };
(async () => {
  const FAST = 3;
  const T = await setup({ fast: FAST, rules: 'goldN:0,x2N:0', lens: 's:4.4.4.2,m:7.7.7.4,l:10.10.10.6' });   // short games keep this test quick; the real lengths are played in soak.js and checked in bank.test.js      // surprises off so that point checks are exact; they are covered in power.test.js
  let host = await T.host();
  const hs = () => T.st(host);
  const until = (fn, arg, timeout = 40000) => host.waitForFunction(fn, arg, { timeout, polling: 20 });
  const waitOpen = (qi, att = 0) => until(([qi, att]) => { const g = window.__host.state(); return g.ph === 'open' && g.qi === qi && g.att === att; }, [qi, att]);
  // The next number. A question that nobody buzzed on is replaced under the same number, so where this test simply lets a question run out
  // the organiser's skip is used on the replacement to move on (a skipped question counts).
  const nextQ = async () => {
    const s = await hs(); let u = s.u;
    for (;;) {
      await until(([n, u]) => { const g = window.__host.state(); return g.ph === 'end' || (g.ph === 'open' && (g.qi > n || (g.u > u && g.rp > 0))); }, [s.qi, u], 90000);
      const g = await hs(); if (g.ph === 'end' || g.qi > s.qi) return g;
      u = g.u; await host.evaluate(() => window.__host.control('skip'));
    }
  };
  const press = p => p.evaluate(() => { const x = document.querySelector('.buzz'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
  const pickOpt = async (p, i) => { await p.waitForSelector('.popt', { timeout: 6000 }); await p.click('.popt[data-v="' + i + '"]'); };
  const text = p => p.evaluate(() => document.getElementById('bd').innerText);
  const plain = t => t.replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '').trim();      // a score below zero is wrapped in direction marks so that its minus stays on the left
  const NEG = n => '\u2212' + n;
  const tv = sel => host.evaluate(s => Array.prototype.map.call(document.querySelectorAll(s), e => e.innerText.trim()), sel);
  const by = (s, n) => s.players.find(p => p.n === n);
  const keyOf = p => p.evaluate(() => JSON.parse(localStorage.getItem('mq2.key')));
  const room = (await hs()).room;
  const topicC = 'mq2/' + room + '/c';
  const wrongOf = s => { const q = s.qs[s.qi]; for (let i = 0; i < 4; i++) if (i !== q.ok && s.x.indexOf(i) < 0) return i; };
  const rightOf = s => s.qs[s.qi].ok;
  const takeAndAnswer = async (p, right) => { let s = await hs(); const qi = s.qi; await press(p); await until(q => { const g = window.__host.state(); return g.ph === 'ans' || g.qi !== q; }, qi); s = await hs(); await pickOpt(p, right ? rightOf(s) : wrongOf(s)); await until(([q, a]) => { const g = window.__host.state(); return g.ph === 'reveal' || g.att > a || g.qi !== q; }, [qi, s.att]); return hs(); };

  log('1. lobby, identity, sanitising');
  ok(/^[A-HJ-NP-Z2-9]{5}$/.test(room), 'room code format');
  ok((await host.evaluate(() => window.__host.relays())) === 2, 'TV connected to both relays');
  const A = await T.player(room, 'ليلى'), B = await T.player(room, 'سامي'), C = await T.player(room, '<img src=x onerror=window.__x=1>جورج'), Dp = await T.player(room, 'ليلى');
  await until(() => window.__host.state().players.length === 4);
  let s = await hs();
  ok(s.players.every(p => !/[<>]/.test(p.n)), 'names sanitised'); ok(!(await host.evaluate(() => window.__x)), 'no script injection through the name');
  ok(!!by(s, 'ليلى 2'), 'duplicate name gets a number: ' + s.players.map(p => p.n).join(' | '));
  const nameC = s.players[2].n;
  ok(s.ld === by(s, 'ليلى').id, 'first player is the leader');
  const kA = await keyOf(A);
  ok(typeof kA === 'string' && kA.length >= 16, 'phone holds a secret key');
  ok(!JSON.stringify(await B.evaluate(() => window.__player.state())).includes(kA), 'another phone never receives that key');
  ok(!s.players.some(p => p.id === kA), 'public id differs from the key');
  ok((await B.locator('[data-act=start]').count()) === 0, 'non-leader has no start button');
  await A.click('[data-act=len][data-v=s]'); await until(() => window.__host.state().len === 's'); ok(true, 'leader picks the short game');
  ok((await tv('.pchip')).length === 4, 'lobby shows every player');

  log('2. question and options are on the TV at once');
  await A.click('[data-act=start]');
  await T.waitPh(host, 'level'); await T.noMem(host);      // a memory question shows its options only when the buzzers open (test/p6.js section 5)
  await until(() => window.__host.state().ph === 'show' || window.__host.state().ph === 'open');
  let opts = await tv('.opts .opt span');
  ok(opts.length === 4 && opts.every(t => t.length > 0), 'four options visible before anyone buzzes: ' + opts.join(' / '));
  await waitOpen(0); await B.waitForSelector('.buzz.on');
  ok((await A.locator('.popt').count()) === 0 && (await A.locator('.pgh').count()) === 4, 'before a buzz phones show the button and the four options, pale and not yet selectable');
  ok((await A.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.pgh span'), e => e.textContent).join('|'))) === opts.join('|'), 'in the same order as on the TV');
  await A.tap('.pgh >> nth=1'); await A.waitForFunction(() => /اكبس الزر الأحمر أولاً/.test(document.getElementById('bd').innerText)); ok((await hs()).ph === 'open' && (await hs()).who === null, 'a tap on a pale option answers nothing and says to buzz first');

  log('3. first buzz gets the right to answer');
  await press(B); await until(() => window.__host.state().ph === 'ans'); s = await hs();
  ok(s.who === by(s, 'سامي').id, 'the buzzer holds the question'); await B.waitForSelector('.popt');
  ok((await B.locator('.popt').count()) === 4 && (await text(B)).includes('الكبسة لك'), 'the holder gets the four options live');
  ok((await A.locator('.popt').count()) === 0 && (await A.locator('.pgh').count()) === 4, 'for everyone else they stay pale');
  for (let i = 0; i < 4; i++) { await press(B); await T.sleep(60); } s = await hs(); ok(s.ph === 'ans' && s.who === by(s, 'سامي').id && s.att === 0, 'more presses on the buzzer place after the buzz answer nothing');
  ok(/الجواب عند سامي/.test(await text(A)), 'others are told who holds it');
  ok((await tv('#ban .msg'))[0].includes('الجواب عند سامي'), 'TV names the holder');
  await pickOpt(B, rightOf(s)); await T.waitPh(host, 'reveal'); s = await hs();
  ok(by(s, 'سامي').s === 100, 'easy question pays 100'); ok((await tv('.opt.ok span'))[0] === s.qs[0].o[s.qs[0].ok], 'TV marks the right option');
  ok((await tv('#ban .msg'))[0].includes('صح'), 'TV banner says correct'); await B.waitForSelector('.delta.ok'); ok((await text(B)).includes('+100'), 'phone shows +100');

  log('4. a wrong answer keeps the same question open');
  s = await nextQ(); let qi = s.qi; await A.waitForSelector('.buzz.on');
  s = await takeAndAnswer(A, false);
  ok(s.ph === 'open' && s.att === 1 && s.qi === qi, 'same question reopened'); ok(by(s, 'ليلى').s === -100, 'a wrong answer at zero takes the score below zero: ' + by(s, 'ليلى').s);
  await host.waitForSelector('.opt.x'); ok((await tv('.opt.x')).length === 1 && (await tv('.opt.ok')).length === 0, 'wrong option struck, answer not revealed');
  ok((await tv('#ban .msg'))[0].includes('مفتوح للبقية'), 'TV says the question is still open');
  await A.waitForSelector('h1.bad'); ok((await A.locator('.buzz').count()) === 0, 'the player who was wrong has no button');
  await A.waitForFunction(() => /100/.test(document.querySelector('#hd .sc').textContent)); ok(plain(await A.evaluate(() => document.querySelector('#hd .sc').textContent)) === NEG(100), 'the phone shows its score below zero, minus first');
  ok((await tv('.row .sc')).map(plain).includes(NEG(100)), 'and so does the ranking on the TV');
  await T.raw(topicC, { t: 'b', key: kA, m: 'forge1', k: qi, a: 1 }); await T.sleep(250); ok((await hs()).who === null, 'forced second buzz from the same player refused');
  await B.waitForSelector('.buzz.on'); ok((await text(B)).includes('ما زال مفتوحاً'), 'others are invited again');
  s = await takeAndAnswer(B, true); ok(by(s, 'سامي').s === 200 && s.end === 'ok', 'second player answers and scores');
  ok(by(s, 'ليلى').fs === 1, 'wrong first buzz counted as warning 1');

  log('5. three wrong tries reveal the answer');
  s = await nextQ(); qi = s.qi;
  for (const p of [A, B, C]) { await p.waitForSelector('.buzz.on'); s = await takeAndAnswer(p, false); }
  ok(s.ph === 'reveal' && s.end === 'bad' && s.qi === qi, 'revealed after three tries'); ok((await tv('#ban .msg'))[0].includes('ما حدا عرفها'), 'TV shows the right answer');
  ok(by(s, 'سامي').s === 100, 'a wrong answer in the first stage costs 100, what a right one earns'); ok(by(s, 'ليلى').fs === 2, 'warning 2');
  await B.waitForSelector('.delta.bad'); ok(plain(await B.locator('.delta.bad').innerText()) === NEG(100), 'phone shows the loss');
  ok(by(s, 'ليلى').s === -200 && by(s, nameC).s === -100, 'a second wrong answer takes the score further down, and a first one at zero goes below it: ' + by(s, 'ليلى').s + ' and ' + by(s, nameC).s);
  await A.waitForSelector('.delta.bad'); ok(plain(await A.locator('.delta.bad').innerText()) === NEG(100) && !/رصيدك صفر/.test(await text(A)), 'the phone of a player already below zero shows the loss too');

  log('6. random-buzz penalty');
  s = await nextQ(); await A.waitForSelector('.buzz.on'); ok(/إنذار 2 من 3/.test(await A.evaluate(() => document.getElementById('hd').innerText)), 'phone shows the warning count next to the rank');
  s = await takeAndAnswer(A, false); ok(by(s, 'ليلى').pen === 3 && by(s, 'ليلى').fs === 0, 'third wrong first buzz in a row = 3-question ban'); ok(by(s, 'ليلى').s === -300, 'and a third loss: ' + by(s, 'ليلى').s);
  for (const p of [B, C, Dp]) { await p.waitForSelector('.buzz.on'); s = await takeAndAnswer(p, false); if (s.ph === 'reveal') break; }
  await A.waitForFunction(() => /محروم من الكبسة الأولى 3/.test(document.getElementById('bd').innerText), null, { timeout: 5000 }).then(() => ok(true, 'phone explains the ban'), () => ok(false, 'phone explains the ban'));
  s = await nextQ(); qi = s.qi; ok(by(s, 'ليلى').bq === 1 && by(s, 'ليلى').pen === 2, 'ban starts on the next question');
  ok(s.qs[qi].lv === 1, 'second level reached');
  await A.waitForFunction(() => /محروم/.test(document.getElementById('bd').innerText)); ok((await A.locator('.buzz.on').count()) === 0, 'banned phone has no live button');
  ok(/محروم \d · المركز/.test(await A.evaluate(() => document.querySelector('#hd small').textContent)), 'in the phone header the ban stands before the rank, so a long score beside it cannot cut it off');
  ok((await tv('.row .tg')).some(t => t.includes('محروم')), 'TV marks the banned player');
  await T.raw(topicC, { t: 'b', key: kA, m: 'forge2', k: qi, a: 0 }); await T.sleep(250); ok((await hs()).who === null, 'forged first buzz from the banned player refused');
  s = await takeAndAnswer(B, false); ok(s.ph === 'open' && s.att === 1, 'someone else is wrong');
  await A.waitForSelector('.buzz.on'); ok(true, 'banned player may buzz once another player is wrong');
  s = await takeAndAnswer(A, true); ok(by(s, 'ليلى').s === -100, 'and the medium question pays its 200, from -300 to ' + by(s, 'ليلى').s); ok(by(s, 'سامي').s === -200, 'the one who was wrong on it at zero lost its 200: ' + by(s, 'سامي').s);

  log('7. nobody buzzes: the question is replaced under the same number; a holder who lets the time run out');
  s = await hs(); if (s.ph !== 'open' || s.att !== 0) { await until(n => { const g = window.__host.state(); return g.qi > n && g.ph === 'open'; }, s.qi, 90000); s = await hs(); }
  qi = s.qi; const qid = s.qs[qi].id, u7 = s.u; await until(q => window.__host.state().ph === 'reveal' && window.__host.state().qi === q, qi); s = await hs();
  ok(s.end === 'time', 'nobody buzzes = time out and reveal'); ok(!!s.nx && s.nx.id !== qid, 'a replacement was drawn from the bank');
  ok((await tv('#ban .msg'))[0].includes('لم يكبس أحد') && (await tv('#ban .msg'))[0].includes(s.qs[qi].o[s.qs[qi].ok]), 'TV says nobody buzzed and still shows the answer');
  await C.waitForFunction(() => /لا يُحتسب/.test(document.getElementById('bd').innerText)); ok(true, 'phones say the question does not count');
  ok(!JSON.stringify(await C.evaluate(() => window.__player.state())).includes(s.nx.q), 'the replacement is not sent to the phones before its turn');
  await until(([q, u]) => { const g = window.__host.state(); return g.ph === 'open' && g.qi === q && g.u > u; }, [qi, u7]); s = await hs();
  ok(s.qi === qi && s.qs[qi].id !== qid && s.rp === 1 && s.qs.length === 12, 'another question took the same number; the game keeps its 12 numbers');
  ok((await tv('.qn'))[0].includes('السؤال ' + (qi + 1) + ' من 12') && (await tv('.chip.alt')).length === 1, 'TV shows the same question number, marked as a replacement');
  ok((await host.evaluate(() => JSON.parse(localStorage.getItem('mq2.qs')).qs.map(q => q.id))).includes(s.qs[qi].id), 'the replacement is saved with the game (a TV reload keeps it)');
  await host.evaluate(() => { const G = window.__host.state(), p = G.players.find(p => p.n === 'سامي'); G.led.push({ k: 'seed-e2e', id: p.id, d: 500 - p.s, why: 'seed' }); p.s = 500; });      // give the holder something to lose
  await B.waitForSelector('.buzz.on'); await press(B); await until(() => window.__host.state().ph === 'ans');
  await until(q => { const g = window.__host.state(); return g.att === 1 || g.ph === 'reveal'; }, qi); s = await hs();
  ok(by(s, 'سامي').s === 300 && s.x.length === 0, 'a holder who does not answer loses the value of the stage (200 in the second) and the question reopens');

  log('8. organiser controls');
  s = await nextQ();
  await A.click('[data-act=pause]'); await until(() => window.__host.state().paused === 1); await B.waitForFunction(() => /إيقاف مؤقت/.test(document.getElementById('bd').innerText)); ok(true, 'pause reaches TV and phones');
  const kB = await keyOf(B); await T.raw(topicC, { t: 'c', key: kB, m: 'forge3', cmd: 'resume' }); await T.sleep(250); ok((await hs()).paused === 1, 'non-leader control message ignored');
  await A.click('[data-act=resume]'); await until(() => window.__host.state().paused === 0); ok((await hs()).ph === 'open', 'resume continues the same phase');
  await A.click('[data-act=skip]'); await until(() => window.__host.state().ph === 'reveal'); ok((await hs()).end === 'skip', 'skip reveals without points');

  log('9. resilience');
  await T.killSecond(); s = await nextQ(); await B.waitForSelector('.buzz.on'); s = await takeAndAnswer(B, true); ok(s.end === 'ok', 'play continues on one relay'); await T.startSecond();
  s = await nextQ(); const scoreB = by(s, 'سامي').s, phBefore = s.ph, qiBefore = s.qi;
  await host.reload(); await host.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 }); s = await hs();
  ok(s.room === room && s.players.length === 4 && by(s, 'سامي').s === scoreB, 'TV reload keeps room, players and scores');
  ok(s.qi === qiBefore && (s.ph === phBefore || s.ph === 'reveal'), 'TV reload resumes the same question (' + s.ph + ')');
  await until(() => window.__host.relays() >= 1);
  // a pause set by the organiser survives a reload of the TV page
  s = await hs(); let L = null; for (const p of [A, B, C, Dp]) if ((await p.evaluate(() => window.__player.id)) === s.ld) L = p;      // whoever leads at this point
  await L.waitForSelector('[data-act=pause]', { timeout: 20000 }); await L.click('[data-act=pause]'); await until(() => window.__host.state().paused === 1);
  const pz0 = await hs();
  await host.reload(); await host.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 }); await T.sleep(2500); s = await hs();
  ok(s.paused === 1 && s.qi === pz0.qi && s.ph === pz0.ph && Math.abs(s.left - pz0.left) < 5, 'a paused game is still paused after the TV page reloads (' + s.ph + ', ' + s.left + ' ms left)');
  ok((await host.evaluate(() => document.getElementById('pz').className)).includes('on'), 'TV shows the pause again');
  await until(() => window.__host.relays() >= 1); await L.waitForSelector('[data-act=resume]', { timeout: 20000 }); await L.click('[data-act=resume]'); await until(() => window.__host.state().paused === 0);
  ok((await hs()).qi === pz0.qi, 'and it continues with the same question after the leader resumes');
  await B.reload(); await B.waitForFunction(() => window.__player && window.__player.state() && window.__player.state().ps.length === 4, null, { timeout: 15000 });
  s = await hs(); ok(s.players.length === 4 && by(s, 'سامي').s === scoreB, 'phone reload keeps identity and score');
  s = await nextQ(); await T.restartBroker(1200); await until(() => window.__host.relays() === 2, null, 30000);
  await B.waitForFunction(() => !document.getElementById('pnet').className.includes('on'), null, { timeout: 30000 });
  s = await nextQ(); await B.waitForSelector('.buzz.on', { timeout: 20000 }); s = await takeAndAnswer(B, true); ok(s.end === 'ok', 'play continues after a full relay outage');

  log('10. end of game and a second game');
  // every remaining question has to be answered: one that nobody buzzes on would be replaced, not counted
  for (const stop = Date.now() + 300000; Date.now() < stop;) { s = await hs(); if (s.ph === 'end') break; if (s.ph === 'open') { try { await B.waitForSelector('.buzz.on', { timeout: 3000 }); await takeAndAnswer(B, true); } catch (e) { } } else await T.sleep(150); }
  await T.waitPh(host, 'end', 120000); s = await hs();
  const sum = {}; s.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; });
  ok(s.players.every(p => (sum[p.id] || 0) === p.s), 'every score equals its ledger');
  ok(by(s, 'ليلى').s === -100 && by(s, nameC).s === -200 && by(s, 'ليلى 2').s === 0 && by(s, 'سامي').s > 0, 'two players end the game below zero: ' + s.players.map(p => p.n + ' ' + p.s).join(', '));
  ok(new Set(s.led.map(e => e.k)).size === s.led.length, 'no ledger entry twice (two relays deliver every message twice)');
  ok((await tv('.winner')).length >= 1 && (await tv('.brow')).length === 4, 'final screen with winner and standings');
  ok((await tv('.brow .sc')).map(plain).slice(-2).join(' ') === NEG(100) + ' ' + NEG(200), 'the standings end with the two scores below zero, the lower one last');
  const bw = await host.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.brow .bbar'), b => b.getBoundingClientRect().width));
  ok(bw[0] > bw[1] && bw[1] > bw[2] && bw[2] > bw[3], 'and their bars are shorter than the bar of the player at zero: ' + bw.map(Math.round).join(' > '));
  const cut = await host.evaluate(() => Array.prototype.filter.call(document.querySelectorAll('.brow .nm'), n => n.scrollWidth > n.clientWidth + 1).map(n => n.textContent));
  ok(cut.every(n => n.length > 10), 'no name of ordinary length is cut off beside a score below zero' + (cut.length ? ' (cut: ' + cut.join(' | ') + ')' : ''));
  await A.waitForSelector('.rli'); ok((await A.locator('.rli').count()) === 4, 'phone shows the full ranking');
  ok((await A.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.rli i'), e => e.textContent))).map(plain).slice(-2).join(' ') === NEG(100) + ' ' + NEG(200), 'with the scores below zero');
  ok(plain(await text(A)).replace(/[\u202a-\u202e]/g, '').includes('برصيد ' + NEG(100) + ' نقطة'), 'and tells the player her own: ' + plain(await text(A)).split('\n')[1]);
  const ids1 = s.qs.map(q => q.id).filter(Boolean);
  await A.click('[data-act=start]'); await T.waitPh(host, 'level'); s = await hs();
  ok(s.players.every(p => p.s === 0 && !p.pen && !p.fs), 'new game resets scores and penalties');
  const ids2 = s.qs.map(q => q.id).filter(Boolean); ok(!ids2.some(id => ids1.includes(id)), 'second game repeats no question of the first');
  await A.click('[data-act=pause]'); await until(() => window.__host.state().paused === 1); await A.click('[data-act=end]'); await T.waitPh(host, 'end');
  for (const p of [A, B, C, Dp]) await p.context().close();
  await host.context().close();

  log('11. ten players');
  host = await T.host(); let rm = (await hs()).room; let P = [];
  for (let i = 0; i < 10; i++) P.push(await T.player(rm, 'لاعب ' + (i + 1)));
  await until(() => window.__host.state().players.length === 10); await P[0].click('[data-act=len][data-v=s]'); await P[0].click('[data-act=start]');
  await T.waitPh(host, 'open'); await Promise.all(P.map(p => p.waitForSelector('.buzz.on')));
  await Promise.all(P.map(press)); await until(() => window.__host.state().ph === 'ans'); await T.sleep(400); s = await hs();
  ok(!!s.who && s.players.filter(p => p.bz === 1).length === 1, '10 simultaneous presses: exactly one holder');
  const rows = await host.evaluate(() => { const sd = document.getElementById('side').getBoundingClientRect(); return Array.prototype.map.call(document.querySelectorAll('.side .row'), r => r.getBoundingClientRect().bottom <= sd.bottom + 1); });
  ok(rows.length === 10 && rows.every(Boolean), 'all ten rows fit in the side panel');
  const holder = P[s.players.findIndex(p => p.id === s.who)]; await pickOpt(holder, rightOf(s)); await T.waitPh(host, 'reveal'); s = await hs();
  ok(s.players.reduce((a, p) => a + p.s, 0) === 100, 'points awarded exactly once');
  for (const p of P) await p.context().close(); await host.context().close();

  log('12. twenty players');
  host = await T.host(); rm = (await hs()).room; P = [];
  for (let i = 0; i < 20; i++) P.push(await T.player(rm, 'لاعب رقم ' + (i + 1)));
  await until(() => window.__host.state().players.length === 20, null, 60000);
  const extra = await T.player(rm, 'زائد'); await extra.waitForFunction(() => /ممتلئة/.test(document.getElementById('bd').innerText), null, { timeout: 10000 }).then(() => ok(true, '21st player is told the game is full'), () => ok(false, '21st player is told the game is full'));
  ok((await hs()).players.length === 20, 'room holds 20');
  const lob = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(), go = document.getElementById('go').getBoundingClientRect(); const chips = Array.prototype.map.call(document.querySelectorAll('.pchip'), c => c.getBoundingClientRect()); return { n: chips.length, inside: chips.every(c => c.left >= st.left && c.right <= st.right && c.bottom <= go.top + 2), go: go.bottom <= st.bottom }; });
  ok(lob.n === 20 && lob.inside && lob.go, '20 names fit in the lobby above the start button');
  await host.screenshot({ path: __dirname + '/shots/v2-lobby20.png' });
  ok((await P[3].locator('.pks button').count()) === 0 && (await P[3].locator('.lg p').count()) === 3 && /ثلاث قدرات/.test(await text(P[3])), 'with 20 players there is nothing to pick: each phone lists the three powers of the game');
  await P[0].click('[data-act=len][data-v=s]'); await P[0].click('[data-act=start]'); await T.waitPh(host, 'open'); await Promise.all(P.map(p => p.waitForSelector('.buzz.on')));
  s = await hs(); ok(s.puMode === 'all' && s.players.every(p => JSON.stringify(p.pu) === JSON.stringify({ x2: 1, fz: 1, sc: 0, im: 1, st: 0 })), 'all 20 players get doubling, freeze and immunity, and nothing else');
  ok((await P[3].locator('.pwc[data-act=pw]:not(.no)').count()) === 3, 'phone shows three usable powers');
  await P[3].click('[data-act=pwhelp]'); await P[3].waitForSelector('.lg'); ok((await P[3].locator('.lg p').count()) === 3, 'the help screen explains exactly the three powers this player has'); await P[3].click('[data-act=nopick]'); await P[3].waitForSelector('.pwc');
  await Promise.all(P.map(press)); await until(() => window.__host.state().ph === 'ans'); await T.sleep(500); s = await hs();
  ok(!!s.who && s.players.filter(p => p.bz === 1).length === 1, '20 simultaneous presses: exactly one holder');
  const side = await host.evaluate(() => { const sd = document.getElementById('side').getBoundingClientRect(); const r = document.querySelectorAll('.side .row'), m = document.querySelector('.side .more'); return { rows: r.length, more: m ? m.innerText : '', fit: m ? m.getBoundingClientRect().bottom <= sd.bottom + 1 : false, act: !!document.querySelector('.side .row.act') }; });
  ok(side.rows >= 8 && side.rows <= 9 && side.fit && side.act && /لاعب/.test(side.more), 'TV shows the leaders, the active player and a pointer to the full ranking: ' + JSON.stringify(side));
  await host.screenshot({ path: __dirname + '/shots/v2-q20.png' });
  let hi = s.players.findIndex(p => p.id === s.who); await pickOpt(P[hi], rightOf(s)); await T.waitPh(host, 'reveal');
  const lat = [];
  for (const stopAt = Date.now() + 240000; Date.now() < stopAt;) {
    s = await hs(); if (s.ph === 'end') break;
    if (s.ph !== 'open') { await T.sleep(60); continue; }
    const cand = s.players.map((p, i) => i).filter(i => !s.players[i].lk && !(s.att === 0 && s.players[i].bq)); const i = cand[Math.floor(Math.random() * cand.length)];
    const rt = await P[i].evaluate(() => new Promise(res => { const b = document.querySelector('.buzz.on'); if (!b) return res(-1); const t0 = performance.now(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); const iv = setInterval(() => { const st = window.__player.state(); if (st.ph === 'ans' && st.who === window.__player.id) { clearInterval(iv); res(performance.now() - t0); } }, 1); setTimeout(() => { clearInterval(iv); res(-1); }, 2500); }));
    if (rt < 0) continue; lat.push(rt);
    s = await hs(); if (s.ph === 'ans') { try { await pickOpt(P[i], Math.random() < 0.6 ? rightOf(s) : wrongOf(s)); } catch (e) { } }
    await T.sleep(120);
  }
  await T.waitPh(host, 'end', 180000); s = await hs();
  const sum2 = {}; s.led.forEach(e => { sum2[e.id] = (sum2[e.id] || 0) + e.d; });
  ok(s.players.every(p => (sum2[p.id] || 0) === p.s), '20 players: scores equal ledger');
  log('   20 players, about four answers in ten wrong: ' + s.players.filter(p => p.s < 0).length + ' ended below zero, lowest ' + Math.min.apply(null, s.players.map(p => p.s)) + ', highest ' + Math.max.apply(null, s.players.map(p => p.s)));
  const fin = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(); const r = Array.prototype.map.call(document.querySelectorAll('.brow'), b => b.getBoundingClientRect()); return { n: r.length, inside: r.every(b => b.top >= st.top && b.bottom <= st.bottom && b.left >= st.left && b.right <= st.right) }; });
  ok(fin.n === 20 && fin.inside, 'final standings show all 20 players inside the screen');
  await host.screenshot({ path: __dirname + '/shots/v2-final20.png' });
  await P[5].waitForSelector('.rli'); ok((await P[5].locator('.rli').count()) === 20, 'each phone lists all 20 ranks');
  const bytes = await host.evaluate(() => JSON.stringify(window.__host.engine.view(Date.now())).length);
  log('   buzz round trip over local relays (press -> phone sees it holds the question), ' + lat.length + ' samples: mean ' + (lat.reduce((a, b) => a + b, 0) / lat.length).toFixed(0) + ' ms, p95 ' + pct(lat, 0.95).toFixed(0) + ' ms, p99 ' + pct(lat, 0.99).toFixed(0) + ' ms, max ' + Math.max.apply(null, lat).toFixed(0) + ' ms; state message ' + bytes + ' bytes');
  ok(lat.length >= 8 && pct(lat, 0.95) < 400, 'buzz round trip p95 under 400 ms on local relays');

  for (const p of P) await p.context().close(); await extra.context().close(); await host.context().close();

  log('13. the three powers through the phones');
  host = await T.host(); rm = (await hs()).room; const tc13 = 'mq2/' + rm + '/c';
  const N = await T.player(rm, 'نور'), H = await T.player(rm, 'هادي'), R = await T.player(rm, 'ريم');
  await until(() => window.__host.state().players.length === 3);
  ok((await H.locator('.lg p').count()) === 3 && /ثلاث قدرات/.test(await text(H)), 'the waiting room explains the three powers on every phone');
  const rl = (await tv('.rules'))[0];
  ok(/مضاعفة، تجميد، حصانة\./.test(rl) && !/سرقة|فرصة ثانية|يختار/.test(rl), 'the TV names the same three in its rules, and no choosing');
  ok(/تحت الصفر/.test(rl), 'and says that a wrong answer costs its value even below zero');
  await N.click('[data-act=start]'); await T.waitPh(host, 'open'); await N.waitForSelector('.buzz.on');
  ok((await N.locator('.pwc[data-act=pw]').count()) === 3 && (await N.locator('.pwc.av[data-act=pw]').count()) === 3, 'each phone shows its three powers');
  ok((await N.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.pwc[data-act=pw]'), b => b.getAttribute('data-v')).join(','))) === 'x2,fz,im', 'doubling, freeze and immunity');
  for (const p of [N, H, R]) ok((await p.locator('.pwc[data-v=st]').count()) === 0 && (await p.locator('.pwc[data-v=sc]').count()) === 0, 'no button for steal or for second chance');
  await N.click('[data-act=pwhelp]'); await N.waitForSelector('.lg'); ok((await N.locator('.lg p').count()) === 3 && /تضاعفت/.test(await text(N)) && !/سرقة|فرصة ثانية/.test(await text(N)), 'the «؟» chip explains the three powers'); await N.click('[data-act=nopick]'); await N.waitForSelector('.pwc');
  await N.click('.pwc[data-v=x2]'); await N.waitForSelector('.pwc.on[data-v=x2]'); await N.waitForSelector('.pwm.ok'); ok((await N.locator('.pwm').innerText()).includes('المضاعفة'), 'phone confirms the double is armed');
  await press(N); await until(() => window.__host.state().ph === 'ans'); ok((await tv('#ban .msg'))[0].includes('مضاعفة'), 'TV shows the holder plays for double');
  s = await hs(); await pickOpt(N, rightOf(s)); await T.waitPh(host, 'reveal'); s = await hs();
  ok(by(s, 'نور').s === 200 && by(s, 'نور').pu.x2 === 0, 'double pays 200 on an easy question and is spent');
  s = await nextQ();
  // a phone that was tampered with asks for the two powers that are no longer in the game
  const kH = await keyOf(H), led0 = s.led.length;
  await T.raw(tc13, { t: 'u', key: kH, m: 'forge-st', k: 'st', r: 'forge-st', a: by(s, 'نور').id }); await T.raw(tc13, { t: 'u', key: kH, m: 'forge-sc', k: 'sc', r: 'forge-sc' }); await T.sleep(300);
  s = await hs(); ok(by(s, 'نور').s === 200 && by(s, 'هادي').s === 0 && s.led.length === led0 && by(s, 'هادي').pu.st === 0 && by(s, 'هادي').pu.sc === 0, 'forged requests for steal and for second chance are refused: no points move');
  await R.click('.pwc[data-v=im]'); await R.waitForSelector('.pwc.on[data-v=im]');
  await N.click('.pwc[data-v=fz]'); await N.waitForSelector('.tgt');
  ok((await N.locator('.tgt').count()) === 2 && (await N.locator('#pw .pwc').count()) === 0, 'the target list shows the other two players and nothing else to tap');
  ok(await N.evaluate(() => /hot/.test(document.getElementById('bd').className) === (window.__player.state().ph === 'open')), 'the list says when the question is open, without rebuilding the buttons');
  await N.click('.tgt:has-text("ريم")'); await until(() => window.__host.state().players[0].pu.fz === 0);
  s = await hs(); ok(!by(s, 'ريم').imOn && s.fzq.length === 0, 'immunity blocks the freeze and both are spent'); await N.waitForSelector('.pwm.ok'); ok((await N.locator('.pwm').innerText()).includes('صدّت'), 'the attacker is told it was blocked');
  await R.waitForFunction(() => /حصانتك صدّت تجميد نور/.test(document.getElementById('pw').innerText)); ok(true, 'the protected player is told her immunity worked');
  s = await nextQ(); await R.click('.pwc[data-v=fz]'); await R.waitForSelector('.tgt'); await R.click('.tgt:has-text("نور")'); await until(() => window.__host.state().fzq.length === 1);
  ok((await tv('#toast .tb')).join(' ').includes('تجميد'), 'TV announces the freeze without covering the question');
  await N.waitForFunction(() => /تجميد قادم/.test(document.getElementById('hd').innerText) && /تجميد من ريم/.test(document.getElementById('pw').innerText)); ok(true, 'the target is warned on the phone, with the name of who did it');
  ok(/^تجميد قادم · المركز/.test(await N.evaluate(() => document.querySelector('#hd small').textContent)), 'in the phone header the warning stands before the rank');
  s = await hs(); if (s.ph === 'open') { await H.waitForSelector('.buzz.on'); await takeAndAnswer(H, true); }
  s = await nextQ(); ok(by(s, 'نور').fz === 1, 'the target is frozen on the next question');
  await N.waitForFunction(() => /مجمَّد/.test(document.getElementById('bd').innerText)); ok((await N.locator('.buzz.on').count()) === 0, 'a frozen phone has no live button');
  ok((await tv('.row .tg.ice')).length === 1, 'TV marks the frozen player');
  const kN = await keyOf(N); await T.raw(tc13, { t: 'b', key: kN, m: 'fz-forge', k: s.qi, a: 0 }); await T.sleep(250); ok((await hs()).who === null, 'forged buzz from the frozen player refused');
  await R.waitForSelector('.buzz.on'); let v13 = [100, 200, 300][s.qs[s.qi].lv]; s = await takeAndAnswer(R, false); ok(s.ph === 'open' && s.att === 1, 'another player is wrong and the question reopens');
  ok(by(s, 'ريم').s === -v13, 'wrong at zero: she is below zero now (' + by(s, 'ريم').s + ')');
  await R.waitForSelector('h1.bad'); ok(/انتظر السؤال التالي/.test(await text(R)) && !/فرصة ثانية/.test(await text(R)) && (await R.locator('.buzz').count()) === 0, 'her phone offers no second chance: she waits for the next question');
  await R.waitForFunction(() => /\d/.test(document.querySelector('#hd .sc').textContent) && !/^0$/.test(document.querySelector('#hd .sc').textContent)); ok(plain(await R.evaluate(() => document.querySelector('#hd .sc').textContent)) === NEG(v13), 'and shows her score below zero');
  await H.waitForSelector('.buzz.on'); s = await takeAndAnswer(H, true); ok(s.end === 'ok' && by(s, 'ريم').ok === 0, 'the third player takes the question');
  s = await nextQ(); ok(by(s, 'نور').fz === 0, 'freeze lasted one question');
  // the double armed on a wrong answer, by a player already below zero: the plain value is lost, not twice it
  const sR = by(s, 'ريم').s; v13 = [100, 200, 300][s.qs[s.qi].lv];
  await R.click('.pwc[data-v=x2]'); await R.waitForSelector('.pwc.on[data-v=x2]'); await R.waitForSelector('.buzz.on'); s = await takeAndAnswer(R, false);
  ok(by(s, 'ريم').s === sR - v13 && by(s, 'ريم').pu.x2 === 0, 'the double armed on a wrong answer costs the plain value, further below zero: ' + sR + ' -> ' + by(s, 'ريم').s);
  await H.waitForSelector('.buzz.on'); s = await takeAndAnswer(H, true); ok(s.end === 'ok', 'and the question goes to another player');
  await N.reload(); await N.waitForSelector('.pwc'); await T.sleep(600); ok(!/تجميد من ريم|صدّت/.test(await N.locator('#pw').innerText()), 'after a phone reload old notices are not replayed');
  s = await hs(); const sum3 = {}; s.led.forEach(e => { sum3[e.id] = (sum3[e.id] || 0) + e.d; }); ok(s.players.every(p => (sum3[p.id] || 0) === p.s) && !s.led.some(e => e.why === 'steal'), 'ledger still equals every score, and it holds no steal');
  await N.click('[data-act=pause]'); await until(() => window.__host.state().paused === 1); await N.click('[data-act=end]'); await T.waitPh(host, 'end');
  await N.click('[data-act=lobby]'); await T.waitPh(host, 'lobby'); await N.click('[data-act=putoggle]'); await until(() => window.__host.state().puOn === 0);
  ok(!/قدرات/.test((await tv('.rules'))[0]), 'powers switched off: the TV no longer mentions them');
  await N.click('[data-act=start]'); await T.waitPh(host, 'open'); await N.waitForSelector('.buzz.on');
  ok((await N.locator('.pwc[data-act="pw"], .pwc.hlp').count()) === 0 && (await N.locator('.pwc.xl').count()) === 1 && (await hs()).players.every(p => p.pu.x2 === 0 && p.pu.fz === 0 && p.pu.im === 0), 'organiser switched powers off: no power buttons and no powers; the row holds «اشرح لاحقاً» alone (since preview.10)');

  for (const p of [N, H, R]) await p.context().close(); await host.context().close();

  log('14. target list: stable order, empty room');
  host = await T.host(); rm = (await hs()).room;
  const X = await T.player(rm, 'أمل'), Y = await T.player(rm, 'باسل'), Z = await T.player(rm, 'جنى');
  await until(() => window.__host.state().players.length === 3);
  await X.click('[data-act=start]'); await T.waitPh(host, 'open'); await Y.waitForSelector('.buzz.on');
  await takeAndAnswer(Y, true); s = await nextQ(); ok(by(s, 'باسل').s === 100, 'one player leads');
  await Z.waitForSelector('.buzz.on'); await Z.click('.pwc[data-v=fz]'); await Z.waitForSelector('.tgt');
  const names = () => Z.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.tgt'), e => e.innerText.replace(/\s+/g, ' ').trim()));
  let nm = await names(); ok(/باسل/.test(nm[0]) && /أمل/.test(nm[1]), 'leaders first when the list opens: ' + nm.join(' | '));
  await X.click('.pwc[data-v=x2]'); await X.waitForSelector('.pwc.on[data-v=x2]'); await takeAndAnswer(X, true);
  await until(() => window.__host.state().players[0].s === 200); await Z.waitForFunction(() => /200/.test(document.getElementById('bd').innerText));
  nm = await names(); ok(/باسل/.test(nm[0]) && /أمل/.test(nm[1]) && /200/.test(nm[1]), 'scores update in place but rows do not move under the finger: ' + nm.join(' | '));
  await Z.click('.tgt:has-text("أمل")'); await until(() => window.__host.state().fzq.length === 1); ok((await hs()).fzq[0].t === by(await hs(), 'أمل').id, 'the tap reached the player that was aimed at');
  for (const p of [X, Y, Z]) await p.context().close(); await host.context().close();
  host = await T.host(); rm = (await hs()).room;
  const Solo = await T.player(rm, 'وحيد'); await until(() => window.__host.state().players.length === 1);
  await Solo.click('[data-act=start]'); await T.waitPh(host, 'open'); await Solo.waitForSelector('.buzz.on');
  await Solo.click('.pwc[data-v=fz]'); await Solo.waitForSelector('[data-act=nopick]');
  ok(/لا يوجد لاعب آخر/.test(await text(Solo)) && (await Solo.locator('.tgt').count()) === 0, 'alone in the room: the list says so instead of showing nothing');
  await Solo.click('[data-act=nopick]'); await Solo.waitForSelector('.pwc'); ok((await hs()).players[0].pu.fz === 1, 'and the power is not spent');

  log('15. several players from one browser (?u=)');
  for (const p of [Solo]) await p.context().close(); await host.context().close();
  host = await T.host(); rm = (await hs()).room;
  const U1 = await T.player(rm, 'أول'); const ctxU = U1.context();
  const U2 = await ctxU.newPage(); await U2.goto(T.BASE + T.q + '&r=' + rm + '&u=2'); await U2.fill('#nm', 'ثانٍ'); await U2.click('#jf button');
  const U3 = await ctxU.newPage(); await U3.goto(T.BASE + T.q + '&r=' + rm + '&u=3'); await U3.fill('#nm', 'ثالث'); await U3.click('#jf button');
  await until(() => window.__host.state().players.length === 3); s = await hs();
  ok(new Set(s.players.map(p => p.id)).size === 3 && s.players.map(p => p.n).join('|') === 'أول|ثانٍ|ثالث', 'three tabs of one browser are three separate players');
  await U2.reload(); await U2.waitForFunction(() => window.__player && window.__player.state() && window.__player.state().ps.length === 3); s = await hs();
  ok(s.players.length === 3 && (await U2.evaluate(() => window.__player.id)) === by(s, 'ثانٍ').id && new Set(s.players.map(p => p.id)).size === 3, 'each tab keeps its own player after a reload');
  ok((await U1.evaluate(() => JSON.parse(localStorage.getItem('mq2.key')))) !== (await U2.evaluate(() => JSON.parse(localStorage.getItem('mq2.2.key')))), 'with separate secret keys');

  log('16. older phones: no pointer events, storage that refuses to save');
  for (const p of [U1, U2, U3]) await p.close(); await ctxU.close(); await host.context().close();
  host = await T.host(); rm = (await hs()).room;
  const mk = async (name, init) => { const ctx = await T.browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const pg = await ctx.newPage(); pg.on('pageerror', e => T.errors.push('old ' + name + ': ' + e.message)); await pg.addInitScript(init); await pg.goto(T.BASE + T.q + '&r=' + rm); await pg.fill('#nm', name); await pg.tap('#jf button'); return pg; };
  const Old = await mk('قديم', () => { try { delete window.PointerEvent; } catch (e) {} window.PointerEvent = undefined; });       // like iOS 12 and older
  const NoSt = await mk('خاص', () => { const boom = () => { throw new Error('QuotaExceededError'); }; try { Storage.prototype.setItem = boom; Storage.prototype.getItem = boom; } catch (e) {} });      // like private browsing that blocks storage
  await until(() => window.__host.state().players.length === 2); s = await hs();
  ok(s.players.map(p => p.n).join('|') === 'قديم|خاص', 'both join: ' + s.players.map(p => p.n).join(' | '));
  ok((await Old.evaluate(() => typeof window.PointerEvent)) === 'undefined', 'the first phone really has no pointer events');
  await Old.tap('[data-act=start]'); await T.waitPh(host, 'open'); await Old.waitForSelector('.buzz.on'); await NoSt.waitForSelector('.buzz.on');
  await Old.tap('.buzz'); await until(() => window.__host.state().ph === 'ans'); s = await hs(); ok(s.who === s.players[0].id, 'a touch on the buzzer works without pointer events');
  await Old.waitForSelector('.popt'); await Old.tap('.popt[data-v="' + rightOf(s) + '"]'); await T.waitPh(host, 'reveal'); ok((await hs()).players[0].s === 100, 'and the answer counts');
  s = await nextQ(); await NoSt.waitForSelector('.buzz.on'); await NoSt.tap('.buzz'); await until(() => window.__host.state().ph === 'ans'); s = await hs();
  ok(s.who === s.players[1].id, 'a phone whose storage refuses to save still plays'); await NoSt.waitForSelector('.popt'); await NoSt.tap('.popt[data-v="' + rightOf(s) + '"]'); await T.waitPh(host, 'reveal'); ok((await hs()).players[1].s === 100, 'and scores');
  await NoSt.tap('.pwc[data-v=im]'); await NoSt.waitForSelector('.pwc.on[data-v=im]'); ok(true, 'powers work on it too');

  log('17. a phone opens the link without a code and types the room code, while a game is running');
  const ctxC = await T.browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const Ch = await ctxC.newPage(); Ch.on('pageerror', e => T.errors.push('code page: ' + e.message));
  await Ch.goto(T.BASE + T.q); await Ch.waitForSelector('#rc');
  ok((await Ch.$('.qrbox')) === null, 'a small touch screen gets the room-code page, not a TV page');
  await Ch.fill('#rc', 'ab'); await Ch.tap('#cf button');
  ok(await Ch.evaluate(() => document.getElementById('rc').className === 'err'), 'a code that is too short is refused on the spot');
  await Ch.fill('#rc', rm.toLowerCase()); await Promise.all([Ch.waitForNavigation(), Ch.tap('#cf button')]);
  ok(new RegExp('[?&]r=' + rm + '(&|$)').test(Ch.url()), 'the code typed in small letters opens the room');
  await Ch.fill('#nm', 'متأخر'); await Ch.tap('#jf button');
  await until(() => window.__host.state().players.length === 3); s = await hs();
  ok(s.players[2].n === 'متأخر', 'and the player joins the running game');
  s = await nextQ(); await Ch.waitForSelector('.buzz.on'); await Ch.tap('.buzz'); await until(() => window.__host.state().ph === 'ans'); s = await hs();
  ok(s.who === s.players[2].id, 'and can buzz on the next question');

  const errs = T.errors.filter(e => !/WebSocket connection to/.test(e));      // refused connections are expected while a relay is deliberately down
  ok(errs.length === 0, 'no page errors: ' + errs.slice(0, 3).join(' ; '));
  await T.stop();
  log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log(pass + ' passed, ' + fail + ' failed (aborted)'); process.exit(1); });
