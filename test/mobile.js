// Start page and display on phones, upright and turned (owner's screenshot of 2026-12-29: the display was cut on an upright iPhone).
//   1. the bare link opens the start page on every device: a player card and a display card, nothing outside the screen;
//   2. the display on an upright phone or tablet: the whole board inside the screen, and under it the request to turn the device;
//   3. the display on a turned phone: the whole board inside the screen, no request;
//   4. the bare link continues a running game as the display after a reload, without the start page.
// Run: node test/mobile.js        (saves screenshots as test/shots/mb-*.png)
const path = require('path');
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
const shot = (p, n) => p.screenshot({ path: path.join(__dirname, 'shots', 'mb-' + n + '.png') });
const BASE = 'http://127.0.0.1:8080/index.html?dev=' + encodeURIComponent('ws://127.0.0.1:1884,ws://127.0.0.1:1886') + '&fast=1';
// visible browser areas (not device sizes): [width, height, touch, label]
const PHONES_UP = [[320, 454, 'iPhone SE 1'], [375, 548, 'iPhone 8'], [390, 664, 'iPhone 12-14 Safari'], [393, 759, 'iPhone 15 in-app browser'], [430, 740, 'iPhone Pro Max'], [440, 956, 'iPhone 16/17 Pro Max, page under the bars (the owner\'s screenshot of 2026-12-29 is 1320x2868 px)'], [440, 800, 'iPhone 16/17 Pro Max with bars'], [360, 640, 'Android']];
const PHONES_TURNED = [[667, 331, 'iPhone 8 turned'], [844, 340, 'iPhone 14 turned'], [852, 393, 'iPhone 15 turned, full screen'], [932, 380, 'iPhone Pro Max turned'], [956, 440, 'iPhone 16/17 Pro Max turned, full screen'], [956, 380, 'iPhone 16/17 Pro Max turned with bars'], [640, 360, 'Android turned']];
const BIG = [[768, 1024, true, 'iPad upright'], [1024, 768, true, 'iPad turned'], [1366, 768, false, 'laptop'], [1920, 1080, false, 'television']];

