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
var LVN = ['تركيز', 'تحدّي', 'نار'];      /* أسماء المراحل. المرحلة موضع وقيمة (100 ثم 200 ثم 300)، لا درجة صعوبة: السهل والصعب مخلوطان على المباراة كلها (طلب المالك) */
var LVORD = ['الأولى', 'الثانية', 'الثالثة'];
/* أطوال المباراة: e و m و h عدد أسئلة كل مرحلة (المجموع 30 و50 و70)، وهي أيضاً عدد الأسئلة من كل درجة صعوبة: e من أخف درجة
   (كلها ذكاء وملاحظة مولَّدة)، m وسطى و h صعبة؛ mp و hp عدد أسئلة الذكاء بين الوسطى والصعبة (ومنها السؤال الذهبي)، والباقي من
   رصيد المعلومات. بنك الأسئلة يخلط الدرجات على المراحل الثلاث (bankq.js: deal). */
var LENS = {
  s: { n: 'قصيرة', e: 9, m: 10, h: 11, mp: 5, hp: 7 },
  m: { n: 'عادية', e: 14, m: 18, h: 18, mp: 9, hp: 11 },
  l: { n: 'طويلة', e: 20, m: 25, h: 25, mp: 13, hp: 15 }
};
/* للاختبار المحلي فقط: أطوال أخرى عبر الرابط، مثل lens=s:4.4.4.2 (والخامس اختياري: عدد أسئلة الذكاء في المرحلة الثانية) */
if (typeof DEV !== 'undefined' && DEV && typeof qp === 'function' && qp('lens')) qp('lens').split(',').forEach(function (x) {
  var a = x.split(':'), v = (a[1] || '').split('.');
  if (LENS[a[0]] && (v.length === 4 || v.length === 5)) { LENS[a[0]].e = +v[0]; LENS[a[0]].m = +v[1]; LENS[a[0]].h = +v[2]; LENS[a[0]].hp = +v[3]; LENS[a[0]].mp = v.length === 5 ? +v[4] : Math.ceil(+v[1] / 2); }
});
/* القواعد الافتراضية. كلها قابلة للتعديل عند إنشاء المحرك. */
var RULES = {
  maxPlayers: 20,
  head: 1,             /* مهلة الصغار في مباريات الأولاد: زر الكبار يُفتح بعد ثوانٍ من فتح السؤال */
  xqMax: 40,           /* أقصى عدد من الأسئلة التي يُطلب شرحها في مباراة واحدة («اشرح لاحقاً») */
  pts: [100, 200, 300],     /* نقاط الإجابة الصحيحة حسب المستوى */
  wrongLv: 1,               /* الإجابة الخاطئة أو انتهاء مهلة صاحب الحق يخصم قيمة السؤال في مرحلته: 100 ثم 200 ثم 300 (طلب المالك) */
  wrong: 50,                /* الخصم الثابت إذا عُطّل wrongLv */
  swap: 1,                  /* سؤال لم يكبس عليه أحد لا يُحتسب: يحل مكانه سؤال آخر بالرقم نفسه (طلب المالك). 0 يعطله */
  swapIdle: 5,              /* بعد هذا العدد من الأسئلة المتتالية بلا أي كبسة تتوقف اللعبة مؤقتاً حتى يتابعها القائد، فلا يُستهلك الرصيد والغرفة خالية */
  floor0: 0,                /* 0: الإجابة الخاطئة تخصم دائماً، فينزل الرصيد تحت الصفر ويواصل النزول (طلب المالك: من رصيده صفر كان يكبس بلا حساب، إذ لا شيء يخسره). 1 يعيد الحد عند الصفر */
  streakN: 3, streakBonus: 200,   /* مكافأة كل ثلاث إجابات صحيحة متتالية (0 يعطلها) */
  penN: 3, penLen: 3,       /* عقوبة الضغط العشوائي: penN أخطاء متتالية في الكبسة الأولى = حرمان منها penLen أسئلة (penN = 0 يعطلها) */
  tries: 3,                 /* أقصى عدد محاولات على السؤال الواحد */
  beat: 1000,               /* عرض السؤال والاختيارات قبل فتح الضغط */
  /* الوقت يختاره القائد قبل المباراة (طلب المالك): qt ثواني السؤال المفتوح للكبس، و at ثواني الجواب بعد الكبس. صفر = مُدد كل سؤال كما في السابق */
  qt: 30, qtMin: 15, qtMax: 50, qtStep: 5,
  at: 5, atMin: 3, atMax: 15,
  goldX: 1.5, goldMin: 45000,   /* السؤال الذهبي: وقته مرة ونصف وقت السؤال، ولا يقل عن 45 ثانية */
  goldIntro: 4500,              /* بطاقة تعلن السؤال الذهبي قبل ظهوره (0 يعطلها) */
  open: [15000, 15000, 20000], ans: [6000, 6000, 8000], reopen: 10000, reveal: [4500, 4500, 6000],
  level: 4200, board: 7000,
  grace: 350,               /* سماح لتأخر الشبكة: تُقبل الإجابة حتى هذه المدة بعد انتهاء العداد المعروض */
  offline: 9000, lobbyDrop: 40000, leaderHold: 20000,
  gold: 1000, goldN: 1,     /* سؤال ذهبي في المرحلة الثالثة: يحدده بنك الأسئلة (لغز ذكاء صعب)، وإلا اختير عشوائياً (goldN = 0 يعطله) */
  x2N: 1,                   /* سؤال بنقاط مضاعفة في المرحلة المتوسطة (0 يعطله) */
  pu: 1,                    /* القدرات مفعلة افتراضياً، ويستطيع القائد تعطيلها قبل البدء */
  pus: ['x2', 'fz', 'im'],  /* قدرات المباراة (طلب المالك): المضاعفة والتجميد والحصانة. «فرصة ثانية» (sc) و«سرقة» (st) باقيتان في المحرك وتعودان بإضافتهما هنا */
  puUses: 1,                /* استخدام واحد لكل قدرة */
  puPickAbove: 10, puPickN: 3, puDefault: ['x2', 'sc', 'im'],   /* إن زادت قدرات المباراة عن puPickN وزاد اللاعبون عن 10: ثلاث يختارها اللاعب، وإن لم يختر فهذه. مع ثلاث قدرات لا اختيار: الكل للكل */
  steal: 50,                /* أقصى ما تنقله السرقة */
  fzFrac: 0.25              /* حد التجميد: ربع اللاعبين المتصلين، وواحد على الأقل عند 3 لاعبين فأكثر، ولا تجميد عند لاعبَين */
};
/* القدرات: x2 مضاعفة النقاط · fz تجميد منافس · sc فرصة ثانية · im حصانة · st سرقة نقاط.
   PUK ترتيبها في الرسائل والحالة المحفوظة (لا يتغير)؛ ما يُمنح منها في المباراة هو ما في RULES.pus */
