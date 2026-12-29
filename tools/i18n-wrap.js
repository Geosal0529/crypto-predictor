// One-time helper of the language work (docs/I18N_PLAN.md): makes the Arabic text of a source file translatable.
//   a string with markup          '<b class="x">نص</b>'              ->  ('<b class="x">' + tr('نص') + '</b>')
//   a sentence built with '+'     'السؤال ' + n + ' من ' + total     ->  TF('السؤال {0} من {1}', n, total)
// The Arabic output does not change: tr() and TF() return the Arabic text itself when the language is Arabic.
// Left alone: property keys, text already inside tr()/TF()/X()/TN(), text compared with === or used as a search pattern
// (those are printed, to be looked at by hand), and the lines named in --skip.
//   node tools/i18n-wrap.js <file> --list            the text pieces it would produce, with their line numbers
//   node tools/i18n-wrap.js <file> --write [--skip 12,40-55]
const fs = require('fs'), path = require('path'), acorn = require('acorn');
const file = process.argv[2], mode = process.argv[3] || '--list';
const skip = {};
if (process.argv.indexOf('--skip') > 0) (process.argv[process.argv.indexOf('--skip') + 1] || '').split(',').forEach(r => { const m = r.split('-').map(Number); for (let i = m[0]; i <= (m[1] || m[0]); i++) skip[i] = 1; });
const AR = /[\u0600-\u06FF]/;
const src = fs.readFileSync(file, 'utf8');
const ast = acorn.parse(src, { ecmaVersion: 5, locations: true });
const q = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\u202A/g, '\\u202A').replace(/\u202C/g, '\\u202C').replace(/\u2212/g, '\\u2212') + "'";
// splits a literal into parts: { t: text to translate } or { m: markup or plain text kept as it is }.
// A small state machine over the characters: text between tags, the inside of a tag, and a quoted attribute value.
// A literal may begin in the middle of a tag opened by an earlier literal: then its first '>' comes before any '<'.
function parts(v) {
  const out = [], push = (k, s) => { if (!s) return; const last = out[out.length - 1]; if (k === 'm' && last && last.m !== undefined) last.m += s; else out.push(k === 'm' ? { m: s } : { t: s }); };
  const text = s => {      // spaces at both ends stay outside the key
    if (!AR.test(s)) { push('m', s); return; }
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    push('m', m[1]); push('t', m[2]); push('m', m[3]);
  };
  const iLt = v.indexOf('<'), iGt = v.indexOf('>');
  let state = iGt >= 0 && (iLt < 0 || iGt < iLt) ? 'tag' : 'text', buf = '', inQ = false;
  if (state === 'tag') inQ = (v.slice(0, iGt).split('"').length - 1) % 2 === 1;      // an odd number of quotes before the first '>': the literal begins inside a value
  for (let i = 0; i < v.length; i++) {
    const ch = v.charAt(i);
    if (state === 'text') { if (ch === '<') { text(buf); buf = '<'; state = 'tag'; } else buf += ch; }
    else if (inQ) { if (ch === '"') { text(buf); buf = '"'; inQ = false; } else buf += ch; }
    else if (ch === '"') { push('m', buf + '"'); buf = ''; inQ = true; }
    else if (ch === '>') { push('m', buf + '>'); buf = ''; state = 'text'; }
    else buf += ch;
  }
  if (state === 'text' || inQ) text(buf); else push('m', buf);
  return out;
}
const list = [], warn = [];
const isStr = n => n.type === 'Literal' && typeof n.value === 'string';
const isChain = n => n.type === 'BinaryExpression' && n.operator === '+';
const done = n => n.type === 'CallExpression' && n.callee.type === 'Identifier' && /^(tr|TF|X|XN|TN)$/.test(n.callee.name);
function hasAr(n) { let f = false; (function w(x) { if (!x || typeof x.type !== 'string' || f) return; if (done(x)) return; if (isStr(x) && AR.test(x.value)) { f = true; return; } for (const k in x) { const v = x[k]; if (Array.isArray(v)) v.forEach(w); else if (v && typeof v.type === 'string') w(v); } })(n); return f; }
// the new source text of a node: its own text with the changed text of its children put in
function emit(n, parent, key) {
  if (done(n)) return src.slice(n.start, n.end);
  if (isStr(n) && AR.test(n.value)) {
    if (parent && parent.type === 'Property' && key === 'key') return src.slice(n.start, n.end);
    if (skip[n.loc.start.line]) return src.slice(n.start, n.end);
    if (parent && ((parent.type === 'BinaryExpression' && /^[!=]==?$/.test(parent.operator)) || parent.type === 'SwitchCase' ||
        (parent.type === 'CallExpression' && parent.callee.type === 'MemberExpression' && /^(indexOf|lastIndexOf|split|replace|match|test|charAt)$/.test(parent.callee.property.name || '')))) {
      warn.push(n.loc.start.line + ': compared or searched, left as it is: ' + n.value.slice(0, 40)); return src.slice(n.start, n.end);
    }
    const ps = parts(n.value);
    ps.forEach(p => { if (p.t !== undefined) list.push([n.loc.start.line, p.t]); });
    const code = ps.map(p => p.t !== undefined ? 'tr(' + q(p.t) + ')' : q(p.m)).join(' + ');
    return ps.length > 1 ? '(' + code + ')' : code;
  }
  if (isChain(n) && hasAr(n) && !(parent && isChain(parent) && key === 'left')) return chain(n);
  // generic: copy the source, replacing each child by its new text
  const kids = [];
  for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => { if (x && typeof x.type === 'string') kids.push([x, k]); }); else if (v && typeof v.type === 'string') kids.push([v, k]); }
  kids.sort((a, b) => a[0].start - b[0].start);
  let out = '', pos = n.start;
  kids.forEach(([c, k]) => { out += src.slice(pos, c.start) + emit(c, n, k); pos = c.end; });
  return out + src.slice(pos, n.end);
}
// the source of an operand, in brackets when it would not survive as an argument or as an operand of '+'
function opnd(o) { const c = emit(o, null, ''); return /^(ConditionalExpression|AssignmentExpression|SequenceExpression|LogicalExpression|BinaryExpression)$/.test(o.type) ? '(' + c + ')' : c; }      // a bracketed sum must stay bracketed: ':' + (v + step)
// a chain a + b + c ...: its operands in order. What stands before the first string literal is kept as one expression (it may be an addition of numbers).
function chain(root) {
  const ops = []; let n = root;
  while (isChain(n)) { ops.unshift(n.right); n = n.left; }
  ops.unshift(n);
  let first = ops.findIndex(isStr);
  if (first < 0) first = ops.length;
  const items = [];      // { m } markup or plain, { t } Arabic text, { e } expression source
  if (first > 0) items.push({ e: first === 1 ? opnd(ops[0]) : '(' + ops.slice(0, first).map(opnd).join(' + ') + ')' });
  ops.slice(first).forEach(o => {
    if (isStr(o)) { if (skip[o.loc.start.line] || !AR.test(o.value)) items.push({ m: o.value }); else parts(o.value).forEach(p => items.push(p.t !== undefined ? { t: p.t, line: o.loc.start.line } : { m: p.m })); }
    else items.push({ e: opnd(o) });
  });
  // runs: text and expressions joined by nothing but spaces and punctuation become one template
  const glue = it => it && it.m !== undefined && !/[<>"=]/.test(it.m) && it.m.length <= 4;
  const body = it => it && (it.t !== undefined || it.e !== undefined);
  const out = []; let i = 0;
  while (i < items.length) {
    const it = items[i];
    if (it.t === undefined) { out.push(it.m !== undefined ? q(it.m) : it.e); i++; continue; }
    let b = i;
    while (body(items[b + 1]) || (glue(items[b + 1]) && body(items[b + 2]))) b++;
    while (b > i && items[b].t === undefined && items[b].e === undefined) b--;
    // expressions right before the text (already written out) join the run when nothing but glue separates them
    let a = i; const back = [];
    while (a > 0 && (items[a - 1].e !== undefined || (glue(items[a - 1]) && a > 1 && items[a - 2].e !== undefined))) { a--; back.unshift(out.pop()); }
    const run = items.slice(a, b + 1), args = [];
    const nE = run.filter(r => r.e !== undefined).length;
    if (!nE || nE > 10) { back.forEach(x => out.push(x)); list.push([it.line, it.t]); out.push('tr(' + q(it.t) + ')'); i++; continue; }
    let tpl = '';
    run.forEach(r => { if (r.t !== undefined) tpl += r.t; else if (r.m !== undefined) tpl += r.m; else { tpl += '{' + args.length + '}'; args.push(r.e); } });
    list.push([it.line, tpl]);
    out.push('TF(' + q(tpl) + ', ' + args.join(', ') + ')');
    i = b + 1;
  }
  return out.join(' + ');
}
const result = emit(ast, null, '');
if (mode === '--list') {
  const seen = {}; list.forEach(([l, t]) => { (seen[t] = seen[t] || []).push(l); });
  Object.keys(seen).forEach(t => console.log(seen[t].slice(0, 4).join(',') + (seen[t].length > 4 ? '+' : '') + '\t' + t));
  warn.forEach(w => console.log('!! ' + w));
  console.error(path.basename(file) + ': ' + list.length + ' pieces, ' + Object.keys(seen).length + ' different');
} else {
  acorn.parse(result, { ecmaVersion: 5 });
  fs.writeFileSync(file, result);
  warn.forEach(w => console.log('!! ' + w));
  console.log(path.basename(file) + ': ' + list.length + ' pieces made translatable');
}
