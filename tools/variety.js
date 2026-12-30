// How often each form of question comes up inside one game, per setting.
//   node tools/variety.js [games per setting, default 60] [share of questions replaced because nobody buzzed, default 0.3] [lang, default ar]
// A "form" is what a player sees as one kind of question: the look-alike group (QB.form(q) when the build has it), else the label on the display.
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '../src/'), read = f => fs.readFileSync(SRC + f, 'utf8');
const build = fs.readFileSync(path.join(__dirname, '../build.js'), 'utf8');
const ORDER = /var ORDER = \[([^\]]+)\]/.exec(build) || /\[('i18n\.js'[^\]]+)\]/.exec(build);
const FILES = ORDER[1].split(',').map(s => s.trim().replace(/'/g, '')).filter(f => !/^(music|host|player)\.js$/.test(f));
function world(lang) {
  const store = {};
  const window = { location: { search: lang === 'ar' ? '' : '?l=' + lang, pathname: '/', protocol: 'http:', host: 'x' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, addEventListener() {}, navigator: { language: lang } };
  let seed = 1;
  const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const api = new Function('window', 'document', 'Math', 'navigator', FILES.map(read).join('\n') + '\nreturn { QB: QB, LENS: LENS, IQ: IQ };')(window, { documentElement: {}, createElement: () => ({ style: {} }) }, M, { language: lang });
  api.seed = s => { seed = s; }; api.rand = () => M.random();
  return api;
}
const N = +(process.argv[2] || 60), REPL = process.argv[3] === undefined ? 0.3 : +process.argv[3], LANG = process.argv[4] || 'ar';
let W = world(LANG);
const form = q => (W.QB.form ? W.QB.form(q) : q.my ? 'my' : q.pk ? 'p:' + q.fam + ':' + (q.c || '') : 'b:' + (q.c || q.g || '?'));
const SETS = [
  ['adults normal, logic & knowledge', 'm', {}], ['group 30-66 normal', 'm', { md: 'grp', a0: 30, a1: 66 }], ['group 20-50 normal', 'm', { md: 'grp', a0: 20, a1: 50 }], ['group 13-40 normal', 'm', { md: 'grp', a0: 13, a1: 40 }], ['adults normal, logic only', 'm', { mix: 'iq' }], ['adults long, logic & knowledge', 'l', {}], ['adults long, logic only', 'l', { mix: 'iq' }], ['adults short, logic & knowledge', 's', {}],
  ['group 15-20 normal', 'm', { md: 'grp', a0: 15, a1: 20 }], ['group 15-20 normal, logic only', 'm', { md: 'grp', a0: 15, a1: 20, mix: 'iq' }], ['group 15-20 long', 'l', { md: 'grp', a0: 15, a1: 20 }],
  ['parents 8-10 normal', 'm', { md: 'par', a0: 8, a1: 10 }], ['parents 8-10 long', 'l', { md: 'par', a0: 8, a1: 10 }], ['siblings 5-7 short', 's', { md: 'sib', a0: 5, a1: 7 }], ['siblings 5-7 normal', 'm', { md: 'sib', a0: 5, a1: 7 }],
  ['relatives 11-13 normal', 'm', { md: 'rel', a0: 11, a1: 13 }]
];
let worstAll = 0;
for (const [tag, len, opt] of SETS) {
  W = world(LANG);      // every setting starts on a screen that has shown nothing yet
  const ITEM = {}; W.QB.items().forEach(it => { ITEM[it.id] = it; });
  const D = { sg: {}, p: 0, tr: 0, t2: 0, b: 0, b2: 0, cult: 0 };
  const SEEN = {}; let firstRep = 0;
  const sum = {}, max = {}, pk2 = {}; let games = 0, shown = 0, maxForm = 0, maxPk = 0, twice = 0, thrice = 0, nullMore = 0, distinct = 0, early = 0;
  for (let g = 0; g < N; g++) {
    W.seed(4000 + g * 31 + len.charCodeAt(0));
    const qs = W.QB.build(len, opt).slice(), cnt = {}, pk = {}, old = [];
    const see = q => { const f = form(q); cnt[f] = (cnt[f] || 0) + 1; if (q.pk) pk[q.pk] = (pk[q.pk] || 0) + 1; shown++;
      if (!q.pk && !q.my && q.id) { if (SEEN[q.id] && !firstRep) firstRep = g + 1; SEEN[q.id] = 1; }
      const sg = W.QB.group ? W.QB.group(q) : ''; D.sg[sg || 'other'] = (D.sg[sg || 'other'] || 0) + 1;
      if (q.pk) { D.p++; D.tr += q.tr || 0; if ((q.tr || 0) >= 2) D.t2++; } else if (!q.my) { D.b++; const it = ITEM[q.id]; if (it) { if (it.lv >= 2) D.b2++; if (W.QB.adultOnly[it.k]) D.cult++; } } };
    for (let i = 0; i < qs.length; i++) {
      see(qs[i]);
      let guard = 0;
      while (!qs[i].gold && W.rand() < REPL && guard++ < 3) {      // nobody buzzed: the question is replaced under the same number (the engine passes the game's questions and the replaced ones)
        const nq = W.QB.more(qs[i], qs.concat(old));
        if (!nq) { nullMore++; break; }
        old.push(qs[i].pk ? { pk: qs[i].pk } : { id: qs[i].id }); qs[i] = nq; see(nq);
      }
    }
    games++;
    let d = 0;
    for (const f in cnt) { d++; sum[f] = (sum[f] || 0) + cnt[f]; if (!(max[f] >= cnt[f])) max[f] = cnt[f]; if (cnt[f] > maxForm) maxForm = cnt[f]; if (g < 10 && cnt[f] > early) early = cnt[f]; if (cnt[f] === 2) twice++; if (cnt[f] > 2) thrice++; }
    for (const p in pk) { if (pk[p] > maxPk) maxPk = pk[p]; if (pk[p] > 1) pk2[p] = (pk2[p] || 0) + 1; }
    distinct += d;
  }
  if (maxForm > worstAll) worstAll = maxForm;
  const top = Object.keys(sum).sort((a, b) => max[b] - max[a] || sum[b] - sum[a]).slice(0, 7).map(f => f + ' max ' + max[f] + ' avg ' + (sum[f] / games).toFixed(1));
  console.log(tag + ' | shown per game ' + (shown / games).toFixed(1) + ', distinct forms ' + (distinct / games).toFixed(1) + ' | most of one form in a game: ' + maxForm + ' (first 10 games: ' + early + ')' + ' | forms twice per game ' + (twice / games).toFixed(1) + ', three times or more ' + (thrice / games).toFixed(2) +
    ' | one pattern at most ' + maxPk + ' times' + (nullMore ? ' | no replacement found ' + nullMore : '') + '\n    ' + top.join('; ') +
    '\n    per game: ' + Object.keys(D.sg).sort().map(k => k + ' ' + (D.sg[k] / games).toFixed(1)).join(', ') + ' | patterns ' + (D.p / games).toFixed(1) + ' (average degree ' + (D.tr / Math.max(1, D.p)).toFixed(2) + ', degree 2 or 3: ' + Math.round(100 * D.t2 / Math.max(1, D.p)) + '%) | bank ' + (D.b / games).toFixed(1) + ' (hard level ' + Math.round(100 * D.b2 / Math.max(1, D.b)) + '%, songs/drama/art ' + (D.cult / games).toFixed(1) + ') | a bank question first comes again in game ' + (firstRep || 'none in ' + N));
}
console.log('worst over all settings: one form ' + worstAll + ' times in a game');
