/* ---------- واجهة الهاتف: زر السبق والإجابة ---------- */
function newKey() {
  var a, s = '', i, al = 'abcdefghijklmnopqrstuvwxyz0123456789';
  try { a = new Uint8Array(20); (W.crypto || W.msCrypto).getRandomValues(a); for (i = 0; i < a.length; i++) s += al.charAt(a[i] % 36); } catch (e) { s = ''; }
  while (s.length < 20) s += al.charAt(rnd(36));
  return s;
}
function startPlayer(room) {
  D.documentElement.className += ' ph';
  /* ‎?u=2 مثلاً: هوية لاعب مستقلة في المتصفح نفسه، لتجربة عدة لاعبين من جهاز واحد (كل تبويب بلاعب) */
  var slot = (qp('u') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 8), PK = SK + (slot ? slot + '.' : '');
  var app = $('app'), key = load(PK + 'key'), pid, name = cleanName(load(PK + 'name') || ''), joined, S = null, sAt = 0, net, up = false, seq = 0;
  var sess = Math.random().toString(36).slice(2, 7);     /* يميّز رسائل هذه الجلسة حتى بعد إعادة تحميل الصفحة */
  var buzzKey = '', ansKey = '', ansPick = -1, tries = 0, retryT = null, armT = null, lastPh = '', lastWho = null, everUp = false, t0 = Date.now(), barBase = 0, stale = false;
  /* شاشة السؤال: ansAt = لحظة وصول حق الإجابة إلى هذا الهاتف، والخيارات تبقى مقفلة ARM_MS بعدها حتى لا تختار كبسة ثانية بالخطأ جواباً */
  var ARM_MS = Math.round(450 / SPEED), ansAt = 0, armT2 = null, nudgeAt = 0, nudgeT = null, zoned = false;
  var NODVH = !(W.CSS && W.CSS.supports && W.CSS.supports('height', '100dvh')) || (DEV && qp('nodvh') === '1');      /* nodvh=1: لاختبار المسار محلياً */
  /* القدرات: picker = قدرة تنتظر اختيار هدف، pwRid = آخر طلب أُرسل، pwWait = طلب لم يصل حكمه بعد، pwMsg = آخر حكم أو إشعار، pwSeen = آخر حدث عُرض */
  var picker = '', pickOrder = [], pwCtx = '', pwRev = 0, pwRid = '', pwSeen = -1, pwMsg = '', pwGood = 0, pwAt = 0, pwT = null, pwWait = '', tries2 = 0, selAt = 0, sel = load(PK + 'sel');
  var PWN = { x2: tr('ضعف'), fz: tr('تجميد'), sc: tr('فرصة'), im: tr('حصانة'), st: tr('سرقة') };
  var PWL = { x2: tr('ضعف النقاط'), fz: tr('تجميد منافس'), sc: tr('فرصة ثانية'), im: tr('حصانة'), st: tr('سرقة نقاط') };
  var PWH = { x2: tr('فعّلها قبل أن تكبس. إن أصبت تضاعفت نقاط السؤال.'), fz: tr('منافس تختاره لا يكبس في السؤال القادم. تحتاج 3 لاعبين.'), sc: tr('أخطأت؟ عُد إلى السؤال نفسه مرة ثانية.'),
    im: tr('تصد أول تجميد أو أول حرمان يصيبك.'), st: tr('خذ حتى 50 نقطة من منافس، بعد أول إجابة صحيحة لك.') };
  var WHY = { none: tr('لا استخدامات باقية لهذه القدرة.'), off: tr('القدرات معطلة في هذه المباراة.'), phase: tr('لا تُستخدم الآن.'), paused: tr('اللعبة متوقفة مؤقتاً.'), one: tr('قدرة واحدة في السؤال.'),
    active: tr('مفعّلة أصلاً.'), inelig: tr('لا يحق لك في هذا السؤال.'), x2round: tr('السؤال مضاعف أصلاً، فاحتفظ بها.'), late: tr('المضاعفة تُفعَّل قبل الكبسة.'), stale: tr('انتهى ذلك السؤال.'), target: tr('اختر لاعباً آخر.'),
    last: tr('لا سؤال قادم.'), few: tr('التجميد يحتاج ثلاثة لاعبين على الأقل.'), already: tr('على هذا اللاعب تجميد قادم أصلاً.'), consec: tr('لا يُجمَّد اللاعب نفسه سؤالين متتاليين.'), cap: tr('بلغ التجميد حده لهذا السؤال.'),
    ended: tr('انتهى السؤال.'), once: tr('محاولتان فقط في السؤال.'), noneed: tr('تُستخدم بعد جواب خاطئ أو قبل جوابك.'), early: tr('السرقة بعد أول إجابة صحيحة لك.'), zero: tr('الرصيد صفر، اختر لاعباً آخر.'), lifted: tr('رُفع التجميد وعادت القدرة إليك.') };
  sel = (function (a) {                            /* اختيار محفوظ من جلسة سابقة: تُقبل منه المفاتيح المعروفة غير المكررة فقط */
    var r = [], i;
    if (a instanceof Array) for (i = 0; i < a.length && r.length < 3; i++) if (typeof a[i] === 'string' && PWL.hasOwnProperty(a[i]) && r.indexOf(a[i]) < 0) r.push(a[i]);
    return r;
  })(sel);

  room = String(room).toUpperCase().replace(/[^0-9A-Z]/g, '');
  app.innerHTML = '<div class="phone"><div class="pnet" id="pnet"></div><div id="hd"></div><div class="mid" id="bd"></div><div id="pw"></div><div id="ft"></div></div>';
  if (!CODE_RE.test(room)) {
    $('bd').innerHTML = ('<h1 class="dsp">' + tr('رمز الغرفة غير صحيح') + '</h1><p>' + tr('امسح رمز QR الظاهر على شاشة اللعبة من جديد.') + '</p>');
    return;
  }
  /* هوية اللاعب مفتاح سري يبقى في هذا الهاتف؛ الاسم وحده لا يكفي لاستعادة مكان لاعب آخر */
  if (typeof key !== 'string' || key.length < 16) { key = newKey(); save(PK + 'key', key); }
  pid = pubId(key);
  joined = load(PK + 'room') === room && !!name;

  /* «اشرح لاحقاً»: قائمة محلية في هذا الهاتف بالأسئلة التي طلب صاحبه شرحها. يُحفظ نص السؤال عند الطلب، والجواب وشرحه عند كشفه (لا يصلان قبل ذلك). */
  var XMAX = 40, xl = load(PK + 'xl'), xview = false, xAt = 0, xTries = 0, xSent = '';
  var psK = '', psWant = 0, psAt = 0, psTries = 0, psT0 = 0;      /* «لا أعرف» في سؤال بلا وقت: ما ضغطه اللاعب ولم تؤكده شاشة العرض بعد */
  /* «من يلعب؟»: شاشة الاختيار عند القائد (whoOpen)، واختيار اللاعب «من الصغار» محفوظ في هاتفه (kidPref) ويُعاد إرساله إن لم يكن عند شاشة العرض */
  var whoOpen = false, kidPref = load(PK + 'kid'), kidAt = 0, hsT = null, lgGo = false;
  if (kidPref !== 0 && kidPref !== 1) kidPref = null;
  function whoOK() { return !!S && !!S.cf && !!MODES[S.cf[8]]; }      /* شاشة عرض بإصدار أقدم لا ترسل هذه الإعدادات */
  /* «أسئلتنا»: يكتبها القائد من هاتفه وتُحفظ على شاشة العرض. myL القائمة كما أرسلتها الشاشة (على أجزاء)، myScr الشاشة المفتوحة: '' أو list أو form أو paste. */
  var myScr = '', myL = null, myBuf = null, myNote = '', myReq = '', myT = null, myQ = [], mySeq = 0, myBad = 0, myOkN = 0;
  function myOK() { return !!S && S.myn !== undefined && !!S.cf && S.cf.length > 13; }
  function myAsk() { send({ t: 'y', a: 'list' }); }
  var MYERR = { q: tr('اكتب نص السؤال (ثلاثة أحرف على الأقل).'), o: tr('اكتب الجواب الصحيح وثلاثة أجوبة خاطئة.'), same: tr('جوابان متطابقان: يجب أن تختلف الأجوبة الأربعة.'), dup: tr('هذا السؤال موجود من قبل.'), full: TF('بلغت أسئلتكم {0}، وهو أقصى عدد. احذف سؤالاً لتضيف غيره.', MY.max) };
  function mySet(id, txt, cls) { var e = $(id); if (e) { e.textContent = txt; e.className = cls || 'dim'; } }
  /* الأسئلة تُرسل واحداً واحداً، وكل واحد ينتظر حكم شاشة العرض قبل التالي */
  function myNext() {
    var c;
    clearTimeout(myT);
    if (!myQ.length) { myReq = ''; return; }
    c = myQ[0]; myReq = 'y' + sess + (++mySeq);
    send({ t: 'y', a: 'add', r: myReq, q: c.q, o: c.o, x: c.x });
    myT = setTimeout(function () { myReq = ''; myQ = []; myNote = tr('لم يصل رد شاشة اللعبة. تأكد أنها مفتوحة ثم حاول ثانية.'); mySet('myerr', myNote, 'dim bad'); mySet('mymsg', myNote, 'dim bad'); }, 6000);
  }
  function onMy(o) {
    var j, all;
    if (o.ack !== undefined) {
      if (o.ack !== myReq) return;
      clearTimeout(myT); myReq = '';
      if (typeof o.res === 'number' || o.res === 'ok') myOkN++; else myBad++;
      if (myScr === 'form') {
        if (typeof o.res === 'number') { myQ = []; myScr = 'list'; myNote = tr('حُفظ السؤال على شاشة اللعبة.'); render(); }
        else { myQ = []; mySet('myerr', MYERR[o.res] || tr('لم يُحفظ السؤال.'), 'dim bad'); }
        return;
      }
      myQ.shift();
      if (myQ.length) myNext();
      else if (myScr === 'paste' || myScr === 'list') { myNote = myBad ? TF('أُضيف {0}، ولم يُضف {1} (مكرر أو ناقص أو فوق الحد).', myOkN, myBad) : TF('أُضيف {0}.', myOkN); myScr = 'list'; render(); }
      return;
    }
    if (!o.lv || typeof o.k !== 'number' || !(o.it instanceof Array)) return;
    if (!myBuf || myBuf.lv !== o.lv) myBuf = { lv: o.lv, of: o.of, p: {} };
    myBuf.p[o.k] = o.it;
    for (j = 0; j < myBuf.of; j++) if (!myBuf.p[j]) return;
    all = []; for (j = 0; j < myBuf.of; j++) all = all.concat(myBuf.p[j]);
    myL = all;
    if (myScr === 'list') render();
  }
  function myHTML() {
    var h = ('<p class="note pkq">' + tr('أسئلتنا') + '</p>'), j, e, lim = MY.lim;
    if (myScr === 'form') {
      return h + '<p class="dim">' + tr('يراها اللاعبون في المباراة كأي سؤال. اكتبها بعيداً عن أعينهم.') + '</p><div class="myf">' + '<label>' + tr('السؤال') + '<textarea id="myq" rows="3" maxlength="' + lim[0] + '" autocomplete="off"></textarea></label>' + '<label class="okl">' + tr('الجواب الصحيح') + '<input id="my0" type="text" maxlength="' + lim[1] + '" autocomplete="off"></label>' + '<label>' + tr('جواب خاطئ') + '<input id="my1" type="text" maxlength="' + lim[1] + '" autocomplete="off"></label>' + '<label>' + tr('جواب خاطئ') + '<input id="my2" type="text" maxlength="' + lim[1] + '" autocomplete="off"></label>' + '<label>' + tr('جواب خاطئ') + '<input id="my3" type="text" maxlength="' + lim[1] + '" autocomplete="off"></label>' + '<label>' + tr('شرح الجواب (اختياري)') + '<textarea id="myx" rows="2" maxlength="' + lim[2] + '" autocomplete="off"></textarea></label></div>' + '<p class="dim" id="myerr">' + tr('الأجوبة تُعرض في المباراة بترتيب عشوائي.') + '</p>' + '<button type="button" class="btn big" data-act="mysave">' + tr('احفظ السؤال') + '</button><button type="button" class="link" data-act="myback">' + tr('إلغاء') + '</button>';
    }
    if (myScr === 'paste') {
      return h + '<p class="dim">' + tr('الصق هنا النص الذي نسخته من قبل. لكل سؤال: سطر «س:» ثم «ص:» للجواب الصحيح وثلاثة أسطر «خ:» للخاطئة، و«ش:» للشرح إن وُجد.') + '</p>' + '<div class="myf"><label>' + tr('النص') + '<textarea id="mytx" rows="9" autocomplete="off"></textarea></label></div><p class="dim" id="myerr"></p>' + '<button type="button" class="btn big" data-act="myimport">' + tr('أضف هذه الأسئلة') + '</button><button type="button" class="link" data-act="myback">' + tr('إلغاء') + '</button>';
    }
    h += '<button type="button" class="back" data-act="myclose">' + tr('رجوع') + '</button>' + '<div class="seg mys"><button type="button" data-act="cfg" data-v="my:1" class="' + (S.cf[13] ? 'on' : '') + '">' + tr('تدخل المباراة') + '</button><button type="button" data-act="cfg" data-v="my:0" class="' + (S.cf[13] ? '' : 'on') + '">' + tr('لا تدخل') + '</button></div>' + '<button type="button" class="btn big" data-act="myadd">' + tr('اكتب سؤالاً جديداً') + '</button><p class="dim' + (/لم يصل/.test(myNote) ? ' bad' : '') + '" id="mymsg">' + esc(myNote || tr('تُحفظ على شاشة اللعبة هذه، وتأخذ في المباراة مواضع عشوائية بين أسئلتها.')) + '</p>';
    if (!myL) return h + '<p class="dim">' + tr('جارٍ جلب القائمة من شاشة اللعبة…') + '</p>';
    if (!myL.length) return h + '<p class="dim">' + tr('لا أسئلة بعد.') + '</p><button type="button" class="link" data-act="mypaste">' + tr('أضف أسئلة من نص منسوخ') + '</button>';
    h += '<div class="xls">';
    for (j = 0; j < myL.length; j++) {
      e = myL[j];
      h += '<div class="xli"><p class="xq">' + esc(e.q) + '</p><p class="xa">' + tr('الجواب الصحيح:') + ' <b>' + esc(e.o[0]) + '</b></p><p class="dim">' + TF('الخاطئة: {0}، {1}، {2}', esc(e.o[1]), esc(e.o[2]), esc(e.o[3])) + '</p>' + (e.x ? '<p class="xw">' + esc(e.x) + '</p>' : '') + '<button type="button" class="link del" data-act="mydel" data-v="' + e.i + '">' + tr('حذف هذا السؤال') + '</button></div>';
    }
    return h + '</div><button type="button" class="link" data-act="mycopy">' + tr('انسخ كل الأسئلة نصاً (نسخة تحفظها عندك)') + '</button><button type="button" class="link" data-act="mypaste">' + tr('أضف أسئلة من نص منسوخ') + '</button>' + '<div class="myf" id="mycp" style="display:none"><label>' + tr('انسخ هذا النص واحفظه') + '<textarea id="myct" rows="6" readonly></textarea></label></div>';
  }
  function secN(n) { return TN('sec', n); }
  function ageTxt() { var c = S.cf; return c[9] === c[10] ? TF('عمر {0}', c[9]) : TF('من {0} إلى {1}', c[9], c[10]); }
  /* مهلة الصغار: كم بقي منها في هذا السؤال (صفر بعد انقضائها، وحين لا مهلة) */
  function hsRun() {
    var el;
    if (!S || !S.hs || S.a || S.pz) return 0;
    if (S.ph === 'open') el = S.nt ? (S.el || 0) + (now() - sAt) : S.T - left(); else if (S.ph === 'show' && !S.pre) el = (now() - sAt) - S.t; else return 0;      /* بلا وقت: منذ فُتح السؤال */
    return Math.max(0, S.hs - Math.max(0, el));
  }
  /* كم بقي حتى يُفتح زر هذا اللاعب: صفر للصغير (زره مفتوح من أول السؤال) */
  function hsLeft() { var m = me(); return !m || (m[10] & 128) ? 0 : hsRun(); }
  function whoHTML() {
    var c = S.cf, M = MODES[c[8]], h = ('<p class="note pkq">' + tr('من يلعب؟') + '</p><div class="whg">'), i, k;
    function arow(label, cmd, v) {
      return '<div class="cfr"><span>' + label + '</span><button type="button" data-act="cfg" data-v="' + cmd + ':' + (v - 1) + '"' + (v - 1 < M.lo ? ' disabled' : '') + '>−</button><b class="dsp">' + v + '</b>' +
        '<button type="button" data-act="cfg" data-v="' + cmd + ':' + (v + 1) + '"' + (v + 1 > M.hi ? ' disabled' : '') + '>+</button></div>';
    }
    for (i = 0; i < MODEK.length; i++) { k = MODEK[i]; h += '<button type="button" data-act="cfg" data-v="md:' + k + '" class="' + (c[8] === k ? 'on' : '') + '">' + tr(MODES[k].n) + '</button>'; }
    h += '</div><div class="cfgp">' + arow(c[8] === 'grp' ? tr('العمر من') : tr('عمر الأولاد من'), 'a0', c[9]) + arow(tr('إلى'), 'a1', c[10]) + '</div>' + '<p class="dim">' + (QB.young(c[9], c[10]) ? tr('الأسئلة تُختار لهذه الأعمار، ولكل عمر نصيبه منها.') + (c[10] >= 14 ? ' ' + tr('الأعمار من 14 إلى 20: أسئلة أخف من مباراة الكبار.') : '') : tr('من 21 سنة فما فوق: مباراة الكبار.') + ' ' + tr('الأعمار من 14 إلى 20: أسئلة أخف من مباراة الكبار.')) + '</p>';
    if (c[8] !== 'grp') h += '<button type="button" class="link" data-act="cfg" data-v="hs:' + (c[11] ? 0 : 1) + '">' + TF('مهلة الصغار: {0}', (c[11] ? tr('مفعّلة (اضغط للتعطيل)') : tr('معطلة (اضغط للتفعيل)'))) + '</button>' + (c[12] ? '<p class="dim">' + TF('من يختار «من الصغار» في هاتفه يُفتح زره قبل الكبار بـ{0}', secN(c[12])) + '.</p>' : '');
    return h + '<button type="button" class="btn big" data-act="whoclose">' + tr('تم') + '</button>';
  }
  if (!xl || !xl.it || !xl.it.length) xl = { g: '', it: [] };
  function now() { return Date.now(); }
  function xGame() { return room + '/' + S.g; }                /* المباراة: الغرفة ورقم المباراة فيها */
  function xKey() { return S.g + '/' + S.n + '.' + (S.u || 0); }
  function xMine() { return xl.g === xGame() && xFind(xKey()) >= 0; }
  /* طلب الشرح يُرسل إلى شاشة العرض أيضاً لتعرض السؤال بصورته بعد النهاية. الرسالة قد تضيع، فتُعاد إلى أن تُظهر حالة الشاشة الطلب نفسه (العلم 64). */
  function xSync(force) {
    var m = me(), mine, k;
    if (!m || !joined || !xOn()) return;
    mine = xMine(); k = xKey();
    if (xSent !== k) { xSent = k; xTries = 0; xAt = 0; }
    if (force) { xTries = 0; xAt = 0; }
    if (!!(m[10] & 64) !== mine && now() - xAt > 900 && xTries < 5) { xAt = now(); xTries++; send({ t: 'm', k: S.n - 1, u: S.u, on: mine ? 1 : 0 }); }
  }
  function xOn() { return !!S && (S.ph === 'show' || S.ph === 'open' || S.ph === 'ans' || S.ph === 'reveal'); }
  /* ----- «لا أعرف» (سؤال بلا وقت): حين يقولها كل من يستطيع الكبس يُكشف الجواب ويأتي بديل السؤال -----
     تظهر لمن يستطيع الكبس الآن فقط: لا للمجمَّد، ولا لمن أخطأ في هذا السؤال، ولا للمحروم من الكبسة الأولى. */
  function psCan(m) { return !!S && !!m && joined && S.nt === 1 && S.ph === 'open' && !S.pz && !m[5] && !(m[10] & 1) && !(!S.a && m[6]); }
  /* ما يراه اللاعب على زره: ضغطته فوراً، إلى أن تؤكدها الشاشة أو تمضي مهلة التأكيد؛ بعدها حالة الشاشة */
  function psMine(m) { return psK === xKey() && now() - psT0 < 5000 ? !!psWant : !!(m && (m[10] & 256)); }
  function psSync() {
    var m = me();
    if (!m || !S || psK !== xKey()) return;
    if (!!(m[10] & 256) === !!psWant || !psCan(m)) { psK = ''; return; }      /* الشاشة أكدت، أو لم يعد للزر معنى */
    if (now() - psAt > 900 && psTries < 5) { psAt = now(); psTries++; send({ t: 'n', k: S.n - 1, u: S.u, on: psWant ? 1 : 0 }); }
  }
  function psToggle() {
    var m = me();
    if (!psCan(m)) return;
    psWant = psMine(m) ? 0 : 1; psK = xKey(); psT0 = now(); psAt = 0; psTries = 0;
    buzzV(15); psSync(); render();
  }
  function xFind(k) { var i; for (i = 0; i < xl.it.length; i++) if (xl.it[i].k === k) return i; return -1; }
  /* يكمل ما نقص من السؤال المطلوب شرحه: نصه واختياراته حين تظهر، وجوابه وشرحه عند الكشف */
  function xFill() {
    var i, e, ch = false;
    if (!xOn() || xl.g !== xGame()) return;
    i = xFind(xKey());
    if (i < 0) return;
    e = xl.it[i];
    if (!S.pre && S.q && S.o && (e.q !== S.q || !e.o)) { e.q = S.q; e.o = S.o.slice(0); e.c = S.c || ''; ch = true; }
    if (S.ph === 'reveal' && S.ok >= 0 && e.ok < 0) { e.ok = S.ok; e.w = typeof S.w === 'string' ? S.w : ''; ch = true; }
    if (ch) save(PK + 'xl', xl);
  }
  function xToggle() {
    var k, i;
    if (!xOn() || !me()) return;
    k = xKey(); i = xFind(k);
    pwAt = now(); pwCtx = S.g + '/' + S.n; pwRev = 0; pwGood = 1;
    if (xl.g === xGame() && i >= 0) { xl.it.splice(i, 1); pwMsg = tr('أُلغي طلب شرح هذا السؤال.'); pwGood = 0; }
    else {
      if (xl.g !== xGame()) xl = { g: xGame(), it: [] };            /* مباراة جديدة: تبدأ قائمتها عند أول طلب، وقائمة المباراة السابقة تبقى إلى ذلك الحين */
      if (xl.it.length >= XMAX) { pwMsg = TF('بلغت {0} سؤالاً، وهو أقصى ما يُشرح في مباراة واحدة.', XMAX); pwGood = 0; render(); return; }
      xl.it.push({ k: k, n: S.n, r: S.rp ? 1 : 0, c: S.c || '', q: '', o: null, ok: -1, w: '' });
      pwMsg = tr('سيُشرح هذا السؤال في آخر المباراة.');
      xFill();
    }
    save(PK + 'xl', xl); buzzV(15); xSync(true); render();
  }
  function xListHTML() {
    var h = '<p class="note pkq">' + (S.ph === 'end' && xl.g === xGame() ? tr('شروح الأسئلة التي طلبتها') : tr('شروح المباراة السابقة')) + '</p><button type="button" class="back" data-act="xclose">' + tr('رجوع') + '</button><div class="xls">', i, e;
    for (i = 0; i < xl.it.length; i++) {
      e = xl.it[i];
      h += '<div class="xli"><small>' + TF(e.r ? 'السؤال {0} (بديل)' : 'السؤال {0}', e.n) + (e.c ? ' · ' + esc(e.c) : '') + '</small>' + (e.q ? '<p class="xq">' + esc(e.q) + '</p>' : ('<p class="xq dim">' + tr('لم يصل نص هذا السؤال إلى هاتفك.') + '</p>')) + (e.ok >= 0 && e.o ? '<p class="xa">' + tr('الجواب الصحيح:') + ' <b>' + esc(e.o[e.ok]) + '</b></p>' + (e.w ? '<p class="xw">' + esc(e.w) + '</p>' : '') : ('<p class="xw dim">' + tr('لم يصل جواب هذا السؤال إلى هاتفك.') + '</p>')) + '</div>';
    }
    return h + '</div>';
  }
  function send(o) { o.key = key; o.m = sess + '.' + (++seq); return net && net.pub(topicC(room), JSON.stringify(o)); }
  function who(id) { var i; if (!S) return null; for (i = 0; i < S.ps.length; i++) if (S.ps[i][0] === id) return S.ps[i]; return null; }
  function me() { return who(pid); }
  function left() { return S && S.T ? (S.pz ? S.t : Math.max(0, S.t - (now() - sAt))) : 0; }
  function qKey() { return S.g + '/' + S.n + '.' + (S.u || 0) + '/' + (S.a || 0); }      /* u يميز السؤال البديل عن السؤال الذي حل مكانه بالرقم نفسه */
  /* نافذة الضغط تُفتح محلياً عند انتهاء عدّ العرض، حتى لو تأخرت رسالة الفتح في الطريق */
  function canBuzz() { return !!S && !S.pz && (S.ph === 'open' || (S.ph === 'show' && !S.pre && left() <= 0)); }
  function wake() { try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(function () {}, function () {}); } catch (e) {} }
  function buzzV(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ----- الرسم ----- */
  function hdHTML(m) {
    if (!joined || !m) return '<div class="brand"><span class="dsp">' + GAME + '</span><small>' + TF('الغرفة {0}', esc(room)) + '</small></div>';
    var lob = S.ph === 'lobby', r = rankOf(S.ps, pid), k = lob ? 0 : m[7] + (m[6] ? 1 : 0), t = sc(lob ? 0 : m[2]);      /* في غرفة الانتظار لا رصيد ولا إنذار من المباراة التي انتهت */
    /* الحرمان والإنذار والتجميد القادم قبل المركز: إن ضاق السطر بجانب رصيد طويل قُصّ آخره، وآخره المركز */
    return '<div class="me">' + avHTML(m[3], m[1]) + '<span class="nm">' + esc(m[1]) + '<small>' + (k ? TF('محروم {0}', k) + ' · ' : !lob && m[8] && S.r[1] ? TF('إنذار {0} من {1}', m[8], S.r[1]) + ' · ' : '') + (!lob && (m[10] & 8) ? (tr('تجميد قادم ·') + ' ') : '') + (lob ? tr('في غرفة الانتظار') : TF('المركز {0} من {1}', ordR(r), S.ps.length)) + '</small></span><span class="sc dsp' + (!lob && String(m[2]).length > 4 ? ' lg' : '') + '">' + t + '</span></div>';
  }
  function joinHTML() {
    return '<form class="joinf" id="jf"><h1 class="dsp big">' + GAME + '</h1><p>' + tr('اكتب اسمك كما سيظهر على الشاشة.') + '</p>' + '<input id="nm" type="text" maxlength="16" autocomplete="off" autocorrect="off" enterkeyhint="go" placeholder="' + tr('اسمك') + '" value="' + esc(name) + '">' + '<button class="btn big" type="submit">' + tr('ادخل اللعبة') + '</button></form>';
  }
  /* شاشة السؤال منطقتان ثابتتان لا تتقاطعان: الخيارات في الأعلى والزر في الأسفل.
     الخيارات تظهر من أول السؤال باهتة في مكانها ثم تُفعَّل لصاحب الكبسة وحده (mine)، فلا يظهر شيء تحت الإصبع، والكبسة الثانية بالخطأ تقع على زر خامد لا على جواب. */
  function buzzer(cls, label, note, mine) {
    var o = S.o || [], x = S.x || [], k = qKey(), n = o.length || 4, arm = mine && now() - ansAt < ARM_MS, h, i, c, t, off;
    zoned = true;
    h = '<div class="zo"><div class="popts' + (mine ? ' live' : '') + (arm ? ' arm' : '') + '">';
    for (i = 0; i < n; i++) {
      t = o[i] == null ? '' : String(o[i]); off = x.indexOf(i) >= 0;
      c = (off ? ' x' : '') + (t.length > 17 ? ' lo' : '');
      if (mine) h += '<button type="button" class="popt' + c + (ansKey === k && ansPick === i ? ' sel' : '') + '" data-act="ans" data-v="' + i + '"' + (off || arm || ansKey === k ? ' disabled' : '') + '>';
      else h += '<div class="pgh' + c + '" data-act="ghost">';
      h += '<b class="dsp">' + LETTERS[i] + '</b><span>' + esc(t) + '</span>' + (mine ? '</button>' : '</div>');
    }
    h += '</div><div class="pbar' + (mine ? '' : ' off') + '"><i id="pfill" class="tm"></i></div></div><div class="zb">' +
      '<p class="note' + (mine ? ' got dsp' : '') + '">' + note + '</p>';
    /* زر صاحب الكبسة خامد: بلا فعل، ويشير إلى الخيارات فوقه */
    return h + '<button type="button" class="buzz ' + cls + '"' + (mine ? ' tabindex="-1" aria-hidden="true"' : ' data-act="buzz"') + '><span class="dsp">' + label + '</span></button></div>';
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
  function rankIds() {
    var ps = S.ps.slice(), r = [], i;
    ps.sort(function (a, b) { return b[2] - a[2]; });
    for (i = 0; i < ps.length; i++) if (ps[i][0] !== pid) r.push(ps[i][0]);
    return r;
  }
  /* قدرات المباراة كما تعلنها شاشة العرض: S.pu[5] قناع بترتيب PWN. شاشة من بناء أقدم لا تعلنها، وعندها الخمس كلها */
  function offered(i) { return !S || !S.pu || S.pu[5] == null ? true : !!((S.pu[5] >> i) & 1); }
  function offeredN() { var i, n = 0; for (i = 0; i < 5; i++) if (offered(i)) n++; return n; }
  /* شرح القدرات: قدرات المباراة في غرفة الانتظار، وما مُنح للاعب فقط أثناء المباراة */
  function legend(m, mine) {
    var h = '<div class="lg">', k, i = 0;
    for (k in PWL) if (PWL.hasOwnProperty(k)) {
      if (mine ? m[9][i] >= 0 : offered(i)) h += '<p><b>' + PWL[k] + '</b>' + (k === 'st' && S ? PWH[k].replace('50', S.pu[4]) : PWH[k]) + '</p>';
      i++;
    }
    return h + '</div>';
  }
  function penNote() { return TF('بعد {0} كبسات أولى خاطئة متتالية تُحرم من الكبسة الأولى {1} أسئلة.', S.r[1], S.r[2]); }
  function bdHTML(m) {
    var ph, h = '', i, o, p, ev, mine = null, n, ld, k, cls, x, win, armed;
    if (stale) return ('<h1 class="dsp">' + tr('نسخة قديمة') + '</h1><p>' + tr('شاشة اللعبة تعمل بنسخة أحدث. حدّث الصفحة للمتابعة.') + '</p><button type="button" class="btn big" data-act="reload">' + tr('تحديث الصفحة') + '</button>');
    if (!joined) return joinHTML();
    if (!S) return ('<h1 class="dsp">' + tr('لحظة…') + '</h1><p>' + tr('جارٍ الاتصال بشاشة اللعبة.') + '</p>');
    if (!m) {
      if (S.ps.length >= S.mx) return '<h1 class="dsp">' + tr('اللعبة ممتلئة') + '</h1><p>' + TF('وصل عدد اللاعبين إلى {0}. يمكنك المتابعة على الشاشة.', S.mx) + '</p>';
      return ('<h1 class="dsp">' + tr('لحظة…') + '</h1><p>' + tr('جارٍ الدخول إلى الغرفة.') + '</p>');
    }
    ph = S.ph;
    if (S.pz === 2) return '<h1 class="dsp">' + tr('توقفت اللعبة') + '</h1><p>' + TF('مرّت أسئلة متتالية بلا أي كبسة. {0}', (S.ld === pid ? tr('اضغط «متابعة اللعبة» في الأسفل حين تجهزون.') : tr('المتابعة من هاتف قائد اللعبة.'))) + '</p>' + (S.ld === pid ? muHTML() : '');
    if (S.pz) return '<h1 class="dsp">' + tr('إيقاف مؤقت') + '</h1><p>' + tr('اللعبة متوقفة للحظات.') + '</p>' + (S.ld === pid ? muHTML() : '');
    if (picker && ph !== 'lobby' && ph !== 'end') {
      /* اختيار الهدف: المتصدرون أولاً، وزر الرجوع فوق القائمة حتى لا يحتاج إلى تمرير؛ إن فُتح السؤال أثناء الاختيار يُنبَّه اللاعب ولا تتبدل الشاشة تحت إصبعه */
      /* الترتيب يثبت كما كان عند فتح القائمة (pickOrder) ولو تغيّرت النقاط، حتى لا ينتقل اسم تحت الإصبع؛ من دخل بعدها يُلحق بآخرها */
      if (picker === 'help') return '<p class="note pkq">' + tr('قدراتك في هذه المباراة') + '</p><button type="button" class="back" data-act="nopick" data-hot="' + tr('، السؤال مفتوح الآن') + '">' + tr('رجوع') + '</button>' + legend(m, true);
      o = [];
      for (i = 0; i < pickOrder.length; i++) { p = who(pickOrder[i]); if (p) o.push(p); }
      for (i = 0; i < S.ps.length; i++) if (S.ps[i][0] !== pid && pickOrder.indexOf(S.ps[i][0]) < 0) o.push(S.ps[i]);
      h = '<p class="note pkq">' + (picker === 'fz' ? tr('من تجمّد في السؤال القادم؟') : TF('ممّن تسرق حتى {0} نقطة؟', S.pu[4])) + '</p>' + '<button type="button" class="back" data-act="nopick" data-hot="' + tr('، السؤال مفتوح الآن') + '">' + tr('رجوع') + '</button>';
      if (!o.length) return h + '<p class="dim">' + tr('لا يوجد لاعب آخر في الغرفة الآن.') + '</p>';
      h += '<div class="rl' + (o.length > 8 ? ' two' : '') + '">';
      for (i = 0; i < o.length; i++) {
        p = o[i];
        h += '<button type="button" class="rli tgt" data-act="target" data-v="' + esc(p[0]) + '">' + avHTML(p[3], p[1]) + '<span>' + esc(p[1]) + ((p[10] & 8) ? (' ' + tr('(تجميد قادم)')) : (p[10] & 1) ? (' ' + tr('(في تجميد الآن)')) : '') + '</span><i class="dsp">' + sc(p[2]) + '</i></button>';
      }
      return h + '</div>';
    }
    if (xview && xl.it.length && (ph === 'lobby' || ph === 'end')) return xListHTML();
    if (whoOpen && ph === 'lobby' && S.ld === pid && whoOK()) return whoHTML();
    if (myScr && ph === 'lobby' && S.ld === pid && myOK()) return myHTML();
    if (ph === 'lobby') {
      n = S.ps.length; ld = who(S.ld);
      h = '<h1 class="dsp">' + TF('أهلاً {0}!', esc(m[1])) + '</h1>';
      if (S.ld === pid) {
        h += '<p>' + TF('أنت قائد اللعبة: اختيار المدة والبدء عندك. دخل {0} من {1} حتى الآن.', n, S.mx) + '</p><div class="seg">';
        for (k in LENS) if (LENS.hasOwnProperty(k)) h += '<button type="button" data-act="len" data-v="' + k + '" class="' + (S.len === k ? 'on' : '') + '">' + tr(LENS[k].n) + '<small>' + TF('{0} سؤالاً', (LENS[k].e + LENS[k].m + LENS[k].h)) + '</small></button>';
        h += '</div>' + (whoOK() ? '<button type="button" class="whob" data-act="whoopen"><span>' + tr('من يلعب؟') + '</span><b>' + TF('{0}، {1}', tr(MODES[S.cf[8]].n), ageTxt()) + '</b></button>' : '') + (myOK() ? '<button type="button" class="whob" data-act="myopen"><span>' + tr('أسئلتنا') + '</span><b>' + (S.myn ? TF(S.cf[13] ? '{0}، تدخل المباراة' : '{0}، لا تدخل المباراة', S.myn) : tr('اكتبوا أسئلتكم')) + '</b></button>' : '') + cfgHTML() + '<button type="button" class="btn big" data-act="start">' + tr('ابدأ اللعبة') + '</button>' + '<button type="button" class="link" data-act="putoggle">' + TF('القدرات الخاصة: {0}', (S.pu[0] ? tr('مفعّلة (اضغط للتعطيل)') : tr('معطلة (اضغط للتفعيل)'))) + '</button>' + muHTML();
      } else {
        h += '<p>' + TF('أنت في اللعبة. {0}', (ld ? TF('البدء عند قائد اللعبة: {0}', esc(ld[1])) + '.' : tr('انتظر بدء اللعبة.'))) + '</p><p class="dim">' + TF('عدد اللاعبين الآن: {0}', n) + (whoOK() && S.cf[8] !== 'grp' ? TF('. المباراة: {0}، {1}', tr(MODES[S.cf[8]].n), ageTxt()) : '') + '</p>';
      }
      if (whoOK() && S.cf[8] !== 'grp') {      /* مباراة أولاد: كل لاعب يقول إن كان من الصغار */
        h += '<div class="seg kds"><button type="button" data-act="kid" data-v="0" class="' + ((m[10] & 128) ? '' : 'on') + '">' + tr('أنا من الكبار') + '</button><button type="button" data-act="kid" data-v="1" class="' + ((m[10] & 128) ? 'on' : '') + '">' + tr('أنا من الصغار') + '</button></div>' + (S.cf[12] ? '<p class="dim">' + TF('زر الصغار يُفتح قبل زر الكبار بـ{0}', secN(S.cf[12])) + '.</p>' : '');
      }
      if (S.pu[0] && n > S.pu[3]) {       /* أكثر من 10 لاعبين: ثلاث قدرات يختارها كل لاعب قبل البدء */
        h += '<p class="dim">' + TF('اختر {0} قدرات لهذه المباراة ({1} من {2}):', S.pu[2], sel.length, S.pu[2]) + '</p><div class="pks">';
        i = 0; for (k in PWL) if (PWL.hasOwnProperty(k)) { if (offered(i)) h += '<button type="button" data-act="pick" data-v="' + k + '" class="' + (sel.indexOf(k) >= 0 ? 'on' : '') + '">' + PWL[k] + '</button>'; i++; }
        h += '</div>';
        if (sel.length < S.pu[2]) {                 /* اختيار ناقص: يُذكر ما سيُعتمد فعلاً عند البدء */
          o = m[11] && m[11].length ? m[11] : defSel(S.pu[5] == null ? 31 : S.pu[5], RULES); x = [];
          for (i = 0; i < o.length; i++) x.push(PWL[o[i]] || o[i]);
          h += '<p class="dim">' + (m[11] && m[11].length ? (tr('المعتمد الآن اختيارك السابق:') + ' ') : (tr('إن لم تكمل الاختيار تحصل على:') + ' ')) + x.join((tr('،') + ' ')) + '.</p>';
        }
      }
      if (S.pu[0]) h += '<p class="dim lgt">' + (n > S.pu[3] ? tr('القدرات، كل واحدة مرة في المباراة:') : TF('لكل لاعب {0}، كل واحدة مرة في المباراة:', TN('abil', offeredN()))) + '</p>' + legend(m, false);
      if (xl.it.length) h += '<button type="button" class="link" data-act="xopen">' + TF('شروح المباراة السابقة ({0})', xl.it.length) + '</button>';
      return h + '<button type="button" class="link" data-act="rename">' + tr('تغيير الاسم') + '</button>' + '<p class="dim xtip">' + tr('لم تعرف جواب سؤال؟ اكبس «اشرح لاحقاً» أسفل الشاشة أثناء السؤال، وتجد جوابه وشرحه هنا في آخر المباراة.') + '</p>';
    }
    if (ph === 'level') {
      if (S.gi) return '<p class="dim">' + tr('استعد…') + '</p><h1 class="dsp big gold">' + tr('السؤال الذهبي') + '</h1><p>' + TF('{0} للجواب الصحيح، والخطأ يخسر {1} فقط.', points(S.pts), points(S.r[0])) + '</p>' + '<p class="dim">' + (S.gk ? (S.gt ? TF('سؤال معلومات من الأصعب، ووقته {0} ثانية. فكّر قبل أن تكبس!', S.gt) : tr('سؤال معلومات من الأصعب. فكّر قبل أن تكبس!')) : (S.gt ? TF('سؤال ذكاء ودقة ملاحظة من أصعب درجة، ووقته {0} ثانية. دقّق قبل أن تكبس!', S.gt) : tr('سؤال ذكاء ودقة ملاحظة من أصعب درجة. دقّق قبل أن تكبس!'))) + '</p>';
      return '<p class="dim">' + TF('المرحلة {0}', tr(LVORD[S.lv])) + '</p><h1 class="dsp big lvc' + S.lv + '">' + tr(LVN[S.lv]) + '</h1><p>' + TF('الصحيحة تربح {0}، والخاطئة تخسر {1}.', points(S.pts), points(S.r[0])) + '</p>' + (S.r[1] ? '<p class="dim">' + penNote() + '</p>' : '');
    }
    if (ph === 'show' || ph === 'open') {
      armed = canBuzz();
      if (m[10] & 1) return buzzer('off', tr('مجمَّد'), tr('جمّدك منافس. تعود في السؤال التالي.'));
      if (S.pre) return buzzer('off', tr('ركّز'), tr('احفظ ما على الشاشة، الزر مقفل.'));
      if (m[5]) return '<h1 class="dsp bad">' + tr('أخطأت') + '</h1><p>' + tr('استنفدت فرصتك في هذا السؤال.') + ' ' + (S.pu[0] && m[9][2] > 0 ? tr('عندك «فرصة ثانية» في الأسفل.') : tr('انتظر السؤال التالي.')) + '</p>';
      if (!S.a && m[6]) return buzzer('off', tr('محروم'), tr('محروم الآن. يُفتح زرك إن أخطأ غيرك.'));
      if (!armed) return buzzer('off', tr('استعد'), tr('عينك على الشاشة.'));
      if (hsLeft() > 0) return buzzer('off', tr('انتظر'), TF('الصغار أولاً… {0}', Math.ceil(hsLeft() / 1000)));
      if (buzzKey === qKey()) return buzzer('sent', tr('تم!'), tr('وصلت كبستك…'));
      if (now() - nudgeAt < 1400) return buzzer('on nudge', tr('اكبس!'), tr('اكبس الزر الأحمر أولاً!'));
      if (psCan(m) && psMine(m)) return buzzer('on', tr('اكبس!'), tr('قلت «لا أعرف». إن عرفت فاكبس!'));
      return buzzer('on', tr('اكبس!'), S.a ? tr('السؤال ما زال مفتوحاً، اكبس!') : S.gd ? TF('سؤال ذهبي: {0}!', points(S.pts)) : (m[10] & 128) && hsRun() > 0 ? tr('أنت أولاً! اكبس إذا عرفت.') : tr('اكبس إذا عرفت الجواب.'));
    }
    if (ph === 'ans') {
      if (S.who !== pid) {
        p = who(S.who);
        p = p ? esc(p[1]) : tr('لاعب آخر');
        return buzzer('off', tr('انتظر'), m[5] ? TF('الجواب الآن عند {0}.', p) : TF(buzzKey === qKey() ? 'سبقك {0}، استعد إن أخطأ!' : 'الجواب عند {0}، استعد إن أخطأ!', p));
      }
      return buzzer('pick', tr('اختر'), S.dz ? tr('الكبسة لك، والنقاط مضاعفة!') : tr('الكبسة لك! اختر الجواب'), true);
    }
    if (ph === 'reveal') {
      ev = S.ev || [];
      for (i = 0; i < ev.length; i++) { if (ev[i].id === pid) mine = ev[i]; if (ev[i].d > 0) win = who(ev[i].id); }
      if (mine && mine.d > 0) h = '<h1 class="dsp big ok">' + tr('صح!') + '</h1><p class="delta ok dsp">+' + mine.d + '</p>' + (mine.b ? '<p>' + TF('ومكافأة الإجابات المتتالية: +{0}', mine.b) + '</p>' : '');
      else if (mine) h = '<h1 class="dsp big bad">' + (mine.i < 0 ? tr('انتهى وقتك') : tr('خطأ')) + '</h1>' + (mine.d < 0 ? '<p class="delta bad dsp">' + sc(mine.d) + '</p>' : ('<p>' + tr('رصيدك صفر فلا خصم.') + '</p>')) + (mine.pen ? '<p>' + TF('{0} كبسات أولى خاطئة متتالية: أنت محروم من الكبسة الأولى {1} أسئلة.', S.r[1], S.r[2]) + '</p>' : m[8] && S.r[1] ? '<p class="dim">' + TF('إنذار {0} من {1}. {2}', m[8], S.r[1], penNote()) + '</p>' : '');
      else h = '<h1 class="dsp">' + (win ? TF('النقاط لصالح {0}', esc(win[1])) : tr('الجواب الصحيح')) + '</h1>';
      if (S.o && S.ok >= 0) h += '<p class="ansline">' + tr('الجواب:') + ' <b>' + esc(S.o[S.ok]) + '</b></p>';
      if (S.sw) h += ('<p class="dim">' + tr('لم يكبس أحد، فالسؤال لا يُحتسب: يأتي بديله بالرقم نفسه.') + '</p>');
      return h;
    }
    if (ph === 'board') return '<p class="dim">' + tr('استراحة قصيرة') + '</p><h1 class="dsp">' + TF('أنت في المركز {0}', ordR(rankOf(S.ps, pid))) + '</h1><p>' + TF(PL1(m[2]) ? 'رصيدك {0} نقطة (مفرد). قيمة الأسئلة القادمة أعلى!' : 'رصيدك {0} نقطة. قيمة الأسئلة القادمة أعلى!', sc(m[2])) + '</p>' + rankList();
    if (ph === 'end') {
      n = rankOf(S.ps, pid);
      h = n === 1 && m[2] > 0 ? ('<h1 class="dsp big ok one">' + tr('مبروك الفوز!') + '</h1>') : ('<h1 class="dsp">' + tr('انتهت اللعبة') + '</h1>');
      h += '<p>' + TF(PL1(m[2]) ? 'أنهيت اللعبة في المركز {0} برصيد {1} نقطة (مفرد).' : 'أنهيت اللعبة في المركز {0} برصيد {1} نقطة.', ordR(n), sc(m[2])) + '</p>';
      /* عرض الشروح على الشاشة الكبيرة بصور الأسئلة: يفتحه القائد ويتنقل فيه من هاتفه */
      if (S.rv) {
        h += '<p class="rvs">' + TF('على الشاشة الآن: شرح الأسئلة، {0} من {1}', S.rv, S.xn) + '.</p>';
        if (S.ld === pid) h += '<div class="rvn"><button type="button" data-act="rv" data-v="next"' + (S.rv >= S.xn ? ' disabled' : '') + '>' + tr('التالي') + '</button><button type="button" data-act="rv" data-v="prev"' + (S.rv <= 1 ? ' disabled' : '') + '>' + tr('السابق') + '</button>' + '<button type="button" data-act="rv" data-v="close">' + tr('إغلاق') + '</button></div>';
      } else if (S.xn && S.ld === pid) h += '<button type="button" class="btn big alt lng" data-act="rv" data-v="open">' + TF('شرح الأسئلة على الشاشة ({0})', S.xn) + '</button>';
      if (xl.g === xGame() && xl.it.length) h += '<button type="button" class="btn big alt2 lng" data-act="xopen">' + TF('شروح أسئلتك هنا ({0})', xl.it.length) + '</button>';
      else h += ('<p class="dim xtip">' + tr('لم تطلب شرح أي سؤال. في المباراة القادمة اكبس «اشرح لاحقاً» عند أي سؤال لم تعرف جوابه، وتجد شرحه هنا.') + '</p>');
      if (S.ld === pid) h += ('<button type="button" class="btn big" data-act="start">' + tr('لعبة جديدة') + '</button><button type="button" class="link" data-act="lobby">' + tr('العودة إلى غرفة الانتظار') + '</button>');
      else h += ('<p class="dim">' + tr('لعبة جديدة؟ البدء من هاتف قائد اللعبة.') + '</p>');
      return h + rankList();
    }
    return '';
  }
  function ftHTML(m) {
    var ld, ps = '', pn;
    if (stale || !joined || !S || !m || S.ph === 'lobby' || S.ph === 'end') return '';
    if (picker && !S.pz) return '';                 /* أثناء اختيار الهدف تُخلى الشاشة للقائمة */
    ld = S.ld === pid;
    if (S.pz) return ld ? ('<div class="ctl"><button type="button" data-act="resume">' + tr('متابعة اللعبة') + '</button><button type="button" data-act="end">' + tr('إنهاء اللعبة') + '</button></div>') : '';
    /* سؤال بلا وقت: «لا أعرف» لكل لاعب يستطيع الكبس، ومعها كم قالها حتى الآن */
    if (psCan(m)) { pn = S.pn || [0, 0]; ps = '<button type="button" class="psb' + (psMine(m) ? ' on' : '') + '" data-act="psx"><span>' + (psMine(m) ? tr('لا أعرف ✓') : tr('لا أعرف')) + '</span> <b dir="ltr">' + pn[0] + '/' + pn[1] + '</b></button>'; }
    /* الزر نفسه في المكان نفسه على كل هاتف؛ وتحته عند القائد زرّاه المعتادان (الهاتف بالعرض: الصفان متجاوران) */
    if (ps) ps = '<div class="ctl one">' + ps + '</div>';
    if (!ld) return ps;
    return (ps ? '<div class="ftw">' + ps : '') + ('<div class="ctl"><button type="button" data-act="skip">' + tr('تخطي') + '</button><button type="button" data-act="pause">' + tr('إيقاف مؤقت') + '</button></div>') + (ps ? '</div>' : '');
  }
  /* شريط القدرات: الباقي منها وحالتها، وتحته حكم المرجع على آخر طلب (القبول أو سبب الرفض) */
  /* مفتاح موسيقى الأسئلة للقائد. شاشة عرض بإصدار أقدم لا ترسل حالته، فلا يظهر. */
  /* إعدادات القائد قبل المباراة: وقت السؤال، وقت الجواب بعد الكبس، ونوع الأسئلة. cf = [qt, at, iq, qtMin, qtMax, qtStep, atMin, atMax] */
  function cfgHTML() {
    var c = S.cf, nt = c && c[14] === 1, hasNt = c && c.length > 14, h;      /* شاشة عرض بإصدار أقدم لا تعرف «بلا وقت» ولا «معلومات فقط»: لا يُعرضان */
    if (!c || !c[0] || !c[1]) return '';
    function row(label, k, v, min, max, step, top) {
      return '<div class="cfr"><span>' + label + '</span><button type="button" data-act="cfg" data-v="' + k + ':' + (v - step) + '"' + (v - step < min ? ' disabled' : '') + '>\u2212</button><b class="dsp">' + TF('{0} ث', v) + '</b>' +
        (top && v + step > max ? '<button type="button" data-act="cfg" data-v="nt:1">+</button></div>' : '<button type="button" data-act="cfg" data-v="' + k + ':' + (v + step) + '"' + (v + step > max ? ' disabled' : '') + '>+</button></div>');
    }
    h = nt ? ('<div class="cfr"><span>' + tr('وقت السؤال') + '</span><button type="button" data-act="cfg" data-v="nt:0">\u2212</button><b class="ntv">' + tr('بلا وقت') + '</b><button type="button" disabled>+</button></div>') : row(tr('وقت السؤال'), 'qt', c[0], c[3], c[4], c[5], hasNt);
    return '<div class="cfgp">' + h + row(tr('وقت الجواب بعد الكبس'), 'at', c[1], c[6], c[7], 1, false) + '<div class="seg mxs' + (hasNt ? ' m3' : '') + '"><button type="button" data-act="cfg" data-v="mix:mix" class="' + (c[2] ? '' : 'on') + '">' + tr('ذكاء ومعلومات') + '</button><button type="button" data-act="cfg" data-v="mix:iq" class="' + (c[2] === 1 || c[2] === true ? 'on' : '') + '">' + tr('ذكاء فقط') + '</button>' +
      (hasNt ? '<button type="button" data-act="cfg" data-v="mix:kn" class="' + (c[2] === 2 ? 'on' : '') + '">' + tr('معلومات فقط') + '</button>' : '') + '</div></div>';
  }
  function muHTML() { return S.mu == null ? '' : '<button type="button" class="link" data-act="mutoggle">' + TF('موسيقى الأسئلة: {0}', (S.mu ? tr('مفعّلة (اضغط للتعطيل)') : tr('معطلة (اضغط للتفعيل)'))) + '</button>'; }
  function pwHTML(m) {
    var h, k, i = 0, f, cls, show = pwMsg && now() - pwAt < 6000 && !(pwCtx && (pwCtx !== S.g + '/' + S.n || (pwRev && S.ph === 'reveal')));
    if (stale || !joined || !S || !m || S.pz || S.ph === 'lobby' || S.ph === 'end' || picker || (!S.pu[0] && !xOn())) return '';
    f = m[10]; h = '<div class="pw">';
    if (S.pu[0]) for (k in PWN) if (PWN.hasOwnProperty(k)) {
      if (m[9][i] >= 0) {                           /* ‎-1: قدرة لم تُمنح في هذه المباراة، فلا تُعرض */
        cls = (k === 'x2' && (f & 4)) || (k === 'im' && (f & 2)) || (k === 'sc' && (f & 16)) ? 'on' : (m[9][i] > 0 ? 'av' : 'no');
        h += '<button type="button" class="pwc ' + cls + '" data-act="pw" data-v="' + k + '"' + (cls === 'no' ? ' disabled' : '') + '>' + PWN[k] + '</button>';
      }
      i++;
    }
    if (S.pu[0]) h += ('<button type="button" class="pwc av hlp" data-act="pwhelp" aria-label="' + tr('شرح القدرات') + '">' + tr('؟') + '</button>');
    if (xOn()) { i = xMine(); h += '<button type="button" class="pwc xl ' + (i ? 'on' : 'av') + '" data-act="xl">' + (i ? tr('سيُشرح ✓') : tr('اشرح لاحقاً')) + '</button>'; }
    return h + '</div><p class="pwm' + (show ? (pwGood ? ' ok' : ' bad') : ' hint') + '">' + (show ? esc(pwMsg) : S.pu[0] ? tr('قدراتك: كل واحدة مرة في المباراة. شرحها في «؟».') : tr('لم تعرف الجواب؟ اكبس «اشرح لاحقاً» وتجد شرحه آخر المباراة.')) + '</p>';
  }
  function render() {
    var m = me(), el = $('pnet'), lost = !up || (joined && S && now() - sAt > 7000), first = !everUp && now() - t0 < 4000, bd = $('bd'), cls, html;
    if (up) everUp = true;
    el.className = 'pnet' + (lost && !first ? (everUp ? ' on' : ' on wait') : '');
    el.textContent = !up && !everUp ? tr('جارٍ الاتصال بالإنترنت…') : (up ? tr('لا إشارة من شاشة اللعبة. تأكد أنها مفتوحة.') : tr('انقطع الاتصال، جارٍ إعادة المحاولة…'));
    zoned = false; html = bdHTML(m);
    cls = 'mid' + (zoned ? ' qz' : '') + (joined && S && m && !S.pz && (S.ph === 'board' || S.ph === 'end' || (picker && S.ph !== 'lobby') || (xview && xl.it.length && S.ph === 'lobby') || ((whoOpen || myScr) && S.ph === 'lobby' && S.ld === pid && whoOK())) ? ' up' : '') +
      (picker && joined && S && m && canBuzz() && !m[5] && !(m[10] & 1) ? ' hot' : '') +
      (joined && S && m && S.gd && (S.ph === 'show' || S.ph === 'open' || S.ph === 'ans') ? ' gd' : '');      /* إطار ذهبي للسؤال الذهبي، لا يغيّر المقاسات */      /* السؤال مفتوح أثناء اختيار الهدف: تنبيه بالصنف وحده دون إعادة بناء القائمة */
    if (bd.className !== cls) bd.className = cls;
    setHTML($('hd'), hdHTML(m));
    setHTML(bd, html);
    setHTML($('pw'), pwHTML(m));
    setHTML($('ft'), ftHTML(m));
    fit();
    drawBar();
    clearTimeout(hsT);
    /* الكبير: عدّ تنازلي لمهلة الصغار كل ثانية ثم فتح الزر. الصغير: رسم واحد عند انقضاء المهلة، فيزول «أنت أولاً» */
    if (canBuzz()) { if (hsLeft() > 0) hsT = setTimeout(render, ((hsLeft() % 1000) || 1000) + 8); else if (hsRun() > 0) hsT = setTimeout(render, hsRun() + 8); }
  }
  /* متصفح لا يعرف وحدة dvh (iOS قبل 15.4، وأندرويد أقدم) يحسب 100vh على أطول ارتفاع ممكن، وأشرطته ظاهرة، فينزل أسفل الصفحة تحت الشاشة.
     هناك يُضبط ارتفاع الصفحة على الارتفاع المرئي نفسه. */
  function vhFix() { var ph = $('bd') && $('bd').parentNode; if (ph && NODVH && W.innerHeight) ph.style.minHeight = W.innerHeight + 'px'; }
  /* حجم الزر يُحسب من الارتفاع المرئي فعلاً ناقص كل ما عداه، فتبقى المنطقتان كاملتين بلا تمرير على أي هاتف، ولا تدخل الخيارات مكان الزر */
  function fit() {
    var bd = $('bd'), ph, bz, zo, zb, cs, row, room, size, max, sp, hd = $('hd'), ops, i, tip;
    vhFix();
    if (hd) fitLine(hd.querySelector('.me .nm small'), 0.78);      /* سطر المركز والإنذار تحت الاسم */
    fitAll($('app'));
    /* شاشة النهاية على هاتف قصير بلغة أطول جملاً: إن نزل آخر الترتيب عن الشاشة وكان إخفاء سطر التلميح يكفي لتتسع، أُخفي؛ وإن لم يكفِ (لاعبون كثر) بقي وتُمرَّر الصفحة كما كانت */
    tip = bd ? bd.querySelector('.xtip') : null;
    if (tip) {
      tip.style.display = '';
      if (D.documentElement.scrollHeight > W.innerHeight + 1) { tip.style.display = 'none'; if (D.documentElement.scrollHeight > W.innerHeight + 1) tip.style.display = ''; }
    }
    if (!bd || bd.className.indexOf(' qz') < 0 || !W.getComputedStyle) return;
    ph = bd.parentNode; bz = bd.querySelector('.buzz'); zo = bd.querySelector('.zo'); zb = bd.querySelector('.zb');
    if (!bz || !zo || !zb) return;
    ops = zo.querySelectorAll('.popts span');                      /* قبل القياس: اختيار فيه كلمة أطول من سطره يصغر خطه، فلا تُكسر الكلمة */
    for (i = 0; i < ops.length; i++) fitWords(ops[i], 0.72);
    bz.style.display = 'none';                                     /* قياس ما عدا الزر */
    cs = W.getComputedStyle(bd); row = cs.flexDirection === 'row';
    room = W.innerHeight - (ph.offsetHeight - bd.offsetHeight) - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0) - zb.offsetHeight - (row ? 0 : zo.offsetHeight);
    max = row ? Math.min(330, W.innerWidth * 0.36) : Math.min(330, W.innerWidth * 0.74);
    bz.style.display = '';
    cs = W.getComputedStyle(bz);
    size = Math.floor(Math.max(96, Math.min(max, room - (parseFloat(cs.marginTop) || 0) - (parseFloat(cs.marginBottom) || 0))));      /* الهامش السفلي يحمل ظل الزر */
    bz.style.width = bz.style.height = size + 'px'; bz.style.fontSize = Math.round(size * 0.262) + 'px';
    /* كلمة الزر وسطر التنبيه فوقه: في لغة أطول كلماتٍ يصغر الخط حتى تتسع الكلمة داخل الزر والسطر في عرض الشاشة، ولا تتغير المقاسات */
    sp = bz.firstChild;
    fitLine(sp, 0.42, 0.9);
    /* سطر التنبيه: يصغر خطه حتى 0.8 من حجمه، وما لا يتسع بعدها (جملة طويلة مع اسم طويل) يُكتب سطرين صغيرين في الارتفاع نفسه */
    sp = zb.querySelector('.note');
    if (sp) { if (sp.className.indexOf(' two') >= 0) sp.className = sp.className.replace(' two', ''); if (fitLine(sp, 0.8) < 0.8) { sp.style.fontSize = ''; sp.className += ' two'; } }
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
    if (!S || !m || !canBuzz() || m[5] || (!S.a && m[6]) || hsLeft() > 0) return;
    k = qKey();
    if (buzzKey === k) return;
    buzzKey = k; psK = '';      /* من كبس فقد تراجع عن «لا أعرف»: شاشة العرض تمحوها عند وصول الكبسة */
    send({ t: 'b', k: S.n - 1, a: S.a || 0, u: S.u });
    buzzV(30);
    render();
    retry(function () { if (S && canBuzz() && buzzKey === qKey()) { send({ t: 'b', k: S.n - 1, a: S.a || 0, u: S.u }); return true; } return false; });
  }
  function doAns(i) {
    if (!S || S.ph !== 'ans' || S.who !== pid || S.pz || ansKey === qKey()) return;
    if (now() - ansAt < ARM_MS) return;             /* قفل قصير بعد وصول حق الإجابة: كبسة ثانية متسرعة لا تُحسب جواباً */
    if ((S.x || []).indexOf(i) >= 0) return;
    ansKey = qKey(); ansPick = i;
    send({ t: 'a', k: S.n - 1, i: i, u: S.u });
    render();
    retry(function () { if (S && S.ph === 'ans' && S.who === pid && ansKey === qKey()) { send({ t: 'a', k: S.n - 1, i: i, u: S.u }); return true; } return false; });
  }
  function usePw(k, target) {
    var o = { t: 'u', k: k, r: sess + (++seq) };
    if (target) o.a = target;
    if (k === 'x2' || k === 'sc') o.q = (S.ph === 'level' || S.ph === 'board') ? S.n : S.n - 1;      /* مرتبطتان بسؤال بعينه */
    pwRid = pwWait = o.r; pwMsg = ''; picker = ''; tries2 = 0;
    send(o); buzzV(20); render();
    clearTimeout(pwT);                              /* الطلب نفسه يُعاد بمعرفه حتى يصل حكم المرجع؛ التكرار لا يستهلك القدرة مرتين */
    pwT = setTimeout(function again() { if (pwWait === o.r && tries2 < 2) { tries2++; send(o); pwT = setTimeout(again, 700); } }, 700);
  }
  function pwResult() {
    var i, e, tg, by, top = pwSeen;
    if (!S || !S.pe) return;
    if (pwSeen < 0) {                               /* أول حالة بعد فتح الصفحة: ما سبقها من أحداث لا يُعاد عرضه */
      pwSeen = 0;
      for (i = 0; i < S.pe.length; i++) if (S.pe[i].n > pwSeen) pwSeen = S.pe[i].n;
      return;
    }
    for (i = 0; i < S.pe.length; i++) {
      e = S.pe[i];
      if (e.n <= pwSeen) continue;
      if (e.n > top) top = e.n;
      if (e.id !== pid) {                           /* قدرة لاعب آخر أصابتني */
        if (e.tg !== pid || !e.ok) continue;
        by = who(e.id); by = by ? by[1] : tr('لاعب');
        pwAt = now(); pwGood = e.blocked ? 1 : 0; pwRev = 0; pwCtx = e.k === 'fz' && !e.blocked ? S.g + '/' + S.n : '';
        pwMsg = e.k === 'st' ? TF('سُرقت منك {0} لصالح {1}', points(e.amt), by) + '.' : e.blocked ? TF('حصانتك صدّت تجميد {0}', by) + '.' : TF('تجميد من {0}: لن تكبس في السؤال القادم.', by);
        continue;
      }
      if (e.r !== pwRid && e.why !== 'lifted') continue;
      if (e.r === pwWait) pwWait = '';              /* وصل حكم المرجع: لا إعادة إرسال */
      pwAt = now(); pwGood = e.ok ? 1 : 0; tg = e.tg ? who(e.tg) : null;
      pwRev = e.ok && (e.k === 'x2' || e.k === 'sc') ? 1 : 0;                    /* حكم مرتبط بسؤال بعينه: يختفي عند كشف جوابه */
      pwCtx = pwRev || (e.ok && e.k === 'fz') ? S.g + '/' + S.n : '';             /* «في السؤال القادم» لا يبقى معروضاً بعد أن يبدأ ذلك السؤال */
      if (!e.ok) pwMsg = WHY[e.why] || tr('مرفوضة.');
      else if (e.k === 'x2') pwMsg = tr('المضاعفة جاهزة: تُحسب إذا نلت حق الإجابة في هذا السؤال.');
      else if (e.k === 'im') pwMsg = tr('الحصانة فعّالة حتى تصد أول تجميد أو عقوبة.');
      else if (e.k === 'sc') pwMsg = e.armed ? tr('الفرصة الثانية جاهزة إن أخطأت.') : tr('عدت إلى السؤال: اكبس عند فتحه.');
      else if (e.k === 'fz') pwMsg = e.blocked ? TF('حصانة {0} صدّت التجميد، وذهبت القدرة.', (tg ? tg[1] : tr('اللاعب'))) : TF('التجميد على {0} في السؤال القادم.', (tg ? tg[1] : tr('اللاعب')));
      else if (e.k === 'st') pwMsg = TF('نُقلت {0} إليك من {1}.', points(e.amt), (tg ? tg[1] : tr('اللاعب')));
    }
    pwSeen = top;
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
    var x = act(e.target), v;
    if (!x) return;
    if (x.a === 'buzz') { if (!e.detail) doBuzz(); return; }   /* تفعيل من لوحة المفاتيح فقط */
    if (x.a === 'ans') doAns(parseInt(x.v, 10));
    else if (x.a === 'ghost') { if (canBuzz() && buzzKey !== qKey() && $('bd').querySelector('.buzz.on')) { nudgeAt = now(); clearTimeout(nudgeT); nudgeT = setTimeout(render, 1450); render(); } }
    else if (x.a === 'len') send({ t: 'c', cmd: 'len', arg: x.v });
    else if (x.a === 'cfg') { v = x.v.split(':'); send({ t: 'c', cmd: v[0], arg: v[0] === 'mix' || v[0] === 'md' ? v[1] : +v[1] }); }
    else if (x.a === 'myopen') { myScr = 'list'; myNote = ''; myL = null; myAsk(); render(); W.scrollTo(0, 0); }
    else if (x.a === 'myclose') { myScr = ''; render(); }
    else if (x.a === 'myadd') { myScr = 'form'; render(); W.scrollTo(0, 0); }
    else if (x.a === 'mypaste') { myScr = 'paste'; render(); W.scrollTo(0, 0); }
    else if (x.a === 'myback') { myScr = 'list'; myNote = ''; render(); }
    else if (x.a === 'mydel') { myNote = tr('حُذف السؤال.'); send({ t: 'y', a: 'del', i: +x.v, r: 'd' + sess + (++mySeq) }); }
    else if (x.a === 'mysave') {
      v = MY.check($('myq').value, [$('my0').value, $('my1').value, $('my2').value, $('my3').value], $('myx').value);
      if (typeof v === 'string') mySet('myerr', MYERR[v] || tr('السؤال ناقص.'), 'dim bad');
      else if (!myReq) { mySet('myerr', tr('جارٍ الحفظ على شاشة اللعبة…'), 'dim'); myOkN = 0; myBad = 0; myQ = [v]; myNext(); }
    }
    else if (x.a === 'myimport') {
      v = MY.fromText($('mytx').value);
      if (!v.length) mySet('myerr', tr('لم أجد في النص أسئلة بالصيغة المطلوبة.'), 'dim bad');
      else if (!myReq) { myOkN = 0; myBad = v.filter(function (c) { return c.bad; }).length; myQ = v.filter(function (c) { return !c.bad; }); if (myQ.length) { mySet('myerr', TF('جارٍ إضافة {0}', myQ.length) + '…', 'dim'); myNext(); } else mySet('myerr', tr('الأسئلة في النص ناقصة: لكل سؤال جواب صحيح وثلاثة خاطئة مختلفة.'), 'dim bad'); }
    }
    else if (x.a === 'mycopy') {
      v = MY.toText(myL || []);
      if ($('myct')) { $('myct').value = v; $('mycp').style.display = ''; try { $('myct').focus(); $('myct').select(); } catch (e2) {} }
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { mySet('mymsg', tr('نُسخت الأسئلة. الصقها في ملاحظة أو رسالة واحفظها.'), 'dim ok'); }, function () { mySet('mymsg', tr('انسخ النص من المربع في الأسفل واحفظه.'), 'dim'); }); else mySet('mymsg', tr('انسخ النص من المربع في الأسفل واحفظه.'), 'dim'); } catch (e3) { mySet('mymsg', tr('انسخ النص من المربع في الأسفل واحفظه.'), 'dim'); }
    }
    else if (x.a === 'whoopen') { whoOpen = true; render(); W.scrollTo(0, 0); }
    else if (x.a === 'whoclose') { whoOpen = false; render(); }
    else if (x.a === 'kid') { kidPref = +x.v ? 1 : 0; save(PK + 'kid', kidPref); kidAt = now(); send({ t: 'u', k: 'kid', a: kidPref }); }
    else if (x.a === 'rename') { joined = false; render(); }
    else if (x.a === 'reload') W.location.reload();
    else if (x.a === 'putoggle') send({ t: 'c', cmd: 'pu', arg: S && S.pu[0] ? 0 : 1 });
    else if (x.a === 'mutoggle') send({ t: 'c', cmd: 'mu', arg: S && S.mu ? 0 : 1 });
    else if (x.a === 'pw') { if (x.v === 'fz' || x.v === 'st') { if (!(S && S.ph === 'ans' && S.who === pid)) { picker = x.v; pickOrder = rankIds(); render(); } } else usePw(x.v); }
    else if (x.a === 'pwhelp') { if (!(S && S.ph === 'ans' && S.who === pid)) { picker = 'help'; render(); } }
    else if (x.a === 'target') { if (picker === 'fz' || picker === 'st') usePw(picker, x.v); }
    else if (x.a === 'nopick') { picker = ''; render(); }
    else if (x.a === 'xl') xToggle();
    else if (x.a === 'psx') psToggle();
    else if (x.a === 'rv') send({ t: 'c', cmd: 'rv', arg: x.v });
    else if (x.a === 'xopen') { xview = true; render(); W.scrollTo(0, 0); }
    else if (x.a === 'xclose') { xview = false; render(); }
    else if (x.a === 'pick') {
      v = sel.indexOf(x.v);
      if (v >= 0) sel.splice(v, 1); else if (S && sel.length < S.pu[2]) sel.push(x.v);
      save(PK + 'sel', sel);
      if (S && sel.length === S.pu[2]) { selAt = now(); send({ t: 'u', k: 'sel', a: sel }); }
      render();
    }
    else send({ t: 'c', cmd: x.a });
    wake();
  });
  app.addEventListener('submit', function (e) {
    var el = $('nm'), v;
    e.preventDefault();
    v = cleanName(el ? el.value : '');
    if (!v) { if (el) { el.className = 'err'; el.focus(); } return; }
    name = v; joined = true;
    save(PK + 'name', name); save(PK + 'room', room);
    send({ t: 'j', n: name });
    audioOn(); wake(); render();
  });

  /* ----- الاتصال ----- */
  function onState(txt) {
    var s, m, same, pred;
    try { s = JSON.parse(txt); } catch (e) { return; }
    if (s && s.y) { if (joined) onMy(s); return; }      /* «أسئلتنا»: قائمة شاشة العرض وأحكامها */
    if (!s || !s.ps) return;
    if (s.pv !== PROTO) { stale = s.pv > PROTO; if (stale) render(); return; }
    /* لغة الغرفة تختارها شاشة العرض: هاتف فُتح بلغة أخرى (رابط قديم، أو كُتب الرمز باليد) يعيد تحميل صفحته بلغة الغرفة مرة واحدة */
    if (s.lg && s.lg !== LG && LGK.indexOf(s.lg) >= 0) { if (!lgGo) { lgGo = true; W.location.replace(lgUrl(s.lg)); } return; }
    if (S && !(s.v > S.v) && now() - sAt < 5000) return;      /* نسخة مكررة أو أقدم وصلت عبر خادم آخر */
    /* تصحيح الانحراف: لا يُعاد ضبط الشريط إلا إذا اختلف الموعد الجديد عن المتوقع بأكثر من 300 مللي ثانية */
    same = S && S.g === s.g && S.n === s.n && S.u === s.u && S.a === s.a && S.ph === s.ph && S.pz === s.pz;
    pred = same ? left() : -1;
    S = s; sAt = now();
    if (!same || Math.abs(pred - (S.t || 0)) > 300) barBase++; else { S.t = pred; }
    if (S.ph !== 'ans') { ansKey = ''; ansPick = -1; }
    if (S.ph === 'lobby' || S.ph === 'end' || (S.ph === 'ans' && S.who === pid)) picker = '';      /* صاحب الحق يرى الاختيارات لا قائمة الأهداف */
    if (S.ph !== 'lobby' && S.ph !== 'end') xview = false;      /* بدأت مباراة: تُغلق قائمة الشروح */
    if (S.ph !== 'lobby') { whoOpen = false; myScr = ''; }
    xFill(); xSync(); psSync();
    pwResult();
    m = me();
    /* اختيار القدرات المحفوظ في الهاتف يُرسل من جديد إذا لم يكن عند المرجع */
    if (m && S.ph === 'lobby' && S.pu[0] && sel.length === S.pu[2] && !m[11] && now() - selAt > 3000) { selAt = now(); send({ t: 'u', k: 'sel', a: sel }); }
    /* اختيار «من الصغار» المحفوظ في الهاتف يُرسل من جديد إذا لم يكن عند شاشة العرض (غرفة جديدة، أو رسالة ضاعت) */
    if (m && kidPref !== null && whoOK() && S.cf[8] !== 'grp' && ((m[10] & 128) ? 1 : 0) !== kidPref && S.ph !== 'show' && S.ph !== 'open' && S.ph !== 'ans' && now() - kidAt > 3000) { kidAt = now(); send({ t: 'u', k: 'kid', a: kidPref }); }
    if (S.ph === 'ans' && S.who === pid && (lastPh !== 'ans' || lastWho !== pid)) { buzzV([60, 40, 60]); ansAt = now(); nudgeAt = 0; clearTimeout(armT2); armT2 = setTimeout(render, ARM_MS + 15); }
    lastPh = S.ph; lastWho = S.who;
    if (joined && !m && S.ps.length < S.mx) send({ t: 'j', n: name });
    clearTimeout(armT);
    if (S.ph === 'show' && !S.pre && !S.pz) armT = setTimeout(render, left() + 8);
    render();
  }
  net = new Net({ relays: RELAYS, subs: [topicS(room), topicY(room)], onmsg: onState,
    onstate: function (s) { up = s; if (s && joined) send({ t: 'j', n: name }); render(); } });
  setInterval(function () {
    if (joined && up && !D.hidden) send({ t: 'p' });
    render();
  }, 3000);
  W.addEventListener('resize', fit); W.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
  D.addEventListener('visibilitychange', function () { if (!D.hidden) { net.kick(); wake(); barBase++; if (joined && up) send({ t: 'p' }); render(); } });
  W.addEventListener('pagehide', function () { if (joined && S && S.ph === 'lobby') send({ t: 'x' }); });
  render();
  if (D.fonts && D.fonts.ready && D.fonts.ready.then) D.fonts.ready.then(function () { render(); });      /* مقاسات الكلمات تُعاد بعد اكتمال تحميل الخط */
  W.__player = { state: function () { return S; }, id: pid };
}

