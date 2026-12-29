// Explanations shown to a player who pressed «اشرح لاحقاً» (explain later). Run: node test/explain.test.js [reps, default 8]
// 1) every computed bank question: its explanation is computed from the question's parameters alone and must name the option marked right
// 2) every table, capital, continent and category question: a full sentence that names the right answer
// 3) every riddle and every hard written logic question has a written explanation; every key of WHYS is the text of a question that exists
// 4) every generated intelligence pattern, at every tier it is drawn at: an explanation exists; the 15 added in preview.10 name the right answer
// 5) the engine sends the explanation only together with the revealed answer
// 6) the engine keeps the questions players ask to have explained, and steps through them after the game
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(f === 'engine.js' && process.env.ENGINE_SRC ? process.env.ENGINE_SRC : path.join(__dirname, '../src', f), 'utf8');
const FILES = ['i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
const store = {};
const window = { location: { search: '' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
const document = { getElementById: () => null, documentElement: {} };
const A = new Function('window', 'document', FILES.map(read).join('\n') + '\nreturn { QB: QB, IQ: IQ, WHYS: WHYS, makeEngine: makeEngine, RULES: RULES, LENS: LENS };')(window, document);
const REPS = +process.argv[2] || 8;
let pass = 0, fail = 0;
const shown = {};
const ok = (c, name, key) => { if (c) pass++; else { fail++; const k = key || name; shown[k] = (shown[k] || 0) + 1; if (shown[k] <= 3) console.log('  FAIL: ' + name); } };
const strip = s => String(s).replace(/[\u202A\u202C]/g, '');
const bad = s => /undefined|NaN|\[object|null|Infinity/.test(s);
// the right answer appears in the explanation as a whole token (a number is not matched inside a longer number)
function names(x, ans) {
  const a = strip(ans), t = strip(x);
  if (/^-?[0-9.]+$/.test(a)) return new RegExp('(^|[^0-9.])' + a.replace('.', '\\.') + '($|[^0-9]|\\.($|[^0-9]))').test(t);
  return t.indexOf(a) >= 0;
}
const items = A.QB.items();
const CALC = {}, TPL = { city: 1, cur: 1, lang: 1, cnick: 1, ant: 1, syn: 1, snd: 1, baby: 1, fem: 1, job: 1, meas: 1, sym: 1, unit: 1, inv: 1, rom: 1, prov: 1, sng: 1, nick: 1, sact: 1, sbook: 1, cap: 1, capr: 1, cont: 1, odd: 1, isa: 1, arab: 1 };
const seenKinds = {}, texts = {}, byKind = {};
let withX = 0, total = 0, maxLen = 0;

console.log('1-2) the bank: ' + items.length + ' questions, ' + REPS + ' realisations each');
items.forEach(it => {
  for (let r = 0; r < REPS; r++) {
    const q = A.QB.realize(it), x = q.xp, right = q.o[q.ok];
    total++; texts[q.q] = 1; seenKinds[it.k] = 1;
    byKind[it.k] = byKind[it.k] || [0, 0]; byKind[it.k][0]++; if (x) byKind[it.k][1]++;
    if (typeof x !== 'string') { ok(false, 'explanation is a string: ' + it.k + ' ' + q.q, 'str'); continue; }
    if (x) withX++;
    if (x.length > maxLen) maxLen = x.length;
    ok(x.length <= 400, 'explanation fits in 400 characters: ' + q.q, 'len');
    ok(!bad(x), 'no broken value in the explanation: ' + q.q + ' => ' + x, 'bad');
    ok(x.indexOf(q.q) < 0 || !x, 'explanation does not just repeat the question: ' + q.q, 'rep');
    if (it.st === 'calc') {
      CALC[it.k] = 1;
      ok(!!x, 'computed kind has an explanation: ' + it.k + ' ' + q.q, 'c0' + it.k);
      ok(names(x, right), 'computed explanation names the right option: ' + it.k + ' | ' + strip(q.q) + ' | right ' + right + ' | ' + strip(x), 'c1' + it.k);
    } else if (TPL[it.k]) {
      ok(!!x, 'sentence for ' + it.k + ': ' + q.q, 't0' + it.k);
      ok(names(x, right), 'sentence names the right option: ' + it.k + ' | ' + q.q + ' | right ' + right + ' | ' + x, 't1' + it.k);
      // a sentence about one option must not name a wrong option as well (multi-row questions state only the shared answer)
      q.o.forEach((o, i) => { if (i !== q.ok && String(o).length > 2 && it.k !== 'odd' && it.k !== 'isa' && it.k !== 'arab') ok(strip(x).split(strip(right)).join('').indexOf(strip(o)) < 0 || strip(q.q).indexOf(strip(o)) >= 0, 'sentence names no wrong option: ' + it.k + ' | ' + q.q + ' | wrong ' + o + ' | ' + x, 't2' + it.k); });
    } else if (it.k === 'rid' || (it.k === 'bank' && it.lv === 2)) {
      ok(!!x, 'written explanation for: ' + q.q, 'w0');
      ok(x === A.WHYS[q.q], 'the written explanation is the one keyed by the question text: ' + q.q, 'w1');
    }
  }
});
console.log('   kinds with an explanation for every realisation: ' + Object.keys(byKind).filter(k => byKind[k][0] === byKind[k][1]).length + ' of ' + Object.keys(byKind).length +
  '; without (the answer line alone is shown): ' + Object.keys(byKind).filter(k => byKind[k][1] === 0).join(' '));
console.log('   partly: ' + Object.keys(byKind).filter(k => byKind[k][1] > 0 && byKind[k][1] < byKind[k][0]).map(k => k + ' ' + byKind[k][1] + '/' + byKind[k][0]).join(' '));
console.log('   realisations ' + total + ', with an explanation ' + withX + ' (' + Math.round(withX / total * 100) + '%), longest ' + maxLen + ' characters, computed kinds ' + Object.keys(CALC).length);

console.log('3) written explanations');
{
  const keys = Object.keys(A.WHYS);
  ok(keys.length === 90, 'written explanations: 90 (got ' + keys.length + ')');
  keys.forEach(k => { ok(texts[k] === 1, 'key is the text of a question that exists: ' + k); ok(A.WHYS[k].length >= 12 && A.WHYS[k].length <= 300 && !bad(A.WHYS[k]), 'length and content: ' + k); });
}

console.log('4) intelligence patterns');
{
  const NEW = { count: 1, arrows: 1, odd: 1, dupnum: 1, diff: 1, stroop: 1, chain: 1, memColors: 1, memWords: 1, memNums: 1, memShapes: 1, memDig: 1, flash: 1, amida: 1, pyramid: 1 };
  let n = 0, pats = 0, noX = {};
  A.IQ.list.forEach(e => {
    pats++;
    for (let t = e.lo; t <= e.hi; t++) for (let r = 0; r < REPS * 5; r++) {
      const q = A.IQ.gen(e.pk, t), x = q.xp || q.why || '';
      n++;
      if (!x) noX[e.pk] = 1;
      ok(!!x, 'pattern ' + e.pk + ' tier ' + t + ' has an explanation', 'p0' + e.pk);
      ok(!bad(x) && x.length <= 400, 'pattern ' + e.pk + ': content and length (' + x.length + '): ' + strip(x), 'p1' + e.pk);
      if (NEW[e.pk]) ok(names(x, q.o[q.ok]), 'pattern ' + e.pk + ' names the right option: right ' + q.o[q.ok] + ' | ' + strip(q.q) + ' | ' + strip(x), 'p2' + e.pk);
      if (NEW[e.pk]) ok(!q.why, 'pattern ' + e.pk + ': the display keeps its reveal as before (no why added)', 'p3' + e.pk);
    }
  });
  ok(Object.keys(NEW).every(k => A.IQ.by[k]), 'the 15 patterns exist under these names');
  console.log('   patterns ' + pats + ', generated ' + n + ', without an explanation: ' + (Object.keys(noX).join(' ') || 'none'));
}

console.log('5) the engine: the explanation leaves the display only with the revealed answer');
{
  let n = 0;
  const build = len => { const L = A.LENS[len], qs = []; [['e', 0], ['m', 1], ['h', 2]].forEach(([k, lv]) => { for (let i = 0; i < L[k]; i++) { n++; qs.push({ id: 'q' + n, lv, c: 'cat', q: 'Q' + n, o: ['a', 'b', 'c', 'd'], ok: n % 4, xp: 'SECRET-' + n }); } }); qs[2].why = 'WHY-3'; delete qs[2].xp; delete qs[3].xp; return qs; };
  const E = A.makeEngine({ room: 'ABCDE', rules: Object.assign({}, A.RULES, { goldN: 0, x2N: 0, qt: 0, at: 0 }), build });
  let t = 1e6, leaks = 0, reveals = 0, withW = 0, empty = 0, viaWhy = 0, phases = {};
  E.join(t, 'a', 'A'); E.join(t, 'b', 'B'); E.control(t, 'start');
  while (E.state().ph !== 'end' && t < 1e6 + 3600000) {
    t += 50; if (t % 2000 < 50) { E.seen(t, 'a'); E.seen(t, 'b'); }
    const G = E.state();
    if (G.ph === 'open' && G.qi % 3 === 0) E.buzz(t, 'a', G.qi, G.att);
    else if (G.ph === 'ans' && t % 400 < 50) E.answer(t, G.who, G.qi, G.qi % 2 ? E.curQ().ok : (E.curQ().ok + 1) % 4);
    E.tick(t);
    const S = E.view(t), txt = JSON.stringify(S);
    phases[S.ph] = 1;
    if (S.ph !== 'reveal') { if (/SECRET|WHY-3/.test(txt) || 'w' in S || 'ok' in S) leaks++; }
    else { reveals++; if (S.w === 'SECRET-' + (G.qi + 1)) withW++; else if (S.w === 'WHY-3') viaWhy++; else if (S.w === '') empty++; else leaks++; }
  }
  ok(E.state().ph === 'end', 'the game reached its end');
  ok(leaks === 0, 'no explanation and no answer in any state before the reveal (' + leaks + ' leaks)');
  ok(reveals > 0 && withW > 0, 'reveal states carry the explanation of their own question (' + withW + ' of ' + reveals + ')');
  ok(viaWhy > 0, 'a pattern with only its display explanation sends that one (' + viaWhy + ')');
  ok(empty > 0, 'a question without an explanation sends an empty one (' + empty + ')');
  ok(['show', 'open', 'ans', 'reveal'].every(p => phases[p]), 'the run passed through show, open, ans and reveal');
  // a question that has both: the phone gets the one written for it; a very long one is cut
  const long = new Array(61).join('0123456789');
  const E4 = A.makeEngine({ room: 'ABCDE', rules: Object.assign({}, A.RULES, { goldN: 0, x2N: 0, qt: 0, at: 0 }), build: () => [{ id: 'b1', lv: 0, c: 'cat', q: 'Q', o: ['a', 'b', 'c', 'd'], ok: 1, xp: 'FOR-PHONE', why: 'FOR-DISPLAY' }, { id: 'b2', lv: 0, c: 'cat', q: 'Q2', o: ['a', 'b', 'c', 'd'], ok: 2, xp: long }] });
  let t4 = 1e6, w1 = null, w2 = null;
  E4.join(t4, 'a', 'A'); E4.control(t4, 'start');
  while (E4.state().ph !== 'end' && t4 < 1e6 + 600000) {
    t4 += 50; if (t4 % 2000 < 50) E4.seen(t4, 'a');
    const g = E4.state();
    if (g.ph === 'open') E4.buzz(t4, 'a', g.qi, g.att); else if (g.ph === 'ans') E4.answer(t4, 'a', g.qi, E4.curQ().ok);
    E4.tick(t4);
    const S4 = E4.view(t4); if (S4.ph === 'reveal') { if (E4.state().qi === 0) w1 = S4.w; else w2 = S4.w; }
  }
  ok(w1 === 'FOR-PHONE', 'a question with both explanations sends the one written for the phone (got ' + w1 + ')');
  ok(long.length === 600 && w2 === long.slice(0, 400), 'an explanation of 600 characters leaves the display cut at 400 (got ' + (w2 || '').length + ')');
}

console.log('6) the engine: requests to explain a question, and the review after the game');
{
  let n = 0;
  const build = len => { const L = A.LENS[len], qs = []; [['e', 0], ['m', 1], ['h', 2]].forEach(([k, lv]) => { for (let i = 0; i < L[k]; i++) { n++; qs.push({ id: 'q' + n, lv, c: 'cat', q: 'Q' + n, o: ['a', 'b', 'c', 'd'], ok: n % 4, xp: 'X' + n }); } }); return qs; };
  const extra = q => { n++; return { id: 'x' + n, lv: q.lv, c: 'cat', q: 'R' + n, o: ['a', 'b', 'c', 'd'], ok: n % 4, xp: 'X' + n }; };
  const mk = (rules) => A.makeEngine({ room: 'ABCDE', rules: Object.assign({}, A.RULES, { goldN: 0, x2N: 0, qt: 0, at: 0 }, rules || {}), build, extra });
  let E = mk(), t = 1e6;
  const G = () => E.state();
  const step = ms => { const end = t + ms; while (t < end) { t += 50; if (t % 2000 < 50) G().players.forEach(p => E.seen(t, p.id)); E.tick(t); } };
  const to = (ph, max = 300000) => { const end = t + max; while (G().ph !== ph && t < end) step(50); return G().ph === ph; };
  const flag = id => { const S = E.view(t), p = S.ps.filter(x => x[0] === id)[0]; return p ? (p[10] & 64) : -1; };
  ['a', 'b', 'c'].forEach(id => E.join(t, id, id.toUpperCase()));
  ok(E.mark(t, 'a', -1, 0, 1) === 'late' && G().xq.length === 0, 'no request in the lobby');
  E.control(t, 'start'); to('open');
  const led0 = JSON.stringify(G().led), until0 = G().until, q1 = E.curQ(), u1 = G().u;
  ok(E.mark(t, 'zz', G().qi, G().u, 1) === 'noplayer', 'a stranger cannot ask');
  ok(E.mark(t, 'a', G().qi + 1, G().u, 1) === 'late' && E.mark(t, 'a', G().qi, G().u + 1, 1) === 'late' && G().xq.length === 0, 'a request for another question is dropped');
  ok(E.mark(t, 'a', G().qi, G().u, 1) === 'ok' && G().xq.length === 1 && G().xq[0].q === q1 && G().xq[0].by.join() === 'a', 'a request during the open question is kept with the question itself');
  ok(E.mark(t, 'a', G().qi, G().u, 1) === 'ok' && G().xq[0].by.length === 1, 'asking twice counts once');
  ok(E.mark(t, 'b', G().qi, G().u, 1) === 'ok' && G().xq.length === 1 && G().xq[0].by.join() === 'a,b', 'a second player joins the same entry');
  ok(flag('a') === 64 && flag('b') === 64 && flag('c') === 0, 'the state tells each phone whether its own request is held');
  ok(JSON.stringify(G().led) === led0 && G().until === until0 && G().ph === 'open' && G().players.every(p => p.s === 0), 'a request changes no score, no timer and no phase');
  ok(E.mark(t, 'b', G().qi, G().u, 0) === 'ok' && G().xq[0].by.join() === 'a' && flag('b') === 0, 'taking a request back removes the player');
  // nobody buzzes: the question is revealed, not counted, and replaced under the same number
  to('reveal');
  ok(E.mark(t, 'c', G().qi, G().u, 1) === 'ok' && G().xq[0].by.join() === 'a,c', 'a request at the reveal is kept as well');
  const qi1 = G().qi;
  to('open');
  ok(G().qi === qi1 && G().u === u1 + 1 && E.curQ() !== q1, 'the question was replaced under the same number');
  ok(G().xq.length === 1 && G().xq[0].q === q1 && G().xq[0].n === qi1 + 1 && !G().xq[0].rp, 'the request still holds the question that was shown, not its replacement');
  ok(flag('a') === 0, 'the flag is for the question on screen only');
  ok(E.mark(t, 'a', G().qi, u1, 1) === 'late', 'a late request for the replaced question is dropped');
  ok(E.mark(t, 'b', G().qi, G().u, 1) === 'ok' && G().xq.length === 2 && G().xq[1].rp === 1 && G().xq[1].n === qi1 + 1, 'a request for the replacement is a second entry, marked as a replacement');
  E.mark(t, 'b', G().qi, G().u, 0);
  ok(G().xq.length === 1, 'an entry nobody asks for any more is removed');
  // a right answer, then a request during the answer phase by another player
  E.buzz(t, 'a', G().qi, G().att); 
  ok(G().ph === 'ans' && E.mark(t, 'c', G().qi, G().u, 1) === 'ok' && G().ph === 'ans' && G().who === 'a', 'a request while a player holds the answer does not disturb it');
  E.answer(t, 'a', G().qi, E.curQ().ok); 
  ok(G().ph === 'reveal' && G().players.filter(p => p.id === 'a')[0].s > 0, 'the answer is scored as usual');
  ok(E.control(t, 'rv', 'open') === undefined && G().rv === -1, 'no review while the game runs');
  // the cap
  const E2 = mk({ xqMax: 3 }); let t2 = 1e6;
  E2.join(t2, 'a', 'A'); E2.control(t2, 'start');
  let asked = 0, full = 0;
  while (E2.state().ph !== 'end' && t2 < 1e6 + 7200000) {
    t2 += 50; if (t2 % 2000 < 50) E2.seen(t2, 'a'); E2.tick(t2);
    const g = E2.state();
    if (g.ph === 'open' && g.att === 0 && !(g.xq.some(e => e.u === g.u))) { const r = E2.mark(t2, 'a', g.qi, g.u, 1); if (r === 'ok') asked++; else if (r === 'full') full++; E2.buzz(t2, 'a', g.qi, g.att); }
    else if (g.ph === 'ans') E2.answer(t2, 'a', g.qi, E2.curQ().ok);
  }
  ok(E2.state().ph === 'end' && asked === 3 && full > 0 && E2.state().xq.length === 3, 'no more than the cap of requests in one game (3 kept, ' + full + ' refused)');
  // to the end of the first game
  let between = 0, refused = 0;
  while (G().ph !== 'end' && t < 1e6 + 7200000) {
    step(50); if (G().ph === 'open') E.control(t, 'skip');
    if (G().ph === 'level' || G().ph === 'board') { between++; if (E.mark(t, 'a', G().qi, G().u, 1) === 'late') refused++; }
  }
  ok(between > 0 && refused === between, 'between two questions (stage card, standings) a request is dropped (' + refused + ' of ' + between + ')');
  ok(G().ph === 'end' && G().xq.length === 2, 'at the end two questions wait to be explained');
  let S = E.view(t);
  ok(S.xn === 2 && S.rv === 0, 'the state at the end carries their number, nothing shown yet');
  E.control(t, 'rv', 'next'); ok(G().rv === -1, '«next» before opening does nothing');
  E.control(t, 'rv', 'open'); S = E.view(t); ok(G().rv === 0 && S.rv === 1, 'open shows the first');
  E.control(t, 'rv', 'prev'); ok(G().rv === 0, 'no step before the first');
  E.control(t, 'rv', 'next'); ok(G().rv === 1 && E.view(t).rv === 2, 'next shows the second');
  E.control(t, 'rv', 'next'); ok(G().rv === 1, 'no step past the last');
  E.control(t, 'rv', 'bogus'); ok(G().rv === 1, 'an unknown step is ignored');
  ok(!('w' in E.view(t)) && !/X[0-9]/.test(JSON.stringify(E.view(t))), 'the state sent to the phones during the review carries no question content');
  E.control(t, 'rv', 'close'); ok(G().rv === -1 && E.view(t).rv === 0, 'close returns to the final screen');
  E.control(t, 'rv', 'open'); E.control(t, 'lobby'); ok(G().ph === 'lobby' && G().rv === -1 && !('xn' in E.view(t)), 'back to the lobby closes the review');
  E.control(t, 'start'); ok(G().xq.length === 0 && G().rv === -1, 'a new game starts with an empty list');
  // a game with no request: nothing to open; then a game started straight from an open review
  while (G().ph !== 'end' && t < 1e6 + 14400000) { step(50); if (G().ph === 'open') E.control(t, 'skip'); }
  E.control(t, 'rv', 'open'); ok(G().ph === 'end' && G().xq.length === 0 && G().rv === -1 && !('rv' in E.view(t)), 'with nothing to explain the review does not open');
  E.control(t, 'start'); to('open'); E.mark(t, 'a', G().qi, G().u, 1);
  while (G().ph !== 'end' && t < 1e6 + 21600000) { step(50); if (G().ph === 'open') E.control(t, 'skip'); }
  E.control(t, 'rv', 'open'); ok(G().rv === 0 && G().xq.length === 1, 'the third game: one request, its review opened');
  E.control(t, 'start'); ok(G().ph !== 'end' && G().xq.length === 0 && G().rv === -1, 'a new game started from the open review closes it and empties the list');
  // a saved state of an older version has no list: the engine completes it
  const old = JSON.parse(JSON.stringify(G())); delete old.xq; delete old.rv;
  const E3 = A.makeEngine({ room: 'ABCDE', rules: A.RULES, build, state: old });
  ok(Array.isArray(E3.state().xq) && E3.state().rv === -1, 'a state saved by an older version is completed with an empty list');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
