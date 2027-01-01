// The owner's three requests of 2027-01-01 on the real pages (a display and three phones over the local relays):
//  1. the settings: «بلا وقت» after the longest question time, «معلومات فقط» as a third kind of game; on the display and on the
//     leader's phone; kept after a reload of the display
//  2. a knowledge-only game without question time: the question stays, «لا أعرف» on every phone, the tally, a replacement when all
//     say it, the answer time after a buzz still runs, a wrong answer reopens without a clock, the skip button of the display
//  3. the display's own controls: «إيقاف مؤقت» and «إنهاء اللعبة» (asks first), the buttons of the pause layer, «غرفة الانتظار»
//  4. a game with a question time is as it was: a countdown, no «لا أعرف», no skip button in the strip
//  5. a children's game without time: the adults' buzzers still open after the head start
//  6. the new screens in the six languages: everything inside its screen, every word fits
// Run: node build.js && node test/notime.js [folder for screenshots]
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
const strip = s => String(s == null ? '' : s).replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
const FAST = 3;
const out = process.argv[2] || (__dirname + '/shots');
const LANGS = (process.argv[3] || 'ar,en,sv,de,fr,es').split(',');

const tap = (p, sel) => p.evaluate(sel => { const b = document.querySelector(sel); if (!b) throw new Error('no ' + sel); b.click(); }, sel);
const settle = () => new Promise(r => setTimeout(r, 160));      // the pages redraw in a timer right after a command: wait for it before reading the screen
const has = (p, sel) => p.evaluate(sel => !!document.querySelector(sel), sel);
const txt = (p, sel) => p.evaluate(sel => { const b = document.querySelector(sel); return b ? b.textContent : null; }, sel);
// a press on «لا أعرف»: the phone shows the button only once the open question has reached it, so wait for the button first
const say = async p => { await p.waitForSelector('.ctl.one .psb', { timeout: 10000 }); await tap(p, '.ctl.one .psb'); };
const buzz = p => p.evaluate(() => document.querySelector('.buzz').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
// the «لا أعرف» button of a phone: its words, whether it is pressed, its place
const psb = p => p.evaluate(() => {
  const b = document.querySelector('.ctl.one .psb'); if (!b) return null;
  const r = b.getBoundingClientRect(), s = b.querySelector('span'), n = b.querySelector('b');
  return { t: s.textContent.replace(/\s+/g, ' ').trim(), n: n.textContent.trim(), on: /\bon\b/.test(b.className), h: Math.round(r.height), fits: b.scrollWidth <= b.clientWidth + 1,
    in: r.left >= 0 && r.right <= window.innerWidth + 0.5 && r.top >= 0 && r.bottom <= window.innerHeight + 0.5 };
});
const phone = p => p.evaluate(() => {
  const b = document.querySelector('.buzz'), n = document.querySelector('.note'), bar = document.querySelector('.pbar'), r = b ? b.getBoundingClientRect() : null;
  return { cls: b ? b.className : '', label: b ? b.textContent : '', note: n ? n.textContent : '', size: r ? Math.round(r.width) : 0, bar: bar ? bar.className : '',
    buzzIn: !!r && r.top >= 0 && r.bottom <= window.innerHeight + 0.5 && r.left >= 0 && r.right <= window.innerWidth + 0.5,
    sy: document.documentElement.scrollHeight - window.innerHeight, sx: document.documentElement.scrollWidth - window.innerWidth, body: document.getElementById('bd').textContent,
    ctl: Array.prototype.map.call(document.querySelectorAll('#ft button'), x => { const q = x.getBoundingClientRect(); return { t: x.textContent.replace(/\s+/g, ' ').trim(), act: x.getAttribute('data-act'), h: Math.round(q.height), fits: x.scrollWidth <= x.clientWidth + 1, in: q.left >= 0 && q.right <= window.innerWidth + 0.5 && q.bottom <= window.innerHeight + 0.5 }; }) };
});
// the display: the strip at the bottom, the bar at the top, the pause layer
const strip0 = h => h.evaluate(() => {
  const st = document.getElementById('stage').getBoundingClientRect(), ban = document.getElementById('ban'), R = e => e.getBoundingClientRect();
  const inS = e => { const r = R(e); return r.width > 0 && r.left >= st.left - 0.5 && r.right <= st.right + 0.5 && r.top >= st.top - 0.5 && r.bottom <= st.bottom + 0.5; };
  const msg = ban.querySelector('.msg'), pn = ban.querySelector('.pn'), skb = ban.querySelector('.skb'), cnt = ban.querySelector('#cnt');
  const o = { cls: ban.className, msg: msg ? msg.textContent : '', tally: pn ? pn.querySelector('b').textContent : null, label: pn ? pn.querySelector('small').textContent : null, skip: skb ? skb.textContent : null, cnt: cnt ? cnt.textContent : null, ok: true };
  if (skb && pn) {
    const rg = document.createRange(); rg.selectNodeContents(msg);      // the words themselves: the strip's line pulses, and its empty box may pass under its neighbours
    const b = R(ban), a = rg.getBoundingClientRect(), p = R(pn), s = R(skb);
    const apart = (x, y) => x.right <= y.left + 0.5 || y.right <= x.left + 0.5;
    o.two = /\btwo\b/.test(msg.className);      // a message too long for one line beside the tally and the button is written on two
    o.ok = inS(skb) && inS(pn) && s.left >= b.left && s.right <= b.right && p.left >= b.left && p.right <= b.right && apart(a, p) && apart(a, s) && apart(p, s) && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5 &&
      msg.scrollWidth <= msg.clientWidth + 1 && skb.scrollWidth <= skb.clientWidth + 1;
    o.lines = Object.keys(Array.prototype.reduce.call(rg.getClientRects(), (m, r) => { m[Math.round(r.top / 4)] = 1; return m; }, {})).length;      // how many lines the words take
    if (o.lines > (o.two ? 2 : 1)) o.ok = false;
    o.skipH = Math.round(s.height);
  }
  o.tags = Array.prototype.map.call(document.querySelectorAll('.side .row'), x => ({ n: x.querySelector('.nm') ? x.querySelector('.nm').textContent : '', ps: !!x.querySelector('.tg.ps'), t: x.querySelector('.tg.ps') ? x.querySelector('.tg.ps').textContent : '' }));
  return o;
});
const top0 = h => h.evaluate(() => {
  const st = document.getElementById('stage').getBoundingClientRect(), R = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
  const parts = ['.top .logo', '.top .prog', '.top .ctlb', '.top .join'].map(R);
  if (parts.some(x => !x)) return { none: true };
  const inside = parts.every(b => b.width > 0 && b.left >= st.left - 0.5 && b.right <= st.right + 0.5 && b.top >= st.top - 0.5), sorted = parts.slice().sort((a, b) => a.left - b.left);
  let apart = true; for (let i = 1; i < sorted.length; i++) if (sorted[i].left < sorted[i - 1].right - 0.5) apart = false;
  const pr = R('.top .prog'), pills = Array.prototype.map.call(document.querySelectorAll('.top .pill'), p => p.getBoundingClientRect());
  const cb = Array.prototype.map.call(document.querySelectorAll('.top .cb'), b => { const r = b.getBoundingClientRect(), s = b.querySelector('span'); return { t: s.textContent, c: b.getAttribute('data-c'), h: Math.round(r.height), w: Math.round(r.width), fits: s.scrollWidth <= s.clientWidth + 1 }; });
  // the two drawn signs (two bars, a cross): the middle of what is drawn is the middle of the sign's own box, in both writing directions
  const signs = Array.prototype.map.call(document.querySelectorAll('.top .cb i'), i => { const w = parseFloat(getComputedStyle(i).width), mid = ps => { const c = getComputedStyle(i, ps); return parseFloat(c.left) + parseFloat(c.marginLeft) + parseFloat(c.width) / 2; }; return parseFloat(getComputedStyle(i, ':before').width) > 0 && Math.abs((mid(':before') + mid(':after')) / 2 - w / 2) < 1.5; });
  return { inside, apart, signs, pills: pills.every(p => p.left >= pr.left - 0.5 && p.right <= pr.right + 0.5), pillTxt: Array.prototype.map.call(document.querySelectorAll('.top .pill'), p => p.textContent).join(' | '), cb, qr: !!R('.top .qr svg') && R('.top .qr').left >= st.left - 0.5 && R('.top .qr').right <= st.right + 0.5 };
});
// the notice at the top of the display: where it sits, and whether its words are whole
const toast0 = h => h.evaluate(() => {
  const st = document.getElementById('stage').getBoundingClientRect(), t = document.getElementById('toast'), tb = t.querySelector('.tb'), R = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
  if (!tb || !/\bon\b/.test(t.className)) return { on: false, text: '' };
  const b = tb.getBoundingClientRect(), apart = x => !x || b.right <= x.left + 0.5 || x.right <= b.left + 0.5;
  return { on: true, text: tb.innerText, inside: b.width > 0 && b.left >= st.left - 0.5 && b.right <= st.right + 0.5 && b.top >= st.top - 0.5, buttons: apart(R('.top .ctlb')), code: apart(R('.top .join')), name: apart(R('.top .logo')), fits: tb.scrollWidth <= tb.clientWidth + 1,
    size: Math.round(parseFloat(getComputedStyle(tb).fontSize) / parseFloat(getComputedStyle(document.documentElement).fontSize) * 100) / 100, pills: getComputedStyle(document.querySelector('.top .prog')).visibility };
});
const pz0 = h => h.evaluate(() => {
  const st = document.getElementById('stage').getBoundingClientRect(), pz = document.getElementById('pz'), on = /\bon\b/.test(pz.className);
  const items = Array.prototype.map.call(pz.querySelectorAll('span.dsp, small, .btn'), e => { const r = e.getBoundingClientRect(); return { tag: e.tagName, t: e.textContent.replace(/\s+/g, ' ').trim(), c: e.getAttribute('data-c') || e.id || '', h: Math.round(r.height), in: r.width > 0 && r.left >= st.left - 0.5 && r.right <= st.right + 0.5 && r.top >= st.top - 0.5 && r.bottom <= st.bottom + 0.5, fits: e.scrollWidth <= e.clientWidth + 1 }; });
  const bt = Array.prototype.map.call(pz.querySelectorAll('.btn'), e => e.getBoundingClientRect());
  let apart = true; for (let i = 0; i < bt.length; i++) for (let j = i + 1; j < bt.length; j++) if (!(bt[i].right <= bt[j].left + 0.5 || bt[j].right <= bt[i].left + 0.5 || bt[i].bottom <= bt[j].top + 0.5 || bt[j].bottom <= bt[i].top + 0.5)) apart = false;
  return { on, ask: /\bask\b/.test(pz.className), items, apart, title: items.length ? items[0].t : '', btns: items.filter(x => x.tag === 'BUTTON') };
});

(async () => {
  let T = await setup({ fast: FAST, lens: 's:3.3.4.1,m:7.7.7.4,l:10.10.10.6', rules: 'x2N:0' });
  let host = await T.host({ width: 1280, height: 720 });
  const room = (await T.st(host)).room;
  const A = await T.player(room, 'ليلى', { width: 320, height: 568 });
  await host.waitForFunction(() => window.__host.state().players.length === 1);
  const B = await T.player(room, 'عمر', { width: 390, height: 844 }), C = await T.player(room, 'سارة', { width: 360, height: 640 });
  await host.waitForFunction(() => window.__host.state().players.length === 3);
  const st = () => T.st(host);
  const ctl = (c, a) => host.evaluate(([c, a]) => window.__host.control(c, a), [c, a]);
  const right = async () => { const s = await st(); return s.qs[s.qi].ok; };
  const answer = async (p, i) => { await p.waitForFunction(i => { const b = document.querySelector('.popt[data-v="' + i + '"]'); return b && !b.disabled; }, i, { timeout: 8000 }); await tap(p, '.popt[data-v="' + i + '"]'); };
  let s, a, b, c, g, d;

  log('1. the settings');
  ok((await host.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.cf.mx .sb'), x => x.textContent + (/\bon\b/.test(x.className) ? '*' : '')).join(' | '))) === 'ذكاء ومعلومات* | ذكاء فقط | معلومات فقط', 'the display offers three kinds of game, «ذكاء ومعلومات» chosen at first');
  // the display's stepper: up to the longest time, then «بلا وقت»
  const qtRow = () => host.evaluate(() => { const r = Array.prototype.filter.call(document.querySelectorAll('.cf'), x => x.querySelector('[data-c="qt"], [data-c="nt"]'))[0], bs = r.querySelectorAll('.sb'); return { v: r.querySelector('b').textContent, unit: r.querySelector('u') ? r.querySelector('u').textContent : '', minus: bs[0].getAttribute('data-c') + ':' + bs[0].getAttribute('data-v') + (bs[0].disabled ? ' off' : ''), plus: (bs[1].getAttribute('data-c') || '') + ':' + (bs[1].getAttribute('data-v') || '') + (bs[1].disabled ? ' off' : '') }; });
  g = await qtRow(); ok(g.v === '30' && g.plus === 'qt:35' && g.minus === 'qt:25', 'time per question starts at 30 seconds, in steps of 5');
  for (let i = 0; i < 4; i++) await host.click('.cf [data-c="qt"][data-v="' + (35 + 5 * i) + '"]');
  await settle(); g = await qtRow(); s = await st(); ok(g.v === '50' && g.plus === 'nt:1' && s.qt === 50 && s.nt === 0, 'at 50 seconds the plus button is still live: it leads to «بلا وقت»');
  await host.click('.cf [data-c="nt"][data-v="1"]');
  await settle(); g = await qtRow(); s = await st(); ok(g.v === 'بلا وقت' && g.unit === '' && g.plus === ': off' && g.minus === 'nt:0' && s.nt === 1 && s.qt === 50, 'one more press: «بلا وقت», no seconds unit, plus is off, minus leads back');
  ok(/السؤال بلا وقت: يبقى حتى يكبس أحد، وإن قال الجميع «لا أعرف» جاء بديله\./.test(strip(await txt(host, '.rules'))) && !/سؤال لا يكبس عليه أحد يُستبدل/.test(strip(await txt(host, '.rules'))), 'the rules on the display say it, in place of the sentence about a question nobody buzzes on');
  // the leader's phone shows it and can change it
  const card = p => p.evaluate(() => ({ rows: Array.prototype.map.call(document.querySelectorAll('.cfgp .cfr'), r => { const bs = r.querySelectorAll('button'); return { l: r.querySelector('span').textContent, v: r.querySelector('b').textContent, minus: (bs[0].getAttribute('data-v') || '') + (bs[0].disabled ? ' off' : ''), plus: (bs[1].getAttribute('data-v') || '') + (bs[1].disabled ? ' off' : '') }; }),
    mix: Array.prototype.map.call(document.querySelectorAll('.cfgp .mxs button'), x => { const r = x.getBoundingClientRect(); return { t: x.textContent, on: /\bon\b/.test(x.className), h: Math.round(r.height), fits: x.scrollWidth <= x.clientWidth + 1, in: r.left >= 0 && r.right <= window.innerWidth + 0.5 }; }), sx: document.documentElement.scrollWidth - window.innerWidth }));
  await A.waitForFunction(() => /بلا وقت/.test(document.querySelector('.cfgp') ? document.querySelector('.cfgp').textContent : ''), null, { timeout: 8000 });
  g = await card(A);
  ok(g.rows[0].v === 'بلا وقت' && g.rows[0].minus === 'nt:0' && g.rows[0].plus === ' off', 'the leader\'s phone (320 px): «وقت السؤال: بلا وقت», minus leads back, plus is off');
  ok(g.mix.length === 3 && g.mix.map(x => x.t).join('|') === 'ذكاء ومعلومات|ذكاء فقط|معلومات فقط' && g.mix.every(x => x.fits && x.in && x.h >= 40) && g.sx <= 0, 'and three kinds of game, each button inside the 320 px screen with its words whole (' + g.mix.map(x => x.h).join('/') + ' px high)');
  ok(!(await has(B, '.cfgp')) && !(await has(C, '.cfgp')), 'the other phones have no settings');
  await tap(A, '.cfgp [data-v="nt:0"]'); await host.waitForFunction(() => window.__host.state().nt === 0);
  await settle(); g = await qtRow(); ok(g.v === '50', 'minus on the phone: the display is back at 50 seconds');
  await A.waitForFunction(() => !/بلا وقت/.test(document.querySelector('.cfgp').textContent)); g = await card(A);
  ok(g.rows[0].plus === 'nt:1', 'the phone\'s plus at 50 seconds leads to «بلا وقت» too');
  await tap(A, '.cfgp [data-v="nt:1"]'); await host.waitForFunction(() => window.__host.state().nt === 1);
  await tap(A, '.cfgp [data-v="mix:kn"]'); await host.waitForFunction(() => window.__host.state().mix === 'kn');
  await A.waitForFunction(() => { const x = document.querySelector('.cfgp [data-v="mix:kn"]'); return x && /\bon\b/.test(x.className); });
  g = await card(A); ok(g.mix.filter(x => x.on).map(x => x.t).join() === 'معلومات فقط', 'the phone chooses «معلومات فقط», and only that button is lit');
  await settle(); ok((await host.evaluate(() => Array.prototype.filter.call(document.querySelectorAll('.cf.mx .sb'), x => /\bon\b/.test(x.className)).map(x => x.textContent).join())) === 'معلومات فقط', 'the display lights the same button');
  ok(/كل الأسئلة معلومات تُجاب بسرعة، بلا حساب ولا ألغاز\./.test(strip(await txt(host, '.rules'))), 'the rules on the display: «كل الأسئلة معلومات تُجاب بسرعة، بلا حساب ولا ألغاز.»');
  await host.screenshot({ path: out + '/nt-lobby-tv.png' }); await A.screenshot({ path: out + '/nt-lobby-leader-320.png', fullPage: true });
  // the choice survives a reload of the display
  await host.reload(); await host.waitForFunction(() => window.__host && window.__host.state().room, null, { timeout: 15000 });
  s = await st(); ok(s.nt === 1 && s.mix === 'kn' && s.qt === 50 && s.room === room, 'after a reload of the display: still «بلا وقت» and «معلومات فقط», the same room');
  await host.waitForFunction(() => window.__host.state().players.filter(p => Date.now() - p.seen < 6000).length === 3, null, { timeout: 15000 });

  log('2. a knowledge-only game without question time');
  await ctl('at', 3); await ctl('len', 's');
  await tap(A, '[data-act="start"]').catch(async () => { await ctl('start'); });
  await T.waitPh(host, ['level', 'show', 'open']); const card1 = strip(await txt(host, '.lvl')); s = await st();
  const byId = await host.evaluate(() => { const o = {}; window.__host.dev.QB.items().forEach(it => { o[it.id] = [it.g, it.k, it.lv]; }); return o; });
  ok(s.qs.length === 10 && s.qs.every(q => !q.pk && byId[q.id] && ['math', 'logic', 'word'].indexOf(byId[q.id][0]) < 0 && byId[q.id][1] !== 'dyn' && byId[q.id][1] !== 'dy2'), 'ten questions, every one a knowledge question from the bank: no pattern, no sum, no puzzle (' + s.qs.map(q => byId[q.id] ? byId[q.id][0] : 'pattern').join(' ') + ')');
  ok(s.qs.filter(q => q.gold).length === 1 && byId[s.qs.filter(q => q.gold)[0].id][2] === 2, 'one golden question, from the hard knowledge questions');
  ok(/السؤال بلا وقت: يبقى حتى يكبس أحد\. وقت الجواب بعد الكبس 3 ثوانٍ\./.test(card1), 'the first stage card says it: ' + card1.slice(-70));
  await T.waitPh(host, 'open', 30000); await T.sleep(400);
  s = await st(); ok(s.dur === 0 && s.until === 0, 'the question is open with no end time');
  await settle(); d = await strip0(host);
  ok(/\bfree\b/.test(d.cls) && d.cnt === null && d.tally === '0/3' && strip(d.label) === 'لا أعرف' && strip(d.skip) === 'تخطي السؤال' && d.ok && !d.two, 'the display\'s strip: no countdown; «لا أعرف 0/3» (the button\'s own name and how many pressed it) and a «تخطي السؤال» button, each in its own place ' + JSON.stringify(d));
  ok(strip(d.msg) === 'اكبس الزر إذا عرفت الجواب!', 'and its usual words: ' + strip(d.msg));
  { const tf = () => host.evaluate(() => getComputedStyle(document.getElementById('fill')).transform), t1 = await tf(); await T.sleep(700); const t2 = await tf();
    ok(t1 === t2 && /^matrix\(0, /.test(t1), 'the time bar of the strip is empty and does not move (' + t1 + ')'); }
  for (const [p, tag, vp] of [[A, 'leader 320x568', 568], [B, '390x844', 844], [C, '360x640', 640]]) {
    a = await psb(p); g = await phone(p);
    ok(a && a.t === 'لا أعرف' && a.n === '0/3' && !a.on && a.in && a.fits && a.h >= 38, tag + ': a «لا أعرف 0/3» button, inside the screen (' + (a ? a.h : 0) + ' px high)');
    ok(/\bon\b/.test(g.cls) && strip(g.label) === 'اكبس!' && g.size >= 96 && g.buzzIn && g.sy <= 0 && g.sx <= 0, tag + ': the buzzer is live, ' + g.size + ' px, whole on the screen, nothing scrolls');
    ok(/\boff\b/.test(g.bar), tag + ': no time bar is running on the phone');
  }
  g = await phone(A); ok(g.ctl.map(x => x.act).join() === 'psx,skip,pause' && g.ctl.every(x => x.in && x.fits), 'the leader keeps «تخطي» and «إيقاف مؤقت» under it: ' + g.ctl.map(x => x.t).join(' | '));
  // turned phones (a short, wide window): the leader's three buttons share one row, another player's button stands alone
  for (const [p, tag, acts] of [[A, 'leader', 'psx,skip,pause'], [B, 'player', 'psx']]) for (const vp of [{ width: 667, height: 331 }, { width: 568, height: 320 }]) {
    const was = p.viewportSize(); await p.setViewportSize(vp); await T.sleep(500);
    a = await psb(p); g = await phone(p);
    ok(a && a.in && a.fits && a.h >= 30 && a.n === '0/3' && g.ctl.map(x => x.act).join() === acts && g.ctl.every(x => x.in && x.fits), tag + ' turned (' + vp.width + 'x' + vp.height + '): «لا أعرف 0/3» inside the window' + (acts.length > 3 ? ', beside the leader\'s two buttons' : '') + ' (' + (a ? a.h : 0) + ' px high)');
    ok(g.size >= 96 && g.buzzIn && g.sy <= 0 && g.sx <= 0, tag + ' turned (' + vp.width + 'x' + vp.height + '): the buzzer ' + g.size + ' px, whole in the window, nothing scrolls');
    if (vp.width === 667) await p.screenshot({ path: out + '/nt-open-turned-' + tag + '.png' });
    await p.setViewportSize(was); await T.sleep(400);
  }
  g = await phone(B); ok(g.ctl.map(x => x.act).join() === 'psx', 'another player has «لا أعرف» alone');
  await host.screenshot({ path: out + '/nt-open-tv.png' }); await A.screenshot({ path: out + '/nt-open-leader-320.png' }); await B.screenshot({ path: out + '/nt-open-390.png' });
  // longer than any question time: nothing happens
  const k0 = (await st()).qi, u0 = (await st()).u;
  await T.sleep(Math.round(56000 / FAST));
  s = await st(); ok(s.ph === 'open' && s.qi === k0 && s.u === u0 && !s.paused && s.ev.length === 0, 'after what would be 56 seconds the same question is still open, untouched');
  // one player says «لا أعرف», and takes it back
  await say(B);
  await host.waitForFunction(() => window.__host.state().players.filter(p => p.ps).length === 1, null, { timeout: 5000 });
  await B.waitForFunction(() => /1\/3/.test(document.querySelector('.ctl.one .psb').textContent), null, { timeout: 5000 });
  a = await psb(B); g = await phone(B);
  ok(a.on && a.t === 'لا أعرف ✓' && a.n === '1/3' && a.fits && a.in, 'his button is lit: «لا أعرف ✓ 1/3»');
  ok(/\bon\b/.test(g.cls) && strip(g.note) === 'قلت «لا أعرف». إن عرفت فاكبس!', 'his buzzer stays live, and the line above it says so: ' + strip(g.note));
  await A.waitForFunction(() => /1\/3/.test(document.querySelector('.ctl.one .psb').textContent), null, { timeout: 5000 });
  a = await psb(A); ok(!a.on && a.n === '1/3', 'the others see the tally 1/3, their own button not lit');
  await settle(); d = await strip0(host); ok(d.tally === '1/3' && d.tags.filter(x => x.ps).map(x => strip(x.n)).join() === 'عمر' && strip(d.tags.filter(x => x.ps)[0].t) === 'لا يعرف', 'the display: 1/3, and «لا يعرف» beside عمر in the ranking');
  await host.screenshot({ path: out + '/nt-one-pass-tv.png' }); await B.screenshot({ path: out + '/nt-passed-390.png' });
  await say(B); await host.waitForFunction(() => window.__host.state().players.filter(p => p.ps).length === 0, null, { timeout: 5000 });
  await B.waitForFunction(() => /0\/3/.test(document.querySelector('.ctl.one .psb').textContent)); a = await psb(B); await settle(); d = await strip0(host);
  ok(!a.on && a.t === 'لا أعرف' && d.tally === '0/3' && d.tags.every(x => !x.ps), 'a second press takes it back everywhere');
  // two of three: still open. All three: the answer, and a replacement with the same number
  await say(B); await say(C);
  await host.waitForFunction(() => window.__host.state().players.filter(p => p.ps).length === 2, null, { timeout: 5000 });
  await T.sleep(1500); s = await st(); ok(s.ph === 'open' && s.u === u0, 'two of three said it: the question stays');
  await say(A);
  await T.waitPh(host, 'reveal', 8000); await settle(); s = await st(); await settle(); d = await strip0(host);
  ok(s.end === 'pass' && s.qi === k0 && s.nx && s.idle === 0, 'the third says it: the question ends, a replacement is ready, and the room is not counted as idle');
  ok(new RegExp('^لم يعرفه أحد! الجواب: ').test(strip(d.msg)) && strip(d.msg).indexOf(strip(String(s.qs[s.qi].o[s.qs[s.qi].ok]))) > 0 && d.skip === null, 'the display: «لم يعرفه أحد! الجواب: …» with the right answer, and the skip button is gone (' + strip(d.msg) + ')');
  await B.waitForFunction(() => /لا يُحتسب/.test(document.getElementById('bd').textContent), null, { timeout: 5000 });
  g = await phone(B); ok(/لم يكبس أحد، فالسؤال لا يُحتسب: يأتي بديله بالرقم نفسه\./.test(strip(g.body)) && g.ctl.length === 0, 'a phone: the answer, «…لا يُحتسب: يأتي بديله بالرقم نفسه», and no «لا أعرف» button during the reveal');
  ok(strip(await txt(host, '#toast') || '').indexOf('السؤال لا يُحتسب: يأتي بديله بالرقم نفسه') >= 0, 'the display\'s notice says the same');
  g = await toast0(host);
  ok(g.on && g.inside && g.buttons && g.code && g.name && g.fits && g.pills === 'hidden', 'the notice sits where the stage strip is (hidden meanwhile), between the game\'s name and the two buttons: it covers neither the buttons nor the code');
  await host.screenshot({ path: out + '/nt-all-passed-tv.png' });
  await host.waitForFunction(u => window.__host.state().ph === 'open' && window.__host.state().u !== u, u0, { timeout: 30000 });
  s = await st(); ok(s.qi === k0 && s.rp === 1 && s.dur === 0 && s.players.every(p => !p.ps), 'a replacement with the same number is open, again without a clock, and nobody\'s «لا أعرف» carried over');
  ok(!s.qs[s.qi].pk && byId[s.qs[s.qi].id] && ['math', 'logic', 'word'].indexOf(byId[s.qs[s.qi].id][0]) < 0 && s.qs[s.qi].mx === 'kn', 'the replacement is a knowledge question too (' + byId[s.qs[s.qi].id].slice(0, 2).join('/') + ')');
  await A.waitForFunction(() => { const x = document.querySelector('.ctl.one .psb'); return x && /0\/3/.test(x.textContent) && !/\bon\b/.test(x.className); }, null, { timeout: 5000 });
  ok(true, 'the phones show «لا أعرف 0/3» afresh');
  // a buzz: the answer time runs (3 seconds); letting it pass is a wrong answer, and the question reopens without a clock
  const u1 = s.u;
  await buzz(C); await T.waitPh(host, 'ans', 8000); s = await st();
  ok(s.dur >= Math.round(3000 / FAST) && s.dur <= Math.round(3000 / FAST) + 700 && s.who === s.players.filter(p => p.n === 'سارة')[0].id, 'سارة buzzes: the answer time of 3 seconds runs (' + s.dur + ' ms at this test speed)');
  await settle(); d = await strip0(host); ok(d.cnt !== null && d.skip === null && d.tally === null && !/\bfree\b/.test(d.cls), 'the display\'s strip counts her seconds down (no tally, no skip button meanwhile)');
  g = await phone(C); ok(!/\boff\b/.test(g.bar), 'her phone runs its answer bar');
  ok((await psb(A)) === null && (await psb(C)) === null, 'no «لا أعرف» button while someone is answering');
  await T.waitPh(host, 'open', 8000); s = await st();
  ok(s.u === u1 && s.att === 1 && s.dur === 0 && s.ev.length === 1 && s.ev[0].i < 0 && s.players.filter(p => p.n === 'سارة')[0].s === -100, 'her time runs out: −100, and the question is open again for the others, with no clock');
  await settle(); d = await strip0(host); ok(/^انتهى وقت سارة! السؤال مفتوح للبقية$/.test(strip(d.msg)) && d.tally === '0/2' && strip(d.skip) === 'تخطي السؤال' && d.ok, 'the display: «انتهى وقت سارة! السؤال مفتوح للبقية», the tally is now out of two');
  await C.waitForFunction(() => /استنفدت فرصتك/.test(document.getElementById('bd').textContent), null, { timeout: 5000 });
  ok((await psb(C)) === null, 'she has no «لا أعرف» button any more (her chance at this question is used)');
  await A.waitForFunction(() => /0\/2/.test(document.querySelector('.ctl.one .psb').textContent), null, { timeout: 5000 });
  await host.screenshot({ path: out + '/nt-reopened-tv.png' }); await C.screenshot({ path: out + '/nt-wrong-360.png' });
  // the two others say «لا أعرف»: the question ends and counts (someone answered it)
  await say(A); await say(B);
  await T.waitPh(host, 'reveal', 8000); await settle(); s = await st(); await settle(); d = await strip0(host);
  ok(s.end === 'bad' && !s.nx && /^ما حدا عرفها! الجواب: /.test(strip(d.msg)), 'the two others say it: the question ends as one nobody got right, and it counts (no replacement): ' + strip(d.msg));
  await host.waitForFunction(k => window.__host.state().ph === 'open' && window.__host.state().qi === k + 1, k0, { timeout: 40000 });
  // a right answer
  s = await st(); const before = s.players.filter(p => p.n === 'عمر')[0].s;
  await buzz(B); await T.waitPh(host, 'ans', 8000); await answer(B, await right());
  await T.waitPh(host, 'reveal', 8000); s = await st();
  ok(s.end === 'ok' && s.players.filter(p => p.n === 'عمر')[0].s === before + 100, 'عمر buzzes and answers right: +100');
  await host.waitForFunction(k => window.__host.state().ph === 'open' && window.__host.state().qi === k + 2, k0, { timeout: 40000 });
  // a wrong answer, then a right one from another player
  await buzz(A); await T.waitPh(host, 'ans', 8000); await answer(A, ((await right()) + 1) % 4);
  await host.waitForFunction(() => window.__host.state().ph === 'open' && window.__host.state().att === 1, null, { timeout: 8000 });
  s = await st(); ok(s.dur === 0, 'a wrong answer: the question is open again without a clock');
  // someone who said «لا أعرف» may still buzz: the buzz wins and wipes his «لا أعرف»
  await say(B); await host.waitForFunction(() => window.__host.state().players.filter(p => p.ps).length === 1, null, { timeout: 5000 });
  await buzz(B); await T.waitPh(host, 'ans', 8000); s = await st();
  ok(s.who === s.players.filter(p => p.n === 'عمر')[0].id && s.players.every(p => !p.ps), 'عمر said «لا أعرف» and then buzzed: the buzz is taken, and his «لا أعرف» is wiped');
  await answer(B, await right()); await T.waitPh(host, 'reveal', 8000);
  await host.waitForFunction(k => window.__host.state().ph === 'open' && window.__host.state().qi === k + 3, k0, { timeout: 40000 });
  // the display's skip button: at once, and the question counts as skipped
  await T.sleep(300); await host.click('.ban .skb');
  await T.waitPh(host, 'reveal', 5000); await settle(); s = await st(); await settle(); d = await strip0(host);
  ok(s.end === 'skip' && !s.nx && /^تم تخطي السؤال\. الجواب: /.test(strip(d.msg)), 'the display\'s «تخطي السؤال»: the answer at once, and no replacement: ' + strip(d.msg));
  await host.waitForFunction(k => window.__host.state().ph === 'open' && window.__host.state().qi === k + 4, k0, { timeout: 40000 });
  // the leader's «تخطي» on the phone does the same
  await tap(A, '#ft [data-act="skip"]'); await T.waitPh(host, 'reveal', 5000); s = await st();
  ok(s.end === 'skip', 'the leader\'s «تخطي» on the phone skips at once too');
  await host.waitForFunction(k => window.__host.state().ph === 'open' && window.__host.state().qi === k + 5, k0, { timeout: 40000 });
  // a phone that left does not hold the others up
  await C.context().setOffline(true);
  await host.waitForFunction(() => { const G = window.__host.state(), p = G.players.filter(x => x.n === 'سارة')[0]; return !window.__host.engine.isOn(p, Date.now()); }, null, { timeout: 30000 });
  await host.waitForFunction(() => document.querySelector('.ban .pn b') && document.querySelector('.ban .pn b').textContent === '0/2', null, { timeout: 8000 }).catch(() => {});
  await settle(); d = await strip0(host); ok(d.tally === '0/2', 'سارة\'s phone is gone: the tally is out of two');
  await say(A); await say(B);
  await T.waitPh(host, 'reveal', 8000); s = await st(); ok(s.end === 'pass' && !!s.nx, 'the two who are there say «لا أعرف»: the question is replaced without waiting for her');
  await C.context().setOffline(false);
  await host.waitForFunction(k => window.__host.state().ph === 'open' && window.__host.state().rp === 1 && window.__host.state().qi === k + 5, k0, { timeout: 40000 });
  await host.waitForFunction(() => { const G = window.__host.state(), p = G.players.filter(x => x.n === 'سارة')[0]; return window.__host.engine.isOn(p, Date.now()); }, null, { timeout: 30000 });
  await C.waitForFunction(() => !!document.querySelector('.ctl.one .psb'), null, { timeout: 15000 });
  ok(true, 'back on the network, her phone shows the open question and its «لا أعرف» button');

  log('3. the display\'s own controls');
  g = await top0(host);
  ok(g.inside && g.apart && g.pills && g.qr, 'the top bar: the name, the three stages, the two buttons and the code, side by side inside the screen');
  ok(g.cb.map(x => strip(x.t)).join(' | ') === 'إيقاف مؤقت | إنهاء اللعبة' && g.cb.every(x => x.fits), 'two buttons: ' + g.cb.map(x => strip(x.t)).join(' | '));
  ok(g.signs.length === 2 && g.signs.every(Boolean), 'each with its drawn sign (two bars, a cross) in the middle of its own box');
  ok(/^تركيز \d+\/3 \| تحدّي \d+\/3 \| نار \d+\/4$/.test(strip(g.pillTxt)) || /تركيز/.test(g.pillTxt), 'the stages: ' + strip(g.pillTxt));
  // pause from the display
  const uP = (await st()).u;
  await host.click('.top .cb[data-c="pause"]'); await host.waitForFunction(() => window.__host.state().paused === 1);
  await settle(); d = await pz0(host);
  ok(d.on && !d.ask && strip(d.title) === 'إيقاف مؤقت' && d.btns.map(x => x.t).join(' | ') === 'متابعة اللعبة | إنهاء اللعبة' && d.items.every(x => x.in && x.fits) && d.apart, 'the pause layer: «إيقاف مؤقت», a line, and two buttons: ' + d.btns.map(x => x.t).join(' | '));
  ok(/المتابعة من هنا أو من هاتف قائد اللعبة\./.test(d.items.filter(x => x.tag === 'SMALL')[0].t), 'its line: ' + d.items.filter(x => x.tag === 'SMALL')[0].t);
  await A.waitForFunction(() => !!document.querySelector('#ft [data-act="resume"]'), null, { timeout: 5000 });
  g = await phone(A); ok(g.ctl.map(x => x.act).join() === 'resume,end', 'the leader\'s phone shows «متابعة اللعبة» and «إنهاء اللعبة» as before');
  ok((await psb(B)) === null, 'no «لا أعرف» button while the game is paused');
  await host.screenshot({ path: out + '/nt-paused-tv.png' });
  // a «لا أعرف» message sent during the pause by a modified phone changes nothing
  ok((await host.evaluate(() => { const h = window.__host, G = h.state(); return h.engine.pass(Date.now(), G.players[1].id, G.qi, G.u, 1); })) === 'paused' && (await st()).players.every(p => !p.ps), 'a «لا أعرف» message during the pause is refused');
  await host.click('#resume'); await host.waitForFunction(() => window.__host.state().paused === 0);
  s = await st(); await settle(); d = await pz0(host); ok(s.ph === 'open' && s.u === uP && !d.on, '«متابعة اللعبة» on the display: the same question goes on');
  // the end question: asked first
  await host.click('.top .cb[data-c="askend"]'); await host.waitForFunction(() => window.__host.state().paused === 1);
  await settle(); d = await pz0(host); s = await st();
  ok(d.on && d.ask && strip(d.title) === 'إنهاء اللعبة؟' && d.btns.map(x => x.t).join(' | ') === 'نعم، إنهاء اللعبة | لا، متابعة اللعبة' && d.items.every(x => x.in && x.fits) && d.apart && s.ph === 'open', '«إنهاء اللعبة» on the display: the game pauses and asks «إنهاء اللعبة؟»: ' + d.btns.map(x => x.t).join(' | '));
  ok(/تظهر النتيجة كما هي الآن، ولا عودة إلى هذه المباراة\./.test(d.items.filter(x => x.tag === 'SMALL')[0].t), 'and says what it means');
  await host.screenshot({ path: out + '/nt-askend-tv.png' });
  await host.click('.pz [data-c="noend"]'); await host.waitForFunction(() => window.__host.state().paused === 0);
  s = await st(); await settle(); d = await pz0(host); ok(s.ph === 'open' && s.u === uP && !d.on, '«لا، متابعة اللعبة»: the game goes on where it was');
  // asked from a pause: «لا» returns to the pause
  await host.click('.top .cb[data-c="pause"]'); await host.waitForFunction(() => window.__host.state().paused === 1);
  await host.click('.pz [data-c="askend"]'); await host.waitForFunction(() => /\bask\b/.test(document.getElementById('pz').className));
  await host.click('.pz [data-c="noend"]'); await T.sleep(300);
  s = await st(); await settle(); d = await pz0(host); ok(s.paused === 1 && d.on && !d.ask && strip(d.title) === 'إيقاف مؤقت', 'asked from a pause, «لا» returns to the pause, not to the game');
  // the leader continues from the phone while the display asks: the question goes away
  await host.click('.pz [data-c="askend"]'); await host.waitForFunction(() => /\bask\b/.test(document.getElementById('pz').className));
  await tap(A, '#ft [data-act="resume"]'); await host.waitForFunction(() => window.__host.state().paused === 0, null, { timeout: 5000 });
  await T.sleep(200); await settle(); d = await pz0(host); ok(!d.on, 'the leader presses «متابعة اللعبة» on the phone while the display asks: the question goes away and the game goes on');
  await host.click('.top .cb[data-c="pause"]'); await host.waitForFunction(() => window.__host.state().paused === 1);
  await settle(); d = await pz0(host); ok(d.on && !d.ask, 'and the next pause is a plain pause again');
  await host.click('#resume'); await host.waitForFunction(() => window.__host.state().paused === 0);
  // the keyboard shortcut still works beside the buttons
  await host.keyboard.press('p'); await host.waitForFunction(() => window.__host.state().paused === 1); await host.keyboard.press('p'); await host.waitForFunction(() => window.__host.state().paused === 0);
  ok(true, 'the key P still pauses and continues');
  // «لا أعرف» messages from a modified phone, sent raw on the room's channel
  { const topic = 'mq2/' + room + '/c', fk = 'forgedkey0xxxxxxxxx'; s = await st(); const q0 = s.qi, uu = s.u;
    ok(s.ph === 'open' && s.dur === 0 && s.players.every(x => !x.ps), 'a question without time is open and nobody has said «لا أعرف»');
    await T.raw(topic, { t: 'n', key: fk, m: 'f0', k: q0, u: uu, on: 1 }); await T.sleep(300); s = await st();
    ok(s.players.length === 3 && s.players.every(x => !x.ps) && s.ph === 'open', 'from a phone that never joined: ignored, and no player is created');
    await T.raw(topic, { t: 'j', key: fk, m: 'f1', n: 'دخيل' }); await host.waitForFunction(() => window.__host.state().players.length === 4, null, { timeout: 5000 });
    await T.raw(topic, { t: 'n', key: fk, m: 'f2', k: q0 + 1, u: uu, on: 1 }); await T.raw(topic, { t: 'n', key: fk, m: 'f3', k: q0, u: uu + 7, on: 1 }); await T.raw(topic, { t: 'n', key: fk, m: 'f4', k: String(q0), u: uu, on: 1 }); await T.raw(topic, { t: 'n', key: fk, m: 'f5', on: 1 });
    await T.sleep(300); s = await st();
    ok(s.players.every(x => !x.ps) && s.ph === 'open', 'for another question, for a replaced one, with the number written as text, or with no number: ignored');
    for (let i = 0; i < 120; i++) await T.raw(topic, { t: 'n', key: fk, m: 'g' + i, k: q0, u: uu, on: 1 });
    await T.sleep(400); s = await st();
    ok(s.ph === 'open' && s.u === uu && s.players.filter(x => x.ps).map(x => x.n).join() === 'دخيل', 'a hundred and twenty «لا أعرف» messages from one phone: its own mark and nothing more; the question stays open for the three others');
    await settle(); d = await strip0(host); ok(d.tally === '1/4' && d.ok, 'the display shows 1/4');
    await T.raw(topic, { t: 'x', key: fk, m: 'x1' });
    await host.waitForFunction(() => document.querySelector('.ban .pn b') && document.querySelector('.ban .pn b').textContent === '0/3', null, { timeout: 15000 }).catch(() => {});
    await settle(); d = await strip0(host); ok(d.tally === '0/3', 'that phone leaves: its «لا أعرف» no longer counts, the tally is 0/3 again'); }
  // yes: the final screen, and from it the waiting room
  await host.click('.top .cb[data-c="askend"]'); await host.waitForFunction(() => /\bask\b/.test(document.getElementById('pz').className));
  await host.click('.pz [data-c="end"]'); await T.waitPh(host, 'end', 5000); await T.sleep(500);
  await settle(); d = await pz0(host); ok(!d.on, '«نعم، إنهاء اللعبة»: the final screen');
  g = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(); return Array.prototype.map.call(document.querySelectorAll('.startrow .btn, .lbrow .btn'), x => { const r = x.getBoundingClientRect(); return { t: x.textContent, in: r.width > 0 && r.left >= st.left && r.right <= st.right && r.bottom <= st.bottom, fits: x.scrollWidth <= x.clientWidth + 1, top: r.top }; }); });
  ok(g.length === 2 && strip(g[0].t) === 'لعبة جديدة' && strip(g[1].t) === 'غرفة الانتظار' && g.every(x => x.in && x.fits) && g[1].top > g[0].top, 'the final screen: «لعبة جديدة», and under it «غرفة الانتظار»');
  await host.screenshot({ path: out + '/nt-final-tv.png' });
  await host.click('.lbrow [data-c="lobby"]'); await T.waitPh(host, 'lobby', 5000);
  s = await st(); ok(s.nt === 1 && s.mix === 'kn', '«غرفة الانتظار» on the display leads to the waiting room, the settings as they were');
  ok(!(await has(host, '.top .cb')), 'no game buttons in the waiting room');

  log('4. a game with a question time is as it was');
  await host.click('.cf [data-c="nt"][data-v="0"]'); await host.click('.cf.mx [data-v="mix"]'); await ctl('qt', 15);
  s = await st(); ok(s.nt === 0 && s.mix === 'mix' && s.qt === 15, 'back to 15 seconds and «ذكاء ومعلومات»');
  ok(/سؤال لا يكبس عليه أحد يُستبدل ولا يُحتسب\./.test(strip(await txt(host, '.rules'))) && !/بلا وقت/.test(strip(await txt(host, '.rules'))), 'the rules have their old sentence again');
  await ctl('start'); await T.waitPh(host, ['level', 'show', 'open']); await T.noMem(host);
  await T.waitPh(host, 'open', 30000); await T.sleep(300);
  s = await st(); await settle(); d = await strip0(host);
  ok(s.dur > 0 && !/\bfree\b/.test(d.cls) && d.cnt !== null && d.skip === null && d.tally === null, 'a question with a time: the countdown in the strip, no tally, no skip button');
  ok((await psb(A)) === null && (await psb(B)) === null, 'no «لا أعرف» button on the phones');
  g = await phone(A); ok(g.ctl.map(x => x.act).join() === 'skip,pause', 'the leader\'s two buttons as before');
  g = await top0(host); ok(g.inside && g.apart && g.cb.length === 2, 'the two buttons of the display are there in every game');
  ok((await host.evaluate(() => { const h = window.__host, G = h.state(); return h.engine.pass(Date.now(), G.players[1].id, G.qi, G.u, 1); })) === 'late' && (await st()).players.every(p => !p.ps), 'a «لا أعرف» message from a modified phone is refused in a game with a time');
  const uT = s.u;
  await host.waitForFunction(u => window.__host.state().ph === 'reveal' && window.__host.state().u === u, uT, { timeout: 30000 });
  s = await st(); ok(s.end === 'time' && !!s.nx, 'its time runs out: replaced as before');
  await ctl('end'); await T.waitPh(host, 'end');

  log('5. a children\'s game without time: the head start');
  await ctl('lobby'); await ctl('md', 'mom'); await ctl('a0', 8); await ctl('a1', 10); await ctl('nt', 1); await ctl('mix', 'kn');
  s = await st(); ok(s.md === 'mom' && s.nt === 1 && s.mix === 'kn', 'a child with his mother, 8 to 10, knowledge only, no question time');
  await B.waitForSelector('.kds', { timeout: 8000 }); await tap(B, '.kds [data-v="1"]');
  await host.waitForFunction(() => window.__host.state().players.filter(p => p.kid).length === 1, null, { timeout: 8000 });
  const HS = await host.evaluate(() => window.__host.engine.headSec() * 1000) / FAST;
  await ctl('start'); await T.waitPh(host, ['level', 'show', 'open']);
  s = await st(); ok(s.qs.every(q => !q.pk && q.mx === 'kn' && q.ag >= 8 && q.ag <= 10), 'every question is a knowledge question aimed at 8 to 10');
  await T.waitPh(host, 'open', 30000); const tOpen = Date.now(); await T.sleep(150);
  a = await phone(A); b = await phone(B);
  ok(/\boff\b/.test(a.cls) && strip(a.label) === 'انتظر' && /الصغار أولاً/.test(a.note), 'the adult\'s phone when the question opens: «انتظر», «الصغار أولاً…»');
  ok(/\bon\b/.test(b.cls) && /أنت أولاً/.test(b.note), 'the child\'s buzzer is live');
  await settle(); d = await strip0(host); ok(/^الصغار أولاً! زر الكبار يُفتح بعد /.test(strip(d.msg)) && d.tally === '0/3' && d.ok, 'the display counts the head start down, with the tally and the skip button beside it: ' + strip(d.msg));
  await A.waitForFunction(() => /\bon\b/.test(document.querySelector('.buzz').className), null, { timeout: 12000 });
  const opened = Date.now() - tOpen;
  ok(HS > 0 && opened >= HS - 400 && opened <= HS + 1000, 'the adult\'s buzzer opens when the head start is over: after ' + opened + ' ms (head start ' + Math.round(HS) + ' ms at this test speed)');
  await host.waitForFunction(() => !/الصغار/.test(document.querySelector('#ban .msg').textContent), null, { timeout: 4000 });
  await settle(); d = await strip0(host); ok(strip(d.msg) === 'اكبس الزر إذا عرفت الجواب!', 'the display\'s strip after the head start: «اكبس الزر إذا عرفت الجواب!»');
  // a pause in the middle does not eat the head start of the next question: checked on the engine (unit test 18); here the buzz itself
  await buzz(A); await T.waitPh(host, 'ans', 8000); s = await st(); ok(s.who === s.players.filter(p => p.n === 'ليلى')[0].id, 'now the adult\'s buzz is taken');
  await ctl('end'); await T.waitPh(host, 'end'); await ctl('lobby'); await ctl('md', 'grp');
  ok(T.errors.length === 0, 'no page errors in the Arabic run: ' + JSON.stringify(T.errors));
  await T.stop();

  log('6. the new screens in ' + LANGS.length + ' languages');
  for (const lang of LANGS) {
    T = await setup({ fast: 4, lang: lang === 'ar' ? '' : lang, rules: 'x2N:0,penN:1' });      // the real game lengths: the header's counters are as wide as in a real game; penN:1: one wrong first buzz brings the ban and its notice
    for (const vp of [{ width: 1024, height: 768 }, { width: 1280, height: 720 }]) {
      const tag = lang + ' ' + vp.width + 'x' + vp.height;
      host = await T.host(vp);
      const rm = (await T.st(host)).room, nm = lang === 'ar' ? ['ليلى', 'عبدالرحمن الطويل', 'سارة'] : ['Layla', 'Maximilian Weber', 'Sara'];      // the second name has the 16 letters a name may have
      const P = await T.player(rm, nm[0], { width: 320, height: 568 });
      await host.waitForFunction(() => window.__host.state().players.length === 1);
      const Q = await T.player(rm, nm[1], { width: 360, height: 640 });
      await host.waitForFunction(() => window.__host.state().players.length === 2);
      const hc = (c2, a2) => host.evaluate(([c2, a2]) => window.__host.control(c2, a2), [c2, a2]);
      await hc('mix', 'kn'); await hc('qt', 50); await hc('nt', 1); await T.sleep(400);
      // the waiting room: the stepper's value and the three kinds, on the display and on the leader's phone
      g = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(), cfg = document.querySelector('.cfg').getBoundingClientRect();
        return Array.prototype.map.call(document.querySelectorAll('.cf .ntv, .cf.mx .sb, .cf i'), x => { const r = x.getBoundingClientRect(); return { t: x.textContent, fits: x.scrollWidth <= x.clientWidth + 1, in: r.width > 0 && r.left >= cfg.left - 0.5 && r.right <= cfg.right + 0.5 && r.right <= st.right, fs: parseFloat(getComputedStyle(x).fontSize) / parseFloat(getComputedStyle(document.documentElement).fontSize) }; }); });
      ok(g.filter(x => /ntv/.test('ntv')).length >= 4 && g.every(x => x.fits && x.in), tag + ': the settings card holds «no time» and the three kinds, every word whole inside the card: ' + g.filter(x => !x.fits || !x.in).map(x => x.t).join(' | '));
      ok((await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(), r = document.querySelector('.rules').getBoundingClientRect(), nx = document.querySelector('.pcount').getBoundingClientRect(); return r.bottom <= nx.top + 0.5 && r.left >= st.left && r.right <= st.right; })), tag + ': the longer rules text ends above the players\' line');
      if (vp.width === 1024) {
        await P.waitForFunction(() => document.querySelectorAll('.cfgp .mxs button').length === 3, null, { timeout: 8000 });
        g = await P.evaluate(() => ({ sx: document.documentElement.scrollWidth - window.innerWidth, all: Array.prototype.map.call(document.querySelectorAll('.cfgp .cfr span, .cfgp .cfr b, .cfgp .mxs button'), x => { const r = x.getBoundingClientRect(); return { t: x.textContent, fits: x.scrollWidth <= x.clientWidth + 1, in: r.left >= 0 && r.right <= window.innerWidth + 0.5, h: Math.round(r.height), btn: x.tagName === 'BUTTON' }; }) }));
        ok(g.sx <= 0 && g.all.every(x => x.fits && x.in) && g.all.filter(x => x.btn).every(x => x.h >= 40), tag + ': the leader\'s card at 320 px: every word whole, the three buttons at least 40 px high: ' + g.all.filter(x => !x.fits || !x.in).map(x => x.t).join(' | '));
        await P.screenshot({ path: out + '/nt-' + lang + '-lobby-320.png', fullPage: true });
      }
      await host.screenshot({ path: out + '/nt-' + lang + '-lobby-' + vp.width + '.png' });
      await hc('len', 's'); await hc('start'); await T.waitPh(host, 'open', 40000); await T.sleep(400);
      g = await top0(host); await settle(); d = await strip0(host);
      ok(g.inside && g.apart && g.pills && g.qr && g.cb.length === 2 && g.cb.every(x => x.fits), tag + ': the top bar with its two buttons, nothing outside the screen, nothing on top of another (' + g.cb.map(x => strip(x.t) + ' ' + x.w + 'x' + x.h).join(', ') + ')');
      ok(g.signs.length === 2 && g.signs.every(Boolean), tag + ': the two drawn signs sit in the middle of their boxes');
      if (vp.width === 1024) ok(g.cb.every(x => x.h >= 44), tag + ': on a tablet the two buttons are at least 44 px high (' + g.cb.map(x => x.h).join('/') + ')');
      ok(d.ok && d.tally === '0/2' && d.skip, tag + ': the strip: the words, the tally and the skip button side by side (' + strip(d.label) + ' | ' + strip(d.skip) + ', ' + d.skipH + ' px high)');
      for (const [p, w] of [[P, 320], [Q, 360]]) {
        a = await psb(p); b = await phone(p);
        ok(a && a.in && a.fits && a.h >= 36 && a.n === '0/2', tag + ': phone ' + w + ' px: the «don\'t know» button inside the screen, its words whole (' + (a ? a.t + ', ' + a.h + ' px' : 'none') + ')');
        ok(b.size >= 96 && b.buzzIn && b.sy <= 0 && b.sx <= 0 && b.ctl.every(x => x.in && x.fits), tag + ': phone ' + w + ' px: buzzer ' + b.size + ' px, whole on the screen, nothing scrolls, every button whole');
      }
      await host.screenshot({ path: out + '/nt-' + lang + '-open-' + vp.width + '.png' }); if (vp.width === 1024) { await P.screenshot({ path: out + '/nt-' + lang + '-open-320.png' }); }
      // both say it: the answer, and the notice over the stage strip, which must not cover the two buttons
      await say(P); await say(Q); await T.waitPh(host, 'reveal', 8000); await settle();
      g = await toast0(host);
      ok(g.on && strip(g.text).length > 10 && g.inside && g.buttons && g.code && g.name && g.fits, tag + ': the notice of a question nobody knew: whole, between the name and the two buttons, covering neither them nor the code (' + strip(g.text) + ', letters at ' + g.size + ')');
      if (vp.width === 1024) await host.screenshot({ path: out + '/nt-' + lang + '-notice-' + vp.width + '.png' });
      await host.waitForFunction(() => window.__host.state().ph === 'open' && window.__host.state().rp === 1, null, { timeout: 30000 }); await T.sleep(350);
      await Q.waitForFunction(() => { const x = document.querySelector('.ctl.one .psb'); return x && /0\/2/.test(x.textContent); }, null, { timeout: 5000 });
      await say(Q); await Q.waitForFunction(() => /1\/2/.test(document.querySelector('.ctl.one .psb').textContent), null, { timeout: 5000 });
      a = await psb(Q); b = await phone(Q); await settle(); d = await strip0(host);
      ok(a.on && a.fits && a.in && b.sy <= 0 && b.sx <= 0, tag + ': the pressed button holds its words (' + a.t + ')');
      ok(d.ok && d.tags.filter(x => x.ps).length === 1, tag + ': the ranking row with its «doesn\'t know» mark, the strip still in order');
      ok(await host.evaluate(() => { const row = Array.prototype.filter.call(document.querySelectorAll('.side .row'), x => x.querySelector('.tg.ps'))[0], side = document.getElementById('side').getBoundingClientRect(), r = row.getBoundingClientRect(), nm = row.querySelector('.nm'), tg = row.querySelector('.tg.ps').getBoundingClientRect(), sc = row.querySelector('.sc').getBoundingClientRect(); return r.left >= side.left && r.right <= side.right && tg.left >= r.left && tg.right <= r.right && (tg.right <= sc.left + 0.5 || sc.right <= tg.left + 0.5) && nm.getBoundingClientRect().width > 20; }), tag + ': the mark sits inside the row, beside the score, and the name keeps its room');
      // a wrong answer by the player with the long name: the longest message of the strip, beside the tally and the button
      await buzz(Q); await T.waitPh(host, 'ans', 8000);
      { const bad = await host.evaluate(() => { const G = window.__host.state(), q = G.qs[G.qi]; return (q.ok + 1) % q.o.length; });
        await Q.waitForFunction(i => { const x = document.querySelector('.popt[data-v="' + i + '"]'); return x && !x.disabled; }, bad, { timeout: 8000 }); await tap(Q, '.popt[data-v="' + bad + '"]'); }
      await host.waitForFunction(() => window.__host.state().ph === 'open' && window.__host.state().att === 1, null, { timeout: 8000 });
      await settle(); g = await toast0(host);
      ok(g.on && strip(g.text).indexOf(nm[1]) >= 0 && g.inside && g.buttons && g.code && g.name && g.fits, tag + ': the notice of a ban with the longest name: whole, covering neither the buttons nor the code (' + strip(g.text) + ', letters at ' + g.size + ')');
      if (vp.width === 1024) await host.screenshot({ path: out + '/nt-' + lang + '-ban-notice-' + vp.width + '.png' });
      d = await strip0(host);
      ok(d.ok && d.tally === '0/1' && strip(d.msg).indexOf(nm[1]) >= 0, tag + ': after a wrong answer by «' + nm[1] + '» the whole message is readable beside the tally and the button' + (d.two ? ', on two lines' : '') + ': ' + strip(d.msg));
      await host.screenshot({ path: out + '/nt-' + lang + '-reopen-' + vp.width + '.png' });
      await host.click('.top .cb[data-c="pause"]'); await host.waitForFunction(() => window.__host.state().paused === 1); await T.sleep(150);
      await settle(); d = await pz0(host); ok(d.on && d.btns.length === 2 && d.items.every(x => x.in && x.fits) && d.apart, tag + ': the pause layer: title, line and two buttons inside the screen: ' + d.items.filter(x => !x.in || !x.fits).map(x => x.t).join(' | '));
      if (vp.width === 1024) ok(d.btns.every(x => x.h >= 44), tag + ': its buttons at least 44 px high (' + d.btns.map(x => x.h).join('/') + ')');
      await host.screenshot({ path: out + '/nt-' + lang + '-paused-' + vp.width + '.png' });
      await host.click('.pz [data-c="askend"]'); await host.waitForFunction(() => /\bask\b/.test(document.getElementById('pz').className)); await T.sleep(150);
      await settle(); d = await pz0(host); ok(d.ask && d.btns.length === 2 && d.items.every(x => x.in && x.fits) && d.apart, tag + ': the end question: title, line and two buttons inside the screen: ' + d.items.filter(x => !x.in || !x.fits).map(x => x.t).join(' | '));
      await host.screenshot({ path: out + '/nt-' + lang + '-askend-' + vp.width + '.png' });
      await host.click('.pz [data-c="end"]'); await T.waitPh(host, 'end', 5000); await T.sleep(600);
      g = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(); return Array.prototype.map.call(document.querySelectorAll('.startrow .btn, .startrow .hint, .lbrow .btn'), x => { const r = x.getBoundingClientRect(); return { t: x.textContent, in: r.width > 0 && r.left >= st.left && r.right <= st.right && r.bottom <= st.bottom, fits: x.tagName !== 'BUTTON' || x.scrollWidth <= x.clientWidth + 1 }; }); });
      ok(g.length === 3 && g.every(x => x.in && x.fits), tag + ': the final screen: «new game», its line and «waiting room», inside the screen');
      await host.screenshot({ path: out + '/nt-' + lang + '-final-' + vp.width + '.png' });
      // the golden card of a knowledge-only game (its words are new), in a long game: there the header's counters are at their widest
      await host.click('.lbrow [data-c="lobby"]'); await T.waitPh(host, 'lobby', 5000);
      await hc('len', 'l'); await hc('start'); await T.waitPh(host, ['level', 'show', 'open'], 20000);
      await host.evaluate(() => { const h = window.__host; let n = 0; while (h.state().gi !== 1 && h.state().ph !== 'end' && n++ < 400) h.control('skip'); });      // questions have no time here: skip up to the golden card
      await host.waitForFunction(() => window.__host.state().gi === 1 || window.__host.state().ph === 'end', null, { timeout: 60000, polling: 50 }).catch(() => {});
      s = await T.st(host);
      if (s.gi === 1) {
        await T.sleep(250);
        g = await host.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(), l = document.querySelector('.lvl.gold'); return l ? Array.prototype.map.call(l.querySelectorAll('.k, .n, .r'), x => { const r = x.getBoundingClientRect(); return { t: x.textContent, in: r.left >= st.left && r.right <= st.right && r.top >= st.top && r.bottom <= st.bottom }; }) : []; });
        ok(g.length === 4 && g.every(x => x.in), tag + ': the golden card of a knowledge-only game inside the screen: ' + (g.length ? strip(g[g.length - 1].t) : 'no card'));
        g = await top0(host);
        ok(g.inside && g.apart && g.pills && g.qr && /\d\d\/20.*25\/25.*\d\d\/25/.test(strip(g.pillTxt)), tag + ': late in a long game the header still holds everything side by side (' + strip(g.pillTxt) + ')');
        if (vp.width === 1024) { await P.waitForFunction(() => !!document.querySelector('h1.gold'), null, { timeout: 4000 }).catch(() => {}); b = await P.evaluate(() => ({ sx: document.documentElement.scrollWidth - window.innerWidth, sy: document.documentElement.scrollHeight - window.innerHeight, t: document.getElementById('bd').textContent })); ok(b.sx <= 0 && b.sy <= 0 && b.t.length > 40, tag + ': and on the 320 px phone, nothing scrolls'); await P.screenshot({ path: out + '/nt-' + lang + '-gold-320.png' }); }
        await host.screenshot({ path: out + '/nt-' + lang + '-gold-' + vp.width + '.png' });
      } else ok(false, tag + ': the golden card was not reached (phase ' + s.ph + ')');
      await hc('end'); await T.waitPh(host, 'end', 8000).catch(() => {});
      if (vp.width === 1024) {      // a children's game: the head-start countdown is the longest opening message
        await hc('lobby'); await hc('md', 'mom'); await hc('a0', 8); await hc('a1', 10);
        await Q.waitForSelector('.kds', { timeout: 8000 }); await tap(Q, '.kds [data-v="1"]');
        await host.waitForFunction(() => window.__host.state().players.filter(x => x.kid).length === 1, null, { timeout: 8000 });
        await hc('start'); await T.waitPh(host, 'open', 40000);
        await host.waitForFunction(() => /\d/.test(document.querySelector('#ban .msg').textContent), null, { timeout: 3000, polling: 20 }).catch(() => {});
        d = await strip0(host);
        ok(d.ok && /\d/.test(d.msg) && d.tally === '0/2', tag + ': the head-start countdown is readable beside the tally and the button' + (d.two ? ', on two lines' : '') + ': ' + strip(d.msg));
        await host.screenshot({ path: out + '/nt-' + lang + '-headstart-' + vp.width + '.png' });
        await hc('end'); await T.waitPh(host, 'end', 8000).catch(() => {}); await hc('lobby'); await hc('md', 'grp');
      }
      await host.context().close(); await P.context().close(); await Q.context().close();
    }
    ok(T.errors.length === 0, lang + ': no page errors: ' + JSON.stringify(T.errors));
    await T.stop();
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('\n' + pass + ' passed, ' + (fail + 1) + ' failed (stopped by an error)'); process.exit(1); });
