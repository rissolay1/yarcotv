/* YarcoTV - servicio de la TV, version 8 (escrito de nuevo).
   Node 0.10 (webOS 2.x): solo ES5.

   Hace tres cosas:
   1. Pagina web en la red de casa para mandar la cuenta desde el celular (codigo QR).
   2. Modo fluido: FFmpeg lee la pelicula DIRECTO del proveedor (una sola conexion), copia la imagen sin
      recomprimir y, si la TV no entiende el audio, lo pasa a AAC. La TV recibe un MP4 que siempre puede abrir.
      - Al adelantar, se corta el FFmpeg anterior ANTES de abrir el nuevo: nunca hay dos conexiones a la vez.
      - Sin "planes" ni esperas largas: si en 35 s no llega nada, se responde error y la app decide.
   3. Diagnostico: /log, /state, /ping y un video de prueba local (/test.mp4) para saber si falla la TV o la red. */
var http = require('http');
var os = require('os');
var qs = require('querystring');
var crypto = require('crypto');
var fs = require('fs');
var pathm = require('path');
var urlm = require('url');
var cp = require('child_process');
var Service;
try { Service = require('webos-service'); } catch (e) { Service = null; }

var VER = 8;
var UA = 'VLC/3.0.20 LibVLC/3.0.20';
var svc = null;

/* ======================= registro ======================= */
var LOG = [], T0 = Date.now();
function logAdd(s) { LOG.push(Math.round((Date.now() - T0) / 100) / 10 + 's ' + s); if (LOG.length > 120) { LOG.shift(); } }
/* nunca se anotan usuario ni contrasena: solo servidor y numero del video */
function safeUrl(u) { var m = /^(https?:\/\/[^\/]+)\/(movie|series|live)\/[^\/]+\/[^\/]+\/(.+)$/.exec(String(u || '')); return m ? m[1] + '/' + m[2] + '/…/' + m[3] : String(u || '').replace(/\/\/[^@\/]*@/, '//').slice(0, 80); }

