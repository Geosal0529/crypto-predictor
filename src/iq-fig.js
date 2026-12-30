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

/* سهم مستقيم برأس */
function arrowLn(x1, y1, x2, y2, col, w) {
  var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L, hw = (w || 7) * 1.75, hl = (w || 7) * 2.9;
  return ln(x1, y1, x2 - ux * hl * 0.6, y2 - uy * hl * 0.6, w || 7, col || INK) + '<polygon points="' + f1(x2) + ',' + f1(y2) + ' ' + f1(x2 - ux * hl - uy * hw) + ',' + f1(y2 - uy * hl + ux * hw) + ' ' + f1(x2 - ux * hl + uy * hw) + ',' + f1(y2 - uy * hl - ux * hw) + '" fill="' + (col || INK) + '"/>';
}

/* ---------- أدوات الأشكال المربعة: خانات [x, y, علامة] ---------- */
/* تدوير ربع دورة مع عقارب الساعة على الشاشة r مرات (بعد قلب أفقي إن طُلب)، ثم إزاحة إلى الركن وترتيب */
function cellsTf(c, r, flip) {
  var o = [], i, x, y, k, t, mnx = 99, mny = 99;
  for (i = 0; i < c.length; i++) { x = flip ? -c[i][0] : c[i][0]; y = c[i][1]; for (k = 0; k < r; k++) { t = x; x = -y; y = t; } o.push([x, y, c[i][2] || 0]); if (x < mnx) mnx = x; if (y < mny) mny = y; }
  for (i = 0; i < o.length; i++) { o[i][0] -= mnx; o[i][1] -= mny; }
  o.sort(function (p, q) { return p[1] - q[1] || p[0] - q[0]; });
  return o;
}
function cellsKey(c) { var s = [], i; for (i = 0; i < c.length; i++) s.push(c[i].join(',')); return s.join(';'); }
function cellsRand(n, lim) {
  var base = [[0, 0, 0]], p, q, c, j, has, w = 0, h = 0;
  while (base.length < n) {
    p = pick(base); q = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); c = [p[0] + q[0], p[1] + q[1], 0]; has = false;
    for (j = 0; j < base.length; j++) if (base[j][0] === c[0] && base[j][1] === c[1]) has = true;
    if (!has) base.push(c);
  }
  base = cellsTf(base, 0, 0);
  for (j = 0; j < n; j++) { if (base[j][0] + 1 > w) w = base[j][0] + 1; if (base[j][1] + 1 > h) h = base[j][1] + 1; }
  return w <= lim && h <= lim ? base : cellsRand(n, lim);
}
function cellsDraw(c, cx, cy, z, fill, mark) {
  var s = '', i, w = 0, h = 0;
  for (i = 0; i < c.length; i++) { if (c[i][0] + 1 > w) w = c[i][0] + 1; if (c[i][1] + 1 > h) h = c[i][1] + 1; }
  for (i = 0; i < c.length; i++) s += '<rect x="' + f1(cx - w * z / 2 + c[i][0] * z) + '" y="' + f1(cy - h * z / 2 + c[i][1] * z) + '" width="' + z + '" height="' + z + '" fill="' + (c[i][2] ? mark : fill) + '" stroke="' + INK + '" stroke-width="3"/>';
  return s;
}

/* ---------- تدوير شكل: كيف يصير بعد ربع دورة أو نصف دورة؟ ---------- */
PZ.turn = function (d) {
  var n = d <= 0 ? 4 : d === 1 ? 5 : 6, turn = d <= 0 ? 1 : pick([1, 3, 2]), base, keys, r, f, k, good, guard = 0, ans, opts, others, okI;
  do {
    base = cellsRand(n, 4); base[rnd(n)][2] = 1;      /* خانة بلون آخر: تكسر كل تماثل */
    keys = {}; good = true;
    for (f = 0; f < 2; f++) for (r = 0; r < 4; r++) { k = cellsKey(cellsTf(base, r, f)); if (keys[k]) good = false; keys[k] = 1; }
  } while (!good && ++guard < 500);
  ans = cellsTf(base, turn, 0);
  others = []; for (r = 0; r < 4; r++) if (r !== turn) others.push(cellsTf(base, r, 0));
  if (d >= 2) { others = shuffle(others).slice(0, 2); others.push(cellsTf(base, turn, 1)); }      /* أصعب درجة: صورة المرآة بين الاختيارات */
  opts = shuffle(others.concat([ans])); okI = opts.indexOf(ans);
  function arc(cx, cy, R) {
    var cw = turn !== 3, a0 = cw ? -200 : 20, a1 = a0 + (cw ? 250 : -250), ra = Math.PI / 180, x0 = cx + R * Math.cos(a0 * ra), y0 = cy + R * Math.sin(a0 * ra), x1 = cx + R * Math.cos(a1 * ra), y1 = cy + R * Math.sin(a1 * ra),
      tx1 = (cw ? -1 : 1) * Math.sin(a1 * ra), ty1 = (cw ? 1 : -1) * Math.cos(a1 * ra), nx = Math.cos(a1 * ra), ny = Math.sin(a1 * ra);
    return '<path d="M' + f1(x0) + ' ' + f1(y0) + ' A' + R + ' ' + R + ' 0 1 ' + (cw ? 1 : 0) + ' ' + f1(x1) + ' ' + f1(y1) + '" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>' +
      '<polygon points="' + f1(x1 + tx1 * 16) + ',' + f1(y1 + ty1 * 16) + ' ' + f1(x1 + nx * 11) + ',' + f1(y1 + ny * 11) + ' ' + f1(x1 - nx * 11) + ',' + f1(y1 - ny * 11) + '" fill="' + INK + '"/>' + tx(cx, cy, turn === 2 ? '180°' : '90°', 26);
  }
  function draw(mark) {
    var s = '', i, x = mx(100);
    s += '<rect x="' + f1(x - 82) + '" y="88" width="164" height="164" rx="12" fill="#fff" stroke="' + INK + '" stroke-width="5"/>' + cellsDraw(base, x, 170, 34, '#3f7ef0', '#e8472b') + arc(mx(250), 170, 40);
    for (i = 0; i < 4; i++) { x = mx(398 + i * 150); s += optBox(x, 196, 126, 126, i + 1, mark && i !== okI, mark && i === okI) + '<g' + (mark && i !== okI ? ' opacity="0.3"' : '') + '>' + cellsDraw(opts[i], x, 196, 26, '#3f7ef0', '#e8472b') + '</g>'; }
    return fig(s);
  }
  return { c: tr('ذكاء بصري'), q: turn === 1 ? tr('كيف يصير الشكل الذي في الإطار إذا دار ربع دورة باتجاه عقارب الساعة؟') : turn === 3 ? tr('كيف يصير الشكل الذي في الإطار إذا دار ربع دورة عكس عقارب الساعة؟') : tr('كيف يصير الشكل الذي في الإطار إذا دار نصف دورة؟'),
    o: figOpts(), ok: okI, vis: draw(0), rev: draw(1), why: TF('الشكل {0} هو شكل الإطار بعد هذا الدوران بالضبط', okI + 1), dbg: { base: base, turn: turn, opts: opts } };
};

