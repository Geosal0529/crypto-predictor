/* ---------- Minimal MQTT 3.1.1 client over WebSocket (QoS 0) ----------
   Written in plain ES5 so it also runs in older smart-TV browsers. */
function utf8enc(str) {
  var s = unescape(encodeURIComponent(str)), a = new Uint8Array(s.length), i;
  for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a;
}
function utf8dec(arr, start, end) {
  var s = '', i;
  for (i = start; i < end; i++) s += String.fromCharCode(arr[i]);
  try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
}
function mqStr(s) {
  var b = utf8enc(s), out = new Uint8Array(2 + b.length);
  out[0] = b.length >> 8; out[1] = b.length & 255; out.set(b, 2);
  return out;
}
function mqPacket(type, parts) {
  var len = 0, i, rl = [], n, d, buf, off;
  for (i = 0; i < parts.length; i++) len += parts[i].length;
  n = len;
  do { d = n % 128; n = Math.floor(n / 128); if (n > 0) d = d | 128; rl.push(d); } while (n > 0);
  buf = new Uint8Array(1 + rl.length + len);
  buf[0] = type; buf.set(rl, 1); off = 1 + rl.length;
  for (i = 0; i < parts.length; i++) { buf.set(parts[i], off); off += parts[i].length; }
  return buf;
}

