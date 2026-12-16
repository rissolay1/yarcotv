/* YarcoTV — servicio de la TV (solo lo usa webOS 2.0, solo películas y series .mkv).
   Corrector de cabecera MKV: pasa el video del proveedor TAL CUAL (sin FFmpeg, sin recodificar, byte por byte,
   con Range para adelantar) y solo cambia unos pocos bytes de la cabecera, sin mover nada de lugar:
   1) Subtítulos: el chip de webOS 2.0 dibuja solo la pista que el MKV marca como «predeterminada/forzada»
      (p. ej. «Español Forzado») y ninguna función permitida la apaga. Aquí cada pista de subtítulos pasa a
      «metadatos», su códec a uno desconocido («S_…» → «X_…») y sus marcas predeterminada/forzada a 0:
      el chip no tiene subtítulos que dibujar. La app sigue leyendo y dibujando
      los subtítulos que el usuario elija (los lee del proveedor, no de aquí).
   2) Adelantar en 4K: hay MKV grandes que tienen el índice de saltos (Cues) anotado solo en un segundo
      SeekHead al final del archivo. El chip no lo encuentra y al adelantar vuelve a 0:00. Aquí la entrada
      del SeekHead de la cabecera que apunta a ese segundo SeekHead pasa a apuntar directo a los Cues.
   Node 0.10 / ES5. */
var http = require('http');
var https = require('https');
var urlm = require('url');
var Service;
try { Service = require('webos-service'); } catch (e) { Service = null; }

var VER = 10;
var PPORT = 9198;
var HEADLEN = 262144;          /* se lee lo primero del archivo (cabecera, pistas y SeekHead) */
var svc = null, pserver = null, psubs = {}, pkeep = null;

var LOG = [], T0 = Date.now();
function logAdd(s) { LOG.push(Math.round((Date.now() - T0) / 100) / 10 + 's ' + s); if (LOG.length > 120) { LOG.shift(); } }
/* en el registro nunca van usuario ni contraseña */
function safeUrl(u) { var m = /^(https?:\/\/[^\/]+)\/(movie|series)\/[^\/]+\/[^\/]+\/(.+)$/.exec(String(u || '')); return m ? m[1] + '/' + m[2] + '/…/' + m[3] : String(u || '').replace(/\/\/[^@\/]*@/, '//…@').split('?')[0]; }

/* ---------- pedidos al proveedor (sigue redirecciones) ---------- */
function upGet(url, method, range, ua, cb, hops) {
  var o, mod, rq, done = false;
  try { o = urlm.parse(url); } catch (e) { cb(e); return null; }
  mod = o.protocol === 'https:' ? https : http;
  var h = { 'User-Agent': ua || 'Mozilla/5.0 (webOS; Linux) YarcoTV', 'Accept': '*/*', 'Connection': 'close' };
  if (range) { h.Range = range; }
  var opt = { hostname: o.hostname, port: o.port || (o.protocol === 'https:' ? 443 : 80), path: o.path, method: method || 'GET', headers: h };
  if (o.protocol === 'https:') { opt.rejectUnauthorized = false; }
  try {
    rq = mod.request(opt, function (r) {
      if (done) { return; }
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && (hops || 0) < 6) {
        done = true; r.resume();
        var nx = urlm.resolve(url, r.headers.location);
        upGet(nx, method, range, ua, cb, (hops || 0) + 1);
        return;
      }
      done = true;
      /* ya respondió: sin límite de tiempo (si el usuario pausa la película, la conexión espera) */
      try { rq.setTimeout(0); } catch (e0) {}
      cb(null, r, rq);
    });
    rq.on('error', function (e) { if (!done) { done = true; cb(e); } });
    rq.setTimeout(60000, function () { if (!done) { try { rq.abort(); } catch (e) {} } });   /* hay proveedores que tardan ~35 s en responder */
    rq.end();
  } catch (e2) { if (!done) { done = true; cb(e2); } }
  return rq;
}
function upBytes(url, a, b, ua, cb) {
  upGet(url, 'GET', 'bytes=' + a + '-' + b, ua, function (err, r) {
    if (err) { cb(err); return; }
    if (r.statusCode !== 206 && r.statusCode !== 200) { r.resume(); cb(new Error('HTTP ' + r.statusCode)); return; }
    var bufs = [], len = 0, max = b - a + 1;
    r.on('data', function (d) { if (len < max) { bufs.push(d); len += d.length; } if (len >= max) { try { r.destroy(); } catch (e) {} fin(); } });
    r.on('end', fin); r.on('error', fin);
    var did = false;
    function fin() { if (did) { return; } did = true; var all = Buffer.concat(bufs, len); cb(null, all.slice(0, max), r.statusCode); }
  });
}

