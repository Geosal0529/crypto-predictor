// preview.10 on the WebKit engine (the engine family of Safari), in windows shaped like a phone upright and turned and like an iPad.
// The narrowest window this WebKit opens is 447 px wide: the widths of real iPhones (320 to 430) are covered on Chrome's engine by
// test/mobile.js; here the upright window is 447 wide, which is still narrower than the 500 px below which the board is scaled.
//  1. the start page (the bare link): both cards inside the window, no sideways scroll, the room code leads to the player page
//  2. the display page: the whole board inside the window upright and turned; upright, the request to turn the device under the board
//  3. «اشرح لاحقاً» with a WebKit display of iPad size and a WebKit phone: the button, the list on the phone at the end,
//     the review on the display with the picture of the question
//  4. (preview.11) «من يلعب؟» and «أنا من الصغار» by real clicks, the head start, and a question of the parents typed into the form
//  5. (preview.15) «بلا وقت» and «معلومات فقط» chosen by real clicks on the display; «لا أعرف» by a real click on the phone;
//     the display's own buttons by real clicks: «تخطي السؤال», «إيقاف مؤقت», «متابعة اللعبة», «إنهاء اللعبة» with its question, «غرفة الانتظار»
// WebKitGTK's MiniBrowser is NOT Safari on an iPhone: no iOS bars, no iOS viewport behaviour, no touch. A real iPhone was not available.
// Needs: apt-get install webkit2gtk-driver xvfb.   Run: node build.js && node test/webkit-mobile.js
const path = require('path'), fs = require('fs');
const { setup } = require('./lib');
const { wk, sleep } = require('./wk-lib');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const strip = s => String(s == null ? '' : s).replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
(async () => {
  const shots = path.join(__dirname, 'shots'); fs.mkdirSync(shots, { recursive: true });
  const X = await wk(2);
  const T = await setup({ fast: 3, lens: 's:2.2.2.1,m:7.7.7.4,l:10.10.10.6', rules: 'goldN:0,x2N:0' });
  const done = async code => { await X.stop(); await T.stop(); process.exit(code); };
  try {
    const [D, P] = X.clients;
    const caps = await D.start(); await P.start();
    console.log('engine: ' + caps.browserName + ' ' + caps.browserVersion + ' | ' + await D.js('return navigator.userAgent'));
    // the window is set until the page itself measures the wanted size (the window frame takes some pixels)
    const sized = async (c, w, h) => {
      await c.size(w, h); await sleep(350);
      let v = await c.js('return [innerWidth, innerHeight]');
      if (v[0] !== w || v[1] !== h) { await c.size(w + (w - v[0]), h + (h - v[1])); await sleep(450); v = await c.js('return [innerWidth, innerHeight]'); }
      return v;
    };
    const GEO = 'var st = document.getElementById("stage"), r = st.getBoundingClientRect(), rot = document.getElementById("rot"), rr = rot.getBoundingClientRect(), on = getComputedStyle(rot).display !== "none", d = document.documentElement, q = document.querySelector(".qrbox"), qr = q ? q.getBoundingClientRect() : null;' +
      'return { w: innerWidth, h: innerHeight, l: r.left, t: r.top, r: r.right, b: r.bottom, rot: on, rt: rr.top, rb: rr.bottom, rl: rr.left, rrr: rr.right, sx: d.scrollWidth - innerWidth, sy: d.scrollHeight - innerHeight, fs: parseFloat(getComputedStyle(d).fontSize), tf: st.style.transform || st.style.webkitTransform || "", qr: qr ? [qr.left, qr.top, qr.right, qr.bottom] : null, rotText: rot.innerText };';

    console.log('1. the start page in WebKit');
    for (const [w, h, tag] of [[447, 860, 'phone upright'], [760, 393, 'phone turned'], [1024, 768, 'iPad']]) {
      await D.go(T.BASE + T.q); await D.until('return !!document.querySelector(".home")');
      const v = await sized(D, w, h);
      const g = await D.js('var d = document.documentElement, c = [].map.call(document.querySelectorAll(".hcard, .hcard .btn, #rc, .home h1"), function (x) { var r = x.getBoundingClientRect(); return [x.className || x.id || x.tagName, r.left >= -0.5 && r.right <= innerWidth + 0.5, Math.round(r.width), Math.round(r.height), x.scrollWidth <= x.clientWidth + 1]; }); return { sx: d.scrollWidth - innerWidth, c: c, h1: document.querySelector(".home h1").innerText, cards: document.querySelectorAll(".hcard").length };');
      ok(v[0] === w && v[1] === h, tag + ': the page measures ' + v[0] + 'x' + v[1]);
      ok(g.cards === 2 && g.c.every(x => x[1]) && g.sx <= 0, tag + ': title, both cards, the code box and both buttons inside the window, no sideways scroll (' + g.sx + ')');
      ok(g.c.filter(x => /btn/.test(x[0])).every(x => x[4] && x[3] >= 44), tag + ': both buttons hold their words and are at least 44 px high');
      await D.shot(path.join(shots, 'wkm-home-' + w + 'x' + h + '.png'));
    }

    console.log('2. the display page in WebKit: upright, turned, iPad');
    await sized(D, 447, 860);
    await D.go(T.BASE + T.q + '&tv=1'); await D.until('return !!(window.__host && window.__host.state().room)'); await sleep(600);
    for (const [w, h, tag, upright] of [[447, 860, 'phone upright', true], [447, 620, 'short phone upright', true], [760, 393, 'phone turned', false], [844, 340, 'phone turned, bars showing', false], [768, 1024, 'iPad upright', true], [1024, 768, 'iPad turned', false]]) {
      const v = await sized(D, w, h); await sleep(450);
      const g = await D.js(GEO), bw = g.r - g.l, bh = g.b - g.t;
      ok(v[0] === w && v[1] === h, tag + ': the page measures ' + v[0] + 'x' + v[1]);
      ok(g.l >= -0.6 && g.t >= -0.6 && g.r <= g.w + 0.6 && g.b <= g.h + 0.6, tag + ': the whole board inside the window (' + [g.l, g.t, g.r, g.b].map(Math.round).join(',') + ' of ' + g.w + 'x' + g.h + ')');
      ok(Math.abs(bw / bh - 16 / 9) < 0.02 && (Math.abs(bw - g.w) < 1.5 || Math.abs(bh - g.h) < 1.5), tag + ': 16:9, as large as the window allows (' + Math.round(bw) + 'x' + Math.round(bh) + ')');
      ok(g.sx <= 0 && g.sy <= 0, tag + ': nothing to scroll');
      ok(!g.qr || (g.qr[0] >= g.l - 0.6 && g.qr[2] <= g.r + 0.6 && g.qr[1] >= g.t - 0.6 && g.qr[3] <= g.b + 0.6), tag + ': the QR code inside the board');
      if (upright) { ok(g.rot && /اقلب الجهاز بالعرض/.test(g.rotText), tag + ': the request to turn the device is shown'); ok(g.rt >= g.b - 1 && g.rb <= g.h + 0.6 && g.rl >= -0.6 && g.rrr <= g.w + 0.6, tag + ': under the board, inside the window (' + Math.round(g.rt) + '..' + Math.round(g.rb) + ' of ' + g.h + ')'); }
      else ok(!g.rot, tag + ': no request to turn the device');
      ok(g.fs >= 5 - 0.01, tag + ': letters are never set below the browser\'s smallest size (unit ' + g.fs.toFixed(2) + ' px' + (g.tf ? ', board scaled: ' + g.tf : '') + ')');
      await D.shot(path.join(shots, 'wkm-tv-' + w + 'x' + h + '.png'));
    }

    console.log('3. «اشرح لاحقاً»: a WebKit display of iPad size and a WebKit phone');
    await sized(D, 1024, 768);
    const room = await D.js('return window.__host.state().room');
    await sized(P, 447, 860);
    await P.go(T.BASE + T.q + '&r=' + room); await P.until('return !!document.querySelector("#nm")');
    await P.type('#nm', 'ليلى'); await P.click('#jf button');
    // a second player by raw messages, so that the game has two
    await T.raw('mq2/' + room + '/c', { t: 'j', key: 'wkmkey0xxxxxxxxxxxx', m: 'j0', n: 'سامي' });
    await D.until('return window.__host.state().players.length === 2');
    await D.js('var h = window.__host, G = h.state(), d = h.dev; h.control("len", "s"); h.control("start"); var pic = d.IQ.gen("cubes", 1); pic.lv = G.qs[0].lv; G.qs[0] = pic; var it = d.QB.items().filter(function (x) { return x.k === "cap" && x.lv === 1; })[0], f = d.QB.realize(it); f.lv = G.qs[1].lv; G.qs[1] = f; return 1;');
    await D.until('return window.__host.state().ph === "open"', [], 60000);
    await P.until('return !!document.querySelector(".pwc.xl")');
    let c = await P.js('var b = document.querySelector(".pwc.xl"), r = b.getBoundingClientRect(), row = document.querySelector(".pw"), k = [].map.call(row.children, function (x) { return [x.innerText, x.scrollWidth <= x.clientWidth + 1, Math.round(x.getBoundingClientRect().top)]; }); return { t: b.innerText, in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, k: k, sy: document.documentElement.scrollHeight - innerHeight };');
    ok(strip(c.t) === 'اشرح لاحقاً' && c.in && c.k.every(x => x[1] && x[2] === c.k[0][2]) && c.sy <= 0, 'the button on the WebKit phone: on one line with the powers, every word fits, nothing to scroll: ' + c.k.map(x => strip(x[0])).join(' | '));
    await P.click('.pwc.xl'); await P.until('return /سيُشرح/.test(document.querySelector(".pwc.xl").innerText)');
    await D.until('return window.__host.state().xq.length === 1');
    ok((await D.js('var G = window.__host.state(); return G.xq[0].by.length')) === 1, 'a real click in WebKit: the display holds the request');
    await P.shot(path.join(shots, 'wkm-phone-marked.png'));
    await D.until('return window.__host.state().ph === "reveal"', [], 90000); await sleep(400);
    const st1 = await P.js('return JSON.parse(localStorage.getItem("mq2.xl"))');
    const q1 = await D.js('var G = window.__host.state(), q = G.xq[0].q; return { q: q.q, a: q.o[q.ok], ok: q.ok, w: String(q.xp || q.why || "") }');
    ok(st1 && st1.it.length === 1 && st1.it[0].ok === q1.ok && st1.it[0].w === q1.w && st1.it[0].q === q1.q, 'the WebKit phone stored the question, its answer and its explanation at the reveal');
    // the next question (the replacement), then the capital: asked for too; then the end
    await D.until('var G = window.__host.state(); return G.ph === "open" && G.u >= 2', [], 90000);
    await D.js('window.__host.control("skip"); return 1'); await D.until('var G = window.__host.state(); return G.ph === "open" && G.qi === 1', [], 90000);
    await P.until('return !!document.querySelector(".pwc.xl") && !/سيُشرح/.test(document.querySelector(".pwc.xl").innerText)');
    await P.click('.pwc.xl'); await D.until('return window.__host.state().xq.length === 2');
    await D.js('window.__host.control("skip"); return 1'); await D.until('return window.__host.state().ph === "reveal"'); await sleep(500);
    await D.js('window.__host.control("end"); return 1'); await D.until('return window.__host.state().ph === "end"'); await sleep(500);
    // the phone: its list
    await P.until('return !!document.querySelector("[data-act=xopen]")');
    ok(/\(2\)/.test(await P.text('[data-act=xopen]')), 'end screen of the WebKit phone: the button with its count of 2');
    await P.click('[data-act=xopen]'); await P.until('return document.querySelectorAll(".xli").length === 2');
    const L = await P.js('return [].map.call(document.querySelectorAll(".xli"), function (x) { var r = x.getBoundingClientRect(), g = function (s) { var e = x.querySelector(s); return e ? e.innerText : ""; }; return { q: g(".xq"), a: g(".xa"), w: g(".xw"), in: r.left >= -0.5 && r.right <= innerWidth + 0.5 }; }).concat([{ sx: document.documentElement.scrollWidth - innerWidth }])');
    ok(strip(L[0].q) === strip(q1.q) && strip(L[0].a) === strip('الجواب الصحيح: ' + q1.a) && strip(L[0].w) === strip(q1.w), 'first card on the WebKit phone: question, right answer, explanation');
    ok(/عاصمة/.test(L[1].q) && /^عاصمة .+ هي .+\.$/.test(strip(L[1].w)), 'second card: the capital with its sentence: ' + strip(L[1].w));
    ok(L[0].in && L[1].in && L[2].sx <= 0, 'both cards inside the window, no sideways scroll');
    await P.shot(path.join(shots, 'wkm-phone-list.png'));
    await P.click('[data-act=xclose]'); await P.until('return !!document.querySelector("[data-act=rv]")');
    // the display: the review, opened from the phone of the leader
    const row = await D.js('var st = document.getElementById("stage").getBoundingClientRect(); return [].map.call(document.querySelectorAll(".startrow .btn"), function (x) { var r = x.getBoundingClientRect(); return [x.innerText, r.left >= st.left && r.right <= st.right && r.top >= st.top && r.bottom <= st.bottom, x.scrollWidth <= x.clientWidth + 1]; })');
    ok(row.length === 2 && /شرح الأسئلة \(2\)/.test(row[1][0]) && row.every(x => x[1] && x[2]), 'final screen of the WebKit display: «لعبة جديدة» and «شرح الأسئلة (2)» inside the board');
    await D.shot(path.join(shots, 'wkm-tv-end.png'));
    await P.click('[data-act=rv][data-v=open]'); await D.until('return window.__host.state().rv === 0'); await sleep(500);
    const REV = 'var st = document.getElementById("stage").getBoundingClientRect(), g = function (s) { return document.querySelector(s); }, B = function (x) { return x.getBoundingClientRect(); }, ins = function (x) { var r = B(x); return r.width > 0 && r.left >= st.left - 0.6 && r.right <= st.right + 0.6 && r.top >= st.top - 0.6 && r.bottom <= st.bottom + 0.6; },' +
      'card = g(".qcard"), side = g("#side"), ban = g("#ban"), vis = g(".vis"), body = g(".qbody"), qt = g(".qtext"), c = B(card), s = B(side);' +
      'return { card: ins(card), side: ins(side), ban: ins(ban), apart: s.right <= c.left + 0.6 || c.right <= s.left + 0.6, vis: vis ? ins(vis) && B(vis).bottom <= B(body).bottom + 1 && !!vis.querySelector("svg") : null, okText: g(".opt.ok span") ? g(".opt.ok span").innerText : "", opts: document.querySelectorAll(".opt").length,' +
      'ban_t: g("#ban .msg").innerText, qt: qt.innerText, fits: qt.scrollHeight <= qt.clientHeight + 2 && body.scrollHeight <= body.clientHeight + 2, why: g(".why") ? g(".why").innerText : "", names: [].map.call(side.querySelectorAll(".row .nm"), function (x) { return x.innerText; }),' +
      'nav: [].map.call(side.querySelectorAll(".rvnav .btn"), function (x) { return [x.innerText, ins(x), x.scrollWidth <= x.clientWidth + 1, x.disabled]; }), pill: g(".pill.rvp") ? g(".pill.rvp").innerText : "" };';
    let r = await D.js(REV);
    ok(r.card && r.side && r.ban && r.apart, 'review on the WebKit display: question card, side panel and answer strip inside the board, side by side');
    ok(r.vis === true, 'the picture of the question is drawn inside its card');
    ok(r.opts === 4 && strip(r.okText) === strip(q1.a) && strip(r.ban_t) === strip('الجواب الصحيح: ' + q1.a), 'four answers, the right one marked, and the strip reads it');
    ok(r.fits && /^الشرح:/.test(strip(r.qt)), 'the explanation stands above the picture and fits: ' + strip(r.qt).slice(0, 70));
    ok(r.names.join() === 'ليلى' && r.nav.length === 3 && r.nav.every(b => b[1] && b[2]) && r.nav[1][3] && /1\/2/.test(r.pill), 'who asked, the three buttons inside the panel, counter 1/2');
    await D.shot(path.join(shots, 'wkm-tv-review-1.png'));
    await D.click('.rvnav [data-v=next]'); await D.until('return window.__host.state().rv === 1'); await sleep(400);
    r = await D.js(REV);
    ok(r.card && r.side && r.ban && r.vis === null && /عاصمة/.test(r.qt) && /^عاصمة .+ هي .+\.$/.test(strip(r.why)) && r.fits && r.nav[0][3], 'a real click on «التالي»: the capital with its sentence under it; «التالي» is off at the last');
    await D.shot(path.join(shots, 'wkm-tv-review-2.png'));
    ok(/2 من 2/.test(await P.text('.rvs')), 'the phone of the leader follows: «2 من 2»');
    await P.click('.rvn [data-v=close]'); await D.until('return window.__host.state().rv === -1'); await sleep(300);
    ok(await D.has('.final'), 'closed from the phone: the final screen is back');

    console.log('4. preview.11 on WebKit: «من يلعب؟», «أنا من الصغار», the head start, and a question typed into the form');
    await D.js('window.__host.control("lobby"); return 1'); await D.until('return window.__host.state().ph === "lobby"');
    await P.until('return !!document.querySelector("[data-act=whoopen]")');
    await P.click('[data-act=whoopen]'); await P.until('return document.querySelectorAll(".whg button").length === 6');
    let w = await P.js('var d = document.documentElement; return { sx: d.scrollWidth - innerWidth, b: [].map.call(document.querySelectorAll(".whg button, .cfr button, .btn.big"), function (x) { var r = x.getBoundingClientRect(); return [x.innerText, r.left >= -0.5 && r.right <= innerWidth + 0.5, x.scrollWidth <= x.clientWidth + 1, Math.round(r.height)]; }) }');
    ok(w.sx <= 0 && w.b.every(x => x[1] && x[2]) && w.b.slice(0, 6).every(x => x[3] >= 48), 'the «من يلعب؟» screen in WebKit: six choices, the steppers and «تم» inside the window, every word fits');
    await P.shot(path.join(shots, 'wkm-who.png'));
    await P.click('.whg [data-v="md:dad"]'); await D.until('return window.__host.state().md === "dad"');
    ok((await D.js('var G = window.__host.state(); return [G.md, G.a0, G.a1].join()')) === 'dad,8,10', 'a real click chooses «ولد مع أبيه»: the WebKit display follows, 8 to 10');
    const dc = await D.js('var st = document.getElementById("stage").getBoundingClientRect(); return [].map.call(document.querySelectorAll(".cfg .cf, .qrbox, .codeline, .ver"), function (x) { var r = x.getBoundingClientRect(); return [x.className, r.left >= st.left - 0.6 && r.right <= st.right + 0.6 && r.top >= st.top - 0.6 && r.bottom <= st.bottom + 0.6, x.scrollWidth <= x.clientWidth + 1]; })');
    ok(dc.length === 8 && dc.every(x => x[1] && x[2]) && /ولد مع أبيه/.test(await D.text('.cf.who .wn')), 'the settings card of the WebKit display (iPad size): five rows, the QR code, the room code and the version line inside the board');
    await D.shot(path.join(shots, 'wkm-tv-who.png'));
    await P.click('[data-act=whoclose]'); await P.until('return !!document.querySelector(".kds")');
    await P.click('.kds [data-v="1"]'); await D.until('return window.__host.state().players.filter(function (p) { return p.kid; }).length === 1');
    ok((await D.js('return window.__host.state().players.filter(function (p) { return p.kid; })[0].n')) === 'ليلى', '«أنا من الصغار» by a real click: the display marks ليلى');
    // a question typed into the form with the keyboard path of WebKit
    await P.click('[data-act=myopen]'); await P.until('return /لا أسئلة بعد|xli/.test(document.getElementById("bd").innerHTML)');
    await P.click('[data-act=myadd]'); await P.until('return !!document.querySelector("#myq")');
    await P.type('#myq', 'ما اسم قطة جدّتي؟'); await P.type('#my0', 'لولو'); await P.type('#my1', 'ميمي'); await P.type('#my2', 'سكر'); await P.type('#my3', 'فلفل'); await P.type('#myx', 'لولو قطة بيضاء عمرها ثلاث سنوات.');
    const fw = await P.js('return [].map.call(document.querySelectorAll(".myf input, .myf textarea"), function (x) { var r = x.getBoundingClientRect(); return [x.value, r.left >= -0.5 && r.right <= innerWidth + 0.5, getComputedStyle(x).direction, parseFloat(getComputedStyle(x).fontSize)]; })');
    ok(fw.length === 6 && fw[0][0] === 'ما اسم قطة جدّتي؟' && fw.every(x => x[1] && x[2] === 'rtl' && x[3] >= 16), 'Arabic typed into the six boxes: kept as typed, right-to-left, inside the window, letters of 16 px or more (no zoom on focus in Safari)');
    await P.shot(path.join(shots, 'wkm-my-form.png'));
    await P.click('[data-act=mysave]'); await P.until('return document.querySelectorAll(".xli").length === 1', [], 12000);
    const saved = await D.js('var e = window.__host.dev.MY.list(); return e.length === 1 ? [e[0].q, e[0].o.join("|"), e[0].x].join(" / ") : "count " + e.length');
    ok(saved === 'ما اسم قطة جدّتي؟ / لولو|ميمي|سكر|فلفل / لولو قطة بيضاء عمرها ثلاث سنوات.', 'saved on the WebKit display exactly as typed: ' + saved);
    ok(/أسئلتنا: 1، تدخل المباراة/.test(await D.text('.snd.myl')), 'and its lobby counts it');
    await P.click('[data-act=myclose]'); await P.until('return !!document.querySelector("[data-act=start]")');
    // a game for 8 to 10: the young player's buzzer is live at once, and the typed question is in the game
    await D.js('var h = window.__host; h.control("len", "s"); h.control("start"); return 1');
    await D.until('return window.__host.state().ph === "open"', [], 90000); await sleep(250);
    const gq = await D.js('var G = window.__host.state(); return { ages: G.qs.map(function (q) { return q.ag; }), my: G.qs.filter(function (q) { return q.my; }).map(function (q) { return q.q; }), hs: window.__host.engine.headMs(), ban: document.querySelector("#ban .msg").innerText }');
    ok(gq.ages.every(a => a >= 8 && a <= 10) && gq.my.join() === 'ما اسم قطة جدّتي؟', 'the game: every question aimed at 8 to 10, and the typed question among them');
    ok(gq.hs > 0 && /الصغار أولاً/.test(gq.ban), 'the display announces the head start: ' + strip(gq.ban));
    const kb = await P.js('var b = document.querySelector(".buzz"), n = document.querySelector(".note"); return [b.className, n.innerText]');
    ok(/\bon\b/.test(kb[0]) && /أنت أولاً/.test(kb[1]), 'the young player\'s buzzer in WebKit is live at once: «' + strip(kb[1]) + '»');
    await P.click('.buzz'); await D.until('return window.__host.state().ph === "ans"');
    ok((await D.js('var G = window.__host.state(); return G.players.filter(function (p) { return p.id === G.who; })[0].n')) === 'ليلى', 'and a real click on it takes the answer');
    await D.js('var h = window.__host; h.control("pause"); h.control("end"); return 1');

    console.log('5. preview.15 on WebKit: a question without time, «لا أعرف», and the display\'s own buttons, all by real clicks');
    await D.until('return window.__host.state().ph === "end"'); await sleep(300);
    const IN = 'var st = document.getElementById("stage").getBoundingClientRect(); function inS(x) { var r = x.getBoundingClientRect(); return r.width > 0 && r.left >= st.left - 0.6 && r.right <= st.right + 0.6 && r.top >= st.top - 0.6 && r.bottom <= st.bottom + 0.6; } ';
    const fb = await D.js(IN + 'return [].map.call(document.querySelectorAll(".startrow .btn, .lbrow .btn"), function (x) { return [x.innerText, inS(x), x.scrollWidth <= x.clientWidth + 1]; })');
    ok(fb.length === 2 && strip(fb[1][0]) === 'غرفة الانتظار' && fb.every(x => x[1] && x[2]), 'the final screen of the WebKit display: «لعبة جديدة» and «غرفة الانتظار» inside the board');
    await D.click('.lbrow [data-c=lobby]'); await D.until('return window.__host.state().ph === "lobby"');
    ok(true, 'a real click on «غرفة الانتظار» leads to the waiting room');
    await D.js('var h = window.__host; h.control("md", "grp"); h.control("qt", 50); h.control("my", 0); return 1'); await sleep(300);
    await D.click('.cf [data-c=nt]'); await D.until('return window.__host.state().nt === 1');
    await D.click('.cf.mx [data-v=kn]'); await D.until('return window.__host.state().mix === "kn"'); await sleep(300);
    const cfw = await D.js(IN + 'var cfg = document.querySelector(".cfg").getBoundingClientRect(); return [].map.call(document.querySelectorAll(".cf .ntv, .cf.mx .sb"), function (x) { var r = x.getBoundingClientRect(); return [x.innerText, inS(x) && r.left >= cfg.left - 0.6 && r.right <= cfg.right + 0.6, x.scrollWidth <= x.clientWidth + 1, /\\bon\\b/.test(x.className)]; })');
    ok(cfw.length === 4 && strip(cfw[0][0]) === 'بلا وقت' && cfw.every(x => x[1] && x[2]) && cfw.filter(x => x[3]).map(x => strip(x[0])).join() === 'معلومات فقط', 'real clicks on the stepper and on «معلومات فقط»: the card of the WebKit display shows «بلا وقت» and lights the third button, all inside the card');
    await P.until('return /بلا وقت/.test(document.querySelector(".cfgp") ? document.querySelector(".cfgp").innerText : "")');
    const cpw = await P.js('var d = document.documentElement; return { sx: d.scrollWidth - innerWidth, b: [].map.call(document.querySelectorAll(".cfgp .cfr b, .cfgp .mxs button"), function (x) { var r = x.getBoundingClientRect(); return [x.innerText, r.left >= -0.5 && r.right <= innerWidth + 0.5, x.scrollWidth <= x.clientWidth + 1]; }) }');
    ok(cpw.sx <= 0 && cpw.b.length === 5 && cpw.b.every(x => x[1] && x[2]), 'the leader\'s card on the WebKit phone: «بلا وقت» and three kinds of game, inside the window');
    await D.shot(path.join(shots, 'wkm-nt-lobby.png'));
    await D.js('var h = window.__host; h.control("len", "s"); h.control("start"); return 1');
    await D.until('return window.__host.state().ph === "open"', [], 90000); await sleep(400);
    const TOP = IN + 'function R(q) { var e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; } var parts = [".top .logo", ".top .prog", ".top .ctlb", ".top .join"].map(R), sorted = parts.slice().sort(function (a, b) { return a.left - b.left; }), apart = true, i; for (i = 1; i < sorted.length; i++) if (sorted[i].left < sorted[i - 1].right - 0.6) apart = false;' +
      'var ban = document.getElementById("ban"), msg = ban.querySelector(".msg"), pn = ban.querySelector(".pn"), skb = ban.querySelector(".skb"), rg = document.createRange(); rg.selectNodeContents(msg); var a = rg.getBoundingClientRect(), b = ban.getBoundingClientRect(), p = pn ? pn.getBoundingClientRect() : null, s = skb ? skb.getBoundingClientRect() : null; function ap(x, y) { return x.right <= y.left + 0.6 || y.right <= x.left + 0.6; }' +
      'return { top: parts.every(function (x) { return x && x.width > 0 && x.left >= st.left - 0.6 && x.right <= st.right + 0.6; }) && apart, cb: [].map.call(document.querySelectorAll(".top .cb"), function (x) { var r = x.getBoundingClientRect(); return [x.innerText, Math.round(r.height), inS(x)]; }), icons: [].map.call(document.querySelectorAll(".top .cb i"), function (x) { var r = x.getBoundingClientRect(), c = getComputedStyle(x, ":before"); return r.width > 4 && r.height > 4 && c.content !== "none" && parseFloat(c.width) > 0; }),' +
      ' dur: window.__host.state().dur, tally: pn ? pn.querySelector("b").innerText : null, skip: skb ? skb.innerText : null, strip: !!(p && s) && inS(skb) && inS(pn) && s.left >= b.left && s.right <= b.right && ap(a, p) && ap(a, s) && ap(p, s), skipH: s ? Math.round(s.height) : 0, cnt: !!ban.querySelector("#cnt") }';
    let nt = await D.js(TOP);
    ok(nt.dur === 0 && nt.top && nt.cb.length === 2 && nt.cb.every(x => x[2] && x[1] >= 44) && nt.icons.length === 2 && nt.icons.every(Boolean), 'a question without time on the WebKit display (iPad size): the header holds the name, the stages, the two buttons (' + nt.cb.map(x => strip(x[0]) + ' ' + x[1] + ' px').join(', ') + ', each with its drawn sign) and the code, side by side');
    ok(!nt.cnt && nt.tally === '0/1' && strip(nt.skip) === 'تخطي السؤال' && nt.strip && nt.skipH >= 44, 'its strip: no countdown; the tally 0/1 and «تخطي السؤال» (' + nt.skipH + ' px high), each in its place');
    await D.shot(path.join(shots, 'wkm-nt-open-tv.png'));
    const pb = await P.js('var b = document.querySelector(".ctl.one .psb"), z = document.querySelector(".buzz"), d = document.documentElement, r = b ? b.getBoundingClientRect() : null, q = z.getBoundingClientRect(); return { t: b ? b.innerText : "", in: !!r && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, h: r ? Math.round(r.height) : 0, fits: !!b && b.scrollWidth <= b.clientWidth + 1, bz: /\\bon\\b/.test(z.className), size: Math.round(q.width), sy: d.scrollHeight - innerHeight, sx: d.scrollWidth - innerWidth, ft: [].map.call(document.querySelectorAll("#ft button"), function (x) { return x.getAttribute("data-act"); }).join() }');
    ok(/لا أعرف/.test(pb.t) && /0\/1/.test(pb.t) && pb.in && pb.fits && pb.h >= 40 && pb.bz && pb.size >= 96 && pb.sy <= 0 && pb.sx <= 0 && pb.ft === 'psx,skip,pause', 'the WebKit phone: «لا أعرف 0/1» (' + pb.h + ' px high) above the leader\'s two buttons, the buzzer live (' + pb.size + ' px), nothing scrolls');
    await P.shot(path.join(shots, 'wkm-nt-open-phone.png'));
    // the display's skip button by a real click
    const u0 = await D.js('return window.__host.state().u');
    await D.click('.ban .skb'); await D.until('return window.__host.state().ph === "reveal"');
    ok((await D.js('return window.__host.state().end')) === 'skip', 'a real click on «تخطي السؤال»: the answer is shown at once');
    await D.until('var G = window.__host.state(); return G.ph === "open" && G.u !== ' + u0, [], 40000); await sleep(300);
    // «لا أعرف» by a real click on the phone: alone in the room, it ends the question and a replacement comes
    const k1 = await D.js('return window.__host.state().qi');
    await P.until('return !!document.querySelector(".ctl.one .psb")');
    await P.click('.ctl.one .psb'); await D.until('return window.__host.state().ph === "reveal"', [], 8000);
    ok((await D.js('var G = window.__host.state(); return G.end + "/" + !!G.nx')) === 'pass/true', 'a real click on «لا أعرف» on the WebKit phone (the only player): the question ends and a replacement is ready');
    await D.until('var G = window.__host.state(); return G.ph === "open" && G.rp === 1 && G.qi === ' + k1, [], 40000); await sleep(300);
    // the display's pause and end buttons by real clicks
    const PZ = IN + 'var pz = document.getElementById("pz"); return { on: /\\bon\\b/.test(pz.className), ask: /\\bask\\b/.test(pz.className), t: [].map.call(pz.querySelectorAll("span.dsp, small, .btn"), function (x) { var r = x.getBoundingClientRect(); return [x.innerText, inS(x), x.scrollWidth <= x.clientWidth + 1, x.tagName === "BUTTON" ? Math.round(r.height) : 99]; }) }';
    await D.click('.top .cb[data-c=pause]'); await D.until('return window.__host.state().paused === 1'); await sleep(300);
    let pz = await D.js(PZ);
    ok(pz.on && !pz.ask && pz.t.length === 4 && strip(pz.t[0][0]) === 'إيقاف مؤقت' && strip(pz.t[2][0]) === 'متابعة اللعبة' && strip(pz.t[3][0]) === 'إنهاء اللعبة' && pz.t.every(x => x[1] && x[2] && x[3] >= 44), 'a real click on «إيقاف مؤقت»: the pause layer with «متابعة اللعبة» and «إنهاء اللعبة», inside the board, buttons of ' + pz.t.slice(2).map(x => x[3]).join('/') + ' px');
    await D.shot(path.join(shots, 'wkm-nt-paused.png'));
    await D.click('#resume'); await D.until('return window.__host.state().paused === 0');
    ok((await D.js('return window.__host.state().ph')) === 'open', 'a real click on «متابعة اللعبة»: the question goes on');
    await D.click('.top .cb[data-c=askend]'); await D.until('return /\\bask\\b/.test(document.getElementById("pz").className)'); await sleep(300);
    pz = await D.js(PZ);
    ok(pz.on && pz.ask && pz.t.length === 4 && strip(pz.t[0][0]) === 'إنهاء اللعبة؟' && strip(pz.t[2][0]) === 'نعم، إنهاء اللعبة' && strip(pz.t[3][0]) === 'لا، متابعة اللعبة' && pz.t.every(x => x[1] && x[2] && x[3] >= 44), 'a real click on «إنهاء اللعبة»: the game pauses and asks; both answers inside the board');
    await D.shot(path.join(shots, 'wkm-nt-askend.png'));
    await D.click('.pz [data-c=noend]'); await D.until('return window.__host.state().paused === 0');
    ok((await D.js('return window.__host.state().ph')) === 'open', '«لا، متابعة اللعبة»: the game goes on');
    await D.click('.top .cb[data-c=askend]'); await D.until('return /\\bask\\b/.test(document.getElementById("pz").className)');
    await D.click('.pz [data-c=end]'); await D.until('return window.__host.state().ph === "end"');
    ok(await D.has('.final'), '«نعم، إنهاء اللعبة»: the final screen');
    console.log('\n' + pass + ' passed, ' + fail + ' failed');
    await done(fail ? 1 : 0);
  } catch (e) { console.error(e); console.log(pass + ' passed, ' + fail + ' failed (aborted)'); await done(1); }
})();
