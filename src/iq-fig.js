/* ---------- أنماط الذكاء ودقة الملاحظة المرسومة (تُولَّد عشوائياً) ----------
   كل مولِّد يأخذ درجة الصعوبة d (0 أخف، 3 للسؤال الذهبي) ويعيد:
   {c, q, o[4], ok, vis, rev, why, pre, hide, readMs, dbg}  ·  why: شرح قصير يظهر عند كشف الجواب  ·  dbg: معطيات تعيد الاختبارات حساب الجواب منها */
var FW = 960, FH = 320;
var SHN = { tri: 'المثلث', sq: 'المربع', cir: 'الدائرة', star: 'النجمة', dia: 'المعيّن', hex: 'السداسي' };
function shn(k) { return tr(SHN[k]); }      /* اسم الشكل باللغة المختارة؛ SHN نفسه يبقى عربياً لأنه مفتاح الجمل الكاملة */
var DARK = ['#c8341c', '#2a58b0', '#1f7a57', '#8a5a00', '#0d1f24', '#7a3fb0'];
var CREAM = '#fbf1d9';

function ri(a, b) { return a + rnd(b - a + 1); }
function LT(s) { return '\u202A' + s + '\u202C'; }
function fig(body, cls) { return '<div class="pzbox fig' + (cls ? ' ' + cls : '') + '"><svg class="pzsvg" viewBox="0 0 ' + FW + ' ' + FH + '" xmlns="http://www.w3.org/2000/svg">' + body + '</svg></div>'; }
function tx(x, y, s, size, fill, extra) {
  return '<text x="' + f1(x) + '" y="' + f1(y + size * 0.35) + '" font-size="' + size + '" text-anchor="middle" font-family="Lalezar,Alexandria,sans-serif" fill="' + (fill || INK) + '"' + (extra || '') + '>' + s + '</text>';
}
function ln(x1, y1, x2, y2, w, col, extra) {
  return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" stroke="' + (col || INK) + '" stroke-width="' + (w || 6) + '" stroke-linecap="round"' + (extra || '') + '/>';
}
function grp(x, y, rot, fill, body, extra) {
  return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ')' + (rot ? ' rotate(' + rot + ')' : '') + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"' + (extra || '') + '>' + body + '</g>';
}
function badge(x, y, n) { return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="24" fill="' + INK + '"/>' + tx(x, y, n, 32, CREAM); }
/* الجواب مع ثلاثة أعداد أخرى مرتبة تصاعدياً. موضع الجواب بين الاختيارات عشوائي حتى لا يُستدل عليه من ترتيبه؛
   الفخ الأول يبقى دائماً، وبقية الأفخاخ تدخل ما وافقت الموضع، ثم أعداد قريبة بخطوة step. */
function optN(v, traps, min, step) {
  var lo = [], hi = [], o = [v], i, x, r, k;
  if (min === undefined) min = 0;
  step = step || 1;
  for (i = 0; traps && i < traps.length; i++) { x = traps[i]; if (x === Math.round(x) && x >= min && x !== v && lo.indexOf(x) < 0 && hi.indexOf(x) < 0) (x < v ? lo : hi).push(x); }
  r = traps && traps.length && lo.indexOf(traps[0]) >= 0 ? [1, 2, 3, 3][rnd(4)] : traps && traps.length && hi.indexOf(traps[0]) >= 0 ? [0, 0, 1, 2][rnd(4)] : rnd(4);      /* r: كم اختياراً تحت الجواب */
  for (i = 0; i < lo.length && o.length - 1 < r; i++) o.push(lo[i]);
  for (k = 1; o.length - 1 < r; k++) { x = v - k * step; if (x < min) break; if (o.indexOf(x) < 0) o.push(x); }
  for (i = 0; i < hi.length && o.length < 4; i++) o.push(hi[i]);
  for (k = 1; o.length < 4; k++) { x = v + k * step; if (o.indexOf(x) < 0) o.push(x); }
  o.sort(function (a, b) { return a - b; });
  return { o: o.map(String), ok: o.indexOf(v) };
}
/* الجواب مع ثلاثة نصوص أخرى مختلفة، بترتيب عشوائي */
function optS(right, wrong) {
  var o = [right], i;
  for (i = 0; i < wrong.length && o.length < 4; i++) if (o.indexOf(wrong[i]) < 0) o.push(wrong[i]);
  o = shuffle(o);
  return { o: o, ok: o.indexOf(right) };
}

/* ===== فروق بين صورتين ===== */
PZ.diff = function (d) {
  var cols = 5, rows = 3, n = cols * rows, K = d >= 2 ? ri(4, 7) : ri(2, 5), A = [], B = [], idx = [], i, j, c, t, w, kinds = [0, 0, 0], kn = [tr('شكل تبدّل'), tr('لون تغيّر'), tr('مثلث انقلب')];
  for (i = 0; i < n; i++) { A.push({ s: rnd(4), c: rnd(4), r: 0 }); idx.push(i); }
  idx = shuffle(idx).slice(0, K);
  for (i = 0; i < n; i++) B.push({ s: A[i].s, c: A[i].c, r: 0, hit: 0 });
  for (j = 0; j < K; j++) {
    c = B[idx[j]]; c.hit = 1; t = rnd(3);
    if (t === 0 && PSHP[c.s].k === 'tri') { c.r = 180; kinds[2]++; }
    else if (t === 1) { c.s = (c.s + 1 + rnd(3)) % 4; kinds[0]++; }
    else { c.c = (c.c + 1 + rnd(3)) % 4; kinds[1]++; }
  }
  function panel(list, x0, mark) {
    var out = '', k, x, y, it;
    for (k = 0; k < n; k++) {
      it = list[k]; x = x0 + (k % cols) * 88 + 44; y = Math.floor(k / cols) * 100 + 60;
      if (mark && B[k].hit) out += '<circle cx="' + x + '" cy="' + y + '" r="45" fill="none" stroke="' + INK + '" stroke-width="5" stroke-dasharray="9 7"/>';
      out += grp(x, y, it.r, PCOL[it.c].hex, shapeBody(PSHP[it.s].k, 29), mark && !B[k].hit ? ' opacity="0.22"' : '');
    }
    return out;
  }
  function draw(mark) { return fig(panel(A, 500, mark) + ln(480, 16, 480, 304, 6, INK, ' stroke-dasharray="2 14"') + panel(B, 20, mark)); }
  w = win4(K, 1);
  return { c: tr('دقة ملاحظة'), q: tr('كم فرقاً بين الصورتين؟'), o: w.o, ok: w.ok, vis: draw(0), rev: draw(1), dbg: { A: A, B: B },
    xp: TF('عدد الفروق {0}. أنواعها: {1}', K, kn.map(function (x, i) { return kinds[i] ? x + ' (' + kinds[i] + ')' : ''; }).filter(function (x) { return x; }).join((tr('،') + ' '))) + '.' };
};

/* ===== بناء من المكعبات: كل عمود لا يعلو ما خلفه، فالصورة تحدد الارتفاعات كلها ===== */
PZ.cubes = function (d) {
  var a = d >= 3 ? 4 : 3, b = d >= 2 ? 4 : 3, c = d >= 2 ? 4 : 3, lo = [8, 8, 14, 22][d], hi = [14, 16, 26, 38][d],
    pal = pick([['#a9cdff', '#3f7ef0', '#2a58b0'], ['#ffb9ad', '#e8472b', '#a83220'], ['#a8ebd0', '#2fae7d', '#1f7a57'], ['#fff0a8', '#f4b62b', '#b9851a']]),
    h, i, j, k, S, hid, guard = 0, A, B, ox, oy, w;
  do {
    h = []; S = 0; hid = 0;
    for (i = 0; i < a; i++) {
      h.push([]);
      for (j = 0; j < b; j++) {
        k = Math.min(i ? h[i - 1][j] : c, j ? h[i][j - 1] : c);
        if (i || j) k = Math.max(0, k - (rnd(5) < 2 ? 1 : 0) - (rnd(6) === 0 ? 1 : 0));
        h[i].push(k); S += k;
      }
    }
    for (i = 0; i < a - 1; i++) for (j = 0; j < b - 1; j++) for (k = 0; k < h[i][j] - 1; k++) if (h[i + 1][j] > k && h[i][j + 1] > k) hid++;
  } while ((S < lo || S > hi || hid < (d >= 2 ? 2 : 1)) && ++guard < 500);
  A = Math.min(46, Math.floor(280 / ((a + b) / 2 + c))); B = A / 2;
  ox = FW / 2 - (a - b) * A / 2; oy = 22 + c * A;
  function P(x, y, z) { return f1(ox + (x - y) * A) + ',' + f1(oy + (x + y) * B - z * A); }
  function draw(mark) {
    var s = '', t = '', x, y, z, hh;
    for (x = 0; x < a; x++) for (y = 0; y < b; y++) {
      hh = h[x][y];
      if (!hh) continue;
      for (z = y + 1 < b ? h[x][y + 1] : 0; z < hh; z++) s += '<polygon points="' + P(x, y + 1, z + 1) + ' ' + P(x + 1, y + 1, z + 1) + ' ' + P(x + 1, y + 1, z) + ' ' + P(x, y + 1, z) + '" fill="' + pal[1] + '"/>';
      for (z = x + 1 < a ? h[x + 1][y] : 0; z < hh; z++) s += '<polygon points="' + P(x + 1, y, z + 1) + ' ' + P(x + 1, y + 1, z + 1) + ' ' + P(x + 1, y + 1, z) + ' ' + P(x + 1, y, z) + '" fill="' + pal[2] + '"/>';
      s += '<polygon points="' + P(x, y, hh) + ' ' + P(x + 1, y, hh) + ' ' + P(x + 1, y + 1, hh) + ' ' + P(x, y + 1, hh) + '" fill="' + pal[0] + '"/>';
      if (mark) t += tx(ox + (x - y) * A, oy + (x + y + 1) * B - hh * A, hh, Math.round(A * 0.72));
    }
    return fig('<g stroke="' + INK + '" stroke-width="3" stroke-linejoin="round">' + s + '</g>' + t);
  }
  w = optN(S, [S - hid, S + 1, S - 1], 1);
  return { c: tr('ذكاء بصري'), q: tr('كم مكعباً في هذا البناء؟ عُدّ المخفيّ منها أيضاً.'), o: w.o, ok: w.ok, vis: draw(0), rev: draw(1), why: TF('الرقم على كل عمود ارتفاعه، والمجموع {0}', S), dbg: { h: h } };
};

/* ===== عدّ المثلثات والمربعات والمستطيلات في شكل مقسَّم =====
   المثلث: خطوط مائلة من القمة، وخطوط أفقية بعضها لا يمتد على العرض كله. كل مثلث يحدّه خطان مائلان وخط أفقي يصل بينهما. */
PZ.tri = function (d) {
  var s = [ri(2, 3), ri(3, 4), ri(4, 5), ri(4, 6)][d], nl = [1, ri(1, 2), 2, 3][d], lines = [], i, a, b, k, v = s * (s + 1) / 2, parts = [s * (s + 1) / 2], cells = s,
    ax = 480, ay = 20, by = 300, hw = 290, body, t, w;
  for (i = 0; i < nl; i++) {
    if (s < 3 || rnd(3) === 0) { a = 0; b = s; } else { k = ri(1, s - 1); a = rnd(s - k + 1); b = a + k; }
    lines.push([a, b]); k = b - a; v += k * (k + 1) / 2; parts.push(k * (k + 1) / 2); cells += k;
  }
  parts = [parts[0]].concat(parts.slice(1).reverse());      /* الخطوط تُرسم من الأعلى إلى الأسفل، والشرح يعدّها من الأسفل: القاعدة أولاً ثم ما فوقها */
  body = '<polygon points="' + ax + ',' + ay + ' ' + (ax + hw) + ',' + by + ' ' + (ax - hw) + ',' + by + '" fill="#ffe9a6" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/>';
  for (i = 1; i < s; i++) body += ln(ax, ay, ax - hw + i * 2 * hw / s, by, 5);
  for (i = 0; i < nl; i++) { t = (i + 1) / (nl + 1); body += ln(ax - hw * t + lines[i][0] * 2 * hw * t / s, ay + (by - ay) * t, ax - hw * t + lines[i][1] * 2 * hw * t / s, ay + (by - ay) * t, 5); }
  w = optN(v, [cells, v - 1, v + s], 1);
  return { c: tr('دقة ملاحظة'), q: tr('كم مثلثاً في هذا الشكل؟ عُدّ الصغير والكبير.'), o: w.o, ok: w.ok, vis: fig(body),
    why: TF('كل مثلث يحدّه خطان مائلان وخط أفقي. نعدّ عند كل خط أفقي من الأسفل: {0}', LT(parts.join(' + ') + ' = ' + v)), dbg: { s: s, lines: lines } };
};
/* الشبكة: حدودها كاملة، وبعض خطوطها الداخلية محذوف. المربع أو المستطيل يُحسب إذا كانت حدوده الأربعة مرسومة كاملة. */
function gridMake(m, n, rm) {
  var H = [], V = [], x, y, cand = [], c;
  for (y = 0; y <= n; y++) { H.push([]); for (x = 0; x < m; x++) { H[y].push(1); if (y > 0 && y < n) cand.push([0, y, x]); } }
  for (x = 0; x <= m; x++) { V.push([]); for (y = 0; y < n; y++) { V[x].push(1); if (x > 0 && x < m) cand.push([1, x, y]); } }
  cand = shuffle(cand).slice(0, rm);
  for (c = 0; c < cand.length; c++) if (cand[c][0]) V[cand[c][1]][cand[c][2]] = 0; else H[cand[c][1]][cand[c][2]] = 0;
  return { m: m, n: n, H: H, V: V };
}
function gridCount(g, squares) {
  var by = {}, tot = 0, x1, x2, y1, y2, x, y, full;
  for (x1 = 0; x1 < g.m; x1++) for (x2 = x1 + 1; x2 <= g.m; x2++) for (y1 = 0; y1 < g.n; y1++) for (y2 = y1 + 1; y2 <= g.n; y2++) {
    if (squares && x2 - x1 !== y2 - y1) continue;
    full = true;
    for (x = x1; x < x2 && full; x++) if (!g.H[y1][x] || !g.H[y2][x]) full = false;
    for (y = y1; y < y2 && full; y++) if (!g.V[x1][y] || !g.V[x2][y]) full = false;
    if (full) { tot++; by[x2 - x1] = (by[x2 - x1] || 0) + 1; }
  }
  return { tot: tot, by: by };
}
function gridFig(g) {
  var z = Math.min(86, Math.floor(284 / g.n), Math.floor(780 / g.m)), x0 = FW / 2 - g.m * z / 2, y0 = FH / 2 - g.n * z / 2, x, y,
    body = '<rect x="' + x0 + '" y="' + y0 + '" width="' + (g.m * z) + '" height="' + (g.n * z) + '" fill="#cfe8ff" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/>';
  for (y = 1; y < g.n; y++) for (x = 0; x < g.m; x++) if (g.H[y][x]) body += ln(x0 + x * z, y0 + y * z, x0 + (x + 1) * z, y0 + y * z, 5);
  for (x = 1; x < g.m; x++) for (y = 0; y < g.n; y++) if (g.V[x][y]) body += ln(x0 + x * z, y0 + y * z, x0 + x * z, y0 + (y + 1) * z, 5);
  return fig(body);
}
PZ.sq = function (d) {
  var p = pick([[[2, 2], [3, 2]], [[3, 3], [4, 2], [4, 3]], [[4, 3], [3, 3], [5, 3], [4, 4]], [[4, 4], [5, 3], [5, 4]]][d]), g, c, parts = [], k, w, guard = 0;
  do { g = gridMake(p[0], p[1], [ri(0, 1), ri(0, 2), ri(1, 3), ri(2, 4)][d]); c = gridCount(g, 1); } while (c.tot < 3 && ++guard < 20);
  for (k = 1; k <= Math.min(g.m, g.n); k++) if (c.by[k]) parts.push(TF('{0}: {1}', LT(k + '×' + k), c.by[k]));
  w = optN(c.tot, [g.m * g.n, c.tot - 1, c.tot + 2], 1);
  return { c: tr('دقة ملاحظة'), q: tr('كم مربعاً في هذا الشكل؟ عُدّ المربعات بكل الأحجام.'), o: w.o, ok: w.ok, vis: gridFig(g), why: TF('مربعات حدودها مرسومة كاملة: {0}، والمجموع {1}', parts.join((tr('،') + ' ')), c.tot), dbg: { g: g } };
};
PZ.rect = function (d) {
  var p = pick([[[2, 1]], [[3, 1], [2, 2], [4, 1], [3, 2]], [[3, 2], [4, 2], [5, 1], [3, 3]], [[3, 3], [4, 2], [4, 3]]][d]), g, c, w, guard = 0;
  do { g = gridMake(p[0], p[1], [0, ri(0, 1), ri(0, 2), ri(1, 3)][d]); c = gridCount(g, 0); } while (c.tot < 4 && ++guard < 20);
  w = optN(c.tot, [g.m * g.n, gridCount(g, 1).tot, c.tot + 2], 1);
  return { c: tr('دقة ملاحظة'), q: tr('كم مستطيلاً في هذا الشكل؟ المربع مستطيل أيضاً.'), o: w.o, ok: w.ok, vis: gridFig(g), why: TF('كل مستطيل حدوده الأربعة مرسومة كاملة يُحسب، صغيراً كان أو كبيراً: المجموع {0}', c.tot), dbg: { g: g } };
};

/* ===== العدد الغائب والعدد المكرر ===== */
PZ.missnum = function (d) {
  var N = d ? 30 : 20, rows = N / 10, x = ri(2, N - 1), list = [], i, cw = 94, ch = 300 / rows, body = '', cx, cy, c, o;
  for (i = 1; i <= N; i++) if (i !== x) list.push(i);
  list = shuffle(list); list.splice(rnd(N), 0, 0);      /* 0 = خانة فارغة */
  for (i = 0; i < N; i++) if (list[i]) {
    cx = 10 + (i % 10) * cw + cw / 2 + ri(-10, 10); cy = 10 + Math.floor(i / 10) * ch + ch / 2 + ri(-9, 9);
    body += tx(cx, cy, list[i], d ? 50 : 60, pick(DARK), ' transform="rotate(' + ri(-20, 20) + ' ' + cx + ' ' + cy + ')"');
  }
  c = shuffle([x - 2, x - 1, x + 1, x + 2, x + 10, x - 10].filter(function (y) { return y >= 1 && y <= N; })).slice(0, 3);
  o = [x].concat(c); o.sort(function (p, q) { return p - q; });
  return { c: tr('دقة ملاحظة'), q: TF('عدد واحد من 1 إلى {0} غائب عن الصورة. ما هو؟', N), o: o.map(String), ok: o.indexOf(x), vis: fig(body), why: TF('العدد الغائب هو {0}', x), dbg: { list: list, N: N } };
};
PZ.dupnum = function (d) {
  var n = d ? 29 : 23, cols = d ? 10 : 8, nums = [], x, i, list, jit = [], cw = 940 / cols, o;
  while (nums.length < n) { x = ri(11, 99); if (nums.indexOf(x) < 0) nums.push(x); }
  x = nums[0]; list = shuffle(nums.concat([x]));
  for (i = 0; i < list.length; i++) jit.push([ri(-10, 10), ri(-9, 9), ri(-18, 18), pick(DARK)]);
  function draw(mark) {
    var s = '', k, cx, cy;
    for (k = 0; k < list.length; k++) {
      cx = 10 + (k % cols) * cw + cw / 2 + jit[k][0]; cy = 10 + Math.floor(k / cols) * 100 + 50 + jit[k][1];
      if (mark && list[k] === x) s += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="44" fill="#ffe55e" stroke="' + INK + '" stroke-width="5"/>';
      s += tx(cx, cy, list[k], d ? 48 : 54, jit[k][3], ' transform="rotate(' + jit[k][2] + ' ' + f1(cx) + ' ' + f1(cy) + ')"' + (mark && list[k] !== x ? ' opacity="0.3"' : ''));
    }
    return fig(s);
  }
  o = [x].concat(shuffle(nums.slice(1)).slice(0, 3)); o.sort(function (p, q) { return p - q; });
  return { c: tr('دقة ملاحظة'), q: tr('عدد واحد ظهر في الصورة مرتين. ما هو؟'), o: o.map(String), ok: o.indexOf(x), vis: draw(0), rev: draw(1), dbg: { list: list },
    xp: TF('العدد {0} كُتب في الصورة مرتين، وكل عدد آخر كُتب مرة واحدة.', x) };
};

/* ===== مجموع الأعداد بلون محدد ===== */
PZ.sumcol = function (d) {
  var C = rnd(4), k = d ? 4 : 3, n = 12, items = [], i, S = 0, parts = [], w;
  for (i = 0; i < n; i++) items.push({ c: i < k ? C : (C + 1 + rnd(3)) % 4, v: ri(1, 9) });
  for (i = 0; i < k; i++) { S += items[i].v; parts.push(items[i].v); }
  items = shuffle(items);
  function draw(mark) {
    var s = '', j, cx, cy, it;
    for (j = 0; j < n; j++) {
      it = items[j]; cx = 80 + (j % 6) * 160; cy = 85 + Math.floor(j / 6) * 150;
      s += '<g' + (mark && it.c !== C ? ' opacity="0.22"' : '') + '><circle cx="' + cx + '" cy="' + cy + '" r="56" fill="' + PCOL[it.c].hex + '" stroke="' + INK + '" stroke-width="5"/>' + tx(cx, cy, it.v, 64, it.c === 2 ? INK : CREAM) + '</g>';
    }
    return fig(s);
  }
  w = optN(S, [], 1);
  return { c: tr('تركيز'), q: tr('ما مجموع الأعداد داخل الدوائر ال' + PCOL[C].f + '؟'), o: w.o, ok: w.ok, vis: draw(0), rev: draw(1), why: LT(parts.join(' + ') + ' = ' + S), dbg: { items: items, C: C } };
};

/* ===== الأكثر عدداً: شكل أو لون ===== */
PZ.mode = function (d) {
  var byShape = rnd(2), cnt = shuffle(d ? [11, 10, 10, 9] : [12, 10, 9, 9]), raw = [], cells = [], i, j, best = 0, names, parts = [];
  for (i = 0; i < 4; i++) { if (cnt[i] > cnt[best]) best = i; for (j = 0; j < cnt[i]; j++) raw.push(i); }
  raw = shuffle(raw);
  for (i = 0; i < 40; i++) cells.push({ body: shapeBody(PSHP[byShape ? raw[i] : rnd(4)].k, 31), fill: PCOL[byShape ? rnd(4) : raw[i]].hex, rot: rnd(12) * 30, dx: rnd(15) - 7, dy: rnd(13) - 6, hit: raw[i] === best ? 1 : 0 });
  names = byShape ? [tr('المثلث'), tr('المربع'), tr('الدائرة'), tr('النجمة')] : [tr('الأحمر'), tr('الأزرق'), tr('الأصفر'), tr('الأخضر')];
  for (i = 0; i < 4; i++) parts.push(names[i] + ' ' + cnt[i]);
  return { kind: 'count', c: tr('دقة ملاحظة'), q: byShape ? tr('أي شكل هو الأكثر عدداً في الصورة؟') : tr('أي لون هو الأكثر ظهوراً في الصورة؟'), o: names, ok: best,
    vis: '<div class="pzbox">' + gridSvg(cells, 10, 4, 0) + '</div>', rev: '<div class="pzbox">' + gridSvg(cells, 10, 4, 1) + '</div>', why: parts.join((tr('،') + ' ')), dbg: { cnt: cnt } };
};

/* ===== تتبّع الخطوط والجسور ===== */
PZ.amida = function (d) {
  var n = d >= 2 ? 5 : 4, R = d <= 1 ? ri(6, 8) : d === 2 ? ri(9, 11) : ri(12, 14), need = d <= 1 ? 2 : 4, ys = [], xs = [], g, i, k, a, cur, hops, path, guard = 0, labs = [], drop, x0 = 850, x1 = 110;
  for (i = 0; i < n; i++) ys.push(44 + i * 232 / (n - 1));
  for (k = 0; k < R; k++) xs.push(790 - k * 620 / (R - 1));
  do {
    g = [];
    for (k = 0; k < R; k++) { do { i = rnd(n - 1); } while (k && i === g[k - 1]); g.push(i); }
    a = rnd(n); cur = a; hops = 0; path = [[x0, ys[cur]]];
    for (k = 0; k < R; k++) {
      if (g[k] === cur) { path.push([xs[k], ys[cur]]); cur++; path.push([xs[k], ys[cur]]); hops++; }
      else if (g[k] === cur - 1) { path.push([xs[k], ys[cur]]); cur--; path.push([xs[k], ys[cur]]); hops++; }
    }
    path.push([x1, ys[cur]]);
  } while (hops < need && ++guard < 200);
  function draw(mark) {
    var s = '', j;
    for (j = 0; j < n; j++) s += ln(x0, ys[j], x1, ys[j], 6);
    for (j = 0; j < R; j++) s += ln(xs[j], ys[g[j]], xs[j], ys[g[j] + 1], 6);
    if (mark) s += '<polyline points="' + path.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '" fill="none" stroke="#e8472b" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>';
    for (j = 0; j < n; j++) {
      s += badge(x0 + 44, ys[j], j + 1);
      s += j === cur ? grp(x1 - 42, ys[j], 0, '#f4b62b', shapeBody('star', 25)) : '<circle cx="' + (x1 - 20) + '" cy="' + f1(ys[j]) + '" r="8" fill="' + INK + '"/>';
    }
    return fig(s);
  }
  for (i = 0; i < n; i++) labs.push(i + 1);
  if (n > 4) { do { drop = rnd(n); } while (drop === a); labs.splice(drop, 1); }
  return { c: tr('تركيز'), q: tr('كل رقم يسير على خطه من اليمين إلى اليسار، وكلما صادف جسراً عبره إلى الخط الآخر. أي رقم يصل إلى النجمة؟'),
    o: labs.map(String), ok: labs.indexOf(a + 1), vis: draw(0), rev: draw(1), dbg: { n: n, g: g, a: a, e: cur },
    xp: TF('الأسهل أن تبدأ من النجمة وتتبع الخط رجوعاً نحو اليمين، فتصل إلى الرقم {0}. عدد الجسور في طريقه: {1}', (a + 1), hops) + '.' };
};

/* ===== الشكل المقلوب بين أشكال مدوَّرة ===== */
function polyNorm(c) {
  var mx = 99, my = 99, i, o = [];
  for (i = 0; i < c.length; i++) { if (c[i][0] < mx) mx = c[i][0]; if (c[i][1] < my) my = c[i][1]; }
  for (i = 0; i < c.length; i++) o.push([c[i][0] - mx, c[i][1] - my]);
  o.sort(function (p, q) { return p[1] - q[1] || p[0] - q[0]; });
  return o;
}
function polyRot(c) { return polyNorm(c.map(function (p) { return [-p[1], p[0]]; })); }
function polyFlip(c) { return polyNorm(c.map(function (p) { return [-p[0], p[1]]; })); }
PZ.rotodd = function (d) {
  var m = d <= 1 ? ri(4, 5) : d === 2 ? ri(5, 6) : ri(6, 7), base, R, M, keys, i, j, good, guard = 0, shapes = [], odd = rnd(4), rots, col = pick(PCOL).hex, z = 40, p, q, c, has;
  do {
    base = [[0, 0]];
    while (base.length < m) {
      p = pick(base); q = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); c = [p[0] + q[0], p[1] + q[1]]; has = false;
      for (j = 0; j < base.length; j++) if (base[j][0] === c[0] && base[j][1] === c[1]) has = true;
      if (!has) base.push(c);
    }
    base = polyNorm(base);
    R = [base]; for (i = 0; i < 3; i++) R.push(polyRot(R[i]));
    M = [polyFlip(base)]; for (i = 0; i < 3; i++) M.push(polyRot(M[i]));
    keys = {}; good = true;
    for (i = 0; i < 4; i++) { if (keys[R[i].join(';')]) good = false; keys[R[i].join(';')] = 1; }
    for (i = 0; i < 4; i++) if (keys[M[i].join(';')]) good = false;
    for (i = 0; i < base.length; i++) if (base[i][0] > 3 || base[i][1] > 3) good = false;
  } while (!good && ++guard < 500);
  rots = shuffle([0, 1, 2, 3]);
  for (i = 0; i < 4; i++) shapes.push(i === odd ? M[rnd(4)] : R[rots.pop()]);
  function draw(mark) {
    var s = '', k, t, cx, w, h, cells;
    for (k = 0; k < 4; k++) {
      cells = shapes[k]; cx = RTL ? 840 - k * 240 : 120 + k * 240; w = 0; h = 0;      /* الشكل 1 أول ما يُقرأ: على اليمين في العربية، وعلى اليسار في غيرها */
      for (t = 0; t < cells.length; t++) { if (cells[t][0] + 1 > w) w = cells[t][0] + 1; if (cells[t][1] + 1 > h) h = cells[t][1] + 1; }
      s += '<g' + (mark && k !== odd ? ' opacity="0.25"' : '') + ' fill="' + col + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round">';
      for (t = 0; t < cells.length; t++) s += '<rect x="' + f1(cx - w * z / 2 + cells[t][0] * z) + '" y="' + f1(186 - h * z / 2 + cells[t][1] * z) + '" width="' + z + '" height="' + z + '"/>';
      s += '</g>' + badge(cx, 38, k + 1);
    }
    return fig(s);
  }
  return { c: tr('ذكاء بصري'), q: tr('ثلاثة من هذه الأشكال شكلٌ واحد دُوِّر، والرابع صورته في المرآة. أيّها المختلف؟'), o: [tr('الشكل 1'), tr('الشكل 2'), tr('الشكل 3'), tr('الشكل 4')], ok: odd,
    vis: draw(0), rev: draw(1), why: TF('الشكل {0} لا ينطبق على البقية مهما دوّرته', (odd + 1)), dbg: { shapes: shapes, odd: odd } };
};

