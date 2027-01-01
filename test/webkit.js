// Phones on the WebKit engine (the engine of Safari), TV on Chrome, over the local relays.
// WebKit here is WebKitGTK's MiniBrowser driven through WebKitWebDriver: the same engine family as Safari,
// but NOT Safari on an iPhone (no iOS touch keyboard, no iOS viewport or power-saving behaviour).
// Needs: apt-get install webkit2gtk-driver xvfb.   Run: node build.js && node test/webkit.js
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const { setup } = require('./lib');
const EL = 'element-6066-11e4-a52e-4f735466cecf';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };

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

(async () => {
  const shots = path.join(__dirname, 'shots'); fs.mkdirSync(shots, { recursive: true });
  const xv = spawn('Xvfb', [':98', '-screen', '0', '1600x1200x24', '-nolisten', 'tcp'], { stdio: 'ignore' }); await sleep(800);
  const env = Object.assign({}, process.env, { DISPLAY: ':98', WEBKIT_DISABLE_COMPOSITING_MODE: '1', WEBKIT_DISABLE_DMABUF_RENDERER: '1', LIBGL_ALWAYS_SOFTWARE: '1' });
  const N = 3, drivers = [], phones = [];
  for (let i = 0; i < N; i++) { drivers.push(spawn('WebKitWebDriver', ['--port=' + (4621 + i)], { env, stdio: 'ignore' })); }
  await sleep(1000);
  const T = await setup({ fast: 1, rules: 'goldN:0,x2N:0' });
  const done = async code => { for (const p of phones) await p.stop(); for (const d of drivers) d.kill(); await T.stop(); xv.kill(); process.exit(code); };
  try {
    const host = await T.host();
    const hs = () => T.st(host);
    const until = (fn, arg, timeout = 40000) => host.waitForFunction(fn, arg, { timeout, polling: 30 });
    const by = (s, n) => s.players.find(p => p.n === n);
    const room = (await hs()).room;
    const names = ['سارة', 'كريم', 'منى'];
    let caps = null;
    for (let i = 0; i < N; i++) {
      const p = client(4621 + i); caps = await p.start(); phones.push(p);
      await p.size(430, 932);
      await p.go(T.BASE + T.q + '&r=' + room);
      await p.until('return !!document.querySelector("#nm")');
      await p.type('#nm', names[i]); await p.click('#jf button');
    }
    const [A, B, C] = phones;
    console.log('engine: ' + caps.browserName + ' ' + caps.browserVersion + ' | ' + await A.js('return navigator.userAgent'));
    const vp = await A.js('return [innerWidth, innerHeight, typeof PointerEvent, "ontouchstart" in window]');
    console.log('phone viewport in WebKit: ' + vp[0] + 'x' + vp[1] + ', PointerEvent: ' + vp[2] + ', touch events: ' + vp[3]);

    console.log('1. join and lobby');
    await until(() => window.__host.state().players.length === 3); let s = await hs();
    ok(s.players.map(p => p.n).join('|') === names.join('|'), 'three WebKit phones joined with Arabic names typed into the field: ' + s.players.map(p => p.n).join(' | '));
    await A.until('return !!document.querySelector("[data-act=start]")');
    ok((await B.js('return document.querySelectorAll(".lg p").length')) === 3 && /ثلاث قدرات/.test(await B.js('return document.getElementById("bd").innerText')), 'lobby explains the three powers');
    const fonts = await A.js('return document.fonts ? [document.fonts.check("800 16px Alexandria"), document.fonts.check("16px Lalezar")] : null');
    ok(!fonts || (fonts[0] && fonts[1]), 'embedded fonts load in WebKit: ' + JSON.stringify(fonts));
    const lay = await B.js('var d = document.documentElement; return [d.scrollWidth - innerWidth, getComputedStyle(document.querySelector(".phone")).display, getComputedStyle(document.body).direction]');
    ok(lay[0] <= 0 && lay[1] === 'flex' && lay[2] === 'rtl', 'no sideways scroll, flex layout, right-to-left: ' + JSON.stringify(lay));
    await B.shot(path.join(shots, 'wk-lobby.png'));
    // preview.6: the leader's time settings and question mix, with real clicks in WebKit
    ok(await A.has('.cfgp') && !(await B.has('.cfgp')) && !(await C.has('.cfgp')), 'only the leader\'s phone shows the time settings');
    // the phone redraws its settings rows when the new state arrives, so each tap waits for the phone's own view before the next one
    const setCfg = async (v, idx, val) => {
      for (let k = 0; ; k++) { try { await A.click('[data-act=cfg][data-v="' + v + '"]'); break; } catch (e) { if (k >= 3 || !/stale|no such element/i.test(e.message)) throw e; await sleep(150); } }
      await A.until('var c = window.__player.state().cf; return !!c && c[' + idx + '] === ' + val);
      await sleep(150);
    };
    await setCfg('qt:35', 0, 35); await setCfg('at:4', 1, 4); await setCfg('mix:iq', 2, 1);
    s = await hs(); ok(s.qt === 35 && s.ta === 4 && s.mix === 'iq', 'the steppers and the mix switch work in WebKit: ' + s.qt + ' s / ' + s.ta + ' s / ' + s.mix);
    ok((await A.js('return document.querySelector(".cfr b").textContent')).indexOf('35') === 0, 'and the leader\'s phone shows the new value');
    const cfw = await A.js('var r = [].map.call(document.querySelectorAll(".cfgp button"), function (b) { var x = b.getBoundingClientRect(); return [Math.round(x.width), Math.round(x.height), x.left >= 0 && x.right <= innerWidth]; }); return [r, document.documentElement.scrollWidth - innerWidth]');
    ok(cfw[0].length === 7 && cfw[0].every(b => b[0] >= 44 && b[1] >= 44 && b[2]) && cfw[1] <= 0, 'seven setting buttons (four of the two steppers, and since preview.15 three kinds of game), each inside the screen and at least 44 px each way: ' + JSON.stringify(cfw));
    await A.shot(path.join(shots, 'wk-lobby-leader.png'));
    await setCfg('qt:30', 0, 30); await setCfg('at:5', 1, 5); await setCfg('mix:mix', 2, 0);
    s = await hs(); ok(s.qt === 30 && s.ta === 5 && s.mix === 'mix', 'back to the defaults for the rest of this test');

    console.log('2. start, buzz with a real click, answer');
    await A.click('[data-act=len][data-v=s]'); await A.until('return window.__player.state().len === "s"'); await A.click('[data-act=start]');
    await T.waitPh(host, 'open'); await B.until('return !!document.querySelector(".buzz.on")');
    ok((await B.js('return [].map.call(document.querySelectorAll(".pwc[data-act=pw]"), function (b) { return b.getAttribute("data-v"); }).join(",")')) === 'x2,fz,im', 'power bar with the three powers: doubling, freeze, immunity');
    const fit = await B.js('var r = [], vh = innerHeight; [".buzz", ".pw", ".pwm"].forEach(function (q) { var b = document.querySelector(q).getBoundingClientRect(); r.push(b.top >= 0 && b.bottom <= vh); }); return r');
    ok(fit.every(Boolean), 'buzzer and power bar inside the WebKit viewport: ' + JSON.stringify(fit));
    const GEO = 'var R = function (e) { var b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, q = function (s) { return [].slice.call(document.querySelectorAll(s)).map(R); }; return { vh: innerHeight, scroll: document.documentElement.scrollHeight - innerHeight, buzz: R(document.querySelector(".buzz")), pale: q(".pgh"), live: q(".popt") }';
    const g0 = await B.js(GEO);
    ok(g0.pale.length === 4 && g0.live.length === 0 && g0.scroll <= 0, 'four pale options above the buzzer, nothing to scroll');
    ok(g0.pale.every(o => o[3] <= g0.buzz[1] - 6) && Math.abs((g0.buzz[2] - g0.buzz[0]) - (g0.buzz[3] - g0.buzz[1])) < 1 && g0.buzz[3] + 20 <= g0.vh, 'WebKit lays the options out above a round buzzer that fits (' + Math.round(g0.buzz[2] - g0.buzz[0]) + ' px)');
    await B.shot(path.join(shots, 'wk-open.png'));
    await B.click('.pwc[data-v=x2]'); await B.until('return !!document.querySelector(".pwc.on[data-v=x2]")');
    ok(/المضاعفة جاهزة/.test(await B.text('.pwm')), 'double armed from a WebKit phone');
    await B.click('.buzz'); await until(() => window.__host.state().ph === 'ans'); s = await hs();
    ok(s.who === by(s, 'كريم').id, 'a real click on the buzzer wins the buzz (pointer event path)');
    await B.until('return document.querySelectorAll(".popts.live .popt").length === 4');
    await B.click('.buzz'); await B.click('.buzz'); s = await hs(); ok(s.ph === 'ans' && s.att === 0, 'two more real clicks on the buzzer place answer nothing');
    await B.until('return document.querySelectorAll(".popts.live:not(.arm) .popt").length === 4'); await B.shot(path.join(shots, 'wk-answer.png'));
    const g1 = await B.js(GEO);
    ok(g1.live.length === 4 && g1.live.every(o => o[3] <= g0.buzz[1] - 6) && g1.scroll <= 0, 'the live options stay clear of where the buzzer was');
    ok(g1.live.every((o, i) => Math.abs(o[0] - g0.pale[i][0]) < 1.5 && Math.abs(o[1] - g0.pale[i][1]) < 1.5), 'and exactly where they were shown before the buzz');
    ok(!(await A.has('.popt')) && !(await C.has('.popt')) && (await A.js('return document.querySelectorAll(".pgh").length')) === 4, 'only the holder gets live options; the others keep the pale ones');
    await B.click('.popt[data-v="' + s.qs[s.qi].ok + '"]'); await T.waitPh(host, 'reveal'); s = await hs();
    ok(by(s, 'كريم').s === 200, 'correct answer with double: 200 points');
    await B.until('return /صح/.test(document.getElementById("bd").innerText)'); await B.shot(path.join(shots, 'wk-reveal.png'));

    console.log('3. wrong answer at zero: the score goes below zero, and WebKit draws the minus on the left');
    // a question nobody buzzes on is replaced under the same number; the organiser's skip moves past it
    const nextQ = async () => { const s0 = await hs(); let u = s0.u; for (;;) { await until(([n, u]) => { const g = window.__host.state(); return g.ph === 'end' || (g.ph === 'open' && (g.qi > n || (g.u > u && g.rp > 0))); }, [s0.qi, u], 60000); const g = await hs(); if (g.ph === 'end' || g.qi > s0.qi) return g; u = g.u; await host.evaluate(() => window.__host.control('skip')); } };
    // where WebKit draws a score below zero: for every piece of text under the selector that holds a minus sign, is the sign to the left of the digit after it, on the same line?
    const MINUS = sel => 'var out = [], root = document.querySelector(' + JSON.stringify(sel) + '), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false), n, i, a, b, r = document.createRange(); while ((n = w.nextNode())) { i = n.data.indexOf("\\u2212"); if (i < 0) continue; r.setStart(n, i); r.setEnd(n, i + 1); a = r.getBoundingClientRect(); r.setStart(n, i + 1); r.setEnd(n, i + 2); b = r.getBoundingClientRect(); out.push([a.left < b.left && a.right <= b.left + 1 && Math.abs(a.top - b.top) < 4, n.data.replace(/[\\u202a\\u202c]/g, "")]); } return out';
    s = await nextQ(); await C.until('return !!document.querySelector(".buzz.on")');
    const wrong = st => { const q = st.qs[st.qi]; for (let i = 0; i < 4; i++) if (i !== q.ok && st.x.indexOf(i) < 0) return i; };
    await C.click('.buzz'); await until(() => window.__host.state().ph === 'ans'); await C.until('return document.querySelectorAll(".popts.live:not(.arm) .popt").length === 4'); s = await hs();
    await C.click('.popt[data-v="' + wrong(s) + '"]'); await until(() => window.__host.state().ph === 'open' && window.__host.state().att === 1); s = await hs();
    ok(by(s, 'منى').lk === 1 && s.x.length === 1, 'wrong answer: locked, option struck, question reopened');
    ok(by(s, 'منى').s === -100, 'wrong at zero: the score is ' + by(s, 'منى').s);
    await C.until('return /أخطأت/.test(document.getElementById("bd").innerText)');
    ok(!(await C.has('.pwc[data-v=sc]')) && !(await C.has('.pwc[data-v=st]')) && !(await C.has('.buzz')) && /انتظر السؤال التالي/.test(await C.js('return document.getElementById("bd").innerText')), 'no second chance: the phone waits for the next question');
    await C.until('return /100/.test(document.querySelector("#hd .sc").textContent)');
    ok((await C.js('return document.querySelector("#hd .sc").textContent')) === '\u202a\u2212100\u202c', 'the header of the WebKit phone holds the score below zero');
    let mg = await C.js(MINUS('#hd')); ok(mg.length === 1 && mg[0][0], 'and WebKit draws its minus to the left of the digits: ' + JSON.stringify(mg));
    await C.shot(path.join(shots, 'wk-below-zero.png'));
    await B.until('return !!document.querySelector(".buzz.on")'); await B.click('.buzz'); await until(() => window.__host.state().ph === 'ans'); await B.until('return document.querySelectorAll(".popts.live:not(.arm) .popt").length === 4'); s = await hs();
    ok((await B.js('return document.querySelectorAll(".popt[disabled], .popt.no").length')) === 1, 'the struck option is disabled on the phone of the next player');
    await B.click('.popt[data-v="' + s.qs[s.qi].ok + '"]'); await T.waitPh(host, 'reveal'); s = await hs(); ok(by(s, 'كريم').s === 300 && by(s, 'منى').s === -100, 'another player takes the question: 300 and -100');
    await C.until('return !!document.querySelector(".delta.bad")'); mg = await C.js(MINUS('#bd'));
    ok((await C.text('.delta.bad')).replace(/[\u202a\u202c]/g, '').trim() === '\u2212100' && mg.length >= 1 && mg.every(x => x[0]), 'the phone of the player who was wrong shows the loss, minus on the left: ' + JSON.stringify(mg));

    console.log('4. immunity and freeze');
    s = await nextQ();
    await C.click('.pwc[data-v=im]'); await C.until('return !!document.querySelector(".pwc.on[data-v=im]")');
    await A.click('.pwc[data-v=fz]'); await A.until('return document.querySelectorAll(".tgt").length === 2'); await A.shot(path.join(shots, 'wk-targets.png'));
    mg = await A.js(MINUS('#bd')); ok(mg.length === 1 && mg[0][0], 'the target list shows the score below zero, minus on the left: ' + JSON.stringify(mg));
    await A.js('var t = document.querySelectorAll(".tgt"); for (var i = 0; i < t.length; i++) if (/منى/.test(t[i].innerText)) t[i].setAttribute("data-wk", "1")'); await A.click('.tgt[data-wk]');
    await until(() => window.__host.state().players[0].pu.fz === 0); s = await hs();
    ok(!by(s, 'منى').imOn && s.fzq.length === 0, 'immunity blocks the freeze');
    await C.until('return /حصانتك صدّت/.test(document.getElementById("pw").innerText)'); ok(true, 'the protected player is told');
    await B.click('.pwc[data-v=fz]'); await B.until('return document.querySelectorAll(".tgt").length === 2');
    await B.js('var t = document.querySelectorAll(".tgt"); for (var i = 0; i < t.length; i++) if (/سارة/.test(t[i].innerText)) t[i].setAttribute("data-wk", "1")'); await B.click('.tgt[data-wk]');
    await until(() => window.__host.state().fzq.length === 1);
    await A.until('return /تجميد قادم/.test(document.getElementById("hd").innerText)'); ok(true, 'the target is warned');
    s = await hs(); if (s.ph === 'open') { await B.until('return !!document.querySelector(".buzz.on")'); await B.click('.buzz'); await until(() => window.__host.state().ph === 'ans'); await B.until('return document.querySelectorAll(".popts.live:not(.arm) .popt").length === 4'); s = await hs(); await B.click('.popt[data-v="' + s.qs[s.qi].ok + '"]'); }
    s = await nextQ(); ok(by(s, 'سارة').fz === 1, 'frozen on the next question');
    await A.until('return /مجمَّد/.test(document.getElementById("bd").innerText)'); ok(!(await A.has('.buzz.on')), 'the frozen WebKit phone has no live buzzer'); await A.shot(path.join(shots, 'wk-frozen.png'));
    ok(!s.led.some(e => e.why === 'steal') && s.players.every(p => p.pu.st === 0 && p.pu.sc === 0), 'no steal and no second chance anywhere in this game');

    console.log('5. reload and identity in WebKit');
    await B.reload(); await B.until('return !!(window.__player && window.__player.state() && window.__player.state().ps.length === 3)'); s = await hs();
    ok(s.players.length === 3 && (await B.js('return window.__player.id')) === by(s, 'كريم').id, 'a WebKit phone keeps its identity and score after a reload');
    const sum = {}; s.led.forEach(e => { sum[e.id] = (sum[e.id] || 0) + e.d; }); ok(s.players.every(p => (sum[p.id] || 0) === p.s) && by(s, 'منى').s < 0, 'ledger equals every score, one of them below zero');
    await host.evaluate(() => { window.__host.control('pause'); window.__host.control('end'); }); await T.waitPh(host, 'end');
    await C.until('return document.querySelectorAll(".rli").length === 3');
    const top = await C.js('var h = document.getElementById("hd").getBoundingClientRect(), f = document.getElementById("bd").firstElementChild.getBoundingClientRect(); return [h.bottom, f.top]');
    ok(top[1] >= top[0], 'final ranking starts below the player header in WebKit'); await C.shot(path.join(shots, 'wk-final.png'));
    mg = await C.js(MINUS('#bd')); ok(mg.length === 2 && mg.every(x => x[0]) && /برصيد/.test(mg[0][1]), 'the final screen of the phone below zero: its sentence and its row both have the minus on the left of the digits: ' + JSON.stringify(mg));
    const tvm = await host.evaluate(() => { const out = [], w = document.createTreeWalker(document.getElementById('stage'), NodeFilter.SHOW_TEXT), r = document.createRange(); let n; while ((n = w.nextNode())) { const i = n.data.indexOf('\u2212'); if (i < 0) continue; r.setStart(n, i); r.setEnd(n, i + 1); const a = r.getBoundingClientRect(); r.setStart(n, i + 1); r.setEnd(n, i + 2); const b = r.getBoundingClientRect(); out.push(a.left < b.left && Math.abs(a.top - b.top) < 4); } return out; });
    ok(tvm.length === 1 && tvm[0], 'and the display (Chrome here) draws it the same way');
    console.log('\n' + pass + ' passed, ' + fail + ' failed');
    await done(fail ? 1 : 0);
  } catch (e) { console.error(e); console.log(pass + ' passed, ' + fail + ' failed (aborted)'); await done(1); }
})();
