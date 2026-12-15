/* YarcoTV: mini pagina web en la red de casa para escribir la cuenta desde el celular.
   Node 0.10 (webOS 2.x): solo ES5. */
var http = require('http');
var os = require('os');
var qs = require('querystring');
var crypto = require('crypto');
var Service;
try { Service = require('webos-service'); } catch (e) { Service = null; }

var PORT = 9197;
var server = null, token = '', subs = {}, keep = null, svc = null, lastKind = '';

function ip() {
  var nets = os.networkInterfaces(), k, i, a, best = '';
  for (k in nets) {
    if (!nets.hasOwnProperty(k)) { continue; }
    for (i = 0; i < nets[k].length; i++) {
      a = nets[k][i];
      if (a.family === 'IPv4' && !a.internal) {
        if (!best || /^(eth|wlan|en|wl)/.test(k)) { best = a.address; }
      }
    }
  }
  return best;
}

function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function page(msg, ok) {
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>YarcoTV</title><style>' +
    'body{margin:0;background:#141414;color:#fff;font-family:-apple-system,Roboto,Arial,sans-serif;padding:22px}' +
    'h1{color:#e50914;font-size:30px;margin:0 0 4px}p{color:#aaa;font-size:15px;line-height:1.4}' +
    '.tabs{display:flex;gap:8px;margin:18px 0}.tabs label{flex:1;text-align:center;padding:12px;border-radius:10px;background:#222;font-weight:bold}' +
    'input[type=radio]{display:none}#x:checked~.tabs .lx,#m:checked~.tabs .lm{background:#e50914;color:#fff}' +
    '.f{display:none}#x:checked~.fx,#m:checked~.fm{display:block}' +
    'span{display:block;font-size:14px;color:#bbb;margin:14px 0 6px}' +
    'input[type=text],input[type=url]{width:100%;box-sizing:border-box;padding:14px;font-size:17px;border-radius:10px;border:1px solid #444;background:#151515;color:#fff}' +
    'button{width:100%;margin-top:22px;padding:16px;font-size:18px;font-weight:bold;border:0;border-radius:12px;background:#e50914;color:#fff}' +
    '.ok{background:#173d1c;border:1px solid #2f7a38;padding:16px;border-radius:12px;color:#d7ffd9;font-size:17px}' +
    '.er{background:#3d1717;border:1px solid #7a2f2f;padding:16px;border-radius:12px;color:#ffd7d7}' +
    '</style></head><body><h1>YarcoTV</h1>' +
    (msg ? '<div class="' + (ok ? 'ok' : 'er') + '">' + esc(msg) + '</div>' : '') +
    (ok ? '<p><b>Puedes enviar otra</b> ahora mismo con el mismo formulario, sin volver a escanear.</p>' :
    '<p>Escribe aqu&iacute; tus datos y se enviar&aacute;n a tu TV. Puedes enviar varias, una tras otra. Funciona solo dentro de tu red de casa.</p>') +
    '<form method="POST" action="/' + token + '">' +
    '<input type="radio" name="t" value="x" id="x"' + (lastKind === 'm3u' ? '' : ' checked') + '><input type="radio" name="t" value="m" id="m"' + (lastKind === 'm3u' ? ' checked' : '') + '>' +
    '<div class="tabs"><label for="x" class="lx">Cuenta Xtream</label><label for="m" class="lm">Lista M3U</label></div>' +
    '<div class="f fx">' +
    '<span>Puedes pegar el enlace completo (get.php?username=...&amp;password=...) o llenar los 3 campos</span>' +
    '<span>Servidor o enlace completo</span><input type="text" name="host" placeholder="http://servidor.com:8080" autocapitalize="off" autocorrect="off">' +
    '<span>Usuario</span><input type="text" name="user" autocapitalize="off" autocorrect="off">' +
    '<span>Contrase&ntilde;a</span><input type="text" name="pass" autocapitalize="off" autocorrect="off">' +
    '</div><div class="f fm">' +
    '<span>Nombre de la lista</span><input type="text" name="name" placeholder="Mi lista">' +
    '<span>Enlace de la lista M3U</span><input type="url" name="url" placeholder="http://..." autocapitalize="off" autocorrect="off">' +
    '</div><button type="submit">Enviar a la TV</button></form>' +
    '</body></html>';
}

function push(data) {
  var k, n = 0;
  for (k in subs) {
    if (subs.hasOwnProperty(k)) { try { subs[k].respond({ returnValue: true, data: data }); n++; } catch (e) {} }
  }
  return n;
}

