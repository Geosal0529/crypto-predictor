// What the display really plays, taken from the page's own audio output while a game runs:
//   1. the golden fanfare: when it sounds, its notes, its length, its level, and that nothing else sounds with it;
//   2. the chime of a correct answer, for comparison;
//   3. the level of the answer pulse and of the thinking groove as played live (not only in the offline render of test/music.js).
// The page's AudioContext.destination is replaced by a pass-through node that also feeds a recorder, so every sound of the page is captured.
// The recorder runs on the audio thread (an AudioWorklet): it takes every block the page renders, however busy the page's main thread is.
// It counts the blocks it is handed against the frame counter of the audio thread: where the counter has moved on by more than the blocks
// handed over, blocks never reached the recorder, and their place is noted. (The counter is sometimes read before it has moved on, in a
// burst of blocks rendered together; then it catches up. Nothing is lost there: the recording was checked sample by sample at such places.)
// Until preview.9 the recorder was a ScriptProcessor, which runs on the main thread and loses blocks of its own when that thread is busy.
// A recording with a break inside the fanfare says nothing about the fanfare (one block of 128 samples, 2.9 ms, missing in its middle,
// split the measured tones and failed a check in one run of the preview.9 chain), so such a recording is thrown away and the game is recorded
// again, three times at most; what the recorder noted is printed.
// Run: node test/sound.js   (writes test/shots/sound-gold.wav)
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const { setup } = require('./lib');
const FAST = 2, ATTEMPT = +process.env.SOUND_ATTEMPT || 1;
(async () => {
  const T = await setup({ fast: FAST, lens: 'm:1.1.2.2' });
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
  const host = await T.host(), room = (await T.st(host)).room, st = () => T.st(host);
  await host.mouse.click(400, 300);
  await host.waitForFunction(() => window.__host.ac() && window.__host.ac().state === 'running');
  await host.evaluate(async () => {
    const ac = window.__host.ac(), real = ac.destination, tap = ac.createGain();
    const rec = window.__rec = { sr: ac.sampleRate, chunks: [], at: [], osc: [], marks: [], gaps: [], first: 0, late: 0 };
    tap.connect(real); Object.defineProperty(ac, 'destination', { get: () => tap });
    // 4096 samples to a chunk, each chunk with the context time at which it ends. k blocks handed over so far; the frame counter should read
    // first + 128 k. Reading more than ever before: blocks did not reach this node (gaps: [frame, frames missing]). Reading less: the counter
    // had not moved on yet when the block was rendered (late: how many times); the block itself is there.
    const code = 'class Rec extends AudioWorkletProcessor { constructor() { super(); this.buf = new Float32Array(4096); this.n = 0; this.k = 0; this.first = -1; this.max = 0; this.late = 0; this.gaps = []; } ' +
      'process(inputs) { const x = inputs[0] && inputs[0][0]; if (this.first < 0) this.first = currentFrame; const off = currentFrame - (this.first + 128 * this.k); ' +
      'if (off > this.max) { this.gaps.push([currentFrame, off - this.max]); this.max = off; } else if (off < this.max) this.late++; this.k++; ' +
      'for (let i = 0; i < 128; i++) this.buf[this.n++] = x ? x[i] : 0; if (this.n === 4096) { this.port.postMessage({ d: this.buf, end: (this.first + 128 * this.k + this.max) / sampleRate, gaps: this.gaps, first: this.first, late: this.late }); this.buf = new Float32Array(4096); this.n = 0; } return true; } } registerProcessor("rec", Rec);';
    await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'application/javascript' })));
    const node = new AudioWorkletNode(ac, 'rec', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
    node.port.onmessage = e => { rec.chunks.push(e.data.d); rec.at.push(e.data.end); rec.gaps = e.data.gaps; rec.first = e.data.first; rec.late = e.data.late; };
    tap.connect(node); node.connect(real);      // the node writes nothing to its output: it adds silence
    const mk = ac.createOscillator.bind(ac);
    ac.createOscillator = function () { const o = mk(), t = ac.currentTime; Promise.resolve().then(() => rec.osc.push({ t, f: Math.round(o.frequency.value), type: o.type })); return o; };
    let ph = '', gi = 0;
    setInterval(() => { const G = window.__host.state(), k = G.ph + (G.gi ? '+gold' : ''); if (k !== ph) { ph = k; rec.marks.push({ t: ac.currentTime, ph: G.ph, gi: G.gi ? 1 : 0, qi: G.qi, mus: window.__host.mus.mode() }); } }, 10);
  });
  const A = await T.player(room, 'أول'), B = await T.player(room, 'ثاني');
  await host.waitForFunction(() => window.__host.state().players.length === 2);
  await A.tap('[data-act=start]'); await T.waitPh(host, ['show', 'open']); await T.noMem(host);
  let s = await st(); const gIdx = s.qs.findIndex(q => q.gold);
  ok(gIdx === 3, 'the golden question is the last of this short game (index ' + gIdx + ')');

  console.log('1) play up to the golden card');
  let cardSeen = false, cardMus = null;
  for (let i = 0; i < 6; i++) {
    await host.waitForFunction(() => { const G = window.__host.state(); return G.ph === 'open' || (G.ph === 'level' && G.gi); }, null, { timeout: 60000, polling: 20 });
    s = await st();
    if (s.ph === 'level' && s.gi) { cardSeen = true; cardMus = await host.evaluate(() => window.__host.mus.mode()); await T.waitPh(host, 'open', 30000); await T.sleep(600); break; }
    const qi = s.qi; await A.waitForSelector('.buzz.on'); if (i === 1) await T.sleep(3200);          // the second question stays open a while: the groove is recorded on its own
    await A.tap('.buzz'); await T.waitPh(host, 'ans'); await A.waitForSelector('.popt');
    await T.sleep(i === 1 ? 1700 : 500);                                                              // and its answer is held: the answer pulse on its own
    await A.tap('.popt[data-v="' + s.qs[qi].ok + '"]'); await T.waitPh(host, 'reveal');
    await host.waitForFunction(q => { const G = window.__host.state(); return G.qi !== q || G.ph === 'level' || G.ph === 'board'; }, qi, { timeout: 60000, polling: 20 });
  }
  ok(cardSeen, 'the golden card appeared');
  ok(cardMus === '', 'the question music is silent while the card is up (mode "' + cardMus + '")');

  const R = await host.evaluate(() => {
    const r = window.__rec, n = r.chunks.reduce((a, c) => a + c.length, 0), all = new Float32Array(n); let o = 0;
    r.chunks.forEach(c => { all.set(c, o); o += c.length; });
    const u8 = new Uint8Array(all.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
    return { sr: r.sr, at: r.at, osc: r.osc, marks: r.marks, b64: btoa(bin), errs: window.__host.mus.errs(), gaps: r.gaps, first: r.first, late: r.late };
  });
  if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, JSON.stringify({ osc: R.osc, marks: R.marks }));
  const buf = Buffer.from(R.b64, 'base64'), d = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4), sr = R.sr;
  // chunk k (4096 samples) ends at context time at[k]. Where a sound sits in the recording is still found from the sound itself.
  const tOf = i => R.at[Math.floor(i / 4096)] - (4096 - (i % 4096)) / sr;
  const idxNear = t => { let lo = 0, hi = d.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (tOf(m) < t) lo = m + 1; else hi = m; } return lo; };
  const onset = (t, back, fwd, thr) => { const a = Math.max(0, idxNear(t - back)), b = Math.min(d.length - 1, idxNear(t + fwd)); for (let i = a; i < b; i++) if (Math.abs(d[i]) > thr) return i; return -1; };
  const stats = (a, b) => { let peak = 0, sum = 0; for (let i = a; i < b; i++) { const x = Math.abs(d[i]); if (x > peak) peak = x; sum += d[i] * d[i]; } return { peak, rms: Math.sqrt(sum / Math.max(1, b - a)) }; };
  const goertzel = (a, b, f) => { const w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w); let s1 = 0, s2 = 0; for (let i = a; i < b; i++) { const win = 0.5 - 0.5 * Math.cos(2 * Math.PI * (i - a) / (b - a)), s0 = d[i] * win + c * s1 - s2; s2 = s1; s1 = s0; } return Math.sqrt(s1 * s1 + s2 * s2 - c * s1 * s2) / (b - a) * 4; };
  const top = (a, b, lo, hi) => { const out = []; for (let f = lo; f <= hi; f += 2) out.push([f, goertzel(a, b, f)]); const pk = out.filter((x, i) => i > 0 && i < out.length - 1 && x[1] > out[i - 1][1] && x[1] >= out[i + 1][1]).sort((x, y) => y[1] - x[1]); return pk.slice(0, 3); };
  const db = x => 20 * Math.log10(x);
  // level as the ear weighs it (A-weighting): power spectrum of Hann frames, each bin weighted by the A curve
  const fft = (re, im) => { const N = re.length; for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= N; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang); for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } };
  const aW = f => { const f2 = f * f, ra = 12194 * 12194 * f2 * f2 / ((f2 + 20.6 * 20.6) * Math.sqrt((f2 + 107.7 * 107.7) * (f2 + 737.9 * 737.9)) * (f2 + 12194 * 12194)); return ra * 1.2589; };
  const dBA = (a, b) => { const N = 4096; let pw = 0, pa = 0, frames = 0; for (let o = a; o + N <= b; o += N / 2) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = d[o + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); for (let k = 1; k < N / 2; k++) { const e = (re[k] * re[k] + im[k] * im[k]), w = aW(k * sr / N); pw += e; pa += e * w * w; } frames++; } return { a: 10 * Math.log10(pa / frames), z: 10 * Math.log10(pw / frames) }; };
  const sec = n => n / sr;

  console.log('2) the golden fanfare');
  const GOLD = [659, 784, 988, 1319, 523];
  const card = R.marks.find(m => m.ph === 'level' && m.gi), open = R.marks[R.marks.indexOf(card) + 1];      // the question appears: phase 'show'
  const byT = {}; R.osc.forEach(o => { const k = o.t.toFixed(3); (byT[k] = byT[k] || []).push(o); });
  const fan = Object.keys(byT).map(k => byT[k]).filter(g => g.length === 6 && GOLD.every(f => g.some(o => o.f === f)));
  ok(fan.length === 1, 'the six voices of the fanfare were started once, together (' + fan.length + ')');
  const t0 = fan.length ? fan[0][0].t : card.t;
  ok(card && Math.abs(t0 - card.t) < 0.25, 'they start with the golden card: ' + (t0 - card.t).toFixed(3) + ' s from the moment the card shows');
  ok(fan.length && fan[0].filter(o => o.type === 'triangle').map(o => o.f).sort((a, b) => a - b).join() === '659,659,784,988,1319' && fan[0].find(o => o.f === 523).type === 'sine', 'written notes: 659, 784, 988 Hz rising, then 1319 Hz held over 659 and 523 Hz');
  const others = R.osc.filter(o => o.t > t0 + 0.001 && o.t < (open ? open.t : t0 + 2) - 0.05);
  ok(others.length === 0, 'no other sound is started between the fanfare and the question (' + others.length + ' oscillators)');
  const i0 = onset(t0, 0.3, 0.5, 0.01);
  ok(i0 >= 0, 'the fanfare is in the recorded output');
  const stopAt = Math.min(d.length, i0 + Math.round(3 * sr), open ? idxNear(open.t - 0.03) : d.length);
  let last = i0; for (let i = i0; i < stopAt; i++) if (Math.abs(d[i]) > 0.004) last = i;
  const len = sec(last - i0), all = stats(i0, last), seg = (a, b) => [i0 + Math.round(a * sr), i0 + Math.round(b * sr)];
  // Is the recording whole where the fanfare is? A break (samples missing) shows as one step from a sample to the next that is several times
  // the largest step of the notes themselves (about 0.06), and the recorder lists the blocks that never reached it.
  let step = 0, stepAt = 0; for (let i = i0 + 1; i < last; i++) { const x = Math.abs(d[i] - d[i - 1]); if (x > step) { step = x; stepAt = i; } }
  const skipped = R.gaps.filter(g => g[0] > R.first + sr), inFan = skipped.filter(g => g[0] / sr > t0 - 0.3 && g[0] / sr < t0 + len + 0.3);      // before its first second, while it is being connected, a few blocks may pass the recorder by
  if (i0 >= 0 && (step >= 0.12 || inFan.length)) {
    console.log('RECORDING DAMAGED (attempt ' + ATTEMPT + ' of 3): a break ' + sec(stepAt - i0).toFixed(3) + ' s into the fanfare (a step of ' + step.toFixed(3) + ' from one sample to the next; places where blocks did not reach the recorder, inside the fanfare: ' + inFan.length + ', in the whole recording: ' + skipped.length + '). Nothing is measured on it.');
    await T.stop();
    if (ATTEMPT < 3) { const r = spawnSync(process.execPath, [__filename], { stdio: 'inherit', env: Object.assign({}, process.env, { SOUND_ATTEMPT: String(ATTEMPT + 1) }) }); process.exit(r.status === null ? 1 : r.status); }
    console.log('0 passed, 1 failed: three recordings in a row had a break inside the fanfare'); process.exit(1);
  }
  const notes = [[0.02, 0.14, 659], [0.17, 0.29, 784], [0.32, 0.44, 988], [0.50, 1.1, 1319]].map(([a, b, f]) => { const [x, y] = seg(a, b), t = top(x, y, 300, 3000)[0]; return { want: f, got: t[0], amp: t[1], st: stats(x, y) }; });
  notes.forEach((n, i) => ok(Math.abs(n.got - n.want) <= n.want * 0.015, 'note ' + (i + 1) + ' is heard at ' + n.got + ' Hz (written ' + n.want + ')'));
  // tones under the held note: only those within 30 dB of the strongest one there count (the third-largest ripple of the analysis window is not a tone)
  const [cx, cy] = seg(0.50, 1.1), lowPk = top(cx, cy, 300, 800), lows = lowPk.filter(x => x[1] >= lowPk[0][1] * 0.0316).map(x => x[0]).sort((a, b) => a - b);
  ok(lows.some(f => Math.abs(f - 523) <= 8) && lows.some(f => Math.abs(f - 659) <= 8), 'the held note rings over 523 and 659 Hz: heard ' + lows.join(' and ') + ' Hz');
  ok(lows.length === 2, 'and over nothing else between 300 and 800 Hz: ' + lows.length + ' tones there within 30 dB of the strongest (the next ripple is ' + (lowPk[2] ? db(lowPk[2][1] / lowPk[0][1]).toFixed(0) + ' dB' : 'absent') + ')');
  ok(len > 1.3 && len < 2.2, 'it lasts ' + len.toFixed(2) + ' s above -48 dB');
  ok(all.peak > 0.3 && all.peak < 0.7, 'peak ' + all.peak.toFixed(3) + ' (' + db(all.peak).toFixed(1) + ' dBFS): strong, and below full scale');
  ok(step < 0.12 && inFan.length === 0, 'the recording of the fanfare is whole: the largest step from one sample to the next is ' + step.toFixed(3) + ' (the notes themselves step by up to about 0.06), and every block of it reached the recorder' + (ATTEMPT > 1 ? '; recording number ' + ATTEMPT : ''));
  console.log('   recorder: ' + sec(d.length).toFixed(1) + ' s of the game recorded on the audio thread; places after its first second where blocks did not reach it: ' + skipped.length + (skipped.length ? ' (' + skipped.reduce((a, g) => a + g[1], 0) / 128 + ' blocks of 128 samples)' : '') + '; blocks rendered before the frame counter had moved on: ' + R.late);
  const tail = stats(Math.max(i0, stopAt - Math.round(0.15 * sr)), stopAt);
  ok(tail.peak < 0.004, 'it has died away before the question appears (level ' + tail.peak.toFixed(4) + ')');
  const before = stats(Math.max(0, i0 - Math.round(0.25 * sr)), i0 - Math.round(0.02 * sr));
  console.log('   starts ' + (t0 - card.t).toFixed(3) + ' s after the card; length ' + len.toFixed(2) + ' s; peak ' + all.peak.toFixed(3) + '; rms ' + all.rms.toFixed(3) + ' (' + db(all.rms).toFixed(1) + ' dBFS); level just before it ' + before.peak.toFixed(4));
  console.log('   notes heard: ' + notes.map(n => n.got + ' Hz').join(', ') + ' over ' + lows.join(' and ') + ' Hz');

  console.log('3) compared with the other sounds of the same game');
  const okEv = Object.keys(byT).map(k => byT[k]).filter(g => [523, 659, 784].every(f => g.some(o => o.f === f && o.type === 'triangle')) && !g.some(o => o.f === 988));
  ok(okEv.length >= 1, 'the chime of a correct answer was played (' + okEv.length + ' times)');
  let chime = null;
  const shift = i0 - idxNear(t0);                                 // samples between a sound's start time and where it sits in the recording
  const at = t => idxNear(t) + shift;
  if (okEv.length) { const e = okEv[okEv.length - 1][0].t, j = at(e + 0.09); chime = stats(j, at(e + 0.54)); }      // from 90 ms in: the music has faded out by then
  const head = stats(i0 + Math.round(0.09 * sr), i0 + Math.round(0.54 * sr));
  ok(chime && head.rms > chime.rms * 1.3 && head.peak > chime.peak * 1.3, 'louder than the correct-answer chime over the same span: rms ' + head.rms.toFixed(3) + ' against ' + (chime ? chime.rms.toFixed(3) : '?') + ', peak ' + head.peak.toFixed(3) + ' against ' + (chime ? chime.peak.toFixed(3) : '?') + '; and ' + len.toFixed(2) + ' s long against 0.54 s');
  const win = ph => { const m = R.marks.filter(x => x.ph === ph && x.qi === 1)[0]; if (!m) return null; const nx = R.marks[R.marks.indexOf(m) + 1], a = at(m.t + 0.35), b = at(nx.t - 0.1); return b - a > sr ? Object.assign({ secs: sec(b - a) }, stats(a, b)) : null; };
  const think = win('open'), ans = win('ans');
  ok(think && think.peak > 0.15 && think.peak < 0.8, 'the thinking groove as played live (' + (think ? think.secs.toFixed(1) : '?') + ' s): peak ' + (think ? think.peak.toFixed(3) : '?') + ', rms ' + (think ? think.rms.toFixed(3) : '?'));
  ok(ans && ans.peak > 0.1 && ans.peak < 0.8, 'the answer pulse as played live (' + (ans ? ans.secs.toFixed(1) : '?') + ' s): peak ' + (ans ? ans.peak.toFixed(3) : '?') + ', rms ' + (ans ? ans.rms.toFixed(3) : '?'));
  const body = stats(i0, i0 + Math.round(1.2 * sr)), fa = dBA(i0, i0 + Math.round(1.2 * sr)), ta = think ? dBA(at(R.marks.filter(x => x.ph === 'open' && x.qi === 1)[0].t + 0.35), at(R.marks.filter(x => x.ph === 'ans' && x.qi === 1)[0].t - 0.1)) : null;
  const aa = ans ? dBA(at(R.marks.filter(x => x.ph === 'ans' && x.qi === 1)[0].t + 0.35), at(R.marks.filter(x => x.ph === 'reveal' && x.qi === 1)[0].t - 0.1)) : null;
  ok(think && body.rms >= think.rms, 'the fanfare is not below the music in plain level: rms ' + body.rms.toFixed(3) + ' over its first 1.2 s against ' + (think ? think.rms.toFixed(3) : '?') + ' (' + db(body.rms / (think ? think.rms : 1)).toFixed(1) + ' dB)');
  console.log('   plain level: fanfare rms ' + body.rms.toFixed(3) + ' over its first 1.2 s, thinking groove rms ' + (think ? think.rms.toFixed(3) : '?') + ' (' + (think ? db(body.rms / think.rms).toFixed(1) : '?') + ' dB), groove peak ' + (think ? think.peak.toFixed(3) : '?') + ', answer pulse peak ' + (ans ? ans.peak.toFixed(3) : '?'));
  console.log('   ear-weighted level: fanfare ' + fa.a.toFixed(1) + ', thinking groove ' + (ta ? ta.a.toFixed(1) : '?') + ', answer pulse ' + (aa ? aa.a.toFixed(1) : '?') + ' (dB, same scale); chime rms ' + (chime ? chime.rms.toFixed(3) : '?') + ', peak ' + (chime ? chime.peak.toFixed(3) : '?'));
  ok(ta && fa.a - ta.a >= 6, 'and clearly louder as the ear weighs it (A-weighted): ' + (ta ? (fa.a - ta.a).toFixed(1) : '?') + ' dB above the thinking groove, ' + (aa ? (fa.a - aa.a).toFixed(1) : '?') + ' dB above the answer pulse');
  let clip = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) >= 0.999) clip++;
  ok(clip === 0, 'nothing in the whole recording reaches full scale (' + clip + ' samples; ' + sec(d.length).toFixed(1) + ' s recorded)');
  ok(R.errs === 0 && T.errors.length === 0, 'no scheduling or page errors: ' + JSON.stringify(T.errors));

  const a = Math.max(0, i0 - Math.round(0.2 * sr)), b = Math.min(d.length, i0 + Math.round(2.4 * sr)), pcm = Buffer.alloc((b - a) * 2), h = Buffer.alloc(44);
  for (let i = a; i < b; i++) pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(d[i] * 32767))), (i - a) * 2);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(__dirname, 'shots', 'sound-gold.wav'), Buffer.concat([h, pcm]));
  console.log(pass + ' passed, ' + fail + ' failed');
  await T.stop(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