/* ---------- القطعة الناقصة: مربع 4×4 فيه فراغ، وأربع قطع ---------- */
function cellsRotKey(c) { var best = null, r, k; for (r = 0; r < 4; r++) { k = cellsKey(cellsTf(c, r, 0)); if (best === null || k < best) best = k; } return best; }
PZ.jig = function (d) {
  var n = d <= 0 ? 4 : 5, rot = d >= 2 ? 1 : 0, hole, ox, oy, w, h, i, j, keys, opts, guard = 0, c, v, k, kk, good, piece, mir, okI, tries, at;
  function conn(c) { var seen = [0], q = [0], a, b; while (q.length) { a = q.pop(); for (b = 0; b < c.length; b++) if (seen.indexOf(b) < 0 && Math.abs(c[a][0] - c[b][0]) + Math.abs(c[a][1] - c[b][1]) === 1) { seen.push(b); q.push(b); } } return seen.length === c.length; }
  function all8(c) { var s = {}, f, r; for (f = 0; f < 2; f++) for (r = 0; r < 4; r++) s[cellsKey(cellsTf(c, r, f))] = 1; return s; }
  do {
    hole = cellsRand(n, 3); w = 0; h = 0;
    for (i = 0; i < n; i++) { if (hole[i][0] + 1 > w) w = hole[i][0] + 1; if (hole[i][1] + 1 > h) h = hole[i][1] + 1; }
    ox = rnd(4 - w + 1); oy = rnd(4 - h + 1);
    keys = all8(hole); opts = []; tries = 0;
    mir = cellsTf(hole, 0, 1);
    if (rot && cellsRotKey(mir) !== cellsRotKey(hole)) opts.push(cellsTf(mir, rnd(4), 0));      /* صورة المرآة: تبدو مطابقة ولا تدخل بلا قلب */
    while (opts.length < 3 && tries++ < 300) {
      /* قطعة تشبه الفراغ: خانة منه نُقلت إلى مكان آخر */
      v = []; for (i = 0; i < n; i++) v.push([hole[i][0], hole[i][1], 0]);
      v.splice(rnd(n), 1); at = pick(v); c = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); v.push([at[0] + c[0], at[1] + c[1], 0]);
      good = conn(v); for (i = 0; i < v.length - 1; i++) if (v[i][0] === v[n - 1][0] && v[i][1] === v[n - 1][1]) good = false;
      if (!good) continue;
      v = cellsTf(v, rot ? rnd(4) : 0, 0); kk = all8(v); good = true;
      for (k in kk) if (kk.hasOwnProperty(k) && keys[k]) good = false;      /* لا تطابق الفراغ ولا قطعة سبقت، بأي دوران أو قلب */
      if (!good) continue;
      for (k in kk) if (kk.hasOwnProperty(k)) keys[k] = 1;
      opts.push(v);
    }
  } while (opts.length < 3 && ++guard < 200);
  piece = cellsTf(hole, rot ? 1 + rnd(3) : 0, 0);
  if (rot && cellsKey(piece) === cellsKey(hole)) piece = cellsTf(hole, 1, 0);
  opts.push(piece); opts = shuffle(opts); okI = opts.indexOf(piece);
  function draw(mark) {
    var s = '', z = 46, x, y, i, cx = mx(120), x0 = cx - 2 * z, y0 = 180 - 2 * z, isH;
    for (y = 0; y < 4; y++) for (x = 0; x < 4; x++) {
      isH = false; for (i = 0; i < n; i++) if (hole[i][0] + ox === x && hole[i][1] + oy === y) isH = true;
      s += '<rect x="' + f1(x0 + x * z) + '" y="' + f1(y0 + y * z) + '" width="' + z + '" height="' + z + '" fill="' + (isH ? (mark ? '#d7f5e5' : '#fff') : '#f4b62b') + '" stroke="' + INK + '" stroke-width="' + (isH ? 1 : 3) + '"' + (isH ? ' stroke-dasharray="5 5"' : '') + '/>';
    }
    for (i = 0; i < 4; i++) { x = mx(398 + i * 150); s += optBox(x, 196, 126, 126, i + 1, mark && i !== okI, mark && i === okI) + '<g' + (mark && i !== okI ? ' opacity="0.3"' : '') + '>' + cellsDraw(opts[i], x, 196, 28, '#f4b62b', '#f4b62b') + '</g>'; }
    return fig(s);
  }
  return { c: tr('ذكاء بصري'), q: rot ? tr('أي شكل يملأ الفراغ في المربع تماماً؟ يجوز تدويره ولا يجوز قلبه.') : tr('أي شكل يملأ الفراغ في المربع تماماً كما هو، بلا تدوير؟'), o: figOpts(), ok: okI, vis: draw(0), rev: draw(1),
    why: rot ? TF('الشكل {0} يطابق الفراغ بعد تدويره', okI + 1) : TF('الشكل {0} له شكل الفراغ نفسه', okI + 1), dbg: { hole: hole, opts: opts, rot: rot } };
};

/* ---------- أعواد الثقاب: معادلة خاطئة تصح بنقل عود واحد ---------- */
var SEG7 = [0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F];      /* الأعواد السبعة لكل رقم: a أعلى 1، b يمين أعلى 2، c يمين أسفل 4، d أسفل 8، e يسار أسفل 16، f يسار أعلى 32، g وسط 64 */
var SEGX = (function () { var m = {}, i; for (i = 0; i < 10; i++) m[SEG7[i]] = i; m[0x7C] = 6; m[0x67] = 9; m[0x27] = 7; m[0x30] = 1; return m; })();      /* ومعها الطرق الشائعة الأخرى لكتابة 6 و9 و7 و1 */
/* المعادلة [أ، إشارة (1 جمع، 0 طرح)، ب، ج]. كل ما تصير إليه بنقل عود واحد من مكانه إلى مكان فارغ: في الأرقام الثلاثة أو العود القائم في إشارة الجمع.
   strict: النتيجة بالكتابة المعتمدة وحدها (لما يُعرض)؛ وبدونها تُقبل أيضاً الكتابات الشائعة الأخرى (لفحص أن الحل وحيد كيفما قرأه اللاعب) */
function matchMoves(E, strict) {
  var st = [SEG7[E[0]], E[1], SEG7[E[2]], SEG7[E[3]]], out = [], seen = {}, src = [], dst = [], i, k, a, b, t, d, v, key, good;
  for (i = 0; i < 4; i++) {
    if (i === 1) { if (st[1]) src.push([1, 0]); else dst.push([1, 0]); continue; }
    for (k = 0; k < 7; k++) if (st[i] & (1 << k)) src.push([i, k]); else dst.push([i, k]);
  }
  for (a = 0; a < src.length; a++) for (b = 0; b < dst.length; b++) {
    t = st.slice();
    if (src[a][0] === 1) t[1] = 0; else t[src[a][0]] &= ~(1 << src[a][1]);
    if (dst[b][0] === 1) t[1] = 1; else t[dst[b][0]] |= (1 << dst[b][1]);
    d = [0, t[1], 0, 0]; good = true;
    for (i = 0; i < 4; i++) if (i !== 1) { v = strict ? SEG7.indexOf(t[i]) : SEGX[t[i]]; if (v === undefined || v < 0) good = false; else d[i] = v; }
    if (!good) continue;
    key = d.join(); if (!seen[key]) { seen[key] = 1; out.push(d); }
  }
  return out;
}
function matchTrue(E) { return (E[1] ? E[0] + E[2] : E[0] - E[2]) === E[3]; }
function matchTxt(E) { return LT(E[0] + (E[1] ? ' + ' : ' − ') + E[2] + ' = ' + E[3]); }
var MATCHALL = null, MATCHPOOL = null;
/* كل الألغاز الصالحة: معادلة خاطئة لها حل واحد لا غير بنقل عود واحد (حتى بالكتابات الأخرى للأرقام)، ولا تصح بنقل عود من علامة «يساوي» إلى علامة الطرح.
   النوع 1: العود ينتقل داخل رقم واحد، 2: من رقم إلى رقم، 3: بين رقم والإشارة */
