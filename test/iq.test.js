// Generated intelligence / observation questions: every pattern at every difficulty it supports is generated many times,
// checked for shape, and its answer is recomputed here from the raw parameters (dbg) by separate code.
// Then the composition of whole games. Run: node test/iq.test.js [runs-per-pattern]
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const FILES = ['i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
function boot(store) {
  const window = { location: { search: '' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  const document = { getElementById: () => null, documentElement: {} };
  return new Function('window', 'document', FILES.map(read).join('\n') + '\nreturn { QB: QB, LENS: LENS, IQ: IQ, DAYS: DAYS, ORD: ORD, SHN: SHN, PCOL: PCOL };')(window, document);
}
const RUNS = +process.argv[2] || 400;
let pass = 0, fail = 0; const failNotes = {};
const ok = (c, m) => { if (c) pass++; else { fail++; failNotes[m] = (failNotes[m] || 0) + 1; if (failNotes[m] <= 3) console.log('  FAIL: ' + m); } };
const store = {}, A = boot(store), IQ = A.IQ, QB = A.QB, DAYS = A.DAYS;
const ans = q => q.o[q.ok], num = q => Number(q.o[q.ok]);
const hm = t => { t = ((t % 720) + 720) % 720; const h = Math.floor(t / 60), m = t % 60; return (h || 12) + ':' + (m < 10 ? '0' : '') + m; };
const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).map(p => [x].concat(p)));
const canon = cells => {      // a polyomino up to rotation (not reflection): the smallest of its four rotated normal forms
  const norm = c => { const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1])); return c.map(p => [p[0] - mx, p[1] - my]).sort((p, q) => p[1] - q[1] || p[0] - q[0]).join(';'); };
  let c = cells, best = null;
  for (let i = 0; i < 4; i++) { const k = norm(c); if (best === null || k < best) best = k; c = c.map(p => [-p[1], p[0]]); }
  return best;
};
const digits = n => String(n).split('').reduce((s, d) => s + +d, 0);
const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const OPS = [];      // the test's own family of simple two-number rules
for (let p = -3; p <= 4; p++) for (let q = -3; q <= 4; q++) for (let r = -6; r <= 6; r++) OPS.push((a, b) => p * a + q * b + r);
for (let r = -4; r <= 4; r++) OPS.push((a, b) => a * b + r, (a, b) => a * a + b + r, (a, b) => a + b * b + r, (a, b) => a * b + a + r, (a, b) => a * b + b + r, (a, b) => a * a + r, (a, b) => b * b + r, (a, b) => (a + b) * (a + b) + r, (a, b) => a * a - b * b + r);
OPS.push((a, b) => (a + b) * 2, (a, b) => (a + b) * 3, (a, b) => a * b + a + b, (a, b) => a * a - b, (a, b) => a * (a + b), (a, b) => a * a + b * b, (a, b) => (a - b) * (a + b), (a, b) => 2 * a * b - a);

