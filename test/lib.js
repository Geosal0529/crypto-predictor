const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { start } = require('./broker');
const { serve } = require('./serve');
const BROKER = 'ws://127.0.0.1:1884', BROKER2 = 'ws://127.0.0.1:1886', BASE = 'http://127.0.0.1:8080/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function setup(opts = {}) {
  let broker = await start(1884), broker2 = await start(1886);
  const srv = await serve(8080, process.env.DIST || path.join(__dirname, '../dist/index.html'));      // DIST=<file> checks another build, e.g. the published one
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc', '--autoplay-policy=no-user-gesture-required', '--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-component-update', '--disable-features=OptimizationHints,MediaRouter'] });
  const fast = opts.fast || 1;
  const q = '?dev=' + encodeURIComponent(BROKER + ',' + BROKER2) + '&fast=' + fast + (opts.rules ? '&rules=' + encodeURIComponent(opts.rules) : '') + (opts.lens ? '&lens=' + encodeURIComponent(opts.lens) : '');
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
  const restartBroker = async (downMs = 1500) => { await broker.stop(); if (broker2) await broker2.stop(); await sleep(downMs); broker = await start(1884); broker2 = await start(1886); };
  const killSecond = async () => { await broker2.stop(); broker2 = null; };
  const startSecond = async () => { broker2 = await start(1886); };
  /* رسالة خام تُنشر مباشرة في خادم الترحيل: لمحاكاة عميل معدَّل أو رسائل مزوَّرة */
  const raw = (topic, payload) => new Promise(r => broker.aedes.publish({ cmd: 'publish', topic, payload: Buffer.from(typeof payload === 'string' ? payload : JSON.stringify(payload)), qos: 0, retain: false }, r));
  return { browser, host, player, st, waitPh, stop, errors, sleep, q, BASE, BROKER, restartBroker, killSecond, startSecond, raw };
}
module.exports = { setup, sleep };