/* ===== الساعة: في المرآة، وبعد مدة ===== */
function clockSvg(cx, cy, r, t) {
  var s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fff8e6" stroke="' + INK + '" stroke-width="8"/>', i, a, l, ha = ((t / 60) % 12) * 30 * Math.PI / 180, ma = (t % 60) * 6 * Math.PI / 180;
  for (i = 0; i < 12; i++) {
    a = i * 30 * Math.PI / 180; l = i % 3 ? 13 : 25;
    s += ln(cx + Math.sin(a) * (r - 9 - l), cy - Math.cos(a) * (r - 9 - l), cx + Math.sin(a) * (r - 9), cy - Math.cos(a) * (r - 9), i % 3 ? 5 : 9);
  }
  s += ln(cx, cy, cx + Math.sin(ha) * r * 0.5, cy - Math.cos(ha) * r * 0.5, 13) + ln(cx, cy, cx + Math.sin(ma) * r * 0.78, cy - Math.cos(ma) * r * 0.78, 7, '#c8341c');
  return s + '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="' + INK + '"/>';
}
function hm(t) { var h, m; t = ((t % 720) + 720) % 720; h = Math.floor(t / 60); m = t % 60; return (h || 12) + ':' + (m < 10 ? '0' : '') + m; }
function timeOpts(right, cands) {
  var o = [hm(right)], i;
  for (i = 0; i < cands.length && o.length < 4; i++) if (o.indexOf(hm(cands[i])) < 0) o.push(hm(cands[i]));
  o = shuffle(o);
  return { o: o, ok: o.indexOf(hm(right)) };
}
PZ.clockmir = function (d) {
  var t, mt, w, guard = 0;
  do { t = d >= 3 ? ri(1, 143) * 5 : ri(1, 47) * 15; mt = (720 - t) % 720; } while ((Math.abs(t - mt) < 45 || t % 360 === 0) && ++guard < 100);
  w = timeOpts(t, [mt, t + 60, mt + 60, t - 60, t + 30, mt - 60]);
  return { c: tr('ذكاء بصري'), q: tr('هذه ساعة كما تظهر في المرآة. كم الوقت الحقيقي؟'), o: w.o, ok: w.ok,
    vis: fig('<rect x="290" y="6" width="380" height="308" rx="26" fill="#cfe8ee" stroke="' + INK + '" stroke-width="6"/>' + clockSvg(480, 160, 136, mt)),
    rev: fig('<rect x="110" y="6" width="340" height="308" rx="26" fill="#cfe8ee" stroke="' + INK + '" stroke-width="6"/>' + clockSvg(280, 160, 130, mt) + ln(480, 160, 520, 160, 8) + clockSvg(690, 160, 130, t)),
    why: TF('في المرآة تبدو {0}، والوقت الحقيقي {1}', LT(hm(mt)), LT(hm(t))), dbg: { t: t, shown: mt } };
};
PZ.clockadd = function (d) {
  var t0, dh = ri(1, 3), dm, res, w, guard = 0;
  do { t0 = ri(0, 143) * 5; dm = d ? pick([35, 40, 45, 50, 55]) : pick([10, 15, 20, 25]); } while (((t0 % 60) + dm >= 60) !== !!d && ++guard < 200);
  res = t0 + dh * 60 + dm;
  w = timeOpts(res, [res - 60, res + 60, res + 10, res - 10, res + 30]);
  return { c: tr('تركيز'), q: TF('الساعة الآن كما في الصورة. كم تصير بعد {0} و{1}؟', TN('hrs', dh), TN('mins', dm)), o: w.o, ok: w.ok,
    vis: fig(clockSvg(480, 160, 140, t0)), why: TF('الساعة الآن {0}، وتصير {1}', LT(hm(t0)), LT(hm(res))), dbg: { t0: t0, add: dh * 60 + dm } };
};

