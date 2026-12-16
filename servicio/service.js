/* YarcoTV - servicio de la TV, version 9: solo «Modo Fluido» para webOS 2.0.
   Node 0.10 (webOS 2.x): solo ES5.

   La app lo usa SOLO en webOS 2.0, para películas 4K o cuando el usuario elige «Modo Fluido».
   FFmpeg lee la película directo del proveedor y la entrega a la TV:
   - la imagen en copia directa (-c:v copy): no se recodifica, casi no usa CPU;
   - el audio en copia si la TV lo entiende (AAC/MP3); si es AC3/EAC3/DTS (webOS 2.0 no los reproduce en MP4) se pasa a AAC
     estéreo, igual que el servicio v8 de la 3.x que funcionaba en la TV;
   - sin pistas de subtítulos (-sn): el chip de la TV no tiene subtítulos que dibujar;
   - desde el segundo pedido (-ss): adelantar o «Continuar» = un pedido nuevo, la TV nunca salta dentro del MKV;
   - en MP4 fragmentado (como la 3.x). La TV a veces cierra y vuelve a pedir el mismo video enseguida:
     se espera 3 s con lo ya entregado guardado (8 MB) y se reusa.
   Nunca hay dos FFmpeg a la vez: cada pedido nuevo corta el anterior. /flstop lo corta al salir de la película,
   y si la app se cierra (se cancela la suscripción) también se corta. */
var http = require('http');
var fs = require('fs');
var pathm = require('path');
var urlm = require('url');
var cp = require('child_process');
var Service;
try { Service = require('webos-service'); } catch (e) { Service = null; }

var VER = 9;
var UA = 'VLC/3.0.20 LibVLC/3.0.20';
var svc = null;

/* ======================= registro ======================= */
var LOG = [], T0 = Date.now();
function logAdd(s) { LOG.push(Math.round((Date.now() - T0) / 100) / 10 + 's ' + s); if (LOG.length > 120) { LOG.shift(); } }
/* nunca se anotan usuario ni contraseña: solo servidor y número del video */
function safeUrl(u) { var m = /^(https?:\/\/[^\/]+)\/(movie|series)\/[^\/]+\/[^\/]+\/(.+)$/.exec(String(u || '')); return m ? m[1] + '/' + m[2] + '/…/' + m[3] : String(u || '').replace(/\/\/[^@\/]*@/, '//').slice(0, 80); }