function matchPool() {
  var a, b, i, j, T, M, F, S, n, kind;
  if (MATCHPOOL) return MATCHPOOL;
  MATCHALL = []; MATCHPOOL = { 1: [], 2: [], 3: [] };
  for (a = 0; a < 10; a++) for (b = 0; b < 10; b++) { if (a + b < 10) MATCHALL.push([a, 1, b, a + b]); if (a - b >= 0) MATCHALL.push([a, 0, b, a - b]); }
  for (i = 0; i < MATCHALL.length; i++) {
    T = MATCHALL[i]; M = (T[0] === 0 ? 1 : 0) + (T[2] === 0 ? 1 : 0) + (T[3] === 0 ? 1 : 0) >= 2 ? [] : matchMoves(T, 1);      /* لا معادلات فيها صفران */
    for (j = 0; j < M.length; j++) {
      F = M[j];
      if (matchTrue(F) || (F[1] === 0 && F[0] === F[2] - F[3])) continue;
      S = matchMoves(F, 0).filter(matchTrue);
      if (S.length !== 1 || S[0].join() !== T.join()) continue;
      n = (F[0] !== T[0] ? 1 : 0) + (F[2] !== T[2] ? 1 : 0) + (F[3] !== T[3] ? 1 : 0);
      kind = F[1] !== T[1] ? 3 : n === 2 ? 2 : 1;
      MATCHPOOL[kind].push([T, F]);
    }
  }
  return MATCHPOOL;
}
PZ.match = function (d) {
  var kind = d <= 1 ? 1 : d === 2 ? 2 : 3, P = pick(matchPool()[kind]), T = P[0], F = P[1], i, n, cand = [], opts, okI;
  /* الاختيارات: الحل، وثلاث معادلات صحيحة أخرى قريبة من المعادلة المعروضة لا يوصل إليها نقل عود واحد */
  for (i = 0; i < MATCHALL.length; i++) if (MATCHALL[i].join() !== T.join()) { n = (MATCHALL[i][0] === F[0] ? 1 : 0) + (MATCHALL[i][1] === F[1] ? 1 : 0) + (MATCHALL[i][2] === F[2] ? 1 : 0) + (MATCHALL[i][3] === F[3] ? 1 : 0); cand.push([n + Math.random() * 0.9, MATCHALL[i]]); }
  cand.sort(function (p, q) { return q[0] - p[0]; });
  opts = shuffle([T, cand[0][1], cand[1][1], cand[2][1]]); okI = opts.indexOf(T);
  function sticks(E) {      /* قائمة الأعواد: [معرّف، x1، y1، x2، y2]، ورأس العود عند النقطة الأولى */
    var L = [], w = 70, h = 140, y0 = 90, g = 11, cy = y0 + h / 2, cx;
    function dig(id, x, m) {
      var seg = [[x + g, y0, x + w - g, y0], [x + w, y0 + g, x + w, cy - g], [x + w, cy + g, x + w, y0 + h - g], [x + g, y0 + h, x + w - g, y0 + h], [x, cy + g, x, y0 + h - g], [x, y0 + g, x, cy - g], [x + g, cy, x + w - g, cy]], k;
      for (k = 0; k < 7; k++) if (m & (1 << k)) L.push([id + k].concat(seg[k]));
    }
    dig('A', 235, SEG7[E[0]]); dig('B', 445, SEG7[E[2]]); dig('C', 655, SEG7[E[3]]);
    cx = 375; L.push(['OPh', cx - 28, cy, cx + 28, cy]); if (E[1]) L.push(['OPv', cx, cy - 28, cx, cy + 28]);
    cx = 585; L.push(['EQ1', cx - 28, cy - 16, cx + 28, cy - 16]); L.push(['EQ2', cx - 28, cy + 16, cx + 28, cy + 16]);
    return L;
  }
  function stick(p, col, ghost) {
    if (ghost) return '<line x1="' + f1(p[1]) + '" y1="' + f1(p[2]) + '" x2="' + f1(p[3]) + '" y2="' + f1(p[4]) + '" stroke="' + INK + '" stroke-width="3" stroke-dasharray="6 6" stroke-linecap="round" opacity="0.6"/>';
    return ln(p[1], p[2], p[3], p[4], 14, INK) + ln(p[1], p[2], p[3], p[4], 8, col) + '<circle cx="' + f1(p[1]) + '" cy="' + f1(p[2]) + '" r="6.5" fill="#e8472b" stroke="' + INK + '" stroke-width="2.5"/>';
  }
  function draw(mark) {
    var A = sticks(mark ? T : F), B = sticks(mark ? F : T), ids = {}, s = '', i;
    for (i = 0; i < B.length; i++) ids[B[i][0]] = B[i];
    for (i = 0; i < A.length; i++) { s += stick(A[i], mark && !ids[A[i][0]] ? '#2fae7d' : '#e9b65a'); delete ids[A[i][0]]; }
    if (mark) for (i in ids) if (ids.hasOwnProperty(i)) s += stick(ids[i], '', 1);      /* مكان العود قبل نقله */
    return fig('<g transform="translate(480 160) scale(1.7) translate(-480 -160)">' + s + '</g>');      /* المعادلة بعرض الصورة كله */
  }
  return { c: tr('ذكاء'), q: tr('انقل عود ثقاب واحداً فقط لتصح المعادلة. كيف تصير؟'), o: [matchTxt(opts[0]), matchTxt(opts[1]), matchTxt(opts[2]), matchTxt(opts[3])], ok: okI, vis: draw(0), rev: draw(1),
    why: TF('بنقل عود واحد تصير {0}، ولا يوصل نقل عود واحد إلى أي اختيار آخر', matchTxt(T)), dbg: { F: F, T: T, opts: opts, kind: kind } };
};

