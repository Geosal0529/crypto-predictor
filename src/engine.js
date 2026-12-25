/* ---------- محرك اللعبة: آلة حالات صرفة ----------
   لا DOM ولا شبكة ولا ساعة: كل حدث يحمل وقته (t بالميلي ثانية على ساعة المرجع).
   يعمل كما هو داخل صفحة التلفزيون (المرجع الحالي للوقت والأهلية والنقاط) أو على خادم لاحقاً.

   الحالات (G.ph):
     lobby  انتظار        level  استعداد لمرحلة      show   عرض السؤال قبل فتح الضغط
     open   ضغط مفتوح (G.att = 0) أو إعادة فتح بعد خطأ (G.att > 0)
     ans    حق الإجابة محجوز للاعب G.who (التقييم لحظي عند وصول الإجابة أو انتهاء مهلتها)
     reveal كشف الإجابة   board  انتقال بين المراحل   end    نهاية المباراة
   التوقف المؤقت (G.paused) يجمّد مهلة أي حالة داخل المباراة ويرفض الضغط والإجابة. */
var PROTO = 2;
var LVN = ['سهل', 'متوسط', 'صعب'];
var LVORD = ['الأولى', 'الثانية', 'الثالثة'];
var LENS = {
  s: { n: 'قصيرة', e: 4, m: 4, h: 4, hp: 2 },
  m: { n: 'عادية', e: 7, m: 7, h: 7, hp: 4 },
  l: { n: 'طويلة', e: 10, m: 10, h: 10, hp: 6 }
};
/* القواعد الافتراضية. كلها قابلة للتعديل عند إنشاء المحرك. */
var RULES = {
  maxPlayers: 20,
  pts: [100, 200, 300],     /* نقاط الإجابة الصحيحة حسب المستوى */
  wrong: 50,                /* خصم الإجابة الخاطئة أو انتهاء مهلة صاحب الحق */
  floor0: 1,                /* الرصيد لا ينزل تحت الصفر */
  streakN: 3, streakBonus: 200,   /* مكافأة كل ثلاث إجابات صحيحة متتالية (0 يعطلها) */
  penN: 3, penLen: 3,       /* عقوبة الضغط العشوائي: penN أخطاء متتالية في الكبسة الأولى = حرمان منها penLen أسئلة (penN = 0 يعطلها) */
  tries: 3,                 /* أقصى عدد محاولات على السؤال الواحد */
  beat: 1000,               /* عرض السؤال والاختيارات قبل فتح الضغط */
  open: [15000, 15000, 20000], ans: [6000, 6000, 8000], reopen: 10000, reveal: [4500, 4500, 6000],
  level: 4200, board: 7000,
  grace: 350,               /* سماح لتأخر الشبكة: تُقبل الإجابة حتى هذه المدة بعد انتهاء العداد المعروض */
  offline: 9000, lobbyDrop: 40000, leaderHold: 20000
};
function cleanName(n) {
  return String(n == null ? '' : n).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '').substr(0, 16).replace(/\s+$/, '');
}
function fnv(s, h) {
  var i;
  for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
  return h >>> 0;
}
function hid(s) { return fnv(String(s), 2166136261).toString(36); }
/* المعرف العلني للاعب يُشتق من مفتاحه السري؛ المفتاح نفسه لا يُبث إلى بقية الهواتف */
function pubId(key) { key = String(key); return fnv(key, 2166136261).toString(36) + fnv('#' + key, 40389).toString(36); }

