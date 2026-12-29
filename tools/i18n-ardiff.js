// The Arabic output of a question file against its version in an earlier commit, with the same random numbers.
// It shows that making a file translatable did not change what the game says in Arabic (or shows exactly what changed).
//   node tools/i18n-ardiff.js <git ref of the old version> <file in src, e.g. iq-fig.js> <files loaded before it, comma separated> [reps, default 300]
// Compares every field of every pattern defined in the file (PZ.x, TQ.x and SQ.x functions) (question, choices, right choice, picture, explanations) at difficulty 0-3.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [ref, file, pre] = process.argv.slice(2), REPS = +process.argv[5] || 300, root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const oldSrc = cp.execSync('git show ' + ref + ':src/' + file, { cwd: root, maxBuffer: 1 << 26 }).toString(), newSrc = read(file);
function world(src) {
  const window = { location: { search: '', pathname: '/' }, localStorage: { getItem: () => null, setItem: () => {} } };
  let seed = 1; const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const api = new Function('window', 'document', 'Math', pre.split(',').map(read).join('\n') + '\n' + src + '\nreturn { PZ: typeof PZ !== "undefined" ? PZ : {}, TQ: typeof TQ !== "undefined" ? TQ : {}, SQ: typeof SQ !== "undefined" ? SQ : {} };')(window, { documentElement: {} }, M);
  api.seed = s => { seed = s; }; return api;
}
const O = world(oldSrc), N = world(newSrc);
const names = (newSrc.match(/^(PZ|TQ|SQ)\.(\w+) = function/gm) || []).map(x => x.replace(/^(\w+)\.(\w+).*/, '$1.$2'));
let total = 0, same = 0; const diffs = {};
names.forEach(k => {
  for (let r = 0; r < REPS; r++) for (let d = 0; d < 4; d++) {
    const s = 77 + r * 13 + d; O.seed(s); N.seed(s);
    const g = k.split('.'), a = O[g[0]][g[1]](d), b = N[g[0]][g[1]](d);
    ['q', 'c', 'pre', 'o', 'ok', 'vis', 'rev', 'why', 'xp', 'steps', 'hide', 'readMs', 'kind'].forEach(f => {
      total++;
      if (JSON.stringify(a[f]) === JSON.stringify(b[f])) same++;
      else { const key = k + '.' + f; if (!diffs[key]) diffs[key] = { n: 0, a: JSON.stringify(a[f]), b: JSON.stringify(b[f]) }; diffs[key].n++; }
    });
  }
});
console.log(names.length + ' patterns, ' + total + ' fields compared, ' + same + ' identical');
Object.keys(diffs).forEach(k => console.log('DIFF ' + k + ' x' + diffs[k].n + '\n   old: ' + String(diffs[k].a).slice(0, 260) + '\n   new: ' + String(diffs[k].b).slice(0, 260)));
process.exit(0);
