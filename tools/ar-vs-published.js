// The Arabic game of this tree against the published preview.11 source (db0b430), with the same random numbers:
// every logic pattern at every degree it serves, and every bank item present in both. Lists exactly which Arabic texts differ.
const fs = require('fs'), cp = require('child_process');
const root = require('path').join(__dirname, '..'), REF = process.argv[2] || 'db0b430', REPS = +(process.argv[3] || 150);
const cur = f => fs.readFileSync(root + '/src/' + f, 'utf8'), old = f => cp.execSync('git show ' + REF + ':src/' + f, { cwd: root, maxBuffer: 1 << 27 }).toString();
const OLDF = ['common.js', 'engine.js', 'mq.js', 'data-geo.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
const NEWF = ['i18n.js', 'lang-ui.js', 'lang-q.js', 'geo-i18n.js', 'common.js', 'engine.js', 'mq.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
function world(files, get) {
  const store = {}, window = { location: { search: '', pathname: '/', protocol: 'http:', host: 'x' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, addEventListener() {}, navigator: {} };
  let seed = 1; const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const api = new Function('window', 'document', 'Math', 'navigator', files.map(get).join('\n') + '\nreturn { QB: QB, IQ: IQ };')(window, { documentElement: {}, createElement: () => ({ style: {} }) }, M, {});
  api.seed = s => { seed = s; }; return api;
}
const O = world(OLDF, old), N = world(NEWF, cur);
const J = v => JSON.stringify(v, (k, x) => (typeof x === 'function' ? undefined : x));
let total = 0, same = 0; const diffs = {};
const note = (key, a, b) => { total++; if (a === b) { same++; return; } if (!diffs[key]) diffs[key] = { n: 0, a, b }; diffs[key].n++; };
// patterns
const ol = {}; O.IQ.list.forEach(e => { ol[e.pk] = e; });
console.log('patterns: published ' + O.IQ.list.length + ', now ' + N.IQ.list.length + '; same list and degrees: ' + (J(O.IQ.list.map(e => [e.pk, e.fam, e.lo, e.hi])) === J(N.IQ.list.map(e => [e.pk, e.fam, e.lo, e.hi]))));
N.IQ.list.forEach(e => {
  if (!ol[e.pk]) { console.log('new pattern ' + e.pk); return; }
  for (let t = e.lo; t <= e.hi; t++) for (let r = 0; r < REPS; r++) {
    const s = 91 + r * 17 + t; O.seed(s); N.seed(s);
    const a = O.IQ.gen(e.pk, t), b = N.IQ.gen(e.pk, t);
    ['q', 'c', 'pre', 'o', 'ok', 'vis', 'rev', 'why', 'xp', 'steps', 'hide', 'readMs', 'kind', 'fam'].forEach(f => note('pattern ' + e.pk + ' .' + f, J(a[f]), J(b[f])));
  }
});
// bank
const oi = {}; O.QB.items().forEach(it => { oi[it.id] = it; });
let both = 0, onlyNew = {}, gone = 0; const ni = {};
N.QB.items().forEach(it => { ni[it.id] = 1; const a = oi[it.id]; if (!a) { onlyNew[it.k] = (onlyNew[it.k] || 0) + 1; return; } both++;
  note('bank item meta ' + it.k, [a.lv, a.g, a.k, a.c, a.st].join('|'), [it.lv, it.g, it.k, it.c, it.st].join('|'));
  for (let r = 0; r < 3; r++) { const s = 500 + r * 7 + both; O.seed(s); N.seed(s); const x = O.QB.realize(a), y = N.QB.realize(it); ['q', 'o', 'ok', 'xp', 'why', 'c'].forEach(f => note('bank ' + it.k + ' .' + f, J(x[f]), J(y[f]))); } });
O.QB.items().forEach(it => { if (!ni[it.id]) gone++; });
console.log('bank: published ' + O.QB.items().length + ' items, now ' + N.QB.items().length + '; in both ' + both + '; only now ' + J(onlyNew) + '; gone ' + gone);
console.log(total + ' comparisons, ' + same + ' identical, ' + Object.keys(diffs).length + ' kinds of difference:');
Object.keys(diffs).forEach(k => { const d = diffs[k]; console.log('  ' + k + ' x' + d.n + '\n     published: ' + String(d.a).slice(0, 260) + '\n     now:       ' + String(d.b).slice(0, 260)); });
