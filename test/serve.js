// Tiny static server for the built game
const http = require('http'), fs = require('fs'), path = require('path');
function serve(port, file) {
  const srv = http.createServer((req, res) => {
    const body = fs.readFileSync(file);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => r(srv)));
}
module.exports = { serve };