// boxes whose four sides are fully drawn: a side is a run of unit segments, H[y][x] from (x,y) to (x+1,y), V[x][y] from (x,y) to (x,y+1)
const countBoxes = (g, squares) => {
  let c = 0;
  for (let w = 1; w <= g.m; w++) for (let h = 1; h <= g.n; h++) {
    if (squares && w !== h) continue;
    for (let x = 0; x + w <= g.m; x++) for (let y = 0; y + h <= g.n; y++) {
      let full = true;
      for (let i = 0; i < w; i++) if (g.H[y][x + i] !== 1 || g.H[y + h][x + i] !== 1) full = false;
      for (let i = 0; i < h; i++) if (g.V[x][y + i] !== 1 || g.V[x + w][y + i] !== 1) full = false;
      if (full) c++;
    }
  }
  return c;
};
const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
const CHECK = {
  diff: (q, d) => num(q) === d.A.filter((x, i) => x.s !== d.B[i].s || x.c !== d.B[i].c || x.r !== d.B[i].r).length,
  cubes: (q, d) => { let s = 0, mono = true; d.h.forEach((row, i) => row.forEach((v, j) => { s += v; if (i && v > d.h[i - 1][j]) mono = false; if (j && v > row[j - 1]) mono = false; })); return mono && num(q) === s; },
  tri: (q, d) => { let c = 0; [[0, d.s]].concat(d.lines).forEach(([a, b]) => { for (let i = a; i <= b; i++) for (let j = i + 1; j <= b; j++) c++; }); return num(q) === c; },
  sq: (q, d) => num(q) === countBoxes(d.g, true),
  rect: (q, d) => num(q) === countBoxes(d.g, false),
  missnum: (q, d) => { const miss = []; for (let i = 1; i <= d.N; i++) if (!d.list.includes(i)) miss.push(i); return miss.length === 1 && num(q) === miss[0] && q.o.filter(x => +x !== miss[0]).every(x => d.list.includes(+x)); },
  dupnum: (q, d) => { const c = {}; d.list.forEach(x => c[x] = (c[x] || 0) + 1); const dup = Object.keys(c).filter(k => c[k] > 1); return dup.length === 1 && c[dup[0]] === 2 && ans(q) === dup[0] && q.o.every(x => c[x]); },
  sumcol: (q, d) => num(q) === d.items.filter(x => x.c === d.C).reduce((s, x) => s + x.v, 0),
  mode: (q, d) => { const mx = Math.max(...d.cnt); return d.cnt.filter(x => x === mx).length === 1 && q.ok === d.cnt.indexOf(mx) && d.cnt.reduce((s, x) => s + x, 0) === 40; },
  amida: (q, d) => {      // follow every runner independently: at each bridge the two lines it joins swap their runners
    const at = []; for (let i = 0; i < d.n; i++) at.push(i);      // at[line] = runner
    d.g.forEach(g => { const t = at[g]; at[g] = at[g + 1]; at[g + 1] = t; });
    return at[d.e] === d.a && num(q) === d.a + 1;
  },
  rotodd: (q, d) => { const k = d.shapes.map(canon), mir = canon(d.shapes[d.odd].map(p => [-p[0], p[1]])), others = k.filter((x, i) => i !== d.odd); return q.ok === d.odd && others.every(x => x === others[0]) && k[d.odd] !== others[0] && mir === others[0]; },
  clockmir: (q, d) => ans(q) === hm(720 - d.shown) && d.shown !== d.t % 720 && new Set(q.o).size === 4 && !q.o.some((x, i) => i !== q.ok && x === ans(q)),
  clockadd: (q, d) => ans(q) === hm(d.t0 + d.add),
  dice: (q, d) => num(q) === d.v.reduce((s, v) => s + (d.all ? 21 - v : 7 - v), 0),
  eq: (q, d) => num(q) === (d.d === 0 ? d.a + d.b + d.c : d.d === 1 ? d.a * d.b - d.c : d.c + d.a * d.b) && d.a !== d.b && d.b !== d.c && d.a !== d.c,
  eqtrick: (q, d) => num(q) === d.wB * d.m1 + (d.wF * d.p1) * (d.wD * d.k1) && (d.p1 !== d.p0 || d.k1 !== d.k0 || d.m1 !== d.m0),
  pyramid: (q, d) => { let row = d.base.slice(); while (row.length > 1) row = row.slice(1).map((v, i) => v + row[i]); return num(q) === (d.hide ? d.base[d.qi] : row[0]); },
  oper: (q, d) => { const fit = OPS.filter(f => d.ex.every(e => f(e[0], e[1]) === e[2])); return fit.length > 0 && fit.every(f => f(d.qa, d.qb) === num(q)); },
  magic: (q, d) => {
    const g = d.g, S = g[0][0] + g[0][1] + g[0][2], rows = g.every(r => r[0] + r[1] + r[2] === S), cols = [0, 1, 2].every(c => g[0][c] + g[1][c] + g[2][c] === S);
    return rows && cols && num(q) === g[d.qr][d.qc] && d.hr !== d.qr;      // the third row is complete, and the row of the question lacks only the answer
  },
  gears: (q, d) => {
    const key = c => c[0] + ',' + c[1], set = new Map(d.cells.map((c, i) => [key(c), i])), dir = new Array(d.cells.length).fill(0), queue = [0]; dir[0] = 1;
    while (queue.length) { const i = queue.shift(), c = d.cells[i]; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const j = set.get(key([c[0] + dx, c[1] + dy])); if (j !== undefined && !dir[j]) { dir[j] = -dir[i]; queue.push(j); } }); }
    return dir.every(x => x) && num(q) === dir.filter((x, i) => i && x === 1).length;
  },
  memShapes: (q, d) => {
    const t = q.q, name = k => A.SHN[k], col = i => A.PCOL[i].m, n = d.shown.length;
    if (/^ما لون/.test(t)) { const i = d.shown.findIndex(k => t.includes(name(k))); return ans(q) === col(d.cols[i]); }
    if (/أقصى اليمين/.test(t)) return ans(q) === name(d.shown[0]);
    if (/أقصى اليسار/.test(t)) return ans(q) === name(d.shown[n - 1]);
    if (/الوسط/.test(t)) return n === 5 && ans(q) === name(d.shown[2]);
    if (/لم يكن/.test(t)) return ans(q) === name(d.absent) && !d.shown.includes(d.absent);
    const c = d.cols.findIndex(ci => t.includes(col(ci)) && d.cols.filter(x => x === ci).length === 1);
    return c >= 0 && ans(q) === name(d.shown[c]);
  },
  memDig: (q, d) => /كم مرة/.test(q.q) ? num(q) === d.seq.filter(x => x === d.x).length : (ans(q) === String(d.absent) && !d.seq.includes(d.absent) && q.o.filter((x, i) => i !== q.ok).every(x => d.seq.includes(+x))),
  flash: (q, d) => num(q) === d.pts.filter(p => p.c === d.c).length,
  truth: (q, d) => {
    const val = (s, i, p) => s.t === 0 ? p === i : s.t === 1 ? p !== i : s.t === 2 ? p === s.x : p !== s.x, sols = [];
    for (let p = 0; p < 4; p++) { const t = d.st.filter((s, i) => val(s, i, p)).length; if (d.oneTrue ? t === 1 : t === 3) sols.push(p); }
    return sols.length === 1 && q.ok === sols[0];
  },
  order: (q, d) => {      // every ordering that agrees with the clues must put the same person at the asked position
    const rel = d.clues.map(c => { const w = c.split(' '); return w[1] === d.more ? [w[0], w[3]] : [w[3], w[0]]; });      // [higher, lower]
    const fits = perms(d.ppl).filter(p => rel.every(r => p.indexOf(r[0]) < p.indexOf(r[1])));
    return fits.length >= 1 && fits.every(p => p[d.target] === ans(q));
  },
  bat: (q, d) => num(q) === (d.T - d.D) / 2,
  mach: (q, d) => num(q) === d.n,
  lily: (q, d) => num(q) === d.D - (d.quarter ? 2 : 1),
  race: (q, d) => ans(q) === A.ORD[d.k],
  queue: (q, d) => num(q) === d.v, socks: (q, d) => num(q) === d.v, sibs: (q, d) => num(q) === d.v,
  snail: (q, d) => { let h = 0, day = 0; for (;;) { day++; h += d.u; if (h >= d.H) break; h -= d.v; } return num(q) === day; },
  posts: (q, d) => { let c = 0; for (let x = 0; x <= d.len; x += d.s) c++; return num(q) === c; },
  cuts: (q, d) => num(q) === (d.n - 1) * d.t,
  floors: (q, d) => num(q) === d.t / (d.a - 1) * (d.b - 1),
  strikes: (q, d) => num(q) === d.t / (d.a - 1) * (d.b - 1),
  shake: (q, d) => { let c = 0; for (let i = 0; i < d.n; i++) for (let j = i + 1; j < d.n; j++) c++; return num(q) === c; },
  knock: (q, d) => { let n = d.n, g = 0; while (n > 1) { g += Math.floor(n / 2); n = Math.ceil(n / 2); } return num(q) === g; },
  pills: (q, d) => num(q) === (d.n - 1) * d.m,
  pct: (q, d) => num(q) === d.P * (100 + d.p) * (100 - d.p) / 10000,
  half: (q, d) => num(q) === d.a / 0.5 + d.b,
  chick: (q, d) => { for (let r = 0; r <= d.H; r++) if (4 * r + 2 * (d.H - r) === d.legs) return num(q) === r; return false; },
  sis: (q, d) => num(q) === d.b - d.a / 2,
  day2: (q, d) => { const today = ((d.x - d.g) % 7 + 7) % 7; return ans(q) === DAYS[((today + d.q) % 7 + 7) % 7] && new Set(q.o).size === 4; },
  cal: (q, d) => { let c = 0; for (let i = 0; i < d.len; i++) if ((d.x + i) % 7 === d.y) c++; return num(q) === c; },
  weights: (q, d) => num(q) === 2 * d.a && num(q) === d.a + num(q) / 2,
  book: (q, d) => { let c = 0; for (let i = 1; i <= d.N; i++) c += String(i).length; return num(q) === c; },
  fson: (q, d) => { for (let x = 0; x < 100; x++) if (d.F + x === 2 * (d.S + x)) return num(q) === x; return false; },
  sumdiff: (q, d) => num(q) === (d.s + d.dd) / 2,
  revop: (q, d) => num(q) * d.m + d.a === d.r,
  digsum: (q, d) => { for (let n = 10; n <= 99; n++) if (digits(n) === d.s) return num(q) === n; return false; },
  oddnum: (q, d) => {
    const P = [n => n % 2 === 0, n => n % 3 === 0, n => n % 5 === 0, n => n % 7 === 0, n => n % 11 === 0, isPrime, n => Number.isInteger(Math.sqrt(n)), n => Number.isInteger(Math.round(Math.cbrt(n) * 1e6) / 1e6),
      n => String(n).length > 1 && String(n) === String(n).split('').reverse().join(''), n => String(n).length === 2, n => String(n).length === 3];
    const all = d.set.concat([d.out]);
    let main = false, clash = false;
    P.forEach(f => { const yes = all.filter(f), no = all.filter(x => !f(x)); if (yes.length === 3 && no[0] === d.out) main = true; if ((yes.length === 3 && no[0] !== d.out) || (yes.length === 1 && yes[0] !== d.out)) clash = true; });
    return main && !clash && num(q) === d.out;
  },
  'seq.alt': (q, d) => { const t = d.terms.concat([d.next]), m = t[1] / t[0], k = t[1] - t[2]; return Number.isInteger(m) && k > 0 && t.every((v, i) => i === 0 || v === (i % 2 ? t[i - 1] * m : t[i - 1] - k)); },
  'seq.two': (q, d) => { const t = d.terms.concat([d.next]), a = t.filter((v, i) => i % 2 === 0), b = t.filter((v, i) => i % 2 === 1); return [a, b].every(s => s.every((v, i) => i < 2 || v - s[i - 1] === s[1] - s[0])); },
  'seq.inc': (q, d) => { const t = d.terms.concat([d.next]), df = t.slice(1).map((v, i) => v - t[i]); return df.every((v, i) => i < 2 || v - df[i - 1] === df[1] - df[0]) && df[1] > df[0]; },
  'seq.dec': (q, d) => { const t = d.terms.concat([d.next]), df = t.slice(1).map((v, i) => t[i] - v); return df.every((v, i) => i < 2 || v - df[i - 1] === df[1] - df[0]) && df[0] > 0 && d.next > 0; },
  'seq.fact': (q, d) => { const t = d.terms.concat([d.next]), r = t.slice(1).map((v, i) => v / t[i]); return r.every((v, i) => Number.isInteger(v) && (i === 0 || v === r[i - 1] + 1)); },
  'seq.cube': (q, d) => { const t = d.terms.concat([d.next]); return [1, 2].some(n0 => { const k = t[0] - n0 ** 3; return t.every((v, i) => v === (n0 + i) ** 3 + k); }); },
  'seq.dig': (q, d) => { const t = d.terms.concat([d.next]); return t.every((v, i) => i === 0 || v === t[i - 1] + digits(t[i - 1])); },
  'seq.trib': (q, d) => { const t = d.terms.concat([d.next]); return t.every((v, i) => i < 3 || v === t[i - 1] + t[i - 2] + t[i - 3]); },
  'seq.prim': (q, d) => { const t = d.terms.concat([d.next]), f = t[0] % 2 === 0 && t[0] > 2 ? 2 : 1, p = t.map(v => v / f); return p.every((v, i) => isPrime(v) && (i === 0 || (v > p[i - 1] && !Array.from({ length: v - p[i - 1] - 1 }, (_, k) => p[i - 1] + 1 + k).some(isPrime)))); },
  'seq.mul': (q, d) => { const t = d.terms.concat([d.next]); for (const m of [2, 3]) { const k = t[1] - t[0] * m; if (t.every((v, i) => i === 0 || v === t[i - 1] * m + k)) return true; } return false; },
  // ---- the forms added on 2026-12-30 ----
  // grid of figures: each attribute that varies takes every value once in every row and every column, the others stay the same; one option only is the missing cell
  matrix: (q, d) => { const lat = g => [0, 1, 2].every(i => new Set(g[i]).size === 3 && new Set([g[0][i], g[1][i], g[2][i]]).size === 3), flat = g => g.every(r => r.every(v => v === g[0][0])), want = d.A.map(g => g[2][2]).join();
    return d.A.length === 3 && d.A.every((g, k) => (k < d.nv ? lat(g) : flat(g))) && new Set(d.opts.map(o => o.join())).size === 4 && d.opts.filter(o => o.join() === want).length === 1 && d.opts[q.ok].join() === want; },
  // small sudoku: every valid 4x4 grid that agrees with the shown cells puts the same digit in the asked cell
  sudo: (q, d) => { const sols = SUDOKU4.filter(s => d.show.every((on, i) => !on || s[i] === d.sol[i])), n = d.show.reduce((a, b) => a + b, 0), r = d.t >> 2, c = d.t & 3;
    const seen = new Set(); let full = false;
    [i => (i >> 2) === r, i => (i & 3) === c, i => (i >> 3) === (r >> 1) && ((i & 3) >> 1) === (c >> 1)].forEach(inU => { let u = 0; for (let i = 0; i < 16; i++) if (i !== d.t && inU(i) && d.show[i]) { u++; seen.add(d.sol[i]); } if (u === 3) full = true; });
    const degree = full ? 0 : seen.size === 3 ? 1 : 2;      // 0: a row, column or square with three digits; 1: the three together leave one digit; 2: other cells first
    return SUDOKU4.some(s => s.join() === d.sol.join()) && sols.length >= 1 && new Set(sols.map(s => s[d.t])).size === 1 && !d.show[d.t] && q.o.join() === '1,2,3,4' && q.ok === d.sol[d.t] - 1 && n >= 5 && n <= 10 && degree === d.d; },
  // symmetry: exactly one figure whose halves mirror each other (or exactly one whose halves do not)
  sym: (q, d) => { const sym = g => g.every(row => row.every((v, c) => v === row[d.N - 1 - c])), s = d.G.map(sym);
    return d.G.length === 4 && d.G.every(g => g.length === d.N && g.every(r => r.length === d.N)) && new Set(d.G.map(g => g.join(';'))).size === 4 && s.filter(x => x === !d.inv).length === 1 && s[q.ok] === !d.inv; },
  // cube nets: checked against the list of the eleven nets, not against the folding used by the game
  net: (q, d) => { const isN = d.figs.map(f => NETS11.has(canonPoly(f)));
    return d.figs.length === 4 && d.figs.every(f => f.length === 6 && new Set(f.map(c => c.join())).size === 6 && polyConnected(f)) && new Set(d.figs.map(canonPoly)).size === 4 && isN.filter(x => x === !d.inv).length === 1 && isN[q.ok] === !d.inv; },
  // one stroke: a connected figure can be drawn in one stroke exactly when it has no or two points of odd degree
  stroke: (q, d) => { const info = d.figs.map(strokeInfo);
    return d.figs.length === 4 && info.every(x => x.valid && x.connected) && new Set(d.figs.map(E => E.map(e => Math.min(e[0], e[1]) + '-' + Math.max(e[0], e[1])).sort().join())).size === 4 && info.filter(x => (x.odd <= 2) === !d.inv).length === 1 && (info[q.ok].odd <= 2) === !d.inv; },
  // code lock: of the 504 codes of three different digits 1 to 9, the secret alone fits the four clues; the other options do not
  lock: (q, d) => { const fb = (g, s) => { let e = 0, m = 0; g.forEach((x, i) => { if (s[i] === x) e++; else if (s.includes(x)) m++; }); return e + ',' + m; }, all = [];
    for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) for (let c = 1; c <= 9; c++) if (a !== b && a !== c && b !== c) all.push([a, b, c]);
    const fit = all.filter(s => d.clues.every(cl => fb(cl.g, s) === cl.f));
    return d.clues.length === 4 && d.clues.every(cl => ['1,0', '0,1', '0,2', '0,0'].includes(cl.f) && new Set(cl.g).size === 3) && fit.length === 1 && fit[0].join() === d.secret.join() && d.opts[q.ok].join() === d.secret.join() &&
      new Set(d.opts.map(o => o.join())).size === 4 && d.opts.every(o => new Set(o).size === 3) && q.o.every((t, i) => t.replace(/[^0-9]/g, '') === d.opts[i].join('')); },
  // repeating pattern: the row repeats its unit, and the answer is the next figure of the repetition
  pat: (q, d) => { const L = d.unit.length, key = e => e.join(), want = key(d.seq[d.n - L]);
    return d.seq.length === d.n && d.n >= 2 * L - 1 && d.seq.every((e, i) => i < L || key(e) === key(d.seq[i - L])) && new Set(d.opts.map(key)).size === 4 && key(d.opts[q.ok]) === want && new Set(d.seq.slice(0, L).map(key)).size >= 2; },
  big: (q, d) => { const want = d.small ? Math.min(...d.sizes) : Math.max(...d.sizes); return new Set(d.sizes).size === 4 && d.sizes[q.ok] === want && d.sizes.slice().sort((a, b) => a - b).every((v, i, a) => !i || v / a[i - 1] >= 1.15); }
};
// helpers of the new checks, written apart from the game's code
const SUDOKU4 = (() => { const out = [], perms = []; const P = (a, k) => { if (k === a.length) { perms.push(a.slice()); return; } for (let i = k; i < a.length; i++) { [a[k], a[i]] = [a[i], a[k]]; P(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } }; P([1, 2, 3, 4], 0);
  for (const r0 of perms) for (const r1 of perms) for (const r2 of perms) for (const r3 of perms) { const g = [r0, r1, r2, r3]; let good = true;
    for (let c = 0; c < 4 && good; c++) if (new Set(g.map(r => r[c])).size !== 4) good = false;
    for (let b = 0; b < 4 && good; b++) { const br = b >> 1 << 1, bc = (b & 1) << 1; if (new Set([g[br][bc], g[br][bc + 1], g[br + 1][bc], g[br + 1][bc + 1]]).size !== 4) good = false; }
    if (good) out.push([].concat(...g)); }
  return out; })();
const canonPoly = cells => { let best = null, a = cells.map(c => c.slice()); const norm = x => { const mx = Math.min(...x.map(c => c[0])), my = Math.min(...x.map(c => c[1])); return x.map(c => [c[0] - mx, c[1] - my]).sort((p, q) => p[0] - q[0] || p[1] - q[1]); };
  for (let i = 0; i < 8; i++) { const k = norm(a).join(';'); if (best === null || k < best) best = k; a = a.map(c => [-c[1], c[0]]); if (i === 3) a = a.map(c => [-c[0], c[1]]); } return best; };
const polyConnected = cells => { const set = new Set(cells.map(c => c.join())), seen = new Set([cells[0].join()]), q = [cells[0]]; while (q.length) { const [x, y] = q.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const k = (x + dx) + ',' + (y + dy); if (set.has(k) && !seen.has(k)) { seen.add(k); q.push([x + dx, y + dy]); } }); } return seen.size === cells.length; };
// the eleven nets of the cube: six with a row of four and one square on each side, three 2-3-1, the staircase 2-2-2, and 3-3
const NETS11 = new Set([[0, 0], [0, 1], [0, 2], [0, 3], [1, 1], [1, 2]].map(([a, b]) => [[a, 0], [0, 1], [1, 1], [2, 1], [3, 1], [b, 2]])
  .concat([1, 2, 3].map(b => [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [b, 2]]), [[[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]]], [[[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]]]).map(canonPoly));
