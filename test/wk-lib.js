// Helpers for tests on the WebKit engine (the engine family of Safari): WebKitGTK's MiniBrowser driven through WebKitWebDriver.
// It is NOT Safari on an iPhone or an iPad: no iOS bars, no iOS viewport behaviour, no touch. Needs: apt-get install webkit2gtk-driver xvfb.
const http = require('http'), fs = require('fs');
const { spawn } = require('child_process');
const EL = 'element-6066-11e4-a52e-4f735466cecf';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function client(port) {
  const call = (method, p, body) => new Promise((res, rej) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({ host: '127.0.0.1', port, path: p, method, headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {} }, r => {
      let s = ''; r.on('data', d => s += d); r.on('end', () => { try { const j = JSON.parse(s); if (j.value && j.value.error) rej(new Error(j.value.error + ': ' + j.value.message)); else res(j.value); } catch (e) { rej(new Error('bad reply ' + s.slice(0, 200))); } });
    });
    req.on('error', rej); if (data) req.write(data); req.end();
  });
  let sid = null;
  const P = {
    start: async () => { const s = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } }); sid = s.sessionId; return s.capabilities; },
    go: url => call('POST', '/session/' + sid + '/url', { url }),
    js: (script, args) => call('POST', '/session/' + sid + '/execute/sync', { script, args: args || [] }),
    el: async sel => (await call('POST', '/session/' + sid + '/element', { using: 'css selector', value: sel }))[EL],
    click: async sel => call('POST', '/session/' + sid + '/element/' + (await P.el(sel)) + '/click', {}),
    type: async (sel, text) => call('POST', '/session/' + sid + '/element/' + (await P.el(sel)) + '/value', { text }),
    size: (w, h) => call('POST', '/session/' + sid + '/window/rect', { width: w, height: h, x: 0, y: 0 }),
    shot: async file => fs.writeFileSync(file, Buffer.from(await call('GET', '/session/' + sid + '/screenshot'), 'base64')),
    reload: () => call('POST', '/session/' + sid + '/refresh', {}),
    until: async (script, args, ms = 20000) => { const end = Date.now() + ms; for (;;) { let v = null; try { v = await P.js(script, args); } catch (e) { v = null; } if (v) return v; if (Date.now() > end) throw new Error('timeout waiting for: ' + script.slice(0, 90)); await sleep(60); } },
    has: sel => P.js('return !!document.querySelector(arguments[0])', [sel]),
    text: sel => P.js('var e = document.querySelector(arguments[0]); return e ? e.innerText : ""', [sel]),
    stop: () => sid ? call('DELETE', '/session/' + sid).catch(() => {}) : null
  };
  return P;
}


// an X display and n WebKit drivers on ports from `port`; returns { clients, stop }
async function wk(n, port = 4631, disp = ':97') {
  const xv = spawn('Xvfb', [disp, '-screen', '0', '2000x1400x24', '-nolisten', 'tcp'], { stdio: 'ignore' }); await sleep(800);
  const env = Object.assign({}, process.env, { DISPLAY: disp, WEBKIT_DISABLE_COMPOSITING_MODE: '1', WEBKIT_DISABLE_DMABUF_RENDERER: '1', LIBGL_ALWAYS_SOFTWARE: '1' });
  const drivers = [], clients = [];
  for (let i = 0; i < n; i++) drivers.push(spawn('WebKitWebDriver', ['--port=' + (port + i)], { env, stdio: 'ignore' }));
  await sleep(1000);
  for (let i = 0; i < n; i++) clients.push(client(port + i));
  return { clients, stop: async () => { for (const c of clients) await c.stop(); for (const d of drivers) d.kill(); xv.kill(); } };
}
module.exports = { client, wk, sleep };
