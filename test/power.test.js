// Acceptance tests for the power-ups and their conflict rules. Run: node test/power.test.js
// Sections A to I test everything the engine can do: all five powers, with the floor at zero (the rules of the game until preview.8).
// Section J tests the game as it ships since preview.9: doubling, freeze and immunity only, and scores that go below zero.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(process.env.ENGINE_SRC || path.join(__dirname, '../src/engine.js'), 'utf8');
const { makeEngine, RULES, LENS } = new Function(src + '\nreturn { makeEngine: makeEngine, RULES: RULES, LENS: LENS };')();
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
const eq = (a, b, name) => ok(a === b, name + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const PUK_N = p => ['x2', 'fz', 'sc', 'im', 'st'].filter(k => p.pu[k] > 0).length;
const FIVE = { pus: ['x2', 'fz', 'sc', 'im', 'st'], floor0: 1 };      // the full set; opts.ship leaves the shipped rules alone
function world(n, opts = {}) {
  let c = 0, rid = 0;
  const build = len => { const L = LENS[len], qs = []; [['e', 0], ['m', 1], ['h', 2]].forEach(([k, lv]) => { for (let i = 0; i < L[k]; i++) { c++; qs.push({ id: 'q' + c, lv, c: 'cat', q: 'Q' + c, o: ['a', 'b', 'c', 'd'], ok: c % 4 }); } }); return qs; };
  const rules = Object.assign({}, RULES, { goldN: 0, x2N: 0, qt: 0, at: 0 }, opts.ship ? {} : FIVE, opts.rules || {});
  const extra = opts.extra ? q => { c++; return { id: 'x' + c, lv: q.lv, c: 'cat', q: 'X' + c, o: ['a', 'b', 'c', 'd'], ok: c % 4 }; } : undefined;      // the bank's hook for a replacement question
  const E = makeEngine({ room: 'ABCDE', rules, build, extra, rnd: rng(opts.seed || 7), state: opts.state });      // opts.state: a game saved by another engine
  const w = { E, R: rules, t: opts.t0 || 1000000 };
  w.G = () => E.state(); w.p = id => E.find(id);
  if (!opts.state) for (let i = 0; i < n; i++) E.join(w.t, 'p' + i, 'لاعب ' + i);
  w.ping = () => E.state().players.forEach(p => { if (!w.off || !w.off[p.id]) E.seen(w.t, p.id); });
  w.adv = ms => { const end = w.t + ms; while (w.t < end) { w.t = Math.min(end, w.t + 50); if (w.t % 2000 < 50) w.ping(); E.tick(w.t); } };
  w.to = (ph, max = 200000) => { const end = w.t + max; while (E.state().ph !== ph && w.t < end) { w.t += 50; if (w.t % 2000 < 50) w.ping(); E.tick(w.t); } return E.state().ph === ph; };
  w.nextOpen = () => { const qi = E.state().qi, end = w.t + 300000; while ((E.state().qi === qi || E.state().ph !== 'open') && E.state().ph !== 'end' && w.t < end) { w.t += 50; if (w.t % 2000 < 50) w.ping(); E.tick(w.t); } return E.state().ph === 'open'; };
  w.start = len => { E.control(w.t, 'len', len || 'l'); E.control(w.t, 'start'); return w.to('open'); };
  w.right = () => E.curQ().ok;
  w.wrong = () => { const q = E.curQ(), G = E.state(); for (let i = 0; i < 4; i++) if (i !== q.ok && G.x.indexOf(i) < 0) return i; };
  w.pw = (id, k, arg, r, qc) => E.power(w.t, id, r || 'r' + (++rid), k, arg, qc);
  w.buzz = id => E.buzz(w.t, id, E.state().qi, E.state().att);
  w.ans = (id, right) => E.answer(w.t, id, E.state().qi, right ? w.right() : w.wrong());
  w.take = (id, right) => { w.buzz(id); return w.ans(id, right); };
  w.row = id => E.view(w.t).ps.find(r => r[0] === id);
  return w;
}
const ledgerOK = w => { const G = w.G(), sum = {}, keys = {}; let dup = false; G.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; if (keys[e.k]) dup = true; keys[e.k] = 1; }); return !dup && G.players.every(p => (sum[p.id] || 0) === p.s && (p.s >= 0 || !w.R.floor0)); };      // below zero only where the rules have no floor
const total = w => w.G().players.reduce((a, p) => a + p.s, 0);
const uses = p => ['x2', 'fz', 'sc', 'im', 'st'].map(k => p.pu[k]).join('');

console.log('A) who gets which powers');
{
  let w = world(2); w.start(); eq(uses(w.p('p0')), '11111', '2 players: all five, one use each'); eq(w.G().puMode, 'all', 'mode all');
  w = world(10); w.start(); ok(w.G().players.every(p => uses(p) === '11111'), '10 players: all five each');
  w = world(11);
  eq(w.E.select(w.t, 'p3', ['fz', 'st', 'im']), 'ok', 'a player picks three before the match');
  eq(w.E.select(w.t, 'p4', ['fz', 'fz', 'im']), 'bad', 'duplicate pick refused'); eq(w.E.select(w.t, 'p4', ['fz', 'im']), 'bad', 'two picks refused'); eq(w.E.select(w.t, 'p4', ['fz', 'im', 'zz']), 'bad', 'unknown power refused');
  w.start(); eq(w.G().puMode, 'pick', '11 players: pick mode');
  eq(uses(w.p('p3')), '01011', 'picked powers granted'); eq(uses(w.p('p0')), '10110', 'no pick = default three (double, second chance, immunity)');
  eq(w.row('p3')[9].join(','), '-1,1,-1,1,1', 'phones are told which powers were not granted (-1), so they are not shown as used');
  eq(w.row('p0')[9].join(','), '1,-1,1,1,-1', 'default three reach the phone the same way');
  eq(w.E.select(w.t, 'p0', ['fz', 'st', 'im']), 'phase', 'no picking during a match');
  w.E.join(w.t, 'late', 'متأخر'); eq(uses(w.p('late')), '10110', 'late joiner gets the default three');
  w = world(20); w.start(); ok(w.G().players.every(p => uses(p).split('').filter(x => x === '1').length === 3), '20 players: exactly three powers each');
  w = world(4); w.E.control(w.t, 'pu', 0); w.start(); eq(uses(w.p('p0')), '00000', 'organiser can switch powers off'); eq(w.pw('p0', 'im').why, 'off', 'requests refused when off');
  w.E.control(w.t, 'pu', 1); eq(w.G().puOn, 0, 'setting cannot change mid-match');
  ok(w.E.view(w.t).pu[0] === 0, 'phones are told powers are off');
}

