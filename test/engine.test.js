// Deterministic unit tests for the game engine (pure state machine). Run: node test/engine.test.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(process.env.ENGINE_SRC || path.join(__dirname, '../src/engine.js'), 'utf8');
const { makeEngine, RULES, LENS, pubId, cleanName } = new Function(src + '\nreturn { makeEngine: makeEngine, RULES: RULES, LENS: LENS, pubId: pubId, cleanName: cleanName };')();

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
const eq = (a, b, name) => ok(a === b, name + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function world(opts = {}) {
  const released = [];
  let n = 0;
  const build = len => {
    const L = LENS[len], qs = [];
    [['e', 0], ['m', 1], ['h', 2]].forEach(([k, lv]) => { for (let i = 0; i < L[k]; i++) { n++; qs.push({ id: 'q' + n, lv, c: 'cat', q: 'Q' + n, o: ['a', 'b', 'c', 'd'], ok: n % 4 }); } });
    if (opts.pre) { qs[1].pre = 'memorise'; qs[1].readMs = 5000; qs[1].hide = 1; }
    return qs;
  };
  const rules = Object.assign({}, RULES, { goldN: 0, x2N: 0 }, opts.rules || {});
  const E = makeEngine({ room: 'ABCDE', rules, build, release: qs => released.push(...qs.map(q => q.id)), state: opts.state });
  const w = { E, R: rules, released, t: opts.t0 || 1000000 };
  w.G = () => E.state();
  w.adv = ms => { const end = w.t + ms; while (w.t < end) { w.t = Math.min(end, w.t + 50); E.tick(w.t); } };
  w.to = (ph, max = 200000) => { const end = w.t + max; while (E.state().ph !== ph && w.t < end) { w.t += 50; E.tick(w.t); } return E.state().ph === ph; };
  w.join = k => { for (let i = 0; i < k; i++) E.join(w.t, 'p' + i, 'لاعب ' + i); };
  w.ping = () => E.state().players.forEach(p => E.seen(w.t, p.id));
  // keep everyone online while time passes
  w.adv = ms => { const end = w.t + ms; while (w.t < end) { w.t = Math.min(end, w.t + 50); if (!opts.noPing && w.t % 2000 < 50) w.ping(); E.tick(w.t); } };
  w.to = (ph, max = 200000) => { const end = w.t + max; while (E.state().ph !== ph && w.t < end) { w.t += 50; if (!opts.noPing && w.t % 2000 < 50) w.ping(); E.tick(w.t); } return E.state().ph === ph; };
  w.q = () => E.curQ();
  w.right = () => E.curQ().ok;
  w.wrong = () => { const q = E.curQ(), G = E.state(); for (let i = 0; i < 4; i++) if (i !== q.ok && G.x.indexOf(i) < 0) return i; };
  w.p = id => E.find(id);
  w.start = () => { E.control(w.t, 'start'); return w.to('open'); };
  w.nextOpen = () => { const qi = E.state().qi; const end = w.t + 200000; while ((E.state().qi === qi || E.state().ph !== 'open') && E.state().ph !== 'end' && w.t < end) { w.t += 50; if (w.t % 2000 < 50) w.ping(); E.tick(w.t); } return E.state().ph === 'open'; };
  return w;
}
const ledgerOK = (w) => {
  const G = w.G(), sum = {}, keys = {};
  let dup = false;
  G.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; if (keys[e.k]) dup = true; keys[e.k] = 1; });
  return !dup && G.players.every(p => (sum[p.id] || 0) === p.s && p.s >= 0);
};

console.log('1) lobby, names, capacity');
{
  const w = world();
  eq(w.E.join(w.t, 'a', '  سامي  '), 'ok', 'join');
  eq(w.E.join(w.t, 'b', 'سامي'), 'ok', 'join same name');
  eq(w.p('a').n, 'سامي', 'name trimmed');
  eq(w.p('b').n, 'سامي 2', 'duplicate name gets a number');
  eq(w.E.join(w.t, 'c', '<b>x</b>'), 'ok', 'markup name');
  ok(w.p('c').n.indexOf('<') < 0, 'angle brackets stripped');
  eq(w.E.join(w.t, 'd', '   '), 'noname', 'empty name refused');
  for (let i = 0; i < 30; i++) w.E.join(w.t, 'x' + i, 'n' + i);
  eq(w.G().players.length, 20, 'room caps at 20 players');
  eq(w.E.join(w.t, 'late', 'late'), 'full', '21st player told full');
  eq(w.E.join(w.t, 'a', 'سمير'), 'ok', 'rename existing');
  eq(w.p('a').n, 'سمير', 'renamed');
  const cs = w.G().players.map(p => p.c); eq(new Set(cs).size, 20, '20 distinct colour+shape identities');
  w.E.tick(w.t); eq(w.G().ld, 'a', 'first player leads');
  w.E.leave(w.t, 'b'); eq(w.G().players.length, 19, 'leave in lobby removes');
  w.E.control(w.t, 'len', 's'); eq(w.G().len, 's', 'length set');
  w.E.control(w.t, 'len', 'zz'); eq(w.G().len, 's', 'bad length ignored');
}

