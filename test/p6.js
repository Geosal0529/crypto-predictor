// preview.6 end to end, real pages over the local relays: the leader's time settings, the question mix, the golden card and question,
// the buzzer's name clear of the picture, and no letter questions. Run: node test/p6.js
const { setup } = require('./lib');
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + name); } };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
(async () => {
  const FAST = 4;
  const T = await setup({ fast: FAST, lens: 'm:2.2.3.3' });
  const host = await T.host({ width: 1280, height: 720 });
  const st = () => T.st(host), room = (await st()).room;
  const p1 = await T.player(room, 'ليلى'), p2 = await T.player(room, 'سامي', { width: 360, height: 640 }), p3 = await T.player(room, 'تيتا');
  await host.waitForFunction(() => window.__host.state().players.length === 3);
  await T.sleep(600);
  const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent : null; }, sel);
  const has = (p, sel) => p.evaluate(s => !!document.querySelector(s), sel);

  console.log('1) the leader chooses the times and the mix before the game');
  let s = await st();
  ok(s.qt === 30 && s.ta === 5 && s.mix === 'mix', 'defaults: question 30 s, answer 5 s, mixed questions (' + s.qt + '/' + s.ta + '/' + s.mix + ')');
  ok(await has(p1, '.cfgp') && !(await has(p2, '.cfgp')) && !(await has(p3, '.cfgp')), 'only the leader\'s phone shows the settings');
  ok((await txt(host, '.cfg')).replace(/\s+/g, ' ').includes('وقت السؤال') && (await host.evaluate(() => [].map.call(document.querySelectorAll('.cfg .cf:not(.who):not(.ag) b'), b => b.textContent).join('/'))) === '30/5', 'the display shows them: 30 and 5');
  const tap = async (k, dir) => { await p1.click(`[data-act=cfg][data-v^="${k}:"]:not([disabled]) >> nth=${dir > 0 ? 1 : 0}`); await T.sleep(250); };
  await tap('qt', 1); await tap('qt', 1); await tap('at', -1); await tap('at', -1);
  s = await st(); ok(s.qt === 40 && s.ta === 3, 'two taps each way: question 40 s, answer 3 s (' + s.qt + '/' + s.ta + ')');
  ok(!(await p1.evaluate(() => { const b = document.querySelectorAll('[data-act=cfg][data-v^="at:"]')[0]; return b.disabled; })) === false, 'at the lower limit the minus button is switched off');
  for (let i = 0; i < 2; i++) await tap('qt', 1);
  s = await st(); ok(s.qt === 50, 'the question time goes up to 50 s (' + s.qt + ')');
  // since preview.15 the plus button at 50 s is not switched off: it leads to «بلا وقت» (what that does is checked in test/notime.js), and minus leads back to 50 s
  const qrow = () => p1.evaluate(() => { const r = document.querySelector('.cfgp .cfr'), b = r.querySelectorAll('button'); return { t: r.textContent, minus: b[0].getAttribute('data-v') + (b[0].disabled ? ' off' : ''), plus: (b[1].getAttribute('data-v') || '') + (b[1].disabled ? ' off' : '') }; });
  let qr = await qrow(); ok(qr.plus === 'nt:1' && qr.minus === 'qt:45', 'and its plus button there leads on to «بلا وقت» (' + qr.plus + ')');
  await p1.click('.cfgp [data-v="nt:1"]'); await T.sleep(300); s = await st(); qr = await qrow();
  ok(s.nt === 1 && s.qt === 50 && /بلا وقت/.test(qr.t) && qr.plus === ' off' && qr.minus === 'nt:0', '«بلا وقت»: chosen, the plus button is switched off there, minus leads back, and the 50 s are kept');
  await p1.click('.cfgp [data-v="nt:0"]'); await T.sleep(300); s = await st(); qr = await qrow();
  ok(s.nt === 0 && s.qt === 50 && qr.plus === 'nt:1', 'minus: 50 s again');
  // a player who is not the leader cannot change them, even with a hand-made message
  await p2.evaluate(() => window.__player && window.__player.send && window.__player.send({ t: 'c', cmd: 'qt', arg: 15 }));
  await T.raw('mq2/' + room + '/c', { key: 'x'.repeat(20), t: 'c', cmd: 'qt', arg: 15 });
  await T.sleep(400); s = await st(); ok(s.qt === 50, 'a control message from someone else changes nothing');
  await host.click('[data-c=qt][data-v="45"]'); await host.click('[data-c=qt][data-v="40"]'); await host.click('[data-c=qt][data-v="35"]'); await host.click('[data-c=qt][data-v="30"]'); await host.click('[data-c=qt][data-v="25"]'); await host.click('[data-c=qt][data-v="20"]');
  await T.sleep(300); s = await st(); ok(s.qt === 20, 'the display itself can change them by touch or mouse (20 s)');
  await T.sleep(400); ok((await p1.evaluate(() => document.querySelector('.cfr b').textContent)).indexOf('20') === 0, 'the leader\'s phone follows');
  const cfg = await host.evaluate(() => JSON.parse(localStorage.getItem('mq2.cfg')));
  ok(cfg && cfg.qt === 20 && cfg.at === 3 && cfg.mix === 'mix', 'the choice is kept on the display for the next room: ' + JSON.stringify(cfg));
  // a new room on the same display starts from the kept choice
  { const ctx = host.context(), pg = await ctx.newPage(); await pg.addInitScript(() => { try { localStorage.removeItem('mq2.host'); localStorage.removeItem('mq2.qs'); } catch (e) {} });
    await pg.goto(T.BASE + T.q + '&tv=1'); await pg.waitForFunction(() => window.__host && window.__host.state().room);
    const n = await pg.evaluate(() => { const G = window.__host.state(); return [G.room, G.qt, G.ta, G.mix]; });
    ok(n[0] !== room && n[1] === 20 && n[2] === 3, 'a fresh room opens with question 20 s and answer 3 s: ' + JSON.stringify(n)); await pg.close(); }

  console.log('2) the game: every difficulty in no order, the chosen times really apply, the name band clears the picture');
  ok((await txt(host, '.rules')).includes('سهلها وصعبها بلا ترتيب'), 'the waiting room says that easy and hard questions come in no order');
  await p1.click('[data-act=start]');
  await T.waitPh(host, 'level'); await T.sleep(300);
  ok((await txt(host, '.lvl .n')) === 'تركيز' && (await txt(host, '.lvl')).includes('وقت السؤال 20 ثانية') && (await txt(host, '.lvl')).includes('3 ثوانٍ'), 'stage card: the new stage name and the chosen times');
  ok((await txt(host, '.lvl')).includes('السهل والصعب بلا ترتيب') && !(await txt(host, '.lvl')).includes('أصعب'), 'and it says that easy and hard come in no order, with no word about harder questions');
  s = await st();
  const qs = s.qs, stage = lv => qs.filter(q => q.lv === lv);
  ok(qs.length === 7 && stage(0).length === 2 && stage(1).length === 2 && stage(2).length === 3, 'seven questions in 2 / 2 / 3');
  const deg = t => qs.filter(q => q.pk && !q.gold && q.tr === t).length, bank = qs.filter(q => !q.pk);
  ok(deg(0) === 2 && deg(1) === 1 && deg(2) === 2 && bank.length === 1 && bank[0].dl === 1 && qs.every(q => q.dl === (q.gold ? 3 : q.pk ? q.tr : q.dl)), 'the same questions as before by difficulty (two light, one medium and one bank question from the medium pool, two hard, the golden one); the stage no longer says which');
  ok(qs.filter(q => q.gold).length === 1 && qs.find(q => q.gold).lv === 2 && qs.find(q => q.gold).tr === 3 && qs.indexOf(qs.find(q => q.gold)) >= 5, 'one golden question, a hardest-degree puzzle in the second half of the last stage');
  ok(!qs.some(q => /الحرف (الثالث|الرابع|الخامس)|كم حرفاً في كلمة|كم مرة ورد حرف/.test(q.q)), 'no letter questions');
  // a picture question for the buzz moment
  await T.waitPh(host, ['show', 'open']);
  await host.evaluate(() => { const h = window.__host, G = h.state(), q = h.dev.IQ.gen('count', 0); q.lv = 0; G.qs[G.qi] = q; h.control('mu', 0); });
  await T.waitPh(host, 'open');
  const t0 = Date.now(); s = await st();
  ok(near(s.dur, 20000 / FAST, 5), 'the question is open for the chosen 20 s (' + s.dur * FAST / 1000 + ' s at normal speed)');
  await T.sleep(700);
  await p2.click('.buzz.on'); await T.waitPh(host, 'ans'); const tb = Date.now(); s = await st();
  ok(near(s.dur, 3000 / FAST + 350, 5), 'after the buzz the holder gets the chosen 3 s plus the network grace');
  await T.sleep(180);
  const g = await host.evaluate(() => { const R = e => e.getBoundingClientRect(), sl = document.getElementById('slam'), v = R(document.querySelector('.vis')), q = R(document.querySelector('.qtext')), o = R(document.querySelector('.opts'));
    return { shown: getComputedStyle(sl).display !== 'none', name: sl.textContent, bottom: R(sl).bottom, top: R(sl).top, qTop: q.top, visTop: v.top, visBottom: v.bottom, optTop: o.top, head: R(document.getElementById('top')).bottom }; });
  ok(g.shown && g.name === 'سامي', 'the buzzer\'s name is announced');
  ok(g.bottom <= g.qTop && g.bottom <= g.visTop && g.top === 0 && g.bottom <= g.head + 1, 'in a band over the header: it ends ' + Math.round(g.visTop - g.bottom) + ' px above the picture and never touches the question, the picture or the options');
  await host.screenshot({ path: __dirname + '/shots/p6-buzz-over-picture.png' });
  ok(await host.evaluate(() => { const b = document.getElementById('ban'); return b.textContent.includes('الجواب عند سامي'); }), 'the bottom banner keeps saying whose answer it is');
  // the holder lets the time run out: about 3 s at normal speed
  await T.waitPh(host, ['open', 'reveal'], 20000); const tj = Date.now();
  ok(near(tj - tb, 3000 / FAST + 350, 260), 'the holder\'s time really ends after the chosen 3 s (+grace): ' + (tj - tb) + ' ms at speed ' + FAST);
  s = await st(); ok(s.ph === 'open' && near(s.dur, 10000 / FAST, 5), 'the question reopens for the others (half the question time, ten seconds at least)');
  ok(s.players.find(p => p.n === 'سامي').s === -[100, 200, 300][s.qs[s.qi].lv], 'and the holder who let the time run out at zero is below zero by the value of the stage: ' + s.players.find(p => p.n === 'سامي').s);
  await p1.click('.buzz.on'); await T.waitPh(host, 'ans'); s = await st(); await p1.click(`[data-act=ans][data-v="${s.qs[s.qi].ok}"]`);
  await T.waitPh(host, 'reveal'); void t0;

  console.log('3) reveal with an explanation, then on to the golden card');
  const play = async (who, right = true) => { await T.waitPh(host, 'open', 60000); await T.sleep(150); await who.click('.buzz.on'); await T.waitPh(host, 'ans'); const x = await st(), q = x.qs[x.qi]; await T.sleep(600); await who.click(`[data-act=ans][data-v="${right ? q.ok : (q.ok + 1) % 4}"]`); return q; };
  let seenWhy = 0, golden = null, card = null;
  // what the break between stages and the next stage cards say, picked up while waiting for the next question
  const said = { board: '', lv1: '', lv2: '' };
  const watch = async () => { for (let k = 0; k < 2000; k++) { const x = await st();
    if (x.ph === 'board' && !said.board) said.board = await txt(p2, '#bd');
    if (x.ph === 'level' && !x.gi) { const lv = x.qs[x.qi + 1].lv; if (!said['lv' + lv]) said['lv' + lv] = await txt(host, '.lvl'); }
    if (x.ph === 'open' || x.ph === 'end' || (x.ph === 'level' && x.gi)) return; await T.sleep(40); } };
  for (let i = 0; i < 8 && !golden; i++) {
    await watch();
    await host.waitForFunction(() => { const G = window.__host.state(); return G.ph === 'open' || G.ph === 'end' || (G.ph === 'level' && G.gi === 1); }, null, { timeout: 60000, polling: 30 });
    s = await st();
    if (s.ph === 'end') break;
    if (s.ph === 'level') {
      await T.sleep(250);
      card = { host: await txt(host, '.lvl.gold'), frame: await has(host, '.stage.gold'), phone: await txt(p2, '#bd'), n: s.qi + 2 };
      await host.screenshot({ path: __dirname + '/shots/p6-gold-card.png' }); await p2.screenshot({ path: __dirname + '/shots/p6-gold-card-phone.png' });
      await T.waitPh(host, 'open', 30000); golden = await st();
      break;
    }
    const q = await play(i % 2 ? p3 : p1);
    await T.waitPh(host, 'reveal'); await T.sleep(200);
    if (q.why) { const t = await txt(host, '.qtext') + ' ' + ((await txt(host, '.why')) || ''); if (t.includes(q.why)) seenWhy++; else ok(false, 'explanation missing on reveal for ' + q.pk); }
  }
  ok(seenWhy >= 1, 'a generated question shows its short explanation when the answer is revealed (' + seenWhy + ' seen)');
  ok(said.board.includes('قيمة الأسئلة القادمة أعلى') && !said.board.includes('أصعب'), 'between stages the phone speaks of a higher value, not of harder questions: "' + said.board.replace(/\s+/g, ' ').slice(0, 70) + '"');
  ok(said.lv1.includes('القيمة ارتفعت') && said.lv1.includes('بلا ترتيب') && said.lv2.includes('أعلى قيمة') && !/أصعب/.test(said.lv1 + said.lv2), 'the cards of the second and third stage speak of value only');
  ok(card && card.host.includes('السؤال الذهبي') && card.host.includes('1000') && card.host.includes('300') && card.frame, 'the display announces the golden question on a card of its own, in a golden frame');
  ok(card && card.host.includes('45 ثانية'), 'the card says how long it stays open: 45 s for a 20 s question time');
  ok(card && card.phone.includes('السؤال الذهبي') && card.phone.includes('1000'), 'phones show the card too');
  const gq = golden.qs[golden.qi];
  ok(gq.gold === 1 && gq.tr === 3 && near(golden.dur, 45000 / FAST, 5), 'the golden question is open 45 s (one and a half times the question time, 45 s at least): ' + golden.dur * FAST / 1000);
  await T.sleep(300);
  ok(await has(host, '.stage.gold') && await has(host, '.qcard.gold .chip.star') && (await txt(host, '#ban')).includes('الذهبي'), 'golden frame, badge and banner stay during the question');
  ok(await has(p3, '.mid.gd') && (await txt(p3, '.zb .note')).includes('ذهبي'), 'phones mark it golden as well');
  await host.screenshot({ path: __dirname + '/shots/p6-gold-open.png' }); await p3.screenshot({ path: __dirname + '/shots/p6-gold-open-phone.png' });
  const before = (await st()).players.map(p => [p.n, p.s]);
  await p2.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(600); await p2.click(`[data-act=ans][data-v="${(gq.ok + 1) % 4}"]`);
  await T.waitPh(host, 'open'); s = await st();
  const lost = before.find(p => p[0] === 'سامي')[1] - s.players.find(p => p.n === 'سامي').s;
  ok(lost === 300, 'a wrong golden answer costs the stage value, 300, whatever the player has (he had ' + before.find(p => p[0] === 'سامي')[1] + '): ' + lost);
  await p3.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(600); const b3 = (await st()).players.find(p => p.n === 'تيتا').s; await p3.click(`[data-act=ans][data-v="${gq.ok}"]`);
  await T.waitPh(host, 'reveal'); s = await st();
  ok(s.ev[s.ev.length - 1].d === 1000 && s.players.find(p => p.n === 'تيتا').s - b3 >= 1000, 'a right one earns 1000');
  await T.sleep(300); ok(await has(host, '.stage.gold'), 'the frame stays until the reveal ends');
  await T.waitPh(host, ['show', 'open', 'end', 'board'], 60000); await T.sleep(200);
  ok(!(await has(host, '.stage.gold')), 'and goes with the next screen');

  console.log('4) intelligence-only mix');
  await host.evaluate(() => window.__host.control('end')); await T.waitPh(host, 'end'); await T.sleep(300);
  await p1.click('[data-act=lobby]'); await T.waitPh(host, 'lobby'); await T.sleep(300);
  await p1.click('[data-act=cfg][data-v="mix:iq"]'); await T.sleep(400);
  s = await st(); ok(s.mix === 'iq' && (await txt(host, '.rules')).includes('كل الأسئلة ذكاء'), 'the leader switches to intelligence only, and the display says so');
  await p1.click('[data-act=start]'); await T.waitPh(host, 'level'); s = await st();
  ok(s.qs.length === 7 && s.qs.every(q => q.pk || q.lg) && s.qs.filter(q => q.pk).length >= 6, 'every question is generated (a written thinking riddle at most in the last stage)');
  ok(new Set(s.qs.filter(q => q.pk).map(q => q.pk)).size === s.qs.filter(q => q.pk).length, 'no pattern twice in the game');

  console.log('5) a memory question: the thing to memorise first, the options only when the buzzers open');
  await host.evaluate(() => { const h = window.__host, G = h.state(), q = h.dev.IQ.gen('memShapes', 0); q.lv = 0; G.qs[1] = q; });
  await play(p1); await T.waitPh(host, 'reveal');
  await host.waitForFunction(() => { const G = window.__host.state(); return G.ph === 'show' && G.qi === 1; }, null, { timeout: 60000, polling: 30 }); await T.sleep(250);
  s = await st(); const mq = s.qs[1];
  ok(s.qi === 1 && mq.pk === 'memShapes' && !!mq.pre && near(s.dur, mq.readMs / FAST, 5), 'the second question is the memory question, shown for its memorising time (' + mq.readMs / 1000 + ' s)');
  const m1 = await host.evaluate(() => ({ opts: document.querySelectorAll('.opts .opt').length, vis: !!document.querySelector('.vis svg, .vis .fig'), veil: !!document.querySelector('.pzbox.veil'), text: document.querySelector('.qtext').textContent, ban: document.querySelector('#ban .msg').textContent }));
  ok(m1.opts === 0 && m1.vis && !m1.veil && m1.text === mq.pre && m1.ban.includes('احفظوا'), 'while memorising: the picture, the instruction, and no question or options yet');
  const ph1 = await p2.evaluate(() => ({ on: !!document.querySelector('.buzz.on'), live: document.querySelectorAll('.popt').length, slots: [].map.call(document.querySelectorAll('.pgh span'), e => e.textContent).join('|'), text: document.getElementById('bd').innerText }));
  ok(!ph1.on && ph1.live === 0 && ph1.slots === '|||' && ph1.text.includes('احفظ') && mq.o.every(o => !ph1.text.includes(o)), 'phones: buzzer locked, the four option places empty, told to memorise ' + JSON.stringify(ph1));
  ok(!(await p2.evaluate(q => document.body.innerText.includes(q), mq.q)), 'the question itself has not reached the phones yet');
  await host.screenshot({ path: __dirname + '/shots/p6-memory-show.png' });
  await T.waitPh(host, 'open', 30000); await T.sleep(250);
  const m2 = await host.evaluate(() => ({ opts: document.querySelectorAll('.opts .opt').length, veil: !!document.querySelector('.pzbox.veil'), text: document.querySelector('.qtext').textContent }));
  ok(m2.opts === 4 && m2.veil && m2.text === mq.q, 'when the buzzers open: the picture is covered, the question and the four options appear');
  await p2.waitForSelector('.buzz.on'); ok((await p2.locator('.pgh').count()) === 4, 'phones: buzzer on, options pale until someone buzzes');
  await host.screenshot({ path: __dirname + '/shots/p6-memory-open.png' });
  await p2.click('.buzz.on'); await T.waitPh(host, 'ans'); await T.sleep(600); await p2.click(`[data-act=ans][data-v="${mq.ok}"]`); await T.waitPh(host, 'reveal'); await T.sleep(250);
  ok(await host.evaluate(() => !document.querySelector('.pzbox.veil') && !!document.querySelector('.vis')), 'at the reveal the picture comes back');

  console.log('errors:', JSON.stringify(T.errors));
  ok(T.errors.length === 0, 'no page errors');
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  await T.stop();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