console.log('B) double points');
{
  let w = world(3); w.start();
  let r = w.pw('p0', 'x2'); ok(r.ok === 1, 'armed before the attempt'); eq(w.p('p0').pu.x2, 1, 'not consumed by arming'); ok((w.row('p0')[10] & 4) === 4, 'armed flag visible');
  eq(w.pw('p0', 'x2').why, 'one', 'second active power in the same question refused');
  w.buzz('p0'); eq(w.p('p0').pu.x2, 0, 'consumed when the player wins the buzz'); eq(w.G().dbl, 1, 'holder plays for double');
  eq(w.pw('p1', 'x2').ok, 1, 'another player may arm while someone else holds'); eq(w.pw('p0', 'sc').why, 'one', 'holder already used a power this question');
  w.ans('p0', true); eq(w.p('p0').s, 200, 'easy question pays 200 with double'); eq(w.G().ev[0].x2, 1, 'reveal event carries the double');
  w.nextOpen(); eq(w.p('p1').pu.x2, 1, 'armed but never held: power kept'); ok((w.row('p1')[10] & 4) === 0, 'arming does not carry to the next question');
  // wrong answer on double: only the stage's own value is lost (never doubled), power gone
  w.p('p1').s = 500; w.pw('p1', 'x2'); w.take('p1', false); eq(w.p('p1').s, 500 - w.R.pts[w.E.curQ().lv], 'wrong on double costs the plain value of the stage'); eq(w.p('p1').pu.x2, 0, 'and the power is spent');
  eq(w.pw('p1', 'x2').why, 'none', 'no uses left');
  // refused when locked, when holding, on a stale question
  w.nextOpen(); w.take('p2', false); eq(w.pw('p2', 'x2').why, 'inelig', 'locked player cannot arm');
  w.nextOpen(); w.buzz('p2'); eq(w.pw('p2', 'x2').why, 'late', 'cannot arm after taking the buzz'); w.ans('p2', true);
  w.nextOpen(); eq(w.pw('p2', 'x2', null, null, w.G().qi - 1).why, 'stale', 'request from a previous question refused'); eq(w.p('p2').pu.x2, 1, 'stale request costs nothing');
  eq(w.pw('p2', 'x2', null, null, w.G().qi).ok, 1, 'same request for the current question accepted');
  w.to('reveal'); const w2 = world(3); w2.start(); w2.take('p0', true); eq(w2.pw('p1', 'x2').why, 'phase', 'cannot arm once the question is over');
  // streak bonus is not doubled
  const s = world(2); s.start(); s.take('p0', true); s.nextOpen(); s.take('p0', true); s.nextOpen(); s.pw('p0', 'x2'); s.take('p0', true);
  eq(s.p('p0').s, 100 + 100 + 200 + 200, 'streak bonus stays 200 when the question is doubled');
  // golden question: 1000, or 2000 with the power
  const g = world(2, { rules: { goldN: 1 } }); g.start(); const gi = g.G().qs.findIndex(q => q.gold); ok(gi >= 0 && g.G().qs[gi].lv === 2, 'one golden question in the hard level');
  while (g.G().qi < gi) g.nextOpen(); eq(g.E.view(g.t).pts, 1000, 'golden question shows 1000'); eq(g.E.view(g.t).gd, 1, 'flagged golden');
  g.pw('p0', 'x2'); g.take('p0', true); eq(g.p('p0').s, 2000, 'golden with double pays 2000');
  const g2 = world(2, { rules: { goldN: 1 } }); g2.start(); const gj = g2.G().qs.findIndex(q => q.gold); while (g2.G().qi < gj) g2.nextOpen(); g2.take('p1', true); eq(g2.p('p1').s, 1000, 'golden without power pays 1000');
  // double-points question: cap x2 in total
  const d = world(2, { rules: { x2N: 1 } }); d.start(); const di = d.G().qs.findIndex(q => q.x2); ok(di >= 0 && d.G().qs[di].lv === 1, 'one double-points question in the medium level');
  while (d.G().qi < di) d.nextOpen(); eq(d.E.view(d.t).pts, 400, 'double-points question shows 400');
  eq(d.pw('p0', 'x2').why, 'x2round', 'power refused on a double-points question: never x4'); eq(d.p('p0').pu.x2, 1, 'refusal costs nothing');
  eq(d.pw('p0', 'im').ok, 1, 'and does not use up the one-power slot'); d.take('p0', true); eq(d.p('p0').s, 400, 'pays 400, not 800');
  const d2 = world(2, { rules: { x2N: 1 } }); d2.start(); const dj = d2.G().qs.findIndex(q => q.x2); while (d2.G().qi < dj) d2.nextOpen();
  d2.p('p0').dbl = 1; d2.take('p0', true); eq(d2.p('p0').s, 400, 'even a forced double on a double-points question is capped at x2 in total');
}

