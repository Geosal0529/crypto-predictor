// The two powers that are not in the game since preview.9, second chance and steal, and the choice of three powers above ten players,
// on the real pages. They are still in the code and come back by naming them in the rule `pus` (ARCHITECTURE, powers); this walk is the
// one test/e2e.js made until preview.8, under the rules of that build: all five powers, and no score below zero.
// Run: node build.js && node test/five.js
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
(async () => {
  const T = await setup({ fast: 3, rules: 'goldN:0,x2N:0,floor0:1,pus:x2.fz.sc.im.st', lens: 's:4.4.4.2,m:7.7.7.4,l:10.10.10.6' });
  let host = await T.host();
  const hs = () => T.st(host);
  const until = (fn, arg, timeout = 40000) => host.waitForFunction(fn, arg, { timeout, polling: 20 });
  const nextQ = async () => {
    const s = await hs(); let u = s.u;
    for (;;) {
      await until(([n, u]) => { const g = window.__host.state(); return g.ph === 'end' || (g.ph === 'open' && (g.qi > n || (g.u > u && g.rp > 0))); }, [s.qi, u], 90000);
      const g = await hs(); if (g.ph === 'end' || g.qi > s.qi) return g;
      u = g.u; await host.evaluate(() => window.__host.control('skip'));
    }
  };
  const press = p => p.evaluate(() => { const x = document.querySelector('.buzz'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
  const pickOpt = async (p, i) => { await p.waitForSelector('.popt', { timeout: 6000 }); await p.click('.popt[data-v="' + i + '"]'); };
  const text = p => p.evaluate(() => document.getElementById('bd').innerText);
  const tv = sel => host.evaluate(s => Array.prototype.map.call(document.querySelectorAll(s), e => e.innerText.trim()), sel);
  const by = (s, n) => s.players.find(p => p.n === n);
  const keyOf = p => p.evaluate(() => JSON.parse(localStorage.getItem('mq2.key')));
  const wrongOf = s => { const q = s.qs[s.qi]; for (let i = 0; i < 4; i++) if (i !== q.ok && s.x.indexOf(i) < 0) return i; };
  const rightOf = s => s.qs[s.qi].ok;
  const takeAndAnswer = async (p, right) => { let s = await hs(); const qi = s.qi; await press(p); await until(q => { const g = window.__host.state(); return g.ph === 'ans' || g.qi !== q; }, qi); s = await hs(); await pickOpt(p, right ? rightOf(s) : wrongOf(s)); await until(([q, a]) => { const g = window.__host.state(); return g.ph === 'reveal' || g.att > a || g.qi !== q; }, [qi, s.att]); return hs(); };
  let s, rm = (await hs()).room;

  log('1. the five powers through the phones');
  const tc13 = 'mq2/' + rm + '/c';
  const N = await T.player(rm, 'نور'), H = await T.player(rm, 'هادي'), R = await T.player(rm, 'ريم');
  await until(() => window.__host.state().players.length === 3);
  ok((await H.locator('.lg p').count()) === 5, 'the waiting room explains the five powers on every phone');
  await N.click('[data-act=start]'); await T.waitPh(host, 'open'); await N.waitForSelector('.buzz.on');
  ok((await N.locator('.pwc[data-act=pw]').count()) === 5 && (await N.locator('.pwc.av[data-act=pw]').count()) === 5, 'each phone shows its five powers');
  await N.click('[data-act=pwhelp]'); await N.waitForSelector('.lg'); ok((await N.locator('.lg p').count()) === 5 && /تضاعفت/.test(await text(N)), 'the «؟» chip explains the five powers'); await N.click('[data-act=nopick]'); await N.waitForSelector('.pwc');
  await N.click('.pwc[data-v=x2]'); await N.waitForSelector('.pwc.on[data-v=x2]'); await N.waitForSelector('.pwm.ok'); ok((await N.locator('.pwm').innerText()).includes('المضاعفة'), 'phone confirms the double is armed');
  await press(N); await until(() => window.__host.state().ph === 'ans'); ok((await tv('#ban .msg'))[0].includes('مضاعفة'), 'TV shows the holder plays for double');
  s = await hs(); await pickOpt(N, rightOf(s)); await T.waitPh(host, 'reveal'); s = await hs();
  ok(by(s, 'نور').s === 200 && by(s, 'نور').pu.x2 === 0, 'double pays 200 on an easy question and is spent');
  s = await nextQ();
  await H.click('.pwc[data-v=st]'); await H.waitForSelector('.tgt');
  ok((await H.locator('.tgt').count()) === 2 && (await H.locator('#pw .pwc').count()) === 0, 'the target list shows the other two players and nothing else to tap');
  ok(await H.evaluate(() => /hot/.test(document.getElementById('bd').className) === (window.__player.state().ph === 'open')), 'the list says when the question is open, without rebuilding the buttons');
  await H.click('.tgt:has-text("نور")'); await H.waitForSelector('.pwm.bad');
  ok((await H.locator('.pwm').innerText()).includes('بعد أول إجابة صحيحة'), 'a refused request shows its reason'); ok(by(await hs(), 'هادي').pu.st === 1, 'and costs nothing');
  await R.click('.pwc[data-v=im]'); await R.waitForSelector('.pwc.on[data-v=im]');
  await N.click('.pwc[data-v=fz]'); await N.waitForSelector('.tgt'); await N.click('.tgt:has-text("ريم")'); await until(() => window.__host.state().players[0].pu.fz === 0);
  s = await hs(); ok(!by(s, 'ريم').imOn && s.fzq.length === 0, 'immunity blocks the freeze and both are spent'); await N.waitForSelector('.pwm.ok'); ok((await N.locator('.pwm').innerText()).includes('صدّت'), 'the attacker is told it was blocked');
  await R.waitForFunction(() => /حصانتك صدّت تجميد نور/.test(document.getElementById('pw').innerText)); ok(true, 'the protected player is told her immunity worked');
  s = await nextQ(); await R.click('.pwc[data-v=fz]'); await R.waitForSelector('.tgt'); await R.click('.tgt:has-text("نور")'); await until(() => window.__host.state().fzq.length === 1);
  ok((await tv('#toast .tb')).join(' ').includes('تجميد'), 'TV announces the freeze without covering the question');
  await N.waitForFunction(() => /تجميد قادم/.test(document.getElementById('hd').innerText) && /تجميد من ريم/.test(document.getElementById('pw').innerText)); ok(true, 'the target is warned on the phone, with the name of who did it');
  s = await hs(); if (s.ph === 'open') { await H.waitForSelector('.buzz.on'); await takeAndAnswer(H, true); }
  s = await nextQ(); ok(by(s, 'نور').fz === 1, 'the target is frozen on the next question');
  await N.waitForFunction(() => /مجمَّد/.test(document.getElementById('bd').innerText)); ok((await N.locator('.buzz.on').count()) === 0, 'a frozen phone has no live button');
  ok((await tv('.row .tg.ice')).length === 1, 'TV marks the frozen player');
  const kN = await keyOf(N); await T.raw(tc13, { t: 'b', key: kN, m: 'fz-forge', k: s.qi, a: 0 }); await T.sleep(250); ok((await hs()).who === null, 'forged buzz from the frozen player refused');
  await R.waitForSelector('.buzz.on'); s = await takeAndAnswer(R, false); ok(s.ph === 'open' && s.att === 1, 'another player is wrong and the question reopens');
  await R.waitForSelector('h1.bad'); await R.click('.pwc[data-v=sc]'); await R.waitForSelector('.buzz.on'); s = await takeAndAnswer(R, true);
  ok(s.end === 'ok' && by(s, 'ريم').pu.sc === 0 && by(s, 'ريم').ok === 1, 'second chance gives exactly one more attempt');
  s = await nextQ(); ok(by(s, 'نور').fz === 0, 'freeze lasted one question');
  if (!by(s, 'هادي').ok) { await H.waitForSelector('.buzz.on'); await takeAndAnswer(H, true); s = await nextQ(); }
  const sN = by(s, 'نور').s, sH = by(s, 'هادي').s;
  await H.click('.pwc[data-v=st]'); await H.waitForSelector('.tgt'); await H.click('.tgt:has-text("نور")'); await until(() => window.__host.state().led.some(e => e.why === 'steal'));
  s = await hs(); ok(by(s, 'نور').s === sN - 50 && by(s, 'هادي').s === sH + 50, 'steal moves 50 points from one balance to the other');
  await N.waitForFunction(() => /سُرقت منك 50 نقطة لصالح هادي/.test(document.getElementById('pw').innerText)); ok(true, 'the victim is told who took the points');
  await N.reload(); await N.waitForSelector('.pwc'); await T.sleep(600); ok(!/سُرقت منك/.test(await N.locator('#pw').innerText()), 'after a phone reload old notices are not replayed');
  const sum3 = {}; s.led.forEach(e => { sum3[e.id] = (sum3[e.id] || 0) + e.d; }); ok(s.players.every(p => (sum3[p.id] || 0) === p.s && p.s >= 0), 'ledger still equals every score');
  await N.click('[data-act=pause]'); await until(() => window.__host.state().paused === 1); await N.click('[data-act=end]'); await T.waitPh(host, 'end');
  await N.click('[data-act=lobby]'); await T.waitPh(host, 'lobby'); await N.click('[data-act=putoggle]'); await until(() => window.__host.state().puOn === 0);
  await N.click('[data-act=start]'); await T.waitPh(host, 'open'); await N.waitForSelector('.buzz.on');
  ok((await N.locator('.pwc[data-act="pw"], .pwc.hlp').count()) === 0 && (await N.locator('.pwc.xl').count()) === 1 && (await hs()).players.every(p => p.pu.x2 === 0 && p.pu.fz === 0), 'organiser switched powers off: no power buttons and no powers; the row holds «اشرح لاحقاً» alone (since preview.10)');

  for (const p of [N, H, R]) await p.context().close(); await host.context().close();

  log('2. above ten players each phone picks three of the five');
  host = await T.host(); rm = (await hs()).room; const P = [];
  for (let i = 0; i < 12; i++) P.push(await T.player(rm, 'لاعب رقم ' + (i + 1)));
  await until(() => window.__host.state().players.length === 12, null, 60000);
  ok(/ويختار كل لاعب ثلاثاً منها/.test((await tv('.rules'))[0]), 'the TV says that each player picks three');
  ok((await P[3].locator('.pks button').count()) === 5, 'with more than 10 players each phone offers the five powers to pick three from');
  ok(/تحصل على: ضعف النقاط، فرصة ثانية، حصانة/.test(await text(P[5])), 'and says what a player who does not pick will get');
  for (const k of ['fz', 'st', 'im']) await P[3].click('.pks button[data-v=' + k + ']');
  await until(() => { const p = window.__host.state().players[3]; return !!p.sel && p.sel.length === 3; });
  await P[0].click('[data-act=len][data-v=s]'); await P[0].click('[data-act=start]'); await T.waitPh(host, 'open'); await Promise.all(P.map(p => p.waitForSelector('.buzz.on')));
  s = await hs(); ok(s.puMode === 'pick' && JSON.stringify(s.players[3].pu) === JSON.stringify({ x2: 0, fz: 1, sc: 0, im: 1, st: 1 }) && s.players[4].pu.x2 === 1 && s.players[4].pu.fz === 0 && s.players[4].pu.sc === 1, 'picked powers granted, others get the default three');
  ok((await P[3].locator('.pwc[data-act=pw]:not(.no)').count()) === 3, 'phone shows three usable powers');
  await P[3].click('[data-act=pwhelp]'); await P[3].waitForSelector('.lg'); ok((await P[3].locator('.lg p').count()) === 3, 'the help screen explains exactly the three powers this player has'); await P[3].click('[data-act=nopick]'); await P[3].waitForSelector('.pwc');
  s = await takeAndAnswer(P[4], false); ok(by(s, 'لاعب رقم 5').s === 0, 'and the floor at zero of these rules holds: a wrong answer at zero costs nothing');
  await P[4].waitForFunction(() => /رصيدك صفر فلا خصم/.test(document.getElementById('bd').innerText) || /أخطأت/.test(document.getElementById('bd').innerText)); ok(true, 'the phone says so');
  for (const p of P) await p.context().close(); await host.context().close();

  const errs = T.errors.filter(e => !/WebSocket connection to/.test(e));
  ok(errs.length === 0, 'no page errors: ' + errs.slice(0, 3).join(' ; '));
  await T.stop();
  log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log(pass + ' passed, ' + fail + ' failed (aborted)'); process.exit(1); });
