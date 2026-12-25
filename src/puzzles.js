/* ---------- ألغاز المرحلة الصعبة: تُولَّد عشوائياً في كل لعبة ----------
   كل مولِّد يعيد: {c, q, o[4], ok, vis, rev, pre, hide, steps, readMs, openMs} */
var INK = '#0d1f24';
var PCOL = [
  { hex: '#e8472b', lite: '#ff4133', m: 'أحمر', f: 'حمراء' },
  { hex: '#3f7ef0', lite: '#62a8ff', m: 'أزرق', f: 'زرقاء' },
  { hex: '#f4b62b', lite: '#ffe55e', m: 'أصفر', f: 'صفراء' },
  { hex: '#2fae7d', lite: '#45e0a0', m: 'أخضر', f: 'خضراء' }
];
var PSHP = [
  { k: 'tri', n: 'مثلثاً', f: 0 },
  { k: 'sq', n: 'مربعاً', f: 0 },
  { k: 'cir', n: 'دائرةً', f: 1 },
  { k: 'star', n: 'نجمةً', f: 1 }
];
var ARROW = '<polygon points="-36,-11 4,-11 4,-28 38,0 4,28 4,11 -36,11"/>';

function pickOther(list, not) { var x; do { x = pick(list); } while (x === not); return x; }
function f1(n) { return (Math.round(n * 10) / 10).toString(); }
function shapeBody(k, r) {
  var i, a, rr, s, pts = [];
  if (k === 'cir') return '<circle r="' + f1(r * 0.9) + '"/>';
  if (k === 'sq') { s = r * 0.82; return '<rect x="' + f1(-s) + '" y="' + f1(-s) + '" width="' + f1(2 * s) + '" height="' + f1(2 * s) + '" rx="3"/>'; }
  if (k === 'tri') return '<polygon points="0,' + f1(-r) + ' ' + f1(r * 0.95) + ',' + f1(r * 0.72) + ' ' + f1(-r * 0.95) + ',' + f1(r * 0.72) + '"/>';
  for (i = 0; i < 10; i++) {
    a = Math.PI / 5 * i - Math.PI / 2; rr = i % 2 ? r * 0.46 : r * 1.05;
    pts.push(f1(Math.cos(a) * rr) + ',' + f1(Math.sin(a) * rr));
  }
  return '<polygon points="' + pts.join(' ') + '"/>';
}
function gridSvg(cells, cols, rows, mark) {
  var out = '<svg class="pzsvg" viewBox="0 0 ' + (cols * 100) + ' ' + (rows * 100) + '" xmlns="http://www.w3.org/2000/svg">', i, c, x, y;
  for (i = 0; i < cells.length; i++) {
    c = cells[i];
    x = (i % cols) * 100 + 50 + c.dx; y = Math.floor(i / cols) * 100 + 50 + c.dy;
    out += '<g transform="translate(' + x + ' ' + y + ') rotate(' + c.rot + ')" fill="' + c.fill + '" stroke="' + INK + '" stroke-width="' + (mark && c.hit ? 9 : 5) + '" stroke-linejoin="round"' + (mark && !c.hit ? ' opacity="0.18"' : '') + '>' + c.body + '</g>';
  }
  return out + '</svg>';
}
/* أربعة أعداد متتالية تحتوي الجواب في موضع عشوائي */
function win4(k, min) {
  var s = k - rnd(4), o = [], i;
  if (s < min) s = min;
  for (i = 0; i < 4; i++) o.push(String(s + i));
  return { o: o, ok: k - s };
}

var PZ = {};

/* 1) عدّ الأشكال: شكل ولون محددان بين أشكال متشابهة */
PZ.count = function () {
  var cols = 10, rows = 4, n = cols * rows, S = pick(PSHP), C = pick(PCOL), k = 4 + rnd(5), raw = [], cells = [], i, a, b, s2, c2, w;
  for (i = 0; i < k; i++) raw.push([S, C, 1]);
  a = 6 + rnd(3); b = 6 + rnd(3);
  for (i = 0; i < a; i++) raw.push([S, pickOther(PCOL, C), 0]);
  for (i = 0; i < b; i++) raw.push([pickOther(PSHP, S), C, 0]);
  while (raw.length < n) {
    s2 = pick(PSHP); c2 = pick(PCOL);
    if (s2 === S && c2 === C) continue;
    raw.push([s2, c2, 0]);
  }
  raw = shuffle(raw);
  for (i = 0; i < n; i++) {
    cells.push({ body: shapeBody(raw[i][0].k, 30 + rnd(7)), fill: raw[i][1].hex, rot: rnd(12) * 30, dx: rnd(17) - 8, dy: rnd(15) - 7, hit: raw[i][2] });
  }
  w = win4(k, 1);
  return { kind: 'count', c: 'دقة ملاحظة', q: 'كم ' + S.n + ' ' + (S.f ? C.f : C.m) + ' في الصورة؟', o: w.o, ok: w.ok,
    vis: '<div class="pzbox">' + gridSvg(cells, cols, rows, 0) + '</div>', rev: '<div class="pzbox">' + gridSvg(cells, cols, rows, 1) + '</div>',
    readMs: 3500, openMs: 40000 };
};