(async () => {
  const T = await setup();
  const errors = T.errors;
  const open = async (url, w, h, touch) => {
    const ctx = await T.browser.newContext({ viewport: { width: w, height: h }, isMobile: !!touch, hasTouch: !!touch, deviceScaleFactor: touch ? 2 : 1 });
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errors.push('mobile ' + w + 'x' + h + ': ' + e.message));
    await pg.goto(url);
    return pg;
  };
  const box = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(), cs = getComputedStyle(e); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height, shown: cs.display !== 'none' && b.width > 0 && b.height > 0 }; }, sel);
  const page = pg => pg.evaluate(() => ({ vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight }));

  console.log('1) the start page on every device');
  const all = PHONES_UP.map(x => [x[0], x[1], true, x[2]]).concat(PHONES_TURNED.map(x => [x[0], x[1], true, x[2]]), BIG);
  for (const [w, h, touch, label] of all) {
    const pg = await open(BASE, w, h, touch);
    await pg.waitForSelector('#astv');
    const P = await page(pg), rc = await box(pg, '#rc'), join = await box(pg, '#cf button'), tv = await box(pg, '#astv'), first = await pg.evaluate(() => document.querySelector('.hcard h2').textContent);
    const small = Math.min(w, h) < 600 && touch;
    ok(P.sw <= P.vw + 1, label + ' ' + w + 'x' + h + ': the start page is not wider than the screen (' + P.sw + ' of ' + P.vw + ')');
    ok(rc && join && tv && rc.shown && join.shown && tv.shown && rc.l >= 0 && rc.r <= w && tv.l >= 0 && tv.r <= w && join.l >= 0 && join.r <= w, label + ': the code box and both buttons are drawn inside the width');
    ok(first === (small ? 'لاعب' : 'شاشة العرض'), label + ': the first card is the ' + (small ? 'player' : 'display') + ' card (' + first + ')');
    const firstBtn = small ? join : tv;
    ok(firstBtn.b <= h + 1 || h < 400, label + ': the first card\'s button is reachable without scrolling (bottom ' + Math.round(firstBtn.b) + ' of ' + h + ')');
    if ([320, 393, 844, 1024, 1920].includes(w)) await shot(pg, 'home-' + w + 'x' + h);
    if (w === 393) {
      await pg.fill('#rc', 'zz'); await pg.click('#cf button');
      ok(await pg.evaluate(() => document.querySelector('#rc').className === 'err' && !/[?&]r=/.test(location.search)), 'a wrong room code is refused on the start page');
      await pg.fill('#rc', 'k7qmx'); await pg.click('#cf button'); await pg.waitForFunction(() => /[?&]r=K7QMX/.test(location.search));
      ok(await pg.evaluate(() => !!document.querySelector('#jf, #bd')), 'a room code opens the player page');
    }
    if (w === 1920) {
      ok(await pg.evaluate(() => document.activeElement && document.activeElement.id === 'astv'), 'on a big screen the display button has the focus, so the remote\'s OK key opens the display');
      await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
      ok(await pg.evaluate(() => /[?&]tv=1/.test(location.search)), 'the display button opens the display');
    }
    await pg.context().close();
  }

  console.log('2) the display upright: whole board inside the screen, with the request to turn the device');
  for (const [w, h, label] of PHONES_UP.concat([[768, 1024, 'iPad upright']])) {
    const pg = await open(BASE + '&tv=1', w, h, true);
    await pg.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
    await pg.waitForTimeout(300);
    const st = await box(pg, '#stage'), rot = await box(pg, '#rot'), qr = await box(pg, '#stage svg'), P = await page(pg);
    ok(st.l >= -0.5 && st.r <= w + 0.5 && st.t >= -0.5 && st.b <= h + 0.5, label + ' ' + w + 'x' + h + ': the board is inside the screen (' + [st.l, st.t, st.r, st.b].map(Math.round) + ')');
    ok(Math.abs(st.w / st.h - 16 / 9) < 0.02 && Math.abs(st.w - w) < 2, label + ': the board keeps 16:9 and takes the full width (' + Math.round(st.w) + 'x' + Math.round(st.h) + ')');
    ok(rot.shown && rot.t >= st.b - 1 && rot.b <= h + 0.5 && rot.l >= 0 && rot.r <= w + 0.5, label + ': the request to turn the device is shown under the board, inside the screen (' + Math.round(rot.t) + '..' + Math.round(rot.b) + ' of ' + h + ')');
    ok(P.sw <= P.vw + 1 && P.sh <= P.vh + 1, label + ': the page does not scroll');
    ok(qr && qr.l >= 0 && qr.r <= w, label + ': the QR code is inside the screen');
    if ([320, 393, 768].includes(w)) await shot(pg, 'tv-up-' + w + 'x' + h);
    await pg.context().close();
  }

  console.log('3) the display turned: whole board inside the screen, no request');
  for (const [w, h, label] of PHONES_TURNED.concat([[1024, 768, 'iPad turned'], [1920, 1080, 'television']])) {
    const pg = await open(BASE + '&tv=1', w, h, w < 1500);
    await pg.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
    await pg.waitForTimeout(300);
    const st = await box(pg, '#stage'), rot = await box(pg, '#rot');
    ok(st.l >= -0.5 && st.r <= w + 0.5 && st.t >= -0.5 && st.b <= h + 0.5, label + ' ' + w + 'x' + h + ': the board is inside the screen (' + [st.l, st.t, st.r, st.b].map(Math.round) + ')');
    ok(Math.abs(st.w / st.h - 16 / 9) < 0.02 && (Math.abs(st.w - w) < 2 || Math.abs(st.h - h) < 2), label + ': the board keeps 16:9 and fills the width or the height');
    ok(!rot.shown, label + ': no request to turn the device');
    if ([667, 852].includes(w)) await shot(pg, 'tv-turned-' + w + 'x' + h);
    if (w === 852) {      // turning the phone while the display is open
      await pg.setViewportSize({ width: 393, height: 759 }); await pg.waitForTimeout(400);
      const s2 = await box(pg, '#stage'), r2 = await box(pg, '#rot');
      ok(s2.r <= 393.5 && s2.l >= -0.5 && r2.shown, 'turning the phone upright shrinks the board to the new width and shows the request');
      await pg.setViewportSize({ width: 852, height: 393 }); await pg.waitForTimeout(400);
      const s3 = await box(pg, '#stage'), r3 = await box(pg, '#rot');
      ok(Math.abs(s3.h - 393) < 2 && !r3.shown, 'turning it back restores the board and hides the request');
    }
    await pg.context().close();
  }

  console.log('4) the bare link continues a running game');
  {
    const ctx = await T.browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true });
    const tv = await ctx.newPage();
    await tv.goto(BASE + '&tv=1'); await tv.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
    const room = await tv.evaluate(() => window.__host.state().room);
    await tv.goto(BASE); await tv.waitForSelector('#astv');
    ok(true, 'an empty waiting room: the bare link shows the start page');
    await tv.goto(BASE + '&tv=1'); await tv.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
    const p = await T.player(await tv.evaluate(() => window.__host.state().room), 'ليلى');
    await tv.waitForFunction(() => window.__host.state().players.length === 1, null, { timeout: 15000 });
    await tv.waitForTimeout(600);
    const room2 = await tv.evaluate(() => window.__host.state().room);
    await tv.goto(BASE); await tv.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
    ok(await tv.evaluate(r => window.__host.state().room === r && window.__host.state().players.length === 1, room2), 'a room with a player in it: the bare link reopens the display with the same room and player (first room ' + room + ', room ' + room2 + ')');
    await p.context().close(); await ctx.close();
  }

  ok(errors.length === 0, 'no page errors: ' + errors.slice(0, 3).join(' | '));
  await T.stop();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
