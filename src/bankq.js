/* ---------- بنك الأسئلة ----------
   يحوّل الجداول (data-*.js) والأسئلة المكتوبة (bank.js) والمولِّدات الحسابية إلى أسئلة لكل منها:
     id معرف ثابت · lv الصعوبة · g المجموعة · k المصدر · f الحقيقة التي يختبرها · st حالة التحقق · c التصنيف المعروض
   حالات التحقق: calc = الجواب محسوب آلياً ومفحوص بالاختبارات · gen = مكتوب بالذكاء الاصطناعي ولم يراجعه بشر · rev = راجعه بشر (لا شيء بعد).
   يختار أسئلة كل مباراة متنوعةً، ويسجّل ما عُرض في تخزين الشاشة حتى لا يتكرر. */
/* ---------- «أسئلتنا»: أسئلة يكتبها الأهل (طلب المالك 2026-12-29) ----------
   تُحفظ في تخزين شاشة العرض، يكتبها قائد اللعبة من هاتفه، وتدخل المباراة إن شاء. لكل سؤال نص وأربعة أجوبة مختلفة أولها الصحيح وشرح اختياري.
   لا تُرسل إلى أي خادم؛ ولأن تخزين المتصفح قد يُمسح، لها نص يُنسخ ويُحفظ خارج اللعبة ثم يُعاد لصقه (toText و fromText). */
