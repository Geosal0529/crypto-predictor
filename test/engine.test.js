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
  let lastOpt = null;
  const build = (len, opt) => {
    const L = LENS[len], qs = []; lastOpt = opt;
    [['e', 0], ['m', 1], ['h', 2]].forEach(([k, lv]) => { for (let i = 0; i < L[k]; i++) { n++; qs.push({ id: 'q' + n, lv, c: 'cat', q: 'Q' + n, o: ['a', 'b', 'c', 'd'], ok: n % 4 }); } });
    if (opts.pre) { qs[1].pre = 'memorise'; qs[1].readMs = 5000; qs[1].hide = 1; }
    if (opts.goldAt !== undefined) qs[opts.goldAt].gold = 1;      // the bank marks its own golden question
    return qs;
  };
  const rules = Object.assign({}, RULES, { goldN: 0, x2N: 0, qt: 0, at: 0 }, opts.rules || {});
  // opts.extra: the bank's hook for a replacement question (true = an endless supply, a number = that many, then none)
  const extras = []; let left = opts.extra === true ? Infinity : +opts.extra || 0;
  const extraSeen = [];      // what the engine hands to the bank with each request: the game's questions and the ones already replaced
  const extra = !opts.extra ? undefined : (q, qs) => { extraSeen.push((qs || []).map(x => x.id)); if (left-- <= 0) return null; n++; const x = { id: 'x' + n, lv: q.lv, c: 'cat', q: 'X' + n, o: ['a', 'b', 'c', 'd'], ok: n % 4 }; extras.push(x.id); return x; };
  const E = makeEngine({ room: 'ABCDE', rules, build, release: qs => released.push(...qs.map(q => q.id)), extra, state: opts.state });
  const w = { E, R: rules, released, extras, extraSeen, t: opts.t0 || 1000000 };
  w.G = () => E.state(); w.buildOpt = () => lastOpt;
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
  return !dup && G.players.every(p => (sum[p.id] || 0) === p.s);      // a score may be below zero since preview.9: the ledger is the only bound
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
  eq(w.G().ph, 'open', 'answer timeout reopens'); eq(w.p('p2').s, 500 - w.R.pts[w.q().lv], 'timeout costs the value of the stage'); eq(w.G().x.length, 0, 'no option struck on timeout');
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
  w.E.answer(w.t, 'p0', qi, w.right()); eq(w.p('p0').s, 1000 - 3 * 100 + 100, 'gets the points');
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