console.log('C) freeze');
{
  let w = world(2); w.start(); eq(w.pw('p0', 'fz', 'p1').why, 'few', 'two players: freeze disabled'); eq(w.p('p0').pu.fz, 1, 'refusal costs nothing');
  w = world(3); w.start();
  eq(w.pw('p0', 'fz', 'p0').why, 'target', 'cannot freeze yourself'); eq(w.pw('p0', 'fz', 'nobody').why, 'target', 'unknown target refused');
  w.buzz('p1'); let r = w.pw('p0', 'fz', 'p1'); ok(r.ok === 1 && !r.blocked, 'freeze accepted while the target holds the question');
  eq(w.G().who, 'p1', 'the holder keeps the right to answer'); eq(w.ans('p1', true), 'ok', 'and answers normally'); eq(w.p('p1').s, 100, 'and scores');
  ok((w.row('p1')[10] & 8) === 8, 'target is marked for the next question'); eq(w.p('p0').pu.fz, 0, 'attacker used the power');
  eq(w.pw('p2', 'fz', 'p1').why, 'already', 'freeze does not stack on the same player'); eq(w.p('p2').pu.fz, 1, 'refused request costs nothing');
  w.nextOpen(); eq(w.p('p1').fz, 1, 'target frozen on the next question'); eq(w.buzz('p1'), 'frozen', 'frozen player cannot take the first buzz');
  eq(w.pw('p1', 'x2').why, 'inelig', 'frozen player cannot arm double'); eq(w.pw('p2', 'fz', 'p1').why, 'consec', 'same player cannot be frozen two questions in a row');
  w.take('p0', false); eq(w.buzz('p1'), 'frozen', 'still frozen when the question reopens'); w.take('p2', true);
  w.nextOpen(); eq(w.p('p1').fz, 0, 'freeze lasts one question'); eq(w.buzz('p1'), 'ok', 'and the player is back');
  // cap by number of connected players
  const capOf = n => { const c = world(n); c.start(); let acc = 0; for (let i = 1; i < n; i++) { const res = c.pw('p' + i, 'fz', 'p' + ((i + 1) % n === i ? 0 : (i + 1) % n)); if (res.ok) acc++; } return acc; };
  eq(capOf(3), 1, '3 players: one freeze'); eq(capOf(4), 1, '4 players: one freeze'); eq(capOf(7), 1, '7 players: one freeze'); eq(capOf(8), 2, '8 players: two'); eq(capOf(10), 2, '10 players: two');
  const c20 = world(20); c20.E.state().players.forEach(p => { p.sel = ['fz', 'st', 'im']; }); c20.start(); let acc = 0, rej = 0;
  for (let i = 0; i < 20; i++) { const res = c20.E.power(c20.t, 'p' + i, 'same-instant-' + i, 'fz', 'p' + ((i + 3) % 20)); if (res.ok) acc++; else { rej++; if (c20.p('p' + i).pu.fz !== 1) rej = -99; } }
  eq(acc, 5, '20 simultaneous freeze requests: exactly floor(20 x 0.25) = 5 accepted, in arrival order'); eq(rej, 15, 'the 15 refused keep their power');
  c20.nextOpen(); eq(c20.G().players.filter(p => p.fz).length, 5, 'five players frozen, never more');
  // last question
  const l = world(3); l.start('s'); while (l.G().qi < l.G().qs.length - 1) l.nextOpen(); eq(l.pw('p0', 'fz', 'p1').why, 'last', 'no next question to freeze');
  // when everyone who is not frozen has already missed, the answer is revealed at once: nobody is left to wait for
  const nb = world(3); nb.start(); nb.pw('p0', 'fz', 'p2'); nb.nextOpen(); eq(nb.p('p2').fz, 1, 'third player frozen');
  nb.take('p0', false); eq(nb.G().ph, 'open', 'question reopens while one unfrozen player can still answer'); nb.take('p1', false);
  eq(nb.G().ph, 'reveal', 'only the frozen player is left: reveal, no empty reopen'); eq(nb.G().att, 2, 'after two attempts, not three');
  // a frozen player who disconnects does not stall anything
  const f = world(4); f.start(); f.pw('p0', 'fz', 'p1'); f.nextOpen(); f.off = { p1: 1 }; f.p('p1').seen = 0; f.take('p2', true); ok(f.nextOpen(), 'game goes on after a frozen player drops'); eq(f.p('p1').fz, 0, 'freeze ended with its question');
  // effect lifted and power refunded when the limit cannot be respected at the moment of applying
  const u = world(3); u.start(); eq(u.pw('p0', 'fz', 'p1').ok, 1, 'accepted with three players'); u.off = { p2: 1 }; u.p('p2').seen = 0; u.nextOpen();
  eq(u.p('p1').fz, 0, 'one eligible player would remain: freeze lifted'); eq(u.p('p0').pu.fz, 1, 'and the power returned to its owner');
  // penalty and freeze together
  const pz = world(4); pz.start(); pz.p('p1').pen = 2; eq(pz.pw('p0', 'fz', 'p1').ok, 1, 'a penalised player can also be frozen'); pz.nextOpen();
  ok(pz.p('p1').fz === 1 && pz.p('p1').bq === 1 && pz.p('p1').pen === 1, 'both effects apply and the penalty question is consumed');
  pz.take('p2', false); eq(pz.buzz('p1'), 'frozen', 'frozen beats the reopen allowance'); eq(pz.buzz('p3'), 'ok', 'others keep playing');
  const pe = world(3); pe.start(); pe.p('p2').pen = 2; eq(pe.pw('p0', 'fz', 'p1').why, 'cap', 'refused when fewer than two players would be able to take the first buzz');
}

