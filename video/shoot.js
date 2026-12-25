// Films film.html by stepping its clock. Usage: node shoot.js sheet | node shoot.js at 13.1 49.5 | node shoot.js frames 12.9 26.0 | node shoot.js render [segment numbers]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { spawn } = require('child_process');
const { once } = require('events');
const fs = require('fs'), path = require('path');
const DIR = __dirname, OUT = path.join(DIR, 'out'), PREV = path.join(DIR, 'prev'), FPS = 30;
// The film uses the game's two fonts; they are copied here from the game's own packages on first run.
const FONTS = ['lalezar/files/lalezar-arabic-400-normal.woff2', 'lalezar/files/lalezar-latin-400-normal.woff2', 'alexandria/files/alexandria-arabic-500-normal.woff2', 'alexandria/files/alexandria-latin-500-normal.woff2', 'alexandria/files/alexandria-arabic-800-normal.woff2', 'alexandria/files/alexandria-latin-800-normal.woff2'];
for (const d of [OUT, PREV, path.join(DIR, 'fonts')]) fs.mkdirSync(d, { recursive: true });
for (const f of FONTS) { const to = path.join(DIR, 'fonts', path.basename(f)); if (!fs.existsSync(to)) fs.copyFileSync(path.join(DIR, '../node_modules/@fontsource', f), to); }
async function open() {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-component-update', '--force-color-profile=srgb', '--disable-features=OptimizationHints,MediaRouter'] });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => { console.error('page error: ' + e.message); process.exitCode = 1; });
  await page.goto('file://' + path.join(DIR, 'film.html'));
  await page.waitForFunction(() => window.READY, null, { timeout: 20000 });
  const cdp = await ctx.newCDPSession(page);
  const shot = async t => { await page.evaluate(t => window.seek(t), t); const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 }); return Buffer.from(r.data, 'base64'); };
  const info = await page.evaluate(() => ({ dur: window.T.end, segs: window.SEGS, cues: window.CUES, fonts: [...document.fonts].map(f => f.family + ' ' + f.weight + ' ' + f.status) }));
  fs.writeFileSync(path.join(OUT, 'cues.json'), JSON.stringify({ dur: info.dur, segs: info.segs, cues: info.cues }));
  return { browser, page, shot, info };
}
function ffmpeg(args) { const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error'].concat(args), { stdio: ['pipe', 'inherit', 'inherit'] }); const done = new Promise((res, rej) => ff.on('exit', c => c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))); return { ff, done }; }
const feed = async (ff, buf) => { if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain'); };
(async () => {
  const mode = process.argv[2] || 'sheet', S = await open(), t0 = Date.now();
  if (mode === 'sheet') {
    const step = +process.argv[3] || .8; console.log('fonts: ' + S.info.fonts.join(', '));
    for (const f of fs.readdirSync(PREV)) if (/^sheet_/.test(f)) fs.unlinkSync(path.join(PREV, f));
    const { ff, done } = ffmpeg(['-f', 'image2pipe', '-framerate', '1', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=480:270,tile=5x4:padding=6:margin=6:color=white', '-q:v', '3', path.join(PREV, 'sheet_%02d.jpg')]);
    let n = 0;
    for (let t = .4; t < S.info.dur; t += step, n++) {
      await S.page.evaluate(t => { let e = document.getElementById('tc'); if (!e) { e = document.createElement('p'); e.id = 'tc'; e.style.cssText = 'position:fixed;left:0;bottom:0;z-index:999;font:700 60px monospace;color:#fff;background:#000;padding:0 14px;direction:ltr'; document.body.appendChild(e); } e.textContent = t.toFixed(1); }, t);
      await feed(ff, await S.shot(t));
    }
    ff.stdin.end(); await done; console.log(n + ' frames on sheets in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  } else if (mode === 'at') {
    for (const f of fs.readdirSync(PREV)) if (/^at_/.test(f)) fs.unlinkSync(path.join(PREV, f));
    const { ff, done } = ffmpeg(['-f', 'image2pipe', '-framerate', '1', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=960:540,tile=2x3:padding=6:margin=6:color=white', '-q:v', '2', path.join(PREV, 'at_%02d.jpg')]);
    for (const a of process.argv.slice(3)) await feed(ff, await S.shot(+a));
    ff.stdin.end(); await done; console.log('montage of ' + (process.argv.length - 3) + ' frames');
  } else if (mode === 'frames') {
    for (const a of process.argv.slice(3)) { const t = +a; fs.writeFileSync(path.join(PREV, 'f_' + t.toFixed(2) + '.jpg'), await S.shot(t)); }
    console.log('saved ' + (process.argv.length - 3) + ' frames');
  } else {
    const segs = S.info.segs, want = process.argv.slice(3).map(Number), list = want.length ? want : segs.slice(0, -1).map((_, i) => i);
    let total = 0;
    for (const i of list) {
      const f0 = Math.round(segs[i] * FPS), f1 = Math.round(segs[i + 1] * FPS), name = 'seg_' + String(i).padStart(2, '0'), tmp = path.join(OUT, name + '.tmp.mp4');
      const { ff, done } = ffmpeg(['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-g', String(FPS), '-r', String(FPS), tmp]);
      for (let f = f0; f < f1; f++) await feed(ff, await S.shot(f / FPS));
      ff.stdin.end(); await done; fs.renameSync(tmp, path.join(OUT, name + '.mp4')); total += f1 - f0;
      console.log(name + ': frames ' + f0 + '-' + (f1 - 1));
    }
    console.log(total + ' frames in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  }
  await S.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