console.log('6) points: no floor at zero, streak bonus, ledger');
{
  const w = world(); w.join(2); w.E.control(w.t, 'len', 'l'); w.start();
  w.E.buzz(w.t, 'p0', 0, 0); w.E.answer(w.t, 'p0', 0, w.wrong()); eq(w.p('p0').s, -100, 'a wrong answer at zero takes the score below zero');
  eq(w.G().led[0].d, -100, 'ledger records the whole loss');
  w.E.buzz(w.t, 'p1', 0, 1); w.E.answer(w.t, 'p1', 0, w.right());
  for (let i = 0; i < 2; i++) { w.nextOpen(); const k = w.G().qi; w.E.buzz(w.t, 'p1', k, 0); w.E.answer(w.t, 'p1', k, w.right()); }
  eq(w.p('p1').s, 300 + 200, 'three in a row = +200 bonus'); eq(w.p('p1').cs, 0, 'streak counter restarts after bonus');
  ok(w.G().ev[0].b === 200, 'bonus reported in the reveal event');
  w.nextOpen(); let k = w.G().qi; w.E.buzz(w.t, 'p1', k, 0); w.E.answer(w.t, 'p1', k, w.right()); eq(w.p('p1').cs, 1, 'next streak');
  w.nextOpen(); k = w.G().qi; w.E.buzz(w.t, 'p1', k, 0); w.E.answer(w.t, 'p1', k, w.wrong()); eq(w.p('p1').cs, 0, 'wrong answer breaks the streak'); eq(w.p('p1').s, 600 - 100, 'wrong in the first stage = -100');
  ok(ledgerOK(w), 'ledger sums equal scores, no duplicate entries');
  // replayed state: an entry that is already in the ledger can never be paid a second time
  { const z = world(); z.join(2); z.start(); z.E.buzz(z.t, 'p0', 0, 0);
    const snap = JSON.parse(JSON.stringify(z.G())); z.E.answer(z.t, 'p0', 0, z.right());
    snap.led = JSON.parse(JSON.stringify(z.G().led)); snap.players[0].s = z.p('p0').s;
    const z2 = world({ state: snap, t0: z.t }); z2.ping(); z2.E.answer(z2.t, 'p0', 0, z2.q().ok); eq(z2.p('p0').s, 100, 'replayed answer is not paid twice'); }
  // the owner's rule: whoever is at zero must still have something to lose, and keeps losing with every wrong answer
  { const d = world(); d.join(2); d.start();
    let k = d.G().qi; d.E.buzz(d.t, 'p0', k, 0); d.E.answer(d.t, 'p0', k, d.wrong()); eq(d.p('p0').s, -100, 'first wrong answer: -100');
    d.nextOpen(); k = d.G().qi; d.E.buzz(d.t, 'p0', k, 0); d.E.answer(d.t, 'p0', k, d.wrong()); eq(d.p('p0').s, -200, 'second wrong answer: -200, it keeps going down');
    d.nextOpen(); k = d.G().qi; d.E.buzz(d.t, 'p0', k, 0); d.to('open'); d.adv(60); const g = d.G();
    while (g.ph === 'ans') d.adv(100);
    eq(d.p('p0').s, -300, 'buzzing and letting the time run out costs the same below zero');
    eq(d.E.view(d.t).ps.find(r => r[0] === 'p0')[2], -300, 'phones are sent the negative score');
    eq(d.p('p1').s, 0, 'the other player is untouched'); ok(ledgerOK(d), 'ledger equals the scores below zero');
    d.nextOpen(); k = d.G().qi; d.E.buzz(d.t, 'p1', k, 0); d.E.answer(d.t, 'p1', k, d.right()); eq(d.p('p1').s, 100, 'a right answer still pays');
    const order = d.E.view(d.t).ps.slice().sort((a, b) => b[2] - a[2]).map(r => r[0]).join(); eq(order, 'p1,p0', 'the negative score ranks below'); }
  // the floor at zero is still a rule of the engine (floor0: 1), as it was until preview.8
  const n = world({ rules: { floor0: 1 } }); n.join(1); n.start(); n.E.buzz(n.t, 'p0', 0, 0); n.E.answer(n.t, 'p0', 0, n.wrong()); eq(n.p('p0').s, 0, 'with the floor rule a wrong answer at zero takes nothing'); eq(n.G().led[0].d, 0, 'and the ledger records no change');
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
  eq(w.E.buzz(w.t, 'p0', 0, 0), 'ok', 'buzz after resume'); eq(w.p('p0').rt, 3000, 'the buzz time is the 3 s the question was really open: the minute of pause is not counted');
  w.E.control(w.t, 'pause'); eq(w.E.answer(w.t, 'p0', 0, w.right()), 'paused', 'no answer while paused'); w.E.control(w.t, 'resume');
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
  // the buzz time after a reload of the display in the middle of an open question: the time the display was away is not counted
  { const T2 = { qt: RULES.qt, at: RULES.at }, a = world({ rules: T2 }); a.join(2); a.start(); a.adv(3000);      // three seconds into the open question
    const sv = JSON.parse(JSON.stringify(a.G())), at0 = a.t;
    const b = world({ rules: T2, state: sv, t0: at0 + 60000 }); b.E.restore(b.t, at0); b.ping(); b.adv(1000);
    eq(b.E.buzz(b.t, 'p0', b.G().qi, 0, b.G().u), 'ok', 'a buzz after the display came back from a reload');
    ok(b.p('p0').rt >= 3900 && b.p('p0').rt <= 4300, 'its buzz time is the time the question was open on the screen (about 4 s), not the minute the display was away (' + b.p('p0').rt + ' ms)'); }
  // restore while paused: the organiser's pause survives a reload of the TV page
  const pz = world(); pz.join(3); pz.start(); pz.adv(4000); pz.E.control(pz.t, 'pause'); const leftP = pz.G().left; ok(leftP > 1500, 'paused with time left');
  const savedP = JSON.parse(JSON.stringify(pz.G())), atP = pz.t;
  const pz2 = world({ state: savedP, t0: atP + 5 * 60000 }); pz2.E.restore(pz2.t, atP);
  eq(pz2.G().paused, 1, 'still paused after the TV page reloads'); eq(pz2.G().left, leftP, 'with the same time left'); eq(pz2.G().ph, 'open', 'in the same phase');
  pz2.ping(); pz2.adv(60000); eq(pz2.G().ph, 'open', 'and it does not run on by itself'); eq(pz2.E.buzz(pz2.t, 'p0', 0, 0), 'paused', 'no buzz until resumed');
  pz2.ping(); pz2.E.control(pz2.t, 'resume'); eq(pz2.G().until - pz2.t, leftP, 'resume continues from where it stopped'); eq(pz2.E.buzz(pz2.t, 'p0', 0, 0), 'ok', 'buzz after resume');
  eq(pz2.p('p0').rt, 4000, 'and the buzz time is the 4 s of play before the pause, not the minutes the page was away');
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
    ok(ledgerOK(w), n + ' players, length ' + len + ': ledger consistent, scores equal the ledger');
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
      G.players.forEach(p => { if ((sum[p.id] || 0) !== p.s) good = false; });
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

console.log('14) a wrong answer costs the value of the stage');
{
  // one wrong answer per stage, each by another player, so the "three hasty buzzes" ban never gets in the way
  let w = world({ rules: { goldN: 1, x2N: 1 } }); w.join(6); w.start();
  // the surprises are placed at random; pin them to the third question of their stage so that the order below always holds
  { const qs = w.G().qs; eq(qs.filter(q => q.x2).length + qs.filter(q => q.gold).length, 2, 'one double and one golden question were placed');
    qs.forEach(q => { delete q.x2; delete q.gold; }); qs.filter(q => q.lv === 1)[2].x2 = 1; qs.filter(q => q.lv === 2)[2].gold = 1; }
  const seek = f => { while (w.G().ph !== 'end' && !(w.G().ph === 'open' && w.G().att === 0 && f(w.q()))) w.nextOpen(); return w.G().ph === 'open'; };
  let sn = 0;
  const give = (id, have) => { const p = w.p(id); w.G().led.push({ k: 'seed' + (++sn), id, d: have - p.s, why: 'seed' }); p.s = have; };   // set a score the ledger knows about
  const lose = (id, have) => { const k = w.G().qi; give(id, have); w.E.buzz(w.t, id, k, 0); w.E.answer(w.t, id, k, w.wrong()); return have - w.p(id).s; };
  eq(w.E.view(w.t).r[0], 100, 'phones are told the loss of the current question');
  ok(seek(q => q.lv === 0), 'first stage'); eq(lose('p0', 2000), 100, 'first stage: a wrong answer loses 100, what a right one earns');
  eq(w.G().ev[w.G().ev.length - 1].d, -100, 'the loss is reported in the event');
  ok(seek(q => q.lv === 0), 'still first stage'); eq(lose('p3', 60), 100, 'the whole value is taken, also from a smaller score'); eq(w.p('p3').s, -40, 'left below zero');
  w.to('board'); w.to('level'); eq(w.E.view(w.t).r[0], 200, 'stage card announces the loss of the stage that starts'); eq(w.E.view(w.t).pts, 200, 'next to its gain');
  ok(seek(q => q.lv === 1 && !q.x2), 'second stage'); eq(lose('p1', 2000), 200, 'second stage: loses 200'); eq(w.E.view(w.t).r[0], 200, 'view agrees');
  ok(seek(q => q.x2), 'double-points question'); eq(w.E.ptsOf(w.q()), 400, 'it pays double'); eq(lose('p4', 2000), 200, 'but a wrong answer loses the plain stage value');
  ok(seek(q => q.lv === 2 && !q.gold), 'third stage'); eq(lose('p2', 2000), 300, 'third stage: loses 300');
  ok(seek(q => q.gold), 'golden question'); eq(w.E.ptsOf(w.q()), 1000, 'it pays 1000'); eq(lose('p5', 2000), 300, 'but a wrong answer loses the stage value, not 1000');
  // a holder who lets the time run out loses the same
  ok(seek(q => q.lv === 2 && !q.gold), 'another hard question'); { const k = w.G().qi; give('p0', 900); w.E.buzz(w.t, 'p0', k, 0); w.adv(w.R.ans[2] + w.R.grace + 200); eq(w.p('p0').s, 600, 'running out of time loses the stage value too'); }
  ok(ledgerOK(w), 'ledger still equals the scores');
  // the leader's music switch
  w = world(); w.join(2); eq(w.E.view(w.t).mu, 1, 'question music is on by default'); w.E.control(w.t, 'mu', 0); eq(w.E.view(w.t).mu, 0, 'switched off in the waiting room');
  w.start(); eq(w.E.view(w.t).mu, 0, 'stays off in the game'); w.E.control(w.t, 'mu', 1); eq(w.E.view(w.t).mu, 1, 'and can be switched back on in the middle of a question');
  // the old flat penalty stays available as a rule
  w = world({ rules: { wrongLv: 0 } }); w.join(2); w.start(); eq(w.E.view(w.t).r[0], 50, 'flat rule: view'); eq(lose('p0', 500), 50, 'flat rule: 50 in any stage');
}

console.log('15) a question nobody buzzed on does not count: another one takes its number');
{
  const silent = w => { w.to('open'); w.adv((w.q().openMs || w.R.open[w.q().lv]) + 200); };          // let the buzz window run out
  const take = (w, id, right) => { const k = w.G().qi; w.E.buzz(w.t, id, k, w.G().att, w.G().u); w.E.answer(w.t, id, k, right ? w.right() : w.wrong(), w.G().u); };
  let w = world({ extra: true }); w.join(3); w.start();
  const q0 = w.q().id, N = w.G().qs.length, u0 = w.G().u;
  silent(w); eq(w.G().ph, 'reveal', 'time is up'); eq(w.G().end, 'time', 'nobody buzzed');
  let v = w.E.view(w.t); eq(v.sw, 1, 'phones are told that a replacement is coming'); eq(v.n, 1, 'still question 1');
  ok(JSON.stringify(v).indexOf('"' + w.G().nx.id + '"') < 0 && JSON.stringify(v).indexOf(w.G().nx.q) < 0, 'the replacement itself is not sent before its turn');
  w.to('show'); eq(w.G().qi, 0, 'the number does not advance'); ok(w.q().id !== q0 && w.q().id === w.extras[0], 'the replacement took its place'); eq(w.G().qs.length, N, 'the game keeps its length');
  eq(w.G().rp, 1, 'one replacement at this number'); eq(w.G().u, u0 + 1, 'a new serial'); eq(w.G().att, 0, 'fresh attempts'); eq(w.G().nx, null, 'nothing pending');
  v = w.E.view(w.t); ok(v.n === 1 && v.N === N && v.rp === 1 && v.u === u0 + 1 && v.sw === undefined, 'phones see question 1 again, marked as a replacement');
  ok(w.released.indexOf(q0) < 0, 'the question that was shown is not returned to the bank');
  // messages for the question that was replaced are stale
  w.to('open'); eq(w.E.buzz(w.t, 'p0', 0, 0, u0), 'late', 'a buzz carrying the serial of the replaced question is refused'); eq(w.G().ph, 'open', 'still open');
  eq(w.E.buzz(w.t, 'p0', 0, 0, u0 + 1), 'ok', 'a buzz for the replacement is accepted'); eq(w.E.answer(w.t, 'p0', 0, w.right(), u0), 'late', 'an answer with the old serial is refused');
  eq(w.E.answer(w.t, 'p0', 0, w.right(), u0 + 1), 'ok', 'the answer counts'); eq(w.p('p0').s, 100, 'and pays'); eq(w.G().end, 'ok', 'question answered');
  w.nextOpen(); eq(w.G().qi, 1, 'then the number advances'); eq(w.G().rp, 0, 'replacement counter restarts'); eq(w.E.view(w.t).rp, undefined, 'not marked');
  eq(w.E.buzz(w.t, 'p1', 1, 0), 'ok', 'a phone that sends no serial (older page) still plays'); w.E.answer(w.t, 'p1', 1, w.right()); eq(w.p('p1').s, 100, 'and is paid');
  ok(ledgerOK(w), 'ledger equals scores');
  // two replacements in a row keep the number; a wrong answer makes the question count
  w.nextOpen(); silent(w); w.to('show'); silent(w); w.to('show'); eq(w.G().qi, 2, 'still question 3 after two replacements'); eq(w.G().rp, 2, 'second replacement'); eq(w.extras.length, 3, 'three drawn so far');
  { const a = w.extraSeen, lastReq = a[a.length - 1];      // the owner's rule of 2026-12-30: a later replacement must not bring back the form of a question that was replaced
    ok(a.length === 3 && a[0].length === N && a[1].length === N + 1 && a[2].length === N + 2 && lastReq.indexOf(q0) >= 0 && lastReq.indexOf(w.extras[0]) >= 0 && w.G().old.length === 3 && w.G().old[0].id === q0 && w.G().old[2].id === w.extras[1], 'the bank is told about every question the game has shown, the replaced ones included (' + a.map(x => x.length).join(', ') + ')'); }
  w.to('open'); take(w, 'p2', false); eq(w.G().ph, 'open', 'wrong answer reopens'); w.adv(w.R.reopen + 200); eq(w.G().end, 'bad', 'nobody else tried');
  eq(w.E.view(w.t).sw, undefined, 'no replacement when someone answered'); w.nextOpen(); eq(w.G().qi, 3, 'a question that was answered wrongly counts');
  // the leader's skip counts the question; during the reveal it only shortens the wait
  w.E.control(w.t, 'skip'); eq(w.G().end, 'skip', 'skipped'); eq(w.G().nx, null, 'no replacement for a skipped question'); w.nextOpen(); eq(w.G().qi, 4, 'skip moves to the next number');
  silent(w); const pend = w.G().nx.id; w.E.control(w.t, 'skip'); eq(w.G().ph, 'show', 'skip during the reveal brings the replacement at once'); ok(w.G().qi === 4 && w.q().id === pend, 'same number, pending replacement installed');
  // ending the game while a replacement is pending returns it to the bank
  silent(w); const pend2 = w.G().nx.id; w.E.control(w.t, 'end'); ok(w.released.indexOf(pend2) >= 0, 'a replacement that was never shown goes back to the bank'); eq(w.G().nx, null, 'cleared');
  // the surprise stays at its number
  w = world({ extra: true, rules: { goldN: 1, x2N: 1 } }); w.join(2); w.start();
  while (!w.q().x2) { take(w, 'p0', true); w.nextOpen(); }
  silent(w); w.to('show'); ok(w.q().x2 === 1 && w.q().id === w.extras[0], 'the replacement of the double-points question is double too'); eq(w.E.ptsOf(w.q()), 400, 'pays double');
  while (!w.q().gold) { w.to('open'); take(w, 'p0', true); w.nextOpen(); }
  const gi = w.G().qi; silent(w); w.to('show'); ok(w.q().gold === 1 && w.G().qi === gi, 'the replacement of the golden question is golden'); w.to('open'); take(w, 'p1', true); eq(w.G().ev[0].d, 1000, 'and pays 1000');
  eq(w.G().qs.filter(q => q.gold).length, 1, 'still one golden question in the game');
  // the bank has nothing left: the question counts as before
  w = world({ extra: 1 }); w.join(2); w.start(); silent(w); w.to('show'); eq(w.G().qi, 0, 'first one replaced'); silent(w); eq(w.G().nx, null, 'bank is empty'); eq(w.E.view(w.t).sw, undefined, 'no promise');
  w.nextOpen(); eq(w.G().qi, 1, 'so the game moves on');
  // rule switched off
  w = world({ extra: true, rules: { swap: 0 } }); w.join(2); w.start(); silent(w); w.nextOpen(); eq(w.G().qi, 1, 'rule off: unanswered questions count'); eq(w.extras.length, 0, 'bank untouched');
  // the last number is replaced too: the game ends only after someone tries, or the leader skips
  w = world({ extra: true }); w.join(2); w.start(); w.G().qi = w.G().qs.length - 2; w.E.control(w.t, 'skip'); w.nextOpen(); eq(w.G().qi, w.G().qs.length - 1, 'last question');
  silent(w); w.to('show'); eq(w.G().ph, 'show', 'not the end: replaced'); w.to('open'); take(w, 'p0', true); ok(w.to('end'), 'ends after an answer');
  // bans and freezes are counted per question shown: a replacement uses one up
  w = world({ extra: true }); w.join(3); w.start();
  for (let i = 0; i < 3; i++) { take(w, 'p0', false); w.nextOpen(); }
  eq(w.p('p0').bq, 1, 'banned from the first buzz'); eq(w.p('p0').pen, 2, 'two more'); const bn = w.G().qi;
  silent(w); w.to('show'); eq(w.G().qi, bn, 'replaced'); ok(w.p('p0').bq === 1 && w.p('p0').pen === 1, 'the replacement uses up the second banned question');
  silent(w); w.to('show'); ok(w.p('p0').bq === 1 && w.p('p0').pen === 0, 'and the next one the third'); silent(w); w.to('show'); eq(w.p('p0').bq, 0, 'then the ban is over, at the same number');
  w.to('open'); eq(w.E.buzz(w.t, 'p0', bn, 0, w.G().u), 'ok', 'free to buzz first again');
  // five questions in a row with no buzz at all: the game pauses itself and waits for the leader
  w = world({ extra: true }); w.join(2); w.start();
  for (let i = 0; i < 4; i++) { silent(w); w.to('show'); } eq(w.G().paused, 0, 'four silent questions: still running'); eq(w.G().idle, 4, 'counted');
  silent(w); w.adv(w.R.reveal[0] + 200); eq(w.G().paused, 2, 'the fifth pauses the game'); eq(w.E.view(w.t).pz, 2, 'phones are told why'); eq(w.G().qi, 0, 'still question 1'); eq(w.G().rp, 5, 'fifth replacement is waiting');
  const ex = w.extras.length; w.adv(120000); eq(w.extras.length, ex, 'no more questions are used while it waits'); eq(w.G().ph, 'show', 'frozen at the start of the replacement');
  eq(w.E.buzz(w.t, 'p0', 0, 0, w.G().u), 'paused', 'no buzz while paused');
  w.E.control(w.t, 'resume'); eq(w.G().paused, 0, 'the leader resumes'); eq(w.G().idle, 0, 'count restarts'); w.to('open'); take(w, 'p0', true); eq(w.p('p0').s, 100, 'play goes on');
  w.nextOpen(); for (let i = 0; i < 4; i++) { silent(w); w.to('show'); } w.to('open'); take(w, 'p1', false); eq(w.G().idle, 0, 'any buzz, even a wrong one, ends the silent run');
  w.nextOpen(); for (let i = 0; i < 4; i++) { silent(w); w.to('show'); } eq(w.G().paused, 0, 'four more after a buzz: no pause');
  // a manual pause is still a plain pause; resuming it shows that someone is there, so the silent count restarts
  w.E.control(w.t, 'pause'); eq(w.E.view(w.t).pz, 1, 'manual pause reported as before'); w.E.control(w.t, 'resume'); eq(w.G().idle, 0, 'resume restarts the silent count');
  silent(w); w.to('show'); eq(w.G().paused, 0, 'so the next silent question does not pause the game');
  // a display reloaded during the reveal still brings the replacement
  w = world({ extra: true }); w.join(2); w.start(); silent(w); const nxId = w.G().nx.id;
  const snap = JSON.parse(JSON.stringify(w.G())); const z = world({ extra: true, state: snap, t0: w.t }); z.ping(); z.to('show'); ok(z.G().qi === 0 && z.q().id === nxId, 'restored state installs the pending replacement');
  // a whole short game where every third question meets silence first
  w = world({ extra: true }); w.join(3); w.start(); let shown = 0, guard = 0;
  while (w.G().ph !== 'end' && guard++ < 400) {
    shown++;
    if (shown % 3 === 0) { silent(w); w.to('show'); w.to('open'); continue; }      // silence: the question is replaced
    take(w, 'p' + (shown % 3), shown % 2 === 0);                                      // someone answers, right or wrong
    w.nextOpen();                                                                     // after a wrong answer the reopened window runs out and the question counts
  }
  eq(w.G().ph, 'end', 'the game still ends'); ok(shown > w.G().qs.length, 'more questions were shown (' + shown + ') than the game has numbers (' + w.G().qs.length + ')'); ok(ledgerOK(w), 'ledger equals scores');
}

console.log('16) seeded fuzz with replacement questions');
{
  let bad = 0, stuck = 0, runs = 0, swaps = 0, pauses = 0, ends = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const r = rng(1000 + seed), n = 2 + Math.floor(r() * 9), w = world({ extra: true, rules: { goldN: 1, x2N: 1 } }); w.join(n); w.E.control(w.t, 'len', 's');
    let last = { gid: -1, qi: -1, N: 0, u: 0 };
    const inv = why => {
      const G = w.G(), sum = {}, v = w.E.view(w.t), txt = JSON.stringify(v);
      let good = G.att <= w.R.tries && G.rp >= 0 && G.idle <= w.R.swapIdle && v.u === G.u && (G.nx === null || G.ph === 'reveal') && !(G.nx && txt.indexOf('"' + G.nx.q + '"') >= 0);
      G.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; });
      G.players.forEach(p => { if ((sum[p.id] || 0) !== p.s) good = false; });
      if (new Set(G.led.map(e => e.k)).size !== G.led.length) good = false;                                  // no ledger entry twice
      if (G.gid === last.gid && G.ph !== 'lobby' && G.ph !== 'end') { if (G.qi < last.qi || G.qs.length !== last.N || G.u < last.u) good = false; }      // numbers never go back, the game keeps its length
      if (G.ph !== 'lobby') { if (G.qs.filter(q => q.gold).length > 1 || G.qs.filter(q => q.x2).length > 1) good = false; }      // a replacement never adds a second surprise
      if (G.paused === 2 && !(G.ph !== 'lobby' && G.ph !== 'end')) good = false;
      last = { gid: G.gid, qi: G.qi, N: G.qs.length, u: G.u };
      if (!good) { bad++; if (bad < 4) console.log('  invariant broken, seed ' + seed + ' after ' + why + ' ph=' + G.ph + ' qi=' + G.qi + ' rp=' + G.rp); }
    };
    for (let step = 0; step < 600; step++) {
      const G = w.G(), x = r(), id = 'p' + Math.floor(r() * (n + 1)), k = G.qi + (r() < 0.1 ? Math.floor(r() * 3) - 1 : 0), a = G.att + (r() < 0.1 ? Math.floor(r() * 3) - 1 : 0);
      const u = r() < 0.5 ? undefined : G.u - (r() < 0.2 ? 1 : 0);             // phones with and without the serial, sometimes a stale one
      let why;
      if (x < 0.12) { w.E.buzz(w.t, id, k, a, u); why = 'buzz'; }
      else if (x < 0.30) { w.E.answer(w.t, r() < 0.7 && G.who ? G.who : id, k, Math.floor(r() * 6) - 1, u); why = 'answer'; }
      else if (x < 0.36) { w.E.control(w.t, ['start', 'pause', 'resume', 'skip', 'resume', 'lobby', 'len', 'resume'][Math.floor(r() * 8)], 's'); why = 'control'; }
      else if (x < 0.365) { w.E.control(w.t, 'end'); why = 'end'; }
      else if (x < 0.40) { w.E.power(w.t, id, 'r' + step, ['x2', 'fz', 'sc', 'im', 'st'][Math.floor(r() * 5)], 'p' + Math.floor(r() * n)); why = 'power'; }
      else { w.t += Math.floor(r() * 9000); if (r() < 0.8) w.ping(); w.E.tick(w.t); why = 'tick'; }
      if (w.G().paused === 2) pauses++;
      inv(why);
    }
    swaps += w.extras.length;
    // with no more input the room comes to rest: the game ends, or it pauses itself after a few unanswered questions and waits for the leader
    w.E.control(w.t, 'resume'); if (w.G().ph === 'lobby' || w.G().ph === 'end') w.E.control(w.t, 'start');
    const before = w.extras.length; let g = 0; while (w.G().ph !== 'end' && w.G().paused !== 2 && g++ < 4000) { w.t += 500; w.E.tick(w.t); }
    if (w.G().ph === 'end') ends++; else if (w.G().paused !== 2 || w.extras.length - before > w.R.swapIdle) stuck++;
    const used = w.extras.length; for (let i = 0; i < 2000; i++) { w.t += 500; w.E.tick(w.t); } if (w.extras.length !== used) stuck++;      // and then it really waits
    runs++;
  }
  eq(bad, 0, 'no invariant broken in ' + runs + ' fuzz runs with replacements (' + swaps + ' replacement questions drawn, the game paused itself in ' + pauses + ' steps)');
  eq(stuck, 0, 'left alone, a room always comes to rest: ' + ends + ' games ended, the others paused themselves after at most ' + RULES.swapIdle + ' more questions and used nothing further');
  ok(swaps > 200 && pauses > 0, 'the fuzz really exercised replacements and the automatic pause');
  console.log('   ' + runs + ' runs, ' + swaps + ' replacement questions, paused itself in ' + pauses + ' steps; left alone: ' + ends + ' games ended, ' + (runs - ends) + ' paused and waited');
}

