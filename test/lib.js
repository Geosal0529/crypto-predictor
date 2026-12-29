const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { start } = require('./broker');
const { serve } = require('./serve');
// PORT_SHIFT=n moves the three local ports, so that one more test can run beside a long one (the usual ports: 1884, 1886, 8080)
const PS = +process.env.PORT_SHIFT || 0, P1 = 1884 + PS, P2 = 1886 + PS, P3 = 8080 + PS;
const BROKER = 'ws://127.0.0.1:' + P1, BROKER2 = 'ws://127.0.0.1:' + P2, BASE = 'http://127.0.0.1:' + P3 + '/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function setup(opts = {}) {
  let broker = await start(P1), broker2 = await start(P2);
  const srv = await serve(P3, process.env.DIST || path.join(__dirname, '../dist/index.html'));      // DIST=<file> checks another build, e.g. the published one
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc', '--autoplay-policy=no-user-gesture-required', '--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-component-update', '--disable-features=OptimizationHints,MediaRouter'] });
  const fast = opts.fast || 1;
  // GAME_LANG=sv (or opts.lang) runs the pages in another language: for the checks that measure places and sizes, not words
  const lang = opts.lang || process.env.GAME_LANG || '';
  const q = '?dev=' + encodeURIComponent(BROKER + ',' + BROKER2) + '&fast=' + fast + (opts.rules ? '&rules=' + encodeURIComponent(opts.rules) : '') + (opts.lens ? '&lens=' + encodeURIComponent(opts.lens) : '') + (lang ? '&l=' + lang : '');
  const errors = [];
  const watch = (page, tag) => {
    page.on('pageerror', e => errors.push(tag + ': ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(tag + ' console: ' + m.text()); });
  };
  async function host(vp = { width: 1920, height: 1080 }) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage(); watch(page, 'host');
    await page.goto(BASE + q + '&tv=1');
    await page.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
    return page;
  }
  async function player(room, name, vp = { width: 390, height: 844 }) {
    const ctx = await browser.newContext({ viewport: vp, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage(); watch(page, 'player ' + name);
    await page.goto(BASE + q + '&r=' + room);
    if (name) { await page.fill('#nm', name); await page.click('#jf button'); }
    return page;
  }
  const st = page => page.evaluate(() => JSON.parse(JSON.stringify(window.__host.state())));
  const waitPh = (page, ph, timeout = 60000) => page.waitForFunction(p => [].concat(p).includes(window.__host.state().ph), ph, { timeout, polling: 30 });
  const stop = async () => { await browser.close(); srv.close(); await broker.stop(); if (broker2) await broker2.stop(); };
  const restartBroker = async (downMs = 1500) => { await broker.stop(); if (broker2) await broker2.stop(); await sleep(downMs); broker = await start(P1); broker2 = await start(P2); };
  const killSecond = async () => { await broker2.stop(); broker2 = null; };
  const startSecond = async () => { broker2 = await start(P2); };
  /* رسالة خام تُنشر مباشرة في خادم الترحيل: لمحاكاة عميل معدَّل أو رسائل مزوَّرة */
  const raw = (topic, payload) => new Promise(r => broker.aedes.publish({ cmd: 'publish', topic, payload: Buffer.from(typeof payload === 'string' ? payload : JSON.stringify(payload)), qos: 0, retain: false }, r));
  /* A memory question shows what must be memorised first and its options only when the buzzers open. Checks that look at the question
     before the buzzers open call this right after a game starts: every memory question still to come is swapped for another pattern
     of the same degree, and the stored copy of the game's questions is updated so that a reload of the display keeps the swap. */
  const noMem = page => page.evaluate(() => {
    const h = window.__host, G = h.state(), IQ = h.dev.IQ, used = {}; let n = 0;
    G.qs.forEach(x => { if (x.pk) used[x.pk] = 1; });
    G.qs.forEach((x, i) => {
      if (i <= G.qi || x.fam !== 'mem') return;
      const fits = IQ.list.filter(e => e.f !== 'mem' && e.lo <= x.tr && x.tr <= e.hi), alt = fits.filter(e => !used[e.pk])[0] || fits[0];
      const nq = IQ.gen(alt.pk, x.tr); nq.lv = x.lv; if (x.gold) nq.gold = 1; if (x.x2) nq.x2 = 1; if (x.ag) nq.ag = x.ag; used[alt.pk] = 1; G.qs[i] = nq; n++;      // the stand-in keeps the age the question was aimed at
    });
    if (n) localStorage.setItem('mq2.qs', JSON.stringify({ gid: G.gid, room: G.room, qs: G.qs }));
    return n;
  });
  return { browser, host, player, st, waitPh, stop, errors, sleep, q, BASE, BROKER, restartBroker, killSecond, startSecond, raw, noMem };
}
module.exports = { setup, sleep };
