// The display's question card in every language: nothing leaves the card, the text, the picture and the choices do not run over each other,
// no choice is wider than its box. For each language: every drawn and written pattern at its lowest and highest degree - one sample as it comes
// and the worst of 120 samples by each length that varies (question, explanation, text in the picture, longest line of a text picture, choices);
// of every bank kind some questions spread over the kind and its longest question, explanation and choice; flags and countries with the longest
// and the tightest names of that language. Each is measured as the question, as the revealed answer and as it shows in the explanations review.
// Run: node build.js && node test/layout-lang.js [languages, default ar,en,sv,de,fr,es] [folder for screenshots of problems]
const { setup } = require('./lib');
const LANGS = (process.argv[2] || 'ar,en,sv,de,fr,es').split(','), out = process.argv[3] || (__dirname + '/shots');
let pass = 0, fail = 0, shots = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
// geometry of the question card as it stands now
const measure = host => host.evaluate(() => {
  const R = e => e.getBoundingClientRect(), main = R(document.getElementById('main')), c = document.querySelector('.qcard'), bad = [];
  if (!c) return { none: 1 };
  c.querySelectorAll('*').forEach(e => {
    if (e.classList && e.classList.contains('opts')) return;      // carries a negative gutter margin: its boxes are checked instead
    if (e.closest && e.closest('svg') && e.tagName !== 'svg') return;
    const x = R(e); if (!x.width || !x.height) return;
    if (x.left < main.left - 1 || x.right > main.right + 1 || x.bottom > main.bottom + 1 || x.top < main.top - 1) bad.push('outside the card: ' + e.tagName + '.' + String(e.className.baseVal === undefined ? e.className : e.className.baseVal).slice(0, 20));
  });
  const t = c.querySelector('.qtext'), v = c.querySelector('.vis, .why'), o = c.querySelector('.opts'), hd = c.querySelector('.qhead'), ban = document.querySelector('.ban');
  const below = (a, b, what) => { if (a && b && R(a).bottom > R(b).top + 1) bad.push(what); };
  below(hd, t, 'the chips run over the question'); below(t, v, 'the question runs over the picture'); below(v, o, 'the picture runs over the choices'); below(t, o, 'the question runs over the choices');
  if (o && ban) { const last = o.lastElementChild; if (last && R(last).bottom > R(ban).top + 1) bad.push('the choices run over the banner'); }
  if (t && t.scrollWidth > t.clientWidth + 1) bad.push('the question is wider than its line');
  const opts = [].slice.call(c.querySelectorAll('.opt'));
  opts.forEach((e, i) => {
    const s = e.querySelector('span'), b = R(e), x = R(s);
    if (s.scrollWidth > s.clientWidth + 1 || x.right > b.right + 0.5 || x.left < b.left - 0.5 || x.bottom > b.bottom + 0.5 || x.top < b.top - 0.5) bad.push('choice ' + (i + 1) + ' leaves its box: ' + s.textContent);
    const badge = e.querySelector('b'), bb = R(badge);
    if (x.left < bb.right - 0.5 && x.right > bb.left + 0.5 && x.top < bb.bottom && x.bottom > bb.top && s.scrollWidth > s.clientWidth) bad.push('choice ' + (i + 1) + ' runs under its letter');
    opts.forEach((f, j) => { if (j > i) { const y = R(f); if (b.left < y.right - 1 && b.right > y.left + 1 && b.top < y.bottom - 1 && b.bottom > y.top + 1) bad.push('choices ' + (i + 1) + ' and ' + (j + 1) + ' overlap'); } });
  });
  const pic = c.querySelector('.vis .pzsvg');
  return { bad, rows: opts.length ? Math.round((R(opts[opts.length - 1]).bottom - R(opts[0]).top) / R(opts[0]).height) : 0, picH: pic ? Math.round(R(pic).height) : 0, cls: o ? o.className : '' };
});
(async () => {
  for (const lang of LANGS) {
    const T = await setup({ fast: 1, lang, rules: 'goldN:0,x2N:0' });
    const host = await T.host({ width: 1280, height: 720 });
    const room = (await T.st(host)).room;
    const p1 = await T.player(room, lang === 'ar' ? 'ليلى' : 'Leila'); await T.player(room, lang === 'ar' ? 'سامي' : 'Sami');
    await host.waitForFunction(() => window.__host.state().players.length === 2);
    await T.sleep(600);
    await p1.click('[data-act=start]');
    await T.waitPh(host, 'level');
    ok(await host.evaluate(l => document.documentElement.lang === l && document.documentElement.dir === (l === 'ar' ? 'rtl' : 'ltr'), lang), lang + ': the display runs in this language and direction');
    // what to show: [tag, how to make the question in the page]
    const plan = await host.evaluate(() => {
      const d = window.__host.dev, P = [], items = d.QB.items(), by = {}, keep = window.__ll = {};
      const strip = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      const lineMax = s => { let m = 0; String(s || '').replace(/<p>(.*?)<\/p>/g, (a, b) => { m = Math.max(m, strip(b).length); return a; }); return m; };
      const optMax = q => Math.max.apply(null, q.o.map(x => String(x).length)), optSum = q => q.o.join('').length;
      // the lengths that can vary between two questions of one pattern or kind; the worst sample by each is measured too
      const BY = [['q', q => String(q.q).length], ['w', q => String(q.why || '').length], ['x', q => String(q.xp || '').length], ['v', q => strip(q.vis).length + strip(q.rev).length],
        ['l', q => lineMax(q.vis)], ['o', optMax], ['oo', optSum], ['p', q => String(q.pre || '').length]];
      const worst = (tag, S) => { const seen = [0]; BY.forEach(c => { let b = 0; S.forEach((q, i) => { if (c[1](q) > c[1](S[b])) b = i; }); if (seen.indexOf(b) < 0) { seen.push(b); keep[tag + ' ' + c[0]] = S[b]; P.push([tag + ' ' + c[0], 'kept']); } }); };
      d.IQ.list.forEach(e => (e.lo === e.hi ? [e.hi] : [e.lo, e.hi]).forEach(t => {
        const S = [], tag = 'iq ' + e.pk + ' ' + t; for (let i = 0; i < 120; i++) { const q = d.IQ.gen(e.pk, t); q.lv = Math.min(2, t); if (t === 3) q.gold = 1; S.push(q); }
        keep[tag] = S[0]; P.push([tag, 'kept']); worst(tag, S);
      }));
      items.forEach((it, i) => { (by[it.k] = by[it.k] || []).push(i); });
      Object.keys(by).forEach(k => {
        const a = by[k], n = k === 'flag' || k === 'capr' || k === 'cap' ? 6 : k === 'kid' ? 8 : 2, S = [];
        for (let j = 0; j < n && j < a.length; j++) P.push(['bank ' + k + ' ' + j, 'bank', a[Math.floor((j + 0.5) * a.length / n)]]);
        a.forEach(i => { const q = d.QB.realize(items[i]); q.lv = 1; S.push(q); });
        S.unshift(S[0]); worst('bank ' + k, S);
      });
      // names of countries with a flag, by length: the longest four (two rows), and four of each length from 7 to 9 (one row, smaller letters)
      const fl = items.filter(it => it.k === 'flag'), names = fl.map(it => { const q = d.QB.realize(it); return q.o[q.ok]; });
      const byLen = names.slice().sort((a, b) => b.length - a.length);
      P.push(['flag longest names', 'opts', byLen.slice(0, 4)]);
      [9, 8, 7].forEach(L => { const s = names.filter(x => x.length === L); if (s.length >= 4) { P.push(['flag names of ' + L, 'opts', s.slice(0, 4)]); if (s.length >= 8) P.push(['flag names of ' + L + ' (b)', 'opts', s.slice(-4)]); } });
      // the widest words of this language among short names: capital letters and wide letters
      const wide = names.filter(x => x.length <= 9).sort((a, b) => (b.replace(/[^A-Zmw]/g, '').length + b.length) - (a.replace(/[^A-Zmw]/g, '').length + a.length));
      P.push(['flag widest short names', 'opts', wide.slice(0, 4)]);
      return P;
    });
    let n = 0, bad = 0;
    for (const item of plan) {
      const info = await host.evaluate(item => {
        const h = window.__host, G = h.state(), d = h.dev; let q;
        if (item[1] === 'kept') q = window.__ll[item[0]];
        else if (item[1] === 'bank') { q = d.QB.realize(d.QB.items()[item[2]]); q.lv = 1; }
        else { const it = d.QB.items().filter(x => x.k === 'flag')[0]; q = d.QB.realize(it); q.o = item[2]; q.ok = 0; q.lv = 1; }
        G.qs[0] = q; G.qi = 0; G.ph = q.hide || q.steps ? 'show' : 'open'; G.x = []; G.ev = []; G.end = ''; G.who = null; G.att = 0; G.paused = 0; G.dur = 600000; G.until = Date.now() + 600000; G.nx = null; G.xq = []; G.rv = -1;
        h.control('mu', 0);
        return { pre: G.ph === 'show', o: q.o.join(' | '), pic: !!q.vis };
      }, item);
      await T.sleep(120);
      const phases = info.pre ? ['show', 'open', 'reveal', 'review'] : ['open', 'reveal', 'review'];
      for (const ph of phases) {
        if (ph !== (info.pre ? 'show' : 'open')) {
          await host.evaluate(ph => {
            const h = window.__host, G = h.state();
            if (ph === 'review') { G.xq = [{ u: G.u, n: 1, rp: 0, by: [G.players[0].id], q: G.qs[0] }]; G.rv = 0; G.ph = 'end'; }      // the explanations review after the game: this question, asked for by one player
            else { G.ph = ph; if (ph === 'reveal') G.end = 'time'; }
            h.control('mu', 0);
          }, ph);
          await T.sleep(120);
        }
        const m = await measure(host); n++;
        if (m.none || m.bad.length) {
          bad++; ok(false, lang + ' ' + item[0] + ' at ' + ph + ': ' + (m.none ? 'no question card' : m.bad.slice(0, 3).join('; ')) + ' {' + info.o + '}');
          if (shots++ < 24) await host.screenshot({ path: out + '/ll-' + lang + '-' + item[0].replace(/[^a-z0-9]+/gi, '_') + '-' + ph + '.png' });
        } else pass++;
        if (ph === 'open' && info.pic && m.rows === 2) ok(m.picH > 0 ? m.picH < 200 : true, lang + ' ' + item[0] + ': with two rows of choices the picture is the shorter one (' + m.picH + ')');
      }
    }
    console.log(lang + ': ' + n + ' screens measured, ' + bad + ' with a problem; page errors: ' + JSON.stringify(T.errors.slice(0, 3)));
    ok(T.errors.length === 0, lang + ': no page error');
    await T.stop();
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
