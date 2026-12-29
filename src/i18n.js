/* ---------- اللغات ----------
   لغة واحدة لكل تحميل صفحة: من ‎?l=‎ في الرابط (رابط QR يحملها)، ثم مما حُفظ على هذا الجهاز. تغيير اللغة يحفظها ويعيد تحميل الصفحة.
   العربية هي المصدر: النص العربي يبقى في الكود، و tr() تعيده كما هو حين اللغة عربية، وترجمته من جداول lang-*.js في غيرها.
   هذا الملف أول ما يُحمَّل، فلا يعتمد على غيره. */
var APP = 'Buzz IQ';      /* الاسم الإنجليزي للعبة (اسم عمل إلى أن يقرر المالك): يظهر في اللغات غير العربية وفي عنوان الصفحة */
var LANGS = [['ar', 'العربية'], ['en', 'English'], ['sv', 'Svenska'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español']];
var LGK = ['ar', 'en', 'sv', 'de', 'fr', 'es'];
var LGSTORE = 'mq2.lang';
function lgParam() { var m = /[?&]l=([a-z]{2})(&|#|$)/.exec(window.location.search); return m && LGK.indexOf(m[1]) >= 0 ? m[1] : ''; }
function lgSaved() { var v = ''; try { v = JSON.parse(window.localStorage.getItem(LGSTORE) || '""'); } catch (e) { v = ''; } return LGK.indexOf(v) >= 0 ? v : ''; }
/* LGSET: اللغة التي اختيرت لهذا الجهاز ('' إن لم تُختر بعد). في الاختبار المحلي (‎?dev=‎) العربية بلا سؤال، إلا مع ‎lang=ask‎ */
var LGASK = /[?&]lang=ask(&|#|$)/.test(window.location.search);
var LGSET = lgParam() || lgSaved() || (/[?&]dev=/.test(window.location.search) && !LGASK ? 'ar' : '');
var LG = LGSET || 'ar';
var LI = LGK.indexOf(LG) - 1;      /* عمود الترجمة في جداول X: ‎-1 للعربية */
var RTL = LG === 'ar';
var LX = {};                       /* النص العربي ← ترجمته باللغة الفعّالة */
function X(ar, en, sv, de, fr, es) { if (LI >= 0) LX[ar] = arguments[LI + 1]; }
function tr(s) { var d; if (LI < 0) return s; d = LX[s]; return d === undefined ? s : d; }
/* قالب: TF('السؤال {0} من {1}', 3, 20). القيم لا تُفحص ثانية، فاسم لاعب فيه {1} يبقى كما هو */
function TF(s) { var a = arguments; return tr(s).replace(/\{(\d)\}/g, function (m, i) { return a[+i + 1]; }); }
/* عبارات العدد: العربية بقواعدها (مفرد، مثنى، جمع، تمييز) في NAR، وغيرها مفرد وجمع في جداول XN */
var NAR = {
  pts: function (n) { return n + (n >= 3 && n <= 10 ? ' نقاط' : ' نقطة'); },
  sec: function (n) { return n === 1 ? 'ثانية' : n === 2 ? 'ثانيتين' : n + (n <= 10 ? ' ثوانٍ' : ' ثانية'); },
  secs: function (n) { return n + (n >= 3 && n <= 10 ? ' ثوانٍ' : ' ثانية'); },
  others: function (k) { return k === 1 ? 'ولاعب آخر' : k === 2 ? 'ولاعبان آخران' : k <= 10 ? 'و' + k + ' لاعبين آخرين' : 'و' + k + ' لاعباً آخر'; },
  games: function (n) { return n + ' مباراة'; }
};
var NXT = {};
function XN(key, en, sv, de, fr, es) { if (LI >= 0) NXT[key] = arguments[LI + 1]; }
function one(n) { n = Math.abs(n); return LG === 'fr' ? n < 2 : n === 1; }      /* الفرنسية: 0 و1 مفرد */
/* رصيد يُكتب بعده «نقطة» داخل جملة: في غير العربية تُختار جملة المفرد حين يكون العدد مفرداً في تلك اللغة (1، و0 بالفرنسية) */
function PL1(n) { return LI >= 0 && one(n); }
function TN(key, n) { var f; if (LI < 0) return NAR[key](n); f = NXT[key]; return f ? (one(n) ? f[0] : f[1]).replace('{0}', n) : String(n); }
/* رابط هذه الصفحة نفسها بلغة أخرى (أو بسؤال اللغة: ask) */
function lgUrl(code) {
  var q = window.location.search.replace(/([?&])(l=[a-z]{2}|lang=ask)(?=&|$)/g, '$1').replace(/&&+/g, '&').replace(/[?&]+$/, '').replace(/^\?&/, '?');
  return window.location.pathname + (q && q !== '?' ? q + '&' : '?') + (code === 'ask' ? 'lang=ask' : 'l=' + code);
}
/* حفظ اللغة وإعادة تحميل الصفحة بها: تُكتب في الرابط أيضاً، فتعمل ولو رفض المتصفح الحفظ */
function setLang(code) {
  if (LGK.indexOf(code) < 0) return;
  try { window.localStorage.setItem(LGSTORE, JSON.stringify(code)); } catch (e) {}
  window.location.replace(lgUrl(code));
}
function lgName(code) { var i = LGK.indexOf(code); return i < 0 ? code : LANGS[i][1]; }
/* اتجاه الصفحة ولغتها، وورقة الأنماط: البناء يضع ورقتين (يمين إلى يسار، ومعكوستها)، وتُفعَّل هنا ما يوافق اللغة */
try {
  document.documentElement.lang = LG; document.documentElement.dir = RTL ? 'rtl' : 'ltr';
  if (!RTL) {
    document.title = APP;
    (function () { var a = document.getElementById('css-rtl'), b = document.getElementById('css-ltr'); if (a && b) { b.media = 'all'; a.media = 'not all'; } })();
  }
} catch (e) {}
/* المركز في جملة: «الأول» بالعربية، ‎1st‎ بالإنجليزية، ‎1re‎ بالفرنسية، والرقم وحده في الباقي (plats 1, Platz 1, puesto 1) */
function ordR(r) {
  var t = r % 100, u = r % 10;
  if (LI < 0) return ORD[r] || r;
  if (LG === 'en') return r + (t >= 11 && t <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th');
  if (LG === 'fr') return r === 1 ? '1re' : r + 'e';
  return String(r);
}
var QM = RTL ? '؟' : '?';      /* علامة الاستفهام المرسومة داخل صور الأسئلة */
NAR.hrs = function (n) { return n === 1 ? 'ساعة' : n === 2 ? 'ساعتين' : n + ' ساعات'; };
NAR.mins = function (n) { return n + (n <= 10 ? ' دقائق' : ' دقيقة'); };
NAR.abil = function (n) { return ['قدرات', 'قدرة واحدة', 'قدرتان', 'ثلاث قدرات', 'أربع قدرات', 'خمس قدرات'][n] || n + ' قدرات'; };
NAR.dys = function (n) { var m = n % 100; return n + (m >= 3 && m <= 10 ? ' أيام' : m >= 11 ? ' يوماً' : ' يوم'); };
/* النسبة المئوية: 30% بالعربية والإنجليزية، وبمسافة قبل العلامة في السويدية والألمانية والفرنسية والإسبانية */
function PCT(n) { return n + (RTL || LG === 'en' ? '%' : '\u00A0%'); }
/* عدد عشري مكتوب بنقطة: بفاصلة في السويدية والألمانية والفرنسية والإسبانية (‎11,4 s‎) */
function DEC(s) { return RTL || LG === 'en' ? String(s) : String(s).replace('.', ','); }
/* لغة الجهاز إن كانت من لغات اللعبة ('' إن لم تكن): شاشة اللغات تبدأ التحديد عندها */
function navLang() {
  var a = [], i, c;
  try { a = window.navigator.languages && window.navigator.languages.length ? window.navigator.languages : [window.navigator.language || '']; } catch (e) { a = []; }
  for (i = 0; i < a.length; i++) { c = String(a[i] || '').slice(0, 2).toLowerCase(); if (LGK.indexOf(c) >= 0) return c; }
  return '';
}