/* ---------- lectura EBML ---------- */
function vint(b, i, keep) {
  if (i >= b.length) { return null; }
  var f = b[i], l = 1, m = 0x80;
  while (l <= 8 && !(f & m)) { m >>= 1; l++; }
  if (l > 8 || i + l > b.length) { return null; }
  var v = keep ? f : (f & (m - 1)), k, allOnes = (f & (m - 1)) === (m - 1);
  for (k = 1; k < l; k++) { v = v * 256 + b[i + k]; if (b[i + k] !== 255) { allOnes = false; } }
  return { v: v, l: l, unknown: !keep && allOnes };
}
function el(b, i) {
  var id = vint(b, i, true); if (!id) { return null; }
  var sz = vint(b, i + id.l, false); if (!sz) { return null; }
  return { id: id.v, at: i, data: i + id.l + sz.l, size: sz.unknown ? -1 : sz.v, idLen: id.l };
}
function uintAt(b, a, n) { var v = 0, k; for (k = 0; k < n; k++) { v = v * 256 + b[a + k]; } return v; }
var ID_SEG = 0x18538067, ID_SEEKHEAD = 0x114D9B74, ID_SEEK = 0x4DBB, ID_SEEKID = 0x53AB, ID_SEEKPOS = 0x53AC,
  ID_TRACKS = 0x1654AE6B, ID_ENTRY = 0xAE, ID_TYPE = 0x83, ID_CODEC = 0x86, ID_DEF = 0x88, ID_FORCED = 0x55AA, ID_CUES = 0x1C53BB6B, ID_CLUSTER = 0x1F43B675;
/* entradas de un SeekHead: [{id, idAt, idLen, pos, posAt, posLen}] (pos relativa al Segment) */
function seekEntries(b, e) {
  var out = [], j = e.data, end = e.data + e.size;
  while (j < end && j < b.length) {
    var s = el(b, j); if (!s || s.size < 0) { break; }
    if (s.id === ID_SEEK) {
      var k = s.data, ke = s.data + s.size, o = {};
      while (k < ke && k < b.length) {
        var c = el(b, k); if (!c || c.size < 0) { break; }
        if (c.id === ID_SEEKID) { o.id = uintAt(b, c.data, c.size); o.idAt = c.data; o.idLen = c.size; }
        if (c.id === ID_SEEKPOS) { o.pos = uintAt(b, c.data, c.size); o.posAt = c.data; o.posLen = c.size; }
        k = c.data + c.size;
      }
      if (o.id != null && o.pos != null) { out.push(o); }
    }
    j = s.data + s.size;
  }
  return out;
}
function putUint(v, n) { var a = [], k; for (k = n - 1; k >= 0; k--) { a[k] = v % 256; v = Math.floor(v / 256); } return v === 0 ? a : null; }

