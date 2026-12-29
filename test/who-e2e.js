// «من يلعب؟», the age range and the head start of the young players on the real pages (display and three phones over the local relays).
//  1. the display's settings card: the choice and the ages, set by its own buttons; the lobby stays inside the screen at TV and iPad sizes
//  2. the leader's phone: the «من يلعب؟» screen (six choices, two age steppers, the head-start switch) at 320 and 390 px
//  3. every phone: «أنا من الصغار / أنا من الكبار» in a children's game only; kept over a reload; sent again if the display lost it
//  4. a game for a child of 8 to 10 with two adults: every question is aimed at 8 to 10; when a question opens the adults' buzzers wait,
//     the child's is live; an adult's early touch does nothing; the adults' buzzers open when the head start is over
//  5. a group of 13 to 15 gets questions for those ages and no head start; a group of 20 to 50 gets the usual game
//  6. the choice is kept for the next room on the same display
// Run: node build.js && node test/who-e2e.js [folder for screenshots]
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
const strip = s => String(s == null ? '' : s).replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
(async () => {
  const out = process.argv[2] || (__dirname + '/shots');
  const FAST = 2;
  const T = await setup({ fast: FAST, lens: 's:2.2.2.1,m:7.7.7.4,l:10.10.10.6', rules: 'goldN:0,x2N:0' });
  let host = await T.host({ width: 1280, height: 720 });
  const st = () => T.st(host);
  const card = () => host.evaluate(() => {
    const S = document.getElementById('stage').getBoundingClientRect(), g = s => document.querySelector(s), B = x => x.getBoundingClientRect();
    const ins = x => { const r = B(x); return r.width > 0 && r.left >= S.left - 0.5 && r.right <= S.right + 0.5 && r.top >= S.top - 0.5 && r.bottom <= S.bottom + 0.5; };
    const rows = Array.prototype.map.call(document.querySelectorAll('.cfg .cf'), x => ({ t: x.textContent.replace(/\s+/g, ' ').trim(), in: ins(x), fits: x.scrollWidth <= x.clientWidth + 1 }));
    const col = Array.prototype.map.call(document.querySelectorAll('.lob-l > *'), x => { const r = B(x); return { c: x.className, top: r.top, bottom: r.bottom, in: ins(x) }; });
    const who = g('.cf.who .wn'), ag = document.querySelectorAll('.cf.ag b'), btns = Array.prototype.map.call(document.querySelectorAll('.cf.who .sb, .cf.ag .sb'), x => { const r = B(x); return { w: Math.round(r.width), h: Math.round(r.height), dis: x.disabled, c: x.getAttribute('data-c'), v: x.getAttribute('data-v') }; });
    let overlap = false; for (let i = 1; i < col.length; i++) if (col[i].top < col[i - 1].bottom - 0.5) overlap = true;
    const rules = g('.rules'), pl = g('.plist');
    return { rows, col, overlap, who: who ? who.textContent : null, whoFits: who ? who.scrollWidth <= who.clientWidth + 1 : false, a0: ag[0] ? ag[0].textContent : null, a1: ag[1] ? ag[1].textContent : null, btns, rules: rules && getComputedStyle(rules).display !== 'none' ? rules.textContent : '', plIn: pl ? ins(pl) : true, qr: ins(g('.qrbox')), qrW: Math.round(B(g('.qrbox')).width), unit: parseFloat(getComputedStyle(document.documentElement).fontSize) };
  });

  log('1. the display\'s settings card');
  for (const vp of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 1920, height: 1080 }]) {
    await host.setViewportSize(vp); await T.sleep(350);
    const c = await card(), tag = vp.width + 'x' + vp.height;
    ok(c.rows.length === 5 && /من يلعب؟/.test(c.rows[0].t) && /الأعمار/.test(c.rows[1].t), tag + ': five rows, «من يلعب؟» and «الأعمار» first (' + c.rows.map(r => r.t).join(' | ') + ')');
    ok(c.who === 'مجموعة' && c.a0 === '20' && c.a1 === '50' && c.whoFits, tag + ': a new room shows «مجموعة», 20 to 50');
    ok(c.rows.every(r => r.in && r.fits) && c.col.every(x => x.in) && !c.overlap && c.qr, tag + ': the QR code, the room code, the card and the notes under it inside the screen, none over another');
    ok(c.qrW / c.unit >= 18.5, tag + ': the QR code is ' + c.qrW + ' px wide (' + (c.qrW / c.unit).toFixed(1) + ' units)');
    ok(c.btns.length === 6 && c.btns.every(b => b.w / c.unit >= 2.2 && b.h / c.unit >= 2.2), tag + ': six buttons for the choice and the ages');
  }
  await host.setViewportSize({ width: 1280, height: 720 }); await T.sleep(300);
  await host.screenshot({ path: out + '/who-tv-grp.png' });
  await host.click('.cf.who .sb[aria-label="الاختيار التالي"]'); await T.sleep(250);
  let c = await card(), s = await st();
  ok(s.md === 'dad' && c.who === 'ولد مع أبيه' && c.a0 === '8' && c.a1 === '10' && /عمر الأولاد/.test(c.rows[1].t), 'a click on the display: «ولد مع أبيه», the children\'s ages 8 to 10');
  ok(/الأسئلة لعمر 8 إلى 10\./.test(c.rules) && /من اختار «من الصغار» في هاتفه يُفتح زره قبل الكبار بـ4 ثوانٍ/.test(c.rules), 'the rules line tells the ages and the head start: ' + strip(c.rules).slice(0, 110));
  for (let i = 0; i < 3; i++) { await host.click('.cf.ag .sb[data-c="a0"][aria-label="أقل"]'); await T.sleep(120); }
  c = await card(); s = await st();
  ok(s.a0 === 5 && c.a0 === '5' && c.btns.filter(b => b.c === 'a0')[0].dis, 'the lower age steps down to 5 and stops there');
  await host.click('.cf.ag .sb[data-c="a1"][aria-label="أقل"]'); await host.click('.cf.ag .sb[data-c="a1"][aria-label="أقل"]'); await T.sleep(200);
  s = await st(); ok(s.a0 === 5 && s.a1 === 8, 'the upper age steps down: 5 to 8');
  for (const k of ['mom', 'par', 'rel', 'sib', 'grp']) { await host.click('.cf.who .sb[aria-label="الاختيار التالي"]'); await T.sleep(120); s = await st(); c = await card(); ok(s.md === k && c.whoFits && c.rows.every(r => r.in && r.fits), 'next: «' + c.who + '» fits its row'); if (k === 'sib') await host.screenshot({ path: out + '/who-tv-sib.png' }); }
  await host.click('.cf.who .sb[aria-label="الاختيار السابق"]'); await T.sleep(150); s = await st();
  ok(s.md === 'sib' && s.a0 === 6 && s.a1 === 12, 'previous from the group: «ولد مع إخوته», 6 to 12');
  await host.evaluate(() => window.__host.control('md', 'grp'));

  log('2. the leader\'s phone');
  const room = (await st()).room;
  const A = await T.player(room, 'أبو سامي', { width: 320, height: 568 }), K = await T.player(room, 'سامي', { width: 390, height: 844 }), B = await T.player(room, 'أم سامي', { width: 667, height: 331 });
  await host.waitForFunction(() => window.__host.state().players.length === 3);
  await A.waitForSelector('.whob');
  ok(/مجموعة، من 20 إلى 50/.test(strip(await A.textContent('.whob'))), 'the lobby of the leader has a «من يلعب؟» button that reads the choice: ' + strip(await A.textContent('.whob')));
  ok(await K.evaluate(() => !document.querySelector('.whob') && !document.querySelector('.kds')), 'other phones have no such button, and in a group no «من الصغار» switch');
  const geo = p => p.evaluate(() => { const els = document.querySelectorAll('.whg button, .cfr button, .btn.big, .link, .cfr, .whob, .kds button'); return { sx: document.documentElement.scrollWidth - window.innerWidth, all: Array.prototype.map.call(els, x => { const r = x.getBoundingClientRect(); return { t: x.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), in: r.left >= -0.5 && r.right <= window.innerWidth + 0.5, fits: x.scrollWidth <= x.clientWidth + 1, w: Math.round(r.width), h: Math.round(r.height), on: /\bon\b/.test(x.className), cls: x.className }; }) }; });
  let g = await geo(A);
  ok(g.sx <= 0 && g.all.every(x => x.in && x.fits), 'the leader\'s lobby at 320 px: everything inside the screen, every word fits');
  await A.click('.whob'); await A.waitForSelector('.whg');
  g = await geo(A);
  const ch = g.all.filter(x => !/btn|link|cfr/.test(x.cls) && x.h >= 40 && x.t.length > 3 && !/−|\+/.test(x.t));
  ok((await A.evaluate(() => document.querySelectorAll('.whg button').length)) === 6 && strip(await A.textContent('.whg button.on')) === 'مجموعة', 'the screen lists six choices, «مجموعة» chosen');
  ok(g.sx <= 0 && g.all.every(x => x.in && x.fits) && ch.every(x => x.h >= 48), 'at 320 px: every choice, stepper and button inside the screen, words fit, choices at least 48 px high');
  await A.screenshot({ path: out + '/who-phone-320.png', fullPage: true });
  await A.evaluate(() => document.querySelector('.whg [data-v="md:mom"]').click());
  await host.waitForFunction(() => window.__host.state().md === 'mom'); await A.waitForFunction(() => /ولد مع أمه/.test((document.querySelector('.whg button.on') || {}).textContent || ''));
  s = await st(); ok(s.md === 'mom' && s.a0 === 8 && s.a1 === 10, 'the leader chooses «ولد مع أمه»: the display follows, 8 to 10');
  ok(/عمر الأولاد من/.test(await A.textContent('.cfgp')) && /مهلة الصغار: مفعّلة/.test(await A.textContent('#bd')) && /قبل الكبار بـ4 ثوانٍ/.test(await A.textContent('#bd')), 'the screen now speaks of the children\'s ages and the head start of 4 seconds');
  const stepTo = async (cmd, dir, n) => { for (let i = 0; i < n; i++) { const v0 = (await st())[cmd]; await A.evaluate(([cmd, dir]) => { const b = document.querySelectorAll('.cfr [data-v^="' + cmd + ':"]'); (dir < 0 ? b[0] : b[1]).click(); }, [cmd, dir]); await host.waitForFunction(([cmd, v0]) => window.__host.state()[cmd] !== v0, [cmd, v0], { timeout: 5000 }).catch(() => {}); await T.sleep(120); } };
  await stepTo('a1', -1, 1); await stepTo('a0', 1, 2);
  s = await st(); ok(s.a0 === 10 && s.a1 === 10, 'ages by the phone\'s steppers: 8-9, then «من» up to 10 pulls «إلى» with it (' + s.a0 + '-' + s.a1 + ')');
  await stepTo('a0', -1, 2); s = await st(); ok(s.a0 === 8 && s.a1 === 10, 'and back to 8 to 10');
  await A.evaluate(() => document.querySelector('[data-v="hs:0"]').click()); await host.waitForFunction(() => window.__host.state().hsOn === 0);
  ok(/مهلة الصغار: معطلة/.test(await A.textContent('#bd')) && !/قبل الكبار/.test(await A.textContent('#bd')), 'the head start can be switched off, and the sentence about it goes');
  ok(!/من الصغار/.test(await host.evaluate(() => document.querySelector('.rules').textContent)), 'the display\'s rules line drops it too');
  await A.evaluate(() => document.querySelector('[data-v="hs:1"]').click()); await host.waitForFunction(() => window.__host.state().hsOn === 1);
  g = await geo(A);
  ok(g.sx <= 0 && g.all.every(x => x.in && x.fits), 'the children\'s screen at 320 px: everything inside, every word fits');
  await A.screenshot({ path: out + '/who-phone-320-mom.png', fullPage: true });
  await A.evaluate(() => document.querySelector('[data-act="whoclose"]').click()); await A.waitForSelector('.whob');
  ok(/ولد مع أمه، من 8 إلى 10/.test(strip(await A.textContent('.whob'))), '«تم» returns to the lobby, whose button reads the new choice');

  log('3. «أنا من الصغار»');
  await K.waitForSelector('.kds');
  for (const [p, tag] of [[A, 'leader, 320 px'], [K, '390 px'], [B, 'turned 667x331']]) {
    g = await geo(p); const kd = g.all.filter(x => /أنا من/.test(x.t));
    ok(kd.length === 2 && kd.every(x => x.in && x.fits && x.h >= 44) && /أنا من الكبار/.test(kd.filter(x => x.on)[0] ? kd.filter(x => x.on)[0].t : ''), tag + ': the two-way switch, «أنا من الكبار» chosen at first, inside the screen');
  }
  ok(/المباراة: ولد مع أمه، من 8 إلى 10/.test(await K.textContent('#bd')) && /قبل زر الكبار بـ4 ثوانٍ/.test(await K.textContent('#bd')), 'a player\'s lobby tells the choice, the ages and the head start');
  await K.evaluate(() => document.querySelector('.kds [data-v="1"]').click());
  await host.waitForFunction(() => window.__host.state().players.filter(p => p.kid).length === 1);
  s = await st(); ok(s.players.filter(p => p.kid).map(p => p.n).join() === 'سامي', 'سامي chose «أنا من الصغار»: the display holds it for him alone');
  await K.waitForFunction(() => /\bon\b/.test(document.querySelector('.kds [data-v="1"]').className));
  await K.screenshot({ path: out + '/who-kid-390.png' });
  await K.reload(); await K.waitForSelector('.kds'); await T.sleep(400);
  ok(await K.evaluate(() => /\bon\b/.test(document.querySelector('.kds [data-v="1"]').className)), 'after a reload his phone still shows «أنا من الصغار»');
  await host.evaluate(() => { const G = window.__host.state(); G.players.forEach(p => { p.kid = 0; }); window.__host.control('mu', G.mu); });
  await host.waitForFunction(() => window.__host.state().players.filter(p => p.kid).length === 1, null, { timeout: 12000 }).catch(() => {});
  s = await st(); ok(s.players.filter(p => p.kid).map(p => p.n).join() === 'سامي', 'a choice the display lost is sent again by the phone');

  log('4. a game: a child of 8 to 10 with two adults');
  await host.evaluate(() => { window.__host.control('len', 's'); window.__host.control('start'); });
  await T.waitPh(host, ['show', 'open']); await T.noMem(host);
  s = await st();
  ok(s.qs.length === 6 && s.qs.every(q => q.ag >= 8 && q.ag <= 10), 'every question of the game is aimed at an age from 8 to 10: ' + s.qs.map(q => q.ag).join(' '));
  ok(s.qs.filter(q => q.gold).length === 0 || s.qs.filter(q => q.gold).length === 1, 'at most one golden question');
  await T.waitPh(host, 'open'); const tOpen = Date.now();
  const HS = 4000 / FAST;
  const ph = async p => p.evaluate(() => { const b = document.querySelector('.buzz'), n = document.querySelector('.note'); return { cls: b ? b.className : '', label: b ? b.textContent : '', note: n ? n.textContent : '' }; });
  await T.sleep(150);
  let a = await ph(A), k = await ph(K), b = await ph(B);
  ok(/off/.test(a.cls) && strip(a.label) === 'انتظر' && /الصغار أولاً/.test(a.note), 'an adult\'s phone when the question opens: «انتظر», «الصغار أولاً…» (' + strip(a.note) + ')');
  ok(/off/.test(b.cls) && /الصغار أولاً/.test(b.note), 'the other adult\'s phone too (turned)');
  ok(/\bon\b/.test(k.cls) && /أنت أولاً/.test(k.note), 'the child\'s buzzer is live: «أنت أولاً! اكبس إذا عرفت.»');
  const ban = await host.evaluate(() => document.querySelector('#ban .msg').textContent);
  ok(/الصغار أولاً! زر الكبار يُفتح بعد (4|3) ثوانٍ/.test(ban), 'the display\'s strip counts the head start down: ' + strip(ban));
  ok(await host.evaluate(() => { const r = Array.prototype.filter.call(document.querySelectorAll('.side .row'), x => x.querySelector('.tg.kd')); return r.length === 1 && /سامي/.test(r[0].textContent) && !/أبو|أم/.test(r[0].querySelector('.nm').textContent); }), 'the ranking marks سامي as «صغير»');
  await host.screenshot({ path: out + '/who-tv-open.png' }); await A.screenshot({ path: out + '/who-adult-wait-320.png' }); await K.screenshot({ path: out + '/who-kid-first-390.png' });
  // an adult touches the buzzer early: nothing happens
  await A.evaluate(() => document.querySelector('.buzz').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  await T.sleep(250);
  s = await st(); ok(s.ph === 'open' && s.who === null, 'an adult\'s touch during the head start does nothing (' + (Date.now() - tOpen) + ' ms after opening)');
  // a message sent early by a modified phone is refused by the display itself
  const early = await host.evaluate(() => { const h = window.__host, G = h.state(), p = G.players.filter(x => !x.kid)[0]; return h.engine.buzz(Date.now(), p.id, G.qi, 0, G.u); });
  ok(early === 'early' || Date.now() - tOpen > HS, 'a buzz message from an adult before the time is refused by the display: ' + early);
  await A.waitForFunction(() => /\bon\b/.test(document.querySelector('.buzz').className), null, { timeout: 8000 });
  const opened = Date.now() - tOpen;
  ok(opened >= HS - 350 && opened <= HS + 900, 'the adult\'s buzzer opens when the head start is over: after ' + opened + ' ms (head start ' + HS + ' ms at this test speed)');
  a = await ph(A); ok(strip(a.label) === 'اكبس!' && !/الصغار/.test(a.note), 'and reads «اكبس!»');
  // once the head start is over nothing on the screens still says it is running
  await host.waitForFunction(() => !/الصغار/.test(document.querySelector('#ban .msg').textContent), null, { timeout: 3000 });
  ok(strip(await host.evaluate(() => document.querySelector('#ban .msg').textContent)) === 'اكبس الزر إذا عرفت الجواب!', 'the display\'s strip after the head start: «اكبس الزر إذا عرفت الجواب!»');
  await K.waitForFunction(() => !/أنت أولاً/.test(document.querySelector('.note').textContent), null, { timeout: 3000 });
  k = await ph(K); ok(/\bon\b/.test(k.cls) && strip(k.note) === 'اكبس إذا عرفت الجواب.', 'the child\'s phone after the head start: «' + strip(k.note) + '»');
  await A.evaluate(() => document.querySelector('.buzz').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  await T.waitPh(host, 'ans', 8000); s = await st();
  ok(s.who === s.players.filter(p => p.n === 'أبو سامي')[0].id, 'now his buzz is taken');
  await host.evaluate(() => { const h = window.__host, G = h.state(), q = G.qs[G.qi]; h.engine.answer(Date.now(), G.who, G.qi, (q.ok + 1) % q.o.length, G.u); });
  await T.sleep(300); s = await st();
  const dad = s.players.filter(p => p.n === 'أبو سامي')[0];
  ok(dad.s < 0, 'he answers wrong and is below zero: ' + dad.s);
  ok(/إنذار/.test(await A.textContent('.me small')) && /−|-/.test(await A.textContent('.me .sc')), 'his phone header during the game: ' + strip(await A.textContent('.me')));
  // the next question: the child buzzes at once
  await host.evaluate(() => window.__host.control('skip'));
  await host.waitForFunction(() => { const G = window.__host.state(); return G.ph === 'open' && G.qi === 1; }, null, { timeout: 90000, polling: 30 });
  await K.waitForFunction(() => /\bon\b/.test(document.querySelector('.buzz').className), null, { timeout: 5000 });
  await K.evaluate(() => document.querySelector('.buzz').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  await T.waitPh(host, 'ans', 8000); s = await st();
  ok(s.who === s.players.filter(p => p.n === 'سامي')[0].id, 'on the next question the child buzzes at once and gets the answer');
  ok(await K.evaluate(() => !document.querySelector('.kds')) && (await host.evaluate(() => window.__host.engine.kid(Date.now(), window.__host.state().players[1].id, 1))) === 'phase', 'no switching of «من الصغار» while a question is live');
  await host.evaluate(() => { window.__host.control('pause'); window.__host.control('end'); }); await T.waitPh(host, 'end');

  log('5. a group of 13 to 15, then of 20 to 50');
  await host.evaluate(() => { const h = window.__host; h.control('lobby'); h.control('md', 'grp'); h.control('a0', 13); h.control('a1', 15); });
  await T.waitPh(host, 'lobby'); await T.sleep(400);
  s = await st();
  ok(s.players.filter(p => p.n === 'أبو سامي')[0].s < 0 && strip(await A.textContent('.me small')) === 'في غرفة الانتظار' && strip(await A.textContent('.me .sc')) === '0',
    'back in the lobby his header shows no score and no warning from the game that ended: «' + strip(await A.textContent('.me')) + '»');
  c = await card();
  ok(c.who === 'مجموعة' && c.a0 === '13' && c.a1 === '15' && /الأسئلة لعمر 13 إلى 15\./.test(c.rules) && !/من الصغار/.test(c.rules), 'the display: «مجموعة», 13 to 15, the rules line tells the ages and no head start');
  ok(await K.evaluate(() => !document.querySelector('.kds')), 'no «من الصغار» switch on the phones of a group');
  await host.evaluate(() => window.__host.control('start')); await T.waitPh(host, ['show', 'open']);
  s = await st();
  ok(s.qs.every(q => q.ag >= 13 && q.ag <= 15), 'the questions are aimed at 13 to 15: ' + s.qs.map(q => q.ag).join(' '));
  await T.waitPh(host, 'open', 60000); await T.sleep(200);
  a = await ph(A); ok(/\bon\b/.test(a.cls) && !/الصغار/.test(a.note) && !(await host.evaluate(() => /الصغار/.test(document.querySelector('#ban .msg').textContent))), 'everybody\'s buzzer opens at once, though سامي is still marked young');
  await host.evaluate(() => { const h = window.__host; h.control('pause'); h.control('end'); h.control('lobby'); h.control('a0', 20); h.control('a1', 50); h.control('start'); });
  await T.waitPh(host, ['show', 'open']); s = await st();
  ok(s.a0 === 20 && s.a1 === 50 && s.qs.every(q => q.ag === undefined), 'a group of 20 to 50: the usual game, no question is aimed at an age');
  await host.evaluate(() => { const h = window.__host; h.control('pause'); h.control('end'); h.control('lobby'); h.control('md', 'sib'); h.control('a0', 7); h.control('a1', 11); });
  await T.sleep(500);

  log('6. the next room on this display');
  await host.evaluate(() => { localStorage.removeItem('mq2.host'); });
  await host.reload(); await host.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 }); await T.sleep(400);
  s = await st(); c = await card();
  ok(s.room !== room && s.md === 'sib' && s.a0 === 7 && s.a1 === 11 && c.who === 'ولد مع إخوته' && c.a0 === '7' && c.a1 === '11', 'a new room on the same display starts with the last choice: «ولد مع إخوته», 7 to 11');
  await host.screenshot({ path: out + '/who-tv-newroom.png' });
  ok(T.errors.length === 0, 'no page errors: ' + T.errors.slice(0, 3).join(' | '));
  await T.stop();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