/* 2) اتجاه الأسهم */
PZ.arrows = function () {
  var dirs = [{ n: 'الأعلى', a: -90 }, { n: 'الأسفل', a: 90 }, { n: 'اليمين', a: 0 }, { n: 'اليسار', a: 180 }];
  var cols = 10, rows = 4, n = cols * rows, T = pick(dirs), k = 6 + rnd(6), raw = [], cells = [], i, d, w;
  for (i = 0; i < k; i++) raw.push(T);
  while (raw.length < n) raw.push(pickOther(dirs, T));
  raw = shuffle(raw);
  for (i = 0; i < n; i++) {
    d = raw[i];
    cells.push({ body: ARROW, fill: pick(PCOL).hex, rot: d.a, dx: rnd(13) - 6, dy: rnd(13) - 6, hit: d === T ? 1 : 0 });
  }
  w = win4(k, 1);
  return { kind: 'arrows', c: 'دقة ملاحظة', q: 'كم سهماً يشير إلى ' + T.n + '؟', o: w.o, ok: w.ok,
    vis: '<div class="pzbox">' + gridSvg(cells, cols, rows, 0) + '</div>', rev: '<div class="pzbox">' + gridSvg(cells, cols, rows, 1) + '</div>',
    readMs: 3500, openMs: 40000 };
};

/* 3) الحرف المختلف */
PZ.odd = function () {
  var pairs = [['ح', 'خ'], ['ج', 'ح'], ['د', 'ذ'], ['ر', 'ز'], ['س', 'ش'], ['ص', 'ض'], ['ط', 'ظ'], ['ع', 'غ'], ['ف', 'ق'], ['ب', 'ت'], ['ت', 'ث'], ['6', '9'], ['O', 'Q'], ['8', '3']];
  var rows = 6, cols = 14, p = pick(pairs), base, odd, r0 = rnd(rows), c0 = rnd(cols), r, c, others = [], o, i, latin;
  if (rnd(2)) { base = p[0]; odd = p[1]; } else { base = p[1]; odd = p[0]; }
  latin = /[0-9A-Z]/.test(base);
  function grid(mark) {
    var h = '<div class="pzbox oddg' + (latin ? ' lat' : '') + '">';
    for (r = 0; r < rows; r++) {
      h += '<div class="orow"><b>' + (r + 1) + '</b>';
      for (c = 0; c < cols; c++) h += '<span' + (mark && r === r0 && c === c0 ? ' class="hit"' : '') + '>' + (r === r0 && c === c0 ? odd : base) + '</span>';
      h += '</div>';
    }
    return h + '</div>';
  }
  for (i = 0; i < rows; i++) if (i !== r0) others.push(i);
  o = shuffle(others).slice(0, 3); o.push(r0);
  o.sort(function (x, y) { return x - y; });
  return { kind: 'odd', c: 'دقة ملاحظة', q: (latin ? 'بين هذه الرموز رمز واحد مختلف.' : 'بين هذه الحروف حرف واحد مختلف.') + ' في أي صف يختبئ؟',
    o: [o[0], o[1], o[2], o[3]].map(function (x) { return 'الصف ' + (x + 1); }), ok: o.indexOf(r0),
    vis: grid(0), rev: grid(1), readMs: 3500, openMs: 40000 };
};

