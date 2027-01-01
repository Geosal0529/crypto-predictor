// Questions that fit the players' ages (owner's request of 2026-12-29). Run: node test/ages.test.js [games per setting, default 30]
// 1) every kind of bank question and every pattern carries an age, or is marked for adults only
// 2) every age from 5 to 15 has enough bank questions and patterns
// 3) games for single ages and for ranges, short/normal/long, both mixes: every question fits the age it is aimed at, the ages share the
//    questions evenly, nothing for adults only reaches a child, the stages keep their sizes, one golden question, no question twice
// 4) a replacement for a question nobody buzzed on fits the same age and is of the same sort
// 5) the questions written for the youngest (sums up to 10, next and previous number, largest and smallest, the missing number) are recomputed from their text
// 6) players of 16 and over get the usual game, unchanged
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const FILES = ['i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
const code = FILES.map(read).join('\n') + '\nreturn { QB: QB, IQ: IQ, LENS: LENS };';
const boot = () => { const store = {}; const window = { location: { search: '' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } }; return new Function('window', 'document', code)(window, { getElementById: () => null, documentElement: {} }); };
const GAMES = +process.argv[2] || 30;
let pass = 0, fail = 0;
const shown = {};
const ok = (c, name, key) => { if (c) pass++; else { fail++; const k = key || name; shown[k] = (shown[k] || 0) + 1; if (shown[k] <= 3) console.log('  FAIL: ' + name); } };
const strip = s => String(s).replace(/[\u202A\u202C]/g, '');
const A = boot(), Q = A.QB, items = Q.items(), byId = {};
items.forEach(it => { byId[it.id] = it; });
const MIN = Q.ages.min, ADU = Q.ages.adult, YOUTH = Q.ages.youth, FULL = Q.ages.full, level = Q.level;      // levels: an age up to 13 is its own level; 14 to 20 one level (YOUTH); 21 and over one level (FULL)

console.log('1) ages on every kind and every pattern');
{
  const kinds = {}; items.forEach(it => { kinds[it.k] = kinds[it.k] || [0, 0, 0]; kinds[it.k][it.lv]++; });
  const untagged = Object.keys(kinds).filter(k => !Q.tagged[k] && !Q.adultOnly[k]);
  ok(untagged.length === 0, 'every kind of bank question has an age or is marked for adults only (missing: ' + untagged.join(' ') + ')');
  ok(Object.keys(Q.tagged).every(k => kinds[k]) && Object.keys(Q.adultOnly).every(k => kinds[k]), 'no age is given to a kind that does not exist');
  ok(Object.keys(Q.adultOnly).every(k => !Q.tagged[k]), 'no kind is both for adults only and given an age');
  let bad = 0, lvMiss = [];
  Object.keys(Q.tagged).forEach(k => { const a = Q.tagged[k]; if (a.length !== 3 || a.some(x => x !== 0 && (x < MIN || x > 15))) bad++; for (let lv = 0; lv < 2; lv++) if (a[lv] && a[lv + 1] && a[lv + 1] < a[lv]) bad++; });
  ok(bad === 0, 'ages between ' + MIN + ' and 15, and a harder level never younger than an easier one');
  items.forEach(it => { const f = Q.fitB(it); if (f) ok(f[0] >= MIN && f[1] <= 15 && f[0] <= f[1], 'a sound range for ' + it.k + ' level ' + it.lv + ': ' + f, 'rng'); });
  const noPat = A.IQ.list.filter(e => !Q.tagP[e.pk]).map(e => e.pk);
  ok(noPat.length === 0 && Object.keys(Q.tagP).every(k => A.IQ.by[k]), 'every pattern has an age for its lowest degree (missing: ' + noPat.join(' ') + ')');
  A.IQ.list.forEach(e => { let prev = 0; for (let t = e.lo; t <= e.hi; t++) { const f = Q.fitP(e.pk, t); if (f) { ok(f[0] > prev && f[0] <= f[1] && f[1] <= 15, e.pk + ' degree ' + t + ': a sound range ' + f, 'prng'); prev = f[0]; } } ok(!!Q.fitP(e.pk, e.lo), e.pk + ': its lowest degree is open to children', 'plo'); });
  const adultKinds = Object.keys(Q.adultOnly), young = items.filter(it => Q.adultOnly[it.k] && Q.fitB(it));
  ok(young.length === 0, 'songs, drama and art questions (' + adultKinds.join(' ') + ') are open to no child');
}

console.log('2) enough for every age');
for (let a = MIN; a < YOUTH; a++) {
  const it = Q.ageItems(a), ps = Q.agePats(a), kinds = {}, pk = {};
  it.forEach(x => { kinds[x.k] = 1; }); ps.forEach(x => { pk[x[0].pk] = 1; });
  const np = Object.keys(pk).length;
  console.log('   age ' + a + ': ' + it.length + ' bank questions of ' + Object.keys(kinds).length + ' kinds, ' + np + ' patterns' + (np <= 11 ? ' (' + Object.keys(pk).join(', ') + ')' : ''));
  ok(it.length >= 500 && Object.keys(kinds).length >= 12, 'age ' + a + ': at least 500 bank questions of at least 12 kinds');
  ok(np >= (a === 5 ? 5 : a === 6 ? 8 : a === 7 ? 11 : 20), 'age ' + a + ': enough patterns (' + np + ')');
  ok(it.every(x => { const f = Q.fitB(x); return f && f[0] <= a && a <= f[1]; }) && ps.every(x => { const f = Q.fitP(x[0].pk, x[1]); return f && f[0] <= a && a <= f[1]; }), 'age ' + a + ': everything offered fits it');
}

{
  // 14 to 20: the two lighter degrees of every pattern that has them, and the medium bank without the adults' songs, drama and art
  const it = Q.ageItems(YOUTH), ps = Q.agePats(YOUTH), pk = {}, hardest = ['seq.fact', 'seq.cube', 'seq.dig', 'seq.trib', 'truth', 'chick', 'weights', 'book', 'clockmir', 'eqtrick'];
  ps.forEach(x => { pk[x[0].pk] = 1; });
  console.log('   level 14 to 20: ' + it.length + ' bank questions, ' + Object.keys(pk).length + ' patterns; level 21 and over inside an age game: ' + Q.ageItems(FULL).length + ' bank questions, ' + Q.agePats(FULL).length + ' pattern degrees');
  ok(it.length >= 1000 && it.every(x => x.lv === 1 && !Q.adultOnly[x.k]), '14 to 20: the medium bank, and nothing of the adults\' songs, drama and art');
  ok(ps.length >= 80 && ps.every(x => x[1] <= 1) && hardest.every(k => !pk[k]) && Object.keys(pk).length >= 55, '14 to 20: patterns in their two lighter degrees only; the patterns that start at degree 2 stay out (' + Object.keys(pk).length + ' patterns)');
  ok(Q.ageItems(FULL).every(x => x.lv >= 1) && Q.agePats(FULL).every(x => x[1] <= 2), '21 and over inside an age game: medium and hard bank, pattern degrees 0 to 2');
  ok([14, 15, 17, 20].every(a => level(a) === YOUTH) && [21, 30, 66, 99].every(a => level(a) === FULL) && [5, 9, 13].every(a => level(a) === a), 'the levels: an age up to 13 is its own level, 14 to 20 one level, 21 and over one level');
  ok(Q.young(15, 20) && Q.young(8, 10) && Q.young(13, 40) && Q.young(16, 30) && !Q.young(20, 50) && !Q.young(21, 30) && !Q.young(30, 66) && !Q.young(18, 60), 'a range is played age by age when at least 15% of its ages are under 21; else it is the adults\' game (20 to 50, 30 to 66)');
  ['truth', 'chick', 'weights', 'book', 'seq.fact', 'seq.cube', 'seq.dig', 'seq.trib'].forEach(k => ok([5, 8, 11, 13].every(a => !Q.agePats(a).some(x => x[0].pk === k)), k + ': one of the hardest patterns, open to no one under 21'));
}

console.log('3) games (' + GAMES + ' per setting)');
const SETS = [[5, 5], [6, 6], [7, 7], [8, 8], [9, 9], [10, 10], [11, 11], [12, 12], [13, 13], [14, 14], [15, 15], [5, 7], [6, 12], [8, 10], [12, 15], [14, 17], [10, 40], [5, 15], [15, 20], [16, 30], [13, 50]];
const fits = (q, a) => { if (a >= FULL) return q.pk ? q.tr <= 2 : !!byId[q.id] && byId[q.id].lv >= 1; if (a >= YOUTH) return q.pk ? q.tr <= 1 : !!byId[q.id] && byId[q.id].lv === 1 && !Q.adultOnly[byId[q.id].k]; const f = q.pk ? Q.fitP(q.pk, q.tr) : byId[q.id] && Q.fitB(byId[q.id]); return !!f && f[0] <= a && a <= f[1]; };
let worstRep = 0, famAdj = 0, totalQ = 0, perAgeDl = {};
for (const [a0, a1] of SETS) for (const len of ['s', 'm', 'l']) for (const mix of ['mix', 'iq']) {
  const B = boot(), L = B.LENS[len], N = L.e + L.m + L.h, tag = a0 + '-' + a1 + '/' + len + '/' + mix, lo0 = Math.max(MIN, a0), hi0 = Math.max(lo0, a1), span = hi0 - lo0 + 1, lo = level(lo0), hi = level(hi0);
  const expect = {}; for (let i = 0; i < N; i++) { const a = level(span <= N ? lo0 + (i % span) : lo0 + Math.floor((i + 0.5) * span / N)); expect[a] = (expect[a] || 0) + 1; }      // every age of the range has its share; the age then counts as its level
  const g = len === 'l' ? Math.max(4, Math.round(GAMES / 4)) : len === 'm' ? Math.max(6, Math.round(GAMES / 2)) : GAMES;
  let iqN = 0, bankN = 0, seenIds = {}, crossRep = 0;
  for (let k = 0; k < g; k++) {
    const qs = B.QB.build(len, { mix, a0, a1 }), cnt = {}, pats = {}, ids = {}, texts = {};
    totalQ += qs.length;
    ok(qs.length === N && [0, 1, 2].every(lv => qs.filter(q => q.lv === lv).length === [L.e, L.m, L.h][lv]) && qs.every((q, i) => !i || q.lv >= qs[i - 1].lv), tag + ': ' + N + ' questions in three stages of the usual sizes', 'shape' + tag);
    const gold = qs.filter(q => q.gold);
    ok(gold.length === 1 && gold[0].pk && gold[0].lv === 2 && qs.filter(q => q.lv === 2).indexOf(gold[0]) >= Math.floor(L.h / 2) - 1, tag + ': one golden question, a pattern, in the second half of the last stage', 'gold' + tag);
    qs.forEach((q, i) => {
      cnt[q.ag] = (cnt[q.ag] || 0) + 1;
      ok(q.ag >= lo && q.ag <= hi, tag + ': the question is aimed at an age of the range (' + q.ag + ')', 'ag' + tag);
      ok(fits(q, q.ag), tag + ': the question fits the age it is aimed at: age ' + q.ag + ' | ' + (q.pk ? q.pk + '@' + q.tr : byId[q.id] ? byId[q.id].k + ' level ' + byId[q.id].lv : '?') + ' | ' + strip(q.q).slice(0, 50), 'fit' + tag);
      if (q.ag < FULL && !q.pk) ok(!Q.adultOnly[byId[q.id].k], tag + ': nothing for adults only is aimed at a child: ' + q.q, 'adult' + tag);
      ok(q.o.length === 4 && new Set(q.o.map(String)).size === 4 && q.ok >= 0 && q.ok < 4 && !!q.q && typeof q.xp !== 'undefined' || !!q.pk, tag + ': four different answers, one marked: ' + q.q, 'four' + tag);
      ok([0, 1, 2, 3].indexOf(q.dl) >= 0 && (q.dl === 3) === !!q.gold, tag + ': a difficulty label for the ordering', 'dl' + tag);
      if (q.pk) { pats[q.pk] = (pats[q.pk] || 0) + 1; iqN++; } else { bankN++; ok(!ids[q.id], tag + ': no bank question twice in a game: ' + q.q, 'twice' + tag); ids[q.id] = 1; if (seenIds[q.id] && k < 3) crossRep++; seenIds[q.id] = 1; }
      if (i && q.lv === qs[i - 1].lv && q.pk && qs[i - 1].pk && q.fam === qs[i - 1].fam) famAdj++;
      const key = q.ag + '/' + (q.gold ? 'g' : q.dl); perAgeDl[key] = (perAgeDl[key] || 0) + 1;
    });
    ok(qs.length === N && Object.keys(expect).every(a => (cnt[a] || 0) === expect[a]) && Object.keys(cnt).every(a => expect[a]), tag + ': every age of the range has its share of the questions (' + Object.keys(cnt).map(a => a + ':' + cnt[a]).join(' ') + ')', 'even' + tag);
    const mp = Math.max(0, ...Object.keys(pats).map(p => pats[p])); if (mp > worstRep) worstRep = mp;
    ok(mp <= 3, tag + ': no pattern more than three times in a game (' + mp + ')', 'rep' + tag);
    if (lo >= 10 && !(mix === 'iq' && len === 'l')) ok(mp <= 2, tag + ': from 10 years on a pattern comes at most twice, but for a long game of patterns only (' + mp + ')', 'rep2' + tag);
  }
  ok(crossRep === 0, tag + ': no bank question of the first game comes back in the next two', 'cross' + tag);
  // patterns: half of a child's questions and two thirds from 14 on («ذكاء فقط»: all, as far as the patterns of the age go with each at most three times).
  // The share then follows the forms: a slot goes to the other sort when its own sort has no form left that the game has not shown.
  const share = iqN / (iqN + bankN), np = a => { const c = {}; Q.agePats(a).forEach(x => { c[x[0].pk] = 1; }); return Object.keys(c).length; };
  let want = 0; Object.keys(expect).forEach(a => { want += expect[a] * (mix === 'iq' ? 1 : +a >= YOUTH ? 0.68 : 0.5); }); want /= N;
  if (mix === 'iq') { const least = Math.min(1, 3 * np(lo) / N) - 0.04; ok(share <= 1 && share >= least, tag + ': patterns are ' + Math.round(100 * share) + '% of the questions (as far as the patterns of these ages go: at least ' + Math.round(100 * Math.max(0, least + 0.04)) + '%)', 'share' + tag); }
  // Up to 9 years the forms of an age are fewer than the questions of a game (13 forms at 5 years, 35 at 8, 50 at 9), so every form comes round and the share is that of the forms: measured 39% to 73% (tools: /docs TEST_REPORT).
  // From 10 on a normal game shows every question in a different form and the planned share holds.
  else ok(share >= 0.2 && share <= 0.85 && (lo < 10 || Math.abs(share - want) <= 0.2), tag + ': patterns are ' + Math.round(100 * share) + '% of the questions (planned ' + Math.round(100 * want) + '%; the share follows the forms that are left)', 'share' + tag);
}
console.log('   questions checked: ' + totalQ + '; most times one pattern came in one game: ' + worstRep + '; two patterns of one family back to back: ' + famAdj + ' places (' + (100 * famAdj / totalQ).toFixed(2) + '% of questions)');
{
  const row = a => ['0', '1', '2', 'g'].map(d => perAgeDl[a + '/' + d] || 0);
  console.log('   comfortable / medium / at the limit of the age / golden, per age aimed at: ' + [5, 8, 11, 13, YOUTH, FULL].map(a => a + ': ' + row(a).join('/')).join('  '));
  // from 8 years on a game mixes questions that are comfortable for the age with others at its limit (the youngest ages have nothing below them)
  for (let a = 8; a < YOUTH; a++) { const r = row(a), t = r[0] + r[1] + r[2]; if (t > 200) ok(r[2] / t <= 0.75 && r[0] + r[1] > 0, 'age ' + a + ': not everything is at the limit of the age (' + Math.round(100 * r[2] / t) + '% at the limit)'); }
}

console.log('4) replacements');
{
  const B = boot(); let n = 0, same = 0;
  for (const [a0, a1] of [[5, 5], [7, 9], [6, 12], [13, 15], [14, 17]]) for (let k = 0; k < 6; k++) {
    const qs = B.QB.build('s', { mix: 'mix', a0, a1 });
    qs.forEach(q => {
      const r = B.QB.more(q, qs); n++;
      if (!r) { ok(false, 'a replacement exists for ' + (q.pk || q.id) + ' at age ' + q.ag, 'none'); return; }
      ok(r.ag === q.ag && fits(r, r.ag) && r.lv === q.lv, 'the replacement is aimed at the same age (' + q.ag + '), fits it and takes the same stage: ' + (r.pk || byId[r.id].k), 'rfit');
      ok(q.pk ? r.pk !== q.pk : r.id !== q.id && !qs.some(x => x.id === r.id), 'the replacement is another question, not one of this game', 'rother');
      if (q.pk && r.fam === q.fam) same++;
    });
  }
  console.log('   replacements made: ' + n + '; a pattern replaced by one of its own family: ' + same);
}

console.log('5) the questions for the youngest, recomputed from their text');
{
  let n = 0;
  items.filter(it => /^k1/.test(it.k) || it.k === 'kid').forEach(it => {
    for (let r = 0; r < 6; r++) {
      const q = Q.realize(it), t = strip(q.q), right = q.o[q.ok], num = t.match(/-?[0-9]+/g) || []; let want = null;
      n++;
      if (it.k === 'k1a') want = +num[0] + +num[1];
      else if (it.k === 'k1s') want = +num[0] - +num[1];
      else if (it.k === 'k1n') want = +num[0] + 1;
      else if (it.k === 'k1p') want = +num[0] - 1;
      else if (it.k === 'k1b') { want = Math.max(...num.map(Number)); ok(num.slice().sort().join() === q.o.slice().sort().join(), 'the largest: the four numbers of the question are the four answers: ' + t, 'k1b'); }
      else if (it.k === 'k1m') { want = Math.min(...num.map(Number)); ok(num.slice().sort().join() === q.o.slice().sort().join(), 'the smallest: the four numbers of the question are the four answers: ' + t, 'k1m'); }
      else if (it.k === 'k1c') { want = +num[0] + 2; ok(+num[1] === +num[0] + 1 && +num[2] === +num[0] + 3 && q.o.every(o => o === right || num.indexOf(o) < 0), 'the missing number: a run of four, and no shown number among the answers: ' + t, 'k1c'); }
      if (want !== null) { ok(String(want) === right, it.k + ': ' + t + ' => ' + right + ' (recomputed ' + want + ')', 'calc' + it.k); ok(q.o.every(o => +o >= 0 && +o <= 23), it.k + ': answers between 0 and 23', 'range' + it.k); }
      ok(new Set(q.o).size === 4 && q.o.indexOf(right) === q.ok, it.k + ': four different answers', 'four' + it.k);
      if (it.k === 'kid') ok(t.length <= 45 && q.o.every(o => o.length <= 14), 'a short question with short answers for a small child: ' + t, 'short');
    }
  });
  console.log('   realisations checked: ' + n + '; questions for the youngest: ' + items.filter(it => /^k1/.test(it.k)).length + ' computed, ' + items.filter(it => it.k === 'kid').length + ' written');
  ok(items.filter(it => it.k === 'kid').length >= 55, 'at least 55 written questions for the youngest');
  ok(items.filter(it => /^k1/.test(it.k) || it.k === 'kid').every(it => it.lv === 0), 'all of them in the easy level, which the usual game never draws from');
}

console.log('6) players of 21 and over: the usual game');
{
  for (const opt of [{ mix: 'mix' }, { mix: 'mix', a0: 20, a1: 50 }, { mix: 'iq', a0: 21, a1: 99 }, { mix: 'mix', a0: 30, a1: 66 }, { mix: 'mix', a0: 18, a1: 60 }]) {
    const B = boot(), qs = B.QB.build('m', opt);
    ok(qs.every(q => q.ag === undefined) && qs.filter(q => q.gold).length === 1 && qs.every(q => q.pk || byId[q.id].lv >= 1), 'ages ' + (opt.a0 || 'not given') + '-' + (opt.a1 || '') + ': built by the usual rules, no easy-level question');
  }
}

console.log('7) ages 15 to 20 play an easier game than ages 30 to 66 (the owner tried the two ranges and found no difference)');
{
  const stat = (opt, len) => { const B = boot(), r = { n: 0, p: 0, tr: 0, hardP: 0, b: 0, hardB: 0, cult: 0, t0: 0 };
    for (let g = 0; g < 12; g++) B.QB.build(len, opt).forEach(q => { r.n++; if (q.pk) { r.p++; r.tr += q.tr; if (q.tr >= 2) r.hardP++; if (q.tr === 0) r.t0++; } else { r.b++; const it = byId[q.id]; if (it.lv >= 2) r.hardB++; if (Q.adultOnly[it.k]) r.cult++; } });
    return r; };
  for (const len of ['s', 'm', 'l']) for (const mix of ['mix', 'iq']) {
    const y = stat({ mix, md: 'grp', a0: 15, a1: 20 }, len), a = stat({ mix, md: 'grp', a0: 30, a1: 66 }, len), tag = len + '/' + mix;
    console.log('   ' + tag + ': 15-20 average pattern degree ' + (y.tr / y.p).toFixed(2) + ' (lightest degree ' + Math.round(100 * y.t0 / y.p) + '%, degree 2 or 3: ' + y.hardP + '), hard bank ' + y.hardB + ', songs/drama/art ' + y.cult +
      ' | 30-66 average degree ' + (a.tr / a.p).toFixed(2) + ' (lightest ' + Math.round(100 * a.t0 / a.p) + '%, degree 2 or 3: ' + Math.round(100 * a.hardP / a.p) + '%), hard bank ' + Math.round(100 * a.hardB / Math.max(1, a.b)) + '%');
    ok(y.hardP === 0 && y.hardB === 0 && y.cult === 0, tag + ': 15 to 20 get no pattern of degree 2 or 3, no hard-level bank question and no songs, drama or art of the adults');
    ok(a.hardP / a.p >= 0.25 && (mix === 'iq' || a.hardB / a.b >= 0.3), tag + ': 30 to 66 get them (a quarter of the patterns or more at degree 2 or 3)');
    ok(y.tr / y.p <= a.tr / a.p - 0.25 && y.t0 / y.p >= 0.4, tag + ': the average pattern degree of 15 to 20 is clearly lower, and the lightest degree is at least 40% of their patterns');
  }
}

console.log('8) knowledge only for every age (owner, 2027-01-01)');
{
  const KN = it => it.g !== 'math' && it.g !== 'logic' && it.g !== 'word' && it.k !== 'dyn' && it.k !== 'dy2';
  let games = 0, reps = 0, fewest = 99, fewestAt = '';
  for (const [a0, a1] of [[5, 5], [6, 6], [7, 7], [8, 8], [10, 10], [13, 13], [5, 7], [8, 10], [6, 12], [12, 15], [14, 17], [15, 20], [10, 40], [13, 50], [16, 30]]) for (const len of ['s', 'm', 'l']) {
    const B = boot(), L = B.LENS[len], N = L.e + L.m + L.h, tag = 'kn ' + a0 + '-' + a1 + '/' + len, lo0 = Math.max(MIN, a0), hi0 = Math.max(lo0, a1), span = hi0 - lo0 + 1, lo = level(lo0), hi = level(hi0);
    const expect = {}; for (let i = 0; i < N; i++) { const a = level(span <= N ? lo0 + (i % span) : lo0 + Math.floor((i + 0.5) * span / N)); expect[a] = (expect[a] || 0) + 1; }
    for (let k = 0; k < 3; k++) {
      const qs = B.QB.build(len, { mix: 'kn', a0, a1 }), cnt = {}, ids = {}, forms = {}; games++;
      ok(qs.length === N && [0, 1, 2].every(lv => qs.filter(q => q.lv === lv).length === [L.e, L.m, L.h][lv]), tag + ': ' + N + ' questions in three stages of the usual sizes', 'knshape' + tag);
      ok(qs.every(q => !q.pk && byId[q.id] && KN(byId[q.id]) && q.mx === 'kn'), tag + ': every question is a knowledge question from the bank and carries the kind of the game', 'knonly' + tag);
      { const gold = qs.filter(q => q.gold), top = Math.max(...qs.filter(q => !q.gold).map(q => q.dl));
        ok(gold.length === 1 && !gold[0].pk && gold[0].dl === 3 && gold[0].lv === 2 && qs.filter(q => q.lv === 2).indexOf(gold[0]) >= Math.floor(L.h / 2) - 1, tag + ': one golden question, a knowledge question, in the second half of the last stage', 'kngold' + tag);
        ok(qs.every(q => (q.dl === 3) === !!q.gold) && qs.filter(q => !q.gold && q.dl === top).every(q => q.am <= gold[0].am), tag + ': the golden one is the knowledge question of the highest degree in the game whose own lowest age is the greatest', 'kngoldtop' + tag); }
      qs.forEach(q => {
        cnt[q.ag] = (cnt[q.ag] || 0) + 1; forms[B.QB.form(q)] = 1;
        ok(q.ag >= lo && q.ag <= hi && fits(q, q.ag), tag + ': the question fits the age it is aimed at: age ' + q.ag + ' | ' + (byId[q.id] ? byId[q.id].k + ' level ' + byId[q.id].lv : '?') + ' | ' + strip(q.q).slice(0, 50), 'knfit' + tag);
        if (q.ag < FULL) ok(!Q.adultOnly[byId[q.id].k], tag + ': nothing for adults only is aimed at a child: ' + q.q, 'knadult' + tag);
        ok(!ids[q.id], tag + ': no question twice in a game: ' + q.q, 'kntwice' + tag); ids[q.id] = 1;
      });
      ok(Object.keys(expect).every(a => (cnt[a] || 0) === expect[a]) && Object.keys(cnt).every(a => expect[a]), tag + ': every age of the range has its share of the questions', 'kneven' + tag);
      const nf = Object.keys(forms).length; if (nf < fewest) { fewest = nf; fewestAt = tag; }
      // replacements: knowledge for the same age
      for (const q of [qs[0], qs[Math.floor(N / 2)], qs[N - 1]]) {
        const r = B.QB.more(q, qs); reps++;
        ok(r && !r.pk && byId[r.id] && KN(byId[r.id]) && r.mx === 'kn' && r.ag === q.ag && r.lv === q.lv && fits(r, r.ag), tag + ': a replacement is a knowledge question for the same age (' + (r ? (r.pk || byId[r.id].k) : 'none') + ')', 'knrep' + tag);
      }
    }
  }
  console.log('   ' + games + ' games, ' + reps + ' replacements; fewest different forms in a game: ' + fewest + ' (' + fewestAt + ')');
  ok(fewest >= 4, 'even a child of five gets four different forms of knowledge question in a game: what fits that age in the bank (' + fewest + ' at ' + fewestAt + ')');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