var PUK = ['x2', 'fz', 'sc', 'im', 'st'];
/* «من يلعب؟» (طلب المالك 2026-12-29): اختيارات سهلة قبل المباراة، ولكل منها مدى عمر يُعدَّل. a: المدى المبدئي، lo و hi: حدّاه.
   في اختيارات الأولاد المدى هو أعمار الأولاد، والأسئلة تُختار لها (bankq.js)، ومن اختار في هاتفه «من الصغار» يُفتح زره قبل الكبار بثوانٍ. */
var MODES = { grp: { n: 'مجموعة', a: [20, 50], lo: 13, hi: 99 }, dad: { n: 'ولد مع أبيه', a: [8, 10], lo: 5, hi: 17 }, mom: { n: 'ولد مع أمه', a: [8, 10], lo: 5, hi: 17 },
  par: { n: 'ولد مع أهله', a: [8, 10], lo: 5, hi: 17 }, rel: { n: 'ولد مع أقاربه', a: [8, 12], lo: 5, hi: 17 }, sib: { n: 'ولد مع إخوته', a: [6, 12], lo: 5, hi: 17 } };
var MODEK = ['grp', 'dad', 'mom', 'par', 'rel', 'sib'];
/* اختيار من لم يختر: من puDefault ما هو بين قدرات المباراة (m قناعها بترتيب PUK)، ثم يُكمَّل من بقيتها بالترتيب حتى puPickN. الهاتف يحسبه بالدالة نفسها ليعرضه */
function defSel(m, R) {
  var a = [], j, d = R.puDefault;
  for (j = 0; j < d.length && a.length < R.puPickN; j++) if ((m >> PUK.indexOf(d[j])) & 1) a.push(d[j]);
  for (j = 0; j < PUK.length && a.length < R.puPickN; j++) if (((m >> j) & 1) && a.indexOf(PUK[j]) < 0) a.push(PUK[j]);
  return a;
}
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
  var R = o.rules || RULES, G = o.state || null, fx = [], dirty = false, speed = o.speed || 1, NC = o.colors || 10, rndf = o.rnd || Math.random;
  /* OFF: قدرات المباراة بترتيب PUK، و OFFM قناعها. الاختيار قبل المباراة لا معنى له إلا إن زادت عن puPickN */
  var OFF = (function () { var a = [], j; for (j = 0; j < PUK.length; j++) if (!R.pus || R.pus.indexOf(PUK[j]) >= 0) a.push(PUK[j]); return a; })();
  var OFFM = (function () { var m = 0, j; for (j = 0; j < PUK.length; j++) if (OFF.indexOf(PUK[j]) >= 0) m |= 1 << j; return m; })(), PICKS = OFF.length > R.puPickN;
  var DEF = defSel(OFFM, R);      /* ما يناله من لم يختر */

  function fresh(room) {
    return { ver: PROTO, gid: 0, room: room, ph: 'lobby', players: [], len: 'm', qs: [], qi: -1, att: 0, who: null, first: 0, x: [], ev: [], end: '',
      until: 0, dur: 0, paused: 0, left: 0, openAt: 0, ld: null, v: 0, led: [],
      puOn: R.pu ? 1 : 0, puMode: 'all', fzq: [], pe: [], pseq: 0, pur: {}, sn: 0, dbl: 0, mu: 1, u: 0, rp: 0, sw: 0, idle: 0, nx: null,
      qt: R.qt || 0, ta: R.at || 0, nt: 0, pa: 0, mix: 'mix', gi: 0, xq: [], rv: -1, md: 'grp', a0: MODES.grp.a[0], a1: MODES.grp.a[1], hsOn: 1, my: 1 };      /* qt وقت السؤال، ta وقت الجواب بعد الكبس (الحقل at محجوز لوقت الحفظ في صفحة العرض) */
  }
  if (!G) G = fresh(o.room);
  (function fill() {          /* حالة محفوظة من نسخة أقدم: تُكمَّل الحقول الناقصة */
    var j;
    if (G.puOn === undefined) G.puOn = R.pu ? 1 : 0;
    if (G.mu === undefined) G.mu = 1;
    if (G.qt === undefined) G.qt = R.qt || 0; if (G.ta === undefined) G.ta = R.at || 0; if (!G.mix) G.mix = 'mix'; if (!G.gi) G.gi = 0;
    if (!G.nt) G.nt = 0; if (!G.pa) G.pa = 0;      /* nt: السؤال بلا وقت (طلب المالك 2027-01-01)، pa: لحظة بدء التوقف المؤقت */
    if (!G.u) G.u = 0; if (!G.rp) G.rp = 0; if (!G.sw) G.sw = 0; if (!G.idle) G.idle = 0; if (G.nx === undefined) G.nx = null; if (!G.old) G.old = [];
    if (!G.puMode) G.puMode = 'all';
    if (!G.xq) G.xq = []; if (G.rv === undefined || G.rv >= G.xq.length) G.rv = -1;
    if (!MODES[G.md]) { G.md = 'grp'; G.a0 = MODES.grp.a[0]; G.a1 = MODES.grp.a[1]; } if (G.hsOn === undefined) G.hsOn = 1; if (G.my === undefined) G.my = 1;      /* md: من يلعب، a0 و a1: مدى العمر، hsOn: مهلة الصغار */      /* xq: الأسئلة المطلوب شرحها بعد المباراة، rv: المعروض منها الآن على الشاشة (‎-1: لا شيء) */
    if (!G.fzq) G.fzq = []; if (!G.pe) G.pe = []; if (!G.pur) G.pur = {}; if (!G.pseq) G.pseq = 0; if (!G.sn) G.sn = 0;
    for (j = 0; j < G.players.length; j++) if (!G.players[j].pu) G.players[j].pu = { x2: 0, fz: 0, sc: 0, im: 0, st: 0 };
  })();
  /* نقاط السؤال قبل قدرة المضاعفة: الذهبي قيمة ثابتة، والسؤال المضاعف ضعف قيمة مرحلته */
  function ptsOf(q) { return q.gold ? R.gold : (q.pts || R.pts[q.lv]) * (q.x2 ? 2 : 1); }
  /* الخسارة بقيمة المرحلة نفسها: لا تتضاعف في السؤال الذهبي ولا المضاعف ولا مع قدرة المضاعفة */
  function lossOf(q) { return R.wrongLv ? (q.pts || R.pts[q.lv]) : R.wrong; }
  /* مدة فتح السؤال للكبس ومدة الجواب بعد الكبس: ما اختاره القائد، وإلا مدة السؤال نفسه. الذهبي أطول. */
  function openMs(q) { var ms = G.qt ? G.qt * 1000 : (q.openMs || R.open[q.lv]); return q.gold ? Math.max(R.goldMin || 0, Math.round(ms * (R.goldX || 1))) : ms; }
  function ansMs(q) { return G.ta ? G.ta * 1000 : (q.ansMs || R.ans[q.lv]); }
  function note(e) { G.pseq++; e.n = G.pseq; G.pe.push(e); if (G.pe.length > 10) G.pe.shift(); touch(); }
  function pending(p) { var j; for (j = 0; j < G.fzq.length; j++) if (G.fzq[j].t === p.id) return true; return false; }
  function touch() { dirty = true; }
  function find(id) { var j; for (j = 0; j < G.players.length; j++) if (G.players[j].id === id) return G.players[j]; return null; }
  function isOn(p, t) { return t - p.seen < R.offline; }
  function curQ() { return G.qi >= 0 && G.qi < G.qs.length ? G.qs[G.qi] : null; }
  function inGame() { return G.ph !== 'lobby' && G.ph !== 'end'; }
  function inQ() { return G.ph === 'show' || G.ph === 'open' || G.ph === 'ans' || G.ph === 'reveal'; }
  function go(ph, ms, t) { G.ph = ph; G.dur = Math.max(1, Math.round(ms / speed)); G.until = t + G.dur; G.paused = 0; G.pa = 0; touch(); }
  /* حالة بلا موعد: تبقى حتى يغيّرها حدث (كبسة، تخطٍّ). dur = 0 فلا يعمل عليها advance، والشاشات لا ترسم لها عدّاداً */
  function hold(ph, t) { G.ph = ph; G.dur = 0; G.until = 0; G.paused = 0; G.pa = 0; touch(); }
  /* سؤال مفتوح بلا وقت (nt): يبقى حتى يكبس أحد، أو يقول كل من يستطيع الجواب «لا أعرف»، أو يتخطاه القائد أو الشاشة */
  function free() { return G.ph === 'open' && G.dur === 0; }
  /* ما مضى على فتح السؤال فعلاً، بلا التوقف المؤقت: من العدّاد إن كان للسؤال وقت، ومن لحظة الفتح إن لم يكن */
  function elapsed(t) { return G.dur > 0 ? G.dur - Math.max(0, (G.paused ? G.left : G.until - t)) : Math.max(0, (G.paused && G.pa ? G.pa : t) - G.openAt); }

  /* دفتر العمليات: كل تغيير في الرصيد يمر من هنا مرة واحدة بمعرف فريد، فلا تُحتسب النقاط مرتين */
  function credit(p, d, why) {
    var key = G.gid + ':' + G.qi + (G.rp ? '.' + G.rp : '') + ':' + G.att + ':' + why + ':' + p.id, j;
    for (j = 0; j < G.led.length; j++) if (G.led[j].k === key) return 0;
    if (d < 0 && R.floor0 && p.s + d < 0) d = -p.s;
    p.s += d;
    G.led.push({ k: key, id: p.id, d: d, why: why });
    return d;
  }

  /* ----- سير السؤال ----- */
  function startQ(n, t) {
    var q, j, p, any = false, pend = G.fzq, k, f, tg, by, elig;
    if (n !== G.qi) G.rp = 0;                  /* رقم جديد: عدّاد البدائل يبدأ من الصفر */
    G.u++;                                     /* u: رقم تسلسلي لكل سؤال يُعرض، والبديل سؤال آخر وإن حمل الرقم نفسه */
    G.qi = n; G.att = 0; G.who = null; G.first = 0; G.x = []; G.ev = []; G.end = ''; G.dbl = 0; G.fzq = []; G.nx = null;
    for (j = 0; j < G.players.length; j++) {
      p = G.players[j];
      if (p.scq === 1) p.pu.sc++;               /* فرصة ثانية فُعّلت ولم تُتح لصاحبها محاولتها قبل نهاية السؤال: تُعاد إليه */
      p.lk = 0; p.bq = 0; p.fz = 0; p.dbl = 0; p.scq = 0; p.scArm = 0; p.ps = 0;
    }
    /* التجميد المقبول يُعاد تقييمه عند التطبيق (انقطاع، عقوبات): يجب أن يبقى لاعبان متصلان غير مجمَّدين وغير معاقَبين،
       وإلا رُفع الأثر وأعيدت القدرة إلى صاحبها. */
    for (k = 0; k < pend.length; k++) {
      f = pend[k]; tg = find(f.t); by = find(f.by); elig = 0;
      for (j = 0; j < G.players.length; j++) { p = G.players[j]; if (p !== tg && isOn(p, t) && !p.fz && !(p.pen > 0)) elig++; }
      if (tg && elig >= 2) tg.fz = 1;
      else { if (by) by.pu.fz++; note({ ok: 0, why: 'lifted', k: 'fz', id: f.by, tg: f.t }); fx.push({ t: 'pu', k: 'lift', tg: f.t }); }
    }
    for (j = 0; j < G.players.length; j++) { p = G.players[j]; if (isOn(p, t) && !p.pen && !p.fz) any = true; }
    /* العقوبة تبدأ من السؤال التالي لوقوعها وتُستهلك سؤالاً بسؤال.
       استثناء: إذا لم يبقَ لاعب متصل غير معاقب تُعلَّق العقوبة في هذا السؤال ولا تُستهلك، حتى لا تتوقف اللعبة. */
    if (any) for (j = 0; j < G.players.length; j++) { p = G.players[j]; if (p.pen > 0) { p.bq = 1; p.pen--; } }
    q = curQ();
    go('show', (q.pre || q.steps) ? q.readMs : R.beat, t);
  }
  function openQ(t) { var q = curQ(); if (G.nt) hold('open', t); else go('open', openMs(q), t); G.openAt = t; fx.push({ t: 'open' }); }
  function reveal(kind, t) {
    var q = curQ();
    G.end = kind; G.who = null; G.nx = null;
    /* سؤال لم يكبس عليه أحد: يُطلب بديله الآن لتعلنه الشاشات مع الجواب، ويحل مكانه عند نهاية الكشف */
    if (kind === 'time' || kind === 'pass') {      /* pass: سؤال بلا وقت قال كل اللاعبين إنهم لا يعرفونه، ولم يكبس أحد: بديل بالرقم نفسه، والغرفة حاضرة فلا يُعدّ خمولاً */
      if (kind === 'time') G.idle++; else G.idle = 0;
      if (R.swap && o.extra) G.nx = o.extra(q, G.qs.concat(G.old)) || null; if (G.nx) fx.push({ t: 'noans' });
    }
    go('reveal', q.revMs || R.reveal[q.lv], t);
  }
  /* البديل يأخذ رقم السؤال ومفاجأته (ذهبي أو مضاعف)، وهو سؤال جديد في كل ما عدا ذلك: الحرمان والتجميد يُحتسبان سؤالاً بسؤال */
  function swapQ(t) {
    var q = curQ(), nq = G.nx;
    if (!nq) return false;
    if (q.gold) nq.gold = 1; if (q.x2) nq.x2 = 1;
    G.old.push(q.pk ? { pk: q.pk } : { id: q.id });      /* ما استُبدل يبقى محسوباً من أشكال المباراة: بديل لاحق لا يعيد شكله ولا نمطه */
    G.qs[G.qi] = nq; G.rp++; G.sw++;
    startQ(G.qi, t);
    fx.push({ t: 'swap' });
    return true;
  }
  function eligible(t) { var j, p; for (j = 0; j < G.players.length; j++) { p = G.players[j]; if (!p.lk && !p.fz && isOn(p, t)) return true; } return false; }
  function judge(pick, t) {
    var q = curQ(), p = find(G.who), d = 0, b = 0, pen = 0, imm = 0, sc = 0, more;
    /* ترتيب الأحداث: تقييم الإجابة، ثم نقاط السؤال والمضاعفة (سقفها ×2 إجمالاً)، ثم المكافآت والعقوبات. السرقة طلب مستقل لاحق. */
    if (pick === q.ok) {
      if (p) {
        d = credit(p, ptsOf(q) * (G.dbl && !q.x2 ? 2 : 1), 'ok'); p.ok++; p.cs++; p.scArm = 0;
        if (G.first) p.fs = 0;
        if (R.streakN && p.cs >= R.streakN) { p.cs = 0; b = credit(p, R.streakBonus, 'streak'); fx.push({ t: 'streak', id: p.id }); }
        G.ev.push({ id: p.id, d: d, b: b, i: pick, x2: G.dbl ? 1 : 0 });
      }
      fx.push({ t: 'ok' }); reveal('ok', t); return;
    }
    if (p) {
      d = credit(p, -lossOf(q), 'bad'); p.bad++; p.cs = 0;
      /* فرصة ثانية جُهّزت قبل تحرير حق الإجابة: تُبقي اللاعب مؤهلاً إذا كان السؤال سيُعاد فتحه */
      more = G.att + 1 < R.tries && q.o.length - G.x.length - (pick >= 0 && G.x.indexOf(pick) < 0 ? 1 : 0) >= 2;
      if (p.scArm && more && p.pu.sc > 0) { p.pu.sc--; p.scq = 1; sc = 1; fx.push({ t: 'pu', k: 'sc', id: p.id }); } else p.lk = 1;
      p.scArm = 0;
      if (G.first && R.penN) {
        p.fs++;
        if (p.fs >= R.penN) {
          p.fs = 0;
          if (p.imOn) { p.imOn = 0; imm = 1; fx.push({ t: 'pu', k: 'immpen', id: p.id }); }     /* الحصانة تصد العقوبة الجديدة وتُستهلك */
          else { p.pen = R.penLen; pen = 1; fx.push({ t: 'pen', id: p.id }); }
        }
      }
      G.ev.push({ id: p.id, d: d, i: pick, pen: pen, imm: imm, sc: sc });
    }
    if (pick >= 0 && G.x.indexOf(pick) < 0) G.x.push(pick);
    G.att++; G.who = null; fx.push({ t: 'bad' });
    if (G.att >= R.tries || q.o.length - G.x.length < 2 || !eligible(t)) reveal('bad', t);
    else {
      if (G.nt) hold('open', t); else go('open', G.qt ? Math.max(R.reopen, Math.round(openMs(q) / 2)) : R.reopen, t);
      G.openAt = t; fx.push({ t: 'reopen' });
      allPassed(t);      /* بلا وقت: من بقي كلهم قالوا «لا أعرف» قبل الخطأ، فلا معنى للانتظار */
    }      /* بعد الخطأ: نصف وقت السؤال للبقية، وعشر ثوانٍ على الأقل */
  }
  function endGame() {
    if (o.release && (G.nx || G.qi < G.qs.length - 1)) o.release(G.qs.slice(G.qi + 1).concat(G.nx ? [G.nx] : []));     /* ما لم يُعرض يعود إلى رصيد الأسئلة، ومعه بديل طُلب ولم يُعرض */
    G.nx = null;
    G.ph = 'end'; G.dur = 0; G.paused = 0; G.pa = 0; G.who = null; fx.push({ t: 'win' }); touch();
  }
  function next(t) {
    if (G.qi >= G.qs.length - 1) { endGame(); return; }
    if (G.qs[G.qi + 1].lv !== curQ().lv) go('board', R.board, t); else if (!goldCard(t)) startQ(G.qi + 1, t);
  }
  /* السؤال القادم ذهبي: بطاقة إعلان تسبقه (حالة level مع gi = 1، فالهاتف الذي لم تُحدَّث صفحته يراها بطاقة مرحلة) */
  function goldCard(t) {
    if (!R.goldIntro || G.gi || !G.qs[G.qi + 1].gold) return false;
    G.gi = 1; go('level', R.goldIntro, t); fx.push({ t: 'gold' });
    return true;
  }
  function timeout(t) {
    var ph = G.ph;
    if (ph === 'level') { if (!goldCard(t)) { G.gi = 0; startQ(G.qi + 1, t); } }
    else if (ph === 'show') openQ(t);
    else if (ph === 'open') reveal(G.att ? 'bad' : 'time', t);
    else if (ph === 'ans') judge(-1, t);
    else if (ph === 'reveal') {
      if (!swapQ(t)) next(t);
      /* أسئلة متتالية بلا أي كبسة: لا أحد يلعب الآن، فتتوقف اللعبة حتى يتابعها القائد (paused = 2) */
      if (R.swap && o.extra && R.swapIdle && G.idle >= R.swapIdle && inGame() && !G.paused) { G.idle = 0; G.paused = 2; G.left = Math.max(0, G.until - t); G.pa = t; touch(); }
    }
    else if (ph === 'board') go('level', R.level, t);
  }
  /* مهلة واحدة على الأكثر في كل نداء: إذا تجمّد المرجع طويلاً لا تتتابع الأسئلة دفعة واحدة */
  function advance(t) { if (!G.paused && inGame() && G.dur > 0 && t >= G.until) timeout(t); }
  function okSel(a) {
    var j, s = {};
    if (!a || a.length !== R.puPickN) return false;
    for (j = 0; j < a.length; j++) { if (OFF.indexOf(a[j]) < 0 || s[a[j]]) return false; s[a[j]] = 1; }
    return true;
  }
  /* كل لاعب ينال قدرات المباراة كلها. إن زادت عن puPickN واللاعبون أكثر من 10: ثلاث يختارها اللاعب قبل المباراة. */
  function loadout(p) {
    var j, sel = G.puMode === 'pick' ? (okSel(p.sel) ? p.sel : DEF) : OFF;
    p.pu = {}; p.pk = 0;                             /* pk: القدرات الممنوحة في هذه المباراة (قناع بترتيب PUK) */
    for (j = 0; j < PUK.length; j++) {
      p.pu[PUK[j]] = G.puOn && sel.indexOf(PUK[j]) >= 0 ? R.puUses : 0;
      if (p.pu[PUK[j]] > 0) p.pk |= 1 << j;
    }
  }
  /* ما يراه الهاتف من قدرة: الباقي منها، أو ‎-1 إن لم تُمنح للاعب في هذه المباراة (طور اختيار ثلاث) */
  function usesOf(p, j) { return (p.pk === undefined || ((p.pk >> j) & 1)) ? p.pu[PUK[j]] : -1; }
  function surprise(n, lv, key) {
    var c, j;
    while (n-- > 0) {
      c = [];
      for (j = 0; j < G.qs.length; j++) if (G.qs[j].lv === lv && !G.qs[j].gold && !G.qs[j].x2) c.push(j);
      if (!c.length) return;
      G.qs[c[Math.floor(rndf() * c.length)]][key] = 1;
    }
  }
  function newGame(t) {
    var j, p;
    G.gid++; G.qs = o.build(G.len, { mix: G.mix, md: G.md, a0: G.a0, a1: G.a1, my: G.my });      /* my: أسئلة الأهل تدخل المباراة */ G.qi = -1; G.gi = 0; G.led = []; G.att = 0; G.who = null; G.x = []; G.ev = []; G.end = '';
    G.fzq = []; G.pe = []; G.pur = {}; G.sn = 0; G.dbl = 0; G.u = 0; G.rp = 0; G.sw = 0; G.idle = 0; G.nx = null; G.old = []; G.xq = []; G.rv = -1;
    G.puMode = PICKS && G.players.length > R.puPickAbove ? 'pick' : 'all';
    for (j = 0; j < G.players.length; j++) {
      p = G.players[j]; p.s = 0; p.lk = 0; p.bq = 0; p.pen = 0; p.fs = 0; p.cs = 0; p.ok = 0; p.bad = 0; p.bz = 0; p.rt = 0;
      p.fz = 0; p.dbl = 0; p.scq = 0; p.scArm = 0; p.imOn = 0; p.puq = ''; loadout(p);
    }
    /* السؤال الذهبي يأتي محدداً من بنك الأسئلة؛ إن لم يحدده اختير عشوائياً من المرحلة الثالثة، وإن عُطّل نُزعت شارته */
    for (j = 0, p = 0; j < G.qs.length; j++) if (G.qs[j].gold) { if (R.goldN) p = 1; else delete G.qs[j].gold; }
    surprise(R.x2N, 1, 'x2'); if (!p) surprise(R.goldN, 2, 'gold');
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
    p = { id: id, n: name, s: 0, c: freeColor(), seen: t, lk: 0, bq: 0, pen: 0, fs: 0, cs: 0, ok: 0, bad: 0, bz: 0, rt: 0, pu: { x2: 0, fz: 0, sc: 0, im: 0, st: 0 } };
    G.players.push(p);
    if (inGame()) loadout(p);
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
  function buzz(t, id, k, a, u) {
    var p = seen(t, id), q;
    if (!p) return 'noplayer';
    advance(t);
    if (G.paused) return 'paused';
    if (G.ph !== 'open' || k !== G.qi || a !== G.att || (u != null && u !== G.u)) return 'late';      /* ضغطة لسؤال أو محاولة سابقة، أو لسؤال استُبدل */
    if (p.lk) return 'used';
    if (p.fz) return 'frozen';
    if (!G.att && p.bq) return 'banned';
    if (!G.att && !p.kid && elapsed(t) < headMs()) return 'early';      /* مهلة الصغار لم تنقضِ: زر الكبار لم يُفتح بعد */
    q = curQ();
    G.who = id; G.first = G.att ? 0 : 1; p.bz++; p.rt += elapsed(t); G.dbl = 0; G.idle = 0; p.ps = 0;      /* من كبس فقد تراجع عن «لا أعرف» */      /* زمن الكبس: ما مضى من وقت السؤال فعلاً، فلا يُحسب منه التوقف المؤقت ولا إعادة تحميل الشاشة */
    if (p.dbl && p.pu.x2 > 0) { p.pu.x2--; p.dbl = 0; G.dbl = 1; }      /* المضاعفة تُستهلك لحظة نيل حق الإجابة */
    if (p.scq === 1) p.scq = 2;                                          /* المحاولة الإضافية بدأت: الفرصة الثانية استُهلكت فعلاً */
    go('ans', ansMs(q) + R.grace * speed, t);
    fx.push({ t: 'buzz', id: id });
    return 'ok';
  }
  function answer(t, id, k, i, u) {
    var p = seen(t, id), q;
    if (!p) return 'noplayer';
    advance(t);
    if (G.paused) return 'paused';
    if (G.ph !== 'ans' || id !== G.who || k !== G.qi || (u != null && u !== G.u)) return 'late';
    q = curQ(); i = parseInt(i, 10);
    if (!(i >= 0 && i < q.o.length) || G.x.indexOf(i) >= 0) return 'bad';
    judge(i, t);
    return 'ok';
  }
  /* «لا أعرف» في سؤال بلا وقت (طلب المالك 2027-01-01: «إذا حدا ما بيعرف يجاوب بيكبس تخطي السؤال»): لاعب يقول إنه لا يعرف الجواب، أو يتراجع.
     حين يقولها كل من يستطيع الجواب الآن (متصل، لم يخطئ في هذا السؤال، غير مجمَّد، وغير محروم من الكبسة الأولى) ينتهي السؤال:
     إن لم يكبس عليه أحد فهو كسؤال انتهى وقته بلا كبسة (بديل بالرقم نفسه)، وإن أخطأ فيه أحد فهو كسؤال لم يعرفه الباقون (يُحتسب).
     لاعب واحد لا ينهي سؤالاً ينتظره غيره؛ القائد والشاشة يتخطيان فوراً (control skip). غرفة لا متصل فيها لا يتغير سؤالها. */
  function allPassed(t) {
    var j, p, need = 0, got = 0;
    if (!free() || G.paused) return false;
    for (j = 0; j < G.players.length; j++) {
      p = G.players[j];
      if (!isOn(p, t) || p.lk || p.fz || (!G.att && p.bq)) continue;
      need++; if (p.ps) got++;
    }
    if (!need || got < need) return false;
    reveal(G.att ? 'bad' : 'pass', t);
    return true;
  }
  function passN(t) {      /* [كم قالها، من كم] للعرض على الشاشات */
    var j, p, need = 0, got = 0;
    for (j = 0; j < G.players.length; j++) { p = G.players[j]; if (!isOn(p, t) || p.lk || p.fz || (!G.att && p.bq)) continue; need++; if (p.ps) got++; }
    return [got, need];
  }
  function pass(t, id, k, u, on) {
    var p = seen(t, id);
    if (!p) return 'noplayer';
    advance(t);
    if (G.paused) return 'paused';
    if (!free() || k !== G.qi || (u != null && u !== G.u)) return 'late';
    if (p.lk || p.fz) return 'used';
    if ((p.ps ? 1 : 0) !== (on ? 1 : 0)) { p.ps = on ? 1 : 0; touch(); }
    allPassed(t);
    return 'ok';
  }
  /* «اشرح لاحقاً»: لاعب يطلب شرح السؤال المعروض الآن (أو يتراجع عن طلبه). يُحتفظ بالسؤال نفسه ليُعرض مع جوابه وشرحه بعد النهاية،
     ولو استُبدل بسؤال آخر يحمل رقمه. لا أثر للطلب في النقاط ولا في سير السؤال. */
  function mark(t, id, k, u, on) {
    var p = seen(t, id), q = curQ(), e = null, j;
    if (!p) return 'noplayer';
    if (!q || !inQ() || k !== G.qi || u !== G.u) return 'late';
    for (j = 0; j < G.xq.length; j++) if (G.xq[j].u === G.u) e = G.xq[j];
    if (on) {
      if (!e) { if (G.xq.length >= R.xqMax) return 'full'; e = { u: G.u, n: G.qi + 1, rp: G.rp ? 1 : 0, by: [], q: q }; G.xq.push(e); }
      if (e.by.indexOf(id) < 0) e.by.push(id);
    } else if (e) {
      j = e.by.indexOf(id); if (j >= 0) e.by.splice(j, 1);
      if (!e.by.length) G.xq.splice(G.xq.indexOf(e), 1);
    }
    touch();
    return 'ok';
  }
  /* لاعب يعلن من هاتفه أنه من الصغار (أو من الكبار). لا يتغير والسؤال معروض. */
  function kid(t, id, v) {
    var p = seen(t, id);
    if (!p) return 'noplayer';
    if (G.ph === 'show' || G.ph === 'open' || G.ph === 'ans') return 'phase';
    if ((p.kid ? 1 : 0) !== (v ? 1 : 0)) { p.kid = v ? 1 : 0; touch(); }
    return 'ok';
  }
  /* مهلة الصغار بالمللي ثانية (بمقياس مؤقتات المحرك): زر الكبار يُفتح بعدها. صفر إن لم تكن المباراة لأولاد، أو أُطفئت، أو لم يكن بين اللاعبين
     صغير وكبير معاً. مع الأهل والأقارب: أطول كلما صغر الولد (5 ثوانٍ لابن 5، وثانيتان من 13). بين الإخوة: نصف فرق العمر، من ثانية إلى 4. */
  function headSec() {      /* ثواني المهلة لهذا الاختيار وهذا المدى، بصرف النظر عمّن في الغرفة */
    if (!R.head || !G.hsOn || G.md === 'grp') return 0;
    return G.md === 'sib' ? Math.max(1, Math.min(4, Math.round((G.a1 - G.a0) / 2))) : Math.max(2, Math.min(5, Math.round((18 - G.a0) * 0.4)));
  }
  function headMs() {
    var kids = 0, big = 0, j;
    for (j = 0; j < G.players.length; j++) if (G.players[j].kid) kids++; else big++;
    return kids && big ? Math.round(headSec() * 1000 / speed) : 0;
  }
  function control(t, cmd, arg) {
    var ph;
    advance(t);
    ph = G.ph;
    if (cmd === 'len') { if (ph === 'lobby' && LENS[arg]) { G.len = arg; touch(); } }
    else if (cmd === 'start') { if ((ph === 'lobby' || ph === 'end') && G.players.length) newGame(t); }
    else if (cmd === 'lobby') { if (ph === 'end') { G.ph = 'lobby'; G.rv = -1; touch(); } }
    /* عرض الأسئلة المطلوب شرحها على الشاشة بعد نهاية المباراة: فتح، التالي، السابق، إغلاق */
    else if (cmd === 'rv') {
      if (ph === 'end' && G.xq.length) {
        if (arg === 'open') G.rv = 0; else if (arg === 'close') G.rv = -1;
        else if (arg === 'next' && G.rv >= 0) G.rv = Math.min(G.xq.length - 1, G.rv + 1);
        else if (arg === 'prev' && G.rv >= 0) G.rv = Math.max(0, G.rv - 1);
        touch();
      }
    }
    else if (cmd === 'pause') { if (inGame() && !G.paused) { G.paused = 1; G.left = Math.max(0, G.until - t); G.pa = t; touch(); } }
    else if (cmd === 'resume') { if (G.paused) { G.paused = 0; G.idle = 0; G.until = t + G.left; if (G.pa) { G.openAt += Math.max(0, t - G.pa); G.pa = 0; } touch(); } }      /* لحظة فتح السؤال تتأخر بمدة التوقف: مهلة الصغار وزمن الكبس لا يحسبانها */
    else if (cmd === 'skip') { if (inGame()) { G.paused = 0; G.pa = 0; if (ph === 'show' || ph === 'open' || ph === 'ans') reveal('skip', t); else timeout(t); } }
    else if (cmd === 'end') { if (inGame()) endGame(); }
    else if (cmd === 'pu') { if (ph === 'lobby' || ph === 'end') { G.puOn = arg ? 1 : 0; touch(); } }
    else if (cmd === 'mu') { G.mu = arg ? 1 : 0; touch(); }
    /* إعدادات القائد قبل المباراة: وقت السؤال، وقت الجواب بعد الكبس، ونوع الأسئلة (مزيج، أو ذكاء وملاحظة فقط) */
    else if (cmd === 'qt') { arg = Math.round(+arg); if ((ph === 'lobby' || ph === 'end') && arg >= R.qtMin && arg <= R.qtMax) { G.qt = arg; touch(); } }
    else if (cmd === 'at') { arg = Math.round(+arg); if ((ph === 'lobby' || ph === 'end') && arg >= R.atMin && arg <= R.atMax) { G.ta = arg; touch(); } }
    else if (cmd === 'mix') { if ((ph === 'lobby' || ph === 'end') && (arg === 'mix' || arg === 'iq' || arg === 'kn')) { G.mix = arg; touch(); } }      /* kn: معلومات فقط (طلب المالك 2027-01-01) */
    else if (cmd === 'nt') { if (ph === 'lobby' || ph === 'end') { G.nt = (arg === true || +arg === 1) ? 1 : 0; touch(); } }      /* السؤال بلا وقت: يبقى حتى يكبس أحد */
    /* من يلعب ومدى العمر ومهلة الصغار: قبل المباراة أو بعد نهايتها فقط */
    else if (cmd === 'md') { if ((ph === 'lobby' || ph === 'end') && MODES.hasOwnProperty(arg) && arg !== G.md) { G.md = arg; G.a0 = MODES[arg].a[0]; G.a1 = MODES[arg].a[1]; touch(); } }
    else if (cmd === 'a0' || cmd === 'a1') {
      arg = Math.round(+arg);
      if ((ph === 'lobby' || ph === 'end') && arg >= MODES[G.md].lo && arg <= MODES[G.md].hi) {
        G[cmd] = arg;
        if (G.a0 > G.a1) { if (cmd === 'a0') G.a1 = arg; else G.a0 = arg; }      /* «من» لا يتجاوز «إلى»: الطرف الآخر يتبعه */
        touch();
      }
    }
    else if (cmd === 'hs') { if (ph === 'lobby' || ph === 'end') { G.hsOn = arg ? 1 : 0; touch(); } }
    else if (cmd === 'my') { if (ph === 'lobby' || ph === 'end') { G.my = arg ? 1 : 0; touch(); } }      /* أسئلة الأهل تدخل المباراة أو لا */
  }
  /* ----- محرك القدرات: كل الطلبات تمر من هنا بالترتيب الذي تصل به إلى المرجع -----
     ترتيب الفحص: الإعداد والمرحلة ← طلب من سؤال سابق ← الاستخدامات ← قدرة واحدة نشطة في السؤال ← الأهلية والهدف والحد ← الحصانة ← التنفيذ.
     الطلب المرفوض لا يستهلك شيئاً. الطلب المكرر (المعرف نفسه) يعيد النتيجة السابقة. */
  function ctx() { return inQ() ? G.qi : G.qi + 1; }
  function usePower(t, p, k, arg, qc) {
    var q = curQ(), c = G.gid + ':' + ctx() + (inQ() && G.rp ? '.' + G.rp : ''), tg, n = 0, cap, elig = 0, j, x, amt;
    function no(why) { return { ok: 0, why: why }; }
    function yes(e) { e = e || {}; e.ok = 1; return e; }
    if (!G.puOn) return no('off');
    if (!inGame()) return no('phase');
    if (G.paused) return no('paused');
    if (PUK.indexOf(k) < 0) return no('bad');
    if (qc !== undefined && qc !== null && qc !== ctx()) return no('stale');
    if (!(p.pu[k] > 0)) return no(k === 'im' && p.imOn ? 'active' : 'none');
    /* الحصانة وقائية: تُفعَّل مسبقاً ولا تُحسب ضمن «قدرة واحدة في السؤال». لا تلغي أثراً سبق قبوله. */
    if (k === 'im') { p.pu.im--; p.imOn = 1; return yes(); }
    if (p.puq === c) return no('one');
    if (k === 'x2') {             /* قبل المحاولة فقط؛ لا تُستهلك إلا إذا نال اللاعب حق الإجابة في هذا السؤال */
      if (!q || !(G.ph === 'show' || G.ph === 'open' || (G.ph === 'ans' && G.who !== p.id))) return no(G.ph === 'ans' ? 'late' : 'phase');
      if (p.dbl) return no('active');
      if (p.lk || p.fz) return no('inelig');
      if (q.x2) return no('x2round');            /* السؤال مضاعف أصلاً والسقف ×2 */
      p.dbl = 1; p.puq = c; return yes();
    }
    if (k === 'sc') {             /* لا تنتزع حق إجابة قائماً، ولا محاولة ثالثة، ولا أثر بعد انتهاء السؤال */
      if (!q || !(G.ph === 'open' || G.ph === 'ans')) return no(G.ph === 'reveal' ? 'ended' : 'phase');
      if (p.scq) return no('once');
      if (p.fz) return no('inelig');
      if (G.ph === 'ans' && G.who === p.id) { if (p.scArm) return no('active'); p.scArm = 1; p.puq = c; return yes({ armed: 1 }); }
      if (!p.lk) return no('noneed');
      p.pu.sc--; p.scq = 1; p.lk = 0; p.puq = c; fx.push({ t: 'pu', k: 'sc', id: p.id });
      return yes();
    }
    tg = find(arg);
    if (!tg || tg === p) return no('target');
    if (k === 'st') {             /* بعد إجابة صحيحة لصاحبها؛ خصم وإضافة في عملية واحدة؛ لا رصيد سالب ولا نقاط من العدم */
      if (!(p.ok > 0)) return no('early');
      amt = Math.min(R.steal, Math.max(0, tg.s));
      if (amt <= 0) return no('zero');
      p.pu.st--; p.puq = c; G.sn++;
      tg.s -= amt; p.s += amt;
      G.led.push({ k: G.gid + ':st' + G.sn + ':out', id: tg.id, d: -amt, why: 'steal' }, { k: G.gid + ':st' + G.sn + ':in', id: p.id, d: amt, why: 'steal' });
      fx.push({ t: 'pu', k: 'st', id: p.id, tg: tg.id, amt: amt });
      return yes({ tg: tg.id, amt: amt });
    }
    /* التجميد يطبَّق على السؤال القادم، فلا يسحب حق إجابة قائماً */
    if (G.qi + 1 >= G.qs.length) return no('last');
    for (j = 0; j < G.players.length; j++) if (isOn(G.players[j], t)) n++;
    cap = n <= 2 ? 0 : Math.max(1, Math.floor(n * R.fzFrac));
    if (!cap) return no('few');
    if (pending(tg)) return no('already');        /* لا يتراكم */
    if (tg.fz) return no('consec');               /* لا يُجمَّد اللاعب نفسه سؤالين متتاليين */
    if (G.fzq.length >= cap) return no('cap');
    for (j = 0; j < G.players.length; j++) { x = G.players[j]; if (x !== tg && isOn(x, t) && !(x.pen > 0) && !pending(x)) elig++; }
    if (elig < 2) return no('cap');
    p.pu.fz--; p.puq = c;
    if (tg.imOn) { tg.imOn = 0; fx.push({ t: 'pu', k: 'block', id: p.id, tg: tg.id }); return yes({ tg: tg.id, blocked: 1 }); }   /* الحصانة تصد: الهجوم مستهلك والحصانة مستهلكة */
    G.fzq.push({ t: tg.id, by: p.id });
    fx.push({ t: 'pu', k: 'fz', id: p.id, tg: tg.id });
    return yes({ tg: tg.id });
  }
  function power(t, id, rid, k, arg, qc) {
    var p = seen(t, id), key = id + '/' + rid, res, cnt = 0, x;
    if (!p) return { ok: 0, why: 'noplayer' };
    advance(t);
    if (rid && G.pur[key]) return G.pur[key];
    res = usePower(t, p, k, arg, qc);
    res.k = k; res.id = id; res.r = rid;
    if (rid) { for (x in G.pur) if (G.pur.hasOwnProperty(x)) cnt++; if (cnt > 600) G.pur = {}; G.pur[key] = res; }
    note(res);
    return res;
  }
  /* اختيار ثلاث قدرات قبل المباراة (يُعتمد إذا زاد اللاعبون عن 10) */
  function select(t, id, a) {
    var p = seen(t, id);
    if (!p) return 'noplayer';
    if (G.ph !== 'lobby' && G.ph !== 'end') return 'phase';
    if (!okSel(a)) return 'bad';
    p.sel = a.slice(); touch();
    return 'ok';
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
    allPassed(t);      /* بلا وقت: من انقطع لا يُنتظر قوله */
  }
  /* بعد إعادة تحميل صفحة المرجع: تُستكمل الحالة كما حُفظت (ومنها التوقف المؤقت) بمهلة لا تتجاوز ما كان باقياً */
  function restore(t, savedAt) {
    var j, left;
    for (j = 0; j < G.players.length; j++) G.players[j].seen = t - 4000;
    if (G.ph !== 'lobby' && G.ph !== 'end' && (t - savedAt > 20 * 60 * 1000 || !curQ() && G.ph !== 'level')) {
      G.ph = 'lobby'; G.qs = []; G.qi = -1; G.players = []; G.paused = 0; G.nx = null; return;
    }
    if (inGame()) {
      /* مباراة أوقفها المنظم تبقى موقوفة بعد إعادة التحميل، بالباقي نفسه؛ وغير الموقوفة تُستكمل فوراً */
      left = Math.max(1500, Math.min(G.dur, G.paused ? G.left : G.until - savedAt));
      if (G.paused) { G.left = left; if (G.pa) { G.openAt += t - G.pa; G.pa = t; } } else G.until = t + left;
    }
  }
  /* العداد كما يُعرض (بلا مدة السماح) */
  function timer(t) {
    var g = G.ph === 'ans' ? Math.round(R.grace) : 0;
    if (free()) return { left: 0, total: 0 };      /* سؤال بلا وقت: لا عدّاد */
    return { left: Math.max(0, (G.paused ? G.left : G.until - t) - g), total: Math.max(1, G.dur - g) };
  }
  /* الحالة العلنية المرسلة إلى الهواتف: لا مفاتيح سرية، ولا إجابة صحيحة قبل الكشف */
  function view(t) {
    var q = curQ(), ph = G.ph, ps = [], S, j, p, tm, xe = null;
    if (inQ()) for (j = 0; j < G.xq.length; j++) if (G.xq[j].u === G.u) xe = G.xq[j];
    for (j = 0; j < G.players.length; j++) {
      p = G.players[j];
      /* 9: الاستخدامات الباقية لكل قدرة بترتيب PUK (‎-1: لم تُمنح في هذه المباراة) · 10: أعلام (1 مجمَّد الآن، 2 حصانة فعّالة، 4 مضاعفة مجهَّزة، 8 سيُجمَّد في السؤال القادم، 16 فرصة ثانية مجهَّزة، 32 له إجابة صحيحة) · 11: اختياره قبل المباراة */
      ps.push([p.id, p.n, p.s, p.c, isOn(p, t) ? 1 : 0, p.lk ? 1 : 0, p.bq ? 1 : 0, p.pen || 0, p.fs || 0,
        [usesOf(p, 0), usesOf(p, 1), usesOf(p, 2), usesOf(p, 3), usesOf(p, 4)], (p.fz ? 1 : 0) | (p.imOn ? 2 : 0) | (p.dbl ? 4 : 0) | (pending(p) ? 8 : 0) | (p.scArm ? 16 : 0) | (p.ok > 0 ? 32 : 0) | (xe && xe.by.indexOf(p.id) >= 0 ? 64 : 0) | (p.kid ? 128 : 0) | (p.ps ? 256 : 0), p.sel || 0]);      /* 64: طلب شرح السؤال المعروض · 128: من الصغار · 256: قال «لا أعرف» في هذا السؤال */
    }
    G.v = Math.max((G.v || 0) + 1, t);
    S = { pv: PROTO, v: G.v, g: G.gid, ph: ph, len: G.len, ld: G.ld, ps: ps, N: G.qs.length, n: G.qi + 1, u: G.u, pz: G.paused === 2 ? 2 : G.paused ? 1 : 0, mx: R.maxPlayers,
      r: [R.wrongLv ? (ph === 'level' ? R.pts[G.qs[G.qi + 1].lv] : inGame() && curQ() ? lossOf(curQ()) : R.pts[0]) : R.wrong, R.penN, R.penLen], wl: R.wrongLv ? 1 : 0, pu: [G.puOn ? 1 : 0, G.puMode === 'pick' ? 1 : 0, R.puPickN, PICKS ? R.puPickAbove : 99, R.steal, OFFM], pe: G.pe.slice(-6), mu: G.mu ? 1 : 0,
      cf: [G.qt || 0, G.ta || 0, G.mix === 'iq' ? 1 : G.mix === 'kn' ? 2 : 0, R.qtMin, R.qtMax, R.qtStep, R.atMin, R.atMax, G.md, G.a0, G.a1, G.hsOn ? 1 : 0, headSec(), G.my ? 1 : 0, G.nt ? 1 : 0] };      /* [2] نوع الأسئلة: 0 ذكاء ومعلومات، 1 ذكاء فقط، 2 معلومات فقط · [14] السؤال بلا وقت */      /* cf: إعدادات الوقت ونوع الأسئلة وحدودها، ثم من يلعب ومدى العمر ومهلة الصغار */
    if (inGame()) { tm = timer(t); S.t = tm.left; S.T = tm.total; }
    if (ph === 'end' && G.xq.length) { S.xn = G.xq.length; S.rv = G.rv + 1; }      /* xn: عدد الأسئلة المطلوب شرحها، rv: رقم المعروض منها على الشاشة (0: لا شيء) */
    if (ph === 'level') { S.lv = G.qs[G.qi + 1].lv; S.pts = R.pts[S.lv]; if (G.gi) { S.gi = 1; S.pts = R.gold; S.gt = G.nt ? 0 : Math.round(openMs(G.qs[G.qi + 1]) / 1000); if (G.mix === 'kn') S.gk = 1; } }      /* gi: بطاقة السؤال الذهبي، و gt ثواني وقته */
    else if (ph === 'board' && q) S.lv = q.lv;
    else if (q && inQ()) {
      S.lv = q.lv; S.c = q.c; S.a = G.att; S.who = G.who; S.x = G.x; S.pts = ptsOf(q); S.gd = q.gold ? 1 : 0; S.xr = q.x2 ? 1 : 0; S.dz = G.dbl ? 1 : 0;
      if (free()) { S.nt = 1; S.pn = passN(t); S.el = elapsed(t); }      /* nt: السؤال مفتوح بلا وقت · pn: [قالوا «لا أعرف»، من كم] · el: ما مضى على فتحه (لمهلة الصغار) */
      if (!G.att && (ph === 'show' || ph === 'open') && headMs()) S.hs = headMs();      /* hs: مهلة الصغار، زر الكبار يُفتح بعدها */
      if (ph === 'show' && (q.pre || q.steps)) { S.q = q.pre; S.pre = 1; }
      else { S.q = q.q; S.o = q.o; }
      if (ph === 'reveal') { S.ok = q.ok; S.ev = G.ev; S.end = G.end; if (G.nx) S.sw = 1; S.w = String(q.xp || q.why || '').slice(0, 400); }      /* w: شرح الجواب لمن طلب «اشرح لاحقاً»؛ لا يُرسل قبل الكشف */      /* sw: السؤال لم يُحتسب وبديله قادم */
      if (G.rp) S.rp = G.rp;
    }
    return S;
  }
  return {
    state: function () { return G; }, rules: R,
    join: join, leave: leave, seen: seen, buzz: buzz, answer: answer, control: control, tick: tick, restore: restore,
    view: view, timer: timer, find: find, isOn: isOn, curQ: curQ, inGame: inGame, inQ: inQ, power: power, select: select, ptsOf: ptsOf, mark: mark, kid: kid, headMs: headMs, headSec: headSec, pass: pass, passN: passN, elapsed: elapsed, free: free,
    fx: function () { var a = fx; fx = []; return a; },
    dirty: function () { var d = dirty; dirty = false; return d; },
    reset: function (room) { G = fresh(room); touch(); return G; }
  };
}