console.log('17) times chosen by the leader, the question mix, and the golden card');
{
  const T = { qt: RULES.qt, at: RULES.at };
  let w = world({ rules: T }); w.join(3);
  eq(JSON.stringify(w.E.view(w.t).cf), JSON.stringify([30, 5, 0, 15, 50, 5, 3, 15, 'grp', 20, 50, 1, 0, 1, 0]), 'phones are told both times, the mix, and the limits of each; then who plays, the age range and the head start (since preview.11); then whether questions have no time (since preview.15)');
  w.E.control(w.t, 'qt', 40); w.E.control(w.t, 'at', 3); eq(w.G().qt, 40, 'leader sets the question time'); eq(w.G().ta, 3, 'and the answer time');
  [['qt', 55], ['qt', 10], ['qt', 'abc'], ['qt', null], ['at', 2], ['at', 16], ['at', NaN], ['mix', 'x'], ['mix', 1]].forEach(([c, a]) => w.E.control(w.t, c, a));
  eq(w.G().qt + '/' + w.G().ta + '/' + w.G().mix, '40/3/mix', 'values outside the limits, and unknown mixes, are refused');
  w.E.control(w.t, 'qt', '45'); eq(w.G().qt, 45, 'a number sent as text is accepted'); w.E.control(w.t, 'qt', 40);
  w.E.control(w.t, 'mix', 'iq'); eq(w.E.view(w.t).cf[2], 1, 'intelligence-only mix chosen');
  w.start(); eq(w.buildOpt() && w.buildOpt().mix, 'iq', 'the bank is asked for that mix');
  eq(w.G().dur, 40000, 'a question stays open for the chosen time, whatever its own default');
  w.E.control(w.t, 'qt', 20); w.E.control(w.t, 'at', 9); w.E.control(w.t, 'mix', 'mix'); eq(w.G().qt + '/' + w.G().ta + '/' + w.G().mix, '40/3/iq', 'the settings are fixed once the game runs');
  let k = w.G().qi; w.E.buzz(w.t, 'p0', k, 0); eq(w.G().dur, 3000 + w.R.grace, 'after the buzz the holder has the chosen answer time (plus the network grace)');
  eq(w.E.timer(w.t).total, 3000, 'the counter shown is the chosen time itself');
  w.E.answer(w.t, 'p0', k, w.wrong()); eq(w.G().ph + '/' + w.G().dur, 'open/20000', 'after a wrong answer the others get half the question time');
  w.adv(19900); eq(w.G().ph, 'open', 'still open just before that'); w.adv(200); eq(w.G().ph, 'reveal', 'then the answer is shown');
  w = world({ rules: T }); w.join(2); w.E.control(w.t, 'qt', 15); w.start(); k = w.G().qi; w.E.buzz(w.t, 'p0', k, 0); w.E.answer(w.t, 'p0', k, w.wrong());
  eq(w.G().dur, w.R.reopen, 'with a short question time the reopening never goes below ten seconds');
  w = world({ rules: T, pre: 1 }); w.join(2); w.start(); w.nextOpen(); eq(w.q().hide + '/' + w.G().dur, '1/30000', 'a memory question keeps its own showing time, then opens for the chosen time');
  w = world(); w.join(2); w.start(); eq(w.G().qt + '/' + w.G().dur, '0/' + w.R.open[0], 'with the setting off (0) every question keeps its own time, as before');
  eq(w.E.view(w.t).cf[0], 0, 'and phones are told so');
  { const st = JSON.parse(JSON.stringify(world({ rules: T }).G())); delete st.qt; delete st.ta; delete st.mix; delete st.gi; st.at = 1234567;      // a state saved by the previous version: "at" there is the save time
    const E2 = makeEngine({ room: 'ABCDE', rules: Object.assign({}, RULES), build: () => [], state: st }); eq(E2.state().qt + '/' + E2.state().ta + '/' + E2.state().mix + '/' + E2.state().at, '30/5/mix/1234567', 'a saved game from the previous version gets the defaults, and its save time is left alone'); }

  // the golden question: a card before it, more time, and the bank's own choice
  const answer = (id) => { const kk = w.G().qi; w.E.buzz(w.t, id, kk, 0); w.E.answer(w.t, id, kk, w.right()); };
  const L = LENS.m, first3 = L.e + L.m;
  w = world({ rules: Object.assign({ goldN: 1 }, T), goldAt: first3 + 2 }); w.join(4); w.start();
  eq(w.G().qs.filter(q => q.gold).length, 1, 'the bank marked the golden question, and no second one is drawn'); ok(w.G().qs[first3 + 2].gold === 1, 'it is the one the bank chose');
  while (w.G().qi < first3 + 1) { answer('p' + (w.G().qi % 4)); w.nextOpen(); }
  eq(w.G().qi, first3 + 1, 'at the question before the golden one'); answer('p0'); ok(w.to('level', 30000), 'after its reveal a card comes');
  let v = w.E.view(w.t);
  eq(v.ph + '/' + v.gi + '/' + v.pts + '/' + v.r[0] + '/' + v.lv + '/' + v.gt, 'level/1/1000/300/2/45', 'the card: golden, 1000 for a right answer, 300 for a wrong one, 45 seconds');
  eq(w.G().dur, w.R.goldIntro, 'it stays for its own time'); eq(w.G().qi, first3 + 1, 'the question has not started yet');
  ok(JSON.stringify(v).indexOf('Q' + (first3 + 3)) < 0, 'the golden question is not sent to phones during the card');
  w.to('show', 30000); eq(w.G().qi + '/' + w.G().gi, (first3 + 2) + '/0', 'then the golden question itself'); w.to('open');
  eq(w.G().dur, 45000, 'open for one and a half times the question time (30 s → 45 s)');
  v = w.E.view(w.t); eq(v.gd + '/' + v.pts, '1/1000', 'phones are told it is golden');
  k = w.G().qi; w.E.buzz(w.t, 'p1', k, 0); eq(w.G().dur, 5000 + w.R.grace, 'the answer time after the buzz is the chosen one, golden or not');
  const before = w.p('p1').s; w.E.answer(w.t, 'p1', k, w.wrong()); eq(before - w.p('p1').s, Math.min(300, before), 'a wrong golden answer loses the stage value');
  eq(w.G().ph + '/' + w.G().dur, 'open/22500', 'reopened for half the golden time');
  w.E.buzz(w.t, 'p2', k, 1); w.E.answer(w.t, 'p2', k, w.right()); eq(w.G().ev[w.G().ev.length - 1].d, 1000, 'a right one earns 1000');
  ok(ledgerOK(w), 'ledger equals the scores');
  // time limits of the golden question
  for (const [qt, want] of [[15, 45000], [40, 60000], [50, 75000]]) {
    w = world({ rules: Object.assign({ goldN: 1 }, T), goldAt: first3 + 1 }); w.join(2); w.E.control(w.t, 'qt', qt); w.start();
    while (w.G().qi < first3 + 1 && w.G().ph !== 'end') { if (w.G().ph === 'open') answer('p0'); w.adv(200); }
    w.to('open'); eq(w.q().gold + '/' + w.G().dur, '1/' + want, 'question time ' + qt + ' s: golden question open ' + want / 1000 + ' s');
  }
  // golden question first in its stage: standings, stage card, golden card, question
  w = world({ rules: Object.assign({ goldN: 1 }, T), goldAt: first3 }); w.join(2); w.start();
  while (w.G().qi < first3 - 1) { answer('p0'); w.nextOpen(); }
  answer('p1'); const seq = []; let lastPh = '';
  while (w.G().ph !== 'open' || w.G().qi !== first3) { const tag = w.G().ph + (w.G().ph === 'level' ? (w.G().gi ? ':gold' : ':stage') : ''); if (tag !== lastPh) { seq.push(tag); lastPh = tag; } w.adv(100); if (seq.length > 12) break; }
  eq(seq.join(' > '), 'reveal > board > level:stage > level:gold > show', 'first of its stage: standings, stage card, golden card, then the question');
  // skipping the card, pausing on it, and the rule that switches it off
  w = world({ rules: Object.assign({ goldN: 1 }, T), goldAt: first3 + 1 }); w.join(2); w.start();
  while (w.G().qi < first3) { answer('p0'); w.nextOpen(); }
  answer('p0'); w.to('level', 30000); eq(w.G().gi, 1, 'on the golden card');
  w.E.control(w.t, 'pause'); w.adv(20000); eq(w.G().ph + '/' + w.G().gi, 'level/1', 'a pause holds the card'); w.E.control(w.t, 'resume');
  w.E.control(w.t, 'skip'); eq(w.G().ph + '/' + w.G().qi + '/' + w.G().gi, 'show/' + (first3 + 1) + '/0', 'skipping the card starts the golden question, not a second card');
  w = world({ rules: Object.assign({ goldN: 1, goldIntro: 0 }, T), goldAt: first3 + 1 }); w.join(2); w.start();
  while (w.G().qi < first3) { answer('p0'); w.nextOpen(); }
  answer('p0'); { const sq = []; let last = ''; while (w.G().ph !== 'show' && sq.length < 6) { if (w.G().ph !== last) { last = w.G().ph; sq.push(last); } w.adv(100); }
    eq(sq.join(' > ') + ' > ' + w.G().ph + '/' + w.G().qi + '/' + (w.q().gold || 0), 'reveal > show/' + (first3 + 1) + '/1', 'with the card switched off the golden question follows its predecessor directly, with no card'); }
  w = world({ rules: Object.assign({ goldN: 0 }, T), goldAt: first3 + 1 }); w.join(2); w.start(); eq(w.G().qs.filter(q => q.gold).length, 0, 'golden question switched off by rule: the bank\'s mark is removed');
  w = world({ rules: Object.assign({ goldN: 1 }, T) }); w.join(2); w.start(); eq(w.G().qs.filter(q => q.gold && q.lv === 2).length, 1, 'a bank that marks none still gets one, drawn from the last stage');
  // a golden question nobody buzzed on: the replacement is golden too, and no second card
  w = world({ rules: Object.assign({ goldN: 1 }, T), goldAt: first3 + 1, extra: true }); w.join(2); w.start();
  while (w.G().qi < first3) { answer('p0'); w.nextOpen(); }
  answer('p0'); w.to('open', 60000); eq(w.q().gold, 1, 'golden question open'); const gid = w.q().id;
  w.to('reveal', 60000); eq(w.G().end, 'time', 'nobody buzzed'); w.to('show', 30000);
  eq(w.G().qi + '/' + w.q().gold + '/' + (w.q().id !== gid) + '/' + w.G().rp, (first3 + 1) + '/1/true/1', 'its replacement keeps the number and is golden'); w.to('open'); eq(w.G().dur, 45000, 'with the golden time');
}