/* ===== النرد: الأوجه التي لا نراها ===== */
function dieSvg(cx, cy, z, v) {
  var u = z * 0.27, P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v], i,
    s = '<rect x="' + (cx - z / 2) + '" y="' + (cy - z / 2) + '" width="' + z + '" height="' + z + '" rx="' + (z * 0.16) + '" fill="#fff8e6" stroke="' + INK + '" stroke-width="6"/>';
  for (i = 0; i < P.length; i++) s += '<circle cx="' + f1(cx + P[i][0] * u) + '" cy="' + f1(cy + P[i][1] * u) + '" r="' + f1(z * 0.095) + '" fill="' + INK + '"/>';
  return s;
}
PZ.dice = function (d) {
  var n = d === 0 ? 3 : d === 1 ? 4 : 5, all = d >= 2, per = all ? 21 : 7, v = [], i, s = 0, ans, body = '', z = 140, w;
  for (i = 0; i < n; i++) { v.push(ri(1, 6)); s += v[i]; body += dieSvg(FW / 2 + (i - (n - 1) / 2) * 172, 160, z, v[i]); }
  ans = per * n - s;
  w = optN(ans, [s, per * n, ans + 7], 1);
  return { c: tr('ذكاء'), q: all ? tr('نرى من كل نرد وجهه العلوي فقط. ما مجموع نقاط الأوجه الخمسة الأخرى في النردات كلها؟ (مجموع أوجه النرد الواحد 21)')
    : tr('نرى الوجه العلوي لكل نرد. ما مجموع النقاط على الأوجه السفلية الملامسة للطاولة؟ (في النرد كل وجهين متقابلين مجموعهما 7)'),
    o: w.o, ok: w.ok, vis: fig(body), why: LT(per + ' × ' + n + ' − ' + s + ' = ' + ans), dbg: { v: v, all: all } };
};

