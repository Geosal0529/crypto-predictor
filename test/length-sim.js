// How long a game lasts when questions go unanswered: the real engine, rules and question builder, driven by simulated players.
// No browser and no waiting: the engine is a pure state machine that takes the time of every event.
// A question nobody buzzed on does not count and is replaced under the same number, so a game with many such questions is longer;
// after five of them in a row the game pauses until the leader continues. This script puts numbers on that and checks the bookkeeping.
// Run: node test/length-sim.js [games per scenario, default 200]
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const FILES = ['i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
let store = {};
const window = { location: { search: '' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
const document = { getElementById: () => null, documentElement: {} };
const A = new Function('window', 'document', FILES.map(read).join('\n') + '\nreturn { QB: QB, LENS: LENS, makeEngine: makeEngine, RULES: RULES };')(window, document);
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
const N = +process.argv[2] || 200, PLAYERS = 6, STEP = 100;

// One game. b: none = share of questions nobody buzzes on; buzz = [from, to] seconds until the first buzz, as a share of the question time;
// right = chance that an answer is right; again = chance that someone else tries after a wrong answer; resume = seconds until the leader continues after an automatic pause.
function game(len, b, seed, set) {
  store = {}; A.QB.forget();
  const R = Object.assign({}, A.RULES, set && set.rules || {}), rnd = rng(seed), E = A.makeEngine({ room: 'ABCDE', rules: R, speed: 1, colors: 12, build: A.QB.build, release: A.QB.release, extra: A.QB.more });
  let t = 1000000; const G = () => E.state();
  for (let i = 0; i < PLAYERS; i++) E.join(t, 'p' + i, 'لاعب ' + i);
  E.control(t, 'len', len); if (set && set.qt) E.control(t, 'qt', set.qt); if (set && set.at) E.control(t, 'at', set.at);
  E.control(t, 'start'); const t0 = t, total = A.LENS[len].e + A.LENS[len].m + A.LENS[len].h;
  const o = { shown: 0, swaps: 0, pauses: 0, pauseMs: 0, silentMs: 0, costMs: 0, ids: {}, dup: 0, back: 0, right: 0, wrong: 0, none: 0, maxRun: 0, orphan: 0 };
  let key = '', plan = null, lastQi = -1, lastU = -1, run = 0, pausedAt = 0, openT = 0, silentFrom = 0, wasSilent = false;
  while (G().ph !== 'end' && t - t0 < 6 * 3600 * 1000) {
    t += STEP; if (t % 2000 < STEP) G().players.forEach(p => E.seen(t, p.id));
    E.tick(t); E.fx();
    const s = G();
    if (s.paused) { if (!pausedAt) { pausedAt = t; if (s.paused === 2) o.pauses++; } if (t - pausedAt >= b.resume * 1000) { o.pauseMs += t - pausedAt; pausedAt = 0; E.control(t, 'resume'); } continue; }
    const k = s.ph + '/' + s.qi + '/' + s.u + '/' + s.att;
    if (k === key) { if (plan && t >= plan.at) { const p = plan; plan = null; p.go(); } continue; }
    key = k; plan = null;
    if (s.ph === 'show' && (s.qi !== lastQi || s.u !== lastU)) {            // a new question on screen: the next number, or a replacement under the same number
      const q = E.curQ(); o.shown++; if (o.ids[q.id]) o.dup++; o.ids[q.id] = 1;
      if (s.qi < lastQi) o.back++; if (s.qi === lastQi) { o.swaps++; if (!wasSilent) o.orphan++; }
      lastQi = s.qi; lastU = s.u; wasSilent = false;
    }
    if (s.ph === 'open' && !s.att) {
      const ms = s.until - t, can = s.players.filter(p => !p.lk && !p.fz && !p.bq); openT = t;
      if (silentFrom) { o.costMs += t - silentFrom; silentFrom = 0; }                 // a silent question cost from the moment it opened until the next one opens
      if (rnd() < b.none || !can.length) { o.silentMs += ms; silentFrom = t; }
      else { const who = can[Math.floor(rnd() * can.length)].id, at = t + Math.max(300, Math.min(ms - 500, ms * (b.buzz[0] + rnd() * (b.buzz[1] - b.buzz[0])))); plan = { at, go: () => E.buzz(at, who, G().qi, G().att, G().u) }; }
    } else if (s.ph === 'reveal' && s.end === 'time') {                                // the engine's own verdict: nobody buzzed
      o.none++; wasSilent = true; run++; if (run > o.maxRun) o.maxRun = run;
    } else if (s.ph === 'reveal') { run = 0; silentFrom = 0;
    } else if (s.ph === 'open' && s.att) {
      if (rnd() < b.again) { const cand = s.players.filter(p => !p.lk && !p.fz), who = cand.length ? cand[Math.floor(rnd() * cand.length)].id : null, at = t + 1500 + rnd() * 4000; if (who) plan = { at, go: () => E.buzz(at, who, G().qi, G().att, G().u) }; }
    } else if (s.ph === 'ans') {
      const q = E.curQ(), good = rnd() < b.right, at = t + 1200 + rnd() * Math.max(500, (s.until - t) - 2200), who = s.who;
      let pick = q.ok; if (!good) { const w = [0, 1, 2, 3].filter(i => i !== q.ok && s.x.indexOf(i) < 0); pick = w[Math.floor(rnd() * w.length)]; }
      plan = { at, go: () => { const r = E.answer(at, who, G().qi, pick, G().u); if (r === 'ok') { if (good) o.right++; else o.wrong++; } } };
    }
  }
  o.ended = G().ph === 'end'; o.ms = t - t0 - o.pauseMs; o.withPause = t - t0; o.total = total; o.last = G().qi;
  // the scores at the end, and the bookkeeping behind them: every score is the sum of its ledger entries, and only the three powers of the game were handed out
  const sum = {}; G().led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; });
  o.scores = G().players.map(p => p.s); o.books = G().players.every(p => (sum[p.id] || 0) === p.s) && !G().led.some(e => e.why === 'steal') && G().players.every(p => p.pk === 11);
  return o;
}

const B = {
  quick:   { name: 'everyone answers, quickly',                 none: 0,    buzz: [0.10, 0.35], right: 0.75, again: 0.6, resume: 5 },
  usual:   { name: 'one question in six gets no buzz',          none: 0.17, buzz: [0.15, 0.60], right: 0.65, again: 0.5, resume: 5 },
  hard:    { name: 'one in three gets no buzz',                 none: 0.33, buzz: [0.20, 0.75], right: 0.60, again: 0.5, resume: 5 },
  harder:  { name: 'half get no buzz',                          none: 0.50, buzz: [0.25, 0.85], right: 0.55, again: 0.4, resume: 5 },
  extreme: { name: 'two in three get no buzz',                  none: 0.67, buzz: [0.30, 0.90], right: 0.50, again: 0.4, resume: 5 }
};
const mm = ms => (ms / 60000).toFixed(0), m1 = ms => (ms / 60000).toFixed(1);
function run(len, key, set) {
  const b = B[key], rs = []; for (let i = 0; i < N; i++) rs.push(game(len, b, 1000 * i + key.length * 7 + (set && set.qt || 0), set));
  const avg = f => rs.reduce((a, r) => a + f(r), 0) / rs.length, mn = Math.min(...rs.map(r => r.ms)), mx = Math.max(...rs.map(r => r.ms));
  ok(rs.every(r => r.ended), len + '/' + key + ': every game reaches its end');
  ok(rs.every(r => r.last === r.total - 1), len + '/' + key + ': the last question shown carries the last number (' + rs[0].total + ')');
  ok(rs.every(r => r.back === 0), len + '/' + key + ': the question number never goes back');
  ok(rs.every(r => r.dup === 0), len + '/' + key + ': no question is shown twice in a game, replacements included');
  ok(rs.every(r => r.shown === r.total + r.swaps), len + '/' + key + ': questions shown = questions counted + replacements');
  ok(rs.every(r => r.orphan === 0 && r.swaps <= r.none), len + '/' + key + ': a replacement comes only after a question nobody buzzed on');
  ok(rs.every(r => r.books), len + '/' + key + ': every score equals its ledger, and every player holds the three powers of the game');
  return { len, key, n: rs[0].total, avg: avg(r => r.ms), mn, mx, shown: avg(r => r.shown), swaps: avg(r => r.swaps), pauses: avg(r => r.pauses), games1: rs.filter(r => r.pauses > 0).length / rs.length, sc: rs.map(r => r.scores), right: avg(r => r.right), wrong: avg(r => r.wrong), silent: avg(r => r.silentMs), cost: rs.reduce((a, r) => a + r.costMs, 0) / Math.max(1, rs.reduce((a, r) => a + r.swaps, 0)), maxRun: Math.max(...rs.map(r => r.maxRun)), none: avg(r => r.none) };
}
console.log('Simulated games per row: ' + N + '; ' + PLAYERS + ' players; question time 30 s and answer time 5 s unless stated. Times exclude the pauses themselves.');
const rows = [];
for (const len of ['s', 'm', 'l']) for (const key of Object.keys(B)) rows.push(run(len, key));
const base = {}; rows.forEach(r => { if (r.key === 'quick') base[r.len] = r.avg; });
console.log('\nlength  questions  play style                              minutes avg (min..max)   shown  replaced  +min vs quick  auto-pauses/game  games with a pause');
rows.forEach(r => console.log('  ' + r.len + '      ' + String(r.n).padStart(3) + '      ' + B[r.key].name.padEnd(38) + '  ' + mm(r.avg).padStart(4) + ' (' + mm(r.mn) + '..' + mm(r.mx) + ')'.padEnd(10) + '       ' + r.shown.toFixed(0).padStart(4) + '   ' + r.swaps.toFixed(1).padStart(6) + '      ' + ('+' + mm(r.avg - base[r.len])).padStart(5) + '           ' + r.pauses.toFixed(2).padStart(5) + '            ' + (100 * r.games1).toFixed(0).padStart(3) + '%'));
console.log('\nThe leader\'s question time in a normal game (50 questions) where one question in three gets no buzz:');
[15, 20, 30, 40, 50].forEach(qt => { const r = run('m', 'hard', { qt }); console.log('   question time ' + qt + ' s: ' + mm(r.avg) + ' min on average (' + mm(r.mn) + '..' + mm(r.mx) + '), ' + r.swaps.toFixed(1) + ' replaced, of which waiting on questions nobody buzzed on: ' + m1(r.silent) + ' min'); });
const u = rows.find(r => r.len === 'm' && r.key === 'usual'), h = rows.find(r => r.len === 'm' && r.key === 'hard');
console.log('\nWhat one question nobody buzzes on costs, from the moment it opens until its replacement opens (question time 30 s): ' + (h.cost / 1000).toFixed(1) + ' s on average.');
console.log('Longest run of such questions in a row, by play style: ' + Object.keys(B).filter(k => B[k].none).map(k => B[k].name + ' ' + Math.max(...rows.filter(r => r.key === k).map(r => r.maxRun))).join('; ') + '. After every 5 in a row the game pauses until the leader continues.');
// What the scores look like at the end, now that a wrong answer always costs the value of its stage (no floor at zero).
const stat = sc => { const all = [].concat(...sc), low = sc.map(g => Math.min(...g)), top = sc.map(g => Math.max(...g)); return { below: 100 * all.filter(x => x < 0).length / all.length, zero: 100 * all.filter(x => x === 0).length / all.length, games: 100 * sc.filter(g => g.some(x => x < 0)).length / sc.length, lowAvg: low.reduce((a, b) => a + b, 0) / low.length, lowMin: Math.min(...low), topAvg: top.reduce((a, b) => a + b, 0) / top.length, topNeg: 100 * top.filter(x => x < 0).length / top.length }; };
console.log('\nScores at the end of a game (' + PLAYERS + ' players, ' + N + ' games per row). A wrong answer always costs the value of its stage:');
console.log('length  play style                              right answers  wrong   players below zero  games with one below zero  lowest score avg (worst)   winner avg   games won below zero');
rows.forEach(r => { const x = stat(r.sc); console.log('  ' + r.len + '     ' + B[r.key].name.padEnd(38) + '  ' + r.right.toFixed(0).padStart(6) + '      ' + r.wrong.toFixed(0).padStart(4) + '        ' + x.below.toFixed(0).padStart(4) + '%               ' + x.games.toFixed(0).padStart(4) + '%            ' + x.lowAvg.toFixed(0).padStart(6) + ' (' + x.lowMin + ')'.padEnd(8) + '      ' + x.topAvg.toFixed(0).padStart(5) + '          ' + x.topNeg.toFixed(0).padStart(3) + '%');
  ok(x.games > 5 && x.lowMin <= -500 && x.topAvg > 1000, r.len + '/' + r.key + ': scores do go below zero (in ' + x.games.toFixed(0) + '% of the games, down to ' + x.lowMin + '), and the winner is far above it'); });
console.log('\nThe same normal games under the rule of the builds before (a score stops at zero), for comparison:');
['quick', 'usual', 'hard'].forEach(key => { const r = run('m', key, { rules: { floor0: 1 } }), x = stat(r.sc), n = stat(rows.find(q => q.len === 'm' && q.key === key).sc);
  console.log('   ' + B[key].name + ': players at exactly zero ' + x.zero.toFixed(0) + '% (now ' + n.zero.toFixed(0) + '%, and ' + n.below.toFixed(0) + '% below zero); lowest score on average ' + x.lowAvg.toFixed(0) + ' (now ' + n.lowAvg.toFixed(0) + '); winner on average ' + x.topAvg.toFixed(0) + ' (now ' + n.topAvg.toFixed(0) + ')');
  ok(x.below === 0 && x.lowMin >= 0, 'm/' + key + ' with the floor switched on: no score below zero'); });
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