console.log('18) a question with no time: it stays until someone buzzes, everyone passes, or it is skipped (owner, 2027-01-01)');
{
  const T = { qt: RULES.qt, at: RULES.at };
  let w = world({ rules: T, extra: true }); w.join(3);
  w.E.control(w.t, 'nt', 1); eq(w.G().nt, 1, 'the leader switches question time off before the game');
  eq(w.E.view(w.t).cf[14], 1, 'phones are told the questions have no time');
  w.start();
  eq(w.G().ph + '/' + w.G().dur, 'open/0', 'the question opens without a clock');
  let v = w.E.view(w.t); eq(v.nt + '/' + v.T + '/' + JSON.stringify(v.pn), '1/0/[0,3]', 'phones are told: no clock, nobody passed yet, three could answer');
  const qi = w.G().qi, u0 = w.G().u;
  w.adv(10 * 60 * 1000); eq(w.G().ph + '/' + w.G().qi + '/' + w.G().u, 'open/' + qi + '/' + u0, 'ten minutes later the same question is still open');
  eq(w.G().paused, 0, 'and the game did not pause itself: nothing timed out');
  // a buzz: the answer time still runs
  eq(w.E.buzz(w.t, 'p0', qi, 0, u0), 'ok', 'a buzz is accepted after ten minutes');
  eq(w.G().ph, 'ans', 'the answer phase'); ok(w.G().dur > 0, 'the answer has its time (' + w.G().dur + ' ms)');
  w.to('open', 60000); eq(w.G().ev.length + '/' + w.p('p0').lk, '1/1', 'the answer time ran out: p0 loses and is locked');
  eq(w.G().ph + '/' + w.G().dur + '/' + w.G().qi, 'open/0/' + qi, 'the question is open again for the others, still without a clock');
  w.adv(5 * 60 * 1000); eq(w.G().ph, 'open', 'and stays open');
  // passes: the locked player does not count; the two others must both pass
  eq(w.E.pass(w.t, 'p0', qi, u0, 1), 'used', 'the player who already lost this question cannot pass');
  eq(w.E.pass(w.t, 'p1', qi, u0, 1), 'ok', 'p1 passes'); eq(w.G().ph, 'open', 'one pass of two does not end the question');
  eq(JSON.stringify(w.E.view(w.t).pn), '[1,2]', 'the tally on the screens: one of two');
  eq(w.E.view(w.t).ps.filter(x => x[10] & 256).map(x => x[0]).join(), 'p1', 'the flag of the player who passed');
  eq(w.E.pass(w.t, 'p1', qi, u0, 0), 'ok', 'p1 takes the pass back'); eq(JSON.stringify(w.E.view(w.t).pn), '[0,2]', 'the tally goes back');
  w.E.pass(w.t, 'p1', qi, u0, 1); eq(w.E.pass(w.t, 'p2', qi, u0, 1), 'ok', 'p2 passes too');
  eq(w.G().ph + '/' + w.G().end, 'reveal/bad', 'everyone left has passed after a wrong answer: the answer is shown and the question counts');
  ok(!w.G().nx, 'no replacement: somebody did buzz on it');
  w.to('open', 60000); eq(w.G().qi, qi + 1, 'the next number follows');
  ok(w.G().players.every(p => !p.ps), 'the pass flags start from zero on the new question');

  // nobody buzzed and everyone passed: a replacement with the same number, and the room is not idle
  const q2 = w.G().qi, id2 = w.q().id; let u2 = w.G().u;
  ['p0', 'p1'].forEach(id => w.E.pass(w.t, id, q2, u2, 1)); eq(w.G().ph, 'open', 'two of three passed');
  eq(w.E.pass(w.t, 'p2', q2, u2 + 5, 1), 'late', 'a pass for another question is ignored'); eq(w.G().ph, 'open', 'and ends nothing');
  w.E.pass(w.t, 'p2', q2, u2, 1);
  eq(w.G().ph + '/' + w.G().end + '/' + !!w.G().nx + '/' + w.G().idle, 'reveal/pass/true/0', 'all passed with no buzz: the answer, a replacement on its way, and not counted as an idle question');
  eq(w.E.view(w.t).sw, 1, 'phones are told the question does not count');
  w.to('open', 60000); eq(w.G().qi + '/' + (w.q().id !== id2) + '/' + w.G().rp, q2 + '/true/1', 'the replacement takes the number');
  // six questions in a row passed by everyone: the game never pauses itself (people are pressing)
  for (let k = 0; k < 6; k++) { const G = w.G(); ['p0', 'p1', 'p2'].forEach(id => w.E.pass(w.t, id, G.qi, G.u, 1)); w.to('open', 60000); }
  eq(w.G().paused + '/' + w.G().qi + '/' + w.G().rp, '0/' + q2 + '/7', 'six more replacements by passes: no automatic pause, the same number');

  // a pass is not a buzz; a buzz takes the pass back
  let G = w.G(); w.E.pass(w.t, 'p0', G.qi, G.u, 1); eq(w.E.buzz(w.t, 'p0', G.qi, 0, G.u), 'ok', 'a player who passed may still buzz');
  eq(w.p('p0').ps, 0, 'and the pass is withdrawn by the buzz');
  eq(w.E.answer(w.t, 'p0', G.qi, w.right(), G.u), 'ok', 'a right answer'); eq(w.G().end, 'ok', 'scores as usual');
  ok(ledgerOK(w), 'the ledger agrees');

  // one player alone: one pass is enough; a player who left is not waited for
  w = world({ rules: T, extra: true }); w.join(1); w.E.control(w.t, 'nt', 1); w.start();
  G = w.G(); w.E.pass(w.t, 'p0', G.qi, G.u, 1); eq(w.G().end, 'pass', 'alone: the pass ends the question');
  w = world({ rules: T, extra: true, noPing: true }); w.join(3); w.E.control(w.t, 'nt', 1);
  w.E.control(w.t, 'start'); while (w.G().ph !== 'open') { w.t += 50; w.ping(); w.E.tick(w.t); }
  G = w.G(); w.E.pass(w.t, 'p0', G.qi, G.u, 1); w.E.pass(w.t, 'p1', G.qi, G.u, 1); eq(w.G().ph, 'open', 'p2 has not passed');
  for (let k = 0; k < 300 && w.G().ph === 'open'; k++) { w.t += 50; w.E.seen(w.t, 'p0'); w.E.seen(w.t, 'p1'); w.E.tick(w.t); }      // p2 goes silent
  eq(w.G().ph + '/' + w.G().end, 'reveal/pass', 'p2 dropped out: the two who are here have passed, the question ends');
  // during a pause nothing ends: the one player who had not passed goes silent while the game is paused
  w = world({ rules: T, extra: true, noPing: true }); w.join(3); w.E.control(w.t, 'nt', 1);
  w.E.control(w.t, 'start'); while (w.G().ph !== 'open') { w.t += 50; w.ping(); w.E.tick(w.t); }
  G = w.G(); w.E.pass(w.t, 'p0', G.qi, G.u, 1); w.E.pass(w.t, 'p1', G.qi, G.u, 1);
  w.E.control(w.t, 'pause');
  for (let k = 0; k < 400; k++) { w.t += 50; w.E.seen(w.t, 'p0'); w.E.seen(w.t, 'p1'); w.E.tick(w.t); }      // p2 goes silent for twenty seconds of pause
  eq(w.G().ph + '/' + w.G().paused + '/' + w.G().end, 'open/1/', 'p2 went silent during a pause: the paused question does not end behind the pause layer');
  w.E.control(w.t, 'resume'); w.E.seen(w.t, 'p0'); w.E.seen(w.t, 'p1'); w.E.tick(w.t);
  eq(w.G().ph + '/' + w.G().end, 'reveal/pass', 'once the game continues, the two who are here have passed: the question ends');
  // an empty room keeps its question
  w = world({ rules: T, extra: true, noPing: true }); w.join(2); w.E.control(w.t, 'nt', 1);
  w.E.control(w.t, 'start'); while (w.G().ph !== 'open') { w.t += 50; w.ping(); w.E.tick(w.t); }
  const uE = w.G().u; for (let k = 0; k < 1200; k++) { w.t += 50; w.E.tick(w.t); }
  eq(w.G().ph + '/' + w.G().u, 'open/' + uE, 'everybody gone for a minute: the question waits, nothing is used up');

  // frozen and barred players are not waited for
  w = world({ rules: Object.assign({}, T, { penN: 1, penLen: 2 }), extra: true }); w.join(3); w.E.control(w.t, 'nt', 1); w.start();
  G = w.G(); w.E.buzz(w.t, 'p0', G.qi, 0, G.u); w.E.answer(w.t, 'p0', G.qi, w.wrong(), G.u);      // one wrong first buzz = barred for two questions
  eq(w.p('p0').pen, 2, 'p0 is barred from the first buzz');
  w.E.control(w.t, 'skip'); w.to('open', 60000); G = w.G();
  eq(w.p('p0').bq, 1, 'barred on this question'); eq(JSON.stringify(w.E.view(w.t).pn), '[0,2]', 'only the two who can buzz are counted');
  w.E.pass(w.t, 'p1', G.qi, G.u, 1); w.E.pass(w.t, 'p2', G.qi, G.u, 1); eq(w.G().end, 'pass', 'both passed: the barred player is not waited for');

  // skip by the leader or the display still works at once, and counts the question
  w = world({ rules: T, extra: true }); w.join(2); w.E.control(w.t, 'nt', 1); w.start();
  const qs = w.G().qi; w.E.control(w.t, 'skip'); eq(w.G().ph + '/' + w.G().end, 'reveal/skip', 'skip ends the question at once');
  w.to('open', 60000); eq(w.G().qi, qs + 1, 'and the next number follows');

  // pause: the time the question has been open does not count the pause (head start, reaction time)
  w = world({ rules: T }); w.join(2); w.E.control(w.t, 'nt', 1); w.start();
  w.adv(4000); const e0 = w.E.elapsed(w.t); ok(e0 >= 3900 && e0 <= 4100, 'four seconds open (' + e0 + ')');
  w.E.control(w.t, 'pause'); w.t += 60000; w.E.tick(w.t); eq(w.E.elapsed(w.t), e0, 'a minute of pause adds nothing');
  eq(w.E.pass(w.t, 'p0', w.G().qi, w.G().u, 1), 'paused', 'no passes while paused');
  w.E.control(w.t, 'resume'); w.ping(); w.adv(1000); const e1 = w.E.elapsed(w.t); ok(e1 >= e0 + 900 && e1 <= e0 + 1100, 'after the pause the count goes on from where it was (' + e1 + ')');
  eq(w.G().ph + '/' + w.G().dur, 'open/0', 'still the open question without a clock');
  G = w.G(); w.E.buzz(w.t, 'p0', G.qi, 0, G.u); ok(w.p('p0').rt >= e0 + 900 && w.p('p0').rt <= e0 + 1200, 'the reaction time is the time open, without the pause (' + w.p('p0').rt + ')');

  // the head start of the youngest uses the same count
  w = world({ rules: Object.assign({}, T, { head: 1 }) }); w.join(2); w.E.control(w.t, 'md', 'dad'); w.E.control(w.t, 'a0', 6); w.E.control(w.t, 'a1', 6); w.E.kid(w.t, 'p0', 1);
  w.E.control(w.t, 'nt', 1); w.start(); ok(w.E.headMs() > 0, 'a head start is on (' + w.E.headMs() + ' ms)');
  G = w.G(); eq(w.E.buzz(w.t, 'p1', G.qi, 0, G.u), 'early', 'the adult is early at the start of a question without a clock');
  w.adv(w.E.headMs() + 100); eq(w.E.buzz(w.t, 'p1', G.qi, 0, G.u), 'ok', 'and accepted once the head start has passed');

  // the setting is for the lobby only, and a timed game is as before
  w = world({ rules: T }); w.join(2); w.start(); w.E.control(w.t, 'nt', 1); eq(w.G().nt, 0, 'not changed in the middle of a game');
  ok(w.G().dur > 0, 'a timed question has its clock'); eq(w.E.pass(w.t, 'p0', w.G().qi, w.G().u, 1), 'late', 'no passes on a timed question');
  eq(w.E.view(w.t).nt, undefined, 'and phones are not told otherwise');
  // a saved game from an older build has no nt: it stays timed
  w = world({ rules: T }); w.join(2); w.start(); const st = JSON.parse(JSON.stringify(w.G())); delete st.nt; delete st.pa;
  const w2 = world({ rules: T, state: st, t0: w.t }); eq(w2.G().nt, 0, 'a state saved before this build: timed');
}