/* ---------- صفحة الاختيار: هاتف فتح الرابط بلا رمز ---------- */
function startChooser() {
  D.documentElement.className += ' ph';
  var app = $('app'), dev = (DEV ? '&dev=' + encodeURIComponent(DEV) : '') + (LGSET ? '&l=' + LG : '');      /* اللغة المختارة تبقى في الرابط، فتعمل ولو رفض المتصفح حفظها */
  /* صفحة البداية لكل جهاز (طلب المالك): لاعب أو شاشة عرض. الهاتف يبدأ ببطاقة اللاعب، والشاشة الكبيرة ببطاقة العرض */
  var small = Math.min(W.innerWidth || 9999, W.innerHeight || 9999) < 600 && (('ontouchstart' in W) || (navigator.maxTouchPoints > 0));
  var play = '<div class="hcard"><h2 class="dsp">' + tr('لاعب') + '</h2><p class="dim">' + tr('اكتب رمز الغرفة الظاهر على شاشة اللعبة.') + '</p>' + '<form class="joinf" id="cf"><input id="rc" type="text" maxlength="5" autocomplete="off" autocapitalize="characters" dir="ltr" placeholder="K7QMX">' + '<button class="btn big" type="submit">' + tr('انضم كلاعب') + '</button></form></div>';
  var show = '<div class="hcard"><h2 class="dsp">' + tr('شاشة العرض') + '</h2><p class="dim">' + tr('هذا الجهاز يعرض الأسئلة والنتائج للجميع: تلفزيون أو آيباد أو حاسوب.') + '</p>' + '<button type="button" class="btn big alt" id="astv">' + tr('افتح شاشة العرض') + '</button></div>';
  app.innerHTML = '<div class="phone home"><div class="mid"><h1 class="dsp big">' + GAME + '</h1><p>' + tr('شاشة واحدة يراها الجميع، وكل لاعب يكبس من هاتفه.') + '</p>' + (small ? play + show : show + play) + ('<button type="button" class="link lgl" id="lgc" aria-label="' + tr('تغيير اللغة') + '">' + GLOBE + '<b>') + esc(lgName(LG)) + '</b></button></div></div>';
  $('cf').addEventListener('submit', function (e) {
    var v = String($('rc').value || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    e.preventDefault();
    if (!CODE_RE.test(v)) { $('rc').className = 'err'; return; }
    W.location.href = W.location.pathname + '?r=' + v + dev;
  });
  $('astv').addEventListener('click', function () { W.location.href = W.location.pathname + '?tv=1' + dev; });
  $('lgc').addEventListener('click', function () { W.location.href = lgUrl('ask'); });
  fitAll(app); W.addEventListener('resize', function () { fitAll(app); });
  if (D.fonts && D.fonts.ready && D.fonts.ready.then) D.fonts.ready.then(function () { fitAll(app); });      /* الخط يكتمل تحميله بعد الرسم الأول، وبه يتغير عرض الكلمات */
  if (!small) try { $('astv').focus(); } catch (e) {}      /* تلفزيون بجهاز تحكم: زر «موافق» يفتح شاشة العرض */
}

/* ---------- شاشة اللغة: أول ما يظهر على رابط شاشة العرض وعلى صفحة البداية إن لم تُختر لغة على هذا الجهاز (طلب المالك) ----------
   كل لغة باسمها بلغتها، فلا تحتاج الشاشة نفسها إلى لغة. الاختيار يُحفظ على الجهاز ثم تُحمَّل الصفحة به. */
function startLang() {
  D.documentElement.className += ' ph';
  /* ترتيب الأزرار ثابت مهما كانت لغة الصفحة (العربية أعلى اليمين والإنجليزية أعلى اليسار). التحديد يبدأ عند اللغة المختارة من قبل،
     وإلا فعند لغة الجهاز إن كانت من لغات اللعبة، وإلا فعند الإنجليزية. */
  var app = $('app'), h = '<div class="phone home"><div class="mid lgs"><div class="lgi">' + GLOBE + '</div><div class="lgg" dir="rtl">', i, c, pre = LGSET || navLang() || 'en';
  for (i = 0; i < LANGS.length; i++) {
    c = LANGS[i][0];
    h += '<button type="button" class="btn big' + (c === pre ? ' on' : '') + '" data-l="' + c + '" lang="' + c + '" dir="' + (c === 'ar' ? 'rtl' : 'ltr') + '">' + LANGS[i][1] + '</button>';
  }
  app.innerHTML = h + '</div></div></div>';
  app.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== app && !(t.getAttribute && t.getAttribute('data-l'))) t = t.parentNode;
    if (t && t !== app) setLang(t.getAttribute('data-l'));
  });
  try { (app.querySelector('.btn.on') || app.querySelector('.btn')).focus(); } catch (e) {}      /* تلفزيون بجهاز تحكم: الأسهم تنتقل بين اللغات و«موافق» يختار */
}

