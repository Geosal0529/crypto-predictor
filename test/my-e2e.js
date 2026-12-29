// «أسئلتنا»: the parents' own questions on the real pages (a display and three phones over the local relays).
//  1. only the leader's phone offers them; the empty list; the switch «تدخل المباراة / لا تدخل»
//  2. the form at 320 px: what is refused and why; a saved question reaches the display's storage and the list of the phone;
//     what is typed stays in the form while the game's states keep arriving
//  3. deleting; the text copy; adding from a pasted text
//  4. a game: every written question is asked once, under the label «أسئلتنا», with its right answer; a player who asked for an
//     explanation gets the one the parent wrote; switched off, the next game has none
//  5. another player's phone never shows them; they are still there after a reload of the display
// Run: node build.js && node test/my-e2e.js [folder for screenshots]
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
const strip = s => String(s == null ? '' : s).replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
(async () => {
  const out = process.argv[2] || (__dirname + '/shots');
  const T = await setup({ fast: 3, lens: 's:2.2.2.1,m:7.7.7.4,l:10.10.10.6', rules: 'goldN:0,x2N:0' });
  const host = await T.host({ width: 1280, height: 720 });
  const room = (await T.st(host)).room;
  const A = await T.player(room, 'أم ليلى', { width: 320, height: 568 }), B = await T.player(room, 'ليلى', { width: 390, height: 844 }), C = await T.player(room, 'جاد', { width: 390, height: 844 });
  await host.waitForFunction(() => window.__host.state().players.length === 3);
  const mine = () => host.evaluate(() => window.__host.dev.MY.list().map(e => ({ i: e.i, q: e.q, o: e.o, x: e.x })));
  const click = (p, sel) => p.evaluate(sel => { const b = document.querySelector(sel); if (!b) throw new Error('no ' + sel); b.click(); }, sel);
  const txt = (p, sel) => p.evaluate(sel => { const b = document.querySelector(sel); return b ? b.textContent : null; }, sel);
  const inside = p => p.evaluate(() => ({ sx: document.documentElement.scrollWidth - window.innerWidth, all: Array.prototype.map.call(document.querySelectorAll('#bd button, #bd input, #bd textarea, #bd .xli, #bd .whob'), x => { const r = x.getBoundingClientRect(); return { t: (x.textContent || x.id || '').replace(/\s+/g, ' ').trim().slice(0, 30), in: r.width === 0 || (r.left >= -0.5 && r.right <= window.innerWidth + 0.5), fits: x.tagName !== 'BUTTON' || x.scrollWidth <= x.clientWidth + 1, h: Math.round(r.height), tag: x.tagName }; }) }));
  const fill = async (p, v) => { for (const [id, val] of Object.entries(v)) await p.fill('#' + id, val); };

  log('1. the leader\'s phone only');
  await A.waitForSelector('[data-act="myopen"]');
  ok(/أسئلتنا/.test(await txt(A, '[data-act="myopen"]')) && /اكتبوا أسئلتكم/.test(await txt(A, '[data-act="myopen"]')), 'the leader\'s lobby has «أسئلتنا — اكتبوا أسئلتكم»');
  ok(await B.evaluate(() => !document.querySelector('[data-act="myopen"]')), 'another player\'s lobby has no such button');
  await click(A, '[data-act="myopen"]'); await A.waitForFunction(() => /لا أسئلة بعد/.test(document.getElementById('bd').textContent), null, { timeout: 8000 });
  ok(/\bon\b/.test(await A.evaluate(() => document.querySelector('.mys [data-v="my:1"]').className)), 'the list is empty; «تدخل المباراة» is chosen at first');
  let g = await inside(A);
  ok(g.sx <= 0 && g.all.every(x => x.in && x.fits), 'the empty screen at 320 px: everything inside, every word fits');

  log('2. the form');
  await click(A, '[data-act="myadd"]'); await A.waitForSelector('#myq');
  g = await inside(A);
  ok(g.all.filter(x => x.tag !== 'BUTTON').length === 6 && g.sx <= 0 && g.all.every(x => x.in && x.fits) && g.all.filter(x => x.tag === 'INPUT').every(x => x.h >= 44), 'a question box, four answer boxes (the right one first) and an explanation box, all inside the 320 px screen');
  await A.screenshot({ path: out + '/my-form-320.png', fullPage: true });
  await click(A, '[data-act="mysave"]');
  ok(/اكتب نص السؤال/.test(await txt(A, '#myerr')), 'saving an empty form: «اكتب نص السؤال…»');
  await fill(A, { myq: 'ما اسم جدّتنا التي نزورها كل جمعة؟' }); await click(A, '[data-act="mysave"]');
  ok(/اكتب الجواب الصحيح وثلاثة أجوبة خاطئة/.test(await txt(A, '#myerr')), 'without answers: «اكتب الجواب الصحيح وثلاثة أجوبة خاطئة»');
  await fill(A, { my0: 'تيتا سعاد', my1: 'تيتا هدى', my2: 'تيتا سعاد', my3: 'تيتا مريم' }); await click(A, '[data-act="mysave"]');
  ok(/جوابان متطابقان/.test(await txt(A, '#myerr')) && (await mine()).length === 0, 'two equal answers: refused on the phone, nothing sent');
  // what is typed survives the states that keep arriving from the display
  await T.sleep(4200); await host.evaluate(() => window.__host.control('mu', 0)); await T.sleep(600);
  ok((await A.inputValue('#myq')) === 'ما اسم جدّتنا التي نزورها كل جمعة؟' && (await A.inputValue('#my0')) === 'تيتا سعاد', 'after five seconds of game states the typed text is still in the form');
  await fill(A, { my2: 'تيتا نوال', myx: 'تيتا سعاد أم بابا، وبيتها في حي الميدان.' });
  await click(A, '[data-act="mysave"]');
  await A.waitForFunction(() => document.querySelectorAll('.xli').length === 1, null, { timeout: 10000 });
  let M = await mine();
  ok(M.length === 1 && M[0].q === 'ما اسم جدّتنا التي نزورها كل جمعة؟' && M[0].o.join('|') === 'تيتا سعاد|تيتا هدى|تيتا نوال|تيتا مريم' && M[0].x === 'تيتا سعاد أم بابا، وبيتها في حي الميدان.', 'saved: the display holds the question, the right answer first, and the explanation');
  ok(/حُفظ السؤال على شاشة اللعبة/.test(await txt(A, '#mymsg')), 'the phone says so and shows the list');
  const card = await A.evaluate(() => { const x = document.querySelector('.xli'); return { q: x.querySelector('.xq').textContent, a: x.querySelector('.xa').textContent, w: x.querySelectorAll('.dim')[0].textContent, x: (x.querySelector('.xw') || {}).textContent, del: !!x.querySelector('[data-act="mydel"]') }; });
  ok(card.q === M[0].q && /الجواب الصحيح: تيتا سعاد/.test(card.a) && /تيتا هدى، تيتا نوال، تيتا مريم/.test(card.w) && card.x === M[0].x && card.del, 'its card: question, right answer, the three wrong ones, the explanation, and «حذف هذا السؤال»');
  await A.waitForFunction(() => /1، تدخل المباراة/.test((document.querySelector('.snd.myl') || { textContent: '' }).textContent) || true);
  await host.waitForFunction(() => /أسئلتنا: 1، تدخل المباراة/.test((document.querySelector('.snd.myl') || { textContent: '' }).textContent), null, { timeout: 6000 }).catch(() => {});
  ok(/أسئلتنا: 1، تدخل المباراة/.test(await txt(host, '.snd.myl') || ''), 'the display\'s lobby reads «أسئلتنا: 1، تدخل المباراة» (the question itself is not shown there)');
  ok(await host.evaluate(() => !/جدّتنا|تيتا/.test(document.getElementById('stage').textContent)), 'nothing of the question or its answers is on the display before the game');
  // the same question again, then two more
  const add = async (q, o, x) => { await click(A, '[data-act="myadd"]'); await A.waitForSelector('#myq'); await fill(A, { myq: q, my0: o[0], my1: o[1], my2: o[2], my3: o[3], myx: x || '' }); await click(A, '[data-act="mysave"]'); };
  await add('ما اسم جدّتنا التي نزورها كل جمعة؟', ['أ', 'ب', 'ج', 'د']);
  await A.waitForFunction(() => /موجود من قبل/.test(document.getElementById('myerr').textContent), null, { timeout: 8000 });
  ok((await mine()).length === 1, 'the same question again: «هذا السؤال موجود من قبل», still one on the display');
  await click(A, '[data-act="myback"]'); await A.waitForSelector('.xli');
  await add('في أي مدينة وُلد بابا؟', ['حلب', 'دمشق', 'حمص', 'اللاذقية'], 'وُلد بابا في حلب عام 1985.'); await A.waitForFunction(() => document.querySelectorAll('.xli').length === 2, null, { timeout: 10000 });
  await add('كم عمر ليلى؟', ['9', '8', '10', '7']); await A.waitForFunction(() => document.querySelectorAll('.xli').length === 3, null, { timeout: 10000 });
  M = await mine(); ok(M.length === 3 && M[2].x === '', 'three saved, the third without an explanation');
  g = await inside(A); ok(g.sx <= 0 && g.all.every(x => x.in && x.fits), 'the list of three at 320 px: every card and button inside the screen');
  await A.screenshot({ path: out + '/my-list-320.png', fullPage: true });

  log('3. deleting, copying, pasting');
  await click(A, '.xli:nth-child(2) [data-act="mydel"]'); await A.waitForFunction(() => document.querySelectorAll('.xli').length === 2, null, { timeout: 8000 });
  M = await mine(); ok(M.length === 2 && !M.some(e => /بابا/.test(e.q)), 'the second is deleted on the display and gone from the list');
  await click(A, '[data-act="mycopy"]'); await T.sleep(300);
  const want = await host.evaluate(() => window.__host.dev.MY.toText(window.__host.dev.MY.list()));
  const got = await A.inputValue('#myct');
  ok(got === want && /^س: /.test(got) && got.split('\n\n').length === 2 && await A.evaluate(() => document.getElementById('mycp').style.display !== 'none'), 'the copy: a box shows the whole text, two blocks, exactly what the display holds');
  const pasted = 'س: ما لون باب بيت جدّو؟\nص: أخضر\nخ: أزرق\nخ: بني\nخ: أبيض\nش: دهنه جدّو بالأخضر قبل سنتين.\n\nس: ناقص؟\nص: نعم\nخ: لا\n\nس: كم ولداً في العائلة؟\nص: 3\nخ: 2\nخ: 4\nخ: 5\n\n' + got;
  await click(A, '[data-act="mypaste"]'); await A.waitForSelector('#mytx'); await A.fill('#mytx', pasted); await click(A, '[data-act="myimport"]');
  await A.waitForFunction(() => document.querySelectorAll('.xli').length === 4, null, { timeout: 15000 });
  M = await mine();
  ok(M.length === 4 && M.some(e => e.q === 'ما لون باب بيت جدّو؟' && e.o[0] === 'أخضر' && /دهنه جدّو/.test(e.x)) && M.some(e => e.q === 'كم ولداً في العائلة؟'), 'a pasted text adds its two complete new questions');
  ok(/أُضيف 2، ولم يُضف 3/.test(await txt(A, '#mymsg')), 'and the phone reports what was left out (one incomplete, two already there): ' + strip(await txt(A, '#mymsg')));
  const leak = await B.evaluate(() => { const t = document.getElementById('app').textContent, m = /جدّتنا|تيتا|بيت جدّو|كم عمر ليلى|وُلد بابا|كم ولداً في العائلة/.exec(t); return { card: !!document.querySelector('.xli'), form: !!document.querySelector('.myf'), hit: m ? t.slice(Math.max(0, m.index - 20), m.index + 30) : '' }; });
  ok(!leak.card && !leak.form && !leak.hit, 'another player\'s phone shows nothing of all this' + (leak.hit ? ' (found: ' + leak.hit + ')' : ''));

  log('4. a game with them');
  await click(A, '[data-act="myclose"]'); await A.waitForSelector('[data-act="myopen"]');
  ok(/4، تدخل المباراة/.test(await txt(A, '[data-act="myopen"]')), 'the leader\'s lobby button reads «4، تدخل المباراة»');
  await host.evaluate(() => { window.__host.control('len', 's'); window.__host.control('start'); });
  await T.waitPh(host, ['show', 'open']); await T.noMem(host);
  let s = await T.st(host);
  const my = s.qs.filter(q => q.my);
  ok(s.qs.length === 6 && my.length === 4 && new Set(my.map(q => q.q)).size === 4, 'the game of 6 questions holds the four written ones, each once (places ' + s.qs.map((q, i) => q.my ? i + 1 : '').filter(Boolean).join(', ') + ')');
  ok(my.every(q => { const e = M.filter(x => x.q === q.q)[0]; return e && q.o[q.ok] === e.o[0] && q.o.slice().sort().join('|') === e.o.slice().sort().join('|') && q.xp === e.x && q.c === 'أسئلتنا'; }), 'each with its four answers, the right one marked, its explanation, and the label «أسئلتنا»');
  // play to the first written question that has an explanation; B asks for an explanation and C answers right
  let seen = null;
  for (const stop = Date.now() + 240000; Date.now() < stop && !seen;) {
    s = await T.st(host);
    if (s.ph === 'end') break;
    const q = s.qs[s.qi];
    if (s.ph === 'open' && q && q.my && q.xp) { seen = q; break; }
    if (s.ph === 'open') await host.evaluate(() => window.__host.control('skip'));
    await T.sleep(100);
  }
  ok(!!seen, 'a written question with an explanation came up');
  if (seen) {
    await T.sleep(400);
    const tv = await host.evaluate(() => ({ chip: document.querySelector('.qhead .chip').textContent, q: document.querySelector('.qtext').textContent, opts: Array.prototype.map.call(document.querySelectorAll('.opt span'), x => x.textContent), fits: (() => { const t = document.querySelector('.qtext'); return t.scrollHeight <= t.clientHeight + 2; })() }));
    ok(tv.chip === 'أسئلتنا' && tv.q === seen.q && tv.opts.join('|') === seen.o.join('|') && tv.fits, 'the display shows it like any question, labelled «أسئلتنا»');
    await host.screenshot({ path: out + '/my-tv-question.png' });
    await click(B, '.pwc.xl'); await T.sleep(300);
    await C.evaluate(() => document.querySelector('.buzz').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
    await T.waitPh(host, 'ans', 10000); await T.sleep(700);
    await C.evaluate(k => document.querySelectorAll('.popt')[k].click(), seen.ok);
    await T.waitPh(host, 'reveal', 10000); await T.sleep(500);
    s = await T.st(host);
    ok(s.players.filter(p => p.n === 'جاد')[0].s > 0 && /صح/.test(await txt(host, '#ban .msg')), 'the right answer is scored as usual');
    const st = await B.evaluate(() => JSON.parse(localStorage.getItem('mq2.xl')));
    ok(st && st.it.length === 1 && st.it[0].q === seen.q && st.it[0].w === seen.xp && st.it[0].o[st.it[0].ok] === seen.o[seen.ok], 'the player who pressed «اشرح لاحقاً» gets the explanation the parent wrote: ' + (st && st.it[0] ? st.it[0].w : ''));
    const wy = await host.evaluate(() => { const w = document.querySelector('.why'), st = document.getElementById('stage').getBoundingClientRect(), body = document.querySelector('.qbody'); if (!w) return null; const r = w.getBoundingClientRect(); return { t: w.textContent, in: r.left >= st.left && r.right <= st.right && r.bottom <= body.getBoundingClientRect().bottom + 1, fits: body.scrollHeight <= body.clientHeight + 2 }; });
    ok(wy && wy.t === seen.xp && wy.in && wy.fits, 'at the reveal the display prints the parent\'s explanation under the question, inside its card');
    await host.screenshot({ path: out + '/my-tv-reveal.png' });
  }
  await host.evaluate(() => { const h = window.__host; h.control('pause'); h.control('end'); }); await T.waitPh(host, 'end'); await T.sleep(400);
  // the review on the display shows the parent's explanation under the question
  await host.evaluate(() => window.__host.control('rv', 'open')); await T.sleep(400);
  if (seen) ok(strip(await txt(host, '.why') || '') === strip(seen.xp) && strip(await txt(host, '.qtext')) === strip(seen.q), 'the review after the game shows the question with the parent\'s explanation under it');
  await host.screenshot({ path: out + '/my-tv-review.png' });
  await host.evaluate(() => { const h = window.__host; h.control('rv', 'close'); h.control('lobby'); }); await T.waitPh(host, 'lobby');
  // switched off
  await A.waitForSelector('[data-act="myopen"]'); await click(A, '[data-act="myopen"]'); await A.waitForSelector('.mys');
  await click(A, '.mys [data-v="my:0"]'); await host.waitForFunction(() => window.__host.state().my === 0);
  ok(/أسئلتنا: 4، لا تدخل المباراة/.test(await txt(host, '.snd.myl') || ''), 'switched off from the phone: the display reads «أسئلتنا: 4، لا تدخل المباراة»');
  await host.evaluate(() => window.__host.control('start')); await T.waitPh(host, ['show', 'open']);
  s = await T.st(host); ok(s.qs.length === 6 && s.qs.every(q => !q.my), 'and the next game has none of them');
  await host.evaluate(() => { const h = window.__host; h.control('pause'); h.control('end'); h.control('lobby'); h.control('my', 1); });

  log('5. after a reload of the display');
  await host.reload(); await host.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 }); await T.sleep(500);
  M = await mine(); s = await T.st(host);
  ok(M.length === 4 && s.my === 1 && /أسئلتنا: 4، تدخل المباراة/.test(await txt(host, '.snd.myl') || ''), 'the four questions and the switch are still there');
  ok(T.errors.length === 0, 'no page errors: ' + T.errors.slice(0, 3).join(' | '));
  await T.stop();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
