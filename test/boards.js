// What the leader's phone shows at BOTH stage boundaries of a short game when the leader skips with the phone's own button
// (one press reveals, a second press moves on), at real speed: the same moves as on the live site. At each boundary the phone must
// show the break ("استراحة قصيرة") as soon as the display is between stages and keep it for the 7 s of the rule; then comes the stage card.
// Written after the live trial of preview.9, where the break was waited for one question too late (a short game is 9 + 10 + 11 questions).
// Run: node test/boards.js   (about a minute and a half)
const { setup } = require('./lib');
(async () => {
  const T = await setup({ fast: 1 });
  const host = await T.host({ width: 1280, height: 720 }); const room = (await T.st(host)).room;
  const P = await T.player(room, 'ليلى', { width: 600, height: 900 });
  await host.waitForFunction(() => window.__host.state().players.length === 1);
  await P.click('[data-act=len][data-v=s]'); await P.click('[data-act=start]');
  await T.waitPh(host, 'open');
  const res = []; let fail = 0;
  const ok = (c, m) => { res.push((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
  const txt = () => P.evaluate(() => document.getElementById('bd').innerText.replace(/\s+/g, ' ').slice(0, 90));
  for (let b = 1; b <= 2; b++) {
    // skip question after question with the phone's button until the next question belongs to another stage
    for (;;) {
      const s = await T.st(host);
      if (s.ph === 'board') throw new Error('board reached before the watch began');
      if (s.ph !== 'open') { await T.sleep(60); continue; }
      const last = s.qs[s.qi + 1].lv !== s.qs[s.qi].lv;
      await P.click('[data-act=skip]'); await T.waitPh(host, 'reveal'); await P.waitForFunction(() => /الجواب الصحيح/.test(document.getElementById('bd').innerText));
      if (!last) { await P.click('[data-act=skip]'); await T.waitPh(host, ['show', 'open']); continue; }
      // last question of the stage is revealed: press again and record what phone and display say for 14 s
      const t0 = Date.now(), line = []; let prevP = '', prevH = '';
      await P.click('[data-act=skip]');
      while (Date.now() - t0 < 14000) {
        const p = await txt(), h = (await T.st(host)).ph;
        if (p !== prevP || h !== prevH) { line.push(((Date.now() - t0) / 1000).toFixed(2) + 's display=' + h + ' phone="' + p + '"'); prevP = p; prevH = h; }
        await T.sleep(40);
      }
      res.push('--- boundary ' + b + ' (question ' + (s.qi + 1) + ' of ' + s.qs.length + ')'); line.forEach(l => res.push('     ' + l));
      const brk = line.filter(l => /display=board/.test(l) && /استراحة قصيرة/.test(l)), first = line.findIndex(l => /display=board/.test(l));
      ok(brk.length > 0, 'boundary ' + b + ': the phone shows the break while the display is between stages');
      ok(first >= 0 && /استراحة قصيرة/.test(line[first]) || (first >= 0 && /استراحة قصيرة/.test(line[first + 1] || '')), 'boundary ' + b + ': it does so from the start of the break');
      const dur = (() => { const a = line.filter(l => /استراحة قصيرة/.test(l)).map(l => parseFloat(l)), z = line.filter(l => !/استراحة قصيرة/.test(l)).map(l => parseFloat(l)).filter(x => x > (a[0] || 0)); return a.length ? (z[0] || 14) - a[0] : 0; })();
      ok(dur > 5, 'boundary ' + b + ': the break stays on the phone for ' + dur.toFixed(1) + ' s (rule: 7 s)');
      await T.waitPh(host, 'open', 30000);
      break;
    }
  }
  const errs = T.errors.filter(e => !/WebSocket connection to/.test(e));
  console.log(res.join('\n')); console.log('errors', JSON.stringify(errs)); console.log(res.filter(r => /^ok/.test(r)).length + ' passed, ' + (fail + errs.length) + ' failed');
  await T.stop(); if (fail || errs.length) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
