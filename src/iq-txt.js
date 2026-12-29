/* ---------- أنماط الذكاء النصية: ألغاز حسابية ومنطقية ومتتاليات، بأرقام تتبدل في كل مرة ----------
   ثم سجل الأنماط كلها (IQ): لكل نمط أسرة ودرجات صعوبة يصلح لها (0 للمرحلة الأولى … 3 للسؤال الذهبي). */
var UM = ['أمتار', 'متراً', 'متر', 'مترين'], USEC = ['ثوانٍ', 'ثانية', 'ثانية', 'ثانيتين'], UMIN = ['دقائق', 'دقيقة', 'دقيقة', 'دقيقتين'], UYR = ['سنوات', 'سنة', 'سنة', 'سنتين'];
/* عدد مع معدوده: f = [جمع للأعداد 3-10، مفرد منصوب 11-99، مفرد للمئات، مثنى] */
function ar(n, f) {
  var m = n % 100;
  if (n === 2 && f[3]) return f[3];
  if (m >= 3 && m <= 10) return n + ' ' + f[0];
  if (m >= 11) return n + ' ' + f[1];
  return n + ' ' + f[2];
}
function sortedOpts(right, others, step) { return optN(right, others, 1, step); }

var TQ = {};
TQ.bat = function () {
  var it = pick([['دفتر وقلم', 'الدفتر', 'القلم'], ['مضرب وكرة', 'المضرب', 'الكرة'], ['قميص وربطة عنق', 'القميص', 'ربطة العنق'], ['حذاء وجوارب', 'الحذاء', 'الجوارب']]),
    D = pick([100, 200, 300]), x = pick([5, 10, 15, 20, 25, 30, 40]), T = D + 2 * x, w = sortedOpts(x, [2 * x].concat(shuffle([3 * x, x + 5, x - 5, x + 10])), 5);
  return { c: 'ذكاء', q: 'ثمن ' + it[0] + ' معاً ' + ar(T, ['ليرات', 'ليرة', 'ليرة']) + '، و' + it[1] + ' أغلى من ' + it[2] + ' بـ' + D + ' ليرة. كم ليرة ثمن ' + it[2] + '؟', o: w.o, ok: w.ok,
    why: it[2] + ' ' + x + ' و' + it[1] + ' ' + (x + D) + '، ومجموعهما ' + T, dbg: { T: T, D: D } };
};
TQ.mach = function () {
  var s = pick([['عمّال', 'عاملاً', 'يدهنون', 'جدران', 'جداراً', 'ساعات', 'ساعة', 'لدهن'], ['خبّازين', 'خبّازاً', 'يخبزون', 'أرغفة', 'رغيفاً', 'دقائق', 'دقيقة', 'لخبز'], ['خيّاطين', 'خيّاطاً', 'يخيطون', 'قمصان', 'قميصاً', 'أيام', 'يوماً', 'لخياطة']]),
    n = ri(3, 7), m = pick([12, 20, 30, 50]), w = optN(n, [m, 1, m - n, 2 * n], 1);
  return { c: 'ذكاء', q: n + ' ' + s[0] + ' ' + s[2] + ' ' + n + ' ' + s[3] + ' في ' + n + ' ' + s[5] + '. كم ' + s[6] + ' يحتاج ' + m + ' ' + s[1] + ' ' + s[7] + ' ' + m + ' ' + s[4] + '؟', o: w.o, ok: w.ok,
    why: 'كل واحد ينجز واحداً في ' + n + ' ' + s[5] + '، وكثرتهم لا تغيّر المدة', dbg: { n: n, m: m } };
};
TQ.lily = function (d) {
  var D = ri(6, 30) * 2, quarter = d >= 2, ans = D - (quarter ? 2 : 1), w = optN(ans, [D / 2, D / 4, D - (quarter ? 1 : 2)], 1);
  return { c: 'ذكاء', q: 'بقعة طحالب يتضاعف حجمها كل يوم، وغطّت البركة كلها في اليوم ' + D + '. في أي يوم كانت تغطي ' + (quarter ? 'ربعها' : 'نصفها') + '؟', o: w.o, ok: w.ok,
    why: quarter ? 'قبل يوم كانت تغطي النصف، وقبل يومين الربع' : 'قبل يوم واحد فقط كان حجمها النصف', dbg: { D: D, quarter: quarter } };
};
TQ.race = function () {
  var k = ri(2, 6), s = Math.max(1, k - rnd(4));
  return { c: 'ذكاء', q: 'في سباق جري تجاوزتَ صاحب المركز ' + ORD[k] + '. في أي مركز صرت؟', o: [ORD[s], ORD[s + 1], ORD[s + 2], ORD[s + 3]], ok: k - s,
    why: 'أخذتَ مكانه هو: المركز ' + ORD[k], dbg: { k: k } };
};
TQ.queue = function () {
  var a = ri(3, 9), b = ri(3, 9), w;
  if (rnd(2)) {
    w = optN(a + b + 1, [a + b, a + b + 2], 1);
    return { c: 'ذكاء', q: 'في طابور أمامك ' + a + ' أشخاص وخلفك ' + b + ' أشخاص. كم شخصاً في الطابور؟', o: w.o, ok: w.ok, why: 'لا تنسَ نفسك: ' + LT(a + ' + ' + b + ' + 1'), dbg: { v: a + b + 1 } };
  }
  w = optN(a + b - 1, [a + b, a + b + 1], 1);
  return { c: 'ذكاء', q: 'ترتيب سلمى في الطابور ' + ORD[a] + ' من الأمام و' + ORD[b] + ' من الخلف. كم شخصاً في الطابور؟', o: w.o, ok: w.ok, why: 'سلمى عُدّت مرتين: ' + LT(a + ' + ' + b + ' − 1'), dbg: { v: a + b - 1 } };
};
TQ.snail = function () {
  var u, v, H, days, w;
  do { u = ri(3, 5); v = u - ri(1, 2); H = ri(9, 20); } while (H === 10 && u === 3 && v === 2);
  days = Math.ceil((H - u) / (u - v)) + 1;
  w = optN(days, [Math.ceil(H / (u - v)), days + 1], 1);
  return { c: 'ذكاء', q: 'حلزون في قاع بئر عمقها ' + ar(H, UM) + '. يصعد ' + ar(u, UM) + ' كل نهار وينزلق ' + (v === 1 ? 'متراً واحداً' : ar(v, UM)) + ' كل ليلة. في أي يوم يخرج من البئر؟', o: w.o, ok: w.ok,
    why: 'في نهاره الأخير يصعد ' + ar(u, UM) + ' ويخرج قبل أن ينزلق', dbg: { H: H, u: u, v: v } };
};
TQ.posts = function () {
  var len = pick([40, 50, 60, 80, 100, 120]), s = pick([5, 10]), v = len / s + 1, w = optN(v, [len / s, len / s - 1], 1);
  return { c: 'ذكاء', q: 'رصيف طوله ' + ar(len, UM) + '، نزرع عليه شجرة كل ' + ar(s, UM) + ' من أوله إلى آخره. كم شجرة نحتاج؟', o: w.o, ok: w.ok,
    why: 'المسافات ' + (len / s) + '، والأشجار تزيد عليها واحدة', dbg: { len: len, s: s } };
};
TQ.cuts = function () {
  var n = ri(4, 9), t = ri(2, 5), v = (n - 1) * t, w = sortedOpts(v, [n * t, (n + 1) * t, (n - 2) * t], t);
  return { c: 'ذكاء', q: 'نجّار يقصّ لوحاً طويلاً إلى ' + n + ' قطع، وكل قصّة تستغرق ' + ar(t, UMIN) + '. كم دقيقة يحتاج؟', o: w.o, ok: w.ok,
    why: n + ' قطع تحتاج ' + (n - 1) + ' قصّات فقط', dbg: { n: n, t: t } };
};
TQ.floors = function () {
  var a = pick([3, 4, 5]), per = pick([10, 12, 15, 20]), b = pick([7, 8, 9, 10]), v = per * (b - 1), w = sortedOpts(v, [per * b, per * (b - 2), per * (b + 1)], per);
  return { c: 'ذكاء', q: 'يصعد سامر الدرج بسرعة ثابتة، فيصل من الطابق الأول إلى الطابق ' + ORD[a] + ' في ' + ar(per * (a - 1), USEC) + '. كم ثانية يحتاج من الطابق الأول إلى الطابق ' + ORD[b] + '؟', o: w.o, ok: w.ok,
    why: 'بين الطابق الأول و' + ORD[a] + ' ' + (a === 3 ? 'دوران فقط' : (a - 1) + ' أدوار فقط') + '، فكل دور ' + ar(per, USEC), dbg: { a: a, t: per * (a - 1), b: b } };
};
TQ.strikes = function () {
  var a, g, b, t, v, w;
  do { a = ri(3, 6); g = ri(1, 3); b = ri(8, 12); } while (a === 6 && g === 1 && b === 12);
  t = g * (a - 1); v = g * (b - 1);
  w = sortedOpts(v, [g * b, g * (b - 2), g * (b + 1)], g);
  return { c: 'ذكاء', q: 'ساعة جدارية تدق ' + a + ' دقات في ' + ar(t, USEC) + '. كم ثانية تحتاج لتدق ' + b + (b <= 10 ? ' دقات' : ' دقة') + '؟', o: w.o, ok: w.ok,
    why: 'نحسب الفواصل بين الدقات لا الدقات: ' + LT((b - 1) + ' × ' + g + ' = ' + v), dbg: { a: a, t: t, b: b } };
};
TQ.socks = function (d) {
  var a = ri(4, 10), b = ri(4, 10), c = ri(2, 4), w;
  if (d >= 2) {
    w = optN(b + 2, [3, 2, a], 1);
    return { c: 'ذكاء', q: 'في درج مظلم ' + a + ' جوارب سوداء و' + b + ' جوارب بيضاء. ما أقل عدد تسحبه دون أن ترى لتضمن جوربين أسودين؟', o: w.o, ok: w.ok,
      why: 'في أسوأ حظ تسحب البيضاء كلها (' + b + ') أولاً ثم أسودين', dbg: { v: b + 2 } };
  }
  c = ri(2, 5); a = ri(2, 3); b = c * (a - 1) + 1;
  w = optN(b, [a, c * a, c + 1 === b ? c : c + 1], 1);
  return { c: 'ذكاء', q: 'في درج مظلم جوارب كثيرة مخلوطة من ' + (c === 2 ? 'لونين' : c + ' ألوان') + '. ما أقل عدد تسحبه دون أن ترى لتضمن ' + (a === 2 ? 'جوربين' : '3 جوارب') + ' من لون واحد؟', o: w.o, ok: w.ok,
    why: 'في أسوأ حظ تسحب ' + (a === 2 ? 'جورباً' : 'جوربين') + ' من كل لون (' + (c * (a - 1)) + ')، والذي بعده يحسم', dbg: { v: b } };
};
TQ.shake = function () {
  var n = ri(4, 12), v = n * (n - 1) / 2, w = optN(v, [n * (n - 1), n * n, n], 1);
  return { c: 'ذكاء', q: ar(n, ['أصدقاء', 'صديقاً', 'صديق']) + ' التقوا، وصافح كل واحد منهم كل الآخرين مرة واحدة. كم مصافحة جرت؟', o: w.o, ok: w.ok,
    why: LT(n + ' × ' + (n - 1) + ' ÷ 2 = ' + v) + '، فالمصافحة بين اثنين تُحسب مرة', dbg: { n: n } };
};
TQ.knock = function (d) {
  var n = d >= 2 ? pick([ri(21, 60), 64, 100, 128]) : ri(6, 20), w = optN(n - 1, [n / 2, n, n - 2], 1);
  return { c: 'ذكاء', q: 'بطولة بخروج المغلوب يشارك فيها ' + ar(n, ['لاعبين', 'لاعباً', 'لاعب']) + ' ولا تعادل فيها. كم مباراة تُلعب حتى يُعرف البطل؟', o: w.o, ok: w.ok,
    why: 'كل مباراة تُخرج لاعباً واحداً، ويخرج الجميع إلا البطل', dbg: { n: n } };
};
TQ.pills = function () {
  var n = ri(3, 6), m = pick([20, 30, 40]), v = (n - 1) * m, w = sortedOpts(v, [n * m, (n - 2) * m, (n + 1) * m], m);
  return { c: 'ذكاء', q: 'وصف لك الطبيب ' + n + ' حبات: الأولى الآن، ثم حبة كل ' + m + ' دقيقة. بعد كم دقيقة تأخذ الحبة الأخيرة؟', o: w.o, ok: w.ok,
    why: n === 3 ? 'بين 3 حبات فاصلان فقط' : 'بين ' + n + ' حبات ' + (n - 1) + ' فواصل فقط', dbg: { n: n, m: m } };
};
TQ.pct = function () {
  var P = pick([100, 200, 300, 400, 500]), p = pick([10, 20, 30, 40, 50]), up = P + P * p / 100, v = up - up * p / 100, w = sortedOpts(v, [P, 2 * P - v, 2 * v - P], P - v);
  return { c: 'ذكاء', q: 'سعر سلعة ' + P + ' ليرة. ارتفع ' + LT(p + '%') + ' ثم انخفض ' + LT(p + '%') + ' من السعر الجديد. كم صار السعر؟', o: w.o, ok: w.ok,
    why: 'الانخفاض يُحسب من السعر الأعلى: صار ' + up + ' ثم ' + v, dbg: { P: P, p: p } };
};
TQ.half = function () {
  var a, b, v, w;
  do { a = pick([10, 20, 30, 40, 50, 60]); b = pick([5, 10, 15, 20]); } while (a === 30 && b === 10);
  v = 2 * a + b; w = sortedOpts(v, [a / 2 + b, a + b, 2 * a], 5);
  return { c: 'ذكاء', q: 'اقسم ' + a + ' على نصف، ثم أضف ' + b + '. كم الناتج؟', o: w.o, ok: w.ok, why: 'القسمة على نصف تضاعف العدد: ' + (2 * a) + ' ثم ' + v, dbg: { a: a, b: b } };
};
TQ.chick = function () {
  var H = ri(8, 14), r = ri(2, H - 2), w = optN(r, [H - r, 2 * r], 1);
  return { c: 'ذكاء', q: 'في مزرعة دجاج وأرانب: عدد الرؤوس ' + H + ' وعدد الأرجل ' + (2 * H + 2 * r) + '. كم أرنباً في المزرعة؟', o: w.o, ok: w.ok,
    why: 'لو كانت كلها دجاجاً لكانت الأرجل ' + (2 * H) + '، والزيادة ' + (2 * r) + ' تعني ' + r + ' من الأرانب', dbg: { H: H, legs: 2 * H + 2 * r } };
};
TQ.sis = function () {
  var a = pick([4, 6, 8, 10]), b = pick([20, 30, 40, 50, 60, 70]), who = pick(['أخي', 'أختي']), v = b - a / 2, w = optN(v, [b / 2, b - a, b / 2 + a / 2], 1);
  return { c: 'ذكاء', q: 'عندما كان عمري ' + a + ' سنوات كان عمر ' + who + ' نصف عمري. عمري الآن ' + b + ' سنة. كم عمر ' + who + ' الآن؟', o: w.o, ok: w.ok,
    why: 'الفرق بين العمرين ' + (a / 2) + ' ولا يتغير مع السنين', dbg: { a: a, b: b } };
};
TQ.sibs = function () {
  var k = ri(3, 6), m = ri(2, 4), w;
  if (rnd(2)) {
    w = optN(m, [k * m, m + 1, m - 1, k], 1);
    return { c: 'ذكاء', q: 'لسلمى ' + k + ' إخوة ذكور، ولكل أخ منهم ' + (m === 2 ? 'أختان' : m + ' أخوات') + '. كم بنتاً في العائلة؟', o: w.o, ok: w.ok,
      why: 'أخوات كل أخ هنّ البنات أنفسهن، وسلمى واحدة منهن', dbg: { v: m } };
  }
  k = ri(3, 7); w = optN(k + 1, [2 * k, k, k + 2], 1);
  return { c: 'ذكاء', q: 'في عائلة ' + k + ' بنات، ولكل بنت أخ واحد. كم ابناً وابنة في العائلة؟', o: w.o, ok: w.ok, why: 'الأخ نفسه أخٌ لكل البنات', dbg: { v: k + 1 } };
};
TQ.day2 = function (d) {
  var phr = { '-3': 'قبل ثلاثة أيام', '-2': 'أول أمس', '-1': 'أمس', '1': 'غداً', '2': 'بعد غد', '3': 'بعد ثلاثة أيام' }, g, q, x = rnd(7), n, ans, text, o = [], offs, i, guard = 0;
  if (d >= 2) {
    g = pick([-2, -1, 1, 2]); n = pick([9, 10, 12, 16, 20, 30, 40]); q = n;
    text = 'إذا كان ' + phr[g] + ' يوم ' + DAYS[x] + '، فأي يوم يكون بعد ' + n + (n <= 10 ? ' أيام' : ' يوماً') + ' من اليوم؟';
  } else {
    do { g = pick(d ? [-3, -2, 2, 3] : [-1, 1]); q = pick([-3, -2, -1, 1, 2, 3]); } while ((q === g || Math.abs(q - g) < (d ? 3 : 2)) && ++guard < 100);
    text = 'إذا كان ' + phr[g] + ' يوم ' + DAYS[x] + '، فأي يوم ' + (q < 0 ? 'كان ' : 'يكون ') + phr[q] + '؟';
  }
  ans = ((x + q - g) % 7 + 7) % 7;
  offs = shuffle([1, 2, 3, 4, 5, 6]).slice(0, 3); offs.push(0);
  for (i = 0; i < 4; i++) o.push((ans + offs[i]) % 7);
  o.sort(function (a, b) { return a - b; });
  return { c: 'منطق', q: text, o: o.map(function (k) { return DAYS[k]; }), ok: o.indexOf(ans), why: 'اليوم هو ' + DAYS[((x - g) % 7 + 7) % 7], dbg: { g: g, q: q, x: x } };
};
TQ.cal = function () {
  var len = pick([30, 31]), x = rnd(7), y = rnd(7), extra = len - 28, v = ((y - x + 7) % 7) < extra ? 5 : 4, s0 = v - rnd(4);
  return { c: 'منطق', q: 'شهر من ' + len + ' يوماً يبدأ يوم ' + DAYS[x] + '. كم مرة يأتي فيه يوم ' + DAYS[y] + '؟', o: [String(s0), String(s0 + 1), String(s0 + 2), String(s0 + 3)], ok: v - s0,
    why: 'الشهر أربعة أسابيع و' + (extra === 2 ? 'يومان' : '3 أيام') + '، فأول ' + (extra === 2 ? 'يومين' : '3 أيام') + ' منه تتكرر 5 مرات', dbg: { len: len, x: x, y: y } };
};
TQ.weights = function () {
  var a = pick([100, 150, 200, 250, 300, 400, 500]), th = pick([['قالب صابون', 'القالب', 'نصف قالب'], ['لوح شوكولاتة', 'اللوح', 'نصف لوح'], ['حجر بناء', 'الحجر', 'نصف حجر']]),
    w = sortedOpts(2 * a, shuffle([a, 1.5 * a, 2.5 * a, 3 * a]), a / 2);
  return { c: 'ذكاء', q: 'يزن ' + th[0] + ' ' + ar(a, ['غرامات', 'غراماً', 'غرام']) + ' زائد ' + th[2] + '. كم غراماً يزن ' + th[1] + ' كله؟', o: w.o, ok: w.ok,
    why: 'نصف ' + th[1] + ' يزن ' + a + '، فكله ' + (2 * a), dbg: { a: a } };
};
TQ.book = function (d) {
  var N = d >= 3 ? ri(101, 250) : ri(20, 99), v = N <= 99 ? 9 + (N - 9) * 2 : 189 + (N - 99) * 3, w = optN(v, [2 * N, N, 3 * N, v + 9], 1);
  return { c: 'ذكاء', q: 'رقّمنا صفحات دفتر من 1 إلى ' + N + '. كم خانة رقمية كتبنا في المجموع؟ (العدد 12 مثلاً خانتان)', o: w.o, ok: w.ok,
    why: N <= 99 ? LT('9 + ' + (N - 9) + ' × 2 = ' + v) : LT('9 + 180 + ' + (N - 99) + ' × 3 = ' + v), dbg: { N: N } };
};
TQ.fson = function () {
  var F, S, x, w;
  do { F = ri(30, 48); S = ri(5, 16); x = F - 2 * S; } while (x < 2 || x > 20);
  w = optN(x, [S, x + 2], 1);
  return { c: 'ذكاء', q: 'عمر الأب ' + F + ' سنة وعمر ابنه ' + ar(S, UYR) + '. بعد كم سنة يصير عمر الأب ضعف عمر ابنه؟', o: w.o, ok: w.ok,
    why: 'بعد ' + x + ' يصير الأب ' + (F + x) + ' والابن ' + (S + x), dbg: { F: F, S: S } };
};
TQ.sumdiff = function () {
  var big = ri(12, 45), small = ri(3, big - 2), s = big + small, dd = big - small, w = optN(big, [small, s / 2, dd], 1);
  return { c: 'ذكاء', q: 'عددان مجموعهما ' + s + ' والفرق بينهما ' + dd + '. ما العدد الأكبر؟', o: w.o, ok: w.ok, why: LT('(' + s + ' + ' + dd + ') ÷ 2 = ' + big), dbg: { s: s, dd: dd } };
};
TQ.revop = function () {
  var x = ri(3, 12), m = ri(2, 6), a = ri(3, 20), r = x * m + a, w = optN(x, [(r + a) / m, r - a, x + 1], 1);
  return { c: 'ذكاء', q: 'فكّرتُ في عدد، ضربته في ' + m + ' ثم أضفت ' + a + ' فصار الناتج ' + r + '. ما العدد الذي فكّرت فيه؟', o: w.o, ok: w.ok, why: LT('(' + r + ' − ' + a + ') ÷ ' + m + ' = ' + x), dbg: { m: m, a: a, r: r } };
};
TQ.digsum = function () {
  var s = ri(5, 16), v = s <= 9 ? 10 + (s - 1) : (s - 9) * 10 + 9, rev = (v % 10) * 10 + Math.floor(v / 10), c = shuffle([v - 1, v + 9, v + 18, rev, v + 1, v - 2].filter(function (x) { return x >= 10 && x <= 99; })), w = sortedOpts(v, c);
  return { c: 'ذكاء', q: 'ما أصغر عدد من رقمين مجموع رقميه ' + s + '؟', o: w.o, ok: w.ok, why: 'نجعل رقم العشرات أصغر ما يمكن: ' + v, dbg: { s: s } };
};

