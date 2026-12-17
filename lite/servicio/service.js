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
   3) Salto por el servicio (v11): en archivos de más de 4 GB (o si un salto normal falló) el chip de webOS 2.0
      no logra saltar dentro del archivo. La app pide /mkv?u=…&t=SEGUNDOS y aquí se arma un MKV que empieza
      en el bloque de video de ese minuto (cabecera corregida + el resto del archivo desde ahí, sin recodificar).
   4) Subtítulos de la app (v11): los textos de las pistas de subtítulos se toman de los mismos bytes que ya
      pasan hacia la TV (sin conexiones extra al proveedor) y la app los pide en /subs.
   5) Conexiones (v11): una conexión que la TV dejó abandonada (sin leer) se cierra cuando la TV abre otra del
      mismo video (60 s sin leer): el proveedor cuenta las conexiones de todas tus TVs juntas.
   Node 0.10 / ES5. */
var http = require('http');
var zlib = require('zlib');
var https = require('https');
var urlm = require('url');
var os = require('os');
var qs = require('querystring');
var crypto = require('crypto');
var Service;
try { Service = require('webos-service'); } catch (e) { Service = null; }

var VER = 2;
var SS_CAP = 4200000000;
var READ_AHEAD = 16777216;   /* 16 MB por conexión */
var SSF = {};   /* por video: bytes ya enviados a la TV y cuándo (la app ve si siguen llegando datos) */
var BIG = 4294967296;          /* 4 GB: más allá, el chip de webOS 2.0 no salta dentro del archivo */
var PPORT = +process.env.LT_PPORT || 9298;   /* YarcoTV Lite: otro puerto que YarcoTV (9198), así las dos apps conviven */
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
    /* pedido desde la mitad pero el proveedor mandó el archivo desde el inicio: no sirve */
    if (a > 0 && r.statusCode === 200) { try { r.destroy(); } catch (e0) {} cb(new Error('el proveedor ignoró el rango')); return; }
    var bufs = [], len = 0, max = b - a + 1;
    r.on('data', function (d) { if (len < max) { bufs.push(d); len += d.length; } if (len >= max) { try { r.destroy(); } catch (e) {} fin(); } });
    r.on('end', fin); r.on('error', fin);
    var did = false;
    /* el proveedor respondió pero dejó de mandar datos: no se espera para siempre (si no, esa película quedaba
       trabada en el servicio hasta reiniciar la TV); con lo que llegó, o como error para reintentar */
    var tmo = setTimeout(function () { if (!did) { try { r.destroy(); } catch (e) {} fin(); } }, 45000 + Math.ceil(max / 102400) * 1000);   /* + 1 s por cada 100 KB */
    var cr = /\/(\d+)/.exec(r.headers['content-range'] || ''), total = cr ? parseInt(cr[1], 10) : (r.statusCode === 200 && r.headers['content-length'] ? parseInt(r.headers['content-length'], 10) : 0);
    function fin() { if (did) { return; } did = true; clearTimeout(tmo); var all = Buffer.concat(bufs, len); cb(null, all.slice(0, max), r.statusCode, total); }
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
  ID_TRACKS = 0x1654AE6B, ID_ENTRY = 0xAE, ID_TYPE = 0x83, ID_CODEC = 0x86, ID_DEF = 0x88, ID_FORCED = 0x55AA, ID_CUES = 0x1C53BB6B, ID_CLUSTER = 0x1F43B675,
  ID_INFO = 0x1549A966, ID_SCALE = 0x2AD7B1, ID_DUR = 0x4489, ID_NUM = 0xD7, ID_COMPALGO = 0x4254, ID_COMPSET = 0x4255, ID_VOID = 0xEC;