/* ===== معادلات الأشكال ===== */
function eqFig(rows, mark) {
  var s = '', r, i, t, x, y, row;
  for (r = 0; r < rows.length; r++) {
    row = rows[r]; y = 46 + r * 76;
    for (i = 0; i < row.length; i++) {
      t = row[i]; x = FW / 2 + (i - (row.length - 1) / 2) * 96;
      if (typeof t === 'function') s += t(x, y, mark);
      else if (t === '؟') s += '<circle cx="' + x + '" cy="' + y + '" r="31" fill="#e8472b" stroke="' + INK + '" stroke-width="5"/>' + tx(x, y - 2, QM, 44, CREAM);
      else s += tx(x, y, t, typeof t === 'number' ? 54 : 48);
    }
  }
  return fig(s);
}
PZ.eq = function (d) {
  var sh = shuffle(PSHP).slice(0, 3), co = shuffle(PCOL).slice(0, 3), a, b, c, v, S = [], rows, last, trap, w, guard = 0;
  do { a = ri(2, 9); b = ri(2, 9); c = ri(2, 9); v = d === 0 ? a + b + c : d === 1 ? a * b - c : c + a * b; } while ((a === b || b === c || a === c || v < 2) && ++guard < 100);
  [0, 1, 2].forEach(function (i) { S.push(function (x, y) { return grp(x, y, 0, co[i].hex, shapeBody(sh[i].k, 27)); }); });
  last = d === 0 ? [S[0], '+', S[1], '+', S[2], '=', '؟'] : d === 1 ? [S[0], '×', S[1], '−', S[2], '=', '؟'] : [S[2], '+', S[0], '×', S[1], '=', '؟'];
  trap = d === 2 ? (c + a) * b : d === 1 ? a * (b - c) : a + b;
  rows = [[S[0], '+', S[0], '+', S[0], '=', 3 * a], [S[0], '+', S[1], '+', S[1], '=', a + 2 * b], [S[1], '+', S[2], '+', S[2], '=', b + 2 * c], last];
  w = optN(v, [trap, v + a, v - c], 1);
  return { c: tr('ذكاء'), q: tr('كل شكل يساوي عدداً. ما ناتج السطر الأخير؟'), o: w.o, ok: w.ok, vis: eqFig(rows, 0),
    why: TF(d === 2 ? '{0} {1}، {2} {3}، {4} {5}، والضرب قبل الجمع، فالناتج {6}' : '{0} {1}، {2} {3}، {4} {5}، فالناتج {6}', shn(sh[0].k), a, shn(sh[1].k), b, shn(sh[2].k), c, v), dbg: { a: a, b: b, c: c, d: d } };
};
/* معادلات بخدعة في الرسم: قيمة الرمز تتبع عدد أجزائه، وفي السطر الأخير ينقص جزء من بعض الرموز */
PZ.eqtrick = function (d) {
  var p0 = ri(5, 6), k0 = ri(3, 4), m0 = ri(3, 4), wF = ri(2, 4), wD = ri(2, 3), wB = ri(1, 3), alt = shuffle(['F', 'D', 'B']).slice(0, d >= 3 ? ri(2, 3) : 1),
    p1 = alt.indexOf('F') >= 0 ? p0 - 1 : p0, k1 = alt.indexOf('D') >= 0 ? k0 - 1 : k0, m1 = alt.indexOf('B') >= 0 ? m0 - 1 : m0,
    F = wF * p0, D = wD * k0, B = wB * m0, v = wB * m1 + wF * p1 * wD * k1, col = shuffle(PCOL), parts = [], rows, w;
  function ring(x, y, on) { return on ? '<circle cx="' + x + '" cy="' + y + '" r="37" fill="none" stroke="#e8472b" stroke-width="5" stroke-dasharray="8 6"/>' : ''; }
  function flower(p, hit) {
    return function (x, y, mark) {
      var s = ring(x, y, mark && hit), i, a;
      for (i = 0; i < p; i++) { a = Math.PI * 2 * i / p - Math.PI / 2; s += '<circle cx="' + f1(x + Math.cos(a) * 19) + '" cy="' + f1(y + Math.sin(a) * 19) + '" r="11.5" fill="' + col[0].hex + '" stroke="' + INK + '" stroke-width="3"/>'; }
      return s + '<circle cx="' + x + '" cy="' + y + '" r="9.5" fill="#f4b62b" stroke="' + INK + '" stroke-width="3"/>';
    };
  }
  function box(k, hit) {
    return function (x, y, mark) {
      var P = k === 2 ? [[-11, -11], [11, 11]] : k === 3 ? [[-12, -12], [0, 0], [12, 12]] : [[-11, -11], [11, -11], [-11, 11], [11, 11]], i,
        s = ring(x, y, mark && hit) + '<rect x="' + (x - 27) + '" y="' + (y - 27) + '" width="54" height="54" rx="9" fill="' + col[1].hex + '" stroke="' + INK + '" stroke-width="4"/>';
      for (i = 0; i < P.length; i++) s += '<circle cx="' + (x + P[i][0]) + '" cy="' + (y + P[i][1]) + '" r="6.5" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="2"/>';
      return s;
    };
  }
  function bars(m, hit) {
    return function (x, y, mark) {
      var s = ring(x, y, mark && hit) + '<rect x="' + (x - 31) + '" y="' + (y - 26) + '" width="62" height="52" rx="8" fill="#fff8e6" stroke="' + INK + '" stroke-width="4"/>', i;
      for (i = 0; i < m; i++) s += '<rect x="' + f1(x + (i - (m - 1) / 2) * 13 - 4) + '" y="' + (y - 17) + '" width="8" height="34" rx="2" fill="' + col[2].hex + '" stroke="' + INK + '" stroke-width="2"/>';
      return s;
    };
  }
  rows = [[flower(p0), '+', flower(p0), '+', flower(p0), '=', 3 * F], [flower(p0), '+', box(k0), '+', box(k0), '=', F + 2 * D], [box(k0), '+', bars(m0), '+', bars(m0), '=', D + 2 * B],
    [bars(m1, m1 !== m0), '+', flower(p1, p1 !== p0), '×', box(k1, k1 !== k0), '=', '؟']];
  if (p1 !== p0) parts.push(TF('الزهرة {0} بتلات لا {1}', p1, p0));
  if (k1 !== k0) parts.push(TF('نقاط المربع {0} لا {1}', k1, k0));
  if (m1 !== m0) parts.push(TF('الأعمدة {0} لا {1}', m1, m0));
  w = optN(v, [B + F * D, (wB * m1 + wF * p1) * wD * k1, (B + F) * D], 1);
  return { c: tr('دقة ملاحظة'), q: tr('كل رسم يساوي عدداً. ما ناتج السطر الأخير؟'), o: w.o, ok: w.ok, vis: eqFig(rows, 0), rev: eqFig(rows, 1),
    why: TF('في السطر الأخير {0}؛ والضرب قبل الجمع: {1}', parts.join(tr('، و')), LT((wB * m1) + ' + ' + (wF * p1) + ' × ' + (wD * k1) + ' = ' + v)),
    dbg: { p0: p0, k0: k0, m0: m0, wF: wF, wD: wD, wB: wB, p1: p1, k1: k1, m1: m1 } };
};

/* ===== هرم الأعداد ===== */
PZ.pyramid = function (d) {
  var n = d === 0 || d === 2 ? 3 : 4, hide = d >= 2, base = [], rows, i, r, T, ans, qi = 1, trap = 0, w, guard = 0;
  do {
    base = []; for (i = 0; i < n; i++) base.push(ri(1, hide ? 9 : n === 3 ? 12 : 7));
    rows = [base];
    for (r = 1; r < n; r++) { rows.push([]); for (i = 0; i < n - r; i++) rows[r].push(rows[r - 1][i] + rows[r - 1][i + 1]); }
    T = rows[n - 1][0];
  } while (T > 99 && ++guard < 50);
  if (hide) { ans = base[qi]; for (i = 0; i < n; i++) if (i !== qi) trap += base[i]; trap = T - trap; } else { ans = T; for (i = 0; i < n; i++) trap += base[i]; }
  function draw(full) {
    var s = '', rr, k, x, y, bw = 150, bh = n === 3 ? 84 : 66, isQ, show, val;
    for (rr = 0; rr < n; rr++) for (k = 0; k < rows[rr].length; k++) {
      x = FW / 2 + (k - (rows[rr].length - 1) / 2) * bw; y = FH - 26 - rr * bh - bh / 2; val = rows[rr][k];
      isQ = hide ? (rr === 0 && k === qi) : rr === n - 1;
      show = full || (hide ? (rr === n - 1 || rr === 0) : rr === 0);
      s += '<rect x="' + (x - bw / 2 + 4) + '" y="' + (y - bh / 2 + 4) + '" width="' + (bw - 8) + '" height="' + (bh - 8) + '" rx="10" fill="' + (isQ ? '#e8472b' : '#ffe9a6') + '" stroke="' + INK + '" stroke-width="5"/>';
      if (isQ) s += tx(x, y - 2, full ? val : QM, 46, CREAM); else if (show) s += tx(x, y, val, 46);
    }
    return fig(s);
  }
  w = optN(ans, [trap, ans + 2], 1);
  return { c: tr('ذكاء'), q: tr('كل حجر يساوي مجموع الحجرين اللذين تحته. ما العدد مكان علامة الاستفهام؟'), o: w.o, ok: w.ok, vis: draw(0), rev: draw(1), dbg: { base: base, hide: hide, qi: qi },
    xp: TF('صفوف الهرم من الأسفل إلى الأعلى: {0}. {1}', rows.map(function (r) { return LT(r.join(RTL ? ' , ' : ', ')); }).join(RTL ? ' ثم ' : ' | '), (hide ? TF('العدد المجهول في الصف الأسفل هو {0}', ans) + '.' : TF('القمة {0}', T) + '.')) };
};

/* ===== عملية مجهولة: قاعدة واحدة تربط كل سطر ===== */
var OPF = [
  { t: tr('الأول × 2 + الثاني'), f: function (a, b) { return 2 * a + b; }, d: 1 }, { t: tr('الأول + الثاني × 2'), f: function (a, b) { return a + 2 * b; }, d: 1 },
  { t: tr('(الأول + الثاني) × 2'), f: function (a, b) { return (a + b) * 2; }, d: 1 }, { t: tr('الأول × الثاني + 1'), f: function (a, b) { return a * b + 1; }, d: 1 },
  { t: tr('الأول × الثاني \u2212 1'), f: function (a, b) { return a * b - 1; }, d: 1 }, { t: tr('الأول × 3 \u2212 الثاني'), f: function (a, b) { return 3 * a - b; }, d: 1 },
  { t: tr('الأول × الثاني + الأول'), f: function (a, b) { return a * b + a; }, d: 2 }, { t: tr('الأول × الثاني + الثاني'), f: function (a, b) { return a * b + b; }, d: 2 },
  { t: tr('مربع الأول + الثاني'), f: function (a, b) { return a * a + b; }, d: 2 }, { t: tr('الأول + مربع الثاني'), f: function (a, b) { return a + b * b; }, d: 2 },
  { t: tr('(الأول + الثاني) × 3'), f: function (a, b) { return (a + b) * 3; }, d: 2 }, { t: tr('الأول × الثاني + الأول + الثاني'), f: function (a, b) { return a * b + a + b; }, d: 2 },
  { t: tr('مربع الأول \u2212 الثاني'), f: function (a, b) { return a * a - b; }, d: 3 }, { t: tr('الأول × (الأول + الثاني)'), f: function (a, b) { return a * (a + b); }, d: 3 },
  { t: tr('مربع الأول + مربع الثاني'), f: function (a, b) { return a * a + b * b; }, d: 3 }, { t: tr('(الأول \u2212 الثاني) × (الأول + الثاني)'), f: function (a, b) { return (a - b) * (a + b); }, d: 3, gt: 1 },
  { t: tr('الأول × الثاني × 2 \u2212 الأول'), f: function (a, b) { return 2 * a * b - a; }, d: 3 }
];
/* كل قاعدة بسيطة توافق الأمثلة الثلاثة يجب أن تعطي الناتج نفسه في السطر الأخير، وإلا صار للسؤال جوابان */
function operClash(ex, qa, qb, ans) {
  var i, j, p, q, r, fit;
  function test(f) { for (j = 0; j < ex.length; j++) if (f(ex[j][0], ex[j][1]) !== ex[j][2]) return false; return true; }
  for (i = 0; i < OPF.length; i++) if (test(OPF[i].f) && OPF[i].f(qa, qb) !== ans) return true;
  for (p = -3; p <= 4; p++) for (q = -3; q <= 4; q++) for (r = -6; r <= 6; r++) {
    fit = true;
    for (j = 0; j < ex.length; j++) if (p * ex[j][0] + q * ex[j][1] + r !== ex[j][2]) { fit = false; break; }
    if (fit && p * qa + q * qb + r !== ans) return true;
  }
  for (r = -4; r <= 4; r++) {
    if (test(function (a, b) { return a * b + r; }) && qa * qb + r !== ans) return true;
    if (test(function (a, b) { return a * a + b + r; }) && qa * qa + qb + r !== ans) return true;
    if (test(function (a, b) { return a + b * b + r; }) && qa + qb * qb + r !== ans) return true;
    if (test(function (a, b) { return a * b + a + r; }) && qa * qb + qa + r !== ans) return true;
    if (test(function (a, b) { return a * b + b + r; }) && qa * qb + qb + r !== ans) return true;
    if (test(function (a, b) { return a * a + r; }) && qa * qa + r !== ans) return true;
    if (test(function (a, b) { return b * b + r; }) && qb * qb + r !== ans) return true;
  }
  return false;
}
PZ.oper = function (d) {
  var list = OPF.filter(function (x) { return x.d === Math.max(1, d); }), F, ex, i, a, b, qa, qb, ans, used, guard = 0, h, w;
  do {
    F = pick(list); ex = []; used = {};
    while (ex.length < 4) {
      a = ri(2, 9); b = ri(2, 9);
      if (a === b || used['a' + a] || used['b' + b] || (F.gt && a <= b)) continue;
      used['a' + a] = 1; used['b' + b] = 1; ex.push([a, b, F.f(a, b)]);
    }
    qa = ex[3][0]; qb = ex[3][1]; ans = ex[3][2]; ex.pop();
  } while ((ans < 1 || ans > 150 || operClash(ex, qa, qb, ans)) && ++guard < 300);
  function draw(full) {
    h = '<div class="pzbox ops">';
    for (i = 0; i < 3; i++) h += '<span dir="ltr">' + ex[i][0] + ' <i></i> ' + ex[i][1] + ' = ' + ex[i][2] + '</span>';
    return h + '<span dir="ltr" class="q">' + qa + ' <i></i> ' + qb + ' = ' + (full ? ans : QM) + '</span></div>';
  }
  w = optN(ans, [qa * qb, qa + qb, F.f(qb, qa)], 1);
  return { c: tr('ذكاء'), q: tr('المعيّن عملية حسابية مجهولة، وقاعدتها واحدة في كل الأسطر. ما ناتج السطر الأخير؟'), o: w.o, ok: w.ok, vis: draw(0), rev: draw(1),
    why: TF('القاعدة: {0}', F.t), dbg: { ex: ex, qa: qa, qb: qb, t: F.t } };
};

