// Content tests for the question bank: structure, uniqueness, recomputed answers, no-repeat simulation.
// Run: node test/bank.test.js
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const FILES = ['common.js', 'engine.js', 'data-geo.js', 'data-lang.js', 'data-know.js', 'bank.js', 'puzzles.js', 'bankq.js'];
function boot(store) {
  const window = { location: { search: '' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  const document = { getElementById: () => null, documentElement: {} };
  return new Function('window', 'document', FILES.map(read).join('\n') + '\nreturn { QB: QB, LENS: LENS, TABLES: TABLES, DAYS: DAYS, WORDS: WORDS, ABC: ABC, PZ_KINDS: PZ_KINDS };')(window, document);
}
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const norm = s => String(s).replace(/[\u202A\u202C\u0640\s،؟?!.«»"':,-]/g, '');
const store = {}, A = boot(store), QB = A.QB, items = QB.items(), st = QB.stats();

console.log('1) inventory');
const byG = {}, byGL = {};
items.forEach(it => { byG[it.g] = (byG[it.g] || 0) + 1; const k = it.g + it.lv; byGL[k] = (byGL[k] || 0) + 1; });
console.log('   total ' + st.total + ' questions testing ' + st.facts + ' distinct facts; easy ' + st.lv[0] + ', medium ' + st.lv[1] + ', hard ' + st.lv[2]);
console.log('   status: computed ' + st.st.calc + ', AI-written not human-reviewed ' + st.st.gen + ', human-reviewed ' + st.st.rev);
console.log('   by topic group: ' + Object.keys(byG).sort((a, b) => byG[b] - byG[a]).map(g => g + ' ' + byG[g] + ' (' + [0, 1, 2].map(l => byGL[g + l] || 0).join('/') + ')').join(', '));
ok(st.total >= 3000, 'at least 3000 questions: ' + st.total);
ok(st.issues.length === 0, 'no build issues: ' + st.issues.slice(0, 5).join(' ; '));
ok(new Set(items.map(i => i.id)).size === items.length, 'stable ids are unique');
ok(items.every(i => /^[0-9a-z]+$/.test(i.id) && [0, 1, 2].includes(i.lv) && i.g && i.k && i.f && i.c && (i.st === 'calc' || i.st === 'gen')), 'every question has id, level, group, source, fact, category and verification status');

console.log('2) every question realises into a valid four-option question');
let bad = 0, pos = [0, 0, 0, 0], dupTA = 0; const seenTA = {};
items.forEach(it => {
  let right = null;
  for (let k = 0; k < 6; k++) {
    const q = QB.realize(it), o = q.o;
    const good = typeof q.q === 'string' && q.q.length > 3 && Array.isArray(o) && o.length === 4 && o.every(x => typeof x === 'string' && x.length > 0 && x.indexOf('—') !== 0) && new Set(o).size === 4 && q.ok >= 0 && q.ok < 4 && q.openMs >= 15000;
    if (!good) { bad++; if (bad < 6) console.log('   bad: ' + it.id + ' ' + q.q + ' ' + JSON.stringify(o)); break; }
    if (right === null) right = o[q.ok]; else if (right !== o[q.ok]) { bad++; if (bad < 6) console.log('   answer varies: ' + q.q); break; }
    if (k === 0) { pos[q.ok]++; if (it.k !== 'wscr') { const key = norm(q.q) + '|' + right; if (seenTA[key]) { dupTA++; if (dupTA < 6) console.log('   duplicate: ' + q.q + ' -> ' + right); } seenTA[key] = 1; } }
  }
});
ok(bad === 0, 'all ' + items.length + ' questions valid over 6 random realisations each');
ok(dupTA === 0, 'no two questions share the same text and answer');
const share = pos.map(p => p / items.length);
console.log('   position of the right answer: ' + share.map(s => (s * 100).toFixed(1) + '%').join(' / '));
ok(share.every(s => s > 0.2 && s < 0.3), 'right answers spread evenly over the four positions');

console.log('3) computed answers re-derived independently');
let chk = 0, wrong = 0;
const bad3 = (it, q, why) => { wrong++; if (wrong < 8) console.log('   wrong: ' + q.q + ' -> ' + q.o[q.ok] + ' (' + why + ')'); };
items.filter(i => i.st === 'calc').forEach(it => {
  const q = QB.realize(it), ans = q.o[q.ok], t = q.q, m = /\u202A([^\u202C]+)\u202C/.exec(t);
  let v;
  if (['add', 'sub', 'mul', 'div', 'mul2', 'asb', 'ord', 'ord2', 'mm'].includes(it.k)) { v = Function('return ' + m[1].replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'))(); chk++; if (String(v) !== ans) bad3(it, q, v); }
  else if (it.k === 'pct') { const n = +/من (\d+)/.exec(t)[1]; v = parseInt(m[1], 10) * n / 100; chk++; if (String(v) !== ans) bad3(it, q, v); }
  else if (it.k === 'half' || it.k === 'dbl' || it.k === 'sq' || it.k === 'rt') { const n = +/(\d+)/.exec(t)[1]; v = it.k === 'half' ? n / 2 : it.k === 'dbl' ? n * 2 : it.k === 'sq' ? n * n : Math.sqrt(n); chk++; if (String(v) !== ans) bad3(it, q, v); }
  else if (it.k === 'dvc') { const a = t.match(/\d+/g).map(Number); let c = 0; for (let i = 1; i <= a[1]; i++) if (i % a[2] === 0) c++; chk++; if (String(c) !== ans) bad3(it, q, c); }
  else if (it.k === 'rem') { const a = t.match(/\d+/g).map(Number); chk++; if (String(a[0] % a[1]) !== ans) bad3(it, q, a[0] % a[1]); }
  else if (it.k === 'dig') { const a = t.match(/\d+/g).map(Number); let c = 0; for (let i = a[1]; i <= a[2]; i++) c += String(i).split(String(a[0])).length - 1; chk++; if (String(c) !== ans) bad3(it, q, c); }
  else if (it.k === 'min') { const a = t.match(/\d+/g).map(Number), h = /ساعتين/.test(t) ? 2 : a[0], mm = /ساعتين/.test(t) ? a[0] : a[1]; chk++; if (String(h * 60 + mm) !== ans) bad3(it, q, h * 60 + mm); }
  else if (it.k === 'sec') { chk++; if (String(+/(\d+)/.exec(t)[1] * 60) !== ans) bad3(it, q, 'sec'); }
  else if (it.k === 'chg') { const a = t.match(/\d+/g).map(Number); chk++; if (String(a[2] - a[0] * a[1]) !== ans) bad3(it, q, a[2] - a[0] * a[1]); }
  else if (it.k === 'clk') { const h = +/(\d+)/.exec(t)[1]; v = Math.min(30 * h, 360 - 30 * h); chk++; if (String(v) !== ans) bad3(it, q, v); }
  else if (it.k === 'age') { const a = t.match(/\d+/g).map(Number); chk++; if (String(a[1] / (a[0] + 1)) !== ans) bad3(it, q, a[1] / (a[0] + 1)); }
  else if (it.k === 'spd') { const a = t.match(/\d+/g).map(Number); chk++; if (String(a[0] * a[1] / 60) !== ans) bad3(it, q, a[0] * a[1] / 60); }
  else if (it.k === 'wlen') { const w = /«([^»]+)»/.exec(t)[1]; chk++; if (String(Array.from(w).length) !== ans) bad3(it, q, w.length); }
  else if (it.k === 'wscr') { const letters = t.split(':')[1].replace(/[\s-]/g, '').split('').sort().join(''); chk++; if (ans.split('').sort().join('') !== letters) bad3(it, q, 'letters'); if (q.o.filter(x => x.split('').sort().join('') === letters).length !== 1) bad3(it, q, 'two anagrams'); }
  else if (it.k === 'abcn') { const ch = /«([^»]+)»/.exec(t)[1]; chk++; if (String(A.ABC.indexOf(ch) + 1) !== ans) bad3(it, q, 'abc'); }
  else if (it.k === 'dyn' || it.k === 'dya' || it.k === 'dyb' || it.k === 'dy2') {
    const d = A.DAYS.findIndex(x => t.indexOf(x) >= 0), n = /بعد غد/.test(t) ? 2 : /قبل/.test(t) ? -1 : (t.match(/\d+/) ? +t.match(/\d+/)[0] : 1);
    chk++; if (A.DAYS[((d + n) % 7 + 7) % 7] !== ans) bad3(it, q, 'day');
  }
  else if (/^sq[adg]$/.test(it.k)) { const a = t.split('؟')[1].match(/\d+/g).map(Number); v = it.k === 'sqg' ? a[3] * (a[1] / a[0]) : a[3] + (a[1] - a[0]); chk++; if (String(v) !== ans) bad3(it, q, v); }
});
console.log('   ' + chk + ' computed answers recomputed');
ok(wrong === 0 && chk > 900, 'all recomputed answers agree');

console.log('4) ambiguity guards');
let amb = 0;
A.TABLES.forEach(t => {
  const grp = t.conf || [];
  items.filter(i => i.k === t.k).forEach(it => { for (let k = 0; k < 12; k++) { const q = QB.realize(it), r = q.o[q.ok]; q.o.forEach(x => { if (x !== r && grp.some(g => g.includes(x) && g.includes(r))) { amb++; if (amb < 5) console.log('   conflict: ' + q.q + ' ' + r + ' vs ' + x); } }); } });
  t.rows.forEach(row => { const r = row.split('|'), ex = (t.type === 'qa' || !t.type) && r[3] ? r[3].split(',') : null; if (!ex) return; const it = items.find(i => i.k === t.k && i.f === t.k + '|' + r[0] && !/</.test(i.id)); if (!it) return; for (let k = 0; k < 25; k++) { const q = QB.realize(it); if (q.o.some(x => ex.includes(x))) { amb++; if (amb < 5) console.log('   excluded option shown: ' + q.q); } } });
});
ok(amb === 0, 'no near-synonym or arguably-correct distractor is ever offered');

console.log('5) games of normal length without a single repeat, for as long as the bank says it can');
{
  const seen = {}, texts = {}; let rep = 0, factDup = 0, capBreak = 0, shown = 0, firstBreak = -1, shape = 0, order = 0; const mix = {};
  const L = A.LENS.m, up = Math.floor(L.e * 0.5), before = QB.left('m'), N = before - 4;      // four games are kept for the checks in section 6
  // the first stage takes its second half from the medium pool, so the share of one topic group is counted per pool
  const caps = [Math.ceil((L.e - up) / 4), Math.ceil(up / 4) + Math.ceil(L.m / 4), Math.ceil((L.h - L.hp) / 4)];
  for (let g = 0; g < N; g++) {
    const all = QB.build('m'), qs = all.filter(q => q.id), facts = {}, cnt = {}, st = [0, 1, 2].map(l => all.filter(q => q.lv === l));
    if (all.length !== L.e + L.m + L.h || st[0].length !== L.e || st[1].length !== L.m || st[2].length !== L.h || st[2].filter(q => !q.id).length !== L.hp || st[0].filter(q => q.up).length !== up || all.some(q => !q.id && q.lv !== 2)) shape++;
    if (all.slice(0, L.e).some((q, i) => q.lv !== 0 || !!q.up !== (i >= L.e - up)) || all.slice(L.e, L.e + L.m).some(q => q.lv !== 1 || q.up)) order++;
    qs.forEach(q => { shown++; if (seen[q.id]) rep++; seen[q.id] = 1; const it = items.find(i => i.id === q.id); if (facts[it.f]) factDup++; facts[it.f] = 1; if (!!q.up !== (it.lv === 1 && q.lv === 0)) order++; const k = it.lv + it.g; cnt[k] = (cnt[k] || 0) + 1; if (g < 40) mix[it.lv + ' ' + it.g] = (mix[it.lv + ' ' + it.g] || 0) + 1; const tk = norm(q.q) + '|' + q.o[q.ok]; if (it.k !== 'wscr') { if (texts[tk]) rep++; texts[tk] = 1; } });
    Object.keys(cnt).forEach(k => { if (cnt[k] > caps[+k[0]]) { if (firstBreak < 0) firstBreak = g + 1; if (g < N / 2) capBreak++; } });
  }
  console.log('   ' + shown + ' bank questions shown in ' + N + ' games (plus ' + N * L.hp + ' generated visual puzzles); games left before: ' + before + ', after: ' + QB.left('m'));
  ok(shape === 0, 'every game has the stage sizes of its length (' + L.e + ' / ' + L.m + ' / ' + L.h + '), with the ' + L.hp + ' puzzles in the hard stage');
  ok(order === 0, 'the first stage starts with questions from the easy pool and ends with ' + up + ' from the medium pool, played at first-stage value');
  ok(rep === 0, 'no question shown twice in ' + N + ' normal games (' + rep + ' repeats)');
  ok(factDup === 0, 'no fact asked twice inside one game');
  ok(capBreak === 0, 'in the first half of those games no topic group goes over its share of a pool (' + caps.join(' / ') + ')');
  console.log('   variety narrows late: first game where one group goes over its share: ' + (firstBreak < 0 ? 'never' : 'game ' + firstBreak));
  ok(QB.stats().wraps.every(w => w === 0), 'no level ran out');
  ok(before >= 60, 'bank reports at least 60 normal games available: ' + before);
  const lvN = ['easy', 'medium', 'hard'];
  [0, 1, 2].forEach(l => { const tot = Object.keys(mix).filter(k => k[0] == l).reduce((a, k) => a + mix[k], 0); console.log('   mix in the first 40 games, ' + lvN[l] + ' pool: ' + Object.keys(mix).filter(k => k[0] == l).sort((a, b) => mix[b] - mix[a]).map(k => k.slice(2) + ' ' + Math.round(100 * mix[k] / tot) + '%').join(', ')); });
}

console.log('6) persistence, release and running out');
{
  const B = boot(store);              // same storage, fresh page
  const used = JSON.parse(store['mq2.seen']).l.join(',').split(',').filter(Boolean);
  const qs = B.QB.build('m').filter(q => q.id);
  ok(qs.every(q => !used.includes(q.id)), 'history survives a page reload: the next game is still new');
  const Ll = A.LENS.l, upL = Math.floor(Ll.e * 0.5);
  const f0 = B.QB.stats().free.slice(); const g = B.QB.build('l'); const f1 = B.QB.stats().free.slice(); B.QB.release(g);
  const f2 = B.QB.stats().free.slice();
  ok(g.length === Ll.e + Ll.m + Ll.h && g.filter(q => !q.id).length === Ll.hp, 'a long game has ' + (Ll.e + Ll.m + Ll.h) + ' questions, ' + Ll.hp + ' of them puzzles (kinds may repeat after all nine were used)');
  ok(f1[0] === f0[0] - (Ll.e - upL) && f1[1] === f0[1] - (Ll.m + upL) && f1[2] === f0[2] - (Ll.h - Ll.hp) && f2[0] === f0[0] && f2[1] === f0[1] && f2[2] === f0[2], 'questions of an abandoned game return to the pool');
  let n = 0; while (B.QB.stats().wraps.every(w => w === 0) && n < 2000) { B.QB.build('l'); n++; }
  ok(n > 0 && n < 2000 && B.QB.left('l') >= 0, 'when a level runs out the bank starts it again and records it (after ' + n + ' more long games)');
  const fresh = boot({}).QB, cap = [fresh.left('s'), fresh.left('m'), fresh.left('l')];
  console.log('   games without repeats from an empty history: short ' + cap[0] + ', normal ' + cap[1] + ', long ' + cap[2]);
  ok(cap[0] >= 100 && cap[1] >= 60 && cap[2] >= 40, 'room for at least 100 short, 60 normal and 40 long games before any repeat');
}
console.log('7) a replacement for a question that nobody buzzed on');
{
  const store7 = {}, B = boot(store7), Q = B.QB, items = Q.items(), byId = {}; items.forEach(it => { byId[it.id] = it; });
  const g = Q.build('m'), L = B.LENS.m, ids = new Set(g.filter(q => q.id).map(q => q.id)), facts = new Set(g.filter(q => q.id).map(q => byId[q.id].f));
  const pick = f => g.find(f), kinds = { easy: pick(q => q.id && q.lv === 0 && !q.up), raised: pick(q => q.up), medium: pick(q => q.id && q.lv === 1), hard: pick(q => q.id && q.lv === 2), puzzle: pick(q => !q.id) };
  ok(Object.values(kinds).every(Boolean), 'a normal game holds every kind of question: easy, raised from the medium pool, medium, hard, puzzle');
  const want = { easy: 0, raised: 1, medium: 1, hard: 2 };
  for (const k of ['easy', 'raised', 'medium', 'hard']) {
    const f0 = Q.stats().free.slice(), q = kinds[k], r = Q.more(q, g), f1 = Q.stats().free.slice(), it = r && byId[r.id];
    ok(r && it && it.lv === want[k], k + ': the replacement comes from the same pool');
    ok(r && r.lv === q.lv && (!!r.up) === (!!q.up), k + ': it is played at the same stage (' + (r && r.lv) + ')');
    ok(r && !ids.has(r.id) && !facts.has(it.f), k + ': it repeats no question and no fact of this game');
    ok(r && r.o.length === 4 && new Set(r.o.map(norm)).size === 4 && r.ok >= 0 && r.ok < 4 && r.q && r.openMs > 0, k + ': a complete four-option question');
    ok(f1[want[k]] === f0[want[k]] - 1 && f1.reduce((a, b) => a + b) === f0.reduce((a, b) => a + b) - 1, k + ': exactly one question leaves the pool');
    if (r) { ids.add(r.id); facts.add(it.f); g.push(r); }
  }
  const seenKinds = new Set(); let okPz = true;
  for (let i = 0; i < 60; i++) { const r = Q.more(kinds.puzzle, g); if (!r || r.id || r.kind === kinds.puzzle.kind || r.lv !== 2 || r.o.length !== 4 || !(r.ok >= 0 && r.ok < 4) || r.revMs !== 8000) okPz = false; else seenKinds.add(r.kind); }
  ok(okPz && seenKinds.size === B.PZ_KINDS.length - 1, 'a puzzle is replaced by a puzzle of another kind (' + seenKinds.size + ' kinds seen), at no cost to the bank');
  // replacements are remembered like any shown question, and an unused one can be returned
  const f0 = Q.stats().free.slice(), r = Q.more(kinds.medium, g); Q.release([r]); const f1 = Q.stats().free.slice();
  ok(f0.join() === f1.join(), 'a replacement that was never shown returns to the pool');
  const again = boot(Object.assign({}, store7)).QB;
  ok(again.stats().free.join() === Q.stats().free.join(), 'what was drawn as a replacement stays marked as used after the page is reloaded');
  // even a level that ran dry still yields a replacement (the level starts again, as in build)
  let n = 0, last = null; const w0 = Q.stats().wraps[2];
  while (Q.stats().wraps[2] === w0 && n++ < 3000) last = Q.more(kinds.hard, g);
  ok(last && n < 3000, 'when the hard pool runs dry a replacement still comes (after ' + n + ' draws) and the restart is recorded');
}
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