/* ---------- ورقة مطوية مثقوبة: كيف تبدو بعد فتحها؟ ---------- */
PZ.fold = function (d) {
  var two = d >= 2 ? 1 : 0, vert = two || rnd(2) ? pick(['L', 'R']) : '', horz = two || !vert ? pick(['T', 'B']) : '', nH = d >= 3 ? 2 : 1, holes = [], x, y, i, k, guard = 0, key, ans, opts, cand, keys, okI, c0 = vert === 'L' ? 2 : 0, c1 = vert === 'R' ? 1 : 3, r0 = horz === 'T' ? 2 : 0, r1 = horz === 'B' ? 1 : 3;
  /* الورقة 4×4 خانات. L: النصف الأيسر يُطوى على الأيمن فيبقى الأيمن، R بالعكس؛ T: الأعلى يُطوى على الأسفل، B بالعكس. الثقب في الجزء الباقي. */
  if (!vert) { c0 = 0; c1 = 3; } if (!horz) { r0 = 0; r1 = 3; }
  if (d >= 3) {
    /* أصعب درجة: ثقبان على قطر الربع الباقي، أو ثلاثة ثقوب فيه. (ثقبان في صف واحد أو عمود واحد يجعلان المرآة والإزاحة سواء، فلا يصلحان.) */
    holes = [[c0, r0], [c1, r1], [c1, r0], [c0, r1]];
    if (rnd(2)) holes = rnd(2) ? holes.slice(0, 2) : holes.slice(2); else holes.splice(rnd(4), 1);
  } else holes.push([ri(c0, c1), ri(r0, r1)]);
  /* الثقوب بعد الفتح. لكل اتجاه: 0 لا شيء، 1 صورة مرآة حول خط الطي (الصحيح)، 2 نسخة مزاحة نصف ورقة (خطأ شائع)؛ pt: صورة حول مركز الورقة وحدها */
  function open(ax, ay, pt) {
    var s = {}, i, h, out = [], k, X, Y, a, b;
    for (i = 0; i < holes.length; i++) {
      h = holes[i];
      if (pt) { s[h.join()] = 1; s[(3 - h[0]) + ',' + (3 - h[1])] = 1; continue; }
      X = [h[0]]; if (ax === 1) X.push(3 - h[0]); if (ax === 2) X.push((h[0] + 2) % 4);
      Y = [h[1]]; if (ay === 1) Y.push(3 - h[1]); if (ay === 2) Y.push((h[1] + 2) % 4);
      for (a = 0; a < X.length; a++) for (b = 0; b < Y.length; b++) s[X[a] + ',' + Y[b]] = 1;
    }
    for (k in s) if (s.hasOwnProperty(k)) out.push(k);
    return out.sort();
  }
  ans = open(vert ? 1 : 0, horz ? 1 : 0, 0);
  /* أولاً ما له عدد ثقوب الجواب نفسه، حتى لا يُعرف الجواب من عدد الثقوب؛ ثم غيره إن لزم */
  cand = two ? shuffle([open(2, 2, 0), open(1, 2, 0), open(2, 1, 0)]).concat(shuffle([open(0, 0, 1), open(1, 0, 0), open(0, 1, 0)])) :
    vert ? shuffle([open(2, 0, 0), open(0, 1, 0), open(0, 2, 0), open(0, 0, 1)]).concat([open(1, 1, 0), open(0, 0, 0)]) :
      shuffle([open(0, 2, 0), open(1, 0, 0), open(2, 0, 0), open(0, 0, 1)]).concat([open(1, 1, 0), open(0, 0, 0)]);
  keys = {}; keys[ans.join(';')] = 1; opts = [ans];
  for (i = 0; i < cand.length && opts.length < 4; i++) if (!keys[cand[i].join(';')]) { keys[cand[i].join(';')] = 1; opts.push(cand[i]); }
  opts = shuffle(opts); okI = opts.indexOf(ans);
  function paper(cx, cy, z, hs, lines) {
    var s = '<rect x="' + f1(cx - 2 * z) + '" y="' + f1(cy - 2 * z) + '" width="' + 4 * z + '" height="' + 4 * z + '" fill="' + (lines ? '#d7f5e5' : '#fff') + '" stroke="' + INK + '" stroke-width="4"/>', i, p;
    if (lines) { if (vert) s += ln(cx, cy - 2 * z, cx, cy + 2 * z, 2, INK, ' stroke-dasharray="7 7"'); if (horz) s += ln(cx - 2 * z, cy, cx + 2 * z, cy, 2, INK, ' stroke-dasharray="7 7"'); }
    for (i = 0; i < hs.length; i++) { p = hs[i].split(','); s += '<circle cx="' + f1(cx - 2 * z + (+p[0] + 0.5) * z) + '" cy="' + f1(cy - 2 * z + (+p[1] + 0.5) * z) + '" r="' + f1(z * 0.28) + '" fill="' + INK + '"/>'; }
    return s;
  }
  function draw(mark) {
    var s = '', cx = mx(142), cy = 172, z = 46, i, x, hs = [], kx0 = cx - 2 * z + c0 * z, ky0 = cy - 2 * z + r0 * z, kw = (c1 - c0 + 1) * z, kh = (r1 - r0 + 1) * z;
    for (i = 0; i < holes.length; i++) hs.push(holes[i].join());
    /* الورقة كلها بخط متقطع، والجزء الباقي بعد الطي مظلَّلاً وفيه الثقب، وسهم لكل طيّة من الجزء المطوي إلى الباقي */
    s += '<rect x="' + f1(cx - 2 * z) + '" y="' + f1(cy - 2 * z) + '" width="' + 4 * z + '" height="' + 4 * z + '" fill="#fff" stroke="' + INK + '" stroke-width="3" stroke-dasharray="9 7"/>';
    s += '<rect x="' + f1(kx0) + '" y="' + f1(ky0) + '" width="' + kw + '" height="' + kh + '" fill="#cfe0ff" stroke="' + INK + '" stroke-width="4"/>';
    for (i = 0; i < hs.length; i++) s += '<circle cx="' + f1(cx - 2 * z + (holes[i][0] + 0.5) * z) + '" cy="' + f1(cy - 2 * z + (holes[i][1] + 0.5) * z) + '" r="' + f1(z * 0.28) + '" fill="' + INK + '"/>';
    if (vert) s += arrowLn(cx + (vert === 'L' ? -1.5 : 1.5) * z, cy - 2 * z - 20, cx + (vert === 'L' ? 0.9 : -0.9) * z, cy - 2 * z - 20, '#e8472b');
    if (horz) s += arrowLn(cx + (RTL ? 2 * z + 22 : -2 * z - 22), cy + (horz === 'T' ? -1.5 : 1.5) * z, cx + (RTL ? 2 * z + 22 : -2 * z - 22), cy + (horz === 'T' ? 0.9 : -0.9) * z, '#e8472b');
    for (i = 0; i < 4; i++) { x = mx(418 + i * 148); s += '<g' + (mark && i !== okI ? ' opacity="0.3"' : '') + '>' + paper(x, 204, 28, opts[i], mark && i === okI) + '</g>' + badge(x, 110, i + 1); }
    return fig(s);
  }
  return { c: tr('ذكاء بصري'), q: two ? tr('طُويت الورقة مرتين كما يدل السهمان، ثم ثُقبت وهي مطوية. كيف تبدو بعد فتحها؟') : tr('طُويت الورقة كما يدل السهم، ثم ثُقبت وهي مطوية. كيف تبدو بعد فتحها؟'), o: figOpts(), ok: okI, vis: draw(0), rev: draw(1),
    why: two ? TF('كل ثقب يمر في أربع طبقات، فيظهر في الأرباع الأربعة متقابلاً حول خطَّي الطي: الشكل {0}', okI + 1) : TF('كل ثقب يمر في طبقتين، فيظهر مرتين متقابلتين حول خط الطي: الشكل {0}', okI + 1), dbg: { vert: vert, horz: horz, holes: holes, opts: opts } };
};

/* ---------- للصغار: أين أكثر؟ ---------- */
PZ.more = function (d) {
  var counts = shuffle(d <= 0 ? pick([[2, 4, 6, 9], [1, 3, 5, 8], [3, 5, 7, 9]]) : pick([[4, 5, 6, 7], [5, 6, 7, 8], [6, 7, 8, 9], [3, 4, 5, 6]])), less = rnd(2), best = 0, k, col = pick(PCOL).hex;
  for (k = 1; k < 4; k++) if (less ? counts[k] < counts[best] : counts[k] > counts[best]) best = k;
  var SL = [shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]), shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]), shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]), shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8])];
  function draw(mark) {
    var s = '', k, i, cx, slots, z = 44;
    for (k = 0; k < 4; k++) {
      cx = mx(120 + k * 240); slots = SL[k];
      s += '<g' + (mark && k !== best ? ' opacity="0.3"' : '') + '><rect x="' + f1(cx - 76) + '" y="112" width="152" height="152" rx="12" fill="' + (mark && k === best ? '#d7f5e5' : '#fff') + '" stroke="' + INK + '" stroke-width="4"/>';
      for (i = 0; i < counts[k]; i++) s += grp(cx + (slots[i] % 3 - 1) * z, 188 + (Math.floor(slots[i] / 3) - 1) * z, 0, col, shapeBody('star', 17));
      s += '</g>' + badge(cx, 62, k + 1);
    }
    return fig(s);
  }
  return { c: tr('دقة ملاحظة'), q: less ? tr('أي شكل فيه أقل عدد من النجوم؟') : tr('أي شكل فيه أكبر عدد من النجوم؟'), o: figOpts(), ok: best, vis: draw(0), rev: draw(1), why: less ? TF('في الشكل {0} أقل عدد من النجوم', best + 1) : TF('في الشكل {0} أكبر عدد من النجوم', best + 1),
    dbg: { counts: counts, less: less } };
};

