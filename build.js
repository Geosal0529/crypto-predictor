// Assembles the single-file game: fonts + CSS + QR library + game code -> index.html
const fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
const acorn = require('acorn');

// Build label shown in the TV lobby and on the diagnostics page: package version + the source commit ("+" = uncommitted source changes).
let rev = '';
try {
  const git = c => execSync('git ' + c, { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  rev = git('rev-parse --short HEAD') + (git('status --porcelain -- src build.js package.json') ? '+' : '');
} catch (e) { rev = ''; }
const BUILD = require('./package.json').version + (rev ? ' (' + rev + ')' : '');
const R = p => fs.readFileSync(path.join(__dirname, p), 'utf8');
const B64 = p => fs.readFileSync(path.join(__dirname, 'node_modules', p)).toString('base64');

const AR = 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC';
const LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const face = (fam, w, file, range) =>
  `@font-face{font-family:'${fam}';font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${B64(file)}) format('woff2');unicode-range:${range}}`;
const fonts = [
  face('Lalezar', 400, '@fontsource/lalezar/files/lalezar-arabic-400-normal.woff2', AR),
  face('Lalezar', 400, '@fontsource/lalezar/files/lalezar-latin-400-normal.woff2', LA),
  face('Alexandria', 500, '@fontsource/alexandria/files/alexandria-arabic-500-normal.woff2', AR),
  face('Alexandria', 500, '@fontsource/alexandria/files/alexandria-latin-500-normal.woff2', LA),
  face('Alexandria', 800, '@fontsource/alexandria/files/alexandria-arabic-800-normal.woff2', AR),
  face('Alexandria', 800, '@fontsource/alexandria/files/alexandria-latin-800-normal.woff2', LA)
].join('\n');

let css = R('src/style.css');
{ // inline custom properties: older TV browsers have no var() support
  const vars = {}; const root = css.match(/:root\{([^}]*)\}/);
  root[1].split(';').forEach(d => { const m = d.match(/^\s*--([\w-]+)\s*:\s*(.+)$/); if (m) vars[m[1]] = m[2].trim(); });
  css = css.replace(/var\(--([\w-]+)\)/g, (all, n) => { if (!(n in vars)) throw new Error('unknown css var ' + n); return vars[n]; });
  if (/var\(/.test(css)) throw new Error('var() left in css');
}
const qr = R('node_modules/qrcode-generator/dist/qrcode.js');
const parts = ['i18n.js', 'lang-ui.js', 'lang-q.js', 'geo-i18n.js', 'common.js', 'engine.js', 'mq.js', 'data-geo.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js', 'music.js', 'host.js', 'player.js'].map(f => '/* ===== ' + f + ' ===== */\n' + R('src/' + f));
const js = '(function () {\n"use strict";\nvar BUILD = ' + JSON.stringify(BUILD) + ';\n' + parts.join('\n') + '\nboot();\n})();';

// The game code must stay plain ES5 so that older smart-TV browsers can parse it.
for (const [name, src] of [['game', js], ['qrcode', qr]]) {
  try { acorn.parse(src, { ecmaVersion: 5 }); } catch (e) { console.error('ES5 check failed in ' + name + ': ' + e.message); process.exit(1); }
}
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0e3b43">
<meta name="build" content="${BUILD}">
<title>مين الأسرع؟ مسابقة جماعية على التلفزيون</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='34' r='26' fill='%238e2513'/%3E%3Ccircle cx='32' cy='29' r='26' fill='%23e8472b' stroke='%230d1f24' stroke-width='4'/%3E%3C/svg%3E">
<style>
${fonts}
${css}
</style>
</head>
<body>
<div id="app"><p style="padding:2em;text-align:center">جارٍ التحميل…</p></div>
<noscript><p style="padding:2em;text-align:center">هذه اللعبة تحتاج إلى تشغيل JavaScript في المتصفح.</p></noscript>
<script>
${safe(qr)}
</script>
<script>
${safe(js)}
</script>
</body>
</html>
`;
const out = process.argv[2] || path.join(__dirname, 'dist/index.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('built', BUILD, out, (html.length / 1024).toFixed(0) + ' KB (chars)', (Buffer.byteLength(html) / 1024).toFixed(0) + ' KB (bytes)');