/* ======================= 1. cuenta desde el celular (QR) ======================= */
var PORT = 9197, server = null, token = '', subs = {}, keep = null, lastKind = '';
function ip() {
  var nets = os.networkInterfaces(), k, i, a, best = '';
  for (k in nets) {
    if (!nets.hasOwnProperty(k)) { continue; }
    for (i = 0; i < nets[k].length; i++) { a = nets[k][i]; if (a.family === 'IPv4' && !a.internal) { if (!best || /^(eth|wlan|en|wl)/.test(k)) { best = a.address; } } }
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
function push(data) { var k, n = 0; for (k in subs) { if (subs.hasOwnProperty(k)) { try { subs[k].respond({ returnValue: true, data: data }); n++; } catch (e) {} } } return n; }
function trimS(s) { return String(s || '').replace(/^\s+|\s+$/g, ''); }
function parse(f) {
  if (f.t === 'm') {
    var u = trimS(f.url);
    if (!/^https?:\/\//i.test(u)) { return { err: 'El enlace debe empezar con http:// o https://' }; }
    return { kind: 'm3u', name: trimS(f.name), url: u };
  }
  var h = trimS(f.host), us = trimS(f.user), p = trimS(f.pass);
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
    if (path !== '/' + token) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Escanea el codigo QR que aparece en la TV.'); return; }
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
    if (!keep && svc && svc.activityManager && svc.activityManager.create) { try { svc.activityManager.create('yarcotvLink', function (a) { keep = a; }); } catch (e) {} }
    message.respond({ returnValue: true, ip: addr, port: PORT, url: addr ? ('http://' + addr + ':' + PORT + '/' + token) : '' });
  });
}
function onCancel(message) { delete subs[message.uniqueToken]; stopIfIdle(); }

/* ======================= 2. FFmpeg ======================= */
var FFPATH = process.env.RT_FFMPEG || pathm.join(__dirname, 'ffmpeg');
var FF = { ok: null, why: 'preparando', ver: '', wait: [] };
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

/* ======================= modo fluido ======================= */
var FL_HIST = 8 * 1048576;          /* lo primero que entrego FFmpeg se guarda por si la TV se reconecta enseguida */
var FL_FIRST = 65000;               /* si en 65 s no sale video, se avisa a la app (hay proveedores que tardan ~35 s en empezar) */
var FL_TXT = /^(subrip|srt|ass|ssa|webvtt|mov_text|text|tx3g|microdvd|subviewer|stl)/i;
var FL_SUBDIR = (function () { var d = ['/tmp', os.tmpdir ? os.tmpdir() : '', __dirname]; for (var i = 0; i < d.length; i++) { try { if (d[i]) { fs.accessSync ? fs.accessSync(d[i], 2) : fs.statSync(d[i]); return d[i]; } } catch (e) {} } return __dirname; }());
var FL = { cur: null, info: {}, sub: null, seq: 0, pend: 0, lastData: 0 };

/* lee de lo que escribe FFmpeg las pistas del archivo (para el panel de audio y subtitulos) */
function stInfo(s, L) {
  var m;
  if ((m = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(L)) && !s.inp.dur) { s.inp.dur = (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]); return; }
  if ((m = /^\s*Stream #0:\d+(?:\[[^\]]*\])?(?:\((\w+)\))?: (Video|Audio|Subtitle): (\w+)/.exec(L))) {
    s.lastSt = null;
    if (m[2] === 'Video' && !s.inp.video) { s.inp.video = m[3]; }
    else if (m[2] === 'Audio') { s.lastSt = { lang: m[1] || '', codec: m[3] }; s.inp.audios.push(s.lastSt); }
    else if (m[2] === 'Subtitle') { s.lastSt = { lang: m[1] || '', codec: m[3], text: FL_TXT.test(m[3]) }; s.inp.subs.push(s.lastSt); }
    return;
  }
  if (s.lastSt && (m = /^\s+(?:title|name|handler_name)\s*:\s*(.+)$/.exec(L))) { if (!s.lastSt.title || /title/.test(L)) { s.lastSt.title = m[1].slice(0, 60); } return; }
  if (/^\s*Stream #|^Output #|^Stream mapping/.test(L)) { s.lastSt = null; }
  if (/^Stream mapping:|^Output #0/.test(L) && !s.mapped) { s.mapped = true; FL.info[s.u] = { dur: s.inp.dur, video: s.inp.video, audios: s.inp.audios, subs: s.inp.subs }; }
}
function flKill(s, why) {
  if (!s || s.dead) { return; }
  s.dead = true; clearTimeout(s.firstT); clearTimeout(s.parkT);
  if (s.pendOn) { s.pendOn = false; FL.pend = Math.max(0, FL.pend - 1); }
  try { s.proc.kill('SIGKILL'); } catch (e) {}
  if (s.res) { try { if (!s.res.headersSent) { s.res.writeHead(504, { 'Access-Control-Allow-Origin': '*' }); } s.res.end(); } catch (e2) {} s.res = null; }
  if (FL.cur === s) { FL.cur = null; }
  logAdd('#' + s.id + ' fluido: se cierra (' + why + ') ' + Math.round(s.out / 1048576) + 'MB');
}
function flSend(s, d) { if (s.res) { try { s.res.write(d); } catch (e) {} } }
function flStart(ff, o, id) {
  var s = { id: id, key: o.key, u: o.u, t: o.t, out: 0, hist: [], histLen: 0, histOk: true, res: null, req: null, dead: false, pendOn: true, at: Date.now(),
    media: false, pre: [], preLen: 0, inp: { dur: 0, video: '', audios: [], subs: [] }, mapped: false, err: '', lastSt: null, sb: o.s, live: o.live };
  FL.pend++;
  var a = ['-hide_banner', '-nostats', '-loglevel', 'info', '-nostdin', '-user_agent', UA,
    '-rw_timeout', o.live ? '30000000' : '90000000', '-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_delay_max', '3',
    '-probesize', '1500000', '-analyzeduration', '2000000'];
  if (o.live) { a.push('-fflags', '+genpts'); }
  if (o.t > 0 && !o.live) { a.push('-ss', String(o.t)); }
  if (o.ns) { a.push('-seekable', '0'); }
  /* peliculas y series: se leen por /c (indice en memoria, una conexion); canales: directo */
  a.push('-i', o.live ? o.u : 'http://127.0.0.1:' + PPORT + '/c?u=' + encodeURIComponent(o.u), '-map', '0:v:0?', '-map', '0:a:' + (o.a >= 0 ? o.a : 0) + '?', '-sn', '-dn', '-c:v', 'copy');
  if (o.x) { a.push('-c:a', 'aac', '-ac', '2', '-b:a', '160k', '-ar', '48000', '-af', 'aresample=async=1'); } else { a.push('-c:a', 'copy'); }
  if (o.hv) { a.push('-tag:v', 'hvc1'); }
  a.push('-avoid_negative_ts', 'make_zero', '-max_muxing_queue_size', '4096', '-flush_packets', '1',
    '-movflags', 'frag_keyframe+empty_moov+default_base_moof', '-f', 'mp4', 'pipe:1');
  if (o.s >= 0 && !o.live) {
    s.subFile = pathm.join(FL_SUBDIR, 'yarcotv-sub-' + id + '.vtt');
    if (FL.sub && FL.sub.file) { try { fs.unlinkSync(FL.sub.file); } catch (eu) {} }
    FL.sub = { u: o.u, t: o.t, sb: o.s, file: s.subFile, fail: false, shift: null };
    a.push('-map', '0:s:' + o.s, '-c:s', 'webvtt', '-flush_packets', '1', '-f', 'webvtt', '-y', s.subFile);
    /* momento real del primer cuadro (el video empieza en el cuadro clave anterior): asi el subtitulo coincide con la imagen */
    a.push('-map', '0:v:0', '-c:v', 'copy', '-frames:v', '1', '-avoid_negative_ts', 'disabled', '-f', 'framemd5', 'pipe:2');
  }
  try { s.proc = cp.spawn(ff, a, { stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { s.dead = true; s.pendOn = false; FL.pend = Math.max(0, FL.pend - 1); logAdd('#' + id + ' fluido: no arranco ffmpeg'); return s; }
  logAdd('#' + id + ' fluido: ' + safeUrl(o.u) + (o.live ? ' (canal)' : ' desde ' + Math.round(o.t) + 's') + (o.x ? ' audio->AAC' : ' audio copiado') + (o.hv ? ' hvc1' : '') + (o.a > 0 ? ' audio ' + (o.a + 1) : '') + (o.s >= 0 ? ' subtitulos ' + (o.s + 1) : ''));
  FL.cur = s;
  s.firstT = setTimeout(function () { if (!s.dead && !s.out) { logAdd('#' + id + ' fluido: el proveedor no entrego video en ' + Math.round(FL_FIRST / 1000) + ' s'); flKill(s, 'sin video'); } }, FL_FIRST);
  var line = '', tb = 0;
  s.proc.stderr.on('data', function (d) {
    line += d; var parts = line.split(/\r?\n|\r/); line = parts.pop();
    for (var i = 0; i < parts.length; i++) {
      var L = parts[i], m;
      if (s.err.length < 4000) { s.err += L + '\n'; }
      if (s.sb >= 0 && FL.sub && FL.sub.file === s.subFile && FL.sub.shift == null) {
        if ((m = /^#tb 0: (\d+)\/(\d+)/.exec(L))) { tb = (+m[1]) / (+m[2]); }
        else if (tb && (m = /^0,\s*(-?\d+),/.exec(L))) { FL.sub.shift = Math.round(-(+m[1]) * tb * 1000) / 1000; }
      }
      if (!s.mapped) { stInfo(s, L); }
      if (/Server returned|HTTP error|Connection refused|timed out|Invalid data|No such file|Input\/output error/i.test(L)) { logAdd('#' + id + ' ' + L.slice(0, 140)); }
    }
  });
  s.proc.stdout.on('data', function (d) {
    if (s.dead) { return; }
    /* a la TV no se le manda nada hasta que llegan 24 KB de video (imagen de verdad):
       asi, si hay que abrir de nuevo, la TV recibe un solo video limpio */
    if (!s.media) {
      s.pre.push(d); s.preLen += d.length;
      if (s.preLen < 24576) { return; }
      s.media = true; d = Buffer.concat(s.pre, s.preLen); s.pre = [];
    }
    if (s.pendOn) { s.pendOn = false; clearTimeout(s.firstT); FL.pend = Math.max(0, FL.pend - 1); logAdd('#' + id + ' fluido: primer video en ' + (Date.now() - s.at) + ' ms'); }
    s.out += d.length; FL.lastData = Date.now();
    if (s.histOk) { if (s.histLen + d.length <= FL_HIST) { s.hist.push(d); s.histLen += d.length; } else { s.histOk = false; s.hist = []; s.histLen = 0; } }
    flSend(s, d);
  });
  s.proc.on('error', function (e) { logAdd('#' + id + ' ffmpeg: ' + (e.code || e)); flKill(s, 'error'); });
  s.proc.on('close', function (code) {
    if (s.dead) { return; }
    if (!s.media && o.ns) {
      /* no se pudo sin el indice (p. ej. un MP4 con el indice al final): se abre otra vez normal, en la misma conexion de la TV */
      logAdd('#' + id + ' fluido: se abre de nuevo leyendo el indice');
      s.dead = true; if (s.pendOn) { s.pendOn = false; FL.pend = Math.max(0, FL.pend - 1); } clearTimeout(s.firstT);
      var o2 = {}, k; for (k in o) { if (o.hasOwnProperty(k)) { o2[k] = o[k]; } } o2.ns = false;
      var s2 = flStart(ff, o2, id), r2 = s.res, q2 = s.req; s.res = null;
      if (r2) { s2.res = r2; s2.req = q2; q2.on('close', function () { if (s2.res !== r2) { return; } s2.res = null; if (!s2.dead) { flKill(s2, 'la TV cerro'); } }); }
      else { flKill(s2, 'la TV cerro'); }
      return;
    }
    if (!s.media && s.preLen > 0 && s.res && code === 0) {
      /* video muy corto: se entrega lo que hubo */
      s.media = true; flSend(s, Buffer.concat(s.pre, s.preLen)); s.out = s.preLen;
    }
    if (!s.media) {
      var tail = s.err.split('\n').slice(-4).join(' | ');
      if (s.sb >= 0 && /subtitle|webvtt|0:s:/i.test(s.err) && FL.sub) { FL.sub.fail = true; }
      logAdd('#' + id + ' ffmpeg termino sin video (' + code + '): ' + tail.slice(0, 220));
    }
    s.dead = true; if (s.pendOn) { s.pendOn = false; FL.pend = Math.max(0, FL.pend - 1); }
    clearTimeout(s.firstT);
    if (s.res) { try { if (!s.res.headersSent) { s.res.writeHead(502, { 'Access-Control-Allow-Origin': '*' }); } s.res.end(); } catch (e3) {} s.res = null; }
    if (FL.cur === s) { FL.cur = null; }
    logAdd('#' + id + ' fluido: terminado (' + code + ') ' + Math.round(s.out / 1048576) + 'MB');
  });
  return s;
}
function flAttach(s, req, res, reuse) {
  clearTimeout(s.parkT);
  if (s.dead) { try { res.writeHead(502, { 'Access-Control-Allow-Origin': '*' }); res.end(); } catch (e) {} return; }
  s.res = res; s.req = req;
  res.writeHead(200, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'none', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
  if (reuse) { logAdd('#' + s.id + ' fluido: la TV volvio a pedir el video, se reusa (' + Math.round(s.histLen / 1024) + 'KB)'); for (var i = 0; i < s.hist.length; i++) { flSend(s, s.hist[i]); } }
  try { s.proc.stdout.resume(); } catch (e2) {}
  req.on('close', function () {
    if (s.res !== res) { return; }
    s.res = null;
    if (s.dead) { return; }
    /* la TV a veces cierra y pide lo mismo enseguida: se espera 3 s antes de cerrar FFmpeg (y su conexion con el proveedor) */
    try { s.proc.stdout.pause(); } catch (e3) {}
    s.parkT = setTimeout(function () { flKill(s, 'la TV cerro'); }, s.histOk ? 3000 : 0);
  });
}
function flHandle(req, res, q) {
  if (req.method === 'HEAD') { res.writeHead(200, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'none', 'Access-Control-Allow-Origin': '*' }); res.end(); return; }
  var o = { u: String(q.u || ''), t: Math.max(0, Math.floor(parseFloat(q.t) || 0)), a: parseInt(q.a, 10), s: parseInt(q.s, 10),
    x: q.x !== '0', hv: q.hv === '1', live: q.l === '1' };
  /* MKV desde el inicio: no hace falta leer el indice del final (algunos proveedores tardan mucho en entregarlo) */
  o.ns = !o.live && o.t === 0 && /\.mkv(\?|$)/i.test(o.u);
  if (isNaN(o.a)) { o.a = -1; } if (isNaN(o.s)) { o.s = -1; }
  if (!/^https?:\/\//i.test(o.u)) { res.writeHead(400, { 'Access-Control-Allow-Origin': '*' }); res.end('falta u'); return; }
  o.key = [o.u, o.t, o.a, o.s, o.x ? 1 : 0, o.hv ? 1 : 0].join('|');
  var id = ++FL.seq, cur = FL.cur, gone = false;
  if (cur && cur.key === o.key && !cur.dead && cur.histOk && !cur.res) { flAttach(cur, req, res, true); return; }
  /* lo anterior se corta YA: su conexion con el proveedor se libera antes de abrir la nueva */
  if (cur) { flKill(cur, 'nuevo pedido'); }
  req.on('close', function () { gone = true; });
  ffReady(function (ff) {
    if (gone) { return; }
    if (!ff) { res.writeHead(503, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end('ffmpeg: ' + FF.why); return; }
    if (FL.cur) { flKill(FL.cur, 'nuevo pedido'); }
    flAttach(flStart(ff, o, id), req, res, false);
  });
}
function flSubGet(q) {
  var x = FL.sub, o = parseInt(q.o, 10) || 0;
  if (!x || x.u !== String(q.u || '')) { return { ok: false }; }
  var size = 0, txt = '';
  try { var b = fs.readFileSync(x.file); size = b.length; if (o < size) { txt = b.slice(o).toString('utf8'); } } catch (e) {}
  return { ok: true, t: x.t, sb: x.sb, size: size, fail: !!x.fail, shift: x.shift, text: txt };
}

/* ======================= lector del archivo para FFmpeg (/c) =======================
   FFmpeg no lee al proveedor directo sino por aqui, porque al adelantar FFmpeg se reinicia y volveria a bajar
   el indice de la pelicula (en MP4 puede pesar 4 MB o mas; en MKV esta al final). Aqui:
   - se guarda en memoria el inicio y el final del archivo de la pelicula actual: el indice se baja UNA vez;
   - se recuerda la direccion final del proveedor (las redirecciones con token) por unos minutos;
   - hay UNA sola conexion con el proveedor: antes de abrir otra, la anterior se corta. */
var https = require('https');
/* zona del final: lo que se pida en los ultimos 48 MB se guarda (maximo 16 MB en memoria) */
var IC_HEAD = 12 * 1048576, IC_TAILZONE = 48 * 1048576, IC_TAIL = 16 * 1048576, IC_TTL = 8 * 60000;
var IC = { u: '', fin: '', finAt: 0, size: 0, head: [], headLen: 0, tail: null, tailStart: -1, up: null, upN: 0, reqN: 0 };
function icReset(u) { if (IC.up) { try { IC.up.abort(); } catch (e) {} } IC = { u: u, fin: '', finAt: 0, size: 0, head: [], headLen: 0, tail: null, tailStart: -1, up: null, upN: 0, reqN: IC.reqN }; }
function icHeadSlice(a) { var b = Buffer.concat(IC.head, IC.headLen); IC.head = [b]; return b.slice(a); }
/* pide al proveedor desde el byte "a", siguiendo redirecciones; corta antes cualquier pedido anterior */
function icUp(a, bEnd, cb, tries) {
  if (IC.up) { try { IC.up.abort(); } catch (e) {} IC.up = null; }
  var useFin = IC.fin && Date.now() - IC.finAt < IC_TTL, n = ++IC.upN, done = false;
  function end(err, r) { if (done) { return; } done = true; cb(err, r); }
  function go(u, hops, fromFin) {
    var o = urlm.parse(u); o.method = 'GET'; o.headers = { 'User-Agent': UA, 'Range': 'bytes=' + a + '-' + (bEnd >= 0 ? bEnd : ''), 'Connection': 'close' };
    var mod = /^https/i.test(u) ? https : http, t0 = Date.now(), rq;
    try { rq = mod.request(o, function (r) {
      if (n !== IC.upN) { try { rq.abort(); } catch (e0) {} return; }
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && hops < 6) { r.resume(); go(urlm.resolve(u, r.headers.location), hops + 1, false); return; }
      if ((r.statusCode === 401 || r.statusCode === 403 || r.statusCode === 404 || r.statusCode === 410) && fromFin) { r.resume(); IC.fin = ''; logAdd('enlace del proveedor vencido: se pide de nuevo'); go(IC.u, 0, false); return; }
      if (r.statusCode !== 200 && r.statusCode !== 206) { r.resume(); logAdd('proveedor respondio ' + r.statusCode + ' (byte ' + a + ')'); end(new Error('http ' + r.statusCode)); return; }
      IC.fin = u; IC.finAt = Date.now();
      var m = /\/(\d+)\s*$/.exec(r.headers['content-range'] || ''), len = parseInt(r.headers['content-length'], 10);
      if (m) { IC.size = +m[1]; } else if (r.statusCode === 200 && len > 0) { IC.size = len; }
      if (r.statusCode === 200 && a > 0) { r.resume(); end(new Error('el proveedor no permite saltos')); return; }
      logAdd('proveedor: byte ' + Math.round(a / 1048576) + 'MB' + (IC.size ? ' (faltan ' + Math.round((IC.size - a) / 1048576) + 'MB)' : '') + ' -> ' + r.statusCode + ' en ' + (Date.now() - t0) + ' ms' + (hops ? ' (' + hops + ' redir.)' : ''));
      end(null, r);
    }); } catch (e1) { end(e1); return; }
    IC.up = rq;
    rq.setTimeout(40000, function () { try { rq.abort(); } catch (e2) {} end(new Error('el proveedor no responde')); });
    rq.on('error', function (e3) { end(e3); });
    rq.end();
  }
  go(useFin ? IC.fin : IC.u, 0, !!useFin);
}
function icHandle(req, res, q) {
  var u = String(q.u || '');
  if (!/^https?:\/\//i.test(u)) { res.writeHead(400); res.end(); return; }
  if (IC.u !== u) { icReset(u); }
  var m = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''), a = m ? +m[1] : 0, closed = false, upR = null, me = ++IC.reqN;
  var bEnd = m && m[2] ? +m[2] : -1;
  /* solo el pedido mas reciente puede abrir conexion con el proveedor (FFmpeg abre el nuevo antes de cerrar el viejo) */
  function latest() { return me === IC.reqN && !closed; }
  req.on('close', function () { closed = true; if (upR) { try { upR.destroy(); } catch (e) {} } if (IC.up && upR && IC.up.res === upR) { try { IC.up.abort(); } catch (e2) {} } });
  function head206(from) {
    var last = bEnd >= 0 ? Math.min(bEnd, IC.size - 1) : IC.size - 1;
    res.writeHead(206, { 'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Content-Length': last - from + 1, 'Content-Range': 'bytes ' + from + '-' + last + '/' + IC.size });
  }
  /* sigue desde el proveedor a partir del byte "from" (guardando el inicio o el final si toca) */
  function fromUp(from, sent, tries) {
    tries = tries || 0;
    if (!latest()) { try { res.end(); } catch (e0) {} return; }
    icUp(from, bEnd, function (err, r) {
      if (closed) { if (r) { try { r.destroy(); } catch (e) {} } return; }
      if (err) {
        logAdd('lectura: ' + err.message + (tries < 1 ? ', se intenta otra vez' : ''));
        /* el proveedor no respondio: se vuelve a pedir (con direccion nueva), como hacen las apps del celular */
        if (tries < 1 && latest() && !/no permite saltos/.test(err.message)) { IC.fin = ''; setTimeout(function () { fromUp(from, sent, tries + 1); }, 500); return; }
        if (!sent) { try { res.writeHead(502); } catch (e2) {} } try { res.end(); } catch (e3) {} return;
      }
      upR = r; IC.up.res = r;
      if (!sent) { head206(from); }
      var pos = from, keepHead = from === IC.headLen && IC.headLen < IC_HEAD;
      var keepTail = IC.size && from >= IC.size - IC_TAILZONE && (!IC.tail || from === IC.tailStart + IC.tailLen);
      if (keepTail && !IC.tail) { IC.tail = []; IC.tailStart = from; IC.tailLen = 0; }
      r.on('data', function (d) {
        if (keepHead && IC.u === u) { if (IC.headLen < IC_HEAD) { IC.head.push(d); IC.headLen += d.length; } else { keepHead = false; } }
        if (keepTail && IC.u === u && IC.tail) { if (IC.tailLen < IC_TAIL) { IC.tail.push(d); IC.tailLen += d.length; } else { keepTail = false; } }
        pos += d.length;
        if (bEnd >= 0 && pos > bEnd + 1) { var cut = d.length - (pos - bEnd - 1); try { res.end(d.slice(0, Math.max(0, cut))); } catch (e6) {} try { r.destroy(); } catch (e7) {} return; }
        if (!res.write(d)) { r.pause(); res.once('drain', function () { r.resume(); }); }
      });
      r.on('end', function () { try { res.end(); } catch (e4) {} });
      r.on('error', function () { try { res.end(); } catch (e5) {} });
    }, tries);
  }
  /* el pedido cae en lo que ya esta en memoria: se entrega al instante */
  if (IC.size && a < IC.headLen) {
    head206(a); var hb = icHeadSlice(a);
    var hl = IC.headLen;
    if (bEnd >= 0 && bEnd < hl) { res.end(hb.slice(0, bEnd - a + 1)); return; }
    if (hl >= IC.size) { res.end(hb); return; }
    /* casi siempre FFmpeg solo queria el indice y salta a otro lado: no se abre conexion con el proveedor
       hasta ver que de verdad sigue leyendo */
    var cont = function () { setTimeout(function () { if (latest()) { fromUp(hl, true); } else { try { res.end(); } catch (e8) {} } }, 400); };
    if (res.write(hb)) { cont(); } else { res.once('drain', cont); }
    return;
  }
  if (IC.size && IC.tail && IC.tailStart >= 0 && a >= IC.tailStart && a < IC.tailStart + IC.tailLen) {
    head206(a); var tb = Buffer.concat(IC.tail, IC.tailLen); IC.tail = [tb]; var tb2 = tb.slice(a - IC.tailStart), te = IC.tailStart + IC.tailLen;
    if (bEnd >= 0 && bEnd < te) { res.end(tb2.slice(0, bEnd - a + 1)); return; }
    if (te >= IC.size) { res.end(tb2); return; }
    var cont2 = function () { setTimeout(function () { if (latest()) { fromUp(te, true); } else { try { res.end(); } catch (e9) {} } }, 400); };
    if (res.write(tb2)) { cont2(); } else { res.once('drain', cont2); }
    return;
  }
  fromUp(a, false);
}

/* video de prueba que esta dentro de la TV (sin internet): si este no se ve, el problema es la TV, no la red */
function testFile(req, res) {
  var f = pathm.join(__dirname, 'test.mp4'), st;
  try { st = fs.statSync(f); } catch (e) { res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }); res.end(); return; }
  var r = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''), a = 0, b = st.size - 1;
  if (r) { a = +r[1]; if (r[2]) { b = Math.min(+r[2], b); } }
  res.writeHead(r ? 206 : 200, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1, 'Access-Control-Allow-Origin': '*',
    'Content-Range': 'bytes ' + a + '-' + b + '/' + st.size });
  fs.createReadStream(f, { start: a, end: b }).pipe(res);
}

/* ======================= servidor local (solo 127.0.0.1) ======================= */
var PPORT = 9198, pserver = null, psubs = {}, pkeep = null;
function json(res, o) { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' }); res.end(JSON.stringify(o)); }
function handle(req, res) {
  var q = urlm.parse(req.url, true), p = q.pathname;
  try {
    if (p === '/ping') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end('ok'); return; }
    if (p === '/log') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); res.end(LOG.join('\n')); return; }
    if (p === '/state') { json(res, { ver: VER, pend: FL.pend, dataAgo: FL.lastData ? Date.now() - FL.lastData : -1, ff: FF.why, mem: { size: IC.size, head: IC.headLen, tailStart: IC.tailStart, tail: IC.tail ? IC.tailLen : 0 } }); return; }
    if (p === '/fl') { flHandle(req, res, q.query); return; }
    if (p === '/c') { icHandle(req, res, q.query); return; }
    if (p === '/flinfo') {
      var u = String(q.query.u || ''), inf = u ? FL.info[u] : null;
      json(res, { ok: FF.ok === true, ff: FF.why, running: !!(FL.cur && !FL.cur.dead && FL.cur.u === u), dur: inf ? inf.dur : 0, video: inf ? inf.video : '', audios: inf ? inf.audios : [], subs: inf ? inf.subs : [] });
      return;
    }
    if (p === '/flsub') { json(res, flSubGet(q.query)); return; }
    if (p === '/test.mp4') { testFile(req, res); return; }
    res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }); res.end();
  } catch (e) { logAdd('error en ' + p + ': ' + e.message); try { res.writeHead(500, { 'Access-Control-Allow-Origin': '*' }); res.end(); } catch (e2) {} }
}
function startLocal(cb) {
  if (pserver) { cb(null); return; }
  pserver = http.createServer(handle);
  pserver.on('error', function (e) { pserver = null; cb(e); });
  pserver.listen(PPORT, '127.0.0.1', function () { logAdd('servicio v' + VER + ' listo'); cb(null); ffReady(function () {}); });
}
function onProxy(message) {
  startLocal(function (err) {
    if (err && err.code !== 'EADDRINUSE') { message.respond({ returnValue: false, errorText: 'servicio: ' + (err.code || err.message) }); return; }
    if (message.isSubscription) { psubs[message.uniqueToken] = message; }
    if (!pkeep && svc && svc.activityManager && svc.activityManager.create) { try { svc.activityManager.create('yarcotvProxy', function (a) { pkeep = a; }); } catch (e) {} }
    message.respond({ returnValue: true, port: PPORT, ver: VER, ff: FF.why });
  });
}
/* la app se cerro: se corta el video en curso (y su conexion con el proveedor); el servidor sigue para la proxima vez */
function onProxyCancel(message) {
  delete psubs[message.uniqueToken];
  var k; for (k in psubs) { if (psubs.hasOwnProperty(k)) { return; } }
  if (FL.cur) { flKill(FL.cur, 'la app se cerro'); }
  if (pkeep) { try { pkeep.complete(); } catch (e2) {} pkeep = null; }
}
function onProxyLog(message) { message.respond({ returnValue: true, log: LOG.slice(-40) }); }

/* un error en un pedido nunca debe apagar todo el servicio */
process.on('uncaughtException', function (e) { try { logAdd('error interno: ' + (e && e.message)); } catch (e2) {} });

if (Service) {
  svc = new Service('com.yarcotv.app.service');
  svc.register('start', onStart, onCancel);
  svc.register('proxy', onProxy, onProxyCancel);
  svc.register('proxyLog', onProxyLog);
}
if (!Service && process.env.RT_PROXY_TEST) { startLocal(function (e) { console.log('servicio de prueba', e || 'ok'); }); }
module.exports = { _test: { parse: parse, safeUrl: safeUrl, stInfo: stInfo } };