/* 4) ذاكرة: كلمات */
PZ.memWords = function () {
  var sets = [
    ['تفاح', 'موز', 'عنب', 'تين', 'رمان', 'خوخ', 'مشمش', 'كرز', 'برتقال', 'ليمون', 'بطيخ', 'فراولة', 'توت', 'تمر', 'إجاص', 'مانجو'],
    ['أسد', 'نمر', 'فيل', 'زرافة', 'حصان', 'جمل', 'ذئب', 'ثعلب', 'أرنب', 'غزال', 'دب', 'قرد', 'نسر', 'بومة', 'سلحفاة', 'تمساح'],
    ['دمشق', 'بيروت', 'بغداد', 'القاهرة', 'عمّان', 'تونس', 'الرباط', 'الدوحة', 'مسقط', 'الرياض', 'حلب', 'القدس', 'الخرطوم', 'طرابلس', 'الجزائر', 'صنعاء']
  ];
  var all = shuffle(pick(sets)), shown = all.slice(0, 8), absent = all[8], o, h = '<div class="pzbox tiles">', i;
  for (i = 0; i < shown.length; i++) h += '<span>' + shown[i] + '</span>';
  h += '</div>';
  o = shuffle(shuffle(shown).slice(0, 3).concat([absent]));
  return { kind: 'memWords', c: 'ذاكرة', pre: 'احفظ هذه الكلمات جيداً!', q: 'أي كلمة لم تكن على الشاشة؟', o: o, ok: o.indexOf(absent),
    vis: h, rev: h, hide: 1, readMs: 9000, openMs: 15000 };
};

/* 5) ذاكرة: أعداد (العدد الغائب يشبه عدداً ظهر) */
PZ.memNums = function () {
  var shown = [], n, absent = null, i, t, o, h = '<div class="pzbox tiles nums">';
  while (shown.length < 7) {
    n = 12 + rnd(87);
    if (n % 11 === 0 || n % 10 === 0 || shown.indexOf(n) >= 0) continue;
    shown.push(n);
  }
  for (i = 0; i < shown.length && absent === null; i++) {
    t = (shown[i] % 10) * 10 + Math.floor(shown[i] / 10);
    if (shown.indexOf(t) < 0) absent = t;
  }
  while (absent === null) { n = 12 + rnd(87); if (shown.indexOf(n) < 0) absent = n; }
  shown = shuffle(shown);
  for (i = 0; i < shown.length; i++) h += '<span>' + shown[i] + '</span>';
  h += '</div>';
  o = shuffle(shown).slice(0, 3).concat([absent]);
  o.sort(function (x, y) { return x - y; });
  return { kind: 'memNums', c: 'ذاكرة', pre: 'احفظ هذه الأعداد جيداً!', q: 'أي عدد لم يكن على الشاشة؟', o: o.map(String), ok: o.indexOf(absent),
    vis: h, rev: h, hide: 1, readMs: 9000, openMs: 15000 };
};

/* 6) ذاكرة: ألوان بمواضعها */
PZ.memColors = function () {
  var seq = [], i, j, distinct = {}, cnt = 0, h = '<div class="pzbox ctiles">';
  do {
    seq = []; distinct = {}; cnt = 0;
    for (i = 0; i < 6; i++) { j = rnd(4); seq.push(j); if (!distinct[j]) { distinct[j] = 1; cnt++; } }
  } while (cnt < 3);
  for (i = 0; i < 6; i++) h += '<span style="background:' + PCOL[seq[i]].hex + '"><b>' + (i + 1) + '</b></span>';
  h += '</div>';
  j = rnd(6);
  return { kind: 'memColors', c: 'ذاكرة', pre: 'احفظ لون كل مربع مع رقمه!', q: 'ما لون المربع رقم ' + (j + 1) + '؟',
    o: [PCOL[0].m, PCOL[1].m, PCOL[2].m, PCOL[3].m], ok: seq[j], vis: h, rev: h, hide: 1, readMs: 8000, openMs: 15000 };
};

/* 7) الكلمة ولونها */
PZ.stroop = function () {
  var n = 8, k = 1 + rnd(4), flags = [], i, w, c, w4, items = [];
  for (i = 0; i < n; i++) flags.push(i < k ? 1 : 0);
  flags = shuffle(flags);
  for (i = 0; i < n; i++) {
    w = rnd(4); c = flags[i] ? w : (w + 1 + rnd(3)) % 4;
    items.push([w, c, flags[i]]);
  }
  function draw(mark) {
    var h = '<div class="pzbox stroop">';
    for (i = 0; i < n; i++) h += '<span class="dsp' + (mark && items[i][2] ? ' hit' : '') + '" style="color:' + PCOL[items[i][1]].lite + '">' + PCOL[items[i][0]].m + '</span>';
    return h + '</div>';
  }
  w4 = win4(k, 0);
  return { kind: 'stroop', c: 'تركيز', q: 'كم كلمة مكتوبة بلونٍ يطابق معناها؟', o: w4.o, ok: w4.ok, vis: draw(0), rev: draw(1), readMs: 3500, openMs: 35000 };
};

