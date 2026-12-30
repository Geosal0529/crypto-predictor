// The owner's rule of 2026-12-30: "no question and no form of question twice in a game; every question has its own character".
// A form is what a player sees as one kind of question (QB.form): every number sequence is one form, counting scattered shapes is one form,
// every kind of plain arithmetic from the bank is one form, and so on. This test plays whole games the way an evening goes: a share of the
// questions is replaced because nobody buzzed (the engine hands the bank the game's questions and the replaced ones), and counts the forms.
//   node test/variety.test.js [games per setting, default 24]
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '../src/'), read = f => fs.readFileSync(SRC + f, 'utf8');
const FILES = /\[('i18n\.js'[^\]]+)\]/.exec(fs.readFileSync(path.join(__dirname, '../build.js'), 'utf8'))[1].split(',').map(s => s.trim().replace(/'/g, '')).filter(f => !/^(music|host|player)\.js$/.test(f));
let seed = 1;
const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
function world(lang) {
  const store = {};
  const window = { location: { search: lang === 'ar' ? '' : '?l=' + lang, pathname: '/', protocol: 'http:', host: 'x' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, addEventListener() {}, navigator: { language: lang } };
  return new Function('window', 'document', 'Math', 'navigator', FILES.map(read).join('\n') + '\nreturn { QB: QB, LENS: LENS, IQ: IQ };')(window, { documentElement: {}, createElement: () => ({ style: {} }) }, M, { language: lang });
}
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const GAMES = +(process.argv[2] || 24), REPL = 0.3;

// one evening on a fresh display: GAMES games of one setting; returns what the games held
function play(lang, len, opt, games) {
  const W = world(lang), r = { most: 0, mostEarly: 0, twice: 0, shown: 0, distinct: 0, pkMost: 0, seq: 0, cnt: 0, calc: 0, n: 0, bankRep: 0, sameAsReplaced: 0, repl: 0, forms: {} }, seen = {};
  for (let g = 0; g < games; g++) {
    seed = 7000 + g * 37 + len.charCodeAt(0) * 3 + (opt.a0 || 0);
    const qs = W.QB.build(len, opt).slice(), old = [], cnt = {}, pk = {};
    const see = q => { const f = W.QB.form(q); cnt[f] = (cnt[f] || 0) + 1; r.forms[f] = 1; if (q.pk) pk[q.pk] = (pk[q.pk] || 0) + 1; else if (q.id && !q.my) { if (seen[q.id]) r.bankRep++; seen[q.id] = 1; } r.shown++; if (W.QB.group(q) === 'calc') r.calc++; };
    for (let i = 0; i < qs.length; i++) {
      see(qs[i]);
      for (let k = 0; k < 3 && !qs[i].gold && M.random() < REPL; k++) {
        const nq = W.QB.more(qs[i], qs.concat(old));
        if (!nq) break;
        r.repl++; if (W.QB.form(nq) === W.QB.form(qs[i])) r.sameAsReplaced++;
        old.push(qs[i].pk ? { pk: qs[i].pk } : { id: qs[i].id }); qs[i] = nq; see(nq);
      }
    }
    for (const f in cnt) { r.distinct++; if (cnt[f] > r.most) r.most = cnt[f]; if (g < 10 && cnt[f] > r.mostEarly) r.mostEarly = cnt[f]; if (cnt[f] > 1) r.twice++; }
    r.seq = Math.max(r.seq, cnt.seq || 0); r.cnt = Math.max(r.cnt, cnt.count || 0, cnt.cntfig || 0, cnt.cubes || 0);
    for (const p in pk) if (pk[p] > r.pkMost) r.pkMost = pk[p];
    r.n++;
  }
  return r;
}
// [tag, length, options, most times one form may come in a game, most times sequences may come, most times one pattern may come]
const SETS = [
  ['adults short, logic & knowledge', 's', {}, 1, 1, 1], ['adults normal, logic & knowledge', 'm', {}, 2, 2, 2], ['adults long, logic & knowledge', 'l', {}, 2, 2, 2],
  ['adults short, logic only', 's', { mix: 'iq' }, 2, 1, 1], ['adults normal, logic only', 'm', { mix: 'iq' }, 2, 2, 2], ['adults long, logic only', 'l', { mix: 'iq' }, 3, 3, 3],
  ['group 15 to 20 normal', 'm', { md: 'grp', a0: 15, a1: 20 }, 2, 2, 2], ['group 15 to 20 long, logic only', 'l', { md: 'grp', a0: 15, a1: 20, mix: 'iq' }, 3, 3, 3], ['group 13 to 40 normal', 'm', { md: 'grp', a0: 13, a1: 40 }, 2, 2, 2],
  ['relatives 11 to 13 normal', 'm', { md: 'rel', a0: 11, a1: 13 }, 2, 2, 2], ['parents 8 to 10 short', 's', { md: 'par', a0: 8, a1: 10 }, 2, 2, 2], ['parents 8 to 10 normal', 'm', { md: 'par', a0: 8, a1: 10 }, 3, 3, 2], ['parents 8 to 10 long', 'l', { md: 'par', a0: 8, a1: 10 }, 4, 4, 3]
];
console.log('1) whole games with ' + Math.round(REPL * 100) + '% of the questions replaced because nobody buzzed (' + GAMES + ' games per setting, each setting on a display that has shown nothing)');
for (const [tag, len, opt, mostForm, mostSeq, mostPk] of SETS) {
  const r = play('ar', len, opt, GAMES);
  console.log('   ' + tag + ': ' + (r.shown / r.n).toFixed(1) + ' questions shown per game in ' + (r.distinct / r.n).toFixed(1) + ' different forms; most times one form came in a game: ' + r.most + '; forms that came twice or more, per game: ' + (r.twice / r.n).toFixed(1) +
    '; sequences at most ' + r.seq + ', one counting form at most ' + r.cnt + '; one pattern at most ' + r.pkMost + '; calculation and numbers ' + Math.round(100 * r.calc / r.shown) + '%');
  ok(r.most <= mostForm, tag + ': no form more than ' + mostForm + ' time(s) in a game (' + r.most + ')');
  ok(r.seq <= mostSeq && r.cnt <= mostForm, tag + ': sequences at most ' + mostSeq + ' (' + r.seq + '), a counting form at most ' + mostForm + ' (' + r.cnt + ')');
  ok(r.pkMost <= mostPk, tag + ': no pattern more than ' + mostPk + ' time(s) in a game (' + r.pkMost + ')');
  ok(r.bankRep === 0, tag + ': no bank question comes back in ' + GAMES + ' games (' + r.bankRep + ')');
  ok(r.repl > 20 && r.sameAsReplaced / r.repl <= (mostForm >= 3 ? 0.12 : 0.03), tag + ': a replacement is practically never of the form it replaces (' + r.sameAsReplaced + ' of ' + r.repl + ')');
  if (!opt.a0 || opt.a0 >= 11) ok(r.calc / r.shown <= 0.3, tag + ': calculation and numbers are no more than three questions in ten (' + Math.round(100 * r.calc / r.shown) + '%)');
}

console.log('2) the youngest: few forms exist for ages 5 to 7, so they come round several times; what is checked is that they take turns');
for (const [tag, len, lim] of [['siblings 5 to 7 short', 's', 5], ['siblings 5 to 7 normal', 'm', 9]]) {
  const r = play('ar', len, { md: 'sib', a0: 5, a1: 7 }, 10), forms = Object.keys(r.forms).length;
  console.log('   ' + tag + ': ' + (r.shown / r.n).toFixed(1) + ' questions shown per game in ' + (r.distinct / r.n).toFixed(1) + ' different forms (' + forms + ' forms in all); most times one form came in a game: ' + r.most);
  ok(r.most <= lim && r.distinct / r.n >= 10, tag + ': the forms take turns: none more than ' + lim + ' times in a game, ten or more different forms in a game');
}

console.log('3) the same in another language (English), where the bank is smaller');
for (const [tag, len, opt, mostForm] of [['adults normal, logic & knowledge', 'm', {}, 2], ['adults long, logic only', 'l', { mix: 'iq' }, 3], ['parents 8 to 10 normal', 'm', { md: 'par', a0: 8, a1: 10 }, 4]]) {
  const r = play('en', len, opt, 12);
  console.log('   en, ' + tag + ': ' + (r.shown / r.n).toFixed(1) + ' shown per game in ' + (r.distinct / r.n).toFixed(1) + ' forms; most times one form: ' + r.most + '; sequences at most ' + r.seq);
  ok(r.most <= mostForm && r.seq <= mostForm, 'en, ' + tag + ': no form more than ' + mostForm + ' time(s) in a game (' + r.most + '), sequences ' + r.seq);
}

console.log('4) every pattern and every kind of bank question has a form, and look-alikes share one');
{
  const W = world('ar'), f = k => W.QB.form(W.IQ.gen(k, W.IQ.by[k].lo));
  ok(W.IQ.list.every(e => !!e.fm) && W.QB.items().every(it => /^(seq|b\..+)$/.test(W.QB.form({ id: it.id }))), 'a form for every pattern and every bank question');
  ok(W.IQ.list.filter(e => e.f === 'seq').length === 10 && W.IQ.list.filter(e => e.f === 'seq').every(e => e.fm === 'seq') && W.QB.items().filter(it => /^sq[adgqtmf]$/.test(it.k)).every(it => W.QB.form({ id: it.id }) === 'seq'), 'all number sequences, generated or from the bank, are one form');
  ok(f('count') === f('arrows') && f('count') === f('mode') && f('tri') === f('sq') && f('sq') === f('rect') && f('count') !== f('tri') && f('missnum') === f('dupnum'), 'counting scattered shapes is one form; counting triangles, squares and rectangles another; scanning a board of numbers another');
  ok(['add', 'sub', 'mul', 'div', 'mul2', 'asb', 'k1a'].every(k => { const it = W.QB.items().find(i => i.k === k); return it && W.QB.form({ id: it.id }) === 'b.calc'; }), 'plain arithmetic from the bank is one form whatever the operation');
  const forms = new Set(W.IQ.list.map(e => e.fm));
  console.log('   ' + W.IQ.list.length + ' patterns in ' + forms.size + ' forms; bank kinds in ' + new Set(W.QB.items().map(it => W.QB.form({ id: it.id }))).size + ' forms');
  ok(forms.size >= 72, 'at least 72 forms of generated question (' + forms.size + ')');
}
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
