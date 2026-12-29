// The languages. Run: node test/i18n.test.js [reps, default 40]
// 1) the tables: every text that the code hands to tr() and TF() has a row; each row has five translations with the same
//    placeholders as the Arabic text and no Arabic letters
// 2) each language: every generated question (text, choices, category, explanation, steps, and the words drawn in its picture)
//    is free of Arabic letters
// 3) each language against Arabic with the same random numbers: the same right choice, the same numbers in the same order
//    in the question and in the choices (so a translation cannot have moved or dropped a number)
const fs = require('fs'), path = require('path'), acorn = require('acorn');
const { keysOf } = require('../tools/i18n-keys.js');
const read = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const REPS = +process.argv[2] || 40, LANGS = ['en', 'sv', 'de', 'fr', 'es'], AR = /[\u0600-\u06FF]/;
let pass = 0, fail = 0, shown = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; if (shown++ < 40) console.log('  FAIL: ' + name); } };

console.log('1) the tables');
const rows = {};
['lang-ui.js', 'lang-q.js'].forEach(f => {
  // run the table file with an X that records every row (some rows are made by loops)
  new Function('X', 'XN', read(f))(function (ar) { const t = [].slice.call(arguments, 1); if (rows[ar] && rows[ar].join('|') !== t.join('|')) ok(false, 'two different rows for «' + ar + '»'); rows[ar] = t; }, function () {});
});
const ph = s => (s.match(/\{\d\}/g) || []).sort().join('');
Object.keys(rows).forEach(k => {
  const t = rows[k];
  ok(t.length === 5 && t.every(x => typeof x === 'string' && x !== ''), 'five translations for «' + k + '»');
  ok(t.every(x => ph(x) === ph(k)), 'the same placeholders in every translation of «' + k + '»');
  ok(!t.some(x => AR.test(x)), 'no Arabic letters in the translations of «' + k + '»');
});
const CODE = ['host.js', 'player.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
let missing = 0;
CODE.forEach(f => keysOf(path.join(__dirname, '../src', f)).forEach(([k, line]) => { if (!rows[k]) { missing++; ok(false, f + ':' + line + ' has no row: «' + k + '»'); } else pass++; }));
console.log('   ' + Object.keys(rows).length + ' rows; texts in the code without a row: ' + missing);
// every counted phrase TN('key', n) has its Arabic rule (NAR) and its singular and plural in the five languages (XN)
const xn = {};
['lang-ui.js', 'lang-q.js'].forEach(f => { new Function('X', 'XN', read(f))(function () {}, function (k) { xn[k] = [].slice.call(arguments, 1); }); });
let narObj = {};
try { narObj = new Function('window', 'document', ['i18n.js', 'lang-ui.js', 'lang-q.js', 'geo-i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js'].map(read).join('\n') + '\nreturn NAR;')({ location: { search: '', pathname: '/' }, localStorage: { getItem: () => null, setItem: () => {} } }, { documentElement: {} }); } catch (e) { ok(false, 'the Arabic number rules load: ' + e.message); }
const tnKeys = {};
fs.readdirSync(path.join(__dirname, '../src')).filter(f => /\.js$/.test(f)).forEach(f => (read(f).match(/\bTN\('([\w]+)'/g) || []).forEach(m => { tnKeys[m.replace(/^TN\('|'$/g, '')] = f; }));
Object.keys(tnKeys).forEach(k => {
  ok(typeof narObj[k] === 'function' && typeof narObj[k](3) === 'string', 'the counted phrase «' + k + '» (' + tnKeys[k] + ') has its Arabic rule');
  ok(xn[k] && xn[k].length === 5 && xn[k].every(p => p instanceof Array && p.length === 2 && /\{0\}/.test(p[0] + p[1]) && !AR.test(p.join(''))), 'the counted phrase «' + k + '» has a singular and a plural in the five languages');
});
console.log('   counted phrases: ' + Object.keys(tnKeys).length);

// loads the question code in one language; Math.random is replaced by a seeded generator
const QFILES = ['i18n.js', 'lang-ui.js', 'lang-q.js', 'geo-i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js'];
function world(lang) {
  const store = {};
  const window = { location: { search: lang === 'ar' ? '' : '?l=' + lang, pathname: '/' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  let seed = 1;
  const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const api = new Function('window', 'document', 'Math', QFILES.map(read).join('\n') + '\nreturn { PZ: PZ, TQ: TQ, SQ: SQ, LG: LG, tr: tr };')(window, { documentElement: {} }, M);
  api.seed = s => { seed = s; };
  return api;
}
const text = q => [q.q, q.c, q.pre || '', q.xp || '', q.why || ''].concat(q.o || [], q.steps || [], [String(q.vis || '').replace(/<[^>]*>/g, ' '), String(q.rev || '').replace(/<[^>]*>/g, ' ')]).join(' \n ');
const nums = s => (String(s).match(/\d+(?:[.,]\d+)?/g) || []).join(' ');
// Arabic writes one and two as words (ساعة، ساعتين), so there the numbers in the question text cannot be compared one to one:
// for these patterns the test names the numbers the translated question must hold, and compares the puzzle's own data with Arabic
const QNUMS = {
  'PZ.clockadd': (q, a) => q.dbg.add === a.dbg.add && q.dbg.t0 === a.dbg.t0 && nums(q.q) === Math.floor(q.dbg.add / 60) + ' ' + (q.dbg.add % 60)
};
// Arabic writes positions as words too (الثالث), other languages as numerals (3rd, 3e): for these patterns the texts are not compared
// number by number; the puzzle's own data and the right choice must still be the same
const ORD = { 'TQ.race': 1, 'TQ.queue': 1, 'TQ.floors': 1 };
// one and two are words in Arabic wherever a noun is counted (مترين، متراً واحداً), so the digits 1 and 2 are left out on both sides
const core = s => nums(s).split(' ').filter(x => x !== '' && x !== '1' && x !== '2').join(' ');
// the data a puzzle was built from, without its texts: the same in every language when the random numbers are the same
const data = q => JSON.stringify(q.dbg === undefined ? null : q.dbg, (k, v) => (typeof v === 'string' ? undefined : v));
const A = world('ar');
LANGS.forEach(lang => {
  console.log('2-3) ' + lang);
  const W = world(lang);
  ok(W.LG === lang, 'the code runs in ' + lang);
  const all = []; ['PZ', 'TQ', 'SQ'].forEach(g => Object.keys(W[g]).forEach(n => all.push(g + '.' + n)));
  all.forEach(k => {
    const g = k.split('.');
    let arabic = 0, diff = 0, sample = '';
    for (let r = 0; r < REPS; r++) {
      for (let d = 0; d < 4; d++) {
        const s = 1000 + r * 11 + d; W.seed(s); A.seed(s);
        const q = W[g[0]][g[1]](d), a = A[g[0]][g[1]](d);
        if (AR.test(text(q))) { arabic++; if (!sample) sample = (text(q).match(/[^\n]*[\u0600-\u06FF][^\n]*/) || [''])[0].slice(0, 90); }
        if (q.ok !== a.ok || q.o.length !== a.o.length || data(q) !== data(a)) diff++;
        else if (!ORD[k] && ((QNUMS[k] ? !QNUMS[k](q, a) : core(q.q) !== core(a.q)) || q.o.map(nums).join('|') !== a.o.map(nums).join('|') || core(q.xp || q.why || '') !== core(a.xp || a.why || ''))) diff++;
      }
    }
    ok(arabic === 0, lang + ' ' + k + ': no Arabic letters (' + arabic + ' of ' + REPS * 4 + (sample ? '; e.g. ' + sample : '') + ')');
    ok(diff === 0, lang + ' ' + k + ': same right choice and same numbers as in Arabic (' + diff + ' differ)');
  });
});

// 3b) figures that carry numbers 1 to 4 side by side read in the page's direction: number 1 on the right in Arabic, on the left elsewhere
//     (found on the published trial page: the German display showed 4 3 2 1 from the left)
console.log('3b) numbered figures follow the reading direction');
['ar'].concat(LANGS).forEach(lang => {
  const W = lang === 'ar' ? A : world(lang);
  let bad = 0, seen = 0;
  for (let r = 0; r < REPS; r++) {
    for (let d = 0; d < 4; d++) {
      W.seed(5000 + r * 7 + d);
      const q = W.PZ.rotodd(d);
      [q.vis, q.rev].forEach(svg => {
        const xs = []; String(svg).replace(/<circle cx="([0-9.]+)" cy="[0-9.]+" r="24"/g, (m, x) => { xs.push(+x); return m; });
        seen++;
        if (xs.length !== 4) { bad++; return; }
        for (let i = 1; i < 4; i++) if (lang === 'ar' ? xs[i] >= xs[i - 1] : xs[i] <= xs[i - 1]) { bad++; break; }
      });
    }
  }
  ok(bad === 0 && seen === REPS * 8, lang + ' PZ.rotodd: figure 1 comes first in the reading direction (' + bad + ' of ' + seen + ' pictures do not)');
});

// 4) the question bank (bankq.js) in each language: countries, capitals, continents, computed questions, calendar, kid facts.
//    Each item is the same item as in Arabic (same id, level, kind); with the same random numbers a computed question has the same
//    numbers, the same choices and the same right choice; a geography question has the name that the language table gives the same
//    country; a calendar question has the translated names in the same places. Then whole games, for adults and for children.
console.log('4) the question bank');
// sub: the Arabic bank without the questions that exist in Arabic only (the written bank, the tables, the word lists), so that an item is
// not dropped because a written Arabic question already asks the same thing (the full Arabic bank drops such doubles)
function bank(lang, sub) {
  const store = {};
  const window = { location: { search: lang === 'ar' ? '' : '?l=' + lang, pathname: '/' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  let seed = 1;
  const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const api = new Function('window', 'document', 'Math', QFILES.concat(['bankq.js']).map(read).join('\n') +
    (sub ? '\nBANK = { e: [], m: [], h: [] }; TABLES = TABLES.filter(function (t) { return t.k === "kid"; }); CATS = {}; WORDS = [];' : '') + '\nreturn { QB: QB, MY: MY, LG: LG, tr: tr, capX: capX, ctryX: ctryX, LENS: LENS };')(window, { documentElement: {} }, M);
  api.seed = s => { seed = s; };
  return api;
}
const BA = bank('ar', true), arItem = {}, arKinds = {};
BA.QB.items().forEach(it => { arItem[it.id] = it; arKinds[it.k] = (arKinds[it.k] || 0) + 1; });
const FULL = bank('ar');
ok(FULL.QB.items().length > 4000 && FULL.QB.items().every(it => !arItem[it.id] || arItem[it.id].k === it.k), 'ar: the full Arabic bank holds the written questions too (' + FULL.QB.items().length + ' items)');
const CALK = { mna: 1, mnb: 1, dya: 1, dyb: 1, dy2: 1, dyn: 1 }, GEOK = { cap: 1, capr: 1, cont: 1, flag: 1 };
const SAME = ['add', 'sub', 'mul', 'div', 'half', 'dbl', 'mul2', 'asb', 'pct', 'sq', 'rt', 'min', 'sec', 'chg', 'dvc', 'clk', 'ord', 'ord2', 'mm', 'rem', 'age', 'spd', 'dig', 'k1a', 'k1s', 'k1n', 'k1p', 'k1b', 'k1m', 'k1c',
  'sqa', 'sqd', 'sqg', 'sqq', 'sqt', 'sqm', 'sqf', 'dya', 'dyb', 'dy2', 'dyn', 'cont', 'kid', 'flag'];
const bidi = s => String(s).replace(/[\u202A\u202C]/g, '');
LANGS.forEach(lang => {
  const B = bank(lang), items = B.QB.items(), kinds = {}, bad = { ar: 0, item: 0, shape: 0, calc: 0, cal: 0, geo: 0, kid: 0 }, eg = {};
  const note = (k, it, q) => { bad[k]++; if (!eg[k]) eg[k] = it.k + ' ' + it.id + ': ' + bidi(q ? q.q + ' {' + q.o.join('|') + '}' + q.ok + ' ⇒ ' + q.xp : '').slice(0, 150); };
  ok(B.LG === lang, lang + ': the bank is built in this language');
  ok(B.QB.stats().issues.length === 0, lang + ': the bank reports no problem (' + B.QB.stats().issues.slice(0, 3).join('; ') + ')');
  items.forEach((it, i) => {
    const a = arItem[it.id];
    kinds[it.k] = (kinds[it.k] || 0) + 1;
    if (!a || a.k !== it.k || a.lv !== it.lv || a.g !== it.g || a.f !== it.f || a.st !== it.st) { note('item', it); return; }
    for (let r = 0; r < 2; r++) {
      const sd = 3000 + i * 5 + r; B.seed(sd); BA.seed(sd);
      const q = B.QB.realize(it), qa = BA.QB.realize(a);
      if (AR.test([q.q, q.c, q.xp].concat(q.o).join(' '))) note('ar', it, q);
      if (q.o.length !== 4 || q.o.some((x, j) => x === '' || x === undefined || q.o.indexOf(x) !== j) || !(q.ok >= 0 && q.ok < 4) || !q.q || !q.c) note('shape', it, q);
      if (GEOK[it.k]) {
        const ctry = it.f.split('|')[1], want = it.k === 'cap' ? B.capX(ctry) : it.k === 'capr' || it.k === 'flag' ? B.ctryX(ctry) : B.tr(qa.o[qa.ok]);
        // a flag question shows the same drawing as in Arabic and names the same country; the other kinds name the country or its capital in the question
        if (!want || q.o[q.ok] !== want || q.xp.indexOf(B.ctryX(ctry)) < 0 || q.xp.indexOf(want) < 0) note('geo', it, q);
        else if (it.k === 'flag' ? (!q.vis || q.vis !== qa.vis || q.kind !== 'flag' || ctry !== qa.o[qa.ok]) : q.q.indexOf(it.k === 'capr' ? B.capX(ctry) : B.ctryX(ctry)) < 0) note('geo', it, q);
      } else if (it.k === 'kid') {
        const row = B.tr('kid:' + a.text).split('|');
        if (row.length !== 5 || q.q !== row[0] || q.o[q.ok] !== row[1] || q.o.slice().sort().join('|') !== row.slice(1).sort().join('|') || q.ok !== qa.ok) note('kid', it, q);
      } else if (CALK[it.k] || it.k === 'mnd') {
        if (q.ok !== qa.ok || (it.k !== 'mnd' && q.o.some((x, j) => x !== B.tr(qa.o[j]))) || (it.k === 'mnd' && q.o.join('|') !== qa.o.join('|')) || core(q.q) !== core(qa.q) || core(q.xp) !== core(qa.xp)) note('cal', it, q);
      } else if (q.ok !== qa.ok || q.o.join('|') !== qa.o.join('|') || core(q.q) !== core(qa.q) || core(q.xp) !== core(qa.xp) || !q.xp) note('calc', it, q);
    }
  });
  ok(bad.item === 0, lang + ': every item is an item of the Arabic bank with the same level and kind (' + bad.item + (eg.item ? '; e.g. ' + eg.item : '') + ')');
  ok(bad.ar === 0, lang + ': no Arabic letters in any bank question (' + bad.ar + ' of ' + items.length * 2 + (eg.ar ? '; e.g. ' + eg.ar : '') + ')');
  ok(bad.shape === 0, lang + ': four different choices, a right one, a category (' + bad.shape + (eg.shape ? '; e.g. ' + eg.shape : '') + ')');
  ok(bad.calc === 0, lang + ': computed questions have the numbers, choices and right choice of Arabic (' + bad.calc + (eg.calc ? '; e.g. ' + eg.calc : '') + ')');
  ok(bad.cal === 0, lang + ': calendar questions have the translated names in the same places (' + bad.cal + (eg.cal ? '; e.g. ' + eg.cal : '') + ')');
  ok(bad.geo === 0, lang + ': capitals and continents name the same country and its capital as the language table (' + bad.geo + (eg.geo ? '; e.g. ' + eg.geo : '') + ')');
  ok(bad.kid === 0, lang + ': kid facts are the rows of the language table, right choice first (' + bad.kid + (eg.kid ? '; e.g. ' + eg.kid : '') + ')');
  SAME.forEach(k => ok(kinds[k] === arKinds[k], lang + ': as many «' + k + '» items as in Arabic (' + kinds[k] + ' / ' + arKinds[k] + ')'));
  ['mna', 'mnb', 'mnd'].forEach(k => ok(kinds[k] * 2 === arKinds[k], lang + ': one month naming, so half the «' + k + '» items of Arabic (' + kinds[k] + ' / ' + arKinds[k] + ')'));
  ['cap', 'capr'].forEach(k => ok(kinds[k] <= arKinds[k] && kinds[k] >= arKinds[k] - 6, lang + ': capitals: all but a few of the Arabic ones (' + kinds[k] + ' / ' + arKinds[k] + ')'));
  Object.keys(kinds).forEach(k => ok(SAME.indexOf(k) >= 0 || /^(mna|mnb|mnd|cap|capr)$/.test(k), lang + ': kind «' + k + '» is one that was translated'));
  // whole games: the usual settings, then children's ages; with and without the parents' questions
  let games = 0, arabic = 0, short = 0, sample = '';
  B.MY.add('Capital of Sweden?', ['Stockholm', 'Oslo', 'Helsinki', 'Berlin'], 'It lies on Lake Mälaren.');
  [['s', {}], ['m', { mix: 'iq' }], ['l', {}], ['m', { my: 1 }], ['s', { md: 'par', a0: 5, a1: 7 }], ['m', { md: 'mom', a0: 8, a1: 10 }], ['l', { md: 'sib', a0: 11, a1: 15 }], ['m', { md: 'rel', a0: 5, a1: 15, mix: 'iq' }], ['m', { md: 'dad', a0: 6, a1: 6, my: 1 }]].forEach((g, gi) => {
    for (let r = 0; r < 3; r++) {
      B.seed(700 + gi * 13 + r);
      const qs = B.QB.build(g[0], g[1]), L = B.LENS[g[0]];
      games++;
      if (qs.length !== L.e + L.m + L.h) short++;
      qs.forEach(q => { if (AR.test(text(q))) { arabic++; if (!sample) sample = (text(q).match(/[^\n]*[\u0600-\u06FF][^\n]*/) || [''])[0].slice(0, 90); } });
    }
  });
  ok(arabic === 0, lang + ': ' + games + ' whole games (adults, children, parents’ questions) without an Arabic letter (' + arabic + (sample ? '; e.g. ' + sample : '') + ')');
  ok(short === 0, lang + ': every game has its full number of questions (' + short + ' short)');
  // the parents' questions as text: written with Q/A/W/E, read back the same; a text written by the Arabic page is read too
  const mine = B.MY.list().map(e => ({ q: e.q, o: e.o, x: e.x })), txt = B.MY.toText(mine), back = B.MY.fromText(txt), fromAr = B.MY.fromText('س: سؤال تجربة؟\nص: نعم\nخ: لا\nخ: ربما\nخ: أحياناً\nش: شرح');
  ok(/^Q: /.test(txt) && /\nA: /.test(txt) && /\nW: /.test(txt) && /\nE: /.test(txt) && !AR.test(txt), lang + ': the parents’ questions are written as text with Q, A, W, E');
  ok(back.length === 1 && back[0].q === mine[0].q && back[0].o.join('|') === mine[0].o.join('|') && back[0].x === mine[0].x, lang + ': and read back the same');
  ok(fromAr.length === 1 && fromAr[0].o && fromAr[0].o[0] === 'نعم' && fromAr[0].x === 'شرح', lang + ': a text written by the Arabic page is read too');
  console.log('   ' + lang + ': ' + items.length + ' bank items; kinds: ' + Object.keys(kinds).map(k => k + ' ' + kinds[k]).join(', '));
});
// and the Arabic page reads a text written with Q/A/W/E
const latin = FULL.MY.fromText('Q: Capital of Sweden?\nA: Stockholm\nW: Oslo\nW: Helsinki\nW: Berlin\nE: On Lake Mälaren.');
ok(latin.length === 1 && latin[0].o && latin[0].o[0] === 'Stockholm' && latin[0].x === 'On Lake Mälaren.', 'ar: a text written with Q, A, W, E is read by the Arabic page');
ok(/^س: /.test(FULL.MY.toText([{ q: 'سؤال؟', o: ['أ', 'ب', 'ج', 'د'], x: '' }])), 'ar: the Arabic page still writes س ص خ ش');
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
