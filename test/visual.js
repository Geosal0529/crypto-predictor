// Visual run: forces one question of every kind and screenshots each phase on the TV (and some phones).
const { setup } = require('./lib');
const fs = require('fs'), vm = require('vm'), path = require('path');
(async () => {
  const size = process.argv[2] === '720' ? { width: 1280, height: 720 } : { width: 1920, height: 1080 };
  const tag = process.argv[2] === '720' ? 'hd-' : '';
  const T = await setup({ fast: 2 });
  const host = await T.host(size);
  const room = (await T.st(host)).room;
  const names = ['ليلى', 'سامي', 'جورج', 'ريم'];
  const ps = []; for (const n of names) ps.push(await T.player(room, n));
  await T.sleep(800);
  await ps[0].click('[data-act=start]');
  await T.waitPh(host, 'level');
  // replace the question list: 2 long text questions + all 9 puzzle kinds
  const kinds = await host.evaluate(() => {
    const h = window.__host, G = h.state(), D = h.dev, out = [];
    const longE = D.BANK.m.find(q => q[1].includes('الساحل السوري')), longH = D.BANK.h.find(q => q[1].includes('ثلاثة أطباء'));
    const qs = [D.mk(D.BANK.e[0], 0), D.mk(longE, 1), D.mk(longH, 2)];
    ['count', 'arrows', 'odd', 'memWords', 'memNums', 'memColors', 'stroop', 'chain', 'letters'].forEach(k => { const p = D.PZ[k](); p.lv = 2; p.ansMs = 10000; p.revMs = 8000; qs.push(p); });
    G.qs = qs; return qs.map(q => q.kind || ('text' + q.lv));
  });
  console.log('questions:', kinds.join(', '));
  let n = 0;
  for (const kind of kinds) {
    n++;
    const lbl = tag + 'q' + String(n).padStart(2, '0') + '-' + kind;
    await T.waitPh(host, 'read', 90000);
    await T.sleep(kind === 'chain' ? 1700 : 500);
    await host.screenshot({ path: `test/shots/${lbl}-1read.png` });
    await T.waitPh(host, 'open', 90000); await T.sleep(250);
    await host.screenshot({ path: `test/shots/${lbl}-2open.png` });
    const bot = ps[n % ps.length];
    await bot.click('.buzz.on');
    await T.waitPh(host, 'ans'); await T.sleep(750);
    await host.screenshot({ path: `test/shots/${lbl}-3ans.png` });
    if (n === 2) await bot.screenshot({ path: `test/shots/${tag}phone-ans-long.png` });
    const s = await T.st(host); const q = s.qs[s.qi];
    if (n === 3) {            // wrong answer -> steal -> right answer
      const wrong = (q.ok + 1) % 4;
      await bot.click(`[data-act=ans][data-v="${wrong}"]`);
      await T.waitPh(host, 'open'); await T.sleep(300);
      await host.screenshot({ path: `test/shots/${lbl}-4steal.png` });
      await bot.screenshot({ path: `test/shots/${tag}phone-locked.png` });
      const other = ps[(n + 1) % ps.length];
      await other.screenshot({ path: `test/shots/${tag}phone-steal.png` });
      await other.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(700);
      await other.click(`[data-act=ans][data-v="${q.ok}"]`);
    } else if (n === 5) {     // wrong twice -> nobody got it
      await bot.click(`[data-act=ans][data-v="${(q.ok + 1) % 4}"]`);
      await T.waitPh(host, 'open'); const other = ps[(n + 1) % ps.length];
      await other.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(700);
      await other.click(`[data-act=ans][data-v="${(q.ok + 2) % 4}"]`);
    } else await bot.click(`[data-act=ans][data-v="${q.ok}"]`);
    await T.waitPh(host, 'reveal'); await T.sleep(350);
    await host.screenshot({ path: `test/shots/${lbl}-5reveal.png` });
    if (n === 5) await bot.screenshot({ path: `test/shots/${tag}phone-reveal-bad.png` });
    const after = await T.st(host);
    if (after.qs[after.qi + 1] && after.qs[after.qi + 1].lv !== q.lv) {
      await T.waitPh(host, 'board'); await T.sleep(400); await host.screenshot({ path: `test/shots/${tag}board-${n}.png` });
      if (n === 1) await ps[1].screenshot({ path: `test/shots/${tag}phone-board.png` });
      await T.waitPh(host, 'level'); await T.sleep(700); await host.screenshot({ path: `test/shots/${tag}level-${n}.png` });
    }
  }
  await T.waitPh(host, 'final', 30000); await T.sleep(1500);
  await host.screenshot({ path: `test/shots/${tag}final.png` });
  await ps[0].screenshot({ path: `test/shots/${tag}phone-final-leader.png` });
  await ps[2].screenshot({ path: `test/shots/${tag}phone-final.png` });
  console.log('final scores', (await T.st(host)).players.map(p => p.n + '=' + p.s).join(' '));
  console.log('errors', JSON.stringify(T.errors));
  await T.stop();
})().catch(e => { console.error(e); process.exit(1); });