/* opts: url, user, pass, subs[], onmsg(topic, text), onstate(bool), onfail(count) */
function MQ(opts) {
  this.url = opts.url;
  this.user = opts.user || '';
  this.pass = opts.pass || '';
  this.ever = false;        // connected at least once
  this.subs = opts.subs || [];
  this.onmsg = opts.onmsg || function () {};
  this.onstate = opts.onstate || function () {};
  this.onfail = opts.onfail || function () {};
  this.connected = false;   // true once CONNACK + all SUBACKs arrived
  this.closed = false;
  this.ws = null;
  this.buf = new Uint8Array(0);
  this.fails = 0;
  this.pid = 1;
  this.pend = 0;
  this.lastIn = 0;
  this.ka = null;
  this.rt = null;
  this._open();
}
MQ.prototype._open = function () {
  var self = this, ws, to;
  if (this.closed || this.ws) return;
  try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { this._retry(); return; }
  ws.binaryType = 'arraybuffer';
  this.ws = ws;
  this.buf = new Uint8Array(0);
  to = setTimeout(function () { if (self.ws === ws && !self.connected) { self._drop(ws); } }, 6000);
  ws._to = to;
  ws.onopen = function () {
    var cid = 'ma' + Math.random().toString(36).slice(2, 12) + (Date.now() % 100000).toString(36);
    /* protocol "MQTT", level 4, flags: clean session (+ user name / password), keep-alive 30 s */
    var flags = 2 | (self.user ? 0x80 : 0) | (self.pass ? 0x40 : 0);
    var parts = [new Uint8Array([0, 4, 77, 81, 84, 84, 4, flags, 0, 30]), mqStr(cid)];
    if (self.user) parts.push(mqStr(self.user));
    if (self.pass) parts.push(mqStr(self.pass));
    try { ws.send(mqPacket(0x10, parts).buffer); } catch (e) {}
  };
  ws.onmessage = function (ev) {
    if (self.ws !== ws) return;
    self.lastIn = Date.now();
    if (typeof ev.data === 'string') return;
    self._feed(new Uint8Array(ev.data), ws);
  };
  ws.onclose = function () { self._down(ws); };
  ws.onerror = function () {};
};
MQ.prototype._feed = function (chunk, ws) {
  var b = new Uint8Array(this.buf.length + chunk.length), off = 0, mul, len, i, ok, d;
  b.set(this.buf, 0); b.set(chunk, this.buf.length);
  for (;;) {
    if (b.length - off < 2) break;
    mul = 1; len = 0; i = off + 1; ok = false;
    while (i < b.length && i < off + 5) {
      d = b[i++]; len += (d & 127) * mul; mul *= 128;
      if (!(d & 128)) { ok = true; break; }
    }
    if (!ok) { if (i >= off + 5) { this._drop(ws); return; } break; }
    if (b.length - i < len) break;
    this._packet(b[off], b, i, i + len, ws);
    if (this.ws !== ws) return;
    off = i + len;
  }
  this.buf = off ? b.subarray(off) : b;
};
MQ.prototype._packet = function (h, b, s, e, ws) {
  var type = h >> 4, i, tl, topic, p, qos, id;
  if (type === 2) {                       /* CONNACK */
    if (b[s + 1] !== 0) { this._drop(ws); return; }
    clearTimeout(ws._to);
    this.pend = this.subs.length;
    for (i = 0; i < this.subs.length; i++) this._sub(this.subs[i]);
    this._keepalive();
    if (!this.pend) this._up();
  } else if (type === 9) {                /* SUBACK */
    if (this.pend > 0) { this.pend--; if (!this.pend) this._up(); }
  } else if (type === 3) {                /* PUBLISH */
    tl = (b[s] << 8) | b[s + 1];
    topic = utf8dec(b, s + 2, s + 2 + tl);
    p = s + 2 + tl;
    qos = (h >> 1) & 3;
    if (qos) {
      id = [b[p], b[p + 1]]; p += 2;
      if (qos === 1) { try { ws.send(new Uint8Array([0x40, 2, id[0], id[1]]).buffer); } catch (er) {} }
    }
    try { this.onmsg(topic, utf8dec(b, p, e)); } catch (er2) { if (window.console) console.error(er2); }
  }
};
MQ.prototype._up = function () {
  this.connected = true; this.ever = true; this.fails = 0;
  this.onstate(true);
};
MQ.prototype._sub = function (topic) {
  var id = this.pid++;
  if (this.pid > 60000) this.pid = 1;
  try {
    this.ws.send(mqPacket(0x82, [new Uint8Array([id >> 8, id & 255]), mqStr(topic), new Uint8Array([0])]).buffer);
  } catch (e) {}
};
MQ.prototype._keepalive = function () {
  var self = this;
  clearInterval(this.ka);
  this.lastIn = Date.now();
  this.ka = setInterval(function () {
    var ws = self.ws;
    if (!ws || ws.readyState !== 1) return;
    if (Date.now() - self.lastIn > 26000) { self._drop(ws); return; }
    try { ws.send(new Uint8Array([0xC0, 0]).buffer); } catch (e) {}
  }, 9000);
};
/* close a socket we no longer trust and treat it as down right away */
MQ.prototype._drop = function (ws) {
  try { ws.onclose = null; ws.onmessage = null; ws.close(); } catch (e) {}
  this._down(ws);
};
MQ.prototype._down = function (ws) {
  var was;
  if (ws !== this.ws) return;
  clearTimeout(ws._to);
  clearInterval(this.ka);
  this.ws = null;
  was = this.connected;
  this.connected = false;
  if (was) this.onstate(false);
  this._retry();
};
MQ.prototype._retry = function () {
  var self = this;
  if (this.closed) return;
  this.fails++;
  this.onfail(this.fails);
  if (this.closed) return;
  clearTimeout(this.rt);
  /* a relay that has never answered is retried slowly; one that dropped is retried quickly */
  this.rt = setTimeout(function () { self._open(); }, this.ever ? Math.min(5000, 500 * this.fails) : Math.min(20000, 1500 * this.fails));
};
MQ.prototype.pub = function (topic, text) {
  if (!this.connected || !this.ws || this.ws.readyState !== 1) return false;
  try { this.ws.send(mqPacket(0x30, [mqStr(topic), utf8enc(text)]).buffer); return true; } catch (e) { return false; }
};
/* called when the page becomes visible again: reconnect at once if the socket died */
MQ.prototype.kick = function () {
  var self = this, ws = this.ws, t = Date.now();
  if (this.closed) return;
  if (!ws) { clearTimeout(this.rt); this._open(); return; }
  if (ws.readyState !== 1) return;
  try { ws.send(new Uint8Array([0xC0, 0]).buffer); } catch (e) {}
  setTimeout(function () { if (self.ws === ws && self.lastIn < t) self._drop(ws); }, 3500);
};
MQ.prototype.close = function () {
  this.closed = true;
  clearInterval(this.ka); clearTimeout(this.rt);
  if (this.ws) { try { this.ws.onclose = null; this.ws.close(); } catch (e) {} this.ws = null; }
  this.connected = false;
};

/* ---------- Several relays at once ----------
   Every message is sent through all connected relays and the receiver ignores repeats,
   so one relay being slow, blocked or down never stops the game. */
function Net(opts) {
  var self = this, i, b;
  this.list = [];
  this.up = false;
  this.onstate = opts.onstate || function () {};
  for (i = 0; i < opts.relays.length; i++) {
    b = opts.relays[i];
    this.list.push(new MQ({ url: b.u, user: b.user, pass: b.pass, subs: opts.subs,
      onmsg: function (topic, txt) { opts.onmsg(txt); },
      onstate: function () { self._chg(); } }));
  }
}
Net.prototype.count = function () { var n = 0, i; for (i = 0; i < this.list.length; i++) if (this.list[i].connected) n++; return n; };
Net.prototype._chg = function () { this.up = this.count() > 0; this.onstate(this.up); };
Net.prototype.pub = function (topic, text) { var ok = false, i; for (i = 0; i < this.list.length; i++) if (this.list[i].pub(topic, text)) ok = true; return ok; };
Net.prototype.kick = function () { var i; for (i = 0; i < this.list.length; i++) this.list[i].kick(); };
Net.prototype.close = function () { var i; for (i = 0; i < this.list.length; i++) this.list[i].close(); this.up = false; };
