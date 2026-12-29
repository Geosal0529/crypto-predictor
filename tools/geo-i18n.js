// Builds src/geo-i18n.js: the names of the game's countries and capitals in English, Swedish, German, French and Spanish.
//   country names: Unicode CLDR (through Intl.DisplayNames of the Node that runs this script), with the overrides below
//   capitals:      tools/geo-caps.txt (written by hand, checked against the lists named in docs/CONTENT_LICENSES.md)
// Run: node tools/geo-i18n.js      (prints what it wrote; fails if a country of src/data-geo.js has no ISO code)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'src/data-geo.js'), 'utf8');
const rows = src.match(/var COUNTRIES = \[([\s\S]*?)\];/)[1].match(/'[^']+'/g).map(r => r.slice(1, -1).split('|'));
const LG = ['en', 'sv', 'de', 'fr', 'es'];
// Arabic name in the game -> ISO 3166 code, where the game's short name differs from the CLDR Arabic name
const MAN = { 'فرنسا': 'FR', 'روسيا': 'RU', 'صربيا': 'RS', 'بوركينا فاسو': 'BF', 'بريطانيا': 'GB', 'الدنمارك': 'DK', 'المجر': 'HU', 'بيلاروسيا': 'BY', 'السعودية': 'SA', 'الإمارات': 'AE',
  'ميانمار': 'MM', 'المالديف': 'MV', 'فلسطين': 'PS', 'الكونغو الديمقراطية': 'CD', 'مالاوي': 'MW', 'أوروغواي': 'UY' };
// names that differ from CLDR on purpose: the everyday short name, as the Arabic side of the game uses
const OVER = {
  TR: { en: 'Turkey' },
  PS: { en: 'Palestine', sv: 'Palestina', de: 'Palästina', fr: 'Palestine', es: 'Palestina' },
  CD: { en: 'DR Congo', de: 'DR Kongo', fr: 'RD Congo', es: 'RD del Congo' },
  CI: { en: 'Ivory Coast', de: 'Elfenbeinküste', es: 'Costa de Marfil' },
  BA: { en: 'Bosnia and Herzegovina' },
  BN: { de: 'Brunei' }
};
const ar = new Intl.DisplayNames(['ar'], { type: 'region' });
const norm = x => x.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^ال/, '').replace(/\s+/g, ' ').trim();
const by = {};
// codes that CLDR still names but ISO 3166 has withdrawn (East Germany, South Yemen, Rhodesia, Zaire and the like): never chosen
const DEAD = ['AN', 'BU', 'CS', 'DD', 'DY', 'FX', 'HV', 'NH', 'RH', 'SU', 'TP', 'UK', 'VD', 'YD', 'YU', 'ZR', 'NT', 'QO', 'EU', 'EZ', 'UN', 'ZZ', 'XA', 'XB', 'IC', 'EA', 'CP', 'DG', 'AC', 'TA', 'CQ'];
for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) { const c = String.fromCharCode(a, b); try { const n = ar.of(c); if (n && n !== c && DEAD.indexOf(c) < 0) by[norm(n)] = c; } catch (e) {} }
const DN = LG.map(l => new Intl.DisplayNames([l], { type: 'region' }));
const caps = {};
fs.readFileSync(path.join(__dirname, 'geo-caps.txt'), 'utf8').split('\n').filter(Boolean).forEach(l => { const f = l.split('|'); if (f.length !== 6) throw new Error('bad capitals row: ' + l); caps[f[0]] = f.slice(1); });
const out = [], seen = {};
rows.forEach(r => {
  const cc = MAN[r[0]] || by[norm(r[0])];
  if (!cc || seen[cc]) throw new Error('no ISO code, or a code twice, for ' + r[0] + ' (' + cc + ')');
  seen[cc] = 1;
  const names = LG.map((l, i) => (OVER[cc] && OVER[cc][l]) || DN[i].of(cc));
  const cap = r[1] && caps[cc] ? caps[cc] : null;      // no capital question in Arabic, or none in the other languages
  out.push("'" + r[0] + "': ['" + cc + "', '" + names.join('|').replace(/'/g, '’') + "'" + (cap ? ", '" + cap.join('|').replace(/'/g, '’') + "'" : '') + ']');
});
const unused = Object.keys(caps).filter(c => !seen[c]);
if (unused.length) throw new Error('capitals for countries the game does not have: ' + unused.join(' '));
const head = "/* أسماء بلدان اللعبة وعواصمها بالإنجليزية والسويدية والألمانية والفرنسية والإسبانية (بهذا الترتيب)، والمفتاح الاسم العربي كما في COUNTRIES.\n" +
  "   هذا الملف يولّده tools/geo-i18n.js ولا يُعدَّل باليد: أسماء البلدان من Unicode CLDR " + process.versions.cldr + "، والعواصم من tools/geo-caps.txt.\n" +
  "   بلد بلا عواصم هنا: لا يُسأل عن عاصمته في هذه اللغات. */\n";
const foot = "/* اسم البلد وعاصمته باللغة الفعّالة (LI من i18n.js: ‎-1 للعربية). capX يعيد '' إن لم تكن للبلد عاصمة تُسأل في هذه اللغة */\n" +
  "function ctryX(ar) { var g = GEOX[ar]; return LI < 0 || !g ? ar : g[1].split('|')[LI]; }\n" +
  "function capX(ar) { var g = GEOX[ar]; return g && g[2] ? g[2].split('|')[LI] : ''; }\n";
fs.writeFileSync(path.join(root, 'src/geo-i18n.js'), head + 'var GEOX = {\n' + out.join(',\n') + '\n};\n' + foot);
console.log('countries', out.length, 'with capitals', out.filter(x => x.split("', '").length > 2).length, 'CLDR', process.versions.cldr);
