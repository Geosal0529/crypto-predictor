/* ---------- واجهة الهاتف: زر السبق والإجابة ---------- */
function startPlayer(room) {
  D.documentElement.className += ' ph';
  var app = $('app'), pid = load('ma26.pid'), name = cleanName(load('ma26.name') || ''), joined, S = null, sAt = 0, net, up = false, seq = 0;
  var sess = Math.random().toString(36).slice(2, 7);     /* يميّز رسائل هذه الجلسة حتى بعد إعادة تحميل الصفحة */
  var buzzKey = '', ansKey = '', ansPick = -1, tries = 0, retryT = null, lastPh = '', lastWho = null, everUp = false, t0 = Date.now();

  room = String(room).toUpperCase().replace(/[^0-9A-Z]/g, '');
  app.innerHTML = '<div class="phone"><div class="pnet" id="pnet"></div><div id="hd"></div><div class="mid" id="bd"></div><div id="ft"></div></div>';
  if (!CODE_RE.test(room)) {
    $('bd').innerHTML = '<h1 class="dsp">رمز الغرفة غير صحيح</h1><p>امسح رمز QR الظاهر على شاشة اللعبة من جديد.</p>';
    return;
  }
  if (!pid) { pid = Math.random().toString(36).slice(2, 10) + (Date.now() % 1000000).toString(36); save('ma26.pid', pid); }
  joined = load('ma26.room') === room && !!name;

  function now() { return Date.now(); }
  function send(o) { o.id = pid; o.m = pid + '.' + sess + '.' + (++seq); return net && net.pub(topicC(room), JSON.stringify(o)); }
  function me() { var i; if (!S) return null; for (i = 0; i < S.ps.length; i++) if (S.ps[i][0] === pid) return S.ps[i]; return null; }
  function who(id) { var i; if (!S) return null; for (i = 0; i < S.ps.length; i++) if (S.ps[i][0] === id) return S.ps[i]; return null; }
  function sc(n) { return n < 0 ? LRE + '\u2212' + (-n) + PDF : String(n); }
  function wake() { try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(function () {}, function () {}); } catch (e) {} }
  function buzzV(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ----- الرسم ----- */
  function hdHTML(m) {
    if (!joined || !m) return '<div class="brand"><span class="dsp">مين الأسرع؟</span><small>الغرفة ' + esc(room) + '</small></div>';
    var r = rankOf(S.ps, pid);
    return '<div class="me"><span class="av" style="background:' + COLORS[m[3] % COLORS.length] + '">' + esc(initial(m[1])) + '</span>' +
      '<span class="nm">' + esc(m[1]) + '<small>' + (S.ph === 'lobby' ? 'في غرفة الانتظار' : 'المركز ' + (ORD[r] || r)) + '</small></span><span class="sc dsp">' + sc(m[2]) + '</span></div>';
  }
  function joinHTML() {
    return '<form class="joinf" id="jf"><h1 class="dsp big">مين الأسرع؟</h1><p>اكتب اسمك كما سيظهر على الشاشة.</p>' +
      '<input id="nm" type="text" maxlength="16" autocomplete="off" autocorrect="off" enterkeyhint="go" placeholder="اسمك" value="' + esc(name) + '">' +
      '<button class="btn big" type="submit">ادخل اللعبة</button></form>';
  }
  function buzzer(cls, label, note) {
    return (note ? '<p class="note">' + note + '</p>' : '') + '<button type="button" class="buzz ' + cls + '" data-act="buzz"><span class="dsp">' + label + '</span></button>';
  }
  function bdHTML(m) {
    var ph, h = '', i, o, p, ev, mine = null, L, n, ld, k, cls, x, win;
    if (!joined) return joinHTML();
    if (!S) return '<h1 class="dsp">لحظة…</h1><p>جارٍ الاتصال بشاشة اللعبة.</p>';
    if (!m) {
      if (S.ps.length >= (S.mx || MAXP)) return '<h1 class="dsp">اللعبة ممتلئة</h1><p>وصل عدد اللاعبين إلى ' + (S.mx || MAXP) + '. يمكنك المتابعة على الشاشة.</p>';
      return '<h1 class="dsp">لحظة…</h1><p>جارٍ الدخول إلى الغرفة.</p>';
    }
    ph = S.ph;
    if (S.pz) return '<h1 class="dsp">إيقاف مؤقت</h1><p>اللعبة متوقفة للحظات.</p>';
    if (ph === 'lobby') {
      n = S.ps.length; ld = who(S.ld);
      h = '<h1 class="dsp">أهلاً ' + esc(m[1]) + '!</h1>';
      if (S.ld === pid) {
        h += '<p>أنت قائد اللعبة: اختيار المدة والبدء عندك. دخل ' + n + ' من ' + (S.mx || MAXP) + ' حتى الآن.</p><div class="seg">';
        for (k in LENS) if (LENS.hasOwnProperty(k)) h += '<button type="button" data-act="len" data-v="' + k + '" class="' + (S.len === k ? 'on' : '') + '">' + LENS[k].n + '<small>' + (LENS[k].e + LENS[k].m + LENS[k].h) + ' سؤالاً</small></button>';
        h += '</div><button type="button" class="btn big" data-act="start">ابدأ اللعبة</button>';
      } else {
        h += '<p>أنت في اللعبة. ' + (ld ? 'البدء عند قائد اللعبة: ' + esc(ld[1]) + '.' : 'انتظر بدء اللعبة.') + '</p><p class="dim">عدد اللاعبين الآن: ' + n + '</p>';
      }
      return h + '<button type="button" class="link" data-act="rename">تغيير الاسم</button>';
    }
    if (ph === 'level') {
      L = LV[S.lv];
      return '<p class="dim">المرحلة ' + LVORD[S.lv] + '</p><h1 class="dsp big lvc' + S.lv + '">' + L.n + '</h1><p>الصحيحة تربح ' + points(L.pts) + '، والخاطئة تخسر ' + points(L.pen) + '.</p>';
    }
    if (ph === 'read') return buzzer('off', 'استعد', 'عينك على الشاشة. الزر مقفل الآن.');
    if (ph === 'open') {
      if (m[5]) return '<h1 class="dsp bad">أخطأت</h1><p>انتظر السؤال التالي.</p>';
      if (buzzKey === S.n + '/' + (S.st || 0)) return buzzer('sent', 'تم!', 'وصلت كبستك…');
      return buzzer('on', 'اكبس!', S.st ? 'فرصة ثانية! اكبس إذا عرفت الجواب.' : 'اكبس إذا عرفت الجواب.');
    }
    if (ph === 'ans') {
      if (S.who !== pid) { p = who(S.who); return buzzer('off', 'انتظر', 'الجواب الآن عند ' + (p ? esc(p[1]) : 'لاعب آخر') + '.'); }
      o = S.o || []; x = S.x || [];
      h = '<p class="qmini">' + esc(S.q || '') + '</p><div class="pbar"><i id="pfill"></i></div><div class="popts">';
      for (i = 0; i < o.length; i++) {
        cls = 'popt' + (x.indexOf(i) >= 0 ? ' x' : '') + (ansKey === String(S.n) && ansPick === i ? ' sel' : '');
        h += '<button type="button" class="' + cls + '" data-act="ans" data-v="' + i + '"' + (x.indexOf(i) >= 0 || ansKey === String(S.n) ? ' disabled' : '') + '><b class="dsp">' + LETTERS[i] + '</b><span>' + esc(o[i]) + '</span></button>';
      }
      return h + '</div>';
    }
    if (ph === 'reveal') {
      ev = S.ev || [];
      for (i = 0; i < ev.length; i++) { if (ev[i].id === pid) mine = ev[i]; if (ev[i].d > 0) win = who(ev[i].id); }
      if (mine && mine.d > 0) h = '<h1 class="dsp big ok">صح!</h1><p class="delta ok dsp">+' + mine.d + '</p>';
      else if (mine) h = '<h1 class="dsp big bad">خطأ</h1><p class="delta bad dsp">' + sc(mine.d) + '</p>';
      else h = '<h1 class="dsp">' + (win ? 'النقاط لصالح ' + esc(win[1]) : 'الجواب الصحيح') + '</h1>';
      if (S.o && S.ok >= 0) h += '<p class="ansline">الجواب: <b>' + esc(S.o[S.ok]) + '</b></p>';
      return h;
    }
    if (ph === 'board') return '<p class="dim">استراحة قصيرة</p><h1 class="dsp">أنت في المركز ' + (ORD[rankOf(S.ps, pid)] || '') + '</h1><p>رصيدك ' + sc(m[2]) + ' نقطة. الأسئلة القادمة أصعب!</p>';
    if (ph === 'final') {
      n = rankOf(S.ps, pid);
      h = n === 1 ? '<h1 class="dsp big ok">مبروك الفوز!</h1>' : '<h1 class="dsp">انتهت اللعبة</h1>';
      h += '<p>أنهيت اللعبة في المركز ' + (ORD[n] || n) + ' برصيد ' + sc(m[2]) + ' نقطة.</p>';
      if (S.ld === pid) h += '<button type="button" class="btn big" data-act="start">لعبة جديدة</button><button type="button" class="link" data-act="lobby">العودة إلى غرفة الانتظار</button>';
      else h += '<p class="dim">لعبة جديدة؟ البدء من هاتف قائد اللعبة.</p>';
      return h;
    }
    return '';
  }
  function ftHTML(m) {
    if (!joined || !S || !m || S.ld !== pid || S.ph === 'lobby' || S.ph === 'final') return '';
    if (S.pz) return '<div class="ctl"><button type="button" data-act="resume">متابعة اللعبة</button><button type="button" data-act="end">إنهاء اللعبة</button></div>';
    return '<div class="ctl"><button type="button" data-act="skip">تخطي</button><button type="button" data-act="pause">إيقاف مؤقت</button></div>';
  }
  function render() {
    var m = me(), el = $('pnet'), lost = !up || (joined && S && now() - sAt > 7000), first = !everUp && now() - t0 < 4000;
    if (up) everUp = true;
    el.className = 'pnet' + (lost && !first ? (everUp ? ' on' : ' on wait') : '');
    el.textContent = !up && !everUp ? 'جارٍ الاتصال بالإنترنت…' : (up ? 'لا إشارة من شاشة اللعبة. تأكد أنها مفتوحة.' : 'انقطع الاتصال، جارٍ إعادة المحاولة…');
    setHTML($('hd'), hdHTML(m));
    setHTML($('bd'), bdHTML(m));
    setHTML($('ft'), ftHTML(m));
    drawBar();
  }
  function drawBar() {
    var f = $('pfill'), left;
    if (!f || !S || !S.T) return;
    left = S.pz ? S.t : Math.max(0, S.t - (now() - sAt));
    f.style.width = Math.min(100, left / S.T * 100).toFixed(1) + '%';
  }

  /* ----- الأفعال ----- */
  function retry(fn) {
    clearTimeout(retryT); tries = 0;
    retryT = setTimeout(function again() { if (tries++ < 3 && fn()) retryT = setTimeout(again, 450); }, 450);
  }
  function doBuzz() {
    var m = me(), key;
    if (!S || !m || S.ph !== 'open' || S.pz || m[5]) return;
    key = S.n + '/' + (S.st || 0);
    if (buzzKey === key) return;
    buzzKey = key;
    send({ t: 'b', k: S.n - 1 });
    buzzV(30);
    render();
    retry(function () { if (S && S.ph === 'open' && buzzKey === S.n + '/' + (S.st || 0)) { send({ t: 'b', k: S.n - 1 }); return true; } return false; });
  }
  function doAns(i) {
    if (!S || S.ph !== 'ans' || S.who !== pid || S.pz || ansKey === String(S.n)) return;
    if ((S.x || []).indexOf(i) >= 0) return;
    ansKey = String(S.n); ansPick = i;
    send({ t: 'a', k: S.n - 1, i: i });
    render();
    retry(function () { if (S && S.ph === 'ans' && S.who === pid && ansKey === String(S.n)) { send({ t: 'a', k: S.n - 1, i: i }); return true; } return false; });
  }
  function act(el) {
    var a, v;
    while (el && el !== app && !(el.getAttribute && el.getAttribute('data-act'))) el = el.parentNode;
    if (!el || el === app || el.disabled) return null;
    a = el.getAttribute('data-act'); v = el.getAttribute('data-v');
    return { a: a, v: v };
  }
  /* الكبسة تُحتسب لحظة لمس الزر لا عند رفع الإصبع. doBuzz لا تتكرر لنفس السؤال، فلا حاجة إلى حارس زمني. */
  function onDown(e) {
    var x = act(e.target);
    if (!x || x.a !== 'buzz') return;
    if (e.cancelable) e.preventDefault();
    audioOn(); doBuzz();
  }
  if (W.PointerEvent) app.addEventListener('pointerdown', onDown);
  else { app.addEventListener('touchstart', onDown, false); app.addEventListener('mousedown', onDown); }
  app.addEventListener('click', function (e) {
    var x = act(e.target);
    if (!x) return;
    if (x.a === 'buzz') { if (!e.detail) doBuzz(); return; }   /* تفعيل من لوحة المفاتيح فقط */
    if (x.a === 'ans') doAns(parseInt(x.v, 10));
    else if (x.a === 'len') send({ t: 'c', cmd: 'len', arg: x.v });
    else if (x.a === 'rename') { joined = false; render(); }
    else send({ t: 'c', cmd: x.a });
    wake();
  });
  app.addEventListener('submit', function (e) {
    var el = $('nm'), v;
    e.preventDefault();
    v = cleanName(el ? el.value : '');
    if (!v) { if (el) { el.className = 'err'; el.focus(); } return; }
    name = v; joined = true;
    save('ma26.name', name); save('ma26.room', room);
    send({ t: 'j', n: name });
    audioOn(); wake(); render();
  });

  /* ----- الاتصال ----- */
  function onState(txt) {
    var s, m;
    try { s = JSON.parse(txt); } catch (e) { return; }
    if (!s || !s.ps) return;
    if (S && !(s.v > S.v) && now() - sAt < 5000) return;      /* نسخة مكررة أو أقدم وصلت عبر خادم آخر */
    S = s; sAt = now();
    if (S.ph !== 'open') buzzKey = '';
    if (S.ph !== 'ans') { ansKey = ''; ansPick = -1; }
    m = me();
    if (S.ph === 'ans' && S.who === pid && (lastPh !== 'ans' || lastWho !== pid)) buzzV([60, 40, 60]);
    lastPh = S.ph; lastWho = S.who;
    if (joined && !m && S.ps.length < (S.mx || MAXP)) send({ t: 'j', n: name });
    render();
  }
  net = new Net({ relays: RELAYS, subs: [topicS(room)], onmsg: onState,
    onstate: function (s) { up = s; if (s && joined) send({ t: 'j', n: name }); render(); } });
  setInterval(function () {
    if (joined && up && !D.hidden) send({ t: 'p' });
    render();
  }, 3000);
  setInterval(drawBar, 100);
  D.addEventListener('visibilitychange', function () { if (!D.hidden) { net.kick(); wake(); if (joined && up) send({ t: 'p' }); } });
  W.addEventListener('pagehide', function () { if (joined && S && S.ph === 'lobby') send({ t: 'x' }); });
  render();
  W.__player = { state: function () { return S; }, id: pid };
}