console.log('D) immunity');
{
  let w = world(4); w.start();
  eq(w.pw('p1', 'im').ok, 1, 'immunity switched on in advance'); eq(w.pw('p1', 'im').why, 'active', 'already on'); ok((w.row('p1')[10] & 2) === 2, 'state flag set');
  eq(w.pw('p1', 'x2').ok, 1, 'immunity does not use the one-power slot');
  let r = w.pw('p0', 'fz', 'p1'); ok(r.ok === 1 && r.blocked === 1, 'immunity first, freeze second: blocked');
  eq(w.p('p0').pu.fz, 0, 'the blocked attack is spent'); eq(w.p('p1').imOn, 0, 'immunity is spent by blocking'); w.take('p2', true); w.nextOpen(); eq(w.p('p1').fz, 0, 'target not frozen');
  // other order: freeze accepted first, immunity later does not undo it
  w = world(4); w.start(); eq(w.pw('p0', 'fz', 'p1').ok, 1, 'freeze accepted first'); eq(w.pw('p1', 'im').ok, 1, 'immunity switched on afterwards');
  w.take('p2', true); w.nextOpen(); eq(w.p('p1').fz, 1, 'an effect already accepted is not cancelled'); eq(w.p('p1').imOn, 1, 'immunity stays for a later effect');
  // immunity against a new penalty
  w = world(3); w.start(); w.pw('p0', 'im'); w.p('p0').fs = 2; w.p('p0').s = 300; w.take('p0', false);
  eq(w.p('p0').pen, 0, 'new penalty blocked'); eq(w.p('p0').imOn, 0, 'immunity spent'); eq(w.p('p0').fs, 0, 'warning count restarts'); eq(w.G().ev[0].imm, 1, 'reported'); eq(w.p('p0').s, 300 - w.R.pts[w.E.curQ().lv], 'points already lost are not returned');
  // immunity does not block a steal
  w = world(3); w.start(); w.take('p0', true); w.nextOpen(); w.p('p1').s = 200; w.pw('p1', 'im'); r = w.pw('p0', 'st', 'p1'); ok(r.ok === 1 && r.amt === 50 && w.p('p1').imOn === 1, 'steal is not a blockable effect');
}

console.log('E) second chance');
{
  let w = world(3); w.start(); w.p('p0').s = 500;
  eq(w.pw('p0', 'sc').why, 'noneed', 'not needed before a wrong answer');
  w.take('p0', false); eq(w.G().ph, 'open', 'question reopened'); eq(w.buzz('p0'), 'used', 'locked after a wrong answer');
  eq(w.pw('p0', 'sc').ok, 1, 'second chance returns the player to the question'); eq(w.buzz('p0'), 'ok', 'second attempt taken'); eq(w.p('p0').pu.sc, 0, 'power spent');
  w.ans('p0', false); eq(w.pw('p0', 'sc').why, 'none', 'no third attempt'); eq(w.G().att, 2, 'attempts counted normally'); w.take('p1', false); eq(w.G().ph, 'reveal', 'three tries in total, then reveal');
  // during another player's attempt: does not take the right, becomes eligible afterwards
  w = world(3); w.start(); w.take('p0', false); w.buzz('p1'); eq(w.pw('p0', 'sc').ok, 1, 'activated while another player holds the question');
  eq(w.G().who, 'p1', 'the holder keeps the right'); eq(w.G().ph, 'ans', 'no pause, no reset of the holder timer'); w.ans('p1', false); eq(w.buzz('p0'), 'ok', 'eligible in the next window');
  eq(w.pw('p0', 'sc').why, 'none', 'cannot be used twice');
  // refund when the question ends before the extra attempt
  w = world(3); w.start(); w.take('p0', false); w.buzz('p1'); w.pw('p0', 'sc'); eq(w.p('p0').pu.sc, 0, 'held as used'); w.ans('p1', true); w.nextOpen(); eq(w.p('p0').pu.sc, 1, 'returned: the extra attempt never happened');
  // after the question ended
  w = world(3); w.start(); w.take('p0', false); w.take('p1', true); eq(w.pw('p0', 'sc').why, 'ended', 'unusable once the question is over'); eq(w.p('p0').pu.sc, 1, 'and not spent');
  // prepared while holding the right
  w = world(3); w.start(); w.buzz('p0'); let r = w.pw('p0', 'sc'); ok(r.ok === 1 && r.armed === 1, 'prepared before the answer'); eq(w.p('p0').pu.sc, 1, 'not spent yet');
  w.ans('p0', false); eq(w.p('p0').lk, 0, 'wrong answer does not lock the player'); eq(w.G().ph, 'open', 'question reopens'); eq(w.buzz('p0'), 'ok', 'takes the extra attempt'); eq(w.p('p0').pu.sc, 0, 'spent now');
  w.ans('p0', false); eq(w.p('p0').lk, 1, 'locked after the second wrong answer'); eq(w.pw('p0', 'sc').why, 'none', 'no third attempt');
  w = world(3); w.start(); w.buzz('p0'); w.pw('p0', 'sc'); w.ans('p0', true); w.nextOpen(); eq(w.p('p0').pu.sc, 1, 'prepared but answered right: power kept');
  w = world(3); w.start(); w.take('p1', false); w.take('p2', false); w.buzz('p0'); w.pw('p0', 'sc'); w.ans('p0', false); eq(w.G().ph, 'reveal', 'third try ends the question anyway'); w.nextOpen(); eq(w.p('p0').pu.sc, 1, 'power not wasted on a question that was over');
  w = world(4); w.start(); w.pw('p0', 'fz', 'p1'); w.take('p2', true); w.nextOpen(); w.take('p3', false); eq(w.pw('p1', 'sc').why, 'inelig', 'frozen player cannot use it');
  w = world(3, { rules: { puUses: 2 } }); w.start(); w.p('p0').s = 500; w.take('p0', false); w.pw('p0', 'sc'); w.take('p0', false);
  { const r3 = w.pw('p0', 'sc'); ok(!r3.ok && (r3.why === 'one' || r3.why === 'once'), 'even with two uses per match there is no third attempt on one question'); eq(w.p('p0').pu.sc, 1, 'the second use is kept for another question'); eq(w.buzz('p0'), 'used', 'and the player stays locked'); }
}

