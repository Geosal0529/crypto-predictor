// Full game played by scripted phones against the real page, with assertions on every rule.
const { setup } = require('./lib');
const fs = require('fs'), vm = require('vm'), path = require('path');
global.window = global;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/mq.js'), 'utf8'));
let pass = 0, fail = 0;
const check = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
(async () => {
  const FAST = 4;
  const T = await setup({ fast: FAST });
  let host = await T.host();
  const st = () => T.st(host);
  const sc = (s, n) => (s.players.find(p => p.n === n) || {}).s;
  const pl = (s, n) => s.players.find(p => p.n === n);
  const buzz = p => p.click('.buzz.on', { timeout: 8000 });
  const ans = (p, i) => p.click(`[data-act=ans][data-v="${i}"]`, { timeout: 8000 });
  const text = p => p.evaluate(() => document.getElementById('bd').innerText);
  const room = (await st()).room;

  log('1. lobby');
  check(/^[A-HJ-NP-Z2-9]{5}$/.test(room), 'room code format ' + room);
  check((await host.evaluate(() => window.__host.relays())) === 2, 'TV connected to both relays');
  const A = await T.player(room, 'ليلى'), B = await T.player(room, 'سامي'), C = await T.player(room, '  <b>جورج</b>  ');
  await T.sleep(700);
  let s = await st();
  check(s.players.length === 3, '3 players joined');
  check(s.players[2].n === 'bجورج/b', 'name is sanitised: ' + s.players[2].n);
  check(s.ld === s.players[0].id, 'first player is the leader');
  check(new Set(s.players.map(p => p.c)).size === 3, 'distinct colours');
  check((await host.evaluate(() => document.querySelector('.qrbox svg path').getAttribute('d').length)) > 500, 'QR drawn');
  check((await host.evaluate(() => document.querySelector('.chips').innerHTML)).includes('&lt;') === false, 'no raw markup from names');
  await B.evaluate(() => 0);
  check(!(await B.$('[data-act=start]')), 'non-leader has no start button');
  await A.click('[data-act=len][data-v=s]'); await T.sleep(300);
  check((await st()).len === 's', 'leader sets short game');
  // a non-leader trying to send a control message is ignored
  const rogue = new MQ({ url: T.BROKER, subs: [] }); await T.sleep(400);
  rogue.pub('ma26/' + room + '/c', JSON.stringify({ t: 'c', cmd: 'start', id: s.players[1].id })); await T.sleep(400);
  check((await st()).ph === 'lobby', 'control from non-leader ignored');
  await A.click('[data-act=start]');
  await T.waitPh(host, 'level');
  s = await st();
  check(s.qs.length === 12 && s.qs.filter(q => q.lv === 0).length === 4 && s.qs.filter(q => q.lv === 2).length === 4, 'short game = 4+4+4');
  check(s.qs.filter(q => q.kind).length === 2, '2 generated puzzles in hard level');
  check(s.qs.every((q, i) => i === 0 || q.lv >= s.qs[i - 1].lv), 'difficulty never decreases');
  const firstGame = s.qs.map(q => q.q);

  log('2. Q1 correct answer');
  await T.waitPh(host, 'read');
  check(await B.$('.buzz.off'), 'buzzer locked while reading');
  rogue.pub('ma26/' + room + '/c', JSON.stringify({ t: 'b', k: 0, id: s.players[1].id })); await T.sleep(200);
  check((await st()).ph === 'read', 'early buzz ignored');
  check(!(await host.evaluate(() => document.querySelector('.opts').classList.contains('ghost') === false)), 'options hidden before buzz');
  await T.waitPh(host, 'open'); await buzz(A); await T.waitPh(host, 'ans');
  s = await st(); let q = s.qs[s.qi];
  check(s.who === pl(s, 'ليلى').id, 'A is answering');
  await T.sleep(250);
  check(await B.$('.buzz.off'), 'others locked while A answers');
  check((await host.evaluate(() => [...document.querySelectorAll('.opt span')].map(e => e.textContent))).join('|') === q.o.join('|'), 'TV shows the 4 options after buzz');
  check((await A.evaluate(() => [...document.querySelectorAll('.popt span')].map(e => e.textContent))).join('|') === q.o.join('|'), 'phone shows the same options');
  await ans(A, q.ok); await T.waitPh(host, 'reveal'); s = await st();
  check(sc(s, 'ليلى') === 10 && s.end === 'ok', 'correct = +10');
  await T.sleep(250);
  check((await text(A)).includes('صح'), 'phone says correct');

  log('3. Q2 wrong then steal');
  await T.waitPh(host, 'open'); await buzz(B); await T.waitPh(host, 'ans'); s = await st(); q = s.qs[s.qi];
  const wrong = (q.ok + 1) % 4;
  await ans(B, wrong); await T.waitPh(host, 'open'); s = await st();
  check(sc(s, 'سامي') === -5 && pl(s, 'سامي').lk === 1 && s.st === 1 && s.x.join() === String(wrong), 'wrong = -5, locked, option struck');
  await T.sleep(250);
  check(!(await B.$('.buzz.on')) && (await text(B)).includes('أخطأت'), 'wrong player cannot buzz again');
  check(await host.evaluate(() => document.querySelectorAll('.opt.x').length === 1), 'TV strikes the wrong option');
  await buzz(C); await T.waitPh(host, 'ans'); await T.sleep(250);
  check(await C.evaluate(w => document.querySelector(`[data-act=ans][data-v="${w}"]`).disabled, wrong), 'struck option disabled on phone');
  await ans(C, q.ok); await T.waitPh(host, 'reveal'); s = await st();
  check(sc(s, 'bجورج/b') === 10 && sc(s, 'سامي') === -5, 'steal = full points');

  log('4. Q3 nobody buzzes');
  await T.waitPh(host, 'open'); const before = JSON.stringify((await st()).players.map(p => p.s));
  await T.waitPh(host, 'reveal'); s = await st();
  check(s.end === 'time' && JSON.stringify(s.players.map(p => p.s)) === before, 'timeout: no score change');
  check(pl(s, 'سامي').lk === 0, 'lock cleared on next question');

  log('5. Q4 buzz then silence, then no steal');
  await T.waitPh(host, 'open'); await buzz(A); await T.waitPh(host, 'ans');
  await T.waitPh(host, 'open'); s = await st();
  check(sc(s, 'ليلى') === 5 && s.st === 1 && s.x.length === 0, 'answer timeout = -5, nothing struck');
  await T.waitPh(host, 'reveal'); s = await st();
  check(s.end === 'bad', 'reveal after failed steal window');
  await T.waitPh(host, 'board'); await T.waitPh(host, 'level'); s = await st();
  check(s.qs[s.qi + 1].lv === 1, 'level 2 intro after 4 easy questions');

  log('6. Q5 two buzzes at once, second wrong ends the question');
  await T.waitPh(host, 'open'); await B.waitForSelector('.buzz.on'); await C.waitForSelector('.buzz.on');
  const press = p => p.evaluate(() => { const b = document.querySelector('.buzz.on'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return !!b; });
  const pressed = await Promise.all([press(B), press(C)]);
  check(pressed[0] && pressed[1], 'both phones pressed');
  await T.waitPh(host, 'ans'); s = await st(); q = s.qs[s.qi];
  const first = s.who === pl(s, 'سامي').id ? B : C, second = first === B ? C : B;
  check(s.players.filter(p => p.lk).length === 0, 'losing the race does not lock you');
  await ans(first, (q.ok + 1) % 4); await T.waitPh(host, 'open'); await buzz(second); await T.waitPh(host, 'ans');
  await ans(second, (q.ok + 2) % 4); await T.waitPh(host, 'reveal'); s = await st();
  check(s.end === 'bad' && s.ev.length === 2 && s.ev.every(e => e.d === -10), 'two wrong answers: -10 each, question over');
  check(await host.evaluate(() => document.querySelectorAll('.opt.x').length === 2 && document.querySelectorAll('.opt.ok').length === 1), 'TV shows 2 struck + correct');

  log('7. Q6 pause, resume, skip');
  await T.waitPh(host, 'open'); await A.click('[data-act=pause]'); await T.sleep(400); s = await st();
  check(s.paused === 1, 'paused'); const left = s.left;
  await T.sleep(1200); s = await st();
  check(s.ph === 'open' && s.left === left, 'timer frozen while paused');
  check(await host.evaluate(() => document.getElementById('pz').className.includes('on')), 'TV shows pause');
  check((await text(B)).includes('إيقاف مؤقت'), 'phone shows pause');
  rogue.pub('ma26/' + room + '/c', JSON.stringify({ t: 'b', k: s.qi, id: s.players[1].id })); await T.sleep(300);
  check((await st()).ph === 'open', 'no buzz while paused');
  await A.click('[data-act=resume]'); await T.sleep(300); check((await st()).paused === 0, 'resumed');
  const qiBefore = (await st()).qi;
  await A.click('[data-act=skip]'); await T.waitPh(host, 'reveal'); s = await st();
  check(s.end === 'skip', 'leader skipped the question');
  await T.sleep(500); s = await st();
  check(s.ph === 'reveal' && s.qi === qiBefore, 'one skip press = one skip, although it arrives through two relays');
  log('7b. one relay dies: nobody notices');
  await T.killSecond(); await T.sleep(600);
  check((await host.evaluate(() => window.__host.relays())) === 1, 'TV on one relay');
  check(await host.evaluate(() => !document.getElementById('net').className.includes('on')), 'no disconnect banner on TV');
  check(await B.evaluate(() => !document.getElementById('pnet').className.includes('on')), 'no disconnect banner on phone');

  log('8. Q7 TV page reload mid-question');
  await T.waitPh(host, 'open'); await buzz(C); await T.waitPh(host, 'ans');
  const snap = await st();
  await host.reload(); await host.waitForFunction(() => window.__host && window.__host.state().room);
  s = await st();
  check(s.room === room && s.qi === snap.qi && s.ph === 'read', 'TV resumes same room and question');
  check(JSON.stringify(s.players.map(p => [p.n, p.s])) === JSON.stringify(snap.players.map(p => [p.n, p.s])), 'scores kept after reload');
  check(s.qs.map(x => x.q).join() === snap.qs.map(x => x.q).join(), 'same questions after reload');
  await T.waitPh(host, 'open'); await buzz(C); await T.waitPh(host, 'ans'); s = await st(); q = s.qs[s.qi];
  await ans(C, q.ok); await T.waitPh(host, 'reveal');
  check(sc(await st(), 'bجورج/b') === sc(snap, 'bجورج/b') + 20, 'game continues after reload');

  await T.startSecond();
  log('9. Q8 phone reload keeps identity, late joiner, full room');
  await B.reload(); await T.sleep(900); s = await st();
  check(s.players.filter(p => p.n === 'سامي').length === 1 && s.players.length === 3, 'phone reload: same player, no duplicate');
  // a phone that reloads right after joining must not have its first messages mistaken for repeats
  const Q = await T.player(room, 'سريع'); await T.sleep(500); await Q.reload(); await T.sleep(1200); s = await st();
  const qp = s.players.find(p => p.n === 'سريع');
  check(qp && Date.now() - qp.seen < 1500, 'messages after a quick reload are accepted');
  await host.evaluate(id => { const G = window.__host.state(); G.players = G.players.filter(p => p.id !== id); }, qp.id); await Q.close(); await T.sleep(300);
  const Dp = await T.player(room, 'ريم'); await T.sleep(700); s = await st();
  check(s.players.length === 4 && sc(s, 'ريم') === 0, 'late joiner enters with 0');
  const bots = [];
  for (let i = 0; i < 6; i++) bots.push('bot' + i);
  const botMq = new MQ({ url: T.BROKER, subs: [] }); await T.sleep(400);
  const ping = setInterval(() => bots.forEach(id => botMq.pub('ma26/' + room + '/c', JSON.stringify({ t: 'p', id }))), 2500);
  bots.forEach((id, i) => botMq.pub('ma26/' + room + '/c', JSON.stringify({ t: 'j', id, n: 'لاعب ' + (i + 5) })));
  await T.sleep(600); s = await st();
  check(s.players.length === 10, '10 players');
  const E = await T.player(room, 'زائد'); await T.sleep(900); s = await st();
  check(s.players.length === 10 && (await text(E)).includes('ممتلئة'), '11th player is told the game is full');
  await T.waitPh(host, ['open', 'read']); await T.sleep(300);
  await host.screenshot({ path: 'test/shots/ten-players.png' });
  check(await host.evaluate(() => { const r = document.querySelectorAll('.side .row'); const b = r[r.length - 1].getBoundingClientRect(), p = document.getElementById('side').getBoundingClientRect(); return r.length === 10 && b.bottom <= p.bottom; }), '10 rows fit in the scoreboard');

  log('10. broker outage mid-game');
  await T.waitPh(host, 'open'); await T.restartBroker(1200); await T.sleep(3500);
  check(await host.evaluate(() => !document.getElementById('net').className.includes('on')), 'TV reconnected');
  check(await Dp.evaluate(() => !document.getElementById('pnet').className.includes('on')), 'phone reconnected');
  await T.waitPh(host, 'open', 60000); await buzz(Dp); await T.waitPh(host, 'ans'); s = await st(); q = s.qs[s.qi];
  await ans(Dp, q.ok); await T.waitPh(host, 'reveal'); s = await st();
  check(sc(s, 'ريم') === [10, 20, 30][q.lv], 'play continues after outage');

  log('11. play to the end');
  let guard = 0;
  for (;;) {
    s = await st(); if (s.ph === 'final' || ++guard > 40) break;
    await T.waitPh(host, ['open', 'final'], 90000); s = await st(); if (s.ph === 'final') break;
    q = s.qs[s.qi];
    if (q.lv === 2) check(s.qs[s.qi].openMs >= 14000, 'hard question timing');
    const p = [A, B, C, Dp][s.qi % 4];
    try { await buzz(p); await T.waitPh(host, 'ans'); await ans(p, q.ok); } catch (e) { }
    await T.waitPh(host, ['reveal', 'final'], 90000);
    await T.waitPh(host, ['read', 'board', 'level', 'final'], 90000);
  }
  s = await st();
  check(s.ph === 'final', 'game reached the final screen');
  await T.sleep(500);
  await host.screenshot({ path: 'test/shots/final-10.png' });
  const top = [...s.players].sort((a, b) => b.s - a.s)[0];
  check((await host.evaluate(() => document.querySelector('.winner').textContent)) === top.n, 'winner shown: ' + top.n);
  check((await text(A)).includes('لعبة جديدة'), 'leader can start a new game');

  log('12. new game');
  await A.click('[data-act=start]'); await T.waitPh(host, 'level'); s = await st();
  check(s.players.every(p => p.s === 0) && s.qi === -1, 'scores reset');
  const overlap = s.qs.filter(x => !x.kind && firstGame.includes(x.q)).length;
  check(overlap === 0, 'no repeated bank question in the next game (' + overlap + ')');

  clearInterval(ping); rogue.close(); botMq.close();
  const real = T.errors.filter(e => !/WebSocket connection to .* failed/.test(e));   // refused sockets are expected during the deliberate outage
  check(real.length === 0, 'no page errors: ' + JSON.stringify(real));
  await T.stop();
  log(`\n${pass} checks passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
