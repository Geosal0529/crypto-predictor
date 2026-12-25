/* ---------- شاشة العرض (التلفزيون): هي التي تدير اللعبة ---------- */
function startHost() {
  D.documentElement.className += ' tv';
  $('app').innerHTML = '<div class="stage" id="stage"><div class="top" id="top"></div><div class="main" id="main"></div>' +
    '<div class="side" id="side"></div><div class="ban" id="ban"></div><div class="slam" id="slam"></div>' +
    '<div class="pz" id="pz"><span class="dsp">إيقاف مؤقت</span></div><div class="net" id="net"></div></div>';
  var stage = $('stage'), elTop = $('top'), elMain = $('main'), elSide = $('side'), elBan = $('ban'), elSlam = $('slam'), elPz = $('pz'), elNet = $('net');
  var G, net = null, up = false, everUp = false, t0 = Date.now(), dirty = false, lastBeat = 0, slamT = null, qrFor = '', qrHtml = '', seenM = {}, lastPrune = 0, i;

  function fit() {
    var w = W.innerWidth || D.documentElement.clientWidth, h = W.innerHeight || D.documentElement.clientHeight;
    D.documentElement.style.fontSize = Math.max(5, Math.min(w / 100, h / 56.25)) + 'px';
  }
  fit();
  W.addEventListener('resize', fit);

  function now() { return Date.now(); }
  function fresh() {
    return { room: newCode(), ph: 'lobby', players: [], len: 'm', qs: [], qi: -1, att: 0, who: null, x: [], ev: [], end: '',
      st: 0, until: 0, dur: 0, paused: 0, left: 0, ld: null, v: 0, at: 0, dev: DEV };
  }
  function find(id) { var j; for (j = 0; j < G.players.length; j++) if (G.players[j].id === id) return G.players[j]; return null; }
  function isOn(p) { return now() - p.seen < 9000; }
  function curQ() { return G.qi >= 0 && G.qi < G.qs.length ? G.qs[G.qi] : null; }
  function inGame() { return G.ph !== 'lobby' && G.ph !== 'final'; }
  function inQ() { return G.ph === 'read' || G.ph === 'open' || G.ph === 'ans' || G.ph === 'reveal'; }
  function persist() { G.at = now(); save('ma26.host', G); }
  function sc(n) { return n < 0 ? LRE + '\u2212' + (-n) + PDF : String(n); }   /* الناقص يبقى على يسار الرقم داخل النص العربي */

  /* ----- استرجاع لعبة جارية إذا أُعيد تحميل الصفحة ----- */
  G = load('ma26.host');
  if (!G || !CODE_RE.test(G.room || '') || !G.at || !G.players || !G.qs || now() - G.at > 6 * 3600 * 1000 || (G.dev || null) !== DEV) G = fresh();
  else {
    G.paused = 0;
    /* لعبة تُركت في منتصفها منذ أكثر من 20 دقيقة: نعود إلى غرفة الانتظار بالرمز نفسه */
    if (G.ph !== 'lobby' && now() - G.at > 20 * 60 * 1000) { G.ph = 'lobby'; G.qs = []; G.qi = -1; G.players = []; }
    for (i = 0; i < G.players.length; i++) G.players[i].seen = now() - 4000;
    if (G.ph === 'read' || G.ph === 'open' || G.ph === 'ans') {
      if (curQ()) { resetQ(); G.ph = 'read'; G.dur = Math.round(curQ().readMs / SPEED); G.until = now() + G.dur; } else G.ph = 'lobby';
    } else if (inGame()) { G.until = now() + (G.dur || 4000); }
  }

  /* ----- بناء أسئلة اللعبة ----- */
  function take(key, n) {
    var used = load('ma26.used') || {}, u = used[key] || [], list = BANK[key], free = [], out = [], j;
    for (j = 0; j < list.length; j++) if (u.indexOf(j) < 0) free.push(j);
    if (free.length < n) { u = []; free = []; for (j = 0; j < list.length; j++) free.push(j); }
    free = shuffle(free).slice(0, n);
    for (j = 0; j < free.length; j++) { u.push(free[j]); out.push(list[free[j]]); }
    used[key] = u; save('ma26.used', used);
    return out;
  }
  function mk(a, lv) {
    var o = shuffle([a[2], a[3], a[4], a[5]]), len = a[1].length;
    return { lv: lv, c: a[0], q: a[1], o: o, ok: o.indexOf(a[2]),
      readMs: lv === 2 ? Math.max(4500, Math.min(9000, 2500 + len * 70)) : Math.max(2800, Math.min(5500, 1800 + len * 55)),
      openMs: lv === 2 ? 25000 : 12000, ansMs: lv === 2 ? 10000 : 8000, revMs: lv === 2 ? 6500 : 5000 };
  }
  function buildGame(key) {
    var L = LENS[key], qs = [], hard = [], a, j, kinds, pz;
    a = take('e', L.e); for (j = 0; j < a.length; j++) qs.push(mk(a[j], 0));
    a = take('m', L.m); for (j = 0; j < a.length; j++) qs.push(mk(a[j], 1));
    a = take('h', L.h - L.hp); for (j = 0; j < a.length; j++) hard.push(mk(a[j], 2));
    kinds = shuffle(PZ_KINDS).slice(0, L.hp);
    for (j = 0; j < kinds.length; j++) { pz = PZ[kinds[j]](); pz.lv = 2; pz.ansMs = 10000; pz.revMs = 8000; hard.push(pz); }
    return qs.concat(shuffle(hard));
  }

  /* ----- سير اللعبة ----- */
  function go(ph, ms) {
    ms = Math.round((ms || 0) / SPEED); G.ph = ph; G.dur = ms; G.until = now() + ms; G.paused = 0;
    if (ph !== 'ans') { clearTimeout(slamT); elSlam.className = 'slam'; }
    changed();
  }
  function resetQ() {
    var j;
    G.att = 0; G.who = null; G.x = []; G.ev = []; G.st = 0; G.end = '';
    for (j = 0; j < G.players.length; j++) G.players[j].lk = 0;
  }
  function newGame() {
    var j;
    G.qs = buildGame(G.len); G.qi = -1; resetQ();
    for (j = 0; j < G.players.length; j++) G.players[j].s = 0;
    audioOn();
    go('level', 4200);
  }
  function startQ(n) { G.qi = n; resetQ(); go('read', curQ().readMs); }
  function reveal(kind) { G.end = kind; G.who = null; go('reveal', curQ().revMs); }
  function eligible() { var j; for (j = 0; j < G.players.length; j++) if (!G.players[j].lk && isOn(G.players[j])) return true; return false; }
  function judge(pickI) {
    var q = curQ(), p = find(G.who), L = LV[q.lv];
    if (pickI === q.ok) {
      if (p) p.s += L.pts;
      G.ev.push({ id: G.who, d: L.pts, i: pickI });
      beep('ok'); reveal('ok'); return;
    }
    if (p) { p.s -= L.pen; p.lk = 1; }
    G.ev.push({ id: G.who, d: -L.pen, i: pickI });
    if (pickI >= 0 && G.x.indexOf(pickI) < 0) G.x.push(pickI);
    G.att++; G.who = null; beep('bad');
    if (G.att >= 2 || !eligible()) reveal('bad'); else { G.st = 1; go('open', 8000); }
  }
  function next() {
    var q = curQ();
    if (G.qi >= G.qs.length - 1) { G.ph = 'final'; G.dur = 0; G.paused = 0; beep('win'); changed(); return; }
    if (G.qs[G.qi + 1].lv !== q.lv) go('board', 7000); else startQ(G.qi + 1);
  }
  function timeout() {
    var ph = G.ph;
    if (ph === 'level') startQ(G.qi + 1);
    else if (ph === 'read') { go('open', curQ().openMs); beep('open'); }
    else if (ph === 'open') reveal(G.att ? 'bad' : 'time');
    else if (ph === 'ans') judge(-1);
    else if (ph === 'reveal') next();
    else if (ph === 'board') go('level', 4200);
  }
  function skip() {
    var ph = G.ph;
    G.paused = 0;
    if (ph === 'read' || ph === 'open' || ph === 'ans') reveal('skip'); else timeout();
  }
  function control(cmd, arg) {
    if (cmd === 'len') { if (G.ph === 'lobby' && LENS[arg]) { G.len = arg; changed(); } }
    else if (cmd === 'start') { if ((G.ph === 'lobby' || G.ph === 'final') && G.players.length) newGame(); }
    else if (cmd === 'lobby') { if (G.ph === 'final') { G.ph = 'lobby'; changed(); } }
    else if (cmd === 'pause') { if (inGame() && !G.paused) { G.paused = 1; G.left = Math.max(0, G.until - now()); changed(); } }
    else if (cmd === 'resume') { if (G.paused) { G.paused = 0; G.until = now() + G.left; changed(); } }
    else if (cmd === 'skip') { if (inGame()) skip(); }
    else if (cmd === 'end') { if (inGame()) { G.ph = 'final'; G.dur = 0; G.paused = 0; changed(); } }
  }
  function buzz(p, k) {
    if (G.ph !== 'open' || G.paused || k !== G.qi || p.lk) return;
    G.who = p.id;
    slam(p); beep('buzz');
    go('ans', curQ().ansMs);
  }
  function answer(p, k, pickI) {
    if (G.ph !== 'ans' || G.paused || p.id !== G.who || k !== G.qi) return;
    pickI = parseInt(pickI, 10);
    if (!(pickI >= 0 && pickI < 4) || G.x.indexOf(pickI) >= 0) return;
    judge(pickI);
  }

  /* ----- رسائل اللاعبين ----- */
  function freeColor() {
    var c, j, usedC;
    for (c = 0; c < COLORS.length; c++) {
      usedC = false;
      for (j = 0; j < G.players.length; j++) if (G.players[j].c === c) usedC = true;
      if (!usedC) return c;
    }
    return G.players.length % COLORS.length;
  }
  function onMsg(txt) {
    var m, p, t = now(), name, j;
    try { m = JSON.parse(txt); } catch (e) { return; }
    if (!m || typeof m.id !== 'string' || !m.id || m.id.length > 24) return;
    if (m.m) { if (seenM[m.m]) return; seenM[m.m] = t; }     /* الرسالة نفسها تصل عبر أكثر من خادم */
    p = find(m.id);
    if (m.t === 'j') {
      name = cleanName(m.n);
      if (!name) return;
      if (p) { p.n = name; p.seen = t; }
      else if (G.players.length < MAXP) { G.players.push({ id: m.id, n: name, s: 0, c: freeColor(), seen: t, lk: 0 }); beep('join'); }
      changed(); return;
    }
    if (!p) return;
    p.seen = t;
    if (m.t === 'x') {
      if (G.ph === 'lobby') { j = G.players.indexOf(p); if (j >= 0) G.players.splice(j, 1); } else p.seen = 0;
      changed();
    }
    else if (m.t === 'b') buzz(p, m.k);
    else if (m.t === 'a') answer(p, m.k, m.i);
    else if (m.t === 'c') { if (p.id === G.ld) control(m.cmd, m.arg); }
  }
  function pickLeader() {
    var cur = G.ld ? find(G.ld) : null, j;
    if (cur && now() - cur.seen < 20000) return cur.id;
    for (j = 0; j < G.players.length; j++) if (isOn(G.players[j])) return G.players[j].id;
    return cur ? cur.id : (G.players.length ? G.players[0].id : null);
  }

  /* ----- الحالة التي تُرسل إلى الهواتف ----- */
  function pubState() {
    var q = curQ(), ph = G.ph, ps = [], S, j, p;
    for (j = 0; j < G.players.length; j++) { p = G.players[j]; ps.push([p.id, p.n, p.s, p.c, isOn(p) ? 1 : 0, p.lk ? 1 : 0]); }
    G.v = Math.max((G.v || 0) + 1, now());
    S = { v: G.v, ph: ph, len: G.len, ld: G.ld, ps: ps, N: G.qs.length, n: G.qi + 1, pz: G.paused ? 1 : 0, mx: MAXP };
    if (inGame()) { S.t = G.paused ? G.left : Math.max(0, G.until - now()); S.T = G.dur; }
    if (ph === 'level') S.lv = G.qs[G.qi + 1].lv;
    else if (ph === 'board' && q) S.lv = q.lv;
    else if (q && inQ()) {
      S.lv = q.lv; S.c = q.c; S.q = (ph === 'read' && q.pre) ? q.pre : q.q; S.st = G.st; S.who = G.who; S.x = G.x;
      if (ph === 'ans' || ph === 'reveal' || (ph === 'open' && G.st)) S.o = q.o;
      if (ph === 'reveal') { S.ok = q.ok; S.ev = G.ev; S.end = G.end; }
    }
    return S;
  }
  function beat() {
    lastBeat = now();
    if (up && net) net.pub(topicS(G.room), JSON.stringify(pubState()));
  }
  function changed() { if (dirty) return; dirty = true; setTimeout(flush, 0); }
  function flush() { dirty = false; persist(); render(); beat(); }

  /* ----- الرسم ----- */
  function av(p) { return '<span class="av" style="background:' + COLORS[p.c % COLORS.length] + '">' + esc(initial(p.n)) + '</span>'; }
  function joinUrl() { return W.location.protocol + '//' + W.location.host + W.location.pathname + '?r=' + G.room + (DEV ? '&dev=' + encodeURIComponent(DEV) : ''); }
  function qr() {
    var u = joinUrl();
    if (qrFor !== u) { qrFor = u; qrHtml = qrSvg(u); }
    return qrHtml;
  }
  function ranked() {
    var ps = G.players.slice(), j, rk = 0, prev = null;
    ps.sort(function (a, b) { return b.s - a.s; });
    for (j = 0; j < ps.length; j++) { if (prev === null || ps[j].s !== prev) rk = j + 1; prev = ps[j].s; ps[j]._r = rk; }
    return ps;
  }
  function topHTML() {
    var h = '<div class="logo dsp">مين الأسرع؟</div><div class="prog">', lv, j, cur = -1, q = curQ(), dots;
    if (G.ph === 'level') cur = G.qs[G.qi + 1].lv; else if (q) cur = q.lv;
    for (lv = 0; lv < 3; lv++) {
      dots = '';
      for (j = 0; j < G.qs.length; j++) if (G.qs[j].lv === lv) dots += '<i class="' + (j < G.qi || (j === G.qi && G.ph === 'board') ? 'done' : (j === G.qi ? 'now' : '')) + '"></i>';
      h += '<div class="pill lv' + lv + (lv === cur ? ' cur' : '') + '"><span>' + LV[lv].n + '</span>' + dots + '</div>';
    }
    return h + '</div><div class="join"><div class="jt"><small>للانضمام امسح الرمز</small><b class="dsp">' + esc(G.room || '') + '</b></div><div class="qr">' + qr() + '</div></div>';
  }
  function sideHTML() {
    var ps = ranked(), h = '<h2 class="dsp">الترتيب</h2>', j, p;
    for (j = 0; j < ps.length; j++) {
      p = ps[j];
      h += '<div class="row' + (p.id === G.who ? ' act' : '') + (isOn(p) ? '' : ' off') + (p.lk ? ' lk' : '') + '"><span class="rk dsp">' + p._r + '</span>' + av(p) +
        '<span class="nm">' + esc(p.n) + '</span><span class="sc dsp">' + sc(p.s) + '</span></div>';
    }
    return h;
  }
  function lobbyHTML() {
    var n = G.players.length, ld = G.ld ? find(G.ld) : null, L = LENS[G.len], j, p, h;
    h = '<div class="lobby"><div class="lob-r"><div class="title dsp">مين الأسرع؟</div>' +
      '<p class="sub">وجّه كاميرا هاتفك إلى الرمز، اكتب اسمك، وجهّز إصبعك على الزر. أول من يكبس هو من يجاوب.</p>' +
      '<p class="rules">ثلاث مراحل: سهل ثم متوسط ثم صعب، والإجابة الصحيحة تربح 10 ثم 20 ثم 30 نقطة. الإجابة الخاطئة تخصم نصفها، فلا تكبس قبل أن تعرف الجواب.</p>' +
      '<div class="plist"><div class="pcount">' + (n ? 'اللاعبون: ' + n + ' من ' + MAXP : 'بانتظار أول لاعب…') + '</div><div class="chips">';
    for (j = 0; j < n; j++) {
      p = G.players[j];
      h += '<span class="pchip' + (isOn(p) ? '' : ' off') + '" style="background:' + COLORS[p.c % COLORS.length] + '">' + esc(p.n) + (p.id === G.ld ? '<em>القائد</em>' : '') + '</span>';
    }
    h += '</div>';
    if (n) {
      h += '<div class="startrow"><button class="btn" id="go" type="button">ابدأ اللعبة</button><span class="hint">' +
        (ld ? 'قائد اللعبة ' + esc(ld.n) + ' والبدء من هاتف القائد. ' : '') + 'لعبة ' + L.n + ' من ' + (L.e + L.m + L.h) + ' سؤالاً.</span></div>';
    }
    h += '</div></div><div class="lob-l"><div class="qrbox">' + qr() + '</div><div class="codeline">رمز الغرفة<b class="dsp">' + esc(G.room) + '</b></div>' +
      (AC && AC.state === 'running' ? '' : '<div class="snd">لتشغيل الصوت اضغط OK أو انقر على الشاشة</div>') + '</div></div>';
    return h;
  }
  function levelHTML() {
    var lv = G.qs[G.qi + 1].lv, L = LV[lv];
    return '<div class="lvl lv' + lv + '"><div class="k">المرحلة ' + LVORD[lv] + '</div><div class="n dsp">' + L.n + '</div>' +
      '<div class="r">الإجابة الصحيحة تربح ' + points(L.pts) + '، والخاطئة تخسر ' + points(L.pen) + '.</div>' +
      (lv === 2 ? '<div class="r">أسئلة تحتاج تركيزاً ودقة ملاحظة. عيونكم على الشاشة!</div>' : '') + '</div>';
  }
  function standings() {
    var ps = ranked(), h = '', j, p, max = 1, min = 0, w;
    for (j = 0; j < ps.length; j++) { if (ps[j].s > max) max = ps[j].s; if (ps[j].s < min) min = ps[j].s; }
    for (j = 0; j < ps.length; j++) {
      p = ps[j];
      w = 26 + Math.round(64 * (p.s - min) / (max - min || 1));
      h += '<div class="brow"><span class="rk dsp">' + p._r + '</span><div class="bbar" style="width:' + w + '%;background:' + COLORS[p.c % COLORS.length] + '"><span class="nm">' + esc(p.n) + '</span><span class="sc dsp">' + sc(p.s) + '</span></div></div>';
    }
    return h;
  }
  function boardHTML() {
    var q = curQ();
    return '<div class="board"><h1 class="dsp">الترتيب بعد المرحلة ' + (q ? LVORD[q.lv] : '') + '</h1><div class="brows' + (G.players.length > 6 ? ' tight' : '') + '">' + standings() + '</div></div>';
  }
  function finalHTML() {
    var ps = ranked(), win = [], j, h, conf = '';
    for (j = 0; j < ps.length; j++) if (ps[j]._r === 1) win.push(ps[j]);
    for (j = 0; j < 26; j++) conf += '<i style="right:' + (2 + j * 3.7).toFixed(1) + '%;background:' + COLORS[j % COLORS.length] + ';animation-delay:' + ((j * 37 % 20) / 10).toFixed(1) + 's;animation-duration:' + (3 + (j * 13 % 20) / 10).toFixed(1) + 's"></i>';
    h = '<div class="final"><div class="conf">' + conf + '</div><div class="fin-r"><div class="k">' + (win.length > 1 ? 'تعادل على المركز الأول' : 'المركز الأول') + '</div>';
    for (j = 0; j < win.length; j++) h += '<div class="winner dsp' + (win.length > 1 || win[j].n.length > 8 ? ' sm' : '') + '" style="color:' + COLORS[win[j].c % COLORS.length] + '">' + esc(win[j].n) + '</div>';
    h += '<div class="r">' + (win.length ? 'برصيد ' + sc(win[0].s) + ' نقطة' : '') + '</div>' +
      '<div class="startrow"><button class="btn" id="again" type="button">لعبة جديدة</button><span class="hint">أو يبدأها قائد اللعبة من هاتفه.</span></div></div>' +
      '<div class="fin-l"><div class="brows' + (G.players.length > 6 ? ' tight' : '') + '">' + standings() + '</div></div></div>';
    return h;
  }
  function qHTML() {
    var q = curQ(), ph = G.ph, L, txt, sz, vis = '', h, j, cls, r4 = true, show;
    if (!q) return '';
    L = LV[q.lv];
    txt = (ph === 'read' && q.pre) ? q.pre : q.q;
    if (q.kind) sz = txt.length <= 44 ? 'v1' : 'v2';
    else sz = txt.length <= 34 ? 's1' : txt.length <= 70 ? 's2' : txt.length <= 110 ? 's3' : 's4';
    h = '<div class="qcard"><div class="qhead"><span class="chip">' + esc(q.c) + '</span><span class="chip pts lv' + q.lv + '">' + points(L.pts) + '</span>' +
      '<span class="qn">السؤال ' + (G.qi + 1) + ' من ' + G.qs.length + '</span></div><div class="qbody"><div class="qtext ' + sz + '">' + esc(txt) + '</div>';
    if (q.steps && ph === 'read') vis = '<div class="pzbox stepbox"><span class="dsp" id="step"></span></div>';
    else if (ph === 'reveal' && q.rev) vis = q.rev;
    else if (q.hide && ph !== 'read') vis = '<div class="pzbox veil"><span class="dsp">؟</span></div>';
    else if (q.vis) vis = q.vis;
    if (vis) h += '<div class="vis k-' + q.kind + '">' + vis + '</div>';
    h += '</div>';
    show = ph === 'ans' || ph === 'reveal' || (ph === 'open' && G.st);
    for (j = 0; j < 4; j++) if (String(q.o[j]).length > 9) r4 = false;
    h += '<div class="opts' + (r4 ? ' r4' : '') + (show ? '' : ' ghost') + '">';
    if (!show) h += '<div class="ghint">الاختيارات تظهر بعد أول كبسة</div>';
    for (j = 0; j < 4; j++) {
      cls = 'opt';
      if (show && ph === 'reveal' && j === q.ok) cls += ' ok'; else if (show && G.x.indexOf(j) >= 0) cls += ' x';
      h += '<div class="' + cls + '"><b class="dsp">' + LETTERS[j] + '</b><span>' + (show ? esc(q.o[j]) : '') + '</span></div>';
    }
    return h + '</div></div>';
  }
  function renderBan() {
    var ph = G.ph, q = curQ(), cls = 'ban', msg = '', col = '', p, j, win = null, ans;
    if (!q || !inQ()) { elBan.className = 'ban off'; setHTML(elBan, ''); return; }
    if (ph === 'read') { cls += ' st-read'; msg = q.hide ? 'ركّزوا جيداً… الأزرار مقفلة' : 'اقرؤوا السؤال… الأزرار مقفلة'; }
    else if (ph === 'open') { cls += ' st-open'; msg = G.st ? 'فرصة ثانية! مين يعرف الجواب؟' : 'اكبس الزر إذا عرفت الجواب!'; }
    else if (ph === 'ans') { p = find(G.who); cls += ' st-ans'; col = p ? COLORS[p.c % COLORS.length] : ''; msg = 'الجواب عند ' + (p ? p.n : ''); }
    else {
      ans = q.o[q.ok];
      for (j = 0; j < G.ev.length; j++) if (G.ev[j].d > 0) win = find(G.ev[j].id);
      if (G.end === 'ok' && win) { cls += ' st-ok'; msg = 'صح! ' + points(LV[q.lv].pts) + ' لصالح ' + win.n; }
      else if (G.end === 'ok') { cls += ' st-ok'; msg = 'إجابة صحيحة!'; }
      else if (G.end === 'bad') { cls += ' st-bad'; msg = 'ما حدا عرفها! الجواب: ' + ans; }
      else if (G.end === 'skip') { cls += ' st-none'; msg = 'تم تخطي السؤال. الجواب: ' + ans; }
      else { cls += ' st-none'; msg = 'انتهى الوقت. الجواب: ' + ans; }
    }
    if (elBan.className !== cls) elBan.className = cls;
    elBan.style.backgroundColor = col;
    setHTML(elBan, '<i class="fill" id="fill"></i><span class="msg dsp">' + esc(msg) + '</span><span class="cnt dsp" id="cnt"></span>');
  }
  function render() {
    var ph = G.ph, cls = 'stage';
    if (ph === 'lobby' || ph === 'final') cls += ' wide notop'; else if (ph === 'level' || ph === 'board') cls += ' wide';
    if (stage.className !== cls) stage.className = cls;
    setHTML(elTop, (ph === 'lobby' || ph === 'final') ? '' : topHTML());
    setHTML(elMain, ph === 'lobby' ? lobbyHTML() : ph === 'level' ? levelHTML() : ph === 'board' ? boardHTML() : ph === 'final' ? finalHTML() : qHTML());
    setHTML(elSide, (ph === 'lobby' || ph === 'final' || ph === 'level' || ph === 'board') ? '' : sideHTML());
    renderBan();
    elPz.className = 'pz' + (G.paused ? ' on' : '');
    if (up) everUp = true;
    elNet.className = 'net' + (up ? '' : (everUp ? ' on' : (now() - t0 > 4000 ? ' on wait' : '')));
    elNet.textContent = everUp ? 'انقطع الاتصال، جارٍ إعادة المحاولة…' : 'جارٍ الاتصال بالإنترنت…';
    drawTimer(now());
  }
  function drawTimer(t) {
    var f = $('fill'), c = $('cnt'), q = curQ(), left, sec, txt, el, idx;
    left = G.paused ? G.left : Math.max(0, G.until - t);
    if (f) f.style.width = (G.dur ? Math.max(0, Math.min(100, 100 - left / G.dur * 100)) : 0).toFixed(1) + '%';
    if (c) {
      sec = Math.ceil(left / 1000);
      txt = (G.ph === 'open' || G.ph === 'ans') ? String(sec) : '';
      if (c._t !== txt) { c._t = txt; c.textContent = txt; if (txt && sec > 0 && sec <= 3 && !G.paused) beep('tick'); }
    }
    if (G.ph === 'read' && q && q.steps) {
      el = $('step');
      idx = Math.max(0, Math.min(q.steps.length - 1, Math.floor((G.dur - left) / (q.stepMs / SPEED))));
      if (el && el._i !== idx) { el._i = idx; el.textContent = q.steps[idx]; el.className = 'dsp'; void el.offsetWidth; el.className = 'dsp pop'; }
    }
  }
  function slam(p) {
    elSlam.style.backgroundColor = COLORS[p.c % COLORS.length];
    elSlam.innerHTML = '<span class="dsp' + (p.n.length > 8 ? ' sm' : '') + '">' + esc(p.n) + '</span>';
    elSlam.className = 'slam'; void elSlam.offsetWidth; elSlam.className = 'slam on';
    clearTimeout(slamT);
    slamT = setTimeout(function () { elSlam.className = 'slam'; }, 950);
  }

  /* ----- النبض: المؤقتات والحضور ----- */
  function tick() {
    var t = now(), j, p, on, ch = false, ld;
    for (j = G.players.length - 1; j >= 0; j--) {
      p = G.players[j]; on = isOn(p);
      if (on !== !!p._on) { p._on = on ? 1 : 0; ch = true; }
      if (G.ph === 'lobby' && t - p.seen > 40000) { G.players.splice(j, 1); ch = true; }
    }
    ld = pickLeader();
    if (ld !== G.ld) { G.ld = ld; ch = true; }
    if (ch) changed();
    if (!G.paused && inGame() && G.dur > 0 && t >= G.until) timeout();
    drawTimer(t);
    if (t - lastBeat > 2000) beat();
    if (!up && !everUp && t - t0 > 4000 && elNet.className === 'net') render();
    if (t - lastPrune > 15000) { lastPrune = t; for (j in seenM) if (seenM.hasOwnProperty(j) && t - seenM[j] > 60000) delete seenM[j]; }
  }

  /* ----- التحكم من الشاشة نفسها (ريموت، لوحة مفاتيح، فأرة) ----- */
  function wake() { try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(function () {}, function () {}); } catch (e) {} }
  D.addEventListener('keydown', function (e) {
    var k = e.keyCode, was = AC && AC.state === 'running';
    audioOn();
    if (!was) setTimeout(changed, 300);
    /* اختصارا لوحة مفاتيح فقط (P إيقاف مؤقت، N تخطي). لا نربط Enter ولا الأسهم: ريموت التلفزيون يرسلها عند تحريك المؤشر. */
    if (k === 80) control(G.paused ? 'resume' : 'pause');
    else if (k === 78) control('skip');
  });
  stage.addEventListener('click', function (e) {
    var t = e.target, was = AC && AC.state === 'running';
    audioOn(); wake();
    if (!was) setTimeout(changed, 300);
    if (t && (t.id === 'go' || t.id === 'again')) control('start');
  });
  D.addEventListener('visibilitychange', function () { if (!D.hidden) { wake(); if (net) net.kick(); } });
  wake();

  /* ----- الاتصال: كل خوادم الترحيل معاً ----- */
  function connect() {
    net = new Net({ relays: RELAYS, subs: [topicC(G.room)], onmsg: onMsg,
      onstate: function (s) { up = s; changed(); } });
  }

  render();
  setInterval(tick, 100);
  connect();
  W.__host = { state: function () { return G; }, control: control, relays: function () { return net ? net.count() : 0; }, dev: DEV ? { PZ: PZ, mk: mk, BANK: BANK } : null };
}