/* ---------- للصغار: أيها يطابق؟ ---------- */
PZ.same = function (d) {
  var SH = ['cir', 'sq', 'tri', 'star', 'dia'], m = [rnd(5), rnd(4), rnd(5), rnd(4)], opts = [], keys = {}, v, k, guard = 0, okI, two = d >= 1;
  if (two) while (m[3] === m[1]) m[3] = rnd(4);
  keys[m.join()] = 1;
  /* الاختيارات: المطابق، وثلاثة تخالفه في صفة واحدة (الشكل أو اللون؛ وفي الدرجة الثانية الشكل الصغير الذي بداخله أو لونه) */
  while (opts.length < 3 && guard++ < 200) {
    v = m.slice(); k = two ? rnd(4) : rnd(2);
    v[k] = (v[k] + 1 + rnd(k % 2 ? 3 : 4)) % (k % 2 ? 4 : 5);
    if (two && v[3] === v[1]) continue;
    if (!keys[v.join()]) { keys[v.join()] = 1; opts.push(v); }
  }
  opts.push(m); opts = shuffle(opts); okI = opts.indexOf(m);
  function one(x, y, v, r) { return grp(x, y, 0, PCOL[v[1]].hex, shapeBody(SH[v[0]], r)) + (two ? grp(x, y, 0, PCOL[v[3]].hex, shapeBody(SH[v[2]], r * 0.4)) : ''); }
  function draw(mark) {
    var s = '', i, x = mx(110);
    s += '<rect x="' + f1(x - 78) + '" y="92" width="156" height="156" rx="12" fill="#ffe9a6" stroke="' + INK + '" stroke-width="5"/>' + one(x, 170, m, 52);
    for (i = 0; i < 4; i++) { x = mx(376 + i * 158); s += optBox(x, 196, 126, 126, i + 1, mark && i !== okI, mark && i === okI) + '<g' + (mark && i !== okI ? ' opacity="0.3"' : '') + '>' + one(x, 196, opts[i], 42) + '</g>'; }
    return fig(s);
  }
  return { c: tr('دقة ملاحظة'), q: tr('أي شكل يطابق تماماً الشكل الذي في الإطار الأصفر؟'), o: figOpts(), ok: okI, vis: draw(0), rev: draw(1), why: TF('الشكل {0} هو نفسه شكلاً ولوناً', okI + 1), dbg: { m: m, opts: opts, two: two ? 1 : 0 } };
};

/* ---------- تشابه الأشكال: الأول إلى الثاني كالثالث إلى ماذا؟ ---------- */
/* الشكل [النوع، اللون، الحجم (0 صغير، 1 كبير)، نقطة في وسطه (0 لا، 1 نعم)] */
var ANAN = ['نوع الشكل', 'اللون', 'الحجم', 'النقطة التي في الوسط'];
PZ.ana = function (d) {
  var SH = ['cir', 'sq', 'tri', 'star', 'dia'], NV = [5, 4, 2, 2], nS = d <= 1 ? 1 : d === 2 ? 2 : 3, ord = shuffle([0, 1, 2, 3]), S = ord.slice(0, nS).sort(), U = shuffle(ord.slice(nS)), A, B, C, D, k, i, pool = [], seen = {}, opts, okI, v, nU, guard = 0;
  function other(k, x) { var y; do { y = rnd(NV[k]); } while (y === x); return y; }
  function add(x) { var key = x.join(); if (!seen[key]) { seen[key] = 1; pool.push(x); } }
  A = [rnd(5), rnd(4), rnd(2), rnd(2)];
  B = A.slice(); for (i = 0; i < S.length; i++) B[S[i]] = other(S[i], A[S[i]]);
  nU = U.length === 1 ? 1 : 1 + rnd(2);
  C = A.slice(); for (i = 0; i < nU; i++) C[U[i]] = other(U[i], A[U[i]]);      /* الثالث يخالف الأول في ما لا يتغير */
  D = C.slice(); for (i = 0; i < S.length; i++) D[S[i]] = B[S[i]];
  seen[D.join()] = 1;
  add(C.slice()); add(B.slice());      /* بلا تغيير، ونسخة من الثاني */
  for (i = 0; i < S.length; i++) { v = D.slice(); v[S[i]] = C[S[i]]; add(v); }      /* تغيير ناقص */
  for (i = 0; i < nU; i++) { v = D.slice(); v[U[i]] = A[U[i]]; add(v); }      /* أخذ من الثاني ما يجب أن يبقى */
  pool = shuffle(pool);
  while (pool.length < 3 && guard++ < 100) { v = D.slice(); k = rnd(4); v[k] = other(k, D[k]); add(v); }
  opts = shuffle(pool.slice(0, 3).concat([D])); okI = opts.indexOf(D);
  function one(x, y, f, R) {
    var r = f[2] ? R : R * 0.56, dy = SH[f[0]] === 'tri' ? r * 0.16 : 0;
    return grp(x, y, 0, PCOL[f[1]].hex, shapeBody(SH[f[0]], r)) + (f[3] ? '<circle cx="' + f1(x) + '" cy="' + f1(y + dy) + '" r="' + f1(r * 0.2) + '" fill="' + INK + '"/>' : '');
  }
  function draw(mark) {
    var s = '', xs = [82, 252], ys = [86, 234], F = [[A, B], [C, null]], r, c, x, y, i;
    for (r = 0; r < 2; r++) {
      for (c = 0; c < 2; c++) {
        x = mx(xs[c]); y = ys[r];
        s += '<rect x="' + f1(x - 55) + '" y="' + f1(y - 55) + '" width="110" height="110" rx="10" fill="' + (r && c ? (mark ? '#d7f5e5' : '#ffe9a6') : '#fff') + '" stroke="' + INK + '" stroke-width="4"/>';
        s += r && c ? (mark ? one(x, y, D, 38) : tx(x, y, '?', 54)) : one(x, y, F[r][c], 38);
      }
      s += arrowLn(mx(146), ys[r], mx(188), ys[r]);
    }
    for (i = 0; i < 4; i++) { x = mx(446 + i * 138); s += optBox(x, 196, 112, 112, i + 1, mark && i !== okI, mark && i === okI) + '<g' + (mark && i !== okI ? ' opacity="0.3"' : '') + '>' + one(x, 196, opts[i], 38) + '</g>'; }
    return fig(s);
  }
  return { c: tr('ذكاء بصري'), q: tr('في الصف الأول تغيّر الشكل كما يدل السهم. أي شكل يأتي مكان علامة الاستفهام إذا تغيّر شكل الصف الثاني بالطريقة نفسها؟'), o: figOpts(), ok: okI, vis: draw(0), rev: draw(1),
    why: nS === 1 ? TF('في الصف الأول تغيّر شيء واحد: {0}. يتغير في الصف الثاني الشيء نفسه ويبقى غيره: الشكل {1}', tr(ANAN[S[0]]), okI + 1) :
      nS === 2 ? TF('في الصف الأول تغيّر شيئان: {0} و{1}. يتغيران في الصف الثاني بالطريقة نفسها ويبقى غيرهما: الشكل {2}', tr(ANAN[S[0]]), tr(ANAN[S[1]]), okI + 1) :
        TF('في الصف الأول تغيّرت ثلاثة أشياء: {0} و{1} و{2}. تتغير في الصف الثاني بالطريقة نفسها ويبقى الباقي: الشكل {3}', tr(ANAN[S[0]]), tr(ANAN[S[1]]), tr(ANAN[S[2]]), okI + 1),
    dbg: { A: A, B: B, C: C, opts: opts, S: S } };
};

