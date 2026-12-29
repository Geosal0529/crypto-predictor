// «اشرح لاحقاً» (explain later) on the real pages: a display and three phones over the local relays.
//  1. the button: present in the question phases and at the reveal, with and without the special powers, absent in the lobby and between stages;
//     never wider than its row on phones of five sizes, the row and the buzzer zones keep their places
//  2. what the phone stores: the question when asked for, the answer and its explanation only once the display reveals them
//  3. asking at the reveal, taking a request back, a page reload in the middle of a game, a phone that asked for nothing
//  4. the end of the game: the button with its count, the list (question, right answer, explanation) equal to what the display holds;
//     back to the lobby: the list of the previous game; a new game closes it
//  5. the display: it holds every request with the names of those who asked (a lost message is sent again); after the game its final
//     screen offers «شرح الأسئلة (n)»; the review shows each question as at its reveal, with its picture, the right answer, the explanation
//     and who asked, at the sizes of a TV and of an iPad; the leader steps through it from the phone; a reload of the display keeps it
// Run: node build.js && node test/explain-e2e.js [folder for screenshots]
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
  const SIZES = [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 390, height: 844 }, { width: 430, height: 932 }, { width: 667, height: 331 }];
  const A = await T.player(room, 'سلمى', SIZES[0]), B = await T.player(room, 'جاد', SIZES[2]), C = await T.player(room, 'نور', SIZES[4]);
  await host.waitForFunction(() => window.__host.state().players.length === 3);
  const chip = p => p.evaluate(() => {
    const b = document.querySelector('.pwc.xl'), row = document.querySelector('.pw'), bz = document.querySelector('.buzz'), opts = document.querySelector('.popts');
    if (!b) return null;
    const r = b.getBoundingClientRect(), rr = row.getBoundingClientRect(), z = bz ? bz.getBoundingClientRect() : null, o = opts ? opts.getBoundingClientRect() : null;
    const kids = Array.prototype.map.call(row.children, c => { const k = c.getBoundingClientRect(); return { t: c.textContent, fits: c.scrollWidth <= c.clientWidth + 1, top: Math.round(k.top), w: Math.round(k.width), h: Math.round(k.height) }; });
    return { t: b.textContent, on: /\bon\b/.test(b.className), fits: b.scrollWidth <= b.clientWidth + 1, w: Math.round(r.width), h: Math.round(r.height), inRow: r.left >= rr.left - 0.5 && r.right <= rr.right + 0.5, onScreen: r.top >= 0 && r.bottom <= window.innerHeight + 0.5 && r.left >= 0 && r.right <= window.innerWidth + 0.5,
      kids, oneLine: kids.every(k => k.top === kids[0].top), clearBuzz: !z || r.top >= z.bottom - 0.5 || r.bottom <= z.top + 0.5 || r.left >= z.right - 0.5 || r.right <= z.left + 0.5, clearOpts: !o || r.top >= o.bottom - 0.5,
      scroll: document.documentElement.scrollHeight - window.innerHeight, msg: (document.querySelector('.pwm') || {}).textContent || '' };
  });
  const stored = p => p.evaluate(() => JSON.parse(localStorage.getItem('mq2.xl') || 'null'));
  const tap = p => p.evaluate(() => document.querySelector('.pwc.xl').click());
  const hq = () => host.evaluate(() => { const h = window.__host, G = h.state(), q = G.qs[G.qi]; return { ph: G.ph, n: G.qi + 1, u: G.u || 0, g: G.room + '/' + G.gid, q: q.q, pre: q.pre || '', o: q.o, ok: q.ok, w: String(q.xp || q.why || ''), pic: !!(q.vis || q.rev) }; });
  const held = () => host.evaluate(() => { const G = window.__host.state(); return G.xq.map(e => ({ u: e.u, n: e.n, rp: e.rp, q: e.q.q, by: e.by.map(id => (G.players.filter(p => p.id === id)[0] || {}).n).sort().join('+') })); });

  log('1. the lobby: no button yet, a line that tells of it');
  ok(await chip(A) === null && await chip(B) === null, 'no «اشرح لاحقاً» button in the lobby');
  ok(/اشرح لاحقاً/.test(await B.evaluate(() => (document.querySelector('.xtip') || {}).textContent || '')), 'the lobby tells a player about the button');
  ok(await B.evaluate(() => !document.querySelector('[data-act="xopen"]')), 'no list of a previous game on a phone that has none');

  // the first question is a picture pattern with an explanation of its own, the second a written fact (a capital) with a sentence
  await host.evaluate(() => {
    const h = window.__host, G = h.state(), d = h.dev;
    h.control('len', 's'); h.control('start');
    const pic = d.IQ.gen('cubes', 1); pic.lv = G.qs[0].lv; G.qs[0] = pic;
    const it = d.QB.items().filter(x => x.k === 'cap' && x.lv === 1)[0], fact = d.QB.realize(it); fact.lv = G.qs[1].lv; G.qs[1] = fact;
    localStorage.setItem('mq2.qs', JSON.stringify({ gid: G.gid, room: G.room, qs: G.qs }));
  });
  await T.waitPh(host, ['show', 'open']); await T.noMem(host);
  await T.waitPh(host, 'open'); await T.sleep(400);
  log('2. a question is open: the button on phones of three sizes, powers on');
  for (const [p, tag] of [[A, '320x568'], [B, '390x844'], [C, '667x331 turned']]) {
    const c = await chip(p);
    ok(!!c, tag + ': the button is there');
    if (!c) continue;
    ok(strip(c.t) === 'اشرح لاحقاً' && !c.on, tag + ': it reads «اشرح لاحقاً»');
    ok(c.fits && c.kids.every(k => k.fits), tag + ': its words and those of every power fit their buttons (' + c.kids.map(k => strip(k.t) + ' ' + k.w).join(', ') + ')');
    ok(c.inRow && c.onScreen && c.oneLine, tag + ': on one line with the powers, inside the screen');
    ok(c.clearBuzz && c.clearOpts, tag + ': clear of the buzzer and of the answers');
    ok(c.scroll <= 0, tag + ': the page does not scroll (' + c.scroll + ')');
    ok(c.h >= 34 && c.w >= 76, tag + ': large enough for a finger (' + c.w + 'x' + c.h + ')');
  }
  await A.screenshot({ path: out + '/xl-open-320.png' }); await C.screenshot({ path: out + '/xl-open-667.png' });

  log('3. asking during the question: stored without the answer, completed at the reveal');
  let q1 = await hq();
  await tap(A); await T.sleep(250);
  let c = await chip(A), s = await stored(A);
  ok(c && c.on && /سيُشرح/.test(c.t), 'the button turns to «سيُشرح ✓»');
  ok(/سيُشرح هذا السؤال في آخر المباراة/.test(c.msg), 'a line confirms it: ' + strip(c.msg));
  ok(c.fits && c.oneLine && c.scroll <= 0, 'the row keeps its shape after the press');
  ok(s && s.g === q1.g && s.it.length === 1 && s.it[0].n === q1.n, 'one entry stored for question ' + q1.n);
  ok(q1.pic && /مكعب/.test(q1.q), 'the question is the picture pattern set for this test: ' + strip(q1.q));
  let H = await held();
  ok(H.length === 1 && H[0].by === 'سلمى' && H[0].q === q1.q, 'the display holds the request with the name of the player: ' + JSON.stringify(H));
  // a lost message: the display forgets the request; the phone sees that its request is not held and sends it again
  await host.evaluate(() => { const G = window.__host.state(); G.xq.length = 0; window.__host.control('mu', G.mu); });
  await host.waitForFunction(() => window.__host.state().xq.length === 1, null, { timeout: 8000 }).catch(() => {});
  H = await held();
  ok(H.length === 1 && H[0].by === 'سلمى', 'a request the display did not get is sent again by the phone');
  ok(s && s.it[0].q === q1.q && JSON.stringify(s.it[0].o) === JSON.stringify(q1.o), 'the entry holds the question and its four answers');
  ok(s && s.it[0].ok === -1 && s.it[0].w === '', 'no answer and no explanation in the phone before the reveal');
  ok(await A.evaluate(w => { const S = window.__player.state(); return !('ok' in S) && !('w' in S) && (!w || JSON.stringify(S).indexOf(w) < 0); }, q1.w), 'the state the phone received holds neither of them');
  await A.screenshot({ path: out + '/xl-marked-320.png' });
  // nobody buzzes: the display reveals the answer when the time is over
  await T.waitPh(host, 'reveal', 90000); await T.sleep(500);
  q1 = await hq(); s = await stored(A);
  ok(s && s.it[0].ok === q1.ok && s.it[0].w === q1.w, 'at the reveal the entry gets the right answer and the explanation of the display (' + strip(q1.w).slice(0, 50) + ')');
  ok(q1.w.length > 0, 'this question has an explanation');
  c = await chip(A);
  ok(c && c.on, 'the button stays on at the reveal');
  log('4. asking at the reveal itself, and taking a request back');
  ok((await chip(B)) && !(await chip(B)).on, 'another phone: button offered at the reveal');
  await tap(B); await T.sleep(250);
  s = await stored(B);
  ok(s && s.it.length === 1 && s.it[0].ok === q1.ok && s.it[0].w === q1.w && s.it[0].q === q1.q, 'asked at the reveal: stored complete at once');
  H = await held();
  ok(H.length === 1 && H[0].by === 'جاد+سلمى', 'the display adds the second name to the same question: ' + (H[0] || {}).by);
  await tap(B); await T.sleep(250);
  s = await stored(B); c = await chip(B);
  ok((!s || !s.it.length) && c && !c.on, 'a second press takes the request back');
  ok(/أُلغي/.test(c.msg), 'and says so: ' + strip(c.msg));
  await tap(B); await T.sleep(250);
  ok((await stored(B)).it.length === 1, 'a third press asks again');
  H = await held();
  ok(H.length === 1 && H[0].by === 'جاد+سلمى', 'and the display holds both names again');

  log('5. the next question: a new button; a reload of the phone keeps the list; powers off');
  const next = async () => { const n0 = (await T.st(host)).qi, u0 = (await T.st(host)).u || 0; await host.waitForFunction(a => { const G = window.__host.state(); return (G.qi !== a[0] || (G.u || 0) !== a[1]) && G.ph === 'open'; }, [n0, u0], { timeout: 120000, polling: 50 }); await T.sleep(350); };
  await next();
  let q2 = await hq();
  c = await chip(A);
  ok(c && !c.on && strip(c.t) === 'اشرح لاحقاً', 'the button is off again for the next question');
  ok(!/سيُشرح هذا السؤال/.test(c.msg), 'the line of the question before is gone');
  await A.reload(); await A.waitForFunction(() => window.__player && window.__player.state() && document.querySelector('.pwc.xl'), null, { timeout: 20000 });
  s = await stored(A);
  ok(s && s.it.length === 1 && s.it[0].ok === q1.ok, 'after a reload the phone still holds its entry');
  await tap(A); await T.sleep(250);
  s = await stored(A);
  ok(s && s.it.length === 2 && s.it[1].n === q2.n && s.it[1].q === q2.q && s.it[1].ok === -1, 'a second entry, for question ' + q2.n + (q2.u ? ' (a replacement)' : ''));
  // the answer holder asks too: a right answer by C, who asks while holding the answer
  await C.evaluate(() => document.querySelector('.buzz').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  await T.waitPh(host, 'ans', 20000); await T.sleep(700);
  c = await chip(C);
  ok(c && c.fits && c.oneLine && c.clearOpts && c.onScreen, 'the answer holder sees the button, clear of the live answers');
  await tap(C); await T.sleep(200);
  ok(((await stored(C)) || { it: [] }).it.length === 1 && (await T.st(host)).ph === 'ans', 'asking does not answer: the display still waits for the answer');
  await C.screenshot({ path: out + '/xl-holder-667.png' });
  await C.evaluate(k => { const b = document.querySelectorAll('.popt')[k]; b.click(); }, q2.ok);
  await T.waitPh(host, 'reveal', 20000); await T.sleep(500);
  s = await stored(C);
  ok(s && s.it[0].ok === q2.ok && s.it[0].w === q2.w, 'the answer holder gets answer and explanation at the reveal as well');
  s = await stored(A);
  ok(s && s.it[1].ok === q2.ok && s.it[1].w === q2.w, 'and so does the phone that asked before');
  H = await held();
  ok(H.length === 2 && H[1].by === 'سلمى+نور' && H[1].q === q2.q && H[0].q === q1.q && H[1].n === H[0].n && H[1].rp === 1, 'the display holds the replaced question and its replacement as two entries under one number');
  // the third: the written fact
  await next();
  const q3 = await hq();
  ok(/عاصمة/.test(q3.q) && /^عاصمة .+ هي .+\.$/.test(q3.w), 'the next question is the capital set for this test, with its sentence: ' + q3.w);
  await tap(A); await T.sleep(300);
  H = await held();
  ok(H.length === 3 && H[2].by === 'سلمى' && H[2].q === q3.q, 'a third entry on the display');

  log('6. between stages and at the end');
  // run the rest of the game: C answers right when it can, nobody else buzzes
  let sawBoard = false, sawLevel = false;
  for (const stop = Date.now() + 240000; Date.now() < stop;) {
    const G = await T.st(host);
    if (G.ph === 'end') break;
    if ((G.ph === 'level' || G.ph === 'board') && !(G.ph === 'level' ? sawLevel : sawBoard)) {
      await T.sleep(250);
      if ((await T.st(host)).ph === G.ph) { ok(await chip(A) === null || !(await chip(A)), 'no button in the «' + G.ph + '» screen'); if (G.ph === 'level') sawLevel = true; else sawBoard = true; }
    }
    if (G.ph === 'open') await host.evaluate(() => window.__host.control('skip'));
    await T.sleep(120);
  }
  await T.waitPh(host, 'end', 30000); await T.sleep(700);
  ok(sawLevel || sawBoard, 'a screen between questions was checked');
  const endBtn = p => p.evaluate(() => { const b = document.querySelector('[data-act="xopen"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { t: b.textContent, fits: b.scrollWidth <= b.clientWidth + 1, in: r.left >= 0 && r.right <= window.innerWidth + 0.5 }; });
  let e = await endBtn(A);
  ok(e && /شروح أسئلتك هنا \(3\)/.test(e.t) && e.fits && e.in, 'end screen, 320 wide: «شروح أسئلتك هنا (3)» inside the screen');
  e = await endBtn(C);
  ok(e && /\(1\)/.test(e.t) && e.fits && e.in, 'end screen, turned phone: the button with its count of 1');
  await A.screenshot({ path: out + '/xl-end-320.png' });
  const list = p => p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.xli'), x => { const r = x.getBoundingClientRect(), g = s => (x.querySelector(s) || {}).textContent || ''; return { head: g('small'), q: g('.xq'), a: g('.xa'), w: g('.xw'), in: r.left >= -0.5 && r.right <= window.innerWidth + 0.5, wide: x.scrollWidth <= x.clientWidth + 1 }; }));
  await A.click('[data-act="xopen"]'); await T.sleep(300);
  let L = await list(A);
  ok(L.length === 3, 'the list has the three questions');
  ok(L[2] && strip(L[2].q) === strip(q3.q) && strip(L[2].w) === strip(q3.w) && /بديل/.test(L[1].head) && !/بديل/.test(L[0].head), 'third card: the capital with its sentence; the replacement is marked as one');
  ok(L[0] && strip(L[0].q) === strip(q1.q) && strip(L[0].a) === strip('الجواب الصحيح: ' + q1.o[q1.ok]) && strip(L[0].w) === strip(q1.w), 'first card: the question, its right answer and its explanation as the display holds them');
  ok(L[1] && strip(L[1].q) === strip(q2.q) && strip(L[1].a) === strip('الجواب الصحيح: ' + q2.o[q2.ok]) && strip(L[1].w) === strip(q2.w), 'second card likewise');
  ok(L.every(x => x.in && x.wide), 'every card inside the 320 wide screen');
  ok(await A.evaluate(() => { const t = document.querySelector('.note.pkq'), b = document.querySelector('.back'); return !!t && /شروح الأسئلة التي طلبتها/.test(t.textContent) && !!b && b.getBoundingClientRect().top < window.innerHeight; }), 'a title and a «رجوع» button at the top');
  ok(await A.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll');
  await A.screenshot({ path: out + '/xl-list-320.png', fullPage: true });
  await C.click('[data-act="xopen"]'); await T.sleep(300);
  L = await list(C);
  ok(L.length === 1 && L.every(x => x.in && x.wide) && strip(L[0].w) === strip(q2.w), 'turned phone: its one card, inside the screen');
  await C.screenshot({ path: out + '/xl-list-667.png', fullPage: true });
  await A.click('[data-act="xclose"]'); await T.sleep(200);
  ok(await A.evaluate(() => !document.querySelector('.xli') && !!document.querySelector('[data-act="xopen"]')), '«رجوع» returns to the end screen');

  log('6b. the display after the game: «شرح الأسئلة (3)» and the review');
  const inStage = (page, sel) => page.evaluate(sel => { const st = document.getElementById('stage').getBoundingClientRect(); return Array.prototype.map.call(document.querySelectorAll(sel), x => { const r = x.getBoundingClientRect(); return { t: x.textContent.replace(/\s+/g, ' ').trim().slice(0, 60), in: r.width > 0 && r.left >= st.left - 0.5 && r.right <= st.right + 0.5 && r.top >= st.top - 0.5 && r.bottom <= st.bottom + 0.5, fits: x.scrollWidth <= x.clientWidth + 1, dis: !!x.disabled, w: Math.round(r.width), h: Math.round(r.height) }; }); }, sel);
  let row = await inStage(host, '.startrow .btn');
  ok(row.length === 2 && /لعبة جديدة/.test(row[0].t) && /شرح الأسئلة \(3\)/.test(row[1].t) && row.every(x => x.in), 'final screen: «لعبة جديدة» and «شرح الأسئلة (3)», inside the screen: ' + row.map(x => x.t).join(' | '));
  ok(row[0].fits && row[1].fits, 'both buttons hold their words');
  await host.screenshot({ path: out + '/xl-end-display.png' });
  // the leader's phone opens the review
  const lead = await A.evaluate(() => { const b = document.querySelector('[data-act="rv"][data-v="open"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { t: b.textContent, in: r.left >= 0 && r.right <= window.innerWidth + 0.5, fits: b.scrollWidth <= b.clientWidth + 1 }; });
  ok(lead && /شرح الأسئلة على الشاشة \(3\)/.test(lead.t) && lead.in, 'the leader\'s phone offers «شرح الأسئلة على الشاشة (3)», inside the screen' + (lead && !lead.fits ? ' (words wider than the button)' : ''));
  ok(lead && lead.fits, 'its words fit the button at 320 wide');
  ok(await B.evaluate(() => !document.querySelector('[data-act="rv"]')), 'another player\'s phone has no such button');
  await A.evaluate(() => document.querySelector('[data-act="rv"][data-v="open"]').click());
  await host.waitForFunction(() => window.__host.state().rv === 0, null, { timeout: 8000 }); await T.sleep(500);
  const review = async tag => {
    const r = await host.evaluate(() => {
      const st = document.getElementById('stage').getBoundingClientRect(), G = window.__host.state(), e = G.xq[G.rv], g = s => document.querySelector(s), box = x => x ? x.getBoundingClientRect() : null;
      const inside = x => { const r = box(x); return !!r && r.width > 0 && r.left >= st.left - 0.5 && r.right <= st.right + 0.5 && r.top >= st.top - 0.5 && r.bottom <= st.bottom + 0.5; };
      const card = g('.qcard'), okOpt = g('.opt.ok'), vis = g('.vis'), why = g('.why'), qt = g('.qtext'), side = g('#side'), ban = g('#ban .msg'), pill = g('.pill.rvp'), body = g('.qbody');
      const over = (a, b) => { const x = box(a), y = box(b); return !!x && !!y && !(x.right <= y.left + 0.5 || y.right <= x.left + 0.5 || x.bottom <= y.top + 0.5 || y.bottom <= x.top + 0.5); };
      return { cls: document.getElementById('stage').className, n: e.n, q: e.q.q, ans: e.q.o[e.q.ok], w: String(e.q.why || e.q.xp || ''), why: String(e.q.why || ''), hasPic: !!(e.q.vis || e.q.rev),
        qtext: qt ? qt.textContent : '', okText: okOpt ? okOpt.querySelector('span').textContent : '', opts: document.querySelectorAll('.opt').length, noOpts: document.querySelectorAll('.opt.no').length,
        visIn: vis ? inside(vis) && box(vis).bottom <= box(body).bottom + 1 : null, svg: vis ? !!vis.querySelector('svg, .pzbox') : false, whyText: why ? why.textContent : '', head: g('.qhead') ? g('.qhead').textContent : '',
        cardIn: inside(card), sideIn: inside(side), banIn: inside(ban.parentNode), banText: ban.textContent, banFits: ban.scrollWidth <= ban.clientWidth + 1, pill: pill ? pill.textContent : '', pillIn: inside(pill),
        names: Array.prototype.map.call(side.querySelectorAll('.row .nm'), x => x.textContent), nav: Array.prototype.map.call(side.querySelectorAll('.rvnav .btn'), x => ({ t: x.textContent, dis: x.disabled, in: inside(x), fits: x.scrollWidth <= x.clientWidth + 1 })),
        navClear: !over(side.querySelector('.rvnav'), side.querySelector('.row:last-of-type')), textFits: qt ? qt.scrollHeight <= qt.clientHeight + 2 && qt.scrollWidth <= qt.clientWidth + 2 : false, bodyFits: body.scrollHeight <= body.clientHeight + 2,
        sideOverCard: over(side, card), topJoin: !!g('.top .join') };
    });
    ok(/\brv\b/.test(r.cls) && !/wide/.test(r.cls), tag + ': the review screen is up');
    ok(r.cardIn && r.sideIn && r.banIn && r.pillIn && !r.sideOverCard, tag + ': question card, side panel, answer strip and counter inside the screen, side by side');
    ok(r.opts === 4 && strip(r.okText) === strip(r.ans) && r.noOpts === 3, tag + ': four answers, the right one marked (' + strip(r.okText) + ')');
    ok(strip(r.banText) === strip('الجواب الصحيح: ' + r.ans) && r.banFits, tag + ': the strip reads the right answer');
    if (r.hasPic) { ok(r.visIn === true && r.svg, tag + ': the picture of the question is shown, inside its card'); ok(strip(r.qtext) === (r.why ? strip('الشرح: ' + r.why) : strip(r.q)), tag + ': above the picture, the explanation the display shows at a reveal, or the question when it has none: ' + strip(r.qtext).slice(0, 60)); }
    else { ok(strip(r.qtext) === strip(r.q), tag + ': the question text is shown'); ok(!r.w || strip(r.whyText) === strip(r.w), tag + ': its explanation under it: ' + strip(r.whyText).slice(0, 60)); }
    ok(r.textFits && r.bodyFits, tag + ': the text fits its box');
    ok(new RegExp('السؤال ' + r.n + ' من').test(r.head), tag + ': the header gives the number of the question (' + strip(r.head) + ')');
    ok(r.nav.length === 3 && r.nav.every(b => b.in && b.fits) && r.navClear, tag + ': «التالي», «السابق», «إغلاق الشروح» inside the panel, clear of the names');
    return r;
  };
  let R1 = await review('1280x720, first');
  ok(strip(R1.q) === strip(q1.q) && R1.hasPic && R1.names.sort().join('+') === 'جاد+سلمى', 'the first is the picture question, asked by سلمى and جاد');
  ok(/1\/3/.test(R1.pill) && R1.nav[1].dis && !R1.nav[0].dis, 'counter 1/3; «السابق» is off at the first');
  await host.screenshot({ path: out + '/xl-review-1.png' });
  let ls = await A.evaluate(() => ({ t: (document.querySelector('.rvs') || {}).textContent || '', nav: Array.prototype.map.call(document.querySelectorAll('.rvn button'), b => { const r = b.getBoundingClientRect(); return { t: b.textContent, dis: b.disabled, in: r.left >= 0 && r.right <= window.innerWidth + 0.5, fits: b.scrollWidth <= b.clientWidth + 1, h: Math.round(r.height) }; }) }));
  ok(/1 من 3/.test(ls.t) && ls.nav.length === 3 && ls.nav.every(b => b.in && b.fits && b.h >= 44) && ls.nav[1].dis, 'the leader\'s phone: «على الشاشة الآن … 1 من 3» with التالي, السابق, إغلاق');
  ok(await B.evaluate(() => /1 من 3/.test((document.querySelector('.rvs') || {}).textContent || '') && !document.querySelector('.rvn')), 'another phone reads the same line, without the controls');
  await A.screenshot({ path: out + '/xl-review-phone-320.png' });
  await A.evaluate(() => document.querySelector('.rvn [data-v="next"]').click());
  await host.waitForFunction(() => window.__host.state().rv === 1, null, { timeout: 8000 }); await T.sleep(400);
  let R2 = await review('1280x720, second');
  ok(strip(R2.q) === strip(q2.q) && R2.names.sort().join('+') === 'سلمى+نور' && /سؤال بديل/.test(R2.head), 'the second is the replacement question, asked by سلمى and نور, marked «سؤال بديل»');
  await host.screenshot({ path: out + '/xl-review-2.png' });
  // on the display itself: its own buttons
  await host.click('.rvnav [data-v="next"]'); await T.sleep(400);
  let R3 = await review('1280x720, third');
  ok(strip(R3.q) === strip(q3.q) && !R3.hasPic && strip(R3.whyText) === strip(q3.w) && R3.nav[0].dis, 'the third is the capital with its sentence; «التالي» is off at the last');
  await host.screenshot({ path: out + '/xl-review-3.png' });
  // a reload of the display in the middle of the review
  await host.reload(); await host.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 }); await T.sleep(600);
  ok((await T.st(host)).rv === 2 && (await T.st(host)).xq.length === 3, 'after a reload the display is still at the third of three');
  await review('after a reload, third');
  await host.click('.rvnav [data-v="prev"]'); await host.click('.rvnav [data-v="prev"]'); await T.sleep(400);
  R1 = await review('after a reload, first');
  ok(R1.hasPic && strip(R1.q) === strip(q1.q), 'and the picture question kept its picture');
  // the size of an iPad
  await host.setViewportSize({ width: 1024, height: 768 }); await T.sleep(500);
  await review('1024x768, first');
  await host.screenshot({ path: out + '/xl-review-ipad.png' });
  await host.setViewportSize({ width: 1280, height: 720 }); await T.sleep(300);
  await host.click('.rvnav [data-v="close"]'); await T.sleep(400);
  ok(await host.evaluate(() => !!document.querySelector('.final') && !/\brv\b/.test(document.getElementById('stage').className)), '«إغلاق الشروح» returns to the final screen');
  ok(await A.evaluate(() => !!document.querySelector('[data-act="rv"][data-v="open"]') && !document.querySelector('.rvs')), 'and the leader\'s phone offers to open it again');

  log('7. back to the lobby and a new game');
  await host.evaluate(() => window.__host.control('lobby')); await T.waitPh(host, 'lobby'); await T.sleep(500);
  e = await endBtn(A);
  ok(e && /شروح المباراة السابقة \(3\)/.test(e.t) && e.fits && e.in, 'the lobby offers «شروح المباراة السابقة (3)»');
  await A.click('[data-act="xopen"]'); await T.sleep(300);
  ok((await list(A)).length === 3 && await A.evaluate(() => /شروح المباراة السابقة/.test(document.querySelector('.note.pkq').textContent)), 'and opens the same three cards under that title');
  // the new game is played with the special powers off: the row then shows the button alone
  await host.evaluate(() => { window.__host.control('pu', 0); window.__host.control('start'); }); await T.waitPh(host, ['show', 'open'], 30000); await T.noMem(host); await T.waitPh(host, 'open', 60000); await T.sleep(400);
  ok(await A.evaluate(() => !document.querySelector('.xli') && !!document.querySelector('.buzz')), 'a new game closes the list: the phone shows the question');
  for (const [p, tag] of [[A, '320x568'], [B, '390x844'], [C, '667x331 turned']]) {
    c = await chip(p);
    ok(c && c.kids.length === 1 && c.fits && c.onScreen && c.clearBuzz && c.scroll <= 0, tag + ', powers off: the button alone in its row, inside the screen, clear of the buzzer' + (c ? ' (' + c.w + 'x' + c.h + ', row of ' + c.kids.length + ')' : ''));
    ok(c && /اشرح لاحقاً/.test(c.msg), tag + ', powers off: the line under it tells what the button does');
  }
  await A.screenshot({ path: out + '/xl-nopowers-320.png' });
  s = await stored(A);
  ok(s && s.it.length === 3, 'the list of the game before is kept until something is asked in the new game');
  await tap(A); await T.sleep(250);
  s = await stored(A);
  ok(s && s.it.length === 1 && s.g === room + '/' + (await T.st(host)).gid, 'the first request of the new game starts a new list');
  ok((await T.st(host)).xq.length === 1, 'and the display starts a new list as well');
  // a phone on the old page (no button) is not disturbed: the state still parses there; here only the size of the reveal state is measured
  await T.waitPh(host, 'reveal', 90000);
  const bytes = await host.evaluate(() => JSON.stringify(window.__host.engine.view(Date.now())).length);
  log('   size of a reveal state: ' + (bytes > 2 ? bytes + ' characters' : 'not measured'));
  // a game that ends with no request: the final screen tells where the button is
  await tap(A);      // still at the reveal of the question asked for above: the request is taken back
  await host.waitForFunction(() => window.__host.state().xq.length === 0, null, { timeout: 8000 }).catch(() => {});
  ok((await T.st(host)).xq.length === 0, 'a request taken back leaves the display without any');
  await host.evaluate(() => window.__host.control('end'));
  await T.waitPh(host, 'end', 20000); await T.sleep(500);
  const hint = await inStage(host, '.startrow .btn, .startrow .hint');
  ok(hint.length === 2 && /لعبة جديدة/.test(hint[0].t) && /لشرح سؤال بعد المباراة/.test(hint[1].t), 'final screen without requests: «لعبة جديدة» and a line that tells how to ask for an explanation');
  ok(hint.every(x => x.in), 'both inside the screen');
  ok(await A.evaluate(() => !document.querySelector('[data-act="rv"]') && /اشرح لاحقاً/.test((document.querySelector('.xtip') || {}).textContent || '')), 'the leader\'s phone has no review button then, and a line about «اشرح لاحقاً»');
  await host.screenshot({ path: out + '/xl-end-display-none.png' });
  ok(T.errors.length === 0, 'no page errors: ' + T.errors.slice(0, 3).join(' | '));
  await T.stop();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
