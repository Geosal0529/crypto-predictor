// What a game is made of in each language: the share of drawn/written logic patterns and of each kind of bank question.
//   node tools/mix.js [games per setting, default 30]
const fs = require('fs'), path = require('path');
const SRC = require('path').join(__dirname, '../src/'), read = f => fs.readFileSync(SRC + f, 'utf8');
const QFILES = ['i18n.js', 'lang-ui.js', 'lang-q.js', 'geo-i18n.js', 'common.js', 'engine.js', 'mq.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js'];
function bank(lang) {
  const store = {};
  const window = { location: { search: lang === 'ar' ? '' : '?l=' + lang, pathname: '/', protocol: 'http:', host: 'x' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, addEventListener() {}, navigator: {} };
  let seed = 1;
  const M = Object.create(Math); M.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const api = new Function('window', 'document', 'Math', 'navigator', QFILES.concat(['bankq.js']).map(read).join('\n') + '\nreturn { QB: QB, LENS: LENS };')(window, { documentElement: {}, createElement: () => ({ style: {} }) }, M, {});
  api.seed = s => { seed = s; };
  return api;
}
const N = +(process.argv[2] || 30);
const GEO = { cap: 'capitals', capr: 'capitals', cont: 'continents', flag: 'flags' }, CAL = { mna: 1, mnb: 1, mnd: 1, dya: 1, dyb: 1, dy2: 1, dyn: 1 };
const group = q => q.pk ? 'logic pattern' : q.my ? 'parents' : q.kind === 'flag' || q.bk === 'flag' ? 'flags' : null;
if (!process.argv[3]) for (const lang of ['ar', 'en', 'sv', 'de', 'fr', 'es']) {
  const B = bank(lang), grp = {}, kd = {};
  B.QB.items().forEach(it => { grp[it.id] = it.g; kd[it.id] = it.k; });
  for (const [len, opt, tag] of [['m', {}, 'normal, logic & knowledge, adults'], ['m', { md: 'par', a0: 8, a1: 10 }, 'normal, with parents, ages 8-10'], ['s', { md: 'sib', a0: 5, a1: 7 }, 'short, siblings 5-7']]) {
    const cnt = {}; let total = 0, firstRepeat = 0, bankQ = 0; const seenId = {};
    for (let g = 0; g < N; g++) {
      B.seed(9000 + g * 17);
      const qs = B.QB.build(len, opt);
      qs.forEach(q => {
        total++;
        let k;
        if (q.pk) k = 'logic patterns';
        else { bankQ++; const gg = grp[q.id] || '?'; k = gg === 'flag' ? 'flags' : gg === 'geo' ? 'geography' : gg === 'math' || gg === 'logic' ? 'arithmetic' : gg === 'cal' ? 'calendar' : gg === 'kid' ? 'kid facts' : 'other knowledge'; if (seenId[q.id] && !firstRepeat) firstRepeat = g + 1; seenId[q.id] = 1; }
        cnt[k] = (cnt[k] || 0) + 1;
      });
    }
    const keys = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
    console.log(lang + ' | ' + tag + ' | ' + keys.map(k => k + ' ' + Math.round(cnt[k] * 100 / total) + '%').join(', ') + ' | bank questions per game ' + (bankQ / N).toFixed(1) + ' | a bank question first comes again in game ' + (firstRepeat || 'none in ' + N));
  }
}
if (process.argv[3] === 'dump') {
  const B = bank('ar'); B.seed(5);
  const qs = B.QB.build('m', {});
  qs.slice(0, 50).forEach((q, i) => console.log(i + 1, JSON.stringify(Object.keys(q).filter(k => !/^(vis|rev|why|xp|steps|o|q)$/.test(k)).reduce((a, k) => (a[k] = q[k], a), {})).slice(0, 170), '|', q.q.slice(0, 50)));
  console.log('item sample:', JSON.stringify(B.QB.items().slice(0, 2)), JSON.stringify(B.QB.items().slice(-1)));
}
if (process.argv[3] === 'groups') {
  for (const lang of ['ar', 'en']) { const B = bank(lang), c = {}; B.QB.items().forEach(it => { const k = it.g + ' / ' + it.st; c[k] = (c[k] || 0) + 1; }); console.log(lang, JSON.stringify(c)); const kk = {}; B.QB.items().forEach(it => { (kk[it.g] = kk[it.g] || {})[it.k] = 1; }); console.log(lang, Object.keys(kk).map(g => g + ': ' + Object.keys(kk[g]).join(' ')).join(' || ')); }
}
