// Proofreading aid for the questions of a language: every drawn/written pattern at every degree (R realisations) and every bank item,
// then (1) checks that depend on the values put into a sentence, (2) the list of distinct sentences with digits masked.
//   node tools/i18n-proof.js <lang> [detect|list|opts] [R]
const fs = require('fs');
const SRC = require('path').join(__dirname, '../src/'), read = f => fs.readFileSync(SRC + f, 'utf8');
const QFILES = ['i18n.js', 'lang-ui.js', 'lang-q.js', 'geo-i18n.js', 'common.js', 'engine.js', 'mq.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
const lang = process.argv[2] || 'fr', mode = process.argv[3] || 'detect', R = +(process.argv[4] || 60);
const store = {};
const window = { location: { search: '?l=' + lang, pathname: '/', protocol: 'http:', host: 'x' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, addEventListener() {}, navigator: {} };
const B = new Function('window', 'document', 'navigator', QFILES.map(read).join('\n') + '\nreturn { QB: QB, IQ: IQ };')(window, { documentElement: {}, createElement: () => ({ style: {} }) }, {});
const clean = s => String(s == null ? '' : s).replace(/[\u202A-\u202E\u2066-\u2069\u200E\u200F]/g, '');
const svgText = v => { const out = []; String(v || '').replace(/<text[^>]*>([^<]*)<\/text>/g, (m, t) => { out.push(t); return m; }); String(v || '').replace(/>([^<>]{2,})</g, (m, t) => { if (/[A-Za-zÀ-ÿ]{2,}/.test(t)) out.push(t); return m; }); return out; };
const all = [];      // { tag, part, text }
const add = (tag, q) => {
  [['q', q.q], ['pre', q.pre], ['xp', q.xp], ['why', q.why], ['c', q.c]].forEach(([p, t]) => { if (t) all.push({ tag, part: p, text: clean(t) }); });
  q.o.forEach(o => all.push({ tag, part: 'o', text: clean(o) }));
  svgText(q.vis).concat(svgText(q.rev)).forEach(t => all.push({ tag, part: 'svg', text: clean(t) }));
  if (q.steps) q.steps.forEach(s => all.push({ tag, part: 'step', text: clean(typeof s === 'string' ? s : JSON.stringify(s)) }));
};
B.IQ.list.forEach(e => { for (let t = e.lo; t <= e.hi; t++) for (let r = 0; r < R; r++) add('iq ' + e.pk, B.IQ.gen(e.pk, t)); });
B.QB.items().forEach(it => { for (let r = 0; r < 2; r++) add('bank ' + it.k, B.QB.realize(it)); });
const sent = all.filter(x => x.part !== 'o' && x.part !== 'c');
if (mode === 'detect') {
  const hit = {}, note = (k, x, m) => { (hit[k] = hit[k] || {}); const key = x.tag + ' ' + x.part + ': …' + m; hit[k][key] = (hit[k][key] || 0) + 1; };
  const ctx = (t, i, n) => t.slice(Math.max(0, i - 28), i + n + 28).replace(/\s+/g, ' ');
  const after1 = {}, afterN = {};
  sent.forEach(x => {
    const t = x.text; let m;
    // the word after a number: after 1 (and 0 in French) and after larger numbers
    const re = /(^|[^\d.,:×+\-−=\/])(\d+)[ \u00A0]([A-Za-zÀ-ÿ’'-]+)/g;
    while ((m = re.exec(t))) { const n = +m[2], w = m[3].toLowerCase(); if (n === 1 || (lang === 'fr' && n === 0)) (after1[w] = after1[w] || x.tag + ': ' + ctx(t, m.index, m[0].length)); else if (n >= 2) (afterN[w] = afterN[w] || x.tag + ': ' + ctx(t, m.index, m[0].length)); }
    if (lang === 'fr') {
      const e1 = /\b(de|le|la|que|je|ne|se|ce|me|te|si|jusque|lorsque|puisque)[ \u00A0]([aeiouyhàâéèêëîïôùû][a-zàâéèêëîïôùû]*)/gi;
      while ((m = e1.exec(t))) { if (m[1].toLowerCase() === 'si' && !/^ils?$/i.test(m[2])) continue; note('fr elision', x, ctx(t, m.index, m[0].length)); }
      const e2 = /[^\u00A0 \t\n«(][?!;:]|«[^\u00A0]|[^\u00A0]»|[ \t][?!;:]/g;
      while ((m = e2.exec(t))) { if (/\d:\d/.test(t.slice(m.index, m.index + 4))) continue; note('fr spacing', x, ctx(t, m.index, m[0].length)); }
      const e3 = /\b(à le|à les|de le|de les)\b/gi; while ((m = e3.exec(t))) note('fr contraction', x, ctx(t, m.index, m[0].length));
    }
    if (lang === 'es') {
      const q1 = (t.match(/\?/g) || []).length, q2 = (t.match(/¿/g) || []).length, b1 = (t.match(/!/g) || []).length, b2 = (t.match(/¡/g) || []).length;
      if (q1 !== q2) note('es question marks', x, t.slice(0, 70)); if (b1 !== b2) note('es exclamation marks', x, t.slice(0, 70));
      const e3 = /\b(de el|a el)\b|\by[ ]+(i|hi)[a-záéíóú]|\bo[ ]+(o|ho|8\b|80|800|11\b)/gi; while ((m = e3.exec(t))) note('es contraction or y/o', x, ctx(t, m.index, m[0].length));
    }
    if (lang === 'de') { const e = /\b(ein|kein|mein|dein|sein)[ ]+[A-ZÄÖÜ][a-zäöüß]+(e|ung|heit|keit|schaft|ion)\b/g; while ((m = e.exec(t))) note('de ein + feminine?', x, ctx(t, m.index, m[0].length)); }
    if (lang === 'sv') { const e = /\b(en|ett|den|det|vilken|vilket|vilka)[ ]+[a-zåäö]+/gi; while ((m = e.exec(t))) note('sv article + noun', x, m[0].toLowerCase()); }
    if (lang === 'en') { const e = /\b(a [aeiou][a-z]+|an [^aeiouh ][a-z]+)\b/gi; while ((m = e.exec(t))) note('en a/an', x, ctx(t, m.index, m[0].length)); }
    if (/[ \u00A0]{2,}|[ \u00A0][,.]|\([ \u00A0]|[ \u00A0]\)|[A-Za-zÀ-ÿ][.?!][A-ZÀ-Ý]/.test(t)) note('spacing', x, JSON.stringify(t.slice(0, 80)));
    if (/undefined|NaN|null|\{\d\}|\[object/.test(t)) note('unfilled', x, t.slice(0, 80));
  });
  console.log(lang + ': ' + all.length + ' texts from ' + B.IQ.list.length + ' patterns and ' + B.QB.items().length + ' bank items');
  console.log('\n# words after 1' + (lang === 'fr' ? ' or 0' : '') + ' (must be singular):'); Object.keys(after1).sort().forEach(w => console.log('  ' + w + '   ← ' + after1[w]));
  console.log('\n# words after numbers of 2 and more (must be plural, or a word that takes no plural):\n  ' + Object.keys(afterN).sort().join(', ').replace(/(.{150,170}?, )/g, '$1\n  '));
  Object.keys(hit).forEach(k => { const ks = Object.keys(hit[k]); console.log('\n# ' + k + ' (' + ks.length + ' places)'); ks.slice(0, 400).forEach(s => console.log('  ' + s + '  ×' + hit[k][s])); });
} else if (mode === 'list') {
  const seen = {}, out = [];
  // one line for each different wording: sentences that differ only in numbers, single letters, punctuation or word order are the same wording
  const words = t => t.toLowerCase().replace(/[«»"“”„'’]\s*\S\s*[«»"“”„'’]/g, ' ').split(/[^a-zà-ÿœßåäö]+/).filter(w => w.length >= 2).sort().filter((w, i, a) => a.indexOf(w) === i).join(' ');
  sent.forEach(x => { const key = x.tag + '|' + x.part + '|' + words(x.text); if (!seen[key]) { seen[key] = 1; out.push(x); } });
  let last = '';
  out.forEach(x => { if (/^bank (cap|capr|cont|flag)$/.test(x.tag) && seen['g' + x.tag + x.part] > 2) return; if (/^iq (order|memWords|memShapes|day2|odd)$/.test(x.tag) && seen['g' + x.tag + x.part] > 7) return; seen['g' + x.tag + x.part] = (seen['g' + x.tag + x.part] || 0) + 1; if (x.tag !== last) { console.log('## ' + x.tag); last = x.tag; } console.log('  ' + x.part + ': ' + x.text); });
} else {
  const seen = {}; all.filter(x => x.part === 'o' || x.part === 'c' || x.part === 'svg').forEach(x => { if (/^[\d\s.,:%+\-−×÷=\/]+$/.test(x.text)) return; if (/^bank (cap|capr|cont|flag)$/.test(x.tag)) return; const k = x.part + ' ' + x.text; seen[k] = (seen[k] || x.tag); });
  console.log(Object.keys(seen).sort().map(k => k + '   [' + seen[k] + ']').join('\n'));
}