console.log('18b) seeded fuzz: questions without time, with passes, pauses and skips');
{
  let bad = 0, runs = 0, passEnds = 0, ended = 0, waiting = 0, clocked = 0;
  for (let seed = 1; seed <= 150; seed++) {
    const r = rng(7000 + seed), n = 1 + Math.floor(r() * 8), w = world({ extra: true, rules: { goldN: 1, x2N: 1, qt: RULES.qt, at: RULES.at } }); w.join(n); w.E.control(w.t, 'len', 's'); w.E.control(w.t, 'nt', 1);
    let last = { gid: -1, qi: -1, u: 0 }, lastEnd = '';
    for (let step = 0; step < 700; step++) {
      const G = w.G(), x = r(), id = 'p' + Math.floor(r() * (n + 1)), k = G.qi + (r() < 0.08 ? Math.floor(r() * 3) - 1 : 0), u = r() < 0.5 ? undefined : G.u - (r() < 0.15 ? 1 : 0);
      if (x < 0.10) w.E.buzz(w.t, id, k, G.att, u);
      else if (x < 0.24) w.E.answer(w.t, r() < 0.7 && G.who ? G.who : id, k, Math.floor(r() * 6) - 1, u);
      else if (x < 0.50) w.E.pass(w.t, id, k, u, r() < 0.8 ? 1 : 0);
      else if (x < 0.55) w.E.control(w.t, ['start', 'pause', 'resume', 'skip', 'resume', 'lobby', 'resume', 'nt'][Math.floor(r() * 8)], 1);
      else if (x < 0.553) w.E.control(w.t, 'end');
      else if (x < 0.58) w.E.power(w.t, id, 'r' + step, ['x2', 'fz', 'im'][Math.floor(r() * 3)], 'p' + Math.floor(r() * n));
      else { w.t += Math.floor(r() * 4000); if (r() < 0.85) w.ping(); w.E.tick(w.t); }
      const H = w.G(), v = w.E.view(w.t), sum = {};
      let good = H.att <= w.R.tries && v.u === H.u && (H.nx === null || H.ph === 'reveal') && H.idle === 0 && H.paused !== 2;      // nothing times out, so the room never counts as idle
      if (H.ph === 'open' && H.nt && H.dur !== 0) { good = false; clocked++; }                                                    // an open question never gets a clock in this mode
      if (H.ph === 'open' && H.dur === 0 && !(v.nt === 1 && v.T === 0 && v.pn && v.pn[0] <= v.pn[1])) good = false;                // and the phones are told so, with a sane tally
      if (H.ph === 'open' && H.dur === 0 && !H.paused && v.pn[1] > 0 && v.pn[0] === v.pn[1]) good = false;                          // a complete vote never stays on screen
      H.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; }); H.players.forEach(p => { if ((sum[p.id] || 0) !== p.s) good = false; });
      if (H.gid === last.gid && H.ph !== 'lobby' && H.ph !== 'end' && (H.qi < last.qi || H.u < last.u)) good = false;
      if (H.ph === 'reveal' && H.end === 'pass' && lastEnd !== 'pass' + H.u) { passEnds++; lastEnd = 'pass' + H.u; if (!H.nx) good = false; }      // all passed, no buzz: a replacement is on its way
      last = { gid: H.gid, qi: H.qi, u: H.u };
      if (!good) { bad++; if (bad < 4) console.log('  invariant broken, seed ' + seed + ' step ' + step + ' ph=' + H.ph + ' end=' + H.end + ' pn=' + JSON.stringify(v.pn) + ' idle=' + H.idle + ' paused=' + H.paused); }
    }
    // left alone, a game without question time waits on its open question for ever (or has ended): it uses nothing up
    w.E.control(w.t, 'resume'); const used = w.extras.length, u0 = w.G().u;
    for (let i = 0; i < 400; i++) { w.t += 500; w.E.tick(w.t); }
    if (w.G().ph === 'end' || w.G().ph === 'lobby') ended++; else if (w.G().ph === 'open' && w.extras.length === used) waiting++; else { bad++; console.log('  left alone, seed ' + seed + ': ph=' + w.G().ph + ' u ' + u0 + '->' + w.G().u); }
    runs++;
  }
  eq(bad, 0, 'no invariant broken in ' + runs + ' fuzz runs without question time');
  ok(passEnds > 100, 'the fuzz really ended questions by everyone passing (' + passEnds + ')');
  console.log('   ' + runs + ' runs, ' + passEnds + ' questions ended by passes; left alone: ' + ended + ' over, ' + waiting + ' waiting on an open question');
}