/* qué bytes cambiar en este MKV (se calcula una vez por enlace) */
var INFO = {}, INFO_N = [];
function mkvInfo(u, ua, cb) {
  var I = INFO[u];
  if (I && I.ready) { cb(I); return; }
  if (I) { I.wait.push(cb); return; }
  I = INFO[u] = { ready: false, wait: [cb], patches: [], subs: 0, cues: '' };
  INFO_N.push(u); if (INFO_N.length > 30) { delete INFO[INFO_N.shift()]; }
  function done(why) {
    I.ready = true; I.why = why || '';
    logAdd('cabecera ' + safeUrl(u) + ': ' + I.subs + ' subtítulos ocultos al chip, índice de saltos ' + (I.cues || 'sin cambios') + (why ? ' (' + why + ')' : ''));
    var w = I.wait; I.wait = []; for (var i = 0; i < w.length; i++) { w[i](I); }
  }
  upBytes(u, 0, HEADLEN - 1, ua, function (err, b) {
    if (err || !b || b.length < 64) {
      done('no se pudo leer la cabecera: ' + (err ? err.message : 'vacía'));
      if (INFO[u] === I) { delete INFO[u]; }   /* fallo de red: el próximo pedido lo vuelve a intentar */
      return;
    }
    try {
      var e = el(b, 0); if (!e || e.id !== 0x1A45DFA3) { done('no es MKV'); return; }
      var seg = el(b, e.data + e.size); if (!seg || seg.id !== ID_SEG) { done('sin Segment'); return; }
      var segData = seg.data, i = segData, heads = [], tracks = null;
      while (i < b.length - 12) {
        var x = el(b, i); if (!x || x.size < 0) { break; }
        if (x.id === ID_CLUSTER) { break; }
        if (x.id === ID_SEEKHEAD) { heads.push(x); }
        if (x.id === ID_TRACKS) { tracks = x; }
        i = x.data + x.size;
      }
      /* 1) subtítulos: tipo 17 → 33 (metadatos) y marcas predeterminada/forzada → 0 (mismo largo) */
      if (tracks && tracks.data + tracks.size <= b.length) {
        var j = tracks.data, end = tracks.data + tracks.size;
        while (j < end) {
          var t = el(b, j); if (!t || t.size < 0) { break; }
          if (t.id === ID_ENTRY) {
            var k = t.data, ke = t.data + t.size, typ = null, flags = [], cod = null;
            while (k < ke) {
              var c = el(b, k); if (!c || c.size < 0) { break; }
              if (c.id === ID_TYPE && c.size === 1) { typ = c; }
              if (c.id === ID_CODEC && c.size > 2 && b[c.data] === 0x53 && b[c.data + 1] === 0x5F) { cod = c; }   /* «S_…» */
              if ((c.id === ID_DEF || c.id === ID_FORCED) && c.size === 1 && b[c.data] !== 0) { flags.push(c); }
              k = c.data + c.size;
            }
            if (typ && b[typ.data] === 17) {
              I.subs++;
              I.patches.push({ at: typ.data, bytes: [33] });
              if (cod) { I.patches.push({ at: cod.data, bytes: [0x58] }); }   /* «S_TEXT/UTF8» → «X_TEXT/UTF8»: códec desconocido, el chip no la usa */
              for (var f = 0; f < flags.length; f++) { I.patches.push({ at: flags[f].data, bytes: [0] }); }
            }
          }
          j = t.data + t.size;
        }
      }
      /* 2) índice de saltos: si la cabecera no anota los Cues pero sí otro SeekHead, se lee ese y se enlaza directo */
      var first = heads[0], ents = first ? seekEntries(b, first) : [], hasCues = false, chain = null, n;
      for (n = 0; n < ents.length; n++) { if (ents[n].id === ID_CUES) { hasCues = true; } if (ents[n].id === ID_SEEKHEAD && ents[n].idLen === 4) { chain = ents[n]; } }
      if (hasCues || !chain) { I.cues = hasCues ? 'ya enlazado' : 'sin segundo SeekHead'; done(); return; }
      var abs = segData + chain.pos;
      upBytes(u, abs, abs + 4095, ua, function (err2, b2) {
        if (err2 || !b2) { done('no se pudo leer el segundo SeekHead'); return; }
        var e2 = el(b2, 0);
        if (!e2 || e2.id !== ID_SEEKHEAD) { done('el segundo SeekHead no está donde dice'); return; }
        var ents2 = seekEntries(b2, e2), cpos = null;
        for (var q = 0; q < ents2.length; q++) { if (ents2[q].id === ID_CUES) { cpos = ents2[q].pos; } }
        if (cpos == null) { I.cues = 'el archivo no tiene índice'; done(); return; }
        var pb = putUint(cpos, chain.posLen);
        if (!pb) { done('la posición de los Cues no entra en la cabecera'); return; }
        I.patches.push({ at: chain.idAt, bytes: [0x1C, 0x53, 0xBB, 0x6B] });
        I.patches.push({ at: chain.posAt, bytes: pb });
        I.cues = 'enlazado (estaba al final del archivo)';
        done();
      });
    } catch (e3) { done('error al leer la cabecera: ' + e3.message); }
  });
}
/* aplica los cambios que caen dentro de este trozo (pos = byte del archivo donde empieza el trozo) */
function patchChunk(d, pos, P) {
  for (var i = 0; i < P.length; i++) {
    var p = P[i];
    for (var k = 0; k < p.bytes.length; k++) { var o = p.at + k - pos; if (o >= 0 && o < d.length) { d[o] = p.bytes[k]; } }
  }
}

