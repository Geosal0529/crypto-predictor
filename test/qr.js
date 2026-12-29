// The join code on the TV page, read back from screenshots. The display link is opened as on a new device: the language screen comes
// first, a language is chosen there, and the join link in the code must carry that language (a phone that scans it opens in it).
// The built page is opened at the published preview address but answered from dist, with sockets stubbed, so the test needs
// no network and the code holds the same link as on the live page. Reading the picture needs python3 with OpenCV (cv2).
// The waiting-room code must read at both TV sizes. The small corner code shown during a game is reported, not judged:
// a camera held near the screen sees more than one screenshot pixel per screen pixel.
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIST = process.env.DIST || path.join(__dirname, '../dist/index.html');
const LIVE = 'https://geosal0529.github.io/crypto-predictor/preview/';
const PY = [
  'import sys, json, cv2',
  'det = cv2.QRCodeDetector()',
  'out = []',
  'for p in sys.argv[1:]:',
  '    val, pts, _ = det.detectAndDecode(cv2.imread(p))',
  '    out.append(val)',
  'print(json.dumps(out))'
].join('\n');
const read = files => JSON.parse(execFileSync('python3', ['-I', '-c', PY].concat(files), { encoding: 'utf8' }));

(async () => {
  try { execFileSync('python3', ['-I', '-c', 'import cv2']); } catch (e) { console.log('not run: python3 with cv2 is needed to read the code'); process.exit(2); }
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
  const html = fs.readFileSync(DIST), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qr-'));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  for (const [vp, lang] of [[{ width: 1280, height: 720 }, 'ar'], [{ width: 1920, height: 1080 }, 'ar'], [{ width: 1280, height: 720 }, 'sv']]) {
    const tag = vp.width + 'x' + vp.height + ' ' + lang, ctx = await browser.newContext({ viewport: vp });
    await ctx.route('**/*', r => r.request().url().indexOf(LIVE) === 0 ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }) : r.abort());
    const page = await ctx.newPage();
    await page.routeWebSocket(/.*/, () => {});
    await page.goto(LIVE + '?tv=1');
    await page.waitForSelector('[data-l]');
    ok(await page.evaluate(() => !window.__host && document.querySelectorAll('[data-l]').length === 6), tag + ': a new device sees the language screen before the display');
    await page.click('[data-l="' + lang + '"]');
    await page.waitForFunction(() => window.__host && window.__host.state().room);
    ok(await page.evaluate(l => document.documentElement.lang === l && new RegExp('[?&]l=' + l + '(&|$)').test(location.search) && /[?&]tv=1/.test(location.search), lang), tag + ': the display opened in the chosen language (' + (await page.evaluate(() => location.search)) + ')');
    const room = await page.evaluate(() => window.__host.state().room), want = LIVE + '?r=' + room + '&l=' + lang;
    await page.waitForSelector('.qrbox svg');
    const big = await page.evaluate(() => Math.round(document.querySelector('.qrbox svg').getBoundingClientRect().width));
    const lobby = path.join(tmp, 'lobby-' + tag + '.png');
    await page.screenshot({ path: lobby });
    const got = read([lobby])[0];
    ok(got === want, tag + ' waiting room: the code (' + big + ' px) reads as the join link' + (got === want ? '' : ' | read ' + JSON.stringify(got) + ', wanted ' + want));

    await page.evaluate(() => { window.__host.engine.join(Date.now(), 'qrtestkey000000000', 'لاعب'); window.__host.control('start'); });
    await page.waitForFunction(() => window.__host.state().ph === 'open', null, { timeout: 30000 });
    await page.waitForSelector('.join .qr svg');
    const small = await page.evaluate(() => Math.round(document.querySelector('.join .qr svg').getBoundingClientRect().width));
    const game = path.join(tmp, 'game-' + tag + '.png');
    await page.screenshot({ path: game });
    const got2 = read([game])[0];
    console.log('info ' + tag + ' during a game: the corner code is ' + small + ' px; one screenshot ' + (got2 === want ? 'reads it as the join link' : 'does not read it (' + JSON.stringify(got2) + ')'));
    await ctx.close();
  }
  await browser.close();
  console.log(pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