function floatAt(b, a, n) { try { return n === 8 ? b.readDoubleBE(a) : n === 4 ? b.readFloatBE(a) : 0; } catch (e) { return 0; } }
/* busca un elemento dentro de otro (recorre hijos), para ContentEncodings → ContentCompression */
function findIn(b, a, end, ids, out) {
  var j = a;
  while (j < end && j < b.length) {
    var c = el(b, j); if (!c || c.size < 0) { return; }
    if (ids[c.id] === 'val') { out[c.id] = c; }
    else if (ids[c.id] === 'box') { findIn(b, c.data, c.data + c.size, ids, out); }
    j = c.data + c.size;
  }
}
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
function mkvInfo(u, ua, cb, headSrc) {
  var I = INFO[u];
  if (I && I.ready) { cb(I); return; }
  if (I) { I.wait.push(cb); return; }
  I = INFO[u] = { ready: false, wait: [cb], patches: [], subs: 0, cues: '', size: 0, scale: 1000000, dur: 0, segData: 0, segSize: null, head: null, heads: [], cuesAbs: null, stracks: {}, sub: {}, subN: 0, tlist: [] };
  INFO_N.push(u); if (INFO_N.length > 6) { delete INFO[INFO_N.shift()]; }
  function done(why) {
    I.ready = true; I.why = why || '';
    logAdd('cabecera ' + safeUrl(u) + ': ' + I.subs + ' subtítulos ocultos al chip, índice de saltos ' + (I.cues || 'sin cambios') + (why ? ' (' + why + ')' : ''));
    var w = I.wait; I.wait = []; for (var i = 0; i < w.length; i++) { w[i](I); }
  }
  (headSrc || function (k) { upBytes(u, 0, HEADLEN - 1, ua, k); })(function (err, b, st, total) {
    if (!err && b) { I.size = total || 0; }
    if (err || !b || b.length < 64) {
      done('no se pudo leer la cabecera: ' + (err ? err.message : 'vacía'));
      if (INFO[u] === I) { delete INFO[u]; }   /* fallo de red: el próximo pedido lo vuelve a intentar */
      return;
    }
    try {
      var e = el(b, 0); if (!e || e.id !== 0x1A45DFA3) {
        /* un .mkv que no empieza como MKV es una respuesta mala del proveedor (aviso, error): NO se recuerda,
           así el próximo pedido lo vuelve a leer (antes la película quedaba marcada hasta reiniciar) */
        if (/\.mkv(\?|$)/i.test(u) && INFO[u] === I) { delete INFO[u]; }
        I.mkv = false; done('no es MKV: respuesta ' + st + ', empieza con ' + b.slice(0, 8).toString('hex')); return; }
      var seg = el(b, e.data + e.size); if (!seg || seg.id !== ID_SEG) { done('sin Segment'); return; }
      var segData = seg.data, i = segData, heads = [], tracks = null, sz0 = vint(b, seg.at + 4, false);
      I.segData = segData; I.segSize = { at: seg.at + 4, len: sz0 ? sz0.l : 0 };
      while (i < b.length - 12) {
        var x = el(b, i); if (!x || x.size < 0) { break; }
        if (x.id === ID_CLUSTER) { I.head = b.slice(0, i); break; }
        if (x.id === ID_SEEKHEAD || x.id === ID_CUES) { heads.push(x); I.heads.push({ at: x.at, idLen: x.idLen, data: x.data, size: x.size }); }
        if (x.id === ID_TRACKS) { tracks = x; }
        if (x.id === ID_INFO && x.data + x.size <= b.length) {
          var o2 = {}; findIn(b, x.data, x.data + x.size, { 0x2AD7B1: 'val', 0x4489: 'val' }, o2);
          if (o2[ID_SCALE]) { I.scale = uintAt(b, o2[ID_SCALE].data, o2[ID_SCALE].size) || 1000000; }
          if (o2[ID_DUR]) { I.durRaw = floatAt(b, o2[ID_DUR].data, o2[ID_DUR].size); I.durAt = { at: o2[ID_DUR].data, n: o2[ID_DUR].size }; }
        }
        i = x.data + x.size;
      }
      I.dur = I.durRaw ? I.durRaw * I.scale / 1e9 : 0;
      heads = heads.filter ? heads.filter(function (h) { return h.id === ID_SEEKHEAD; }) : heads;
      /* 1) subtítulos: tipo 17 → 33 (metadatos) y marcas predeterminada/forzada → 0 (mismo largo) */
      if (tracks && tracks.data + tracks.size <= b.length) {
        var j = tracks.data, end = tracks.data + tracks.size;
        while (j < end) {
          var t = el(b, j); if (!t || t.size < 0) { break; }
          if (t.id === ID_ENTRY) {
            var k = t.data, ke = t.data + t.size, typ = null, flags = [], cod = null, num = 0, codec = '', lng = '', lng2 = '', nm = '', fdef = 1, ffor = 0, defC = null, forC = null, codC = null;
            while (k < ke) {
              var c = el(b, k); if (!c || c.size < 0) { break; }
              if (c.id === ID_NUM) { num = uintAt(b, c.data, c.size); }
              if (c.id === 0x22B59C) { lng = b.toString('binary', c.data, c.data + c.size).replace(/\0/g, ''); }
              if (c.id === 0x22B59D) { lng2 = b.toString('binary', c.data, c.data + c.size).replace(/\0/g, ''); }
              if (c.id === 0x536E) { nm = b.toString('utf8', c.data, c.data + c.size).replace(/\0/g, ''); }
              if (c.id === ID_DEF && c.size === 1) { fdef = b[c.data]; defC = c.data; }
              if (c.id === ID_FORCED && c.size === 1) { ffor = b[c.data]; forC = c.data; }
              if (c.id === ID_CODEC) { codec = b.toString('binary', c.data, c.data + c.size); if (c.size > 2 && b[c.data] === 0x41 && b[c.data + 1] === 0x5F) { codC = c.data; } }
              if (c.id === ID_TYPE && c.size === 1) { typ = c; }
              if (c.id === ID_CODEC && c.size > 2 && b[c.data] === 0x53 && b[c.data + 1] === 0x5F) { cod = c; }   /* «S_…» */
              if ((c.id === ID_DEF || c.id === ID_FORCED) && c.size === 1 && b[c.data] !== 0) { flags.push(c); }
              k = c.data + c.size;
            }
            if (typ && (b[typ.data] === 2 || b[typ.data] === 17)) {   /* Lite: idiomas de audio y subtítulos para el menú */
              I.tlist.push({ n: num, at: typ.data, t: b[typ.data] === 2 ? 'a' : 's', lang: lng2 || lng || 'und', name: nm, codec: codec, def: fdef, forced: ffor, defAt: defC, forAt: forC, codAt: codC });
            }
            if (typ && b[typ.data] === 17) {
              I.subs++;
              /* para que la app pueda dibujar esta pista: número, códec y compresión */
              var cmp = {}, o3 = {};
              findIn(b, t.data, t.data + t.size, { 0x6D80: 'box', 0x6240: 'box', 0x5034: 'box', 0x4254: 'val', 0x4255: 'val' }, cmp);
              findIn(b, t.data, t.data + t.size, { 0x6D80: 'box', 0x6240: 'box', 0x5034: 'val' }, o3);
              var hasComp = !!o3[0x5034];   /* ContentCompression sin algoritmo = zlib */
              if (num) { I.stracks[num] = { codec: codec, comp: hasComp ? (cmp[ID_COMPALGO] ? uintAt(b, cmp[ID_COMPALGO].data, cmp[ID_COMPALGO].size) : 0) : -1, set: cmp[ID_COMPSET] ? b.slice(cmp[ID_COMPSET].data, cmp[ID_COMPSET].data + cmp[ID_COMPSET].size) : null }; }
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
      for (n = 0; n < ents.length; n++) { if (ents[n].id === ID_CUES) { I.cuesAbs = segData + ents[n].pos; } }
      if (hasCues || !chain) { I.cues = hasCues ? 'ya enlazado' : 'sin segundo SeekHead'; done(); return; }
      var abs = segData + chain.pos, tries = 0;
      /* falla pasajera (proveedor lento o respuesta equivocada): se reintenta y, si sigue, no se guarda el resultado */
      function fail2(why) {
        if (++tries < 3) { setTimeout(readChain, 1500 * tries); return; }
        done(why); if (INFO[u] === I) { delete INFO[u]; }
      }
      function readChain() { upBytes(u, abs, abs + 4095, ua, function (err2, b2) {
        if (err2 || !b2) { fail2('no se pudo leer el segundo SeekHead' + (err2 ? ': ' + err2.message : '')); return; }
        var e2 = el(b2, 0);
        if (!e2 || e2.id !== ID_SEEKHEAD) { fail2('el segundo SeekHead no está donde dice'); return; }
        var ents2 = seekEntries(b2, e2), cpos = null;
        for (var q = 0; q < ents2.length; q++) { if (ents2[q].id === ID_CUES) { cpos = ents2[q].pos; } }
        if (cpos == null) { I.cues = 'el archivo no tiene índice'; done(); return; }
        I.cuesAbs = segData + cpos;
        var pb = putUint(cpos, chain.posLen);
        if (!pb) { done('la posición de los Cues no entra en la cabecera'); return; }
        I.patches.push({ at: chain.idAt, bytes: [0x1C, 0x53, 0xBB, 0x6B] });
        I.patches.push({ at: chain.posAt, bytes: pb });
        I.cues = 'enlazado (estaba al final del archivo)';
        done();
      }); }
      readChain();
    } catch (e3) { done('error al leer la cabecera: ' + e3.message); }
  });
}
/* aplica los cambios que caen dentro de este trozo (pos = byte del archivo donde empieza el trozo) */
/* Lite: idioma elegido por el usuario. Las otras pistas de audio pasan a tipo 33 (metadatos) solo en lo que recibe
   el chip (mismo largo, el archivo no cambia): la TV abre el video directamente con el audio elegido. */
function audP(I, a) {
  var o = [], L = I.tlist || [], ok = false, i;
  a = parseInt(a, 10);
  for (i = 0; i < L.length; i++) { if (L[i].t === 'a' && L[i].n === a) { ok = true; } }
  if (!ok) { return o; }
  /* El chip de webOS 2 toca el audio marcado «predeterminado» y no hace caso a un simple cambio de tipo.
     Igual que con los subtítulos (que sí funcionó): los otros audios pasan a metadatos, su códec a uno desconocido
     («A_…» → «X_…») y sus marcas predeterminado/forzado a 0; el elegido queda como predeterminado. Mismo largo, nada se mueve. */
  for (i = 0; i < L.length; i++) {
    var T = L[i]; if (T.t !== 'a') { continue; }
    if (T.n === a) { if (T.defAt != null) { o.push({ at: T.defAt, bytes: [1] }); } continue; }
    if (T.at) { o.push({ at: T.at, bytes: [33] }); }
    if (T.codAt != null) { o.push({ at: T.codAt, bytes: [0x58] }); }
    if (T.defAt != null) { o.push({ at: T.defAt, bytes: [0] }); }
    if (T.forAt != null) { o.push({ at: T.forAt, bytes: [0] }); }
  }
  return o;
}
function patchChunk(d, pos, P) {
  for (var i = 0; i < P.length; i++) {
    var p = P[i];
    for (var k = 0; k < p.bytes.length; k++) { var o = p.at + k - pos; if (o >= 0 && o < d.length) { d[o] = p.bytes[k]; } }
  }
}

/* ---------- índice de saltos (Cues): se baja una vez por enlace ---------- */
function mkvCues(u, I, ua, cb) {
  if (I.cueList) { cb(I.cueList); return; }
  if (I.cuesAbs == null) { cb(null); return; }
  if (I.cueWait) { I.cueWait.push(cb); return; }
  I.cueWait = [cb];
  function fin(L) { var w = I.cueWait; I.cueWait = null; if (L) { I.cueList = L; } for (var i = 0; i < w.length; i++) { w[i](L); } }
  upBytes(u, I.cuesAbs, I.cuesAbs + 15, ua, function (err, h) {
    var e = !err && h && el(h, 0);
    if (!e || e.id !== ID_CUES || e.size <= 0 || e.size > 33554432) { logAdd('índice: no se pudo leer'); fin(null); return; }
    var a = I.cuesAbs + e.data;
    upBytes(u, a, a + e.size - 1, ua, function (err2, b) {
      if (err2 || !b || b.length < e.size) { logAdd('índice: incompleto'); fin(null); return; }
      var L = [], j = 0, seen = {};
      while (j < b.length) {
        var cp = el(b, j); if (!cp || cp.size < 0) { break; }
        if (cp.id === 0xBB) {
          var o = {}; findIn(b, cp.data, cp.data + cp.size, { 0xB3: 'val', 0xB7: 'box', 0xF1: 'val' }, o);
          if (o[0xB3] && o[0xF1]) {
            var t = uintAt(b, o[0xB3].data, o[0xB3].size) * I.scale / 1e9, pos = I.segData + uintAt(b, o[0xF1].data, o[0xF1].size);
            if (!seen[pos]) { seen[pos] = 1; L.push({ t: t, pos: pos }); }
          }
        }
        j = cp.data + cp.size;
      }
      L.sort(function (x, y) { return x.t - y.t; });
      logAdd('índice: ' + L.length + ' puntos de salto');
      fin(L.length ? L : null);
    });
  });
}
function cueAt(L, t) { var best = L[0], i; for (i = 0; i < L.length; i++) { if (L[i].t <= t + 0.5) { best = L[i]; } else { break; } } return best; }
/* vint de n bytes con valor v (o «tamaño desconocido» si v = -1) */
function vintBytes(v, n) {
  var a = [], k;
  if (v < 0) { a.push(0xFF >> (n - 1)); for (k = 1; k < n; k++) { a.push(255); } return a; }
  for (k = n - 1; k >= 0; k--) { a[k] = v % 256; v = Math.floor(v / 256); }
  a[0] = a[0] | (0x80 >> (n - 1));
  return a;
}
/* cabecera para empezar en otro punto: subtítulos ocultos, Segment de tamaño desconocido y los SeekHead/Cues
   de la cabecera pasan a «Void» (sus posiciones ya no sirven): el chip lee el video desde ese bloque */
function ssHead(I) {
  if (I.ssHead) { return I.ssHead; }
  var H = new Buffer(I.head.length), i, k; I.head.copy(H);
  patchChunk(H, 0, I.patches);
  if (I.segSize && I.segSize.len) { var u1 = vintBytes(-1, I.segSize.len); for (k = 0; k < u1.length; k++) { H[I.segSize.at + k] = u1[k]; } }
  for (i = 0; i < I.heads.length; i++) {
    var x = I.heads[i], hl = x.data - x.at, nl = hl - 1;
    if (nl < 1 || nl > 8) { continue; }
    var vb = vintBytes(x.size, nl); H[x.at] = ID_VOID; for (k = 0; k < vb.length; k++) { H[x.at + 1 + k] = vb[k]; }
  }
  I.ssHead = H; return H;
}

/* cabecera para un salto: además, la duración pasa a ser lo que queda desde ese bloque (el video empieza en 0:00) */
function ssHeadAt(I, offU, aud) {
  var B = ssHead(I), H = new Buffer(B.length); B.copy(H);
  if (aud) { patchChunk(H, 0, audP(I, aud)); }
  if (I.durAt && I.durRaw && offU > 0) {
    var nd = Math.max(1, I.durRaw - offU);
    try { if (I.durAt.n === 8) { H.writeDoubleBE(nd, I.durAt.at); } else if (I.durAt.n === 4) { H.writeFloatBE(nd, I.durAt.at); } } catch (e) {}
  }
  return H;
}
/* tiempos de cada bloque (Cluster → Timestamp) menos el inicio del salto: para el chip el video empieza en 0:00.
   Solo cambian los bytes del número (mismo largo); los tiempos de los fotogramas son relativos al bloque.
   known: el primer byte es el inicio de un bloque; si no (pedido a mitad), se busca el próximo bloque. */
var TOP_IDS = { 0x1F43B675: 1, 0x1C53BB6B: 1, 0x1254C367: 1, 0x1043A770: 1, 0x1941A469: 1, 0x114D9B74: 1, 0xEC: 1 };
function TsFix(offU, maxU, known) { this.off = offU; this.max = maxU; this.skip = known ? 0 : -1; this.pend = null; this.n = 0; }
TsFix.prototype.feed = function (d) {
  var b = d, own = false, n, i = 0, me = this;
  if (this.pend) { b = Buffer.concat([this.pend, d]); own = true; this.pend = null; }
  n = b.length;
  function hold(at) { var c = new Buffer(n - at); b.copy(c, 0, at); me.pend = c; return b.slice(0, at); }
  function fix(x) {   /* x: Cluster; devuelve false si no tiene el Timestamp esperado */
    var c = el(b, x.data); if (!c || c.id !== 0xE7 || c.size < 1 || c.size > 8 || c.data + c.size > n) { return false; }
    var v = uintAt(b, c.data, c.size); if (v < me.off - 600000 || v > me.max + 600000) { return false; }
    var w = putUint(Math.max(0, v - me.off), c.size); if (!w) { return false; }
    if (!own) { var cp = new Buffer(n); b.copy(cp); b = cp; own = true; }
    for (var k = 0; k < w.length; k++) { b[c.data + k] = w[k]; }
    me.n++; return true;
  }
  while (true) {
    if (this.skip >= 0) {
      if (this.skip >= n - i) { this.skip -= n - i; return b; }
      i += this.skip; this.skip = 0;
      if (n - i < 24) { return hold(i); }
      var x = el(b, i);
      if (!x || !TOP_IDS[x.id]) { this.skip = -1; i++; continue; }
      if (x.id === ID_CLUSTER && !fix(x)) { this.skip = -1; i++; continue; }
      if (x.size < 0) { this.skip = -1; i = x.data; continue; }
      this.skip = x.data + x.size - i;
      continue;
    }
    /* buscando el próximo bloque */
    var j = i, f = -1;
    while (j + 4 <= n) { if (b[j] === 0x1F && b[j + 1] === 0x43 && b[j + 2] === 0xB6 && b[j + 3] === 0x75) { f = j; break; } j++; }
    if (f < 0) { return n - i > 3 ? hold(Math.max(i, n - 3)) : hold(i); }
    if (n - f < 24) { return hold(f); }
    var y = el(b, f);
    if (y && y.id === ID_CLUSTER && fix(y)) { if (y.size < 0) { i = y.data; continue; } this.skip = y.data + y.size - f; i = f; continue; }
    i = f + 1;
  }
};
TsFix.prototype.end = function () { var p = this.pend; this.pend = null; return p; };

/* ---------- subtítulos: se leen de los bytes que pasan hacia la TV ---------- */
var CL_KNOWN = { 0xE7: 1, 0xA7: 1, 0xAB: 1, 0xA3: 1, 0xA0: 1, 0x5854: 1, 0xAF: 1, 0xBF: 1, 0xEC: 1, 0x1F43B675: 1, 0x18538067: 1, 0x1A45DFA3: 1,
  0x114D9B74: 1, 0x1549A966: 1, 0x1654AE6B: 1, 0x1C53BB6B: 1, 0x1043A770: 1, 0x1254C367: 1, 0x1941A469: 1 };
function subClean(codec, t) {
  if (/ASS|SSA/i.test(codec)) {
    var p = t.split(','); if (p.length >= 9) { t = p.slice(8).join(','); }
    t = t.replace(/\{[^}]*\}/g, '').replace(/\\[Nn]/g, '\n').replace(/\\h/g, ' ');
  } else { t = t.replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, ''); }
  return t.replace(/\r/g, '').replace(/^\s+|\s+$/g, '');
}
function subAdd(I, num, s, e, txt) {
  var S = I.sub[num] || (I.sub[num] = { list: [], seen: {} }), key = Math.round(s * 10);
  if (S.seen[key] || !txt) { return; }
  S.seen[key] = 1; I.subN++;
  var L = S.list, q = L.length; while (q > 0 && L[q - 1].s > s) { q--; }
  L.splice(q, 0, { s: Math.round(s * 1000) / 1000, e: Math.round(e * 1000) / 1000, x: txt });
  if (L.length > 30000) { L.shift(); }
}
function subBlock(I, b, a, end, tc, dur) {
  var tn = vint(b, a, false); if (!tn || a + tn.l + 3 > end) { return; }
  var tr = I.stracks[tn.v]; if (!tr) { return; }
  var rel = b.readInt16BE(a + tn.l), s = (tc + rel) * I.scale / 1e9, d = dur ? dur * I.scale / 1e9 : 0;
  var pay = b.slice(a + tn.l + 3, end), num = tn.v;
  function put(buf) { var txt = subClean(tr.codec, buf.toString('utf8')); subAdd(I, num, s, s + (d || 4), txt); }
  if (tr.comp === 3 && tr.set) { put(Buffer.concat([tr.set, pay])); }
  else if (tr.comp === 0) { zlib.inflate(pay, function (er, out) { if (!er && out) { put(out); } }); }
  else if (tr.comp < 0) { put(pay); }
}
function SubCol(I) {
  var pend = null, skip = 0, sync = false, ctc = 0, has = false, k;
  for (k in I.stracks) { if (I.stracks.hasOwnProperty(k)) { has = true; } }
  this.feed = function (d) {
    if (!has) { return; }
    try {
      var b = pend ? Buffer.concat([pend, d]) : d, i = 0, n = b.length; pend = null;
      while (i < n) {
        if (skip > 0) { var m = Math.min(skip, n - i); skip -= m; i += m; continue; }
        if (!sync) {
          var f = -1, j;
          for (j = i; j + 3 < n; j++) { if (b[j] === 0x1F && b[j + 1] === 0x43 && b[j + 2] === 0xB6 && b[j + 3] === 0x75) { f = j; break; } }
          if (f < 0) { pend = b.slice(Math.max(i, n - 3)); return; }
          i = f; sync = true;
        }
        if (n - i < 12) { pend = b.slice(i); return; }
        var e = el(b, i);
        if (!e || !CL_KNOWN[e.id]) { sync = false; i++; continue; }
        if (e.id === ID_CLUSTER || e.id === ID_SEG) { if (e.id === ID_CLUSTER) { ctc = 0; } i = e.data; continue; }
        if (e.size < 0) { sync = false; i++; continue; }
        if (e.id === 0xE7 || e.id === 0xA0 || e.id === 0xA3) {
          if (e.id === 0xA3) { var tn = vint(b, e.data, false); if (tn && !I.stracks[tn.v]) { skip = e.size; i = e.data; continue; } }
          if (e.size > 262144) { skip = e.size; i = e.data; continue; }
          if (e.data + e.size > n) { pend = b.slice(i); return; }
          if (e.id === 0xE7) { ctc = uintAt(b, e.data, e.size); }
          else if (e.id === 0xA3) { subBlock(I, b, e.data, e.data + e.size, ctc, 0); }
          else {
            var o = {}; findIn(b, e.data, e.data + e.size, { 0xA1: 'val', 0x9B: 'val' }, o);
            if (o[0xA1]) { subBlock(I, b, o[0xA1].data, o[0xA1].data + o[0xA1].size, ctc, o[0x9B] ? uintAt(b, o[0x9B].data, o[0x9B].size) : 0); }
          }
          i = e.data + e.size; continue;
        }
        skip = e.size; i = e.data;
      }
    } catch (ex) { pend = null; sync = false; }
  };
}

/* ---------- conexiones abiertas por video: una abandonada (más de 60 s sin leer) se cierra si la TV abre otra ---------- */
var ACT = {};
function actAdd(u, o) {
  var L = ACT[u] || (ACT[u] = []), i, t = Date.now();
  for (i = L.length - 1; i >= 0; i--) { if (L[i].pausedAt && t - L[i].pausedAt > 60000) { logAdd('#' + L[i].id + ' conexión abandonada: se cierra'); L[i].kill(); } }
  L.push(o);
}
/* pedido nuevo de la misma película: las conexiones que la TV dejó en pausa (abandonadas) se cierran YA, para no
   gastar conexiones de la cuenta (el proveedor permite pocas y las comparten las TVs) */
function actPrune(u) {
  var k, L, i, t = Date.now();
  for (k in ACT) {
    if (!ACT.hasOwnProperty(k)) { continue; }
    L = ACT[k].slice();
    for (i = L.length - 1; i >= 0; i--) {
      /* la TV reproduce UN video a la vez: si pide otra película, las conexiones de las anteriores ya no sirven */
      if (k !== u) { logAdd('#' + L[i].id + ' conexión de otra película: se cierra (pedido nuevo)'); L[i].kill(); }
      else if (L[i].pausedAt && t - L[i].pausedAt > 3000) { logAdd('#' + L[i].id + ' conexión en pausa: se cierra (pedido nuevo)'); L[i].kill(); }
    }
  }
}
function actDel(u, o) { var L = ACT[u], i; if (!L) { return; } for (i = 0; i < L.length; i++) { if (L[i] === o) { L.splice(i, 1); break; } } if (!L.length) { delete ACT[u]; } }

/* pasa la respuesta del proveedor a la TV (con control de flujo) */
function pipeUp(req, res, u, r, id, onChunk, onEnd) {
  /* reserva: la conexión con el proveedor no se frena cada vez que la TV deja de leer un momento (al reanudar, el
     proveedor vuelve a arrancar lento). Se guarda hasta READ_AHEAD bytes por delante y recién ahí se pausa */
  var me = { id: id, pausedAt: 0, kill: null }, closed = false, Q = [], qb = 0, blocked = false, upEnded = false, upPaused = false;
  function stopUp() { if (!upPaused) { upPaused = true; me.pausedAt = Date.now(); r.pause(); } }
  function goUp() { if (upPaused) { upPaused = false; me.pausedAt = 0; r.resume(); } }
  function finish() { if (closed) { return; } closed = true; actDel(u, me); try { res.end(); } catch (e) {} }
  function flush() {
    while (Q.length && !blocked && !closed) {
      var o = Q.shift(); qb -= o.length;
      if (res.write(o) === false) { blocked = true; }
    }
    if (qb < READ_AHEAD / 2) { goUp(); }
    if (upEnded && !Q.length) { finish(); }
  }
  me.kill = function () { if (closed) { return; } closed = true; Q = []; qb = 0; try { r.destroy(); } catch (e) {} try { res.end(); } catch (e2) {} actDel(u, me); };
  actAdd(u, me);
  req.on('close', function () { if (!closed) { closed = true; Q = []; qb = 0; try { r.destroy(); } catch (e) {} actDel(u, me); } });
  r.on('data', function (d) {
    if (closed) { return; }
    var o = onChunk ? onChunk(d) : null; if (!o) { o = d; }
    if (!o.length) { return; }
    if (!blocked && !Q.length) { if (res.write(o) === false) { blocked = true; } }
    else { Q.push(o); qb += o.length; }
    if (qb >= READ_AHEAD) { stopUp(); }
  });
  res.on('drain', function () { if (closed) { return; } blocked = false; flush(); });
  r.on('end', function () {
    if (closed) { return; }
    var t = onEnd ? onEnd() : null; if (t && t.length) { Q.push(t); qb += t.length; }
    upEnded = true; if (!blocked) { flush(); }
  });
  r.on('error', function () { if (!closed) { upEnded = true; if (!blocked) { flush(); } else { Q = []; finish(); } } });
}

/* ---------- /mkv?u=…: el video del proveedor, byte por byte, con la cabecera corregida ---------- */
var REQ = 0;
function mkvHandle(req, res, q) {
  var u = String(q.u || ''), id = ++REQ, ua = req.headers['user-agent'], tq = parseFloat(q.t || '0') || 0;
  if (!/^https?:\/\//i.test(u)) { res.writeHead(400, { 'Access-Control-Allow-Origin': '*' }); res.end(); return; }
  actPrune(u);
  var range = req.headers.range || '', m = /bytes=(\d+)-(\d*)/.exec(range), start = m ? parseInt(m[1], 10) : 0, closed = false, upReq = null;
  req.on('close', function () { closed = true; if (upReq) { try { upReq.abort(); } catch (e) {} } });
  /* arranque rápido: si todavía no se conoce la cabecera y la TV pide desde el byte 0, la cabecera se lee del MISMO
     video que ya viene (antes era un pedido aparte al proveedor: otra espera y otra conexión de las 3 de la cuenta) */
  var pre = null;
  if (!(tq > 0) && start === 0 && !INFO[u] && req.method !== 'HEAD') {
    upReq = upGet(u, 'GET', range, ua, function (err, r) {
      if (closed) { if (r) { try { r.destroy(); } catch (e) {} } return; }
      if (err) { serve(null, err, null); return; }
      var bufs = [], len = 0, got = false, cr0 = /\/(\d+)/.exec(r.headers['content-range'] || ''), total = cr0 ? parseInt(cr0[1], 10) : (r.headers['content-length'] ? parseInt(r.headers['content-length'], 10) : 0);
      function head() {
        if (got) { return; } got = true; clearTimeout(tmo);
        r.removeListener('data', onD); r.removeListener('end', head); r.pause();
        pre = Buffer.concat(bufs, len);
        mkvInfo(u, ua, function (I) { if (closed) { try { r.destroy(); } catch (e) {} return; } serve(I, null, r); },
          function (k) { k(pre.length >= 64 ? null : new Error('vacía'), pre.slice(0, HEADLEN), r.statusCode, total); });
      }
      function onD(d) { bufs.push(d); len += d.length; if (len >= HEADLEN) { head(); } }
      var tmo = setTimeout(head, 45000);
      r.on('data', onD); r.on('end', head);
    });
    return;
  }
  mkvInfo(u, ua, function (I) {
    if (closed) { return; }
    if (tq > 0 && I.head && I.size) { ssHandle(req, res, u, tq, I, ua, id, m, q.a); return; }
    upReq = upGet(u, req.method === 'HEAD' ? 'HEAD' : 'GET', range, ua, function (err, r) { if (closed) { if (r) { try { r.destroy(); } catch (e) {} } return; } serve(I, err, r); });
  });
  function serve(I, err, r) {
    {
      if (err || !I) { logAdd('#' + id + ' proveedor: ' + (err ? err.message : 'sin cabecera')); try { res.writeHead(502, { 'Access-Control-Allow-Origin': '*' }); res.end(); } catch (e0) {} return; }
      var h = { 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache',
        'Content-Type': r.headers['content-type'] && !/octet|text|html/i.test(r.headers['content-type']) ? r.headers['content-type'] : (I.mkv === false || /\.mp4(\?|$)/i.test(u) ? 'video/mp4' : 'video/x-matroska') };
      if (r.headers['content-length']) { h['Content-Length'] = r.headers['content-length']; }
      if (r.headers['content-range']) { h['Content-Range'] = r.headers['content-range']; }
      var pos = 0, cr = /bytes (\d+)-/.exec(r.headers['content-range'] || '');
      if (r.statusCode === 206 && cr) { pos = parseInt(cr[1], 10); } else if (r.statusCode === 206) { pos = start; }
      if (start === 0 || (start < HEADLEN && I.patches.length)) { logAdd('#' + id + ' video desde el byte ' + pos + (I.patches.length ? ' (cabecera corregida)' : '')); }
      res.writeHead(r.statusCode, h);
      if (req.method === 'HEAD') { r.resume(); res.end(); return; }
      var P = q.a ? I.patches.concat(audP(I, q.a)) : I.patches, minAt = HEADLEN, col = new SubCol(I);
      for (var i = 0; i < P.length; i++) { if (P[i].at < minAt) { minAt = P[i].at; } }
      var onC = function (d) {
        var f = SSF[u] || (SSF[u] = { sent: 0, at: 0 }); f.sent += d.length; f.at = Date.now();
        if (P.length && pos < HEADLEN && pos + d.length > minAt) { patchChunk(d, pos, P); }
        pos += d.length;
        col.feed(d);
      };
      if (pre && pre.length) { onC(pre); res.write(pre); pre = null; }   /* lo que ya llegó mientras se leía la cabecera */
      pipeUp(req, res, u, r, id, onC);
      try { r.resume(); } catch (e2) {}   /* estaba en pausa mientras se leía la cabecera */
    }
  }
}
/* /mkv?u=…&t=SEG: un MKV que empieza en el bloque de video de ese minuto (cabecera + el archivo desde ahí) */
function ssHandle(req, res, u, tq, I, ua, id, m, aud) {
  var closed = false, upReq = null;
  req.on('close', function () { closed = true; logAdd('#' + id + ' la TV cerró el pedido'); if (upReq) { try { upReq.abort(); } catch (e) {} } });
  mkvCues(u, I, ua, function (L) {
    if (closed) { return; }
    if (!L) { logAdd('#' + id + ' salto por el servicio: sin índice'); res.writeHead(500, { 'Access-Control-Allow-Origin': '*' }); res.end(); return; }
    /* tope por debajo de 4 GB: el chip de webOS 2 no maneja tamaños mayores; al llegar al final, la app sigue con otro salto */
    var c = cueAt(L, tq), offU = Math.round(c.t * 1e9 / I.scale), H = ssHeadAt(I, offU, aud), total = Math.min(H.length + (I.size - c.pos), SS_CAP);
    var a = m ? parseInt(m[1], 10) : 0, z = m && m[2] ? Math.min(parseInt(m[2], 10), total - 1) : total - 1;
    if (a >= total) { res.writeHead(416, { 'Content-Range': 'bytes */' + total, 'Access-Control-Allow-Origin': '*' }); res.end(); return; }
    var h = { 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache', 'Content-Type': 'video/x-matroska', 'Content-Length': String(z - a + 1) };
    if (m) { h['Content-Range'] = 'bytes ' + a + '-' + z + '/' + total; }
    logAdd('#' + id + ' pedido ' + (m ? 'bytes=' + m[1] + '-' + (m[2] || '') : 'sin rango') + (req.method === 'HEAD' ? ' (HEAD)' : ''));
    if (a === 0) { logAdd('#' + id + ' salto por el servicio: ' + Math.round(tq) + ' s → bloque de ' + Math.round(c.t) + ' s (empieza en 0:00, ' + Math.round(total / 1048576) + ' MB)'); }
    res.writeHead(m ? 206 : 200, h);
    if (req.method === 'HEAD') { res.end(); return; }
    var col = new SubCol(I);
    if (a < H.length) { var hp = H.slice(a, Math.min(z + 1, H.length)); col.feed(hp); res.write(hp); }
    if (z < H.length) { res.end(); return; }
    var fa = c.pos + Math.max(0, a - H.length), fz = c.pos + (z - H.length), tf = new TsFix(offU, I.durRaw || 1e15, a <= H.length);
    upReq = upGet(u, 'GET', 'bytes=' + fa + '-' + fz, ua, function (err, r) {
      if (closed) { if (r) { try { r.destroy(); } catch (e) {} } return; }
      if (err || (r.statusCode !== 206 && r.statusCode !== 200)) { if (r) { r.resume(); } logAdd('#' + id + ' proveedor: ' + (err ? err.message : 'HTTP ' + r.statusCode)); try { res.end(); } catch (e0) {} return; }
      pipeUp(req, res, u, r, id, function (d) { var f = SSF[u] || (SSF[u] = { sent: 0, at: 0 }); f.sent += d.length; f.at = Date.now(); col.feed(d); return tf.feed(d); }, function () { return tf.end(); });   /* subtítulos: con los tiempos originales */
    });
  });
}

function json(res, o) { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' }); res.end(JSON.stringify(o)); }
function handle(req, res) {
  var q = urlm.parse(req.url, true), p = q.pathname;
  try {
    if (p === '/ping') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); res.end('ok'); return; }
    if (p === '/log') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); res.end('servicio v' + VER + '\n' + LOG.join('\n')); return; }   /* la primera línea siempre dice la versión (la app la lee) */
    if (p === '/mkv') { mkvHandle(req, res, q.query); return; }
    /* la app dejó este video (salir, reintentar, otro capítulo): se cierran YA sus conexiones con el proveedor,
       así quedan libres para las otras TVs de la casa (la cuenta permite pocas y las comparten todas) */
    if (p === '/stop') { var su = String(q.query.u || ''), n0 = stopAll(su); json(res, { ok: true, cerradas: n0 }); return; }
    if (p === '/mkvinfo') {
      var u = String(q.query.u || '');
      mkvInfo(u, req.headers['user-agent'], function (I) {
        json(res, { ok: true, ver: VER, subs: I.subs, cues: I.cues, cambios: I.patches.length, nota: I.why, size: I.size, dur: I.dur,
          big: I.size > BIG, ss: !!(I.head && I.size && I.cuesAbs != null), stracks: Object.keys(I.stracks), tracks: I.tlist || [] });
      });
      return;
    }
    /* punto exacto donde empezará un salto por el servicio */
    if (p === '/ssstat') { var sf = SSF[String(q.query.u || '')]; json(res, { ok: true, sent: sf ? sf.sent : 0, ago: sf ? Date.now() - sf.at : -1 }); return; }
    if (p === '/sspos') {
      var u2 = String(q.query.u || ''), t2 = parseFloat(q.query.t || '0') || 0;
      mkvInfo(u2, req.headers['user-agent'], function (I) {
        mkvCues(u2, I, req.headers['user-agent'], function (L) { if (!L || !I.head) { json(res, { ok: false }); return; } json(res, { ok: true, at: cueAt(L, t2).t, dur: I.dur, rebase: true, cap: SS_CAP }); });
      });
      return;
    }
    /* textos de una pista de subtítulos que ya pasaron hacia la TV, entre a y b segundos */
    if (p === '/subs') {
      var I3 = INFO[String(q.query.u || '')], n3 = parseInt(q.query.n, 10), a3 = parseFloat(q.query.a || '0') || 0, b3 = parseFloat(q.query.b || '1e9') || 1e9, out = [];
      var S3 = I3 && I3.sub[n3], L3 = S3 ? S3.list : [], i3;
      for (i3 = 0; i3 < L3.length; i3++) { if (L3[i3].e >= a3 && L3[i3].s <= b3) { out.push(L3[i3]); } }
      json(res, { ok: !!I3, track: !!(I3 && I3.stracks[n3]), cues: out });
      return;
    }
    res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }); res.end();
  } catch (e) { logAdd('error en ' + p + ': ' + e.message); try { res.writeHead(500, { 'Access-Control-Allow-Origin': '*' }); res.end(); } catch (e2) {} }
}
function stopAll(u) {
  var n = 0, k, L, i;
  for (k in ACT) {
    if (!ACT.hasOwnProperty(k) || (u && k !== u)) { continue; }
    L = ACT[k].slice(); for (i = 0; i < L.length; i++) { try { L[i].kill(); n++; } catch (e) {} }
  }
  if (n) { logAdd(n + ' conexión(es) con el proveedor cerradas a pedido de la app'); }
  return n;
}