/* ----- المتتاليات ----- */
function seqOut(terms, next, why, trap) {
  var n = terms.length, w = optN(next, [trap === undefined ? terms[n - 1] + (terms[n - 1] - terms[n - 2]) : trap, next + (terms[n - 1] - terms[n - 2])], 1, Math.max(1, Math.round(Math.abs(next - terms[n - 1]) / 10)));
  /* الأعداد في خانات تُقرأ من اليمين إلى اليسار، وخانة الاستفهام آخرها */
  function box(full) { var s = '<div class="pzbox seqb">', i; for (i = 0; i < n; i++) s += '<span>' + terms[i] + '</span>'; return s + '<span class="q">' + (full ? next : '؟') + '</span></div>'; }
  return { c: 'متتاليات', q: 'ما العدد الذي يكمل هذه المتتالية؟', o: w.o, ok: w.ok, vis: box(0), rev: box(1), why: why, dbg: { terms: terms, next: next } };
}
var SQ = {};
SQ.alt = function () {
  var a, m, k, t, i, shown, guard = 0, next;
  do {
    a = ri(2, 5); m = pick([2, 3]); k = ri(1, 4); t = [a]; shown = ri(5, 6);
    for (i = 0; i < shown; i++) t.push(i % 2 ? t[i] - k : t[i] * m);
    next = t.pop();
  } while ((next > 600 || t[1] - k <= a) && ++guard < 100);
  return seqOut(t, next, 'القاعدة تتناوب: × ' + m + ' ثم − ' + k);
};
SQ.two = function () {
  var a = ri(2, 9), da = ri(2, 5), b = ri(40, 70), db = ri(3, 7), t = [], i;
  for (i = 0; i < 4; i++) { t.push(a + i * da); if (i < 3) t.push(b - i * db); }
  return seqOut(t, b - 3 * db, 'متتاليتان متداخلتان: واحدة تزيد ' + da + ' والأخرى تنقص ' + db, a + 4 * da);
};
SQ.inc = function (d) {
  var a = ri(1, 9), d0 = ri(1, 4), e = d ? ri(2, 4) : ri(1, 2), t = [a], i, dif = [];
  for (i = 0; i < 4; i++) { dif.push(d0 + i * e); t.push(t[i] + d0 + i * e); }
  return seqOut(t, t[4] + d0 + 4 * e, 'الفرق يكبر كل مرة: ' + dif.join('، ') + ' ثم ' + (d0 + 4 * e));
};
SQ.dec = function (d) {
  var a = ri(70, 100), d0 = ri(1, 3), e = d ? ri(2, 3) : 1, t = [a], i, dif = [];
  for (i = 0; i < 4; i++) { dif.push(d0 + i * e); t.push(t[i] - d0 - i * e); }
  return seqOut(t, t[4] - d0 - 4 * e, 'ننقص كل مرة أكثر: ' + dif.join('، ') + ' ثم ' + (d0 + 4 * e));
};
SQ.fact = function () {
  var a = ri(1, 3), m0 = ri(1, 2), t = [a], i, ms = [];
  for (i = 0; i < 4; i++) { ms.push(m0 + 1 + i); t.push(t[i] * (m0 + 1 + i)); }
  return seqOut(t, t[4] * (m0 + 5), 'نضرب في ' + ms.join(' ثم ') + '، فالتالي × ' + (m0 + 5), t[4] * (m0 + 4));
};
SQ.cube = function () {
  var k = ri(-3, 5), n0 = ri(1, 2), t = [], i;
  for (i = n0; i < n0 + 4; i++) t.push(i * i * i + k);
  return seqOut(t, Math.pow(n0 + 4, 3) + k, 'مكعبات الأعداد من ' + n0 + ' إلى ' + (n0 + 3) + (k > 0 ? ' مضافاً إليها ' + k : k < 0 ? ' مطروحاً منها ' + (-k) : '') + '، والتالي مكعب ' + (n0 + 4));
};
function digSum(n) { var s = 0; while (n > 0) { s += n % 10; n = Math.floor(n / 10); } return s; }
SQ.dig = function () {
  var t = [ri(11, 40)], i;
  for (i = 0; i < 5; i++) t.push(t[i] + digSum(t[i]));
  return seqOut(t.slice(0, 5), t[5], 'كل عدد يساوي سابقه مضافاً إليه مجموع رقميه');
};
SQ.trib = function () {
  var t = [ri(1, 3), ri(1, 3), ri(2, 4)], i;
  for (i = 3; i < 7; i++) t.push(t[i - 1] + t[i - 2] + t[i - 3]);
  return seqOut(t.slice(0, 6), t[6], 'كل عدد مجموع الثلاثة التي قبله', t[5] + t[4]);
};
var PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
SQ.prim = function (d) {
  var i0 = ri(0, 6), t = PRIMES.slice(i0, i0 + 5), nx = PRIMES[i0 + 5];
  if (d >= 2) return seqOut(t.map(function (p) { return 2 * p; }), 2 * nx, 'ضِعف الأعداد الأولية المتتالية');
  return seqOut(t, nx, 'أعداد أولية متتالية: لا تقبل القسمة إلا على نفسها وعلى 1');
};
SQ.mul = function () {
  var a, m, k, t, i, guard = 0;
  do { a = ri(1, 5); m = pick([2, 3]); k = pick([-2, -1, 2, 3]); t = [a]; for (i = 0; i < 5; i++) t.push(t[i] * m + k); } while ((t[1] <= a || t[5] > 900 || (m === 2 && k === 1)) && ++guard < 100);
  return seqOut(t.slice(0, 5), t[5], 'كل عدد يساوي سابقه × ' + m + (k > 0 ? ' + ' + k : ' − ' + (-k)), t[4] * m);
};