console.log('2) basic flow and scoring');
{
  const w = world(); w.join(3); w.E.control(w.t, 'len', 's');
  eq(w.E.buzz(w.t, 'p0', 0, 0), 'late', 'buzz in lobby ignored');
  w.E.control(w.t, 'start'); eq(w.G().ph, 'level', 'level intro');
  ok(w.to('show'), 'show phase'); eq(w.E.buzz(w.t, 'p0', 0, 0), 'late', 'buzz before window opens ignored');
  const v = w.E.view(w.t); ok(v.o && v.o.length === 4 && v.q, 'options are public from the first moment'); ok(v.ok === undefined && v.ev === undefined, 'answer not in view before reveal');
  ok(w.to('open'), 'opens'); eq(w.G().att, 0, 'first window');
  eq(w.E.buzz(w.t, 'p1', 0, 0), 'ok', 'first buzz wins'); eq(w.G().who, 'p1', 'holder'); eq(w.G().ph, 'ans', 'answer phase');
  eq(w.E.buzz(w.t, 'p2', 0, 0), 'late', 'second buzz rejected');
  eq(w.E.answer(w.t, 'p2', 0, w.right()), 'late', 'non-holder cannot answer');
  eq(w.E.answer(w.t, 'p1', 5, w.right()), 'late', 'answer for another question rejected');
  eq(w.E.answer(w.t, 'p1', 0, 9), 'bad', 'out of range pick rejected');
  eq(w.E.answer(w.t, 'p1', 0, w.right()), 'ok', 'correct answer');
  eq(w.G().ph, 'reveal', 'reveal'); eq(w.p('p1').s, 100, 'easy = 100');
  eq(w.E.answer(w.t, 'p1', 0, w.right()), 'late', 'repeat answer ignored'); eq(w.p('p1').s, 100, 'no double points');
  const rv = w.E.view(w.t); ok(rv.ok === w.right() && rv.end === 'ok', 'answer shown at reveal');
  // medium and hard values
  for (let i = 0; i < LENS.s.e - 1; i++) { w.nextOpen(); }
  ok(w.nextOpen(), 'reach medium'); eq(w.q().lv, 1, 'medium level'); w.E.buzz(w.t, 'p2', w.G().qi, 0); w.E.answer(w.t, 'p2', w.G().qi, w.right()); eq(w.p('p2').s, 200, 'medium = 200');
  for (let i = 0; i < LENS.s.m - 1; i++) { w.nextOpen(); }
  ok(w.nextOpen(), 'reach hard'); eq(w.q().lv, 2, 'hard level'); w.E.buzz(w.t, 'p0', w.G().qi, 0); w.E.answer(w.t, 'p0', w.G().qi, w.right()); eq(w.p('p0').s, 300, 'hard = 300');
  ok(w.to('end', 900000), 'game ends'); ok(ledgerOK(w), 'ledger matches scores');
}

