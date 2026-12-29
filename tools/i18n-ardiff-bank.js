// The Arabic question bank against its version in an earlier commit, with the same random numbers:
// every item (id, level, group, kind, category) and what it realises to (question, choices, right choice, explanation),
// then whole games for the usual settings and for children's ages. Shows that making bankq.js translatable changed nothing in Arabic.
//   node tools/i18n-ardiff-bank.js <git ref of the old bankq.js> [realisations per item, default 3]
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ref = process.argv[2], REPS = +process.argv[3] || 3, root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const PRE = ['i18n.js', 'lang-ui.js', 'lang-q.js', 'geo-i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js'];
const oldSrc = cp.execSync('git show ' + ref + ':src/bankq.js', { cwd: root, maxBuffer: 1 << 26 }).toString();
function world(src) {
  const store = {}, window = { location: { search: '', pathname: '/' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  let seed = 1; const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const api = new Function('window', 'document', 'Math', PRE.map(read).join('\n') + '\n' + src + '\nreturn { QB: QB, MY: MY };')(window, { documentElement: {} }, M);
  api.seed = s => { seed = s; }; return api;
}
const O = world(oldSrc), N = world(read('bankq.js'));
const strip = q => JSON.stringify(q, (k, v) => (typeof v === 'function' ? undefined : v));
let total = 0, same = 0; const diffs = [];
const cmp = (a, b, what) => { total++; if (a === b) same++; else if (diffs.length < 12) diffs.push(what + '\n   old: ' + String(a).slice(0, 300) + '\n   new: ' + String(b).slice(0, 300)); };
const io = O.QB.items(), in_ = N.QB.items();
cmp(io.length, in_.length, 'number of items');
for (let i = 0; i < Math.min(io.length, in_.length); i++) {
  const a = io[i], b = in_[i];
  cmp([a.id, a.lv, a.g, a.k, a.c, a.f, a.st, a.text].join(' | '), [b.id, b.lv, b.g, b.k, b.c, b.f, b.st, b.text].join(' | '), 'item ' + i);
  for (let r = 0; r < REPS; r++) { O.seed(1000 + i * 7 + r); N.seed(1000 + i * 7 + r); cmp(strip(O.QB.realize(a)), strip(N.QB.realize(b)), 'realise ' + a.id + ' (' + a.k + ')'); }
}
[['s', { mix: 'mix' }], ['m', { mix: 'iq' }], ['l', { mix: 'mix' }], ['m', { mix: 'mix', md: 'par', a0: 5, a1: 7 }], ['l', { mix: 'mix', md: 'mom', a0: 8, a1: 10 }], ['m', { mix: 'iq', md: 'sib', a0: 11, a1: 15 }]].forEach((g, gi) => {
  for (let r = 0; r < 4; r++) { O.seed(500 + gi * 31 + r); N.seed(500 + gi * 31 + r); cmp(strip(O.QB.build(g[0], g[1])), strip(N.QB.build(g[0], g[1])), 'game ' + g[0] + ' ' + JSON.stringify(g[1])); }
});
console.log(io.length + ' items; ' + total + ' comparisons, ' + same + ' identical');
diffs.forEach(d => console.log('DIFF ' + d));
process.exit(0);
