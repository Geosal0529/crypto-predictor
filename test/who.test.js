// «من يلعب؟», the age range and the head start of the young players, in the engine. Run: node test/who.test.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(process.env.ENGINE_SRC || path.join(__dirname, '../src/engine.js'), 'utf8');
const { makeEngine, RULES, LENS, MODES, MODEK } = new Function(src + '\nreturn { makeEngine: makeEngine, RULES: RULES, LENS: LENS, MODES: MODES, MODEK: MODEK };')();
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
const eq = (a, b, name) => ok(a === b, name + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
function world(opts = {}) {
  let n = 0, lastOpt = null;
  const build = (len, opt) => { const L = LENS[len], qs = []; lastOpt = opt; [['e', 0], ['m', 1], ['h', 2]].forEach(([k, lv]) => { for (let i = 0; i < L[k]; i++) { n++; qs.push({ id: 'q' + n, lv, c: 'cat', q: 'Q' + n, o: ['a', 'b', 'c', 'd'], ok: n % 4 }); } }); return qs; };
  const E = makeEngine({ room: 'ABCDE', rules: Object.assign({}, RULES, { goldN: 0, x2N: 0, qt: 0, at: 0 }, opts.rules || {}), build, speed: opts.speed || 1, state: opts.state });
  const w = { E, t: 1000000, opt: () => lastOpt, G: () => E.state() };
  w.step = ms => { const end = w.t + ms; while (w.t < end) { w.t += 50; if (w.t % 2000 < 50) E.state().players.forEach(p => E.seen(w.t, p.id)); E.tick(w.t); } };
  w.to = (ph, max = 300000) => { const end = w.t + max; while (E.state().ph !== ph && w.t < end) w.step(50); return E.state().ph === ph; };
  w.join = ids => ids.forEach(id => E.join(w.t, id, id.toUpperCase()));
  w.flag = id => { const p = E.view(w.t).ps.filter(x => x[0] === id)[0]; return p ? (p[10] & 128) : -1; };
  return w;
}

console.log('1) the six choices and their age ranges');
{
  eq(MODEK.join(), 'grp,dad,mom,par,rel,sib', 'six choices, the group first');
  ok(MODEK.every(k => MODES[k] && MODES[k].n && MODES[k].a[0] >= MODES[k].lo && MODES[k].a[1] <= MODES[k].hi && MODES[k].a[0] <= MODES[k].a[1]), 'each has a name and a first range inside its limits');
  eq(MODES.grp.a.join('-'), '20-50', 'the group starts at 20 to 50, as the owner asked');
  ok(['dad', 'mom', 'par', 'rel', 'sib'].every(k => MODES[k].lo === 5 && MODES[k].hi === 17), 'the children\'s choices take ages 5 to 17');
  const w = world(); w.join(['a', 'b']);
  let cf = w.E.view(w.t).cf;
  ok(cf[8] === 'grp' && cf[9] === 20 && cf[10] === 50 && cf[11] === 1, 'a new room: group, 20 to 50, head start allowed');
  w.E.control(w.t, 'md', 'dad'); cf = w.E.view(w.t).cf;
  ok(cf[8] === 'dad' && cf[9] === 8 && cf[10] === 10, 'choosing «ولد مع أبيه» sets its first range, 8 to 10');
  w.E.control(w.t, 'md', 'nope'); eq(w.G().md, 'dad', 'an unknown choice is ignored');
  w.E.control(w.t, 'a0', 6); w.E.control(w.t, 'a1', 7); ok(w.G().a0 === 6 && w.G().a1 === 7, 'the range is set by its two ends');
  w.E.control(w.t, 'md', 'dad'); ok(w.G().a0 === 6 && w.G().a1 === 7, 'choosing the same choice again keeps the ages already set');
  eq(w.E.view(w.t).cf[12], 5, 'the settings carry the head start of this range: 5 seconds for a child of 6');
  w.E.control(w.t, 'a0', 8); w.E.control(w.t, 'a1', 10); eq(w.E.view(w.t).cf[12], 4, '4 seconds for 8 to 10');
  w.E.control(w.t, 'hs', 0); eq(w.E.view(w.t).cf[12], 0, 'none when the head start is switched off'); w.E.control(w.t, 'hs', 1);
  w.E.control(w.t, 'a0', 6); w.E.control(w.t, 'a1', 7);
  w.E.control(w.t, 'a0', 9); ok(w.G().a0 === 9 && w.G().a1 === 9, '«من» above «إلى» pulls «إلى» up with it');
  w.E.control(w.t, 'a1', 5); ok(w.G().a0 === 5 && w.G().a1 === 5, '«إلى» below «من» pulls «من» down with it');
  w.E.control(w.t, 'a0', 4); w.E.control(w.t, 'a1', 18); w.E.control(w.t, 'a1', 'x'); ok(w.G().a0 === 5 && w.G().a1 === 5, 'ages outside 5 to 17 are refused for a children\'s choice');
  w.E.control(w.t, 'a1', 17); eq(w.G().a1, 17, '17 is allowed');
  w.E.control(w.t, 'md', 'grp'); ok(w.G().a0 === 20 && w.G().a1 === 50, 'back to the group: 20 to 50 again');
  w.E.control(w.t, 'a0', 12); eq(w.G().a0, 20, 'a group does not go below 13');
  w.E.control(w.t, 'a0', 13); w.E.control(w.t, 'a1', 99); ok(w.G().a0 === 13 && w.G().a1 === 99, 'a group takes 13 to 99');
  // the parents' questions: in by default, switched off and on before the game only
  ok(w.G().my === 1 && w.E.view(w.t).cf[13] === 1, 'the parents\' questions go into the game unless switched off');
  w.E.control(w.t, 'my', 0); ok(w.G().my === 0 && w.E.view(w.t).cf[13] === 0, 'the leader switches them off');
  w.E.control(w.t, 'md', 'sib'); eq(w.E.view(w.t).cf[12], 3, 'siblings of 6 to 12: 3 seconds');
  w.E.control(w.t, 'start');
  ok(w.opt() && w.opt().md === 'sib' && w.opt().a0 === 6 && w.opt().a1 === 12 && w.opt().mix === 'mix', 'the bank is asked for questions for that choice and range');
  eq(w.opt().my, 0, 'and told that the parents\' questions stay out');
  w.E.control(w.t, 'my', 1); eq(w.G().my, 0, 'the switch does not move while a game runs');
  w.E.control(w.t, 'md', 'grp'); w.E.control(w.t, 'a0', 9); w.E.control(w.t, 'hs', 0);
  ok(w.G().md === 'sib' && w.G().a0 === 6 && w.G().hsOn === 1, 'nothing of this changes while a game runs');
  w.E.control(w.t, 'end'); w.E.control(w.t, 'hs', 0); eq(w.G().hsOn, 0, 'after the game the head start can be switched off');
  w.E.control(w.t, 'my', 1); w.E.control(w.t, 'start'); eq(w.opt().my, 1, 'switched on again after the game, the next game is told so'); w.E.control(w.t, 'end');
  const old = JSON.parse(JSON.stringify(w.G())); delete old.md; delete old.a0; delete old.a1; delete old.hsOn;
  const E2 = makeEngine({ room: 'ABCDE', rules: RULES, build: () => [], state: old });
  ok(E2.state().md === 'grp' && E2.state().a0 === 20 && E2.state().a1 === 50 && E2.state().hsOn === 1, 'a state saved by an older version is completed: group, 20 to 50');
}

console.log('2) «من الصغار»: each player says so from the phone');
{
  const w = world(); w.join(['a', 'b', 'c']);
  eq(w.E.kid(w.t, 'zz', 1), 'noplayer', 'a stranger cannot');
  ok(w.flag('a') === 0 && w.flag('b') === 0, 'nobody is young until they say so');
  eq(w.E.kid(w.t, 'a', 1), 'ok', 'in the lobby');
  ok(w.flag('a') === 128 && w.flag('b') === 0, 'the state carries the mark for that player only');
  w.E.kid(w.t, 'a', 0); eq(w.flag('a'), 0, 'and back');
  w.E.kid(w.t, 'a', 1);
  w.E.control(w.t, 'md', 'dad'); w.E.control(w.t, 'start'); w.to('show');
  eq(w.E.kid(w.t, 'b', 1), 'phase', 'not while a question is shown');
  w.to('open'); eq(w.E.kid(w.t, 'b', 1), 'phase', 'nor while it is open');
  eq(w.flag('b'), 0, 'the mark is unchanged');
  w.to('reveal'); eq(w.E.kid(w.t, 'b', 1), 'ok', 'between questions it can be set');
  eq(w.flag('b'), 128, 'and shows');
}

console.log('3) the head start');
{
  const sec = (md, a0, a1, kids, bigs, extra) => { const w = world(extra); const ids = []; for (let i = 0; i < kids; i++) ids.push('k' + i); for (let i = 0; i < bigs; i++) ids.push('b' + i); w.join(ids); for (let i = 0; i < kids; i++) w.E.kid(w.t, 'k' + i, 1); w.E.control(w.t, 'md', md); w.E.control(w.t, 'a0', a0); w.E.control(w.t, 'a1', a1); return w; };
  const hs = (md, a0, a1, kids = 1, bigs = 1) => sec(md, a0, a1, kids, bigs).E.headMs();
  eq(hs('dad', 5, 5), 5000, 'a child of 5 with the father: 5 seconds');
  eq(hs('mom', 8, 10), 4000, '8 to 10 with the mother: 4 seconds (by the youngest)');
  eq(hs('par', 10, 10), 3000, '10 with the parents: 3 seconds');
  eq(hs('rel', 12, 12), 2000, '12 with relatives: 2 seconds');
  eq(hs('dad', 15, 17), 2000, 'never less than 2 seconds with adults');
  eq(hs('sib', 6, 12), 3000, 'siblings of 6 to 12: half the difference, 3 seconds');
  eq(hs('sib', 8, 8), 1000, 'siblings of one age: 1 second for those who chose «من الصغار»');
  eq(hs('sib', 5, 17), 4000, 'siblings: at most 4 seconds');
  eq(hs('grp', 13, 15), 0, 'a group has no head start, whatever the ages');
  eq(hs('dad', 8, 10, 0, 2), 0, 'none when nobody chose «من الصغار»');
  eq(hs('dad', 8, 10, 2, 0), 0, 'none when everybody did');
  { const w = sec('dad', 8, 10, 1, 1); w.E.control(w.t, 'hs', 0); eq(w.E.headMs(), 0, 'none when the leader switched it off'); }
  { const w = sec('dad', 8, 10, 1, 1, { rules: { head: 0 } }); eq(w.E.headMs(), 0, 'none when the rule is off'); }
  { const w = sec('dad', 8, 10, 1, 1, { speed: 4 }); eq(w.E.headMs(), 1000, 'it follows the speed of the engine\'s timers (tests run them faster)'); }
  // in a game: the father waits, the child may buzz at once
  const w = sec('dad', 8, 10, 1, 2); w.E.control(w.t, 'start'); w.to('show');
  ok(w.E.view(w.t).hs === 4000, 'the state of a question announces the head start while it is shown');
  w.to('open');
  const t0 = w.t; let S = w.E.view(w.t);
  eq(S.hs, 4000, 'and when it opens');
  eq(w.E.buzz(w.t, 'b0', w.G().qi, 0, w.G().u), 'early', 'an adult\'s buzz at once is refused as early');
  ok(w.G().ph === 'open' && w.G().who === null && w.G().players.every(p => p.bz === 0), 'and leaves no trace: the question stays open');
  w.step(3900); eq(w.E.buzz(w.t, 'b1', w.G().qi, 0, w.G().u), 'early', 'still refused just before the 4 seconds are over (' + (w.t - t0) + ' ms)');
  w.step(150); eq(w.E.buzz(w.t, 'b1', w.G().qi, 0, w.G().u), 'ok', 'accepted right after them (' + (w.t - t0) + ' ms)');
  eq(w.G().who, 'b1', 'the adult holds the answer');
  // a wrong answer reopens the question: no head start in the second round
  const wrong = (w.E.curQ().ok + 1) % 4; w.E.answer(w.t, 'b1', w.G().qi, wrong, w.G().u);
  ok(w.G().ph === 'open' && w.G().att === 1, 'a wrong answer reopens it for the others');
  ok(!('hs' in w.E.view(w.t)), 'the reopened question announces no head start');
  eq(w.E.buzz(w.t, 'b0', w.G().qi, 1, w.G().u), 'ok', 'and the other adult may buzz at once');
  w.E.answer(w.t, 'b0', w.G().qi, w.E.curQ().ok, w.G().u);
  // next question: the child buzzes at once
  w.to('show'); w.to('open');
  eq(w.E.buzz(w.t, 'k0', w.G().qi, 0, w.G().u), 'ok', 'the child buzzes the moment the question opens');
  w.E.answer(w.t, 'k0', w.G().qi, w.E.curQ().ok, w.G().u);
  // a pause in the middle of the head start does not shorten it
  w.to('show'); w.to('open'); w.step(1000); w.E.control(w.t, 'pause'); w.step(20000); w.E.control(w.t, 'resume');
  eq(w.E.buzz(w.t, 'b0', w.G().qi, 0, w.G().u), 'early', 'after a pause of 20 seconds within the first second, the adult still waits');
  w.step(2900); eq(w.E.buzz(w.t, 'b0', w.G().qi, 0, w.G().u), 'early', 'until the 4 seconds of open time are over');
  w.step(200); eq(w.E.buzz(w.t, 'b0', w.G().qi, 0, w.G().u), 'ok', 'then it is accepted');
  const sum = {}; w.G().led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; });
  ok(w.G().players.every(p => (sum[p.id] || 0) === p.s), 'the ledger equals every score');
  // powers and the head start: a frozen child is still frozen; the head start gives no points by itself
  ok(w.G().players.filter(p => p.id === 'k0')[0].s === RULES.pts[0], 'the child scored by answering, by the usual rule');
}
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