console.log('3) wrong answer keeps the question open');
{
  const w = world(); w.join(4); w.start();
  w.p('p0').s = 0; w.E.buzz(w.t, 'p0', 0, 0); const x = w.wrong();
  eq(w.E.answer(w.t, 'p0', 0, x), 'ok', 'wrong answer accepted');
  eq(w.G().ph, 'open', 'question reopens'); eq(w.G().att, 1, 'attempt 1'); eq(w.G().qi, 0, 'same question');
  ok(w.G().x.indexOf(x) >= 0, 'wrong option struck'); eq(w.p('p0').lk, 1, 'wrong player locked');
  const v = w.E.view(w.t); ok(v.ok === undefined, 'answer still hidden after a wrong try');
  eq(w.E.buzz(w.t, 'p0', 0, 1), 'used', 'locked player cannot buzz again');
  eq(w.E.buzz(w.t, 'p1', 0, 0), 'late', 'stale buzz from the first window rejected');
  eq(w.E.buzz(w.t, 'p1', 0, 1), 'ok', 'another player takes the reopened question');
  eq(w.E.answer(w.t, 'p1', 0, x), 'bad', 'struck option cannot be picked');
  eq(w.E.answer(w.t, 'p1', 0, w.right()), 'ok', 'second player right'); eq(w.p('p1').s, 100, 'points to second player'); eq(w.G().end, 'ok', 'ends ok');
  // tries limit
  w.nextOpen(); const qi = w.G().qi;
  ['p0', 'p1', 'p2'].forEach((id, a) => { w.E.buzz(w.t, id, qi, a); w.E.answer(w.t, id, qi, w.wrong()); });
  eq(w.G().ph, 'reveal', 'after 3 wrong tries the answer is revealed'); eq(w.G().end, 'bad', 'nobody knew');
  eq(w.E.buzz(w.t, 'p3', qi, 3), 'late', 'no fourth try');
  // reopen times out
  w.nextOpen(); const q2 = w.G().qi; w.E.buzz(w.t, 'p0', q2, 0); w.E.answer(w.t, 'p0', q2, w.wrong()); eq(w.G().ph, 'open', 'reopened');
  w.adv(w.R.reopen + 200); eq(w.G().ph, 'reveal', 'reopen window expires into reveal'); eq(w.G().end, 'bad', 'bad end');
  // nobody buzzes at all
  w.nextOpen(); w.adv(w.R.open[0] + 200); eq(w.G().end, 'time', 'no buzz = time out');
  // answer timeout counts as wrong and reopens
  w.nextOpen(); const q3 = w.G().qi; const before = w.p('p2').s; w.p('p2').s = 500; w.E.buzz(w.t, 'p2', q3, 0); w.adv(w.R.ans[0] + w.R.grace + 200);
  eq(w.G().ph, 'open', 'answer timeout reopens'); eq(w.p('p2').s, 450, 'timeout costs 50'); eq(w.G().x.length, 0, 'no option struck on timeout');
  void before;
  // only one player online and wrong -> reveal immediately
  const s = world(); s.join(1); s.start(); s.E.buzz(s.t, 'p0', 0, 0); s.E.answer(s.t, 'p0', 0, s.wrong()); eq(s.G().ph, 'reveal', 'no one left to try = reveal');
}

console.log('4) network grace on the answer deadline');
{
  let w = world(); w.join(2); w.start(); w.E.buzz(w.t, 'p0', 0, 0);
  eq(w.E.timer(w.t).left, w.R.ans[0], 'displayed answer time excludes the grace');
  eq(w.E.answer(w.t + w.R.ans[0] + 300, 'p0', 0, w.right()), 'ok', 'answer 300 ms after displayed deadline accepted');
  w = world(); w.join(2); w.start(); w.E.buzz(w.t, 'p0', 0, 0);
  eq(w.E.answer(w.t + w.R.ans[0] + 400, 'p0', 0, w.right()), 'late', 'answer after the grace rejected');
}