/* ---------- صفحة الاختيار: هاتف فتح الرابط بلا رمز ---------- */
function startChooser() {
  D.documentElement.className += ' ph';
  var app = $('app'), dev = DEV ? '&dev=' + encodeURIComponent(DEV) : '';
  app.innerHTML = '<div class="phone"><div class="mid"><h1 class="dsp big">مين الأسرع؟</h1><p>للعب: اكتب رمز الغرفة الظاهر على شاشة اللعبة.</p>' +
    '<form class="joinf" id="cf"><input id="rc" type="text" maxlength="5" autocomplete="off" autocapitalize="characters" dir="ltr" placeholder="K7QMX">' +
    '<button class="btn big" type="submit">انضم كلاعب</button></form>' +
    '<p class="dim">أو اعرض اللعبة من هذا الجهاز على التلفزيون.</p><button type="button" class="btn ghost" id="astv">استخدمه كشاشة عرض</button></div></div>';
  $('cf').addEventListener('submit', function (e) {
    var v = String($('rc').value || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    e.preventDefault();
    if (!CODE_RE.test(v)) { $('rc').className = 'err'; return; }
    W.location.href = W.location.pathname + '?r=' + v + dev;
  });
  $('astv').addEventListener('click', function () { W.location.href = W.location.pathname + '?tv=1' + dev; });
}

/* ---------- فحص الاتصال بالخوادم (?diag=1) ---------- */
function startDiag() {
  D.documentElement.className += ' ph';
  var app = $('app'), h = '<div class="phone"><div class="mid diag"><h1 class="dsp">فحص الاتصال</h1>', i;
  function nm(n) { return (n + 1) + ' ' + RELAYS[n].u.replace(/^wss?:\/\//, ''); }
  for (i = 0; i < RELAYS.length; i++) h += '<p id="dg' + i + '" dir="ltr">' + esc(nm(i)) + ' : …</p>';
  app.innerHTML = h + '</div></div>';
  function test(n) {
    var topic = NS + 'diag/' + Math.random().toString(36).slice(2, 10), t0 = Date.now(), tc = 0, done = false, m;
    function out(s) { $('dg' + n).textContent = nm(n) + ' : ' + s; }
    m = new MQ({ url: RELAYS[n].u, user: RELAYS[n].user, pass: RELAYS[n].pass, subs: [topic],
      onmsg: function (tp, txt) { if (!done && txt === 'ping') { done = true; out('OK connect ' + (tc - t0) + 'ms, echo ' + (Date.now() - tc) + 'ms'); m.close(); } },
      onstate: function (s) { if (s) { tc = Date.now(); m.pub(topic, 'ping'); } },
      onfail: function (k) { if (!done) out('FAIL x' + k); if (k >= 3) m.close(); } });
  }
  for (i = 0; i < RELAYS.length; i++) test(i);
}

/* ---------- التوجيه ---------- */
function boot() {
  var r = qp('r'), small;
  if (qp('diag')) { startDiag(); return; }
  if (r) { startPlayer(r); return; }
  small = Math.min(W.innerWidth || 9999, W.innerHeight || 9999) < 600 && (('ontouchstart' in W) || (navigator.maxTouchPoints > 0));
  if (qp('tv') || !small) startHost(); else startChooser();
}