const strokeInfo = E => { const deg = {}, adj = {}, keys = new Set(), diag = {}; let valid = true;
  E.forEach(([a, b]) => { const ax = a % 3, ay = Math.floor(a / 3), bx = b % 3, by = Math.floor(b / 3), dx = Math.abs(ax - bx), dy = Math.abs(ay - by), k = Math.min(a, b) + '-' + Math.max(a, b);
    if (a < 0 || a > 8 || b < 0 || b > 8 || a === b || dx > 1 || dy > 1 || keys.has(k)) valid = false; keys.add(k);
    if (dx === 1 && dy === 1) { const cell = Math.min(ax, bx) + ',' + Math.min(ay, by); if (diag[cell]) valid = false; diag[cell] = 1; }      // two diagonals of one cell would cross away from a point
    deg[a] = (deg[a] || 0) + 1; deg[b] = (deg[b] || 0) + 1; (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); });
  const nodes = Object.keys(deg).map(Number), seen = new Set([nodes[0]]), q = [nodes[0]]; while (q.length) { const x = q.pop(); adj[x].forEach(y => { if (!seen.has(y)) { seen.add(y); q.push(y); } }); }
  return { valid, connected: seen.size === nodes.length, odd: nodes.filter(n => deg[n] % 2).length }; };

