const { setup } = require('./lib');
(async () => {
  const T = await setup({ fast: 4 });
  const host = await T.host(); const st = () => T.st(host);
  const room = (await st()).room;
  const A = await T.player(room, 'A'), B = await T.player(room, 'B'), C = await T.player(room, 'C');
  await T.sleep(600);
  await A.click('[data-act=start]');
  for (let round = 0; round < 3; round++) {
    await T.waitPh(host, 'open'); const t0 = Date.now();
    await Promise.all([B.click('.buzz.on'), C.click('.buzz.on')]); await T.waitPh(host, 'ans');
    let s = await st(); const q = s.qs[s.qi];
    const first = s.who === s.players[1].id ? B : C, second = first === B ? C : B;
    console.log('round', round, 'who', s.players.find(p => p.id === s.who).n, 'after', Date.now() - t0);
    await first.click(`[data-act=ans][data-v="${(q.ok + 1) % 4}"]`);
    await T.waitPh(host, 'open'); const t1 = Date.now();
    s = await st(); console.log('  steal open: st', s.st, 'att', s.att, 'x', s.x, 'dur', s.dur, 'lk', s.players.map(p => p.lk).join(''));
    console.log('  second phone html:', (await second.evaluate(() => document.getElementById('bd').innerHTML)).slice(0, 160));
    try { await second.click('.buzz.on', { timeout: 3000 }); } catch (e) { console.log('  click failed', e.message.split('\n')[0]); }
    console.log('  clicked after', Date.now() - t1, 'ms; host ph', (await st()).ph, 'who', (await st()).who);
    console.log('  second phone html after:', (await second.evaluate(() => document.getElementById('bd').innerHTML)).slice(0, 160));
    await T.waitPh(host, ['reveal']); await T.waitPh(host, ['read', 'level', 'board']);
  }
  console.log('errors', T.errors);
  await T.stop();
})().catch(e => { console.error(e); process.exit(1); });