console.log('5) random-buzz penalty');
{
  const w = world(); w.join(3); w.E.control(w.t, 'len', 'l'); w.start();
  const firstWrong = id => { const qi = w.G().qi; w.E.buzz(w.t, id, qi, 0); w.E.answer(w.t, id, qi, w.wrong()); };
  w.p('p0').s = 1000;
  firstWrong('p0'); eq(w.p('p0').fs, 1, 'streak 1'); eq(w.p('p0').pen, 0, 'no penalty yet');
  // a wrong answer on a reopened question does not count
  { const qi = w.G().qi; w.E.buzz(w.t, 'p1', qi, 1); w.E.answer(w.t, 'p1', qi, w.wrong()); eq(w.p('p1').fs, 0, 'non-first wrong does not count'); }
  w.nextOpen(); firstWrong('p0'); eq(w.p('p0').fs, 2, 'streak 2');
  w.nextOpen(); firstWrong('p0'); eq(w.p('p0').fs, 0, 'streak resets when penalty starts'); eq(w.p('p0').pen, 3, 'penalty of 3 questions');
  eq(w.p('p0').bq, 0, 'penalty starts from the next question, not this one');
  ok(w.G().ev[w.G().ev.length - 1].pen === 1, 'penalty event recorded');
  // penalised question 1: cannot take first buzz, may join after someone else is wrong
  w.nextOpen(); let qi = w.G().qi; eq(w.p('p0').bq, 1, 'banned on next question'); eq(w.p('p0').pen, 2, 'two more after this');
  eq(w.E.buzz(w.t, 'p0', qi, 0), 'banned', 'first buzz refused');
  const v = w.E.view(w.t); const row = v.ps.find(r => r[0] === 'p0'); ok(row[6] === 1 && row[7] === 2, 'penalty visible to phones');
  w.E.buzz(w.t, 'p1', qi, 0); w.E.answer(w.t, 'p1', qi, w.wrong());
  eq(w.E.buzz(w.t, 'p0', qi, 1), 'ok', 'penalised player may buzz after another player is wrong');
  w.E.answer(w.t, 'p0', qi, w.right()); eq(w.p('p0').s, 1000 - 150 + 100, 'gets the points');
  w.nextOpen(); eq(w.p('p0').bq, 1, 'banned q2'); eq(w.p('p0').pen, 1, 'one more');
  w.nextOpen(); eq(w.p('p0').bq, 1, 'banned q3'); eq(w.p('p0').pen, 0, 'last one');
  w.nextOpen(); eq(w.p('p0').bq, 0, 'free again'); qi = w.G().qi; eq(w.E.buzz(w.t, 'p0', qi, 0), 'ok', 'first buzz allowed again');
  w.E.answer(w.t, 'p0', qi, w.wrong()); eq(w.p('p0').fs, 1, 'streak restarts at 1');
  // a correct first answer resets the streak
  w.nextOpen(); qi = w.G().qi; w.E.buzz(w.t, 'p0', qi, 0); w.E.answer(w.t, 'p0', qi, w.right()); eq(w.p('p0').fs, 0, 'correct first answer resets streak');
  // exception: nobody left who may buzz first
  const s = world(); s.join(2); s.E.control(s.t, 'len', 'l'); s.start();
  s.p('p0').pen = 3; s.p('p1').pen = 2; s.nextOpen();
  eq(s.p('p0').bq, 0, 'all penalised: ban suspended'); eq(s.p('p0').pen, 3, 'suspended question does not consume the penalty');
  eq(s.E.buzz(s.t, 'p0', s.G().qi, 0), 'ok', 'game does not stall');
  // disabled by configuration
  const d = world({ rules: { penN: 0 } }); d.join(2); d.E.control(d.t, 'len', 'l'); d.start();
  for (let i = 0; i < 5; i++) { const k = d.G().qi; d.E.buzz(d.t, 'p0', k, 0); d.E.answer(d.t, 'p0', k, d.wrong()); d.nextOpen(); }
  eq(d.p('p0').pen, 0, 'penalty can be disabled'); eq(d.p('p0').bq, 0, 'never banned when disabled');
  // custom threshold and length
  const c = world({ rules: { penN: 2, penLen: 1 } }); c.join(2); c.E.control(c.t, 'len', 'l'); c.start();
  for (let i = 0; i < 2; i++) { const k = c.G().qi; c.E.buzz(c.t, 'p0', k, 0); c.E.answer(c.t, 'p0', k, c.wrong()); c.nextOpen(); }
  eq(c.p('p0').bq, 1, 'custom threshold 2'); c.nextOpen(); eq(c.p('p0').bq, 0, 'custom length 1');
}

