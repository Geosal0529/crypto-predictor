// Sensitivity check for the engine tests: break one rule at a time and see whether the unit tests notice.
// A rule whose removal goes unnoticed is either untested or redundant; both are listed at the end.
// Run: node test/mutate.js        (about fifteen minutes)
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const SRC = fs.readFileSync(path.join(__dirname, '../src/engine.js'), 'utf8');

// [name, exact text in engine.js (must occur once), replacement, optional note for a mutation known to be equivalent]
const M = [
  // ----- base rules -----
  ['wrong answer costs nothing', "d = credit(p, -lossOf(q), 'bad');", "d = credit(p, 0, 'bad');"],
  ['wrong answer costs the old flat 50 in every stage', 'function lossOf(q) { return R.wrongLv ? (q.pts || R.pts[q.lv]) : R.wrong; }', 'function lossOf(q) { return R.wrong; }'],
  ['wrong answer on a golden or double question loses its whole prize', 'function lossOf(q) { return R.wrongLv ? (q.pts || R.pts[q.lv]) : R.wrong; }', 'function lossOf(q) { return R.wrongLv ? ptsOf(q) : R.wrong; }'],
  ['the double power doubles the loss too', "d = credit(p, -lossOf(q), 'bad');", "d = credit(p, -lossOf(q) * (G.dbl ? 2 : 1), 'bad');"],
  ['the flat-penalty rule is ignored', 'function lossOf(q) { return R.wrongLv ? (q.pts || R.pts[q.lv]) : R.wrong; }', 'function lossOf(q) { return q.pts || R.pts[q.lv]; }'],
  ['phones are told the old flat loss', "r: [R.wrongLv ? (ph === 'level' ? R.pts[G.qs[G.qi + 1].lv] : inGame() && curQ() ? lossOf(curQ()) : R.pts[0]) : R.wrong,", 'r: [R.wrong,'],
  ['stage card announces the loss of the stage that just ended', "r: [R.wrongLv ? (ph === 'level' ? R.pts[G.qs[G.qi + 1].lv] :", "r: [R.wrongLv ? (ph === 'level' ? R.pts[G.qs[G.qi].lv] :"],
  ['music switch ignored', "else if (cmd === 'mu') { G.mu = arg ? 1 : 0; touch(); }", "else if (cmd === 'mu') { touch(); }"],
  // ----- preview.6: the times chosen before the game, the question mix, the golden card -----
  ['chosen question time ignored', 'function openMs(q) { var ms = G.qt ? G.qt * 1000 : (q.openMs || R.open[q.lv]);', 'function openMs(q) { var ms = (q.openMs || R.open[q.lv]);'],
  ['golden question gets no extra time', 'return q.gold ? Math.max(R.goldMin || 0, Math.round(ms * (R.goldX || 1))) : ms; }', 'return ms; }'],
  ['golden question: the 45-second floor is ignored', 'Math.max(R.goldMin || 0, Math.round(ms * (R.goldX || 1)))', 'Math.round(ms * (R.goldX || 1))'],
  ['golden question: the one-and-a-half factor is ignored', 'Math.max(R.goldMin || 0, Math.round(ms * (R.goldX || 1)))', 'Math.max(R.goldMin || 0, ms)'],
  ['chosen answer time ignored', 'function ansMs(q) { return G.ta ? G.ta * 1000 : (q.ansMs || R.ans[q.lv]); }', 'function ansMs(q) { return (q.ansMs || R.ans[q.lv]); }'],
  ['after a wrong answer the question reopens for the old fixed time', "go('open', G.qt ? Math.max(R.reopen, Math.round(openMs(q) / 2)) : R.reopen, t);", "go('open', R.reopen, t);"],
  ['after a wrong answer the question may reopen for less than ten seconds', 'Math.max(R.reopen, Math.round(openMs(q) / 2))', 'Math.round(openMs(q) / 2)'],
  ['no card before the golden question', "if (!R.goldIntro || G.gi || !G.qs[G.qi + 1].gold) return false;", 'if (true) return false;'],
  ['the golden card cannot be switched off', "if (!R.goldIntro || G.gi || !G.qs[G.qi + 1].gold) return false;", 'if (G.gi || !G.qs[G.qi + 1].gold) return false;'],
  ['golden card before a question that is not golden', "if (!R.goldIntro || G.gi || !G.qs[G.qi + 1].gold) return false;", 'if (!R.goldIntro || G.gi) return false;'],
  ['no golden card when the golden question opens a stage', "if (ph === 'level') { if (!goldCard(t)) { G.gi = 0; startQ(G.qi + 1, t); } }", "if (ph === 'level') { G.gi = 0; startQ(G.qi + 1, t); }"],
  ['the golden-card mark is never cleared', "if (ph === 'level') { if (!goldCard(t)) { G.gi = 0; startQ(G.qi + 1, t); } }", "if (ph === 'level') { if (!goldCard(t)) { startQ(G.qi + 1, t); } }"],
  ['question time can be changed in the middle of a game', "if ((ph === 'lobby' || ph === 'end') && arg >= R.qtMin && arg <= R.qtMax) { G.qt = arg; touch(); }", 'if (arg >= R.qtMin && arg <= R.qtMax) { G.qt = arg; touch(); }'],
  ['question time above the limit accepted', "arg >= R.qtMin && arg <= R.qtMax) { G.qt = arg;", 'arg >= R.qtMin) { G.qt = arg;'],
  ['question time below the limit accepted', "arg >= R.qtMin && arg <= R.qtMax) { G.qt = arg;", 'arg <= R.qtMax) { G.qt = arg;'],
  ['answer time can be changed in the middle of a game', "if ((ph === 'lobby' || ph === 'end') && arg >= R.atMin && arg <= R.atMax) { G.ta = arg; touch(); }", 'if (arg >= R.atMin && arg <= R.atMax) { G.ta = arg; touch(); }'],
  ['answer time above the limit accepted', "arg >= R.atMin && arg <= R.atMax) { G.ta = arg;", 'arg >= R.atMin) { G.ta = arg;'],
  ['answer time below the limit accepted', "arg >= R.atMin && arg <= R.atMax) { G.ta = arg;", 'arg <= R.atMax) { G.ta = arg;'],
  ['question mix can be changed in the middle of a game', "if ((ph === 'lobby' || ph === 'end') && (arg === 'mix' || arg === 'iq')) { G.mix = arg; touch(); }", "if ((arg === 'mix' || arg === 'iq')) { G.mix = arg; touch(); }"],
  ['any word accepted as a question mix', "(arg === 'mix' || arg === 'iq')) { G.mix = arg;", "true) { G.mix = arg;"],
  ['the question bank is not told the chosen mix', 'G.qs = o.build(G.len, { mix: G.mix, md: G.md, a0: G.a0, a1: G.a1, my: G.my });', 'G.qs = o.build(G.len, { md: G.md, a0: G.a0, a1: G.a1, my: G.my });'],
  ['phones are not told the chosen times and mix', "cf: [G.qt || 0, G.ta || 0, G.mix === 'iq' ? 1 : 0,", 'cf: [0, 0, 0,'],
  ['phones are told wrong limits for the times', 'R.qtMin, R.qtMax, R.qtStep, R.atMin, R.atMax, G.md,', 'R.qtMin, R.qtMax + 5, R.qtStep, R.atMin, R.atMax, G.md,'],
  ['the golden card is not sent to phones', 'if (G.gi) { S.gi = 1; S.pts = R.gold;', 'if (false) { S.gi = 1; S.pts = R.gold;'],
  ['the golden card announces the plain stage prize', 'if (G.gi) { S.gi = 1; S.pts = R.gold;', 'if (G.gi) { S.gi = 1;'],
  ['the golden card announces the plain question time', 'S.gt = Math.round(openMs(G.qs[G.qi + 1]) / 1000);', 'S.gt = G.qt;'],
  ['the golden question marked by the bank is dropped', 'if (G.qs[j].gold) { if (R.goldN) p = 1; else delete G.qs[j].gold; }', 'if (G.qs[j].gold) { delete G.qs[j].gold; }'],
  ['golden question kept although golden questions are off', 'if (G.qs[j].gold) { if (R.goldN) p = 1; else delete G.qs[j].gold; }', 'if (G.qs[j].gold) { p = 1; }'],
  ['a second golden question is drawn beside the one the bank marked', "if (!p) surprise(R.goldN, 2, 'gold');", "surprise(R.goldN, 2, 'gold');"],
  ['a saved game from an older build gets no time settings', "if (G.qt === undefined) G.qt = R.qt || 0; if (G.ta === undefined) G.ta = R.at || 0;", ''],
  // ----- a question nobody buzzed on is replaced -----
  ['an unanswered question counts (never replaced)', 'if (!swapQ(t)) next(t);', 'next(t);'],
  ['a question answered wrongly is replaced too', "if (kind === 'time') { G.idle++;", "if (kind === 'time' || kind === 'bad') { G.idle++;"],
  ['a question skipped by the leader is replaced', "if (kind === 'time') { G.idle++;", "if (kind === 'time' || kind === 'skip') { G.idle++;"],
  ['the replacement rule cannot be switched off', 'if (R.swap && o.extra) G.nx = o.extra(q, G.qs.concat(G.old)) || null;', 'if (o.extra) G.nx = o.extra(q, G.qs.concat(G.old)) || null;'],
  // the bank chooses a replacement that repeats no form of the game: it must be told the questions already replaced as well (2026-12-30)
  ['the bank is not told about the questions already replaced', 'o.extra(q, G.qs.concat(G.old))', 'o.extra(q, G.qs)'],
  ['a replaced question is forgotten', 'G.old.push(q.pk ? { pk: q.pk } : { id: q.id });', ''],
  ['the replacement loses the golden or double flag', 'if (q.gold) nq.gold = 1; if (q.x2) nq.x2 = 1;', ''],
  ['the replacement takes the next number', 'G.qs[G.qi] = nq; G.rp++; G.sw++;\n    startQ(G.qi, t);', 'G.qs[G.qi + 1] = nq; G.rp++; G.sw++;\n    startQ(G.qi + 1, t);'],
  ['replacement counter never restarts', 'if (n !== G.qi) G.rp = 0;', ''],
  ['a buzz meant for the replaced question is accepted', " || a !== G.att || (u != null && u !== G.u)) return 'late';", " || a !== G.att) return 'late';"],
  ['an answer meant for the replaced question is accepted', " || k !== G.qi || (u != null && u !== G.u)) return 'late';", " || k !== G.qi) return 'late';"],
  ['a replacement that was never shown is not returned to the bank', '.concat(G.nx ? [G.nx] : [])', ''],
  ['the replacement is sent to phones before its turn', 'if (G.nx) S.sw = 1;', 'if (G.nx) { S.sw = 1; S.nx = G.nx; }'],
  ['no automatic pause after silent questions', 'if (R.swap && o.extra && R.swapIdle && G.idle >= R.swapIdle && inGame() && !G.paused) { G.idle = 0; G.paused = 2;', 'if (false) { G.idle = 0; G.paused = 2;'],
  ['automatic pause one question early', 'R.swapIdle && G.idle >= R.swapIdle && inGame()', 'R.swapIdle && G.idle >= R.swapIdle - 1 && inGame()'],
  ['a buzz does not end the silent run', 'G.dbl = 0; G.idle = 0;', 'G.dbl = 0;'],
  ['resume does not restart the silent count', "{ G.paused = 0; G.idle = 0; G.until = t + G.left; touch(); }", "{ G.paused = 0; G.until = t + G.left; touch(); }"],
  ['buzz time counts the pause too (wall clock instead of the question timer)', "p.rt += Math.max(0, G.dur - Math.max(0, G.until - t));", "p.rt += Math.max(0, t - G.openAt);"],
  ['automatic pause reported as a plain pause', 'pz: G.paused === 2 ? 2 : G.paused ? 1 : 0', 'pz: G.paused ? 1 : 0'],
  ['the power limit of a question carries to its replacement', "c = G.gid + ':' + ctx() + (inQ() && G.rp ? '.' + G.rp : '')", "c = G.gid + ':' + ctx()"],
  ['ledger key ignores the replacement', "G.qi + (G.rp ? '.' + G.rp : '') + ':' + G.att", "G.qi + ':' + G.att", 'defence in depth: a question nobody answered leaves no ledger entry to collide with'],
  ['balance may go below zero', 'if (d < 0 && R.floor0 && p.s + d < 0) d = -p.s;', ''],
  ['ledger accepts the same entry twice', 'for (j = 0; j < G.led.length; j++) if (G.led[j].k === key) return 0;', ''],
  ['no streak bonus', "b = credit(p, R.streakBonus, 'streak');", 'b = 0;'],
  ['streak counter never restarts', "if (R.streakN && p.cs >= R.streakN) { p.cs = 0;", "if (R.streakN && p.cs >= R.streakN) {"],
  ['no lock after a wrong answer', "fx.push({ t: 'pu', k: 'sc', id: p.id }); } else p.lk = 1;", "fx.push({ t: 'pu', k: 'sc', id: p.id }); }"],
  ['no random-buzz penalty', 'else { p.pen = R.penLen; pen = 1;', 'else { pen = 1;'],
  ['a correct first answer does not clear the warnings', 'if (G.first) p.fs = 0;', ''],
  ['penalised player may buzz first', "if (!G.att && p.bq) return 'banned';", ''],
  ['locked player may buzz again', "if (p.lk) return 'used';", ''],
  ['buzz for an old question or attempt accepted', "if (G.ph !== 'open' || k !== G.qi || a !== G.att || (u != null && u !== G.u)) return 'late';", "if (G.ph !== 'open') return 'late';"],
  ['answer accepted from someone else', "if (G.ph !== 'ans' || id !== G.who || k !== G.qi || (u != null && u !== G.u)) return 'late';", "if (G.ph !== 'ans' || k !== G.qi || (u != null && u !== G.u)) return 'late';"],
  ['struck option may be chosen again', "if (!(i >= 0 && i < q.o.length) || G.x.indexOf(i) >= 0) return 'bad';", "if (!(i >= 0 && i < q.o.length)) return 'bad';"],
  ['no limit on attempts', "if (G.att >= R.tries || q.o.length - G.x.length < 2 || !eligible(t)) reveal('bad', t);", "if (q.o.length - G.x.length < 2 || !eligible(t)) reveal('bad', t);"],
  ['penalty not suspended when nobody else can play', "if (any) for (j = 0; j < G.players.length; j++) { p = G.players[j]; if (p.pen > 0) { p.bq = 1; p.pen--; } }", "for (j = 0; j < G.players.length; j++) { p = G.players[j]; if (p.pen > 0) { p.bq = 1; p.pen--; } }"],
  ['buzz accepted while paused', "if (G.paused) return 'paused';\n    if (G.ph !== 'open'", "if (G.ph !== 'open'"],
  ['TV reload un-pauses a paused game', 'if (G.paused) G.left = left; else G.until = t + left;', 'G.paused = 0; G.until = t + left;'],
  ['abandoned game is resumed hours later', "t - savedAt > 20 * 60 * 1000 || ", ''],
  // ----- surprises -----
  ['golden question pays normal points', 'return q.gold ? R.gold : (q.pts || R.pts[q.lv]) * (q.x2 ? 2 : 1);', 'return (q.pts || R.pts[q.lv]) * (q.x2 ? 2 : 1);'],
  ['double-points question pays normal points', '(q.pts || R.pts[q.lv]) * (q.x2 ? 2 : 1);', '(q.pts || R.pts[q.lv]);'],
  // ----- powers: common checks -----
  ['powers work when switched off', "if (!G.puOn) return no('off');", ''],
  ['powers work while paused', "if (G.paused) return no('paused');", ''],
  ['request for an earlier question accepted', "if (qc !== undefined && qc !== null && qc !== ctx()) return no('stale');", ''],
  ['power usable with no uses left', "if (!(p.pu[k] > 0)) return no(k === 'im' && p.imOn ? 'active' : 'none');", ''],
  ['two active powers in one question', "if (p.puq === c) return no('one');", ''],
  ['same request id runs twice', 'if (rid && G.pur[key]) return G.pur[key];', ''],
  ['all five powers above ten players', "G.puMode = PICKS && G.players.length > R.puPickAbove ? 'pick' : 'all';", "G.puMode = 'all';"],
  ['selection of the wrong size accepted', 'if (!a || a.length !== R.puPickN) return false;', 'if (!a) return false;'],
  ['selection with a repeated power accepted', 'if (OFF.indexOf(a[j]) < 0 || s[a[j]]) return false;', 'if (OFF.indexOf(a[j]) < 0) return false;'],
  // ----- preview.9: scores below zero; doubling, freeze and immunity only -----
  ['the floor at zero is back', 'floor0: 0,', 'floor0: 1,'],
  ['second chance and steal are handed out again', "pus: ['x2', 'fz', 'im'],", "pus: ['x2', 'fz', 'sc', 'im', 'st'],"],
  ['freeze is no longer handed out', "pus: ['x2', 'fz', 'im'],", "pus: ['x2', 'im'],"],
  ['the rule that names the powers of the game is ignored', 'if (!R.pus || R.pus.indexOf(PUK[j]) >= 0) a.push(PUK[j]);', 'a.push(PUK[j]);'],
  ['choosing powers although the game has only three', "G.puMode = PICKS && G.players.length > R.puPickAbove ? 'pick' : 'all';", "G.puMode = G.players.length > R.puPickAbove ? 'pick' : 'all';"],
  ['a choice naming a power outside the game is accepted', 'if (OFF.indexOf(a[j]) < 0 || s[a[j]]) return false;', 'if (PUK.indexOf(a[j]) < 0 || s[a[j]]) return false;'],
  ['phones are told a threshold for choosing although there is nothing to choose', 'PICKS ? R.puPickAbove : 99', 'R.puPickAbove'],
  ['phones are not told which powers the game has', 'R.steal, OFFM]', 'R.steal, 31]'],
  ['whoever makes no choice may be given a power outside the game', '(okSel(p.sel) ? p.sel : DEF)', '(okSel(p.sel) ? p.sel : R.puDefault)'],
  ['the choice of whoever makes none is not filled up to three', "  for (j = 0; j < PUK.length && a.length < R.puPickN; j++) if (((m >> j) & 1) && a.indexOf(PUK[j]) < 0) a.push(PUK[j]);\n", ''],
  ['a wrong answer below zero costs nothing more', "d = credit(p, -lossOf(q), 'bad');", "d = credit(p, p.s < 0 ? 0 : -lossOf(q), 'bad');"],
  ['a balance below zero is lifted back to zero by the next entry', 'if (d < 0 && R.floor0 && p.s + d < 0) d = -p.s;', 'if (d < 0 && R.floor0 && p.s + d < 0) d = -p.s; if (!R.floor0 && d > 0 && p.s < 0) d -= p.s;'],
  // ----- double -----
  ['double armed after winning the buzz', "(G.ph === 'ans' && G.who !== p.id))) return no(G.ph === 'ans' ? 'late' : 'phase');", "G.ph === 'ans')) return no(G.ph === 'ans' ? 'late' : 'phase');"],
  ['double armed by a locked or frozen player', "if (p.lk || p.fz) return no('inelig');", ''],
  ['double spent on a double-points question', "if (q.x2) return no('x2round');", ''],
  ['double stacks to x4', "ptsOf(q) * (G.dbl && !q.x2 ? 2 : 1)", "ptsOf(q) * (G.dbl ? 2 : 1)"],
  ['double pays nothing extra', "ptsOf(q) * (G.dbl && !q.x2 ? 2 : 1)", 'ptsOf(q)'],
  ['double not spent when the buzz is won', 'if (p.dbl && p.pu.x2 > 0) { p.pu.x2--; p.dbl = 0; G.dbl = 1; }', 'if (p.dbl && p.pu.x2 > 0) { p.dbl = 0; G.dbl = 1; }'],
  // ----- second chance -----
  ['second chance after the reveal', "if (!q || !(G.ph === 'open' || G.ph === 'ans')) return no(G.ph === 'reveal' ? 'ended' : 'phase');", "if (!q) return no('phase');"],
  ['third attempt through second chance', "if (p.scq) return no('once');", '', 'redundant guard: the one-power-per-question rule refuses the same request first'],
  ['second chance for a frozen player', "if (p.fz) return no('inelig');", ''],
  ['second chance without a wrong answer', "if (!p.lk) return no('noneed');", ''],
  ['second chance not spent', "p.pu.sc--; p.scq = 1; p.lk = 0; p.puq = c;", "p.scq = 1; p.lk = 0; p.puq = c;"],
  ['pre-armed second chance ignored', 'if (p.scArm && more && p.pu.sc > 0) {', 'if (false && p.scArm && more && p.pu.sc > 0) {'],
  ['unused second chance not returned', 'if (p.scq === 1) p.pu.sc++;', ''],
  // ----- immunity -----
  ['immunity not spent on activation', 'p.pu.im--; p.imOn = 1; return yes();', 'p.imOn = 1; return yes();'],
  ['immunity does not block a freeze', 'if (tg.imOn) { tg.imOn = 0;', 'if (false) { tg.imOn = 0;'],
  ['immunity does not block a new penalty', 'if (p.imOn) { p.imOn = 0; imm = 1;', 'if (false) { p.imOn = 0; imm = 1;'],
  // ----- steal -----
  ['steal before any correct answer', "if (!(p.ok > 0)) return no('early');", ''],
  ['steal more than the target has', 'amt = Math.min(R.steal, Math.max(0, tg.s));', 'amt = R.steal;'],
  ['steal from an empty balance spends the power', "if (amt <= 0) return no('zero');", ''],
  ['stolen points appear from nothing', 'tg.s -= amt; p.s += amt;', 'p.s += amt;'],
  ['steal yourself or nobody', "if (!tg || tg === p) return no('target');", "if (!tg) return no('target');"],
  // ----- freeze -----
  ['freeze after the last question', "if (G.qi + 1 >= G.qs.length) return no('last');", ''],
  ['freeze with two players', 'cap = n <= 2 ? 0 : Math.max(1, Math.floor(n * R.fzFrac));', 'cap = Math.max(1, Math.floor(n * R.fzFrac));'],
  ['freeze stacks on the same player', "if (pending(tg)) return no('already');", ''],
  ['same player frozen twice in a row', "if (tg.fz) return no('consec');", ''],
  ['no cap on freezes per question', "if (G.fzq.length >= cap) return no('cap');", ''],
  ['freeze may leave fewer than two able to buzz', "if (elig < 2) return no('cap');", ''],
  ['freeze applied even if too few remain at question start', 'if (tg && elig >= 2) tg.fz = 1;', 'if (tg) tg.fz = 1;'],
  ['lifted freeze not returned to its owner', 'else { if (by) by.pu.fz++;', 'else { if (false) by.pu.fz++;'],
  ['frozen player may buzz', "if (p.fz) return 'frozen';", ''],
  ['frozen player counts as able to answer', 'if (!p.lk && !p.fz && isOn(p, t)) return true;', 'if (!p.lk && isOn(p, t)) return true;'],
  ['freeze not spent', 'p.pu.fz--; p.puq = c;', 'p.puq = c;'],
  // ----- preview.10: «اشرح لاحقاً» (explain later) -----
  ['explain-later accepted for a question that is no longer on screen', "if (!q || !inQ() || k !== G.qi || u !== G.u) return 'late';", "if (!q || !inQ()) return 'late';"],
  ['explain-later accepted between questions', "if (!q || !inQ() || k !== G.qi || u !== G.u) return 'late';", "if (!q || k !== G.qi || u !== G.u) return 'late';"],
  ['no cap on the questions kept for explanation', "if (G.xq.length >= R.xqMax) return 'full';", ''],
  ['one player counted twice for one question', 'if (e.by.indexOf(id) < 0) e.by.push(id);', 'e.by.push(id);'],
  ['withdrawing does not remove the player', 'j = e.by.indexOf(id); if (j >= 0) e.by.splice(j, 1);', ''],
  ['a question nobody asks about any more is still kept', 'if (!e.by.length) G.xq.splice(G.xq.indexOf(e), 1);', ''],
  ['the review opens in the middle of a game', "if (ph === 'end' && G.xq.length) {\n        if (arg === 'open')", "if (G.xq.length) {\n        if (arg === 'open')"],
  ['the review opens with nothing to explain', "if (ph === 'end' && G.xq.length) {\n        if (arg === 'open')", "if (ph === 'end') {\n        if (arg === 'open')"],
  ['next goes past the last explained question', 'G.rv = Math.min(G.xq.length - 1, G.rv + 1);', 'G.rv = G.rv + 1;'],
  ['previous goes before the first explained question', 'G.rv = Math.max(0, G.rv - 1);', 'G.rv = G.rv - 1;'],
  ['next and previous work while the review is closed', "else if (arg === 'next' && G.rv >= 0) G.rv = Math.min(G.xq.length - 1, G.rv + 1);", "else if (arg === 'next') G.rv = Math.min(G.xq.length - 1, G.rv + 1);"],
  ['back to the waiting room leaves the review open', "if (ph === 'end') { G.ph = 'lobby'; G.rv = -1; touch(); }", "if (ph === 'end') { G.ph = 'lobby'; touch(); }"],
  ['a new game keeps the explanation requests of the old one', 'G.xq = []; G.rv = -1;', 'G.rv = -1;'],
  ['a new game starts with the review open', 'G.xq = []; G.rv = -1;', 'G.xq = [];'],
  ['the explanation leaves the display before the reveal', "if (ph === 'reveal') { S.ok = q.ok; S.ev = G.ev; S.end = G.end; if (G.nx) S.sw = 1; S.w = String(q.xp || q.why || '').slice(0, 400); }", "S.w = String(q.xp || q.why || '').slice(0, 400); if (ph === 'reveal') { S.ok = q.ok; S.ev = G.ev; S.end = G.end; if (G.nx) S.sw = 1; }"],
  ['no explanation sent at the reveal', "S.w = String(q.xp || q.why || '').slice(0, 400); }", '}'],
  ['the phone explanation is not preferred over the display one', "String(q.xp || q.why || '')", "String(q.why || q.xp || '')"],
  ['the explanation is not cut at 400 characters', "String(q.xp || q.why || '').slice(0, 400)", "String(q.xp || q.why || '')"],
  ['phones are not told that their request arrived', '(xe && xe.by.indexOf(p.id) >= 0 ? 64 : 0)', '0'],
  ['every phone is told it asked for the explanation', '(xe && xe.by.indexOf(p.id) >= 0 ? 64 : 0)', '(xe ? 64 : 0)'],
  ['the number of explained questions is not sent at the end', "if (ph === 'end' && G.xq.length) { S.xn = G.xq.length; S.rv = G.rv + 1; }", ''],
  // ----- preview.11: who plays, the ages, the head start of the young, the parents' questions -----
  ['adults may buzz during the head start of the young', "if (!G.att && !p.kid && G.dur - Math.max(0, G.until - t) < headMs()) return 'early';", ''],
  ['the young are held back too', "if (!G.att && !p.kid && G.dur", 'if (!G.att && G.dur'],
  ['the head start applies again after a wrong answer', "if (!G.att && !p.kid && G.dur", 'if (!p.kid && G.dur'],
  ['head start in a group game', "if (!R.head || !G.hsOn || G.md === 'grp') return 0;", 'if (!R.head || !G.hsOn) return 0;'],
  ['the head start cannot be switched off', "if (!R.head || !G.hsOn || G.md === 'grp') return 0;", "if (!R.head || G.md === 'grp') return 0;"],
  ['the head-start rule cannot be removed from the rules', "if (!R.head || !G.hsOn || G.md === 'grp') return 0;", "if (!G.hsOn || G.md === 'grp') return 0;"],
  ['head start with no young player in the room', 'return kids && big ? Math.round(headSec() * 1000 / speed) : 0;', 'return big ? Math.round(headSec() * 1000 / speed) : 0;'],
  ['head start when everybody is young', 'return kids && big ? Math.round(headSec() * 1000 / speed) : 0;', 'return kids ? Math.round(headSec() * 1000 / speed) : 0;'],
  ['the head start ignores the speed of the engine clock', 'Math.round(headSec() * 1000 / speed)', 'Math.round(headSec() * 1000)'],
  ['siblings: head start above 4 seconds', 'Math.max(1, Math.min(4, Math.round((G.a1 - G.a0) / 2)))', 'Math.max(1, Math.round((G.a1 - G.a0) / 2))'],
  ['siblings of one age: no head start', 'Math.max(1, Math.min(4, Math.round((G.a1 - G.a0) / 2)))', 'Math.min(4, Math.round((G.a1 - G.a0) / 2))'],
  ['siblings: head start is the whole age gap', 'Math.round((G.a1 - G.a0) / 2)', 'Math.round(G.a1 - G.a0)'],
  ['with parents: head start above 5 seconds', 'Math.max(2, Math.min(5, Math.round((18 - G.a0) * 0.4)))', 'Math.max(2, Math.round((18 - G.a0) * 0.4))', 'the youngest age allowed is 5, where the formula itself gives 5; the cap only matters if younger ages are ever allowed'],
  ['with parents: head start below 2 seconds', 'Math.max(2, Math.min(5, Math.round((18 - G.a0) * 0.4)))', 'Math.min(5, Math.round((18 - G.a0) * 0.4))'],
  ['with parents: head start counted from the oldest child', 'Math.round((18 - G.a0) * 0.4)', 'Math.round((18 - G.a1) * 0.4)'],
  ['a player switches between young and adult while a question is on', "if (G.ph === 'show' || G.ph === 'open' || G.ph === 'ans') return 'phase';", ''],
  ['«أنا من الصغار» is not stored', 'if ((p.kid ? 1 : 0) !== (v ? 1 : 0)) { p.kid = v ? 1 : 0; touch(); }', 'touch();'],
  ['phones are not told who is young', '| (p.kid ? 128 : 0)', ''],
  ['phones are not told the head start of the question', "if (!G.att && (ph === 'show' || ph === 'open') && headMs()) S.hs = headMs();", ''],
  ['phones are told of a head start after a wrong answer', "if (!G.att && (ph === 'show' || ph === 'open') && headMs()) S.hs = headMs();", "if ((ph === 'show' || ph === 'open') && headMs()) S.hs = headMs();"],
  ['who plays can be changed in the middle of a game', "if ((ph === 'lobby' || ph === 'end') && MODES.hasOwnProperty(arg) && arg !== G.md) {", 'if (MODES.hasOwnProperty(arg) && arg !== G.md) {'],
  ['any word accepted as who plays', "if ((ph === 'lobby' || ph === 'end') && MODES.hasOwnProperty(arg) && arg !== G.md) {", "if ((ph === 'lobby' || ph === 'end') && arg !== G.md) {"],
  ['choosing who plays keeps the ages of the previous choice', 'G.md = arg; G.a0 = MODES[arg].a[0]; G.a1 = MODES[arg].a[1]; touch();', 'G.md = arg; touch();'],
  ['choosing the same again resets the ages', "MODES.hasOwnProperty(arg) && arg !== G.md) {", 'MODES.hasOwnProperty(arg)) {'],
  ['an age below the limit of the choice accepted', 'arg >= MODES[G.md].lo && arg <= MODES[G.md].hi) {', 'arg <= MODES[G.md].hi) {'],
  ['an age above the limit of the choice accepted', 'arg >= MODES[G.md].lo && arg <= MODES[G.md].hi) {', 'arg >= MODES[G.md].lo) {'],
  ['ages can be changed in the middle of a game', "if ((ph === 'lobby' || ph === 'end') && arg >= MODES[G.md].lo", 'if (arg >= MODES[G.md].lo'],
  ['«من» may pass «إلى»', "if (G.a0 > G.a1) { if (cmd === 'a0') G.a1 = arg; else G.a0 = arg; }", ''],
  ['the head-start switch does nothing', "else if (cmd === 'hs') { if (ph === 'lobby' || ph === 'end') { G.hsOn = arg ? 1 : 0; touch(); } }", "else if (cmd === 'hs') { touch(); }"],
  ['the head-start switch works in the middle of a game', "else if (cmd === 'hs') { if (ph === 'lobby' || ph === 'end') { G.hsOn = arg ? 1 : 0; touch(); } }", "else if (cmd === 'hs') { G.hsOn = arg ? 1 : 0; touch(); }"],
  ['the switch of the parents\' questions does nothing', "else if (cmd === 'my') { if (ph === 'lobby' || ph === 'end') { G.my = arg ? 1 : 0; touch(); } }", "else if (cmd === 'my') { touch(); }"],
  ['the switch of the parents\' questions works in the middle of a game', "else if (cmd === 'my') { if (ph === 'lobby' || ph === 'end') { G.my = arg ? 1 : 0; touch(); } }", "else if (cmd === 'my') { G.my = arg ? 1 : 0; touch(); }"],
  ['the question bank is not told who plays', '{ mix: G.mix, md: G.md, a0: G.a0, a1: G.a1, my: G.my }', '{ mix: G.mix, a0: G.a0, a1: G.a1, my: G.my }'],
  ['the question bank is not told the ages', '{ mix: G.mix, md: G.md, a0: G.a0, a1: G.a1, my: G.my }', '{ mix: G.mix, md: G.md, my: G.my }'],
  ['the question bank is not told whether the parents\' questions go in', '{ mix: G.mix, md: G.md, a0: G.a0, a1: G.a1, my: G.my }', '{ mix: G.mix, md: G.md, a0: G.a0, a1: G.a1 }'],
  ['phones are told a wrong head start for the settings card', "G.hsOn ? 1 : 0, headSec(), G.my ? 1 : 0] };", "G.hsOn ? 1 : 0, 0, G.my ? 1 : 0] };"]
];

