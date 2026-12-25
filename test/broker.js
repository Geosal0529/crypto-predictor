// Local MQTT-over-WebSocket broker for tests (aedes + ws)
const http = require('http');
const WebSocket = require('ws');
async function start(port) {
  const mod = require('aedes');
  let aedes;
  if (mod.Aedes && mod.Aedes.createBroker) aedes = await mod.Aedes.createBroker();
  else if (mod.createBroker) aedes = await mod.createBroker();
  else aedes = (mod.default || mod)();
  const server = http.createServer();
  const wss = new WebSocket.Server({ server });
  wss.on('connection', (ws, req) => { aedes.handle(WebSocket.createWebSocketStream(ws), req); });
  await new Promise(r => server.listen(port, '127.0.0.1', r));
  return { aedes, server, wss, stop: () => new Promise(r => { for (const c of wss.clients) c.terminate(); server.close(() => aedes.close(r)); }) };
}
module.exports = { start };
if (require.main === module) start(+process.argv[2] || 1884).then(() => console.log('broker up'));
