// Lists the Arabic texts that the given source files hand to tr() and TF() (every string inside their first argument).
//   node tools/i18n-keys.js src/host.js src/player.js            one key per line: number, lines, text
// Used by test/i18n.test.js to check that each key has a translation in every language.
const fs = require('fs'), acorn = require('acorn');
function keysOf(file) {
  const src = fs.readFileSync(file, 'utf8'), ast = acorn.parse(src, { ecmaVersion: 5, locations: true }), out = [];
  // the keys inside a first argument: a string, or the two sides of a condition. A text built with '+' is made while the game runs
  // (one sentence per shape or direction): its rows are written by hand in the language table, and the language test looks for them.
  const strs = (n, line) => { if (!n) return; if (n.type === 'Literal' && typeof n.value === 'string') { if (/[\u0600-\u06FF]/.test(n.value)) out.push([n.value, line]); } else if (n.type === 'ConditionalExpression') { strs(n.consequent, line); strs(n.alternate, line); } };
  (function walk(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && /^(tr|TF)$/.test(n.callee.name) && n.arguments[0]) strs(n.arguments[0], n.loc.start.line);
    for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); }
  })(ast);
  return out;
}
module.exports = { keysOf };
if (require.main === module) {
  // --not <lang file> ...: leave out the keys that already have a row in those tables
  const args = process.argv.slice(2), ni = args.indexOf('--not'), files = ni < 0 ? args : args.slice(0, ni), have = {};
  // the tables are run, not read: many rows are made by loops (one sentence per colour, shape or direction)
  (ni < 0 ? [] : args.slice(ni + 1)).forEach(f => { require('vm').runInNewContext(fs.readFileSync(f, 'utf8'), { X: function (a) { have[a] = 1; }, XN: function () {} }); });
  const seen = {}, order = [];
  files.forEach(f => keysOf(f).forEach(([k, l]) => { if (have[k]) return; if (!seen[k]) { seen[k] = []; order.push(k); } seen[k].push(f.replace(/^.*\//, '').replace('.js', '') + ':' + l); }));
  order.forEach((k, i) => console.log((i + 1) + '\t' + k));
  console.error(order.length + ' keys');
}