const tmp = path.join(os.tmpdir(), 'engine-mutant-' + process.pid + '.js');
// the unit tests that read the engine, in the order they are tried; each takes the mutated engine through ENGINE_SRC
const TESTS = [['engine.test.js'], ['power.test.js'], ['who.test.js'], ['explain.test.js', '1']];
const run = (f, arg) => spawnSync(process.execPath, [path.join(__dirname, f)].concat(arg ? [arg] : []), { env: Object.assign({}, process.env, { ENGINE_SRC: tmp }), encoding: 'utf8', timeout: 120000 });
let caught = 0; const survived = [], equivalent = [];
const FROM = +process.argv[2] || 0;      // node test/mutate.js 129 runs only the mutations from number 129 on
for (const [name, find, rep, note] of M.slice(FROM)) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) { console.error('mutation "' + name + '": the text occurs ' + n + ' times in engine.js; update test/mutate.js'); process.exit(2); }
  fs.writeFileSync(tmp, SRC.replace(find, rep));
  let by = '';
  for (const f of TESTS) { if (run(f[0], f[1]).status !== 0) { by = f[0].replace('.js', ''); break; } }
  const hit = !!by;
  if (hit) caught++; else if (note) equivalent.push(name + ' (' + note + ')'); else survived.push(name);
  console.log((hit ? 'caught   ' : note ? 'equiv.   ' : 'SURVIVED ') + name + (hit ? '  [' + by + ']' : ''));
}
try { fs.unlinkSync(tmp); } catch (e) {}
console.log('\n' + caught + ' of ' + (M.length - FROM) + ' broken rules were noticed by the tests.');
if (equivalent.length) console.log('Known equivalent (no behaviour change): ' + equivalent.join('; '));
if (survived.length) console.log('NOT noticed: ' + survived.join('; '));
process.exit(survived.length ? 1 : 0);