console.log('19) the third kind of game: knowledge only');
{
  const w = world({ rules: { qt: RULES.qt, at: RULES.at } }); w.join(2);
  w.E.control(w.t, 'mix', 'kn'); eq(w.G().mix, 'kn', 'knowledge only is accepted'); eq(w.E.view(w.t).cf[2], 2, 'phones are told (2)');
  w.E.control(w.t, 'mix', 'iq'); eq(w.E.view(w.t).cf[2], 1, 'logic only is 1 as before');
  w.E.control(w.t, 'mix', 'nonsense'); eq(w.G().mix, 'iq', 'an unknown kind is ignored');
  w.E.control(w.t, 'mix', 'kn'); w.start(); eq(w.buildOpt().mix, 'kn', 'the bank is asked for a knowledge-only game');
  w.E.control(w.t, 'mix', 'mix'); eq(w.G().mix, 'kn', 'the kind cannot change in the middle of a game');  // the golden card tells phones that the golden question is a knowledge question, in this kind of game only
  for (const mix of ['kn', 'mix']) {
    const L = LENS.m, first3 = L.e + L.m, x = world({ rules: Object.assign({ goldN: 1 }, { qt: RULES.qt, at: RULES.at }), goldAt: first3 + 1 }); x.join(2); x.E.control(x.t, 'mix', mix); x.E.control(x.t, 'nt', mix === 'kn' ? 1 : 0); x.start();
    const ans = id => { const kk = x.G().qi; x.E.buzz(x.t, id, kk, 0); x.E.answer(x.t, id, kk, x.right()); };
    while (x.G().qi < first3) { ans('p0'); x.nextOpen(); }
    ans('p0'); ok(x.to('level', 30000) && x.G().gi === 1, mix + ': the golden card comes');
    const v = x.E.view(x.t);
    eq(v.gk, mix === 'kn' ? 1 : undefined, mix + ': ' + (mix === 'kn' ? 'phones are told the golden question is a knowledge question' : 'no such mark in the usual game'));
    eq(v.gt, mix === 'kn' ? 0 : Math.round(Math.max(x.R.goldMin, x.R.qt * 1000 * x.R.goldX) / 1000), mix + ': ' + (mix === 'kn' ? 'no seconds on the card when questions have no time' : 'the seconds of the golden question on the card'));
  }
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