console.log('F) steal');
{
  let w = world(4); w.start(); w.p('p1').s = 500; w.G().led.push({ k: 'seed1', id: 'p1', d: 500, why: 'seed' });
  eq(w.pw('p0', 'st', 'p1').why, 'early', 'only after a correct answer of your own'); w.take('p0', true);
  const before = total(w); let r = w.pw('p0', 'st', 'p1'); ok(r.ok === 1 && r.amt === 50, 'steals 50'); eq(w.p('p0').s, 150, 'thief +50'); eq(w.p('p1').s, 450, 'target -50');
  eq(total(w), before, 'points are moved, never created'); ok(ledgerOK(w), 'ledger has both sides'); eq(w.pw('p0', 'st', 'p2').why, 'none', 'one use');
  eq(w.G().led.filter(e => e.why === 'steal').length, 2, 'one transfer = two ledger lines');
  // several thieves on a low balance, in arrival order
  w = world(5); w.start(); w.take('p0', true); w.nextOpen(); w.take('p1', true); w.nextOpen(); w.take('p2', true); w.nextOpen();
  w.p('p3').s = 30; w.p('p4').s = 400; w.G().led.push({ k: 'seed3', id: 'p3', d: 30, why: 'seed' }, { k: 'seed4', id: 'p4', d: 400, why: 'seed' });
  r = w.pw('p0', 'st', 'p3'); ok(r.ok === 1 && r.amt === 30, 'first thief gets what is there: 30');
  r = w.pw('p1', 'st', 'p3'); eq(r.why, 'zero', 'second thief finds nothing'); eq(w.p('p1').pu.st, 1, 'and keeps the power'); eq(w.p('p3').s, 0, 'target never goes below zero');
  r = w.pw('p1', 'st', 'p4'); ok(r.ok === 1 && r.amt === 50, 'and may choose another target');
  eq(w.pw('p2', 'st', 'p2').why, 'target', 'cannot steal from yourself'); ok(ledgerOK(w), 'ledger consistent after several steals');
  // not multiplied by double
  w = world(3); w.start(); w.take('p0', true); w.nextOpen(); w.p('p1').s = 300; w.pw('p0', 'x2'); eq(w.pw('p0', 'st', 'p1').why, 'one', 'one active power per question'); w.nextOpen(); eq(w.pw('p0', 'st', 'p1').amt, 50, 'steal is always at most 50');
}

console.log('G) repeated, simultaneous and late requests');
{
  const w = world(4); w.start(); w.take('p0', true); w.nextOpen(); w.p('p1').s = 300;
  const a = w.E.power(w.t, 'p0', 'req-1', 'st', 'p1'), b = w.E.power(w.t, 'p0', 'req-1', 'st', 'p1'), c = w.E.power(w.t + 5000, 'p0', 'req-1', 'st', 'p1');
  ok(a === b && b === c && a.ok === 1, 'the same request id returns the first result, even after a reconnect'); eq(w.p('p1').s, 250, 'executed once'); eq(w.p('p0').pu.st, 0, 'power used once');
  eq(w.G().pe.filter(e => e.r === 'req-1').length, 1, 'one event recorded');
  // 20 different powers in the same instant
  const m = world(20, { seed: 3 }); m.E.state().players.forEach((p, i) => { p.sel = i % 2 ? ['x2', 'sc', 'im'] : ['fz', 'st', 'im']; }); m.start(); m.take('p0', true); m.nextOpen();
  const who = m.G().who, ph = m.G().ph; let okN = 0;
  for (let i = 0; i < 20; i++) { const res = m.E.power(m.t, 'p' + i, 'burst' + i, ['im', 'x2', 'fz', 'st', 'sc'][i % 5], 'p' + ((i + 1) % 20)); if (res.ok) okN++; }
  ok(okN > 0 && m.G().who === who && m.G().ph === ph, '20 power requests in one instant: processed in order, state stays consistent');
  ok(m.G().players.every(p => ['x2', 'fz', 'sc', 'im', 'st'].every(k => p.pu[k] === 0 || p.pu[k] === 1)), 'no power count leaves 0..1'); ok(m.G().fzq.length <= 5, 'freeze cap respected');
  eq(m.pw('p1', 'bad').why, 'bad', 'unknown power refused'); eq(m.E.power(m.t, 'ghost', 'x', 'im').why, 'noplayer', 'unknown player refused');
  m.E.control(m.t, 'pause'); eq(m.pw('p3', 'im').why, 'paused', 'nothing while paused'); m.E.control(m.t, 'resume');
  m.E.control(m.t, 'end'); eq(m.pw('p3', 'im').why, 'phase', 'nothing after the match');
}

console.log('H) full matches and seeded fuzz with powers');
{
  [2, 10, 20].forEach(n => {
    const r = rng(n), w = world(n, { rules: { goldN: 1, x2N: 1 }, seed: n }); w.E.control(w.t, 'start');
    let guard = 0;
    while (w.G().ph !== 'end' && guard++ < 400000) {
      const G = w.G(), id = 'p' + Math.floor(r() * n);
      if (r() < 0.05) w.pw(id, ['x2', 'fz', 'sc', 'im', 'st'][Math.floor(r() * 5)], 'p' + Math.floor(r() * n));
      if (G.ph === 'open' && r() < 0.2) w.buzz(id);
      else if (G.ph === 'ans' && r() < 0.3) w.E.answer(w.t, G.who, G.qi, r() < 0.5 ? w.right() : Math.floor(r() * 4));
      w.adv(100);
    }
    eq(w.G().ph, 'end', n + ' players with powers: match reaches the end'); ok(ledgerOK(w), n + ' players with powers: ledger consistent, nothing negative');
  });
  let bad = 0, stuck = 0, lost = 0, events = 0;
  for (let seed = 1; seed <= 250; seed++) {
    const r = rng(seed * 31), n = 2 + Math.floor(r() * 19), w = world(n, { rules: { goldN: 1, x2N: 1 }, seed }); w.E.control(w.t, 'len', ['s', 'm', 'l'][seed % 3]); w.E.control(w.t, 'start');
    let lastQ = -1;
    for (let step = 0; step < 500; step++) {
      const G = w.G(), x = r(), id = 'p' + Math.floor(r() * (n + 1));
      const who = G.who, ph = G.ph;
      if (x < 0.25) { w.E.power(w.t, id, r() < 0.15 ? 'dup' : 'f' + seed + '-' + step, ['x2', 'fz', 'sc', 'im', 'st', 'zz'][Math.floor(r() * 6)], 'p' + Math.floor(r() * (n + 1)), r() < 0.1 ? G.qi - 1 : undefined); if (G.who !== who || G.ph !== ph) lost++; }
      else if (x < 0.50) w.E.buzz(w.t, id, G.qi, G.att);
      else if (x < 0.70) w.E.answer(w.t, G.who || id, G.qi, Math.floor(r() * 5) - 1);
      else if (x < 0.73) w.E.control(w.t, ['pause', 'resume', 'skip'][Math.floor(r() * 3)]);
      else { w.t += Math.floor(r() * 3000); if (r() < 0.85) w.ping(); w.E.tick(w.t); }
      events++;
      const g = w.G(), sum = {}; let good = true;
      g.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; });
      g.players.forEach(p => { if (p.s < 0 || (sum[p.id] || 0) !== p.s) good = false; ['x2', 'fz', 'sc', 'im', 'st'].forEach(k => { if (!(p.pu[k] === 0 || p.pu[k] === 1)) good = false; }); if (p.fz && g.who === p.id) good = false; });
      if (g.qi !== lastQ) { lastQ = g.qi; const fr = g.players.filter(p => p.fz).length; if (fr > Math.max(1, Math.floor(n * 0.25)) || (n <= 2 && fr > 0)) good = false; }
      if (!good) { bad++; if (bad < 4) console.log('  invariant broken, seed ' + seed + ' step ' + step); }
    }
    w.E.control(w.t, 'resume'); let g2 = 0; while (w.G().ph !== 'end' && g2++ < 40000) { w.t += 500; w.E.tick(w.t); }
    if (w.G().ph !== 'end') stuck++;
  }
  eq(bad, 0, 'no invariant broken in 250 fuzz runs (' + events + ' events): scores = ledger, nothing negative, power counts 0..1, freeze cap, frozen player never holds');
  eq(lost, 0, 'no power request ever took away or changed an earned right to answer'); eq(stuck, 0, 'no room stuck');
}