/* ===== المربع المتساوي المجاميع ===== */
PZ.magic = function (d) {
  var M = [[8, 1, 6], [3, 5, 7], [4, 9, 2]], k = ri(0, d ? 12 : 5), mul = d ? ri(1, 2) : 1, ro = shuffle([0, 1, 2]), co = shuffle([0, 1, 2]), g = [], r, c, S = mul * (15 + 3 * k), qr = rnd(3), qc = rnd(3), hr = (qr + 1 + rnd(2)) % 3, w;
  for (r = 0; r < 3; r++) { g.push([]); for (c = 0; c < 3; c++) g[r].push(mul * (M[ro[r]][co[c]] + k)); }
  function draw(full) {
    var s = '', i, j, x, y, z = 92, q, hid;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) {
      x = FW / 2 + (j - 1) * z; y = FH / 2 + (i - 1) * z; q = i === qr && j === qc; hid = i === hr && j === qc;
      s += '<rect x="' + (x - z / 2) + '" y="' + (y - z / 2) + '" width="' + z + '" height="' + z + '" fill="' + (q ? '#e8472b' : '#ffe9a6') + '" stroke="' + INK + '" stroke-width="5"/>';
      if (q) s += tx(x, y - 2, full ? g[i][j] : QM, 48, CREAM); else if (!hid || full) s += tx(x, y, g[i][j], 48);
    }
    return fig(s);
  }
  w = optN(g[qr][qc], [g[hr][qc]], 1);
  return { c: tr('ذكاء'), q: tr('في هذا المربع مجموع كل صف يساوي مجموع كل عمود. ما العدد مكان علامة الاستفهام؟'), o: w.o, ok: w.ok, vis: draw(0), rev: draw(1),
    why: TF('مجموع كل صف وكل عمود {0}', S), dbg: { g: g, qr: qr, qc: qc, hr: hr } };
};

/* ===== المسنّنات: المتلاصقان يدوران في اتجاهين متعاكسين ===== */
function gearPath(cx, cy, phase) {
  var pts = [], i, a, r;
  for (i = 0; i < 48; i++) { a = (i * 7.5 + phase) * Math.PI / 180; r = i % 4 < 2 ? 53 : 39; pts.push(f1(cx + Math.cos(a) * r) + ',' + f1(cy + Math.sin(a) * r)); }
  return pts.join(' ');
}
function spin(cx, cy, cw) {
  var r = 22, a0 = (cw ? -150 : -30) * Math.PI / 180, a1 = (cw ? 60 : 240) * Math.PI / 180, x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r, x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r,
    tx1 = (cw ? -1 : 1) * Math.sin(a1), ty1 = (cw ? 1 : -1) * Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1);
  return '<path d="M' + f1(x0) + ' ' + f1(y0) + ' A' + r + ' ' + r + ' 0 1 ' + (cw ? 1 : 0) + ' ' + f1(x1) + ' ' + f1(y1) + '" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>' +
    '<polygon points="' + f1(x1 + tx1 * 13) + ',' + f1(y1 + ty1 * 13) + ' ' + f1(x1 + nx * 9) + ',' + f1(y1 + ny * 9) + ' ' + f1(x1 - nx * 9) + ',' + f1(y1 - ny * 9) + '" fill="' + INK + '"/>';
}
PZ.gears = function (d) {
  var n = d === 0 ? ri(5, 6) : d === 1 ? ri(7, 8) : ri(9, 11), cols = 9, rows = 3, z = 96, cells, i, p, q, c, has, same, guard = 0, cl = [], w;
  do {
    cells = [[rnd(cols), rnd(rows)]];
    while (cells.length < n) {
      p = pick(cells); q = pick([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]); c = [p[0] + q[0], p[1] + q[1]]; has = c[0] < 0 || c[0] >= cols || c[1] < 0 || c[1] >= rows;
      for (i = 0; i < cells.length; i++) if (cells[i][0] === c[0] && cells[i][1] === c[1]) has = true;
      if (!has) cells.push(c);
    }
    same = 0; for (i = 1; i < n; i++) if ((cells[i][0] + cells[i][1]) % 2 === (cells[0][0] + cells[0][1]) % 2) same++;
  } while ((same < 1 || same > n - 2) && ++guard < 100);
  for (i = 0; i < n; i++) cl.push(i ? PCOL[1 + rnd(3)].hex : PCOL[0].hex);
  function draw(mark) {
    var s = '', k, cx, cy, par, sm;
    for (k = 0; k < n; k++) {
      cx = 48 + cells[k][0] * z + z / 2; cy = 16 + cells[k][1] * z + z / 2; par = (cells[k][0] + cells[k][1]) % 2; sm = par === (cells[0][0] + cells[0][1]) % 2;
      s += '<g' + (mark && !sm ? ' opacity="0.3"' : '') + '><polygon points="' + gearPath(cx, cy, par ? 11.25 : -3.75) + '" fill="' + cl[k] + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
        (k === 0 || mark ? '<circle cx="' + cx + '" cy="' + cy + '" r="31" fill="#fff8e6" stroke="' + INK + '" stroke-width="3"/>' + spin(cx, cy, sm) : '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="' + INK + '"/>') + '</g>';
    }
    return fig(s);
  }
  w = win4(same, 0);
  return { c: tr('ذكاء'), q: tr('المسنّن الأحمر يدور مع عقارب الساعة. كم مسنّناً آخر يدور في الاتجاه نفسه؟'), o: w.o, ok: w.ok, vis: draw(0), rev: draw(1),
    why: tr('كل مسنّنين متلاصقين يدوران في اتجاهين متعاكسين'), dbg: { cells: cells } };
};

/* ===== ذاكرة: أشكال بألوانها ومواضعها ===== */
PZ.memShapes = function (d) {
  var kinds = shuffle(['tri', 'sq', 'cir', 'star', 'dia', 'hex']), n = d === 0 ? 4 : 5, shown = kinds.slice(0, n), cols = [], i, t, body = '', q, w, uniq = [], cnt = [0, 0, 0, 0], x;
  for (i = 0; i < n; i++) { cols.push(rnd(4)); cnt[cols[i]]++; }
  for (i = 0; i < n; i++) { if (cnt[cols[i]] === 1) uniq.push(i); body += grp(FW / 2 + ((n - 1) / 2 - i) * 176, 160, 0, PCOL[cols[i]].hex, shapeBody(shown[i], 64)); }
  t = rnd(uniq.length && n < 6 ? 4 : 3);
  if (t === 0) { x = rnd(n); q = tr('ما لون ' + SHN[shown[x]] + '؟'); w = { o: [tr(PCOL[0].m), tr(PCOL[1].m), tr(PCOL[2].m), tr(PCOL[3].m)], ok: cols[x] }; }
  else if (t === 1) { x = pick(n === 5 ? [0, 2, 4] : [0, n - 1]); q = x === 0 ? tr('أي شكل كان في أقصى اليمين؟') : x === n - 1 ? tr('أي شكل كان في أقصى اليسار؟') : tr('أي شكل كان في الوسط تماماً؟'); w = optS(shn(shown[x]), shuffle(shown.filter(function (s, j) { return j !== x; })).slice(0, 3).map(shn)); }
  else if (t === 2) { q = tr('أي شكل لم يكن في الصورة؟'); w = optS(shn(kinds[n]), shuffle(shown).slice(0, 3).map(shn)); }
  else { x = pick(uniq); q = tr('أي شكل كان لونه ' + PCOL[cols[x]].m + '؟'); w = optS(shn(shown[x]), shuffle(shown.filter(function (s, j) { return j !== x; })).slice(0, 3).map(shn)); }
  return { c: tr('ذاكرة'), pre: tr('احفظ الأشكال بألوانها ومواضعها!'), q: q, o: w.o, ok: w.ok, vis: fig(body), rev: fig(body), hide: 1, readMs: d >= 2 ? 5000 : 6500, dbg: { shown: shown, cols: cols, absent: kinds[n] },
    xp: TF('الأشكال من اليمين إلى اليسار، ولون كل منها بين قوسين: {0}.', (function (a) { return RTL ? a : a.reverse(); })(shown.map(function (s, j) { return shn(s) + ' (' + tr(PCOL[cols[j]].m).toLowerCase() + ')'; })).join(tr('، '))      /* في اللغات اللاتينية تُسرد من اليسار إلى اليمين، وترجمة الجملة تقول ذلك */) + (t === 2 ? ' ' + TF('الشكل الغائب: {0}.', shn(kinds[n])) : '') };
};
/* ذاكرة: أرقام متكررة */
PZ.memDig = function (d) {
  var n = d >= 2 ? 9 : 8, x = rnd(10), k = ri(1, 4), rest = [], seq = [], i, h = '<div class="pzbox digs" dir="ltr">', q, w, absent, cq;
  for (i = 0; i < 10; i++) if (i !== x) rest.push(i);
  rest = shuffle(rest); absent = rest[n - k];
  for (i = 0; i < k; i++) seq.push(x);
  for (i = 0; i < n - k; i++) seq.push(rest[i]);
  seq = shuffle(seq);
  for (i = 0; i < n; i++) h += '<span>' + seq[i] + '</span>';
  h += '</div>';
  cq = rnd(2);      /* 1: كم مرة ظهر الرقم، 0: أي رقم غاب */
  if (cq) { q = TF('كم مرة ظهر الرقم {0}؟', x); w = { o: ['1', '2', '3', '4'], ok: k - 1 }; }
  else { q = tr('أي رقم لم يظهر على الشاشة؟'); w = optS(String(absent), shuffle(seq.filter(function (v, j) { return seq.indexOf(v) === j; })).slice(0, 3).map(String)); }
  return { c: tr('ذاكرة'), pre: tr('احفظ هذه الأرقام جيداً!'), q: q, o: w.o, ok: w.ok, vis: h, rev: h, hide: 1, readMs: 6500, dbg: { seq: seq, x: x, absent: absent },
    xp: TF('الأرقام التي ظهرت: {0}.', LT(seq.join(' '))) + ' ' + (cq ? TF('عدد مرات ظهور الرقم {0}: {1}.', x, k) : TF('الرقم {0} ليس بينها.', absent)) };
};
/* لمحة خاطفة: نقاط ملونة تظهر لحظات */
PZ.flash = function (d) {
  var nc = d ? 3 : 2, cs = shuffle([0, 1, 2, 3]).slice(0, nc), cnt = [], i, j, cellsAll = [], pts = [], T = rnd(nc), w;
  for (i = 0; i < nc; i++) cnt.push(ri(4, d ? 7 : 8));
  for (i = 0; i < 48; i++) cellsAll.push(i);
  cellsAll = shuffle(cellsAll);
  for (i = 0, j = 0; i < nc; i++) for (w = 0; w < cnt[i]; w++, j++) pts.push({ c: cs[i], x: 40 + (cellsAll[j] % 12) * 80 + ri(-14, 14), y: 40 + Math.floor(cellsAll[j] / 12) * 80 + ri(-12, 12) });
  function draw(mark) {
    var s = '', k;
    for (k = 0; k < pts.length; k++) s += '<circle cx="' + pts[k].x + '" cy="' + pts[k].y + '" r="24" fill="' + PCOL[pts[k].c].hex + '" stroke="' + INK + '" stroke-width="5"' + (mark && pts[k].c !== cs[T] ? ' opacity="0.2"' : '') + '/>';
    return fig(s);
  }
  w = win4(cnt[T], 1);
  return { c: tr('دقة ملاحظة'), pre: tr('لمحة خاطفة: نقاط ملوّنة تظهر لحظات ثم تختفي. انتبه لعدد كل لون!'), q: tr('كم نقطة ' + PCOL[cs[T]].f + ' ظهرت؟'), o: w.o, ok: w.ok, vis: draw(0), rev: draw(1), hide: 1, readMs: d ? 4200 : 3600,
    dbg: { pts: pts, c: cs[T] },
    xp: TF('عدد النقاط من كل لون: {0}.', cs.map(function (c, j) { return tr(PCOL[c].m) + ' ' + cnt[j]; }).join(tr('، '))) };
};

