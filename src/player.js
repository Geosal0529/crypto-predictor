/* ---------- واجهة الهاتف: زر السبق والإجابة ---------- */
function newKey() {
  var a, s = '', i, al = 'abcdefghijklmnopqrstuvwxyz0123456789';
  try { a = new Uint8Array(20); (W.crypto || W.msCrypto).getRandomValues(a); for (i = 0; i < a.length; i++) s += al.charAt(a[i] % 36); } catch (e) { s = ''; }
  while (s.length < 20) s += al.charAt(rnd(36));
  return s;
}
function startPlayer(room) {
  D.documentElement.className += ' ph';
  var app = $('app'), key = load(SK + 'key'), pid, name = cleanName(load(SK + 'name') || ''), joined, S = null, sAt = 0, net, up = false, seq = 0;
  var sess = Math.random().toString(36).slice(2, 7);     /* يميّز رسائل هذه الجلسة حتى بعد إعادة تحميل الصفحة */
  var buzzKey = '', ansKey = '', ansPick = -1, tries = 0, retryT = null, armT = null, lastPh = '', lastWho = null, everUp = false, t0 = Date.now(), barBase = 0, stale = false;

  room = String(room).toUpperCase().replace(/[^0-9A-Z]/g, '');
  app.innerHTML = '<div class="phone"><div class="pnet" id="pnet"></div><div id="hd"></div><div class="mid" id="bd"></div><div id="ft"></div></div>';
  if (!CODE_RE.test(room)) {
    $('bd').innerHTML = '<h1 class="dsp">رمز الغرفة غير صحيح</h1><p>امسح رمز QR الظاهر على شاشة اللعبة من جديد.</p>';
    return;
  }
  /* هوية اللاعب مفتاح سري يبقى في هذا الهاتف؛ الاسم وحده لا يكفي لاستعادة مكان لاعب آخر */
  if (typeof key !== 'string' || key.length < 16) { key = newKey(); save(SK + 'key', key); }
  pid = pubId(key);
  joined = load(SK + 'room') === room && !!name;

  function now() { return Date.now(); }
  function send(o) { o.key = key; o.m = sess + '.' + (++seq); return net && net.pub(topicC(room), JSON.stringify(o)); }
  function who(id) { var i; if (!S) return null; for (i = 0; i < S.ps.length; i++) if (S.ps[i][0] === id) return S.ps[i]; return null; }
  function me() { return who(pid); }
  function left() { return S && S.T ? (S.pz ? S.t : Math.max(0, S.t - (now() - sAt))) : 0; }
  function qKey() { return S.g + '/' + S.n + '/' + (S.a || 0); }
  /* نافذة الضغط تُفتح محلياً عند انتهاء عدّ العرض، حتى لو تأخرت رسالة الفتح في الطريق */
  function canBuzz() { return !!S && !S.pz && (S.ph === 'open' || (S.ph === 'show' && !S.pre && left() <= 0)); }
  function wake() { try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(function () {}, function () {}); } catch (e) {} }
  function buzzV(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ----- الرسم ----- */
  function hdHTML(m) {
    if (!joined || !m) return '<div class="brand"><span class="dsp">مين الأسرع؟</span><small>الغرفة ' + esc(room) + '</small></div>';
    var r = rankOf(S.ps, pid), k = m[7] + (m[6] ? 1 : 0);
    return '<div class="me">' + avHTML(m[3], m[1]) + '<span class="nm">' + esc(m[1]) + '<small>' +
      (S.ph === 'lobby' ? 'في غرفة الانتظار' : 'المركز ' + (ORD[r] || r) + ' من ' + S.ps.length) + (k ? ' · محروم ' + k : '') + '</small></span><span class="sc dsp">' + sc(m[2]) + '</span></div>';
  }
  function joinHTML() {
    return '<form class="joinf" id="jf"><h1 class="dsp big">مين الأسرع؟</h1><p>اكتب اسمك كما سيظهر على الشاشة.</p>' +
      '<input id="nm" type="text" maxlength="16" autocomplete="off" autocorrect="off" enterkeyhint="go" placeholder="اسمك" value="' + esc(name) + '">' +
      '<button class="btn big" type="submit">ادخل اللعبة</button></form>';
  }
  function buzzer(cls, label, note, sub) {
    return (note ? '<p class="note">' + note + '</p>' : '') + '<button type="button" class="buzz ' + cls + '" data-act="buzz"><span class="dsp">' + label + '</span></button>' + (sub ? '<p class="dim">' + sub + '</p>' : '');
  }
  function rankList() {
    var ps = S.ps.slice(), h = '<div class="rl">', i, p, rk = 0, prev = null;
    ps.sort(function (a, b) { return b[2] - a[2]; });
    for (i = 0; i < ps.length; i++) {
      p = ps[i]; if (prev === null || p[2] !== prev) rk = i + 1; prev = p[2];
      h += '<div class="rli' + (p[0] === pid ? ' me2' : '') + '"><b class="dsp">' + rk + '</b>' + avHTML(p[3], p[1]) + '<span>' + esc(p[1]) + '</span><i class="dsp">' + sc(p[2]) + '</i></div>';
    }
    return h + '</div>';
  }
  function penNote() { return 'بعد ' + S.r[1] + ' كبسات أولى خاطئة متتالية تُحرم من الكبسة الأولى ' + S.r[2] + ' أسئلة.'; }
  function bdHTML(m) {
    var ph, h = '', i, o, p, ev, mine = null, n, ld, k, cls, x, win, armed;
    if (stale) return '<h1 class="dsp">نسخة قديمة</h1><p>شاشة اللعبة تعمل بنسخة أحدث. حدّث الصفحة للمتابعة.</p><button type="button" class="btn big" data-act="reload">تحديث الصفحة</button>';
    if (!joined) return joinHTML();
    if (!S) return '<h1 class="dsp">لحظة…</h1><p>جارٍ الاتصال بشاشة اللعبة.</p>';
    if (!m) {
      if (S.ps.length >= S.mx) return '<h1 class="dsp">اللعبة ممتلئة</h1><p>وصل عدد اللاعبين إلى ' + S.mx + '. يمكنك المتابعة على الشاشة.</p>';
      return '<h1 class="dsp">لحظة…</h1><p>جارٍ الدخول إلى الغرفة.</p>';
    }
    ph = S.ph;
    if (S.pz) return '<h1 class="dsp">إيقاف مؤقت</h1><p>اللعبة متوقفة للحظات.</p>';
    if (ph === 'lobby') {
      n = S.ps.length; ld = who(S.ld);
      h = '<h1 class="dsp">أهلاً ' + esc(m[1]) + '!</h1>';
      if (S.ld === pid) {
        h += '<p>أنت قائد اللعبة: اختيار المدة والبدء عندك. دخل ' + n + ' من ' + S.mx + ' حتى الآن.</p><div class="seg">';
        for (k in LENS) if (LENS.hasOwnProperty(k)) h += '<button type="button" data-act="len" data-v="' + k + '" class="' + (S.len === k ? 'on' : '') + '">' + LENS[k].n + '<small>' + (LENS[k].e + LENS[k].m + LENS[k].h) + ' سؤالاً</small></button>';
        h += '</div><button type="button" class="btn big" data-act="start">ابدأ اللعبة</button>';
      } else {
        h += '<p>أنت في اللعبة. ' + (ld ? 'البدء عند قائد اللعبة: ' + esc(ld[1]) + '.' : 'انتظر بدء اللعبة.') + '</p><p class="dim">عدد اللاعبين الآن: ' + n + '</p>';
      }
      return h + '<button type="button" class="link" data-act="rename">تغيير الاسم</button>';
    }
    if (ph === 'level') {
      return '<p class="dim">المرحلة ' + LVORD[S.lv] + '</p><h1 class="dsp big lvc' + S.lv + '">' + LVN[S.lv] + '</h1><p>الصحيحة تربح ' + points(S.pts) + '، والخاطئة تخسر ' + points(S.r[0]) + '.</p>' +
        (S.r[1] ? '<p class="dim">' + penNote() + '</p>' : '');
    }
    if (ph === 'show' || ph === 'open') {
      armed = canBuzz();
      if (S.pre) return buzzer('off', 'ركّز', 'احفظ ما على الشاشة. الزر مقفل الآن.');
      if (m[5]) return '<h1 class="dsp bad">أخطأت</h1><p>استنفدت فرصتك في هذا السؤال. انتظر السؤال التالي.</p>';
      if (!S.a && m[6]) return buzzer('off', 'محروم', 'أنت محروم من الكبسة الأولى في هذا السؤال.', 'إذا أخطأ غيرك يُفتح زرك.' + (m[7] ? ' باقٍ بعد هذا السؤال: ' + m[7] + '.' : ' هذا آخر سؤال في العقوبة.'));
      if (!armed) return buzzer('off', 'استعد', 'عينك على الشاشة.');
      if (buzzKey === qKey()) return buzzer('sent', 'تم!', 'وصلت كبستك…');
      return buzzer('on', 'اكبس!', S.a ? 'السؤال ما زال مفتوحاً! اكبس إذا عرفت الجواب.' : 'اكبس إذا عرفت الجواب.',
        m[8] ? 'إنذارات الكبسة المتسرعة: ' + m[8] + ' من ' + S.r[1] + '. ' + penNote() : '');
    }
    if (ph === 'ans') {
      if (S.who !== pid) {
        p = who(S.who);
        return buzzer('off', 'انتظر', (buzzKey === qKey() ? 'سبقك ' + (p ? esc(p[1]) : 'لاعب آخر') + ' إلى الكبسة.' : 'الجواب الآن عند ' + (p ? esc(p[1]) : 'لاعب آخر') + '.'), m[5] ? '' : 'إذا أخطأ يُفتح السؤال من جديد.');
      }
      o = S.o || []; x = S.x || [];
      h = '<p class="got dsp">الكبسة لك! اختر الجواب</p><p class="qmini">' + esc(S.q || '') + '</p><div class="pbar"><i id="pfill" class="tm"></i></div><div class="popts">';
      for (i = 0; i < o.length; i++) {
        cls = 'popt' + (x.indexOf(i) >= 0 ? ' x' : '') + (ansKey === qKey() && ansPick === i ? ' sel' : '');
        h += '<button type="button" class="' + cls + '" data-act="ans" data-v="' + i + '"' + (x.indexOf(i) >= 0 || ansKey === qKey() ? ' disabled' : '') + '><b class="dsp">' + LETTERS[i] + '</b><span>' + esc(o[i]) + '</span></button>';
      }
      return h + '</div>';
    }
    if (ph === 'reveal') {
      ev = S.ev || [];
      for (i = 0; i < ev.length; i++) { if (ev[i].id === pid) mine = ev[i]; if (ev[i].d > 0) win = who(ev[i].id); }
      if (mine && mine.d > 0) h = '<h1 class="dsp big ok">صح!</h1><p class="delta ok dsp">+' + mine.d + '</p>' + (mine.b ? '<p>ومكافأة الإجابات المتتالية: +' + mine.b + '</p>' : '');
      else if (mine) h = '<h1 class="dsp big bad">' + (mine.i < 0 ? 'انتهى وقتك' : 'خطأ') + '</h1>' + (mine.d < 0 ? '<p class="delta bad dsp">' + sc(mine.d) + '</p>' : '<p>رصيدك صفر فلا خصم.</p>') +
        (mine.pen ? '<p>' + S.r[1] + ' كبسات أولى خاطئة متتالية: أنت محروم من الكبسة الأولى ' + S.r[2] + ' أسئلة.</p>' : '');
      else h = '<h1 class="dsp">' + (win ? 'النقاط لصالح ' + esc(win[1]) : 'الجواب الصحيح') + '</h1>';
      if (S.o && S.ok >= 0) h += '<p class="ansline">الجواب: <b>' + esc(S.o[S.ok]) + '</b></p>';
      return h;
    }
    if (ph === 'board') return '<p class="dim">استراحة قصيرة</p><h1 class="dsp">أنت في المركز ' + (ORD[rankOf(S.ps, pid)] || rankOf(S.ps, pid)) + '</h1><p>رصيدك ' + sc(m[2]) + ' نقطة. الأسئلة القادمة أصعب!</p>' + rankList();
    if (ph === 'end') {
      n = rankOf(S.ps, pid);
      h = n === 1 ? '<h1 class="dsp big ok">مبروك الفوز!</h1>' : '<h1 class="dsp">انتهت اللعبة</h1>';
      h += '<p>أنهيت اللعبة في المركز ' + (ORD[n] || n) + ' برصيد ' + sc(m[2]) + ' نقطة.</p>';
      if (S.ld === pid) h += '<button type="button" class="btn big" data-act="start">لعبة جديدة</button><button type="button" class="link" data-act="lobby">العودة إلى غرفة الانتظار</button>';
      else h += '<p class="dim">لعبة جديدة؟ البدء من هاتف قائد اللعبة.</p>';
      return h + rankList();
    }
    return '';
  }
  function ftHTML(m) {
    if (stale || !joined || !S || !m || S.ld !== pid || S.ph === 'lobby' || S.ph === 'end') return '';
    if (S.pz) return '<div class="ctl"><button type="button" data-act="resume">متابعة اللعبة</button><button type="button" data-act="end">إنهاء اللعبة</button></div>';
    return '<div class="ctl"><button type="button" data-act="skip">تخطي</button><button type="button" data-act="pause">إيقاف مؤقت</button></div>';
  }
  function render() {
    var m = me(), el = $('pnet'), lost = !up || (joined && S && now() - sAt > 7000), first = !everUp && now() - t0 < 4000, bd = $('bd'), cls;
    if (up) everUp = true;
    el.className = 'pnet' + (lost && !first ? (everUp ? ' on' : ' on wait') : '');
    el.textContent = !up && !everUp ? 'جارٍ الاتصال بالإنترنت…' : (up ? 'لا إشارة من شاشة اللعبة. تأكد أنها مفتوحة.' : 'انقطع الاتصال، جارٍ إعادة المحاولة…');
    cls = 'mid' + (joined && S && m && !S.pz && (S.ph === 'board' || S.ph === 'end') ? ' top' : '');
    if (bd.className !== cls) bd.className = cls;
    setHTML($('hd'), hdHTML(m));
    setHTML(bd, bdHTML(m));
    setHTML($('ft'), ftHTML(m));
    drawBar();
  }
  /* شريط وقت الإجابة: حركة واحدة متصلة حتى الصفر، ويُعاد ضبطه فقط إذا تغيّر الموعد فعلاً */
  function drawBar() {
    var f = $('pfill'), l, k;
    if (!f || !S || !S.T) return;
    k = qKey() + '/' + S.ph + '/' + S.pz + '/' + barBase;
    if (f._k === k) return;
    f._k = k; l = left();
    setBar(f, l / S.T, 0, l, !S.pz);
  }

  /* ----- الأفعال ----- */
  function retry(fn) {
    clearTimeout(retryT); tries = 0;
    retryT = setTimeout(function again() { if (tries++ < 3 && fn()) retryT = setTimeout(again, 450); }, 450);
  }
  function doBuzz() {
    var m = me(), k;
    if (!S || !m || !canBuzz() || m[5] || (!S.a && m[6])) return;
    k = qKey();
    if (buzzKey === k) return;
    buzzKey = k;
    send({ t: 'b', k: S.n - 1, a: S.a || 0 });
    buzzV(30);
    render();
    retry(function () { if (S && canBuzz() && buzzKey === qKey()) { send({ t: 'b', k: S.n - 1, a: S.a || 0 }); return true; } return false; });
  }
  function doAns(i) {
    if (!S || S.ph !== 'ans' || S.who !== pid || S.pz || ansKey === qKey()) return;
    if ((S.x || []).indexOf(i) >= 0) return;
    ansKey = qKey(); ansPick = i;
    send({ t: 'a', k: S.n - 1, i: i });
    render();
    retry(function () { if (S && S.ph === 'ans' && S.who === pid && ansKey === qKey()) { send({ t: 'a', k: S.n - 1, i: i }); return true; } return false; });
  }
  function act(el) {
    var a, v;
    while (el && el !== app && !(el.getAttribute && el.getAttribute('data-act'))) el = el.parentNode;
    if (!el || el === app || el.disabled) return null;
    a = el.getAttribute('data-act'); v = el.getAttribute('data-v');
    return { a: a, v: v };
  }
  /* الكبسة تُحتسب لحظة لمس الزر لا عند رفع الإصبع. doBuzz لا تتكرر لنفس المحاولة، فالضغط المتكرر لا أثر له. */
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
    else if (x.a === 'reload') W.location.reload();
    else send({ t: 'c', cmd: x.a });
    wake();
  });
  app.addEventListener('submit', function (e) {
    var el = $('nm'), v;
    e.preventDefault();
    v = cleanName(el ? el.value : '');
    if (!v) { if (el) { el.className = 'err'; el.focus(); } return; }
    name = v; joined = true;
    save(SK + 'name', name); save(SK + 'room', room);
    send({ t: 'j', n: name });
    audioOn(); wake(); render();
  });

  /* ----- الاتصال ----- */
  function onState(txt) {
    var s, m, same, pred;
    try { s = JSON.parse(txt); } catch (e) { return; }
    if (!s || !s.ps) return;
    if (s.pv !== PROTO) { stale = s.pv > PROTO; if (stale) render(); return; }
    if (S && !(s.v > S.v) && now() - sAt < 5000) return;      /* نسخة مكررة أو أقدم وصلت عبر خادم آخر */
    /* تصحيح الانحراف: لا يُعاد ضبط الشريط إلا إذا اختلف الموعد الجديد عن المتوقع بأكثر من 300 مللي ثانية */
    same = S && S.g === s.g && S.n === s.n && S.a === s.a && S.ph === s.ph && S.pz === s.pz;
    pred = same ? left() : -1;
    S = s; sAt = now();
    if (!same || Math.abs(pred - (S.t || 0)) > 300) barBase++; else { S.t = pred; }
    if (S.ph !== 'ans') { ansKey = ''; ansPick = -1; }
    m = me();
    if (S.ph === 'ans' && S.who === pid && (lastPh !== 'ans' || lastWho !== pid)) buzzV([60, 40, 60]);
    lastPh = S.ph; lastWho = S.who;
    if (joined && !m && S.ps.length < S.mx) send({ t: 'j', n: name });
    clearTimeout(armT);
    if (S.ph === 'show' && !S.pre && !S.pz) armT = setTimeout(render, left() + 8);
    render();
  }
  net = new Net({ relays: RELAYS, subs: [topicS(room)], onmsg: onState,
    onstate: function (s) { up = s; if (s && joined) send({ t: 'j', n: name }); render(); } });
  setInterval(function () {
    if (joined && up && !D.hidden) send({ t: 'p' });
    render();
  }, 3000);
  D.addEventListener('visibilitychange', function () { if (!D.hidden) { net.kick(); wake(); barBase++; if (joined && up) send({ t: 'p' }); render(); } });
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