/* ---------- سلسلة أسهم: سهم يدور (وقد يتغير لونه) خطوة بعد خطوة، فما التالي؟ ---------- */
/* الاتجاه من 0 إلى 7: كل واحد 45 درجة باتجاه عقارب الساعة */
PZ.vseq = function (d) {
  var n = 5, grow = d >= 3 ? 1 : 0, step = d <= 1 ? pick([1, 2, -1, -2]) : grow ? pick([1, -1]) : pick([1, 2, 3, -1, -2, -3]), per = d <= 1 ? 1 : pick([2, 3]), pal = shuffle([0, 1, 2, 3]), ang = [], col = [], a = rnd(8), i, ans, opts, seen = {}, cand, okI, last;
  function m8(x) { return ((x % 8) + 8) % 8; }
  for (i = 0; i <= n; i++) { ang.push(m8(a)); col.push(pal[i % per]); a += grow ? step * (i + 1) : step; }
  ans = [ang[n], col[n]]; last = grow ? step * (n - 1) : step;
  /* الاختيارات: الجواب، ثم ما يشبهه: لم يدر، دار كما دار في آخر مرة (حين يزيد الدوران)، دار أكثر أو أقل، انعكس، أو لونه لون غيره */
  cand = [[ang[n - 1], col[n]], [m8(ang[n - 1] + last), col[n]], [m8(ang[n] + 4), col[n]], [m8(ang[n] + (step > 0 ? 1 : -1)), col[n]], [m8(ang[n] - (step > 0 ? 1 : -1)), col[n]], [m8(ang[n] + 2), col[n]]];
  if (per > 1) cand = shuffle([[ang[n], col[n - 1]], [ang[n], pal[3]], [ang[n - 1], col[n - 1]]]).slice(0, 2).concat(shuffle(cand));
  else cand = shuffle(cand);
  seen[ans.join()] = 1; opts = [];
  for (i = 0; i < cand.length && opts.length < 3; i++) if (!seen[cand[i].join()]) { seen[cand[i].join()] = 1; opts.push(cand[i]); }
  opts.push(ans); opts = shuffle(opts); okI = opts.indexOf(ans);
  function one(x, y, e, k) { return grp(x, y, e[0] * 45, PCOL[e[1]].hex, k === 1 ? ARROW : '<g transform="scale(' + k + ')">' + ARROW + '</g>'); }
  function draw(mark) {
    var s = '', i, x, w = 104, x0 = (FW - (n + 1) * w) / 2 + w / 2;
    for (i = 0; i <= n; i++) {
      x = mx(x0 + i * w);
      if (i < n) s += one(x, 60, [ang[i], col[i]], 1);
      else s += '<rect x="' + f1(x - 46) + '" y="14" width="92" height="92" rx="10" fill="' + (mark ? '#d7f5e5' : '#ffe9a6') + '" stroke="' + INK + '" stroke-width="4"/>' + (mark ? one(x, 60, ans, 0.95) : tx(x, 60, '?', 54));
    }
    for (i = 0; i < 4; i++) { x = mx(210 + i * 180); s += optBox(x, 244, 100, 100, i + 1, mark && i !== okI, mark && i === okI) + '<g' + (mark && i !== okI ? ' opacity="0.3"' : '') + '>' + one(x, 244, opts[i], 1) + '</g>'; }
    return fig(s);
  }
  return { c: tr('ذكاء بصري'), q: tr('السهم يتغير من شكل إلى الذي بعده بقاعدة ثابتة. أي شكل يأتي مكان علامة الاستفهام؟'), o: figOpts(), ok: okI, vis: draw(0), rev: draw(1),
    why: (grow ? TF(step > 0 ? 'الدوران باتجاه عقارب الساعة يزيد في كل خطوة: {0} ثم {1} ثم {2} ثم {3}، فالتالي {4}' : 'الدوران عكس عقارب الساعة يزيد في كل خطوة: {0} ثم {1} ثم {2} ثم {3}، فالتالي {4}', LT('45°'), LT('90°'), LT('135°'), LT('180°'), LT('225°')) :
      TF(step > 0 ? 'السهم يدور {0} باتجاه عقارب الساعة في كل خطوة' : 'السهم يدور {0} عكس عقارب الساعة في كل خطوة', LT(Math.abs(step) * 45 + '°'))) + (per === 2 ? '. ' + tr('اللونان يتبادلان') : per === 3 ? '. ' + tr('الألوان الثلاثة تتكرر بالترتيب نفسه') : ''),
    dbg: { ang: ang, col: col, opts: opts, step: step, grow: grow, per: per } };
};

/* ---------- المكعب المدهون: كم مكعباً صغيراً له كذا وجهاً مدهوناً؟ ---------- */
PZ.paint = function (d) {
  var n = d >= 3 ? 4 : 3, k = d <= 1 ? pick([3, 0]) : d === 2 ? pick([2, 1]) : pick([2, 1, 0]), m = n - 2, v = k === 3 ? 8 : k === 2 ? 12 * m : k === 1 ? 6 * m * m : m * m * m,
    pal = pick([['#a9cdff', '#3f7ef0', '#2a58b0'], ['#ffb9ad', '#e8472b', '#a83220'], ['#a8ebd0', '#2fae7d', '#1f7a57'], ['#fff0a8', '#f4b62b', '#b9851a']]),
    traps = k === 3 ? [6, 4, 12] : k === 2 ? (n === 3 ? [8, 6, 24] : [12, 16, 32]) : k === 1 ? (n === 3 ? [9, 8, 12] : [16, 12, 36]) : (n === 3 ? [0, 3, 9] : [4, 16, 27]),
    w = optN(v, traps, 0), A = n === 3 ? 40 : 30, B = A / 2, ox = FW / 2, oy = 160, q, why;
  function P(x, y, z) { return f1(ox + (x - y) * A) + ',' + f1(oy + (x + y - n) * B - (z - n / 2) * A); }
  function draw(mark) {
    var s = '', i, j, hit;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      /* مربع على وجه ظاهر: مكعبه الصغير له وجه مدهون، ووجه آخر لكل حافة يقع عليها */
      hit = !mark || k === 0 || 1 + (i === 0 || i === n - 1 ? 1 : 0) + (j === 0 || j === n - 1 ? 1 : 0) === k;
      s += '<polygon points="' + P(i, j, n) + ' ' + P(i + 1, j, n) + ' ' + P(i + 1, j + 1, n) + ' ' + P(i, j + 1, n) + '" fill="' + (hit ? pal[0] : '#eef1f2') + '"/>';
      s += '<polygon points="' + P(i, n, j + 1) + ' ' + P(i + 1, n, j + 1) + ' ' + P(i + 1, n, j) + ' ' + P(i, n, j) + '" fill="' + (hit ? pal[1] : '#dfe4e6') + '"/>';
      s += '<polygon points="' + P(n, i, j + 1) + ' ' + P(n, i + 1, j + 1) + ' ' + P(n, i + 1, j) + ' ' + P(n, i, j) + '" fill="' + (hit ? pal[2] : '#cdd4d7') + '"/>';
    }
    return fig('<g stroke="' + INK + '" stroke-width="3" stroke-linejoin="round">' + s + '</g>');
  }
  q = TF('مكعب كبير مكوَّن من {0} مكعباً صغيراً ({1}). دُهنت أوجهه الستة من الخارج، ثم فُكّ إلى مكعباته الصغيرة.', n * n * n, LT(n + ' × ' + n + ' × ' + n)) + ' ' +
    (k === 3 ? tr('كم مكعباً صغيراً دُهنت ثلاثة من أوجهه؟') : k === 2 ? tr('كم مكعباً صغيراً دُهن وجهان فقط من أوجهه؟') : k === 1 ? tr('كم مكعباً صغيراً دُهن وجه واحد فقط من أوجهه؟') : tr('كم مكعباً صغيراً لم يُدهن أي وجه من أوجهه؟'));
  why = k === 3 ? tr('هي مكعبات الزوايا الثماني، وعدد الزوايا 8 في أي مكعب') :
    k === 2 ? TF('هي المكعبات التي على الأحرف بين الزوايا: 12 حرفاً، فالعدد {0}', LT('12 × ' + m + ' = ' + v)) :
      k === 1 ? TF('هي المكعبات التي في وسط الأوجه: 6 أوجه، فالعدد {0}', LT('6 × ' + m * m + ' = ' + v)) :
        TF('هي المكعبات الداخلية التي لا يظهر منها شيء: {0}', LT(m + ' × ' + m + ' × ' + m + ' = ' + v));
  return { c: tr('ذكاء'), q: q, o: w.o, ok: w.ok, vis: draw(0), rev: draw(1), why: why, dbg: { n: n, k: k, v: v } };
};

/* ---------- إكس أو: الدور على O، أين يلعب؟ ---------- */
var XOL = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], XOPOOL = null;
function xoWin(b, p) { var i, l; for (i = 0; i < 8; i++) { l = XOL[i]; if (b[l[0]] === p && b[l[1]] === p && b[l[2]] === p) return true; } return false; }
/* قيمة الوضع عند O بأفضل لعب من الطرفين: 1 يفوز O، 0 تعادل، -1 يفوز X؛ turn من عليه الدور */
function xoVal(b, turn) {
  var i, c, v, best = turn === 'O' ? -2 : 2, any = false;
  if (xoWin(b, 'O')) return 1;
  if (xoWin(b, 'X')) return -1;
  for (i = 0; i < 9; i++) if (!b[i]) { any = true; c = b.slice(); c[i] = turn; v = xoVal(c, turn === 'O' ? 'X' : 'O'); if (turn === 'O' ? v > best : v < best) best = v; }
  return any ? best : 0;
}
/* كل الأوضاع: ثلاث X واثنتان O بلا خط مكتمل، والدور على O وأمامه أربع خانات.
   0: خانة واحدة تفوز فوراً. 1: لا فوز فوري، و X يهدد خطاً واحداً، وسدّه لا يخسر. 2: لا فوز فوري، وخانة واحدة تضمن الفوز لأنها تصنع تهديدين ولا تترك لـ X فوزاً. */