/* ===== صناديق وعبارات: واحدة فقط صادقة (أو واحدة فقط كاذبة) ===== */
PZ.truth = function (d) {
  var names = ['الأحمر', 'الأزرق', 'الأصفر', 'الأخضر'], oneTrue = d >= 3 ? rnd(2) : 1, st, i, p, cntT, sols, guard = 0, h, kinds;
  function val(s, i, p) { return s.t === 0 ? p === i : s.t === 1 ? p !== i : s.t === 2 ? p === s.x : p !== s.x; }
  do {
    st = []; kinds = {};
    for (i = 0; i < 4; i++) { st.push({ t: rnd(4), x: (i + 1 + rnd(3)) % 4 }); kinds[st[i].t] = 1; }
    sols = [];
    for (p = 0; p < 4; p++) { cntT = 0; for (i = 0; i < 4; i++) if (val(st[i], i, p)) cntT++; if (oneTrue ? cntT === 1 : cntT === 3) sols.push(p); }
  } while ((sols.length !== 1 || (!kinds[2] && !kinds[3]) || (!kinds[0] && !kinds[1])) && ++guard < 2000);
  h = '<div class="pzbox lines">';
  for (i = 0; i < 4; i++) h += '<p><b style="background:' + PCOL[i].hex + '"></b>' + TF('{0}: «{1}»', tr('الصندوق ' + names[i]), st[i].t === 0 ? tr('الجائزة في داخلي') : st[i].t === 1 ? tr('الجائزة ليست في داخلي') : st[i].t === 2 ? tr('الجائزة في الصندوق ' + names[st[i].x]) : tr('الجائزة ليست في الصندوق ' + names[st[i].x])) + '</p>';
  h += '</div>';
  return { c: tr('منطق'), q: oneTrue ? tr('في أحد الصناديق جائزة، وعلى كل صندوق عبارة. عبارة واحدة فقط صادقة. أين الجائزة؟') : tr('في أحد الصناديق جائزة، وعلى كل صندوق عبارة. عبارة واحدة فقط كاذبة. أين الجائزة؟'), o: names.map(function (x) { return tr(x); }), ok: sols[0], vis: h,
    why: oneTrue ? tr('في أي صندوق آخر لا يصحّ شرط «واحدة فقط صادقة»') : tr('في أي صندوق آخر لا يصحّ شرط «واحدة فقط كاذبة»'), dbg: { st: st, oneTrue: oneTrue } };
};

/* ===== ترتيب أشخاص من معلومات متفرقة ===== */
PZ.order = function (d) {
  var pool = shuffle([tr('سامي'), tr('رامي'), tr('هادي'), tr('كريم'), tr('ليلى'), tr('سلمى'), tr('نور'), tr('تالا'), tr('ماهر'), tr('زياد'), tr('يارا'), tr('جود')]), n = d >= 2 ? 5 : 4, ppl = pool.slice(0, n),
    A = pick([['أطول', 'أقصر', 'الأطول', 'الأقصر', 'طولاً'], ['أكبر', 'أصغر', 'الأكبر سناً', 'الأصغر سناً', 'سناً'], ['أسرع', 'أبطأ', 'الأسرع', 'الأبطأ', 'سرعةً']]),
    clues = [], i, h, t, target, q, opts;
  /* ppl مرتبون من الأكثر إلى الأقل؛ المعلومات المتتالية تحدد الترتيب كله */
  for (i = 0; i < n - 1; i++) clues.push(rnd(2) ? TF('{0} ' + A[0] + ' من {1}', ppl[i], ppl[i + 1]) : TF('{0} ' + A[1] + ' من {1}', ppl[i + 1], ppl[i]));
  clues = shuffle(clues);
  t = d <= 1 ? rnd(2) : d === 2 ? pick([0, 1, 2]) : 3;
  if (t === 0) { target = 0; q = tr('من ' + A[2] + '؟'); } else if (t === 1) { target = n - 1; q = tr('من ' + A[3] + '؟'); }
  else if (t === 2) { target = 1; q = tr('من الثاني ' + A[4] + ' بعد ' + A[2] + '؟'); } else { target = 2; q = tr('من يقع في الوسط تماماً بينهم؟'); }
  h = '<div class="pzbox lines">';
  for (i = 0; i < clues.length; i++) h += '<p>' + clues[i] + '</p>';
  h += '</div>';
  opts = shuffle(ppl.filter(function (x, j) { return j !== target; })).slice(0, 3).concat([ppl[target]]); opts = shuffle(opts);
  return { c: tr('منطق'), q: TF('اقرأ المعلومات كلها ثم أجب: {0}', q), o: opts, ok: opts.indexOf(ppl[target]), vis: h,
    why: TF('الترتيب من ' + A[2] + ' إلى ' + A[3] + ': {0}', ppl.join(tr('، ثم '))), dbg: { ppl: ppl, clues: clues, target: target, more: A[0], less: A[1] } };
};

/* ====================== أشكال أسئلة جديدة (طلب المالك 2026-12-30: «ما في إبداعات… بدي تنويع») ======================
   كل نمط هنا شكل سؤال لم يكن في اللعبة. ما يُرقَّم جنباً إلى جنب يبدأ من جهة القراءة: mx يعكس الإحداثي الأفقي في العربية (D97). */
function mx(x) { return RTL ? FW - x : x; }
function optBox(cx, cy, w, h, n, dim, hi) {
  return '<rect x="' + f1(cx - w / 2) + '" y="' + f1(cy - h / 2) + '" width="' + w + '" height="' + h + '" rx="10" fill="' + (hi ? '#d7f5e5' : '#fff') + '" stroke="' + INK + '" stroke-width="4"' + (dim ? ' opacity="0.3"' : '') + '/>' + badge(cx, cy - h / 2 - 30, n);
}
var FIGN = ['الشكل 1', 'الشكل 2', 'الشكل 3', 'الشكل 4'];
function figOpts() { return [tr(FIGN[0]), tr(FIGN[1]), tr(FIGN[2]), tr(FIGN[3])]; }

/* ---------- شبكة الأشكال: 3×3، كل صفة متغيرة (الشكل، اللون، العدد) تظهر بكل قيمة مرة في كل صف وكل عمود؛ الخانة الأخيرة ناقصة ---------- */
PZ.matrix = function (d) {
  var nv = d <= 1 ? 1 : d === 2 ? 2 : 3, shp = shuffle(['cir', 'sq', 'tri', 'star', 'dia']).slice(0, 3), col = shuffle([0, 1, 2, 3]).slice(0, 3), A = [], ans, opts = [], pool = [], rest = [], k, v, o, i, okI;
  function latin() { var p = shuffle([0, 1, 2]), st = pick([1, 2]), rows = shuffle([0, 1, 2]), cs = shuffle([0, 1, 2]), g = [], r, c; for (r = 0; r < 3; r++) { g.push([]); for (c = 0; c < 3; c++) g[r].push(p[(rows[r] * st + cs[c]) % 3]); } return g; }
  function flat(x) { return [[x, x, x], [x, x, x], [x, x, x]]; }
  A[0] = latin(); A[1] = nv >= 2 ? latin() : flat(rnd(3)); A[2] = nv >= 3 ? latin() : flat(0);
  ans = [A[0][2][2], A[1][2][2], A[2][2][2]];
  /* الاختيارات: الجواب، وثلاثة يخالف كل منها الجواب في صفة واحدة: المتغيرة أولاً ثم الثابتة */
  for (k = 0; k < 3; k++) for (v = 0; v < 3; v++) if (v !== ans[k]) { o = ans.slice(); o[k] = v; (k < nv ? pool : rest).push(o); }
  opts = shuffle(pool).slice(0, 3); rest = shuffle(rest); while (opts.length < 3) opts.push(rest.pop());
  opts.push(ans); opts = shuffle(opts); okI = opts.indexOf(ans);
  function cell(cx, cy, c, z) {
    var n = c[2] + 1, rr = n === 1 ? z * 0.3 : n === 2 ? z * 0.19 : z * 0.125, gap = rr * 2.3, s = '', i;
    for (i = 0; i < n; i++) s += grp(cx + (i - (n - 1) / 2) * gap, cy, 0, PCOL[col[c[1]]].hex, shapeBody(shp[c[0]], rr));
    return s;
  }
  function draw(mark) {
    var s = '', r, c, x, y, gx = 26, gy = 26, cw = 92, ch = 89;
    for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) {
      x = mx(gx + cw / 2 + c * cw); y = gy + ch / 2 + r * ch;
      s += '<rect x="' + f1(x - cw / 2) + '" y="' + f1(y - ch / 2) + '" width="' + cw + '" height="' + ch + '" fill="' + (r === 2 && c === 2 ? (mark ? '#d7f5e5' : '#ffe9a6') : '#fff') + '" stroke="' + INK + '" stroke-width="4"/>';
      if (r === 2 && c === 2) s += mark ? cell(x, y, ans, cw) : tx(x, y, '?', 54);
      else s += cell(x, y, [A[0][r][c], A[1][r][c], A[2][r][c]], cw);
    }
    for (i = 0; i < 4; i++) { x = mx(436 + i * 140); s += optBox(x, 196, 112, 112, i + 1, mark && i !== okI, mark && i === okI) + '<g' + (mark && i !== okI ? ' opacity="0.3"' : '') + '>' + cell(x, 196, opts[i], 112) + '</g>'; }
    return fig(s);
  }
  return { c: tr('ذكاء بصري'), q: tr('أي شكل يكمل الشبكة مكان علامة الاستفهام؟'), o: figOpts(), ok: okI, vis: draw(0), rev: draw(1),
    why: nv === 1 ? tr('في كل صف وكل عمود ثلاثة أشكال مختلفة، والناقص هو الذي لم يظهر في الصف الأخير') : nv === 2 ? tr('كل شكل وكل لون يظهر مرة واحدة في كل صف وكل عمود') : tr('كل شكل وكل لون وكل عدد يظهر مرة واحدة في كل صف وكل عمود'),
    dbg: { A: A, opts: opts, nv: nv } };
};

