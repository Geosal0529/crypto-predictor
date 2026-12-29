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
const CODE = ['host.js', 'player.js', 'puzzles.js', 'iq-fig.js'];
let missing = 0;
CODE.forEach(f => keysOf(path.join(__dirname, '../src', f)).forEach(([k, line]) => { if (!rows[k]) { missing++; ok(false, f + ':' + line + ' has no row: «' + k + '»'); } else pass++; }));
console.log('   ' + Object.keys(rows).length + ' rows; texts in the code without a row: ' + missing);

// loads the question code in one language; Math.random is replaced by a seeded generator
const QFILES = ['i18n.js', 'lang-ui.js', 'lang-q.js', 'geo-i18n.js', 'common.js', 'puzzles.js', 'iq-fig.js'];
function world(lang) {
  const store = {};
  const window = { location: { search: lang === 'ar' ? '' : '?l=' + lang, pathname: '/' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  let seed = 1;
  const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const api = new Function('window', 'document', 'Math', QFILES.map(read).join('\n') + '\nreturn { PZ: PZ, LG: LG, tr: tr };')(window, { documentElement: {} }, M);
  api.seed = s => { seed = s; };
  return api;
}
const text = q => [q.q, q.c, q.pre || '', q.xp || '', q.why || ''].concat(q.o || [], q.steps || [], [String(q.vis || '').replace(/<[^>]*>/g, ' '), String(q.rev || '').replace(/<[^>]*>/g, ' ')]).join(' \n ');
const nums = s => (String(s).match(/\d+(?:[.,]\d+)?/g) || []).join(' ');
// Arabic writes one and two as words (ساعة، ساعتين), so there the numbers in the question text cannot be compared one to one:
// for these patterns the test names the numbers the translated question must hold, and compares the puzzle's own data with Arabic
const QNUMS = {
  clockadd: (q, a) => q.dbg.add === a.dbg.add && q.dbg.t0 === a.dbg.t0 && nums(q.q) === Math.floor(q.dbg.add / 60) + ' ' + (q.dbg.add % 60)
};
const A = world('ar');
LANGS.forEach(lang => {
  console.log('2-3) ' + lang);
  const W = world(lang);
  ok(W.LG === lang, 'the code runs in ' + lang);
  Object.keys(W.PZ).forEach(k => {
    let arabic = 0, diff = 0, sample = '';
    for (let r = 0; r < REPS; r++) {
      for (let d = 0; d < 4; d++) {
        const s = 1000 + r * 11 + d; W.seed(s); A.seed(s);
        const q = W.PZ[k](d), a = A.PZ[k](d);
        if (AR.test(text(q))) { arabic++; if (!sample) sample = (text(q).match(/[^\n]*[\u0600-\u06FF][^\n]*/) || [''])[0].slice(0, 90); }
        if (q.ok !== a.ok || q.o.length !== a.o.length || (QNUMS[k] ? !QNUMS[k](q, a) : nums(q.q) !== nums(a.q)) || q.o.map(nums).join('|') !== a.o.map(nums).join('|') || nums(q.xp || q.why || '') !== nums(a.xp || a.why || '')) diff++;
      }
    }
    ok(arabic === 0, lang + ' ' + k + ': no Arabic letters (' + arabic + ' of ' + REPS * 4 + (sample ? '; e.g. ' + sample : '') + ')');
    ok(diff === 0, lang + ' ' + k + ': same right choice and same numbers as in Arabic (' + diff + ' differ)');
  });
});
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