console.log('6) points: floor at zero, streak bonus, ledger');
{
  const w = world(); w.join(2); w.E.control(w.t, 'len', 'l'); w.start();
  w.E.buzz(w.t, 'p0', 0, 0); w.E.answer(w.t, 'p0', 0, w.wrong()); eq(w.p('p0').s, 0, 'score never below zero');
  eq(w.G().led[0].d, 0, 'ledger records the real change');
  w.E.buzz(w.t, 'p1', 0, 1); w.E.answer(w.t, 'p1', 0, w.right());
  for (let i = 0; i < 2; i++) { w.nextOpen(); const k = w.G().qi; w.E.buzz(w.t, 'p1', k, 0); w.E.answer(w.t, 'p1', k, w.right()); }
  eq(w.p('p1').s, 300 + 200, 'three in a row = +200 bonus'); eq(w.p('p1').cs, 0, 'streak counter restarts after bonus');
  ok(w.G().ev[0].b === 200, 'bonus reported in the reveal event');
  w.nextOpen(); let k = w.G().qi; w.E.buzz(w.t, 'p1', k, 0); w.E.answer(w.t, 'p1', k, w.right()); eq(w.p('p1').cs, 1, 'next streak');
  w.nextOpen(); k = w.G().qi; w.E.buzz(w.t, 'p1', k, 0); w.E.answer(w.t, 'p1', k, w.wrong()); eq(w.p('p1').cs, 0, 'wrong answer breaks the streak'); eq(w.p('p1').s, 600 - 50, 'wrong = -50');
  ok(ledgerOK(w), 'ledger sums equal scores, no duplicate entries');
  // replayed state: an entry that is already in the ledger can never be paid a second time
  { const z = world(); z.join(2); z.start(); z.E.buzz(z.t, 'p0', 0, 0);
    const snap = JSON.parse(JSON.stringify(z.G())); z.E.answer(z.t, 'p0', 0, z.right());
    snap.led = JSON.parse(JSON.stringify(z.G().led)); snap.players[0].s = z.p('p0').s;
    const z2 = world({ state: snap, t0: z.t }); z2.ping(); z2.E.answer(z2.t, 'p0', 0, z2.q().ok); eq(z2.p('p0').s, 100, 'replayed answer is not paid twice'); }
  const n = world({ rules: { floor0: 0 } }); n.join(1); n.start(); n.E.buzz(n.t, 'p0', 0, 0); n.E.answer(n.t, 'p0', 0, n.wrong()); eq(n.p('p0').s, -50, 'negative scores when the floor is off');
}

console.log('7) simultaneous buzz from 20 players');
{
  const w = world(); w.join(20); w.start();
  const res = []; for (let i = 19; i >= 0; i--) res.push(w.E.buzz(w.t, 'p' + i, 0, 0));
  eq(res.filter(r => r === 'ok').length, 1, 'exactly one holder'); eq(w.G().who, 'p19', 'first processed request wins');
  eq(w.G().players.filter(p => p.bz).length, 1, 'one buzz recorded');
  w.E.answer(w.t, 'p19', 0, w.right()); eq(w.G().players.reduce((a, p) => a + p.s, 0), 100, 'points awarded once');
}

console.log('8) pause, resume, skip, end, new game');
{
  const w = world(); w.join(3); w.start();
  w.adv(3000); w.E.control(w.t, 'pause'); const left = w.G().left; ok(left > 0 && left <= w.R.open[0] - 3000, 'pause keeps remaining time');
  eq(w.E.buzz(w.t, 'p0', 0, 0), 'paused', 'no buzz while paused'); w.adv(60000); eq(w.G().ph, 'open', 'no timeout while paused');
  w.E.control(w.t, 'resume'); eq(w.G().until - w.t, left, 'resume restores the same remaining time');
  eq(w.E.buzz(w.t, 'p0', 0, 0), 'ok', 'buzz after resume'); w.E.control(w.t, 'pause'); eq(w.E.answer(w.t, 'p0', 0, w.right()), 'paused', 'no answer while paused'); w.E.control(w.t, 'resume');
  w.E.control(w.t, 'skip'); eq(w.G().end, 'skip', 'skip reveals'); eq(w.p('p0').s, 0, 'skip gives no points');
  w.nextOpen(); w.E.control(w.t, 'end'); eq(w.G().ph, 'end', 'end game');
  eq(w.released.length, LENS.m.e + LENS.m.m + LENS.m.h - 2, 'questions never shown go back to the pool');
  eq(w.E.buzz(w.t, 'p0', 1, 0), 'late', 'no buzz after end');
  w.p('p0').s = 700; w.E.control(w.t, 'start'); eq(w.G().ph, 'level', 'new game'); eq(w.p('p0').s, 0, 'scores reset'); eq(w.G().led.length, 0, 'ledger reset'); eq(w.G().gid, 2, 'game counter');
  w.E.control(w.t, 'end'); w.E.control(w.t, 'lobby'); eq(w.G().ph, 'lobby', 'back to lobby');
}