/* ======================= FFmpeg ======================= */
var FFPATH = process.env.RT_FFMPEG || pathm.join(__dirname, 'ffmpeg');
var FF = { ok: null, why: 'preparando', wait: [] };
function ffReady(cb) {
  if (FF.ok !== null) { cb(FF.ok ? FFPATH : null); return; }
  FF.wait.push(cb); if (FF.wait.length > 1) { return; }
  try { fs.chmodSync(FFPATH, 493); } catch (e) {}
  var out = '', done = false, pr;
  function fin(ok, why) {
    if (done) { return; } done = true;
    try { pr.kill('SIGKILL'); } catch (e) {}
    FF.ok = ok; FF.why = why; logAdd('ffmpeg: ' + why);
    var w = FF.wait; FF.wait = []; for (var i = 0; i < w.length; i++) { w[i](ok ? FFPATH : null); }
  }
  try { pr = cp.spawn(FFPATH, ['-hide_banner', '-version'], { stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e2) { fin(false, 'no se pudo abrir (' + (e2.code || e2.message) + ')'); return; }
  pr.stdout.on('data', function (d) { out += d; });
  pr.on('error', function (e3) { fin(false, 'no se pudo abrir (' + (e3.code || e3.message) + ')'); });
  pr.on('close', function () { var m = /ffmpeg version (\S+)/.exec(out); fin(!!m, m ? 'listo ' + m[1] : 'no responde'); });
  setTimeout(function () { fin(false, 'no responde'); }, 15000);
}

/* ======================= Modo Fluido ======================= */
var FL_FIRST = 65000;
var FL_HIST = 8 * 1048576;   /* lo primero que entregó FFmpeg, por si la TV vuelve a pedir el mismo video enseguida */   /* si en 65 s no sale video, se corta (hay proveedores que tardan ~35 s en empezar) */
var FL = { cur: null, info: {}, seq: 0, errs: {} };

/* lee de lo que escribe FFmpeg la duración y las pistas de audio (para la barra y el menú de idiomas) */
function stInfo(s, L) {
  var m;
  if ((m = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(L)) && !s.inp.dur) { s.inp.dur = (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]); return; }
  if ((m = /^\s*Stream #0:\d+(?:\[[^\]]*\])?(?:\((\w+)\))?: (Video|Audio): (\w+)/.exec(L))) {
    if (m[2] === 'Video' && !s.inp.video) { s.inp.video = m[3]; }
    else if (m[2] === 'Audio') { s.inp.audios.push({ lang: m[1] || '', codec: m[3] }); }
    return;
  }
  if (/^Stream mapping:|^Output #0/.test(L) && !s.mapped) { s.mapped = true; FL.info[s.u] = { dur: s.inp.dur, video: s.inp.video, audios: s.inp.audios }; }
}
/* corta FFmpeg YA (SIGKILL): su memoria y su conexión con el proveedor quedan libres */
function flKill(s, why) {
  if (!s || s.dead) { return; }
  s.dead = true; clearTimeout(s.firstT);
  try { s.proc.kill('SIGKILL'); } catch (e) {}
  if (s.res) { try { if (!s.res.headersSent) { s.res.writeHead(504, { 'Access-Control-Allow-Origin': '*' }); } s.res.end(); } catch (e2) {} s.res = null; }
  if (FL.cur === s) { FL.cur = null; }
  if (!s.out && s.tag) { FL.errs[s.tag] = why + (s.err ? ': ' + lastErr(s) : ''); }
  logAdd('#' + s.id + ' fluido: se cierra (' + why + ') ' + Math.round(s.out / 1048576) + 'MB');
}
/* última línea útil de FFmpeg (para el aviso en la TV) */
function lastErr(s) {
  var L = String(s.err || '').split('\n'), i, x;
  for (i = L.length - 1; i >= 0; i--) { x = L[i]; if (/error|failed|invalid|denied|refused|timed out|not found|unable|could not|no such|returned/i.test(x)) { return x.replace(/https?:\/\/\S+/g, '(enlace)').slice(0, 160); } }
  return L.slice(-3).join(' ').replace(/https?:\/\/\S+/g, '(enlace)').slice(0, 160);
}
function flStart(ff, o, id) {
  var s = { id: id, tag: o.tag, key: o.key, u: o.u, t: o.t, out: 0, res: null, dead: false, at: Date.now(), media: false, pre: [], preLen: 0,
    hist: [], histLen: 0, histOk: true, inp: { dur: 0, video: '', audios: [] }, mapped: false, err: '' };
  var a = ['-hide_banner', '-nostats', '-loglevel', 'info', '-nostdin', '-user_agent', UA,
    '-rw_timeout', '90000000', '-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_delay_max', '3',
    '-probesize', '1500000', '-analyzeduration', '2000000'];
  if (/^https:/i.test(o.u)) { a.push('-tls_verify', '0'); }
  if (o.t > 0) { a.push('-ss', String(o.t)); }
  a.push('-i', o.u, '-map', '0:v:0', '-map', '0:a:' + (o.a >= 0 ? o.a : 0) + '?', '-sn', '-dn', '-c:v', 'copy');
  if (o.x) { a.push('-c:a', 'aac', '-ac', '2', '-b:a', '160k', '-ar', '48000', '-af', 'aresample=async=1'); } else { a.push('-c:a', 'copy'); }
  a.push('-avoid_negative_ts', 'make_zero', '-max_muxing_queue_size', '4096', '-flush_packets', '1',
    '-movflags', 'frag_keyframe+empty_moov+default_base_moof', '-f', 'mp4', 'pipe:1');
  try { s.proc = cp.spawn(ff, a, { stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { s.dead = true; FL.errs[o.tag] = 'no arrancó ffmpeg (' + (e.code || e.message) + ')'; logAdd('#' + id + ' fluido: no arrancó ffmpeg'); return s; }
  logAdd('#' + id + ' fluido: ' + safeUrl(o.u) + ' desde ' + Math.round(o.t) + 's, imagen copiada, audio ' + (o.x ? '→ AAC' : 'copiado') + (o.a > 0 ? ' (pista ' + (o.a + 1) + ')' : '') + ', sin subtítulos');
  FL.cur = s;
  s.firstT = setTimeout(function () { if (!s.dead && !s.out) { logAdd('#' + id + ' fluido: el proveedor no entregó video en ' + Math.round(FL_FIRST / 1000) + ' s'); flKill(s, 'sin video'); } }, FL_FIRST);
  var line = '';
  s.proc.stderr.on('data', function (d) {
    line += d; var parts = line.split(/\r?\n|\r/); line = parts.pop();
    for (var i = 0; i < parts.length; i++) {
      var L = parts[i];
      if (s.err.length < 4000) { s.err += L + '\n'; }
      if (!s.mapped) { stInfo(s, L); }
      if (/Server returned|HTTP error|Connection refused|timed out|Invalid data|No such file|Input\/output error/i.test(L)) { logAdd('#' + id + ' ' + L.slice(0, 140)); }
    }
  });
  s.proc.stdout.on('data', function (d) {
    if (s.dead) { return; }
    /* a la TV no se le manda nada hasta que llegan 24 KB de video (imagen de verdad) */
    if (!s.media) {
      s.pre.push(d); s.preLen += d.length;
      if (s.preLen < 24576) { return; }
      s.media = true; d = Buffer.concat(s.pre, s.preLen); s.pre = [];
      clearTimeout(s.firstT); logAdd('#' + id + ' fluido: primer video en ' + (Date.now() - s.at) + ' ms');
    }
    s.out += d.length;
    if (s.histOk) { if (s.histLen + d.length <= FL_HIST) { s.hist.push(d); s.histLen += d.length; } else { s.histOk = false; s.hist = []; s.histLen = 0; } }
    /* control de flujo: si la TV no alcanza a leer, FFmpeg espera (nada se acumula en la memoria de la TV) */
    if (!s.res) { return; }
    var more = true;
    try { more = s.res.write(d); } catch (e) {}
    if (more === false && !s.paused) { s.paused = true; try { s.proc.stdout.pause(); } catch (e4) {} }
  });
  s.proc.on('error', function (e) { logAdd('#' + id + ' ffmpeg: ' + (e.code || e)); flKill(s, 'error'); });
  s.proc.on('close', function (code) {
    if (s.dead) { return; }
    if (!s.media && s.preLen > 0 && s.res && code === 0) { s.media = true; try { s.res.write(Buffer.concat(s.pre, s.preLen)); } catch (e1) {} s.out = s.preLen; }
    if (!s.media) { FL.errs[s.tag] = 'ffmpeg terminó sin video (' + code + '): ' + lastErr(s); logAdd('#' + id + ' ' + FL.errs[s.tag]); }
    s.dead = true; clearTimeout(s.firstT);
    if (s.res) { try { if (!s.res.headersSent) { s.res.writeHead(502, { 'Access-Control-Allow-Origin': '*' }); } s.res.end(); } catch (e3) {} s.res = null; }
    if (FL.cur === s) { FL.cur = null; }
    logAdd('#' + id + ' fluido: terminado (' + code + ') ' + Math.round(s.out / 1048576) + 'MB');
  });
  return s;
}
function flAttach(s, req, res, reuse) {
  clearTimeout(s.parkT);
  if (s.dead) { try { res.writeHead(502, { 'Access-Control-Allow-Origin': '*' }); res.end(); } catch (e) {} return; }
  s.res = res;
  res.writeHead(200, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'none', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
  if (reuse) { logAdd('#' + s.id + ' fluido: la TV volvió a pedir el video, se reusa (' + Math.round(s.histLen / 1024) + 'KB)'); for (var i = 0; i < s.hist.length; i++) { try { res.write(s.hist[i]); } catch (e1) {} } }
  s.paused = false; try { s.proc.stdout.resume(); } catch (e2) {}
  res.on('drain', function () { if (s.res === res && s.paused && !s.dead) { s.paused = false; try { s.proc.stdout.resume(); } catch (e) {} } });
  req.on('close', function () {
    if (s.res !== res) { return; }
    s.res = null;
    if (s.dead) { return; }
    /* la TV a veces cierra y pide lo mismo enseguida: se espera 3 s (FFmpeg en pausa) antes de cortarlo */
    s.paused = true; try { s.proc.stdout.pause(); } catch (e3) {}
    s.parkT = setTimeout(function () { flKill(s, 'la TV cerró'); }, s.histOk ? 3000 : 0);
  });
}
function flHandle(req, res, q) {
  if (req.method === 'HEAD') { res.writeHead(200, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'none', 'Access-Control-Allow-Origin': '*' }); res.end(); return; }
  var o = { u: String(q.u || ''), t: Math.max(0, Math.floor(parseFloat(q.t) || 0)), a: parseInt(q.a, 10), tag: String(q.k || ''), x: q.x !== '0' };
  if (isNaN(o.a)) { o.a = -1; }
  o.key = [o.u, o.t, o.a, o.x ? 1 : 0].join('|');
  var cur0 = FL.cur;
  if (cur0 && cur0.key === o.key && !cur0.dead && cur0.histOk && !cur0.res) { flAttach(cur0, req, res, true); return; }
  if (!/^https?:\/\//i.test(o.u)) { res.writeHead(400, { 'Access-Control-Allow-Origin': '*' }); res.end('falta u'); return; }
  var id = ++FL.seq, gone = false;
  /* lo anterior se corta YA: nunca dos FFmpeg ni dos conexiones con el proveedor */
  if (FL.cur) { flKill(FL.cur, 'nuevo pedido'); }
  req.on('close', function () { gone = true; });
  ffReady(function (ff) {
    if (gone) { return; }
    if (!ff) { res.writeHead(503, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end('ffmpeg: ' + FF.why); return; }
    if (FL.cur) { flKill(FL.cur, 'nuevo pedido'); }
    var s = flStart(ff, o, id);
    if (s.dead) { res.writeHead(503, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end(FL.errs[o.tag] || 'ffmpeg'); return; }
    flAttach(s, req, res, false);
  });
}

/* ======================= servidor local (solo 127.0.0.1) ======================= */
var PPORT = 9198, pserver = null, psubs = {}, pkeep = null;
function json(res, o) { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' }); res.end(JSON.stringify(o)); }
function handle(req, res) {
  var q = urlm.parse(req.url, true), p = q.pathname;
  try {
    if (p === '/ping') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end('ok'); return; }
    if (p === '/log') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); res.end(LOG.join('\n')); return; }
    if (p === '/fl.ts' || p === '/fl') { flHandle(req, res, q.query); return; }
    /* la app salió de la película: se corta el FFmpeg de ESE video (si ya hay otro pedido, no se toca) */
    if (p === '/flstop') {
      var k = String(q.query.k || ''), c = FL.cur, hit = !!(c && !c.dead && (!k || c.tag === k));
      if (hit) { flKill(c, 'la app salió del video'); }
      json(res, { ok: true, stopped: hit, running: !!(FL.cur && !FL.cur.dead) }); return;
    }
    if (p === '/flerr') { var kk = String(q.query.k || ''); json(res, { ok: true, err: FL.errs[kk] || '', running: !!(FL.cur && !FL.cur.dead && FL.cur.tag === kk), log: LOG.slice(-6) }); return; }
    if (p === '/flinfo') {
      var u = String(q.query.u || ''), inf = u ? FL.info[u] : null;
      json(res, { ok: FF.ok === true, ff: FF.why, ver: VER, running: !!(FL.cur && !FL.cur.dead), dur: inf ? inf.dur : 0, video: inf ? inf.video : '', audios: inf ? inf.audios : [] });
      return;
    }
    res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }); res.end();
  } catch (e) { logAdd('error en ' + p + ': ' + e.message); try { res.writeHead(500, { 'Access-Control-Allow-Origin': '*' }); res.end(); } catch (e2) {} }
}
function startLocal(cb) {
  if (pserver) { cb(null); return; }
  pserver = http.createServer(handle);
  pserver.on('error', function (e) { pserver = null; cb(e); });
  pserver.listen(PPORT, '127.0.0.1', function () { logAdd('servicio v' + VER + ' listo'); cb(null); ffReady(function () {}); });
}
/* la app pide el servicio (suscripción): se abre el servidor local y se mantiene vivo mientras la app lo use */
function onProxy(message) {
  startLocal(function (err) {
    if (err && err.code !== 'EADDRINUSE') { message.respond({ returnValue: false, errorText: 'servicio: ' + (err.code || err.message) }); return; }
    if (message.isSubscription) { psubs[message.uniqueToken] = message; }
    if (!pkeep && svc && svc.activityManager && svc.activityManager.create) { try { svc.activityManager.create('yarcotvFluido', function (a) { pkeep = a; }); } catch (e) {} }
    ffReady(function (ff) { message.respond({ returnValue: true, port: PPORT, ver: VER, ff: FF.why, ffOk: !!ff }); });
  });
}
/* la app dejó el Modo Fluido o se cerró: se corta FFmpeg y el servicio queda libre para que la TV lo cierre */
function onProxyCancel(message) {
  delete psubs[message.uniqueToken];
  var k; for (k in psubs) { if (psubs.hasOwnProperty(k)) { return; } }
  if (FL.cur) { flKill(FL.cur, 'la app dejó el Modo Fluido'); }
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
module.exports = { _test: { safeUrl: safeUrl, stInfo: stInfo } };
