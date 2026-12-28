// A whole game of the real length on the real pages, once for each kind of game ("intelligence and knowledge", "intelligence only"):
// three phones play every question (one of them is wrong every time it is its turn, and ends far below zero), one question is left
// without a buzz, and the display's own list of questions is checked for the
// order: every stage holds light, medium and hard questions, no two generated questions of one family back to back, the golden question
// in the second half of the last stage. Run: node test/fullgame.js [s|m|l] [mix|iq]   (default: s, both kinds; about two minutes per short game)
const { setup } = require('./lib');
const LEN = process.argv[2] || 's', KINDS = process.argv[3] ? [process.argv[3]] : ['mix', 'iq'];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL: ' + m); } };
const log = m => console.log(m);
(async () => {
  const FAST = 3;
  const T = await setup({ fast: FAST });                     // the real rules and the real lengths
  const host = await T.host({ width: 1280, height: 720 });
  const hs = () => T.st(host);
  const until = (fn, arg, timeout = 60000) => host.waitForFunction(fn, arg, { timeout, polling: 20 });
  const build = p => p.evaluate(() => document.querySelector('meta[name=build]').content);
  const press = p => p.evaluate(() => { const x = document.querySelector('.buzz'); if (x) x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
  const by = (s, n) => s.players.find(p => p.n === n);
  const sums = s => { const m = {}; s.led.forEach(e => { m[e.id] = (m[e.id] || 0) + e.d; }); return m; };
  const ledgerOK = s => { const m = sums(s); return s.players.every(p => (m[p.id] || 0) === p.s) && new Set(s.led.map(e => e.k)).size === s.led.length; };
  const plain = t => t.replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '').trim();
  const key = s => s.qi + '.' + (s.rp || 0) + ':' + s.att;
  const ids = s => s.qs.map(q => q.id + '|' + q.q).join('\n');
  // the buzzers open on a question (or on a new attempt at it) that was not handled yet
  let seen = '';
  const nextOpen = async () => {
    await until(k => { const g = window.__host.state(); return g.ph === 'end' || (g.ph === 'open' && !g.paused && (g.qi + '.' + (g.rp || 0) + ':' + g.att) !== k); }, seen, 150000);
    const s = await hs(); if (s.ph !== 'end') seen = key(s); return s;
  };
  // one player buzzes and answers; resolves to the state once the answer is judged, or to null if the buzz was not taken
  const answer = async (p, name, right) => {
    let s = await hs(); const k = key(s), pid = by(s, name).id;
    try { await p.waitForFunction(([n, rp, a]) => { const S = window.__player && window.__player.state(); return S && S.ph === 'open' && S.n === n && (S.rp || 0) === rp && (S.a || 0) === a; }, [s.qi + 1, s.rp || 0, s.att], { timeout: 3000, polling: 20 }); } catch (e) { return null; }
    await press(p);
    try { await until(([k, pid]) => { const g = window.__host.state(); return g.ph === 'ans' && g.who === pid && (g.qi + '.' + (g.rp || 0) + ':' + g.att) === k; }, [k, pid], 2500); } catch (e) { return null; }
    s = await hs(); const q = s.qs[s.qi]; let pick = q.ok;
    if (!right) for (let i = 0; i < 4; i++) if (i !== q.ok && s.x.indexOf(i) < 0) { pick = i; break; }
    await p.waitForSelector('.popt', { timeout: 6000 }); await p.click('.popt[data-v="' + pick + '"]');
    await until(k => { const g = window.__host.state(); return g.ph !== 'ans' || (g.qi + '.' + (g.rp || 0) + ':' + g.att) !== k; }, k, 8000);
    return hs();
  };

  let s = await hs(); const room = s.room;
  const A = await T.player(room, 'ليلى'), B = await T.player(room, 'سامي'), C = await T.player(room, 'تيتا');
  await until(() => window.__host.state().players.length === 3);
  await A.click('[data-act=len][data-v=' + LEN + ']'); await until(l => window.__host.state().len === l, LEN);
  const turn = [[A, 'ليلى'], [C, 'تيتا'], [B, 'سامي']];
  let first = true;
  for (const mix of KINDS) {
    log('a whole game, ' + (mix === 'mix' ? 'intelligence and knowledge' : 'intelligence only') + ', length ' + LEN);
    if (!first) { await A.click('[data-act=lobby]'); await T.waitPh(host, 'lobby'); await T.sleep(300); }
    if ((await hs()).mix !== mix) { await A.click('[data-act=cfg][data-v="mix:' + mix + '"]'); await until(m => window.__host.state().mix === m, mix); await T.sleep(300); }
    ok((await host.evaluate(() => document.querySelector('.rules').textContent)).includes('بلا ترتيب'), 'the waiting room says that easy and hard questions come in no order');
    await A.click('[data-act=start]'); await T.waitPh(host, 'level');
    s = await hs(); const gid = s.gid, n = s.qs.length;
    const d = await host.evaluate(() => { const h = window.__host, QB = h.dev.QB; return h.state().qs.map(q => ({ lv: q.lv, d: QB.dif(q), pk: q.pk || '', fam: q.fam || '', gold: q.gold ? 1 : 0, hide: q.hide ? 1 : 0 })); });
    const st = lv => d.filter(x => x.lv === lv), size = [0, 1, 2].map(lv => st(lv).length);
    log('   stages ' + size.join(' + ') + '; difficulty of each question (3 = golden): ' + [0, 1, 2].map(lv => st(lv).map(x => x.d).join('')).join(' | '));
    log('   generated ' + d.filter(x => x.pk).length + ', bank ' + d.filter(x => !x.pk).length + '; bank questions in the stages: ' + [0, 1, 2].map(lv => st(lv).filter(x => !x.pk).length).join(' / '));
    ok(n === size[0] + size[1] + size[2] && d.every((x, i) => !i || x.lv >= d[i - 1].lv), n + ' questions in three stages, in order');
    ok([0, 1, 2].every(lv => [0, 1, 2].every(k => st(lv).some(x => x.d === k))), 'every stage holds light, medium and hard questions');
    // the next two are measured over hundreds of games in bank.test.js (section 8); one place in a single game is not a failure here
    const famPairs = d.filter((x, i) => i && x.pk && d[i - 1].pk && x.fam === d[i - 1].fam && x.lv === d[i - 1].lv).length;
    const bank3 = d.filter((x, i) => i > 1 && !x.pk && !d[i - 1].pk && !d[i - 2].pk && x.lv === d[i - 2].lv).length;
    ok(famPairs <= 1, 'two generated questions of one family back to back: ' + famPairs + ' places');
    ok(bank3 <= 1, 'three bank questions in a row: ' + bank3 + ' places');
    let run = 1, longest = 1; for (let i = 1; i < d.length; i++) { if (d[i].lv === d[i - 1].lv && d[i].d === d[i - 1].d) { run++; longest = Math.max(longest, run); } else run = 1; }
    ok(longest <= 4, 'at most four questions of one difficulty in a row (' + longest + ')');
    const gi = d.findIndex(x => x.gold), g0 = size[0] + size[1];
    ok(d.filter(x => x.gold).length === 1 && gi - g0 >= Math.ceil((size[2] - 1) / 2), 'one golden question, in the second half of the last stage (question ' + (gi + 1) + ' of ' + n + ')');
    ok(new Set(d.filter(x => x.pk).map(x => x.pk)).size === d.filter(x => x.pk).length, 'no pattern twice');
    if (mix === 'iq') ok(d.filter(x => !x.pk).length <= Math.ceil(n * 0.07), 'all generated but a few written thinking riddles');
    // play it: every question is answered by the phones in turn; the fifth question gets no buzz once.
    // سامي never knows: whenever it is his turn he buzzes first and answers wrongly, and one of the others takes the question
    let maxQi = -1, back = 0, k = 0, silentDone = 0, goldPts = 0, stuck = 0, wrongN = 0, banned = 0, expB = 0, exact = 0; seen = '';
    for (;;) {
      s = await nextOpen(); if (s.ph === 'end') break;
      if (s.qi < maxQi) back++; maxQi = Math.max(maxQi, s.qi);
      if (!silentDone && s.qi === 4 && !s.rp) {
        const q0 = s.qs[4];
        await until(() => { const g = window.__host.state(); return g.qi === 4 && (g.rp || 0) === 1 && g.ph === 'open'; }, null, 90000);
        s = await hs(); seen = key(s); silentDone = 1;
        const q1 = s.qs[4], dd = await host.evaluate(([a, b]) => { const QB = window.__host.dev.QB; return [QB.dif(a), QB.dif(b)]; }, [q0, q1]);
        ok(q1.q !== q0.q && q1.lv === q0.lv && !!q1.pk === !!q0.pk && dd[0] === dd[1], 'a question nobody buzzed on is replaced under its number by one of its kind and difficulty (' + dd.join(' and ') + ')');
      }
      const q = s.qs[s.qi]; let r = null;
      if (turn[k % 3][1] === 'سامي') {
        const w = await answer(B, 'سامي', false);
        if (w) { wrongN++; expB -= q.pts || [100, 200, 300][q.lv]; if (by(w, 'سامي').s === expB) exact++; s = w; seen = key(w); } else banned++;      // null: his first buzz is not taken while he is banned
      }
      for (let j = 0; j < 3 && !r; j++) { const [p, name] = turn[(k + j) % 3]; if (name === 'سامي') continue; r = await answer(p, name, true); if (r && q.gold) goldPts = by(r, name).s - by(s, name).s; }
      if (!r) stuck++;
      k++;
    }
    s = await hs();
    ok(s.ph === 'end' && s.qi === n - 1 && back === 0 && stuck === 0, 'the game is played to its end: ' + n + ' questions, the number never went back, every question was answered');
    ok(silentDone === 1 && s.sw === 1, 'one question was replaced');
    ok(goldPts >= 1000, 'the golden question was answered for ' + goldPts + ' points');
    ok(ledgerOK(s), 'every score equals its ledger, no entry twice');
    ok(wrongN >= 6 && exact === wrongN && banned >= 1, 'سامي was wrong ' + wrongN + ' times, each time losing the value of the stage, and ' + banned + ' times his first buzz was not taken because of the ban');
    ok(by(s, 'سامي').s === expB && expB <= -1000, 'he ends the game at ' + by(s, 'سامي').s + ', the sum of what he lost');
    log('   scores: ' + s.players.map(p => p.n + ' ' + p.s).join(', ') + '; سامي wrong ' + wrongN + ' times, his first buzz refused under the ban ' + banned + ' times');
    const win = s.players.slice().sort((a, b) => b.s - a.s)[0];
    ok((await host.evaluate(() => document.body.innerText)).includes(win.n) && win.n !== 'سامي', 'the display shows the winner (' + s.players.map(p => p.n + ' ' + p.s).join(', ') + ')');
    await T.sleep(700);
    const fin = await host.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.brow'), r => { const nm = r.querySelector('.nm'); return [nm.textContent, r.querySelector('.sc').textContent, nm.scrollWidth <= nm.clientWidth + 1, r.querySelector('.bbar').getBoundingClientRect().width]; }));
    ok(fin.length === 3 && fin[2][0] === 'سامي' && fin[2][1] === '\u202a\u2212' + (-expB) + '\u202c' && fin.every(x => x[2]) && fin[2][3] < fin[1][3], 'the final screen lists him last, with the minus before his score, his name whole and the shortest bar');
    await B.waitForSelector('.rli'); await A.waitForSelector('.rli');
    ok((await B.evaluate(() => document.getElementById('bd').textContent)).includes('برصيد \u202a\u2212' + (-expB) + '\u202c نقطة'), 'his phone tells him his score below zero');
    ok(plain(await A.evaluate(() => { const r = document.querySelectorAll('.rli i'); return r[r.length - 1].textContent; })) === '\u2212' + (-expB), 'and the phones of the others show it at the end of their ranking');
    first = false;
  }
  ok(T.errors.length === 0, 'no page errors: ' + T.errors.slice(0, 3).join(' | '));
  await T.stop();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