function makeEngine(o) {
  var R = o.rules || RULES, G = o.state || null, fx = [], dirty = false, speed = o.speed || 1, NC = o.colors || 10;

  function fresh(room) {
    return { ver: PROTO, gid: 0, room: room, ph: 'lobby', players: [], len: 'm', qs: [], qi: -1, att: 0, who: null, first: 0, x: [], ev: [], end: '',
      until: 0, dur: 0, paused: 0, left: 0, openAt: 0, ld: null, v: 0, led: [] };
  }
  if (!G) G = fresh(o.room);
  function touch() { dirty = true; }
  function find(id) { var j; for (j = 0; j < G.players.length; j++) if (G.players[j].id === id) return G.players[j]; return null; }
  function isOn(p, t) { return t - p.seen < R.offline; }
  function curQ() { return G.qi >= 0 && G.qi < G.qs.length ? G.qs[G.qi] : null; }
  function inGame() { return G.ph !== 'lobby' && G.ph !== 'end'; }
  function inQ() { return G.ph === 'show' || G.ph === 'open' || G.ph === 'ans' || G.ph === 'reveal'; }
  function go(ph, ms, t) { G.ph = ph; G.dur = Math.max(1, Math.round(ms / speed)); G.until = t + G.dur; G.paused = 0; touch(); }

  /* دفتر العمليات: كل تغيير في الرصيد يمر من هنا مرة واحدة بمعرف فريد، فلا تُحتسب النقاط مرتين */
  function credit(p, d, why) {
    var key = G.gid + ':' + G.qi + ':' + G.att + ':' + why + ':' + p.id, j;
    for (j = 0; j < G.led.length; j++) if (G.led[j].k === key) return 0;
    if (d < 0 && R.floor0 && p.s + d < 0) d = -p.s;
    p.s += d;
    G.led.push({ k: key, id: p.id, d: d, why: why });
    return d;
  }

  /* ----- سير السؤال ----- */
  function startQ(n, t) {
    var q, j, p, any = false;
    G.qi = n; G.att = 0; G.who = null; G.first = 0; G.x = []; G.ev = []; G.end = '';
    for (j = 0; j < G.players.length; j++) { p = G.players[j]; p.lk = 0; p.bq = 0; if (isOn(p, t) && !p.pen) any = true; }
    /* العقوبة تبدأ من السؤال التالي لوقوعها وتُستهلك سؤالاً بسؤال.
       استثناء: إذا لم يبقَ لاعب متصل غير معاقب تُعلَّق العقوبة في هذا السؤال ولا تُستهلك، حتى لا تتوقف اللعبة. */
    if (any) for (j = 0; j < G.players.length; j++) { p = G.players[j]; if (p.pen > 0) { p.bq = 1; p.pen--; } }
    q = curQ();
    go('show', (q.pre || q.steps) ? q.readMs : R.beat, t);
  }
  function openQ(t) { var q = curQ(); go('open', q.openMs || R.open[q.lv], t); G.openAt = t; fx.push({ t: 'open' }); }
  function reveal(kind, t) { var q = curQ(); G.end = kind; G.who = null; go('reveal', q.revMs || R.reveal[q.lv], t); }
  function eligible(t) { var j; for (j = 0; j < G.players.length; j++) if (!G.players[j].lk && isOn(G.players[j], t)) return true; return false; }
  function judge(pick, t) {
    var q = curQ(), p = find(G.who), d = 0, b = 0, pen = 0;
    if (pick === q.ok) {
      if (p) {
        d = credit(p, q.pts || R.pts[q.lv], 'ok'); p.ok++; p.cs++;
        if (G.first) p.fs = 0;
        if (R.streakN && p.cs >= R.streakN) { p.cs = 0; b = credit(p, R.streakBonus, 'streak'); fx.push({ t: 'streak', id: p.id }); }
        G.ev.push({ id: p.id, d: d, b: b, i: pick });
      }
      fx.push({ t: 'ok' }); reveal('ok', t); return;
    }
    if (p) {
      d = credit(p, -R.wrong, 'bad'); p.bad++; p.cs = 0; p.lk = 1;
      if (G.first && R.penN) { p.fs++; if (p.fs >= R.penN) { p.fs = 0; p.pen = R.penLen; pen = 1; fx.push({ t: 'pen', id: p.id }); } }
      G.ev.push({ id: p.id, d: d, i: pick, pen: pen });
    }
    if (pick >= 0 && G.x.indexOf(pick) < 0) G.x.push(pick);
    G.att++; G.who = null; fx.push({ t: 'bad' });
    if (G.att >= R.tries || q.o.length - G.x.length < 2 || !eligible(t)) reveal('bad', t);
    else { go('open', R.reopen, t); G.openAt = t; fx.push({ t: 'reopen' }); }
  }
  function endGame() {
    if (o.release && G.qi < G.qs.length - 1) o.release(G.qs.slice(G.qi + 1));     /* ما لم يُعرض يعود إلى رصيد الأسئلة */
    G.ph = 'end'; G.dur = 0; G.paused = 0; G.who = null; fx.push({ t: 'win' }); touch();
  }
  function next(t) {
    if (G.qi >= G.qs.length - 1) { endGame(); return; }
    if (G.qs[G.qi + 1].lv !== curQ().lv) go('board', R.board, t); else startQ(G.qi + 1, t);
  }
  function timeout(t) {
    var ph = G.ph;
    if (ph === 'level') startQ(G.qi + 1, t);
    else if (ph === 'show') openQ(t);
    else if (ph === 'open') reveal(G.att ? 'bad' : 'time', t);
    else if (ph === 'ans') judge(-1, t);
    else if (ph === 'reveal') next(t);
    else if (ph === 'board') go('level', R.level, t);
  }
  /* مهلة واحدة على الأكثر في كل نداء: إذا تجمّد المرجع طويلاً لا تتتابع الأسئلة دفعة واحدة */
  function advance(t) { if (!G.paused && inGame() && G.dur > 0 && t >= G.until) timeout(t); }
  function newGame(t) {
    var j, p;
    G.gid++; G.qs = o.build(G.len); G.qi = -1; G.led = []; G.att = 0; G.who = null; G.x = []; G.ev = []; G.end = '';
    for (j = 0; j < G.players.length; j++) { p = G.players[j]; p.s = 0; p.lk = 0; p.bq = 0; p.pen = 0; p.fs = 0; p.cs = 0; p.ok = 0; p.bad = 0; p.bz = 0; p.rt = 0; }
    fx.push({ t: 'start' });
    go('level', R.level, t);
  }

  /* ----- الأحداث الواردة ----- */
  function taken(name, id) { var j; for (j = 0; j < G.players.length; j++) if (G.players[j].id !== id && G.players[j].n === name) return true; return false; }
  function freeColor() {
    var use = [], j, c, best = 0;
    for (c = 0; c < NC; c++) use.push(0);
    for (j = 0; j < G.players.length; j++) use[G.players[j].c % NC]++;
    for (c = 1; c < NC; c++) if (use[c] < use[best]) best = c;
    return best + (use[best] ? NC : 0);        /* بعد استنفاد الألوان يتكرر اللون بشكل ثانٍ للرمز (c >= NC) */
  }
  function join(t, id, name) {
    var p = find(id), base, k = 1;
    name = cleanName(name);
    if (!name) return 'noname';
    base = name;
    while (taken(name, id)) { k++; name = base.substr(0, 14) + ' ' + k; }
    if (p) { p.seen = t; if (p.n !== name) { p.n = name; touch(); } return 'ok'; }
    if (G.players.length >= R.maxPlayers) return 'full';
    G.players.push({ id: id, n: name, s: 0, c: freeColor(), seen: t, lk: 0, bq: 0, pen: 0, fs: 0, cs: 0, ok: 0, bad: 0, bz: 0, rt: 0 });
    fx.push({ t: 'join' }); touch();
    return 'ok';
  }
  function seen(t, id) { var p = find(id); if (p) p.seen = t; return p; }
  function leave(t, id) {
    var p = find(id), j;
    if (!p) return;
    if (G.ph === 'lobby') { j = G.players.indexOf(p); G.players.splice(j, 1); } else p.seen = 0;
    touch();
  }
  function buzz(t, id, k, a) {
    var p = seen(t, id), q;
    if (!p) return 'noplayer';
    advance(t);
    if (G.paused) return 'paused';
    if (G.ph !== 'open' || k !== G.qi || a !== G.att) return 'late';      /* ضغطة لسؤال أو محاولة سابقة */
    if (p.lk) return 'used';
    if (!G.att && p.bq) return 'banned';
    q = curQ();
    G.who = id; G.first = G.att ? 0 : 1; p.bz++; p.rt += Math.max(0, t - G.openAt);
    go('ans', (q.ansMs || R.ans[q.lv]) + R.grace * speed, t);
    fx.push({ t: 'buzz', id: id });
    return 'ok';
  }
  function answer(t, id, k, i) {
    var p = seen(t, id), q;
    if (!p) return 'noplayer';
    advance(t);
    if (G.paused) return 'paused';
    if (G.ph !== 'ans' || id !== G.who || k !== G.qi) return 'late';
    q = curQ(); i = parseInt(i, 10);
    if (!(i >= 0 && i < q.o.length) || G.x.indexOf(i) >= 0) return 'bad';
    judge(i, t);
    return 'ok';
  }
  function control(t, cmd, arg) {
    var ph;
    advance(t);
    ph = G.ph;
    if (cmd === 'len') { if (ph === 'lobby' && LENS[arg]) { G.len = arg; touch(); } }
    else if (cmd === 'start') { if ((ph === 'lobby' || ph === 'end') && G.players.length) newGame(t); }
    else if (cmd === 'lobby') { if (ph === 'end') { G.ph = 'lobby'; touch(); } }
    else if (cmd === 'pause') { if (inGame() && !G.paused) { G.paused = 1; G.left = Math.max(0, G.until - t); touch(); } }
    else if (cmd === 'resume') { if (G.paused) { G.paused = 0; G.until = t + G.left; touch(); } }
    else if (cmd === 'skip') { if (inGame()) { G.paused = 0; if (ph === 'show' || ph === 'open' || ph === 'ans') reveal('skip', t); else timeout(t); } }
    else if (cmd === 'end') { if (inGame()) endGame(); }
  }
  function pickLeader(t) {
    var cur = G.ld ? find(G.ld) : null, j;
    if (cur && t - cur.seen < R.leaderHold) return cur.id;
    for (j = 0; j < G.players.length; j++) if (isOn(G.players[j], t)) return G.players[j].id;
    return cur ? cur.id : (G.players.length ? G.players[0].id : null);
  }
  function tick(t) {
    var j, p, on, ld;
    for (j = G.players.length - 1; j >= 0; j--) {
      p = G.players[j]; on = isOn(p, t) ? 1 : 0;
      if (on !== p._on) { p._on = on; touch(); }
      if (G.ph === 'lobby' && t - p.seen > R.lobbyDrop) { G.players.splice(j, 1); touch(); }
    }
    ld = pickLeader(t);
    if (ld !== G.ld) { G.ld = ld; touch(); }
    advance(t);
  }
  /* بعد إعادة تحميل صفحة المرجع: تُستكمل الحالة كما حُفظت بمهلة جديدة لا تتجاوز ما كان باقياً */
  function restore(t, savedAt) {
    var j, left;
    for (j = 0; j < G.players.length; j++) G.players[j].seen = t - 4000;
    if (G.ph !== 'lobby' && G.ph !== 'end' && (t - savedAt > 20 * 60 * 1000 || !curQ() && G.ph !== 'level')) {
      G.ph = 'lobby'; G.qs = []; G.qi = -1; G.players = []; G.paused = 0; return;
    }
    if (inGame()) {
      left = G.paused ? G.left : G.until - savedAt;
      G.paused = 0;
      G.until = t + Math.max(1500, Math.min(G.dur, left));
    }
  }
  /* العداد كما يُعرض (بلا مدة السماح) */
  function timer(t) {
    var g = G.ph === 'ans' ? Math.round(R.grace) : 0;
    return { left: Math.max(0, (G.paused ? G.left : G.until - t) - g), total: Math.max(1, G.dur - g) };
  }
  /* الحالة العلنية المرسلة إلى الهواتف: لا مفاتيح سرية، ولا إجابة صحيحة قبل الكشف */
  function view(t) {
    var q = curQ(), ph = G.ph, ps = [], S, j, p, tm;
    for (j = 0; j < G.players.length; j++) {
      p = G.players[j];
      ps.push([p.id, p.n, p.s, p.c, isOn(p, t) ? 1 : 0, p.lk ? 1 : 0, p.bq ? 1 : 0, p.pen || 0, p.fs || 0]);
    }
    G.v = Math.max((G.v || 0) + 1, t);
    S = { pv: PROTO, v: G.v, g: G.gid, ph: ph, len: G.len, ld: G.ld, ps: ps, N: G.qs.length, n: G.qi + 1, pz: G.paused ? 1 : 0, mx: R.maxPlayers,
      r: [R.wrong, R.penN, R.penLen] };
    if (inGame()) { tm = timer(t); S.t = tm.left; S.T = tm.total; }
    if (ph === 'level') { S.lv = G.qs[G.qi + 1].lv; S.pts = R.pts[S.lv]; }
    else if (ph === 'board' && q) S.lv = q.lv;
    else if (q && inQ()) {
      S.lv = q.lv; S.c = q.c; S.a = G.att; S.who = G.who; S.x = G.x; S.pts = q.pts || R.pts[q.lv];
      if (ph === 'show' && (q.pre || q.steps)) { S.q = q.pre; S.pre = 1; }
      else { S.q = q.q; S.o = q.o; }
      if (ph === 'reveal') { S.ok = q.ok; S.ev = G.ev; S.end = G.end; }
    }
    return S;
  }
  return {
    state: function () { return G; }, rules: R,
    join: join, leave: leave, seen: seen, buzz: buzz, answer: answer, control: control, tick: tick, restore: restore,
    view: view, timer: timer, find: find, isOn: isOn, curQ: curQ, inGame: inGame, inQ: inQ,
    fx: function () { var a = fx; fx = []; return a; },
    dirty: function () { var d = dirty; dirty = false; return d; },
    reset: function (room) { G = fresh(room); touch(); return G; }
  };
}