function xoPool() {
  var m, n, i, b, e, wn, xt, vals, c, d, e2, ot, xn, k, j;
  if (XOPOOL) return XOPOOL;
  XOPOOL = [[], [], []];
  function cnt(x) { var s = 0; while (x) { s += x & 1; x >>= 1; } return s; }
  for (m = 0; m < 512; m++) if (cnt(m) === 3) for (n = 0; n < 512; n++) if (!(n & m) && cnt(n) === 2) {
    b = []; e = [];
    for (i = 0; i < 9; i++) { b.push(m >> i & 1 ? 'X' : n >> i & 1 ? 'O' : ''); if (!b[i]) e.push(i); }
    if (xoWin(b, 'X') || xoWin(b, 'O')) continue;
    wn = []; xt = []; vals = [];
    for (j = 0; j < 4; j++) { c = b.slice(); c[e[j]] = 'O'; if (xoWin(c, 'O')) wn.push(e[j]); vals.push(xoVal(c, 'X')); c = b.slice(); c[e[j]] = 'X'; if (xoWin(c, 'X')) xt.push(e[j]); }
    if (wn.length === 1) XOPOOL[0].push([b, wn[0]]);
    if (wn.length === 0 && xt.length === 1 && vals[e.indexOf(xt[0])] >= 0) XOPOOL[1].push([b, xt[0]]);
    if (wn.length === 0) {
      k = -1; for (j = 0; j < 4; j++) if (vals[j] === 1) k = k === -1 ? j : -2;
      if (k >= 0) {
        c = b.slice(); c[e[k]] = 'O'; ot = 0; xn = 0;
        for (j = 0; j < 4; j++) if (j !== k) { d = c.slice(); d[e[j]] = 'O'; if (xoWin(d, 'O')) ot++; d = c.slice(); d[e[j]] = 'X'; if (xoWin(d, 'X')) xn++; }
        if (ot >= 2 && xn === 0) XOPOOL[2].push([b, e[k]]);
      }
    }
  }
  return XOPOOL;
}
PZ.xo = function (d) {
  var kind = d <= 0 ? 0 : d === 1 ? 1 : 2, P = pick(xoPool()[kind]), b = P[0], ans = P[1], e = [], i, num = {}, ord, okI;
  for (i = 0; i < 9; i++) if (!b[i]) e.push(i);
  ord = shuffle(e); for (i = 0; i < 4; i++) num[ord[i]] = i + 1;      /* أرقام الخانات الفارغة بترتيب عشوائي: موضع الجواب بين الاختيارات عشوائي */
  okI = num[ans] - 1;
  function draw(mark) {
    var s = '', z = 88, x0 = FW / 2 - 1.5 * z, y0 = FH / 2 - 1.5 * z, i, cx, cy, r = 27;
    if (mark) s += '<rect x="' + f1(x0 + (ans % 3) * z + 5) + '" y="' + f1(y0 + Math.floor(ans / 3) * z + 5) + '" width="' + (z - 10) + '" height="' + (z - 10) + '" rx="8" fill="#d7f5e5"/>';
    for (i = 1; i < 3; i++) s += ln(x0 + i * z, y0 + 4, x0 + i * z, y0 + 3 * z - 4, 7, INK) + ln(x0 + 4, y0 + i * z, x0 + 3 * z - 4, y0 + i * z, 7, INK);
    for (i = 0; i < 9; i++) {
      cx = x0 + (i % 3 + 0.5) * z; cy = y0 + (Math.floor(i / 3) + 0.5) * z;
      if (b[i] === 'X') s += ln(cx - r, cy - r, cx + r, cy + r, 13, '#e8472b') + ln(cx + r, cy - r, cx - r, cy + r, 13, '#e8472b');
      else if (b[i] === 'O' || (mark && i === ans)) s += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="' + r + '" fill="none" stroke="#3f7ef0" stroke-width="13"/>';
      else s += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="21" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3"' + (mark ? ' opacity="0.35"' : '') + '/>' + tx(cx, cy, num[i], 28, INK, mark ? ' opacity="0.35"' : '');
    }
    return fig(s);
  }
  return { c: tr('ذكاء'), q: kind === 0 ? tr('في لعبة إكس أو، الدور على O. في أي خانة يلعب ليفوز فوراً؟') : kind === 1 ? tr('في لعبة إكس أو، الدور على O. في أي خانة يجب أن يلعب حتى لا يخسر؟') : tr('في لعبة إكس أو، الدور على O. في أي خانة يلعب ليضمن الفوز مهما لعب X بعده؟'),
    o: ['1', '2', '3', '4'], ok: okI, vis: draw(0), rev: draw(1),
    why: kind === 0 ? TF('الخانة {0} تكمل ثلاث O في خط واحد', okI + 1) : kind === 1 ? TF('X يهدد بإكمال خط، والخانة {0} وحدها تمنعه', okI + 1) : TF('اللعب في الخانة {0} يصنع تهديدين في خطين معاً، و X لا يسدّ إلا واحداً', okI + 1),
    dbg: { b: b, ans: ans, num: num, kind: kind } };
};

/* ---------- المصابيح: كل مصباح تضغطه ينقلب هو وجيرانه؛ أيها تضغط لتضيء كلها؟ ---------- */
/* شبكة 3×3 مرقمة من 1 إلى 9 صفاً صفاً. الضغطات فيها مستقلة: كل مجموعة ضغطات تعطي حالاً مختلفة، فالحل وحيد. */
function lampT(k) { var x = k % 3, y = Math.floor(k / 3), t = [k]; if (x > 0) t.push(k - 1); if (x < 2) t.push(k + 1); if (y > 0) t.push(k - 3); if (y < 2) t.push(k + 3); return t; }
PZ.lamps = function (d) {
  var two = d >= 1 ? 1 : 0, a, b, st = [1, 1, 1, 1, 1, 1, 1, 1, 1], i, t, guard = 0, share, opts = [], seen = {}, ans, o, okI, key;
  function hit(k) { var t = lampT(k), i; for (i = 0; i < t.length; i++) st[t[i]] = 1 - st[t[i]]; }
  function ov(a, b) { var ta = lampT(a), tb = lampT(b), i, n = 0; for (i = 0; i < ta.length; i++) if (tb.indexOf(ta[i]) >= 0) n++; return n; }
  if (two) {      /* الدرجة 1: الضغطتان لا تمسّان مصباحاً مشتركاً؛ الأعلى: تتداخلان */
    o = []; for (a = 0; a < 9; a++) for (b = a + 1; b < 9; b++) { share = ov(a, b); if (d === 1 ? share === 0 : share > 0) o.push([a, b]); }
    o = pick(o); a = o[0]; b = o[1];
  } else a = rnd(9);
  hit(a); if (two) hit(b);
  ans = two ? [Math.min(a, b), Math.max(a, b)] : [a]; seen[ans.join()] = 1; opts.push(ans);
  /* الاختيارات الأخرى: مصابيح أخرى (أو أزواج تشارك الجواب مصباحاً أولاً) */
  guard = 0;
  while (opts.length < 4 && guard++ < 400) {
    if (two) { o = guard < 150 && rnd(3) ? [pick(ans), rnd(9)] : [rnd(9), rnd(9)]; if (o[0] === o[1]) continue; o = [Math.min(o[0], o[1]), Math.max(o[0], o[1])]; } else o = [rnd(9)];
    key = o.join(); if (!seen[key]) { seen[key] = 1; opts.push(o); }
  }
  opts = shuffle(opts); okI = opts.indexOf(ans);
  function draw(mark) {
    var s = '', g = 92, x0 = FW / 2 - g, y0 = FH / 2 - g, i, cx, cy, on, pressed;
    for (i = 0; i < 9; i++) {
      cx = x0 + (i % 3) * g; cy = y0 + Math.floor(i / 3) * g; on = mark ? 1 : st[i]; pressed = mark && ans.indexOf(i) >= 0;
      if (pressed) s += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="41" fill="none" stroke="#2fae7d" stroke-width="7"/>';
      s += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="32" fill="' + (on ? '#ffd84d' : '#56666b') + '" stroke="' + INK + '" stroke-width="4"/>' + tx(cx, cy, i + 1, 32, on ? INK : CREAM);
    }
    return fig(s);
  }
  function lab(o) { return two ? LT((o[0] + 1) + ' + ' + (o[1] + 1)) : String(o[0] + 1); }
  return { c: tr('ذكاء'), q: tr('كل مصباح تضغطه ينقلب حاله هو والمصابيح الملاصقة له فوقه وتحته وعن جانبيه: المضيء ينطفئ والمطفأ يضيء.') + ' ' + (two ? tr('أي مصباحين تضغطهما لتضيء المصابيح كلها؟') : tr('أي مصباح تضغطه لتضيء المصابيح كلها؟')),
    o: [lab(opts[0]), lab(opts[1]), lab(opts[2]), lab(opts[3])], ok: okI, vis: draw(0), rev: draw(1),
    why: two ? TF('ضغط {0} ثم {1} يقلب كل مصباح مطفأ مرة واحدة، ولا يمسّ المضيء أو يقلبه مرتين، فتضيء كلها', ans[0] + 1, ans[1] + 1) : TF('المصابيح المطفأة هي المصباح {0} وما يلاصقه بالضبط، فضغطه يضيئها كلها', ans[0] + 1),
    dbg: { st: st.slice(), opts: opts, two: two } };
};

