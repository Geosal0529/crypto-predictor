// Content tests for the question bank: structure, uniqueness, recomputed answers, no-repeat simulation.
// Run: node test/bank.test.js
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const FILES = ['i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
function boot(store) {
  const window = { location: { search: '' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  const document = { getElementById: () => null, documentElement: {} };
  return new Function('window', 'document', FILES.map(read).join('\n') + '\nreturn { QB: QB, LENS: LENS, TABLES: TABLES, DAYS: DAYS, WORDS: WORDS, ABC: ABC, IQ: IQ };')(window, document);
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
// a second way of asking the same fact (songs, drama characters, books): several items with one answer in a single question
{
  let multi = 0, single = 0, badM = 0, badReg = 0; const forms = {};
  A.TABLES.filter(t => t.multi).forEach(t => {
    const rows = t.rows.map(r => r.split('|')), by = {}; rows.forEach(r => { by[r[0]] = r; });
    const reg = {}; if (t.reg) Object.keys(t.reg).forEach(tag => t.reg[tag].forEach(n => { reg[n] = tag; }));
    const head = t.multi.f.split('{0}')[0];
    items.filter(i => i.k === t.k).forEach(it => {
      for (let k = 0; k < 10; k++) {
        const q = QB.realize(it), right = q.o[q.ok], own = it.f.slice(t.k.length + 1);
        if (t.near === 2 && reg[right] && q.o.some(x => reg[x] !== reg[right])) badReg++;
        if (q.q.indexOf(head) !== 0) { single++; continue; }
        multi++; forms[t.k] = (forms[t.k] || 0) + 1;
        const named = rows.filter(r => q.q.indexOf(t.multi.wrap ? '«' + r[0] + '»' : r[0]) >= 0);
        const ex = [].concat(...named.map(r => r[3] ? r[3].split(',') : []));
        if (named.length !== t.multi.n || named.some(r => r[1] !== right) || !named.includes(by[own]) || q.q.indexOf(t.multi.wrap ? '«' + own + '»' : own) !== head.length || q.o.some(x => ex.includes(x))) { badM++; if (badM < 4) console.log('   bad multi: ' + q.q + ' -> ' + right); }
      }
    });
  });
  console.log('   second presentation: ' + multi + ' of ' + (multi + single) + ' realisations (' + Object.keys(forms).map(k => k + ' ' + forms[k]).join(', ') + ')');
  ok(multi > 300 && badM === 0, 'in the several-in-one form every named item belongs to the answer, the question\'s own item comes first, and no arguably-correct name is offered');
  ok(badReg === 0, 'wrong options for singers and actors come from the same category as the answer');
}

console.log('5) games of normal length without a single repeated bank question, for as long as the bank says it can');
{
  const seen = {}; let rep = 0, factDup = 0, formTwice = 0, shown = 0, firstThin = -1, shape = 0, lvBad = 0, gen = 0, late = 0, full = 0; const mix = {}, FULL = 60;      // FULL: the games in which the bank must still give its whole share
  const L = A.LENS.m, C = QB.counts('m', 'mix'), before = QB.left('m', 'mix'), N = before - 4;      // four games are kept for the checks in section 6
  const caps = [0, Math.max(1, Math.ceil(C.mb / 4)), Math.max(1, Math.ceil(C.hb / 4))];
  for (let g = 0; g < N; g++) {
    const all = QB.build('m', { mix: 'mix' }), qs = all.filter(q => !q.pk), facts = {}, cnt = {}, st = [0, 1, 2].map(l => all.filter(q => q.lv === l));
    gen += all.length - qs.length;
    const byD = d => all.filter(q => !q.gold && QB.dif(q) === d);
    const mbN = byD(1).filter(q => !q.pk).length, hbN = byD(2).filter(q => !q.pk).length;
    if (all.length !== L.e + L.m + L.h || st[0].length !== L.e || st[1].length !== L.m || st[2].length !== L.h || byD(0).length !== L.e || byD(0).some(q => !q.pk) || byD(1).length !== L.m || byD(2).length !== L.h - 1 || mbN > C.mb || hbN > C.hb) shape++;
    if (mbN === C.mb && hbN === C.hb) full++; else { if (firstThin < 0) firstThin = g + 1; if (g < FULL) late++; }
    { const fc = {}; qs.forEach(q => { const f = QB.form(q); fc[f] = (fc[f] || 0) + 1; }); Object.keys(fc).forEach(f => { if (fc[f] > 1) formTwice++; }); }
    qs.forEach(q => { shown++; if (seen[q.id]) rep++; seen[q.id] = 1; const it = items.find(i => i.id === q.id); if (facts[it.f]) factDup++; facts[it.f] = 1; if (it.lv !== QB.dif(q) || it.lv === 0) lvBad++; const k = it.lv + it.g; cnt[k] = (cnt[k] || 0) + 1; if (g < 40) mix[it.lv + ' ' + it.g] = (mix[it.lv + ' ' + it.g] || 0) + 1; });
  }
  console.log('   ' + shown + ' bank questions shown in ' + N + ' games (plus ' + gen + ' generated intelligence and observation questions); games left before: ' + before + ', after: ' + QB.left('m', 'mix'));
  ok(shape === 0, 'every game has the stage sizes of its length (' + L.e + ' / ' + L.m + ' / ' + L.h + ') and as many questions of each difficulty: the lightest all generated, and at most ' + C.mb + ' medium and ' + C.hb + ' hard from the bank');
  ok(late === 0, 'in the first ' + FULL + ' games the bank gives its whole share, ' + C.mb + ' medium and ' + C.hb + ' hard questions (short of it in ' + late + ')');
  ok(lvBad === 0, 'no question from the easy pool: bank questions come from the medium and the hard pool, and each carries its pool as its difficulty');
  ok(rep === 0, 'no bank question shown twice in ' + N + ' normal games (' + rep + ' repeats)');
  ok(factDup === 0, 'no fact asked twice inside one game');
  ok(formTwice === 0, 'no form of bank question twice inside one game, in any of the ' + N + ' games (the owner\'s rule of 2026-12-30)');
  console.log('   the bank gave its whole share in ' + full + ' of ' + N + ' games; first game with fewer bank questions (patterns take their places): ' + (firstThin < 0 ? 'never' : 'game ' + firstThin));
  ok(QB.stats().wraps.every(w => w === 0), 'no level ran out');
  ok(before >= 100, 'bank reports at least 100 normal games available: ' + before);
  const lvN = ['easy', 'medium', 'hard'];
  [1, 2].forEach(l => { const tot = Object.keys(mix).filter(k => k[0] == l).reduce((a, k) => a + mix[k], 0); console.log('   mix in the first 40 games, ' + lvN[l] + ' pool: ' + Object.keys(mix).filter(k => k[0] == l).sort((a, b) => mix[b] - mix[a]).map(k => k.slice(2) + ' ' + Math.round(100 * mix[k] / tot) + '%').join(', ')); });
  const share = g => Object.keys(mix).filter(k => k.slice(2) === g).reduce((a, k) => a + mix[k], 0) / Object.values(mix).reduce((a, b) => a + b, 0);
  const culture = share('song') + share('drama') + share('art');
  console.log('   Arabic songs, Syrian drama and art together: ' + Math.round(culture * 100) + '% of the bank questions, about ' + (culture * (C.mb + C.hb)).toFixed(1) + ' per normal game');
  ok(culture > 0.2 && culture < 0.5, 'the owner\'s topics (songs, drama, art) are a clear but not dominant part of the bank questions');
  ok(!items.some(i => ['wlen', 'wnth', 'abcn', 'abca', 'abcb'].includes(i.k)) && !items.some(i => /الحرف (الثالث|الرابع|الخامس) في كلمة|كم حرفاً في كلمة|ترتيب الحرف|الحرف الذي يأتي/.test(i.text || '')), 'the letter questions are gone (letter of a word, letters in a word, order in the alphabet)');
}

console.log('6) persistence, release and running out');
{
  const B = boot(store);              // same storage, fresh page
  const used = JSON.parse(store['mq2.seen']).l.join(',').split(',').filter(Boolean);
  const qs = B.QB.build('m', { mix: 'mix' }).filter(q => !q.pk);
  ok(qs.length > 0 && qs.every(q => !used.includes(q.id)), 'history survives a page reload: the next game is still new');
  const Ll = A.LENS.l, Fr = boot({}), Cl = Fr.QB.counts('l', 'mix');      // on a display that has shown nothing: the bank still gives its whole share
  const f0 = Fr.QB.stats().free.slice(); const g = Fr.QB.build('l', { mix: 'mix' }); const f1 = Fr.QB.stats().free.slice(); Fr.QB.release(g);
  const f2 = Fr.QB.stats().free.slice();
  ok(g.length === Ll.e + Ll.m + Ll.h && g.filter(q => q.pk).length === Cl.e + Cl.mp + Cl.hp, 'a long game has ' + (Ll.e + Ll.m + Ll.h) + ' questions, ' + (Cl.e + Cl.mp + Cl.hp) + ' of them generated');
  ok(f1[0] === f0[0] && f1[1] === f0[1] - Cl.mb && f1[2] === f0[2] - Cl.hb && f2[0] === f0[0] && f2[1] === f0[1] && f2[2] === f0[2], 'questions of an abandoned game return to the pool, and the easy pool is not touched');
  { const F = boot({}).QB, m0 = F.stats().free.slice(), gi = F.build('m', { mix: 'iq' }), fi = F.stats().free.slice();
    ok(gi.every(q => q.pk || (q.lg && F.dif(q) === 2)) && gi.filter(q => !q.pk).length > 0 && gi.filter(q => !q.pk).every(q => F.items().find(i => i.id === q.id).g === 'logic') && fi[1] === m0[1] && fi[0] === m0[0], 'intelligence-only mode: every question is generated, except a few written thinking riddles from the hard pool'); }
  let n = 0; while (B.QB.stats().wraps.every(w => w === 0) && n < 2000) { B.QB.build('l', { mix: 'mix' }); n++; }
  ok(n > 0 && n < 2000 && B.QB.left('l', 'mix') >= 0, 'when a level runs out the bank starts it again and records it (after ' + n + ' more long games)');
  const fresh = boot({}).QB, cap = [fresh.left('s', 'mix'), fresh.left('m', 'mix'), fresh.left('l', 'mix')];
  console.log('   games without a repeated bank question from an empty history: short ' + cap[0] + ', normal ' + cap[1] + ', long ' + cap[2]);
  ok(cap[0] >= 200 && cap[1] >= 150 && cap[2] >= 100, 'room for at least 200 short, 150 normal and 100 long games before any bank question repeats');
}
console.log('7) a replacement for a bank question that nobody buzzed on (generated questions: test/iq.test.js)');
{
  const store7 = {}, B = boot(store7), Q = B.QB, items = Q.items(), byId = {}; items.forEach(it => { byId[it.id] = it; });
  const g = Q.build('m', { mix: 'mix' }), ids = new Set(g.filter(q => !q.pk).map(q => q.id)), facts = new Set(g.filter(q => !q.pk).map(q => byId[q.id].f));
  // the question to replace is taken from a stage that is not the stage of its pool, where the game has one: stage and pool are different things now
  const pick = d => g.find(q => !q.pk && Q.dif(q) === d && q.lv !== d) || g.find(q => !q.pk && Q.dif(q) === d), kinds = { medium: pick(1), hard: pick(2) };
  ok(Object.values(kinds).every(Boolean), 'a normal game holds bank questions from the medium and from the hard pool');
  ok(kinds.medium.lv !== 1 || kinds.hard.lv !== 2, 'and at least one of the two sits in a stage other than the one its pool used to mean (medium in stage ' + (kinds.medium.lv + 1) + ', hard in stage ' + (kinds.hard.lv + 1) + ')');
  const want = { medium: 1, hard: 2 };
  for (const k of ['medium', 'hard']) {
    const f0 = Q.stats().free.slice(), q = kinds[k], r = Q.more(q, g), f1 = Q.stats().free.slice(), it = r && byId[r.id];
    ok(r && it && it.lv === want[k], k + ': the replacement comes from the same pool');
    ok(r && r.lv === q.lv && !r.pk && Q.dif(r) === want[k], k + ': it is played at the stage of the question it replaces (' + (r && r.lv + 1) + ') and keeps its difficulty');
    ok(r && !ids.has(r.id) && !facts.has(it.f), k + ': it repeats no question and no fact of this game');
    ok(r && r.o.length === 4 && new Set(r.o.map(norm)).size === 4 && r.ok >= 0 && r.ok < 4 && r.q && r.openMs > 0, k + ': a complete four-option question');
    ok(f1[want[k]] === f0[want[k]] - 1 && f1.reduce((a, b) => a + b) === f0.reduce((a, b) => a + b) - 1, k + ': exactly one question leaves the pool');
    if (r) { ids.add(r.id); facts.add(it.f); g.push(r); }
  }
  // replacements are remembered like any shown question, and an unused one can be returned
  const f0 = Q.stats().free.slice(), r = Q.more(kinds.medium, g); Q.release([r]); const f1 = Q.stats().free.slice();
  ok(f0.join() === f1.join(), 'a replacement that was never shown returns to the pool');
  const again = boot(Object.assign({}, store7)).QB;
  ok(again.stats().free.join() === Q.stats().free.join(), 'what was drawn as a replacement stays marked as used after the page is reloaded');
  // even a level that ran dry still yields a replacement (the level starts again, as in build)
  let n = 0, last = null; const w0 = Q.stats().wraps[2];
  // a replacement never restarts a level: when the bank has no form left that the game has not shown, a pattern of the same degree takes the place
  let nb = 0, np = 0; while (n++ < 3000 && np < 50) { last = Q.more(kinds.hard, g); if (last && last.pk) np++; else nb++; }
  ok(last && np === 50 && Q.stats().wraps[2] === w0 && last.tr === 2 && last.lv === kinds.hard.lv, 'when the hard pool has nothing new for this game a replacement still comes: a pattern of the same degree (after ' + nb + ' bank replacements), and the level is not restarted for it');
}
console.log('8) the order of a game: where a question stands says nothing about how hard it is');
{
  // Owner's request of 2026-12-27: players must not be able to tell that "now the easy ones come". The stage is a place and a value only.
  const GAMES = 300, B = boot({}), Q = B.QB, pct = x => Math.round(100 * x);
  for (const mix of ['mix', 'iq']) for (const len of ['s', 'm', 'l']) {
    const L = B.LENS[len], n = L.e + L.m + L.h, sizes = [L.e, L.m, L.h], tag = mix + '/' + len;
    const stage = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bins = Array.from({ length: 9 }, () => [0, 0, 0]), first = [0, 0, 0];
    let missing = 0, gap = 0, run4 = 0, run5 = 0, bankOpens = 0, bankSt = [0, 0, 0], shapeBad = 0, memPair = 0, bank3 = 0, famPair = 0, famHalf = 0, goldEarly = 0; const goldAt = {};
    for (let g = 0; g < GAMES; g++) {
      const qs = Q.build(len, { mix }), d = qs.map(q => Q.dif(q));
      if (qs.length !== n || [0, 1, 2].some(lv => qs.filter(q => q.lv === lv).length !== sizes[lv]) || qs.some((q, i) => i && q.lv < qs[i - 1].lv)) shapeBad++;
      if (!qs[0].pk) bankOpens++;
      let start = 0;
      for (let lv = 0; lv < 3; lv++) {
        const part = qs.slice(start, start + sizes[lv]), c = [0, 0, 0];
        part.forEach((q, i) => { const k = Q.dif(q); if (k > 2) return; c[k]++; stage[lv][k]++; bins[lv * 3 + Math.min(2, Math.floor(3 * i / part.length))][k]++; if (!q.pk) bankSt[lv]++; });
        const k0 = Q.dif(part[0]); if (k0 <= 2) first[k0]++;
        if (c.some(x => x === 0)) missing++;
        gap = Math.max(gap, Math.max(...c) - Math.min(...c));
        start += sizes[lv];
      }
      let r = 1, gm = 1;
      for (let i = 1; i < qs.length; i++) { if (qs[i].lv === qs[i - 1].lv && d[i] === d[i - 1]) { r++; gm = Math.max(gm, r); } else r = 1; }
      if (gm >= 4) run4++; if (gm >= 5) run5++;
      qs.forEach((q, i) => { if (i && q.hide && qs[i - 1].hide && q.lv === qs[i - 1].lv) memPair++; if (i > 1 && !q.pk && !qs[i - 1].pk && !qs[i - 2].pk && q.lv === qs[i - 2].lv) bank3++;
        if (i && q.pk && qs[i - 1].pk && q.fam === qs[i - 1].fam && q.lv === qs[i - 1].lv) famPair++; });
      // one family of generated questions in a stage: above half of the stage two of them must come back to back
      for (let lv = 0; lv < 3; lv++) { const part = qs.filter(q => q.lv === lv), c = {}; part.forEach(q => { if (q.pk) c[q.fam] = (c[q.fam] || 0) + 1; }); if (Object.keys(c).some(f => c[f] > Math.floor(part.length / 2))) famHalf++; }
      const gi = qs.findIndex(q => q.gold), g0 = L.e + L.m, rel = gi - g0; goldAt[rel] = (goldAt[rel] || 0) + 1; if (gi < 0 || rel < Math.ceil((L.h - 1) / 2)) goldEarly++;
      Q.release(qs);
    }
    const all = [0, 1, 2].map(k => stage[0][k] + stage[1][k] + stage[2][k]), tot = all[0] + all[1] + all[2], whole = all.map(x => x / tot);
    const share = a => { const t = a[0] + a[1] + a[2]; return a.map(x => x / t); };
    const stDev = Math.max(...stage.map(a => Math.max(...share(a).map((x, k) => Math.abs(x - whole[k])))));
    const binDev = Math.max(...bins.map(a => Math.max(...share(a).map((x, k) => Math.abs(x - whole[k])))));
    const firstDev = Math.max(...share(first).map((x, k) => Math.abs(x - whole[k])));
    console.log('   ' + tag + ': two generated questions of one family back to back in ' + famPair + ' places in ' + GAMES + ' games; a family holding more than half of a stage in ' + famHalf + ' stages; the golden question took ' + Object.keys(goldAt).length + ' different places, the earliest ' + (1 + Math.min(...Object.keys(goldAt).map(Number))) + ' of ' + L.h + ' in the last stage');
    console.log('   ' + tag + ': light / medium / hard in the whole game ' + whole.map(pct).join(' / ') + '%; by stage ' + stage.map(a => share(a).map(pct).join('/')).join(' | ') +
      '; first question of a stage ' + share(first).map(pct).join('/') + '; a bank question opens the game in ' + pct(bankOpens / GAMES) + '%; bank questions per stage ' + bankSt.map(x => (x / GAMES).toFixed(1)).join(' / ') +
      '; four of one difficulty in a row in ' + pct(run4 / GAMES) + '% of games');
    ok(shapeBad === 0, tag + ': the stages keep their sizes and their order');
    ok(missing === 0, tag + ': every stage of every game holds light, medium and hard questions');
    ok(gap <= 5, tag + ': no stage is dominated by one difficulty (largest gap between two difficulties in a stage: ' + gap + ' questions)');
    ok(stDev <= 0.04, tag + ': each stage has the same share of each difficulty as the whole game (largest difference ' + (100 * stDev).toFixed(1) + ' points)');
    ok(binDev <= 0.07, tag + ': so do the beginning, the middle and the end of each stage (largest difference ' + (100 * binDev).toFixed(1) + ' points)');
    ok(firstDev <= 0.08, tag + ': and the first question of a stage (largest difference ' + (100 * firstDev).toFixed(1) + ' points)');
    ok(run5 === 0 && run4 <= GAMES * 0.1, tag + ': never five questions of one difficulty in a row, four in ' + run4 + ' of ' + GAMES + ' games');
    ok(memPair === 0 || memPair <= GAMES * 0.05, tag + ': two memory questions back to back in ' + memPair + ' places');
    ok(bank3 <= GAMES * 0.02, tag + ': three bank questions in a row in ' + bank3 + ' places');
    ok(famHalf <= GAMES * 0.01, tag + ': no family of generated questions holds more than half of a stage (' + famHalf + ' stages)');
    // Measured over many runs of this section: 0 or 1 place in 300 'intelligence and knowledge' games, and on average 3 (normal) to 6 (long) in 300
    // 'intelligence only' games, where the text puzzles are a third of all questions. Before the spread it was 90 to 150 (and 30 to 60 in the build before).
    ok(famPair <= GAMES * 0.06, tag + ': two generated questions of one family are practically never back to back, the golden question included (' + famPair + ' places in ' + GAMES + ' games)');
    ok(goldEarly === 0 && Object.keys(goldAt).length >= 3, tag + ': the golden question is in the second half of the last stage, and not always in the same place');
    if (mix === 'mix') ok(bankOpens > GAMES * 0.18 && bankOpens < GAMES * 0.48 && bankSt.every((x, lv) => Math.abs(x / GAMES - (bankSt[0] + bankSt[1] + bankSt[2]) / GAMES * sizes[lv] / n) < 1.2), tag + ': bank questions are spread over the three stages like the rest, and one of them can open the game');
  }
  // the old order is still there behind an option (and one constant in bankq.js): light, then medium, then hard
  const old = Q.build('m', { mix: 'mix', staged: 1 });
  ok([0, 1, 2].every(lv => old.filter(q => q.lv === lv && !q.gold).every(q => Q.dif(q) === lv)), 'with the option "staged" the old order comes back: each stage holds one difficulty');
  Q.release(old);
}
console.log('9) knowledge only (owner, 2027-01-01): quick questions, no calculation, no thinking puzzles, no drawn patterns');
{
  const KN = it => it.g !== 'math' && it.g !== 'logic' && it.g !== 'word' && it.k !== 'dyn' && it.k !== 'dy2';      // written here on its own, not taken from the bank's code
  const B = boot({}), Q = B.QB, its = Q.items(), byId = {}; its.forEach(it => { byId[it.id] = it; });
  ok(its.filter(KN).length > 2500 && its.filter(it => !KN(it)).length > 1000, 'the bank holds both sorts (' + its.filter(KN).length + ' knowledge, ' + its.filter(it => !KN(it)).length + ' calculation and thinking)');
  ok(its.every(it => Q.isKnow(it) === KN(it)), 'the bank\'s own rule says the same for every question');
  const sample = { math: 0, logic: 0, word: 0 }; its.forEach(it => { if (sample[it.g] !== undefined) sample[it.g]++; });
  ok(sample.math > 900 && sample.logic > 150 && sample.word > 50, 'arithmetic and sequences (' + sample.math + '), thinking puzzles (' + sample.logic + ') and letter puzzles (' + sample.word + ') are all left out');
  const goldAt = {};
  for (const len of ['m', 's', 'l']) {
    const L = B.LENS[len], N = L.e + L.m + L.h, C = Q.counts(len, 'kn');
    ok(C.kn && C.e + C.mp + C.hp === 0 && C.mb === L.e + L.m && C.hb === L.h, len + ': no patterns planned, ' + C.mb + ' medium and ' + C.hb + ' hard knowledge questions');
    for (let k = 0; k < 6; k++) {
      const g = Q.build(len, { mix: 'kn' }), forms = {}, facts = {};
      ok(g.length === N && [0, 1, 2].every(lv => g.filter(q => q.lv === lv).length === [L.e, L.m, L.h][lv]) && g.every((q, i) => !i || q.lv >= g[i - 1].lv), len + ': ' + N + ' questions in the three stages of the usual sizes');
      ok(g.every(q => !q.pk && byId[q.id] && KN(byId[q.id])), len + ': every question is a knowledge question from the bank, none is a pattern, a sum or a puzzle');
      ok(g.every(q => q.mx === 'kn'), len + ': each carries the kind of the game');
      { const gi = g.findIndex(q => q.gold), gq = g[gi]; goldAt[len + (gi - L.e - L.m)] = 1;
        ok(g.filter(q => q.gold).length === 1 && byId[gq.id].lv === 2 && gq.lv === 2 && Q.dif(gq) === 3 && gi - (L.e + L.m) >= Math.ceil((L.h - 1) / 2), len + ': one golden question, a knowledge question from the hard pool, in the second half of the last stage');
        const r = Q.more(gq, g); ok(r && !r.pk && KN(byId[r.id]) && byId[r.id].lv === 2 && r.mx === 'kn' && r.lv === 2, len + ': the replacement of the golden question is a hard knowledge question again'); }
      ok(g.filter(q => byId[q.id].lv === 1).length === C.mb && g.filter(q => byId[q.id].lv === 2).length === C.hb && g.every(q => Q.dif(q) === (q.gold ? 3 : byId[q.id].lv)), len + ': ' + C.mb + ' from the medium pool, ' + C.hb + ' from the hard pool, none from the easy one');
      g.forEach(q => { const f = Q.form(q); forms[f] = (forms[f] || 0) + 1; facts[byId[q.id].f] = (facts[byId[q.id].f] || 0) + 1; });
      ok(Object.keys(facts).length === N, len + ': no fact twice in a game');
      const nf = Object.keys(forms).length, most = Math.max(...Object.values(forms));
      if (len === 's') ok(nf === N, 's: thirty questions in thirty different forms (' + nf + ')');
      else ok(nf >= (k === 0 && len === 'm' ? 38 : 32) && most <= Math.ceil(N * 0.16), len + ': many different forms (' + nf + '; at least 38 in the first normal game of a screen, 32 once the small forms have been used), and the most frequent one at most ' + Math.ceil(N * 0.16) + ' times (' + most + ')');
      ok(g.every((q, i) => !i || q.lv !== g[i - 1].lv || q.c !== g[i - 1].c || g.filter(x => x.lv === q.lv && x.c === q.c).length * 2 > g.filter(x => x.lv === q.lv).length + 1), len + ': no two questions of one topic in a row, unless the topic fills more than half its stage');
    }
  }
  ok(['s', 'm', 'l'].every(len => Object.keys(goldAt).filter(k => k[0] === len).length >= 2), 'the golden question is not always at the same place (' + Object.keys(goldAt).length + ' places in 18 games)');
  // the other kinds of game are as they were: nothing is marked knowledge-only
  ok(Q.build('m', { mix: 'mix' }).every(q => q.mx === undefined) && Q.build('m', { mix: 'iq' }).every(q => q.mx === undefined), 'the other two kinds of game are built as before (no mark on their questions)');
  // a replacement in a knowledge-only game is knowledge again, for ever
  { const S = boot({}).QB, g = S.build('m', { mix: 'kn' }), by = {}; S.items().forEach(it => { by[it.id] = it; });
    let bad = 0, n = 0, cur = g[7], all = g.slice(), facts = new Set(g.map(q => by[q.id].f));
    for (; n < 400; n++) { const r = S.more(cur, all); if (!r || r.pk || !by[r.id] || !KN(by[r.id]) || r.mx !== 'kn' || r.lv !== g[7].lv || by[r.id].lv < 1 || facts.has(by[r.id].f)) { bad++; break; } facts.add(by[r.id].f); all.push(r); cur = r; }
    ok(bad === 0 && n === 400, 'four hundred replacements in a row in a knowledge-only game: each a knowledge question from the medium or hard pool, none a pattern, none repeating a fact of the game (' + n + ')'); }
  // running out: the level starts again and the games stay whole
  { const S = boot({}).QB, L = B.LENS.l, N = L.e + L.m + L.h, by = {}; S.items().forEach(it => { by[it.id] = it; });
    const left0 = S.left('l', 'kn'); let whole = true, games = 0, seen = {}, firstBack = -1;
    ok(left0 >= 15 && left0 < 60, 'a fresh screen has long knowledge-only games for ' + left0 + ' evenings before a question comes back');
    while (games < left0 + 8) { const g = S.build('l', { mix: 'kn' }); games++; if (g.length !== N || g.some(q => q.pk || !KN(by[q.id]))) whole = false; g.forEach(q => { if (seen[q.id] && firstBack < 0) firstBack = games; seen[q.id] = 1; }); }
    ok(whole, 'after the bank has run out the games are still whole and still knowledge only (' + games + ' long games)');
    ok(firstBack > left0 && S.wraps()[1] + S.wraps()[2] > 0, 'no question came back before game ' + (left0 + 1) + ' (first in game ' + firstBack + '), and the restart is recorded for the notice in the waiting room');
    ok(S.left('l', 'mix') >= 0, 'the count for the mixed game still answers'); }
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
