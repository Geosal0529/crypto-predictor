// The flag questions. Run: node test/flags.test.js [realisations per flag, default 60]
// 1) the drawings (src/data-flags.js): each belongs to a country of the game, is well-formed, and holds shapes only
// 2) each flag question shows the drawing of the country that is its right choice; four different countries, all with a drawing;
//    when the flag shown is one of two that are nearly the same (Romania and Chad, the Netherlands and Luxembourg), the other is not offered
// 3) levels and ages follow the country's level; a game for adults and games for children hold flag questions with their picture
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const FILES = ['i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
const REPS = +process.argv[2] || 60;
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
const store = {}, window = { location: { search: '', pathname: '/' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
const W = new Function('window', 'document', FILES.map(read).join('\n') + '\nreturn { QB: QB, FLAGS: FLAGS, COUNTRIES: COUNTRIES, LENS: LENS };')(window, { documentElement: {} });
const ctry = {}; W.COUNTRIES.forEach(r => { const a = r.split('|'); ctry[a[0]] = +a[2]; });

console.log('1) the drawings');
const names = Object.keys(W.FLAGS);
ok(names.length >= 120, names.length + ' drawings');
let badName = 0, badForm = 0, badHold = 0, big = 0;
names.forEach(n => {
  const s = W.FLAGS[n];
  if (!ctry[n]) badName++;
  if (s.length > 10000 || s.length < 50) big++;
  // well-formed: every opened tag is closed in order
  const stack = []; let good = true;
  s.replace(/<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"<>]*")*)\s*(\/?)>/g, (all, close, tag, attrs, self) => { if (close) { if (stack.pop() !== tag) good = false; } else if (!self) stack.push(tag); return ''; });
  if (!good || stack.length || /<[^>]*</.test(s) || s.replace(/<[^>]*>/g, '').trim() !== '') badForm++;
  if (/<(script|image|foreignObject|style|text|a|iframe)\b/i.test(s) || /\son\w+=/i.test(s) || /href="(?!#)/.test(s) || /url\((?!#)/.test(s) || /javascript:/i.test(s)) badHold++;
  // every reference points to an id inside the same drawing
  (s.match(/(?:href="#|url\(#)([\w-]+)/g) || []).forEach(r => { const id = r.replace(/^.*#/, ''); if (s.indexOf('id="' + id + '"') < 0) badForm++; });
});
ok(badName === 0, 'every drawing belongs to a country of the game (' + badName + ')');
ok(badForm === 0, 'every drawing is well-formed and refers only to its own parts (' + badForm + ')');
ok(badHold === 0, 'drawings hold shapes only: no script, image, text, link or outside reference (' + badHold + ')');
ok(big === 0, 'no drawing is larger than 10 KB (' + big + ')');
const ids = {}; let dupId = 0;
names.forEach(n => (W.FLAGS[n].match(/id="[^"]+"/g) || []).forEach(i => { if (ids[i] && ids[i] !== n) dupId++; ids[i] = n; }));
ok(dupId === 0, 'no id is used by two drawings (' + dupId + ')');

console.log('2) the questions');
const items = W.QB.items().filter(it => it.k === 'flag');
ok(items.length === names.length, 'one question per drawing (' + items.length + ' / ' + names.length + ')');
const CONF = [['رومانيا', 'تشاد'], ['هولندا', 'لوكسمبورغ']];
let wrongPic = 0, badOpts = 0, together = 0, noXp = 0, far = 0, n = 0;
items.forEach(it => {
  const c = it.f.split('|')[1];
  for (let r = 0; r < REPS; r++) {
    const q = W.QB.realize(it); n++;
    if (q.o[q.ok] !== c || q.vis.indexOf(W.FLAGS[c]) < 0 || q.kind !== 'flag' || !/viewBox="0 0 640 480"/.test(q.vis)) wrongPic++;
    if (q.o.length !== 4 || q.o.some((x, j) => !W.FLAGS[x] || q.o.indexOf(x) !== j)) badOpts++;
    CONF.forEach(p => { if (p.indexOf(c) >= 0 && q.o.indexOf(p[0]) >= 0 && q.o.indexOf(p[1]) >= 0) together++; });      /* the flag shown would fit two of the choices */
    if (q.xp !== 'هذا علم ' + c + '.') noXp++;
    // exactly one drawing in the picture: the right country's
    if (names.some(x => x !== c && W.FLAGS[x] !== W.FLAGS[c] && q.vis.indexOf(W.FLAGS[x]) >= 0)) far++;
  }
});
ok(wrongPic === 0, 'the picture is the flag of the right choice (' + wrongPic + ' of ' + n + ')');
ok(far === 0, 'and holds no other flag (' + far + ')');
ok(badOpts === 0, 'four different countries, each with a drawing (' + badOpts + ')');
ok(together === 0, 'a flag is never shown with its near twin among the choices (' + together + ')');
ok(noXp === 0, 'the explanation names the country (' + noXp + ')');
ok(CONF.every(p => p.every(x => W.FLAGS[x])), 'the nearly identical pairs are among the drawings');

console.log('3) levels, ages and games');
ok(items.every(it => it.lv === ctry[it.f.split('|')[1]] - 1 && it.g === 'flag' && it.st === 'gen'), 'the level of a flag question is its country’s level');
const fit = it => W.QB.fitB(it);
ok(items.every(it => { const f = fit(it); return f && f[0] === [8, 11, 14][it.lv] && f[1] <= 15; }), 'ages: from 8 for the best-known flags, 11 and 14 for the others');
let withFlag = 0, picOK = 0, flagsIn = 0, games = 0;
[['l', {}], ['m', {}], ['l', { md: 'par', a0: 8, a1: 12 }], ['l', { md: 'sib', a0: 11, a1: 15 }], ['m', { md: 'par', a0: 5, a1: 7 }]].forEach((g, gi) => {
  for (let r = 0; r < 12; r++) {
    const qs = W.QB.build(g[0], g[1]), fl = qs.filter(q => q.kind === 'flag'); games++;
    if (gi < 4 && fl.length) withFlag++;
    if (gi === 4 && fl.length) flagsIn++;
    fl.forEach(q => { if (q.vis && q.o[q.ok] && W.FLAGS[q.o[q.ok]] && q.vis.indexOf(W.FLAGS[q.o[q.ok]]) >= 0) picOK++; else picOK = -1e9; });
  }
});
ok(withFlag >= 12, 'flag questions appear in games for adults and for children of 8 and over (' + withFlag + ' of 48 games)');
ok(picOK > 0, 'each one carries the picture of its right choice');
ok(flagsIn === 0, 'no flag question in a game for children of 5 to 7');
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
