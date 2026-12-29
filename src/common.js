/* ---------- أدوات مشتركة ---------- */
var D = document, W = window;
function $(id) { return D.getElementById(id); }
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
  });
}
function rnd(n) { return Math.floor(Math.random() * n); }
function pick(a) { return a[rnd(a.length)]; }
function shuffle(a) {
  var b = a.slice(), i, j, t;
  for (i = b.length - 1; i > 0; i--) { j = rnd(i + 1); t = b[i]; b[i] = b[j]; b[j] = t; }
  return b;
}
function load(k) { try { var s = W.localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function save(k, v) { try { W.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function qp(name) {
  var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(W.location.search);
  return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : null;
}
function setHTML(el, html) { if (el && el._h !== html) { el._h = html; el.innerHTML = html; } }
function initial(n) {
  n = String(n || '').replace(/^\s+/, '');
  if (!n) return RTL ? '؟' : '?';
  var c = n.charCodeAt(0);
  return (c >= 0xD800 && c <= 0xDBFF) ? n.substr(0, 2) : n.charAt(0);
}
/* ---------- ثوابت اللعبة ---------- */
var GLOBE = '<svg class="glb" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3.2"><circle cx="24" cy="24" r="20"/><ellipse cx="24" cy="24" rx="8.5" ry="20"/><path d="M4 24h40M7.6 13.5h32.8M7.6 34.5h32.8"/></g></svg>';      /* رمز اللغة */
var GAME = RTL ? 'مين الأسرع؟' : APP;      /* اسم اللعبة كما يظهر: العربي بالعربية، والإنجليزي (APP في i18n.js) في غيرها */
var NS = 'mq2/';        /* مساحة أسماء الإصدار 2 من بروتوكول الرسائل: لا تتقاطع مع صفحات الإصدار الأول */
var SK = 'mq2.';         /* بادئة مفاتيح التخزين المحلي (النسخة المستقرة والمعاينة على النطاق نفسه) */
/* خوادم ترحيل عامة مجانية (MQTT عبر WebSocket). تُستخدم كلها معاً، ويكفي أن يعمل واحد منها.
   الأول على المنفذ 443 فيعمل حتى على الشبكات التي تحجب المنافذ غير المعتادة. */
var RELAYS = [
  { u: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public' },
  { u: 'wss://broker.hivemq.com:8884/mqtt' },
  { u: 'wss://broker.emqx.io:8084/mqtt' },
  { u: 'wss://test.mosquitto.org:8081/' }
];
var DEV = qp('dev');     /* للاختبار المحلي فقط: ?dev=ws://127.0.0.1:1884,ws://127.0.0.1:1886 */
if (DEV && /^(wss?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?)(,wss?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?)*$/.test(DEV)) {
  RELAYS = [];
  (function () { var a = DEV.split(','), i; for (i = 0; i < a.length; i++) RELAYS.push({ u: a[i] }); })();
} else DEV = null;
var SPEED = DEV ? (parseFloat(qp('fast')) || 1) : 1;   /* تسريع المؤقتات في الاختبارات المحلية فقط */
var COLORS = ['#e8472b', '#f4b62b', '#4fb8d1', '#6fcf7f', '#b490f0', '#ff93b2', '#7d97ff', '#f59a5c', '#c8dd5a', '#d9c6a5'];
var LETTERS = RTL ? ['أ', 'ب', 'ج', 'د'] : ['A', 'B', 'C', 'D'];
var CODE_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   /* بلا 0 و O و 1 و I حتى لا تلتبس */
var CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/;
function newCode() { var s = '', i; for (i = 0; i < 5; i++) s += CODE_ALPHA.charAt(rnd(CODE_ALPHA.length)); return s; }
function points(n) { return TN('pts', n); }
function sc(n) { return n < 0 ? '\u202A\u2212' + (-n) + '\u202C' : String(n); }   /* الناقص يبقى على يسار الرقم داخل النص العربي */
function avHTML(c, name) { return '<span class="av' + (c >= COLORS.length ? ' sq' : '') + '" style="background:' + COLORS[c % COLORS.length] + '">' + esc(initial(name)) + '</span>'; }
/* شريط الوقت: حركة واحدة متصلة ينفذها المتصفح نفسه من النسبة الحالية إلى نهايتها، بدل تحديث العرض عشر مرات في الثانية */
function setBar(el, from, to, ms, run) {
  var s = el.style;
  s.webkitTransition = 'none'; s.transition = 'none';
  s.webkitTransform = s.transform = 'scaleX(' + Math.max(0, Math.min(1, from)).toFixed(4) + ')';
  if (!run || !(ms > 0)) return;
  void el.offsetWidth;
  s.webkitTransition = '-webkit-transform ' + Math.round(ms) + 'ms linear'; s.transition = 'transform ' + Math.round(ms) + 'ms linear';
  s.webkitTransform = s.transform = 'scaleX(' + to + ')';
}
function topicS(room) { return NS + room + '/s'; }
function topicC(room) { return NS + room + '/c'; }
function topicY(room) { return NS + room + '/y'; }      /* «أسئلتنا»: قائمة أسئلة الأهل من شاشة العرض إلى هاتف القائد */
function rankOf(ps, id) {           /* ps: [[id,name,score,...]] */
  var i, mine = null, r = 1;
  for (i = 0; i < ps.length; i++) if (ps[i][0] === id) mine = ps[i][2];
  if (mine === null) return 0;
  for (i = 0; i < ps.length; i++) if (ps[i][2] > mine) r++;
  return r;
}
var ORD = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];

/* ---------- رمز QR كـ SVG ---------- */
function qrSvg(text) {
  var q, n, r, c, d = '';
  try { q = qrcode(0, 'M'); q.addData(text); q.make(); } catch (e) { return ''; }
  n = q.getModuleCount();
  for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
  return '<svg viewBox="-1 -1 ' + (n + 2) + ' ' + (n + 2) + '" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><path fill="#0d1f24" d="' + d + '"/></svg>';
}

/* ---------- أصوات بسيطة ---------- */
var AC = null;
function audioOn() {
  try {
    if (!AC) { var C = W.AudioContext || W.webkitAudioContext; if (C) AC = new C(); }
    if (AC && AC.state === 'suspended' && AC.resume) AC.resume();
  } catch (e) {}
  return !!(AC && AC.state === 'running');
}
function tone(f, at, dur, type, vol) {
  var o, g, t;
  if (!AC || AC.state !== 'running') return;
  try {
    t = AC.currentTime + at; o = AC.createOscillator(); g = AC.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol || 0.18, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) {}
}
function beep(k) {
  if (k === 'reopen') { tone(880, 0, 0.1, 'sine', 0.14); tone(1175, 0.11, 0.14, 'sine', 0.14); return; }
  if (k === 'buzz') { tone(196, 0, 0.35, 'sawtooth', 0.22); tone(294, 0, 0.35, 'square', 0.1); }
  else if (k === 'ok') { tone(523, 0, 0.14, 'triangle'); tone(659, 0.12, 0.14, 'triangle'); tone(784, 0.24, 0.3, 'triangle'); }
  else if (k === 'bad') { tone(220, 0, 0.2, 'sawtooth', 0.16); tone(160, 0.18, 0.4, 'sawtooth', 0.16); }
  else if (k === 'open') { tone(880, 0, 0.12, 'sine', 0.14); }
  else if (k === 'join') { tone(660, 0, 0.1, 'sine', 0.1); tone(990, 0.08, 0.12, 'sine', 0.1); }
  else if (k === 'tick') { tone(1200, 0, 0.05, 'square', 0.05); }
  /* نغمة السؤال الذهبي: ثلاث درجات صاعدة ثم تآلف يرنّ طويلاً. أعلى من بقية أصوات اللعبة وأطول منها، وتُعزف والموسيقى صامتة (القياس في test/sound.js) */
  else if (k === 'gold') { tone(659, 0, 0.2, 'triangle', 0.3); tone(784, 0.15, 0.2, 'triangle', 0.3); tone(988, 0.3, 0.2, 'triangle', 0.3); tone(1319, 0.45, 2, 'triangle', 0.3); tone(659, 0.45, 2, 'triangle', 0.15); tone(523, 0.45, 2, 'sine', 0.18); }
  else if (k === 'win') { tone(523, 0, 0.15, 'triangle'); tone(659, 0.15, 0.15, 'triangle'); tone(784, 0.3, 0.15, 'triangle'); tone(1046, 0.45, 0.6, 'triangle', 0.22); }
}