/* ---------- /mkv?u=…: el video del proveedor, byte por byte, con la cabecera corregida ---------- */
var REQ = 0;
function mkvHandle(req, res, q) {
  var u = String(q.u || ''), id = ++REQ, ua = req.headers['user-agent'];
  if (!/^https?:\/\//i.test(u)) { res.writeHead(400, { 'Access-Control-Allow-Origin': '*' }); res.end(); return; }
  var range = req.headers.range || '', m = /bytes=(\d+)-/.exec(range), start = m ? parseInt(m[1], 10) : 0, closed = false, upReq = null, upRes = null;
  req.on('close', function () { closed = true; if (upReq) { try { upReq.abort(); } catch (e) {} } if (upRes) { try { upRes.destroy(); } catch (e2) {} } });
  mkvInfo(u, ua, function (I) {
    if (closed) { return; }
    upReq = upGet(u, req.method === 'HEAD' ? 'HEAD' : 'GET', range, ua, function (err, r) {
      if (closed) { if (r) { try { r.destroy(); } catch (e) {} } return; }
      if (err) { logAdd('#' + id + ' proveedor: ' + err.message); try { res.writeHead(502, { 'Access-Control-Allow-Origin': '*' }); res.end(); } catch (e0) {} return; }
      upRes = r;
      var h = { 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache',
        'Content-Type': r.headers['content-type'] && !/octet|text|html/i.test(r.headers['content-type']) ? r.headers['content-type'] : 'video/x-matroska' };
      if (r.headers['content-length']) { h['Content-Length'] = r.headers['content-length']; }
      if (r.headers['content-range']) { h['Content-Range'] = r.headers['content-range']; }
      var pos = 0, cr = /bytes (\d+)-/.exec(r.headers['content-range'] || '');
      if (r.statusCode === 206 && cr) { pos = parseInt(cr[1], 10); } else if (r.statusCode === 206) { pos = start; }
      if (start === 0 || (start < HEADLEN && I.patches.length)) { logAdd('#' + id + ' video desde el byte ' + pos + (I.patches.length ? ' (cabecera corregida)' : '')); }
      res.writeHead(r.statusCode, h);
      if (req.method === 'HEAD') { r.resume(); res.end(); return; }
      var P = I.patches, minAt = HEADLEN;
      for (var i = 0; i < P.length; i++) { if (P[i].at < minAt) { minAt = P[i].at; } }
      r.on('data', function (d) {
        if (closed) { return; }
        if (P.length && pos < HEADLEN && pos + d.length > minAt) { patchChunk(d, pos, P); }
        pos += d.length;
        /* control de flujo: si la TV no alcanza a leer, se espera (nada se acumula en la memoria de la TV) */
        if (res.write(d) === false) { r.pause(); }
      });
      res.on('drain', function () { if (!closed) { r.resume(); } });
      r.on('end', function () { try { res.end(); } catch (e) {} });
      r.on('error', function () { try { res.end(); } catch (e) {} });
    });
  });
}

function json(res, o) { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' }); res.end(JSON.stringify(o)); }
function handle(req, res) {
  var q = urlm.parse(req.url, true), p = q.pathname;
  try {
    if (p === '/ping') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end('ok'); return; }
    if (p === '/log') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); res.end(LOG.join('\n')); return; }
    if (p === '/mkv') { mkvHandle(req, res, q.query); return; }
    if (p === '/mkvinfo') {
      var u = String(q.query.u || '');
      mkvInfo(u, req.headers['user-agent'], function (I) { json(res, { ok: true, ver: VER, subs: I.subs, cues: I.cues, cambios: I.patches.length, nota: I.why }); });
      return;
    }
    res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }); res.end();
  } catch (e) { logAdd('error en ' + p + ': ' + e.message); try { res.writeHead(500, { 'Access-Control-Allow-Origin': '*' }); res.end(); } catch (e2) {} }
}
function startLocal(cb) {
  if (pserver) { cb(null); return; }
  pserver = http.createServer(handle);
  pserver.on('error', function (e) { pserver = null; cb(e); });
  pserver.listen(PPORT, '127.0.0.1', function () { logAdd('servicio v' + VER + ' listo'); cb(null); });
}
/* la app pide el servicio (suscripción): se abre el servidor local y se mantiene vivo mientras la app lo use */
function onProxy(message) {
  startLocal(function (err) {
    if (err && err.code !== 'EADDRINUSE') { message.respond({ returnValue: false, errorText: 'servicio: ' + (err.code || err.message) }); return; }
    if (message.isSubscription) { psubs[message.uniqueToken] = message; }
    if (!pkeep && svc && svc.activityManager && svc.activityManager.create) { try { svc.activityManager.create('yarcotvMkv', function (a) { pkeep = a; }); } catch (e) {} }
    message.respond({ returnValue: true, port: PPORT, ver: VER });
  });
}
/* la app se cerró: el servicio queda libre para que la TV lo cierre */
function onProxyCancel(message) {
  delete psubs[message.uniqueToken];
  var k; for (k in psubs) { if (psubs.hasOwnProperty(k)) { return; } }
  if (pkeep) { try { pkeep.complete(); } catch (e2) {} pkeep = null; }
}
function onLog(message) { message.respond({ returnValue: true, ver: VER, log: LOG.slice(-40) }); }

/* un error en un pedido nunca debe apagar todo el servicio */
process.on('uncaughtException', function (e) { try { logAdd('error interno: ' + (e && e.message)); } catch (e2) {} });

if (Service) {
  svc = new Service('com.yarcotv.app.service');
  svc.register('proxy', onProxy, onProxyCancel);
  svc.register('log', onLog);
}
if (!Service && process.env.RT_PROXY_TEST) { startLocal(function (e) { console.log('servicio de prueba', e || 'ok'); }); }
module.exports = { _test: { mkvInfo: mkvInfo, patchChunk: patchChunk, safeUrl: safeUrl } };
