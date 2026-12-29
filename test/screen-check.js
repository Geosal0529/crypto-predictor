// What the language tests measure on a page (the function runs inside the page; see test/lang-screens.js and test/webkit-lang.js).
/* ---- what is measured on a page (runs inside the page) ----
   Words are measured by the boxes of their lines. A box of letters is taller than the ink in it (room for marks above and below), so
   "above/below" checks allow a third of the letter size; "sideways" checks allow a pixel and a half. A text that a box cuts on purpose
   (a long player name ending in three dots) is judged by what remains visible of it. */
const CHECK = opt => {
  const de = document.documentElement, vw = innerWidth, vh = innerHeight, bad = [], seen = {};
  const add = m => { if (!seen[m]) { seen[m] = 1; bad.push(m); } };
  const R = e => e.getBoundingClientRect();
  const name = e => { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; const c = typeof e.className === 'string' ? e.className.trim() : ''; if (c) s += '.' + c.split(/\s+/).join('.'); return s.slice(0, 40); };
  const cut = s => s.replace(/\s+/g, ' ').trim().slice(0, 46);
  const hidden = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) return true; } return false; };
  const alpha = c => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return 0; const p = m[1].split(','); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const boxed = s => alpha(s.backgroundColor) > 0.05 || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) + parseFloat(s.borderBottomWidth) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth) > 0;
  const noHit = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) if (getComputedStyle(x).pointerEvents === 'none') return true; return false; };
  const is = (e, sel) => !!(sel && e.closest(sel));
  if (de.scrollWidth > vw + 1) add('the page is ' + (de.scrollWidth - vw) + ' px wider than the screen');
  if (opt.fit && de.scrollHeight > vh + 1) add('the page is ' + (de.scrollHeight - vh) + ' px taller than the screen');
  // 1. every piece of text with the boxes of its lines, whole and as far as visible
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false), items = [];
  let n;
  while ((n = w.nextNode())) {
    const v = n.nodeValue; if (!v || !v.trim()) continue;
    const e = n.parentElement; if (!e) continue;
    if (e.closest('script,style,noscript,svg,textarea,select,option')) continue;
    if (is(e, opt.skip) || hidden(e)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const raw = [].slice.call(r.getClientRects()).filter(b => b.width > 0.5 && b.height > 0.5).map(b => ({ l: b.left, t: b.top, r: b.right, b: b.bottom }));
    if (!raw.length) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize), tolY = Math.max(3, fs * 0.35), what = '"' + cut(v) + '" in ' + name(e);
    const it = { e, v, fs, what, vis: raw.map(x => ({ l: x.l, t: x.t, r: x.r, b: x.b })), scrollX: false, scrollY: false };
    if (!opt.ar && /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(v) && !is(e, opt.arOk)) add('Arabic letters: ' + what);
    if (fs < opt.minFont - 0.05 && !is(e, opt.smallOk)) add('letters of ' + fs.toFixed(1) + ' px: ' + what);
    for (let a = e; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a), b = R(a), ox = s.overflowX, oy = s.overflowY, okCut = is(a, opt.cutOk);
      if (ox === 'auto' || ox === 'scroll') it.scrollX = true; if (oy === 'auto' || oy === 'scroll') it.scrollY = true;
      if (s.textOverflow === 'ellipsis' && a.scrollWidth > a.clientWidth + 1 && !okCut) add('cut with three dots: ' + what);
      const clipX = (ox === 'hidden' || ox === 'clip') && !it.scrollX, clipY = (oy === 'hidden' || oy === 'clip') && !it.scrollY;
      it.vis.forEach(x => {
        if (clipX && (x.l < b.left - 1.5 || x.r > b.right + 1.5) && !okCut) add('cut sideways by ' + name(a) + ': ' + what);
        if (clipY && (x.t < b.top - tolY || x.b > b.bottom + tolY) && !okCut) add('cut above or below by ' + name(a) + ': ' + what);
        if (clipX) { x.l = Math.max(x.l, b.left); x.r = Math.min(x.r, b.right); }
        if (clipY) { x.t = Math.max(x.t, b.top - tolY); x.b = Math.min(x.b, b.bottom + tolY); }
        if (boxed(s) && !it.scrollX && !it.scrollY && !is(a, opt.boxOk) && x.r > x.l && (x.l < b.left - 1.5 || x.r > b.right + 1.5 || x.t < b.top - tolY || x.b > b.bottom + tolY)) add('leaves its box ' + name(a) + ': ' + what);
      });
    }
    it.vis = it.vis.filter(x => x.r - x.l > 0.5 && x.b - x.t > 0.5);
    items.push(it);
  }
  // 2. on the screen, and not under or over anything else
  const ink = x => { const h = x.b - x.t; return { l: x.l, r: x.r, t: x.t + h * 0.27, b: x.b - h * 0.27 }; };      // the middle of the line box, where the letters are
  const meet = (p, q) => p.l < q.r - 1 && p.r > q.l + 1 && p.t < q.b - 1 && p.b > q.t + 1;
  items.forEach(it => {
    it.vis.forEach(x => {
      if (!it.scrollX && (x.l < -1 || x.r > vw + 1)) add('outside the screen sideways: ' + it.what);
      if (opt.fit && !it.scrollY && (x.t < -Math.max(3, it.fs * 0.35) || x.b > vh + Math.max(3, it.fs * 0.35))) add('outside the screen above or below: ' + it.what);
      const cx = (x.l + x.r) / 2, cy = (x.t + x.b) / 2;
      if (cx < 0 || cy < 0 || cx > vw || cy > vh || noHit(it.e)) return;
      const top = document.elementFromPoint(cx, cy);
      if (!top || top === it.e || it.e.contains(top) || top.contains(it.e)) return;
      if (is(top, opt.overOk) || is(it.e, opt.overOk)) return;
      let opaque = false, big = false;
      for (let a = top; a && !a.contains(it.e); a = a.parentElement) { const s = getComputedStyle(a), b = R(a); if (alpha(s.backgroundColor) > 0.5 || s.backgroundImage !== 'none' || /^(svg|img|canvas)$/i.test(a.tagName)) { opaque = true; if (b.width * b.height > vw * vh * 0.5) big = true; } }
      if (opaque && big) return;      // a layer over the whole screen (pause, the buzz moment): by design
      if (opaque) { add('hidden under ' + name(top) + ': ' + it.what); return; }
      // a see-through neighbour: only letters over letters count
      const mine = ink(x);
      items.forEach(o => { if (o !== it && (top === o.e || top.contains(o.e)) && o.vis.some(y => meet(mine, ink(y)))) add('runs over "' + cut(o.v) + '" (' + name(o.e) + '): ' + it.what); });
    });
  });
  // 3. buttons and fields
  [].forEach.call(document.querySelectorAll('button, .btn, input, textarea'), e => {
    if (hidden(e) || is(e, opt.skip)) return;
    const b = R(e); if (!b.width || !b.height) return;
    let sx = false, sy = false; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/auto|scroll/.test(s.overflowX)) sx = true; if (/auto|scroll/.test(s.overflowY)) sy = true; }
    if (!sx && (b.left < -1 || b.right > vw + 1)) add('control outside the screen sideways: ' + name(e) + ' "' + cut(e.textContent || e.placeholder || '') + '"');
    if (opt.fit && !sy && (b.top < -1 || b.bottom > vh + 1)) add('control outside the screen above or below: ' + name(e) + ' "' + cut(e.textContent || '') + '"');
    if (e.tagName === 'BUTTON' || e.classList.contains('btn')) {
      if (e.scrollWidth > e.clientWidth + 1 && !is(e, opt.cutOk)) add('words wider than their button: ' + name(e) + ' "' + cut(e.textContent) + '" (' + e.scrollWidth + ' in ' + e.clientWidth + ')');
      if (e.scrollHeight > e.clientHeight + 2 && !is(e, opt.cutOk)) add('words taller than their button: ' + name(e) + ' "' + cut(e.textContent) + '" (' + e.scrollHeight + ' in ' + e.clientHeight + ')');
    }
    if (!opt.ar) ['placeholder', 'aria-label', 'title'].forEach(k => { const v = e.getAttribute(k); if (v && /[\u0600-\u06FF]/.test(v)) add('Arabic letters in ' + k + ' of ' + name(e)); });
  });
  // words that the style sheet writes (before/after an element) must be in the page's language too
  if (!opt.ar) [].forEach.call(document.body.querySelectorAll('*'), e => { ['::before', '::after'].forEach(ps => { const c = getComputedStyle(e, ps).content; if (c && c !== 'none' && c !== 'normal' && /[\u0600-\u06FF]/.test(c) && !hidden(e)) add('Arabic letters written by the style sheet ' + ps + ' of ' + name(e) + ': ' + c.slice(0, 40)); }); });
  // 4. the display's banner pulses while the buzzers are open: at the top of the pulse its words must still be inside it
  const ban = document.querySelector('#ban.st-open .msg');
  if (ban && ban.firstChild && !hidden(ban)) {
    const old = ban.style.transform; ban.style.transform = 'scale(1.07)';
    const r = document.createRange(); r.selectNodeContents(ban.firstChild); const t = r.getBoundingClientRect(), b = R(ban.parentElement);
    ban.style.transform = old;
    if (t.left < b.left + 1 || t.right > b.right - 1) add('the banner\'s words leave it at the top of its pulse (' + Math.round(t.left - b.left) + ' px from one edge, ' + Math.round(b.right - t.right) + ' from the other)');
  }
  return { bad, texts: items.length, lang: de.lang, dir: de.dir, title: document.title };
};
const STILL = '*, *::before, *::after { animation: none !important; transition: none !important; }';      // measure at rest

module.exports = { CHECK, STILL };
