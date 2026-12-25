// A question nobody buzzes on: what the display and the phones show, and the automatic pause after five silent questions in a row.
// Checks that the texts fit on a full-HD and on a 1280x720 display and saves screenshots (test/shots/sw-*.png).
// Run: node test/swap-shots.js        (about one minute)
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
const LONG = ['ابتكار الشبكة العنكبوتية العالمية', 'اختراع الطباعة بالحروف المتحركة', 'كتاب «المناظر» في علم البصريات', 'عروس البحر الأبيض المتوسط'];
(async () => {
  const T = await setup({ fast: 4, rules: 'goldN:0,x2N:0' });
  for (const vp of [{ width: 1920, height: 1080 }, { width: 1280, height: 720 }]) {
    const tag = vp.width + 'x' + vp.height, host = await T.host(vp), room = (await T.st(host)).room;
    const A = await T.player(room, 'ليلى', { width: 390, height: 664 }), B = await T.player(room, 'سامي', { width: 320, height: 454 });
    await host.waitForFunction(() => window.__host.state().players.length === 2);
    const until = (f, a) => host.waitForFunction(f, a, { timeout: 60000, polling: 25 });
    const st = () => T.st(host);
    const shot = (p, n) => p.screenshot({ path: __dirname + '/shots/sw-' + tag + '-' + n + '.png' });
    const inside = sel => host.evaluate(s => { const st = document.getElementById('stage').getBoundingClientRect(), e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { in: b.left >= st.left - 1 && b.right <= st.right + 1 && b.top >= st.top - 1 && b.bottom <= st.bottom + 1, clip: e.scrollWidth > e.clientWidth + 1, text: e.innerText.trim() }; }, sel);
    await A.click('[data-act=len][data-v=s]'); await A.click('[data-act=start]');
    await until(() => window.__host.state().qs.length > 0);
    await host.evaluate(o => { window.__host.state().qs[0].o = o.slice(); }, LONG);      // the longest answers of the bank, to stress the banner
    // 1. nobody buzzes: answer shown, replacement announced
    await until(() => window.__host.state().ph === 'reveal'); let s = await st();
    ok(s.end === 'time' && !!s.nx, tag + ': the first question ran out with no buzz and a replacement is waiting');
    let m = await inside('#ban .msg'); ok(m && m.in && /لم يكبس أحد/.test(m.text) && m.text.includes(LONG[s.qs[0].ok]), tag + ': banner announces it with the answer, inside the screen: ' + (m && m.text));
    const fits = await host.evaluate(() => { const b = document.querySelector('#ban .msg'), p = document.getElementById('ban').getBoundingClientRect(), r = b.getBoundingClientRect(); return r.left >= p.left && r.right <= p.right && r.height <= p.height + 1; });
    ok(fits, tag + ': the banner text stays inside the banner even with the longest answer');
    ok(/لا يُحتسب: يأتي بديله بالرقم نفسه/.test(await host.evaluate(() => document.getElementById('toast').innerText)) && (await host.evaluate(() => document.getElementById('toast').className)).includes('on'), tag + ': a short notice on the display says the question does not count and a replacement is coming');
    await A.waitForFunction(() => /لا يُحتسب/.test(document.getElementById('bd').innerText)); await shot(host, 'reveal'); await shot(A, 'phone-reveal');
    ok((await A.evaluate(() => document.documentElement.scrollHeight <= innerHeight)) && (await B.evaluate(() => document.documentElement.scrollHeight <= innerHeight)), tag + ': the phone notice fits without scrolling');
    // 2. the replacement under the same number
    await until(() => window.__host.state().ph === 'open' && window.__host.state().rp === 1); s = await st();
    m = await inside('.chip.alt'); ok(m && m.in && m.text === 'سؤال بديل', tag + ': the replacement is marked on the display');
    m = await inside('.qn'); ok(m && m.in && /السؤال 1 من/.test(m.text), tag + ': it keeps number 1: ' + (m && m.text));
    const head = await host.evaluate(() => { const h = document.querySelector('.qhead'), kids = [].slice.call(h.children).map(e => e.getBoundingClientRect()); return kids.every((b, i) => kids.every((c, j) => i === j || b.right <= c.left + 1 || c.right <= b.left + 1 || b.bottom <= c.top + 1 || c.bottom <= b.top + 1)); });
    ok(head, tag + ': the chips in the question header do not overlap');
    await shot(host, 'replacement');
    ok((await A.locator('.pgh').count()) === 4 && (await A.locator('.buzz.on').count()) === 1, tag + ': phones are ready to buzz on the replacement');
    // 3. five silent questions in a row: the game pauses itself
    await until(() => window.__host.state().paused === 2, null); s = await st();
    ok(s.qi === 0 && s.rp === 5 && s.ph === 'show', tag + ': after five silent questions the game pauses, still at number 1 (replacement ' + s.rp + ')');
    m = await inside('#pz small'); ok(m && m.in && /5 أسئلة بلا أي كبسة/.test(m.text), tag + ': the display says why: ' + (m && m.text));
    m = await inside('#resume'); ok(m && m.in, tag + ': with a button to go on');
    await A.waitForFunction(() => /توقفت اللعبة/.test(document.getElementById('bd').innerText)); await B.waitForFunction(() => /توقفت اللعبة/.test(document.getElementById('bd').innerText));
    ok(/متابعة اللعبة/.test(await A.evaluate(() => document.body.innerText)) && /قائد اللعبة/.test(await B.evaluate(() => document.getElementById('bd').innerText)), tag + ': the leader is told to resume, the others to wait for the leader');
    ok((await A.evaluate(() => document.documentElement.scrollHeight <= innerHeight)) && (await B.evaluate(() => document.documentElement.scrollHeight <= innerHeight)), tag + ': pause screens fit on the phones');
    await shot(host, 'autopause'); await shot(A, 'phone-autopause-leader'); await shot(B, 'phone-autopause');
    const used = (await st()).u; await T.sleep(2500); ok((await st()).u === used && (await st()).paused === 2, tag + ': nothing moves while it waits');
    // 4. resume from the display button; the game goes on and a buzz counts
    await host.click('#resume'); await until(() => window.__host.state().paused === 0); await until(() => window.__host.state().ph === 'open');
    await B.waitForSelector('.buzz.on'); await B.tap('.buzz'); await until(() => window.__host.state().ph === 'ans'); s = await st();
    await B.waitForSelector('.popts.live:not(.arm)'); await B.tap('.popt[data-v="' + s.qs[s.qi].ok + '"]'); await until(() => window.__host.state().ph === 'reveal'); s = await st();
    ok(s.end === 'ok' && s.players[1].s === 100 && s.idle === 0, tag + ': resumed from the display; the next buzz counts and the silent run is over');
    await until(() => window.__host.state().qi === 1); ok(true, tag + ': then the number advances');
    await host.evaluate(() => window.__host.control('end'));
    for (const p of [A, B]) await p.context().close(); await host.context().close();
  }
  const errs = T.errors.filter(e => !/WebSocket connection to/.test(e));
  ok(errs.length === 0, 'no page errors: ' + JSON.stringify(errs).slice(0, 300));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await T.stop(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