console.log('9) memory question: display phase without options');
{
  const w = world({ pre: 1 }); w.join(2); w.start(); w.E.buzz(w.t, 'p0', 0, 0); w.E.answer(w.t, 'p0', 0, w.right());
  ok(w.to('show') && w.G().qi === 1, 'second question display'); const v = w.E.view(w.t);
  ok(v.pre === 1 && !v.o && v.q === 'memorise', 'options hidden while memorising'); eq(w.G().dur, 5000, 'display time from the question');
  eq(w.E.buzz(w.t, 'p0', 1, 0), 'late', 'no buzz while memorising'); ok(w.to('open'), 'then opens'); ok(w.E.view(w.t).o.length === 4, 'options appear with the question');
}

console.log('10) presence, leader, late join, restore');
{
  const w = world({ noPing: 1 }); w.join(3); w.E.tick(w.t); eq(w.G().ld, 'p0', 'leader p0');
  w.t += 25000; w.E.seen(w.t, 'p1'); w.E.seen(w.t, 'p2'); w.E.tick(w.t); eq(w.G().ld, 'p1', 'leadership moves when leader is gone 20 s');
  eq(w.E.view(w.t).ps[0][4], 0, 'offline flag');
  w.t += 20000; w.E.seen(w.t, 'p1'); w.E.seen(w.t, 'p2'); w.E.tick(w.t); eq(w.G().players.length, 2, 'lobby drops players gone 40 s');
  w.E.control(w.t, 'start'); w.E.join(w.t, 'new', 'جديد'); eq(w.G().players.length, 3, 'late join mid-game'); eq(w.p('new').s, 0, 'late joiner starts at 0');
  w.E.leave(w.t, 'new'); eq(w.G().players.length, 3, 'leaving mid-game keeps the seat');
  // restore mid answer
  const r = world(); r.join(3); r.start(); r.E.buzz(r.t, 'p1', 0, 0); r.adv(2000);
  const saved = JSON.parse(JSON.stringify(r.G())); const at = r.t;
  const r2 = world({ state: saved, t0: at + 3000 }); r2.E.restore(r2.t, at);
  eq(r2.G().ph, 'ans', 'restored in the same phase'); eq(r2.G().who, 'p1', 'holder kept');
  ok(r2.G().until - r2.t <= r2.G().dur && r2.G().until - r2.t >= 1500, 'fresh but bounded deadline');
  r2.ping(); eq(r2.E.answer(r2.t, 'p1', 0, r2.right()), 'ok', 'holder answers after restore'); eq(r2.p('p1').s, 100, 'points after restore');
  const old = world({ state: JSON.parse(JSON.stringify(r.G())), t0: at + 30 * 60000 }); old.E.restore(old.t, at); eq(old.G().ph, 'lobby', 'abandoned game returns to lobby');
  // restore while paused: the organiser's pause survives a reload of the TV page
  const pz = world(); pz.join(3); pz.start(); pz.adv(4000); pz.E.control(pz.t, 'pause'); const leftP = pz.G().left; ok(leftP > 1500, 'paused with time left');
  const savedP = JSON.parse(JSON.stringify(pz.G())), atP = pz.t;
  const pz2 = world({ state: savedP, t0: atP + 5 * 60000 }); pz2.E.restore(pz2.t, atP);
  eq(pz2.G().paused, 1, 'still paused after the TV page reloads'); eq(pz2.G().left, leftP, 'with the same time left'); eq(pz2.G().ph, 'open', 'in the same phase');
  pz2.ping(); pz2.adv(60000); eq(pz2.G().ph, 'open', 'and it does not run on by itself'); eq(pz2.E.buzz(pz2.t, 'p0', 0, 0), 'paused', 'no buzz until resumed');
  pz2.ping(); pz2.E.control(pz2.t, 'resume'); eq(pz2.G().until - pz2.t, leftP, 'resume continues from where it stopped'); eq(pz2.E.buzz(pz2.t, 'p0', 0, 0), 'ok', 'buzz after resume');
}