console.log('1) every pattern, every difficulty it supports: ' + RUNS + ' questions each, answers recomputed');
const sizes = {}; let total = 0, posAll = [0, 0, 0, 0];
IQ.list.forEach(e => {
  for (let t = e.lo; t <= e.hi; t++) {
    let bad = 0, wrong = 0, big = 0; const pos = [0, 0, 0, 0], seen = new Set();
    for (let r = 0; r < RUNS; r++) {
      let q;
      try { q = IQ.gen(e.pk, t, true); } catch (err) { ok(false, e.pk + '@' + t + ' threw: ' + err.message); bad++; break; }
      total++;
      const txt = [q.q, q.pre || '', q.why || '', q.vis || '', q.rev || '', q.o.join('|')].join(' ');
      const shape = typeof q.q === 'string' && q.q.length > 5 && Array.isArray(q.o) && q.o.length === 4 && q.o.every(x => typeof x === 'string' && x.length > 0) && new Set(q.o).size === 4 && q.ok >= 0 && q.ok < 4 &&
        !/undefined|NaN|null|\[object/.test(txt) && q.pk === e.pk && q.tr === t && q.st === 'calc' && typeof q.c === 'string' && q.c && q.id && (!q.hide || (q.pre && q.readMs >= 2500));
      if (!shape) { bad++; if (bad < 3) console.log('   malformed ' + e.pk + '@' + t + ': ' + q.q + ' ' + JSON.stringify(q.o) + ' ok=' + q.ok); }
      const chk = CHECK[e.pk];
      if (chk && q.dbg && !chk(q, q.dbg)) { wrong++; if (wrong < 3) console.log('   wrong ' + e.pk + '@' + t + ': ' + q.q + ' -> ' + q.o[q.ok] + ' ' + JSON.stringify(q.dbg).slice(0, 300)); }
      pos[q.ok]++; posAll[q.ok]++;
      seen.add(q.q + '|' + q.o.join(',') + '|' + hash(q.vis || ''));
      const kb = ((q.vis || '').length + (q.rev || '').length) / 1024; if (kb > big) big = kb;
    }
    sizes[e.pk] = Math.max(sizes[e.pk] || 0, big);
    ok(bad === 0, e.pk + '@' + t + ': well formed');
    ok(wrong === 0, e.pk + '@' + t + ': answer agrees with the independent calculation (' + wrong + ' of ' + RUNS + ' differ)');
    ok(!!CHECK[e.pk] || ['count', 'arrows', 'odd', 'stroop', 'chain', 'memColors', 'memWords', 'memNums'].includes(e.pk), e.pk + ': has an independent check, or is one of the patterns kept from the previous version');
    ok(seen.size >= Math.min(RUNS, 15), e.pk + '@' + t + ': varies (' + seen.size + ' distinct in ' + RUNS + ')');
  }
});
console.log('   ' + IQ.list.length + ' patterns, ' + total + ' questions generated; right answer position overall: ' + posAll.map(p => (p / total * 100).toFixed(1) + '%').join(' / '));
ok(posAll.every(p => p / total > 0.2 && p / total < 0.3), 'right answers are spread over the four positions');
const heavy = Object.keys(sizes).sort((a, b) => sizes[b] - sizes[a]).slice(0, 5).map(k => k + ' ' + sizes[k].toFixed(1) + ' KB');
console.log('   largest drawings (question + reveal): ' + heavy.join(', '));
ok(Object.values(sizes).every(s => s < 40), 'no drawing is heavier than 40 KB');
const gold = IQ.list.filter(e => e.hi >= 3), t0 = IQ.list.filter(e => e.lo === 0);
console.log('   patterns that can be the golden question: ' + gold.length + ' (' + gold.map(e => e.pk).join(', ') + '); patterns for the first stage: ' + t0.length);
ok(gold.length >= 12 && t0.length >= 25, 'enough patterns for the golden question and for the first stage');

console.log('2) whole games: composition, the golden question, no pattern twice, order');
const LENS = A.LENS, fams = {};
for (const mix of ['mix', 'iq']) for (const len of ['s', 'm', 'l']) {
  let okc = true, repeats = 0, adj = 0, goldBad = 0, kb = 0, games = 40, know3 = 0, oneDeg = 0, formMax = 0, formTwice = 0, seqMax = 0, cntMax = 0;
  for (let g = 0; g < games; g++) {
    const qs = QB.build(len, { mix }), L = LENS[len], C = QB.counts(len, mix);
    const st = [0, 1, 2].map(lv => qs.filter(q => q.lv === lv)), pz = st.map(s => s.filter(q => q.pk).length);
    const deg = t => qs.filter(q => q.pk && !q.gold && q.tr === t).length;
    if (qs.length !== L.e + L.m + L.h || st[0].length !== L.e || st[1].length !== L.m || st[2].length !== L.h || deg(0) !== L.e || deg(1) !== C.mp || deg(2) !== C.hp - 1 || pz[0] + pz[1] + pz[2] !== L.e + C.mp + C.hp) okc = false;
    const golds = qs.filter(q => q.gold);
    if (golds.length !== 1 || golds[0].lv !== 2 || golds[0].tr !== 3 || !golds[0].pk || qs.indexOf(golds[0]) < L.e + L.m + Math.floor((L.h - 1) / 2)) goldBad++;
    const pks = qs.filter(q => q.pk).map(q => q.pk); repeats += pks.length - new Set(pks).size;
    { const fc = {}; qs.forEach(q => { const f = QB.form(q); fc[f] = (fc[f] || 0) + 1; }); Object.keys(fc).forEach(f => { if (fc[f] > formMax) formMax = fc[f]; if (fc[f] > 1) formTwice++; }); seqMax = Math.max(seqMax, fc.seq || 0); cntMax = Math.max(cntMax, fc.count || 0, fc.cntfig || 0); }
    qs.forEach((q, i) => { if (i && q.lv === qs[i - 1].lv && q.pk && qs[i - 1].pk && q.fam === qs[i - 1].fam) adj++; if (i > 1 && !q.pk && !qs[i - 1].pk && !qs[i - 2].pk && q.lv === qs[i - 2].lv) know3++; if (q.pk) fams[q.fam] = (fams[q.fam] || 0) + 1; });
    if (!qs.every(q => q.o.length === 4 && q.ok >= 0 && q.ok < 4 && (q.pk ? q.tr <= 3 : q.id))) okc = false;
    if (mix === 'iq' && !qs.every(q => q.pk || q.lg)) okc = false;
    if (!qs.every(q => !q.pk || QB.dif(q) === q.tr)) okc = false;                                             // a generated question's difficulty is its degree
    st.forEach(part => { if (new Set(part.filter(q => q.pk && !q.gold).map(q => q.tr)).size < 2) oneDeg++; });      // the degrees are mixed over the stages (bank.test.js section 8 measures how evenly)
    kb = Math.max(kb, JSON.stringify(qs).length / 1024);
    QB.release(qs);
  }
  const P = pz => pz, n = LENS[len].e + LENS[len].m + LENS[len].h, iqN = QB.counts(len, mix);
  console.log('   ' + mix + ' / ' + len + ': ' + n + ' questions, ' + (iqN.e + iqN.mp + iqN.hp) + ' generated + ' + (iqN.mb + iqN.hb) + ' from the bank; a pattern repeated within a game ' + (repeats / games).toFixed(1) + ' times on average; same family back to back ' +
    (adj / games).toFixed(1) + '; three bank questions in a row ' + (know3 / games).toFixed(1) + '; stored size up to ' + kb.toFixed(0) + ' KB');
  ok(okc, mix + '/' + len + ': stage sizes and the number of generated questions of each degree are as specified');
  ok(oneDeg === 0, mix + '/' + len + ': no stage of any game holds generated questions of one degree only');
  ok(goldBad === 0, mix + '/' + len + ': exactly one golden question, a hardest-degree generated puzzle in the second half of the last stage');
  // Every pattern serves a range of degrees, so a careless choice for a high degree can leave a low one without a fresh pattern.
  // 'most' = the largest number of slots that can get different patterns (degrees filled upwards, each from the patterns whose range ends soonest).
  const need = [iqN.e, iqN.mp, iqN.hp - 1, 1], pool = IQ.list.map(e => ({ lo: e.lo, hi: e.hi, u: 0 })); let most = 0;
  for (let t = 0; t <= 3; t++) { const c = pool.filter(e => !e.u && e.lo <= t && e.hi >= t).sort((a, b) => a.hi - b.hi); for (let i = 0; i < need[t] && i < c.length; i++) { c[i].u = 1; most++; } }
  ok(most === need[0] + need[1] + need[2] + need[3], mix + '/' + len + ': the patterns are enough for a game with no pattern twice (' + most + ' of ' + (need[0] + need[1] + need[2] + need[3]) + ' slots can differ)');
  // The owner's rule of 2026-12-30: no form of question comes again in a game while a form that fits has not been shown (bankq.js).
  // A game with more questions than there are forms starts a second round; only then can a pattern come twice.
  const FORMS = new Set(IQ.list.filter(e => !e.kid).map(e => e.fm)).size, slots = need[0] + need[1] + need[2] + need[3], over = Math.max(0, slots - FORMS);      // the forms of an adults' game (two more are for small children only)
  console.log('   ' + mix + ' / ' + len + ': ' + slots + ' generated questions for ' + FORMS + ' forms of pattern; most times one form came in a game: ' + formMax + '; forms that came twice, per game: ' + (formTwice / games).toFixed(1) + '; sequences at most ' + seqMax + ', counting forms at most ' + cntMax);
  ok(repeats <= over * games, mix + '/' + len + ': a pattern comes twice only when the game has more generated questions than there are forms (' + repeats + ' repeats in ' + games + ' games, room for ' + over + ' a game)');
  // On a display that has played many games the bank has fewer forms left to give; patterns of the same degree then take those places, and now and then a form comes twice (the forms of one degree are fewer than all forms).
  ok(formMax <= 2 && formTwice / games <= (over ? over + 2 : 0.5) && seqMax <= (over ? 2 : 1) && cntMax <= (over ? 2 : 1), mix + '/' + len + ': no form more than ' + (over ? 'twice' : 'once') + ' in a game (most ' + formMax + ', forms twice per game ' + (formTwice / games).toFixed(1) + '); sequences ' + seqMax + ', a counting form ' + cntMax);
  ok(adj / games <= 0.2, mix + '/' + len + ': two of one family are practically never back to back (' + adj + ' places in ' + games + ' games)');      // measured: at most 0.02 a game (bank.test.js section 8)
  ok(kb < 900, mix + '/' + len + ': a game fits comfortably in the display storage (' + kb.toFixed(0) + ' KB)');
}
console.log('   families over all those games: ' + Object.keys(fams).sort((a, b) => fams[b] - fams[a]).map(f => f + ' ' + fams[f]).join(', '));

console.log('3) patterns rotate from game to game');
{
  const st2 = {}, B = boot(st2), seenAt = {}, per = [];
  let prev = null, overlap = 0, games = 10;
  for (let g = 0; g < games; g++) {
    const pks = new Set(B.QB.build('m', { mix: 'mix' }).filter(q => q.pk).map(q => q.pk));
    pks.forEach(k => { if (seenAt[k] === undefined) seenAt[k] = g; });
    if (prev) { let c = 0; pks.forEach(k => { if (prev.has(k)) c++; }); overlap += c / pks.size; }
    per.push(pks.size); prev = pks;
  }
  const all = B.IQ.list.length, after2 = Object.values(seenAt).filter(g => g < 2).length, after3 = Object.values(seenAt).filter(g => g < 3).length;
  console.log('   normal game uses ' + per[0] + ' patterns of ' + all + '; seen after 2 games: ' + after2 + ', after 3: ' + after3 + ', after ' + games + ': ' + Object.keys(seenAt).length + '; share of a game\'s patterns also in the game before: ' + (overlap / (games - 1) * 100).toFixed(0) + '%');
  // Measured on 2026-12-29 over 1100 fresh displays: after three games 0 to 5 patterns were still unseen, after four games at most 3, after five at most 1.
  // The limit used to be 'all but 3 after three games', which the code misses in about one run in eight; the limits below leave room around what was measured.
  const after5 = Object.values(seenAt).filter(g => g < 5).length;
  // With one question per form in a game, forms rotate fast and the patterns inside a form (ten kinds of sequence, three of counting) take their turns over more games.
  // Measured on 2026-12-30 over 150 fresh displays: after two games at least 48 of the 52 forms had come, after three all 52; patterns: at least 60 of 71 after three games, 63 after five.
  const formAt = {}; { const B2 = boot({}); for (let g = 0; g < 3; g++) B2.QB.build('m', { mix: 'mix' }).filter(q => q.pk).forEach(q => { const f = B2.QB.form(q); if (formAt[f] === undefined) formAt[f] = g; }); }
  const FORMS = new Set(B.IQ.list.filter(e => !e.kid).map(e => e.fm)).size, f2 = Object.values(formAt).filter(g => g < 2).length, f3 = Object.keys(formAt).length;
  // With the eight forms added later on 2026-12-30 (58 forms and 77 patterns for adults), measured over 150 fresh displays: at least 49 forms after two games and 53 after three
  // (a form that starts at degree 1 cannot take one of the fourteen lightest places); patterns: at least 62 after three games, 66 after five, 70 after eight.
  const adultN = B.IQ.list.filter(e => !e.kid).length;
  ok(f2 >= FORMS - 12 && f3 >= FORMS - 8, 'most forms of pattern have come within two normal games, and nearly all within three (' + f2 + ' and ' + f3 + ' of ' + FORMS + ')');
  ok(after3 >= adultN - 19 && after5 >= adultN - 15, 'most patterns have come within three normal games and more within five (' + after3 + ' and ' + after5 + ' of ' + adultN + ')');
  ok(overlap / (games - 1) < 0.6, 'consecutive games share fewer than 60% of their patterns');
}

console.log('4) replacement of a question nobody buzzed on');
{
  const qs = QB.build('m', { mix: 'mix' });
  let good = true, sameFam = 0, used = 0, goldOk = true, n = 0, seenForm = 0; const gameForms = {}; qs.forEach(q => { gameForms[QB.form(q)] = 1; });
  qs.filter(q => q.pk).forEach(q => {
    for (let k = 0; k < 6; k++) {
      const r = QB.more(q, qs); n++;
      if (!r || !r.pk || r.lv !== q.lv || r.o.length !== 4 || r.pk === q.pk || r.tr !== (q.gold ? 3 : q.tr)) good = false;
      if (r.fam === q.fam) sameFam++;
      if (gameForms[QB.form(r)]) seenForm++;
      if (qs.some(x => x.pk === r.pk)) used++;
      if (q.gold && (r.tr !== 3 || r.pk === q.pk)) goldOk = false;
    }
  });
  const bank = qs.filter(q => !q.pk), rb = bank.map(q => QB.more(q, qs));
  ok(good, 'a generated question is replaced by another pattern of the same difficulty and stage');
  ok(goldOk, 'the golden question is replaced by another hardest-degree puzzle');
  ok(seenForm / n <= 0.05, 'the replacement is of a form the game has not shown (' + seenForm + ' of ' + n + ' of a form already in it)');
  ok(sameFam / n < 0.35, 'and mostly from another family than the question it replaces (' + sameFam + ' of ' + n + ' from the same)');
  ok(used / n < 0.25, 'the replacement is usually a pattern not in the game (' + used + ' of ' + n + ' already in it)');
  ok(rb.every((r, i) => r && !r.pk && r.lv === bank[i].lv && !qs.some(x => x.id === r.id)), 'a bank question is replaced by an unseen bank question of the same stage');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
