// Validates the question bank and the generated puzzles.
const fs = require('fs'), vm = require('vm'), path = require('path');
global.window = global; global.document = { getElementById() { return null; } };
global.location = { search: '' }; window.location = global.location;
const ctx = ['i18n.js', 'common.js', 'bank.js', 'puzzles.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
vm.runInThisContext(ctx + '\n;globalThis.BANK=BANK;globalThis.PZ=PZ;');
// the drawn patterns kept from the previous version, with the difficulty degrees each is used at (the new patterns: test/iq.test.js)
const KEPT = { count: [0, 1], arrows: [0, 1], odd: [0, 1], memWords: [1, 2], memNums: [1, 2], memColors: [0, 1], stroop: [0, 1], chain: [1, 2] };
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };
const seen = new Set();
for (const k of ['e', 'm', 'h']) {
  for (const q of BANK[k]) {
    if (q.length !== 6) fail('fields ' + q[1]);
    if (new Set(q.slice(2)).size !== 4) fail('duplicate options ' + q[1]);
    if (q.some(x => typeof x !== 'string' || !x.trim())) fail('empty ' + q[1]);
    if (seen.has(q[1])) fail('duplicate question ' + q[1]); seen.add(q[1]);
    if (!/[؟…]/.test(q[1])) fail('no question mark: ' + q[1]);
  }
  console.log(k, BANK[k].length, 'questions; longest', Math.max(...BANK[k].map(q => q[1].length)), 'chars; longest option', Math.max(...BANK[k].flatMap(q => q.slice(2)).map(s => s.length)));
}
// arithmetic / counting claims in the hard bank, recomputed
const ans = t => BANK.h.find(q => q[1].includes(t))[2];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const digits = range(1, 100).join('');
const eq = (name, got, want) => { if (String(got) !== String(want)) fail(name + ': bank says ' + got + ', computed ' + want); };
eq('nines', ans('الرقم 9'), [...digits].filter(c => c === '9').length);
eq('zeros', ans('كم صفراً'), [...digits].filter(c => c === '0').length);
eq('contains 3', ans('يحتوي على الرقم 3'), range(1, 50).filter(n => String(n).includes('3')).length);
eq('31-day months', ans('31 يوماً'), range(0, 11).filter(m => new Date(2026, m + 1, 0).getDate() === 31).length);
eq('minutes/day', ans('دقيقة في اليوم'), 24 * 60);
eq('2+2x2', ans('2 + 2 × 2'), 2 + 2 * 2);
eq('30 / half + 10', ans('اقسم 30'), 30 / 0.5 + 10);
eq('n(n+1)', ans('2 ، 6 ، 12'), 6 * 7);
eq('fib', ans('1 ، 1 ، 2 ، 3'), 8 + 13);
eq('odd steps', ans('3 ، 6 ، 11'), 27 + 11);
eq('factorial', ans('1 ، 2 ، 6 ، 24'), 720);
eq('primes', ans('2 ، 3 ، 5 ، 7'), 17);
eq('wed+100', ans('بعد 100 يوم'), ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][(3 + 100) % 7]);
eq('clock angle', ans('3:15'), Math.abs((3 * 30 + 15 * 0.5) - 15 * 6) + ' درجات');
{ let overlaps = 0; for (let s = 1; s < 12 * 3600; s++) { const h = s / 120, m = s / 10 % 360; const h2 = (s + 1) / 120, m2 = (s + 1) / 10 % 360; if ((m - h) < 0 && (m2 - h2) >= 0) overlaps++; } eq('hand overlaps (+1 for 12:00 start)', ans('يتطابق عقربا'), overlaps + 1); }
{ let pos = 0, day = 0; for (;;) { day++; pos += 3; if (pos >= 10) break; pos -= 2; } eq('snail', ans('حلزون'), 'اليوم ' + ['', '', '', '', '', '', '', 'السابع', 'الثامن', 'التاسع', 'العاشر'][day]); }
eq('father/son', ans('4 أضعاف'), range(1, 60).find(x => 4 * x + 20 === 2 * (x + 20)));
eq('me/brother', ans('ضعف عمر أخي'), 2 * range(6, 60).find(x => 2 * x - 5 === 3 * (x - 5)));
eq('bat/ball', ans('مضرب وكرة'), ((110 - 100) / 2) + ' ليرات');
eq('bell', ans('تدق 6 دقات'), (12 - 1) * (5 / (6 - 1)));
eq('palindrome', ans('بالمقلوب'), BANK.h.find(q => q[1].includes('بالمقلوب')).slice(2).filter(w => [...w].reverse().join('') === w).join());
eq('largest decimal', ans('الأكبر'), Math.max(...BANK.h.find(q => q[1].includes('أي عدد هو الأكبر')).slice(2).map(Number)));
eq('sqrt144', BANK.m.find(q => q[1].includes('144'))[2], Math.sqrt(144));
{ const o = BANK.m.find(q => q[1].includes('أولي')).slice(2).map(Number); const isP = n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return n > 1; }; eq('prime option', o[0], o.filter(isP).join()); }
eq('9x7', BANK.e.find(q => q[1].includes('9 × 7'))[2], 63); eq('15+27', BANK.e.find(q => q[1].includes('15 + 27'))[2], 42);

