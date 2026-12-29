// Checks that tools/i18n-wrap.js (and the hand edits beside it) did not change what the Arabic page shows:
// both versions of a file are reduced to one canonical form in which tr('x') is 'x', TF('a {0} b', e) is 'a ' + e + ' b',
// and a chain of '+' is a list of its pieces with neighbouring strings joined. Brackets that matter survive
// (a sum of numbers stays one piece). The two forms must be equal, function by function.
//   node tools/i18n-verify.js <old file> <new file>
const fs = require('fs'), acorn = require('acorn');
const P = f => acorn.parse(fs.readFileSync(f, 'utf8'), { ecmaVersion: 5 });
const isStr = n => n.type === 'Literal' && typeof n.value === 'string';
const call = (n, name) => n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === name;
function pieces(n) {      // the string pieces of an expression: [{ s }] or [{ e }]
  if (isStr(n)) return [{ s: n.value }];
  if (call(n, 'tr') && n.arguments.length === 1) return pieces(n.arguments[0]);
  if (call(n, 'TF') && isStr(n.arguments[0])) {
    const out = [], tpl = n.arguments[0].value, re = /\{(\d)\}/g; let pos = 0, m;
    while ((m = re.exec(tpl))) { if (m.index > pos) out.push({ s: tpl.slice(pos, m.index) }); const a = n.arguments[+m[1] + 1]; if (!a) throw new Error('TF: no argument ' + m[1] + ' for ' + tpl); pieces(a).forEach(x => out.push(x)); pos = m.index + m[0].length; }
    if (pos < tpl.length) out.push({ s: tpl.slice(pos) });
    return out;
  }
  if (n.type === 'BinaryExpression' && n.operator === '+') {
    const ops = []; let x = n;
    while (x.type === 'BinaryExpression' && x.operator === '+') { ops.unshift(x.right); x = x.left; }
    ops.unshift(x);
    const ps = ops.map(pieces), strish = ps.map(p => p.some(q => q.s !== undefined) || p.length > 1);
    let first = strish.indexOf(true);
    if (first < 0) return [{ e: 'ADD(' + ops.map(C).join(',') + ')' }];
    const out = [];
    if (first === 1) ps[0].forEach(q => out.push(q)); else if (first > 1) out.push({ e: 'ADD(' + ops.slice(0, first).map(C).join(',') + ')' });
    for (let i = first; i < ops.length; i++) ps[i].forEach(q => out.push(q));
    return out;
  }
  return [{ e: C(n) }];
}
function C(n) {
  if (n === null || n === undefined) return 'null';
  if (typeof n !== 'object') return JSON.stringify(n);
  if (Array.isArray(n)) return '[' + n.map(C).join(',') + ']';
  if (isStr(n) || (call(n, 'tr') && n.arguments.length === 1) || (call(n, 'TF') && isStr(n.arguments[0])) || (n.type === 'BinaryExpression' && n.operator === '+')) {
    const ps = pieces(n), out = [];
    ps.forEach(p => { const last = out[out.length - 1]; if (p.s !== undefined && last && last.s !== undefined) last.s += p.s; else if (p.s !== '') out.push(p.s !== undefined ? { s: p.s } : p); });
    return out.length === 1 ? (out[0].s !== undefined ? JSON.stringify(out[0].s) : out[0].e) : 'CAT[' + out.map(p => p.s !== undefined ? JSON.stringify(p.s) : p.e).join(',') + ']';
  }
  if (n.type === 'Literal') return n.regex ? '/' + n.regex.pattern + '/' + n.regex.flags : JSON.stringify(n.value);
  return n.type + '{' + Object.keys(n).filter(k => !/^(start|end|loc|raw|type)$/.test(k)).sort().map(k => k + ':' + C(n[k])).join(',') + '}';
}
const A = P(process.argv[2]), B = P(process.argv[3]);
// compare statement by statement, descending into function bodies to name the place
let bad = 0;
function cmp(a, b, where) {
  if (C(a) === C(b)) return;
  const kids = n => n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' ? n.body.body : n.type === 'Program' || n.type === 'BlockStatement' ? n.body : null;
  const ka = kids(a), kb = kids(b);
  if (ka && kb && ka.length === kb.length) { ka.forEach((x, i) => cmp(x, kb[i], where + (x.type === 'FunctionDeclaration' ? '/' + x.id.name : ''))); return; }
  // statements were added or removed: pair them by name (function f, var v, a.b = ...), and say which have no partner
  if (ka && kb) {
    const nameOf = (x, i) => x.type === 'FunctionDeclaration' ? 'function ' + x.id.name : x.type === 'VariableDeclaration' ? 'var ' + x.declarations[0].id.name
      : x.type === 'ExpressionStatement' && x.expression.type === 'AssignmentExpression' && x.expression.left.type === 'MemberExpression' ? (x.expression.left.object.name || '?') + '.' + (x.expression.left.property.name || '?') : null;
    const mb = {}; kb.forEach((x, i) => { const k = nameOf(x, i); if (k) mb[k] = x; });
    const seenB = {};
    ka.forEach((x, i) => { const k = nameOf(x, i); if (k && mb[k]) { seenB[k] = 1; cmp(x, mb[k], where + '/' + k); } else if (k) { bad++; console.log('REMOVED: ' + k); } });
    kb.forEach((x, i) => { const k = nameOf(x, i); if (k && !seenB[k]) console.log('added: ' + k); });
    return;
  }
  bad++;
  const ca = C(a), cb = C(b); let i = 0; while (i < ca.length && ca[i] === cb[i]) i++;
  console.log('DIFFERENT at ' + (where || 'top') + ' (old line ' + (fs.readFileSync(process.argv[2], 'utf8').slice(0, a.start).split('\n').length) + ')\n  old: …' + ca.slice(Math.max(0, i - 60), i + 140) + '\n  new: …' + cb.slice(Math.max(0, i - 60), i + 140));
}
cmp(A, B, '');
console.log(bad ? bad + ' place(s) differ' : 'same meaning: ' + process.argv[3]);
process.exit(bad ? 1 : 0);