console.log('I) powers and a question that is replaced because nobody buzzed');
{
  const silent = w => { w.to('open'); w.adv((w.E.curQ().openMs || w.R.open[w.E.curQ().lv]) + 200); w.to('show'); };      // nobody buzzes; the replacement appears
  // an armed double is neither spent nor lost, and may be armed again on the replacement
  let w = world(3, { extra: true }); w.start(); eq(w.pw('p0', 'x2').ok, 1, 'double armed'); const n0 = w.G().qi;
  silent(w); eq(w.G().qi, n0, 'same number'); eq(w.G().rp, 1, 'replaced'); eq(w.p('p0').pu.x2, 1, 'the double was not spent'); ok((w.row('p0')[10] & 4) === 0, 'and is no longer armed');
  eq(w.pw('p0', 'x2').ok, 1, 'it can be armed again on the replacement: one power per question, and this is another question');
  w.to('open'); w.take('p0', true); eq(w.p('p0').s, 200, 'and doubles the replacement'); eq(w.p('p0').pu.x2, 0, 'spent now');
  // the limit still holds inside one question
  w = world(3, { extra: true }); w.start(); w.take('p0', true); w.nextOpen(); w.p('p1').s = 300;
  eq(w.pw('p0', 'st', 'p1').ok, 1, 'steal used'); eq(w.pw('p0', 'x2').why, 'one', 'second power in the same question refused');
  silent(w); eq(w.pw('p0', 'x2').ok, 1, 'allowed on the replacement');
  // a freeze covers the next question shown, replaced or not
  w = world(4, { extra: true }); w.start(); eq(w.pw('p0', 'fz', 'p1').ok, 1, 'freeze accepted'); w.take('p2', true); w.nextOpen(); eq(w.p('p1').fz, 1, 'frozen in the next question');
  const n1 = w.G().qi; eq(w.buzz('p1'), 'frozen', 'cannot buzz'); silent(w); ok(w.G().qi === n1 && w.G().rp === 1, 'nobody buzzed: replaced');
  eq(w.p('p1').fz, 0, 'the freeze does not carry to the replacement'); w.to('open'); eq(w.buzz('p1'), 'ok', 'the player buzzes again'); eq(w.p('p0').pu.fz, 0, 'the freeze was used up');
  // a freeze asked for during the question that gets replaced applies to its replacement
  w = world(4, { extra: true }); w.start(); eq(w.pw('p0', 'fz', 'p3').ok, 1, 'freeze for the next question'); silent(w); eq(w.p('p3').fz, 1, 'the replacement is the next question'); w.to('open'); eq(w.buzz('p3'), 'frozen', 'frozen there');
  // second chance and steal keep working on a replacement; the ledger stays exact
  w = world(3, { extra: true }); w.start(); silent(w); w.to('open'); w.p('p0').s = 0; w.take('p0', false); eq(w.G().ph, 'open', 'wrong on the replacement reopens it');
  eq(w.pw('p0', 'sc').ok, 1, 'second chance on a replacement'); w.take('p0', true); eq(w.p('p0').s, 100, 'and the second try pays'); ok(ledgerOK(w), 'ledger equals scores');
}

