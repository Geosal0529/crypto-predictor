// «أسئلتنا»: questions written by the parents. Storage, checks, rotation, the text copy, and how they enter a game. Run: node test/my.test.js
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const FILES = ['i18n.js', 'common.js', 'engine.js', 'data-geo.js', 'data-flags.js', 'data-lang.js', 'data-know.js', 'data-art.js', 'bank.js', 'data-why.js', 'puzzles.js', 'iq-fig.js', 'iq-txt.js', 'bankq.js'];
const code = FILES.map(read).join('\n') + '\nreturn { QB: QB, IQ: IQ, LENS: LENS, MY: MY, makeEngine: makeEngine, RULES: RULES };';
const boot = (store = {}) => { const window = { location: { search: '' }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } }; const A = new Function('window', 'document', code)(window, { getElementById: () => null, documentElement: {} }); A.store = store; return A; };
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
const eq = (a, b, name) => ok(a === b, name + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
const Q = (i, x) => ['سؤال الأهل رقم ' + i + '؟', ['صحيح ' + i, 'خطأ أ' + i, 'خطأ ب' + i, 'خطأ ج' + i], x === undefined ? 'شرح ' + i : x];

console.log('1) checks');
{
  const A = boot(), M = A.MY;
  eq(M.count(), 0, 'a display starts with none');
  eq(M.add('ما عاصمة سوريا؟', ['دمشق', 'حلب', 'حمص', 'حماة'], 'دمشق عاصمة سوريا.'), 1, 'a question with four answers and an explanation gets number 1');
  eq(M.add('  كم   ركعة في صلاة الفجر؟ ', [' 2 ', '3', '4', '5'], ''), 2, 'spaces around are trimmed, the explanation may be empty');
  ok(M.list()[1].q === 'كم ركعة في صلاة الفجر؟' && M.list()[1].o[0] === '2' && M.list()[1].x === '', 'stored clean: ' + JSON.stringify(M.list()[1]));
  eq(M.add('ما', ['a', 'b', 'c', 'd'], ''), 'q', 'a question of two letters is refused');
  eq(M.add('', ['a', 'b', 'c', 'd'], ''), 'q', 'an empty question is refused');
  eq(M.add('سؤال كامل؟', ['a', 'b', 'c'], ''), 'o', 'three answers are refused');
  eq(M.add('سؤال كامل؟', ['a', 'b', '', 'd'], ''), 'o', 'an empty answer is refused');
  eq(M.add('سؤال كامل؟', ['a', 'b', ' a ', 'd'], ''), 'same', 'two equal answers are refused');
  eq(M.add('سؤال كامل؟', 'abcd', ''), 'o', 'answers that are not a list are refused');
  eq(M.add('ما عاصمة سوريا؟', ['دمشق', 'حلب', 'حمص', 'إدلب'], ''), 'dup', 'the same question text twice is refused');
  const id = M.add('<b>سؤال</b> فيه\nسطران\tوعلامات؟', ['<i>أ</i>', 'ب', 'ج', 'د'], 'شرح\u0007');
  const e = M.list().filter(x => x.i === id)[0];
  ok(typeof id === 'number' && !/[<>\n\t\u0007]/.test(e.q + e.o.join('') + e.x), 'angle brackets, line breaks and control characters are taken out: ' + e.q + ' | ' + e.o[0]);
  const long = M.add('س'.repeat(400) + '؟', ['ص'.repeat(90), 'ب', 'ج', 'د'], 'ش'.repeat(500)), l = M.list().filter(x => x.i === long)[0];
  ok(l.q.length === M.lim[0] && l.o[0].length === M.lim[1] && l.x.length === M.lim[2], 'texts are cut at ' + M.lim.join(', ') + ' characters');
  eq(M.count(), 4, 'four stored');
  ok(M.del(2) === true && M.del(2) === false && M.count() === 3 && !M.list().some(x => x.i === 2), 'a question is deleted by its number, once');
  eq(M.add('سؤال بعد الحذف؟', ['a', 'b', 'c', 'd'], ''), 5, 'numbers are never reused');
  // a new page on the same display reads them back
  const B = boot(A.store);
  ok(B.MY.count() === 4 && B.MY.list()[0].q === 'ما عاصمة سوريا؟' && B.MY.list()[0].o.join() === 'دمشق,حلب,حمص,حماة', 'kept in the storage of the display: a reload reads them back');
  for (let i = 0; i < 70; i++) B.MY.add(...Q(i));
  eq(B.MY.count(), B.MY.max, 'no more than ' + B.MY.max + ' are kept');
  eq(B.MY.add(...Q(999)), 'full', 'and one more is refused as full');
  const raw = JSON.parse(A.store['mq2.my']);
  ok(raw && raw.it.length === B.MY.max, 'one storage key holds them: mq2.my (' + A.store['mq2.my'].length + ' characters for ' + B.MY.max + ')');
}

console.log('2) the text copy');
{
  const A = boot(), M = A.MY;
  M.add(...Q(1)); M.add(...Q(2, '')); M.add('سؤال: فيه نقطتان؟', ['ص: جواب', 'خ ١', 'خ ٢', 'خ ٣'], 'ش');
  const txt = M.toText(M.list());
  ok(txt.split('\n\n').length === 3 && /^س: سؤال الأهل رقم 1؟\nص: صحيح 1\nخ: خطأ أ1\nخ: خطأ ب1\nخ: خطأ ج1\nش: شرح 1$/.test(txt.split('\n\n')[0]), 'one block per question: س، ص، three خ, ش');
  ok(!/ش:/.test(txt.split('\n\n')[1]), 'no explanation line when there is none');
  const back = M.fromText(txt);
  ok(back.length === 3 && back.every((b, i) => !b.bad && b.q === M.list()[i].q && b.o.join('|') === M.list()[i].o.join('|') && b.x === M.list()[i].x), 'reading the text back gives the same three questions');
  const B = boot(); back.forEach(b => B.MY.add(b.q, b.o, b.x));
  ok(B.MY.toText(B.MY.list()) === txt, 'a display that takes them in writes the same text');
  const messy = '\r\n  س : سؤال بمسافات؟\r\nص: نعم\r\nخ: لا\r\nخ: ربما\r\n\r\nخ: أبداً\r\nكلام بلا علامة\r\n\r\nس: ناقص؟\nص: واحد\nخ: اثنان\n\nس: مكرر الأجوبة؟\nص: أ\nخ: أ\nخ: ب\nخ: ج\n\nس： بنقطتين عريضتين؟\nص： ١\nخ： ٢\nخ： ٣\nخ： ٤\nخ： ٥\nش： شرح';
  const m = M.fromText(messy);
  ok(m.length === 4 && !m[0].bad && m[0].q === 'سؤال بمسافات؟' && m[0].o.join() === 'نعم,لا,ربما,أبداً', 'line endings of another system, spaces and stray lines are tolerated');
  ok(m[1].bad && m[2].bad === 'same', 'a question with one wrong answer only, and one with equal answers, are marked as not usable');
  ok(!m[3].bad && m[3].o.join() === '١,٢,٣,٤' && m[3].x === 'شرح', 'wide colons are read; a fourth wrong answer is ignored');
  eq(M.fromText('').length + M.fromText('كلام عادي\nبلا أسئلة').length, 0, 'a text without questions gives none');
}

console.log('3) into a game');
{
  const A = boot(), M = A.MY, L = A.LENS.s, N = L.e + L.m + L.h;
  for (let i = 1; i <= 5; i++) M.add(...Q(i));
  let pos = {}, golds = 0, all = true, lvOK = true, sizes = true, rightOK = true, orders = {};
  for (let g = 0; g < 40; g++) {
    const qs = A.QB.build('s', { mix: 'mix', my: 1 }), mine = qs.filter(q => q.my);
    if (mine.length !== 5 || new Set(mine.map(q => q.id)).size !== 5) all = false;
    if (qs.filter(q => q.gold).length !== 1 || qs.filter(q => q.gold)[0].my) golds++;
    if (qs.length !== N || [0, 1, 2].some(lv => qs.filter(q => q.lv === lv).length !== [L.e, L.m, L.h][lv]) || qs.some((q, i) => i && q.lv < qs[i - 1].lv)) sizes = false;
    qs.forEach((q, i) => { if (q.my) { pos[i] = 1; if (q.c !== 'أسئلتنا' || !/^صحيح /.test(q.o[q.ok]) || q.xp !== 'شرح ' + q.o[q.ok].slice(5) || q.why !== q.xp || q.revMs !== 9000 || q.o.length !== 4 || q.ag !== undefined) rightOK = false; orders[q.o.join('|')] = 1; } });
  }
  ok(all, 'all five are in every game, each once');
  ok(golds === 0, 'the golden question stays, and is never one of them');
  ok(sizes, 'the game keeps its ' + N + ' questions and its three stages');
  ok(rightOK, 'each keeps its right answer whatever the order of the answers, its explanation (shown at the reveal, which then lasts nine seconds), and the label «أسئلتنا»');
  { const B2 = boot(); B2.MY.add(...Q(1, '')); const q = B2.QB.build('s', { mix: 'mix', my: 1 }).filter(x => x.my)[0]; ok(q && q.why === undefined && q.revMs === undefined && q.xp === '', 'a question without an explanation is revealed like any other'); }
  ok(Object.keys(pos).length >= 20, 'their places change from game to game (' + Object.keys(pos).length + ' different places in 40 games)');
  ok(Object.keys(orders).length > 40, 'and so does the order of their answers');
  ok(A.QB.build('s', { mix: 'mix' }).every(q => !q.my) && A.QB.build('s', { mix: 'mix', my: 0 }).every(q => !q.my), 'switched off: none in the game');
  // more questions than places: the least recently used first
  const B = boot(); for (let i = 1; i <= 40; i++) B.MY.add(...Q(i));
  const g1 = B.QB.build('s', { mix: 'mix', my: 1 }), m1 = g1.filter(q => q.my).map(q => q.id), g2 = B.QB.build('s', { mix: 'mix', my: 1 }), m2 = g2.filter(q => q.my).map(q => q.id);
  ok(m1.length === N - 1 && g1.filter(q => q.gold).length === 1 && g1.filter(q => !q.my).length === 1, '40 written, ' + N + ' places: ' + (N - 1) + ' of them and the golden question');
  const fresh = m2.filter(id => m1.indexOf(id) < 0).length;
  ok(fresh === 40 - (N - 1), 'the next game takes first the ' + (40 - (N - 1)) + ' that have not been asked yet (' + fresh + ')');
  // a game for children: the question carries the age of its place; its replacement is a question for that age
  const C = boot(); for (let i = 1; i <= 6; i++) C.MY.add(...Q(i));
  const kq = C.QB.build('s', { mix: 'mix', my: 1, a0: 7, a1: 9, md: 'dad' }), km = kq.filter(q => q.my);
  ok(km.length === 6 && km.every(q => q.ag >= 7 && q.ag <= 9), 'in a game for 7 to 9 they take the age of the place they fill');
  const byId = {}; C.QB.items().forEach(it => { byId[it.id] = it; });
  const rep = km.map(q => C.QB.more(q, kq));
  ok(rep.every(r => r && !r.my && r.ag >= 7 && r.ag <= 9 && (r.pk ? !!C.QB.fitP(r.pk, r.tr) : (() => { const f = C.QB.fitB(byId[r.id]); return f && f[0] <= r.ag && r.ag <= f[1]; })())), 'when nobody buzzes on one, its replacement is a bank question that fits that age');
  const ar = A.QB.build('s', { mix: 'mix', my: 1 }).filter(q => q.my).map(q => A.QB.more(q, []));
  ok(ar.every(r => r && !r.my && !r.pk && r.ag === undefined), 'in the usual game its replacement is a bank question of the usual sort');
}

console.log('4) the engine setting');
{
  let opt = null;
  const E = A => A.makeEngine({ room: 'ABCDE', rules: A.RULES, build: (len, o) => { opt = o; return [{ id: 'q', lv: 0, c: 'c', q: 'Q', o: ['a', 'b', 'c', 'd'], ok: 0 }]; } });
  const A = boot(), e = E(A);
  e.join(1e6, 'a', 'A');
  eq(e.view(1e6).cf[13], 1, 'a new room uses them in its games');
  e.control(1e6, 'start'); ok(opt && opt.my === 1, 'the bank is told so');
  e.control(1e6, 'my', 0); eq(e.state().my, 1, 'no change while a game runs');
  e.control(1e6, 'end'); e.control(1e6, 'my', 0); eq(e.view(1e6).cf[13], 0, 'after it they can be switched off');
  e.control(1e6, 'start'); ok(opt && opt.my === 0, 'and the bank is told');
}
console.log('5) the replacement of one of them follows the kind of the game (found live in preview.14: a knowledge question came in a logic-only game)');
{
  const KN = it => it.g !== 'math' && it.g !== 'logic' && it.g !== 'word' && it.k !== 'dyn' && it.k !== 'dy2';
  for (const [mix, a0, a1, tag] of [['iq', 0, 0, 'logic only, adults'], ['kn', 0, 0, 'knowledge only, adults'], ['iq', 8, 10, 'logic only, 8 to 10'], ['kn', 8, 10, 'knowledge only, 8 to 10'], ['iq', 15, 20, 'logic only, 15 to 20'], ['kn', 15, 20, 'knowledge only, 15 to 20']]) {
    const A = boot(), by = {}; A.QB.items().forEach(it => { by[it.id] = it; });
    for (let i = 1; i <= 9; i++) A.MY.add(...Q(i));
    const opt = { mix, my: 1 }; if (a0) { opt.a0 = a0; opt.a1 = a1; opt.md = 'grp'; }
    const g = A.QB.build('m', opt), mine = g.filter(q => q.my);
    ok(mine.length === 9 && mine.every(q => q.mx === mix), tag + ': the nine questions are in the game and carry its kind');
    let good = true, n = 0, why = '';
    for (const q of mine) {
      let cur = q; const all = g.slice();
      for (let k = 0; k < 6; k++) {      // the replacement, then the replacement of the replacement, six deep
        const r = A.QB.more(cur, all); n++;
        if (!r || r.my || r.mx !== mix || r.lv !== q.lv) { good = false; why = 'lost its kind or stage'; break; }
        if (mix === 'iq' && !(r.pk || (by[r.id] && by[r.id].g === 'logic'))) {
          // a game for children may have no pattern for an age: then, as in the game itself, a bank question for that age
          if (!(a0 && !r.pk)) { good = false; why = 'a knowledge question: ' + r.q; break; }
        }
        if (mix === 'kn' && (r.pk || !by[r.id] || !KN(by[r.id]))) { good = false; why = 'not knowledge: ' + (r.pk || r.q); break; }
        all.push(r); cur = r;
      }
      if (!good) break;
    }
    ok(good, tag + ': ' + n + ' replacements, six deep for each of the nine, all of the kind of the game' + (why ? ' (' + why + ')' : ''));
  }
  // adults, logic only: never a bank question that is not a thinking puzzle (this is the case that was seen live)
  { const A = boot(), by = {}; A.QB.items().forEach(it => { by[it.id] = it; }); for (let i = 1; i <= 20; i++) A.MY.add(...Q(i));
    const g = A.QB.build('l', { mix: 'iq', my: 1 }), mine = g.filter(q => q.my); let pats = 0, logic = 0, other = 0;
    mine.forEach(q => { const r = A.QB.more(q, g); if (r.pk) pats++; else if (by[r.id].g === 'logic') logic++; else other++; });
    ok(mine.length === 20 && other === 0 && pats + logic === 20, 'logic only, twenty of our questions replaced: ' + pats + ' patterns, ' + logic + ' thinking puzzles from the bank, ' + other + ' knowledge questions'); }
  // the mixed game is as it was: a bank question of the usual sort
  { const A = boot(); for (let i = 1; i <= 5; i++) A.MY.add(...Q(i));
    const g = A.QB.build('s', { mix: 'mix', my: 1 }), mine = g.filter(q => q.my);
    ok(mine.every(q => q.mx === undefined) && mine.map(q => A.QB.more(q, g)).every(r => r && !r.pk && r.mx === undefined), 'logic and knowledge: no mark, and the replacement is a bank question as before'); }
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