// generated puzzles: run each kind many times
const count = (s, re) => (s.match(re) || []).length;
for (const kind of Object.keys(KEPT)) {
  const oks = new Set(); let maxQ = 0;
  for (let i = 0; i < 400; i++) {
    const d = KEPT[kind][i % 2], p = PZ[kind](d);
    if (!p.q || p.o.length !== 4 || new Set(p.o).size !== 4) fail(kind + ' options ' + JSON.stringify(p.o));
    if (!(p.ok >= 0 && p.ok < 4)) fail(kind + ' ok index ' + p.ok);
    if (!p.readMs || !p.openMs) fail(kind + ' timings');
    oks.add(p.ok); maxQ = Math.max(maxQ, p.q.length);
    const want = p.o[p.ok];
    if (kind === 'count' || kind === 'arrows') {
      const hits = count(p.rev, /stroke-width="9"/g), total = count(p.vis, /<g /g);
      if (String(hits) !== want || total !== 40) fail(kind + ' count mismatch ' + hits + ' vs ' + want);
    } else if (kind === 'odd') {
      const rows = p.rev.split('<div class="orow">').slice(1); const r = rows.findIndex(x => x.includes('class="hit"'));
      if ('الصف ' + (r + 1) !== want) fail('odd row');
      const cells = [...p.vis.matchAll(/<span>(.)<\/span>/g)].map(m => m[1]); const freq = {}; cells.forEach(c => freq[c] = (freq[c] || 0) + 1);
      if (cells.length !== 84 || Object.keys(freq).length !== 2 || !Object.values(freq).includes(1)) fail('odd grid ' + JSON.stringify(freq));
    } else if (kind === 'memWords' || kind === 'memNums') {
      const shown = [...p.vis.matchAll(/<span>([^<]+)<\/span>/g)].map(m => m[1]);
      const absent = p.o.filter(o => !shown.includes(o));
      if (absent.length !== 1 || absent[0] !== want) fail(kind + ' absent ' + JSON.stringify([shown, p.o, want]));
    } else if (kind === 'memColors') {
      const cols = [...p.vis.matchAll(/background:(#[0-9a-f]{6})/g)].map(m => m[1]); const n = +p.q.match(/\d+/)[0];
      const names = { '#e8472b': 'أحمر', '#3f7ef0': 'أزرق', '#f4b62b': 'أصفر', '#2fae7d': 'أخضر' };
      if (cols.length !== 6 || names[cols[n - 1]] !== want) fail('memColors');
    } else if (kind === 'stroop') {
      const lite = { '#ff4133': 'أحمر', '#62a8ff': 'أزرق', '#ffe55e': 'أصفر', '#45e0a0': 'أخضر' };
      const items = [...p.vis.matchAll(/color:(#[0-9a-f]{6})">([^<]+)</g)]; const k = items.filter(m => lite[m[1]] === m[2]).length;
      if (items.length !== 8 || String(k) !== want || count(p.rev, /hit/g) !== k) fail('stroop ' + k + ' vs ' + want);
    } else if (kind === 'chain') {
      let v = +p.steps[0].match(/\d+/)[0];
      for (const s of p.steps.slice(1)) { const n = +s.match(/\d+/)[0]; if (s.startsWith('اضرب')) v *= n; else if (s.startsWith('اقسم')) v /= n; else if (s.startsWith('أضف')) v += n; else if (s.startsWith('اطرح')) v -= n; else fail('chain op ' + s); if (!Number.isInteger(v) || v < 1) fail('chain value ' + v); }
      if (String(v) !== want || p.steps.length !== (d >= 2 ? 6 : 5)) fail('chain result ' + v + ' vs ' + want);
    }
  }
  console.log('puzzle', kind.padEnd(10), 'ok; correct-position spread', [...oks].sort().join(''), '; longest q', maxQ);
}
console.log(bad ? bad + ' FAILURES' : 'ALL CONTENT CHECKS PASSED');
process.exit(bad ? 1 : 0);
