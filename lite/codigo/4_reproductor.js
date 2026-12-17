
  /* ================= servicio local de la app =================
     Se enciende al abrir la app (no al reproducir), así ya está listo. En webOS 2 el chip de video no sabe leer bien
     los .mkv modernos: el servicio le entrega el mismo archivo con la cabecera corregida y hace los saltos de minuto. */
  var SVC = { port: 0, ok: false, busy: false, wait: [], bridge: null, ver: 0, err: 'sin probar' };
  var SVC_PORT = window.LT_SVCPORT || 9298;   /* solo las pruebas fuera de la TV lo cambian */
  function svcUrl(p) { return 'http://127.0.0.1:' + SVC.port + p; }
  /* como en YarcoTV 2.1: suscripción al servicio, y /ping hasta que responda (6 intentos) */
  function svcStart(cb) {
    if (SVC.ok) { if (cb) { cb(true); } return; }
    if (cb) { SVC.wait.push(cb); }
    if (SVC.busy) { return; }
    SVC.busy = true;
    var done = false, tm = setTimeout(function () { SVC.err = 'no respondió en 10 s'; fin(false); }, 10000);
    function fin(ok) {
      if (done) { return; } done = true; clearTimeout(tm); SVC.busy = false; SVC.ok = ok; if (ok) { SVC.err = 'listo'; }
      var w = SVC.wait; SVC.wait = [];
      for (var i = 0; i < w.length; i++) { w[i](ok); }
    }
    function ping(port, n) {
      SVC.port = port;
      http(svcUrl('/log'), 2500, function (t) { var m = /servicio v(\d+)/.exec(t || ''); SVC.ver = m ? +m[1] : 0; fin(true); },
        function () { if (n > 0) { setTimeout(function () { ping(port, n - 1); }, 700); } else { SVC.err = 'el puerto ' + port + ' no responde'; fin(false); } });
    }
    if (typeof PalmServiceBridge === 'undefined') { ping(SVC_PORT, 1); return; }
    if (SVC.bridge) { try { SVC.bridge.cancel(); } catch (e) {} SVC.bridge = null; }
    /* suscripción: el servicio sigue vivo mientras la app esté abierta */
    SVC.bridge = luna('luna://com.yarcotv.lite.service/proxy', { subscribe: true }, function (r) {
      if (done) { return; }
      if (r && r.returnValue && r.port) { ping(r.port, 6); } else { SVC.err = (r && (r.errorText || r.errorCode)) || 'la TV no abrió el servicio'; fin(false); }
    });
  }
  /* ¿sigue vivo? Si la TV lo cerró, se vuelve a abrir solo (así un corte del servicio no deja el video caído) */
  function svcCheck(cb) {
    if (!SVC.ok) { svcStart(cb); return; }
    http(svcUrl('/ping'), 2500, function () { cb(true); }, function () { SVC.ok = false; SVC.err = 'se cayó: se vuelve a abrir'; svcStart(cb); });
  }
  /* cerrar YA las conexiones de este video con el proveedor: quedan libres para las otras TVs de la casa */
  function svcStop(u, cb) {
    if (!SVC.ok || !u) { if (cb) { cb(); } return; }
    var done = false; function go() { if (!done) { done = true; if (cb) { cb(); } } }
    http(svcUrl('/stop?u=' + encodeURIComponent(u)), 1500, go, go);
  }
  function svcGet(path, ms, ok, fail) { return httpJson(svcUrl(path), ms, ok, fail || function () { ok(null); }); }

  /* ================= reproductor ================= */
  var PL = null, V = null, SEQ = 0;
  var PLAYER = { el: null };
  /* Como en YarcoTV 2.1 (que sí reproducía en webOS 2.0): UN solo <video> para toda la app. Nunca se destruye:
     se vacía (sin enlace) y se espera 250 ms antes de darle el siguiente, para que el chip suelte el anterior. */
  var lastClear = 0;
  function vEl() {
    if (V) { return V; }
    V = document.createElement('video');
    V.id = 'v'; V.setAttribute('preload', 'auto');
    var ev = ['loadedmetadata', 'canplay', 'playing', 'waiting', 'pause', 'play', 'seeked', 'timeupdate', 'ended', 'error', 'progress'];
    for (var i = 0; i < ev.length; i++) { V.addEventListener(ev[i], onV, false); }
    $('vbox').appendChild(V);
    return V;
  }
  function vClear() {
    if (!V) { return; }
    try { V.pause(); } catch (e) {}
    if (V.getAttribute('src')) { try { V.removeAttribute('src'); } catch (e1) {} lastClear = now(); }
    try { V.load(); } catch (e2) {}
  }
  function vKill() { vClear(); }
  function spin(on, msg, pct) {
    var s = $('spin'); s.style.display = on ? 'block' : 'none'; $('spinT').innerHTML = on ? esc(msg || '') : '';
    if (on && pct) { if (!SPT) { SPP = 0; SPS = now(); spinPct(); SPT = setInterval(spinPct, 200); } return; }
    if (SPT) { clearInterval(SPT); SPT = 0; } $('spinP').innerHTML = '';
  }
  /* porcentaje al adelantar (solo se muestra, no cambia cómo carga): hasta 40 % mientras el proveedor responde,
     luego según los segundos ya cargados desde el punto elegido; nunca baja */
  var SPT = 0, SPP = 0, SPS = 0;
  function spinPct() {
    var v = V, p = Math.min(40, (now() - SPS) / 100), b = 0, i, r, ct;
    try {
      if (v && v.readyState >= 1) {
        r = v.buffered; ct = v.currentTime;
        for (i = 0; i < r.length; i++) { if (r.start(i) <= ct + 0.5 && r.end(i) >= ct) { b = r.end(i) - ct; } }
        p = Math.max(p, 40 + Math.min(59, b * 15));
      }
      if (v && v.readyState >= 3) { p = 99; }
    } catch (e) {}
    SPP = Math.max(SPP, Math.floor(p)); $('spinP').innerHTML = SPP + '%';
  }

  function plNew(it, extra) {
    if (PL) { plStop(true); }
    PL = { it: it, seq: ++SEQ, base: 0, dur: 0, started: false, t0: now(), mode: 'direct', aSel: null, sSel: -1, tr: { a: [], s: [], got: false },
      seekGoal: null, seekT: 0, hud: false, zone: 'bar', bf: 0, retry: 0, lastT: 0, lastMove: now(), cues: [], cueGot: {}, ext: [], live: false, tried: {}, diag: [] };
    for (var k in extra) { if (extra.hasOwnProperty(k)) { PL[k] = extra[k]; } }
    showScreen(PLAYER);
    hudBuild();
  }
  /* película o capítulo */
  function playVod(it, inf, resume) {
    if (it.k === 'ep' && !inf && it.sid) {   /* desde «Continuar viendo»: primero los capítulos, para poder pasar al siguiente */
      spin(true, 'Cargando...');
      seriesInfo({ k: 'series', id: it.sid, name: it.sname, img: it.simg }, function (si) { spin(false); playVod(it, si || { seasons: [] }, resume); });
      return;
    }
    var h = resume ? histPos(it) : null, at = h && !h.done && h.pos > 30 ? h.pos : 0;
    plNew(it, { series: it.k === 'ep' ? inf : null, url: vodUrl(it), mkv: /mkv/i.test(it.ext || '') });
    if (it.k === 'movie') { vodInfo(it, function (i) { if (PL && PL.it === it) { PL.ext = i.subs || []; if (i.ext && i.ext !== it.ext) { it.ext = i.ext; PL.url = vodUrl(it); PL.mkv = /mkv/i.test(it.ext); } } }); }
    spin(true, at ? 'Continuando desde ' + clock(at) + '...' : 'Cargando...');
    PL.wantAt = at;
    if (PL.mkv) {
      var seq = PL.seq;
      svcStart(function (ok) {
        if (!PL || PL.seq !== seq) { return; }
        if (!ok) { PL.diag.push('servicio de la app: ' + SVC.err); PL.tried.svc = 1; }
        PL.mode = ok ? 'svc' : 'direct'; plOpen(at);
      });
    } else { PL.mode = 'direct'; plOpen(at); }
  }
  /* abre el video en el segundo «at». Por el servicio, un salto entrega un MKV que empieza en ese minuto (0:00 para el chip). */
  function plOpen(at) {
    var seq = ++PL.seq;
    vClear();   /* se suelta ya la conexión anterior (la cuenta tiene pocas) */
    PL.gotData = false; PL.started = false; PL.t0 = now(); PL.seekGoal = null; PL.native = 0; PL.lastMove = now(); PL.wantAt = at || 0; PL.lastT = 0;
    if (PL.mode === 'svc') {
      var u = encodeURIComponent(PL.url), a = PL.aSel != null ? '&a=' + PL.aSel : '';
      if (at > 5) {
        svcGet('/sspos?u=' + u + '&t=' + Math.floor(at), 60000, function (sp) {
          if (!PL || PL.seq !== seq) { return; }
          if (sp && sp.ok) { PL.base = sp.at; if (sp.dur) { PL.dur = sp.dur; } vSet(svcUrl('/mkv?u=' + u + '&t=' + sp.at + a)); }
          else { PL.base = 0; PL.native = at; vSet(svcUrl('/mkv?u=' + u + a)); }   /* archivo sin índice: se adelanta con la TV */
        });
        return;
      }
      PL.base = 0; vSet(svcUrl('/mkv?u=' + u + a)); return;
    }
    PL.base = 0; PL.native = at > 5 ? at : 0;
    vSet(PL.live ? PL.url : PL.url);
  }
  function vSet(src) {
    var seq = PL.seq, prev = PL.svcUrl;
    vClear(); PL.src = ''; PL.svcUrl = PL.mode === 'svc' ? PL.url : '';
    function go() {
      if (!PL || PL.seq !== seq) { return; }
      setTimeout(function () {
        if (!PL || PL.seq !== seq) { return; }
        vEl(); PL.src = src; PL.t0 = now();
        try { V.src = src; V.load(); var p = V.play(); if (p && p['catch']) { p['catch'](function () {}); } } catch (e) {}
      }, Math.max(0, 250 - (now() - lastClear)));
    }
    /* si antes iba por el servicio: primero se cierran esas conexiones con el proveedor, recién ahí se pide la nueva */
    if (prev) { svcStop(prev, go); } else { go(); }
  }
  /* no abrió: probar la otra forma (como en YarcoTV 2.1). MKV: servicio → directo. MP4: directo → servicio. */
  function routeName(m) { return m === 'svc' ? 'por el servicio de la app' : 'directo del proveedor'; }
  function nextRoute(why) {
    if (!PL) { return true; }
    PL.diag.push(routeName(PL.mode) + ': ' + why);
    PL.tried[PL.mode] = 1;
    var other = PL.mode === 'svc' ? 'direct' : 'svc';
    if (PL.tried[other]) { return false; }
    if (other === 'svc') {
      svcStart(function (ok) {
        if (!PL) { return; }
        if (!ok) { PL.diag.push('servicio de la app: ' + SVC.err); plFail('La TV no pudo abrir el video.'); return; }
        PL.mode = 'svc'; spin(true, 'Probando otra forma de abrir el video...'); plOpen(PL.wantAt || 0);
      });
      return true;
    }
    PL.mode = 'direct'; spin(true, 'Probando otra forma de abrir el video...'); plOpen(PL.wantAt || 0);
    return true;
  }
  function cur() {
    if (!PL) { return 0; }
    if (!PL.started) { return PL.wantAt || 0; }   /* mientras carga, el punto pedido */
    return PL.base + (V && V.currentTime ? V.currentTime : 0);
  }
  function dur() {
    if (!PL) { return 0; }
    if (PL.dur > 0) { return PL.dur; }
    var d = V && V.duration && isFinite(V.duration) ? V.duration : 0;
    return d ? d + PL.base : 0;
  }
  function onV(e) {
    if (!PL || !V || e.target !== V || !PL.src || V.getAttribute('src') !== PL.src) { return; }
    var n = e.type;
    if (n === 'loadedmetadata' && PL.native > 0) {
      var t = PL.native; PL.native = 0; PL.nGoal = t;
      try { V.currentTime = t; } catch (x) {}
    }
    if (n === 'seeked' && PL.nGoal) {
      var g = PL.nGoal; PL.nGoal = 0;
      if ((V.currentTime || 0) < 3 && g > 10) { toast('Esta TV no pudo adelantar este video. Sigue desde el inicio.', 6000); }
    }
    if (n === 'loadedmetadata' || n === 'progress' || n === 'canplay') { PL.gotData = true; }
    if (n === 'playing' || (n === 'timeupdate' && V.currentTime > 0.3 && !V.paused)) {
      if (!PL.started) { PL.started = true; started(); }
      spin(false);
    }
    if (n === 'timeupdate') {
      var c = V.currentTime || 0;
      if (Math.abs(c - PL.lastT) > 0.05) { PL.lastT = c; PL.lastMove = now(); }
      if (PL.hud && now() - (PL.barAt || 0) >= 1000) { PL.barAt = now(); barPaint(); }
      subTick();
    }
    if (n === 'waiting' && PL.started) { spin(true, '', true); }
    if (n === 'pause' || n === 'play') { btnPaint(); barPaint(); }
    if (n === 'ended') { plEnded(); }
    if (n === 'error') {
      var code = V.error ? V.error.code : 0;
      if (PL.live) { liveNext('error ' + code); return; }
      if (!PL.started) {
        if (nextRoute('código ' + code)) { return; }
        plFail('La TV no pudo abrir el video.'); return;
      }
      reconnect('error ' + code);
    }
  }
  /* el video ya avanza: recién ahora se consulta a la TV y al servicio por los idiomas */
  function started() {
    var seq = PL.seq;
    PL.retry = 0;
    if (PL.mode === 'svc') {
      svcGet('/mkvinfo?u=' + encodeURIComponent(PL.url), 20000, function (fi) {
        if (!PL || PL.seq !== seq || !fi) { return; }
        if (fi.dur > 0) { PL.dur = fi.dur; }
        var L = fi.tracks || [], a = [], s = [], i;
        for (i = 0; i < L.length; i++) { if (L[i].t === 'a') { a.push(L[i]); } else if (/^S_TEXT|^S_ASS|^S_SSA|^D_WEBVTT|^S_SUBRIP/i.test(L[i].codec || 'S_TEXT')) { s.push(L[i]); } }
        PL.tr = { a: a, s: s, got: true };
        hudBuild();
      });
    } else if (!PL.live) {
      setTimeout(function () {
        if (!PL || PL.seq !== seq || !V || !V.mediaId) { return; }
        PL.tb = luna('luna://com.webos.media/subscribe', { mediaId: V.mediaId, subscribe: true }, function (r) {
          if (!PL || PL.seq !== seq || !r || !r.sourceInfo || PL.tr.got) { return; }
          var si = r.sourceInfo, pi = (si.programInfo && si.programInfo[0]) || si, a = pi.audioTrackInfo || [], o = [];
          for (var i = 0; i < a.length; i++) { o.push({ n: i, lang: a[i].language || '', name: '' }); }
          PL.tr = { a: o, s: [], got: true }; hudBuild();
        });
      }, 3000);
    }
    if (PL.live) { store.set('lt_livefmt_' + SRC, PL.fmt); }
  }
  /* vigilante: arranque lento, video detenido, guardado del punto */
  var WD = 0;
  function watchdog() {
    if (!PL || SCR !== PLAYER || PL.err) { return; }   /* con el aviso en pantalla no se vigila nada */
    var t = now();
    if (!PL.started) {
      var lim = PL.live ? 16000 : (PL.mode === 'svc' ? 75000 : 25000), el = t - PL.t0;
      if (!PL.src) { return; }   /* todavía esperando los 250 ms o el servicio */
      if (!PL.live && PL.mode === 'direct' && !PL.gotData && el > 15000) { if (!nextRoute('el proveedor no envió datos en 15 s')) { plFail('El video no empezó.'); } return; }
      if (el > lim) {
        if (PL.live) { liveNext('no empezó'); return; }
        if (nextRoute('no empezó en ' + Math.round(lim / 1000) + ' s')) { return; }
        plFail('El video no empezó.');
      } else if (t - PL.t0 > 12000) {
        /* en la TV solo el círculo; la demora queda en la consola del desarrollador */
        spin(true, '');
        if (!PL.slowLog || t - PL.slowLog > 5000) { PL.slowLog = t; try { console.log('[YarcoTV Lite] el proveedor tarda: ' + Math.round((t - PL.t0) / 1000) + ' s'); } catch (eL) {} }
      }
      return;
    }
    if (V && !V.paused && PL.seekGoal == null && t - PL.lastMove > 25000) { reconnect('sin datos'); return; }
    if (!PL.live && t - (PL.savedAt || 0) > 15000) { PL.savedAt = t; histSave(PL.it, cur(), dur()); }
  }
  /* el video se detuvo: se vuelve a pedir desde el mismo punto (sin volver al inicio) */
  function reconnect(why) {
    if (!PL) { return; }
    if (PL.live) { liveNext(why); return; }
    if (++PL.retry > 3) { plFail('El video se detuvo varias veces (' + why + '). El servidor de la lista está fallando en este momento.'); return; }
    var at = cur();
    toast('Reconectando... (' + PL.retry + ' de 3)');
    spin(true, 'Reconectando...');
    if (PL.mode === 'svc') {
      var me = PL;
      svcCheck(function (ok) { if (PL !== me) { return; } if (!ok) { PL.mode = 'direct'; } plOpen(at); });
      return;
    }
    plOpen(at);
  }
  function plFail(msg) {
    if (!PL) { return; }
    spin(false); vClear(); if (PL.svcUrl) { svcStop(PL.svcUrl); PL.svcUrl = ''; }
    PL.err = true; PL.ef = 0; PL.src = ''; ++PL.seq;   /* nada pendiente sigue intentando detrás del aviso */
    var me = PL;
    var B = [{ t: 'Reintentar', ok: function () { PL.err = false; $('perr').style.display = 'none'; PL.retry = 0; PL.tried = {}; PL.diag = []; PL.mode = PL.mkv && SVC.ok ? 'svc' : 'direct'; spin(true, 'Cargando...'); plOpen(PL.wantAt || PL.base || 0); } }];
    if (!PL.live) { B.push({ t: 'Abrir en Reproductor de la TV', ok: sysOpen }); }
    B.push({ t: 'Volver', ok: plExit });
    PL.eb = B;
    var d = PL.diag.length ? '<div id="peD">Se probó:<br>' + esc(PL.diag.join(' · ')) + '</div>' : '';
    var h = '<div id="peT">No se pudo reproducir</div><div id="peM">' + esc(msg) + '</div>' + d + '<div id="peC"></div><div id="peB">';
    /* ¿la cuenta está llena? (el proveedor cuenta las conexiones de todas tus TVs juntas) */
    httpJson(api(''), 8000, function (o) {
      var u = o && o.user_info; if (PL !== me || !PL.err || !u || !u.max_connections || !$('peC')) { return; }
      var a = +u.active_cons || 0, m = +u.max_connections;
      $('peC').innerHTML = 'Conexiones de la cuenta: ' + a + ' en uso de ' + m + (a >= m ? ' — la cuenta está llena: cierra la app en otra TV o espera un momento.' : '');
    }, function () {});
    for (var i = 0; i < B.length; i++) { h += '<div class="btn" data-i="' + i + '">' + esc(B[i].t) + '</div>'; }
    $('perr').innerHTML = h + '</div>'; $('perr').style.display = 'block';
    $('peB').onmouseover = function (e) { var i = hitIdx(e, $('peB')); if (i >= 0) { PL.ef = i; errPaint(); } };
    $('peB').onclick = function (e) { var i = hitIdx(e, $('peB')); if (i >= 0) { PL.eb[i].ok(); } };
    errPaint();
  }
  function errPaint() { var b = $('peB').childNodes; for (var i = 0; i < b.length; i++) { cls(b[i], 'f', i === PL.ef); } }
  /* reproductor de videos de LG (último recurso: abre MKV con los códecs del sistema) */
  function sysOpen() {
    if (!PL) { return; }
    var url = PL.url, title = String(PL.it.name || 'YarcoTV Lite');
    if (!PL.live) { histSave(PL.it, PL.wantAt || cur(), dur()); }
    luna('luna://com.webos.applicationManager/launch', { id: 'com.webos.app.photovideo', params: { target: url, title: title,
      payload: [{ fullPath: url, mediaType: 'VIDEO', fileName: title }] } }, function (r) {
      if (!(r && r.returnValue)) { toast('No se pudo abrir el reproductor de la TV.', 5000); }
    });
  }
  function plEnded() {
    if (!PL) { return; }
    if (PL.live) { liveNext('terminó'); return; }
    histSave(PL.it, dur(), dur());
    var nx = PL.it.k === 'ep' ? nextEp(PL.it, PL.series) : null;
    if (nx) { toast('Siguiente capítulo: T' + nx.season + ':E' + nx.num); playVod(nx, PL.series, false); return; }
    plExit();
  }
  function plStop(keepScreen) {
    if (!PL) { return; }
    if (!PL.live && PL.started) { histSave(PL.it, PL.seekGoal != null ? PL.seekGoal : cur(), dur()); }
    clearTimeout(PL.seekT); clearTimeout(PL.hudT); clearInterval(PL.subT);
    vClear(); if (PL.svcUrl) { svcStop(PL.svcUrl); }
    spin(false); $('perr').style.display = 'none'; $('subs').innerHTML = '';
    PL = null;
  }
  function plExit() {
    var it = PL && PL.it, wasLive = PL && PL.live;
    plStop();
    if (it && !wasLive && it.k === 'movie' && DET.it === it) { showScreen(DET); }
    else if (it && it.k === 'ep' && DET.it && DET.it.id === it.sid) { showScreen(DET); }
    else { showScreen(MAIN); }
  }
  PLAYER.enter = function () {};
  PLAYER.leave = function () { if (PL) { plStop(); } };

  /* ---------- TV en vivo ---------- */
  function playLive(ch, list, idx) {
    if (idx == null) { idx = 0; for (var i = 0; list && i < list.length; i++) { if (list[i].id === ch.id) { idx = i; } } }
    plNew(ch, { live: true, list: list || [ch], idx: idx, fmts: liveFormats(), fi: 0 });
    liveOpen();
  }
  function liveOpen() {
    PL.fmt = PL.fmts[PL.fi]; PL.url = liveUrl(PL.it, PL.fmt); PL.mode = 'direct';
    spin(true, 'Cargando ' + PL.it.name + '...'); hudBuild(); hudShow();
    plOpen(0);
  }
  function liveNext(why) {
    if (!PL) { return; }
    if (!PL.started && PL.fi < PL.fmts.length - 1) { PL.fi++; liveOpen(); return; }
    if (PL.started && (PL.retry || 0) < 3) { PL.retry = (PL.retry || 0) + 1; toast('Reconectando el canal...'); plOpen(0); return; }
    plFail('El canal no responde (' + why + '). Prueba otro canal o más tarde.');
  }
  function liveZap(d) {
    var n = PL.list.length; if (n < 2) { return; }
    var i = (PL.idx + d + n) % n, list = PL.list;
    playLive(list[i], list, i);
  }

  /* ---------- adelantar y retroceder ----------
     Mantener presionado acelera (10 s → 30 s → 1 min por paso). El salto se hace UNA vez, al soltar (0,8 s sin teclas):
     así la TV no recibe decenas de pedidos y el proveedor no se satura. */
  function seekStep(dir) {
    if (!PL || PL.live) { return; }
    var t = now(), d = dur();
    PL.held = t - (PL.lastKey || 0) < 300 ? (PL.held || 0) + 1 : 0; PL.lastKey = t;
    var step = PL.held > 25 ? 60 : PL.held > 8 ? 30 : 10;
    var base = PL.seekGoal != null ? PL.seekGoal : cur();
    var g = Math.max(0, base + dir * step);
    if (d) { g = Math.min(g, Math.max(0, d - 10)); }
    PL.seekGoal = g;
    hudShow(); barPaint();
    clearTimeout(PL.seekT);
    PL.seekT = setTimeout(seekCommit, 800);
  }
  function seekTo(s) { if (!PL || PL.live) { return; } PL.seekGoal = Math.max(0, s); clearTimeout(PL.seekT); seekCommit(); }
  function seekCommit() {
    if (!PL || PL.seekGoal == null) { return; }
    var g = PL.seekGoal;
    if (Math.abs(g - cur()) < 2) { PL.seekGoal = null; barPaint(); return; }
    PL.wantAt = g;
    histSave(PL.it, g, dur());
    if (PL.mode === 'svc' || !PL.started) { spin(true, '', true); plOpen(g); }
    else {
      PL.seekGoal = null; PL.nGoal = g;
      try { V.currentTime = Math.max(0, g - PL.base); } catch (e) {}
      spin(true, '', true);
    }
    barPaint();
  }
  function togglePause() {
    if (!V || PL.live) { return; }
    if (V.paused) { var p = V.play(); if (p && p['catch']) { p['catch'](function () {}); } } else { V.pause(); histSave(PL.it, cur(), dur()); }
    hudShow();
  }

  /* ---------- barra, botones y avisos ---------- */
  function hudBuild() {
    if (!PL) { return; }
    var it = PL.it, B = [];
    $('hudT').innerHTML = PL.live ? '<span id="liveTag">EN VIVO</span> ' + esc(it.name) : it.k === 'ep' ? esc(it.sname || '') + ' · T' + it.season + ':E' + it.num + ' · ' + esc(it.name) : esc(it.name);
    $('hudS').innerHTML = PL.live && PL.list.length > 1 ? 'Canal ' + (PL.idx + 1) + ' de ' + PL.list.length + '   ·   ▲ ▼ cambiar de canal' : '';
    cls($('bar'), 'hide', PL.live); cls($('tA'), 'hide', PL.live); cls($('tB'), 'hide', PL.live);
    if (!PL.live) { B.push({ id: 'pp', t: 'Pausa', ok: togglePause }); }
    if (!PL.live) { B.push({ id: 'au', t: 'Audio', ok: audMenu }); B.push({ id: 'sb', t: 'Subtítulos', ok: subMenu }); }
    if (!PL.live) { B.push({ id: 'st', t: 'Desde el inicio', ok: function () { seekTo(0); } }); }
    if (it.k === 'ep' && PL.series) { B.push({ id: 'nx', t: 'Siguiente capítulo', ok: function () { var n = nextEp(PL.it, PL.series); if (n) { playVod(n, PL.series, false); } else { toast('Es el último capítulo.'); } } }); }
    if (PL.live) { B.push({ id: 'fv', t: isFav(it) ? '✓ En Mi lista' : '＋ Mi lista', ok: function () { toast(favToggle(PL.it) ? 'Agregado a Mi lista' : 'Quitado de Mi lista'); hudBuild(); } }); }
    if (PL.live && PL.list.length > 1) { B.push({ id: 'cl', t: 'Canales', ok: chMenu }); }
    PL.B = B; PL.bf = Math.min(PL.bf, B.length - 1);
    var h = ''; for (var i = 0; i < B.length; i++) { h += '<div class="btn" data-i="' + i + '">' + esc(B[i].t) + '</div>'; }
    $('hudB').innerHTML = h;
    if (PL.live) { PL.zone = 'btns'; }
    btnPaint(); barPaint();
  }
  function btnPaint() {
    if (!PL) { return; }
    var b = $('hudB').childNodes;
    for (var i = 0; i < b.length; i++) {
      if (PL.B[i] && PL.B[i].id === 'pp') { b[i].innerHTML = V && V.paused ? '▶ Reproducir' : '❚❚ Pausa'; }
      cls(b[i], 'f', PL.zone === 'btns' && i === PL.bf);
    }
    cls($('bar'), 'f', PL.zone === 'bar');
  }
  function barPaint() {
    if (!PL || PL.live) { return; }
    var d = dur(), c = PL.seekGoal != null ? PL.seekGoal : cur(), p = d ? Math.min(100, c * 100 / d) : 0;
    $('barF').style.width = p + '%'; $('barK').style.left = p + '%';
    $('tA').innerHTML = (PL.seekGoal != null ? '<b>' + clock(c) + '</b>' : clock(c));
    $('tB').innerHTML = d ? clock(d) : '';
  }
  function hudShow() {
    if (!PL) { return; }
    PL.hud = true; $('hud').style.display = 'block'; cls($('pl'), 'hudon', true); barPaint(); btnPaint();
    clearTimeout(PL.hudT);
    PL.hudT = setTimeout(function () { if (PL && V && !V.paused && PL.seekGoal == null && !POP) { hudHide(); } }, 5000);
  }
  function hudHide() { if (!PL) { return; } PL.hud = false; $('hud').style.display = 'none'; cls($('pl'), 'hudon', false); }
  function chMenu() {
    var o = [], i;
    for (i = 0; i < PL.list.length; i++) { (function (i) { o.push({ t: (i + 1) + '. ' + PL.list[i].name, on: i === PL.idx, ok: function () { playLive(PL.list[i], PL.list, i); } }); }(i)); }
    popOpen('Canales', o, PL.idx);
  }

  /* ---------- idioma del audio: lo elige el usuario, nunca cambia solo ---------- */
  function audMenu() {
    if (!PL.tr.got) { toast('Los idiomas aparecen unos segundos después de que empieza el video.'); return; }
    var A = PL.tr.a, o = [], i;
    if (!A.length) { toast('Este video tiene un solo audio.'); return; }
    for (i = 0; i < A.length; i++) {
      (function (t, i) {
        var on = PL.aSel != null ? PL.aSel === (PL.mode === 'svc' ? t.n : i) : i === firstDef(A);
        o.push({ t: trackName(t, i, 'a') + (t.codec ? '  ·  ' + codecName(t.codec) : ''), on: on, ok: function () { setAudio(t, i); } });
      }(A[i], i));
    }
    popOpen('Audio', o, 0);
  }
  function firstDef(A) { for (var i = 0; i < A.length; i++) { if (A[i].def === 1) { return i; } } return 0; }
  function codecName(c) { return /AC3|EAC3/i.test(c) ? 'Dolby' : /DTS/i.test(c) ? 'DTS' : /AAC/i.test(c) ? 'AAC' : /OPUS/i.test(c) ? 'Opus' : /MPEG|MP3/i.test(c) ? 'MP3' : ''; }
  function setAudio(t, i) {
    if (PL.mode === 'svc') {
      /* el servicio deja solo ese audio para el chip y el video sigue desde el mismo punto */
      PL.aSel = t.n; toast('Audio: ' + trackName(t, i, 'a'));
      var at = cur(); PL.wantAt = at; spin(true, 'Cambiando el audio...'); plOpen(at);
      return;
    }
    PL.aSel = i;
    if (V && V.mediaId) {
      luna('luna://com.webos.media/selectTrack', { type: 'audio', index: i, mediaId: V.mediaId });
      var c = V.currentTime; setTimeout(function () { try { if (V) { V.currentTime = Math.max(0, c - 1); } } catch (e) {} }, 300);
    }
    toast('Audio: ' + trackName(t, i, 'a'));
  }

  /* ---------- subtítulos: los dibuja la app (el chip de webOS 2 no los muestra bien) ---------- */
  function subMenu() {
    var S = PL.tr.s || [], E = PL.ext || [], o = [{ t: 'Sin subtítulos', on: PL.sSel === -1, ok: function () { subOff(); } }], i;
    for (i = 0; i < S.length; i++) { (function (t, i) { o.push({ t: trackName(t, i, 's'), on: PL.sSel === 'm' + t.n, ok: function () { subMkv(t, i); } }); }(S[i], i)); }
    for (i = 0; i < E.length; i++) { (function (x, i) { o.push({ t: (trackName({ lang: x.lang }, i, 's') || 'Subtítulo') + ' (externo)', on: PL.sSel === 'x' + i, ok: function () { subExt(x, i); } }); }(E[i], i)); }
    if (o.length === 1 && !PL.tr.got && PL.mode === 'svc') { toast('Los subtítulos aparecen unos segundos después de que empieza el video.'); return; }
    if (o.length === 1) { toast('Este video no trae subtítulos de texto.'); return; }
    var sel = 0; for (i = 0; i < o.length; i++) { if (o[i].on) { sel = i; } }
    popOpen('Subtítulos', o, sel);
  }
  function subOff() { PL.sSel = -1; PL.cues = []; clearInterval(PL.subT); $('subs').innerHTML = ''; toast('Subtítulos apagados'); }
  /* subtítulo dentro del MKV: el servicio guarda los textos que van pasando hacia la TV */
  function subMkv(t, i) {
    PL.sSel = 'm' + t.n; PL.cues = []; PL.cueGot = {}; toast('Subtítulos: ' + trackName(t, i, 's'));
    clearInterval(PL.subT);
    var seq = PL.sSel, busy = false;
    function pull() {
      if (!PL || PL.sSel !== seq || busy) { return; }
      var c = cur(); busy = true;
      svcGet('/subs?u=' + encodeURIComponent(PL.url) + '&n=' + t.n + '&a=' + Math.floor(c - 10) + '&b=' + Math.ceil(c + 120), 5000, function (o) {
        busy = false;
        if (!PL || PL.sSel !== seq || !o || !o.cues) { return; }
        for (var j = 0; j < o.cues.length; j++) { var q = o.cues[j], tx = q.x != null ? q.x : q.t, k = q.s + '|' + tx; if (!PL.cueGot[k]) { PL.cueGot[k] = 1; PL.cues.push({ s: q.s, e: q.e, t: tx }); } }
        if (PL.cues.length > 600) { PL.cues = PL.cues.slice(-300); PL.cueGot = {}; }
        subTick();
      });
    }
    pull(); PL.subT = setInterval(pull, 2000);
  }
  /* subtítulo externo (.srt / .vtt) que da la lista */
  function subExt(x, i) {
    PL.sSel = 'x' + i; PL.cues = []; clearInterval(PL.subT); toast('Cargando subtítulos...');
    var seq = PL.sSel;
    http(x.url, 20000, function (txt) { if (!PL || PL.sSel !== seq) { return; } PL.cues = parseSrt(txt); toast(PL.cues.length ? 'Subtítulos activados' : 'El archivo de subtítulos está vacío.'); subTick(); },
      function (e) { if (PL && PL.sSel === seq) { toast('No se pudieron bajar los subtítulos (' + e + ').'); PL.sSel = -1; } });
  }
  function srtT(s) { var m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(s) || /(\d+):(\d+)[,.](\d+)/.exec(s); if (!m) { return 0; } return m.length === 5 ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000 : (+m[1]) * 60 + (+m[2]) + (+m[3]) / 1000; }
  function parseSrt(txt) {
    var o = [], b = String(txt || '').replace(/\r/g, '').split(/\n\s*\n/), i, l, m, j;
    for (i = 0; i < b.length; i++) {
      l = b[i].split('\n');
      for (j = 0; j < l.length; j++) {
        m = /([\d:.,]+)\s*-->\s*([\d:.,]+)/.exec(l[j]);
        if (m) { o.push({ s: srtT(m[1]), e: srtT(m[2]), t: l.slice(j + 1).join('\n') }); break; }
      }
    }
    return o;
  }
  function subText(t) {
    return esc(String(t || '').replace(/\{[^}]*\}/g, '').replace(/<[^>]+>/g, '')).replace(/\\N|\\n|\n/g, '<br>');
  }
  function subTick() {
    if (!PL || PL.sSel === -1 || !PL.cues.length) { if (PL && PL.subOn) { $('subs').innerHTML = ''; PL.subOn = ''; } return; }
    var c = cur(), L = PL.cues, out = [];
    for (var i = 0; i < L.length; i++) { if (L[i].s <= c && L[i].e >= c) { out.push(subText(L[i].t)); } }
    var h = out.length ? '<span>' + out.join('<br>') + '</span>' : '';
    if (h !== PL.subOn) { PL.subOn = h; $('subs').innerHTML = h; }
  }

  /* ---------- control remoto en el reproductor ---------- */
  PLAYER.key = function (k) {
    if (!PL) { showScreen(MAIN); return; }
    if (PL.err) {
      if (k === KEY.L && PL.ef > 0) { PL.ef--; } else if (k === KEY.R && PL.ef < PL.eb.length - 1) { PL.ef++; }
      else if (k === KEY.OK) { PL.eb[PL.ef].ok(); return; } else if (k === KEY.BACK || k === KEY.ESC) { plExit(); return; }
      errPaint(); return;
    }
    if (k === KEY.STOP) { plExit(); return; }
    if (k === KEY.BACK || k === KEY.ESC) { if (PL.hud && !PL.live) { hudHide(); } else if (PL.hud && PL.live) { hudHide(); } else { plExit(); } return; }
    if (k === KEY.PLAY || k === KEY.PAUSE || k === KEY.PP) { if (k === KEY.PLAY && V && !V.paused) { return; } togglePause(); return; }
    if (k === KEY.FF) { seekStep(1); return; }
    if (k === KEY.RW) { seekStep(-1); return; }
    if (PL.live && (k === KEY.CHU || k === KEY.CHD)) { liveZap(k === KEY.CHU ? -1 : 1); return; }
    if (!PL.hud) {
      if (PL.live && (k === KEY.U || k === KEY.D)) { liveZap(k === KEY.U ? -1 : 1); return; }
      /* con la línea de tiempo oculta, derecha/izquierda solo la muestran (para ver el minuto); recién la segunda pulsación adelanta o retrocede */
      if (!PL.live) { PL.zone = 'bar'; }
      hudShow(); return;
    }
    hudShow();
    if (PL.zone === 'bar') {
      if (k === KEY.L || k === KEY.R) { seekStep(k === KEY.R ? 1 : -1); return; }
      if (k === KEY.OK) { togglePause(); return; }
      if (k === KEY.D) { PL.zone = 'btns'; btnPaint(); }
      return;
    }
    if (k === KEY.L && PL.bf > 0) { PL.bf--; } else if (k === KEY.R && PL.bf < PL.B.length - 1) { PL.bf++; }
    else if (k === KEY.U && !PL.live) { PL.zone = 'bar'; }
    else if (k === KEY.OK && PL.B[PL.bf]) { PL.B[PL.bf].ok(); }
    btnPaint();
  };