/* ---------- فحص الاتصال بالخوادم (?diag=1) ---------- */
function startDiag() {
  D.documentElement.className += ' ph';
  var app = $('app'), h = ('<div class="phone"><div class="mid diag"><h1 class="dsp">' + tr('فحص الاتصال') + '</h1>'), i;
  function nm(n) { return (n + 1) + ' ' + RELAYS[n].u.replace(/^wss?:\/\//, ''); }
  for (i = 0; i < RELAYS.length; i++) h += '<p id="dg' + i + '" dir="ltr">' + esc(nm(i)) + ' : …</p>';
  app.innerHTML = h + '<p class="dim" dir="' + (RTL ? 'rtl' : 'ltr') + '">' + tr('الإصدار') + ' <span dir="ltr">' + esc(BUILD) + '</span></p></div></div>';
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
/* مباراة أو غرفة فيها لاعبون محفوظة على هذا الجهاز: الرابط المجرد يكملها شاشةَ عرض كما كان، فلا يقطعها تحديث الصفحة */
function liveHost() {
  var s = load(SK + 'host');
  return !!(s && s.ver === PROTO && s.at && Date.now() - s.at < 6 * 3600 * 1000 && (s.dev || null) === DEV && s.players && (s.players.length || (s.ph && s.ph !== 'lobby')));
}
function boot() {
  var r = qp('r');
  if (qp('diag')) { startDiag(); return; }
  if (r) { startPlayer(r); return; }
  if (!LGSET || LGASK) { startLang(); return; }      /* اللغة أولاً */
  if (qp('tv') || liveHost()) startHost(); else startChooser();
}
