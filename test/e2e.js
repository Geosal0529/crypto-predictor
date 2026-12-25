// End-to-end acceptance test: the real page in real browser contexts (one TV, up to 21 phones) over two local relays.
// Run: node build.js && node test/e2e.js
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : -1; };
(async () => {
  const FAST = 3;
  const T = await setup({ fast: FAST });
  let host = await T.host();
  const hs = () => T.st(host);
  const until = (fn, arg, timeout = 40000) => host.waitForFunction(fn, arg, { timeout, polling: 20 });
  const waitOpen = (qi, att = 0) => until(([qi, att]) => { const g = window.__host.state(); return g.ph === 'open' && g.qi === qi && g.att === att; }, [qi, att]);
  const nextQ = async () => { const s = await hs(); await until(n => { const g = window.__host.state(); return g.ph === 'end' || (g.qi > n && g.ph === 'open'); }, s.qi, 90000); return hs(); };
  const press = p => p.evaluate(() => { const x = document.querySelector('.buzz'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
  const pickOpt = async (p, i) => { await p.waitForSelector('.popt', { timeout: 6000 }); await p.click('.popt[data-v="' + i + '"]'); };
  const text = p => p.evaluate(() => document.getElementById('bd').innerText);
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
  await until(() => window.__host.state().ph === 'show' || window.__host.state().ph === 'open');
  let opts = await tv('.opts .opt span');
  ok(opts.length === 4 && opts.every(t => t.length > 0), 'four options visible before anyone buzzes: ' + opts.join(' / '));
  await waitOpen(0); await B.waitForSelector('.buzz.on');
  ok((await A.locator('.popt').count()) === 0, 'phones show the button, not the options, before a buzz');

  log('3. first buzz gets the right to answer');
  await press(B); await until(() => window.__host.state().ph === 'ans'); s = await hs();
  ok(s.who === by(s, 'سامي').id, 'the buzzer holds the question'); await B.waitForSelector('.popt');
  ok((await B.locator('.popt').count()) === 4 && (await text(B)).includes('الكبسة لك'), 'only the holder sees the options on the phone');
  ok(/الجواب الآن عند سامي/.test(await text(A)), 'others are told who holds it');
  ok((await tv('#ban .msg'))[0].includes('الجواب عند سامي'), 'TV names the holder');
  await pickOpt(B, rightOf(s)); await T.waitPh(host, 'reveal'); s = await hs();
  ok(by(s, 'سامي').s === 100, 'easy question pays 100'); ok((await tv('.opt.ok span'))[0] === s.qs[0].o[s.qs[0].ok], 'TV marks the right option');
  ok((await tv('#ban .msg'))[0].includes('صح'), 'TV banner says correct'); await B.waitForSelector('.delta.ok'); ok((await text(B)).includes('+100'), 'phone shows +100');

  log('4. a wrong answer keeps the same question open');
  s = await nextQ(); let qi = s.qi; await A.waitForSelector('.buzz.on');
  s = await takeAndAnswer(A, false);
  ok(s.ph === 'open' && s.att === 1 && s.qi === qi, 'same question reopened'); ok(by(s, 'ليلى').s === 0, 'score does not go below zero');
  await host.waitForSelector('.opt.x'); ok((await tv('.opt.x')).length === 1 && (await tv('.opt.ok')).length === 0, 'wrong option struck, answer not revealed');
  ok((await tv('#ban .msg'))[0].includes('مفتوح للبقية'), 'TV says the question is still open');
  await A.waitForSelector('h1.bad'); ok((await A.locator('.buzz').count()) === 0, 'the player who was wrong has no button');
  await T.raw(topicC, { t: 'b', key: kA, m: 'forge1', k: qi, a: 1 }); await T.sleep(250); ok((await hs()).who === null, 'forced second buzz from the same player refused');
  await B.waitForSelector('.buzz.on'); ok((await text(B)).includes('ما زال مفتوحاً'), 'others are invited again');
  s = await takeAndAnswer(B, true); ok(by(s, 'سامي').s === 200 && s.end === 'ok', 'second player answers and scores');
  ok(by(s, 'ليلى').fs === 1, 'wrong first buzz counted as warning 1');

  log('5. three wrong tries reveal the answer');
  s = await nextQ(); qi = s.qi;
  for (const p of [A, B, C]) { await p.waitForSelector('.buzz.on'); s = await takeAndAnswer(p, false); }
  ok(s.ph === 'reveal' && s.end === 'bad' && s.qi === qi, 'revealed after three tries'); ok((await tv('#ban .msg'))[0].includes('ما حدا عرفها'), 'TV shows the right answer');
  ok(by(s, 'سامي').s === 150, 'wrong answer costs 50'); ok(by(s, 'ليلى').fs === 2, 'warning 2');

  log('6. random-buzz penalty');
  s = await nextQ(); await A.waitForSelector('.buzz.on'); ok((await text(A)).includes('إنذارات'), 'phone shows the warnings');
  s = await takeAndAnswer(A, false); ok(by(s, 'ليلى').pen === 3 && by(s, 'ليلى').fs === 0, 'third wrong first buzz in a row = 3-question ban');
  for (const p of [B, C, Dp]) { await p.waitForSelector('.buzz.on'); s = await takeAndAnswer(p, false); if (s.ph === 'reveal') break; }
  await A.waitForFunction(() => /محروم من الكبسة الأولى 3/.test(document.getElementById('bd').innerText), null, { timeout: 5000 }).then(() => ok(true, 'phone explains the ban'), () => ok(false, 'phone explains the ban'));
  s = await nextQ(); qi = s.qi; ok(by(s, 'ليلى').bq === 1 && by(s, 'ليلى').pen === 2, 'ban starts on the next question');
  ok(s.qs[qi].lv === 1, 'second level reached');
  await A.waitForFunction(() => /محروم/.test(document.getElementById('bd').innerText)); ok((await A.locator('.buzz.on').count()) === 0, 'banned phone has no live button');
  ok((await tv('.row .tg')).some(t => t.includes('محروم')), 'TV marks the banned player');
  await T.raw(topicC, { t: 'b', key: kA, m: 'forge2', k: qi, a: 0 }); await T.sleep(250); ok((await hs()).who === null, 'forged first buzz from the banned player refused');
  s = await takeAndAnswer(B, false); ok(s.ph === 'open' && s.att === 1, 'someone else is wrong');
  await A.waitForSelector('.buzz.on'); ok(true, 'banned player may buzz once another player is wrong');
  s = await takeAndAnswer(A, true); ok(by(s, 'ليلى').s === 200, 'and scores the medium question: ' + by(s, 'ليلى').s);

  log('7. timeouts');
  s = await nextQ(); qi = s.qi; await until(q => window.__host.state().ph === 'reveal' && window.__host.state().qi === q, qi); s = await hs(); ok(s.end === 'time', 'nobody buzzes = time out and reveal');
  s = await nextQ(); qi = s.qi; const before = by(s, 'سامي').s; await press(B); await until(() => window.__host.state().ph === 'ans');
  await until(q => { const g = window.__host.state(); return g.att === 1 || g.ph === 'reveal'; }, qi); s = await hs();
  ok(by(s, 'سامي').s === before - 50 && s.x.length === 0, 'holder who does not answer loses 50 and the question reopens');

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
  await B.reload(); await B.waitForFunction(() => window.__player && window.__player.state() && window.__player.state().ps.length === 4, null, { timeout: 15000 });
  s = await hs(); ok(s.players.length === 4 && by(s, 'سامي').s === scoreB, 'phone reload keeps identity and score');
  s = await nextQ(); await T.restartBroker(1200); await until(() => window.__host.relays() === 2, null, 30000);
  await B.waitForFunction(() => !document.getElementById('pnet').className.includes('on'), null, { timeout: 30000 });
  s = await nextQ(); await B.waitForSelector('.buzz.on', { timeout: 20000 }); s = await takeAndAnswer(B, true); ok(s.end === 'ok', 'play continues after a full relay outage');

  log('10. end of game and a second game');
  for (let g = 0; g < 40; g++) { s = await hs(); if (s.ph === 'end') break; if (s.ph === 'open') { try { await B.waitForSelector('.buzz.on', { timeout: 3000 }); await takeAndAnswer(B, true); } catch (e) { } } else await T.sleep(150); }
  await T.waitPh(host, 'end', 120000); s = await hs();
  const sum = {}; s.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; });
  ok(s.players.every(p => (sum[p.id] || 0) === p.s && p.s >= 0), 'every score equals its ledger, none negative');
  ok(new Set(s.led.map(e => e.k)).size === s.led.length, 'no ledger entry twice (two relays deliver every message twice)');
  ok((await tv('.winner')).length >= 1 && (await tv('.brow')).length === 4, 'final screen with winner and standings');
  await A.waitForSelector('.rli'); ok((await A.locator('.rli').count()) === 4, 'phone shows the full ranking');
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
  await P[0].click('[data-act=len][data-v=s]'); await P[0].click('[data-act=start]'); await T.waitPh(host, 'open'); await Promise.all(P.map(p => p.waitForSelector('.buzz.on')));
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
  ok(s.players.every(p => (sum2[p.id] || 0) === p.s && p.s >= 0), '20 players: scores equal ledger');
  const fin = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(); const r = Array.prototype.map.call(document.querySelectorAll('.brow'), b => b.getBoundingClientRect()); return { n: r.length, inside: r.every(b => b.top >= st.top && b.bottom <= st.bottom && b.left >= st.left && b.right <= st.right) }; });
  ok(fin.n === 20 && fin.inside, 'final standings show all 20 players inside the screen');
  await host.screenshot({ path: __dirname + '/shots/v2-final20.png' });
  await P[5].waitForSelector('.rli'); ok((await P[5].locator('.rli').count()) === 20, 'each phone lists all 20 ranks');
  const bytes = await host.evaluate(() => JSON.stringify(window.__host.engine.view(Date.now())).length);
  log('   buzz round trip over local relays (press -> phone sees it holds the question), ' + lat.length + ' samples: mean ' + (lat.reduce((a, b) => a + b, 0) / lat.length).toFixed(0) + ' ms, p95 ' + pct(lat, 0.95).toFixed(0) + ' ms, p99 ' + pct(lat, 0.99).toFixed(0) + ' ms, max ' + Math.max.apply(null, lat).toFixed(0) + ' ms; state message ' + bytes + ' bytes');
  ok(lat.length >= 8 && pct(lat, 0.95) < 400, 'buzz round trip p95 under 400 ms on local relays');

  const errs = T.errors.filter(e => !/WebSocket connection to/.test(e));      // refused connections are expected while a relay is deliberately down
  ok(errs.length === 0, 'no page errors: ' + errs.slice(0, 3).join(' ; '));
  await T.stop();
  log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log(pass + ' passed, ' + fail + ' failed (aborted)'); process.exit(1); });