/* ---------- سودوكو صغير 4×4: رقم خانة واحدة ---------- */
var SUDO4 = null;
function sudoAll() {
  var out = [], g = [];
  function okAt(p, v) { var r = p >> 2, c = p & 3, j; for (j = 0; j < p; j++) if (g[j] === v && ((j >> 2) === r || (j & 3) === c || ((j >> 3) === (r >> 1) && ((j & 3) >> 1) === (c >> 1)))) return false; return true; }
  function go(p) { var v; if (p === 16) { out.push(g.slice()); return; } for (v = 1; v <= 4; v++) if (okAt(p, v)) { g[p] = v; go(p + 1); } g.length = p; }
  go(0);
  return out;
}
PZ.sudo = function (d) {
  var all = SUDO4 || (SUDO4 = sudoAll()), sol, show, t, i, guard = 0, r, c, U, u, n, seen, k, full, naked, forced, unit, vals, v, why, good;
  d = Math.max(0, Math.min(2, d));
  function peers(kind) { var a = [], j; for (j = 0; j < 16; j++) if (j !== t && (kind === 0 ? (j >> 2) === r : kind === 1 ? (j & 3) === c : ((j >> 3) === (r >> 1) && ((j & 3) >> 1) === (c >> 1)))) a.push(j); return a; }
  do {
    sol = pick(all); t = rnd(16); r = t >> 2; c = t & 3; show = [];
    for (i = 0; i < 16; i++) show.push(i !== t && Math.random() < (d === 0 ? 0.55 : d === 1 ? 0.5 : 0.4) ? 1 : 0);
    n = 0; for (i = 0; i < 16; i++) n += show[i];
    full = -1; seen = {};
    for (k = 0; k < 3; k++) { U = peers(k); u = 0; for (i = 0; i < U.length; i++) if (show[U[i]]) { u++; seen[sol[U[i]]] = 1; } if (u === 3 && full < 0) full = k; }
    vals = []; for (v = 1; v <= 4; v++) if (seen[v]) vals.push(v);
    naked = vals.length === 3;
    forced = true; for (i = 0; i < all.length && forced; i++) { for (k = 0; k < 16; k++) if (show[k] && all[i][k] !== sol[k]) break; if (k === 16 && all[i][t] !== sol[t]) forced = false; }
    good = n >= 5 && n <= 10 && (d === 0 ? full >= 0 : d === 1 ? full < 0 && naked : !naked && forced);
  } while (!good && ++guard < 3000);
  v = sol[t];
  if (full >= 0) { unit = peers(full); vals = []; for (i = 0; i < 3; i++) vals.push(sol[unit[i]]); vals.sort(); }
  why = full >= 0 ? TF(full === 0 ? 'في صفه {0}، فالناقص {1}' : full === 1 ? 'في عموده {0}، فالناقص {1}' : 'في مربعه {0}، فالناقص {1}', LT(vals.join(' ')), v) : naked ? TF('في صفه وعموده ومربعه معاً {0}، فلا يبقى إلا {1}', LT(vals.join(' ')), v) : TF('تُملأ خانات أخرى أولاً، وكل إكمال صحيح للشبكة يضع هنا {0}', v);
  function draw(mark) {
    var s = '', z = 64, gx = (FW - 4 * z) / 2, gy = 32, i, x, y;
    for (i = 0; i < 16; i++) {
      x = gx + (i & 3) * z; y = gy + (i >> 2) * z;
      s += '<rect x="' + x + '" y="' + y + '" width="' + z + '" height="' + z + '" fill="' + (i === t ? (mark ? '#d7f5e5' : '#ffe9a6') : '#fff') + '" stroke="' + INK + '" stroke-width="2"/>';
      if (i === t) s += tx(x + z / 2, y + z / 2, mark ? v : '?', 44, mark ? '#1f7a57' : INK); else if (show[i]) s += tx(x + z / 2, y + z / 2, sol[i], 40);
    }
    s += '<rect x="' + gx + '" y="' + gy + '" width="' + 4 * z + '" height="' + 4 * z + '" fill="none" stroke="' + INK + '" stroke-width="6"/>' + ln(gx + 2 * z, gy, gx + 2 * z, gy + 4 * z, 6) + ln(gx, gy + 2 * z, gx + 4 * z, gy + 2 * z, 6);
    return fig(s);
  }
  return { c: tr('منطق'), q: tr('في كل صف وكل عمود وكل مربع صغير الأرقام من 1 إلى 4، كل رقم مرة واحدة. ما الرقم مكان علامة الاستفهام؟'), o: ['1', '2', '3', '4'], ok: v - 1, vis: draw(0), rev: draw(1), why: why,
    dbg: { show: show, sol: sol, t: t, d: d } };
};

/* ---------- التماثل: أربعة أشكال على شبكة، وخط منقّط في وسط كل شكل ---------- */
PZ.sym = function (d) {
  var N = d <= 0 ? 4 : 6, inv = d >= 2 ? 1 : 0, odd = rnd(4), G = [], keys = {}, k, g, r, c, guard, key, nd, tries, on, x, bad = [];
  function make() { var g = [], r, c, row, on = 0; for (r = 0; r < N; r++) { row = []; for (c = 0; c < N / 2; c++) row.push(Math.random() < 0.55 ? 1 : 0); for (c = N / 2 - 1; c >= 0; c--) row.push(row[c]); for (c = 0; c < N; c++) on += row[c]; g.push(row); } return on >= N * N * 0.3 && on <= N * N * 0.75 ? g : make(); }
  for (k = 0; k < 4; k++) {
    guard = 0;
    do {
      g = make(); nd = 0;
      if ((k === odd) === !!inv) {      /* شكل غير متماثل: شكل متماثل قُلبت فيه خانة (أو خانتان في أخف درجة) في نصف واحد */
        tries = d <= 0 ? 2 : 1;
        while (nd < tries) { r = rnd(N); c = rnd(N); if (g[r][c] !== g[r][N - 1 - c]) continue; g[r][c] = 1 - g[r][c]; nd++; }
      }
      key = g.join(';');
    } while (keys[key] && ++guard < 50);
    keys[key] = 1; G.push(g);
  }
  function isSym(g) { var r, c; for (r = 0; r < N; r++) for (c = 0; c < N / 2; c++) if (g[r][c] !== g[r][N - 1 - c]) return false; return true; }
  function draw(mark) {
    var s = '', z = N === 4 ? 36 : 25, k, r, c, cx, x0, y0;
    for (k = 0; k < 4; k++) {
      cx = mx(120 + k * 240); x0 = cx - N * z / 2; y0 = 190 - N * z / 2;
      s += '<g' + (mark && k !== odd ? ' opacity="0.3"' : '') + '>';
      for (r = 0; r < N; r++) for (c = 0; c < N; c++) s += '<rect x="' + f1(x0 + c * z) + '" y="' + f1(y0 + r * z) + '" width="' + z + '" height="' + z + '" fill="' + (G[k][r][c] ? (mark && k === odd && inv && G[k][r][c] !== G[k][r][N - 1 - c] ? '#e8472b' : '#3f7ef0') : (mark && k === odd && inv && G[k][r][c] !== G[k][r][N - 1 - c] ? '#f7c5bb' : '#fff')) + '" stroke="' + INK + '" stroke-width="2"/>';
      s += ln(cx, y0 - 12, cx, y0 + N * z + 12, 4, '#e8472b', ' stroke-dasharray="9 8"') + '</g>' + badge(cx, 38, k + 1);
    }
    return fig(s);
  }
  return { c: tr('دقة ملاحظة'), q: inv ? tr('ثلاثة من هذه الأشكال يتطابق نصفاها إذا طُويت على الخط المنقّط. أيّها لا يتطابق نصفاه؟') : tr('أي شكل يتطابق نصفاه تماماً إذا طُوي على الخط المنقّط؟'), o: figOpts(), ok: odd, vis: draw(0), rev: draw(1),
    why: inv ? TF('في الشكل {0} مربع ملوّن في نصف لا يقابله مربع ملوّن في النصف الآخر', odd + 1) : TF('الشكل {0} وحده نصفاه صورتان متقابلتان حول الخط', odd + 1), dbg: { G: G, inv: inv, N: N } };
};

/* ---------- نشر المكعب: أي شكل من ستة مربعات يُطوى مكعباً؟ ---------- */
/* الأوجه التي تقع عليها مربعات الشكل عند الطي: مكعب يتدحرج على المربعات، ولكل مربع الوجه الذي يلامسه. الشكل نشرٌ لمكعب إن اختلفت الأوجه الستة. */
function netFaces(cells) {
  var at = {}, i, q = [0], out = [], o, p, k, n, j, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (i = 0; i < cells.length; i++) at[cells[i][0] + ',' + cells[i][1]] = i;
  out[0] = [0, 1, 2, 3, 4, 5];      /* [أسفل، أعلى، شمال، جنوب، شرق، غرب] */
  while (q.length) {
    i = q.shift(); o = out[i];
    for (k = 0; k < 4; k++) {
      j = at[(cells[i][0] + DIR[k][0]) + ',' + (cells[i][1] + DIR[k][1])];
      if (j === undefined || out[j]) continue;
      n = k === 0 ? [o[4], o[5], o[2], o[3], o[1], o[0]] : k === 1 ? [o[5], o[4], o[2], o[3], o[0], o[1]] : k === 2 ? [o[3], o[2], o[0], o[1], o[4], o[5]] : [o[2], o[3], o[1], o[0], o[4], o[5]];
      out[j] = n; q.push(j);
    }
  }
  p = []; for (i = 0; i < cells.length; i++) p.push(out[i][0]);
  return p;
}
function isNet(cells) { var f = netFaces(cells), s = {}, i; for (i = 0; i < f.length; i++) { if (s[f[i]]) return false; s[f[i]] = 1; } return f.length === 6; }
function polyCanon(c) { var best = null, a = polyNorm(c), i, k; for (i = 0; i < 8; i++) { k = a.join(';'); if (best === null || k < best) best = k; a = polyRot(a); if (i === 3) a = polyFlip(a); } return best; }
function hexomino() {
  var base = [[0, 0]], p, q, c, j, has, w = 0, h = 0;
  while (base.length < 6) {
    p = pick(base); q = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); c = [p[0] + q[0], p[1] + q[1]]; has = false;
    for (j = 0; j < base.length; j++) if (base[j][0] === c[0] && base[j][1] === c[1]) has = true;
    if (!has) base.push(c);
  }
  base = polyNorm(base);
  for (j = 0; j < 6; j++) { if (base[j][0] + 1 > w) w = base[j][0] + 1; if (base[j][1] + 1 > h) h = base[j][1] + 1; }
  return w <= 4 && h <= 4 ? base : hexomino();
}
PZ.net = function (d) {
  var inv = d >= 3 ? 1 : 0, odd = rnd(4), figs = [], keys = {}, k, f, key, guard, want;
  for (k = 0; k < 4; k++) {
    want = (k === odd) !== !!inv;      /* هل هذا الشكل نشر مكعب؟ */
    guard = 0;
    do { f = hexomino(); key = polyCanon(f); } while ((isNet(f) !== want || keys[key]) && ++guard < 4000);
    keys[key] = 1; figs.push(f);
  }
  function draw(mark) {
    var s = '', z = 34, k, t, cx, w, h, cells, fc, cnt, clash;
    for (k = 0; k < 4; k++) {
      cells = figs[k]; cx = mx(120 + k * 240); w = 0; h = 0; fc = netFaces(cells); cnt = {};
      for (t = 0; t < 6; t++) { if (cells[t][0] + 1 > w) w = cells[t][0] + 1; if (cells[t][1] + 1 > h) h = cells[t][1] + 1; cnt[fc[t]] = (cnt[fc[t]] || 0) + 1; }
      s += '<g' + (mark && k !== odd ? ' opacity="0.3"' : '') + ' stroke="' + INK + '" stroke-width="4" stroke-linejoin="round">';
      for (t = 0; t < 6; t++) { clash = mark && k === odd && inv && cnt[fc[t]] > 1; s += '<rect x="' + f1(cx - w * z / 2 + cells[t][0] * z) + '" y="' + f1(190 - h * z / 2 + cells[t][1] * z) + '" width="' + z + '" height="' + z + '" fill="' + (clash ? '#e8472b' : '#f4b62b') + '"/>'; }
      s += '</g>' + badge(cx, 38, k + 1);
    }
    return fig(s);
  }
  return { c: tr('ذكاء بصري'), q: inv ? tr('ثلاثة من هذه الأشكال تُطوى على خطوطها فتصير مكعبات. أيّها لا يصير مكعباً؟') : tr('أي من هذه الأشكال يُطوى على خطوطه فيصير مكعباً مغلقاً؟'), o: figOpts(), ok: odd, vis: draw(0), rev: draw(1),
    why: inv ? TF('في الشكل {0} مربعان يقعان على الوجه نفسه عند الطي، فيبقى وجه من المكعب مفتوحاً', odd + 1) : TF('الشكل {0} وحده يغطي أوجه المكعب الستة؛ في كل شكل آخر مربعان يقعان على الوجه نفسه', odd + 1), dbg: { figs: figs, inv: inv } };
};

