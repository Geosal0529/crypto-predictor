// Question music on the display page: what it plays in each phase, the leader's switch, and an offline render of each texture.
// Run: node test/music.js   (writes test/shots/music-*.wav for a closer look)
const fs = require('fs'), path = require('path');
const { setup } = require('./lib');
(async () => {
  const T = await setup({ fast: 2, rules: 'goldN:0,x2N:0', lens: 's:3.3.3.1' });
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
  const host = await T.host(), room = (await T.st(host)).room;
  const mode = () => host.evaluate(() => window.__host.mus.mode());
  const until = (fn, arg) => host.waitForFunction(fn, arg, { timeout: 20000 });
  const st = () => T.st(host);

  console.log('1. the music follows the question');
  await host.mouse.click(400, 300);                                   // a tap on the screen switches sound on, as on a TV or tablet
  await until(() => window.__host.ac() && window.__host.ac().state === 'running');
  const A = await T.player(room, 'أول'), B = await T.player(room, 'ثاني');
  await until(() => window.__host.state().players.length === 2);
  ok(await mode() === '', 'silent in the waiting room');
  ok(await A.evaluate(() => { const b = document.querySelector('[data-act=mutoggle]'); return !!b && /موسيقى الأسئلة: مفعّلة/.test(b.textContent); }), 'the leader sees the music switch, on by default');
  ok(await B.evaluate(() => !document.querySelector('[data-act=mutoggle]')), 'other players do not');
  await A.tap('[data-act=start]');
  await until(() => window.__host.state().ph === 'show' || window.__host.state().ph === 'open'); await until(() => window.__host.mus.mode() === 'think');
  ok(true, 'the thinking groove starts with the question');
  await T.waitPh(host, 'open'); const t0 = await host.evaluate(() => window.__host.ac().currentTime); await T.sleep(700);
  ok(await host.evaluate(t => window.__host.ac().currentTime > t + 0.4, t0), 'the audio clock is running');
  await A.waitForSelector('.buzz.on'); await A.tap('.buzz'); await T.waitPh(host, 'ans'); await until(() => window.__host.mus.mode() === 'ans');
  ok(true, 'the suspense pulse while the holder answers');
  await A.waitForSelector('.popt'); let s = await st(); await A.tap('.popt[data-v="' + s.qs[s.qi].ok + '"]'); await T.waitPh(host, 'reveal'); await until(() => window.__host.mus.mode() === '');
  ok(true, 'silence when the answer is shown');
  await T.waitPh(host, 'open'); await until(() => window.__host.mus.mode() === 'think'); ok(true, 'back for the next question');
  await A.tap('[data-act=pause]'); await until(() => window.__host.state().paused === 1 && window.__host.mus.mode() === ''); ok(true, 'silent while paused');

  console.log('2. the leader can switch it off and on');
  await A.waitForSelector('[data-act=mutoggle]'); await A.tap('[data-act=mutoggle]'); await until(() => window.__host.state().mu === 0);
  await A.waitForFunction(() => { const b = document.querySelector('[data-act=mutoggle]'); return b && /موسيقى الأسئلة: معطلة/.test(b.textContent); }); ok(true, 'the switch on the pause screen turns it off and says so');
  await A.tap('[data-act=resume]'); await T.waitPh(host, 'open'); await T.sleep(400); ok(await mode() === '', 'no music in an open question once switched off');
  await host.keyboard.press('m'); await until(() => window.__host.state().mu === 1 && window.__host.mus.mode() === 'think'); ok(true, 'the M key on the display turns it on again, at once');
  ok(await host.evaluate(() => window.__host.mus.errs()) === 0, 'no scheduling errors');

  console.log('3. offline render of each texture');
  await A.tap('[data-act=pause]'); await until(() => window.__host.state().paused === 1 && window.__host.mus.mode() === '');      // the live game must not schedule notes into the offline renders
  const R = await host.evaluate(async () => {
    const sr = 44100, M = window.__host.mus, steps = 128, dur = steps * M.STEP + 0.6, out = {}, live = window.__host.ac();
    for (const [name, m, u] of [['think', 'think', 0], ['hurry', 'think', 1], ['ans', 'ans', -1]]) {
      const render = async () => { const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, off = new C(1, Math.ceil(dur * sr), sr); window.__host.ac(off);
        for (let i = 0; i < steps; i++) M.raw(m, i % 64, 0.05 + i * M.STEP, u < 0 ? i / steps : u); return (await off.startRendering()).getChannelData(0); };
      const d = await render(), d2 = await render(); let peak = 0, sum = 0, hi = 0, prev = 0, diff = 0;       // twice: the music has no random part, so both renders must agree
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]), x = Math.abs(d[i] - d2[i]); if (a > peak) peak = a; if (x > diff) diff = x; sum += d[i] * d[i]; hi += (d[i] - prev) * (d[i] - prev); prev = d[i]; }
      const pcm = new Int16Array(d.length); for (let i = 0; i < d.length; i++) pcm[i] = Math.max(-32767, Math.min(32767, Math.round(d[i] * 32767)));
      let bin = ''; const u8 = new Uint8Array(pcm.buffer); for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
      out[name] = { peak, rms: Math.sqrt(sum / d.length), bright: Math.sqrt(hi / d.length), secs: d.length / sr, diff, b64: btoa(bin) };
    }
    window.__host.ac(live); return out;
  });
  for (const k of Object.keys(R)) {
    const r = R[k], pcm = Buffer.from(r.b64, 'base64'), h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(88200, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
    fs.writeFileSync(path.join(__dirname, 'shots', 'music-' + k + '.wav'), Buffer.concat([h, pcm]));
    console.log('   ' + k + ': ' + r.secs.toFixed(1) + ' s, peak ' + r.peak.toFixed(2) + ', rms ' + r.rms.toFixed(3) + ', brightness ' + r.bright.toFixed(4));
    ok(r.peak > 0.15 && r.peak < 0.75, k + ' is audible and leaves room for the game sounds on top (peak ' + r.peak.toFixed(2) + ')');
    ok(r.diff < 1e-5, k + ' comes out the same in every render (largest difference between two renders ' + r.diff.toExponential(1) + ')');
  }
  ok(R.hurry.bright > R.think.bright * 1.1, 'the last seconds add faster, brighter hits');
  ok(R.ans.rms < R.think.rms, 'the answer pulse is sparser than the groove');
  ok(T.errors.length === 0, 'no page errors: ' + JSON.stringify(T.errors));
  console.log(pass + ' passed, ' + fail + ' failed');
  await T.stop(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