var MY = (function () {
  var D = null, MAX = 60, LQ = 160, LO = 40, LX = 200;
  function ld() { if (!D) { D = load(SK + 'my'); if (!D || !(D.it instanceof Array)) D = { n: 1, g: 0, it: [] }; } return D; }
  function st() { save(SK + 'my', D); }
  function clean(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').replace(/^ | $/g, '').slice(0, max); }
  /* يفحص سؤالاً ويعيده نظيفاً {q, o, x}، أو رمز سبب الرفض: q نص قصير، o جواب ناقص، same جوابان متطابقان */
  function check(q, o, x) {
    var a = [], j, t;
    q = clean(q, LQ);
    if (q.length < 3) return 'q';
    if (!(o instanceof Array) || o.length !== 4) return 'o';
    for (j = 0; j < 4; j++) { t = clean(o[j], LO); if (!t) return 'o'; if (a.indexOf(t) >= 0) return 'same'; a.push(t); }
    return { q: q, o: a, x: clean(x, LX) };
  }
  function add(q, o, x) {
    var d = ld(), c = check(q, o, x), j;
    if (typeof c === 'string') return c;
    for (j = 0; j < d.it.length; j++) if (d.it[j].q === c.q) return 'dup';
    if (d.it.length >= MAX) return 'full';
    d.it.push({ i: d.n++, q: c.q, o: c.o, x: c.x, u: 0 });
    st();
    return d.n - 1;
  }
  function del(i) { var d = ld(), j; for (j = 0; j < d.it.length; j++) if (d.it[j].i === i) { d.it.splice(j, 1); st(); return true; } return false; }
  /* حتى n سؤالاً لمباراة: الأقدم استعمالاً أولاً، وبين المتساوية بالقرعة؛ اختيارات كل سؤال مخلوطة */
  function pick(n) {
    var d = ld(), a, out = [], j, e, o;
    if (!d.it.length || n <= 0) return out;
    d.g++;
    a = shuffle(d.it.slice()); a.sort(function (x, y) { return x.u - y.u; });
    for (j = 0; j < a.length && j < n; j++) {
      e = a[j]; e.u = d.g; o = shuffle(e.o.slice());
      out.push({ id: 'my' + e.i, c: tr('أسئلتنا'), q: e.q, o: o, ok: o.indexOf(e.o[0]), xp: e.x || '', st: 'my', my: 1, dl: 1, openMs: Math.min(32000, Math.max(20000, 9000 + e.q.length * 170)) });
      if (e.x) { out[out.length - 1].why = e.x; out[out.length - 1].revMs = 9000; }      /* شرح الأهل يظهر على الشاشة عند كشف الجواب، ويبقى الكشف تسع ثوانٍ ليُقرأ */
    }
    st();
    return out;
  }
  /* نص يُحفظ خارج اللعبة: «س:» السؤال، «ص:» الجواب الصحيح، ثلاثة أسطر «خ:» للأجوبة الخاطئة، «ش:» الشرح إن وُجد، وسطر فارغ بين سؤال وآخر.
     في غير العربية الحروف Q و A و W و E (سؤال، جواب، خطأ، شرح)؛ والقراءة تقبل النوعين بأي لغة كانت الصفحة */
  var TL = RTL ? ['س', 'ص', 'خ', 'ش'] : ['Q', 'A', 'W', 'E'];
  function toText(list) {
    var out = [], j, e;
    for (j = 0; j < list.length; j++) { e = list[j]; out.push(TL[0] + ': ' + e.q + '\n' + TL[1] + ': ' + e.o[0] + '\n' + TL[2] + ': ' + e.o[1] + '\n' + TL[2] + ': ' + e.o[2] + '\n' + TL[2] + ': ' + e.o[3] + (e.x ? '\n' + TL[3] + ': ' + e.x : '')); }
    return out.join('\n\n');
  }
  function fromText(text) {
    var lines = String(text || '').split(/\r?\n/), out = [], cur = null, j, m, c, k;
    function flush() { if (cur) { c = check(cur.q, [cur.r].concat(cur.w.slice(0, 3)), cur.x); out.push(typeof c === 'string' || cur.w.length < 3 || !cur.r ? { bad: typeof c === 'string' ? c : 'o', q: clean(cur.q, LQ) } : c); } cur = null; }      /* جواب خاطئ رابع فما فوق يُهمل */
    for (j = 0; j < lines.length; j++) {
      m = /^\s*([سصخشQAWEqawe])\s*[:：]\s*(.*)$/.exec(lines[j]);
      if (!m) continue;
      k = 'سصخش'.indexOf(m[1]); if (k < 0) k = 'QAWE'.indexOf(m[1].toUpperCase());
      if (k === 0) { flush(); cur = { q: m[2], r: '', w: [], x: '' }; }
      else if (!cur) continue;
      else if (k === 1) cur.r = m[2];
      else if (k === 2) cur.w.push(m[2]);
      else cur.x = m[2];
    }
    flush();
    return out;
  }
  return { add: add, del: del, pick: pick, check: check, list: function () { return ld().it; }, count: function () { return ld().it.length; }, toText: toText, fromText: fromText, forget: function () { D = null; },
    max: MAX, lim: [LQ, LO, LX] };
})();

var QB = (function () {
  var VERSION = '2026.12.26', POOL = null, BYLV = null, ID = null, seenText = null, U = null, REG = null, issues = [];
  var STAGED = 0;      /* 1 يعيد الترتيب القديم: سهل ثم وسط ثم صعب بحسب المرحلة. 0 (المعتمد): الصعوبة مخلوطة على المباراة كلها */
  var BG = { 'جغرافيا': 'geo', 'علوم': 'sci', 'حيوانات': 'nature', 'رياضة': 'sport', 'ألعاب': 'gen', 'فن': 'art', 'رياضيات': 'math', 'عامة': 'gen', 'طعام': 'world', 'تاريخ': 'hist',
    'لغة': 'lang', 'أدب': 'art', 'تكنولوجيا': 'sci', 'تركيز': 'logic', 'منطق': 'logic', 'متتاليات': 'logic', 'ألغاز': 'logic', 'دقة ملاحظة': 'logic', 'معلومة': 'gen' };
  /* أوزان اختيار أسئلة المعلومات: وزن المجموعة = المعامل × الجذر التربيعي لما بقي منها (المعامل 1 إن لم يُذكر).
     الأغاني والدراما والفن بوزن عالٍ (طلب المالك)، والقوالب المتكررة (حساب، تقويم، تصنيف، مفردات) بوزن منخفض: أسئلة الذكاء المولَّدة تغطي التفكير. */
  var W = [{}, { math: 0.3, cat: 0.4, cal: 0.3, word: 0.4, lang: 0.5, geo: 0.7, flag: 0.9, sci: 0.8, world: 0.8, hist: 0.8, sport: 0.7, nature: 0.7, gen: 0.7, logic: 1.6, song: 3.2, drama: 4.2, art: 2.6 },
    { logic: 2.2, math: 0.5, word: 0.4, cal: 0.4, geo: 0.5, flag: 0.8, world: 0.5, sport: 0.5, lang: 0.5, sci: 0.7, nature: 0.6, hist: 0.7, gen: 0.6, cat: 0.4, song: 3, drama: 4, art: 2.4 }];
  var SKIP0 = { dya: 1, dyb: 1, mna: 1, mnb: 1, mul: 1, div: 1 };   /* أنواع بديهية من الرصيد السهل (لم يعد يُسحب منه في المباريات) */

  /* ===== شكل السؤال، وتنوع المباراة (طلب المالك 2026-12-30: «ممنوع يتكرر السؤال أو شكل السؤال بأي لعبة») =====
     لكل سؤال «شكل» fm: ما يراه اللاعب نوعاً واحداً من الأسئلة. أشكال أنماط الذكاء في iq-txt.js (كل المتتاليات شكل واحد، وكذلك عدّ الأشكال
     المتفرقة، وعدّ المثلثات والمربعات والمستطيلات...). أسئلة الرصيد: كل نوع شكل (b.النوع)، والأنواع المتشابهة شكل واحد (BF): الحساب
     المباشر كله، مسائل الحساب، الوقت، ترتيب الأعداد، العواصم بوجهيها، الشهور، الأيام؛ ومتتاليات الرصيد هي شكل متتاليات الأنماط نفسه (seq).
     القاعدة في كل أنواع المباريات وفي الأسئلة البديلة: لا يتكرر شكل ما دام شكل يصلح للخانة لم يظهر بعد في المباراة؛ فإن ظهرت كلها بدأت
     دورة ثانية يؤخذ فيها من الشكل نمط لم يظهر. وللمجموعات الواسعة حصة لينة (cap): ما طابعه حساب وأعداد (calc)، والألغاز المكتوبة (txt)،
     وأسئلة العدّ (cnt): من تجاوز حصته تأخر عن كل شكل آخر لم يظهر، وتقدّم على تكرار شكل. V سجل المباراة: مرات ظهور كل شكل ونمط ومجموعة. */
  var BF = { sqa: 'seq', sqd: 'seq', sqg: 'seq', sqq: 'seq', sqt: 'seq', sqm: 'seq', sqf: 'seq',
    add: 'calc', sub: 'calc', mul: 'calc', div: 'calc', half: 'calc', dbl: 'calc', mul2: 'calc', asb: 'calc', sq: 'calc', rt: 'calc', k1a: 'calc', k1s: 'calc',
    pct: 'calcw', chg: 'calcw', dvc: 'calcw', rem: 'calcw', mm: 'calcw', age: 'calcw', spd: 'calcw', min: 'time', sec: 'time', clk: 'time', ord: 'ord', ord2: 'ord',
    k1n: 'numk', k1p: 'numk', k1b: 'numk', k1m: 'numk', k1c: 'numk', mna: 'month', mnb: 'month', mnd: 'month', mnx: 'month', dya: 'day', dyb: 'day', dy2: 'day', dyn: 'day', cap: 'cap', capr: 'cap' };
  var BSG = { seq: 'calc', calc: 'calc', calcw: 'calc', time: 'calc', ord: 'calc', numk: 'calc', dig: 'calc' };
  /* «معلومات فقط» (طلب المالك 2027-01-01: «أسئلة سريعة بيتجاوب عليها بسرعة، يعني حسابها مو معقد»): ما يعرفه اللاعب أو لا يعرفه.
     يخرج منها الحساب والمتتاليات (math)، وألغاز التفكير والمسائل (logic)، وترتيب الحروف (word)، وحساب الأيام من التقويم. */
  var NOKN = { dyn: 1, dy2: 1 };
  function isKnow(it) { return it.g !== 'math' && it.g !== 'logic' && it.g !== 'word' && !NOKN[it.k]; }
  /* only: 'kn' معلومات فقط، وأي قيمة صادقة غيرها ألغاز التفكير المكتوبة وحدها (كما كان)، ولا شيء: الرصيد كله */
  function passes(it, only) { return !only || (only === 'kn' ? isKnow(it) : it.g === 'logic'); }
  var FMAX = 1;      /* شكل من الرصيد لا يتكرر في مباراة الكبار: إن لم يبقَ في الرصيد شكل جديد أخذت الخانةَ أنماطُ الذكاء (أشكالها لا تنفد) */
  function bform(k) { var f = BF[k] || k; return f === 'seq' ? f : 'b.' + f; }
  function fsg(f) { return BSG[f === 'seq' ? f : f.slice(2)] || ''; }
  function newV(N) { return { f: {}, sg: {}, pk: {}, cap: { calc: Math.max(2, Math.round(N * 0.1)), txt: Math.max(3, Math.round(N * 0.2)), cnt: N >= 60 ? 2 : 1 } }; }
  function vAdd(V, fm, sg, pk) { V.f[fm] = (V.f[fm] || 0) + 1; if (sg) V.sg[sg] = (V.sg[sg] || 0) + 1; if (pk) V.pk[pk] = (V.pk[pk] || 0) + 1; }
  function vQ(V, q) {
    var e, it;
    if (q.pk) { e = IQ.by[q.pk]; if (e) vAdd(V, e.fm, e.sg, e.pk); }
    else if (q.id && ID[q.id]) { it = ID[q.id]; vAdd(V, bform(it.k), fsg(bform(it.k))); }
  }
  function vOf(N, qs) { var V = newV(N), j; for (j = 0; j < qs.length; j++) vQ(V, qs[j]); return V; }
  /* درجة شكل مرشح (الأقل أفضل): ألف لكل مرة ظهر بها في المباراة، و300 إن كانت مجموعته قد بلغت حصتها */
  function vScore(V, fm, sg) { return (V.f[fm] || 0) * 1000 + (sg && V.cap[sg] !== undefined && (V.sg[sg] || 0) >= V.cap[sg] ? 300 : 0); }
  /* حداثة الظهور على هذه الشاشة: 40 لما ظهر في هذه المباراة، وتنقص واحداً لكل مباراة مضت؛ صفر لما لم يظهر قط أو مضت عليه 40 مباراة */
  function hist() { var H = load(SK + 'kinds'); if (!H || !H.k) H = { n: 0, k: {} }; if (!H.f) H.f = {}; return H; }
  function rec(H, m, key) { var v = H[m][key]; return v ? Math.max(0, 40 - (H.n - v)) : 0; }
  /* درجة نمط مرشح: شكله أولاً، ثم 400 لكل مرة ظهر بها النمط نفسه، ثم 150 إن كان من أسرة السؤال الذي يُستبدل أو السابق، ثم الأقدم ظهوراً */
  function pScore(V, H, e, avoid) { return vScore(V, e.fm, e.sg) + 400 * (V.pk[e.pk] || 0) + (e.f === avoid ? 150 : 0) + rec(H, 'f', e.fm) + rec(H, 'k', e.pk) + Math.random() * 1.5; }
  function pMark(V, H, e) { vAdd(V, e.fm, e.sg, e.pk); H.k[e.pk] = H.n; H.f[e.fm] = H.n; }

  function norm(s) { return String(s).replace(/[\u202A\u202C\u0640\s،؟?!.«»"':,-]/g, ''); }
  function ltr(s) { return LRE + s + PDF; }
  var SEP = RTL ? ' ، ' : ', ';      /* فاصل قائمة الأعداد */
  function add(it) {
    var n;
    if (it.text) { n = norm(it.text); if (seenText[n]) return; seenText[n] = 1; }
    if (ID[it.id]) { issues.push('معرف مكرر: ' + it.id + ' ' + (it.text || '')); return; }
    ID[it.id] = it; POOL.push(it);
  }
  function sample(a, n) { return shuffle(a).slice(0, n); }
  function mc(q, right, wrong) { var o = shuffle([right].concat(wrong)); return { q: q, o: o, ok: o.indexOf(right) }; }
  /* أربعة أعداد بفارق ثابت تحوي الجواب في موضع عشوائي */
  function win(v, step, min) {
    var s = v - step * rnd(4), o = [], i;
    if (min === undefined) min = 0;
    while (s < min) s += step;
    if (s > v) s = v;
    for (i = 0; i < 4; i++) o.push(String(s + i * step));
    return { o: o, ok: Math.round((v - s) / step) };
  }
  function numQ(q, v, step, min) { var w = win(v, step, min); return { q: q, o: w.o, ok: w.ok }; }
  /* جواب مع فخ محدد وعددين قريبين */
  function trapQ(q, v, trap) {
    var c = [trap], d = 1, o, guard = 0;
    while (c.length < 3 && guard++ < 40) { if (v + d !== trap && v + d > 0 && c.indexOf(v + d) < 0) c.push(v + d); d = d > 0 ? -d : -d + 1; }
    o = [v].concat(c); o.sort(function (a, b) { return a - b; });
    return { q: q, o: o.map(String), ok: o.indexOf(v) };
  }

  /* ----- الجداول ----- */
  function conflict(t, a, b) { var c = t.conf, i; if (!c) return false; for (i = 0; i < c.length; i++) if (c[i].indexOf(a) >= 0 && c[i].indexOf(b) >= 0) return true; return false; }
  function region(n) { return REG[n] || ''; }
  /* ثلاثة اختيارات خاطئة: ليست الجواب، وليست مما يُحتمل صوابه، وتميل إلى المنطقة نفسها حين يكون الجواب بلداً */
  function choose(t, pool, right, excl) {
    var c = [], near = [], far = [], i, x, out;
    for (i = 0; i < pool.length; i++) { x = pool[i]; if (x !== right && (!excl || excl.indexOf(x) < 0) && !conflict(t, right, x)) c.push(x); }
    if (c.length < 3) { issues.push('اختيارات غير كافية: ' + t.k + ' ' + right); while (c.length < 3) c.push('—' + c.length); }
    if (!t.near) return sample(c, 3);
    for (i = 0; i < c.length; i++) (region(c[i]) === region(right) ? near : far).push(c[i]);
    out = sample(near, t.near === 2 ? 3 : 2);      /* near: 2 = الثلاثة من الفئة نفسها (مطربون من الجيل نفسه، ممثلون أو ممثلات) */
    return out.concat(sample(far, 3 - out.length)).concat(sample(near, 3)).filter(function (v, j, a) { return a.indexOf(v) === j; }).slice(0, 3);
  }
  function uniq(a) { var o = [], i; for (i = 0; i < a.length; i++) if (o.indexOf(a[i]) < 0) o.push(a[i]); return o; }
  /* جملة تامة تشرح جواب كل نوع من الجداول ({0} الطرف الأول، {1} الثاني)؛ XM لطرح يجمع عدة أطراف بجواب واحد */
  var XT = { city: '{0} مدينة في {1}.', cur: 'عملة {0} هي {1}.', lang: 'اللغة الرسمية في {0} هي {1}.', cnick: '«{0}» لقب مدينة {1}.', ant: 'عكس «{0}» هو «{1}».', syn: '«{0}» تعني «{1}».',
    snd: 'صوت {0} يُسمى {1}.', baby: 'صغير {0} يُسمى {1}.', fem: 'أنثى {0} تُسمى {1}.', job: 'من {0} نسميه {1}.', meas: 'أداة قياس {0} هي {1}.', sym: 'الرمز الكيميائي لعنصر {0} هو {1}.',
    unit: 'وحدة قياس {0} هي {1}.', inv: '{0}: يُنسب إلى {1}.', rom: 'الرقم الروماني {0} يساوي {1}.', prov: 'المثل كاملاً: «{0} {1}».', sng: 'أغنية «{0}» بصوت {1}.', nick: '«{0}» لقب {1}.',
    sact: 'شخصية {0} من أداء {1}.', sbook: '«{0}» من تأليف {1}.' };
  var XM = { sng: 'الأغاني الثلاث بصوت {1}.', sact: 'الشخصيتان من أداء {1}.', sbook: 'الكتابان من تأليف {1}.' };
  function xt(k, r) { return XT[k] ? XT[k].replace('{0}', r[0]).replace('{1}', r[1]) : ''; }
  function addTable(t) {
    var rows = [], i, type = t.type || 'pair', A = [], B = [], cB = {}, cA = {}, sib = {}, tag;
    if (t.reg) for (tag in t.reg) if (t.reg.hasOwnProperty(tag)) for (i = 0; i < t.reg[tag].length; i++) REG[t.reg[tag][i]] = tag;      /* فئات الأسماء: الاختيارات الخاطئة من الفئة نفسها غالباً */
    for (i = 0; i < t.rows.length; i++) rows.push(t.rows[i].split('|'));
    function base(r, dir, text, lv) { return { id: hid(t.k + dir + r[0]), lv: lv, g: t.g || 'gen', k: t.k, f: t.k + '|' + r[0], st: 'gen', c: t.c, text: text }; }
    rows.forEach(function (r) {
      var it, ex;
      if (type === 'q4' && LI >= 0) {      /* بلغة أخرى: السؤال واختياراته من جدول اللغة (صفوف «kid:» في lang-q.js)، والمعرّف هو نفسه؛ ما لا ترجمة له لا يدخل */
        ex = tr('kid:' + r[0]).split('|');
        if (ex.length !== 5) { issues.push('no translation: ' + r[0]); return; }
        it = base(r, '|', ex[0], +r[5] - 1); it.c = tr(t.c); it.mk = (function (e) { return function () { return mc(e[0], e[1], [e[2], e[3], e[4]]); }; })(ex); add(it); return;
      }
      if (type === 'q4') { it = base(r, '|', r[0], +r[5] - 1); it.mk = function () { return mc(r[0], r[1], [r[2], r[3], r[4]]); }; add(it); return; }
      if (type === 'qa') { B.push(r[1]); return; }
      A.push(r[0]); B.push(r[1]); cA[r[0]] = (cA[r[0]] || 0) + 1; cB[r[1]] = (cB[r[1]] || 0) + 1;
      (sib[r[1]] = sib[r[1]] || []).push(r);
      void ex;
    });
    if (type === 'q4') return;
    B = t.pool || uniq(B); A = uniq(A);
    rows.forEach(function (r) {
      var it, ex = r[3] ? r[3].split(',') : null, lv = +r[2] - 1, q;
      if (type === 'qa') { it = base(r, '|', r[0], lv); it.mk = function () { return mc(r[0], r[1], choose(t, B, r[1], ex)); }; add(it); return; }
      if (cA[r[0]] > 1) issues.push('صف مكرر: ' + t.k + ' ' + r[0]);
      if (t.f) {
        q = t.f.replace('{0}', r[0]); it = base(r, '>', q, lv);
        /* طرح ثانٍ للحقيقة نفسها (t.multi): عدة أطراف لها الجواب نفسه في سؤال واحد، مثل ثلاث أغانٍ بصوت واحد. يبدأ بطرف هذا السؤال، والبقية عشوائية */
        it.mk = function () {
          var m = t.multi, others, pick, exAll, j;
          if (m && Math.random() < m.p) {
            others = sib[r[1]].filter(function (x) { return x[0] !== r[0]; });
            if (others.length >= m.n - 1) {
              pick = sample(others, m.n - 1); exAll = ex ? ex.slice() : [];
              for (j = 0; j < pick.length; j++) if (pick[j][3]) exAll = exAll.concat(pick[j][3].split(','));
              j = mc(m.f.replace('{0}', [r].concat(pick).map(function (x) { return m.wrap ? '«' + x[0] + '»' : x[0]; }).join(m.sep)), r[1], choose(t, B, r[1], exAll.length ? exAll : null));
              j.x = (XM[t.k] || '').replace('{1}', r[1]);
              return j;
            }
          }
          return mc(q, r[1], choose(t, B, r[1], ex));
        };
        it.x = function () { return xt(t.k, r); };
        add(it);
      }
      /* الاتجاه المعاكس فقط حين يكون الطرف الثاني فريداً، وإلا صار للسؤال أكثر من جواب */
      if (t.r && cB[r[1]] === 1) { (function () { var q2 = t.r.replace('{1}', r[1]); var it2 = base(r, '<', q2, lv); it2.mk = function () { return mc(q2, r[0], choose(t, A, r[0], null)); }; it2.x = function () { return xt(t.k, r); }; add(it2); })(); }
    });
  }
  function addCountries() {
    var rows = [], caps = [], names = [], i, tc = { k: 'cap', near: 1 }, capOf = {};
    /* بلغة أخرى: اسم البلد وعاصمته من GEOX (geo-i18n.js)، والاختيار والمناطق تبقى بالأسماء العربية ثم تُترجم */
    function CN(ar) { return LI < 0 ? ar : ctryX(ar); }
    function CP(arCap) { return LI < 0 ? arCap : capX(capOf[arCap]); }
    function plain(x) { return x.toLowerCase().replace(/[^a-z]/g, ''); }
    /* لا سؤال عاصمة بهذه اللغة: لا اسم معتمداً لها فيها، أو اسمها يحوي اسم البلد (Mexico City، Kongo-Kinshasa) */
    function noCap(r) { var a, b; if (LI < 0) return false; if (!capX(r[0])) return true; a = plain(ctryX(r[0])); b = plain(capX(r[0])); return a.length > 2 && b.length > 2 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0); }
    for (i = 0; i < COUNTRIES.length; i++) rows.push(COUNTRIES[i].split('|'));
    rows.forEach(function (r) { var star = /\*$/.test(r[3]); r[4] = star; r[3] = r[3].replace('*', ''); REG[r[0]] = r[3]; names.push(r[0]); if (r[1] && noCap(r)) r[1] = ''; if (r[1]) { caps.push(r[1]); REG[r[1]] = r[3]; capOf[r[1]] = r[0]; } });
    for (i = 0; i < ARAB.length; i++) { REG[ARAB[i]] = 'arab'; }
    rows.forEach(function (r) { if (r[1] && REG[r[0]] === 'arab') REG[r[1]] = 'arab'; });
    rows.forEach(function (r) {
      var lv = +r[2] - 1, q, q2, q3, others, cn = CN(r[0]), cp = r[1] ? CP(r[1]) : '';
      function xcap() { var s = TF('عاصمة {0} هي {1}', cn, cp); return /\.$/.test(s) ? s : s + '.'; }      /* اسم ينتهي بنقطة (Washington, D.C.) لا تُضاف بعده نقطة ثانية */
      if (r[1]) {
        q = TF('ما عاصمة {0}؟', cn); q2 = TF('{0} عاصمة أي بلد؟', cp);
        add({ id: hid('cap>' + r[0]), lv: lv, g: 'geo', k: 'cap', f: 'cap|' + r[0], st: 'gen', c: tr('عواصم'), text: q, mk: function () { return mc(q, cp, choose(tc, caps, r[1], null).map(CP)); }, x: xcap });
        add({ id: hid('cap<' + r[0]), lv: lv, g: 'geo', k: 'capr', f: 'cap|' + r[0], st: 'gen', c: tr('عواصم'), text: q2, mk: function () { return mc(q2, cn, choose(tc, names, r[0], null).map(CN)); }, x: xcap });
      }
      if (!r[4]) {
        q3 = TF('في أي قارة تقع {0}؟', cn); others = CONTS.filter(function (c) { return c !== r[3]; });
        add({ id: hid('cont>' + r[0]), lv: Math.max(0, lv - 1), g: 'geo', k: 'cont', f: 'cont|' + r[0], st: 'gen', c: tr('جغرافيا'), text: q3, mk: function () { return mc(q3, tr(r[3]), sample(others, 3).map(tr)); }, x: function () { return TF('{0} في قارة {1}', cn, tr(r[3])) + '.'; } });
      }
    });
  }
  /* ----- الأعلام: «علم أي بلد هذا؟» مع رسم العلم (data-flags.js). الاختيارات من البلدان التي لها رسم، وأغلبها من منطقة البلد نفسه.
     FLAGCONF: علمان يكادان يتطابقان (رومانيا وتشاد، هولندا ولوكسمبورغ) لا يجتمعان في اختيارات سؤال واحد ----- */
  var FLAGCONF = [['رومانيا', 'تشاد'], ['هولندا', 'لوكسمبورغ']];
  function flagFig(ar) {
    return fig('<rect x="290" y="16" width="380" height="288" rx="8" fill="' + INK + '"/><svg x="296" y="22" width="368" height="276" viewBox="0 0 640 480">' + FLAGS[ar] + '</svg>');
  }
  function addFlags() {
    var rows = [], names = [], i, t = { k: 'flag', near: 1, conf: FLAGCONF }, q = tr('علم أي بلد هذا؟');
    function CN(ar) { return LI < 0 ? ar : ctryX(ar); }
    if (typeof FLAGS === 'undefined') return;
    for (i = 0; i < COUNTRIES.length; i++) rows.push(COUNTRIES[i].split('|'));
    rows.forEach(function (r) { if (FLAGS[r[0]]) names.push(r[0]); });
    rows.forEach(function (r) {
      var cn = CN(r[0]);
      if (!FLAGS[r[0]]) return;
      add({ id: hid('flag|' + r[0]), lv: +r[2] - 1, g: 'flag', k: 'flag', f: 'flag|' + r[0], st: 'gen', c: tr('أعلام'),      /* مجموعة مستقلة عن الجغرافيا: للأعلام حصتها في كل مباراة ولا تُحسب من حصة العواصم والقارات */
        mk: function () { var m = mc(q, cn, choose(t, names, r[0], null).map(CN)); m.vis = flagFig(r[0]); return m; }, x: function () { return TF('هذا علم {0}', cn) + '.'; } });
    });
  }
  function addBank() {
    ['e', 'm', 'h'].forEach(function (key, lv) {
      BANK[key].forEach(function (a) {
        add({ id: hid('b|' + a[1]), lv: lv, g: BG[a[0]] || 'gen', k: 'bank', f: 'b|' + a[1], st: 'gen', c: a[0], text: a[1], mk: function () { return mc(a[1], a[2], [a[3], a[4], a[5]]); } });
      });
    });
  }
  function addCats() {
    var keys = [], k;
    for (k in CATS) if (CATS.hasOwnProperty(k)) keys.push(k);
    keys.forEach(function (k) {
      var C = CATS[k], intr = [], qn, qy, lv = C.d - 1, src = {};
      if (!C.n || C.noA) return;
      C.rel.forEach(function (r) { CATS[r].m.forEach(function (x) { if (C.m.indexOf(x) < 0 && intr.indexOf(x) < 0) { intr.push(x); src[x] = CATS[r].n || ''; } }); });
      qn = 'أي من هذه ليس من ' + C.n + '؟'; qy = 'أي من هذه من ' + C.n + '؟';
      /* الدخيل: حتى عشرة لكل صنف، موزعين على الأصناف القريبة */
      intr.filter(function (x, i) { return i % Math.max(1, Math.floor(intr.length / 10)) === 0; }).slice(0, 10).forEach(function (x) {
        add({ id: hid('odd|' + k + '|' + x), lv: lv, g: 'cat', k: 'odd', f: 'cat|' + k + '|' + x, st: 'gen', c: 'تصنيف', mk: function () { return mc(qn, x, sample(C.m, 3)); },
          x: function () { return src[x] ? x + ' من ' + src[x] + '، والثلاثة الأخرى من ' + C.n + '.' : x + ' ليس من ' + C.n + '، والثلاثة الأخرى منها.'; } });
      });
      C.m.forEach(function (m) {
        add({ id: hid('is|' + k + '|' + m), lv: lv, g: 'cat', k: 'isa', f: 'cat|' + k + '|' + m, st: 'gen', c: 'تصنيف', mk: function () { return mc(qy, m, sample(intr, 3)); }, x: function () { return m + ' من ' + C.n + '، والثلاثة الأخرى ليست منها.'; } });
      });
    });
    ARAB.forEach(function (a, i) {
      var q = 'أي من هذه الدول عضو في جامعة الدول العربية؟';
      add({ id: hid('arab+' + a), lv: i < 17 ? 0 : 1, g: 'geo', k: 'arab', f: 'arab|' + a, st: 'gen', c: 'بلدان', mk: function () { return mc(q, a, sample(NONARAB, 3)); }, x: function () { return a + ' عضو في جامعة الدول العربية، والدول الثلاث الأخرى ليست أعضاء فيها.'; } });
    });
    NONARAB.forEach(function (a, i) {
      var q = 'أي من هذه الدول ليست عضواً في جامعة الدول العربية؟';
      add({ id: hid('arab-' + a), lv: (a === 'تشاد' || a === 'إريتريا') ? 2 : 1, g: 'geo', k: 'arab', f: 'arab|' + a, st: 'gen', c: 'بلدان', mk: function () { return mc(q, a, sample(ARAB, 3)); }, x: function () { return a + ' ليست عضواً في جامعة الدول العربية، والدول الثلاث الأخرى أعضاء فيها.'; } });
      void i;
    });
  }

  /* ----- المولِّدات: أجوبتها محسوبة ----- */
  function G(kind, params, lv, g, c, text, mk) {
    add({ id: hid('g|' + kind + '|' + params), lv: lv, g: g, k: kind, f: 'g|' + kind + '|' + params, st: 'calc', c: tr(c), text: text, mk: mk,
      x: XG[kind] ? function () { return XG[kind](String(params).split(',')); } : null });
  }
  /* ----- شروح الأسئلة المحسوبة: تُحسب من معطيات السؤال وحدها، مستقلة عن حساب الجواب (الاختبار يقارن الاثنين) ----- */
  function E(s) { return ltr(s); }
  var XG = {
    add: function (p) { var a = +p[0], b = +p[1]; return E(a + ' + ' + b + ' = ' + (a + b)) + '.'; },
    k1a: function (p) { var a = +p[0], b = +p[1]; return E(a + ' + ' + b + ' = ' + (a + b)) + '.'; },
    k1s: function (p) { var a = +p[0], b = +p[1]; return E(a + ' − ' + b + ' = ' + (a - b)) + '.'; },
    k1n: function (p) { var n = +p[0]; return TF('نعدّ: {0}. بعد {1} يأتي {2}', E(n + SEP + (n + 1)), n, n + 1) + '.'; },
    k1p: function (p) { var n = +p[0]; return TF('نعدّ: {0}. قبل {1} يأتي {2}', E((n - 1) + SEP + n), n, n - 1) + '.'; },
    k1b: function (p) { var a = p.map(Number).sort(function (x, y) { return x - y; }); return TF('بالترتيب من الأصغر إلى الأكبر: {0}. الأكبر {1}', E(a.join(SEP)), a[3]) + '.'; },
    k1m: function (p) { var a = p.map(Number).sort(function (x, y) { return x - y; }); return TF('بالترتيب من الأصغر إلى الأكبر: {0}. الأصغر {1}', E(a.join(SEP)), a[0]) + '.'; },
    k1c: function (p) { var s0 = +p[0]; return TF('العدّ كاملاً: {0}', E(s0 + SEP + (s0 + 1) + SEP + (s0 + 2) + SEP + (s0 + 3))) + '.'; },
    sub: function (p) { var a = +p[0], b = +p[1]; return E(a + ' − ' + b + ' = ' + (a - b)) + '.'; },
    mul: function (p) { var a = +p[0], b = +p[1]; return E(a + ' × ' + b + ' = ' + (a * b)) + '.'; },
    div: function (p) { var a = +p[0], b = +p[1]; return TF('{0} لأن {1}', E((a * b) + ' ÷ ' + a + ' = ' + b), E(a + ' × ' + b + ' = ' + (a * b))) + '.'; },
    half: function (p) { var n = +p[0]; return TF('نصف العدد: {0}', E(n + ' ÷ 2 = ' + (n / 2))) + '.'; },
    dbl: function (p) { var n = +p[0]; return TF('ضعف العدد: {0}', E(n + ' × 2 = ' + (n * 2))) + '.'; },
    mul2: function (p) { var a = +p[0], b = +p[1], t = Math.floor(a / 10) * 10, o = a % 10; return TF('نضرب العشرات ثم الآحاد ونجمع: {0} و{1}، والمجموع {2}', E(t + ' × ' + b + ' = ' + (t * b)), E(o + ' × ' + b + ' = ' + (o * b)), t * b + o * b) + '.'; },
    asb: function (p) { var a = +p[0], b = +p[1], c = +p[2]; return TF('{0} ثم {1}', E(a + ' + ' + b + ' = ' + (a + b)), E((a + b) + ' − ' + c + ' = ' + (a + b - c))) + '.'; },
    pct: function (p) {
      var k = +p[0], n = +p[1], d = { 10: ['عُشر العدد', 10], 20: ['خُمس العدد', 5], 25: ['ربع العدد', 4], 50: ['نصف العدد', 2] }[k];
      if (d) return TF('{0} تعني {1}: {2}', E(PCT(k)), tr(d[0]), E(n + ' ÷ ' + d[1] + ' = ' + (n / d[1]))) + '.';
      return TF('{0} تعني ثلاثة أرباع العدد: {1} ثم {2}', E(PCT(75)), E(n + ' ÷ 4 = ' + (n / 4)), E((n / 4) + ' × 3 = ' + (n / 4 * 3))) + '.';
    },
    sq: function (p) { var n = +p[0]; return TF('مربع العدد هو العدد مضروباً في نفسه: {0}', E(n + ' × ' + n + ' = ' + (n * n))) + '.'; },
    rt: function (p) { var n = +p[0]; return TF('الجذر {0} لأن {1}', n, E(n + ' × ' + n + ' = ' + (n * n))) + '.'; },
    min: function (p) { var h = +p[0], m = +p[1]; return TF('في الساعة 60 دقيقة: {0} ثم {1}', E(h + ' × 60 = ' + (h * 60)), E((h * 60) + ' + ' + m + ' = ' + (h * 60 + m))) + '.'; },
    sec: function (p) { var m = +p[0]; return TF('في الدقيقة 60 ثانية: {0}', E(m + ' × 60 = ' + (m * 60))) + '.'; },
    chg: function (p) { var n = +p[0], b = +p[1], cost = n * b, paid = cost <= 100 ? 100 : cost <= 200 ? 200 : 500; return TF('ثمن الأقلام {0}، والباقي {1}', E(n + ' × ' + b + ' = ' + cost), E(paid + ' − ' + cost + ' = ' + (paid - cost))) + '.'; },
    dvc: function (p) { var N = +p[0], k = +p[1], f = Math.floor(N / k); return TF('هي مضاعفات {0} من {1} إلى {2}، وعددها {3}', k, k, f * k, f) + '.'; },
    clk: function (p) { var h = +p[0], g = Math.min(h, 12 - h); return TF('عقرب الدقائق عند 12، وبين كل رقمين متجاورين على الساعة 30 درجة: {0}', E(g + ' × 30 = ' + (g * 30))) + '.'; },
    ord: function (p) { var a = +p[0], b = +p[1], c = +p[2]; return TF('الضرب قبل الجمع: {0} ثم {1}', E(b + ' × ' + c + ' = ' + (b * c)), E(a + ' + ' + (b * c) + ' = ' + (a + b * c))) + '.'; },
    ord2: function (p) { var a = +p[0], b = +p[1], c = +p[2], d = +p[3]; return TF('الضرب قبل الطرح: {0} و{1} ثم {2}', E(a + ' × ' + b + ' = ' + (a * b)), E(c + ' × ' + d + ' = ' + (c * d)), E((a * b) + ' − ' + (c * d) + ' = ' + (a * b - c * d))) + '.'; },
    mm: function (p) { var a = +p[0], b = +p[1], c = +p[2], d = +p[3]; return TF('{0} و{1} ثم {2}', E(a + ' × ' + b + ' = ' + (a * b)), E(c + ' × ' + d + ' = ' + (c * d)), E((a * b) + ' + ' + (c * d) + ' = ' + (a * b + c * d))) + '.'; },
    rem: function (p) { var N = +p[0], k = +p[1], q = Math.floor(N / k); return TF('أكبر مضاعف للعدد {0} لا يتجاوز {1} هو {2}، والباقي {3}', k, N, E(k + ' × ' + q + ' = ' + (k * q)), E(N + ' − ' + (k * q) + ' = ' + (N - k * q))) + '.'; },
    age: function (p) { var k = +p[0], s = +p[1]; return TF('عمر الابن جزء واحد وعمر الأب {0} أجزاء، فالمجموع {1} أجزاء: {2}', k, k + 1, E((s * (k + 1)) + ' ÷ ' + (k + 1) + ' = ' + s)) + '.'; },
    spd: function (p) { var sp = +p[0], m = +p[1]; return TF('المسافة = السرعة × الزمن بالساعات: {0}', E(sp + ' × ' + m + ' ÷ 60 = ' + (sp * m / 60))) + '.'; },
    dig: function (p) {
      var d = +p[0], N = +p[1], o = 0, t = 0, h = 0, i;
      for (i = 1; i <= N; i++) { if (i % 10 === d) o++; if (i >= 10 && Math.floor(i / 10) % 10 === d) t++; if (i >= 100 && Math.floor(i / 100) === d) h++; }
      return (h ? TF('نعدّه في كل خانة: الآحاد {0}، العشرات {1}، المئات {2}. المجموع {3}', o, t, h, o + t + h) : TF('نعدّه في كل خانة: الآحاد {0}، العشرات {1}. المجموع {2}', o, t, o + t)) + '.';
    },
    sqa: function (p) { var a = +p[0], d = +p[1]; return TF('كل عدد يزيد {0} عن سابقه: {1}', d, E((a + 3 * d) + ' + ' + d + ' = ' + (a + 4 * d))) + '.'; },
    sqd: function (p) { var a = +p[0], d = +p[1]; return TF('كل عدد ينقص {0} عن سابقه: {1}', d, E((a - 3 * d) + ' − ' + d + ' = ' + (a - 4 * d))) + '.'; },
    sqg: function (p) { var a = +p[0], r = +p[1], l = a * r * r * r; return TF('كل عدد يساوي سابقه مضروباً في {0}: {1}', r, E(l + ' × ' + r + ' = ' + (l * r))) + '.'; },
    sqq: function (p) { var k = +p[0]; return TF('الحدود مربعات الأعداد 1 و2 و3 و4 و5 مضافاً إليها {0}، والتالي: {1}', k, E('6 × 6 + ' + k + ' = ' + (36 + k))) + '.'; },
    sqt: function (p) { var a = +p[0]; return TF('الزيادة تكبر واحداً كل مرة: +1، +2، +3، +4، ثم +5: {0}', E((a + 10) + ' + 5 = ' + (a + 15))) + '.'; },
    sqm: function (p) { var a = +p[0], t = a, i; for (i = 0; i < 4; i++) t = t * 2 + 1; return TF('كل عدد يساوي ضعف سابقه زائد 1: {0}', E(t + ' × 2 + 1 = ' + (t * 2 + 1))) + '.'; },
    sqf: function (p) { var a = +p[0], d = +p[1]; return TF('كل عدد يساوي مجموع العددين قبله: {0}', E((a + 2 * d) + ' + ' + (2 * a + 3 * d) + ' = ' + (3 * a + 5 * d))) + '.'; },
    wscr: function (p) { return 'الحروف المبعثرة هي حروف كلمة «' + p[0] + '».'; },
    mna: function (p) { var s0 = +p[0], i = +p[1]; return TF('بعد {0} يأتي {1}', mIn(s0, i), mIn(s0, (i + 1) % 12)) + '.'; },
    mnb: function (p) { var s0 = +p[0], i = +p[1]; return TF('قبل {0} يأتي {1}', mIn(s0, i), mIn(s0, (i + 11) % 12)) + '.'; },
    mnd: function (p) { var i = +p[1]; return TF('شهر {0} فيه {1} يوماً.', mLab(+p[0], i), MONTHS[i][2]); },
    mnx: function (p) { var i = +p[1], s = +p[0]; return MONTHS[i][s] + ' و' + MONTHS[i][1 - s] + ' اسمان للشهر نفسه، وهو الشهر ' + (i + 1) + ' من السنة.'; },
    dya: function (p) { var i = +p[0]; return tr('بعد ' + DAYS[i] + ' يأتي ' + DAYS[(i + 1) % 7]) + '.'; },      /* جملة كاملة لكل يوم: أداة التعريف تختلف بين اللغات */
    dyb: function (p) { var i = +p[0]; return tr('قبل ' + DAYS[i] + ' يأتي ' + DAYS[(i + 6) % 7]) + '.'; },
    dy2: function (p) { var i = +p[0]; return TF('غداً {0}، وبعد غد {1}', dayIn((i + 1) % 7), dayIn((i + 2) % 7)) + '.'; },
    dyn: function (p) { var i = +p[0], n = +p[1], w = Math.floor(n / 7), r = n % 7; return TF('كل 7 أيام يعود اليوم نفسه. {0}، فنتقدم بمقدار الباقي {1} بعد {2}: {3}', E(n + ' = ' + w + ' × 7 + ' + r), r, dayIn(i), dayIn((i + r) % 7)) + '.'; }
  };
  /* اسم الشهر اختياراً أو أول الجملة (March، Mars)، واسمه وسط الجملة (mars). بغير العربية تسمية واحدة للأشهر */
  function mLab(sys, i) { return LI < 0 ? MONTHS[i][sys] : tr(MONTHS[i][0]); }
  function mIn(sys, i) { return LI < 0 ? MONTHS[i][sys] : tr('شهر ' + MONTHS[i][0]); }
  function expr(e) { return TF('كم يساوي {0}؟', ltr(e)); }
  function addMath() {
    var a, b, c, d, n, q, v;
    for (a = 11; a <= 58; a++) for (b = 6; b <= 37; b++) if ((a * 7 + b * 13) % 17 === 0 && a + b <= 99) (function (a, b) { var q = expr(a + ' + ' + b); G('add', a + ',' + b, 0, 'math', 'حساب سريع', q, function () { return numQ(q, a + b, pick([1, 2, 10]), 1); }); })(a, b);
    for (a = 31; a <= 99; a++) for (b = 12; b <= 49; b++) if ((a * 5 + b * 11) % 19 === 0 && a - b >= 7) (function (a, b) { var q = expr(a + ' − ' + b); G('sub', a + ',' + b, 0, 'math', 'حساب سريع', q, function () { return numQ(q, a - b, pick([1, 2, 10]), 1); }); })(a, b);
    for (a = 3; a <= 9; a++) for (b = a; b <= 12; b++) if (b !== 10 && !(a === 7 && b === 9)) (function (a, b) {
      var q = expr(a + ' × ' + b), q2 = expr((a * b) + ' ÷ ' + a);
      G('mul', a + ',' + b, 0, 'math', 'حساب سريع', q, function () { return numQ(q, a * b, pick([1, 2, a]), 1); });
      if (a !== b) G('div', a + ',' + b, 0, 'math', 'حساب سريع', q2, function () { return numQ(q2, b, 1, 1); });
    })(a, b);
    for (n = 34; n <= 198; n += 6) (function (n) { var q = TF('ما نصف العدد {0}؟', n); G('half', n, 0, 'math', 'حساب سريع', q, function () { return numQ(q, n / 2, pick([1, 2, 5]), 1); }); })(n);
    for (n = 13; n <= 79; n += 3) (function (n) { var q = TF('ما ضعف العدد {0}؟', n); G('dbl', n, 0, 'math', 'حساب سريع', q, function () { return numQ(q, n * 2, pick([2, 4, 10]), 2); }); })(n);
    for (a = 13; a <= 49; a++) for (b = 3; b <= 9; b++) if ((a * 3 + b * 7) % 5 === 0 && a % 10 !== 0) (function (a, b) { var q = expr(a + ' × ' + b); G('mul2', a + ',' + b, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, a * b, pick([b, 10, 2]), 1); }); })(a, b);
    for (a = 25; a <= 95; a += 5) for (b = 17; b <= 49; b += 8) for (c = 9; c <= 33; c += 12) if ((a + b + c) % 3 === 0) (function (a, b, c) { var q = expr(a + ' + ' + b + ' − ' + c); G('asb', a + ',' + b + ',' + c, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, a + b - c, pick([1, 2, 10]), 1); }); })(a, b, c);
    [10, 20, 25, 50, 75].forEach(function (p) { [40, 60, 80, 120, 160, 200, 240, 360, 480].forEach(function (n) { var q = TF('كم يساوي {0} من {1}؟', ltr(PCT(p)), n), v = p * n / 100; G('pct', p + ',' + n, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, v, v % 10 === 0 ? 10 : 5, 1); }); }); });
    for (n = 11; n <= 25; n++) (function (n) { var q = TF('ما مربع العدد {0}؟', n); G('sq', n, 1, 'math', 'حساب ذهني', q, function () { return trapQ(q, n * n, n * 2); }); })(n);
    for (n = 5; n <= 20; n++) if (n !== 12) (function (n) { var q = TF('كم يساوي الجذر التربيعي للعدد {0}؟', n * n); G('rt', n, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, n, 1, 2); }); })(n);
    for (a = 2; a <= 5; a++) [10, 15, 20, 25, 40, 45].forEach(function (m) { var h = a, q = TF('كم دقيقة في {0} و{1}؟', TN('hrs', h), TN('mins', m)); G('min', h + ',' + m, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, h * 60 + m, pick([5, 10, 60]), 10); }); });
    for (a = 3; a <= 10; a++) (function (m) { var q = TF('كم ثانية في {0} دقائق؟', m); G('sec', m, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, m * 60, 60, 60); }); })(a);
    for (a = 3; a <= 9; a++) [15, 25, 35, 45].forEach(function (b) { var n = a, cost = n * b, paid = cost <= 100 ? 100 : cost <= 200 ? 200 : 500, q = TF('اشترى سامي {0} أقلام بسعر {1} ليرة للقلم ودفع {2} ليرة. كم ليرة يُعاد إليه؟', n, b, paid); if (paid - cost > 0) G('chg', n + ',' + b, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, paid - cost, pick([5, 10]), 5); }); });
    [30, 40, 50, 60, 100].forEach(function (N) { [3, 4, 6, 7, 8, 9].forEach(function (k) { var q = TF('كم عدداً من 1 إلى {0} يقبل القسمة على {1}؟', N, k); G('dvc', N + ',' + k, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, Math.floor(N / k), 1, 1); }); }); });
    for (a = 1; a <= 11; a++) (function (h) { var q = tr('كم درجة الزاوية الصغرى بين عقربي الساعة عند الساعة ' + h + ' تماماً؟'), v = Math.min(30 * h, 360 - 30 * h); G('clk', h, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, v, 30, 30); }); })(a);
    /* صعب: ترتيب العمليات وحساب بخطوتين */
    for (a = 2; a <= 9; a++) for (b = 2; b <= 6; b++) for (c = 2; c <= 6; c++) if ((a + b * 3 + c * 5) % 4 === 0 && b !== c) (function (a, b, c) { var q = TF('ما ناتج {0} ؟', ltr(a + ' + ' + b + ' × ' + c)); G('ord', a + ',' + b + ',' + c, 2, 'math', 'تركيز', q, function () { return trapQ(q, a + b * c, (a + b) * c); }); })(a, b, c);
    for (a = 3; a <= 9; a += 2) for (b = 4; b <= 8; b += 2) for (c = 2; c <= 5; c++) for (d = 3; d <= 5; d += 2) if (a * b - c * d > 3 && (a + b + c + d) % 2 === 0) (function (a, b, c, d) { var q = TF('ما ناتج {0} ؟', ltr(a + ' × ' + b + ' − ' + c + ' × ' + d)); G('ord2', [a, b, c, d].join(','), 2, 'math', 'تركيز', q, function () { return trapQ(q, a * b - c * d, (a * b - c) * d); }); })(a, b, c, d);
    for (a = 6; a <= 9; a++) for (b = 6; b <= 9; b++) for (c = 3; c <= 5; c++) for (d = 7; d <= 9; d += 2) if ((a * 3 + b + c + d) % 5 === 0) (function (a, b, c, d) { var q = expr(a + ' × ' + b + ' + ' + c + ' × ' + d); G('mm', [a, b, c, d].join(','), 2, 'math', 'حساب ذهني', q, function () { return numQ(q, a * b + c * d, pick([1, 2, 10]), 1); }); })(a, b, c, d);
    for (n = 47; n <= 99; n += 4) [6, 7, 8, 9].forEach(function (k) { var N = n; if (N % k) { var q = TF('ما باقي قسمة {0} على {1}؟', N, k); G('rem', N + ',' + k, 2, 'math', 'حساب ذهني', q, function () { return numQ(q, N % k, 1, 0); }); } });
    [3, 4, 5].forEach(function (k) { for (var s = 6; s <= 12; s++) (function (k, s) { var q = TF('عمر الأب {0} أضعاف عمر ابنه، ومجموع عمريهما {1} سنة. كم عمر الابن؟', k, s * (k + 1)); G('age', k + ',' + s, 2, 'logic', 'منطق', q, function () { return numQ(q, s, 1, 3); }); })(k, s); });
    [60, 80, 90, 120].forEach(function (sp) { [15, 20, 30, 45, 90].forEach(function (m) { var v = sp * m / 60, q = TF('سيارة تسير بسرعة ثابتة {0} كيلومتراً في الساعة. كم كيلومتراً تقطع في {1} دقيقة؟', sp, m); if (v === Math.floor(v)) G('spd', sp + ',' + m, 2, 'logic', 'منطق', q, function () { return numQ(q, v, v >= 60 ? 10 : 5, 5); }); }); });
    for (d = 1; d <= 9; d++) [50, 80, 100].forEach(function (N) { var dd = d, cnt = 0, i, s, j; for (i = 1; i <= N; i++) { s = String(i); for (j = 0; j < s.length; j++) if (s.charAt(j) === String(dd)) cnt++; } var q = TF('كم مرة نكتب الرقم {0} عند كتابة الأعداد من 1 إلى {1}؟', dd, N); G('dig', dd + ',' + N, 2, 'logic', 'تركيز', q, function () { return numQ(q, cnt, 1, 1); }); });
    /* للصغار (5 إلى 7 سنوات): جمع وطرح حتى 10، العدد التالي والسابق، الأكبر والأصغر، العدد الناقص من العدّ */
    for (a = 1; a <= 9; a++) for (b = 1; a + b <= 10; b++) (function (a, b) { var q = expr(a + ' + ' + b); G('k1a', a + ',' + b, 0, 'math', 'حساب', q, function () { return numQ(q, a + b, 1, 1); }); })(a, b);
    for (a = 2; a <= 10; a++) for (b = 1; b < a; b++) (function (a, b) { var q = expr(a + ' − ' + b); G('k1s', a + ',' + b, 0, 'math', 'حساب', q, function () { return numQ(q, a - b, 1, 0); }); })(a, b);
    for (n = 1; n <= 19; n++) (function (n) { var q = TF('أي عدد يأتي بعد العدد {0} مباشرة؟', n); G('k1n', n, 0, 'math', 'أعداد', q, function () { return numQ(q, n + 1, 1, 1); }); })(n);
    for (n = 2; n <= 20; n++) (function (n) { var q = TF('أي عدد يأتي قبل العدد {0} مباشرة؟', n); G('k1p', n, 0, 'math', 'أعداد', q, function () { return numQ(q, n - 1, 1, 0); }); })(n);
    for (n = 0; n < 40; n++) (function (i) {
      var set = [1 + (i * 7) % 20, 1 + (i * 7 + 3 + i % 4) % 20, 1 + (i * 7 + 9 + i % 3) % 20, 1 + (i * 7 + 14 + i % 2) % 20], big = i % 2 === 0, v, v2, j, ok = true;
      for (j = 0; j < 4; j++) if (set.indexOf(set[j]) !== j) ok = false;
      if (!ok) return;
      v = big ? Math.max.apply(null, set) : Math.min.apply(null, set);
      v2 = TF(big ? 'أي عدد هو الأكبر؟  {0}' : 'أي عدد هو الأصغر؟  {0}', ltr(set.join(SEP)));      /* الأعداد في نص السؤال، فلا سؤالان بنص واحد */
      G(big ? 'k1b' : 'k1m', set.join(','), 0, 'math', 'أعداد', v2, (function (text) { return function () { var o = shuffle(set.slice()).map(String); return { q: text, o: o, ok: o.indexOf(String(v)) }; }; })(v2));
    })(n);
    for (n = 1; n <= 16; n++) (function (s0) { var q = TF('ما العدد الناقص في هذا العدّ؟  {0}', ltr(s0 + SEP + (s0 + 1) + SEP + '…' + SEP + (s0 + 3))); G('k1c', s0, 0, 'math', 'أعداد', q, function () { var o = [s0 - 1, s0 + 2, s0 + 4, s0 + 5].map(String); return { q: q, o: o, ok: 1 }; }); })(n);      /* الاختيارات ليست من الأعداد الظاهرة في السؤال */
    void q; void v;
  }
  function seqQ(kind, key, lv, terms, next, step) {
    var q = TF('ما العدد التالي؟  {0}', terms.join(SEP) + SEP + '…');
    G(kind, key, lv, lv === 2 ? 'logic' : 'math', 'متتاليات', q, function () { return numQ(q, next, step, 1); });
  }
  function addSeq() {
    var a, d, k, t, i;
    for (a = 1; a <= 9; a++) for (d = 2; d <= 5; d++) seqQ('sqa', a + ',' + d, 0, [a, a + d, a + 2 * d, a + 3 * d], a + 4 * d, 1);
    for (a = 1; a <= 9; a += 2) for (d = 6; d <= 12; d++) seqQ('sqa', a + ',' + d, 1, [a, a + d, a + 2 * d, a + 3 * d], a + 4 * d, pick([1, 2]));
    for (a = 100; a >= 64; a -= 9) for (d = 3; d <= 9; d += 2) seqQ('sqd', a + ',' + d, 1, [a, a - d, a - 2 * d, a - 3 * d], a - 4 * d, 1);
    for (a = 1; a <= 7; a++) { seqQ('sqg', a + ',2', 1, [a, 2 * a, 4 * a, 8 * a], 16 * a, a * 2); if (a <= 4) seqQ('sqg', a + ',3', 1, [a, 3 * a, 9 * a, 27 * a], 81 * a, a * 3); }
    for (k = 1; k <= 9; k++) seqQ('sqq', k, 2, [1 + k, 4 + k, 9 + k, 16 + k, 25 + k], 36 + k, 1);
    for (a = 2; a <= 9; a++) seqQ('sqt', a, 2, [a, a + 1, a + 3, a + 6, a + 10], a + 15, 1);
    for (a = 2; a <= 6; a++) { t = [a]; for (i = 0; i < 4; i++) t.push(t[i] * 2 + 1); seqQ('sqm', a, 2, t, t[4] * 2 + 1, 2); }
    for (a = 1; a <= 5; a++) for (d = a + 1; d <= 6; d++) if (!(a === 1 && d === 2)) seqQ('sqf', a + ',' + d, 2, [a, d, a + d, a + 2 * d, 2 * a + 3 * d], 3 * a + 5 * d, 1);
  }
  function addWords() {
    var byLen = {};
    WORDS.forEach(function (w) { (byLen[w.length] = byLen[w.length] || []).push(w); });
    function key(w) { return w.split('').sort().join(''); }
    WORDS.forEach(function (w) {
      var L = w.length, same;      /* أسئلة «كم حرفاً» و«ما الحرف الثالث» وترتيب الحروف حُذفت بطلب المالك؛ بقي ترتيب الحروف المبعثرة */
      if (L < 5) return;
      same = (byLen[L] || []).filter(function (x) { return x !== w && key(x) !== key(w); });
      if (same.length >= 3) G('wscr', w, 2, 'word', 'تركيز', null, function () {
        var s, guard = 0;
        do { s = shuffle(w.split('')); } while (s.join('') === w && guard++ < 20);
        return mc('رتّب هذه الحروف لتحصل على كلمة:  ' + s.join(' - '), w, sample(same, 3));
      });
    });
  }
  function addCal() {
    (LI < 0 ? [0, 1] : [0]).forEach(function (sys) {      /* بالعربية تسميتان للأشهر (كانون الثاني، يناير)؛ بغيرها تسمية واحدة، ولا سؤال «الاسم الآخر» */
      var names = MONTHS.map(function (m, i) { return mLab(sys, i); });
      names.forEach(function (m, i) {
        var ms = mIn(sys, i), q = TF('أي شهر يأتي بعد {0}؟', ms), q2 = TF('أي شهر يأتي قبل {0}؟', ms), q3 = TF('كم يوماً في شهر {0}؟', ms), nx = names[(i + 1) % 12], pv = names[(i + 11) % 12], q4, other;
        G('mna', sys + ',' + i, 0, 'cal', 'تقويم', q, function () { return mc(q, nx, sample(names.filter(function (x) { return x !== nx && x !== m; }), 3)); });
        G('mnb', sys + ',' + i, 0, 'cal', 'تقويم', q2, function () { return mc(q2, pv, sample(names.filter(function (x) { return x !== pv && x !== m; }), 3)); });
        if (i !== 1) G('mnd', sys + ',' + i, 1, 'cal', 'تقويم', q3, function () { var o = ['28', '29', '30', '31']; return { q: q3, o: o, ok: o.indexOf(String(MONTHS[i][2])) }; });
        if (LI >= 0) return;
        other = MONTHS[i][1 - sys]; q4 = 'ما الاسم الآخر لشهر «' + m + '»؟';
        G('mnx', sys + ',' + i, sys ? 1 : 0, 'cal', 'تقويم', q4, function () { return mc(q4, other, sample(MONTHS.map(function (x) { return x[1 - sys]; }).filter(function (x) { return x !== other; }), 3)); });
      });
    });
    DAYS.forEach(function (dn, i) {
      var di = dayIn(i);      /* اسم اليوم وسط الجملة؛ والاختيارات بصيغة الاسم وحده */
      function ask(kind, lv, text, off) { var ans = tr(DAYS[((i + off) % 7 + 7) % 7]); G(kind, i + ',' + off, lv, lv === 2 ? 'logic' : 'cal', lv === 2 ? 'منطق' : 'تقويم', text, function () { return mc(text, ans, sample(DAYS.map(function (x) { return tr(x); }).filter(function (x) { return x !== ans; }), 3)); }); }
      ask('dya', 0, TF('أي يوم يأتي بعد {0}؟', di), 1);
      ask('dyb', 0, TF('أي يوم يأتي قبل {0}؟', di), -1);
      ask('dy2', 0, TF('اليوم هو {0}. أي يوم يكون بعد غد؟', di), 2);
      [8, 10, 12, 15, 20].forEach(function (n) { ask('dyn', 1, TF('اليوم هو {0}. أي يوم يكون بعد {1}؟', di, TN('dys', n)), n); });
      [30, 45, 60, 90, 100].forEach(function (n) { ask('dyn', 2, TF('اليوم هو {0}. أي يوم يكون بعد {1}؟', di, TN('dys', n)), n); });
      void dn;
    });
  }

  function init() {
    var i;
    if (POOL) return;
    POOL = []; ID = {}; seenText = {}; REG = {}; BYLV = [[], [], []];
    if (LI < 0) {
      addBank(); addCountries();
      for (i = 0; i < TABLES.length; i++) addTable(TABLES[i]);
      addCats(); addMath(); addSeq(); addWords(); addCal(); addFlags();
    } else {      /* بلغة أخرى: البلدان، ومعلومات الصغار، والأسئلة المحسوبة. أسئلة العربية وثقافتها (الجداول، التصنيف، الكلمات، الرصيد المكتوب) للعربية وحدها */
      addCountries();
      for (i = 0; i < TABLES.length; i++) if (TABLES[i].k === 'kid') addTable(TABLES[i]);
      addMath(); addSeq(); addCal(); addFlags();
    }
    for (i = 0; i < POOL.length; i++) if (!(POOL[i].lv === 0 && SKIP0[POOL[i].k])) BYLV[POOL[i].lv].push(POOL[i]);
  }

  /* ----- سجل ما عُرض ----- */
  function loadU() {
    var s, lv, a, j;
    if (U) return U;
    U = { ids: {}, facts: {}, wraps: [0, 0, 0] };
    s = load(SK + 'seen');
    if (s && s.l) {
      for (lv = 0; lv < 3; lv++) { a = (s.l[lv] || '').split(','); for (j = 0; j < a.length; j++) if (ID[a[j]]) { U.ids[a[j]] = 1; U.facts[ID[a[j]].f] = 1; } }
      if (s.w) U.wraps = s.w;
    }
    return U;
  }
  function saveU() {
    var l = ['', '', ''], id, a = [[], [], []];
    for (id in U.ids) if (U.ids.hasOwnProperty(id) && ID[id]) a[ID[id].lv].push(id);
    l[0] = a[0].join(','); l[1] = a[1].join(','); l[2] = a[2].join(',');
    save(SK + 'seen', { v: VERSION, l: l, w: U.wraps });
  }
  function freeCount(lv, only) { var n = 0, i; for (i = 0; i < BYLV[lv].length; i++) if (!U.ids[BYLV[lv][i].id] && passes(BYLV[lv][i], only)) n++; return n; }
  /* اختيار أسئلة مرحلة: تنوع بين المجموعات والمصادر، ولا حقيقة واحدة مرتين في المباراة، والأولوية لما لم تُعرض حقيقته من قبل */
  function draw(lv, n, facts, only, V, noWrap) {
    var out = [], guard = 0, by, f, i, it, names, tot, r, list, fresh, sc, min, s, wrapped = 0, kn = only === 'kn', best;
    function wrap() {          /* يبدأ رصيد المرحلة من جديد، ويُسجَّل ذلك ليظهر التنبيه */
      for (i = 0; i < BYLV[lv].length; i++) if (passes(BYLV[lv][i], only)) { delete U.ids[BYLV[lv][i].id]; }
      U.facts = {}; for (i in U.ids) if (U.ids.hasOwnProperty(i) && ID[i]) U.facts[ID[i].f] = 1;
      U.wraps[lv]++; wrapped = 1;
    }
    V = V || newV(n * 4);
    function w(x) { return (W[lv][by[x][0].g] || 1) * Math.sqrt(by[x].length); }
    while (out.length < n && guard++ < 500) {
      by = {}; names = [];
      for (i = 0; i < BYLV[lv].length; i++) {
        it = BYLV[lv][i];
        if (U.ids[it.id] || facts[it.f] || !passes(it, only)) continue;
        f = bform(it.k);
        if (!by[f]) { by[f] = []; names.push(f); }
        by[f].push(it);
      }
      if (!names.length) { if (noWrap || wrapped) break; wrap(); continue; }          /* نفد رصيد المرحلة */
      /* الأشكال الأقل ظهوراً في المباراة (ومن بلغت مجموعته حصتها يتأخر)، وبينها بأوزان المجموعات */
      sc = {}; min = 1e9;
      for (i = 0; i < names.length; i++) { s = vScore(V, names[i], fsg(names[i])); sc[names[i]] = s; if (s < min) min = s; }
      if (kn) {
        /* معلومات فقط: لا أنماط تكمل المباراة، فالأشكال تعود حين تظهر كلها. الدورة الأولى: كل شكل مرة. بعدها يحمل التكرارَ الشكلُ الأوفر
           أسئلةً: الأقل نسبةً بين ما ظهر منه في المباراة وما بقي فيه على هذه الشاشة، فلا يستنفد شكلٌ صغير أسئلته في مباراة أو اثنتين. */
        if (min >= 1000) {
          best = 1e9; for (i = 0; i < names.length; i++) { s = (V.f[names[i]] || 0) / by[names[i]].length; sc[names[i]] = s; if (s < best) best = s; }
          min = best;
        }
      } else if (min >= FMAX * 1000) {
        /* لم يبقَ في الرصيد إلا أشكال ظهرت في المباراة: يُكمل النداءُ بأنماط ذكاء (buildGame، more). وإن لم يعطِ الرصيد هذه المباراة
           شيئاً (بعد مباريات كثيرة جداً على الشاشة نفسها) بدأ من جديد، كما لو نفد. قبل ذلك لا يعود سؤال عُرض. */
        if (!noWrap && !wrapped && !out.length) { wrap(); continue; }
        break;
      }
      names = names.filter(function (x) { return sc[x] <= min + 1e-9; });
      tot = 0; for (i = 0; i < names.length; i++) tot += w(names[i]);
      r = Math.random() * tot; f = names[names.length - 1];
      for (i = 0; i < names.length; i++) { r -= w(names[i]); if (r <= 0) { f = names[i]; break; } }
      list = by[f];
      fresh = list.filter(function (x) { return !U.facts[x.f]; }); if (fresh.length) list = fresh;
      it = pick(list);
      out.push(it); U.ids[it.id] = 1; U.facts[it.f] = 1; facts[it.f] = 1; vAdd(V, f, fsg(f));
    }
    return out;
  }
  function realize(it) {
    var m = it.mk(), len = m.q.length, q = { id: it.id, lv: it.lv, c: it.c, q: m.q, o: m.o, ok: m.ok, st: it.st, fm: bform(it.k) };
    /* شرح الجواب لمن طلب «اشرح لاحقاً» من هاتفه: من السؤال نفسه، أو من نوعه، أو من الشروح المكتوبة (WHYS). لا يُرسل قبل كشف الجواب. */
    q.xp = m.x || (it.x ? it.x(m) : '') || (typeof WHYS !== 'undefined' && WHYS[m.q]) || '';
    if (m.vis) { q.vis = m.vis; q.kind = it.k; }      /* سؤال رصيد معه رسم (علم بلد) */
    q.openMs = it.lv === 2 ? Math.min(32000, Math.max(20000, 9000 + len * 170)) : Math.min(26000, Math.max(15000, 6000 + len * 150));
    return q;
  }

  /* ----- أسئلة الذكاء والملاحظة المولَّدة: أي الأنماط تدخل هذه المباراة -----
     الأولوية للنمط الأقدم ظهوراً على هذه الشاشة (ومنه ما لم يظهر قط)، فتتبدل الأنماط من مباراة إلى أخرى.
     لا يتكرر نمط في المباراة ما دام توزيع بلا تكرار ممكناً، ولا يتكرر شكل ما دام شكل يصلح للخانة لم يظهر (pScore؛ حلّ ذلك محل حصص الأسر FCAP).
     كل نمط يصلح لدرجات متجاورة (lo إلى hi)، فأخذُ نمط لدرجة عليا قد يحرم درجة دنيا من آخر أنماطها؛ لذلك لا يؤخذ نمط إلا إذا بقي
     بعده توزيع كامل بلا تكرار لما تبقّى من الخانات (fits). في أنواع المباريات الستة يوجد مثل هذا التوزيع دائماً (test/iq.test.js). */
  function planIQ(nT, used, avoid, sameGame, V) {
    var H = hist(), out = [[], [], [], []], left = [nT[0] || 0, nT[1] || 0, nT[2] || 0, nT[3] || 0], t, i, FR = {}, FL = [], fr;
    for (i = 0; i < IQ.list.length; i++) if (!IQ.list[i].kid) { fr = FR[IQ.list[i].fm]; if (!fr) { fr = FR[IQ.list[i].fm] = { fm: IQ.list[i].fm, lo: 9, hi: 0 }; FL.push(fr); } if (IQ.list[i].lo < fr.lo) fr.lo = IQ.list[i].lo; if (IQ.list[i].hi > fr.hi) fr.hi = IQ.list[i].hi; }
    FL.sort(function (a, b) { return a.hi - b.hi; });      /* أشكال الأنماط ومدى درجات كل شكل، مرتبة بنهاية المدى (الأقرب أجلاً أولاً) */
    if (!sameGame) H.n++;
    used = used || {};
    V = V || newV(left[0] + left[1] + left[2] + left[3]);
    /* هل تُملأ الخانات الباقية (left، ناقصاً خانة من الدرجة t يأخذها x) بأنماط لم تُستعمل، كل نمط مرة؟
       نملأ الدرجات صعوداً، ولكل درجة الأنماط التي تنتهي صلاحيتها أبكر (الأقرب أجلاً أولاً): إن أمكن توزيع وجدته هذه الطريقة. */
    function fits(x, t) {
      var free = [], c, j, k, tt, e;
      for (j = 0; j < IQ.list.length; j++) { e = IQ.list[j]; if (!used[e.pk] && e !== x && !e.kid) free.push(e); }
      for (tt = 0; tt <= 3; tt++) {
        k = left[tt] - (tt === t ? 1 : 0); if (k <= 0) continue;
        c = []; for (j = 0; j < free.length; j++) if (free[j] && free[j].lo <= tt && free[j].hi >= tt) c.push(j);
        if (c.length < k) return false;
        c.sort(function (a, b) { return free[a].hi - free[b].hi || a - b; });
        for (j = 0; j < k; j++) free[c[j]] = null;
      }
      return true;
    }
    /* كم خانة من الباقية (ناقصاً خانة من الدرجة t يأخذها x) لا تجد شكلاً لم يظهر في المباراة؟ الأشكال أقل من الأنماط، ولكل شكل مدى درجات أنماطه؛
       فحين تقارب خانات المباراة عدد الأشكال (مباراة الذكاء الطويلة) يُفسد اختيارٌ غير محسوب توزيعاً بلا تكرار. الطريقة نفسها: الدرجات صعوداً والأقرب أجلاً أولاً. */
    function lack(x, t) {
      var j, k, tt, f, got, miss = 0, taken = {};
      for (tt = 0; tt <= 3; tt++) {
        k = left[tt] - (tt === t ? 1 : 0); if (k <= 0) continue;
        got = 0;
        for (j = 0; j < FL.length && got < k; j++) { f = FL[j]; if (taken[f.fm] || V.f[f.fm] || f.fm === x.fm || f.lo > tt || f.hi < tt) continue; taken[f.fm] = 1; got++; }
        miss += k - got;
      }
      return miss;
    }
    function take(t) {
      var j, e, best = null, bs = 0, s;
      /* كل نمط يصلح للدرجة مرشح. الأقل درجةً يؤخذ (pScore): شكل لم يظهر في المباراة أولاً، ونمط ظهر يتأخر عن كل نمط لم يظهر من شكله،
         ونمط يُفسد أخذُه توزيعاً بلا تكرار لباقي الخانات (fits) يتأخر عن مثيله، ثم الأقدم ظهوراً على هذه الشاشة. */
      var lk = {}, key;
      for (j = 0; j < IQ.list.length; j++) {
        e = IQ.list[j];
        if (e.lo > t || e.hi < t || e.kid) continue;
        key = V.f[e.fm] ? '*' : e.fm; if (lk[key] === undefined) lk[key] = lack(e, t);      /* شكل ظهر لا يأخذ من الأشكال الباقية شيئاً: قيمة واحدة لها كلها */
        s = pScore(V, H, e, avoid) + (used[e.pk] ? 0 : fits(e, t) ? 0 : 200) + 400 * lk[key];      /* 400: أثقل من حصة المجموعة (300) ومن حداثة الظهور، فلا يُكرَّر شكل لتُحفظ حصة */
        if (!best || s < bs) { best = e; bs = s; }
      }
      used[best.pk] = 1; pMark(V, H, best); left[t]--;
      return best.pk;
    }
    /* الذهبي أولاً، ثم أخف درجة: أشكالها أقل (24 شكلاً) فتأخذ نصيبها قبل أن تسبقها إليها الدرجتان الأخريان */
    for (i = 0; i < 4; i++) { t = [3, 0, 1, 2][i]; while (out[t].length < (nT[t] || 0)) out[t].push(take(t)); }
    save(SK + 'kinds', H);
    return out;
  }
  function fam(q) { return q.pk ? q.fam : 'b:' + q.c; }
  /* صعوبة السؤال نفسه: 0 أخف، 1 وسط، 2 أصعب (3 للذهبي). هي غير مرحلته (lv): المرحلة موضع في المباراة وقيمة، لا درجة صعوبة.
     أسئلة مباراة محفوظة من بناء أقدم بلا dl: صعوبة سؤال الذكاء درجته، وسؤال المعلومات رصيده. */
  function dif(q) { return q.dl !== undefined ? q.dl : q.pk ? (q.gold ? 3 : q.tr || 0) : (ID && ID[q.id] ? ID[q.id].lv : q.lv); }
  /* ترتيب أسئلة المرحلة: عشوائي، فلا يُعرف من موضع السؤال في المرحلة نوعه ولا صعوبته، مع قيود قليلة:
     - لا نمطان من أسرة واحدة متتاليان ما أمكن؛
     - لا ثلاثة أسئلة معلومات على التوالي؛
     - لا سؤالا ذاكرة متتاليان؛
     - لا أربعة أسئلة من درجة صعوبة واحدة على التوالي.
     لا عقوبات خفيفة غير هذه: كل تفضيل ليّن يؤخّر صنفاً إلى آخر المرحلة فيصير موضعه دليلاً عليه (قيس ذلك في أثناء التطوير).
     وحتى لا يُفرض خرق قيد في آخر المرحلة: ما صار أكثر مما يحتمله الباقي (أسرة تملأ أكثر من نصفه، معلومات أكثر من ضعف غيرها،
     درجة أكثر من ثلاثة أضعاف غيرها) يتقدم الآن. */
  function arrange(a) {
    var rest = shuffle(a), out = [], i, best, bw, w, f, d, prev, cnt, dn, pd, run, rb, bank, R;
    while (rest.length) {
      R = rest.length; cnt = {}; dn = {}; bank = 0;
      for (i = 0; i < R; i++) { f = fam(rest[i]); cnt[f] = (cnt[f] || 0) + 1; d = dif(rest[i]); dn[d] = (dn[d] || 0) + 1; if (!rest[i].pk) bank++; }
      prev = out.length ? out[out.length - 1] : null; best = 0; bw = -1e9;
      pd = prev ? dif(prev) : -1; for (run = 0; run < out.length && dif(out[out.length - 1 - run]) === pd; run++) { /* طول السلسلة الأخيرة من الدرجة نفسها */ }
      for (rb = 0; rb < out.length && !out[out.length - 1 - rb].pk; rb++) { /* طول سلسلة المعلومات الأخيرة */ }
      for (i = 0; i < R; i++) {
        f = fam(rest[i]); d = dif(rest[i]); w = Math.random();
        if (cnt[f] > Math.ceil((R - 1) / 2)) w += 10;
        if (!rest[i].pk && bank > 2 * (R - bank) && rb < 2) w += 10;
        if (dn[d] > 3 * (R - dn[d]) && (d !== pd || run < 3)) w += 10;
        if (prev && f === fam(prev)) w -= 100;
        if (rb >= 2 && !rest[i].pk) w -= 60;
        if (prev && prev.hide && rest[i].hide) w -= 5;
        if (run >= 3 && d === pd) w -= 40;
        if (run >= 4 && d === pd) w -= 200;      /* خامس على التوالي من الدرجة نفسها: لا يوضع ما بقي غيره، ولو كان البديل من أسرة السؤال السابق */
        if (w > bw) { bw = w; best = i; }
      }
      out.push(rest.splice(best, 1)[0]);
    }
    return out;
  }
  /* خلط الصعوبة (طلب المالك 2026-12-27: لا يُعرف من موضع السؤال أسهل هو أم صعب). كل مجموعة (درجة صعوبة × ذكاء أو معلومات)
     تُقسم على المراحل الثلاث بنسبة أحجامها: مواضع كل مرحلة تُنثر بانتظام على طول القائمة ببداية عشوائية، فتنال كل مرحلة
     من كل مجموعة حصتها (بفارق سؤال على الأكثر)، ولا تختص مرحلة بالسهل ولا بالصعب. الترتيب داخل المرحلة يأتي بعد ذلك من arrange. */
  function deal(grp, cap) {
    var all = [], marks = [], st = [[], [], []], k, i, ph;
    for (k = 0; k < grp.length; k++) all = all.concat(shuffle(grp[k]));
    for (k = 0; k < 3; k++) { ph = Math.random(); for (i = 0; i < cap[k]; i++) marks.push([(i + ph) / cap[k], k]); }
    marks.sort(function (x, y) { return x[0] - y[0]; });
    for (i = 0; i < all.length; i++) st[i < marks.length ? marks[i][1] : 2].push(all[i]);
    return st;
  }
  /* أسرة واحدة لا تأخذ أكثر من نصف مرحلة: فوق النصف لا مفر من سؤالين منها متتاليين (يقع ذلك لأسرة الألغاز النصية في «ذكاء فقط»).
     يُبدَّل سؤال منها بسؤال من مجموعته نفسها (الدرجة نفسها، وذكاء بذكاء أو معلومات بمعلومات) في مرحلة أخرى، فلا يتغير ما في
     أي مرحلة من كل درجة ولا من كل نوع. */
  function spread(st, gold) {
    var guard, moved, s, t, i, j, c, ct, f, g, a, b, half;
    function size(k) { return st[k].length + (gold && k === 2 ? 1 : 0); }      /* الذهبي يُحسب من المرحلة الثالثة */
    function tally(k) { var c = {}, i, f; for (i = 0; i < st[k].length; i++) { f = fam(st[k][i]); c[f] = (c[f] || 0) + 1; } if (gold && k === 2) { f = fam(gold); c[f] = (c[f] || 0) + 1; } return c; }
    function grpOf(q) { return (q.pk ? 'p' : 'b') + q.dl; }
    for (guard = 0; guard < 60; guard++) {
      moved = false;
      for (s = 0; s < 3 && !moved; s++) {
        c = tally(s); half = Math.floor(size(s) / 2);
        for (f in c) {
          if (c[f] <= half) continue;
          for (t = 0; t < 3 && !moved; t++) {
            if (t === s) continue;
            ct = tally(t);
            if ((ct[f] || 0) + 1 > Math.floor(size(t) / 2)) continue;
            for (i = 0; i < st[s].length && !moved; i++) {
              a = st[s][i]; if (fam(a) !== f) continue;
              for (j = 0; j < st[t].length && !moved; j++) {
                b = st[t][j]; g = fam(b);
                if (g === f || grpOf(b) !== grpOf(a) || (c[g] || 0) + 1 > half) continue;
                st[s][i] = b; st[t][j] = a; moved = true;
              }
            }
          }
          if (moved) break;
        }
      }
      if (!moved) break;
    }
    return st;
  }
  /* تركيب المباراة: e سؤال ذكاء من أخف درجة، ثم m أسئلة وسطى (mp ذكاء والباقي من رصيد المعلومات المتوسط)، ثم h صعبة (hp ذكاء ومنها
     الذهبي، والباقي من الرصيد الصعب). لا شيء من رصيد المعلومات السهل (طلب المالك). الأعداد الثلاثة هي أيضاً أحجام المراحل، لكن
     الأسئلة تُخلط عليها (deal) فلا تتبع المرحلة الصعوبة. الطور «ذكاء فقط»: لا معلومات إلا قليلاً من ألغاز التفكير المكتوبة. */
  function counts(len, mix) {
    var L = LENS[len], iq = mix === 'iq', mp = iq ? L.m : Math.min(L.m, L.mp === undefined ? Math.ceil(L.m / 2) : L.mp), hp = iq ? L.h - Math.round(L.h * 0.16) : Math.min(L.h, L.hp);
    if (mix === 'kn') return { e: 0, mp: 0, hp: 0, mb: L.e + L.m, hb: L.h, iq: false, kn: true };      /* معلومات فقط: المرحلتان الأوليان من الرصيد المتوسط والثالثة من الصعب (عدداً؛ والأسئلة تُخلط على المراحل) */
    return { e: L.e, mp: mp, hp: hp, mb: L.m - mp, hb: L.h - hp, iq: iq };
  }
  /* أسئلة المباراة، ثم «أسئلتنا» إن طُلبت: تأخذ مواضع عشوائية بدل أسئلة من اللعبة (لا موضع الذهبي)، كل ما كُتب منها حتى يمتلئ ما عدا الذهبي.
     السؤال الذي أُخذ مكانه يعود إلى الرصيد؛ وفي مباراة أعمار يحمل سؤال الأهل عمر الموضع، فبديله إن لم يكبس عليه أحد سؤال لذلك العمر. */
  function build(len, opt) {
    var qs = buildGame(len, opt), slots = [], mine, rel = [], j, k;
    if (opt && opt.my) {
      for (j = 0; j < qs.length; j++) if (!qs[j].gold) slots.push(j);
      mine = MY.pick(slots.length);
      slots = shuffle(slots);
      for (k = 0; k < mine.length; k++) {
        j = slots[k]; rel.push(qs[j]); mine[k].lv = qs[j].lv; if (qs[j].ag) mine[k].ag = qs[j].ag;
        if (opt.mix === 'iq' || opt.mix === 'kn') mine[k].mx = opt.mix;      /* بديله إن لم يكبس عليه أحد من نوع المباراة: ذكاء في «ذكاء فقط»، معلومات في «معلومات فقط» */
        qs[j] = mine[k];
      }
      if (rel.length) release(rel);
    }
    return qs;
  }
  /* مباراة «معلومات فقط» للكبار: كلها من الرصيد، المتوسط والصعب، بلا حساب ولا ألغاز تفكير ولا أنماط مرسومة. لا سؤال ذهبي يحدده الرصيد:
     المحرك يختار سؤالاً من المرحلة الثالثة. إن نقص مستوى (لغة رصيدها صغير) أكمل الآخر. كل سؤال يحمل mx = 'kn' فيأتي بديله معلومات أيضاً. */
  function buildKnow(len) {
    var L = LENS[len], C = counts(len, 'kn'), N = C.mb + C.hb, facts = {}, V = newV(N), grp = [[], [], [], [], []], st, a, b, c, j, t, q, gold = null;
    init(); loadU();
    a = draw(1, C.mb, facts, 'kn', V);
    b = draw(2, N - a.length, facts, 'kn', V);
    c = a.length + b.length < N ? draw(1, N - a.length - b.length, facts, 'kn', V) : [];
    a = a.concat(c);
    for (j = 0; j < a.length; j++) { q = realize(a[j]); q.dl = 1; q.mx = 'kn'; grp[2].push(q); }
    for (j = 0; j < b.length; j++) { q = realize(b[j]); q.dl = 2; q.mx = 'kn'; grp[4].push(q); }
    saveU();
    /* السؤال الذهبي: سؤال معلومات من المستوى الصعب (وإن لم يبقَ صعب فمن المتوسط)، في النصف الثاني من المرحلة الثالثة */
    t = grp[4].length ? 4 : 2;
    if (grp[t].length) { gold = grp[t].splice(rnd(grp[t].length), 1)[0]; gold.dl = 3; gold.lv = 2; gold.gold = 1; }
    st = spread(deal(grp, [L.e, L.m, L.h - (gold ? 1 : 0)]), gold);
    for (t = 0; t < 3; t++) { st[t] = arrange(st[t]); for (j = 0; j < st[t].length; j++) st[t][j].lv = t; }
    if (gold) placeGold(st, gold);
    return st[0].concat(st[1], st[2]);
  }
  function buildGame(len, opt) {
    var C = counts(len, opt && opt.mix), L = LENS[len], facts = {}, used = {}, V, plan, grp = [[], [], [], [], []], st, gold = null, a, j, t, q, at, n, lo;
    if (opt && opt.a0 && young(opt.a0, opt.a1 || opt.a0)) return buildAges(len, opt.a0, opt.a1 || opt.a0, opt);      /* بين اللاعبين من هم دون 21: أسئلة تناسب الأعمار */
    if (C.kn) return buildKnow(len);
    init(); loadU();
    V = newV(L.e + L.m + L.h);
    plan = planIQ([C.e, C.mp, Math.max(0, C.hp - 1), C.hp > 0 ? 1 : 0], used, null, 0, V);
    for (t = 0; t < 3; t++) for (j = 0; j < plan[t].length; j++) { q = IQ.gen(plan[t][j], t); q.dl = t; grp[t === 0 ? 0 : t === 1 ? 1 : 3].push(q); }
    if (plan[3].length) { gold = IQ.gen(plan[3][0], 3); gold.dl = 3; gold.lv = 2; gold.gold = 1; }      /* السؤال الذهبي: لغز ذكاء أو ملاحظة من أصعب درجة */
    a = draw(1, C.mb, facts, 0, V); for (j = 0; j < a.length; j++) { q = realize(a[j]); q.dl = 1; grp[2].push(q); }
    if (a.length < C.mb) { plan = planIQ([0, C.mb - a.length, 0, 0], used, null, 1, V); for (j = 0; j < plan[1].length; j++) { q = IQ.gen(plan[1][j], 1); q.dl = 1; grp[1].push(q); } }
    a = draw(2, C.hb, facts, C.iq, V); for (j = 0; j < a.length; j++) { q = realize(a[j]); q.dl = 2; if (C.iq) q.lg = 1; grp[4].push(q); }
    if (a.length < C.hb) { plan = planIQ([0, 0, C.hb - a.length, 0], used, null, 1, V); for (j = 0; j < plan[2].length; j++) { q = IQ.gen(plan[2][j], 2); q.dl = 2; grp[3].push(q); } }
    saveU();
    /* staged: الترتيب القديم (سهل ثم وسط ثم صعب)، باقٍ للاختبار وللعودة إليه بسطر واحد (STAGED) */
    st = (opt && opt.staged) || STAGED ? [grp[0], grp[1].concat(grp[2]), grp[3].concat(grp[4])] : spread(deal(grp, [L.e, L.m, L.h - (gold ? 1 : 0)]), gold);
    for (t = 0; t < 3; t++) { st[t] = arrange(st[t]); for (j = 0; j < st[t].length; j++) st[t][j].lv = t; }      /* المرحلة موضع وقيمة، لا صعوبة */
    if (gold) {      /* في النصف الثاني من المرحلة الثالثة، وحيث لا يجاوره سؤال من أسرته إن وُجد مثل هذا الموضع */
      n = st[2].length; lo = n < 2 ? n : Math.ceil(n / 2);
      for (t = 0; ; t++) {
        a = [];
        for (j = lo; j <= n; j++) if (!(j > 0 && fam(st[2][j - 1]) === gold.fam) && !(j < n && fam(st[2][j]) === gold.fam)) a.push(j);
        if (a.length || t >= 8) break;
        st[2] = arrange(st[2]);      /* لا موضع يصلح في هذا الترتيب: ترتيب عشوائي آخر للمرحلة */
      }
      at = a.length ? a[rnd(a.length)] : lo + rnd(n - lo + 1);
      st[2].splice(at, 0, gold);
    }
    return st[0].concat(st[1], st[2]);
  }
  /* ===== أسئلة تناسب عمر اللاعبين (طلب المالك 2026-12-29) =====
     KA: لكل نوع من أسئلة الرصيد أصغر عمر يناسب كل مستوى فيه (السهل، المتوسط، الصعب؛ 0: ليس للصغار). PA: لكل نمط ذكاء أصغر عمر لأدنى درجاته،
     وكل درجة أعلى بسنتين. هذه تقديرات المطوّر (لم يجرّبها أطفال). مدى السؤال: من ذلك العمر إلى خمس سنوات بعده للمستوى السهل (بعدها يصير
     بديهياً؛ KX حيث يختلف ذلك)، وإلى 15 لما فوقه. من 16 فما فوق: أسئلة المباراة العادية، وأنواع الأغاني والدراما والفن لها وحدها. */
  var KA = { add: [7, 0, 0], sub: [7, 0, 0], mul: [8, 0, 0], div: [9, 0, 0], half: [9, 0, 0], dbl: [8, 0, 0], mul2: [0, 10, 0], asb: [0, 10, 0], pct: [0, 12, 0], sq: [0, 12, 0], rt: [0, 12, 0],
    min: [0, 9, 0], sec: [0, 9, 0], chg: [0, 10, 0], dvc: [0, 11, 0], clk: [0, 12, 0], ord: [0, 0, 11], ord2: [0, 0, 12], mm: [0, 0, 11], rem: [0, 0, 10], age: [0, 0, 12], spd: [0, 0, 12], dig: [0, 0, 11],
    sqa: [7, 9, 0], sqd: [0, 9, 0], sqg: [0, 10, 0], sqq: [0, 0, 12], sqt: [0, 0, 12], sqm: [0, 0, 12], sqf: [0, 0, 12], wscr: [0, 0, 9],
    mna: [7, 0, 0], mnb: [7, 0, 0], mnd: [0, 9, 0], mnx: [10, 10, 0], dya: [5, 0, 0], dyb: [5, 0, 0], dy2: [7, 0, 0], dyn: [0, 10, 12],
    k1a: [5, 0, 0], k1s: [5, 0, 0], k1n: [5, 0, 0], k1p: [5, 0, 0], k1b: [5, 0, 0], k1m: [5, 0, 0], k1c: [5, 0, 0], kid: [5, 0, 0],
    ant: [6, 9, 0], syn: [10, 13, 15], snd: [9, 12, 14], baby: [8, 11, 14], fem: [9, 12, 14], job: [6, 9, 12], meas: [10, 12, 14], prov: [11, 13, 0], isa: [5, 8, 0], odd: [5, 8, 0], arab: [11, 13, 15],
    cap: [10, 13, 15], capr: [10, 13, 15], cont: [10, 12, 0], city: [11, 14, 0], lm: [10, 13, 15], dish: [10, 13, 15], co: [11, 13, 0], cf: [11, 13, 0], club: [10, 12, 15], plr: [10, 12, 15], cur: [12, 14, 0],
    lang: [11, 13, 15], nat: [11, 13, 15], cnick: [12, 14, 0], sym: [13, 14, 0], unit: [0, 14, 0], inv: [12, 14, 0], rom: [10, 12, 13], sci: [10, 12, 14], ani: [9, 11, 13], hist: [12, 13, 0], art: [11, 13, 0],
    spo: [10, 12, 15], gen: [9, 11, 13], bank: [9, 12, 12], rid: [0, 11, 13], flag: [8, 11, 14] };
  var KX = { dya: 8, dyb: 8, k1a: 7, k1s: 7, k1n: 6, k1p: 7, k1b: 6, k1m: 6, k1c: 7, kid: 8, isa: 9, odd: 9, mna: 10, mnb: 10, job: 10, ant: 10, dy2: 10, sqa: 10 };
  var ADULT = { sng: 1, nick: 1, sact: 1, sdir: 1, swri: 1, sdr: 1, sbook: 1, sart: 1 };      /* أغانٍ ودراما وفن: للكبار فقط */
  var PA = { count: 5, arrows: 6, odd: 5, mode: 5, missnum: 6, dupnum: 7, sumcol: 8, diff: 7, stroop: 7, chain: 10, memColors: 6, memWords: 8, memNums: 9, memShapes: 5, memDig: 8, flash: 5,
    cubes: 9, tri: 8, sq: 8, rect: 10, amida: 8, rotodd: 10, clockmir: 12, clockadd: 9, dice: 9, eq: 8, eqtrick: 12, pyramid: 8, magic: 9, oper: 11, gears: 9, truth: 15, order: 10,
    bat: 12, mach: 12, lily: 12, race: 10, queue: 9, snail: 11, posts: 10, cuts: 10, floors: 12, strikes: 12, socks: 12, shake: 11, knock: 12, pills: 10, pct: 13, half: 11, chick: 15, sis: 11, sibs: 11,
    day2: 9, cal: 12, weights: 15, book: 15, fson: 12, sumdiff: 10, revop: 10, digsum: 10, oddnum: 11,
    matrix: 9, sudo: 8, sym: 6, net: 11, stroke: 11, lock: 11, pat: 5, big: 5,
    turn: 8, jig: 6, match: 10, fold: 9, ana: 8, vseq: 8, paint: 11, face: 9, more: 5, same: 5, xo: 7, lamps: 9, robot: 6,
    'seq.alt': 11, 'seq.two': 11, 'seq.inc': 8, 'seq.dec': 8, 'seq.fact': 15, 'seq.cube': 15, 'seq.dig': 15, 'seq.trib': 15, 'seq.prim': 12, 'seq.mul': 11 };
  var PMAX = { pat: 9, big: 8, more: 8, same: 9 };      /* أنماط للصغار: آخر عمر تُعرض له */
  var AMIN = 5, ADU = 16;      /* أصغر عمر يُختار، وأول عمر فوق سلّم الصغار (السلّم ينتهي عند 15) */
  /* مستويات العمر (طلب المالك 2026-12-30: مدى 15 إلى 20 يجب أن يكون أسهل من مدى الكبار):
     حتى 13: سلّم الصغار بعمر اللاعب. من 14 إلى 20 (YOUTH): أنماط الذكاء بدرجتيها الأخفّ 0 و1، فلا تدخل الأنماط التي تبدأ من الدرجة 2
     (متتاليات المضروب والمكعبات، صناديق الصادق والكاذب...)، ورصيد المعلومات المتوسط بلا أغاني الكبار ودراماهم وفنهم.
     من 21 (YA): أسئلة الكبار. ما وسمه 15 في PA لا يناله أحد دون 21. مدى كله أو جلّه (85% من أعماره) من 21 فما فوق: مباراة الكبار العادية. */
  var YOUTH = 14, YA = 21;
  function lvlAge(A) { return A >= YA ? YA : A >= YOUTH ? YOUTH : A; }
  function young(a0, a1) { var lo = Math.max(AMIN, a0), hi = Math.max(lo, a1), y = Math.min(hi, YA - 1) - lo + 1; return y > 0 && y / (hi - lo + 1) >= 0.15; }
  /* مدى الأعمار [من، إلى] لسؤال رصيد أو لنمط بدرجة t؛ null: ليس للصغار */
  function fitB(it) { var a = KA[it.k], lo = a ? a[it.lv] : 0; return lo ? [lo, it.lv === 0 ? Math.min(15, KX[it.k] || lo + 5) : 15] : null; }
  function fitP(e, t) {
    var b = PA[e.pk], lo, top = PMAX[e.pk] || 15;
    if (!b || t < e.lo || t > e.hi) return null;
    lo = b + 2 * (t - e.lo);
    if (lo > top) return null;
    return [lo, t < e.hi && lo + 2 <= top ? Math.min(top, lo + 4) : top];
  }
  var AGEB = {}, AGEP = {};
  /* ما يناسب المستوى A: أسئلة الرصيد، وأزواج (نمط، درجة، أصغر عمر). الكبير (21 فما فوق) في مباراة أعمار: الرصيدان المتوسط والصعب، وكل نمط بدرجاته 0 إلى 2 */
  function ageItems(A, kn) {
    var out, j, f;
    init();
    if (kn) { if (!AGEB[A + 'k']) { f = ageItems(A); out = []; for (j = 0; j < f.length; j++) if (isKnow(f[j])) out.push(f[j]); AGEB[A + 'k'] = out; } return AGEB[A + 'k']; }      /* معلومات فقط */
    if (AGEB[A]) return AGEB[A];
    if (A >= YA) { AGEB[A] = BYLV[1].concat(BYLV[2]); return AGEB[A]; }
    out = [];
    if (A >= YOUTH) { for (j = 0; j < BYLV[1].length; j++) if (!ADULT[BYLV[1][j].k]) out.push(BYLV[1][j]); }
    else for (j = 0; j < POOL.length; j++) { f = fitB(POOL[j]); if (f && f[0] <= A && A <= f[1]) out.push(POOL[j]); }
    AGEB[A] = out;
    return out;
  }
  function agePats(A) {
    var out, j, e, t, f;
    if (AGEP[A]) return AGEP[A];
    out = [];
    for (j = 0; j < IQ.list.length; j++) {
      e = IQ.list[j];
      for (t = e.lo; t <= e.hi; t++) {
        if (A >= YA) { if (t <= 2 && !e.kid) out.push([e, t, YA]); continue; }
        if (A >= YOUTH) { if (t <= 1 && !e.kid) out.push([e, t, YOUTH]); continue; }
        f = fitP(e, t);
        if (f && f[0] <= A && A <= f[1]) out.push([e, t, f[0]]);
      }
    }
    AGEP[A] = out;
    return out;
  }
  /* صعوبة السؤال بالنسبة إلى عمر صاحبه: 0 مريح (يناسب من هم أصغر منه بثلاث سنوات)، 1 وسط، 2 في حدّ عمره. من 14: درجة النمط نفسها (ورصيد المعلومات: مستواه) */
  function ageDl(A, lo, t) { return A >= YA ? (t === undefined ? 1 : Math.min(2, t)) : A >= YOUTH ? (t === undefined ? 1 : Math.min(1, t)) : A - lo >= 3 ? 0 : A - lo >= 1 ? 1 : 2; }
  /* نمط للمستوى A: من شكل لم يظهر في المباراة أولاً، ثم الأقدم ظهوراً على هذه الشاشة (pScore). لا يظهر نمط واحد أكثر من 3 مرات في المباراة. */
  function agePat(A, V, H, avoidFam) {
    var c = agePats(A), best = null, bs = 0, j, s;
    for (j = 0; j < c.length; j++) {
      if ((V.pk[c[j][0].pk] || 0) >= 3) continue;
      s = pScore(V, H, c[j][0], avoidFam) + (A === YOUTH && c[j][1] === 1 && c[j][0].lo === 0 ? 0.6 : 0);      /* من 14 إلى 20: الدرجة الأخف في نحو أربع مرات من خمس حيث للنمط درجتان */
      if (!best || s < bs) { best = c[j]; bs = s; }
    }
    return best;
  }
  /* سؤال رصيد للمستوى A: من الشكل الأقل ظهوراً في المباراة، لم يُعرض على هذه الشاشة، ولا يكرر حقيقة وردت في المباراة.
     peek: لا يأخذ شيئاً، ويعيد كم مرة ظهر أقل أشكال الرصيد المتاحة ظهوراً (99 إن لم يوجد ما يناسب). */
  function ageItem(A, V, facts, peek, kn) {
    var all = ageItems(A, kn), by, names, tot = {}, j, it, f, min = 1e9, pickFrom = [], pass, sc = {}, s;
    for (j = 0; j < all.length; j++) { f = bform(all[j].k); tot[f] = (tot[f] || 0) + 1; }
    for (pass = 0; pass < 2; pass++) {
      by = {}; names = [];
      for (j = 0; j < all.length; j++) {
        it = all[j];
        if ((!pass || !peek) && U.ids[it.id]) continue;
        if (facts[it.f]) continue;
        f = bform(it.k);
        if (!by[f]) { by[f] = []; names.push(f); }
        by[f].push(it);
      }
      if (names.length || pass) break;
      if (!peek) for (j = 0; j < all.length; j++) delete U.ids[all[j].id];      /* نفد ما يناسب هذا العمر: يبدأ من جديد */
    }
    if (!names.length) return peek ? 99 : null;
    /* شكل أسئلته لهذا العمر قليلة (أقل من 30) يظهر مرة واحدة في المباراة: تكفي أسئلته مباريات كثيرة قبل أن تنفد */
    for (j = 0; j < names.length; j++) { s = vScore(V, names[j], fsg(names[j])) + (tot[names[j]] < 30 && V.f[names[j]] ? 50000 : 0); sc[names[j]] = s; if (s < min) min = s; }
    if (min >= 50000) {
      if (!kn) return peek ? 99 : null;
      for (j = 0; j < names.length; j++) sc[names[j]] -= 50000;      /* معلومات فقط: لا نمط يأخذ الخانة، فيعود الشكل القليل الأسئلة */
      min -= 50000;
    }
    if (peek) return Math.floor(min / 1000);
    for (j = 0; j < names.length; j++) if (sc[names[j]] === min) pickFrom.push(names[j]);
    f = pick(pickFrom); it = pick(by[f]);
    U.ids[it.id] = 1; U.facts[it.f] = 1; facts[it.f] = 1; vAdd(V, f, fsg(f));
    return it;
  }
  /* مباراة لأعمار من a0 إلى a1: كل سؤال موجَّه إلى عمر من المدى، والأعمار موزعة على الأسئلة بالتساوي، فينال كل لاعب نصيبه مما يناسبه.
     نصف الأسئلة ذكاء وملاحظة ونصفها معلومات وحساب («ذكاء فقط»: كلها ذكاء ما وُجدت أنماط تناسب العمر). سؤال ذهبي واحد: أصعب أنماط المباراة. */
  function buildAges(len, a0, a1, opt) {
    var L = LENS[len], N = L.e + L.m + L.h, lo = Math.max(AMIN, a0), hi = Math.max(lo, a1), span = hi - lo + 1, ages = [], iq = [], i, A, q, c, it, e,
      H = hist(), V = newV(N), facts = {}, grp = [[], [], []], st, gold = null, nIQ = 0, t, j, prevFam = null, f, onlyIQ = opt && opt.mix === 'iq', onlyKn = opt && opt.mix === 'kn', useIQ, pr, br;
    init(); loadU();
    H.n++;
    /* كل عمر صحيح في المدى له نصيبه من الأسئلة (مدى أوسع من عدد الأسئلة: عينات منتظمة منه)، ثم العمر إلى مستواه */
    for (i = 0; i < N; i++) ages.push(lvlAge(span <= N ? lo + (i % span) : lo + Math.floor((i + 0.5) * span / N)));
    ages = shuffle(ages);
    /* نصيب الذكاء والملاحظة: نصف أسئلة الصغار، وثلثا أسئلة من هم من 14 فما فوق (كمباراة الكبار)؛ «ذكاء فقط»: كلها ما وُجدت أنماط */
    for (i = 0; i < N; i++) nIQ += onlyKn ? 0 : onlyIQ ? 1 : ages[i] >= YOUTH ? 0.68 : 0.5;      /* «معلومات فقط»: لا أنماط */
    nIQ = Math.round(nIQ);
    for (i = 0; i < N; i++) iq.push(i < nIQ ? 1 : 0);
    iq = shuffle(iq);
    function pat(c) { e = c[0]; q = IQ.gen(e.pk, c[1]); q.dl = ageDl(A, c[2], c[1]); q.am = c[2]; pMark(V, H, e); prevFam = e.f; }
    for (i = 0; i < N; i++) {
      A = ages[i]; q = null;
      c = onlyKn ? null : agePat(A, V, H, prevFam);
      useIQ = iq[i];
      if (!onlyIQ && !onlyKn) {
        /* الدور للشكل الذي لم يظهر: إن لم يبقَ لنوع الخانة (ذكاء أو معلومات) شكل جديد وبقي للنوع الآخر، أخذ الآخر هذه الخانة */
        pr = c ? (V.f[c[0].fm] || 0) : 99; br = ageItem(A, V, facts, 1);
        if (useIQ && br < pr) useIQ = 0; else if (!useIQ && pr < br) useIQ = 1;
      }
      if (useIQ && c) pat(c);
      if (!q) {
        it = ageItem(A, V, facts, 0, onlyKn);
        if (it) { q = realize(it); f = fitB(it); q.am = A >= YOUTH ? A : f ? f[0] : ADU; q.dl = ageDl(A, q.am, A >= YA ? it.lv : undefined); }
        else if (c) pat(c);
      }
      if (!q) continue;
      q.ag = A; if (onlyIQ) q.mx = 'iq'; else if (onlyKn) q.mx = 'kn';      /* نوع المباراة يرافق السؤال: بديله من النوع نفسه */
      grp[q.dl].push(q);
    }
    save(SK + 'kinds', H); saveU();
    /* الذهبي: نمط الذكاء صاحب أكبر «أصغر عمر» في المباراة (أصعبها)، ويُفضَّل ما كان في حدّ عمر صاحبه */
    /* في «معلومات فقط» لا أنماط: الذهبي سؤال المعلومات صاحب أكبر «أصغر عمر» من أصعب درجة في المباراة */
    for (t = 2; t >= 0 && !gold; t--) for (j = 0; j < grp[t].length; j++) { q = grp[t][j]; if ((q.pk || onlyKn) && !q.hide && (!gold || q.am > gold.am || (q.am === gold.am && (q.tr || 0) > (gold.tr || 0)))) gold = q; }
    if (gold) { grp[gold.dl].splice(grp[gold.dl].indexOf(gold), 1); gold.dl = 3; gold.lv = 2; gold.gold = 1; }
    st = spread(deal(grp, [L.e, L.m, L.h - (gold ? 1 : 0)]), gold);
    for (t = 0; t < 3; t++) { st[t] = arrange(st[t]); for (j = 0; j < st[t].length; j++) st[t][j].lv = t; }
    if (gold) placeGold(st, gold);
    return st[0].concat(st[1], st[2]);
  }
  /* الذهبي في النصف الثاني من المرحلة الثالثة، وحيث لا يجاوره سؤال من أسرته إن وُجد مثل هذا الموضع */
  function placeGold(st, gold) {
    var n = st[2].length, lo = n < 2 ? n : Math.ceil(n / 2), t, a, j, at;
    for (t = 0; ; t++) {
      a = [];
      for (j = lo; j <= n; j++) if (!(j > 0 && fam(st[2][j - 1]) === fam(gold)) && !(j < n && fam(st[2][j]) === fam(gold))) a.push(j);
      if (a.length || t >= 8) break;
      st[2] = arrange(st[2]);      /* لا موضع يصلح في هذا الترتيب: ترتيب عشوائي آخر للمرحلة */
    }
    at = a.length ? a[rnd(a.length)] : lo + rnd(n - lo + 1);
    st[2].splice(at, 0, gold);
  }
  /* بديل لسؤال في مباراة أعمار: سؤال آخر للعمر نفسه ومن النوع نفسه (ذكاء بذكاء، معلومات بمعلومات) */
  function moreAge(q, qs) {
    var facts = {}, V, j, it, c, nq = null, f, H = hist(), A = lvlAge(q.ag), pr, br, useIQ = q.pk ? 1 : 0, only = q.mx || (q.lg ? 'iq' : ''), kn = only === 'kn';
    init(); loadU();
    V = vOf(qs.length, qs);
    for (j = 0; j < qs.length; j++) { it = ID[qs[j].id]; if (it) facts[it.f] = 1; }
    if (q.pk) V.pk[q.pk] = 99;      /* لا النمط نفسه */
    c = kn ? null : agePat(A, V, H, q.fam);
    /* البديل من نوع السؤال (ذكاء بذكاء، معلومات بمعلومات)، إلا إذا لم يبقَ لنوعه شكل جديد وبقي للنوع الآخر.
       في «ذكاء فقط» و«معلومات فقط» البديل من نوع المباراة دائماً، ولو كان السؤال من «أسئلتنا» (كان يأتي من النوع الآخر: ظهر حياً في preview.14) */
    pr = c ? (V.f[c[0].fm] || 0) : 99; br = ageItem(A, V, facts, 1, kn);
    if (only === 'iq') useIQ = c ? 1 : 0; else if (kn) useIQ = 0;
    else if (useIQ && br < pr) useIQ = 0; else if (!useIQ && pr < br) useIQ = 1;
    if (useIQ && c) { nq = IQ.gen(c[0].pk, c[1]); nq.am = c[2]; nq.dl = ageDl(A, c[2], c[1]); }
    if (!nq) {
      it = ageItem(A, V, facts, 0, kn);
      if (it) { nq = realize(it); f = fitB(it); nq.am = A >= YOUTH ? A : f ? f[0] : ADU; nq.dl = ageDl(A, nq.am, A >= YA ? it.lv : undefined); saveU(); }
      else if (c) { nq = IQ.gen(c[0].pk, c[1]); nq.am = c[2]; nq.dl = ageDl(A, c[2], c[1]); }
    }
    if (!nq) return null;
    nq.lv = q.lv; if (q.gold) nq.dl = 3; nq.ag = A; if (q.mx) nq.mx = q.mx;
    return nq;
  }
  /* بديل لسؤال لم يكبس عليه أحد (qs: أسئلة المباراة وما استُبدل منها): سؤال الذكاء يُستبدل بنمط آخر من الدرجة نفسها ومن شكل لم يظهر في المباراة،
     وسؤال المعلومات بسؤال من الرصيد نفسه (المتوسط أو الصعب) لا يكرر حقيقة وردت في أسئلة المباراة (qs). البديل يأخذ مرحلة
     السؤال الذي يحل محله (موضعه وقيمته) ودرجة صعوبته. */
  function more(q, qs) {
    var facts = {}, used = {}, j, it, a, nq, plan, t, pl, V, only = q.mx || (q.lg ? 'iq' : '');
    if (q.ag) return moreAge(q, qs);
    init(); loadU();
    V = vOf(qs.length, qs);
    if (q.pk) {
      for (j = 0; j < qs.length; j++) if (qs[j].pk) used[qs[j].pk] = 1;
      t = q.gold ? 3 : (q.tr || 0);
      plan = planIQ([t === 0 ? 1 : 0, t === 1 ? 1 : 0, t === 2 ? 1 : 0, t === 3 ? 1 : 0], used, q.fam, 1, V);
      nq = IQ.gen(plan[t][0], t); nq.lv = q.lv; nq.dl = t; if (q.mx) nq.mx = q.mx;
      return nq;
    }
    for (j = 0; j < qs.length; j++) { it = ID[qs[j].id]; if (it) facts[it.f] = 1; }
    pl = Math.max(0, Math.min(2, dif(q)));
    if (only === 'kn') {      /* معلومات فقط: البديل من الرصيد دائماً (المتوسط أو الصعب)، ولو عاد شكل ظهر؛ وإن نفد المستوى بدأ من جديد */
      pl = Math.max(1, pl);
      a = draw(pl, 1, facts, 'kn', V);
      if (!a.length) { pl = pl === 1 ? 2 : 1; a = draw(pl, 1, facts, 'kn', V); }
      if (!a.length) return null;
    } else a = draw(pl, 1, facts, only === 'iq' ? 1 : 0, V, 1);      /* «ذكاء فقط»: من ألغاز التفكير المكتوبة، ولو كان السؤال من «أسئلتنا» */
    if (!a.length) {      /* لم يبقَ في الرصيد شكل لم يتكرر: البديل نمط ذكاء من الدرجة نفسها */
      for (j = 0; j < qs.length; j++) if (qs[j].pk) used[qs[j].pk] = 1;
      t = Math.max(1, pl);
      plan = planIQ([0, t === 1 ? 1 : 0, t === 2 ? 1 : 0, 0], used, null, 1, V);
      nq = IQ.gen(plan[t][0], t); nq.lv = q.lv; nq.dl = t; if (q.mx) nq.mx = q.mx;
      return nq;
    }
    nq = realize(a[0]); nq.lv = q.lv; nq.dl = pl; if (q.lg) nq.lg = 1; if (q.mx) nq.mx = q.mx;
    saveU();
    return nq;
  }
  /* أسئلة مباراة أُنهيت قبل عرضها تعود إلى الرصيد */
  function release(qs) {
    var j, it;
    init(); loadU();
    for (j = 0; j < qs.length; j++) { it = ID[qs[j].id]; if (it) delete U.ids[it.id]; }
    U.facts = {}; for (j in U.ids) if (U.ids.hasOwnProperty(j) && ID[j]) U.facts[ID[j].f] = 1;
    saveU();
  }
  /* كم مباراة بهذا الطول بقيت قبل أن يبدأ تكرار أسئلة المعلومات (أسئلة الذكاء تُولَّد بلا حد) */
  function left(len, mix) {
    var C = counts(len, mix);
    init(); loadU();
    return Math.min(C.mb ? Math.floor(freeCount(1, C.kn ? 'kn' : 0) / C.mb) : 999, C.hb ? Math.floor(freeCount(2, C.kn ? 'kn' : 0) / C.hb) : 999);
  }
  function stats() {
    var s = { version: VERSION, total: 0, lv: [0, 0, 0], st: { calc: 0, gen: 0, rev: 0 }, g: {}, facts: 0, free: [0, 0, 0], wraps: null, issues: issues, iq: IQ.list.length }, f = {}, i, it;
    init(); loadU();
    for (i = 0; i < POOL.length; i++) { it = POOL[i]; s.total++; s.lv[it.lv]++; s.st[it.st]++; s.g[it.g] = (s.g[it.g] || 0) + 1; if (!f[it.f]) { f[it.f] = 1; s.facts++; } }
    for (i = 0; i < 3; i++) s.free[i] = freeCount(i);
    s.wraps = U.wraps;
    return s;
  }
  return { build: build, more: more, release: release, left: left, stats: stats, realize: realize, counts: counts, wraps: function () { init(); loadU(); return U.wraps; }, items: function () { init(); return POOL; }, forget: function () { U = null; }, dif: function (q) { init(); return dif(q); }, version: VERSION,
    fitB: function (it) { return fitB(it); }, fitP: function (pk, t) { return fitP(IQ.by[pk], t); }, ageItems: function (A) { return ageItems(A); }, agePats: function (A) { return agePats(A); },
    ages: { min: AMIN, adult: ADU, youth: YOUTH, full: YA }, adultOnly: ADULT, tagged: KA, tagP: PA, young: young, level: lvlAge, isKnow: function (it) { return isKnow(it); },
    group: function (q) { var e; init(); if (q.pk) { e = IQ.by[q.pk]; return e ? e.sg : ''; } return q.id && ID[q.id] ? fsg(bform(ID[q.id].k)) : ''; },
    form: function (q) { var e; init(); if (q.my) return 'my'; if (q.pk) { e = IQ.by[q.pk]; return e ? e.fm : q.pk; } return q.id && ID[q.id] ? bform(ID[q.id].k) : (q.fm || 'b.?'); } };
})();
