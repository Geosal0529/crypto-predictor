/* ---------- شاشة العرض (التلفزيون): تشغّل محرك اللعبة وترسم حالته وتبثها إلى الهواتف ---------- */
function startHost() {
  D.documentElement.className += ' tv';
  $('app').innerHTML = '<div class="stage" id="stage"><div class="top" id="top"></div><div class="main" id="main"></div>' +
    '<div class="side" id="side"></div><div class="ban" id="ban"></div><div class="toast" id="toast"></div><div class="slam" id="slam"></div>' +
    ('<div class="pz" id="pz"><span class="dsp">' + tr('إيقاف مؤقت') + '</span></div><div class="net" id="net"></div></div>') +
    '<div class="rot" id="rot"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="22" width="48" height="26" rx="5" fill="none" stroke="currentColor" stroke-width="4"/><path d="M20 14a16 16 0 0 1 24 0" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M46 6v9h-9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    ('<b class="dsp">' + tr('اقلب الجهاز بالعرض') + '</b><span>' + tr('لتظهر شاشة اللعبة أكبر وأوضح.') + '</span></div>');
  var stage = $('stage'), elTop = $('top'), elMain = $('main'), elSide = $('side'), elBan = $('ban'), elSlam = $('slam'), elPz = $('pz'), elNet = $('net'), elToast = $('toast');
  var E, G, R, net = null, up = false, everUp = false, t0 = Date.now(), dirty = false, lastBeat = 0, slamT = null, toastT = null, dlT = null,
    qrFor = '', qrHtml = '', seenM = {}, rate = {}, lastPrune = 0, banHs = 0, qsSaved = '', xqSaved = '', saved, sq, cfgKey, askEnd = false, askFrom = '';      /* askEnd: سؤال «إنهاء اللعبة؟» ظاهر على الشاشة؛ askFrom: هل كانت اللعبة موقوفة قبله */

  /* اللوحة 100 × 56.25 وحدة. الوحدة لا تنزل عن 5 بكسل (حد الخطوط الصغيرة في المتصفحات)؛ على شاشة أضيق من ذلك، كهاتف بالطول،
     تُصغَّر اللوحة كلها بالنسبة نفسها فلا يُقص منها شيء، ويظهر تحتها طلب قلب الجهاز (طلب المالك). */
  function fit() {
    var w = W.innerWidth || D.documentElement.clientWidth, h = W.innerHeight || D.documentElement.clientHeight, u = Math.min(w / 100, h / 56.25), k = u < 5 ? u / 5 : 1, tf = k < 1 ? 'scale(' + k + ')' : '';
    D.documentElement.style.fontSize = Math.max(5, u) + 'px';
    stage.style.webkitTransform = tf; stage.style.transform = tf;
    $('rot').className = 'rot' + (h > w * 1.1 ? ' on' : '');
    $('rot').style.top = Math.round((h + 56.25 * u) / 2 + 10) + 'px';      /* تحت اللوحة مباشرة */
  }
  fit();
  W.addEventListener('resize', fit); W.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
  function now() { return Date.now(); }

  /* ----- إنشاء المحرك، أو استكمال مباراة جارية إذا أُعيد تحميل الصفحة ----- */
  saved = load(SK + 'host');
  if (saved && saved.ver === PROTO && CODE_RE.test(saved.room || '') && saved.at && saved.players && now() - saved.at < 6 * 3600 * 1000 && (saved.dev || null) === DEV) {
    sq = load(SK + 'qs');
    saved.qs = (sq && sq.gid === saved.gid && sq.room === saved.room && sq.qs) ? sq.qs : [];
    if (!saved.qs.length && saved.ph !== 'lobby' && saved.ph !== 'end') { saved.ph = 'lobby'; saved.qi = -1; saved.paused = 0; }
    sq = load(SK + 'xq');                         /* الأسئلة المطلوب شرحها («اشرح لاحقاً») محفوظة على حدة، مثل أسئلة المباراة */
    saved.xq = (sq && sq.gid === saved.gid && sq.room === saved.room && sq.xq) ? sq.xq : [];
  } else saved = null;
  /* للاختبار المحلي فقط: تعديل قواعد عبر الرابط، مثل rules=goldN:0,x2N:0، ومجموعة القدرات بنقاط بين رموزها: pus:x2.fz.sc.im.st */
  var rules = RULES, ro = DEV ? qp('rules') : '';
  if (ro) {
    rules = {}; for (sq in RULES) if (RULES.hasOwnProperty(sq)) rules[sq] = RULES[sq];
    ro.split(',').forEach(function (kv) { var a = kv.split(':'); if (a.length === 2 && a[0] === 'pus') rules.pus = a[1].split('.'); else if (a.length === 2 && rules.hasOwnProperty(a[0]) && !isNaN(+a[1])) rules[a[0]] = +a[1]; });
  }
  E = makeEngine({ state: saved, room: newCode(), rules: rules, speed: SPEED, colors: COLORS.length, build: QB.build, release: QB.release, extra: QB.more });
  G = E.state(); R = E.rules;
  if (saved) { qsSaved = G.gid + '/' + G.qs.length + '/' + (G.sw || 0); xqSaved = xqKey(); E.restore(now(), saved.at); }
  else { sq = load(SK + 'cfg'); if (sq) { E.control(now(), 'qt', sq.qt); E.control(now(), 'at', sq.at); E.control(now(), 'mix', sq.mix); if (sq.nt !== undefined) E.control(now(), 'nt', sq.nt); if (sq.md) { E.control(now(), 'md', sq.md); E.control(now(), 'a0', sq.a0); E.control(now(), 'a1', sq.a1); E.control(now(), 'hs', sq.hs); if (sq.my !== undefined) E.control(now(), 'my', sq.my); } } }      /* غرفة جديدة: إعدادات الوقت ونوع الأسئلة كما تُركت آخر مرة على هذه الشاشة */
  cfgKey = cfgSig();
  function cfgSig() { return [G.qt, G.ta, G.mix, G.md, G.a0, G.a1, G.hsOn, G.my, G.nt].join('/'); }

  function xqKey() { var a = [G.gid], j; for (j = 0; j < G.xq.length; j++) a.push(G.xq[j].u + '.' + G.xq[j].by.length); return a.join('/'); }
  function persist() {
    var qs = G.qs, xq = G.xq, key = G.gid + '/' + qs.length + '/' + (G.sw || 0);      /* sw: عدد الأسئلة التي استُبدلت، فيُحفظ البديل أيضاً */
    G.at = now(); G.dev = DEV;
    if (cfgKey !== cfgSig()) { cfgKey = cfgSig(); save(SK + 'cfg', { qt: G.qt, at: G.ta, mix: G.mix, md: G.md, a0: G.a0, a1: G.a1, hs: G.hsOn, my: G.my, nt: G.nt }); }
    if (qsSaved !== key) { qsSaved = key; save(SK + 'qs', { gid: G.gid, room: G.room, qs: qs }); }   /* أسئلة المباراة تُحفظ عند بدئها وعند استبدال سؤال، لا مع كل تغيير */
    key = xqKey();
    if (xqSaved !== key) { xqSaved = key; save(SK + 'xq', { gid: G.gid, room: G.room, xq: xq }); }      /* تُحفظ عند كل طلب شرح أو تراجع عنه فقط */
    G.qs = undefined; G.xq = undefined; save(SK + 'host', G); G.qs = qs; G.xq = xq;
  }

  /* ----- رسائل اللاعبين ----- */
  function onMsg(txt) {
    var m, id, t = now(), r, p;
    if (typeof txt !== 'string' || txt.length > 1400) return;      /* أطول رسالة: سؤال يكتبه القائد (نص وأربعة أجوبة وشرح) */
    try { m = JSON.parse(txt); } catch (e) { return; }
    if (!m || typeof m.key !== 'string' || m.key.length < 12 || m.key.length > 40) return;
    id = pubId(m.key);
    if (m.m) {                                    /* الرسالة نفسها تصل عبر أكثر من خادم ترحيل */
      if (typeof m.m !== 'string' || m.m.length > 40) return;
      if (seenM[id + '.' + m.m]) return;
      seenM[id + '.' + m.m] = t;
    }
    r = rate[id] || (rate[id] = { t: t, n: 0 });  /* ضابط المعدل: 40 رسالة كل 5 ثوانٍ لكل هاتف */
    if (t - r.t > 5000) { r.t = t; r.n = 0; }
    if (++r.n > 40) return;
    if (m.t === 'j') E.join(t, id, m.n);
    else if (m.t === 'p') E.seen(t, id);
    else if (m.t === 'x') E.leave(t, id);
    else if (m.t === 'b') E.buzz(t, id, m.k, m.a, m.u);
    else if (m.t === 'a') E.answer(t, id, m.k, m.i, m.u);
    else if (m.t === 'm') E.mark(t, id, m.k, m.u, m.on ? 1 : 0);      /* «اشرح لاحقاً» */
    else if (m.t === 'n') E.pass(t, id, m.k, m.u, m.on ? 1 : 0);      /* «لا أعرف» في سؤال بلا وقت */
    else if (m.t === 'y') { p = E.seen(t, id); if (p && id === G.ld) myMsg(m); }      /* «أسئلتنا»: من هاتف القائد وحده */
    else if (m.t === 'c') { p = E.seen(t, id); if (p && id === G.ld) E.control(t, m.cmd, m.arg); }
    else if (m.t === 'u') {                       /* القدرات: كل الطلبات تُحكَّم في المحرك بترتيب وصولها */
      if (m.k === 'sel') E.select(t, id, m.a instanceof Array ? m.a : null);
      else if (m.k === 'kid') E.kid(t, id, m.a ? 1 : 0);      /* «من الصغار» أو «من الكبار» */
      else if (typeof m.k === 'string' && typeof m.r === 'string' && m.r.length > 0 && m.r.length <= 24) E.power(t, id, m.r, m.k, typeof m.a === 'string' ? m.a : null, typeof m.q === 'number' ? m.q : undefined);
    }
    after();
  }
  /* «أسئلتنا»: إضافة سؤال، حذف سؤال، طلب القائمة. الرد على قناة الغرفة الثالثة: حكم الطلب، ثم القائمة كاملة في رسائل صغيرة (5 أسئلة في الرسالة). */
  var myV = 0;
  function myMsg(m) {
    var res = null, list, j, n;
    if (m.a === 'add') res = MY.add(m.q, m.o, m.x);
    else if (m.a === 'del') res = MY.del(+m.i) ? 'ok' : 'none';
    else if (m.a !== 'list') return;
    if (!up || !net) return;
    if (res !== null && typeof m.r === 'string' && m.r.length <= 24) net.pub(topicY(G.room), JSON.stringify({ y: 1, ack: m.r, res: res }));
    list = MY.list(); n = Math.max(1, Math.ceil(list.length / 5)); myV++;
    for (j = 0; j < n; j++) net.pub(topicY(G.room), JSON.stringify({ y: 1, lv: G.room + '.' + myV, k: j, of: n, n: list.length, it: list.slice(j * 5, j * 5 + 5).map(function (e) { return { i: e.i, q: e.q, o: e.o, x: e.x }; }) }));
    changed();      /* العدد في غرفة الانتظار وعلى الهواتف */
  }
  function control(cmd, arg) { E.control(now(), cmd, arg); after(); }
  /* بعد كل حدث: مؤثرات الصوت والصورة ثم الحفظ والرسم والبث إذا تغيّرت الحالة */
  function after() {
    var a = E.fx(), j, f, p, tg, lines = [];
    for (j = 0; j < a.length; j++) {
      f = a[j]; p = f.id ? E.find(f.id) : null; tg = f.tg ? E.find(f.tg) : null;
      if (f.t === 'buzz') { if (p) slam(p); beep('buzz'); }
      else if (f.t === 'pen') { if (p) lines.push(TF('{0}: حرمان من الكبسة الأولى {1} أسئلة', p.n, R.penLen)); }
      else if (f.t === 'streak') { if (p) lines.push(TF('{0}: {1} إجابات صحيحة متتالية، مكافأة {2}', p.n, R.streakN, R.streakBonus)); }
      else if (f.t === 'pu') {
        if (f.k === 'fz' && p && tg) lines.push(TF('تجميد في السؤال القادم: {0} ← {1}', p.n, tg.n));
        else if (f.k === 'block' && p && tg) lines.push(TF('حصانة {0} صدّت تجميد {1}', tg.n, p.n));
        else if (f.k === 'st' && p && tg) lines.push(TF('سرقة {0}: من {1} إلى {2}', points(f.amt), tg.n, p.n));
        else if (f.k === 'sc' && p) lines.push(TF('فرصة ثانية: عودة {0} إلى السؤال', p.n));
        else if (f.k === 'immpen' && p) lines.push(TF('حصانة {0} أسقطت عقوبة الكبسة', p.n));
        else if (f.k === 'lift' && tg) lines.push(TF('رُفع التجميد عن {0}', tg.n));
        beep('join');
      }
      else if (f.t === 'start') audioOn();
      else if (f.t === 'noans') lines.push(tr('السؤال لا يُحتسب: يأتي بديله بالرقم نفسه'));      /* لم يكبس أحد: يُعلن مع كشف الجواب */
      else if (f.t === 'swap') { /* البديل ظهر: شارته في ترويسة السؤال تكفي */ }
      else beep(f.t);
    }
    if (lines.length) toast(lines.slice(-2));       /* الأحداث المتزامنة تُجمع في عرض قصير واحد لا يحجب السؤال */
    if (E.dirty()) changed();
  }
  function beat() {
    lastBeat = now();
    var S;
    if (up && net) { S = E.view(now()); S.myn = MY.count(); S.lg = LG; net.pub(topicS(G.room), JSON.stringify(S)); }      /* myn: عدد أسئلة الأهل المحفوظة على هذه الشاشة */
  }
  function changed() { if (dirty) return; dirty = true; setTimeout(flush, 0); }
  function flush() { dirty = false; persist(); render(); beat(); arm(); tune(now()); }
  /* مؤقت دقيق على موعد انتهاء الحالة الحالية، والنبض الدوري شبكة أمان */
  function arm() {
    clearTimeout(dlT);
    if (!G.paused && E.inGame() && G.dur > 0) dlT = setTimeout(function () { E.tick(now()); after(); }, Math.max(0, G.until - now()) + 1);
  }

  /* ----- الرسم ----- */
  /* رابط الانضمام يحمل لغة الغرفة، فيفتح هاتف اللاعب بها مباشرة */
  function joinUrl() { return W.location.protocol + '//' + W.location.host + W.location.pathname + '?r=' + G.room + '&l=' + LG + (DEV ? '&dev=' + encodeURIComponent(DEV) : ''); }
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
  function others(k) { return TN('others', k); }
  function topHTML() {
    var h = ('<div class="logo dsp">' + GAME + '</div><div class="prog">'), lv, j, cur = -1, q = E.curQ(), dots, st, n = [0, 0, 0], d, big;
    if (G.ph === 'level') cur = G.qs[G.qi + 1].lv; else if (q) cur = q.lv;
    for (j = 0; j < G.qs.length; j++) n[G.qs[j].lv]++;
    big = Math.max(n[0], n[1], n[2]) > 8;           /* عدّاد بدل نقطة لكل سؤال في كل مباراة معتادة: زرّا التحكم أخذا مكان النقاط (2027-01-01). النقاط تبقى لمباراة قصيرة جداً (8 أسئلة في المرحلة أو أقل) */
    for (lv = 0; lv < 3; lv++) {
      dots = ''; d = 0;
      for (j = 0; j < G.qs.length; j++) if (G.qs[j].lv === lv) { st = j < G.qi || (j === G.qi && G.ph === 'board') ? 'done' : (j === G.qi ? 'now' : ''); if (st) d++; dots += '<i class="' + st + '"></i>'; }
      if (big) dots = '<b dir="ltr">' + d + '/' + n[lv] + '</b>';
      h += '<div class="pill lv' + lv + (lv === cur ? ' cur' : '') + '"><span>' + tr(LVN[lv]) + '</span>' + dots + '</div>';
    }
    /* التحكم من الشاشة نفسها (طلب المالك 2027-01-01): زرّان ظاهران طوال المباراة، باللمس أو بمؤشر الريموت. الإنهاء يسأل أولاً */
    h += ('</div><div class="ctlb"><button type="button" class="cb" data-c="pause"><i class="ipz"></i><span>' + tr('إيقاف مؤقت') + '</span></button><button type="button" class="cb end" data-c="askend"><i class="ix"></i><span>' + tr('إنهاء اللعبة') + '</span></button>');
    return h + ('</div><div class="join"><div class="jt"><small>' + tr('للانضمام امسح الرمز') + '</small><b class="dsp">') + esc(G.room || '') + '</b></div><div class="qr">' + qr() + '</div></div>';
  }
  function rowHTML(p) {
    var tags = '', j, k = (p.pen || 0) + (p.bq ? 1 : 0);
    if (p.fz && E.inQ()) tags = ('<em class="tg ice">' + tr('مجمَّد') + '</em>');
    else if (k) tags = '<em class="tg">' + TF('محروم {0}', k) + '</em>';
    else if (p.ps && E.free()) tags = ('<em class="tg ps">' + tr('لا يعرف') + '</em>');      /* سؤال بلا وقت: من قال «لا أعرف» */
    else for (j = 0; j < (p.fs || 0); j++) tags += '<i class="wr"></i>';
    /* شارة «صغير» تُترك حين يحمل اللاعب شارة حرمان أو تجميد: شارتان تقصّان اسمه، والمحروم أو المجمَّد لا مهلة له في هذا السؤال أصلاً */
    if (p.kid && E.headSec() && !k && !(p.fz && E.inQ()) && !(p.ps && E.free())) tags = ('<i class="tg kd">' + tr('صغير') + '</i>') + tags;
    return '<div class="row' + (p.id === G.who ? ' act' : '') + (E.isOn(p, now()) ? '' : ' off') + (p.lk ? ' lk' : '') + '"><span class="rk dsp">' + p._r + '</span>' + avHTML(p.c, p.n) +
      '<span class="nm">' + esc(p.n) + '</span>' + tags + '<span class="sc dsp">' + sc(p.s) + '</span></div>';
  }
  /* حتى 10 لاعبين: القائمة كاملة. أكثر من ذلك: الثمانية الأوائل واللاعب صاحب الحق، والترتيب الكامل بين المراحل وعلى الهواتف */
  function sideHTML() {
    var ps = ranked(), n = ps.length, h = ('<h2 class="dsp">' + tr('الترتيب') + '</h2>'), j, max = n > 10 ? 8 : 10, shown = 0;
    for (j = 0; j < n; j++) if (j < max || ps[j].id === G.who) { h += rowHTML(ps[j]); shown++; }
    if (n > shown) h += '<div class="more">' + TF('{0}. الترتيب الكامل على هواتفكم.', others(n - shown)) + '</div>';
    return h;
  }
  /* عرض الشروح بعد النهاية: السؤال كما كان عند كشف جوابه، وبجانبه من طلب شرحه وأزرار التنقل (تعمل باللمس والفأرة، ومن هاتف القائد) */
  function rvOn() { return G.ph === 'end' && G.rv >= 0 && G.rv < G.xq.length; }
  function rvTopHTML() {
    return ('<div class="logo dsp">' + GAME + '</div><div class="prog"><div class="pill cur rvp"><span>' + tr('شرح الأسئلة') + '</span><b dir="ltr">') + (G.rv + 1) + '/' + G.xq.length + '</b></div></div>';
  }
  function rvSideHTML() {
    var e = G.xq[G.rv], h = ('<h2 class="dsp">' + tr('طلب الشرح') + '</h2>'), j, p, n = 0;
    for (j = 0; j < e.by.length; j++) {
      p = E.find(e.by[j]);
      if (p && n < 8) { h += '<div class="row">' + avHTML(p.c, p.n) + '<span class="nm">' + esc(p.n) + '</span></div>'; n++; }
    }
    if (e.by.length > n) h += '<div class="more">' + others(e.by.length - n) + '.</div>';
    return h + '<div class="rvnav"><button type="button" class="btn" data-c="rv" data-v="next"' + (G.rv >= G.xq.length - 1 ? ' disabled' : '') + ('>' + tr('التالي') + '</button>') +
      '<button type="button" class="btn sec" data-c="rv" data-v="prev"' + (G.rv <= 0 ? ' disabled' : '') + ('>' + tr('السابق') + '</button>') +
      ('<button type="button" class="btn sec" data-c="rv" data-v="close">' + tr('إغلاق الشروح') + '</button></div>');
  }
  var PUNAME = { x2: tr('مضاعفة'), fz: tr('تجميد'), sc: tr('فرصة ثانية'), im: tr('حصانة'), st: tr('سرقة') };
  function lobbyHTML() {
    var n = G.players.length, ld = G.ld ? E.find(G.ld) : null, L = LENS[G.len], j, p, h, left = QB.left(G.len, G.mix), wr = QB.wraps(), note = '', pun = [];
    for (j = 0; j < PUK.length; j++) if (!R.pus || R.pus.indexOf(PUK[j]) >= 0) pun.push(PUNAME[PUK[j]]);      /* قدرات المباراة بأسمائها */
    /* تنبيه قبل نفاد الأسئلة الجديدة */
    if (wr[0] + wr[1] + wr[2] > 0) note = tr('بدأ تكرار أسئلة سبق عرضها على هذه الشاشة.');
    else if (left < 20) note = TF('تنبيه: الأسئلة الجديدة تكفي {0} بهذا الطول ثم تبدأ بالتكرار.', TN('games', left));
    h = ('<div class="lobby"><div class="lob-r"><div class="title dsp">' + GAME + '</div>') +
      ('<p class="sub">' + tr('وجّه كاميرا هاتفك إلى الرمز، اكتب اسمك، وجهّز إصبعك على الزر. الاختيارات تظهر مع السؤال، وأول من يكبس يجاوب.') + '</p>') +
      '<p class="rules">' + (QB.young(G.a0, G.a1) ? '<b>' + (G.a0 === G.a1 ? TF('الأسئلة لعمر {0}.', G.a0) : TF('الأسئلة لعمر {0} إلى {1}.', G.a0, G.a1)) + (E.headSec() ? ' ' + TF('من اختار «من الصغار» في هاتفه يُفتح زره قبل الكبار بـ{0}.', secN(E.headSec())) : '') + '</b> ' : '') +
      (G.mix === 'iq' ? (tr('كل الأسئلة ذكاء ودقة ملاحظة، سهلها وصعبها بلا ترتيب.') + ' ') : G.mix === 'kn' ? (tr('كل الأسئلة معلومات تُجاب بسرعة، بلا حساب ولا ألغاز.') + ' ') : (tr('ذكاء ودقة ملاحظة ومعلومات، سهلها وصعبها بلا ترتيب.') + ' ')) + TF('الصحيحة تربح {0} نقطة حسب المرحلة،', R.pts.join(RTL ? ' ثم ' : ' / ')) + ' ' + (R.wrongLv ? (R.floor0 ? tr('والخاطئة تخسر مثلها،') : tr('والخاطئة تخسر مثلها ولو نزل الرصيد تحت الصفر،')) : TF('والخاطئة تخصم {0}', R.wrong)) + ' ' + tr('ويبقى السؤال مفتوحاً للبقية.') + (G.nt ? (' ' + tr('السؤال بلا وقت: يبقى حتى يكبس أحد، وإن قال الجميع «لا أعرف» جاء بديله.')) : R.swap ? (' ' + tr('سؤال لا يكبس عليه أحد يُستبدل ولا يُحتسب.')) : '') +
      (R.penN ? ' ' + TF('{0} كبسات أولى خاطئة متتالية تحرم صاحبها من الكبسة الأولى {1} أسئلة.', R.penN, R.penLen) : '') +
      (G.puOn && pun.length ? ' ' + TF('لكل لاعب قدرات تُستخدم مرة واحدة من هاتفه: {0}', pun.join(tr('، '))) + (pun.length > R.puPickN && n > R.puPickAbove ? tr('، ويختار كل لاعب ثلاثاً منها.') : '.') : '') + '</p>' +
      '<div class="plist"><div class="pcount">' + (n ? TF('اللاعبون: {0} من {1}', n, R.maxPlayers) : tr('بانتظار أول لاعب…')) + '</div><div class="chips">';
    for (j = 0; j < n; j++) {
      p = G.players[j];
      h += '<span class="pchip' + (E.isOn(p, now()) ? '' : ' off') + (p.c >= COLORS.length ? ' sq' : '') + '" style="background:' + COLORS[p.c % COLORS.length] + '">' + esc(p.n) + (p.id === G.ld ? ('<em>' + tr('القائد') + '</em>') : '') + (p.kid && E.headSec() ? ('<em class="kd">' + tr('صغير') + '</em>') : '') + '</span>';      /* «صغير»: من اختار «من الصغار» في مباراة فيها مهلة، ليتحقق الأهل قبل البدء */
    }
    h += '</div>';
    if (n) {
      h += ('<div class="startrow"><button class="btn" id="go" type="button">' + tr('ابدأ اللعبة') + '</button><span class="hint">') +
        (ld ? TF('قائد اللعبة {0} والبدء من هاتف القائد.', esc(ld.n)) + ' ' : '') + TF('لعبة {0} من {1} سؤالاً.', tr(L.n), L.e + L.m + L.h) + '</span></div>';
    }
    h += '</div></div><div class="lob-l"><div class="qrbox">' + qr() + ('</div><div class="codeline">' + tr('رمز الغرفة') + '<b class="dsp">') + esc(G.room) + '</b></div>' + cfgHTML() +
      (MY.count() ? '<div class="snd myl">' + TF(G.my ? 'أسئلتنا: {0}، تدخل المباراة' : 'أسئلتنا: {0}، لا تدخل المباراة', MY.count()) + '</div>' : '') +
      (AC && AC.state === 'running' ? '' : ('<div class="snd">' + tr('لتشغيل الصوت اضغط OK أو انقر على الشاشة') + '</div>')) + (note ? '<div class="snd warn">' + note + '</div>' : '') + ('<div class="ver">' + tr('الإصدار') + ' <span dir="ltr">') + esc(BUILD) + ('</span><button type="button" class="lgb" data-c="lang" aria-label="' + tr('تغيير اللغة') + '">' + GLOBE + '<b>') + esc(lgName(LG)) + '</b></button></div></div></div>';
    return h;
  }
  /* إعدادات القائد قبل المباراة: بطاقة تحت رمز الغرفة، يراها الجميع، ويمكن تعديلها من الشاشة نفسها باللمس أو الفأرة */
  function stepHTML(label, cmd, v, min, max, step) {
    return '<div class="cf"><i>' + label + '</i><span class="stp"><button type="button" class="sb" data-c="' + cmd + '" data-v="' + (v - step) + '"' + (v - step < min ? ' disabled' : '') + (' aria-label="' + tr('أقل') + '">−</button><b class="dsp">') + v + ('</b><u>' + tr('ث') + '</u>') +
      '<button type="button" class="sb" data-c="' + cmd + '" data-v="' + (v + step) + '"' + (v + step > max ? ' disabled' : '') + (' aria-label="' + tr('أكثر') + '">+</button></span></div>');
  }
  function ageStep(cmd, v, min, max) {
    return '<button type="button" class="sb" data-c="' + cmd + '" data-v="' + (v - 1) + '"' + (v - 1 < min ? ' disabled' : '') + (' aria-label="' + tr('أقل') + '">−</button><b class="dsp">') + v + '</b>' +
      '<button type="button" class="sb" data-c="' + cmd + '" data-v="' + (v + 1) + '"' + (v + 1 > max ? ' disabled' : '') + (' aria-label="' + tr('أكثر') + '">+</button>');
  }
  function whoHTML() {
    var i = MODEK.indexOf(G.md), M = MODES[G.md], n = MODEK.length;
    return ('<div class="cf who"><i>' + tr('من يلعب؟') + '</i><span class="stp"><button type="button" class="sb" data-c="md" data-v="') + MODEK[(i + n - 1) % n] + ('" aria-label="' + tr('الاختيار السابق') + '">' + (RTL ? '›' : '‹') + '</button><b class="wn">') + tr(M.n) + '</b>' +
      '<button type="button" class="sb" data-c="md" data-v="' + MODEK[(i + 1) % n] + ('" aria-label="' + tr('الاختيار التالي') + '">' + (RTL ? '‹' : '›') + '</button></span></div>') +
      '<div class="cf ag"><i>' + (G.md === 'grp' ? tr('الأعمار') : tr('عمر الأولاد')) + '</i><span class="stp">' + ageStep('a0', G.a0, M.lo, M.hi) + ('<u>' + tr('إلى') + '</u>') + ageStep('a1', G.a1, M.lo, M.hi) + '</span></div>';
  }
  function secN(n) { return TN('sec', n); }
  /* وقت السؤال: بعد أطول وقت يأتي «بلا وقت» (طلب المالك 2027-01-01): السؤال يبقى حتى يكبس أحد */
  function qtHTML() {
    var v = G.qt, st = R.qtStep, h = '<div class="cf"><i>' + tr('وقت السؤال') + '</i><span class="stp">';
    if (G.nt) return h + ('<button type="button" class="sb" data-c="nt" data-v="0" aria-label="' + tr('أقل') + '">−</button><b class="ntv">' + tr('بلا وقت') + '</b><button type="button" class="sb" disabled aria-label="' + tr('أكثر') + '">+</button></span></div>');
    return h + '<button type="button" class="sb" data-c="qt" data-v="' + (v - st) + '"' + (v - st < R.qtMin ? ' disabled' : '') + (' aria-label="' + tr('أقل') + '">−</button><b class="dsp">') + v + ('</b><u>' + tr('ث') + '</u>') +
      (v + st > R.qtMax ? '<button type="button" class="sb" data-c="nt" data-v="1"' : '<button type="button" class="sb" data-c="qt" data-v="' + (v + st) + '"') + (' aria-label="' + tr('أكثر') + '">+</button></span></div>');
  }
  function cfgHTML() {
    if (!G.qt || !G.ta) return '';
    return '<div class="cfg">' + whoHTML() + qtHTML() + stepHTML(tr('وقت الجواب بعد الكبس'), 'at', G.ta, R.atMin, R.atMax, 1) +
      '<div class="cf mx m3"><button type="button" class="sb' + (G.mix !== 'iq' && G.mix !== 'kn' ? ' on' : '') + ('" data-c="mix" data-v="mix">' + tr('ذكاء ومعلومات') + '</button><button type="button" class="sb') + (G.mix === 'iq' ? ' on' : '') + ('" data-c="mix" data-v="iq">' + tr('ذكاء فقط') + '</button><button type="button" class="sb') + (G.mix === 'kn' ? ' on' : '') + ('" data-c="mix" data-v="kn">' + tr('معلومات فقط') + '</button></div></div>');
  }
  /* غرفة الانتظار تبقى في شاشة واحدة مهما كثر اللاعبون وطالت أسماؤهم: تُجرَّب درجات التصغير حتى يظهر صف البدء كاملاً */
  var lobFit = '';
  function fitLobby(html) {
    var lb = elMain.firstChild, low, d, pl;
    if (!lb || lb.className.indexOf('lobby') < 0) { lobFit = ''; return; }
    if (lobFit === html) return;
    lobFit = html;
    low = stage.getBoundingClientRect().bottom; pl = lb.querySelector('.plist');
    for (d = 0; d <= 4; d++) {
      lb.className = 'lobby' + (d ? ' d' + d : '');
      if (pl.getBoundingClientRect().bottom <= low - 2) break;
    }
  }
  /* كلمات في صناديق بعرض ثابت (عناوين بطاقة الإعدادات وأزرارها، حبوب المراحل، شارات السؤال، الأزرار): إن طالت كلمة في لغة أخرى صغُر خطها حتى تتسع */
  function fitRows() {
    var a = stage.querySelectorAll('.cf i, .cf .wn, .cf .ntv, .cf.mx .sb, .cb span, .btn, .top .pill, .qhead .chip, .qhead .qn, .side h2, .codeline, .pcount, .lvl .n, .lvl .k, .board h1, .final .k, .snd, .ver, .join small'), j, m, v;
    for (j = 0; j < a.length; j++) fitLine(a[j], 0.62);
    /* أزرار نوع الأسئلة الثلاثة: إن صغُر خط أحدها (في لغة أطول كلماتٍ) أخذت كلها أصغر خط بينها، فلا يختلف حجم الكتابة من زر إلى زر */
    a = stage.querySelectorAll('.cf.mx.m3 .sb'); m = 0;
    for (j = 0; j < a.length; j++) if (a[j].style.fontSize) { v = parseFloat(a[j].style.fontSize); if (v && (!m || v < m)) m = v; }
    if (m) for (j = 0; j < a.length; j++) a[j].style.fontSize = m + 'rem';
  }
  /* سطور الرسم النصي (عبارات الصناديق، معلومات الترتيب): كل سطر يبقى في سطر واحد. إن طال أطولها في لغة أخرى صغُر خط السطور كلها معاً بالنسبة اللازمة،
     ولا ينزل عن 0.7 من حجمه؛ وما لا يتسع بعدها يلتف كما كان. المقاس من النص نفسه نسبةً إلى عرض سطره، فلا يتأثر بحركة دخول البطاقة. */
  function fitLines() {
    var ps = stage.querySelectorAll('.vis .lines p'), j, r, a, k = 1, base, root, wrap = 0;
    if (!ps.length || !D.createRange || !W.getComputedStyle) return;
    function need(el) { try { r = D.createRange(); r.selectNodeContents(el); return el.getBoundingClientRect().width / r.getBoundingClientRect().width; } catch (e) { return 1; } }
    for (j = 0; j < ps.length; j++) { ps[j].style.fontSize = ''; ps[j].style.whiteSpace = 'nowrap'; a = need(ps[j]); if (a > 0 && a < k) k = a; }
    if (k < 1) {
      base = parseFloat(W.getComputedStyle(ps[0]).fontSize) || 0; root = parseFloat(W.getComputedStyle(D.documentElement).fontSize) || 16;
      if (base) for (j = 0; j < ps.length; j++) ps[j].style.fontSize = (Math.floor(base * Math.max(0.7, k * 0.985) / root * 1000) / 1000) + 'rem';
      for (j = 0; j < ps.length; j++) if (need(ps[j]) < 0.999) wrap = 1;
    }
    for (j = 0; j < ps.length; j++) ps[j].style.whiteSpace = wrap ? '' : 'nowrap';
  }
  function secs(n) { return TN('secs', n); }
  /* سطر بطاقة السؤال الذهبي: لغز ذكاء في المباراة المعتادة، وسؤال معلومات في «معلومات فقط»؛ مع وقته إن كان للسؤال وقت */
  function goldLine(sec) {
    if (G.mix === 'kn') return sec ? TF('سؤال معلومات من الأصعب، ووقته {0} ثانية. فكّروا قبل أن تكبسوا!', sec) : tr('سؤال معلومات من الأصعب. فكّروا قبل أن تكبسوا!');
    return sec ? TF('سؤال ذكاء ودقة ملاحظة من أصعب درجة، ووقته {0} ثانية. دقّقوا قبل أن تكبسوا!', sec) : tr('سؤال ذكاء ودقة ملاحظة من أصعب درجة. دقّقوا قبل أن تكبسوا!');
  }
  function levelHTML() {
    var lv = G.qs[G.qi + 1].lv;
    if (G.gi) return ('<div class="lvl gold"><div class="k">' + tr('استعدوا…') + '</div><div class="n dsp">' + tr('السؤال الذهبي') + '</div><div class="r">') + TF('{0} لمن يجيب، والخطأ يخسر {1} فقط.', points(R.gold), points(R.wrongLv ? R.pts[lv] : R.wrong)) + '</div>' +
      '<div class="r">' + goldLine(G.qt && !G.nt ? Math.round(Math.max(R.goldMin, G.qt * 1000 * R.goldX) / 1000) : 0) + '</div></div>';
    return '<div class="lvl lv' + lv + '"><div class="k">' + TF('المرحلة {0}', tr(LVORD[lv])) + '</div><div class="n dsp">' + tr(LVN[lv]) + '</div>' +
      '<div class="r">' + TF('الإجابة الصحيحة تربح {0}، والخاطئة تخسر {1}.', points(R.pts[lv]), points(R.wrongLv ? R.pts[lv] : R.wrong)) + '</div>' +
      '<div class="r">' + (lv === 0 ? tr('السهل والصعب بلا ترتيب: اقرأ السؤال جيداً قبل أن تكبس!') : lv === 1 ? tr('القيمة ارتفعت، والسهل والصعب ما زالا بلا ترتيب.') : (R.goldN ? TF('أعلى قيمة، وبينها السؤال الذهبي بـ{0}.', points(R.gold)) : tr('أعلى قيمة. عيونكم على الشاشة!'))) + '</div>' +
      (lv === 0 && G.qt && G.ta ? '<div class="r dimr">' + (G.nt ? TF('السؤال بلا وقت: يبقى حتى يكبس أحد. وقت الجواب بعد الكبس {0}.', secs(G.ta)) : TF('وقت السؤال {0}، ووقت الجواب بعد الكبس {1}.', secs(G.qt), secs(G.ta))) + '</div>' : '') + '</div>';
  }
  function standings(two) {
    var ps = ranked(), n = ps.length, per = two ? Math.ceil(n / 2) : n, h = '', j, p, max = 1, lo = 0, fl = 30, w;
    for (j = 0; j < n; j++) { if (ps[j].s > max) max = ps[j].s; if (ps[j].s < lo) lo = ps[j].s; }
    /* رصيد تحت الصفر: الأشرطة تُقاس من أدنى رصيد، وأقصرها يتّسع بقدر خانات الرقم السالب حتى يبقى للاسم ما كان له مع الصفر. بلا رصيد سالب: القياس القديم نفسه */
    if (lo < 0) fl = 30 + Math.round(2.7 * String(-lo).length);
    for (j = 0; j < n; j++) {
      p = ps[j];
      if (two && j % per === 0) h += (j ? '</div>' : '') + '<div class="bcol">';
      w = two ? 100 : fl + Math.round((90 - fl) * (p.s - lo) / (max - lo));      /* في القائمة ذات العمودين كل الأشرطة بعرض كامل ليُقرأ الاسم */
      h += '<div class="brow"><span class="rk dsp">' + p._r + '</span><div class="bbar' + (p.c >= COLORS.length ? ' sq' : '') + '" style="width:' + w + '%;background:' + COLORS[p.c % COLORS.length] + '"><span class="nm">' + esc(p.n) + '</span><span class="sc dsp">' + sc(p.s) + '</span></div></div>';
    }
    return h + (two && n ? '</div>' : '');
  }
  function browsCls() { var n = G.players.length; return 'brows' + (n > 10 ? ' two tight' : n > 6 ? ' tight' : ''); }
  function boardHTML() {
    var q = E.curQ();
    return '<div class="board"><h1 class="dsp">' + TF('الترتيب بعد المرحلة {0}', q ? tr(LVORD[q.lv]) : '') + '</h1><div class="' + browsCls() + '">' + standings(G.players.length > 10) + '</div></div>';
  }
  function finalHTML() {
    var ps = ranked(), n = ps.length, win = [], j, h, conf = '', best = null, fast = null, p, many = n > 10;
    for (j = 0; j < n; j++) {
      p = ps[j];
      if (p._r === 1) win.push(p);
      if (p.ok && (!best || p.ok > best.ok)) best = p;
      if (p.bz >= 2 && (!fast || p.rt / p.bz < fast.rt / fast.bz)) fast = p;
    }
    for (j = 0; j < 26; j++) conf += '<i style="right:' + (2 + j * 3.7).toFixed(1) + '%;background:' + COLORS[j % COLORS.length] + ';animation-delay:' + ((j * 37 % 20) / 10).toFixed(1) + 's;animation-duration:' + (3 + (j * 13 % 20) / 10).toFixed(1) + 's"></i>';
    h = '<div class="final' + (many ? ' many' : '') + '"><div class="conf">' + conf + '</div><div class="fin-r"><div class="k">' + (win.length > 1 ? tr('تعادل على المركز الأول') : tr('المركز الأول')) + '</div>';
    for (j = 0; j < win.length && j < 3; j++) h += '<div class="winner dsp' + (win.length > 1 || win[j].n.length > (many ? 5 : 8) ? ' sm' : '') + '" style="color:' + COLORS[win[j].c % COLORS.length] + '">' + esc(win[j].n) + '</div>';
    if (win.length > 3) h += '<div class="r">' + others(win.length - 3) + '</div>';
    h += '<div class="r">' + (win.length ? TF(PL1(win[0].s) ? 'برصيد {0} نقطة (مفرد)' : 'برصيد {0} نقطة', sc(win[0].s)) : '') + '</div>';
    if (best || fast) h += '<div class="stats">' + (best ? TF('الأكثر إجابات صحيحة: {0} ({1})', esc(best.n), best.ok) : '') + (best && fast ? '<br>' : '') +
      (fast ? TF('الأسرع في الكبس: {0} ({1} ث)', esc(fast.n), DEC((fast.rt / fast.bz / 1000).toFixed(1))) : '') + '</div>';
    h += ('<div class="startrow"><button class="btn" id="again" type="button">' + tr('لعبة جديدة') + '</button>') +
      (G.xq.length ? '<button class="btn sec" type="button" data-c="rv" data-v="open">' + TF('شرح الأسئلة ({0})', G.xq.length) + '</button>'
        : ('<span class="hint">' + tr('أو يبدأها قائد اللعبة من هاتفه. لشرح سؤال بعد المباراة: زر «اشرح لاحقاً» على الهاتف أثناء السؤال.') + '</span>')) + '</div>' +
      ('<div class="lbrow"><button class="btn sec lb" type="button" data-c="lobby">' + tr('غرفة الانتظار') + '</button></div></div>') +      /* غرفة الانتظار من الشاشة نفسها: لتغيير الإعدادات قبل مباراة أخرى (كانت من هاتف القائد فقط) */
      '<div class="fin-l"><div class="' + browsCls() + '">' + standings(many) + '</div></div></div>';
    return h;
  }
  function qHTML(rv) {
    var q = rv ? rv.q : E.curQ(), ph = rv ? 'reveal' : G.ph, pre, txt, sz, vis = '', h, j, cls, r4 = true, why, gx = rv ? [] : G.x, ol = 0;
    if (!q) return '';
    /* الاختيارات صف واحد من أربعة حين تقصر كلها (حتى 9 أحرف)، وخطها يصغر مع أطولها (o7 إلى o9) فلا تخرج كلمة من صندوقها؛ وما طال منها صفان */
    for (j = 0; j < q.o.length; j++) ol = Math.max(ol, String(q.o[j]).length);
    r4 = ol <= 9;
    pre = ph === 'show' && (q.pre || q.steps);
    why = ph === 'reveal' && q.why ? q.why : '';                 /* شرح قصير للجواب عند كشفه */
    if (rv && !why && q.xp && !(q.vis || q.rev)) why = q.xp;      /* في عرض الشروح: شرح الأسئلة المكتوبة أيضاً؛ سؤال الصورة يُعرض كما كُشف: صورته وقد عُلّم فيها الجواب */
    /* سؤال مع رسم: الشرح يحل مكان نص السؤال عند الكشف فيبقى الرسم ظاهراً كله؛ وسؤال بلا رسم: الشرح سطر تحته */
    txt = pre ? q.pre : (why && (q.vis || q.rev) ? TF('الشرح: {0}', why) : q.q);
    if (q.vis || q.steps || q.hide || q.rev) sz = txt.length <= 44 ? 'v1' : txt.length <= 78 ? 'v2' : 'v3';      /* سؤال مع رسم: النص أصغر ليتسع الرسم */
    else sz = txt.length <= 34 ? 's1' : txt.length <= 70 ? 's2' : txt.length <= 110 ? 's3' : txt.length <= 165 ? 's4' : 's5';
    h = '<div class="qcard' + (q.gold ? ' gold' : '') + '"><div class="qhead"><span class="chip">' + esc(q.c) + '</span><span class="chip pts lv' + q.lv + '">' + points(E.ptsOf(q)) + '</span>' +
      (q.gold ? ('<span class="chip star">' + tr('السؤال الذهبي') + '</span>') : q.x2 ? ('<span class="chip star">' + tr('نقاط مضاعفة') + '</span>') : '') + ((rv ? rv.rp : G.rp) ? ('<span class="chip alt">' + tr('سؤال بديل') + '</span>') : '') +
      '<span class="qn">' + TF('السؤال {0} من {1}', rv ? rv.n : G.qi + 1, G.qs.length) + '</span></div><div class="qbody"><div class="qtext ' + sz + (why && (q.vis || q.rev) ? ' isw' : '') + '">' + esc(txt) + '</div>';
    if (q.steps && pre) vis = '<div class="pzbox stepbox"><span class="dsp" id="step"></span></div>';
    else if (ph === 'reveal' && q.rev) vis = q.rev;
    else if (q.hide && !pre) vis = ('<div class="pzbox veil"><span class="dsp">' + tr('؟') + '</span></div>');
    else if (q.vis) vis = q.vis;
    /* two: الاختيارات صفان، فيقصر الرسم بمقدار صف ليبقى كل شيء داخل البطاقة */
    if (vis) h += '<div class="vis k-' + q.kind + (sz === 'v3' ? ' sm' : '') + (!r4 && !pre ? ' two' : '') + '">' + vis + '</div>'; else if (why) h += '<div class="why">' + esc(why) + '</div>';
    h += '</div>';
    if (pre) return h + '</div>';
    /* الاختيارات ظاهرة للجميع من لحظة ظهور السؤال */
    h += '<div class="opts' + (r4 ? ' r4' + (ol >= 7 ? ' o' + ol : '') : '') + '">';
    for (j = 0; j < q.o.length; j++) {
      cls = 'opt';
      if (ph === 'reveal' && j === q.ok) cls += ' ok'; else if (gx.indexOf(j) >= 0) cls += ' x'; else if (ph === 'reveal') cls += ' no';
      h += '<div class="' + cls + '"><b class="dsp">' + LETTERS[j] + '</b><span>' + esc(q.o[j]) + '</span></div>';
    }
    return h + '</div></div>';
  }
  /* مهلة الصغار على الشاشة: ما بقي منها في هذا السؤال بثواني اللعبة (صفر بعد انقضائها، وحين لا مهلة، وأثناء الإيقاف المؤقت) */
  function hsSecs(t) {
    var h = E.headMs(), left;
    if (G.ph !== 'open' || G.att || G.paused || !h) return 0;
    left = h - E.elapsed(t);
    return left > 0 ? Math.ceil(left / h * E.headSec()) : 0;
  }
  function renderBan() {
    var ph = G.ph, q = E.curQ(), cls = 'ban', msg = '', col = '', p, j, win = null, ans, last;
    banHs = 0;
    if (rvOn()) {
      q = G.xq[G.rv].q;
      if (elBan.className !== 'ban st-none') elBan.className = 'ban st-none';
      elBan.style.backgroundColor = '';
      setHTML(elBan, '<span class="msg dsp">' + esc(TF('الجواب الصحيح: {0}', q.o[q.ok])) + '</span>');
      fitLine(elBan.querySelector('.msg'), 0.55, 0.92);
      return;
    }
    if (!q || !E.inQ()) { elBan.className = 'ban off'; setHTML(elBan, ''); return; }
    if (ph === 'show') { cls += ' st-read'; msg = (q.pre || q.steps) ? tr('ركّزوا جيداً واحفظوا ما على الشاشة') : tr('استعدوا…'); }
    else if (ph === 'open' && !G.att) {      /* أثناء مهلة الصغار عدّ تنازلي، وبعدها النص المعتاد: tick يعيد رسم الشريط كلما تغيّر العدد */
      banHs = hsSecs(now()); cls += ' st-open';
      msg = banHs ? TF('الصغار أولاً! زر الكبار يُفتح بعد {0}', secN(banHs)) : q.gold ? tr('السؤال الذهبي: اكبس إذا عرفت الجواب!') : tr('اكبس الزر إذا عرفت الجواب!');
    }
    else if (ph === 'open') {
      last = G.ev[G.ev.length - 1]; p = last ? E.find(last.id) : null;
      cls += ' st-open st-re';
      msg = (p ? (last.i < 0 ? TF('انتهى وقت {0}!', p.n) : TF('جواب {0} خطأ!', p.n)) + ' ' : '') + tr('السؤال مفتوح للبقية');
    }
    else if (ph === 'ans') { p = E.find(G.who); cls += ' st-ans'; col = p ? COLORS[p.c % COLORS.length] : ''; msg = TF(G.dbl ? 'الجواب عند {0} بنقاط مضاعفة' : 'الجواب عند {0}', p ? p.n : ''); }
    else {
      ans = q.o[q.ok];
      for (j = 0; j < G.ev.length; j++) if (G.ev[j].d > 0) { win = E.find(G.ev[j].id); last = G.ev[j]; }
      if (G.end === 'ok' && win) { cls += ' st-ok'; msg = TF(last.x2 ? 'صح! {0} مضاعفة لصالح {1}' : 'صح! {0} لصالح {1}', points(last.d), win.n) + (last.b ? ' ' + TF('ومكافأة {0}', last.b) : ''); }
      else if (G.end === 'ok') { cls += ' st-ok'; msg = tr('إجابة صحيحة!'); }
      else if (G.end === 'bad') { cls += ' st-bad'; msg = TF('ما حدا عرفها! الجواب: {0}', ans); }
      else if (G.end === 'skip') { cls += ' st-none'; msg = TF('تم تخطي السؤال. الجواب: {0}', ans); }
      else if (G.end === 'pass') { cls += ' st-none'; msg = TF('لم يعرفه أحد! الجواب: {0}', ans); }      /* بلا وقت: قال الجميع «لا أعرف» */
      else if (G.nx) { cls += ' st-none'; msg = TF('لم يكبس أحد! الجواب: {0}', ans); }      /* السؤال لا يُحتسب، والإشعار العلوي يعلن البديل */
      else { cls += ' st-none'; msg = TF('انتهى الوقت. الجواب: {0}', ans); }
    }
    if (E.free()) cls += ' free';
    if (elBan.className !== cls) elBan.className = cls;
    elBan.style.backgroundColor = col;
    if (E.free()) {      /* سؤال بلا وقت: لا عدّاد؛ مكانه كم لاعباً قال «لا أعرف»، وزر يتخطى السؤال فوراً من الشاشة */
      j = E.passN(now());
      setHTML(elBan, '<i class="fill tm" id="fill"></i><span class="msg dsp">' + esc(msg) + ('</span><span class="pn"><small>' + tr('لا أعرف') + '</small><b class="dsp" dir="ltr">') + j[0] + '/' + j[1] + ('</b></span><button type="button" class="btn skb" data-c="skip">' + tr('تخطي السؤال') + '</button>'));
    }
    else setHTML(elBan, '<i class="fill tm" id="fill"></i><span class="msg dsp">' + esc(msg) + '</span><span class="cnt dsp" id="cnt"></span>');
    p = elBan.querySelector('.msg');
    /* سؤال بلا وقت: الزر والعدّاد أخذا من عرض السطر. جملة لا تتسع حتى بأصغر خط (لغة أطول كلماتٍ، أو اسم طويل) تُكتب سطرين، ولا تُقص */
    if (fitLine(p, 0.55, 0.92) < 0.55 && E.free() && p.className.indexOf(' two') < 0) { p.style.fontSize = ''; p.className += ' two'; }
  }
  /* طبقة التوقف: إيقاف مؤقت (من الشاشة أو من هاتف القائد)، أو توقف تلقائي بعد أسئلة بلا كبسة، أو سؤال «إنهاء اللعبة؟» من الشاشة.
     المتابعة والإنهاء من هنا باللمس أو بمؤشر الريموت (طلب المالك 2027-01-01)، ومن هاتف القائد كما كان. */
  function pzHTML() {
    var end = ('<button class="btn sec" type="button" data-c="askend">' + tr('إنهاء اللعبة') + '</button>');
    if (!G.paused) { askEnd = false; return ''; }
    if (askEnd) return ('<span class="dsp ask">' + tr('إنهاء اللعبة؟') + '</span><small>' + tr('تظهر النتيجة كما هي الآن، ولا عودة إلى هذه المباراة.') + '</small><div class="pzb"><button class="btn bad" type="button" data-c="end">' + tr('نعم، إنهاء اللعبة') + '</button><button class="btn sec" type="button" data-c="noend">' + tr('لا، متابعة اللعبة') + '</button></div>');
    if (G.paused === 2) return ('<span class="dsp">' + tr('توقفت اللعبة مؤقتاً') + '</span><small>') + TF('مرّت {0} أسئلة بلا أي كبسة. المتابعة من هاتف قائد اللعبة أو من هنا.', R.swapIdle) + ('</small><div class="pzb"><button class="btn" id="resume" type="button">' + tr('متابعة اللعبة') + '</button>') + end + '</div>';
    return ('<span class="dsp">' + tr('إيقاف مؤقت') + '</span><small>' + tr('المتابعة من هنا أو من هاتف قائد اللعبة.') + '</small><div class="pzb"><button class="btn" id="resume" type="button">' + tr('متابعة اللعبة') + '</button>') + end + '</div>';
  }
  /* أزرار طبقة التوقف وسطرها: إن طالت كلمة في لغة أخرى صغُر خطها حتى تتسع */
  function fitAllPz() { var a = elPz.querySelectorAll('.btn, small, span'), j; for (j = 0; j < a.length; j++) fitLine(a[j], 0.6); }
  function render() {
    var ph = G.ph, cls = 'stage', mainH, rv = rvOn();
    if (rv) cls += ' rv'; else if (ph === 'lobby' || ph === 'end') cls += ' wide notop'; else if (ph === 'level' || ph === 'board') cls += ' wide';
    if ((ph === 'level' && G.gi) || (E.inQ() && E.curQ() && E.curQ().gold)) cls += ' gold';      /* إطار ذهبي حول الشاشة طوال السؤال الذهبي وبطاقته */
    if (stage.className !== cls) stage.className = cls;
    setHTML(elTop, rv ? rvTopHTML() : (ph === 'lobby' || ph === 'end') ? '' : topHTML());
    mainH = rv ? qHTML(G.xq[G.rv]) : ph === 'lobby' ? lobbyHTML() : ph === 'level' ? levelHTML() : ph === 'board' ? boardHTML() : ph === 'end' ? finalHTML() : qHTML();
    setHTML(elMain, mainH); fitLobby(ph === 'lobby' ? mainH : ''); fitRows(); fitLines();
    setHTML(elSide, rv ? rvSideHTML() : (ph === 'lobby' || ph === 'end' || ph === 'level' || ph === 'board') ? '' : sideHTML());
    renderBan();
    elPz.className = 'pz' + (G.paused ? ' on' : '') + (G.paused && askEnd ? ' ask' : '');
    setHTML(elPz, pzHTML());
    if (G.paused) { fitAllPz(); }
    if (ph !== 'ans') { clearTimeout(slamT); elSlam.className = 'slam'; }
    if (up) everUp = true;
    elNet.className = 'net' + (up ? '' : (everUp ? ' on' : (now() - t0 > 4000 ? ' on wait' : '')));
    elNet.textContent = everUp ? tr('انقطع الاتصال، جارٍ إعادة المحاولة…') : tr('جارٍ الاتصال بالإنترنت…');
    drawTimer(now());
  }
  /* الشريط يتحرك بحركة واحدة متصلة حتى موعد الانتهاء، ولا يُعاد ضبطه إلا إذا تغيّر الموعد نفسه (حالة جديدة، إيقاف، استئناف) */
  function drawTimer(t) {
    var f = $('fill'), c = $('cnt'), q = E.curQ(), ph = G.ph, tm = E.timer(t), timed = (ph === 'show' || ph === 'open' || ph === 'ans') && tm.total > 0, key, sec, txt, el, idx;      /* سؤال بلا وقت: لا شريط يتحرك */
    if (f) {
      key = ph + '/' + G.until + '/' + G.dur + '/' + (G.paused ? 'p' + G.left : '');
      if (f._k !== key) { f._k = key; setBar(f, timed ? 1 - tm.left / tm.total : 0, 1, tm.left, timed && !G.paused); }
    }
    if (c) {
      sec = Math.ceil(tm.left / 1000);
      txt = (ph === 'open' || ph === 'ans') ? String(sec) : '';
      if (c._t !== txt) { c._t = txt; c.textContent = txt; if (txt && sec > 0 && sec <= 3 && !G.paused) beep('tick'); }
    }
    if (ph === 'show' && q && q.steps) {
      el = $('step');
      idx = Math.max(0, Math.min(q.steps.length - 1, Math.floor((tm.total - tm.left) / (q.stepMs / SPEED))));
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
  function toast(lines) {
    var h = '', j, pr, s, r;
    if (typeof lines === 'string') lines = [lines];
    for (j = 0; j < lines.length; j++) h += '<div>' + esc(lines[j]) + '</div>';
    elToast.innerHTML = '<div class="tb">' + h + '</div>';
    /* الإشعار يأخذ مكان شريط المراحل (وهو مخفي ما دام الإشعار ظاهراً)، بين اسم اللعبة وزرَّي التحكم: لا يغطي الزرّين ولا رمز الانضمام.
       إن طال نصه عن المكان صغُر خطه، وما زاد يُقص بثلاث نقاط كما كان. بلا شريط علوي (لا يحدث في اللعب) يتوسط الشاشة كما كان. */
    pr = elTop.querySelector('.prog'); elToast.style.left = ''; elToast.style.right = '';
    if (pr && pr.offsetWidth) {
      s = stage.getBoundingClientRect(); r = pr.getBoundingClientRect();
      if (s.width > 0) { elToast.style.left = ((r.left - s.left) / s.width * 100).toFixed(2) + '%'; elToast.style.right = ((s.right - r.right) / s.width * 100).toFixed(2) + '%'; elToast.firstChild.style.maxWidth = '100%'; }
    }
    elToast.className = 'toast'; void elToast.offsetWidth; elToast.className = 'toast on';
    fitLine(elToast.firstChild, elToast.style.left ? 0.62 : 0.7);
    elTop.className = 'top hush';                   /* شريط المراحل يُخفى لحظة ظهور الإشعار فوقه */
    clearTimeout(toastT);
    toastT = setTimeout(function () { elToast.className = 'toast'; elTop.className = 'top'; }, 3600);
  }

  /* ----- النبض: الحضور والقائد وشبكة أمان للمهل ----- */
  /* موسيقى الأسئلة: مع عرض السؤال وفتحه، وتشتد في آخر خمس ثوانٍ؛ نبض ترقّب أثناء الإجابة؛ صمت فيما عدا ذلك */
  function tune(t) {
    var ph = G.ph, m = '', u = 0, left = G.until - t;
    if (G.mu !== 0 && !G.paused) {
      if (ph === 'ans') { m = 'ans'; u = 1 - Math.max(0, Math.min(1, left / G.dur)); }
      else if (ph === 'show' || ph === 'open') { m = 'think'; u = ph === 'open' && G.dur > 0 && left < 5000 / SPEED ? 1 : 0; }      /* بلا وقت: لا «ثوانٍ أخيرة» تشتد فيها الموسيقى */
    }
    MUS.set(m, u);
  }
  function tick() {
    var t = now(), j;
    E.tick(t); after();
    drawTimer(t); tune(t);
    if (banHs && hsSecs(t) !== banHs) renderBan();
    if (t - lastBeat > 2000) beat();
    if (!up && !everUp && t - t0 > 4000 && elNet.className === 'net') render();
    if (t - lastPrune > 15000) {
      lastPrune = t;
      for (j in seenM) if (seenM.hasOwnProperty(j) && t - seenM[j] > 60000) delete seenM[j];
      for (j in rate) if (rate.hasOwnProperty(j) && t - rate[j].t > 10000) delete rate[j];
    }
  }

  /* ----- التحكم من الشاشة نفسها (ريموت، لوحة مفاتيح، فأرة) ----- */
  function wake() { try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(function () {}, function () {}); } catch (e) {} }
  D.addEventListener('keydown', function (e) {
    var k = e.keyCode, was = AC && AC.state === 'running';
    audioOn();
    if (!was) setTimeout(changed, 300);
    /* اختصارات لوحة مفاتيح فقط (P إيقاف مؤقت، N تخطي، M الموسيقى). لا نربط Enter ولا الأسهم: ريموت التلفزيون يرسلها عند تحريك المؤشر. */
    if (k === 80) control(G.paused ? 'resume' : 'pause');
    else if (k === 78) control('skip');
    else if (k === 77) control('mu', G.mu === 0 ? 1 : 0);
  });
  stage.addEventListener('click', function (e) {
    var t = e.target, was = AC && AC.state === 'running';
    /* النقر على ما بداخل زر (رمز الكرة واسم اللغة في زر اللغة) يُحسب للزر نفسه */
    while (t && t !== stage && !(t.getAttribute && (t.getAttribute('data-c') || t.id === 'go' || t.id === 'again' || t.id === 'resume'))) t = t.parentNode;
    if (t === stage) t = null;
    audioOn(); wake();
    if (!was) setTimeout(changed, 300);
    if (t && t.disabled) t = null;
    if (t && t.blur && /(^| )cb( |$)/.test(t.className || '')) t.blur();      /* زر الشريط العلوي لا يبقى محدَّداً تحت طبقة التوقف */
    if (t && (t.id === 'go' || t.id === 'again')) control('start');
    else if (t && t.id === 'resume') control('resume');
    /* «إنهاء اللعبة» من الشاشة: تتوقف اللعبة ويظهر السؤال؛ «لا» تعيدها كما كانت (تلعب، أو موقوفة إن كانت موقوفة قبله) */
    else if (t && t.getAttribute('data-c') === 'askend') { if (E.inGame()) { askFrom = G.paused ? 'pause' : 'play'; askEnd = true; if (!G.paused) control('pause'); else render(); } }
    else if (t && t.getAttribute('data-c') === 'noend') { askEnd = false; if (askFrom === 'play') control('resume'); else render(); }
    else if (t && t.getAttribute && t.getAttribute('data-c') === 'lang') { if (G.ph === 'lobby') W.location.href = lgUrl('ask'); }      /* تغيير اللغة من غرفة الانتظار فقط: شاشة اللغات ثم تعود الغرفة كما هي */
    else if (t && t.getAttribute && t.getAttribute('data-c')) control(t.getAttribute('data-c'), t.getAttribute('data-v'));
  });
  D.addEventListener('visibilitychange', function () { if (!D.hidden) { wake(); if (net) net.kick(); tick(); } });
  wake();

  /* ----- الاتصال: كل خوادم الترحيل معاً ----- */
  net = new Net({ relays: RELAYS, subs: [topicC(G.room)], onmsg: onMsg, onstate: function (s) { up = s; changed(); } });

  render(); arm();
  if (D.fonts && D.fonts.ready && D.fonts.ready.then) D.fonts.ready.then(function () { lobFit = ''; render(); });      /* مقاسات الكلمات تُعاد بعد اكتمال تحميل الخط */
  setInterval(tick, 100);
  W.__host = { state: function () { return G; }, engine: E, control: control, relays: function () { return net ? net.count() : 0; }, mus: MUS, ac: function (c) { if (c !== undefined) AC = c; return AC; }, dev: DEV ? { PZ: PZ, QB: QB, BANK: BANK, IQ: IQ, MY: MY } : null };
}
