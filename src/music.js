/* ---------- موسيقى الأسئلة ----------
   تُولَّد في المتصفح بمذبذبات Web Audio: لا ملفات صوت ولا عينات ولا لحن منقول.
   «think»: إيقاع تحميسي أثناء فتح السؤال، يشتد في الثواني الأخيرة (lvl > 0).
   «ans»: نبض ترقّب أثناء إجابة صاحب الحق، ترتفع نغمته كلما اقتربت نهاية المهلة (lvl من 0 إلى 1).
   تعمل على شاشة العرض فقط، وتُجدوَل قبل موعدها بقليل على ساعة الصوت نفسها فلا يهتز الإيقاع إذا تأخرت الصفحة. */
var MUS = (function () {
  var BPM = 126, STEP = 60 / BPM / 4, AHEAD = 0.18, VOL = 1.1;
  var ROOT = [146.83, 116.54, 174.61, 130.81];                  /* ري الصغير ثم سي♭ ثم فا ثم دو */
  var THIRD = [3, 4, 4, 4];
  var BASS = [1, 0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 2, 0, 0];   /* 1 القرار، 2 جوابه */
  var ARP = [0, 7, 12, 15, 7, 12, 15, 19];
  var ctx = null, bus = null, bassF = null, noise = null, timer = null, mode = '', lvl = 0, step = 0, next = 0, errs = 0, hp = 0;

  function prep() {
    var n, d, i, r;
    if (!AC) return false;
    if (ctx === AC && bus) return true;
    ctx = AC; bus = AC.createGain(); bus.gain.value = 0.0001;
    try {          /* ضاغط يرفع حضور الموسيقى ويمنع قممها من تجاوز الحد حين تتزامن مع أصوات اللعبة */
      n = AC.createDynamicsCompressor(); n.threshold.value = -16; n.knee.value = 6; n.ratio.value = 10; n.attack.value = 0.003; n.release.value = 0.1;
      bus.connect(n); n.connect(AC.destination);
    } catch (e) { bus.connect(AC.destination); }
    bassF = AC.createBiquadFilter(); bassF.type = 'lowpass'; bassF.frequency.value = 700; bassF.connect(bus);
    n = Math.floor(AC.sampleRate * 0.5); noise = AC.createBuffer(1, n, AC.sampleRate); d = noise.getChannelData(0);
    /* ضجيج بمولّد ثابت البذرة: الصوت نفسه في كل تشغيل، فيُقاس مستواه مرة ويصح دائماً */
    for (i = 0, r = 20261227; i < n; i++) { r = r * 16807 % 2147483647; d[i] = r / 1073741823.5 - 1; }
    hp = 0;
    return true;
  }
  function env(src, out, t, a, d, v) {
    var g = AC.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    src.connect(g); g.connect(out);
  }
  function osc(type, f, t, a, d, v, f2, out) {
    var o = AC.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    env(o, out || bus, t, a, d, v); o.start(t); o.stop(t + a + d + 0.03);
  }
  function hit(t, d, v, hz, type) {
    var s = AC.createBufferSource(), f = AC.createBiquadFilter();
    s.buffer = noise; f.type = type || 'highpass'; f.frequency.value = hz; s.connect(f);
    env(f, bus, t, 0.001, d, v); s.start(t, hp); s.stop(t + d + 0.05); hp = (hp + 0.0731) % 0.3;
  }
  function semi(f, n) { return f * Math.pow(2, n / 12); }

  /* أربعة مقاييس من 16 خطوة: طبلة على كل نبضة، صفقة على الثانية والرابعة، صنج بينها، باص متحرك، وتآلف مفكوك */
  function think(i, t) {
    var bar = (i >> 4) & 3, s = i & 15, r = ROOT[bar], hot = lvl > 0, a;
    if (s % 4 === 0) osc('sine', 150, t, 0.002, 0.15, 0.34, 48);
    if (s === 4 || s === 12) hit(t, 0.1, 0.09, 1500, 'bandpass');
    if (s % 4 === 2) hit(t, 0.045, 0.06, 7000);
    if (hot && s % 2 === 1) hit(t, 0.025, 0.04, 8500);
    if (BASS[s]) osc('sawtooth', r / 2 * BASS[s], t, 0.004, 0.14, 0.28, 0, bassF);
    if (s % 2 === 0) {
      a = ARP[s >> 1]; if (a === 15) a = 12 + THIRD[bar];
      osc('triangle', semi(r * 2, a), t, 0.003, 0.11, 0.1);
      if (hot) osc('square', semi(r * 4, a), t, 0.003, 0.06, 0.02);
    }
  }
  /* نبض قلب وتكّات ساعة، وخامسة على «لا» ترتفع نصف درجة ثلاث مرات */
  function answer(i, t) {
    var s = i & 15, f = semi(220, lvl > 0.75 ? 3 : lvl > 0.45 ? 2 : lvl > 0.2 ? 1 : 0);
    if (s % 8 === 0 || s % 8 === 3) osc('sine', 120, t, 0.002, 0.16, 0.3, 50);
    if (s % 2 === 0) {
      if (s % 8) hit(t, 0.02, 0.045, 6000);            /* لا تكّة فوق نبضة القلب: كانت ترفع قمة الصوت بمقدار يتغير من تشغيل إلى آخر */
      osc('triangle', f, t, 0.004, 0.09, 0.07 + 0.04 * lvl); osc('triangle', f * 1.5, t, 0.004, 0.09, 0.045 + 0.025 * lvl);
    }
  }
  function tick() {
    var t;
    if (!mode || !AC || AC.state !== 'running') return;
    t = AC.currentTime; if (next < t + 0.02) next = t + 0.02;
    while (next < t + AHEAD) {
      try { (mode === 'ans' ? answer : think)(step, next); } catch (e) { errs++; }
      step = (step + 1) % 64; next += STEP;
    }
  }
  /* m: '' أو 'think' أو 'ans'. الانتقال بين نغمتين يمر بلحظة صمت حتى ينقضي ما جُدول من الأولى. */
  function set(m, u) {
    var t, was = mode;
    lvl = u || 0;
    if (m === mode) return;
    if (!AC || AC.state !== 'running' || !prep()) { mode = ''; return; }
    t = AC.currentTime; mode = m;
    try {
      bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(was ? VOL : 0.0001, t);
      if (!m) bus.gain.linearRampToValueAtTime(0.0001, t + 0.08);
      else if (was) { bus.gain.linearRampToValueAtTime(0.0001, t + 0.03); bus.gain.setValueAtTime(0.0001, t + AHEAD + 0.02); bus.gain.linearRampToValueAtTime(VOL, t + AHEAD + 0.06); }
      else bus.gain.linearRampToValueAtTime(VOL, t + 0.05);
    } catch (e) {}
    if (m) { step = 0; next = t + (was ? AHEAD + 0.03 : 0.05); if (!timer) timer = setInterval(tick, 50); tick(); }
    else if (timer) { clearInterval(timer); timer = null; }
  }
  /* للاختبار: جدولة خطوة واحدة مباشرة على السياق الحالي (يصلح مع OfflineAudioContext) */
  function raw(m, i, t, u) { if (!prep()) return; bus.gain.value = VOL; lvl = u || 0; (m === 'ans' ? answer : think)(i, t); }
  return { set: set, mode: function () { return mode; }, errs: function () { return errs; }, raw: raw, STEP: STEP };
})();
