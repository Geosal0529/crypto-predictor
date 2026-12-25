/* ---------- بنك الأسئلة ----------
   يحوّل الجداول (data-*.js) والأسئلة المكتوبة (bank.js) والمولِّدات الحسابية إلى أسئلة لكل منها:
     id معرف ثابت · lv الصعوبة · g المجموعة · k المصدر · f الحقيقة التي يختبرها · st حالة التحقق · c التصنيف المعروض
   حالات التحقق: calc = الجواب محسوب آلياً ومفحوص بالاختبارات · gen = مكتوب بالذكاء الاصطناعي ولم يراجعه بشر · rev = راجعه بشر (لا شيء بعد).
   يختار أسئلة كل مباراة متنوعةً، ويسجّل ما عُرض في تخزين الشاشة حتى لا يتكرر. */
var QB = (function () {
  var VERSION = '2026.12.25', POOL = null, BYLV = null, ID = null, seenText = null, U = null, REG = null, issues = [];
  var BG = { 'جغرافيا': 'geo', 'علوم': 'sci', 'حيوانات': 'nature', 'رياضة': 'sport', 'ألعاب': 'gen', 'فن': 'art', 'رياضيات': 'math', 'عامة': 'gen', 'طعام': 'world', 'تاريخ': 'hist',
    'لغة': 'lang', 'أدب': 'art', 'تكنولوجيا': 'sci', 'تركيز': 'logic', 'منطق': 'logic', 'متتاليات': 'logic', 'ألغاز': 'logic', 'دقة ملاحظة': 'logic', 'معلومة': 'gen' };
  /* أوزان الاختيار: وزن المجموعة = المعامل × الجذر التربيعي لما بقي منها. المرحلة الصعبة تميل إلى التركيز والمنطق لا إلى المعلومة النادرة. */
  var EASY_UP = 0.5;      /* حصة رصيد المتوسط من أسئلة المرحلة الأولى */
  var SKIP0 = { dya: 1, dyb: 1, mna: 1, mnb: 1, mul: 1, div: 1 };   /* أنواع بديهية لا تُسحب: اليوم والشهر التالي والسابق، وجدول الضرب والقسمة */
  var W = [{ math: 0.35, cat: 0.3, cal: 0.3 }, { math: 0.45, cat: 0.7, cal: 0.5, word: 0.6 },
    { logic: 4, math: 1.2, word: 1.3, cal: 0.8, geo: 0.4, world: 0.4, sport: 0.4, lang: 0.5, sci: 0.5, nature: 0.5, hist: 0.5, art: 0.5, gen: 0.5, cat: 0.5 }];

  function norm(s) { return String(s).replace(/[\u202A\u202C\u0640\s،؟?!.«»"':,-]/g, ''); }
  function ltr(s) { return LRE + s + PDF; }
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
    out = sample(near, 2);
    return out.concat(sample(far, 3 - out.length)).concat(sample(near, 3)).filter(function (v, j, a) { return a.indexOf(v) === j; }).slice(0, 3);
  }
  function uniq(a) { var o = [], i; for (i = 0; i < a.length; i++) if (o.indexOf(a[i]) < 0) o.push(a[i]); return o; }
  function addTable(t) {
    var rows = [], i, type = t.type || 'pair', A = [], B = [], cB = {}, cA = {};
    for (i = 0; i < t.rows.length; i++) rows.push(t.rows[i].split('|'));
    function base(r, dir, text, lv) { return { id: hid(t.k + dir + r[0]), lv: lv, g: t.g || 'gen', k: t.k, f: t.k + '|' + r[0], st: 'gen', c: t.c, text: text }; }
    rows.forEach(function (r) {
      var it, ex;
      if (type === 'q4') { it = base(r, '|', r[0], +r[5] - 1); it.mk = function () { return mc(r[0], r[1], [r[2], r[3], r[4]]); }; add(it); return; }
      if (type === 'qa') { B.push(r[1]); return; }
      A.push(r[0]); B.push(r[1]); cA[r[0]] = (cA[r[0]] || 0) + 1; cB[r[1]] = (cB[r[1]] || 0) + 1;
      void ex;
    });
    if (type === 'q4') return;
    B = t.pool || uniq(B); A = uniq(A);
    rows.forEach(function (r) {
      var it, ex = r[3] ? r[3].split(',') : null, lv = +r[2] - 1, q;
      if (type === 'qa') { it = base(r, '|', r[0], lv); it.mk = function () { return mc(r[0], r[1], choose(t, B, r[1], ex)); }; add(it); return; }
      if (cA[r[0]] > 1) issues.push('صف مكرر: ' + t.k + ' ' + r[0]);
      if (t.f) { q = t.f.replace('{0}', r[0]); it = base(r, '>', q, lv); it.mk = function () { return mc(q, r[1], choose(t, B, r[1], ex)); }; add(it); }
      /* الاتجاه المعاكس فقط حين يكون الطرف الثاني فريداً، وإلا صار للسؤال أكثر من جواب */
      if (t.r && cB[r[1]] === 1) { (function () { var q2 = t.r.replace('{1}', r[1]); var it2 = base(r, '<', q2, lv); it2.mk = function () { return mc(q2, r[0], choose(t, A, r[0], null)); }; add(it2); })(); }
    });
  }
  function addCountries() {
    var rows = [], caps = [], names = [], i, tc = { k: 'cap', near: 1 };
    for (i = 0; i < COUNTRIES.length; i++) rows.push(COUNTRIES[i].split('|'));
    rows.forEach(function (r) { var star = /\*$/.test(r[3]); r[4] = star; r[3] = r[3].replace('*', ''); REG[r[0]] = r[3]; names.push(r[0]); if (r[1]) { caps.push(r[1]); REG[r[1]] = r[3]; } });
    for (i = 0; i < ARAB.length; i++) { REG[ARAB[i]] = 'arab'; }
    rows.forEach(function (r) { if (r[1] && REG[r[0]] === 'arab') REG[r[1]] = 'arab'; });
    rows.forEach(function (r) {
      var lv = +r[2] - 1, q, q2, q3, others;
      if (r[1]) {
        q = 'ما عاصمة ' + r[0] + '؟'; q2 = r[1] + ' عاصمة أي بلد؟';
        add({ id: hid('cap>' + r[0]), lv: lv, g: 'geo', k: 'cap', f: 'cap|' + r[0], st: 'gen', c: 'عواصم', text: q, mk: function () { return mc(q, r[1], choose(tc, caps, r[1], null)); } });
        add({ id: hid('cap<' + r[0]), lv: lv, g: 'geo', k: 'capr', f: 'cap|' + r[0], st: 'gen', c: 'عواصم', text: q2, mk: function () { return mc(q2, r[0], choose(tc, names, r[0], null)); } });
      }
      if (!r[4]) {
        q3 = 'في أي قارة تقع ' + r[0] + '؟'; others = CONTS.filter(function (c) { return c !== r[3]; });
        add({ id: hid('cont>' + r[0]), lv: Math.max(0, lv - 1), g: 'geo', k: 'cont', f: 'cont|' + r[0], st: 'gen', c: 'جغرافيا', text: q3, mk: function () { return mc(q3, r[3], sample(others, 3)); } });
      }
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
      var C = CATS[k], intr = [], qn, qy, lv = C.d - 1;
      if (!C.n || C.noA) return;
      C.rel.forEach(function (r) { CATS[r].m.forEach(function (x) { if (C.m.indexOf(x) < 0 && intr.indexOf(x) < 0) intr.push(x); }); });
      qn = 'أي من هذه ليس من ' + C.n + '؟'; qy = 'أي من هذه من ' + C.n + '؟';
      /* الدخيل: حتى عشرة لكل صنف، موزعين على الأصناف القريبة */
      intr.filter(function (x, i) { return i % Math.max(1, Math.floor(intr.length / 10)) === 0; }).slice(0, 10).forEach(function (x) {
        add({ id: hid('odd|' + k + '|' + x), lv: lv, g: 'cat', k: 'odd', f: 'cat|' + k + '|' + x, st: 'gen', c: 'تصنيف', mk: function () { return mc(qn, x, sample(C.m, 3)); } });
      });
      C.m.forEach(function (m) {
        add({ id: hid('is|' + k + '|' + m), lv: lv, g: 'cat', k: 'isa', f: 'cat|' + k + '|' + m, st: 'gen', c: 'تصنيف', mk: function () { return mc(qy, m, sample(intr, 3)); } });
      });
    });
    ARAB.forEach(function (a, i) {
      var q = 'أي من هذه الدول عضو في جامعة الدول العربية؟';
      add({ id: hid('arab+' + a), lv: i < 17 ? 0 : 1, g: 'geo', k: 'arab', f: 'arab|' + a, st: 'gen', c: 'بلدان', mk: function () { return mc(q, a, sample(NONARAB, 3)); } });
    });
    NONARAB.forEach(function (a, i) {
      var q = 'أي من هذه الدول ليست عضواً في جامعة الدول العربية؟';
      add({ id: hid('arab-' + a), lv: (a === 'تشاد' || a === 'إريتريا') ? 2 : 1, g: 'geo', k: 'arab', f: 'arab|' + a, st: 'gen', c: 'بلدان', mk: function () { return mc(q, a, sample(ARAB, 3)); } });
      void i;
    });
  }

  /* ----- المولِّدات: أجوبتها محسوبة ----- */
  function G(kind, params, lv, g, c, text, mk) { add({ id: hid('g|' + kind + '|' + params), lv: lv, g: g, k: kind, f: 'g|' + kind + '|' + params, st: 'calc', c: c, text: text, mk: mk }); }
  function expr(e) { return 'كم يساوي ' + ltr(e) + '؟'; }
  function addMath() {
    var a, b, c, d, n, q, v;
    for (a = 11; a <= 58; a++) for (b = 6; b <= 37; b++) if ((a * 7 + b * 13) % 17 === 0 && a + b <= 99) (function (a, b) { var q = expr(a + ' + ' + b); G('add', a + ',' + b, 0, 'math', 'حساب سريع', q, function () { return numQ(q, a + b, pick([1, 2, 10]), 1); }); })(a, b);
    for (a = 31; a <= 99; a++) for (b = 12; b <= 49; b++) if ((a * 5 + b * 11) % 19 === 0 && a - b >= 7) (function (a, b) { var q = expr(a + ' − ' + b); G('sub', a + ',' + b, 0, 'math', 'حساب سريع', q, function () { return numQ(q, a - b, pick([1, 2, 10]), 1); }); })(a, b);
    for (a = 3; a <= 9; a++) for (b = a; b <= 12; b++) if (b !== 10 && !(a === 7 && b === 9)) (function (a, b) {
      var q = expr(a + ' × ' + b), q2 = expr((a * b) + ' ÷ ' + a);
      G('mul', a + ',' + b, 0, 'math', 'حساب سريع', q, function () { return numQ(q, a * b, pick([1, 2, a]), 1); });
      if (a !== b) G('div', a + ',' + b, 0, 'math', 'حساب سريع', q2, function () { return numQ(q2, b, 1, 1); });
    })(a, b);
    for (n = 34; n <= 198; n += 6) (function (n) { var q = 'ما نصف العدد ' + n + '؟'; G('half', n, 0, 'math', 'حساب سريع', q, function () { return numQ(q, n / 2, pick([1, 2, 5]), 1); }); })(n);
    for (n = 13; n <= 79; n += 3) (function (n) { var q = 'ما ضعف العدد ' + n + '؟'; G('dbl', n, 0, 'math', 'حساب سريع', q, function () { return numQ(q, n * 2, pick([2, 4, 10]), 2); }); })(n);
    for (a = 13; a <= 49; a++) for (b = 3; b <= 9; b++) if ((a * 3 + b * 7) % 5 === 0 && a % 10 !== 0) (function (a, b) { var q = expr(a + ' × ' + b); G('mul2', a + ',' + b, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, a * b, pick([b, 10, 2]), 1); }); })(a, b);
    for (a = 25; a <= 95; a += 5) for (b = 17; b <= 49; b += 8) for (c = 9; c <= 33; c += 12) if ((a + b + c) % 3 === 0) (function (a, b, c) { var q = expr(a + ' + ' + b + ' − ' + c); G('asb', a + ',' + b + ',' + c, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, a + b - c, pick([1, 2, 10]), 1); }); })(a, b, c);
    [10, 20, 25, 50, 75].forEach(function (p) { [40, 60, 80, 120, 160, 200, 240, 360, 480].forEach(function (n) { var q = 'كم يساوي ' + ltr(p + '%') + ' من ' + n + '؟', v = p * n / 100; G('pct', p + ',' + n, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, v, v % 10 === 0 ? 10 : 5, 1); }); }); });
    for (n = 11; n <= 25; n++) (function (n) { var q = 'ما مربع العدد ' + n + '؟'; G('sq', n, 1, 'math', 'حساب ذهني', q, function () { return trapQ(q, n * n, n * 2); }); })(n);
    for (n = 5; n <= 20; n++) if (n !== 12) (function (n) { var q = 'كم يساوي الجذر التربيعي للعدد ' + (n * n) + '؟'; G('rt', n, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, n, 1, 2); }); })(n);
    for (a = 2; a <= 5; a++) [10, 15, 20, 25, 40, 45].forEach(function (m) { var h = a, q = 'كم دقيقة في ' + (h === 2 ? 'ساعتين' : h + ' ساعات') + ' و' + m + ' دقيقة؟'; G('min', h + ',' + m, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, h * 60 + m, pick([5, 10, 60]), 10); }); });
    for (a = 3; a <= 10; a++) (function (m) { var q = 'كم ثانية في ' + m + ' دقائق؟'; G('sec', m, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, m * 60, 60, 60); }); })(a);
    for (a = 3; a <= 9; a++) [15, 25, 35, 45].forEach(function (b) { var n = a, cost = n * b, paid = cost <= 100 ? 100 : cost <= 200 ? 200 : 500, q = 'اشترى سامي ' + n + ' أقلام بسعر ' + b + ' ليرة للقلم ودفع ' + paid + ' ليرة. كم ليرة يُعاد إليه؟'; if (paid - cost > 0) G('chg', n + ',' + b, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, paid - cost, pick([5, 10]), 5); }); });
    [30, 40, 50, 60, 100].forEach(function (N) { [3, 4, 6, 7, 8, 9].forEach(function (k) { var q = 'كم عدداً من 1 إلى ' + N + ' يقبل القسمة على ' + k + '؟'; G('dvc', N + ',' + k, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, Math.floor(N / k), 1, 1); }); }); });
    for (a = 1; a <= 11; a++) (function (h) { var q = 'كم درجة الزاوية بين عقربي الساعة عند الساعة ' + h + ' تماماً؟', v = Math.min(30 * h, 360 - 30 * h); G('clk', h, 1, 'math', 'حساب ذهني', q, function () { return numQ(q, v, 30, 30); }); })(a);
    /* صعب: ترتيب العمليات وحساب بخطوتين */
    for (a = 2; a <= 9; a++) for (b = 2; b <= 6; b++) for (c = 2; c <= 6; c++) if ((a + b * 3 + c * 5) % 4 === 0 && b !== c) (function (a, b, c) { var q = 'ما ناتج ' + ltr(a + ' + ' + b + ' × ' + c) + ' ؟'; G('ord', a + ',' + b + ',' + c, 2, 'math', 'تركيز', q, function () { return trapQ(q, a + b * c, (a + b) * c); }); })(a, b, c);
    for (a = 3; a <= 9; a += 2) for (b = 4; b <= 8; b += 2) for (c = 2; c <= 5; c++) for (d = 3; d <= 5; d += 2) if (a * b - c * d > 3 && (a + b + c + d) % 2 === 0) (function (a, b, c, d) { var q = 'ما ناتج ' + ltr(a + ' × ' + b + ' − ' + c + ' × ' + d) + ' ؟'; G('ord2', [a, b, c, d].join(','), 2, 'math', 'تركيز', q, function () { return trapQ(q, a * b - c * d, (a * b - c) * d); }); })(a, b, c, d);
    for (a = 6; a <= 9; a++) for (b = 6; b <= 9; b++) for (c = 3; c <= 5; c++) for (d = 7; d <= 9; d += 2) if ((a * 3 + b + c + d) % 5 === 0) (function (a, b, c, d) { var q = expr(a + ' × ' + b + ' + ' + c + ' × ' + d); G('mm', [a, b, c, d].join(','), 2, 'math', 'حساب ذهني', q, function () { return numQ(q, a * b + c * d, pick([1, 2, 10]), 1); }); })(a, b, c, d);
    for (n = 47; n <= 99; n += 4) [6, 7, 8, 9].forEach(function (k) { var N = n; if (N % k) { var q = 'ما باقي قسمة ' + N + ' على ' + k + '؟'; G('rem', N + ',' + k, 2, 'math', 'حساب ذهني', q, function () { return numQ(q, N % k, 1, 0); }); } });
    [3, 4, 5].forEach(function (k) { for (var s = 6; s <= 12; s++) (function (k, s) { var q = 'عمر الأب ' + k + ' أضعاف عمر ابنه، ومجموع عمريهما ' + (s * (k + 1)) + ' سنة. كم عمر الابن؟'; G('age', k + ',' + s, 2, 'logic', 'منطق', q, function () { return numQ(q, s, 1, 3); }); })(k, s); });
    [60, 80, 90, 120].forEach(function (sp) { [15, 20, 30, 45, 90].forEach(function (m) { var v = sp * m / 60, q = 'سيارة تسير بسرعة ثابتة ' + sp + ' كيلومتراً في الساعة. كم كيلومتراً تقطع في ' + m + ' دقيقة؟'; if (v === Math.floor(v)) G('spd', sp + ',' + m, 2, 'logic', 'منطق', q, function () { return numQ(q, v, v >= 60 ? 10 : 5, 5); }); }); });
    for (d = 1; d <= 9; d++) [50, 80, 100].forEach(function (N) { var dd = d, cnt = 0, i, s, j; for (i = 1; i <= N; i++) { s = String(i); for (j = 0; j < s.length; j++) if (s.charAt(j) === String(dd)) cnt++; } var q = 'كم مرة نكتب الرقم ' + dd + ' عند كتابة الأعداد من 1 إلى ' + N + '؟'; G('dig', dd + ',' + N, 2, 'logic', 'تركيز', q, function () { return numQ(q, cnt, 1, 1); }); });
    void q; void v;
  }
  function seqQ(kind, key, lv, terms, next, step) {
    var q = 'ما العدد التالي؟  ' + terms.join(' ، ') + ' ، …';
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
      var L = w.length, q, q2, n, ch, letters, same;
      if (L < 5) return;
      q = 'كم حرفاً في كلمة «' + w + '»؟';
      G('wlen', w, L >= 8 ? 2 : 1, 'word', 'دقة ملاحظة', q, function () { return numQ(q, L, 1, 3); });
      letters = uniq(w.split(''));
      if (L >= 6 && letters.length >= 4) {
        n = 3 + (L % 3); ch = w.charAt(n - 1);
        q2 = 'ما الحرف ' + ['', '', '', 'الثالث', 'الرابع', 'الخامس'][n] + ' في كلمة «' + w + '»؟';
        G('wnth', w, 1, 'word', 'دقة ملاحظة', q2, function () { return mc(q2, ch, sample(letters.filter(function (x) { return x !== ch; }), 3)); });
      }
      same = (byLen[L] || []).filter(function (x) { return x !== w && key(x) !== key(w); });
      if (same.length >= 3) G('wscr', w, 2, 'word', 'تركيز', null, function () {
        var s, guard = 0;
        do { s = shuffle(w.split('')); } while (s.join('') === w && guard++ < 20);
        return mc('رتّب هذه الحروف لتحصل على كلمة:  ' + s.join(' - '), w, sample(same, 3));
      });
    });
    ABC.forEach(function (ch, i) {
      var q = 'ما ترتيب الحرف «' + ch + '» في الأبجدية العربية؟', q2, q3;
      G('abcn', ch, 2, 'word', 'تركيز', q, function () { return numQ(q, i + 1, 1, 1); });
      if (i < 27) { q2 = 'ما الحرف الذي يأتي بعد «' + ch + '» في الأبجدية؟'; G('abca', ch, 1, 'cal', 'لغة', q2, function () { return mc(q2, ABC[i + 1], sample(ABC.filter(function (x, j) { return j !== i + 1 && j !== i && Math.abs(j - i) <= 5; }), 3)); }); }
      if (i > 0) { q3 = 'ما الحرف الذي يأتي قبل «' + ch + '» في الأبجدية؟'; G('abcb', ch, 1, 'cal', 'لغة', q3, function () { return mc(q3, ABC[i - 1], sample(ABC.filter(function (x, j) { return j !== i - 1 && j !== i && Math.abs(j - i) <= 5; }), 3)); }); }
    });
  }
  function addCal() {
    [0, 1].forEach(function (sys) {
      var names = MONTHS.map(function (m) { return m[sys]; });
      names.forEach(function (m, i) {
        var q = 'أي شهر يأتي بعد ' + m + '؟', q2 = 'أي شهر يأتي قبل ' + m + '؟', q3 = 'كم يوماً في شهر ' + m + '؟', nx = names[(i + 1) % 12], pv = names[(i + 11) % 12], q4, other;
        G('mna', sys + ',' + i, 0, 'cal', 'تقويم', q, function () { return mc(q, nx, sample(names.filter(function (x) { return x !== nx && x !== m; }), 3)); });
        G('mnb', sys + ',' + i, 0, 'cal', 'تقويم', q2, function () { return mc(q2, pv, sample(names.filter(function (x) { return x !== pv && x !== m; }), 3)); });
        if (i !== 1) G('mnd', sys + ',' + i, 1, 'cal', 'تقويم', q3, function () { var o = ['28', '29', '30', '31']; return { q: q3, o: o, ok: o.indexOf(String(MONTHS[i][2])) }; });
        other = MONTHS[i][1 - sys]; q4 = 'ما الاسم الآخر لشهر «' + m + '»؟';
        G('mnx', sys + ',' + i, sys ? 1 : 0, 'cal', 'تقويم', q4, function () { return mc(q4, other, sample(MONTHS.map(function (x) { return x[1 - sys]; }).filter(function (x) { return x !== other; }), 3)); });
      });
    });
    DAYS.forEach(function (dn, i) {
      function ask(kind, lv, text, off) { var ans = DAYS[((i + off) % 7 + 7) % 7]; G(kind, i + ',' + off, lv, lv === 2 ? 'logic' : 'cal', lv === 2 ? 'منطق' : 'تقويم', text, function () { return mc(text, ans, sample(DAYS.filter(function (x) { return x !== ans; }), 3)); }); }
      ask('dya', 0, 'أي يوم يأتي بعد ' + dn + '؟', 1);
      ask('dyb', 0, 'أي يوم يأتي قبل ' + dn + '؟', -1);
      ask('dy2', 0, 'اليوم هو ' + dn + '. أي يوم يكون بعد غد؟', 2);
      [8, 10, 12, 15, 20].forEach(function (n) { ask('dyn', 1, 'اليوم هو ' + dn + '. أي يوم يكون بعد ' + n + ' ' + (n <= 10 ? 'أيام' : 'يوماً') + '؟', n); });
      [30, 45, 60, 90, 100].forEach(function (n) { ask('dyn', 2, 'اليوم هو ' + dn + '. أي يوم يكون بعد ' + n + (n === 100 ? ' يوم' : ' يوماً') + '؟', n); });
    });
  }

  function init() {
    var i;
    if (POOL) return;
    POOL = []; ID = {}; seenText = {}; REG = {}; BYLV = [[], [], []];
    addBank(); addCountries();
    for (i = 0; i < TABLES.length; i++) addTable(TABLES[i]);
    addCats(); addMath(); addSeq(); addWords(); addCal();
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
  function freeCount(lv) { var n = 0, i; for (i = 0; i < BYLV[lv].length; i++) if (!U.ids[BYLV[lv][i].id]) n++; return n; }
  /* اختيار أسئلة مرحلة: تنوع بين المجموعات والمصادر، ولا حقيقة واحدة مرتين في المباراة، والأولوية لما لم تُعرض حقيقته من قبل */
  function draw(lv, n, facts) {
    var out = [], cnt = {}, tcnt = {}, cap = Math.max(1, Math.ceil(n / 4)), guard = 0, by, g, i, it, names, tot, r, list, fresh, pool, strict;
    while (out.length < n && guard++ < 500) {
      by = {}; names = [];
      for (i = 0; i < BYLV[lv].length; i++) {
        it = BYLV[lv][i];
        if (U.ids[it.id] || facts[it.f]) continue;
        if (!by[it.g]) { by[it.g] = []; names.push(it.g); }
        by[it.g].push(it);
      }
      if (!names.length) {          /* نفد رصيد المرحلة: يبدأ من جديد، ويُسجَّل ذلك ليظهر التنبيه */
        for (i = 0; i < BYLV[lv].length; i++) { delete U.ids[BYLV[lv][i].id]; }
        U.facts = {}; for (i in U.ids) if (U.ids.hasOwnProperty(i) && ID[i]) U.facts[ID[i].f] = 1;
        U.wraps[lv]++;
        continue;
      }
      strict = names.filter(function (x) { return (cnt[x] || 0) < cap; });
      if (strict.length) names = strict;
      tot = 0; for (i = 0; i < names.length; i++) tot += (W[lv][names[i]] || 1) * Math.sqrt(by[names[i]].length);
      r = Math.random() * tot; g = names[names.length - 1];
      for (i = 0; i < names.length; i++) { r -= (W[lv][names[i]] || 1) * Math.sqrt(by[names[i]].length); if (r <= 0) { g = names[i]; break; } }
      list = by[g];
      fresh = list.filter(function (x) { return !U.facts[x.f]; }); if (fresh.length) list = fresh;
      pool = list.filter(function (x) { return !tcnt[x.k]; }); if (pool.length) list = pool;
      it = pick(list);
      out.push(it); U.ids[it.id] = 1; U.facts[it.f] = 1; facts[it.f] = 1; cnt[g] = (cnt[g] || 0) + 1; tcnt[it.k] = (tcnt[it.k] || 0) + 1;
    }
    return out;
  }
  function realize(it) {
    var m = it.mk(), len = m.q.length, q = { id: it.id, lv: it.lv, c: it.c, q: m.q, o: m.o, ok: m.ok, st: it.st };
    q.openMs = it.lv === 2 ? Math.min(32000, Math.max(20000, 9000 + len * 170)) : Math.min(26000, Math.max(15000, 6000 + len * 150));
    return q;
  }
  /* المرحلة الأولى تبدأ بأسئلة الرصيد السهل ثم تكمل بأسئلة من رصيد المتوسط، بقيمة أسئلة المرحلة الأولى: طلب المالك أن تصعب قليلاً */
  function easyUp(L) { return Math.floor(L.e * EASY_UP); }
  function build(len) {
    var L = LENS[len], qs = [], hard = [], facts = {}, up = easyUp(L), a, j, kinds, pz, q;
    init(); loadU();
    a = draw(0, L.e - up, facts); for (j = 0; j < a.length; j++) qs.push(realize(a[j]));
    a = draw(1, up, facts); for (j = 0; j < a.length; j++) { q = realize(a[j]); q.lv = 0; q.up = 1; qs.push(q); }
    a = draw(1, L.m, facts); for (j = 0; j < a.length; j++) qs.push(realize(a[j]));
    a = draw(2, L.h - L.hp, facts); for (j = 0; j < a.length; j++) hard.push(realize(a[j]));
    for (j = 0; j < L.hp; j++) {          /* كل أنواع الألغاز مرة قبل أن يتكرر نوع */
      if (j % PZ_KINDS.length === 0) kinds = shuffle(PZ_KINDS);
      pz = PZ[kinds[j % PZ_KINDS.length]](); pz.lv = 2; pz.revMs = 8000; pz.st = 'calc'; hard.push(pz);
    }
    saveU();
    return qs.concat(shuffle(hard));
  }
  /* بديل لسؤال لم يكبس عليه أحد: من الرصيد نفسه الذي جاء منه (السهل، أو المتوسط المرفوع إلى المرحلة الأولى، أو المتوسط، أو الصعب)،
     ولا يكرر حقيقة وردت في أسئلة المباراة (qs). اللغز البصري يُستبدل بلغز من نوع آخر. */
  function more(q, qs) {
    var facts = {}, j, it, a, nq, kinds;
    init(); loadU();
    if (q.kind && PZ[q.kind]) {
      kinds = []; for (j = 0; j < PZ_KINDS.length; j++) if (PZ_KINDS[j] !== q.kind) kinds.push(PZ_KINDS[j]);
      nq = PZ[pick(kinds)](); nq.lv = q.lv; nq.revMs = 8000; nq.st = 'calc';
      return nq;
    }
    for (j = 0; j < qs.length; j++) { it = ID[qs[j].id]; if (it) facts[it.f] = 1; }
    a = draw(q.up ? 1 : q.lv, 1, facts);
    if (!a.length) return null;
    nq = realize(a[0]);
    if (q.up) { nq.lv = 0; nq.up = 1; }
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
  /* كم مباراة بهذا الطول بقيت قبل أن يبدأ التكرار */
  function left(len) {
    var L = LENS[len];
    init(); loadU();
    return Math.min(Math.floor(freeCount(0) / Math.max(1, L.e - easyUp(L))), Math.floor(freeCount(1) / Math.max(1, L.m + easyUp(L))), Math.floor(freeCount(2) / Math.max(1, L.h - L.hp)));
  }
  function stats() {
    var s = { version: VERSION, total: 0, lv: [0, 0, 0], st: { calc: 0, gen: 0, rev: 0 }, g: {}, facts: 0, free: [0, 0, 0], wraps: null, issues: issues }, f = {}, i, it;
    init(); loadU();
    for (i = 0; i < POOL.length; i++) { it = POOL[i]; s.total++; s.lv[it.lv]++; s.st[it.st]++; s.g[it.g] = (s.g[it.g] || 0) + 1; if (!f[it.f]) { f[it.f] = 1; s.facts++; } }
    for (i = 0; i < 3; i++) s.free[i] = freeCount(i);
    s.wraps = U.wraps;
    return s;
  }
  return { build: build, more: more, release: release, left: left, stats: stats, realize: realize, wraps: function () { init(); loadU(); return U.wraps; }, items: function () { init(); return POOL; }, forget: function () { U = null; }, version: VERSION };
})();
