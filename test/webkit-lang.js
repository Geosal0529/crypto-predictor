// The other languages on the WebKit engine (the engine family of Safari, which is what an iPad and an iPhone use): the language screen,
// then in each language the display (16:9 and the shape of an iPad on its side) and a phone, through a short game: the page must run
// left to right with the mirrored style sheet, and every screen is measured with the rules of test/screen-check.js (nothing cut, nothing
// outside the screen, no text over another, no Arabic letter). A second phone on Chrome's engine opens the room in Arabic and must
// follow the room's language.
// WebKitGTK's MiniBrowser is NOT Safari on an iPhone or an iPad: no iOS bars, no iOS viewport behaviour, no touch; its narrowest window
// is 447 px wide. A real iPhone or iPad was not available.
// Needs: apt-get install webkit2gtk-driver xvfb.   Run: node build.js && node test/webkit-lang.js [languages, default en,sv,de,fr,es]
const path = require('path'), fs = require('fs');
const { setup } = require('./lib');
const { wk, sleep } = require('./wk-lib');
const { CHECK, STILL } = require('./screen-check');
const LANGS = (process.argv[2] || 'en,sv,de,fr,es').split(',');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
(async () => {
  const shots = path.join(__dirname, 'shots'); fs.mkdirSync(shots, { recursive: true });
  const X = await wk(2);
  const T = await setup({ fast: 1, lens: 's:2.2.2.1', rules: 'goldN:0,x2N:0' });
  const done = async code => { await X.stop(); await T.stop(); process.exit(code); };
  try {
    const [D, P] = X.clients;
    const caps = await D.start(); await P.start();
    console.log('engine: ' + caps.browserName + ' ' + caps.browserVersion + ' | ' + await D.js('return navigator.userAgent'));
    const sized = async (c, w, h) => {
      await c.size(w, h); await sleep(350);
      let v = await c.js('return [innerWidth, innerHeight]');
      if (v[0] !== w || v[1] !== h) { await c.size(w + (w - v[0]), h + (h - v[1])); await sleep(450); v = await c.js('return [innerWidth, innerHeight]'); }
      return v;
    };
    const SRC = 'if (!document.getElementById("ls-still")) { var st = document.createElement("style"); st.id = "ls-still"; st.textContent = arguments[1]; document.head.appendChild(st); } return (' + CHECK.toString() + ')(arguments[0]);';
    const CUT = '.row .nm, .bbar .nm, .rli span, .me .nm, .winner, .pchip, .slam';
    const measure = async (c, tag, lang, opt) => {
      const tv = opt.kind === 'tv', vw = (await c.js('return innerWidth'));
      const o = Object.assign({ ar: lang === 'ar', fit: tv, minFont: tv ? vw * 0.0084 : 10, cutOk: CUT, smallOk: '', boxOk: '', overOk: '', skip: '', arOk: '' }, opt); delete o.kind;
      const m = await c.js(SRC, [o, STILL]);
      await c.shot(path.join(shots, 'wkl-' + lang + '-' + tag.replace(/[^a-z0-9]+/gi, '_') + '.png'));
      ok(m.lang === lang && m.dir === (lang === 'ar' ? 'rtl' : 'ltr'), lang + ' ' + tag + ': page language ' + m.lang + ', direction ' + m.dir);
      ok(m.texts > 0 && m.bad.length === 0, lang + ' ' + tag + ' (' + m.texts + ' texts): ' + m.bad.slice(0, 5).join(' | '));
      return m;
    };
    const hold = () => D.js('var G = window.__host.state(); G.dur = 600000; G.until = Date.now() + 600000; window.__host.control("mu", 0); return 1;');
    const due = () => D.js('window.__host.state().until = Date.now(); return 1;');
    const ph = p => D.until('return [].concat(arguments[0]).indexOf(window.__host.state().ph) >= 0', [p], 40000)
      .catch(async () => { throw new Error('the display did not reach ' + p + ' in 40 seconds; it shows ' + await D.js('var G = window.__host.state(); return G.ph + ", question " + (G.qi + 1) + ", length " + G.len').catch(() => '?')); });
    const bare = T.q.replace(/&l=[a-z]{2}/, '');

    for (const lang of LANGS) {
      console.log('--- ' + lang);
      // a new device: the language screen first
      await sized(D, 1280, 720);
      await D.go(T.BASE + bare + '&tv=1&l=' + lang); await sleep(300);
      await D.js('try { localStorage.clear(); } catch (e) {} return 1;');
      await D.go(T.BASE + bare + '&tv=1&lang=ask'); await D.until('return document.querySelectorAll("[data-l]").length === 6');
      const ls = await D.js(SRC, [{ ar: true, fit: true, minFont: 11, cutOk: '', smallOk: '', boxOk: '', overOk: '', skip: '', arOk: '' }, STILL]);
      ok(ls.bad.length === 0, lang + ' language screen in WebKit: ' + ls.bad.join(' | '));
      await D.shot(path.join(shots, 'wkl-langscreen.png'));
      await D.click('[data-l="' + lang + '"]');
      await D.until('return !!(window.__host && window.__host.state().room) && document.documentElement.lang === arguments[0]', [lang]);
      const st = await D.js('var a = document.getElementById("css-rtl"), b = document.getElementById("css-ltr"), t = document.querySelector(".lobby .title").getBoundingClientRect(), q = document.querySelector(".qrbox").getBoundingClientRect(); return { dir: document.documentElement.dir, rtl: a.media, ltr: b.media, title: Math.round(t.left), qr: Math.round(q.left), w: innerWidth, search: location.search.replace(/dev=[^&]*/, "dev=…"), title2: document.title };');
      ok(st.dir === 'ltr' && st.ltr === 'all' && st.rtl === 'not all', lang + ': the page runs left to right with the mirrored style sheet (' + st.dir + ', ' + st.ltr + ' / ' + st.rtl + ')');
      ok(st.title < st.w * 0.2 && st.qr > st.w * 0.6, lang + ': the title is on the left and the code on the right (' + st.title + ', ' + st.qr + ' of ' + st.w + ')');
      ok(new RegExp('[?&]l=' + lang + '(&|$)').test(st.search) && !/lang=ask/.test(st.search), lang + ': the link carries the chosen language (' + st.search + ')');
      const room = await D.js('return window.__host.state().room');
      await sleep(500);
      await measure(D, 'tv-lobby-empty', lang, { kind: 'tv' });
      // the phone on WebKit was last used in Arabic
      await P.go(T.BASE + bare + '&r=' + room + '&l=ar');
      await P.until('return document.documentElement.lang === arguments[0] && !!document.getElementById("nm")', [lang]);
      ok(true, lang + ': the WebKit phone followed the room\'s language');
      await sized(P, 447, 860);
      await measure(P, 'phone-join', lang, {});
      await P.type('#nm', 'Salma'); await P.click('#jf button');
      const B = await T.player(room, 'Tom', { width: 320, height: 568 });
      await D.until('return window.__host.state().players.length === 2');
      ok(await B.waitForFunction(l => document.documentElement.lang === l && !!document.querySelector('.me'), lang, { timeout: 20000 }).then(() => true, () => false), lang + ': the Chrome phone that opened the room in Arabic followed the room\'s language');
      await sleep(600);
      await measure(D, 'tv-lobby', lang, { kind: 'tv' });
      await sized(D, 1024, 768); await sleep(400); await measure(D, 'tv43-lobby', lang, { kind: 'tv' }); await sized(D, 1280, 720); await sleep(300);
      await measure(P, 'phone-lobby-leader', lang, {});
      await P.click('[data-act=whoopen]'); await sleep(400); await measure(P, 'phone-who', lang, {});
      await P.click('[data-act=cfg][data-v="md:par"]'); await D.until('return window.__host.state().md === "par"'); await sleep(400);
      await measure(P, 'phone-who-parents', lang, {}); await measure(D, 'tv-lobby-parents', lang, { kind: 'tv' });
      await P.click('[data-act=whoclose]'); await sleep(300);
      // a short game
      // the length buttons redraw the leader's page once the display has taken the choice: the start button is clicked after that, not while it moves
      await P.click('[data-act=len][data-v=s]'); await D.until('return window.__host.state().len === "s"'); await sleep(500);
      await P.click('[data-act=start]');
      await ph('level'); await hold(); await sleep(500);
      await measure(D, 'tv-level', lang, { kind: 'tv' }); await measure(P, 'phone-level', lang, {});
      await D.js('var h = window.__host, G = h.state(), d = h.dev, fl = d.QB.items().filter(function (x) { return x.k === "flag"; }), names = fl.map(function (it) { var q = d.QB.realize(it); return q.o[q.ok]; }).sort(function (a, b) { return b.length - a.length; }), q = d.QB.realize(fl[0]); q.o = names.slice(0, 4); q.ok = 0; q.lv = 0; q.ag = G.qs[0].ag; G.qs[0] = q; return 1;');
      await due(); await ph('open'); await hold(); await sleep(600);
      await measure(D, 'tv-flag-open', lang, { kind: 'tv' }); await measure(P, 'phone-flag-open', lang, { fit: true });
      await sized(D, 1024, 768); await sleep(400); await measure(D, 'tv43-flag-open', lang, { kind: 'tv' }); await sized(D, 1280, 720); await sleep(300);
      await P.click('.buzz.on'); await ph('ans'); await hold(); await sleep(1500);
      await measure(D, 'tv-ans', lang, { kind: 'tv' }); await measure(P, 'phone-ans', lang, { fit: true });
      await P.click('[data-act=ans][data-v="0"]'); await ph('reveal'); await hold(); await sleep(500);
      await measure(D, 'tv-reveal', lang, { kind: 'tv' }); await measure(P, 'phone-reveal', lang, { fit: true });
      const sc = await D.js('return window.__host.state().players.map(function (p) { return p.n + " " + p.s; }).join(", ")');
      ok(/Salma 100/.test(sc), lang + ': the right answer from the WebKit phone counted (' + sc + ')');
      await D.js('window.__host.control("end"); return 1;'); await ph('end'); await sleep(1200);
      await measure(D, 'tv-final', lang, { kind: 'tv' }); await measure(P, 'phone-final', lang, {});
      await sized(D, 1024, 768); await sleep(400); await measure(D, 'tv43-final', lang, { kind: 'tv' }); await sized(D, 1280, 720);
      await B.context().close();
    }
    const errs = T.errors.filter(e => !/WebSocket connection to/.test(e));
    ok(errs.length === 0, 'no page errors on the Chrome phones ' + JSON.stringify(errs.slice(0, 3)));
  } catch (e) { ok(false, 'the run stopped: ' + String(e.message || e).split('\n')[0]); }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await done(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
