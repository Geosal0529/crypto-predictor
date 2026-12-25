/* ---------- رصيد الأسئلة: يبني أسئلة المباراة ويسجّل ما عُرض حتى لا يتكرر ---------- */
var QB = (function () {
  var KEYS = ['e', 'm', 'h'];
  function used() { return load(SK + 'used') || {}; }
  function take(key, n) {
    var all = used(), u = all[key] || [], list = BANK[key], free = [], out = [], j;
    for (j = 0; j < list.length; j++) if (u.indexOf(j) < 0) free.push(j);
    if (free.length < n) { u = []; free = []; for (j = 0; j < list.length; j++) free.push(j); }
    free = shuffle(free).slice(0, n);
    for (j = 0; j < free.length; j++) { u.push(free[j]); out.push({ id: key + free[j], a: list[free[j]] }); }
    all[key] = u; save(SK + 'used', all);
    return out;
  }
  function mk(it, lv) {
    var a = it.a, o = shuffle([a[2], a[3], a[4], a[5]]);
    return { id: it.id, lv: lv, c: a[0], q: a[1], o: o, ok: o.indexOf(a[2]) };
  }
  function build(len) {
    var L = LENS[len], qs = [], hard = [], a, j, kinds, pz;
    a = take('e', L.e); for (j = 0; j < a.length; j++) qs.push(mk(a[j], 0));
    a = take('m', L.m); for (j = 0; j < a.length; j++) qs.push(mk(a[j], 1));
    a = take('h', L.h - L.hp); for (j = 0; j < a.length; j++) hard.push(mk(a[j], 2));
    kinds = shuffle(PZ_KINDS).slice(0, L.hp);
    for (j = 0; j < kinds.length; j++) { pz = PZ[kinds[j]](); pz.lv = 2; pz.revMs = 8000; hard.push(pz); }
    return qs.concat(shuffle(hard));
  }
  /* أسئلة مباراة أُنهيت قبل عرضها تعود إلى الرصيد */
  function release(qs) {
    var all = used(), j, id, k, u, x;
    for (j = 0; j < qs.length; j++) {
      id = qs[j].id; if (!id) continue;
      k = id.charAt(0); u = all[k] || []; x = u.indexOf(parseInt(id.slice(1), 10));
      if (x >= 0) u.splice(x, 1);
    }
    save(SK + 'used', all);
  }
  return { build: build, release: release, mk: mk, keys: KEYS };
})();