function parse(f) {
  if (f.t === 'm') {
    var u = String(f.url || '').replace(/^\s+|\s+$/g, '');
    if (!/^https?:\/\//i.test(u)) { return { err: 'El enlace debe empezar con http:// o https://' }; }
    return { kind: 'm3u', name: String(f.name || '').replace(/^\s+|\s+$/g, ''), url: u };
  }
  var h = String(f.host || '').replace(/^\s+|\s+$/g, ''), us = String(f.user || '').replace(/^\s+|\s+$/g, ''), p = String(f.pass || '').replace(/^\s+|\s+$/g, '');
  var mu = /[?&]username=([^&\s]+)/.exec(h), mp = /[?&]password=([^&\s]+)/.exec(h);
  if (mu && !us) { us = decodeURIComponent(mu[1]); }
  if (mp && !p) { p = decodeURIComponent(mp[1]); }
  var mh = /^(https?:\/\/[^\/?#\s]+)/i.exec(h);
  if (mh) { h = mh[1]; } else if (h && !/^https?:\/\//i.test(h)) { h = 'http://' + h.replace(/[\/?#].*$/, ''); }
  if (!h || !us || !p) { return { err: 'Falta el servidor, el usuario o la contrasena.' }; }
  return { kind: 'xtream', host: h, user: us, pass: p };
}

function startServer(cb) {
  if (server) { cb(null); return; }
  token = crypto.randomBytes(4).toString('hex');
  server = http.createServer(function (req, res) {
    var path = (req.url || '').split('?')[0];
    if (path !== '/' + token) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Escanea el codigo QR que aparece en la TV.'); return;
    }
    if (req.method === 'POST') {
      var body = '';
      req.on('data', function (c) { body += c; if (body.length > 20000) { req.connection.destroy(); } });
      req.on('end', function () {
        var d = parse(qs.parse(body)), html;
        if (!d.err) { lastKind = d.kind; }
        if (d.err) { html = page(d.err, false); }
        else { html = push(d) ? page('Listo: ' + (d.kind === 'm3u' ? 'lista "' + (d.name || 'M3U') + '"' : 'cuenta ' + d.user) + ' enviada a la TV.', true) : page('La TV no esta esperando datos. Vuelve a abrir el codigo QR en la TV.', false); }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(page('', false));
  });
  server.on('error', function (e) { server = null; cb(e); });
  server.listen(PORT, function () { cb(null); });
}

function stopIfIdle() {
  var k; for (k in subs) { if (subs.hasOwnProperty(k)) { return; } }
  if (server) { try { server.close(); } catch (e) {} server = null; }
  if (keep) { try { keep.complete(); } catch (e2) {} keep = null; }
}

function onStart(message) {
  startServer(function (err) {
    if (err) { message.respond({ returnValue: false, errorText: 'No se pudo abrir el puerto ' + PORT + ': ' + (err.code || err.message) }); return; }
    var addr = ip();
    if (message.isSubscription) { subs[message.uniqueToken] = message; }
    if (!keep && svc && svc.activityManager && svc.activityManager.create) {
      try { svc.activityManager.create('yarcotvLink', function (a) { keep = a; }); } catch (e) {}
    }
    message.respond({ returnValue: true, ip: addr, port: PORT, url: addr ? ('http://' + addr + ':' + PORT + '/' + token) : '' });
  });
}
function onCancel(message) { delete subs[message.uniqueToken]; stopIfIdle(); }


/* ===================== PROXY DE VIDEO (solo dentro de la TV) =====================
   La TV pide el video a http://127.0.0.1:9098/v?u=<enlace del proveedor> y este proxy lo trae.
   - UNA sola conexion con el proveedor a la vez: al adelantar, corta la anterior ANTES de abrir la nueva
     (muchos proveedores IPTV rechazan una segunda conexion y el video se congela).
   - Cada peticion sale del enlace original: si el proveedor redirige a un enlace con token que caduca,
     se pide uno nuevo en cada salto.
   - Si el proveedor rechaza o no responde, reintenta solo durante unos segundos.
   - Anota cada respuesta (sin usuario ni contrasena) para el diagnostico. */
var https = require('https');
var urlm = require('url');
/* red de seguridad: un error en una peticion no debe apagar todo el servicio */
process.on('uncaughtException', function (e) { try { plogAdd('error interno: ' + (e && e.message)); } catch (e2) {} });
var PPORT = 9198, pserver = null, psubs = {}, pcur = null, plog = [], pseq = 0, pT0 = Date.now();
var pcut = {}, pparallel = {};
function plogAdd(s) { plog.push(Math.round((Date.now() - pT0) / 100) / 10 + 's ' + s); if (plog.length > 80) { plog.shift(); } }
function shortRange(r) { if (!r) { return 'inicio'; } var m = /bytes=(\d+)-(\d*)/.exec(r); return m ? (Math.round(parseInt(m[1], 10) / 1048576) + 'MB-' + (m[2] ? Math.round(parseInt(m[2], 10) / 1048576) + 'MB' : '')) : r; }
/* consulta al proveedor Xtream cuantas conexiones de la cuenta ve abiertas: cb(usadas, maximo) o (-1) si no se puede */
var lastClose = 0;
function provCons(target, cb) {
  var m = /^(https?:\/\/[^\/]+)\/(?:movie|series|live)\/([^\/]+)\/([^\/]+)\//.exec(target);
  if (!m) { cb(-1, 0); return; }
  var u = m[1] + '/player_api.php?username=' + m[2] + '&password=' + m[3], o = urlm.parse(u), sec = o.protocol === 'https:';
  var fin = false, r;
  function end(a, b) { if (fin) { return; } fin = true; cb(a, b); }
  try {
    r = (sec ? https : http).request({ hostname: o.hostname, port: o.port || (sec ? 443 : 80), path: o.path, method: 'GET', agent: false, rejectUnauthorized: false, headers: { 'Connection': 'close' } }, function (up) {
      var body = '';
      up.setEncoding('utf8');
      up.on('data', function (c) { if (body.length < 20000) { body += c; } });
      up.on('end', function () {
        var d = null; try { d = JSON.parse(body); } catch (e) {}
        var ui = d && d.user_info;
        if (!ui) { end(-1, 0); return; }
        end(parseInt(ui.active_cons, 10) || 0, parseInt(ui.max_connections, 10) || 0);
      });
    });
    r.setTimeout(3000, function () { try { r.abort(); } catch (e) {} end(-1, 0); });
    r.on('error', function () { end(-1, 0); });
    r.end();
  } catch (e) { end(-1, 0); }
}
/* ---- 1) ENLACE FINAL DEL VIDEO ----
   Muchos proveedores responden /movie/... y /series/... con una redireccion a OTRO servidor de video (con ?token=).
   Ese primer servidor a veces tarda ~20 s. Antes se pasaba por el en cada salto; ahora se recuerda a donde
   manda y los saltos van directo al servidor de video. Si el enlace recordado deja de servir, se vuelve a pedir. */
var RES = {}, RES_TTL = 40 * 60000;
function resGet(t) { var r = RES[t]; return (r && Date.now() - r.at < RES_TTL) ? r.url : ''; }

/* ---- 2) MKV: cabecera corregida al vuelo ----
   a) Las TV LG con webOS 1 y 2 SIEMPRE muestran los subtitulos que vienen dentro del MKV, aunque se apaguen.
      El proxy marca esas pistas como "no subtitulo" en la cabecera (1 byte por pista): la TV ya no las dibuja.
      Si eliges subtitulos, se deja solo la pista elegida.
   b) El reproductor LG solo lee el PRIMER indice de busqueda (SeekHead). Si ahi no figura el indice de
      tiempos (Cues), no puede adelantar. El proxy lo agrega en el espacio libre (Void) que le sigue.
   Nada cambia de tamano ni de posicion: el resto del archivo pasa tal cual. */
var LASTREQ = {};
var PFNO = {}, IC = {}, ICL = [], HEADMAX = 1572864, TAILN = 4194304, PFN = 1048576, HEADWAIT = 4194304;
function isSer(t) { return /\/series\//.test(t); }
function isMkv(t) { return /\.(mkv|webm)(\?|$)/i.test(t); }
function useIC(t) { return isSer(t) || isMkv(t); }
function icGet(t, mk) {
  var c = IC[t];
  if (!c && mk) {
    c = IC[t] = { size: 0, ct: '', head: [], headLen: 0, tailFrom: -1, tail: [], tailLen: 0, pf: 0, mk: null, mkTried: 0 };
    ICL.push(t); while (ICL.length > 3) { delete IC[ICL.shift()]; }
  }
  return c;
}
function icRange(c, a) {
  if (!c || !c.size) { return null; }
  if (a < c.headLen) { return { from: 0, bufs: c.head, len: c.headLen }; }
  if (c.tailFrom >= 0 && a >= c.tailFrom && a < c.tailFrom + c.tailLen) { return { from: c.tailFrom, bufs: c.tail, len: c.tailLen }; }
  return null;
}
function icTee(c, pos, ch) {
  if (pos <= c.headLen && pos + ch.length > c.headLen && c.headLen < HEADMAX) {
    var hp = ch.slice(c.headLen - pos, c.headLen - pos + (HEADMAX - c.headLen)); c.head.push(hp); c.headLen += hp.length;
  }
  if (c.size && pos + ch.length > c.size - TAILN) {
    if (c.tailFrom < 0) { c.tailFrom = Math.max(pos, c.size - TAILN); c.tail = []; c.tailLen = 0; }
    var want = c.tailFrom + c.tailLen;
    if (pos <= want && pos + ch.length > want && c.tailLen < TAILN) {
      var tp = ch.slice(want - pos, want - pos + (TAILN - c.tailLen)); c.tail.push(tp); c.tailLen += tp.length;
    }
  }
}
/* EBML: numero de largo variable. id=true: identificador (se dejan los bits de largo) */
function vint(b, p, id) {
  if (p >= b.length) { return null; }
  var f = b[p], len = 1, mask = 0x80, i, v, ones;
  while (len <= 8 && !(f & mask)) { mask = mask >> 1; len++; }
  if (len > 8 || p + len > b.length) { return null; }
  if (id) { v = 0; for (i = 0; i < len; i++) { v = v * 256 + b[p + i]; } return { len: len, val: v }; }
  v = f & (mask - 1); ones = (v === mask - 1);
  for (i = 1; i < len; i++) { v = v * 256 + b[p + i]; if (b[p + i] !== 0xFF) { ones = false; } }
  return { len: len, val: v, unknown: ones };
}
function uintAt(b, p, n) { var v = 0; for (var i = 0; i < n; i++) { v = v * 256 + b[p + i]; } return v; }
function kids(b, a, z, fn) {
  var p = a, id, sz;
  while (p < z) {
    id = vint(b, p, true); if (!id) { return; } sz = vint(b, p + id.len, false); if (!sz) { return; }
    var ds = p + id.len + sz.len, de = ds + sz.val;
    if (de > z || de > b.length) { return; }
    fn(id.val, ds, de, p);
    p = de;
  }
}
function parseSeeks(b, a, z) {
  var out = [];
  kids(b, a, z, function (id, ds, de) {
    if (id !== 0x4DBB) { return; }
    var e = { id: 0, pos: -1 };
    kids(b, ds, de, function (id2, s2, e2) {
      if (id2 === 0x53AB) { e.id = uintAt(b, s2, e2 - s2); } else if (id2 === 0x53AC) { e.pos = uintAt(b, s2, e2 - s2); }
    });
    out.push(e);
  });
  return out;
}
function parseTracks(b, a, z) {
  var out = [];
  kids(b, a, z, function (id, ds, de) {
    if (id !== 0xAE) { return; }
    var t = { num: 0, type: 0, typeOff: -1, typeLen: 0, codec: '', lang: '', name: '' };
    kids(b, ds, de, function (id2, s2, e2) {
      if (id2 === 0xD7) { t.num = uintAt(b, s2, e2 - s2); }
      else if (id2 === 0x83) { t.type = uintAt(b, s2, e2 - s2); t.typeOff = s2; t.typeLen = e2 - s2; }
      else if (id2 === 0x86) { t.codec = b.toString('ascii', s2, e2); }
      else if (id2 === 0x22B59C) { t.lang = b.toString('ascii', s2, e2).replace(/\0/g, ''); }
      else if (id2 === 0x536E) { t.name = b.toString('utf8', s2, e2).replace(/\0/g, ''); }
    });
    out.push(t);
  });
  return out;
}
/* lee la cabecera del MKV (desde el byte 0) hasta tener las pistas */
function parseMkvHead(b) {
  var e = vint(b, 0, true);
  if (!e || e.val !== 0x1A45DFA3) { return { notMkv: true }; }
  var s = vint(b, e.len, false); if (!s) { return null; }
  var p = e.len + s.len + s.val, sid = vint(b, p, true); if (!sid) { return null; }
  if (sid.val !== 0x18538067) { return { notMkv: true }; }
  var ss = vint(b, p + sid.len, false); if (!ss) { return null; }
  var info = { segStart: p + sid.len + ss.len, heads: [], voids: [], tracks: null };
  p = info.segStart;
  while (p < b.length) {
    var id = vint(b, p, true); if (!id) { break; }
    var sz = vint(b, p + id.len, false); if (!sz) { break; }
    var hl = id.len + sz.len, end = p + hl + sz.val;
    if (id.val === 0x1F43B675 || sz.unknown) { break; }
    if (id.val === 0x114D9B74) { if (end > b.length) { break; } info.heads.push({ start: p, hl: hl, end: end, entries: parseSeeks(b, p + hl, end) }); }
    else if (id.val === 0xEC) { info.voids.push({ start: p, end: end }); }
    else if (id.val === 0x1654AE6B) { if (end > b.length) { break; } info.tracks = parseTracks(b, p + hl, end); return info; }
    p = end;
  }
  return info.tracks ? info : null;
}
function encSize(v, len) {
  var out = new Buffer(len), i;
  for (i = len - 1; i >= 0; i--) { out[i] = v % 256; v = Math.floor(v / 256); }
  out[0] = out[0] | (0x80 >> (len - 1));
  return out;
}
/* busca el indice de tiempos (Cues) en el final del archivo que esta en memoria: posicion relativa al Segment */
function findCues(c, mk) {
  if (!c || c.tailFrom < 0 || !c.tailLen) { return -1; }
  var t = Buffer.concat(c.tail, c.tailLen), i, h0 = mk.heads[0], k;
  /* 1) si el primer SeekHead apunta a un segundo SeekHead que esta al final, leer ahi */
  if (h0) {
    for (k = 0; k < h0.entries.length; k++) {
      if (h0.entries[k].id !== 0x114D9B74) { continue; }
      var abs = mk.segStart + h0.entries[k].pos - c.tailFrom;
      if (abs < 0 || abs >= t.length) { continue; }
      var id = vint(t, abs, true), sz = id ? vint(t, abs + id.len, false) : null;
      if (!id || id.val !== 0x114D9B74 || !sz) { continue; }
      var en = parseSeeks(t, abs + id.len + sz.len, Math.min(t.length, abs + id.len + sz.len + sz.val));
      for (i = 0; i < en.length; i++) { if (en[i].id === 0x1C53BB6B && en[i].pos > 0) { return en[i].pos; } }
    }
  }
  /* 2) si no, buscar el elemento Cues (1C 53 BB 6B) y comprobar que empieza con un CuePoint */
  for (i = t.length - 5; i >= 0; i--) {
    if (t[i] !== 0x1C || t[i + 1] !== 0x53 || t[i + 2] !== 0xBB || t[i + 3] !== 0x6B) { continue; }
    var s2 = vint(t, i + 4, false);
    if (!s2 || t[i + 4 + s2.len] !== 0xBB) { continue; }
    if (c.size && c.tailFrom + i + 4 + s2.len + s2.val > c.size) { continue; }
    return c.tailFrom + i - mk.segStart;
  }
  return -1;
}
/* arma el arreglo del indice: reescribe [primer SeekHead + Void que le sigue] con el mismo largo total */
function seekFix(c, mk, raw) {
  var h0 = mk.heads[0], k;
  if (!h0) { return null; }
  for (k = 0; k < h0.entries.length; k++) { if (h0.entries[k].id === 0x1C53BB6B) { return null; } }
  var vd = null;
  for (k = 0; k < mk.voids.length; k++) { if (mk.voids[k].start === h0.end) { vd = mk.voids[k]; } }
  if (!vd) { return { why: 'sin espacio libre' }; }
  var cues = findCues(c, mk);
  if (cues < 0) { return { why: 'no se encontro el indice' }; }
  /* Seek { SeekID = Cues, SeekPosition = entero de 8 bytes } = 21 bytes */
  var pb = new Buffer(8), v = cues; for (k = 7; k >= 0; k--) { pb[k] = v % 256; v = Math.floor(v / 256); }
  var entry = Buffer.concat([new Buffer([0x4D, 0xBB, 0x92, 0x53, 0xAB, 0x84, 0x1C, 0x53, 0xBB, 0x6B, 0x53, 0xAC, 0x88]), pb]);
  var kidsOld = raw.slice(h0.start + h0.hl, h0.end), total = vd.end - h0.start, L, rest, out;
  for (L = 1; L <= 8; L++) {
    var body = kidsOld.length + entry.length;
    if (body >= Math.pow(2, 7 * L) - 1) { continue; }
    rest = total - (4 + L + body);
    if (rest === 0 || rest >= 2) {
      out = new Buffer(total); out.fill(0);
      new Buffer([0x11, 0x4D, 0x9B, 0x74]).copy(out, 0); encSize(body, L).copy(out, 4); kidsOld.copy(out, 4 + L); entry.copy(out, 4 + L + kidsOld.length);
      if (rest >= 2) {
        var at = 4 + L + body, VL = rest - 1 >= 2 && rest - 2 > 126 ? 8 : 1;
        if (rest - 1 - VL < 0) { continue; }
        out[at] = 0xEC; encSize(rest - 1 - VL, VL).copy(out, at + 1);
      }
      return { off: h0.start, buf: out, cues: cues };
    }
  }
  return { why: 'no cabe' };
}
/* calcula (una vez por video) lo que hay que corregir en la cabecera */
function mkvPrep(c) {
  if (c.mk || !c.headLen) { return c.mk; }
  var raw = Buffer.concat(c.head, c.headLen), mk = parseMkvHead(raw);
  if (!mk) { return null; }
  if (mk.notMkv) { c.mk = { notMkv: true }; return c.mk; }
  mk.subs = [];
  for (var i = 0; i < mk.tracks.length; i++) { if (mk.tracks[i].type === 0x11) { mk.subs.push(mk.tracks[i]); } }
  var fx = seekFix(c, mk, raw);
  mk.fix = (fx && fx.buf) ? fx : null; mk.fixWhy = fx ? (fx.why || 'indice agregado') : 'el indice ya estaba bien';
  mk.needTail = !!(fx && fx.why === 'no se encontro el indice' && !c.tailLen);
  if (mk.fix) {
    var test = new Buffer(raw.length); raw.copy(test); mk.fix.buf.copy(test, mk.fix.off);
    var chk = parseMkvHead(test), ok = false;
    if (chk && chk.heads[0]) { for (i = 0; i < chk.heads[0].entries.length; i++) { if (chk.heads[0].entries[i].id === 0x1C53BB6B && chk.heads[0].entries[i].pos === mk.fix.cues) { ok = true; } } }
    if (!ok || !chk.tracks || chk.tracks.length !== mk.tracks.length) { mk.fix = null; mk.fixWhy = 'arreglo descartado (no paso la prueba)'; }
  }
  c.mk = mk;
  return mk;
}
/* lista de cambios para esta peticion (sk = pista de subtitulos a dejar; -1 = ninguna; null = no tocar) */
function mkvPatches(c, sk) {
  var mk = c && c.mk, out = [], n = 0, i;
  if (!mk || mk.notMkv) { return out; }
  if (mk.needTail && c.tailLen) { c.mk = null; mk = mkvPrep(c) || mk; c.mk = mk; mk.needTail = false; }
  if (mk.fix) { out.push({ off: mk.fix.off, buf: mk.fix.buf }); }
  if (sk !== null) {
    for (i = 0; i < mk.subs.length; i++) {
      var t = mk.subs[i];
      if (n++ === sk || t.typeOff < 0 || t.typeLen !== 1) { continue; }
      out.push({ off: t.typeOff, buf: new Buffer([0x20]) });
    }
  }
  return out;
}
function patchChunk(pt, pos, ch) {
  var cp = null, i;
  for (i = 0; i < pt.length; i++) {
    var a = pt[i].off, z = a + pt[i].buf.length;
    if (z <= pos || a >= pos + ch.length) { continue; }
    if (!cp) { cp = new Buffer(ch.length); ch.copy(cp); }
    var s = Math.max(a, pos), e = Math.min(z, pos + ch.length);
    pt[i].buf.copy(cp, s - pos, s - a, e - a);
  }
  return cp || ch;
}
/* estado para la app: si el proxy esta esperando al proveedor o recibiendo video */
var PST = { pend: 0, lastData: 0, up: 0 };
/* esperar a que el proveedor suelte la conexion anterior (si se cerro hace poco) */
function waitSlot(target, id, isClosed, cb) {
  if (Date.now() - lastClose > 15000) { cb(); return; }
  var w0 = Date.now(), first = true;
  (function poll() {
    if (isClosed()) { return; }
    provCons(target, function (used, max) {
      if (isClosed()) { return; }
      var el = Date.now() - w0;
      if (used < 0 || !max || used < max) { if (!first || el > 200) { plogAdd('#' + id + ' proveedor libre ' + (used < 0 ? '?' : used + '/' + max) + ' tras ' + Math.round(el / 100) / 10 + 's'); } cb(); return; }
      if (el > 15000) { plogAdd('#' + id + ' proveedor sigue ocupado ' + used + '/' + max + ': se intenta igual'); cb(); return; }
      if (first) { plogAdd('#' + id + ' esperando que el proveedor suelte la conexion (' + used + '/' + max + ')'); first = false; }
      setTimeout(poll, 600);
    });
  }());
}
/* traer el final del archivo MKV (donde guarda su indice) antes de empezar a verlo */
function prefetchTail(target, id, req, cb) {
  var c = icGet(target, true), t0 = Date.now(), done = false, r = null, gone = false;
  c.pf = 1; PST.pend++;
  req.on('close', function () { gone = true; if (r) { try { r.abort(); } catch (e) {} } });
  function fin(m, bad) { if (done) { return; } done = true; PST.pend = Math.max(0, PST.pend - 1); if (r) { try { r.abort(); } catch (e) {} } lastClose = Date.now(); if (bad && !gone) { PFNO[urlm.parse(target).host] = 1; } plogAdd('#' + id + ' indice MKV: ' + m + (bad ? ' (se aprendera al adelantar)' : '')); cb(); }
  var att = 0;
  /* el servidor principal a veces se cuelga: se reintenta rapido (max 3 veces) y eso no cuenta como "no sirve" */
  function retry(why) {
    if (done) { return; }
    if (++att < 3) { plogAdd('#' + id + ' indice MKV: ' + why + ', reintento ' + att); lastClose = Date.now(); get(target, 0, false); }
    else { fin(why + ' (3 intentos)', false); }
  }
  function get(u, hops, fromRes) {
    var o = urlm.parse(u), sec = o.protocol === 'https:', mod = sec ? https : http, dead = false, rr;
    var opts = { hostname: o.hostname, port: o.port || (sec ? 443 : 80), path: o.path, method: 'GET', agent: false,
      headers: { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0', 'Accept': '*/*', 'Connection': 'close', 'Range': 'bytes=-' + PFN } };
    if (sec) { opts.rejectUnauthorized = false; }
    function kill() { dead = true; try { rr.abort(); } catch (e) {} }
    function bad(why) {
      if (dead || done) { return; } kill();
      if (fromRes) { delete RES[target]; get(target, 0, false); return; }
      retry(why);
    }
    try { rr = r = mod.request(opts); } catch (e) { fin('enlace invalido', true); return; }
    rr.on('response', function (up) {
      if (dead || done) { up.resume(); return; }
      var st = up.statusCode;
      if (st >= 300 && st < 400 && up.headers.location && hops < 6) { dead = true; up.resume(); get(urlm.resolve(u, up.headers.location), hops + 1, false); return; }
      if (st >= 400 && fromRes) { up.resume(); bad('enlace recordado vencido'); return; }
      var m = /bytes (\d+)-(\d+)\/(\d+)/.exec(up.headers['content-range'] || '');
      if (st !== 206 || !m) { up.resume(); dead = true; fin('el proveedor no lo entrega por separado (' + st + ')', true); return; }
      if (u !== target) { RES[target] = { url: u, at: Date.now() }; }
      var A = parseInt(m[1], 10), S = parseInt(m[3], 10), bufs = [], len = 0;
      up.on('data', function (ch) { PST.lastData = Date.now(); if (len < PFN + 65536) { bufs.push(ch); len += ch.length; } });
      up.on('end', function () {
        if (done || dead) { return; }
        c.size = S; c.ct = c.ct || up.headers['content-type'] || '';
        c.tailFrom = A; c.tail = bufs; c.tailLen = len;
        fin('final del archivo en memoria (' + Math.round(len / 1024) + 'KB) en ' + (Date.now() - t0) + 'ms' + (hops || fromRes ? ' (servidor de video directo)' : ''));
      });
      up.on('error', function () { bad('error al recibir'); });
    });
    rr.setTimeout(5000, function () { bad('sin respuesta en 5 s'); });
    rr.on('error', function (e) { bad('error ' + (e.code || e.message)); });
    rr.end();
  }
  waitSlot(target, id, function () { return gone || done; }, function () { if (gone) { fin('la TV ya no espera'); return; } var ru = resGet(target); get(ru || target, 0, !!ru); });
}
/* responder a la TV con lo que ya esta en memoria; si quiere mas, seguir desde el proveedor */
function serveCached(req, res, target, c, a, b, bounded, reg, id, sk) {
  var tvGone = false;
  req.on('close', function () { tvGone = true; });
  var all = Buffer.concat(reg.bufs, reg.len), s = a - reg.from, e = Math.min(reg.len, b - reg.from + 1), next = reg.from + e;
  try {
    res.writeHead(206, { 'Content-Type': c.ct || 'video/x-matroska', 'Accept-Ranges': 'bytes', 'Content-Range': 'bytes ' + a + '-' + b + '/' + c.size,
      'Content-Length': String(b - a + 1), 'Cache-Control': 'no-cache' });
  } catch (e0) { return; }
  var ok = res.write(patchChunk(mkvPatches(c, sk), a, all.slice(s, e)));
  plogAdd('#' + id + ' ' + shortRange('bytes=' + a + '-') + ' desde memoria ' + Math.round((e - s) / 1024) + 'KB (sin usar al proveedor)');
  if (next > b) { res.end(); return; }
  function goOn() {
    setTimeout(function () {
      if (tvGone) { return; }
      /* si ya llego otro pedido de este video (la TV o FFmpeg saltaron), no se sigue: no se le quita la conexion al nuevo */
      if (LASTREQ[target] !== id) { plogAdd('#' + id + ' ya hay un pedido mas nuevo: no se sigue desde el proveedor'); try { res.end(); } catch (e1) {} return; }
      plogAdd('#' + id + ' la TV quiere mas: sigue desde el proveedor en ' + Math.round(next / 1048576) + 'MB');
      upstream(req, res, target, 'bytes=' + next + '-' + (bounded ? b : ''), id, next, sk);
    }, 900);
  }
  if (ok) { goOn(); } else { res.once('drain', goOn); }
}
function proxyHandle(req, res) {
  var q = urlm.parse(req.url || '', true);
  if (q.pathname === '/ping') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end('ok'); return; }
  if (q.pathname === '/log') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); res.end(plog.join('\n')); return; }
  if (q.pathname === '/state') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ pend: PST.pend, dataAgo: PST.lastData ? Date.now() - PST.lastData : -1 })); return;
  }
  if (q.pathname === '/fl') { flHandle(req, res, q.query); return; }
  if (q.pathname === '/flsub') { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' }); res.end(JSON.stringify(flSub(q.query))); return; }
  if (q.pathname === '/flinfo') { res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(flInfo(q.query.u ? String(q.query.u) : ''))); return; }
  if (q.pathname === '/info') {
    var ci = q.query.u ? IC[String(q.query.u)] : null, mki = ci && ci.mk, o = { mkv: false };
    if (mki && !mki.notMkv) {
      o.mkv = true; o.fix = mki.fixWhy; o.subs = [];
      for (var si = 0; si < mki.subs.length; si++) { o.subs.push({ lang: mki.subs[si].lang, name: mki.subs[si].name, codec: mki.subs[si].codec }); }
    } else if (ci && !mki) { o.pending = true; }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(o)); return;
  }
  if (q.pathname !== '/v' || !q.query.u) { res.writeHead(404); res.end(); return; }
  var target = String(q.query.u), range = req.headers.range || '', id = ++pseq;
  LASTREQ[target] = id;
  var sk = (q.query.sk !== undefined && q.query.sk !== '') ? (parseInt(q.query.sk, 10) || 0) : null;
  if (useIC(target) && req.method !== 'HEAD') {
    var c = icGet(target, false), rm = /bytes=(\d+)-(\d*)/.exec(range);
    if (c && c.size && rm) {
      var a = parseInt(rm[1], 10), b = rm[2] ? parseInt(rm[2], 10) : c.size - 1, reg = icRange(c, a);
      if (reg && a <= b && b < c.size && (a >= c.headLen || !isMkv(target) || c.mk)) { serveCached(req, res, target, c, a, b, !!rm[2], reg, id, sk); return; }
    }
    if (isMkv(target) && (!c || !c.pf) && !PFNO[urlm.parse(target).host]) {
      var tvGone = false;
      req.on('close', function () { tvGone = true; });
      if (pcur) { pcur.cut(); pcur = null; }
      prefetchTail(target, id, req, function () {
        if (tvGone) { plogAdd('#' + id + ' la TV ya no espera'); return; }
        var c2 = icGet(target, false), rm2 = /bytes=(\d+)-(\d*)/.exec(range);
        if (c2 && c2.size && rm2) {
          var a2 = parseInt(rm2[1], 10), b2 = rm2[2] ? parseInt(rm2[2], 10) : c2.size - 1, reg2 = icRange(c2, a2);
          if (reg2 && a2 <= b2 && b2 < c2.size && (a2 >= c2.headLen || c2.mk)) { serveCached(req, res, target, c2, a2, b2, !!rm2[2], reg2, id, sk); return; }
        }
        upstream(req, res, target, range, id, -1, sk);
      });
      return;
    }
  }
  upstream(req, res, target, range, id, -1, sk);
}
/* pedir al proveedor (splice >= 0: la respuesta a la TV ya empezo desde memoria y aqui se continua) */
function upstream(req, res, target, range, id, splice, sk) {
  var rk = target + '|' + range, ic = useIC(target), mkv = isMkv(target);
  var t0 = Date.now(), tries = 0, hops = 0, closed = false, streaming = false, sent = 0, upReq = null, pendOn = true;
  PST.pend++; PST.up++;
  function pendOff() { if (pendOn) { pendOn = false; PST.pend = Math.max(0, PST.pend - 1); PST.up = Math.max(0, PST.up - 1); } }
  /* si la TV usa dos conexiones a la vez para este video (y la cortamos sin querer), dejarla */
  if (pcut[rk] && Date.now() - pcut[rk] < 4000 && !pparallel[target]) { pparallel[target] = true; plogAdd('#' + id + ' la TV usa 2 conexiones: se permiten'); }
  var me = { id: id, rk: rk, target: target, cut: function () {
    if (closed) { return; } closed = true; pcut[rk] = Date.now(); pendOff();
    if (upReq) { try { upReq.abort(); } catch (e) {} }
    lastClose = Date.now();
    try { res.end(); } catch (e2) {}
    try { req.socket.destroy(); } catch (e3) {}
    plogAdd('#' + id + ' cortada (nuevo salto) ' + Math.round(sent / 1048576) + 'MB');
  } };
  if (pcur && pcur !== me && !(pparallel[target] && pcur.target === target)) { pcur.cut(); }
  pcur = me;
  req.on('close', function () { pendOff(); if (!closed) { closed = true; if (upReq) { try { upReq.abort(); } catch (e) {} lastClose = Date.now(); } plogAdd('#' + id + ' la TV cerro ' + Math.round(sent / 1048576) + 'MB'); } if (pcur === me) { pcur = null; } });
  function fail(why) {
    if (closed) { return; }
    if (streaming) { closed = true; pendOff(); try { res.end(); } catch (e0) {} plogAdd('#' + id + ' se corto el envio: ' + why); if (pcur === me) { pcur = null; } return; }
    tries++;
    if (tries <= 10 && Date.now() - t0 < 20000) {
      plogAdd('#' + id + ' ' + shortRange(range) + ' reintento ' + tries + ': ' + why);
      lastClose = Date.now();
      setTimeout(function () { hops = 0; start(); }, tries < 3 ? 600 : 1500);
      return;
    }
    closed = true; pendOff(); plogAdd('#' + id + ' ' + shortRange(range) + ' FALLO: ' + why);
    try { res.writeHead(502, { 'Content-Type': 'text/plain' }); } catch (e) {}
    try { res.end(); } catch (e1) {}
    if (pcur === me) { pcur = null; }
  }
  function go(u, fromRes) {
    if (closed) { return; }
    var o = urlm.parse(u), sec = o.protocol === 'https:', mod = sec ? https : http, ended = false;
    var hd = { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0', 'Accept': '*/*', 'Connection': 'close' };
    if (range) { hd.Range = range; }
    var opts = { hostname: o.hostname, port: o.port || (sec ? 443 : 80), path: o.path, method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers: hd, agent: false };
    if (sec) { opts.rejectUnauthorized = false; }
    var r;
    function once(fn) { return function (a) { if (ended) { return; } ended = true; fn(a); }; }
    var onErr = once(function (why) {
      if (closed) { return; }
      /* el enlace del servidor de video recordado ya no sirve: volver a pedirlo al proveedor, sin esperar */
      if (fromRes && !streaming) { delete RES[target]; plogAdd('#' + id + ' el enlace recordado dejo de servir (' + why + '): se pide de nuevo'); hops = 0; go(target, false); return; }
      fail(why);
    });
    try { r = mod.request(opts); } catch (e) { onErr('enlace invalido'); return; }
    upReq = r;
    r.on('response', function (up) {
      if (closed) { try { r.abort(); } catch (e) {} return; }
      var st = up.statusCode;
      if (st >= 300 && st < 400 && up.headers.location && hops < 6) {
        hops++; ended = true; up.resume(); go(urlm.resolve(u, up.headers.location), false); return;
      }
      if (st >= 400) { up.resume(); onErr('el proveedor respondio ' + st); return; }
      var crm = /bytes (\d+)-(\d+)\/(\d+)/.exec(up.headers['content-range'] || '');
      if (splice >= 0 && (st !== 206 || !crm || parseInt(crm[1], 10) !== splice)) {
        ended = true; closed = true; pendOff(); up.resume(); try { r.abort(); } catch (e4) {} lastClose = Date.now();
        try { res.end(); } catch (e5) {}
        plogAdd('#' + id + ' no se pudo seguir desde el proveedor (' + st + ')'); if (pcur === me) { pcur = null; } return;
      }
      ended = true; streaming = true; pendOff();
      if (u !== target && (st === 200 || st === 206)) { RES[target] = { url: u, at: Date.now() }; }
      /* ya llega video: la TV puede dejar de leer un rato (pausa o memoria llena) sin que se corte */
      r.setTimeout(60000);
      plogAdd('#' + id + ' ' + shortRange(range) + ' -> ' + st + (range && st === 200 ? ' (NO acepta saltos)' : '') + ' en ' + (Date.now() - t0) + 'ms' + (fromRes ? ' directo' : (hops ? ' redir ' + hops : '')) + (tries ? ' tras ' + tries + ' reintentos' : ''));
      var h = {}, keys = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag'], i;
      for (i = 0; i < keys.length; i++) { if (up.headers[keys[i]]) { h[keys[i]] = up.headers[keys[i]]; } }
      h['Cache-Control'] = 'no-cache';
      var pos = crm ? parseInt(crm[1], 10) : 0, cc = null;
      if (ic && req.method !== 'HEAD') {
        cc = icGet(target, true);
        if (crm) { cc.size = parseInt(crm[3], 10); } else if (st === 200 && up.headers['content-length']) { cc.size = parseInt(up.headers['content-length'], 10) || 0; }
        if (!cc.ct && up.headers['content-type']) { cc.ct = up.headers['content-type']; }
      }
      up.on('data', function (ch) { sent += ch.length; PST.lastData = Date.now(); });
      up.on('error', function () { fail('error al recibir'); });
      up.on('end', function () { if (pcur === me) { pcur = null; } });
      /* peliculas y series que no son MKV: igual que siempre */
      if (!mkv || req.method === 'HEAD' || !cc || (st !== 200 && st !== 206)) {
        if (cc && (st === 206 || st === 200)) { up.on('data', function (ch) { icTee(cc, pos, ch); pos += ch.length; }); }
        if (splice < 0) { try { res.writeHead(st, h); } catch (e) { try { r.abort(); } catch (e2) {} return; } }
        up.pipe(res);
        return;
      }
      /* MKV: si la respuesta trae la cabecera y aun no se leyo, se junta hasta leer las pistas y se corrige al pasar */
      var pos0 = pos, hold = [], holdLen = 0, flowing = false;
      function startFlow() {
        flowing = true;
        if (splice < 0) { try { res.writeHead(st, h); } catch (e) { try { r.abort(); } catch (e2) {} return; } }
        var pt = mkvPatches(cc, sk), p0 = pos0, k;
        if (cc.mk && cc.mk.notMkv && !cc.mkLogged) { cc.mkLogged = true; plogAdd('#' + id + ' el archivo dice .mkv pero no es MKV: se envia tal cual'); }
        if (cc.mk && !cc.mk.notMkv && !cc.mkLogged) { cc.mkLogged = true; plogAdd('#' + id + ' MKV: ' + cc.mk.subs.length + ' pista(s) de subtitulos' + (sk === null ? '' : (sk < 0 ? ' ocultas' : ', se deja la ' + (sk + 1))) + ' · indice: ' + cc.mk.fixWhy); }
        for (k = 0; k < hold.length; k++) { var hb = patchChunk(pt, p0, hold[k]); p0 += hold[k].length; if (!res.write(hb)) { up.pause(); res.once('drain', function () { up.resume(); }); } }
        hold = null;
      }
      up.on('data', function (ch) {
        icTee(cc, pos, ch);
        var p = pos; pos += ch.length;
        if (!flowing) {
          hold.push(ch); holdLen += ch.length;
          var ready = pos0 > 0 || !!cc.mk || !!mkvPrep(cc);
          if (!ready && (holdLen >= HEADWAIT || cc.headLen >= HEADMAX)) { cc.mk = { notMkv: true }; plogAdd('#' + id + ' MKV: cabecera no reconocida o muy grande, se envia tal cual'); ready = true; }
          if (ready) { startFlow(); }
          return;
        }
        var out = patchChunk(mkvPatches(cc, sk), p, ch);
        if (!res.write(out)) { up.pause(); res.once('drain', function () { up.resume(); }); }
      });
      up.on('end', function () { if (!flowing) { startFlow(); } try { res.end(); } catch (e6) {} });
    });
    r.setTimeout(fromRes || hops ? 25000 : 7000, function () { try { r.abort(); } catch (e) {} lastClose = Date.now(); if (streaming) { fail('el proveedor dejo de enviar'); } else { onErr('sin respuesta'); } });
    r.on('error', function (e) { if (streaming) { fail(e.code || 'error'); } else { onErr(e.code || e.message || 'error'); } });
    r.end();
  }
  function start() { waitSlot(target, id, function () { return closed; }, function () { var ru = resGet(target); go(ru || target, !!ru); }); }
  start();
}
/* ===================== MODO FLUIDO (FFmpeg dentro de la TV) =====================
   Planes de FFmpeg, presupuesto de 28 s y cabecera Accept-Ranges: none adaptados de XUPER-HYDRA-PORT-WEBOS
   (cristianco7, licencia MIT: ver THIRD_PARTY.txt).
   La TV no siempre maneja bien el archivo del proveedor (MKV, HEVC, audio DTS, indices raros, subtitulos
   que no se pueden apagar). En modo fluido FFmpeg lee el archivo (a traves del proxy, asi se sigue usando
   UNA sola conexion con el proveedor y el enlace directo al servidor de video) y lo reempaqueta sin tocar
   la imagen en MP4 por partes (o MPEG-TS), que la TV reproduce de forma estable:
   - empieza en el segundo pedido (-ss): adelantar = reiniciar FFmpeg en el nuevo minuto;
   - deja fuera los subtitulos internos;
   - pasa el audio elegido; si la TV no lo soporta (DTS, TrueHD, Opus...) lo convierte a AAC.
   FFmpeg: compilacion estatica armhf 7.0.2 (GPLv3, licencia incluida en el instalador). */
var cp = require('child_process'), fs = require('fs'), pathm = require('path');
var FF_SRC = process.env.RT_FFMPEG || pathm.join(__dirname, 'ffmpeg'), FF_TMP = '/tmp/yarcotv-ffmpeg';
var FF = { path: '', why: 'sin probar', busy: false, waiters: [], log: [] };
var FL = { cur: null, info: {}, need: {} }, FL_HIST = 25165824, FL_PIDS = '/tmp/yarcotv-ffmpeg.pids';
/* FFmpeg que quedaron de un arranque anterior del servicio (webOS puede reiniciarlo): se cierran al empezar */
function flPids() { try { return JSON.parse(fs.readFileSync(FL_PIDS, 'utf8')) || []; } catch (e) { return []; } }
function flPidSet(list) { try { fs.writeFileSync(FL_PIDS, JSON.stringify(list)); } catch (e) {} }
function flPidAdd(pid) { var l = flPids(); l.push(pid); flPidSet(l.slice(-20)); }
function flPidDel(pid) { var l = flPids(), o = [], i; for (i = 0; i < l.length; i++) { if (l[i] !== pid) { o.push(l[i]); } } flPidSet(o); }
function flCleanup() {
  var l = flPids(), i, n = 0;
  for (i = 0; i < l.length; i++) {
    var cmd = ''; try { cmd = fs.readFileSync('/proc/' + l[i] + '/cmdline', 'utf8'); } catch (e) {}
    if (cmd.indexOf('ffmpeg') >= 0) { try { process.kill(l[i], 'SIGKILL'); n++; } catch (e2) {} }
  }
  flPidSet([]);
  if (n) { plogAdd('fluido: se cerraron ' + n + ' FFmpeg que quedaron abiertos'); }
}
function ffLog(s) { FF.log.push(Math.round((Date.now() - pT0) / 100) / 10 + 's ' + s); if (FF.log.length > 40) { FF.log.shift(); } }
function ffVer(o) { var m = /ffmpeg version (\S+)/.exec(o || ''); return m ? m[1] : '?'; }
function ffTest(p, cb) {
  var done = false, pr = null, out = '';
  function end(ok) { if (done) { return; } done = true; try { pr.kill('SIGKILL'); } catch (e) {} cb(ok, out); }
  try { pr = cp.spawn(p, ['-version'], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { end(false); return; }
  pr.stdout.on('data', function (d) { if (out.length < 400) { out += d; } });
  pr.on('error', function () { end(false); });
  pr.on('close', function (code) { end(code === 0 && /ffmpeg version/i.test(out)); });
  setTimeout(function () { end(false); }, 25000);
}
/* deja FFmpeg listo: primero desde la carpeta de la app; si la TV no deja ejecutarlo ahi, se copia a /tmp */
function ffReady(cb) {
  if (FF.path) { cb(FF.path); return; }
  FF.waiters.push(cb);
  if (FF.busy) { return; }
  FF.busy = true; FF.why = 'preparando';
  function fin(p, why) {
    FF.busy = false; FF.path = p; FF.why = why; ffLog('ffmpeg: ' + why); plogAdd('ffmpeg: ' + why);
    var w = FF.waiters; FF.waiters = [];
    for (var i = 0; i < w.length; i++) { w[i](p); }
  }
  if (!fs.existsSync(FF_SRC)) { fin('', 'no viene en el instalador'); return; }
  try { fs.chmodSync(FF_SRC, 493); } catch (e0) {}
  ffTest(FF_SRC, function (ok, out) {
    if (ok) { fin(FF_SRC, 'listo ' + ffVer(out)); return; }
    function tryTmp() { ffTest(FF_TMP, function (ok2, o2) { fin(ok2 ? FF_TMP : '', ok2 ? 'listo desde /tmp ' + ffVer(o2) : 'esta TV no deja ejecutarlo'); }); }
    var a = 0, b = -1;
    try { a = fs.statSync(FF_SRC).size; } catch (e1) {}
    try { b = fs.statSync(FF_TMP).size; } catch (e2) {}
    if (a > 0 && a === b) { try { fs.chmodSync(FF_TMP, 493); } catch (e3) {} tryTmp(); return; }
    ffLog('copiando ffmpeg a /tmp');
    var rs = fs.createReadStream(FF_SRC), ws = fs.createWriteStream(FF_TMP + '.part'), over = false;
    function done(err) {
      if (over) { return; } over = true;
      if (err) { fin('', 'no se pudo copiar (' + (err.code || err) + ')'); return; }
      setTimeout(function () {
        try { fs.renameSync(FF_TMP + '.part', FF_TMP); fs.chmodSync(FF_TMP, 493); } catch (e4) { fin('', 'no se pudo copiar (' + (e4.code || e4) + ')'); return; }
        tryTmp();
      }, 200);
    }
    rs.on('error', done); ws.on('error', done);
    ws.on('finish', function () { done(null); }); ws.on('close', function () { done(null); });
    rs.pipe(ws);
  });
}
/* audio que la TV no reproduce: se convierte a AAC */
var FL_BADAUDIO = /^(dts|truehd|mlp|opus|vorbis|flac|pcm|alac|wma|cook|ra_|eac3|e-ac-3|ac3)/i;
/* subtitulos en modo fluido: el mismo FFmpeg saca aparte la pista elegida como texto WebVTT (solo subtitulos de texto) */
var FL_TXTSUB = /^(subrip|srt|ass|ssa|mov_text|webvtt|text|microdvd|subviewer|tx3g)/i, FL_SUBDIR = require('os').tmpdir();
function flKill(s, why) {
  if (!s || s.dead) { return; }
  s.dead = true; clearTimeout(s.parkT); clearTimeout(s.watchT);
  if (s.pendOn) { s.pendOn = false; PST.pend = Math.max(0, PST.pend - 1); }
  try { s.proc.kill('SIGKILL'); } catch (e) {}
  if (s.res) { try { s.res.end(); } catch (e2) {} s.res = null; }
  if (FL.cur === s) { FL.cur = null; }
  plogAdd('#' + s.id + ' fluido: se cierra (' + why + ') ' + Math.round(s.out / 1048576) + 'MB');
}
/* cabeceras recien con el primer video: si FFmpeg no arranca, la TV recibe un error y no un video vacio.
   Accept-Ranges: none -> la TV no intenta saltar dentro de esta transmision (adelantar = otro pedido) */
function flHead(s) {
  if (!s.res || s.res.headersSent) { return; }
  try { s.res.writeHead(200, { 'Content-Type': s.f === 'ts' ? 'video/mp2t' : 'video/mp4', 'Accept-Ranges': 'none', 'Cache-Control': 'no-cache', 'Connection': 'close', 'Access-Control-Allow-Origin': '*' }); } catch (e) {}
}
function flSend(s, d) {
  if (!s.res) { return; }
  flHead(s);
  if (!s.res.write(d)) { s.proc.stdout.pause(); var r = s.res; r.once('drain', function () { if (s.res === r && !s.dead) { s.proc.stdout.resume(); } }); }
}
var FL_PLANS = [{ via: 'proxy', aac: false }, { via: 'proxy', aac: true }, { via: 'direct', aac: false }], FL_BUDGET = 28000;
function flStart(ff, target, t, a, f, key, id, plan, deadline, sb) {
  sb = (sb >= 0) ? sb : -1; plan = plan || 0; deadline = deadline || (Date.now() + FL_BUDGET);
  var pl = FL_PLANS[plan] || FL_PLANS[0];
  var nd = FL.need[target] || {}, s = { key: key, target: target, t: t, a: a, f: f, id: id, hist: [], histLen: 0, histOk: true, res: null, dead: false,
    decided: false, out: 0, err: '', pendOn: true, at: Date.now(), inp: { dur: 0, video: '', audios: [], subs: [] }, mapped: false, plan: plan, deadline: deadline, sb: sb, subFile: '' };
  if (pl.aac) { nd = { aac: true, hv: nd.hv }; }
  PST.pend++;
  var direct = pl.via === 'direct' || /\.m3u8(\?|$)/i.test(target);
  var input = direct ? (resGet(target) || target) : 'http://127.0.0.1:' + PPORT + '/v?u=' + encodeURIComponent(target);
  /* sondeo corto: tras un salto, FFmpeg entrega antes el primer fragmento */
  var args = ['-hide_banner', '-nostats', '-loglevel', 'info', '-nostdin', '-probesize', '1048576', '-analyzeduration', '1000000',
    '-rw_timeout', '40000000', '-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_delay_max', '4'];
  if (t > 0) { args.push('-ss', String(t)); }
  args.push('-i', input, '-map', '0:v:0?', '-map', '0:a:' + (a >= 0 ? a : 0) + '?', '-sn', '-dn', '-c:v', 'copy');
  if (nd.aac) { args.push('-c:a', 'aac', '-ac', '2', '-b:a', '160k', '-ar', '48000', '-af', 'aresample=async=1'); } else { args.push('-c:a', 'copy'); }
  if (nd.hv && f === 'mp4') { args.push('-tag:v', 'hvc1'); }
  args.push('-avoid_negative_ts', 'make_zero', '-max_muxing_queue_size', '4096', '-flush_packets', '1');
  if (f === 'ts') { args.push('-mpegts_flags', '+resend_headers', '-f', 'mpegts', 'pipe:1'); }
  else { args.push('-movflags', 'frag_keyframe+empty_moov+default_base_moof', '-f', 'mp4', 'pipe:1'); }
  if (sb >= 0) {
    s.subFile = pathm.join(FL_SUBDIR, 'yarcotv-sub-' + id + '.vtt');
    if (FL.sub && FL.sub.file) { try { fs.unlinkSync(FL.sub.file); } catch (eu) {} }
    FL.sub = { target: target, t: t, sb: sb, file: s.subFile, fail: false };
    args.push('-map', '0:s:' + sb, '-c:s', 'webvtt', '-flush_packets', '1', '-f', 'webvtt', '-y', s.subFile);
    /* tiempo real del primer fotograma (el video empieza en el fotograma clave anterior al minuto pedido):
       la app lo usa para que el subtitulo coincida con la imagen */
    args.push('-map', '0:v:0', '-c:v', 'copy', '-frames:v', '1', '-avoid_negative_ts', 'disabled', '-f', 'framemd5', 'pipe:2');
  }
  try { s.proc = cp.spawn(ff, args, { stdio: ['ignore', 'pipe', 'pipe'] }); flPidAdd(s.proc.pid); }
  catch (e) { s.dead = true; s.pendOn = false; PST.pend = Math.max(0, PST.pend - 1); plogAdd('#' + id + ' fluido: no arranco ffmpeg'); return s; }
  plogAdd('#' + id + ' fluido: ffmpeg desde ' + Math.round(t) + 's' + (f === 'ts' ? ' (TS)' : ' (MP4)') + (nd.aac ? ' audio->AAC' : '') + (nd.hv ? ' hvc1' : '') + (a > 0 ? ' audio ' + (a + 1) : '') + (sb >= 0 ? ' subtitulos ' + (sb + 1) : '') + ' · plan ' + (plan + 1) + '/' + FL_PLANS.length + (direct ? ' directo' : ''));
  FL.cur = s;
  /* si FFmpeg no entrega video a tiempo, se prueba el plan siguiente (18 s el primero, 10 s los demas, 28 s en total) */
  function nextPlan(why) {
    if (s.dead || s.out > 0) { return; }
    var res = s.res, req2 = s.req;
    s.res = null; flKill(s, why);
    if (plan + 1 < FL_PLANS.length && Date.now() < deadline - 2000 && res && !res.finished) {
      var s2 = flStart(ff, target, t, a, f, key, id, plan + 1, deadline, sb); flAttach(s2, req2, res, id, true);
    } else if (res && !res.finished) {
      plogAdd('#' + id + ' fluido: ningun plan entrego video a tiempo');
      try { if (!res.headersSent) { res.writeHead(502, { 'Access-Control-Allow-Origin': '*' }); } res.end(); } catch (e9) {}
    }
  }
  s.nextPlan = nextPlan;
  var waitMs = Math.max(4000, Math.min(plan === 0 ? 18000 : 10000, deadline - Date.now()));
  function watch() {
    if (s.dead || s.out > 0) { return; }
    /* el proveedor todavia no responde el pedido de FFmpeg: es lentitud, no falla del plan; se espera (max 60 s) */
    if (PST.up > 0 && Date.now() - s.at < 60000) { if (!s.slowLogged) { s.slowLogged = true; plogAdd('#' + id + ' fluido: el proveedor tarda, se espera'); } s.watchT = setTimeout(watch, 3000); return; }
    nextPlan('sin video en ' + Math.round((Date.now() - s.at) / 1000) + ' s');
  }
  s.watchT = setTimeout(watch, waitMs);
  var line = '';
  function decide() {
    if (s.decided || s.dead) { return; }
    s.decided = true;
    var sel = s.inp.audios[a >= 0 ? a : 0], needAac = !!(sel && FL_BADAUDIO.test(sel.codec)), needHv = /^hevc|^h265/i.test(s.inp.video) && f === 'mp4';
    FL.info[target] = { dur: s.inp.dur, video: s.inp.video, audios: s.inp.audios, subs: s.inp.subs, aac: !!(nd.aac || needAac), hv: !!(nd.hv || needHv) };
    if ((needAac && !nd.aac) || (needHv && !nd.hv)) {
      FL.need[target] = { aac: !!(nd.aac || needAac), hv: !!(nd.hv || needHv) };
      plogAdd('#' + id + ' fluido: ' + (needAac && !nd.aac ? 'audio ' + sel.codec + ' -> se convierte a AAC ' : '') + (needHv && !nd.hv ? 'HEVC -> etiqueta hvc1' : '') + ', se reinicia');
      var res = s.res, req2 = s.req; s.res = null; flKill(s, 'ajuste');
      if (res && !res.finished) { var s2 = flStart(ff, target, t, a, f, key, id, plan, deadline, sb); flAttach(s2, req2, res, id, true); }
      return;
    }
    for (var i = 0; i < s.hist.length && s.res; i++) { flSend(s, s.hist[i]); }
  }
  s.proc.stderr.on('data', function (d) {
    line += d; var parts = line.split(/\r?\n|\r/); line = parts.pop();
    for (var i = 0; i < parts.length; i++) {
      var L = parts[i], m;
      if (s.err.length < 3000) { s.err += L + '\n'; }
      if (s.sb >= 0 && FL.sub && FL.sub.file === s.subFile && FL.sub.shift == null) {
        if ((m = /^#tb 0: (\d+)\/(\d+)/.exec(L))) { s.tb = (+m[1]) / (+m[2]); }
        else if (s.tb && (m = /^0,\s*(-?\d+),/.exec(L))) { FL.sub.shift = Math.round(-(+m[1]) * s.tb * 1000) / 1000; plogAdd('#' + id + ' subtitulos: ajuste ' + FL.sub.shift + ' s'); }
      }
      if (!s.mapped) {
        if ((m = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(L)) && !s.inp.dur) { s.inp.dur = (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]); }
        if ((m = /Stream #0:\d+(?:\[[^\]]*\])?(?:\((\w+)\))?: (Video|Audio|Subtitle): (\w+)/.exec(L))) {
          s.lastSt = null;
          if (m[2] === 'Video' && !s.inp.video) { s.inp.video = m[3]; } else if (m[2] === 'Audio') { s.lastSt = { lang: m[1] || '', codec: m[3] }; s.inp.audios.push(s.lastSt); }
          else if (m[2] === 'Subtitle') { s.lastSt = { lang: m[1] || '', codec: m[3], text: FL_TXTSUB.test(m[3]) }; s.inp.subs.push(s.lastSt); }
        } else if (s.lastSt && (m = /^\s+(?:title|name)\s*:\s*(.+)$/.exec(L))) { s.lastSt.title = m[1].slice(0, 60); }
        else if (/^\s*Stream #|^Output #/.test(L)) { s.lastSt = null; }
        if (/^Stream mapping:|^Output #0/.test(L)) { s.mapped = true; decide(); }
      }
      if (/error|invalid|failed|refused|timed out/i.test(L)) { ffLog('#' + id + ' ' + L.slice(0, 160)); }
    }
  });
  s.proc.stdout.on('data', function (d) {
    if (s.dead) { return; }
    if (s.pendOn) { s.pendOn = false; clearTimeout(s.watchT); PST.pend = Math.max(0, PST.pend - 1); plogAdd('#' + id + ' fluido: primer video en ' + (Date.now() - s.at) + 'ms'); }
    s.out += d.length; PST.lastData = Date.now();
    if (s.histOk) { if (s.histLen + d.length <= FL_HIST) { s.hist.push(d); s.histLen += d.length; } else { s.histOk = false; s.hist = []; s.histLen = 0; } }
    if (!s.decided) { if (!s.histOk) { decide(); } return; }
    flSend(s, d);
  });
  s.proc.on('error', function (e) { ffLog('#' + id + ' ffmpeg: ' + (e.code || e)); flKill(s, 'error ' + (e.code || '')); });
  s.proc.on('close', function (code) {
    flPidDel(s.proc.pid);
    if (s.dead) { return; }
    /* termino sin entregar nada: plan siguiente */
    if (!s.out && s.res && s.sb >= 0 && /subtitle|webvtt|0:s:/i.test(s.err)) {
      ffLog('#' + id + ' subtitulos no se pudieron sacar: sigue sin subtitulos'); if (FL.sub) { FL.sub.fail = true; }
      var rs = s.res, rq = s.req; s.res = null; s.dead = true; if (FL.cur === s) { FL.cur = null; }
      if (s.pendOn) { s.pendOn = false; PST.pend = Math.max(0, PST.pend - 1); }
      var s3 = flStart(ff, target, t, a, f, key, id, plan, deadline, -1); flAttach(s3, rq, rs, id, true); return;
    }
    if (!s.out && s.res) { var tl = s.err.split('\n').slice(-3).join(' | '); ffLog('#' + id + ' ffmpeg sin video (' + code + '): ' + tl.slice(0, 200)); s.nextPlan('ffmpeg termino ' + code); return; }
    if (!s.decided && s.hist.length) { decide(); }
    var tail = s.err.split('\n').slice(-4).join(' | ');
    if (code) { ffLog('#' + id + ' ffmpeg termino ' + code + ': ' + tail.slice(0, 200)); }
    s.dead = true; if (s.pendOn) { s.pendOn = false; PST.pend = Math.max(0, PST.pend - 1); }
    plogAdd('#' + id + ' fluido: terminado (' + code + ') ' + Math.round(s.out / 1048576) + 'MB');
    if (s.res) { try { s.res.end(); } catch (e3) {} s.res = null; }
    if (FL.cur === s) { FL.cur = null; }
  });
  return s;
}
function flAttach(s, req, res, id, fresh) {
  clearTimeout(s.parkT);
  if (s.dead) { try { res.end(); } catch (e) {} return; }
  s.res = res; s.req = req;
  if (!fresh && s.decided) {
    plogAdd('#' + id + ' fluido: la TV volvio a conectarse, se reusa el mismo FFmpeg (' + Math.round(s.histLen / 1024) + 'KB)');
    for (var i = 0; i < s.hist.length; i++) { flSend(s, s.hist[i]); }
  }
  try { s.proc.stdout.resume(); } catch (e2) {}
  req.on('close', function () {
    if (s.res !== res) { return; }
    s.res = null;
    if (s.dead) { return; }
    /* la TV a veces cierra y vuelve a pedir lo mismo enseguida: se espera 4 s antes de cerrar FFmpeg */
    try { s.proc.stdout.pause(); } catch (e3) {}
    s.parkT = setTimeout(function () { flKill(s, 'la TV cerro'); }, s.histOk ? 4000 : 50);
  });
}
function flHandle(req, res, q) {
  if (req.method === 'HEAD') { res.writeHead(200, { 'Content-Type': q.f === 'ts' ? 'video/mp2t' : 'video/mp4', 'Accept-Ranges': 'none', 'Access-Control-Allow-Origin': '*' }); res.end(); return; }
  var target = String(q.u || ''), t = Math.max(0, Math.floor(parseFloat(q.t) || 0)), a = parseInt(q.a, 10), f = q.f === 'ts' ? 'ts' : 'mp4', id = ++pseq;
  var sb = parseInt(q.s, 10); if (isNaN(sb) || sb < 0) { sb = -1; }
  if (isNaN(a)) { a = -1; }
  var key = [target, t, a, f, sb].join('|'), cur = FL.cur, gone = false;
  if (cur && cur.key === key && !cur.dead && cur.histOk && !cur.res) { flAttach(cur, req, res, id, false); return; }
  if (cur) { flKill(cur, 'nuevo pedido'); }
  req.on('close', function () { gone = true; });
  ffReady(function (ff) {
    if (gone) { return; }
    if (!ff) {
      try { res.writeHead(503, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end('ffmpeg: ' + FF.why); } catch (e) {}
      plogAdd('#' + id + ' fluido: ffmpeg ' + FF.why); return;
    }
    if (FL.cur && FL.cur.key !== key) { flKill(FL.cur, 'nuevo pedido'); }
    var s = flStart(ff, target, t, a, f, key, id, 0, 0, sb);
    flAttach(s, req, res, id, true);
  });
}
function flInfo(target) {
  var i = (target && FL.info[target]) || {};
  return { ok: !!FF.path, ff: FF.why, dur: i.dur || 0, video: i.video || '', audios: i.audios || [], subs: i.subs || [], aac: !!i.aac, hv: !!i.hv,
    running: !!(FL.cur && !FL.cur.dead), log: FF.log.slice(-10) };
}
/* texto WebVTT del subtitulo del modo fluido, desde el byte o (la app lo pide cada pocos segundos) */
function flSub(q) {
  var x = FL.sub, target = String(q.u || ''), o = Math.max(0, parseInt(q.o, 10) || 0), txt = '', size = 0;
  if (!x || x.target !== target) { return { ok: false }; }
  try { var b = fs.readFileSync(x.file); size = b.length; if (o < size) { txt = b.slice(o).toString('utf8'); } } catch (e) {}
  return { ok: true, t: x.t, sb: x.sb, size: size, fail: !!x.fail, shift: x.shift == null ? null : x.shift, text: txt };
}

function startProxy(cb) {
  if (pserver) { cb(null); return; }
  pserver = http.createServer(proxyHandle);
  pserver.on('error', function (e) { pserver = null; cb(e); });
  flCleanup();
  pserver.listen(PPORT, '127.0.0.1', function () { plogAdd('proxy listo'); cb(null); setTimeout(function () { ffReady(function () {}); }, 3000); });
}
var pkeep = null;
function onProxy(message) {
  startProxy(function (err) {
    if (err) { message.respond({ returnValue: false, errorText: 'proxy: ' + (err.code || err.message) }); return; }
    if (message.isSubscription) { psubs[message.uniqueToken] = message; }
    if (!pkeep && svc && svc.activityManager && svc.activityManager.create) {
      try { svc.activityManager.create('yarcotvProxy', function (a) { pkeep = a; }); } catch (e) {}
    }
    message.respond({ returnValue: true, port: PPORT, ver: 7, ff: FF.why });
  });
}
function onProxyCancel(message) {
  delete psubs[message.uniqueToken];
  var k; for (k in psubs) { if (psubs.hasOwnProperty(k)) { return; } }
  if (pserver) { try { pserver.close(); } catch (e) {} pserver = null; }
  if (pkeep) { try { pkeep.complete(); } catch (e2) {} pkeep = null; }
}
function onProxyLog(message) { message.respond({ returnValue: true, log: plog.slice(-40) }); }

if (Service) {
  svc = new Service('com.yarcotv.app.service');
  svc.register('start', onStart, onCancel);
  svc.register('proxy', onProxy, onProxyCancel);
  svc.register('proxyLog', onProxyLog);
}
if (!Service && process.env.RT_PROXY_TEST) { startProxy(function (e) { console.log('proxy test', e || 'ok'); }); }
module.exports = { _test: { onStart: onStart, onCancel: onCancel, parse: parse, push: push, startProxy: startProxy } };