/* ----- العدد الدخيل: صفة واحدة تجمع ثلاثة أعداد، ولا صفة أخرى من القائمة تعزل عدداً غيره ----- */
function isPrime(n) { var i; if (n < 2) return false; for (i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }
function isPal(n) { var s = String(n); return s.length > 1 && s === s.split('').reverse().join(''); }
var NPROP = {
  even: function (n) { return n % 2 === 0; }, m3: function (n) { return n % 3 === 0; }, m5: function (n) { return n % 5 === 0; }, m7: function (n) { return n % 7 === 0; }, m11: function (n) { return n % 11 === 0; },
  prime: isPrime, square: function (n) { var r = Math.round(Math.sqrt(n)); return r * r === n; }, cube: function (n) { var r = Math.round(Math.pow(n, 1 / 3)); return r * r * r === n; }, pal: isPal
};
var NLAB = { m3: 'مضاعفات العدد 3', m5: 'مضاعفات العدد 5', m7: 'مضاعفات العدد 7', m11: 'مضاعفات العدد 11', prime: 'أعداد أولية', square: 'مربعات كاملة', cube: 'مكعبات كاملة', pal: 'تُقرأ من الجهتين بالقيمة نفسها' };
var NRNG = { m3: [12, 99], m5: [15, 95], m7: [14, 98], m11: [11, 198], prime: [11, 97], square: [16, 225], cube: [8, 343], pal: [101, 989] };
TQ.oddnum = function (d) {
  var M, rng, set, x, out, k, S, i, good, guard = 0, o;
  do {
    M = pick(d >= 2 ? ['prime', 'pal', 'm11', 'square'] : ['m3', 'm7', 'square', 'm5']); rng = NRNG[M]; set = []; good = true; k = 0;
    while (set.length < 3 && k++ < 400) { x = ri(rng[0], rng[1]); if (NPROP[M](x) && set.indexOf(x) < 0) set.push(x); }
    k = 0; out = 0;
    while (!out && k++ < 400) { x = ri(Math.min(set[0], set[1], set[2]), Math.max(set[0], set[1], set[2]) + 9); if (!NPROP[M](x) && set.indexOf(x) < 0 && String(x).length === String(set[0]).length) out = x; }
    if (set.length < 3 || !out || String(set[1]).length !== String(set[0]).length || String(set[2]).length !== String(set[0]).length) { good = false; continue; }
    for (k in NPROP) if (NPROP.hasOwnProperty(k)) {
      S = []; for (i = 0; i < 3; i++) if (NPROP[k](set[i])) S.push(set[i]);
      if (NPROP[k](out)) { if (S.length === 2) good = false; if (S.length === 0) { /* الدخيل وحده له الصفة: تعزله هو، لا بأس */ } }
      else if (S.length === 1) good = false;      /* صفة أخرى تعزل عدداً غير الدخيل */
    }
  } while (!good && ++guard < 400);
  o = set.concat([out]); o.sort(function (a, b) { return a - b; });
  return { c: 'ذكاء', q: 'ثلاثة من هذه الأعداد تجمعها صفة حسابية واحدة. أيّها الدخيل؟', o: o.map(String), ok: o.indexOf(out), why: 'الثلاثة الأخرى ' + NLAB[M], dbg: { M: M, set: set, out: out } };
};

/* ---------- سجل الأنماط ---------- */
var IQ = (function () {
  var P = [], BY = {}, n = 0, k;
  function reg(pk, fam, lo, hi, fn, kind) { var e = { pk: pk, f: fam, lo: lo, hi: hi, fn: fn, kind: kind || pk }; P.push(e); BY[pk] = e; }
  reg('count', 'scan', 0, 1, PZ.count); reg('arrows', 'scan', 0, 1, PZ.arrows); reg('odd', 'scan', 0, 1, PZ.odd); reg('mode', 'scan', 0, 1, PZ.mode, 'count');
  reg('missnum', 'scan', 0, 1, PZ.missnum); reg('dupnum', 'scan', 0, 1, PZ.dupnum); reg('sumcol', 'scan', 0, 1, PZ.sumcol); reg('diff', 'scan', 1, 2, PZ.diff);
  reg('stroop', 'stroop', 0, 1, PZ.stroop); reg('chain', 'chain', 1, 2, PZ.chain);
  reg('memColors', 'mem', 0, 1, PZ.memColors); reg('memWords', 'mem', 1, 2, PZ.memWords); reg('memNums', 'mem', 1, 2, PZ.memNums); reg('memShapes', 'mem', 0, 2, PZ.memShapes); reg('memDig', 'mem', 1, 2, PZ.memDig); reg('flash', 'mem', 0, 1, PZ.flash);
  reg('cubes', 'geo', 1, 3, PZ.cubes); reg('tri', 'geo', 0, 3, PZ.tri); reg('sq', 'geo', 0, 3, PZ.sq); reg('rect', 'geo', 1, 3, PZ.rect);
  reg('amida', 'amida', 1, 3, PZ.amida); reg('rotodd', 'rotodd', 1, 3, PZ.rotodd); reg('clockmir', 'clock', 2, 3, PZ.clockmir); reg('clockadd', 'clock', 0, 1, PZ.clockadd);
  reg('dice', 'dice', 0, 2, PZ.dice); reg('eq', 'eq', 0, 2, PZ.eq); reg('eqtrick', 'eq', 2, 3, PZ.eqtrick);
  reg('pyramid', 'grid', 0, 3, PZ.pyramid); reg('magic', 'grid', 0, 1, PZ.magic); reg('oper', 'oper', 1, 3, PZ.oper);
  reg('gears', 'gears', 0, 2, PZ.gears); reg('truth', 'logic', 2, 3, PZ.truth); reg('order', 'logic', 1, 3, PZ.order);
  var T = { bat: [1, 2], mach: [1, 2], lily: [1, 2], race: [0, 1], queue: [0, 1], snail: [1, 2], posts: [0, 1], cuts: [0, 1], floors: [1, 2], strikes: [1, 2], socks: [1, 2], shake: [0, 1], knock: [1, 2], pills: [0, 1],
    pct: [1, 2], half: [0, 1], chick: [2, 3], sis: [1, 2], sibs: [1, 2], day2: [0, 2], cal: [1, 1], weights: [2, 2], book: [2, 3], fson: [1, 2], sumdiff: [0, 1], revop: [0, 1], digsum: [0, 1] };
  for (k in T) if (T.hasOwnProperty(k)) reg(k, 'txt', T[k][0], T[k][1], TQ[k]);
  reg('oddnum', 'oddnum', 1, 2, TQ.oddnum);
  var S = { alt: [1, 2], two: [1, 2], inc: [0, 1], dec: [0, 1], fact: [2, 2], cube: [2, 2], dig: [2, 3], trib: [2, 3], prim: [1, 2], mul: [1, 2] };
  for (k in S) if (S.hasOwnProperty(k)) reg('seq.' + k, 'seq', S[k][0], S[k][1], SQ[k], 'seq');
  /* توليد سؤال من نمط بدرجة t؛ الدرجة تُقصر على ما يصلح له النمط */
  function gen(pk, t, keep) {
    var e = BY[pk], q = e.fn(Math.max(e.lo, Math.min(e.hi, t)));
    q.kind = q.kind || e.kind; q.pk = pk; q.fam = e.f; q.tr = t; q.st = 'calc'; q.id = 'iq' + (++n) + rnd(1679616).toString(36);
    q.revMs = t >= 3 ? 12000 : (q.rev || q.why) ? 8000 : 6000;
    if (!keep) delete q.dbg;
    return q;
  }
  return { list: P, by: BY, gen: gen };
})();