/* ---------- الرسم بخط واحد: نقاط على شبكة 3×3 وخطوط بينها؛ يُرسم الشكل بخط واحد إن كانت نقاطه الفردية صفراً أو اثنتين ---------- */
function strokeOdd(E) { var deg = {}, i, n = 0, k; for (i = 0; i < E.length; i++) { deg[E[i][0]] = (deg[E[i][0]] || 0) + 1; deg[E[i][1]] = (deg[E[i][1]] || 0) + 1; } for (k in deg) if (deg.hasOwnProperty(k) && deg[k] % 2) n++; return n; }
function strokeConn(E) {
  var adj = {}, i, seen = {}, q, a, k, cnt = 0, tot = 0;
  for (i = 0; i < E.length; i++) { (adj[E[i][0]] = adj[E[i][0]] || []).push(E[i][1]); (adj[E[i][1]] = adj[E[i][1]] || []).push(E[i][0]); }
  for (k in adj) if (adj.hasOwnProperty(k)) tot++;
  q = [E[0][0]]; seen[E[0][0]] = 1;
  while (q.length) { a = q.pop(); cnt++; for (i = 0; i < adj[a].length; i++) if (!seen[adj[a][i]]) { seen[adj[a][i]] = 1; q.push(adj[a][i]); } }
  return cnt === tot;
}
function strokeGraph(nE) {
  var all = [], x, y, E, guard = 0;
  for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) {
    if (x < 2) all.push([y * 3 + x, y * 3 + x + 1]);
    if (y < 2) all.push([y * 3 + x, y * 3 + x + 3]);
    if (x < 2 && y < 2) all.push(rnd(2) ? [y * 3 + x, y * 3 + x + 4] : [y * 3 + x + 1, y * 3 + x + 3]);      /* قطر واحد في كل خانة، فلا تتقاطع الخطوط إلا عند النقاط */
  }
  do { E = shuffle(all).slice(0, nE); } while (!strokeConn(E) && ++guard < 400);
  return E;
}
PZ.stroke = function (d) {
  var inv = d >= 3 ? 1 : 0, odd = rnd(4), figs = [], keys = {}, k, E, key, guard, want, nE, od;
  for (k = 0; k < 4; k++) {
    want = (k === odd) !== !!inv;      /* هل يُرسم بخط واحد؟ */
    guard = 0;
    do {
      nE = d <= 1 ? ri(6, 8) : ri(8, 11); E = strokeGraph(nE); od = strokeOdd(E);
      key = E.map(function (e) { return Math.min(e[0], e[1]) + '-' + Math.max(e[0], e[1]); }).sort().join(',');
    } while ((!strokeConn(E) || (od <= 2) !== want || keys[key]) && ++guard < 3000);
    keys[key] = 1; figs.push(E);
  }
  function draw(mark) {
    var s = '', z = 62, k, i, cx, x0, y0, E, deg, a, b, n;
    for (k = 0; k < 4; k++) {
      E = figs[k]; cx = mx(120 + k * 240); x0 = cx - z; y0 = 190 - z; deg = {};
      s += '<g' + (mark && k !== odd ? ' opacity="0.3"' : '') + '>';
      for (i = 0; i < E.length; i++) { a = E[i][0]; b = E[i][1]; deg[a] = (deg[a] || 0) + 1; deg[b] = (deg[b] || 0) + 1; s += ln(x0 + (a % 3) * z, y0 + Math.floor(a / 3) * z, x0 + (b % 3) * z, y0 + Math.floor(b / 3) * z, 7, '#3f7ef0'); }
      for (n = 0; n < 9; n++) if (deg[n]) s += '<circle cx="' + f1(x0 + (n % 3) * z) + '" cy="' + f1(y0 + Math.floor(n / 3) * z) + '" r="9" fill="' + (mark && k === odd && deg[n] % 2 ? '#e8472b' : INK) + '"/>';
      s += '</g>' + badge(cx, 38, k + 1);
    }
    return fig(s);
  }
  return { c: tr('ذكاء'), q: inv ? tr('ثلاثة من هذه الأشكال تُرسم بخط واحد، دون رفع القلم ودون المرور على خط مرتين. أيّها لا يُرسم هكذا؟') : tr('أي شكل يمكن رسمه بخط واحد، دون رفع القلم ودون المرور على خط مرتين؟'), o: figOpts(), ok: odd, vis: draw(0), rev: draw(1),
    why: inv ? TF('في الشكل {0} أكثر من نقطتين يلتقي عند كل منها عدد فردي من الخطوط، فلا يُرسم بخط واحد', odd + 1) : TF('يُرسم الشكل بخط واحد إذا كانت النقاط التي يلتقي عندها عدد فردي من الخطوط اثنتين أو لا شيء، وهذا حال الشكل {0} وحده', odd + 1), dbg: { figs: figs, inv: inv } };
};

/* ---------- رقم القفل: ثلاثة أرقام مختلفة من 1 إلى 9، وأربعة تلميحات لا يوافقها كلها إلا رقم واحد ---------- */
var LOCKT = { '1,0': 'رقم واحد صحيح وفي مكانه', '0,1': 'رقم واحد صحيح لكنه في غير مكانه', '0,2': 'رقمان صحيحان وكلاهما في غير مكانه', '0,0': 'لا رقم صحيح' };
function lockFeed(g, s) { var e = 0, m = 0, i; for (i = 0; i < 3; i++) { if (g[i] === s[i]) e++; else if (s.indexOf(g[i]) >= 0) m++; } return e + ',' + m; }
var LOCKALL = null;
PZ.lock = function (d) {
  var all = LOCKALL, a, b, c, secret, clues, cands, next, g, f, guard = 0, tries, i, j, near = [], opts, n, h, has0, same;
  if (!all) { all = LOCKALL = []; for (a = 1; a <= 9; a++) for (b = 1; b <= 9; b++) for (c = 1; c <= 9; c++) if (a !== b && a !== c && b !== c) all.push([a, b, c]); }
  do {
    secret = pick(all); clues = []; cands = all; tries = 0; has0 = 0;
    while (clues.length < 4 && cands.length > 1 && tries++ < 300) {
      g = pick(all); f = lockFeed(g, secret);
      if (!LOCKT[f] || (f === '0,0' && (has0 || d >= 3))) continue;
      if (d <= 1 && !has0 && clues.length === 3 && f !== '0,0') continue;      /* أخف درجة: فيها دائماً تلميح «لا رقم صحيح» */
      same = false; for (i = 0; i < clues.length; i++) if (clues[i].g.join() === g.join()) same = true;
      if (same) continue;
      next = []; for (i = 0; i < cands.length; i++) if (lockFeed(g, cands[i]) === f) next.push(cands[i]);
      if (next.length === cands.length) continue;      /* تلميح لا يضيف شيئاً */
      clues.push({ g: g, f: f }); cands = next; if (f === '0,0') has0 = 1;
    }
  } while ((cands.length !== 1 || clues.length !== 4 || (d <= 1 && !has0)) && ++guard < 600);
  /* الاختيارات: الرقم، وثلاثة توافق التلميحات كلها إلا واحداً */
  for (i = 0; i < all.length; i++) { n = 0; for (j = 0; j < clues.length; j++) if (lockFeed(clues[j].g, all[i]) !== clues[j].f) n++; if (n === 1) near.push(all[i]); }
  opts = shuffle(near).slice(0, 3); while (opts.length < 3) { g = pick(all); if (g !== secret && opts.indexOf(g) < 0) opts.push(g); }
  opts.push(secret); opts = shuffle(opts);
  clues = shuffle(clues);
  h = '<div class="pzbox lines lock">';
  for (i = 0; i < clues.length; i++) h += '<p><span class="dgs" dir="ltr"><i>' + clues[i].g.join('</i><i>') + '</i></span> ' + tr(LOCKT[clues[i].f]) + '</p>';
  h += '</div>';
  return { c: tr('منطق'), q: tr('قفل رقمه ثلاثة أرقام مختلفة. ما رقمه؟'), o: opts.map(function (x) { return LT(x.join(' ')); }), ok: opts.indexOf(secret), vis: h, rev: h,
    why: TF('{0} هو الرقم الوحيد الذي يوافق التلميحات الأربعة', LT(secret.join(' '))), dbg: { clues: clues, secret: secret, opts: opts } };
};

/* ---------- للصغار: نمط يتكرر (ما الذي يأتي بعده؟) ---------- */
PZ.pat = function (d) {
  var unit = d <= 0 ? pick([[0, 1], [0, 0, 1], [0, 1, 1]]) : pick([[0, 1, 2], [0, 1, 1, 2], [0, 0, 1, 2], [0, 1, 2, 2]]), nEl = d <= 0 ? 2 : 3, els = [], seen = {}, e, k, seq = [], n = 7, ans, opts, extra, i, okI, guard = 0;
  while (els.length < nEl + 1 && guard++ < 200) { e = [pick(['cir', 'sq', 'tri', 'star']), rnd(4)]; if (!seen[e.join()]) { seen[e.join()] = 1; els.push(e); } }
  extra = els.pop();
  for (i = 0; i < n; i++) seq.push(els[unit[i % unit.length]]);
  ans = els[unit[n % unit.length]];
  opts = els.slice(); opts.push(extra);
  while (opts.length < 4) { e = [pick(['cir', 'sq', 'tri', 'star']), rnd(4)]; if (!seen[e.join()]) { seen[e.join()] = 1; opts.push(e); } }
  opts = shuffle(opts); okI = opts.indexOf(ans);
  function one(x, y, e, r) { return grp(x, y, 0, PCOL[e[1]].hex, shapeBody(e[0], r)); }
  function draw(mark) {
    var s = '', i, x, w = 100, x0 = (FW - (n + 1) * w) / 2 + w / 2;
    for (i = 0; i <= n; i++) {
      x = mx(x0 + i * w);
      if (i < n) s += one(x, 58, seq[i], 32);
      else s += '<rect x="' + f1(x - 40) + '" y="18" width="80" height="80" rx="10" fill="' + (mark ? '#d7f5e5' : '#ffe9a6') + '" stroke="' + INK + '" stroke-width="4"/>' + (mark ? one(x, 58, ans, 30) : tx(x, 58, '?', 54));
    }
    for (i = 0; i < 4; i++) { x = mx(210 + i * 180); s += optBox(x, 240, 100, 100, i + 1, mark && i !== okI, mark && i === okI) + '<g' + (mark && i !== okI ? ' opacity="0.3"' : '') + '>' + one(x, 240, opts[i], 34) + '</g>'; }
    return fig(s);
  }
  return { c: tr('ذكاء بصري'), q: tr('الأشكال تتكرر بترتيب. أي شكل يأتي مكان علامة الاستفهام؟'), o: figOpts(), ok: okI, vis: draw(0), rev: draw(1), why: unit.length === 2 ? tr('شكلان يتكرران واحداً بعد الآخر') : TF('الترتيب نفسه يتكرر كل {0} أشكال', unit.length),
    dbg: { seq: seq, unit: unit, opts: opts, n: n } };
};

/* ---------- للصغار: الأكبر والأصغر ---------- */
PZ.big = function (d) {
  var sizes = shuffle(d <= 0 ? [20, 31, 43, 56] : [28, 35, 43, 52]), small = rnd(2), shape = pick(['cir', 'sq', 'tri', 'star']), cols = shuffle([0, 1, 2, 3]), k, best = 0;
  for (k = 1; k < 4; k++) if (small ? sizes[k] < sizes[best] : sizes[k] > sizes[best]) best = k;
  function draw(mark) {
    var s = '', k, cx;
    for (k = 0; k < 4; k++) { cx = mx(120 + k * 240); s += '<g' + (mark && k !== best ? ' opacity="0.3"' : '') + '>' + grp(cx, 196, 0, PCOL[cols[k]].hex, shapeBody(shape, sizes[k] * 1.6)) + '</g>' + badge(cx, 38, k + 1); }
    return fig(s);
  }
  return { c: tr('دقة ملاحظة'), q: small ? tr('أي شكل هو الأصغر؟') : tr('أي شكل هو الأكبر؟'), o: figOpts(), ok: best, vis: draw(0), rev: draw(1), why: small ? TF('الشكل {0} أصغر من البقية', best + 1) : TF('الشكل {0} أكبر من البقية', best + 1), dbg: { sizes: sizes, small: small } };
};