/* ---------- الروبوت: يتبع الأسهم خانة خانة، فأين يقف؟ ---------- */
PZ.robot = function (d) {
  var W = 6, H = 4, n = d <= 0 ? 4 : d === 1 ? 6 : 9, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], prog, x, y, sx, sy, i, k, seen, good, guard = 0, path, end, cand, opts, keys, c, okI, m;
  function run(p, upto) { var x = sx, y = sy, i, out = [[x, y]]; for (i = 0; i < (upto === undefined ? p.length : upto); i++) { x += DX[p[i]]; y += DY[p[i]]; if (x < 0 || y < 0 || x >= W || y >= H) return null; out.push([x, y]); } return out; }
  do {      /* مسار لا يمر بخانة مرتين */
    sx = rnd(W); sy = rnd(H); prog = []; x = sx; y = sy; seen = {}; seen[x + ',' + y] = 1; good = true;
    for (i = 0; i < n && good; i++) {
      c = shuffle([0, 1, 2, 3]); good = false;
      for (k = 0; k < 4 && !good; k++) { m = c[k]; if (x + DX[m] >= 0 && x + DX[m] < W && y + DY[m] >= 0 && y + DY[m] < H && !seen[(x + DX[m]) + ',' + (y + DY[m])]) { x += DX[m]; y += DY[m]; seen[x + ',' + y] = 1; prog.push(m); good = true; } }
    }
    if (good) {
      path = run(prog); end = path[n]; keys = {}; keys[end.join()] = 1; keys[sx + ',' + sy] = 1; opts = [];
      /* الخانات المرقمة الأخرى: نهايات برامج قريبة (خطوة ناقصة، خطوة معكوسة، خطوتان متبادلتان)، ثم خانات مجاورة للنهاية */
      cand = [path[n - 1]];
      for (i = 0; i < n; i++) { c = prog.slice(); c[i] = (c[i] + 2) % 4; c = run(c); if (c) cand.push(c[n]); c = prog.slice(); c[i] = (c[i] + 1) % 4; c = run(c); if (c) cand.push(c[n]); }
      cand = shuffle(cand);
      for (i = 0; i < 4; i++) cand.push([end[0] + DX[i], end[1] + DY[i]]);
      for (i = 0; i < cand.length && opts.length < 3; i++) { c = cand[i]; if (c[0] >= 0 && c[1] >= 0 && c[0] < W && c[1] < H && !keys[c.join()]) { keys[c.join()] = 1; opts.push(c); } }
      good = opts.length === 3;
    }
  } while (!good && ++guard < 300);
  opts.push(end); opts = shuffle(opts); okI = opts.indexOf(end);
  function draw(mark) {
    var s = '', z = 62, gx = mx(215) - W * z / 2, gy = (FH - H * z) / 2, i, cx, cy, per = n <= 6 ? n : 5, rows = Math.ceil(n / per), aw = 78, px, py, pts = [];
    for (i = 0; i <= W; i++) s += ln(gx + i * z, gy, gx + i * z, gy + H * z, 3, INK);
    for (i = 0; i <= H; i++) s += ln(gx, gy + i * z, gx + W * z, gy + i * z, 3, INK);
    if (mark) { for (i = 0; i <= n; i++) pts.push(f1(gx + (path[i][0] + 0.5) * z) + ',' + f1(gy + (path[i][1] + 0.5) * z)); s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#2fae7d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'; }
    for (i = 0; i < 4; i++) { cx = gx + (opts[i][0] + 0.5) * z; cy = gy + (opts[i][1] + 0.5) * z; s += '<circle cx="' + f1(cx) + '" cy="' + f1(cy) + '" r="22" fill="' + (mark && i === okI ? '#d7f5e5' : CREAM) + '" stroke="' + INK + '" stroke-width="3"' + (mark && i !== okI ? ' opacity="0.35"' : '') + '/>' + tx(cx, cy, i + 1, 30, INK, mark && i !== okI ? ' opacity="0.35"' : ''); }
    /* الروبوت في خانة البداية */
    cx = gx + (sx + 0.5) * z; cy = gy + (sy + 0.5) * z;
    s += '<rect x="' + f1(cx - 21) + '" y="' + f1(cy - 19) + '" width="42" height="38" rx="9" fill="#3f7ef0" stroke="' + INK + '" stroke-width="4"/><circle cx="' + f1(cx - 8) + '" cy="' + f1(cy - 3) + '" r="5" fill="#fff" stroke="' + INK + '" stroke-width="2"/><circle cx="' + f1(cx + 8) + '" cy="' + f1(cy - 3) + '" r="5" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + ln(cx - 7, cy + 9, cx + 7, cy + 9, 3, INK) + ln(cx, cy - 19, cx, cy - 28, 3, INK) + '<circle cx="' + f1(cx) + '" cy="' + f1(cy - 30) + '" r="4" fill="#e8472b" stroke="' + INK + '" stroke-width="2"/>';
    /* البرنامج: الأسهم بالترتيب، وفوق كل سهم رقم خطوته */
    for (i = 0; i < n; i++) {
      px = mx(FW - 480 + (i % per - (per - 1) / 2) * aw + 215); py = FH / 2 + (Math.floor(i / per) - (rows - 1) / 2) * 116 + 16;
      s += tx(px, py - 50, i + 1, 30, INK, ' opacity="0.75"') + '<g transform="translate(' + f1(px) + ' ' + f1(py) + ') rotate(' + prog[i] * 90 + ') scale(0.8)" fill="#f4b62b" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round">' + ARROW + '</g>';
    }
    return fig(s);
  }
  return { c: tr('ذكاء'), q: tr('الروبوت يتحرك خانة واحدة مع كل سهم، سهماً بعد سهم بترتيب أرقامها. في أي خانة مرقّمة يقف في النهاية؟'), o: ['1', '2', '3', '4'], ok: okI, vis: draw(0), rev: draw(1),
    why: TF('نتبع الأسهم خطوة خطوة من خانة الروبوت، فننتهي عند الخانة {0}', okI + 1), dbg: { W: W, H: H, sx: sx, sy: sy, prog: prog, opts: opts } };
};