console.log('J) the game as it ships: doubling, freeze and immunity only, and scores that go below zero');
{
  const ship = (n, o) => world(n, Object.assign({ ship: true }, o || {}));
  // who gets what
  let w = ship(3); w.start(); ok(w.G().players.every(p => uses(p) === '11010'), 'every player has doubling, freeze and immunity, and neither second chance nor steal'); eq(w.G().puMode, 'all', 'mode all');
  eq(JSON.stringify(w.row('p0')[9]), '[1,1,-1,1,-1]', 'phones are told that second chance and steal were not handed out (-1), so they do not show them');
  let S = w.E.view(w.t); eq(S.pu[5], 1 | 2 | 8, 'the view names the powers of the game'); eq(S.pu[3], 99, 'and puts the threshold for choosing powers out of reach: there is nothing to choose');
  w = ship(15); w.start(); eq(w.G().puMode, 'all', '15 players: still no choosing'); ok(w.G().players.every(p => uses(p) === '11010'), 'the same three for everyone');
  w = ship(20); w.G().players.forEach((p, i) => { p.sel = i % 2 ? ['x2', 'sc', 'im'] : ['fz', 'st', 'im']; }); w.start(); ok(w.G().players.every(p => uses(p) === '11010'), '20 players with choices left over from an older game: the same three');
  w = ship(12); eq(w.E.select(w.t, 'p0', ['x2', 'sc', 'im']), 'bad', 'a choice naming a power that is not in the game is refused');
  w = ship(3); w.start(); w.E.join(w.t, 'late', 'متأخر'); eq(uses(w.p('late')), '11010', 'a player who joins after the start gets the same three'); eq(w.p('late').s, 0, 'and starts at zero');
  w = ship(15); w.start(); w.E.join(w.t, 'late', 'متأخر'); eq(uses(w.p('late')), '11010', 'also in a game of more than ten players');
  w = ship(3, { rules: { pu: 1 } }); w.E.control(w.t, 'pu', 0); w.start(); ok(w.G().players.every(p => uses(p) === '00000'), 'powers switched off by the leader: none');
  // the two removed powers cannot be used
  w = ship(3); w.start(); w.take('p0', true); w.nextOpen(); w.p('p1').s = 300; w.G().led.push({ k: 'seed1', id: 'p1', d: 300, why: 'seed' });
  let before = JSON.stringify(w.G().players.map(p => [p.s, p.pu])), r = w.pw('p0', 'st', 'p1');
  eq(r.ok, 0, 'steal refused'); eq(r.why, 'none', 'because the player has none'); w.take('p2', false); r = w.pw('p2', 'sc'); eq(r.ok, 0, 'second chance refused'); eq(r.why, 'none', 'because the player has none');
  eq(w.p('p2').lk, 1, 'the player who answered wrongly stays out of the question'); eq(w.p('p0').s, 100, 'nothing moved to the thief'); eq(w.p('p1').s, 300, 'nothing taken from the target');
  ok(!w.G().led.some(e => e.why === 'steal'), 'no steal in the ledger'); ok(ledgerOK(w), 'ledger equals scores');
  ok(before.indexOf('"sc":0') > 0 && before.indexOf('"st":0') > 0, 'their counts are zero from the start');
  // the three that stay work as before, with scores below zero
  w = ship(3); w.start(); eq(w.pw('p0', 'x2').ok, 1, 'doubling armed'); w.take('p0', true); eq(w.p('p0').s, 200, 'right answer with doubling: 200');
  w.nextOpen(); w = ship(3); w.start(); eq(w.pw('p0', 'x2').ok, 1, 'doubling armed at zero'); w.take('p0', false); eq(w.p('p0').s, -100, 'wrong answer with doubling at zero: the plain value is lost, below zero'); eq(w.p('p0').pu.x2, 0, 'and the doubling is spent');
  w = ship(4); w.start(); eq(w.pw('p0', 'fz', 'p1').ok, 1, 'freeze accepted'); w.take('p2', true); w.nextOpen(); eq(w.buzz('p1'), 'frozen', 'the frozen player cannot buzz in the next question');
  w = ship(4); w.start(); eq(w.pw('p1', 'im').ok, 1, 'immunity switched on'); r = w.pw('p0', 'fz', 'p1'); ok(r.ok === 1 && r.blocked === 1, 'it blocks the freeze'); w.take('p2', true); w.nextOpen(); eq(w.buzz('p1'), 'ok', 'and the player buzzes');
  w = ship(3); w.start(); eq(w.pw('p0', 'im').ok, 1, 'immunity on');
  for (let i = 0; i < 3; i++) { w.take('p0', false); if (i < 2) w.nextOpen(); }
  eq(w.p('p0').s, -300, 'three wrong first buzzes from zero: -300'); eq(w.p('p0').pen, 0, 'the immunity blocks the ban'); eq(w.p('p0').imOn, 0, 'and is used up');
  w.nextOpen(); for (let i = 0; i < 3; i++) { w.take('p0', false); if (i < 2) w.nextOpen(); }
  eq(w.p('p0').s, -600, 'three more: -600, the score keeps going down'); eq(w.p('p0').pen, 3, 'and now the ban holds'); ok(ledgerOK(w), 'ledger equals scores');
  eq(w.E.view(w.t).ps.find(x => x[0] === 'p0')[2], -600, 'phones are sent the negative score');
  // a game saved by the build before (five powers handed out) goes on under the new rules: its powers stay, the floor is gone, and the next game has three
  const old = world(3); old.start(); old.take('p0', true); old.nextOpen(); old.p('p1').s = 300; old.G().led.push({ k: 'seed2', id: 'p1', d: 300, why: 'seed' });
  w = ship(3, { state: JSON.parse(JSON.stringify(old.G())), t0: old.t }); w.ping();
  eq(JSON.stringify(w.row('p0')[9]), '[1,1,1,1,1]', 'saved game: the five powers it handed out are still shown'); eq(w.pw('p0', 'st', 'p1').ok, 1, 'and still work in that game');
  eq(w.p('p0').s, 150, 'steal moved 50'); w.take('p2', false); eq(w.p('p2').s, -100, 'the new rule applies at once: a wrong answer at zero goes below zero'); eq(w.pw('p2', 'sc').ok, 1, 'second chance of the saved game works');
  ok(ledgerOK(w), 'ledger equals scores'); w.E.control(w.t, 'end'); w.E.control(w.t, 'start'); w.to('open');
  ok(w.G().players.every(p => uses(p) === '11010'), 'the next game hands out the three'); ok(w.G().players.every(p => p.s === 0), 'and starts at zero');
  // a set of four (the three and steal brought back): above ten players each picks three of the four, and whoever does not pick still gets three
  const four = (n, o) => world(n, Object.assign({ ship: true, rules: { pus: ['x2', 'fz', 'im', 'st'] } }, o || {}));
  w = four(3); w.start(); ok(w.G().players.every(p => uses(p) === '11011'), 'a set of four, three players: everyone gets the four'); eq(w.E.view(w.t).pu[5], 1 | 2 | 8 | 16, 'the view names the four');
  w = four(12); eq(w.E.view(w.t).pu[3], 10, 'a set of four: the threshold for choosing is back at ten players');
  eq(w.E.select(w.t, 'p1', ['fz', 'im', 'st']), 'ok', 'three of the four accepted'); eq(w.E.select(w.t, 'p2', ['x2', 'sc', 'im']), 'bad', 'second chance is not in this set: refused');
  w.start(); eq(w.G().puMode, 'pick', '12 players: choosing'); eq(uses(w.p('p1')), '01011', 'the chosen three'); eq(uses(w.p('p0')), '11010', 'no choice made: doubling, immunity and the next power of the set, never one outside it');
  ok(w.G().players.every(p => PUK_N(p) === 3), 'everyone has exactly three');
  // the two removed powers, if they are ever brought back, next to scores below zero: nothing is taken from a balance at or below zero, and a target is never pushed below it
  const back = (n, o) => world(n, Object.assign({ ship: true, rules: { pus: ['x2', 'fz', 'sc', 'im', 'st'] } }, o || {}));
  w = back(3); w.start(); w.take('p0', true); w.nextOpen(); w.take('p1', false); eq(w.p('p1').s, -100, 'five powers, no floor: a wrong answer at zero gives -100');
  r = w.pw('p0', 'st', 'p1'); eq(r.why, 'zero', 'steal from a balance below zero: refused'); eq(w.p('p0').pu.st, 1, 'and not spent'); eq(w.p('p1').s, -100, 'the balance below zero is untouched');
  eq(w.pw('p1', 'sc').ok, 1, 'second chance after a wrong answer below zero'); w.take('p1', true); eq(w.p('p1').s, 0, 'and the second try pays its 100: back at zero');
  w.nextOpen(); w.p('p2').s = 30; w.G().led.push({ k: 'seed3', id: 'p2', d: 30, why: 'seed' }); r = w.pw('p0', 'st', 'p2'); eq(r.amt, 30, 'steal takes what is there'); eq(w.p('p2').s, 0, 'and stops at zero'); ok(ledgerOK(w), 'ledger equals scores');
  // full matches and fuzz under the shipped rules
  [2, 10, 20].forEach(n => {
    const rr = rng(n + 40), m = ship(n, { rules: { goldN: 1, x2N: 1 }, seed: n }); m.E.control(m.t, 'start');
    let guard = 0;
    while (m.G().ph !== 'end' && guard++ < 400000) {
      const G = m.G(), id = 'p' + Math.floor(rr() * n);
      if (rr() < 0.05) m.pw(id, ['x2', 'fz', 'sc', 'im', 'st'][Math.floor(rr() * 5)], 'p' + Math.floor(rr() * n));
      if (G.ph === 'open' && rr() < 0.2) m.buzz(id);
      else if (G.ph === 'ans' && rr() < 0.3) m.E.answer(m.t, G.who, G.qi, rr() < 0.5 ? m.right() : Math.floor(rr() * 4));
      m.adv(100);
    }
    eq(m.G().ph, 'end', n + ' players, shipped rules: match reaches the end'); ok(ledgerOK(m), n + ' players, shipped rules: ledger equals scores');
    ok(!m.G().led.some(e => e.why === 'steal'), n + ' players: no steal ever happened');
  });
  let bad = 0, stuck = 0, lost = 0, events = 0, neg = 0, low = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const rr = rng(seed * 57), n = 2 + Math.floor(rr() * 19), m = ship(n, { rules: { goldN: 1, x2N: 1 }, seed }); m.E.control(m.t, 'len', ['s', 'm', 'l'][seed % 3]); m.E.control(m.t, 'start');
    let lastQ = -1;
    for (let step = 0; step < 500; step++) {
      const G = m.G(), x = rr(), id = 'p' + Math.floor(rr() * (n + 1)), who = G.who, ph = G.ph;
      if (x < 0.25) { m.E.power(m.t, id, rr() < 0.15 ? 'dup' : 'f' + seed + '-' + step, ['x2', 'fz', 'sc', 'im', 'st', 'zz'][Math.floor(rr() * 6)], 'p' + Math.floor(rr() * (n + 1)), rr() < 0.1 ? G.qi - 1 : undefined); if (G.who !== who || G.ph !== ph) lost++; }
      else if (x < 0.50) m.E.buzz(m.t, id, G.qi, G.att);
      else if (x < 0.70) m.E.answer(m.t, G.who || id, G.qi, Math.floor(rr() * 5) - 1);
      else if (x < 0.73) m.E.control(m.t, ['pause', 'resume', 'skip'][Math.floor(rr() * 3)]);
      else { m.t += Math.floor(rr() * 3000); if (rr() < 0.85) m.ping(); m.E.tick(m.t); }
      events++;
      const g = m.G(), sum = {}; let good = true;
      g.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; if (e.why === 'steal') good = false; });
      g.players.forEach(p => { if ((sum[p.id] || 0) !== p.s) good = false; if (p.pu.sc !== 0 || p.pu.st !== 0 || p.scq || p.scArm) good = false; ['x2', 'fz', 'im'].forEach(k => { if (!(p.pu[k] === 0 || p.pu[k] === 1)) good = false; }); if (p.fz && g.who === p.id) good = false; });
      if (g.qi !== lastQ) { lastQ = g.qi; const fr = g.players.filter(p => p.fz).length; if (fr > Math.max(1, Math.floor(n * 0.25)) || (n <= 2 && fr > 0)) good = false; }
      if (!good) { bad++; if (bad < 4) console.log('  invariant broken, seed ' + seed + ' step ' + step); }
    }
    if (m.G().players.some(p => p.s < 0)) neg++;
    if (m.G().players.some(p => p.s <= -500)) low++;
    m.E.control(m.t, 'resume'); let g2 = 0; while (m.G().ph !== 'end' && g2++ < 40000) { m.t += 500; m.E.tick(m.t); }
    if (m.G().ph !== 'end') stuck++;
  }
  eq(bad, 0, 'no invariant broken in 200 fuzz runs under the shipped rules (' + events + ' events): scores = ledger, no steal, no second chance, power counts 0..1, freeze cap, frozen player never holds');
  eq(lost, 0, 'no power request took away an earned right to answer'); eq(stuck, 0, 'no room stuck');
  ok(neg > 150 && low > 5, 'scores do go below zero in these runs (in ' + neg + ' of 200), and far below (-500 or less in ' + low + ')');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