/* ===================== registro de la lista desde el celular (como en YarcoTV 2.1) =====================
   La TV abre una página en su propia IP de la red de casa (http://IP:9297/código). El celular, en el mismo WiFi,
   la abre con el QR y manda los datos directo a la TV. Nada pasa por internet. */
var LPORT = +process.env.LT_LPORT || 9297, lserver = null, ltoken = '', lsubs = {}, lkeep = null;
function lanIp() {
  var nets = os.networkInterfaces(), k, i, a, best = '';
  for (k in nets) {
    if (!nets.hasOwnProperty(k)) { continue; }
    for (i = 0; i < nets[k].length; i++) {
      a = nets[k][i];
      if (a.family === 'IPv4' && !a.internal) { if (!best || /^(eth|wlan|en|wl)/.test(k)) { best = a.address; } }
    }
  }
  return best;
}
function hesc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function lpage(msg, ok) {
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>YarcoTV Lite</title><style>' +
    'body{margin:0;background:#141414;color:#fff;font-family:-apple-system,Roboto,Arial,sans-serif;padding:22px}' +
    'h1{color:#e50914;font-size:30px;margin:0 0 4px}h1 b{color:#fff;font-weight:300}p{color:#aaa;font-size:15px;line-height:1.4}' +
    'span{display:block;font-size:14px;color:#bbb;margin:14px 0 6px}' +
    'input{width:100%;box-sizing:border-box;padding:14px;font-size:17px;border-radius:10px;border:1px solid #444;background:#1c1c1c;color:#fff}' +
    'button{width:100%;margin-top:22px;padding:16px;font-size:18px;font-weight:bold;border:0;border-radius:12px;background:#e50914;color:#fff}' +
    '.ok{background:#173d1c;border:1px solid #2f7a38;padding:16px;border-radius:12px;color:#d7ffd9;font-size:17px}' +
    '.er{background:#3d1717;border:1px solid #7a2f2f;padding:16px;border-radius:12px;color:#ffd7d7}' +
    '</style></head><body><h1>YarcoTV <b>Lite</b></h1>' +
    (msg ? '<div class="' + (ok ? 'ok' : 'er') + '">' + hesc(msg) + '</div>' : '') +
    '<p>Escribe aqu&iacute; los datos de tu lista IPTV y toca &laquo;Enviar a la TV&raquo;. Funciona solo dentro de tu red de casa (el celular en el mismo WiFi que la TV).</p>' +
    '<form method="POST" action="/' + ltoken + '">' +
    '<span>Servidor, o pega el enlace completo (get.php?username=...&amp;password=...)</span><input type="text" name="host" placeholder="http://servidor.com:8080" autocapitalize="off" autocorrect="off">' +
    '<span>Usuario</span><input type="text" name="user" autocapitalize="off" autocorrect="off">' +
    '<span>Contrase&ntilde;a</span><input type="text" name="pass" autocapitalize="off" autocorrect="off">' +
    '<button type="submit">Enviar a la TV</button></form></body></html>';
}
function lparse(f) {
  var h = String(f.host || '').replace(/^\s+|\s+$/g, ''), us = String(f.user || '').replace(/^\s+|\s+$/g, ''), p = String(f.pass || '').replace(/^\s+|\s+$/g, '');
  var mu = /[?&]username=([^&\s]+)/.exec(h), mp = /[?&]password=([^&\s]+)/.exec(h);
  if (mu && !us) { try { us = decodeURIComponent(mu[1]); } catch (e) { us = mu[1]; } }
  if (mp && !p) { try { p = decodeURIComponent(mp[1]); } catch (e2) { p = mp[1]; } }
  var mh = /^(https?:\/\/[^\/?#\s]+)/i.exec(h);
  if (mh) { h = mh[1]; } else if (h && !/^https?:\/\//i.test(h)) { h = 'http://' + h.replace(/[\/?#].*$/, ''); }
  if (!h || !us || !p) { return { err: 'Falta el servidor, el usuario o la contraseña.' }; }
  return { kind: 'xtream', host: h, user: us, pass: p };
}
function lpush(d) { var k, n = 0; for (k in lsubs) { if (lsubs.hasOwnProperty(k)) { try { lsubs[k].respond({ returnValue: true, data: d }); n++; } catch (e) {} } } return n; }
function linkStart(cb) {
  if (lserver) { cb(null); return; }
  ltoken = crypto.randomBytes(4).toString('hex');
  var s = http.createServer(function (req, res) {
    try {
      var path = (req.url || '').split('?')[0];
      if (path !== '/' + ltoken) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Escanea el código QR que aparece en la TV.'); return; }
      if (req.method === 'POST') {
        var body = '';
        req.on('data', function (c) { body += c; if (body.length > 20000) { try { req.connection.destroy(); } catch (e) {} } });
        req.on('end', function () {
          var d = lparse(qs.parse(body)), html;
          if (d.err) { html = lpage(d.err, false); }
          else { html = lpush(d) ? lpage('Listo: cuenta ' + d.user + ' enviada a la TV.', true) : lpage('La TV no está esperando datos. Vuelve a abrir la pantalla del código QR en la TV.', false); }
          logAdd('registro por QR: ' + (d.err ? 'datos incompletos' : 'cuenta recibida'));
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
        });
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(lpage('', false));
    } catch (e3) { try { res.writeHead(500); res.end(); } catch (e4) {} }
  });
  s.on('error', function (e) { if (lserver === s) { lserver = null; } cb(e); cb = function () {}; });
  s.listen(LPORT, function () { lserver = s; logAdd('registro por QR listo en el puerto ' + LPORT); cb(null); cb = function () {}; });
}
function linkStopIfIdle() {
  var k; for (k in lsubs) { if (lsubs.hasOwnProperty(k)) { return; } }
  if (lserver) { try { lserver.close(); } catch (e) {} lserver = null; }
  if (lkeep) { try { lkeep.complete(); } catch (e2) {} lkeep = null; }
}
function onStart(message) {
  linkStart(function (err) {
    if (err) { message.respond({ returnValue: false, errorText: 'No se pudo abrir el puerto ' + LPORT + ': ' + (err.code || err.message) }); return; }
    var addr = lanIp();
    if (message.isSubscription) { lsubs[message.uniqueToken] = message; }
    if (!lkeep && svc && svc.activityManager && svc.activityManager.create) { try { svc.activityManager.create('yarcotvLiteLink', function (a) { lkeep = a; }); } catch (e) {} }
    message.respond({ returnValue: true, ip: addr, port: LPORT, url: addr ? ('http://' + addr + ':' + LPORT + '/' + ltoken) : '' });
  });
}
function onStartCancel(message) { delete lsubs[message.uniqueToken]; linkStopIfIdle(); }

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
    if (!pkeep && svc && svc.activityManager && svc.activityManager.create) { try { svc.activityManager.create('yarcotvLiteMkv', function (a) { pkeep = a; }); } catch (e) {} }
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
  svc = new Service('com.yarcotv.lite.service');
  svc.register('proxy', onProxy, onProxyCancel);
  svc.register('start', onStart, onStartCancel);
  svc.register('log', onLog);
}
if (!Service && process.env.RT_PROXY_TEST) { startLocal(function (e) { console.log('servicio de prueba', e || 'ok'); }); }
if (!Service && process.env.RT_LINK_TEST) { linkStart(function (e) { console.log('registro de prueba', e || 'ok', 'http://' + (lanIp() || '127.0.0.1') + ':' + LPORT + '/' + ltoken); }); }
module.exports = { _test: { onStart: onStart, onStartCancel: onStartCancel, lparse: lparse, stopAll: stopAll, mkvInfo: mkvInfo, patchChunk: patchChunk, safeUrl: safeUrl, SubCol: SubCol, TsFix: TsFix, INFO: INFO, el: el } };
