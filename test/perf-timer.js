// Measures how smoothly the TV timer bar moves: v1 (published) against the current build.
// Run: node test/perf-timer.js [/path/to/v1.html]
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { start } = require('./broker');
const { serve } = require('./serve');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function measure(file, port, label) {
  const srv = await serve(port, file);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const q = '?dev=' + encodeURIComponent('ws://127.0.0.1:1884');
  const base = 'http://127.0.0.1:' + port + '/index.html';
  const hc = await browser.newContext({ viewport: { width: 1920, height: 1080 } }); const host = await hc.newPage();
  await host.goto(base + q + '&tv=1'); await host.waitForFunction(() => window.__host && window.__host.state().room);
  const room = await host.evaluate(() => window.__host.state().room);
  const pc = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const ph = await pc.newPage();
  await ph.goto(base + q + '&r=' + room); await ph.fill('#nm', 'قياس'); await ph.click('#jf button');
  await host.waitForFunction(() => window.__host.state().players.length === 1);
  await host.click('#go');
  await host.waitForFunction(() => window.__host.state().ph === 'open', null, { timeout: 30000 }); await sleep(300);
  const r = await host.evaluate(() => new Promise(res => {
    const el = document.getElementById('fill'), box = el.parentNode.getBoundingClientRect().width, vals = [], ts = []; const t0 = performance.now();
    (function f(t) { vals.push(el.getBoundingClientRect().width / box); ts.push(t); if (t - t0 < 4000) requestAnimationFrame(f); else res({ vals, ts }); })(t0);
  }));
  const secs = (r.ts[r.ts.length - 1] - r.ts[0]) / 1000; let moves = 0, maxJump = 0; const gaps = [];
  for (let i = 1; i < r.vals.length; i++) { const d = Math.abs(r.vals[i] - r.vals[i - 1]); if (d > 1e-5) moves++; if (d > maxJump) maxJump = d; gaps.push(r.ts[i] - r.ts[i - 1]); }
  gaps.sort((a, b) => a - b);
  const out = { label, frames: r.vals.length, fps: +(r.vals.length / secs).toFixed(1), barMovesPerSecond: +(moves / secs).toFixed(1), largestJumpPercentOfBar: +(maxJump * 100).toFixed(2), frameGapP95ms: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), frameGapMaxMs: +gaps[gaps.length - 1].toFixed(1) };
  await browser.close(); srv.close();
  return out;
}
(async () => {
  const broker = await start(1884);
  const v1 = process.argv[2];
  if (v1) console.log(JSON.stringify(await measure(v1, 8091, 'v1 published')));
  console.log(JSON.stringify(await measure(path.join(__dirname, '../dist/index.html'), 8092, 'current build')));
  await broker.stop();
})().catch(e => { console.error(e); process.exit(1); });
