// Audit test, born in the question audit of 2026-12-28 (docs/QUESTION_AUDIT.md).
// 1) every computed bank question is recomputed from its TEXT alone, by rules of this file (no access to the generator's parameters);
// 2) every question of the bank realises into four different non-empty options, many times over;
// 3) the options that the audit found disputable never stand beside the right answer again, and the corrected wordings stay.
// Run: node test/audit.test.js [realisations per question, default 12]
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '../src');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const FILES = ['i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
const store = {};
const window = { location: { search: '' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
const document = { getElementById: () => null, documentElement: {} };
const A = new Function('window', 'document', FILES.map(read).join('\n') + '\nreturn { QB: QB, IQ: IQ };')(window, document);
const QB = A.QB, items = QB.items();
const REPS = +process.argv[2] || 12;
const clean = s => String(s).replace(/[\u202A\u202C]/g, '').trim();
const nums = s => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);

const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const M1 = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
const M2 = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const MLEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const monthIdx = name => { let i = M1.indexOf(name); if (i >= 0) return [0, i]; i = M2.indexOf(name); return i >= 0 ? [1, i] : null; };
// evaluate "a op b op c" with normal precedence, written with × ÷ − +
function evalExpr(s) {
  const t = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/[^0-9+\-*/. ]/g, '');
  if (!/^[0-9+\-*/. ]+$/.test(t)) return NaN;
  return Function('"use strict";return (' + t + ')')();
}
// the next term of a number sequence, by a family of rules that is this checker's own
function nextTerm(a) {
  const n = a.length, cand = new Set();
  const d = a.slice(1).map((x, i) => x - a[i]);
  if (d.every(x => x === d[0])) cand.add(a[n - 1] + d[0]);                                  // arithmetic
  if (a.every(x => x !== 0)) { const r = a[1] / a[0]; if (a.slice(1).every((x, i) => Math.abs(x / a[i] - r) < 1e-9)) cand.add(a[n - 1] * r); }   // geometric
  const d2 = d.slice(1).map((x, i) => x - d[i]);
  if (d2.length && d2.every(x => x === d2[0]) && d2[0] !== 0) cand.add(a[n - 1] + d[d.length - 1] + d2[0]);   // second differences constant
  if (n >= 4 && a.slice(2).every((x, i) => x === a[i] + a[i + 1])) cand.add(a[n - 1] + a[n - 2]);           // sum of the two before
  for (let m = 2; m <= 4; m++) for (let c = -5; c <= 5; c++) if (c !== 0 && a.slice(1).every((x, i) => x === a[i] * m + c)) cand.add(a[n - 1] * m + c);   // times m plus c
  return [...cand];
}
const countDigit = (dg, N) => { let c = 0; for (let i = 1; i <= N; i++) for (const ch of String(i)) if (+ch === dg) c++; return c; };

const CH = {
  add: q => evalExpr(q.split('يساوي')[1]), sub: q => evalExpr(q.split('يساوي')[1]), mul: q => evalExpr(q.split('يساوي')[1]), div: q => evalExpr(q.split('يساوي')[1]),
  mul2: q => evalExpr(q.split('يساوي')[1]), asb: q => evalExpr(q.split('يساوي')[1]), mm: q => evalExpr(q.split('يساوي')[1]),
  ord: q => evalExpr(q.split('ناتج')[1]), ord2: q => evalExpr(q.split('ناتج')[1]),
  half: q => nums(q)[0] / 2, dbl: q => nums(q)[0] * 2,
  // for the youngest (preview.11): sums and differences up to 10, the number after and before, the largest and smallest of four, the missing number of a count
  k1a: q => evalExpr(q.split('يساوي')[1]), k1s: q => evalExpr(q.split('يساوي')[1]),
  k1n: q => nums(q)[0] + 1, k1p: q => nums(q)[0] - 1,
  k1b: q => Math.max(...nums(q)), k1m: q => Math.min(...nums(q)),
  k1c: q => { const n = nums(q); return n.length === 3 && n[1] === n[0] + 1 && n[2] === n[0] + 3 ? n[0] + 2 : NaN; },
  pct: q => { const [p, x] = nums(q); return p * x / 100; },
  sq: q => nums(q)[0] ** 2, rt: q => Math.sqrt(nums(q)[0]),
  min: q => { const n = nums(q); let h, m; if (/ساعتين/.test(q)) { h = 2; m = n[0]; } else if (/في ساعة و/.test(q)) { h = 1; m = n[0]; } else { h = n[0]; m = n[1]; } return h * 60 + (m || 0); },
  sec: q => { const n = nums(q); return (/دقيقتين/.test(q) ? 2 : n[0]) * 60; },
  chg: q => { const [k, p, paid] = nums(q); return paid - k * p; },
  dvc: q => { const [a, b, dv] = nums(q); let c = 0; for (let i = a; i <= b; i++) if (i % dv === 0) c++; return c; },
  clk: q => { const h = nums(q)[0] % 12; const ang = h * 30; return Math.min(ang, 360 - ang); },
  rem: q => { const [a, b] = nums(q); return a % b; },
  age: q => { const [k, s] = nums(q); return s / (k + 1); },
  spd: q => { const [v, t] = nums(q); return v * t / 60; },
  dig: q => { const [dg, a, b] = nums(q); if (a !== 1) return NaN; return countDigit(dg, b); },
  mna: q => { const m = q.match(/بعد (.+)؟/)[1]; const [s, i] = monthIdx(m); return (s ? M2 : M1)[(i + 1) % 12]; },
  mnb: q => { const m = q.match(/قبل (.+)؟/)[1]; const [s, i] = monthIdx(m); return (s ? M2 : M1)[(i + 11) % 12]; },
  mnd: q => { const m = q.match(/شهر (.+)؟/)[1]; const [, i] = monthIdx(m); return i === 1 ? NaN : MLEN[i]; },
  mnx: q => { const m = q.match(/«(.+)»/)[1]; const [s, i] = monthIdx(m); return (s ? M1 : M2)[i]; },
  dya: q => DAYS[(DAYS.indexOf(q.match(/بعد (.+)؟/)[1]) + 1) % 7],
  dyb: q => DAYS[(DAYS.indexOf(q.match(/قبل (.+)؟/)[1]) + 6) % 7],
  dy2: q => DAYS[(DAYS.indexOf(q.match(/اليوم هو (.+?)\./)[1]) + 2) % 7],
  dyn: q => { const d = q.match(/اليوم هو (.+?)\./)[1]; const k = /بعد غد/.test(q) ? 2 : nums(q)[0]; return DAYS[(DAYS.indexOf(d) + k) % 7]; }
};
['sqa', 'sqd', 'sqg', 'sqq', 'sqt', 'sqm', 'sqf'].forEach(k => { CH[k] = q => nextTerm(nums(q.split('؟')[1])); });
const keyOf = w => w.split('').sort().join('');
CH.wscr = (q, o) => { const letters = q.split(':')[1].split(' - ').map(s => s.trim()).join(''); const k = keyOf(letters); return o.filter(x => keyOf(x) === k); };

const res = {}, bad = [], struct = [];
let total = 0, realised = 0;
items.forEach(it => {
  total++;
  for (let r = 0; r < REPS; r++) {
    const m = QB.realize(it); realised++;
    const q = clean(m.q), o = m.o.map(clean), right = o[m.ok];
    // structure, for every kind
    if (o.length !== 4) struct.push(['not 4 options', it.k, q]);
    if (new Set(o).size !== 4) struct.push(['duplicate options', it.k, q, o.join(' / ')]);
    if (!(m.ok >= 0 && m.ok < 4)) struct.push(['bad index', it.k, q]);
    if (o.some(x => !x)) struct.push(['empty option', it.k, q]);
    if (!q || /undefined|NaN|\{\d\}/.test(q + o.join(' '))) struct.push(['broken text', it.k, q, o.join(' / ')]);
    if (it.st !== 'calc') continue;
    const f = CH[it.k];
    res[it.k] = res[it.k] || { n: 0, ok: 0, noChecker: !f };
    res[it.k].n++;
    if (!f) continue;
    let exp; try { exp = f(q, o); } catch (e) { exp = NaN; }
    let good;
    if (Array.isArray(exp)) {        // sequences: exactly one rule value, equal to the right option, and no wrong option equal to any rule value; anagram: exactly one option fits, the right one
      good = exp.length === 1 && String(exp[0]) === right && !o.some((x, i) => i !== m.ok && exp.map(String).includes(x));
    } else good = String(exp) === right;
    if (good) res[it.k].ok++; else if (bad.length < 60) bad.push([it.k, q, 'right option: ' + right, 'recomputed: ' + JSON.stringify(exp), o.join(' / ')]);
  }
});

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
console.log('1) computed questions recomputed from their text');
let cn = 0, cok = 0; const noCk = [];
Object.keys(res).sort().forEach(k => { cn += res[k].n; cok += res[k].ok; if (res[k].noChecker) noCk.push(k); });
console.log('   ' + total + ' questions x ' + REPS + ' realisations; ' + Object.keys(res).length + ' computed kinds, ' + cn + ' realisations recomputed, ' + cok + ' agree');
bad.slice(0, 10).forEach(b => console.log('   DISAGREE ' + b.join(' || ')));
ok(noCk.length === 0, 'every computed kind has a recomputation rule here; missing: ' + noCk.join(', '));
ok(cn > 0 && cn === cok, 'every recomputed answer is the marked one: ' + (cn - cok) + ' differ');
console.log('2) structure of every realisation');
struct.slice(0, 10).forEach(s => console.log('   STRUCT ' + s.join(' || ')));
ok(struct.length === 0, 'four different non-empty options and whole text everywhere: ' + struct.length + ' problems');

console.log('3) findings of the audit stay corrected');
const N = Math.max(300, REPS * 25);
const find = (tq) => items.filter(it => it.st !== 'calc' && tq(clean(QB.realize(it).q)));
// [label, question test, options that must never stand beside the right answer, how many questions are expected]
const NEVER = [
  ['tango / Uruguay', q => /التانغو/.test(q), ['أوروغواي'], 1],
  ['Auckland / United States', q => /أوكلاند/.test(q), ['الولايات المتحدة'], 1],
  ['Lyon / Mexico, Nicaragua, Spain', q => /مدينة ليون؟/.test(q), ['المكسيك', 'نيكاراغوا', 'إسبانيا'], 1],
  ['Luis Suarez / Spain', q => /سواريز/.test(q), ['إسبانيا'], 1],
  ['Louvre / Emirates', q => /اللوفر/.test(q), ['الإمارات'], 1],
  ['waffle / France, Netherlands', q => /الوافل/.test(q), ['فرنسا', 'هولندا'], 1],
  ['radio -> Marconi / Tesla', q => /اختراع الراديو/.test(q), ['نيكولا تسلا'], 1],
  ['Tesla -> alternating current / radio', q => /يُنسب إلى نيكولا تسلا/.test(q), ['اختراع الراديو'], 1],
  ['howl -> wolf / dog', q => /«العواء»/.test(q), ['الكلب'], 1],
  ['sound of the dog -> bark / howl', q => /صوت الكلب/.test(q), ['العواء'], 1],
  ['which is a tree / spices and flowers', q => q === 'أي من هذه من الأشجار؟', ['سماق', 'قرفة', 'جوزة الطيب', 'ياسمين', 'ورد'], 8],
  ['which is a flower / saffron, cauliflower', q => q === 'أي من هذه من الأزهار؟', ['زعفران', 'قرنبيط'], 8],
  ['capital of the Umayyads / Cordoba', q => /عاصمة الدولة الأموية/.test(q), ['قرطبة'], 1],
  ['planet turning slower than its year / Mercury', q => /في مدة أطول من سنته/.test(q), ['عطارد'], 1]
];
NEVER.forEach(([label, tq, opts, want]) => {
  const hit = find(tq); let seen = 0;
  hit.forEach(it => { for (let i = 0; i < N; i++) { const m = QB.realize(it); if (m.o.some((x, j) => j !== m.ok && opts.includes(clean(x)))) seen++; } });
  ok(hit.length === want && seen === 0, label + ': ' + hit.length + ' question(s) (expected ' + want + '), disputed option seen ' + seen + ' times in ' + hit.length * N + ' realisations');
});
const texts = items.map(it => clean(QB.realize(it).q));
const count = re => texts.filter(q => re.test(q)).length;
ok(count(/و10 دقيقة/) === 0 && count(/و10 دقائق؟/) === 4, 'minutes after ten are written «دقائق»: ' + count(/و10 دقائق؟/) + ' questions');
ok(count(/درجة الزاوية بين عقربي الساعة عند/) === 0 && count(/الزاوية الصغرى بين عقربي الساعة عند/) === 11, 'the clock-angle questions ask for the smaller angle: ' + count(/الزاوية الصغرى بين عقربي الساعة عند/));
ok(count(/14 جزءاً/) === 0 && count(/جزؤه الخامس عشر عام 2022/) === 1, 'the sketch series question says fifteen parts by 2022');
ok(count(/قطار كهربائي/) === 1 && count(/كل زاوية/) === 1, 'the electric train and the four cats exist once each: ' + count(/قطار كهربائي/) + ' / ' + count(/كل زاوية/));
ok(count(/تبدأ عند الساعة 12:01؟/) === 2 && count(/في يوم كامل \(24 ساعة\)/) === 0, 'both questions on the hands meeting state where the period starts');
ok(count(/كم شوطاً يلزم/) === 0 && count(/بكم مجموعة يجب أن يفوز/) === 1, 'tennis is counted in sets');
ok(count(/من المعادن؟/) === 0 && count(/من الفلزات \(المعادن\)؟/) > 0, 'the metals category says «الفلزات (المعادن)»: ' + count(/الفلزات \(المعادن\)؟/) + ' questions');
ok(count(/كم محيطاً في العالم\؟/) === 0 && count(/المحيط المتجمد الجنوبي؟/) === 1, 'the oceans question names the Southern Ocean');
ok(count(/بقي الناتج هو نفسه/) === 0 && count(/كان الناتج هو العدد الأول نفسه/) === 1, 'the zero riddle names the first number');
ok(count(/النشيد السوري «حماة الديار»/) === 0 && count(/نشيد «حماة الديار» السوري/) === 1, 'the anthem question stays true after a new anthem');
console.log('4) Arabic number agreement in every generated text');
{
  // After 3-10 (also 103, 210: the last two digits decide) the counted noun is plural, after 11-99 it is singular, after whole hundreds singular;
  // one and two are written as words («متراً واحداً», «مترين»), never as the digit 1 or 2 before the noun.
  const PL = ['أصدقاء', 'أشخاص', 'قطع', 'دقات', 'جوارب', 'ألوان', 'لاعبين', 'أمتار', 'ثوانٍ', 'دقائق', 'ساعات', 'سنوات', 'أيام', 'ليرات', 'حبات', 'فواصل', 'قصّات', 'أدوار', 'جدران', 'أرغفة', 'قمصان',
    'عمّال', 'خبّازين', 'خيّاطين', 'أقلام', 'بنات', 'أخوات', 'إخوة', 'أولاد', 'كرات', 'قطط', 'فئران', 'تفاحات', 'آلات', 'مرات', 'أحرف', 'بتلات', 'أضعاف', 'أجزاء', 'أرانب', 'دجاجات', 'أرجل', 'رؤوس', 'أسهم', 'نقاط', 'أعداد', 'أرقام'];
  const SG = ['صديقاً', 'صديق', 'شخصاً', 'شخص', 'قطعة', 'دقة', 'جورباً', 'لوناً', 'لاعباً', 'لاعب', 'متراً', 'متر', 'ثانية', 'دقيقة', 'ساعة', 'سنة', 'يوماً', 'يوم', 'ليرة', 'حبة', 'فاصلاً', 'قصّة', 'دوراً', 'جداراً', 'رغيفاً',
    'قميصاً', 'عاملاً', 'خبّازاً', 'خيّاطاً', 'قلماً', 'بنتاً', 'كرة', 'مرة', 'حرفاً', 'غراماً', 'غرام', 'كيلومتراً', 'سهماً', 'نقطة'];
  const bare = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/[\u202A-\u202E\u200E\u200F\u2066-\u2069]/g, '');
  const bad = {}; let texts = 0;
  const scan = (q, src) => {
    const txt = bare([q.q, q.pre, q.why, q.xp].concat(q.o || [], q.steps || []).join(' | ')); texts++;
    const re = /(^|[^\d.,:×+\-−=÷\/])(\d+) ([\u0621-\u0652]+)/g; let m;
    while ((m = re.exec(txt))) {
      const n = +m[2], w = m[3], r = n % 100;
      const wrong = (n === 1 || n === 2) ? (PL.includes(w) || SG.includes(w)) : (r >= 3 && r <= 10) ? SG.includes(w) : (r >= 11 || (n >= 100 && r === 0)) ? PL.includes(w) : false;
      if (wrong) { const k = src + ': «' + m[2] + ' ' + w + '»'; if (!bad[k]) bad[k] = txt.slice(Math.max(0, m.index - 30), m.index + m[0].length + 20).replace(/\s+/g, ' '); }
    }
  };
  const IQ = A.IQ;
  IQ.list.forEach(e => { for (let r = 0; r < 150; r++) for (let d = e.lo; d <= e.hi; d++) scan(IQ.gen(e.pk, d), e.pk); });
  items.forEach(it => { for (let r = 0; r < 3; r++) scan(QB.realize(it), it.k); });
  for (let r = 0; r < 6; r++) [[20, 50, 'grp'], [5, 7, 'par'], [8, 10, 'mom'], [11, 15, 'sib']].forEach(a => QB.build('l', { mix: 'mix', md: a[2], a0: a[0], a1: a[1] }).forEach(q => scan(q, q.st || 'game')));
  Object.keys(bad).slice(0, 12).forEach(k => console.log('  ' + k + '   …' + bad[k] + '…'));
  ok(Object.keys(bad).length === 0, 'no number is followed by a noun in the wrong form (' + Object.keys(bad).length + ' kinds found in ' + texts + ' texts)');
}
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