/* 8) سلسلة حسابية تظهر خطوة خطوة ثم تختفي */
PZ.chain = function () {
  var v, steps, exprs, last, i, types, t, n, divs, d, nv, hasMul, cand, o, guard = 0;
  do {
    v = 3 + rnd(10); steps = ['ابدأ بالعدد ' + v]; exprs = []; last = ''; hasMul = false;
    for (i = 0; i < 4; i++) {
      divs = [];
      for (d = 2; d <= 5; d++) if (v % d === 0 && v / d >= 2) divs.push(d);
      types = [];
      if (last !== 'x' && v * 2 <= 120) types.push('x');
      if (last !== 'd' && divs.length) types.push('d');
      if (last !== 'a') types.push('a');
      if (last !== 's' && v >= 5) types.push('s');
      t = pick(types);
      if (t === 'x') { n = 2 + rnd(4); while (v * n > 120) n--; nv = v * n; steps.push('اضرب في ' + n); exprs.push(v + ' × ' + n + ' = ' + nv); hasMul = true; }
      else if (t === 'd') { n = pick(divs); nv = v / n; steps.push('اقسم على ' + n); exprs.push(v + ' ÷ ' + n + ' = ' + nv); hasMul = true; }
      else if (t === 'a') { n = 3 + rnd(17); nv = v + n; steps.push('أضف ' + n); exprs.push(v + ' + ' + n + ' = ' + nv); }
      else { n = 2 + rnd(Math.min(14, v - 2)); nv = v - n; steps.push('اطرح ' + n); exprs.push(v + ' − ' + n + ' = ' + nv); }
      v = nv; last = t;
    }
  } while ((!hasMul || v < 2) && ++guard < 50);
  cand = shuffle([v - 10, v - 2, v - 1, v + 1, v + 2, v + 10].filter(function (x) { return x > 0; })).slice(0, 3);
  o = cand.concat([v]);
  o.sort(function (x, y) { return x - y; });
  return { kind: 'chain', c: 'تركيز', pre: 'سلسلة حسابية: تابع العمليات بتركيز!', q: 'ما الناتج النهائي؟', o: o.map(String), ok: o.indexOf(v),
    steps: steps, stepMs: 2800, hide: 1, vis: '',
    rev: '<div class="pzbox chain">' + exprs.map(function (e) { return '<span dir="ltr">' + e + '</span>'; }).join('') + '</div>',
    readMs: steps.length * 2800 + 300, openMs: 14000 };
};

/* 9) عدّ حرف في جملة */
PZ.letters = function () {
  var sents = [
    'محمد معلم ماهر يحب مدرسته ومهنته',
    'سارت سلمى مساء السبت إلى سوق السمك مسرعة',
    'ركب رامي القطار البارحة ورأى أنهاراً وأشجاراً كثيرة',
    'بعد الغروب عبر العصفور البعيد فوق البيوت القريبة',
    'تذكرت تالا أن تشتري تفاحاً وتوتاً وتمراً من المتجر',
    'درس داود دروسه في دار جده ثم عاد مسروراً',
    'قال قاسم لصديقه إن القهوة قرب الموقد قليلة',
    'كتب كريم كلمات كثيرة في كراسته عن الكواكب',
    'جلس خليل قليلاً ثم حمل السلة',
    'نزل عدنان من القطار ونظر إلى النهر والبستان',
    'سمع سامر صوت الجرس فأسرع إلى المدرسة'
  ];
  var cands = 'مسلرنبعتدقك', s, L, k, opts = [], i, j, w, words, parts = [], cw, guard = 0;
  function cnt(str, ch) { var x = 0, y; for (y = 0; y < str.length; y++) if (str.charAt(y) === ch) x++; return x; }
  do {
    s = pick(sents); opts = [];
    for (i = 0; i < cands.length; i++) { k = cnt(s, cands.charAt(i)); if (k >= 4 && k <= 10) opts.push(cands.charAt(i)); }
  } while (!opts.length && ++guard < 50);
  L = opts.length ? pick(opts) : 'م';
  k = cnt(s, L);
  words = s.split(' ');
  for (j = 0; j < words.length; j++) { cw = cnt(words[j], L); if (cw) parts.push(words[j] + ' ' + cw); }
  w = win4(k, 1);
  return { kind: 'letters', c: 'دقة ملاحظة', q: 'كم مرة ورد حرف «' + L + '» في هذه الجملة؟', o: w.o, ok: w.ok,
    vis: '<div class="pzbox sent">' + s + '</div>',
    rev: '<div class="pzbox sent">' + s + '<small>' + parts.join(' + ') + ' = ' + k + '</small></div>',
    readMs: 3500, openMs: 35000 };
};

var PZ_KINDS = ['count', 'arrows', 'odd', 'memWords', 'memNums', 'memColors', 'stroop', 'chain', 'letters'];
