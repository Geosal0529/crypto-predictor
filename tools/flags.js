// Builds src/data-flags.js: the flag drawing of each country of the game, from the npm package flag-icons (MIT), set 4x3.
//   npm install flag-icons   (anywhere)   then   node tools/flags.js <path to node_modules/flag-icons>
// A flag is left out when its drawing is larger than MAX bytes (coats of arms with thousands of points), or when it is listed in SKIP.
// The file it writes is kept in the repository, so building the game does not need the package.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const pkgDir = process.argv[2];
if (!pkgDir || !fs.existsSync(path.join(pkgDir, 'package.json'))) { console.error('usage: node tools/flags.js <path to node_modules/flag-icons>'); process.exit(1); }
const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8')), licence = fs.readFileSync(path.join(pkgDir, 'LICENSE'), 'utf8').trim();
const MAX = 10000;
const SKIP = { NP: 'not a rectangle: the drawing has no background', AF: 'two flags are in use; none is shown' };
const read = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const GEOX = new Function(read('geo-i18n.js').replace(/function ctryX[\s\S]*/, '') + ';return GEOX;')();
const COUNTRIES = new Function(read('data-geo.js') + ';return COUNTRIES;')().map(x => x.split('|'));
const out = [], left = [];
let bytes = 0;
COUNTRIES.forEach(r => {
  const ar = r[0], iso = GEOX[ar][0], file = path.join(pkgDir, 'flags/4x3', iso.toLowerCase() + '.svg');
  if (SKIP[iso]) { left.push(iso + ' (' + SKIP[iso] + ')'); return; }
  if (!fs.existsSync(file)) { left.push(iso + ' (no drawing)'); return; }
  const src = fs.readFileSync(file, 'utf8');
  if (src.length > MAX) { left.push(iso + ' (' + src.length + ' bytes)'); return; }
  const m = /^\s*<svg([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(src);
  if (!m) throw new Error('unexpected file: ' + file);
  // the root tag must carry nothing but the namespace, the id and the 640x480 view box: the game draws the inside in its own <svg viewBox="0 0 640 480">
  const attrs = m[1].replace(/\s+xmlns(:xlink)?="[^"]*"/g, '').replace(/\s+id="[^"]*"/, '').trim();
  if (attrs !== 'viewBox="0 0 640 480"') throw new Error(iso + ': unexpected root attributes: ' + attrs);
  const body = m[2].replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
  if (/<(script|image|foreignObject|style|text)\b/i.test(body) || /\son\w+=/i.test(body) || /href="(?!#)/.test(body)) throw new Error(iso + ': the drawing holds something other than shapes');
  out.push([ar, body]); bytes += body.length;
});
const js = '/* ---------- رسوم أعلام البلدان (أسئلة الأعلام) ----------\n' +
  '   مولَّد بالأداة tools/flags.js من الحزمة ' + pkg.name + ' ' + pkg.version + ' (المجموعة 4x3)، ولا يُعدَّل باليد. المفتاح اسم البلد كما في COUNTRIES، والقيمة ما بداخل <svg viewBox="0 0 640 480">.\n' +
  '   لم تُؤخذ: ' + left.join('، ') + '.\n\n' +
  '   The flag drawings in this file are taken unchanged (white space removed) from ' + pkg.name + ' ' + pkg.version + ', https://github.com/lipis/flag-icons\n\n' +
  licence.split('\n').map(l => '   ' + l).join('\n') + '\n*/\n' +
  'var FLAGS = {\n' + out.map(o => JSON.stringify(o[0]) + ': ' + JSON.stringify(o[1])).join(',\n') + '\n};\n';
fs.writeFileSync(path.join(root, 'src/data-flags.js'), js);
console.log(out.length + ' flags, ' + (bytes / 1024).toFixed(0) + ' KB; left out: ' + left.join(', '));
