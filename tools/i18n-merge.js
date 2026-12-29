// Adds translations to a language table. Input: a numbered key list (as printed by tools/i18n-keys.js) and a block file:
//   #12            the number of the key
//   English        then five lines: English, Swedish, German, French, Spanish
// Writes rows X('عربي', 'en', 'sv', 'de', 'fr', 'es'); at the end of the table file.
// French: the space before : ; ! ? and inside « » becomes a no-break space, as French typography asks.
//   node tools/i18n-merge.js <keys.txt> <blocks.txt> <src/lang-xx.js> [--partial]      --partial: the block file may cover only some of the keys
const fs = require('fs');
const [keysF, blocksF, outF] = process.argv.slice(2).filter(a => a !== '--partial');
const keys = {}; fs.readFileSync(keysF, 'utf8').split('\n').forEach(l => { const i = l.indexOf('\t'); if (i > 0) keys[l.slice(0, i)] = l.slice(i + 1); });
const lines = fs.readFileSync(blocksF, 'utf8').split('\n'), rows = [], q = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const ph = s => (s.match(/\{\d\}/g) || []).sort().join('');
let bad = 0;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].charAt(0) !== '#') continue;
  const n = lines[i].slice(1).trim(), key = keys[n], t = lines.slice(i + 1, i + 6);
  if (key === undefined) { console.log('no key number ' + n); bad++; continue; }
  if (t.length < 5 || t.some(x => x === '' || x.charAt(0) === '#')) { console.log('key ' + n + ': five lines are needed'); bad++; continue; }
  t[3] = t[3].replace(/ ([:;!?»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');
  t.forEach((x, j) => { if (ph(x) !== ph(key)) { console.log('key ' + n + ' (' + ['en', 'sv', 'de', 'fr', 'es'][j] + '): placeholders differ: ' + key + ' / ' + x); bad++; } if (/[\u0600-\u06FF]/.test(x)) { console.log('key ' + n + ': Arabic letters in a translation'); bad++; } });
  rows.push('X(' + [key].concat(t).map(q).join(', ') + ');');
  delete keys[n];
}
const left = Object.keys(keys);
if (left.length && process.argv.indexOf('--partial') < 0) { console.log('keys without a block: ' + left.join(' ')); bad++; }
if (bad) process.exit(1);
fs.appendFileSync(outF, rows.join('\n') + '\n');
console.log('added ' + rows.length + ' rows to ' + outF);