console.log('11) full games with 2, 10 and 20 players');
[2, 10, 20].forEach(n => {
  ['s', 'm', 'l'].forEach((len, li) => {
    const r = rng(n * 10 + li), w = world(); w.join(n); w.E.control(w.t, 'len', len); w.E.control(w.t, 'start');
    let guard = 0, shown = {};
    while (w.G().ph !== 'end' && guard++ < 400000) {
      const G = w.G();
      if (G.ph === 'open' && r() < 0.2) { const id = 'p' + Math.floor(r() * n); w.E.buzz(w.t, id, G.qi, G.att); }
      else if (G.ph === 'ans' && r() < 0.3) w.E.answer(w.t, G.who, G.qi, r() < 0.5 ? w.right() : Math.floor(r() * 4));
      if (G.qi >= 0) shown[G.qs[G.qi].id] = 1;
      w.adv(100);
    }
    const L = LENS[len];
    eq(w.G().ph, 'end', n + ' players, length ' + len + ': reaches the end');
    eq(Object.keys(shown).length, L.e + L.m + L.h, n + ' players, length ' + len + ': every question shown once');
    ok(ledgerOK(w), n + ' players, length ' + len + ': ledger consistent, no negative score');
  });
});

console.log('12) seeded fuzz: random and hostile event orders');
{
  let bad = 0, stuck = 0, runs = 0;
  const PH = { lobby: 1, level: 1, show: 1, open: 1, ans: 1, reveal: 1, board: 1, end: 1 };
  for (let seed = 1; seed <= 300; seed++) {
    const r = rng(seed), n = 2 + Math.floor(r() * 19), w = world(); w.join(n); w.E.control(w.t, 'len', ['s', 'm', 'l'][seed % 3]);
    const inv = (why) => {
      const G = w.G(), sum = {};
      let good = PH[G.ph] === 1 && G.att <= w.R.tries && G.x.length <= G.att && (G.who === null || (G.ph === 'ans' && w.p(G.who) && !w.p(G.who).lk));
      G.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; });
      G.players.forEach(p => { if (p.s < 0 || (sum[p.id] || 0) !== p.s) good = false; });
      if (G.ph !== 'reveal' && G.ph !== 'end') { const v = w.E.view(w.t); if (v.ok !== undefined || v.ev !== undefined) good = false; }
      if (!good) { bad++; if (bad < 4) console.log('  invariant broken, seed ' + seed + ' after ' + why + ' ph=' + G.ph); }
    };
    for (let step = 0; step < 500; step++) {
      const G = w.G(), x = r(), id = 'p' + Math.floor(r() * (n + 1)), k = G.qi + (r() < 0.1 ? Math.floor(r() * 3) - 1 : 0), a = G.att + (r() < 0.1 ? Math.floor(r() * 3) - 1 : 0);
      let why;
      if (x < 0.30) { w.E.buzz(w.t, id, k, a); why = 'buzz'; }
      else if (x < 0.55) { w.E.answer(w.t, r() < 0.7 && G.who ? G.who : id, k, Math.floor(r() * 6) - 1); why = 'answer'; }
      else if (x < 0.62) { w.E.control(w.t, ['start', 'pause', 'resume', 'skip', 'end', 'lobby', 'len'][Math.floor(r() * 7)], 's'); why = 'control'; }
      else if (x < 0.66) { w.E.join(w.t, 'j' + Math.floor(r() * 30), 'n' + Math.floor(r() * 5)); why = 'join'; }
      else if (x < 0.68) { w.E.leave(w.t, id); why = 'leave'; }
      else { w.t += Math.floor(r() * 4000); if (r() < 0.8) w.ping(); w.E.tick(w.t); why = 'tick'; }
      inv(why);
    }
    // with no more input the room must always come to rest: never stuck mid-game
    w.E.control(w.t, 'resume'); if (w.G().ph === 'lobby' || w.G().ph === 'end') w.E.control(w.t, 'start');
    let g = 0; while (w.G().ph !== 'end' && g++ < 40000) { w.t += 500; w.E.tick(w.t); }
    if (w.G().ph !== 'end') stuck++;
    runs++;
  }
  eq(bad, 0, 'no invariant violations in ' + runs + ' fuzz runs (150000 events)');
  eq(stuck, 0, 'no room ever stuck: every game reaches its end without input');
}

console.log('13) identity helpers');
{
  ok(pubId('abcdefghijklmnop') !== pubId('abcdefghijklmnoq'), 'different keys, different ids');
  eq(pubId('k1k1k1k1k1k1k1k1'), pubId('k1k1k1k1k1k1k1k1'), 'stable id for the same key');
  ok(pubId('abcdefghijklmnop').indexOf('abcdefgh') < 0, 'public id does not contain the key');
  eq(cleanName('a\u0000b<c>   d'), 'abc d', 'name cleaning');
  eq(cleanName('x'.repeat(40)).length, 16, 'name length capped');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
