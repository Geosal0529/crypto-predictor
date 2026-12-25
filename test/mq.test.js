const fs = require('fs'), vm = require('vm'), path = require('path');
const { start } = require('./broker');
global.window = global;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/mq.js'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let b = await start(1885);
  const got = [], states = [];
  const a = new MQ({ url: 'ws://127.0.0.1:1885', subs: ['t/x/s', 't/x/c'], onmsg: (t, m) => got.push(['a', t, m]), onstate: s => states.push(['a', s]) });
  const c = new MQ({ url: 'ws://127.0.0.1:1885', subs: ['t/x/s'], onmsg: (t, m) => got.push(['c', t, m]), onstate: s => states.push(['c', s]) });
  await sleep(400);
  console.log('connected', a.connected, c.connected);
  const big = JSON.stringify({ q: 'ما عاصمة أستراليا؟ '.repeat(40), n: 1 });   // > 127 bytes -> multi-byte remaining length
  a.pub('t/x/s', 'مرحبا');
  a.pub('t/x/s', big);
  c.pub('t/x/c', '{"t":"b"}');
  for (let i = 0; i < 50; i++) a.pub('t/x/s', 'm' + i);     // burst -> several packets per frame
  await sleep(400);
  const cs = got.filter(g => g[0] === 'c');
  console.log('c received', cs.length, 'first ok:', cs[0] && cs[0][2] === 'مرحبا', 'big ok:', cs[1] && cs[1][2] === big, 'order ok:', cs.slice(2).every((g, i) => g[2] === 'm' + i));
  console.log('a received cmd:', got.some(g => g[0] === 'a' && g[1] === 't/x/c' && g[2] === '{"t":"b"}'));
  // broker restart -> auto reconnect + resubscribe
  await b.stop(); await sleep(300);
  console.log('after stop', a.connected, c.connected);
  b = await start(1885); await sleep(2500);
  console.log('after restart', a.connected, c.connected);
  got.length = 0; a.pub('t/x/s', 'again'); await sleep(300);
  console.log('resubscribed:', got.some(g => g[0] === 'c' && g[2] === 'again'));
  // unreachable broker -> onfail
  let fails = 0; const d = new MQ({ url: 'ws://127.0.0.1:1999', onfail: n => { fails = n; } });
  await sleep(1500); console.log('fails on dead broker:', fails > 0); d.close();
  a.close(); c.close(); await b.stop();
  console.log('states', JSON.stringify(states));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
