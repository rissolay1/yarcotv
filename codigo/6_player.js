
  /* ================= reproductor =================
     Un <video> nuevo por cada apertura, con el enlace directo del proveedor (como IPTV Smarters).
     A la TV no se le consulta nada hasta que la imagen ya avanza. */
  var PL = null, V = null;
  var PLS = { el: null };
  /* tipo MIME según la extensión del enlace: ayuda al reproductor de la TV a elegir su decodificador */
  var MIMES = { m3u8: 'application/vnd.apple.mpegurl', ts: 'video/mp2t', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4',
    mkv: 'video/x-matroska', webm: 'video/webm', avi: 'video/x-msvideo' };
  function mimeOf(url) { var m = /\.([a-z0-9]{2,4})(\?|#|$)/i.exec(String(url || '')); return m ? MIMES[m[1].toLowerCase()] || '' : ''; }
  function vidNew() {
    destruirReproductor();
    var box = $('vbox'); V = document.createElement('video');
    V.setAttribute('preload', 'auto');
    var evs = ['loadedmetadata', 'canplay', 'canplaythrough', 'playing', 'pause', 'play', 'waiting', 'stalled', 'seeking', 'seeked', 'timeupdate', 'ended', 'error', 'progress'];
    for (var i = 0; i < evs.length; i++) { (function (n, v) { v.addEventListener(n, function () { if (V === v) { onVid(n); } }, false); }(evs[i], V)); }
    box.appendChild(V);
    return V;
  }
  /* pone el enlace con <source type="...">. Si el navegador dice que no conoce ese tipo
     (canPlayType vacío), se deja sin "type": así nunca se salta el video por la etiqueta. */
  /* mode (solo webOS 2): 'opt' = type con mediaOption para el reproductor de LG; 'none' = sin type */
  var MOPT = ';mediaOption=' + encodeURIComponent('{"htmlMediaOption":{"useMediaPlayer":true}}');
  function vidSource(v, url, mode) {
    var type = mimeOf(url), can = '';
    if (mode) {
      var src0 = document.createElement('source');
      src0.setAttribute('src', url);
      if (mode === 'mp4') { src0.setAttribute('type', MIMES.mp4); }
      if (mode === 'opt') { src0.setAttribute('type', ((PL && PL.realMime) || type || (/\/live\//i.test(url) ? MIMES.ts : MIMES.mp4)) + MOPT); }
      src0.addEventListener('error', function () { if (V === v) { onVid('error'); } }, false);
      v.appendChild(src0);
      try { v.load(); } catch (e0) {}
      return;
    }
    try { can = type ? v.canPlayType(type) : ''; } catch (e) {}
    /* solo en PC: si no hay HLS nativo y la página trae hls.js, se usa como respaldo */
    if (!IS_TV && type === MIMES.m3u8 && !can && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
      try { PL.hls = new window.Hls(); PL.hls.loadSource(url); PL.hls.attachMedia(v); return; } catch (e2) { PL.hls = null; }
    }
    var src = document.createElement('source');
    src.setAttribute('src', url);
    if (type && can) { src.setAttribute('type', type); }
    src.addEventListener('error', function () { if (V === v) { onVid('error'); } }, false);
    v.appendChild(src);
    try { v.load(); } catch (e3) {}
  }
  /* OBLIGATORIO antes de cambiar de canal o película y al salir: libera el búfer del
     reproductor de la TV (sin esto las TVs antiguas se quedan sin memoria y se reinician). */
  function destruirReproductor() {
    if (PL && PL.tb) { try { PL.tb.cancel(); } catch (e) {} PL.tb = null; }
    if (PL && PL.hls) { try { PL.hls.destroy(); } catch (e0) {} PL.hls = null; }
    SUBS.cues = []; SUBS.i = 0; SUBS.on = -1; SUBS.emb = null; subShow('');
    var sbx = $('subBox'); if (sbx) { sbx.style.display = ''; }   /* «Desactivado» oculta la capa solo en ese video */
    if (!V) { return; }
    var v = V; V = null;
    try { v.pause(); } catch (e1) {}
    try { v.removeAttribute('src'); } catch (e2) {}
    while (v.firstChild) { v.removeChild(v.firstChild); }
    try { v.load(); } catch (e3) {}
    if (v.parentNode) { v.parentNode.removeChild(v); }
  }
  function plState(it, opts) {
    if (PL) { clearInterval(PL.wd); clearTimeout(PL.hudT); clearTimeout(PL.seekT); }
    PL = { it: it, series: opts.series || null, live: it.k === 'live', list: opts.list || null, idx: opts.idx || 0, from: opts.from,
      seq: (PL ? PL.seq : 0) + 1, hud: true, zone: 'bar', bf: 0, acc: 0, accN: 0, lastKeyAt: 0, tr: { got: false, audio: [], subs: [] } };
  }
  /* webOS 2: al abrir el reproductor se cortan las descargas pendientes (carátulas, lecturas de subtítulos)
     para que toda la red de la TV vaya al video */
  function w2FreeNet() {
    if (!esWebOS2) { return; }
    try { subsAbort(); } catch (e) {}
    try { imgCancel(); } catch (e1) {}
    try { if (window.stop) { window.stop(); W2STOPPED = true; } } catch (e2) {}
  }
  /* webOS 2: servicio de la app que corrige la cabecera de los .mkv (sin FFmpeg, el video pasa tal cual):
     el chip no ve pistas de subtítulos (no dibuja solos los «forzados») y encuentra el índice de saltos
     de los 4K que lo tienen al final del archivo (así no vuelve a 0:00). Si el servicio falla, va directo. */
  var FIX = { b: null, ok: false, busy: false, wait: [], port: 9198, no: false };
  function fixService(cb) {
    if (FIX.ok || FIX.no) { cb(FIX.ok); return; }
    FIX.wait.push(cb); if (FIX.busy) { return; }
    FIX.busy = true;
    var done = false;
    function end(ok, why) {
      if (done) { return; } done = true; FIX.busy = false; FIX.ok = ok;
      if (!ok) { FIX.no = true; if (FIX.b) { try { FIX.b.cancel(); } catch (e) {} FIX.b = null; } if (PL && PL.w2log) { PL.w2log.push('servicio ✗ ' + why); } }
      var w = FIX.wait; FIX.wait = []; for (var i = 0; i < w.length; i++) { w[i](ok); }
    }
    var tm = setTimeout(function () { end(false, 'no respondió'); }, 8000);
    /* la suscripción mantiene vivo el servicio mientras la app está abierta */
    FIX.b = luna('luna://com.yarcotv.app.service/proxy', { subscribe: true }, function (r) {
      if (done) { return; } clearTimeout(tm);
      if (r && r.returnValue && r.port) { FIX.port = r.port; }
      end(!!(r && r.returnValue), (r && r.errorText) || 'sin servicio');
      if (r && r.returnValue) { svcVerAsk(); }
    });
    if (!FIX.b) { clearTimeout(tm); end(false, 'sin servicio'); }
  }
  /* ¿sigue vivo el servicio? Si no responde en 3 s, esta sesión sigue sin él y el video se reabre en el mismo punto */
  function fixCheck(seq) {
    PL.fixPing = true;
    var x = new XMLHttpRequest(), done = false;
    function end(ok) {
      if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e) {}
      if (!PL || PL.seq !== seq) { return; }
      PL.fixPing = false;
      if (ok) { return; }
      FIX.ok = false; FIX.no = true; if (FIX.b) { try { FIX.b.cancel(); } catch (e2) {} FIX.b = null; }
      if (PL.w2log) { PL.w2log.push('servicio ✗ dejó de responder'); }
      reopen('servicio sin respuesta');
    }
    var tm = setTimeout(function () { end(false); }, 3000);
    try {
      x.onreadystatechange = function () { if (x.readyState === 4) { end(x.status === 200 && x.responseText === 'ok'); } };
      x.open('GET', 'http://127.0.0.1:' + FIX.port + '/ping', true); x.send(null);
    } catch (e3) { end(false); }
  }
  function fixWanted(u) { return esWebOS2 && !!PL && !PL.live && /\.mkv(\?|#|$)/i.test(String(u || '')); }
  function fixUrl(u) { return 'http://127.0.0.1:' + FIX.port + '/mkv?u=' + encodeURIComponent(u); }
  function fixGet(path, ms, cb) {
    var x = new XMLHttpRequest(), done = false;
    function end(o) { if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e) {} cb(o); }
    var tm = setTimeout(function () { end(null); }, ms);
    try {
      x.onreadystatechange = function () { if (x.readyState === 4) { var o = null; try { o = x.status === 200 ? JSON.parse(x.responseText) : null; } catch (e1) {} end(o); } };
      x.open('GET', 'http://127.0.0.1:' + FIX.port + path, true); x.send(null);
    } catch (e2) { end(null); }
  }
  /* webOS 2: archivos de más de 4 GB (o en los que un salto normal ya falló) se adelantan «por el servicio»:
     el video se vuelve a abrir empezando en el minuto pedido, sin que la TV tenga que saltar dentro del archivo */
  function ssKey(it) { return 'v4_ss_' + SRC + '_' + hKey(it); }
  /* webOS 2: el salto va por el servicio si el archivo es pesado, si ya volvió a 0:00 antes, o si todavía no se sabe
     (proveedor lento: la cabecera tarda). El servicio decide al final con /sspos. Un MKV liviano conocido salta normal. */
  function ssWanted() { return !!(PL && PL.fixOn !== false && FIX.ok && (!PL.fi || PL.fi.big || store.get(ssKey(PL.it), 0))); }
  /* webOS 2: ¿las películas y series se abren en el reproductor de la TV? (Ajustes › Reproductor de películas; por defecto sí) */
  function vodNative() { return esWebOS2 && store.get('v4_vodp', 'app') === 'tv'; }
  function vodTitle(it) {
    if (it.k !== 'ep') { return String(it.name || 'YarcoTV'); }
    var n = String(it.name || ''), sn = String(it.sname || '');
    if (n && sn && n.indexOf(sn) !== -1) { return n; }   /* la lista ya trae «Serie - S01E01 - ...» */
    return sn + ' T' + it.season + ':E' + it.num + (n && n !== sn ? ' · ' + n : '');
  }
  /* se abre el video directo en el reproductor de LG (como IPTV Smarters): adelanta en 4K sin volver a 0:00 y
     maneja sus propios idiomas y subtítulos. Si la TV no lo deja abrir, se usa el reproductor de la app. */
  function playVodTv(it, series, resume) {
    if (VODTV.busy) { return; }
    var h = histPos(it), at = resume && h && !h.done && h.pos > 30 ? h.pos : 0;
    VODTV.busy = true;
    toast('Abriendo en el reproductor de la TV...');
    w2System(vodUrl(it), vodTitle(it), function (ok, id) {
      VODTV.busy = false;
      if (ok) {
        if (h) { histSave(it, h.pos, h.dur); }   /* queda primero en «Continuar viendo» */
        toast((at ? 'Reproductor de la TV: ibas en ' + clock(at) + ' (adelanta con las flechas del control).' : 'Se abrió en el reproductor de la TV') + (id === 'com.webos.app.mediadiscovery' ? ' (Media Discovery)' : ''), at ? 8000 : 0);
        return;
      }
      toast('La TV no dejó abrir su reproductor: se abre en la app.', 5000);
      playVodApp(it, series, resume);
    });
  }
  var VODTV = { busy: false };
  function playVod(it, series, resume) {
    if (vodNative() && it && it.k !== 'live') { playVodTv(it, series, resume); return; }
    playVodApp(it, series, resume);
  }
  function playVodApp(it, series, resume) {
    w2FreeNet();
    var from = SCR === DETS ? 'det' : 'main';
    if (SCR === PLS && PL) { from = PL.from; }
    plState(it, { series: series, from: from });
    var h = histPos(it);
    PL.start = resume && h && !h.done && h.pos > 30 ? h.pos : 0;
    PL.urls = [vodUrl(it)];
    var inf = it.k === 'movie' ? INFO['v' + it.id] : null;
    subsPrepare(inf && inf.subs);
    showScreen(PLS);
    if (fixWanted(PL.urls[0]) && !FIX.no) {
      var pl0 = PL; spin(true, 'Preparando...');
      fixService(function (ok) {
        if (PL !== pl0 || SCR !== PLS) { return; }
        if (!ok) { plOpen(0, PL.start); return; }
        /* arranque sin esperar: el video se abre ya y los datos del archivo llegan en segundo plano (antes se esperaban
           hasta 40 s). Con «Continuar» se abre por el servicio desde el minuto guardado. */
        PL.fi = null; PL.ssOn = PL.start > 30 && ssWanted();
        plOpen(0, PL.start);   /* los datos del archivo se piden cuando ya hay imagen (started → fiLater): el servicio
                                  ya leyó la cabecera del mismo video y responde en seguida, sin otro pedido al proveedor */
      });
      return;
    }
    plOpen(0, PL.start);
  }
  function playLive(ch, list, idx) {
    if (SCR !== PLS) { w2FreeNet(); }
    var from = SCR === PLS && PL ? PL.from : 'main';
    if (!list) { list = [ch]; idx = 0; }
    plState(ch, { list: list, idx: idx || 0, from: from });
    var f = liveFormats(); PL.fmts = f;
    PL.urls = [liveUrl(ch, f[0]), liveUrl(ch, f[1])];
    subsPrepare(null);
    showScreen(PLS);
    plOpen(0, 0);
  }
  PLS.enter = function () { hudBuild(); hudShow(); };
  PLS.leave = function () { if (W2STOPPED) { W2STOPPED = false; setTimeout(imgReload, 50); } if (PL) { plSave(); clearInterval(PL.wd); clearTimeout(PL.hudT); clearTimeout(PL.seekT); } destruirReproductor(); SUBS.list = []; cls($('plMsg'), 'on', false); };
  function plExit() {
    var from = PL ? PL.from : 'main', it = PL && PL.it, PLsaved = PL;
    plSave();
    if (from === 'det' && DET.it) { showScreen(DETS); } else { showScreen(MAIN); }
    /* el canal que se estaba viendo queda marcado en la lista */
    if (it && it.k === 'live' && LIVE.ch && LIVE.list === (PLsaved && PLsaved.list)) { LIVE.ch.f = PLsaved.idx; LIVE.ch.first = -1; LIVE.ch.inner.innerHTML = ''; LIVE.ch.rows = {}; LIVE.ch.paint(); }
  }
  function plSave() {
    if (!PL || PL.live || !V || !PL.started) { return; }
    if (PL.w2back && vT() < 3) { return; }
    histSave(PL.it, vT(), vD() || V.duration || 0);
  }

  /* abrir la dirección n (en vivo: 0 = formato preferido, 1 = el otro) */
  function plOpen(n, at, alt) {
    var seq = ++PL.seq;
    /* webOS 2: cada intento es una dirección + con o sin type/mediaOption */
    if (!alt) { PL.sniffed = false; PL.w2tried = {}; PL.w2orig = PL.urls[n]; PL.w2code = 0; PL.w2log = []; PL.w2st = null; PL.w2sts = {}; PL.w2httpsDead = false; PL.w2chk = false; alt = { u: PL.urls[n], typed: false }; }
    PL.w2last = false; PL.openAt0 = now();
    PL.w2att = alt; PL.w2url = alt.u; PL.w2tried[alt.u + '|' + (alt.typed ? 1 : 0)] = true;
    PL.ui = n; PL.started = false; PL.seekTo = at || 0; PL.seekDone = !at; PL.openAt = now(); PL.c0 = -1; PL.gotMeta = false;
    PL.stalls = PL.stalls || 0; PL.tasked = false; PL.userPause = false; PL.metaRead = false; PL.html = { audio: [], subs: [] };
    cls($('plMsg'), 'on', false); spin(true, PL.live ? 'Abriendo el canal...' : 'Cargando...');
    var v = vidNew();
    setTimeout(function () {
      if (!PL || PL.seq !== seq || V !== v) { return; }
      if (!esWebOS2) {
        PL.fixOn = !!(W3SVC && FIX.ok && !PL.live && /\.mkv(\?|#|$)/i.test(String(PL.urls[n] || '')));
        PL.w2url = PL.urls[n];
        vidSource(v, PL.fixOn ? fixUrl(PL.urls[n]) : PL.urls[n]); vPlay(); return;
      }
      /* webOS 2: arranque directo, sin consultas previas: la dirección tal cual, sin type (salvo el intento con mediaOption) */
      PL.w2final = PL.w2url;
      /* «.mkv» que por dentro es MP4 (algunas listas): se abre como MP4, sin el servicio */
      PL.realMime = !PL.live && fmtGet(PL.w2url) === 'mp4' ? MIMES.mp4 : '';
      if (PL.realMime && !alt.typed && !PL.w2tried[alt.u + '|2']) { alt.mp4 = true; PL.w2tried[alt.u + '|2'] = true; }   /* 1.º como MP4 normal; luego con el reproductor de LG */
      PL.fixOn = !PL.realMime && !alt.typed && !alt.noFix && FIX.ok && fixWanted(PL.w2url);
      PL.toff = 0; PL.ssAt = 0; PL.ssRebase = false; PL.ssCap = false; PL.ssSent = -1; PL.ssFlowAt = 0; PL.ssStat = false; PL.ssPollAt = 0; PL.lastBE = 0;
      if (PL.fixOn && PL.ssOn && PL.seekTo > 1) {
        /* empieza en el minuto pedido: se pregunta al servicio el punto exacto y se abre desde ahí */
        var want = PL.seekTo;
        fixGet('/sspos?u=' + encodeURIComponent(PL.w2url) + '&t=' + Math.floor(want), 60000, function (sp) {
          if (!PL || PL.seq !== seq || V !== v) { return; }
          if (!sp || !sp.ok) { w2Next('sin punto de salto'); return; }   /* se reintenta desde el mismo punto (nunca desde 0:00) */
          PL.ssAt = sp.at || 0; PL.ssDur = sp.dur || PL.ssDur || 0; PL.seekDone = true; PL.ssRebase = !!sp.rebase; PL.ssCap = !!sp.cap;
          vidSource(v, fixUrl(PL.w2url) + '&t=' + Math.floor(want), 'none'); vPlay();
        });
        return;
      }
      vidSource(v, PL.fixOn ? fixUrl(PL.w2url) : PL.w2url, alt.mp4 ? 'mp4' : alt.typed ? 'opt' : 'none'); vPlay();
    }, 120);
    clearInterval(PL.wd);
    PL.wd = setInterval(function () { watch(seq); }, 1000);
    hudPaint();
  }
  /* ---------- webOS 2: redirecciones, https → http, .ts → .m3u8 y diagnóstico ---------- */
  function w2Resolve(url, cb) {
    var x = new XMLHttpRequest(), done = false;
    function end(u) { if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e) {} cb(u && /^https?:\/\//i.test(u) ? u : url); }
    var tm = setTimeout(function () { if (PL) { PL.w2st = -1; PL.w2sts[/^https/i.test(url) ? 'https' : 'http'] = -1; } end(url); }, 3500);   /* -1: el servidor no respondió */
    try {
      x.open('GET', url, true);
      x.setRequestHeader('Range', 'bytes=0-1');
      x.onreadystatechange = function () {   /* basta con las cabeceras */
        if (done) { return; }   /* al cortar la petición llega un estado 0 que no cuenta */
        if (x.readyState >= 2) { if (PL) { PL.w2st = x.status || 0; PL.w2sts[/^https/i.test(url) ? 'https' : 'http'] = PL.w2st; PL.w2redir = !!(x.responseURL && x.responseURL !== url); } end(x.responseURL || url); }
      };
      x.send(null);
    } catch (e) { end(url); }
  }
  /* formato real de un archivo según sus primeros bytes (se recuerda en la TV) */
  var FMTS = null;
  function fmtKey(u) { return String(u || '').split('?')[0].replace(/^https?:\/\/[^\/]+/i, ''); }
  function fmtGet(u) { if (!FMTS) { FMTS = store.get('v4_fmt', {}) || {}; } var f = FMTS[fmtKey(u)]; return f == null ? null : f; }
  function fmtSet(u, f) {
    fmtGet(u); FMTS[fmtKey(u)] = f;
    var k = Object.keys(FMTS); if (k.length > 300) { delete FMTS[k[0]]; }
    store.set('v4_fmt', FMTS);
  }
  /* 1) si el servicio de la TV está activo, él lee el archivo (sin límites de seguridad del navegador);
     2) si no, se pide el inicio SIN cabecera Range (una petición simple que la TV no bloquea) y se corta a los 16 bytes */
  function fmtSniff(url, cb) {
    var done = false, x = null, tm = setTimeout(function () { end(''); }, 9000);
    function end(f) { if (done) { return; } done = true; clearTimeout(tm); if (x) { try { x.abort(); } catch (e) {} } cb(f); }
    function bytes(t) {
      var b = [], i; t = String(t || '');
      for (i = 0; i < t.length && i < 16; i++) { b.push(t.charCodeAt(i) & 0xFF); }
      if (b.length < 8) { return null; }
      if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) { return 'mp4'; }   /* «ftyp» */
      if (b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) { return 'mkv'; }
      return b[0] === 0x47 ? 'ts' : '';
    }
    function direct() {
      if (done) { return; }
      try {
        x = new XMLHttpRequest();
        x.open('GET', url, true);
        try { x.overrideMimeType('text/plain; charset=x-user-defined'); } catch (e0) {}
        x.onreadystatechange = function () {
          if (done || x.readyState < 3) { return; }
          if (x.status >= 400) { end(''); return; }
          var f = null; try { f = bytes(x.responseText); } catch (e1) {}
          if (f != null) { end(f); } else if (x.readyState === 4) { end(''); }
        };
        x.send(null);
      } catch (e) { end(''); }
    }
    if (FIX.ok && FIX.port) {
      fixGet('/mkvinfo?u=' + encodeURIComponent(url), 6000, function (fi) {
        if (done) { return; }
        if (fi && fi.ok && fi.mime === 'video/mp4') { end('mp4'); return; }
        if (fi && fi.ok && !/no es MKV/.test(fi.nota || '') && fi.size) { end('mkv'); return; }
        direct();
      });
      return;
    }
    direct();
  }
  /* la siguiente dirección a probar si el <video> falla */
  function w2Alt(skipSame) {
    var A = [], u = PL.w2final || PL.w2url || '', o = PL.w2orig || '', i, cur = PL.w2att || { u: u, typed: true };
    function add(x) { if (x) { A.push({ u: x, typed: false }); } }
    if (/^https:\/\//i.test(u)) { add(u.replace(/^https:/i, 'http:')); }   /* 2) http en vez de https */
    if (/^https:\/\//i.test(o)) { add(o.replace(/^https:/i, 'http:')); }
    if (PL.live) {   /* 3) canales: .ts → .m3u8, o .m3u8 en rutas /live/ sin extensión */
      var bases = [o, u];
      for (i = 0; i < bases.length; i++) {
        var b = bases[i].replace(/^https:/i, 'http:');
        if (/\.ts(\?|$)/i.test(b)) { add(b.replace(/\.ts(\?|$)/i, '.m3u8$1')); }
        else if (/\/live\//i.test(b) && !/\.[a-z0-9]{2,4}(\?|$)/i.test(b)) { add(b.replace(/(\?|$)/, '.m3u8$1')); }
      }
    }
    if (!PL.live) {   /* 4) películas y series .mkv: el panel Xtream a veces sirve el mismo título en .mp4 */
      var mb = [o, u];
      for (i = 0; i < mb.length; i++) { var b2 = mb[i].replace(/^https:/i, 'http:'); if (/\.mkv(\?|$)/i.test(b2)) { add(b2.replace(/\.mkv(\?|$)/i, '.mp4$1')); } }
    }
    /* 5) por último, la dirección original con el reproductor de LG forzado (type con mediaOption) */
    A.push({ u: PL.w2httpsDead ? o.replace(/^https:/i, 'http:') : o, typed: true });
    for (i = 0; i < A.length; i++) {
      if (PL.w2httpsDead && /^https:/i.test(A[i].u)) { continue; }   /* https ya se colgó una vez: no se insiste */
      if (!PL.w2tried[A[i].u + '|' + (A[i].typed ? 1 : 0)]) { return A[i]; }
    }
    return null;
  }
  /* anota cómo terminó el intento actual y pasa al siguiente; devuelve false si no quedan */
  function w2Next(why, skipSame) {
    var a = PL.w2att || {}, nx;
    /* el primer fallo de un «.mkv»: se miran sus primeros bytes; si en realidad es MP4 se abre como MP4 */
    if (!PL.started && !PL.live && !PL.sniffed && /\.mkv(\?|$)/i.test(PL.w2orig || '') && fmtGet(PL.w2orig) == null) {
      PL.sniffed = true; PL.w2log.push((PL.fixOn ? 'servicio' : 'directo') + ' ✗ ' + why);
      var sq = PL.seq, o = PL.w2orig;
      spin(true, 'Probando otra forma de abrir el video...');
      fmtSniff(o, function (f) {
        if (!PL || PL.seq !== sq) { return; }
        if (f) { fmtSet(o, f); }
        if (f === 'mp4') { PL.w2log.push('el archivo .mkv es MP4 por dentro'); PL.fixOn = false; plOpen(PL.ui, PL.seekTo, { u: o, typed: false, noFix: true }); return; }
        if (!w2Next(why, skipSame)) { PL.w2last = true; }
      });
      return true;
    }
    /* salto por el servicio que no llegó: se reintenta desde el mismo punto. Nunca se pasa al video directo,
       que en estos archivos empieza en 0:00 */
    if (PL.fixOn && !PL.started && PL.ssOn && PL.seekTo > 1) {
      PL.w2log.push('salto por el servicio ✗ ' + why);
      if ((PL.ssTry || 0) < 2) { PL.ssTry = (PL.ssTry || 0) + 1; plOpen(PL.ui, PL.seekTo); spin(true, '', true); return true; }
      var at = PL.seekTo; PL.ssTry = 0; clearInterval(PL.wd); destruirReproductor(); spin(false);
      msg('No se pudo adelantar', 'El proveedor no envió el video desde ' + clock(at) + '. Tu punto quedó guardado en «Continuar viendo». Puede ser que el proveedor esté lento en este momento.',
        [{ t: 'Reintentar', ok: function () { PL.stalls = 0; plOpen(PL.ui, at); } }, { t: 'Volver', ok: plExit }]);
      return true;
    }
    if (PL.fixOn && !PL.started) {
      PL.fixOn = false; PL.w2log.push('servicio ✗ ' + why);
      spin(true, 'Probando otra forma de abrir el video...');
      plOpen(PL.ui, PL.seekTo, { u: a.u || PL.w2url, typed: false, noFix: true });
      return true;
    }
    var fu = PL.w2final || a.u || '', ex = /\.([a-z0-9]{2,4})(\?|$)/i.exec(fu.split('?')[0] + '?');
    PL.w2log.push((/^https/i.test(fu) ? 'https' : 'http') + ' ' + (ex ? '.' + ex[1].toLowerCase() : '') + (a.typed ? ' +type' : '') + ' ✗ ' + why + (PL.w2st != null && PL.w2st > 0 ? ' (HTTP ' + PL.w2st + ')' : ''));
    nx = w2Alt(skipSame);
    if (!nx) { PL.w2last = true; return false; }   /* era el último intento: se deja seguir hasta el límite normal */
    spin(true, 'Probando otra forma de abrir el video... (' + (PL.w2log.length + 1) + ')');
    plOpen(PL.ui, PL.seekTo, nx);
    return true;
  }
  /* diagnóstico para el cartel: protocolo, formato, estados del <video>, respuesta HTTP e intentos */
  function w2Info() {
    var u = PL.w2final || PL.w2url || '', m = /\.([a-z0-9]{2,4})(\?|#|$)/i.exec(u.split('?')[0] + '?'), rs = V ? V.readyState : '-', ns = V ? V.networkState : '-';
    function hd(st) { return st == null ? 'sin consultar' : st === -1 ? 'sin respuesta' : st === 0 ? 'error de red (posible SSL o bloqueo)' : String(st) + (st === 403 ? ' (el servidor bloquea la TV)' : st === 404 ? ' (no existe)' : ''); }
    var S = PL.w2sts || {}, hs = S.http != null && S.https != null ? 'http → ' + hd(S.http) + ', https → ' + hd(S.https) : S.http != null ? hd(S.http) : hd(S.https != null ? S.https : PL.w2st);
    return 'Diagnóstico: ' + (/^https/i.test(u) ? 'https' : 'http') + ', formato ' + (m ? '.' + m[1].toLowerCase() : 'sin extensión') +
      ', readyState ' + rs + ', networkState ' + ns + ', HTTP ' + hs + (PL.w2redir ? ' (con redirección)' : '') +
      (PL.w2code ? ', código del video ' + PL.w2code : '') + (PL.w2log && PL.w2log.length ? '. Intentos: ' + PL.w2log.join(' · ') : '') + '.';
  }
  function w2Diag(code) {
    if (!code && PL && PL.w2st === 0) { code = 2; }   /* la TV ni siquiera pudo conectarse */
    if (!code && PL && PL.w2st >= 400) { return 'el proveedor respondió con el error HTTP ' + PL.w2st; }
    return code === 2 ? 'Error 2: problema de red o del certificado SSL (https) del proveedor' :
      code === 3 ? 'Error 3: códec no compatible con esta TV (por ejemplo HEVC/H.265 o audio AC3)' :
      code === 4 ? 'Error 4: formato no reconocido por esta TV' :
      code === 1 ? 'Error 1: la carga se interrumpió' : 'la TV no dio un código de error';
  }
  /* webOS 2 por el servicio: ¿siguen llegando datos del proveedor? (cada 5 s; PL.ssFlowAt = última vez que llegaron) */
  function flowPoll(seq, t) {
    if (t - PL.ssPollAt < 5000) { return; }
    PL.ssPollAt = t;
    fixGet('/ssstat?u=' + encodeURIComponent(PL.w2url), 4000, function (r) {
      if (!PL || PL.seq !== seq || !r || !r.ok) { return; }
      if (r.sent > PL.ssSent) { if (PL.ssSent >= 0) { PL.ssFlowAt = now(); } PL.ssSent = r.sent; }
      PL.ssStat = true; if (!PL.ssFlowAt) { PL.ssFlowAt = now(); }
    });
  }
  function bufEnd() { try { var b = V && V.buffered; return b && b.length ? b.end(b.length - 1) : 0; } catch (e) { return 0; } }
  /* segundos ya cargados por delante del punto actual */
  function bufAhead() {
    if (!V) { return 0; }
    try { var b = V.buffered, c = V.currentTime || 0; for (var i = 0; b && i < b.length; i++) { if (b.start(i) <= c + 0.5 && b.end(i) > c) { return b.end(i) - c; } } } catch (e) {}
    return 0;
  }
  /* minuto y duración de la película. Fuera del salto por el servicio (webOS 2) es lo mismo que el <video> */
  function vT() {
    if (esWebOS2 && PL && PL.ssOn && !PL.started && PL.seekTo > 0) { return PL.seekTo; }   /* salto por el servicio cargando: el punto pedido */
    return (V ? V.currentTime || 0 : 0) + (PL && PL.toff || 0);
  }
  function vD() { if (PL && PL.ssOn && PL.fi && PL.fi.dur) { return PL.fi.dur; } if (PL && PL.ssAt > 0 && PL.ssDur) { return PL.ssDur; } return V && V.duration && isFinite(V.duration) ? V.duration : 0; }
  function vPlay() { if (!V) { return; } try { var p = V.play(); if (p && p['catch']) { p['catch'](function () {}); } } catch (e) {} }
  function spin(on, txt, pct) {
    cls($('plSpin'), 'hide', !on); if (txt != null) { $('plSpinTx').innerHTML = esc(txt); }
    if (on && pct) { if (!SPT) { SPP = 0; SPS = now(); spinPct(); SPT = setInterval(spinPct, 200); } return; }
    if (SPT) { clearInterval(SPT); SPT = 0; } $('plSpP').innerHTML = '';
  }
  /* porcentaje dentro del círculo al adelantar (solo se muestra, no cambia cómo carga): hasta 40 % mientras
     responde, luego según los segundos ya cargados desde el punto elegido; nunca baja */
  var SPT = 0, SPP = 0, SPS = 0;
  function spinPct() {
    var p = Math.min(40, (now() - SPS) / 100), b = 0, i, r, ct;
    try {
      if (V && V.readyState >= 1) {
        r = V.buffered; ct = V.currentTime;
        for (i = 0; i < r.length; i++) { if (r.start(i) <= ct + 0.5 && r.end(i) >= ct) { b = r.end(i) - ct; } }
        p = Math.max(p, 40 + Math.min(59, b * 15));
      }
      if (V && V.readyState >= 3) { p = 99; }
    } catch (e) {}
    SPP = Math.max(SPP, Math.floor(p)); $('plSpP').innerHTML = SPP + '%';
  }

  function onVid(n) {
    if (!PL) { return; }
    if (n === 'loadedmetadata' && !PL.metaRead) { PL.metaRead = true; htmlTracks(); watchTracks(); }
    if (n === 'playing' && PL.metaRead) { htmlTracks(); }   /* la TV puede tardar en anunciar subtítulos internos */
    if (n === 'canplaythrough') { PL.w2ct = true; }
    if (n === 'seeked' || n === 'playing') { PL.isSeeking = false; }
    if (n === 'seeked' && esWebOS2 && PL.w2pre != null) { w2SeekCheck(); }
    if (n === 'seeked' && PL.w2resume) { PL.w2resume = false; clearTimeout(PL.w2rt); if (!PL.userPause) { vPlay(); } }
    /* el atasco se da por terminado solo cuando la imagen avanza de verdad */
    if (n === 'playing' || (n === 'timeupdate' && PL.w2stall && V && V.currentTime > PL.w2stallC + 0.25)) { PL.w2stall = 0; }
    if ((n === 'waiting' || n === 'stalled') && esWebOS2 && PL.started && !PL.w2stall) { PL.w2stall = now(); PL.w2stallC = V ? V.currentTime || 0 : 0; }
    if (n === 'loadedmetadata' || n === 'canplay') {
      PL.gotMeta = true;
      if (!PL.seekDone && PL.seekTo > 0) {
        PL.seekDone = true;
        var dd = V.duration && isFinite(V.duration) ? V.duration : 0;
        PL.isSeeking = true;
        try { V.currentTime = dd ? Math.min(PL.seekTo, Math.max(0, dd - 5)) : PL.seekTo; } catch (e) { PL.seekDone = false; PL.isSeeking = false; }
      }
      hudPaint();
    } else if (n === 'playing') { if (PL.started) { spin(false); } hudPaint(); }
    else if (n === 'waiting') { if (PL.started && !PL.seeking) { spin(true, '', true); } }
    else if (n === 'pause' || n === 'play') { hudPaint(); }
    else if (n === 'timeupdate') {
      /* esWebOS2: la barra se repinta como máximo una vez por segundo para no robarle CPU al video */
      if (PL.hud && (!esWebOS2 || now() - (PL.barAt || 0) >= 1000)) { PL.barAt = now(); barPaint(); }
      subTick();
    }
    else if (n === 'ended') { plEnded(); }
    else if (n === 'error') {
      var code = V && V.error ? V.error.code : 0;
      if (!PL.started && esWebOS2) {
        PL.w2code = code || PL.w2code || 0;
        if (w2Next(code ? 'error ' + code : 'error sin código')) { return; }
        openFailed(w2Diag(PL.w2code)); return;
      }
      if (!PL.started) { openFailed('la TV no pudo abrir el video (código ' + code + ')'); }
      else { reopen('error ' + code); }
    }
  }
  /* webOS 2: si al adelantar la TV dejó el video en 0:00 (archivos pesados, 4K), se bloquean los saltos,
     se vuelve al punto donde estaba y se guarda ese punto para no perder el progreso */
  function w2SeekCheck() {
    if (!PL || !V || PL.w2pre == null) { return; }
    var pre = PL.w2pre, goal = PL.w2goal || 0, c = V.currentTime || 0;
    PL.w2pre = null;
    if (c < 3 && goal > 10 && Math.abs(goal - c) > 10 && ssFallback(pre, goal)) { return; }
    if (c < 3 && goal > 10 && Math.abs(goal - c) > 10) {
      PL.w2noSeek = true; PL.seeking = false; PL.isSeeking = false;
      w2NoSeekMsg();
      if (pre > 3) { histSave(PL.it, pre, V.duration || 0); PL.w2back = true; try { V.currentTime = pre; } catch (e) {} }
    }
  }
  /* cada segundo: ¿la imagen avanza? */
  function watch(seq) {
    if (!PL || PL.seq !== seq || !V) { return; }
    var t = now(), c = V.currentTime || 0;
    if (!PL.started) {
      var el2 = t - PL.openAt;
      /* salto por el servicio con proveedor lento: mientras sigan llegando datos se espera (hasta 4 min) en vez de
         cortar y volver a pedir, que haría perder lo ya descargado */
      var ssW = esWebOS2 && PL.fixOn && PL.ssAt > 0, flowing = ssW && PL.ssStat && t - PL.ssFlowAt < 20000 && el2 < 240000;
      if (ssW && el2 > 10000) { flowPoll(seq, t); }
      if (V.paused && !PL.userPause && !PL.w2wait && V.readyState >= 2 && el2 > 1500) { vPlay(); }
      if (!V.paused && V.readyState >= 2) {
        if (PL.c0 < 0) { PL.c0 = c; }
        else if (c > PL.c0 + 0.4) { started(); return; }
      }
      /* webOS 2: 20 s sin imagen con otra forma pendiente (https → http, .m3u8): se prueba esa */
      if (esWebOS2 && V.networkState === 3 && !PL.w2last && el2 > 800) { if (w2Next('sin fuente (networkState 3)')) { return; } }
      if (esWebOS2 && V.readyState === 0 && !PL.w2last) {
        var fu = PL.w2final || PL.w2url || '';
        /* certificado que la TV no acepta: el <video> se cuelga sin error. 4 s desde que se abrió */
        if (/^https:\/\//i.test(fu) && t - PL.openAt0 > 4000) { PL.w2httpsDead = true; if (w2Next('https sin respuesta en 4 s', true)) { return; } }
        else if (el2 > (PL.fixOn ? 60000 : 10000) && !flowing) { if (w2Next('sin respuesta en ' + (PL.fixOn ? 60 : 10) + ' s')) { return; } }   /* proveedor lento: 10 s antes de cambiar (por el servicio, 60 s: las 4K tardan en responder) */
      }
      if (el2 > 8000) { spin(true, '');   /* en la TV solo el círculo; la demora queda en la consola del desarrollador */
        if (!PL.slowLog || t - PL.slowLog > 5000) { PL.slowLog = t; try { console.log('[YarcoTV] ' + (PL.live ? 'el canal' : 'el proveedor') + ' tarda: ' + Math.round(el2 / 1000) + ' s' + (ssW && PL.ssSent > 0 ? ', ' + (PL.ssSent / 1048576).toFixed(1) + ' MB recibidos' : '')); } catch (eL) {} } }
      var lim = PL.live ? 20000 : 75000;
      if (ssW && el2 > lim && !flowing) { if (w2Next('sin imagen en ' + Math.round(el2 / 1000) + ' s')) { return; } }
      if (ssW) { return; }
      if (el2 > lim) { openFailed((esWebOS2 && PL.w2code ? w2Diag(PL.w2code) + '; ' : '') + (PL.gotMeta ? 'la TV recibió el video pero la imagen no empezó' : 'el proveedor no envió el video en ' + Math.round(el2 / 1000) + ' s')); }
      return;
    }
    /* 'ended' que se ignoró por dudoso: si el video de verdad terminó y no avanza, se sigue */
    if (PL.endSusp && V.ended && !PL.isSeeking && t - PL.endSusp > 6000) { PL.endSusp = 0; plEnded(true); return; }
    /* esWebOS2: en 'waiting'/'stalled' más de 3 s con datos ya cargados por delante, se reanuda sin recargar */
    if (esWebOS2 && PL.w2stall && t - PL.w2stall > 3000 && !PL.userPause && !PL.w2resume) {
      if (bufAhead() > 0.5) { PL.w2stall = t; PL.w2kicks = (PL.w2kicks || 0) + 1; vPlay(); }
    }
    if (PL.seeking && esWebOS2 && PL.w2pre != null && !V.seeking && t - PL.seekAt > 1500) { w2SeekCheck(); }
    if (PL.w2guard) {
      var gd = PL.w2guard;
      if (t > gd.until) { PL.w2guard = null; }
      else if (c < 3 && gd.goal > 10 && !V.seeking && ssFallback(gd.pre, gd.goal)) { return; }
    }
    if (PL.seeking) {
      if (Math.abs(c - PL.seekGoal) < 30 && c !== PL.seekC0 && !V.paused) { PL.seeking = false; spin(false); }
      else if (t - PL.seekAt > 300) { spin(true, '', true); }   /* el círculo con % aparece casi enseguida (antes a los 2 s, con texto) */
      if (t - PL.seekAt > 25000) { PL.seeking = false; reopen('salto trabado'); }
      return;
    }
    if (!V.paused && !PL.userPause) {
      if (c !== PL.lastC) { PL.lastC = c; PL.lastAt = t; if (PL.stalls && t - PL.okAt > 120000) { PL.stalls = 0; } }
      /* webOS 2 por el servicio, trabado: mientras sigan llegando datos se espera (en 4K cada bloque pesa varios MB y con
         un proveedor lento tarda en completarse); se reabre solo si pasan 30 s sin recibir nada */
      else if (esWebOS2 && PL.fixOn && !PL.live && (flowPoll(seq, t), PL.ssStat)) { if (t - PL.ssFlowAt > 30000 && t - PL.lastAt > 25000) { reopen('sin datos del proveedor'); return; } }
      else if (t - PL.lastAt > (PL.live ? 15000 : 25000)) { reopen('sin avance'); return; }
      /* webOS 2: video por el servicio trabado 8 s sin nada cargado: si el servicio ya no responde, se sigue directo */
      else if (PL.fixOn && t - PL.lastAt > 8000 && bufAhead() < 0.5 && !PL.fixPing) { fixCheck(seq); }
    }
    if (!PL.live && t - (PL.savedAt || 0) > 15000) { PL.savedAt = t; plSave(); }
  }
  function started() {
    subGuard();
    if (PL.ssAt > 0) { PL.toff = PL.ssRebase || (V.currentTime || 0) < PL.ssAt / 2 ? PL.ssAt : 0; }
    if (esWebOS2 && PL.fixOn && !PL.fi && !PL.live) { fiLater(PL); }
    PL.started = true; PL.ssTry = 0; PL.lastC = V.currentTime; PL.lastAt = now(); PL.okAt = now();
    spin(false); hudPaint(); hudLater();
    if (PL.subX && PL.subX.how === 'ext') { subUse(PL.subX.k); }
    if (PL.subX && PL.subX.how === 'emb') { subEmb(PL.subX, true); }
    /* segunda y tercera revisión: la TV puede anunciar tarde sus pistas de subtítulos */
    (function (sq) {
      setTimeout(function () { if (PL && PL.seq === sq) { htmlTracks(); } }, 3000);
      setTimeout(function () { if (PL && PL.seq === sq) { htmlTracks(); } }, 8000);
    }(PL.seq));
    if (PL.live && PL.fmts) { store.set('v4_liveauto_' + SRC, PL.fmts[PL.ui]); }
    /* recién ahora se pregunta a la TV por idiomas y subtítulos */
    var seq = PL.seq;
    setTimeout(function () { if (PL && PL.seq === seq && PL.started) { tracksAsk(); } }, 2500);
  }
  /* webOS 2: «Abrir en Reproductor de la TV». Se guarda el punto, se pausa y se libera el <video> de la app
     y se abre el reproductor del sistema de LG (permite adelantar en 4K y cambiar o apagar sus subtítulos). */
  function w2OpenSystem() {
    if (!PL || PL.live) { return; }
    var url = PL.w2final || PL.w2url || PL.urls[PL.ui], title = String(PL.it && PL.it.name || 'YarcoTV'), at = vT();
    plSave();
    destruirReproductor();
    spin(true, 'Abriendo el reproductor de la TV...');
    var go = function (ok) {
      if (!PL) { return; }
      if (ok) { spin(false); plExit(); return; }
      toast('No se pudo abrir el reproductor de la TV.', 5000);
      plOpen(PL.ui, at);
    };
    try {
      if (WEBOS && WEBOS.service && WEBOS.service.request && typeof PalmServiceBridge !== 'undefined') {
        WEBOS.service.request('luna://com.webos.applicationManager', { method: 'launch',
          parameters: { id: 'com.webos.app.photovideo', params: { target: url, title: title } },
          onSuccess: function () { go(true); }, onFailure: function () { go(false); } });
        return;
      }
    } catch (e) {}
    luna('luna://com.webos.applicationManager/launch', { id: 'com.webos.app.photovideo', params: { target: url, title: title } }, function (r) { go(!!(r && r.returnValue)); });
  }
  /* webOS 2: el reproductor de videos de la TV (abre MKV con los códecs del sistema) */
  function w2System(url, title, cb) {
    var apps = ['com.webos.app.photovideo', 'com.webos.app.mediadiscovery'], i = 0;
    (function next() {
      if (i >= apps.length) { cb(false); return; }
      var id = apps[i++], p = { id: id, params: { target: url, title: title, payload: [{ fullPath: url, mediaType: 'VIDEO', fileName: title }] } };
      try {
        if (WEBOS && WEBOS.service && WEBOS.service.request && typeof PalmServiceBridge !== 'undefined') {
          WEBOS.service.request('luna://com.webos.applicationManager', { method: 'launch', parameters: p,
            onSuccess: function () { cb(true, id); }, onFailure: function () { next(); } });
          return;
        }
      } catch (e) {}
      luna('luna://com.webos.applicationManager/launch', p, function (r) { if (r && r.returnValue) { cb(true, id); } else { next(); } });
    }());
  }
  /* qué se sabe del MKV (leído de su cabecera): ¿H.265? ¿audio que la TV no decodifica? */
  function w2CodecNote() {
    var mk = PL && PL.it ? store.get('v4_sp_' + SRC + '_' + hKey(PL.it) + '_mk', null) : null, v = mk && mk.v || '', a = mk && mk.a || '', bits = [];
    if (/HEVC|MPEGH/i.test(v)) { bits.push('el video está en H.265/HEVC'); }
    else if (/AV1|VP9/i.test(v)) { bits.push('el video está en ' + v.replace(/^V_/, '')); }
    if (/DTS|TRUEHD|E?AC3/i.test(a)) { bits.push('el audio es ' + a.replace(/A_/g, '').replace(/,/g, '/')); }
    if (bits.length) { return ' Este archivo: ' + bits.join(' y ') + ' (' + (v || '?').replace(/^V_/, '') + '); el navegador de las TVs LG 2015 no reproduce eso, el reproductor de la TV quizá sí.'; }
    return mk && v ? ' Video del archivo: ' + v.replace(/^V_/, '') + '.' : ' Si la película está en H.265/HEVC, el navegador de las TVs LG 2015 no la reproduce.';
  }
  function openFailed(why) {
    if (!PL) { return; }
    clearInterval(PL.wd);
    if (esWebOS2 && !PL.w2chk && PL.w2orig) {   /* solo ahora se consulta al servidor, para el diagnóstico */
      PL.w2chk = true; var sq = PL.seq; spin(true, 'Revisando el enlace...');
      w2Resolve(PL.w2httpsDead ? PL.w2orig.replace(/^https:/i, 'http:') : PL.w2orig, function () {
        if (!PL || PL.seq !== sq) { return; }
        /* MKV: se lee su cabecera para decir qué códec trae (H.265, AC3, DTS...) */
        if (!PL.live && /\.mkv(\?|$)/i.test(PL.w2orig) && !store.get('v4_sp_' + SRC + '_' + hKey(PL.it) + '_mk', null)) {
          var k = 'v4_sp_' + SRC + '_' + hKey(PL.it); delete SPROBE[k]; store.del(k);
          subsProbe(PL.it, function () { if (PL && PL.seq === sq) { openFailed(PL.w2st >= 400 ? 'el proveedor respondió con el error HTTP ' + PL.w2st : why); } });
          return;
        }
        openFailed(PL.w2st >= 400 ? 'el proveedor respondió con el error HTTP ' + PL.w2st : why);
      });
      return;
    }
    if (PL.live && PL.ui === 0 && PL.urls[1]) { var keep = PL.w2log; plOpen(1, 0); if (esWebOS2 && keep) { PL.w2log = keep.concat(['(otro formato)']); } spin(true, 'Probando el canal en otro formato...'); return; }
    var diag = esWebOS2 && PL.w2log ? ' ' + w2Info() : '';   /* se lee antes de soltar el <video> */
    var sysUrl = esWebOS2 && !PL.live && /\.mkv(\?|$)/i.test(PL.w2orig || '') ? (PL.w2final && /\.mkv/i.test(PL.w2final) ? PL.w2final : PL.w2orig).replace(/^https:/i, PL.w2httpsDead ? 'http:' : 'https:') : '';
    destruirReproductor(); spin(false);
    if (sysUrl) {   /* último recurso en webOS 2: el MKV se abre en el reproductor de la TV */
      var title = PL.it.k === 'ep' ? (PL.it.sname || '') + ' T' + PL.it.season + ':E' + PL.it.num : PL.it.name, open = function () {
        plSave();
        w2System(sysUrl, title, function (ok, id) {
          if (!PL) { return; }
          if (ok) { toast('Se abrió en el reproductor de la TV' + (id === 'com.webos.app.mediadiscovery' ? ' (Media Discovery)' : '') + '.'); }
          else { toast('La TV no dejó abrir su reproductor.'); }
        });
      };
      var show = function () {
        msg('Este MKV no abre en la app', 'El navegador de esta TV no pudo abrir este MKV, así que se abre en el reproductor de la TV.' + w2CodecNote() + diag,
          [{ t: 'Abrir en el reproductor de la TV', ok: function () { open(); show(); } }, { t: 'Reintentar aquí', ok: function () { PL.stalls = 0; plOpen(0, PL.resumeAt || PL.seekTo || 0); } }, { t: 'Volver', ok: plExit }]);
      };
      show(); open();
      return;
    }
    msg(PL.live ? 'Este canal no abrió' : 'No se pudo reproducir', 'Motivo: ' + why + '.' + (diag || ' Puede ser que el proveedor esté lento o caído en este momento.'),
      [{ t: 'Reintentar', ok: function () { PL.stalls = 0; plOpen(PL.live ? 0 : 0, PL.resumeAt || PL.seekTo || 0); } }, { t: 'Volver', ok: plExit }]);
  }
  function reopen(why) {
    if (PL) { PL.reLog = (PL.reLog || []).concat([why + ' en ' + clock(vT())]).slice(-5); }
    if (!PL) { return; }
    PL.stalls++;
    var at = PL.live ? 0 : (V ? vT() : 0) || PL.seekTo;
    if (PL.stalls > 3) { PL.resumeAt = at; openFailed('el video se cortó varias veces (' + why + ')'); return; }
    plSave(); plOpen(PL.live ? PL.ui : 0, at);
    spin(true, 'Reconectando...');
  }
  function plEnded(force) {
    if (!PL || PL.live) { return; }
    var dl = vD() ? vD() - vT() : 0;
    if (esWebOS2 && PL.ssOn && PL.ssCap && PL.fixOn && dl > 30 && V && V.ended) { PL.endSusp = 0; ssJump(vT()); return; }
    if (!force && (PL.isSeeking || PL.seeking || PL.acc || dl > 4)) { PL.endSusp = now(); return; }   /* fin falso (salto en curso o lejos del final) */
    PL.endSusp = 0;
    histSave(PL.it, vD() || V.duration || 0, vD() || V.duration || 0);
    var nx = PL.it.k === 'ep' ? nextEp(PL.it) : null;
    if (nx) { toast('Siguiente: T' + nx.season + ':E' + nx.num + ' · ' + nx.name); playVod(nx, PL.series, false); return; }
    plExit();
  }

  /* ---------- aviso dentro del reproductor ---------- */
  var MSG = null;
  function msg(title, text, btns) {
    var b = $('plMsg'); b.innerHTML = '<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><div></div>';
    var row = b.lastChild; MSG = { btns: [], f: 0 };
    for (var i = 0; i < btns.length; i++) {
      (function (o, i) { var e = pointable(el('div', 'btn', esc(o.t)), function () { MSG.f = i; msgPaint(); }, function () { var m = MSG; MSG = null; cls(b, 'on', false); o.ok(); }); row.appendChild(e); MSG.btns.push(e); }(btns[i], i));
    }
    MSG.ok = btns; cls(b, 'on', true); msgPaint(); hudShow(true);
  }
  function msgPaint() { for (var i = 0; i < MSG.btns.length; i++) { cls(MSG.btns[i], 'f', i === MSG.f); } }
  function msgKey(k) {
    if (k === KEY.L) { MSG.f = Math.max(0, MSG.f - 1); msgPaint(); }
    else if (k === KEY.R) { MSG.f = Math.min(MSG.btns.length - 1, MSG.f + 1); msgPaint(); }
    else if (k === KEY.OK) { MSG.btns[MSG.f]._po(); }
    else if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { MSG = null; cls($('plMsg'), 'on', false); plExit(); }
  }

  /* ---------- barra y botones ---------- */
  function hudBuild() {
    var it = PL.it, t = $('hudT'), s = $('hudS');
    if (PL.live) { t.innerHTML = '<span id="liveTag">EN VIVO</span>' + esc(it.name); s.innerHTML = PL.list && PL.list.length > 1 ? 'Canal ' + (PL.idx + 1) + ' de ' + PL.list.length + '   ·   ▲ ▼ cambiar de canal' : ''; }
    else if (it.k === 'ep') { t.innerHTML = esc(it.sname || (PL.series && PL.series.name) || ''); s.innerHTML = 'T' + it.season + ':E' + it.num + ' · ' + esc(it.name); }
    else { t.innerHTML = esc(it.name); s.innerHTML = ''; }
    cls($('bar'), 'hide', PL.live); cls($('hudT1'), 'hide', PL.live); cls($('hudT2'), 'hide', PL.live);
    var B = [], box = $('hudBtns'); box.innerHTML = '';
    if (!PL.live) { B.push({ id: 'pp', t: '❚❚ Pausa', ok: togglePause }); }
    B.push({ id: 'tr', t: '◉ Audio y subtítulos', ok: tracksMenu });
    if (it.k === 'ep') { B.push({ id: 'nx', t: '▶▶ Siguiente capítulo', ok: function () { var n = nextEp(PL.it); if (n) { playVod(n, PL.series, false); } else { toast('Es el último capítulo.'); } } }); B.push({ id: 'eps', t: '☰ Capítulos', ok: epsMenu }); }
    if (!PL.live) { B.push({ id: 'st', t: '↺ Desde el inicio', ok: function () { seekTo(0); } }); }
    if (esWebOS2 && !PL.live) { B.push({ id: 'sys', t: '▣ Abrir en Reproductor de la TV', ok: w2OpenSystem }); }
    if (PL.live) { B.push({ id: 'chs', t: '☰ Canales', ok: chMenu }); B.push({ id: 'fav', t: isFav(it) ? '✓ En Mis canales' : '＋ Mis canales', ok: function () { var on = favToggle(PL.it); toast(on ? 'Agregado a Mis canales' : 'Quitado de Mis canales'); hudBuild(); hudPaint(); } }); }
    PL.btns = [];
    for (var i = 0; i < B.length; i++) {
      (function (b, i) { var e = pointable(el('div', 'btn', esc(b.t)), function () { PL.zone = 'btns'; PL.bf = i; hudShow(); }, function () { b.ok(); }); e._id = b.id; box.appendChild(e); PL.btns.push(e); }(B[i], i));
    }
    PL.zone = PL.live ? 'btns' : 'bar'; PL.bf = Math.min(PL.bf, PL.btns.length - 1);
    var bar = $('bar'); bar._pf = function () { PL.zone = 'bar'; hudShow(); }; bar._po = function () { togglePause(); };
  }
  function hudPaint() {
    if (!PL) { return; }
    cls($('bar'), 'f', PL.zone === 'bar' && !PL.live);
    for (var i = 0; i < PL.btns.length; i++) {
      cls(PL.btns[i], 'f', PL.zone === 'btns' && i === PL.bf);
      if (PL.btns[i]._id === 'pp') { PL.btns[i].innerHTML = V && V.paused && PL.started ? '▶ Reproducir' : '❚❚ Pausa'; }
    }
    barPaint();
  }
  function curT() { return PL.acc ? Math.max(0, Math.min(vD() || 1e9, PL.accBase + PL.acc)) : vT(); }
  function barPaint() {
    if (!PL || PL.live || !V) { return; }
    var d = vD(), c = curT(), p = d ? Math.min(100, c * 100 / d) : 0;
    $('barF').style.width = p + '%'; $('barK').style.left = p + '%';
    var b = 0; try { if (V.buffered && V.buffered.length) { b = V.buffered.end(V.buffered.length - 1); } } catch (e) {}
    if (b) { b += PL.toff || 0; }
    $('barB').style.width = (d ? Math.min(100, b * 100 / d) : 0) + '%';
    $('hudT1').innerHTML = clock(c); $('hudT2').innerHTML = d ? '-' + clock(d - c) : '';
    var tip = $('barTip'); cls(tip, 'on', !!PL.acc); if (PL.acc) { tip.innerHTML = (PL.acc > 0 ? '+' : '−') + clock(Math.abs(PL.acc)); tip.style.left = p + '%'; }
  }
  function hudShow(stay) {
    if (!PL) { return; }
    PL.hud = true; cls($('hud'), 'off', false); hudPaint();
    clearTimeout(PL.hudT); if (!stay) { hudLater(); }
  }
  function hudLater() { clearTimeout(PL.hudT); PL.hudT = setTimeout(function () { if (PL && PL.started && V && !V.paused && !MSG && !POP && !PL.acc) { hudHide(); } else if (PL) { hudLater(); } }, 5000); }
  function hudHide() { if (!PL) { return; } PL.hud = false; cls($('hud'), 'off', true); }
  function togglePause() {
    if (!V || !PL.started) { return; }
    if (V.paused) { PL.userPause = false; vPlay(); hudLater(); } else { PL.userPause = true; try { V.pause(); } catch (e) {} hudShow(true); }
    hudPaint();
  }
  /* saltos: se acumulan los toques y se aplica uno solo al soltar */
  function seekStep(dir) {
    if (esWebOS2) { w2SeekStep(dir); return; }
    if (!V || !PL.started) { return; }
    var t = now();
    PL.accN = t - PL.lastKeyAt < 600 ? PL.accN + 1 : 0; PL.lastKeyAt = t;
    var step = PL.accN > 12 ? 60 : PL.accN > 5 ? 30 : 10;
    if (!PL.acc) { PL.accBase = vT(); }
    PL.acc += dir * step;
    var d = vD();
    if (d && PL.accBase + PL.acc > d - 5) { PL.acc = d - 5 - PL.accBase; }
    if (PL.accBase + PL.acc < 0) { PL.acc = -PL.accBase; }
    hudShow(true); barPaint();
    clearTimeout(PL.seekT); PL.seekT = setTimeout(function () { var goal = PL.accBase + PL.acc; PL.acc = 0; seekTo(goal); hudLater(); }, esWebOS2 ? 500 : 400);
  }
  /* webOS 2: saltos con la tecla mantenida. Con una 4K la TV entrega las repeticiones de la tecla con pausas largas:
     el salto se aplica al SOLTAR (keyup), el avance crece con el tiempo que se mantiene (no con la cantidad de repeticiones)
     y, si ya hay un salto en camino, se sigue desde ese punto (no desde el viejo) */
  function w2SeekStep(dir) {
    if (!V || !PL || PL.live) { return; }
    var t = now(), loading = !PL.started && PL.ssOn && PL.fixOn && PL.seekTo > 0;
    if (!PL.started && !loading) { return; }
    if (t - PL.lastKeyAt > 700) { PL.keyDown = false; }   /* se perdió el keyup */
    var held = !!PL.keyDown && PL.accDir === dir;
    PL.lastKeyAt = t; PL.keyDown = true;
    if (!PL.acc) {
      PL.accBase = loading ? PL.seekTo : (PL.pendGoal != null && t - PL.pendAt < 15000 && (PL.seeking || PL.isSeeking) ? PL.pendGoal : vT());
      PL.holdAt = t; PL.stepAt = 0; PL.accN = 0;
    }
    if (!held) { PL.holdAt = t; }
    PL.accDir = dir;
    if (!held || t - PL.stepAt >= 200) {   /* mantenida: un paso cada 0,2 s como máximo */
      var hd = t - PL.holdAt, step;
      if (held) { step = hd < 2000 ? 10 : hd < 5000 ? 30 : 60; }
      else { PL.accN = t - (PL.tapAt || 0) < 600 ? PL.accN + 1 : 0; step = PL.accN > 12 ? 60 : PL.accN > 5 ? 30 : 10; PL.tapAt = t; }
      PL.stepAt = t; PL.acc += dir * step;
      var d = vD();
      if (d && PL.accBase + PL.acc > d - 5) { PL.acc = d - 5 - PL.accBase; }
      if (PL.accBase + PL.acc < 0) { PL.acc = -PL.accBase; }
    }
    hudShow(true); barPaint();
    clearTimeout(PL.seekT); PL.seekT = setTimeout(w2SeekCommit, 1500);   /* por si la TV no avisa que se soltó */
  }
  function w2SeekUp() {
    if (!PL || !PL.acc) { if (PL) { PL.keyDown = false; } return; }
    PL.keyDown = false;
    clearTimeout(PL.seekT); PL.seekT = setTimeout(w2SeekCommit, 350);   /* deja sumar otro toque rápido */
  }
  function w2SeekCommit() {
    if (!PL || !PL.acc) { return; }
    var goal = PL.accBase + PL.acc; PL.acc = 0; PL.keyDown = false;
    PL.pendGoal = goal; PL.pendAt = now();
    if (!PL.started) { if (PL.ssOn && PL.fixOn) { ssJump(goal); } else { barPaint(); } return; }
    seekTo(goal); hudLater();
  }
  PLS.keyUp = function (k) {
    if (!esWebOS2 || !PL || MSG) { return; }
    if (k === KEY.L || k === KEY.R || k === KEY.FF || k === KEY.RW) { w2SeekUp(); }
  };
  /* webOS 2: tramo en el que la TV dice que se puede saltar (video.seekable); null si no hay ninguno usable */
  function w2Seekable() {
    var sk = V && V.seekable, a = 0, b = 0;
    try { if (sk && sk.length > 0) { a = sk.start(0); b = sk.end(sk.length - 1); } } catch (e) { return null; }
    if (!sk || !sk.length || !b || !isFinite(b) || b <= a + 5) { return null; }
    return { a: a, b: b };
  }
  function w2NoSeekMsg() {
    var big = V && (V.videoWidth > 1920 || V.videoHeight > 1088);
    toast(big ? 'Este video 4K no permite adelantar en webOS 2.0' : 'Este video no permite adelantar en webOS 2.0', 4000);
  }
  function seekTo(s, tries) {
    if (!V || !PL.started) { return; }
    if (esWebOS2 && PL.fixOn && (PL.ssOn || (!PL.fi && FIX.ok))) { PL.ssOn = true; ssJump(s); return; }   /* sin datos del archivo todavía: por el servicio, nunca a ciegas */
    if (esWebOS2) {
      /* webOS 2: solo dentro del tramo que la TV dice que se puede saltar; si no hay tramo (0 / Infinity)
         o el video ya volvió a 0:00 al adelantar, no se salta: así no se pierde el punto de la película */
      var R = PL.w2noSeek ? null : w2Seekable();
      if (!R) { if (V.readyState < 2 && (tries || 0) < 12) { var v1 = V; setTimeout(function () { if (V === v1) { seekTo(s, (tries || 0) + 1); } }, 250); return; } PL.acc = 0; barPaint(); w2NoSeekMsg(); return; }
      s = Math.max(R.a, Math.min(s, R.b - 5));
    }
    var d = V.duration && isFinite(V.duration) ? V.duration : 0;
    if (d) { s = Math.min(s, Math.max(0, d - 5)); }   /* nunca al final exacto: evita un 'ended' falso */
    s = Math.max(0, s);
    PL.seeking = true; PL.isSeeking = true; PL.seekAt = now(); PL.seekGoal = s; PL.seekC0 = V.currentTime; PL.endSusp = 0;
    spin(true, '', true);   /* al adelantar: solo el círculo con el porcentaje, desde el primer momento */
    if (esWebOS2) {
      /* webOS 2: solo con datos listos; pausa, salto y se reanuda en 'seeked' */
      if (V.readyState < 2 && (tries || 0) < 12) { var v0 = V; setTimeout(function () { if (V === v0) { seekTo(s, (tries || 0) + 1); } }, 250); barPaint(); return; }
      try { V.pause(); } catch (e0) {}
      PL.w2resume = true; PL.w2pre = V.currentTime || 0; PL.w2goal = s;
      if (PL.fixOn && PL.fi && PL.fi.ss) { PL.w2guard = { pre: PL.w2pre, goal: s, until: now() + 12000 }; }   /* la TV puede volver a 0:00 unos segundos después */
      try { V.currentTime = s; } catch (e1) {}
      clearTimeout(PL.w2rt); PL.w2rt = setTimeout(function () { if (PL && PL.w2resume) { PL.w2resume = false; PL.isSeeking = false; if (!PL.userPause) { vPlay(); } } }, 6000);
      barPaint(); return;
    }
    try { V.currentTime = s; } catch (e) {}
    if (V.paused && !PL.userPause) { vPlay(); }
    barPaint();
  }
  /* la TV volvió a 0:00 al adelantar: este video se adelanta por el servicio desde ahora (y se recuerda) */
  function ssFallback(pre, goal) {
    if (!PL || !PL.fixOn) { return false; }   /* el servicio decide si hay índice (antes se exigía saberlo de antemano) */
    PL.w2guard = null; store.set(ssKey(PL.it), 1); PL.ssOn = true; PL.seeking = false; PL.isSeeking = false;
    if (pre > 3) { histSave(PL.it, pre, vD() || (V && V.duration) || 0); }
    ssJump(goal);
    return true;
  }
  function fiLater(pl0) {
    if (pl0.fiAsk) { return; } pl0.fiAsk = true;
    fixGet('/mkvinfo?u=' + encodeURIComponent(pl0.urls[0]), 90000, function (fi) {
      if (PL !== pl0) { return; }
      if (!fi || !fi.ok) { pl0.fiAsk = false; return; }   /* se vuelve a pedir en el próximo arranque o salto */
      PL.fi = fi; svcVerCheck(fi.ver);
      if (!PL.ssAt) { PL.ssOn = ssWanted(); }   /* en un video armado por el servicio se sigue saltando por el servicio */
    });
  }
  /* el servicio solo se actualiza instalando el .ipk (la actualización desde la app cambia la app, no el servicio) */
  var SVC_NEED = 14, SVC_WARNED = false;
  /* versión del servicio apenas responde (antes de abrir el video): todas las versiones escriben «servicio vNN listo» en /log */
  function svcVerAsk() {
    if (FIX.verAsked) { return; } FIX.verAsked = true;
    var x = new XMLHttpRequest(), tm = setTimeout(function () { try { x.abort(); } catch (e) {} }, 4000);
    try {
      x.open('GET', 'http://127.0.0.1:' + FIX.port + '/log', true);
      x.onreadystatechange = function () {
        if (x.readyState !== 4) { return; } clearTimeout(tm);
        var m = x.status === 200 && /servicio v(\d+)/.exec(x.responseText || '');
        if (m) { svcVerCheck(parseInt(m[1], 10)); }
      };
      x.send(null);
    } catch (e) { clearTimeout(tm); }
  }
  function svcVerCheck(v) {
    FIX.ver = v || 0;
    if (FIX.ver >= SVC_NEED || SVC_WARNED) { return; }
    SVC_WARNED = true;
    toast('El servicio de la TV es antiguo (v' + (FIX.ver || '?') + '). Para adelantar bien instala el .ipk ' + VERSION + ' y reinicia la TV.', 9000);
  }
  function ssJump(s) {
    var d = vD(); if (d) { s = Math.min(s, Math.max(0, d - 5)); } s = Math.max(0, s);
    PL.acc = 0; PL.stalls = 0; PL.ssTry = 0;
    histSave(PL.it, s, d || 0);   /* «Continuar viendo» queda en el punto nuevo aunque se salga antes de que cargue */
    plOpen(PL.ui, s);
    spin(true, '', true);
  }
  PLS.key = function (k) {
    if (!PL) { return; }
    if (MSG) { msgKey(k); return; }
    var back = k === KEY.BACK || k === KEY.ESC || k === KEY.BS;
    if (back) { if (PL.acc) { clearTimeout(PL.seekT); PL.acc = 0; barPaint(); return; } if (PL.hud && PL.started) { hudHide(); return; } plExit(); return; }
    if (k === KEY.PLAY || k === KEY.PAUSE || k === KEY.PP) { togglePause(); return; }
    if (k === KEY.STOP) { plExit(); return; }
    if (PL.live) {
      if (!PL.hud && (k === KEY.U || k === KEY.D || k === KEY.CHU || k === KEY.CHD)) { chStep(k === KEY.U || k === KEY.CHU ? -1 : 1); return; }
      if (k === KEY.CHU || k === KEY.CHD) { chStep(k === KEY.CHU ? -1 : 1); return; }
      if (!PL.hud) { hudShow(); return; }
      if (k === KEY.L) { PL.bf = Math.max(0, PL.bf - 1); }
      else if (k === KEY.R) { PL.bf = Math.min(PL.btns.length - 1, PL.bf + 1); }
      else if (k === KEY.OK) { PL.btns[PL.bf]._po(); }
      else if (k === KEY.U || k === KEY.D) { hudHide(); chStep(k === KEY.U ? -1 : 1); return; }
      hudShow(); return;
    }
    if (k === KEY.FF || k === KEY.RW) { PL.zone = 'bar'; seekStep(k === KEY.FF ? 1 : -1); return; }
    if (!PL.hud) {
      /* primer toque con la barra oculta: solo se muestra, no adelanta */
      PL.zone = 'bar'; hudShow(); return;
    }
    if (PL.zone === 'bar') {
      if (k === KEY.L || k === KEY.R) { seekStep(k === KEY.R ? 1 : -1); return; }
      if (k === KEY.D) { PL.zone = 'btns'; }
      else if (k === KEY.OK) { togglePause(); }
    } else {
      if (k === KEY.L) { PL.bf = Math.max(0, PL.bf - 1); }
      else if (k === KEY.R) { PL.bf = Math.min(PL.btns.length - 1, PL.bf + 1); }
      else if (k === KEY.U) { PL.zone = 'bar'; }
      else if (k === KEY.OK) { PL.btns[PL.bf]._po(); }
    }
    hudShow();
  };
  function chStep(d) {
    if (!PL.list || PL.list.length < 2) { return; }
    var i = (PL.idx + d + PL.list.length) % PL.list.length;
    playLive(PL.list[i], PL.list, i);
    toast((i + 1) + '  ' + PL.list[i].name, 2000);
  }
  function chMenu() {
    var o = [], L = PL.list || [], from = Math.max(0, PL.idx - 60), to = Math.min(L.length, PL.idx + 60);
    for (var i = from; i < to; i++) { (function (i) { o.push({ t: (i + 1) + '   ' + L[i].name, sel: i === PL.idx, ok: function () { playLive(L[i], L, i); } }); }(i)); }
    pop('Canales', '', o);
  }
  function epsMenu() {
    var inf = INFO['s' + PL.it.sid]; if (!inf) { return; }
    var o = [], s, i;
    for (s = 0; s < inf.seasons.length; s++) {
      o.push({ t: 'TEMPORADA ' + inf.seasons[s].n, hd: true });
      for (i = 0; i < inf.seasons[s].eps.length; i++) { (function (ep) { o.push({ t: ep.num + '. ' + ep.name, sel: ep.id === PL.it.id, ok: function () { playVod(ep, PL.series, true); } }); }(inf.seasons[s].eps[i])); }
    }
    pop('Capítulos', '', o);
  }

  /* ---------- idiomas y subtítulos (los informa la TV, con el video ya en marcha) ---------- */
  var LANGS = { spa: 'Español', es: 'Español', esp: 'Español', lat: 'Español latino', 'es-419': 'Español latino', 'es-mx': 'Español latino', eng: 'Inglés', en: 'Inglés',
    por: 'Portugués', pt: 'Portugués', fre: 'Francés', fra: 'Francés', fr: 'Francés', ger: 'Alemán', deu: 'Alemán', de: 'Alemán', ita: 'Italiano', it: 'Italiano',
    jpn: 'Japonés', ja: 'Japonés', kor: 'Coreano', ko: 'Coreano', chi: 'Chino', zho: 'Chino', rus: 'Ruso', ara: 'Árabe',
    'es-es': 'Español (España)', 'es-us': 'Español latino', 'pt-br': 'Portugués (Brasil)', 'en-us': 'Inglés', 'en-gb': 'Inglés',
    cat: 'Catalán', pol: 'Polaco', tur: 'Turco', dut: 'Neerlandés', nld: 'Neerlandés', heb: 'Hebreo', hin: 'Hindi', tha: 'Tailandés', und: '', '': '' };
  function langName(l, i, kind) {
    var k = String(l || '').toLowerCase(), n = LANGS.hasOwnProperty(k) ? LANGS[k] : (l ? String(l).toUpperCase() : '');
    return n || (kind === 'a' ? 'Audio ' + (i + 1) : 'Subtítulo ' + (i + 1));
  }
  function tracksAsk() {
    if (!V || PL.tb || typeof PalmServiceBridge === 'undefined' || !V.mediaId) { return; }
    var seq = PL.seq, mid = V.mediaId;
    PL.mid = mid;
    PL.tb = luna('luna://com.webos.media/subscribe', { mediaId: mid, subscribe: true }, function (r) {
      if (!PL || PL.seq !== seq || !r || !r.sourceInfo) { return; }
      var si = r.sourceInfo, pi = (si.programInfo && si.programInfo[0]) || si, a = pi.audioTrackInfo || [], s = pi.subtitleTrackInfo || [], i;
      PL.tr = { got: true, audio: [], subs: [] };
      for (i = 0; i < a.length; i++) { PL.tr.audio.push(langName(a[i].language, i, 'a')); }
      for (i = 0; i < s.length; i++) { PL.tr.subs.push(langName(s[i].language, i, 's')); }
    });
  }
  /* pistas que el navegador ya conoce al llegar los datos (loadedmetadata): se leen sin consultar a la TV.
     Los subtítulos internos quedan en 'hidden': precargados y listos para mostrarse al instante. */
  function htmlTracks() {
    if (!V || !PL) { return; }
    var a = V.audioTracks, t = V.textTracks, i, before = PL.html ? PL.html.subs.length : -1;
    PL.html = { audio: [], subs: [] };
    try { for (i = 0; a && i < a.length; i++) { PL.html.audio.push(langName(a[i].language || a[i].label, i, 'a')); if (a[i].enabled) { PL.aSel = i; } } } catch (e) {}
    try {
      for (i = 0; t && i < t.length; i++) {
        var kd = t[i].kind || 'subtitles';
        if (kd !== 'subtitles' && kd !== 'captions') { continue; }
        if (t[i].mode === 'disabled') { t[i].mode = 'hidden'; }   /* la que ya se muestra no se toca */
        PL.html.subs.push({ i: i, n: langName(t[i].language || t[i].label, PL.html.subs.length, 's') });
      }
    } catch (e2) {}
    if (before >= 0 && PL.html.subs.length > before) { tracksRefresh(); }
  }
  /* pistas que el televisor anuncia tarde (addtrack) */
  function watchTracks() {
    var t = V && V.textTracks; if (!t || t._yv) { return; }
    t._yv = true;
    var f = function () { setTimeout(function () { htmlTracks(); subGuard(); }, 50); };
    try { if (t.addEventListener) { t.addEventListener('addtrack', f, false); } else { t.onaddtrack = f; } } catch (e) { try { t.onaddtrack = f; } catch (e2) {} }
  }
  function tracksRefresh(fk) { if (POP && POP.tag === 'tracks' && SCR === PLS) { tracksMenu(fk || POP.opts[POP.f] && POP.opts[POP.f].fk); } }

  /* ---------- subtítulos externos (.srt / .vtt): se bajan en segundo plano y se dibujan encima ---------- */
  var SUBS = { list: [], cues: [], i: 0, on: -1, last: '', off: 0 };
  function srtTime(x) { var m = /(\d+):(\d{2}):(\d{2})[,.](\d{1,3})/.exec(x) || /(\d{2}):(\d{2})[,.](\d{1,3})/.exec(x); if (!m) { return -1; } return m.length === 5 ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +('0.' + m[4]) : +m[1] * 60 + +m[2] + +('0.' + m[3]); }
  function subParse(txt) {
    var out = [], blocks = String(txt || '').replace(/\r/g, '').replace(/^﻿/, '').split(/\n\s*\n/), b, L, j, tt;
    for (var i = 0; i < blocks.length; i++) {
      L = blocks[i].split('\n'); j = 0;
      while (j < L.length && L[j].indexOf('-->') < 0) { j++; }
      if (j >= L.length) { continue; }
      tt = L[j].split('-->'); b = { start: srtTime(tt[0]), end: srtTime(tt[1]) };
      b.text = L.slice(j + 1).join('\n').replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').replace(/^\s+|\s+$/g, '');
      if (b.start >= 0 && b.end > b.start && b.text) { out.push(b); }
    }
    out.sort(function (x, y) { return x.start - y.start; });
    return out;
  }
  /* al abrir la película se bajan los subtítulos externos que traiga la lista (si trae) */
  function subsPrepare(list) {
    SUBS.list = []; SUBS.off = 0;
    for (var i = 0; list && i < list.length; i++) {
      (function (s, idx) {
        var it = { n: langName(s.lang, idx, 's') + ' (externo)', url: s.url, cues: null };
        SUBS.list.push(it);
        http(s.url, 20000, function (t) { it.cues = subParse(t); }, function () { it.cues = []; });
      }(list[i], i));
    }
  }
  /* subtítulos de un MP4: la app baja, de a uno, los textos de los próximos 90 s y los dibuja */
  function subEmb(x, quiet) {
    var it = PL.it, seq = PL.seq, E = { cues: [], got: {}, tab: null, fails: 0 };
    if (SUBS.emb && SUBS.emb.scan) { SUBS.emb.scan.stop(); }
    SUBS.emb = E; SUBS.on = 9999; SUBS.i = 0; SUBS.cues = E.cues; subShow('');
    if (!quiet) { toast('Subtítulos: ' + x.n + ' (cargando...)'); }
    E.pumpStart = function () { pump(); };
    if (x.mkv && PL.fixOn && FIX.ok) { svcEmb(x, E, it, seq); return; }
    if (x.mkv) { mkvEmb(x, E, it, seq); return; }
    subsTable(it, x.k, function (tab) {
      if (SUBS.emb !== E || !PL || PL.seq !== seq) { return; }
      if (!tab || !tab.length) { toast('No se pudieron leer los subtítulos de este archivo.'); return; }
      E.tab = tab; pump();
    });
    function pump() {
      if (SUBS.emb !== E || !PL || !V) { return; }
      var c = V.currentTime || 0, best = -1, j;
      for (j = 0; j < E.tab.length; j++) {
        var m = E.tab[j];
        if (E.got[j] || m.t + m.d < c - 2) { continue; }
        if (m.t > c + 90) { break; }
        best = j; break;
      }
      if (best < 0) { E.wait = setTimeout(pump, 2000); return; }
      E.got[best] = true;
      (E.fetch || function (m, cb) { subsSample(it, m, cb); })(E.tab[best], function (txt) {
        if (SUBS.emb !== E) { return; }
        var dd = 0; if (txt && typeof txt === 'object') { dd = txt.d; txt = txt.text; }
        if (txt == null) { E.got[best] = false; if (++E.fails >= 3) { toast('El proveedor no deja leer los subtítulos mientras se reproduce.'); SUBS.emb = null; return; } }
        else {
          E.fails = 0;
          if (txt) {
            var cue = { start: E.tab[best].t, end: E.tab[best].t + (E.tab[best].d || dd || 4), text: txt }, q = E.cues.length;
            while (q > 0 && E.cues[q - 1].start > cue.start) { q--; }
            E.cues.splice(q, 0, cue);
          }
        }
        setTimeout(pump, 60);
      });
    }
  }
  /* webOS 2 con el servicio: los textos de la pista elegida llegan del servicio (los leyó de los mismos bytes del
     video, sin otra conexión al proveedor). Se piden cada 1,5 s los de alrededor del minuto actual. */
  function svcEmb(x, E, it, seq) {
    var sl = subsKnown(it), trk = sl && sl[x.k], u = PL.w2url || PL.urls[PL.ui], seen = {}, miss = 0;
    if (!trk || !trk.num) { mkvEmb(x, E, it, seq); return; }
    (function tick() {
      if (SUBS.emb !== E || !PL || PL.seq !== seq || !V) { return; }
      var c = vT();
      fixGet('/subs?u=' + encodeURIComponent(u) + '&n=' + trk.num + '&a=' + Math.floor(c - 10) + '&b=' + Math.ceil(c + 120), 5000, function (o) {
        if (SUBS.emb !== E || !PL || PL.seq !== seq) { return; }
        if (!o || !o.ok || !o.track) { if (++miss >= 4) { mkvEmb(x, E, it, seq); return; } }
        else {
          miss = 0;
          for (var i = 0; i < o.cues.length; i++) {
            var q0 = o.cues[i], key = Math.round(q0.s * 10); if (seen[key]) { continue; } seen[key] = 1;
            var cue = { start: q0.s, end: q0.e, text: q0.x }, q = E.cues.length;
            while (q > 0 && E.cues[q - 1].start > cue.start) { q--; }
            E.cues.splice(q, 0, cue);
          }
        }
        E.wait = setTimeout(tick, 1500);
      });
    }());
  }
  /* MKV: con el índice se bajan solo los bloques de texto; sin índice, se lee por trozos cerca del minuto actual */
  function mkvEmb(x, E, it, seq) {
    mkvIndex(it, function (X) {
      if (SUBS.emb !== E || !PL || PL.seq !== seq) { return; }
      var trk = X && X.tracks[x.k];
      if (!X || !trk || !trk.num) { toast('No se pudieron leer los subtítulos de este MKV.'); return; }
      var tab = X.by[trk.num];
      if (tab && tab.length) {
        E.tab = tab; E.fetch = function (m, cb) { mkvSample(it, X, trk, m, cb); };
        E.pumpStart();
        return;
      }
      /* sin índice de subtítulos */
      var seen = {};
      E.scan = mkvScanner(it, X, trk, function (c) {
        if (SUBS.emb !== E) { return; }
        var key = Math.round(c.start * 10); if (seen[key]) { return; } seen[key] = 1;
        var q = E.cues.length; while (q > 0 && E.cues[q - 1].start > c.start) { q--; }
        E.cues.splice(q, 0, c);
      }, function () { return V && V.duration > 0 && isFinite(V.duration) ? V.duration : 0; });
      (function tick() { if (SUBS.emb !== E || !V) { if (E.scan) { E.scan.stop(); } return; } E.scan.at(V.currentTime || 0); E.wait = setTimeout(tick, 1500); }());
    });
  }
  function subUse(k) {
    SUBS.emb = null;
    SUBS.on = k; SUBS.i = 0;
    SUBS.cues = k >= 0 && SUBS.list[k] ? SUBS.list[k].cues || [] : [];
    if (k >= 0 && SUBS.list[k] && !SUBS.list[k].cues) { var w = setInterval(function () { if (SUBS.on !== k) { clearInterval(w); return; } if (SUBS.list[k].cues) { SUBS.cues = SUBS.list[k].cues; clearInterval(w); } }, 500); }
    subShow(''); subTick();
  }
  function subShow(t) {
    if (esWebOS2 && (!PL || PL.sSel == null)) { t = ''; }   /* webOS 2: nada se dibuja solo, solo el subtítulo que el usuario eligió */
    if (SUBS.last === t) { return; } SUBS.last = t; var b = $('subBox'); if (!b) { return; } b.innerHTML = t ? '<span>' + esc(t).replace(/\n/g, '<br>') + '</span>' : '';
  }
  /* pistas de texto que el navegador muestra solas (default): se ocultan si el usuario no eligió ninguna */
  function subGuard() {
    if (!esWebOS2 || !PL || PL.sSel != null) { return; }   /* webOS 3.0+: no se toca (como la 4.2.1) */
    var t = V && V.textTracks, j;
    try { for (j = 0; t && j < t.length; j++) { if (t[j].mode === 'showing') { t[j].mode = 'hidden'; } } } catch (e) {}
  }
  function subTick() {
    if (SUBS.on < 0 || !V || !SUBS.cues.length) { return; }
    var c = vT() - SUBS.off, C = SUBS.cues, i = SUBS.i;   /* SUBS.off: ajuste de sincronía (+ atrasa, − adelanta) */
    if (i >= C.length || C[i].start > c) { i = 0; }
    while (i < C.length - 1 && C[i].end < c) { i++; }
    SUBS.i = i;
    subShow(C[i] && C[i].start <= c && C[i].end >= c ? C[i].text : '');
  }

  function offTxt() { return (SUBS.off > 0 ? '+' : SUBS.off < 0 ? '−' : '') + Math.abs(SUBS.off).toFixed(1) + ' s'; }

  /* ---------- menú de audio y subtítulos (el video sigue reproduciéndose detrás) ---------- */
  function tracksMenu(fk) {
    if (typeof fk !== 'string') { fk = null; }
    var T = PL.tr, H = PL.html || { audio: [], subs: [] }, o = [], i, isTv = typeof PalmServiceBridge !== 'undefined' && PL.mid;
    var aList = [], aMode = 'tv', guess = false, aNote = '';
    var AL = esWebOS2 && !PL.live ? audKnown(PL.it) : null;
    if (H.audio.length > 1 || (H.audio.length && !T.audio.length)) { aList = H.audio.slice(0); aMode = 'html'; }
    else if (esWebOS2) {
      /* webOS 2: el navegador no da video.audioTracks en MKV: los idiomas se leen de la cabecera del archivo.
         Nunca se inventan pistas: si hay una sola, o la TV no deja cambiarlas, se muestra solo la que suena. */
      if (AL && AL.length) {
        if (AL.length > 1 && isTv) { for (i = 0; i < AL.length; i++) { aList.push(audLabel(AL[i], i)); } }
        else {
          var di = 0; for (i = 0; i < AL.length; i++) { if (AL[i].def) { di = i; break; } }
          aList = [audLabel(AL[di], di, AL.length === 1) + (AL.length === 1 ? ' (Pista única en webOS 2.0)' : ' (la única que esta TV deja usar)')];
          aMode = 'none'; PL.aSel = 0;
          if (AL.length > 1) { aNote = 'Este archivo trae ' + AL.length + ' audios, pero webOS 2.0 no deja cambiarlos dentro de la app.'; }
        }
      } else if (T.audio.length) { aList = T.audio.slice(0); }
    }
    else if (T.audio.length) { aList = T.audio.slice(0); }
    else if (isTv) { aList = ['Audio 1', 'Audio 2', 'Audio 3']; guess = true; }
    o.push({ t: 'AUDIO', hd: true });
    if (!aList.length) { o.push({ t: esWebOS2 && !PL.live && AL === undefined && !PL.probeTried ? 'Audio (leyendo el idioma...)' : 'Audio original', sel: true }); }
    if (esWebOS2 && !PL.live && PL.probeTried && AL === undefined) { aNote = 'No se pudo leer el archivo para saber sus idiomas.'; }
    for (i = 0; i < aList.length; i++) { (function (i) { o.push({ fk: 'a' + i, t: aList[i], sel: (PL.aSel || 0) === i && !PL.altOn, ok: function () { setAudio(i, aList[i], aMode); } }); }(i)); }
    /* otro idioma que la lista da como otro enlace: se cambia guardando el minuto */
    var alts = PL.it.alts || [];
    for (i = 0; i < alts.length; i++) { (function (a) { o.push({ t: a.name + ' (otro enlace)', sel: PL.altOn === a.url, ok: function () { cambiarFuente(a.url); } }); }(alts[i])); }
    o.push({ t: 'SUBTÍTULOS', hd: true });
    o.push({ fk: 'off', t: esWebOS2 ? 'Desactivado' : 'Desactivados', sel: PL.sSel == null, ok: function () { setSub(null); } });
    /* subtítulos: los que conoce el navegador; si no, los que informa la TV; si la TV no dice
       nada, los que se leyeron del archivo en la ficha (Español, Inglés...); y si tampoco se
       pudieron leer, opciones numeradas que igual se le piden a la TV */
    /* subtítulos SIN servicios privados de la TV (webOS los bloquea a las apps de terceros):
       1) los que da el navegador (video.textTracks, 'showing' / 'hidden');
       2) si no hay, los del archivo MP4, que la app baja y dibuja ella misma encima del video;
       3) los de texto dentro de un MKV (la app los lee por Range y los dibuja);
       4) los externos (.srt / .vtt). */
    var sList = [], probe = subsKnown(PL.it), mkvOnly = false;
    if (esWebOS2 && !PL.live && (probe == null || AL === undefined) && !PL.probing && !PL.probeTried && PL.started && !H.subs.length) {
      if (probe != null) { var pk = 'v4_sp_' + SRC + '_' + hKey(PL.it); delete SPROBE[pk]; store.del(pk); probe = null; }
      PL.probing = true; var sq = PL.seq;
      subsProbe(PL.it, function () { if (PL && PL.seq === sq) { PL.probing = false; PL.probeTried = true; tracksRefresh(); } });
    }
    var w3emb = false;
    if (!esWebOS2 && probe && probe.length) { for (i = 0; i < probe.length; i++) { if (probe[i].fmt === 'mkv' && mkvTextCodec(probe[i].codec)) { w3emb = true; } } }
    for (i = 0; i < H.subs.length && !w3emb; i++) { sList.push({ n: H.subs[i].n, how: 'html', k: H.subs[i].i }); }
    if (!sList.length && probe && probe.length) {
      for (i = 0; i < probe.length; i++) {
        var p = probe[i], isMp4 = p.fmt === 'mp4' || (!p.fmt && /^(mp4|m4v|mov)$/i.test(PL.it.ext || ''));
        if (isMp4 && (!p.codec || /^(tx3g|wvtt|text|stpp)$/.test(p.codec)) && p.codec !== 'stpp') { sList.push({ n: subLabel(p, i), how: 'emb', k: i }); }
        else if (p.fmt === 'mkv' && mkvTextCodec(p.codec)) { sList.push({ n: (esWebOS2 ? 'Subtítulo ' : '') + subLabel(p, i), how: 'emb', k: i, mkv: true }); }
        else if (p.fmt === 'mkv') { sList.push({ n: (esWebOS2 ? 'Subtítulo ' : '') + subLabel(p, i) + ' (imagen)', how: 'img', k: i }); mkvOnly = true; }
        else { mkvOnly = true; }
      }
    }
    for (i = 0; i < SUBS.list.length; i++) { sList.push({ n: SUBS.list[i].n, how: 'ext', k: i }); }
    for (i = 0; i < sList.length; i++) { (function (x, i) { o.push({ t: x.n, sel: !!PL.subX && PL.subX.how === x.how && PL.subX.k === x.k, fk: x.fk || ('s' + i), ok: function () { setSub(i, x); } }); }(sList[i], i)); }
    /* sincronía: solo para los subtítulos que dibuja la app (externos, en línea o del MP4) */
    if (SUBS.on >= 0) {
      o.push({ t: 'SINCRONÍA: ' + offTxt(), hd: true });
      o.push({ t: 'Adelantar 0.5 s (salen antes)', fk: 'sy-', keep: true, ok: function () { SUBS.off = Math.round((SUBS.off - 0.5) * 10) / 10; SUBS.i = 0; SUBS.last = null; subTick(); tracksMenu('sy-'); } });
      o.push({ t: 'Atrasar 0.5 s (salen después)', fk: 'sy+', keep: true, ok: function () { SUBS.off = Math.round((SUBS.off + 0.5) * 10) / 10; SUBS.i = 0; SUBS.last = null; subTick(); tracksMenu('sy+'); } });
    }
    var note = guess ? 'La TV no dio los nombres de los idiomas: prueba los números.' : (PL.started ? '' : 'Espera a que empiece el video.');
    if (aNote) { note = (note ? note + ' ' : '') + aNote; }
    if (esWebOS2 && !PL.live) { note = (note ? note + ' ' : '') + 'Si ves subtítulos que no elegiste, apágalos con el botón SUBTITLE o en Ajustes de la TV > Accesibilidad.'; }
    if (PL.probing) { note = (note ? note + ' ' : '') + 'Leyendo los subtítulos del archivo...'; }
    if (mkvOnly) { note = (note ? note + ' ' : '') + 'Los subtítulos marcados «imagen» (PGS/VobSub) no se pueden dibujar; los de texto sí.'; }
    var f = null;
    if (fk) { for (i = 0; i < o.length; i++) { if (o[i].fk === fk) { f = i; break; } } }
    pop('Audio y subtítulos', note, o, { f: f });
    POP.tag = 'tracks';
  }
  /* nombre de un audio leído del archivo: «Audio Español», «Audio Inglés»... (latino / España si el nombre lo dice) */
  function audLabel(p, i, one) {
    var k = String(p.lang || '').toLowerCase(), n = LANGS.hasOwnProperty(k) && LANGS[k] ? LANGS[k] : '', x = String(p.name || '');
    if (/latin|lat\b|419|m[eé]x/i.test(x + ' ' + k) && /^Español$/.test(n)) { n = 'Español latino'; }
    if (/castell|spain|españa|\bes-es\b/i.test(x + ' ' + k) && /^Español/.test(n)) { n = 'Español (España)'; }
    if (!n) { n = k && k !== 'und' ? k.toUpperCase() : 'sin idioma' + (one ? '' : ' (pista ' + (i + 1) + ')'); }   /* pista real sin idioma en el archivo */
    return 'Audio ' + n;
  }
  /* nombre de un subtítulo leído del archivo: idioma + forzados / latino si el archivo lo indica */
  function subLabel(p, i) {
    var n = langName(p.lang, i, 's'), x = String(p.name || '');
    if (/latin|lat\b|419|m[eé]x/i.test(x + ' ' + p.lang) && /^Español$/.test(n)) { n = 'Español latino'; }
    if (/castell|spain|españa|\bes-es\b/i.test(x + ' ' + p.lang) && /^Español/.test(n)) { n = 'Español (España)'; }
    if (p.forced || /forz|forced/i.test(x)) { n += ' (forzados)'; }
    else if (/sdh|cc\b|sordos/i.test(x)) { n += ' (para sordos)'; }
    return n;
  }
  /* cambio de idioma sin recargar el enlace ni perder lo cargado */
  function setAudio(i, name, mode) {
    if (mode === 'none') { toast(name.replace(/ \(.*\)$/, '') + ': es el audio que suena.'); return; }
    PL.aSel = i; PL.altOn = null;
    if (mode === 'html' && V && V.audioTracks) {
      for (var j = 0; j < V.audioTracks.length; j++) { try { V.audioTracks[j].enabled = j === i; } catch (e) {} }
    } else if (PL.mid && typeof PalmServiceBridge !== 'undefined') {
      luna('luna://com.webos.media/selectTrack', { type: 'audio', index: i, mediaId: PL.mid });
      /* la TV aplica el audio nuevo al moverse un poco */
      var c = V.currentTime; setTimeout(function () { try { if (V) { V.currentTime = Math.max(0, c - 1); } } catch (e2) {} }, 300);
    }
    toast(/^Audio /.test(name) ? name : 'Audio: ' + name);
  }
  function setSub(i, x) {
    PL.sSel = i; PL.subX = x || null;
    var t = V && V.textTracks, j;
    try { for (j = 0; t && j < t.length; j++) { if (t[j].mode === 'showing') { t[j].mode = 'hidden'; } } } catch (e) {}
    if (SUBS.on >= 0 || SUBS.emb) { subUse(-1); }
    var sb = $('subBox');
    if (i == null) {
      SUBS.emb = null; SUBS.cues = []; SUBS.last = null; subShow('');
      if (esWebOS2 && sb) { sb.style.display = 'none'; }
      toast(esWebOS2 ? 'Si aún ves subtítulos en pantalla, apágalos con el botón SUBTITLE o en Ajustes de la TV > Accesibilidad' : 'Subtítulos desactivados', esWebOS2 ? 4000 : 0);
      return;
    }
    if (sb) { sb.style.display = ''; }
    if (x.how === 'html') { try { t[x.k].mode = 'showing'; } catch (e2) {} }
    else if (x.how === 'ext') { subUse(x.k); }
    else if (x.how === 'emb' && x.mkv && !esWebOS2 && !PL.fixOn && !PL.live && !FIX.no) { w3SubVia(x); return; }
    else if (x.how === 'emb') { subEmb(x); return; }
    else if (x.how === 'img') { PL.sSel = null; PL.subX = null; toast('Ese subtítulo es una imagen (PGS/VobSub): la app solo puede mostrar subtítulos de texto.'); return; }
    toast('Subtítulos: ' + x.n);
  }
  /* webOS 3: los subtítulos de un MKV se leen del MISMO video que pasa por el servicio de la app. Antes la app bajaba
     la película otra vez en trozos de 1 MB para buscarlos: con un proveedor lento (y pocas conexiones) el video se
     trababa y los subtítulos nunca llegaban. Se reabre en el mismo minuto por el servicio; si no hay servicio, como antes. */
  var W3SVC = false;
  function w3SubVia(x) {
    var pl0 = PL, at = vT();
    spin(true, 'Activando subtítulos...');
    fixService(function (ok) {
      if (PL !== pl0 || SCR !== PLS) { return; }
      if (!ok) { spin(false); subEmb(x); return; }
      W3SVC = true; plSave();
      toast('Subtítulos: ' + x.n);
      plOpen(PL.ui, at);   /* started() vuelve a activar PL.subX, ya por el servicio */
    });
  }
  /* otro enlace (por ejemplo, el mismo título en otro idioma): se guarda el minuto y se retoma al cargar */
  function cambiarFuente(url) {
    if (!V || !PL) { return; }
    var at = vT();
    PL.altOn = url; PL.urls = [url];
    plOpen(0, at);
  }
