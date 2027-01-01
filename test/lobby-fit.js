// The waiting room on the display must fit on one screen for any number of players, with the leader's settings row.
// Players are raw join messages with 16-character names (the longest allowed). Run: node test/lobby-fit.js
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
(async () => {
  const T = await setup({ fast: 4 });
  for (const vp of [{ width: 1920, height: 1080 }, { width: 1280, height: 720 }, { width: 1180, height: 820 }, { width: 1024, height: 768 }]) {
    const host = await T.host(vp);
    const room = (await T.st(host)).room, topic = 'mq2/' + room + '/c';
    const key = i => ('lobbyfitkey' + i + 'xxxxxxxxxxxxxxxx').slice(0, 18);
    let joined = 0;
    for (const n of [0, 1, 4, 8, 10, 11, 14, 20]) {
      for (; joined < n; joined++) await T.raw(topic, { t: 'j', key: key(joined), m: 'j' + joined, n: 'عبدالرحمن الطويل' + (joined + 1) });
      await host.waitForFunction(k => window.__host.state().players.length === k, n);
      await T.sleep(250);
      for (const mix of ['mix', 'iq', 'kn']) {      // kn: «معلومات فقط» together with «بلا وقت», the longest rules text and the widest value in the settings card
        await host.evaluate(m => { window.__host.control('mix', m); window.__host.control('qt', 50); window.__host.control('at', 15); window.__host.control('nt', m === 'kn' ? 1 : 0); }, mix);
        await T.sleep(150);
        const r = await host.evaluate(() => {
          const R = e => e.getBoundingClientRect(), st = R(document.getElementById('stage')), q = s => document.querySelector(s);
          const inside = b => b.top >= st.top - 0.5 && b.bottom <= st.bottom + 0.5 && b.left >= st.left - 0.5 && b.right <= st.right + 0.5;
          const els = ['.title', '.sub', '.rules', '.cfg', '.pcount', '.chips', '.startrow', '.qrbox', '.codeline', '.ver'].map(s => q(s)).filter(e => e && getComputedStyle(e).display !== 'none');
          const chips = [].map.call(document.querySelectorAll('.pchip'), R), go = q('#go'), cf = [].map.call(document.querySelectorAll('.cfg .cf'), R);
          const order = ['.title', '.sub', '.rules', '.pcount', '.chips', '.startrow'].map(s => q(s)).filter(e => e && getComputedStyle(e).display !== 'none').map(R), left = ['.qrbox', '.codeline', '.cfg', '.snd', '.ver'].map(s => q(s)).filter(Boolean).map(R); for (let i = 1; i < left.length; i++) if (left[i].top < left[i - 1].bottom - 1) order.unshift({ top: 0, bottom: 9e9 });
          let overlap = 0; for (let i = 1; i < order.length; i++) if (order[i].top < order[i - 1].bottom - 1) overlap++;
          const lr = R(q('.lob-r')), ll = R(q('.lob-l'));
          return { all: els.every(e => inside(R(e))), chips: chips.every(inside), go: go ? inside(R(go)) : true, cf: cf.every(inside), overlap, cols: lr.left >= ll.right - 1 || lr.right <= ll.left + 1,
            spare: Math.round(st.bottom - (q('.startrow') ? R(q('.startrow')).bottom : R(q('.chips')).bottom)), cfgRows: new Set(cf.map(b => Math.round(b.top))).size, d: q('.lobby').className, sb: Math.round(R(q('.sb')).width), rules: !!q('.rules') && getComputedStyle(q('.rules')).display !== 'none', rem: parseFloat(getComputedStyle(document.documentElement).fontSize) };
        });
        const tag = vp.width + 'x' + vp.height + ' n=' + n + ' ' + mix;
        ok(r.all && r.chips && r.go && r.cf && !r.overlap && r.cols, tag + ': everything inside the screen, nothing overlapping ' + JSON.stringify(r));
        if (mix === 'mix') console.log(tag.padEnd(24) + ' spare below the start row: ' + (r.spare / r.rem).toFixed(1) + ' rem, ' + r.d + ', rules shown: ' + r.rules + ', settings button ' + r.sb + ' px');
      }
      if (vp.width === 1920 && (n === 10 || n === 20 || n === 4)) await host.screenshot({ path: __dirname + '/shots/lobbyfit-' + n + '.png' });
    }
    // the fullest case: a game for children with the head start, and every one of the 20 players marked young (each chip carries «صغير»)
    await host.evaluate(() => { const h = window.__host; h.control('md', 'par'); h.state().players.forEach(p => h.engine.kid(Date.now(), p.id, 1)); h.control('mix', 'kn'); h.control('nt', 1); });
    await T.sleep(400);
    const kd = await host.evaluate(() => {
      const R = e => e.getBoundingClientRect(), st = R(document.getElementById('stage')), q = s => document.querySelector(s);
      const inside = b => b.top >= st.top - 0.5 && b.bottom <= st.bottom + 0.5 && b.left >= st.left - 0.5 && b.right <= st.right + 0.5;
      const els = ['.title', '.sub', '.rules', '.cfg', '.pcount', '.chips', '.startrow', '.qrbox', '.codeline', '.ver'].map(s => q(s)).filter(e => e && getComputedStyle(e).display !== 'none');
      const chips = [].map.call(document.querySelectorAll('.pchip'), R), tags = [].map.call(document.querySelectorAll('.pchip em.kd'), R), order = ['.title', '.sub', '.rules', '.pcount', '.chips', '.startrow'].map(s => q(s)).filter(e => e && getComputedStyle(e).display !== 'none').map(R);
      let overlap = 0; for (let i = 1; i < order.length; i++) if (order[i].top < order[i - 1].bottom - 1) overlap++;
      return { n: chips.length, tags: tags.length, all: els.every(e => inside(R(e))), chips: chips.every(inside), tagsIn: tags.every(inside), go: q('#go') ? inside(R(q('#go'))) : true, overlap, d: q('.lobby').className, who: q('.cf.who b') ? q('.cf.who b').textContent : '' };
    });
    ok(kd.n === 20 && kd.tags === 20 && kd.all && kd.chips && kd.tagsIn && kd.go && !kd.overlap, vp.width + 'x' + vp.height + ' 20 players all marked young in a game with the head start: every chip and its «صغير» tag inside the screen ' + JSON.stringify(kd));
    if (vp.width === 1920 || vp.width === 1024) await host.screenshot({ path: __dirname + '/shots/lobbyfit-young-' + vp.width + '.png' });
    await host.context().close();
  }
  console.log('errors', JSON.stringify(T.errors)); ok(T.errors.length === 0, 'no page errors');
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await T.stop(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
