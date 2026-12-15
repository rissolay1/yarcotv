
  /* =====================================================================
     REPRODUCTOR
     - Un solo <video>. La TV (webOS 2) no informa readyState: todo se decide por eventos y por si el tiempo avanza.
     - Canales: enlace directo del proveedor (HLS o TS; si uno no abre se prueba el otro y se recuerda).
     - Peliculas y series: modo fluido (FFmpeg del servicio de la TV) o normal (directo, o por el proxy para MKV).
       En TV antiguas va primero el fluido. Si un modo no arranca, se prueba otra forma sola, sin quedarse cargando.
     - Idioma y subtitulos: SOLO cambian cuando el usuario elige, y solo en el video que esta viendo.
     ===================================================================== */
  var V = null, P = null, RET = null, lastClear = 0;
  function vEl() {
    if (V) { return V; }
    V = document.createElement('video'); V.id = 'vid'; V.setAttribute('preload', 'auto');
    document.body.insertBefore(V, document.body.firstChild);
    var evs = ['loadedmetadata', 'durationchange', 'canplay', 'playing', 'timeupdate', 'waiting', 'error', 'ended', 'pause', 'play', 'progress', 'seeked'];
    for (var i = 0; i < evs.length; i++) { (function (n) { V.addEventListener(n, function (e) { try { onV(n, e); } catch (er) { log('evento ' + n + ': ' + er); } }, false); }(evs[i])); }
    return V;
  }
  function mine() { return P && P.url && (V.src === P.url || V.currentSrc === P.url); }
  function vClear() {
    if (!V) { return; }
    try { V.pause(); } catch (e) {}
    if (V.getAttribute('src')) { V.removeAttribute('src'); lastClear = now(); }
    try { V.load(); } catch (e2) {}
  }
  /* TVs con navegador nuevo (Chrome 66 o mas): solo dejan iniciar un video con sonido justo despues de tocar el control.
     Como la pelicula se abre unos segundos despues del clic, la TV lo bloqueaba sin avisar y se quedaba cargando.
     Si la TV lo bloquea: se inicia en silencio (eso siempre se permite) y el sonido vuelve con la siguiente tecla. */
  function vPlay() {
    var mySeq = P ? P.seq : -1;
    try {
      var p = V.play();
      if (p && p.catch) {
        p.catch(function (e) {
          var nm = (e && e.name) || '';
          if (nm !== 'NotAllowedError' || !P || P.seq !== mySeq) { return; }
          P.blockN = (P.blockN || 0) + 1;
          log('la TV bloqueó el inicio con sonido: se inicia en silencio');
          V.muted = true; P.needUnmute = true;
          var p2; try { p2 = V.play(); } catch (e2) {}
          if (p2 && p2.then) { p2.then(function () { toast('Pulsa cualquier botón del control para activar el sonido', 8000); }, function (e3) { log('tampoco en silencio: ' + ((e3 && e3.name) || '')); }); }
        });
      }
    } catch (e) {}
  }
  /* con cualquier tecla o clic: se activa el sonido pendiente y el video queda habilitado para la proxima vez */
  var vUnlocked = false;
  function vGesture() {
    if (!V) { return; }
    if (P && P.needUnmute) { P.needUnmute = false; V.muted = false; if (V.paused) { vPlay(); } return; }
    if (!vUnlocked && !P && !V.getAttribute('src')) { vUnlocked = true; try { var q = V.play(); if (q && q.catch) { q.catch(function () {}); } } catch (e) {} }
  }
  document.addEventListener('keydown', vGesture, true);
  document.addEventListener('mousedown', vGesture, true);
  function vSet(url, seq) {
    /* en TVs antiguas, un video pesado (4K / HEVC) tarda en soltar el decodificador de imagen:
       si el nuevo se abre antes, suena pero se ve negro. Se libera el anterior y se espera un poco mas */
    var heavy = isLegacy() && P && !P.live && (V.videoWidth > 1920 || V.videoHeight > 1088 || P.heavy);
    if (heavy) { P.heavy = true; }
    if (typeof WT !== 'undefined' && WT.mid) { var om = WT.mid; WT.mid = null; try { luna('luna://com.webos.media/unload', { mediaId: om }, function () {}); } catch (eu) {} }
    vClear();
    var wait = Math.max(0, (heavy ? 1500 : 250) - (now() - lastClear));
    setTimeout(function () {
      if (!P || P.seq !== seq) { return; }
      V.style.display = 'block';
      if (!P.needUnmute) { V.muted = false; }
      V.src = url; P.url = V.src;
      try { V.load(); } catch (e) {}
      vPlay();
    }, wait);
  }

  /* ---------- enlaces ---------- */
  function directUrl(it, ext) {
    if (it.t === 'url') { return it.url; }
    var cred = enc(acct.user) + '/' + enc(acct.pass) + '/' + it.id;
    if (it.t === 'live') { return acct.host + '/live/' + cred + '.' + (ext || 'm3u8'); }
    if (it.t === 'movie') { return acct.host + '/movie/' + cred + '.' + (it.ext || 'mp4'); }
    return acct.host + '/series/' + cred + '.' + (it.ext || 'mp4');
  }
  function liveUrl(it, fmt) {
    if (it.t === 'url') { var u = it.url; if (/\.(m3u8|ts)(\?|$)/i.test(u)) { u = u.replace(/\.(m3u8|ts)(\?|$)/i, '.' + fmt + '$2'); } return u; }
    return directUrl(it, fmt);
  }
  function lfKey() { return 'yv_lf_' + (acct ? acct.host : ''); }
  function liveFmt() {
    var m = LS.get('yv_livefmt', 'auto'); if (m === 'm3u8' || m === 'ts') { return m; }
    var r = LS.get(lfKey(), ''); if (r === 'm3u8' || r === 'ts') { return r; }
    var al = (userInfo && userInfo.allowed_output_formats) || [];
    return (al.length && al.indexOf('m3u8') < 0 && al.indexOf('ts') >= 0) ? 'ts' : 'm3u8';
  }
  function isMkv(it) { if (P && P.it === it && P.notMkv) { return false; } return /^(mkv|webm)$/i.test(String((P && P.info && P.info.ext) || it.ext || '')); }
  /* enlace que se le pasa al servicio de la TV: si el archivo dice .mkv pero por dentro no lo es, se marca
     para que el servicio no lo trate como MKV (los servicios hasta la 2.1.7 se caian con esos archivos) */
  function svcUrl(it) { return directUrl(it) + (P && P.it === it && P.notMkv ? '#c=' + P.notMkv : ''); }
  /* formato real del archivo (se leen sus primeros bytes una vez y se recuerda) */
  function ctrKey(it) { return SRC + '|' + it.t + ':' + it.id; }
  /* por lista: cuantos .mkv resultaron ser MP4 (falsos) y cuantos MKV de verdad */
  function mkvStat() { return LS.get('yv_mkvst_' + SRC, { f: 0, r: 0 }); }
  function mkvLearn(c) { var m = mkvStat(); if (c === 'mkv') { m.r++; } else { m.f++; } LS.set('yv_mkvst_' + SRC, m); }
  function ctrSave(it, c) { var m = LS.get('yv_ctr', {}), n = 0, q; m[ctrKey(it)] = c; for (q in m) { if (m.hasOwnProperty(q)) { n++; } } if (n > 400) { m = {}; m[ctrKey(it)] = c; } LS.set('yv_ctr', m); }
  /* el servicio se cayo abriendo este .mkv por el proxy: se recuerda para no volver a usar ese camino */
  function pxDied(why, viaProxy) {
    log('el servicio de la TV no responde (' + why + '): se reinicia');
    PX.ok = false; PX.why = 'se reinicia'; pxRestart(); if (P) { P.pxWasDead = true; }
    if (P && !P.live && viaProxy && /^(mkv|webm)$/i.test(String(P.it.ext || '')) && !P.notMkv) { P.notMkv = 'x'; ctrSave(P.it, 'x'); mkvLearn('x'); }
  }
  function sniffCtr(it, cb) {
    var mem = LS.get('yv_ctr', {}), k = ctrKey(it);
    if (mem[k]) { cb(mem[k]); return; }
    /* cuando la lista ya es clara (3 o mas archivos iguales), no se gasta otra conexion en mirar */
    var st0 = mkvStat();
    if (st0.f >= 3 && st0.r === 0) { cb('x'); return; }
    if (st0.r >= 3 && st0.f === 0) { cb('mkv'); return; }
    var x = new XMLHttpRequest(), done = false, tm = 0;
    function end(c) {
      if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e) {}
      if (c !== '?') { ctrSave(it, c); mkvLearn(c); }
      /* sin respuesta: si en esta lista los .mkv suelen ser MP4, se toma como MP4 */
      else { var st = mkvStat(); if (st.f > 0 && st.r === 0) { c = 'x'; } }
      cb(c);
    }
    function look() {
      var t = ''; try { t = x.responseText || ''; } catch (e) { return; }
      if (t.length < 8) { return; }
      var b0 = t.charCodeAt(0) & 255, b1 = t.charCodeAt(1) & 255, b2 = t.charCodeAt(2) & 255, b3 = t.charCodeAt(3) & 255, ft = t.substr(4, 4);
      if (b0 === 0x1A && b1 === 0x45 && b2 === 0xDF && b3 === 0xA3) { end('mkv'); }
      else if (ft === 'ftyp' || ft === 'moov' || ft === 'mdat' || ft === 'free') { end('mp4'); }
      else if (b0 === 0x47) { end('ts'); }
      else { end('?'); }
    }
    try {
      x.open('GET', directUrl(it), true);
      try { x.overrideMimeType('text/plain; charset=x-user-defined'); } catch (e1) {}
      /* sin cabecera Range: asi no hace falta permiso previo (CORS) y se corta al llegar los primeros bytes */
      x.onreadystatechange = function () { if (x.readyState >= 3) { look(); } if (x.readyState === 4 && !done) { end('?'); } };
      x.onerror = function () { end('?'); };
      x.send(null);
    } catch (e3) { end('?'); return; }
    tm = setTimeout(function () { end('?'); }, 4000);
  }
  var BAD_OLD = /^(ac3|eac3|e-ac-3|dts|truehd|mlp|opus|vorbis|flac|pcm)/, BAD_OLD_MKV = /^(eac3|e-ac-3|truehd|mlp|opus)/, BAD_NEW = /^(dts|truehd|mlp|opus|vorbis|flac)/;
  function audioBad(it, info) {
    var c = String((info && info.acodec) || it.acodec || '').toLowerCase(); if (!c) { return false; }
    if (!isLegacy()) { return BAD_NEW.test(c); }
    return isMkv(it) ? BAD_OLD_MKV.test(c) : BAD_OLD.test(c);
  }
  function firstMode(it, info) {
    if (isLiveIt(it) || !flAvail()) { return 'normal'; }
    var g = LS.get('yv_mode', 'auto');
    if (g === 'fluido') { return 'fluido'; }
    if (g === 'normal') { return 'normal'; }
    if (isLegacy() || audioBad(it, info)) { return 'fluido'; }
    return 'normal';
  }
  function firstRoute(it) { return (isMkv(it) && PX.ok) ? 'proxy' : 'direct'; }

  /* ---------- entrar y salir de la pantalla del video ---------- */
  var PLS = { key: function (k) { return plKey(k); } };
  function enterPlayer() {
    if (SCR === PLS) { return; }
    RET = { scr: SCR === DETS ? 'det' : 'main', view: VIEWID };
    if (VIEW && VIEW.leave) { VIEW.leave(); } VIEW = null; $('vw').innerHTML = '';
    if (RET.scr === 'det') { $('sDet').innerHTML = ''; }
    while (OVER.length) { OVER[OVER.length - 1].close(); }
    $('pop').style.display = 'none';
    addC($('app'), 'play'); show('sPl'); SCR = PLS;
    vEl();
  }
  function stopCur() {
    clearTimeout(TRK.t); TRK.at = -1; TRK.why = '';
    if (!P) { return; }
    savePos();
    clearTimeout(P.wdT); clearTimeout(P.uiT); clearTimeout(P.scrubT); clearTimeout(P.zapT); clearTimeout(P.nextT);
    P.seq++; P.dead = true;
    if (WT.mid) { try { luna('luna://com.webos.media/unload', { mediaId: WT.mid }, function () {}); } catch (e) {} }
    wtReset(); vClear(); cueReset();
  }
  function exitPlayer() {
    var it = P && P.it, idx = P && P.idx, wasLive = P && P.live;
    stopCur(); P = null; sideClose(); msgHide();
    V.style.display = 'none';
    remC($('app'), 'play');
    if (wasLive && XS.live) { XS.live.gi = idx; }
    if (RET && RET.scr === 'det' && DET) {
      if (it && it.t === 'episode' && DET.info && DET.it.t === 'series' && it.ser && String(it.ser.id) === String(DET.it.id)) {
        var si = DET.info.seasons.indexOf(String(it.season)); if (si >= 0) { DET.si = si; DET.ei = idx; DET.zone = 'eps'; }
      }
      openDetail(DET.it, true);
    } else { enterMain(RET ? RET.view : 'home'); }
  }
  function newP(it, list, idx, live) {
    return { it: it, list: list || [it], idx: idx || 0, live: live, seq: 0, mode: 'normal', route: 'direct', fmt: 'm3u8', a: -1, sk: null, lsub: -1,
      off: 0, dur: 0, opening: null, seekP: null, scrub: null, ui: true, zone: 'bar', bi: 0, tried: {}, stallN: 0, lastCT: -1, progAt: now(),
      posT: 0, flInfo: null, subsInfo: null, fsb: -1, cues: [], cueO: 0, cueT: -1, cueShown: '', info: null, url: '', userPause: false, pauseAt: 0, endN: 0 };
  }
  function savePos() {
    if (!P || P.live || P.opening && !P.played) { return; }
    var c = ct(), d = durOf();
    if (c > 5) { setPos(P.it, c, d); }
  }

  /* ---------- abrir pelicula o episodio ---------- */
  function playVod(it, list, idx, startAt) {
    if (!acct || !it) { return; }
    if (SCR === PLS) { stopCur(); } else { enterPlayer(); }
    msgHide(); sideClose();
    P = newP(it, list, idx, false);
    if (it.t === 'episode' && it.ser) {
      LS.set(lastKey(it.ser.id), { s: it.season, e: it.epnum });
      addHist({ t: 'series', id: it.ser.id, name: it.ser.name, icon: it.ser.icon, backdrop: it.ser.backdrop });
      $('plTitle').textContent = titleOf(it.ser.name);
      $('plSub').textContent = 'T' + it.season + ':E' + it.epnum + (epTitle(it) ? '  ·  ' + epTitle(it) : '');
      P.dur = it.dur || 0;
    } else {
      addHist(it);
      $('plTitle').textContent = titleOf(it.name);
      $('plSub').textContent = yearOf(it.name);
    }
    $('plLive').style.display = 'none'; $('plBot').style.display = 'block'; $('plTop').style.display = 'block'; $('plNext').style.display = 'none';
    uiShow(); spin(true, 'Cargando…'); paintBar();
    var me = P, started = false;
    function go(info) {
      if (started || P !== me) { return; } started = true;
      if (info) { P.info = info; if (info.dur > 60) { P.dur = info.dur; } }
      if (P.notMkv) { log(P.notMkv === 'x' ? 'este .mkv no pasa por el servicio (antes lo hizo caer)' : 'el archivo dice .mkv pero es ' + P.notMkv + ': no pasa por el servicio'); }
      P.mode = firstMode(it, info); P.route = firstRoute(it);
      P.tried[P.mode === 'fluido' ? 'fluido' : P.route] = 1;
      log('abrir ' + it.t + ' ' + (it.ext || '') + ' audio:' + ((info && info.acodec) || it.acodec || '?') + ' -> ' + P.mode + (P.mode === 'normal' ? '/' + P.route : '') + (startAt > 3 ? ' desde ' + fmtTime(startAt) : ''));
      buildBtns();
      openAt(startAt || 0, 'inicio');
    }
    pxEnsure(me, function () {
    if (P !== me) { return; }
    var want = 1 + (it.t === 'movie' && !acct.m3u ? 1 : 0), got = 0, inf0 = null;
    function part(info) { if (info) { inf0 = info; } if (++got >= want) { go(inf0); } }
    /* archivos .mkv: antes de usar el servicio se confirma que de verdad sean MKV */
    if (/^(mkv|webm)$/i.test(String(it.ext || '')) && PX.ok && !acct.m3u) { sniffCtr(it, function (c) { if (P === me && (c === 'mp4' || c === 'ts' || c === 'x')) { P.notMkv = c; } part(null); }); }
    else { part(null); }
    if (it.t === 'movie' && !acct.m3u) { vodInfo(it.id, part, function () { part(null); }); }
    setTimeout(function () { go(inf0 || (it.t === 'movie' ? INFO['m' + it.id] || null : null)); }, 4500);
    });
  }
  /* antes de abrir: la TV puede haber detenido el servicio de YarcoTV (por estar sin uso);
     si no responde se vuelve a arrancar y se espera hasta 12 s, asi la pelicula no falla por eso */
  function pxEnsure(me, cb) {
    if (!window.RT_PX_TEST && typeof PalmServiceBridge === 'undefined') { cb(); return; }
    if (!PX.port) { PX.port = 9198; }
    xhr(pxBase() + '/ping', 1500, function (t) {
      if (t === 'ok' && !PX.ok) { PX.ok = true; PX.why = 'listo'; log('servicio listo v' + PX.ver); ffCheck(0); }
      cb();
    }, function () {
      if (P !== me) { return; }
      if (PX.ok || PX.why !== 'se reinicia') { log('el servicio de la TV estaba detenido: se vuelve a arrancar'); }
      PX.ok = false; PX.why = 'se reinicia'; pxRestart();
      spinTx('Iniciando el servicio de la TV…');
      var n = 0;
      (function waitOk() {
        if (P !== me) { return; }
        if (PX.ok) { log('servicio listo para abrir'); setTimeout(cb, PX.ffOk == null ? 1500 : 0); return; }
        if (++n > 24) { log('el servicio no arrancó: se abre sin él'); cb(); return; }
        setTimeout(waitOk, 500);
      })();
    });
  }

  /* ---------- abrir un canal ---------- */
  function playLive(it, list, idx) {
    if (!acct || !it) { return; }
    if (SCR === PLS) { stopCur(); } else { enterPlayer(); }
    msgHide(); sideClose();
    P = newP(it, list, idx, true);
    $('plTop').style.display = 'none'; $('plBot').style.display = 'none'; $('plNext').style.display = 'none'; $('plLive').style.display = 'block';
    liveStart();
  }
  function liveStart() {
    P.fmt = liveFmt(); P.fmtTried = false; P.stallN = 0; P.tried = {};
    liveInfo(true);
    openAt(0, 'canal');
  }
  function liveInfo(show) {
    var it = P.it, b = $('plLive'), ic = img(it.icon, 'card');
    b.innerHTML = '<div class="lvLogo">' + (ic ? '<div style="background-image:' + esc(cssUrl(ic)) + '"></div>' : '') + '</div>' +
      '<div class="lvNum">' + esc(it.num || (P.idx + 1)) + (isFav(it) ? '   ★' : '') + '</div><div class="lvName">' + esc(it.name) + '</div>' +
      '<div class="lvNow"></div><div class="lvNext"></div><div class="lvHint">▲▼ cambiar canal   ·   OK lista de canales</div>';
    var me = it;
    epgShort(it, function (l) {
      if (!P || P.it !== me || !l) { return; }
      var t = now() / 1000, a = l[0], n = l[1], nw = b.querySelector('.lvNow'), nx = b.querySelector('.lvNext');
      if (a && nw) { var pc = a.s < t ? clamp((t - a.s) / (a.e - a.s), 0, 1) : 0; nw.innerHTML = '<b>' + esc(a.title) + '</b><span class="lvBar"><div style="width:' + Math.round(pc * 100) + '%"></div></span>' + esc(hm(a.s) + ' – ' + hm(a.e)); }
      if (n && nx) { nx.textContent = 'Después: ' + n.title + '  ·  ' + hm(n.s); }
    });
    if (show) { uiShow(); }
  }
  function zap(d) {
    var n = P.list.length; if (n < 2) { return; }
    stopCur(); P.dead = false;
    P.idx = (P.idx + d + n) % n; P.it = P.list[P.idx];
    liveInfo(true); spin(true, '');
    clearTimeout(P.zapT);
    var me = P;
    P.zapT = setTimeout(function () { if (P === me) { liveStart(); } }, 550);
  }

  /* ---------- abrir en un minuto ---------- */
  function openAt(t, why) {
    if (!P) { return; }
    clearTimeout(TRK.t); TRK.at = -1; TRK.why = '';
    P.seq++; var seq = P.seq, it = P.it, url;
    clearTimeout(P.wdT);
    cueReset();
    P.opening = { t: t, at: now(), why: why }; P.gotData = false; P.pst = null; P.stAt = 0; P.played = P.played || false; P.lastCT = -1; P.progAt = now(); P.seekTo = 0; P.seekDone = false; P.seekP = null; P.dead = false;
    msgHide();
    spin(true, why === 'inicio' || why === 'canal' ? 'Cargando…' : (why === 'otra' ? 'Probando otra forma de abrir el video…' : (why === 'reconectar' ? 'Reconectando…' : '')));
    if (P.live) { url = liveUrl(it, P.fmt); P.off = 0; }
    else if (P.mode === 'fluido') {
      P.off = Math.max(0, Math.floor(t));
      url = pxBase() + '/fl?u=' + enc(directUrl(it)) + '&t=' + P.off + '&a=' + (P.a >= 0 ? P.a : 0) + '&f=mp4' + (flSubOk() && P.fsb >= 0 ? '&s=' + P.fsb : '');
    } else {
      P.off = 0; P.seekTo = t > 3 ? t : 0;
      url = P.route === 'proxy' ? pxBase() + '/v?u=' + enc(svcUrl(it)) + (isMkv(it) ? '&sk=' + (P.sk == null ? -1 : P.sk) : '') : directUrl(it);
    }
    log((P.live ? 'canal ' + P.fmt : P.mode + (P.mode === 'normal' ? '/' + P.route : '')) + ' (' + why + ')' + (t > 3 ? ' en ' + fmtTime(t) : ''));
    vSet(url, seq);
    wtWatch(seq);
    P.wdT = setTimeout(function () { wd(seq); }, 1000);
    paintBar(); buildBtns();
  }
  /* todo empezo bien */
  function opened() {
    var o = P.opening; P.opening = null; P.played = true; P.progAt = now(); P.okAt = now();
    if (!P.live) {
      var bseq = P.seq;
      setTimeout(function () {
        if (!P || P.seq !== bseq || P.opening) { return; }
        if (V.videoWidth > 0) { P.vwSeen = true; P.blackTry = false; if (V.videoWidth > 1920 || V.videoHeight > 1088) { P.heavy = true; } return; }
        /* antes se veia la imagen y ahora no: se vuelve a abrir una vez, con mas espera */
        if (P.vwSeen && !P.blackTry) { P.blackTry = true; P.heavy = true; log('sin imagen tras reabrir: se abre de nuevo'); openAt(ct(), 'reconectar'); }
      }, 4000);
    }
    spin(false);
    log('reproduciendo (' + Math.round((now() - o.at) / 100) / 10 + ' s)');
    if (P.live) { if (LS.get('yv_livefmt', 'auto') === 'auto') { LS.set(lfKey(), P.fmt); } P.uiT2 = setTimeout(function () { if (P && P.live && !sideIsOpen()) { uiHide(); } }, 4000); }
    else { if (P.mode === 'normal' && WT.aPend >= 0) { wtAudioNow(P.seq); } if (P.mode === 'fluido' && P.fsb >= 0 && flSubOk()) { cuePoll(P.seq); } if (P.mode === 'fluido' && !P.flInfo) { flInfoGet(0); } if (isMkv(P.it) && PX.ok && !P.subsInfo) { subsInfoGet(0); } }
    buildBtns();
  }
  /* no arranco: probar otra forma */
  function flOk0() { return PX.ver >= 5 && PX.ffOk !== false; }
  function fail(why) {
    if (!P) { return; }
    var t = P.opening ? P.opening.t : ct();
    log('no abrio: ' + why);
    if (!P.live) { (P.hist = P.hist || []).push((P.mode === 'fluido' ? 'fluido' : 'normal/' + P.route) + ': ' + why); }
    P.opening = null; P.seekP = null;
    if (P.live) {
      if (!P.fmtTried && LS.get('yv_livefmt', 'auto') === 'auto') { P.fmtTried = true; P.fmt = P.fmt === 'm3u8' ? 'ts' : 'm3u8'; openAt(0, 'otra'); return; }
      spin(false); vClear();
      msgShow('Este canal no abrió', 'El proveedor no entregó la señal. Puede estar caído en este momento. Prueba de nuevo o elige otro canal.',
        [['Reintentar', function () { liveStart(); }], ['Lista de canales', function () { chanSide(); }], ['Volver', exitPlayer]]);
      return;
    }
    /* fallo algo que pasa por el servicio de la TV: se revisa si sigue vivo */
    if (PX.ok && (P.mode === 'fluido' || P.route === 'proxy')) { var fseq = P.seq, viaPx = P.mode === 'normal' && P.route === 'proxy'; xhr(pxBase() + '/ping', 2500, function () {}, function () { if (P && P.seq >= fseq && PX.ok) { pxDied('al fallar el video', viaPx); } }); }
    if (P.mode === 'normal') {
      var subs = P.sk != null && P.sk >= 0;
      if (P.route === 'direct' && PX.ok && !P.tried.proxy && !P.notMkv) { P.tried.proxy = 1; P.route = 'proxy'; openAt(t, 'otra'); return; }
      if (P.route === 'proxy' && !P.tried.direct && !subs) { P.tried.direct = 1; P.route = 'direct'; openAt(t, 'otra'); return; }
      if (flAvail() && !P.tried.fluido) {
        P.tried.fluido = 1; P.mode = 'fluido';
        if (subs) { P.sk = null; toast('Esta TV no pudo abrir el video con esos subtítulos. Sigue sin subtítulos.', 6000); }
        openAt(t, 'otra'); return;
      }
    } else if (!P.tried.normal && !P.tried.proxy && !P.tried.direct) {
      P.tried.normal = 1; P.mode = 'normal'; P.route = firstRoute(P.it); P.tried[P.route] = 1; openAt(t, 'otra'); return;
    }
    /* el servicio se esta reiniciando: se espera hasta 20 s para probar el modo fluido antes de rendirse */
    /* (si fluido ya se probo y el servicio se cayo en medio, se le da una segunda oportunidad) */
    if (!P.waitPx && flOk0() && ((!PX.ok && PX.why === 'se reinicia') || (PX.ok && P.pxWasDead))) {
      P.waitPx = true; P.seq++; var wseq = P.seq, wn = 0, me2 = P; /* el vigilante anterior se detiene */
      spin(true, 'Reiniciando el servicio de la TV…');
      (function waitPx() {
        if (P !== me2 || P.seq !== wseq) { return; }
        if (flAvail()) { P.tried.fluido = 1; P.mode = 'fluido'; log('servicio de nuevo listo: se prueba fluido'); openAt(t, 'otra'); return; }
        if (++wn > 20) { fail('el servicio de la TV no volvió'); return; }
        setTimeout(waitPx, 1000);
      })();
      return;
    }
    spin(false); vClear();
    var hs = (P.hist || []).join(' | '), tvSide = /error 4|servicio/.test(hs);
    /* ningun camino recibio datos: el problema es la conexion entre esta TV y el proveedor */
    var noNet = !tvSide && /no empezó|no envió datos/.test(hs);
    msgShow('No se pudo reproducir', !PX.ok ? 'La TV no pudo abrir este video y el servicio de YarcoTV no responde. Apaga y prende la TV; si sigue igual, vuelve a instalar YarcoTV.' :
      (noNet ? 'No llegaron datos del proveedor a esta TV por ningún camino. Prueba otra película o de nuevo en un momento; si en el celular con el mismo wifi funciona, mándame foto de este aviso.' :
      ((tvSide ? 'La TV no pudo abrir este video.' : 'El proveedor no entregó este video.') + ' Prueba de nuevo en un momento.')),
      '<div style="margin-top:14px;font-size:80%;opacity:.8;line-height:1.5">Detalle (' + esc(VERSION) + ' · webOS ' + (webosMajor() || '?') + ' / ' + esc(String(devInfo().modelName || '') + ' ' + ((/Chrome\/\d+/.exec(navigator.userAgent || '') || /AppleWebKit\/\d+/.exec(navigator.userAgent || '') || ['?'])[0])) + (P.blockN ? ' / bloqueos ' + P.blockN : '') + (isLegacy() ? ' · TV antigua' : '') +
      ' · servicio: ' + esc(PX.ok ? 'listo v' + PX.ver : PX.why) + ' · fluido: ' + (flAvail() ? 'sí' : 'no') + '):<br>' + esc((P.hist || [why]).join(' → ')) + '<span class="pxlog"></span></div>',
      [['Reintentar', function () { P.tried = {}; P.waitPx = false; P.pxWasDead = false; P.hist = []; P.mode = firstMode(P.it, P.info); P.route = firstRoute(P.it); P.tried[P.mode === 'fluido' ? 'fluido' : P.route] = 1; openAt(t, 'inicio'); }],
        ['Volver', exitPlayer]]);
    /* lo que respondio el proveedor segun el servicio de la TV (codigos y tiempos), para saber donde falla */
    if (PX.ok) {
      var mseq = P.seq;
      xhr(pxBase() + '/log', 2000, function (txt) {
        if (!P || P.seq !== mseq) { return; }
        var ls = String(txt || '').split('\n'), out = [], i;
        for (i = ls.length - 1; i >= 0 && out.length < 4; i--) { if (/->|reintento|error|proveedor|cortad|ffmpeg|no responde/i.test(ls[i])) { out.unshift(ls[i].replace(/^[\d.]+s\s*/, '')); } }
        var box = $('plMsg').querySelector('.pxlog');
        if (out.length && box) { box.innerHTML = '<br>Servicio: ' + esc(out.join(' · ')); }
      }, function () {});
    }
  }
  /* vigilante: cada segundo mira si el video avanza */
  function wd(seq) {
    if (!P || P.seq !== seq) { return; }
    var t = now();
    if (P.opening) {
      var o = P.opening, el = t - o.at, lim = P.live ? 16000 : (P.mode === 'fluido' ? 42000 : 25000);
      if (!P.live && P.mode === 'normal' && P.route === 'proxy') {
        if (el - (P.stAt || 0) > 2000) { P.stAt = el; xhr(pxBase() + '/state', 1500, function (x) { try { P.pst = JSON.parse(x); } catch (e) {} }, function () {}); }
        if (P.pst && P.pst.dataAgo >= 0 && P.pst.dataAgo < 4000 && el < 70000) { lim = Math.max(lim, el + 3000); }
      }
      if (!P.live && !P.gotData && P.route === 'direct' && P.mode === 'normal' && el > 15000) { fail('el proveedor no envió datos en ' + Math.round(el / 1000) + ' s'); return; }
      /* el servicio de la TV dejo de responder: se sigue sin el (conexion directa) y se vuelve a arrancar */
      if (!P.live && (P.mode === 'fluido' || P.route === 'proxy') && !P.gotData && el > 7000 && P.pxChk !== seq) {
        P.pxChk = seq; var wasPx = P.mode === 'normal' && P.route === 'proxy';
        xhr(pxBase() + '/ping', 2500, function () {}, function () {
          if (!P || P.seq !== seq) { return; }
          pxDied('al abrir', wasPx); log('se abre directo');
          P.mode = 'normal'; P.route = 'direct'; P.tried.direct = 1; P.tried.fluido = 1; P.tried.proxy = 1; openAt(P.opening ? P.opening.t : ct(), 'otra');
        });
      }
      if (el > lim) { fail('no empezó en ' + Math.round(el / 1000) + ' s'); return; }
      if (el > 9000) { spinTx(P.live ? 'El canal tarda en responder…' : 'Cargando… puede tardar unos segundos'); }
    } else if (P.seekP) {
      if (t - P.seekP.at > 15000) { var st = P.seekP.t; P.seekP = null; log('salto sin avance: se reabre'); openAt(st, 'salto'); return; }
    } else if (!V.paused && !P.userPause && P.played) {
      if (t - P.progAt > (P.live ? 12000 : 25000)) {
        P.stallN++;
        log('sin avance ' + Math.round((t - P.progAt) / 1000) + ' s (' + P.stallN + ')');
        if (P.live) { if (P.stallN <= 6) { openAt(0, 'reconectar'); } else { fail('el canal se cortó'); } return; }
        if (P.stallN <= 3) { openAt(ct(), 'reconectar'); } else { fail('el video se detuvo'); }
        return;
      }
      if (P.stallN && t - P.progAt < 2000 && t - (P.okAt || 0) > 90000) { P.stallN = 0; }
    }
    P.wdT = setTimeout(function () { wd(seq); }, 1000);
  }
  /* eventos del video */
  function onV(n, e) {
    if (!P || P.dead || !mine()) { return; }
    var c = V.currentTime || 0;
    if (n === 'progress' || n === 'loadedmetadata') { P.gotData = true; }
    if (n === 'loadedmetadata' || n === 'durationchange' || n === 'canplay') { P.gotData = true; applySeek(); if (n === 'durationchange') { paintBar(); } return; }
    if (n === 'timeupdate') {
      if (P.opening) {
        if (P.seekTo && !P.seekDone) { applySeek(); P.lastCT = -1; return; }
        if (P.seekTo && P.seekDone && c < P.seekTo - 40 && !P.seekRetry) { P.seekRetry = true; try { V.currentTime = P.seekTo; } catch (er) {} P.lastCT = -1; return; }
        if (P.lastCT >= 0 && c > P.lastCT + 0.15 && !V.seeking) { opened(); }
        P.lastCT = c; return;
      }
      if (P.seekP) {
        if (Math.abs(c - P.seekP.t) < 25 && P.lastCT >= 0 && c > P.lastCT + 0.1 && !V.seeking) { P.seekP = null; spin(false); }
        P.lastCT = c; return;
      }
      if (c !== P.lastCT) { P.progAt = now(); if (P.spinOn && c > P.lastCT) { spin(false); } }
      P.lastCT = c;
      if (!P.live) {
        if (now() - P.posT > 10000 && ct() > 5) { P.posT = now(); savePos(); }
        if (P.ui) { paintBar(); }
        cuePaint();
        nextCard();
      }
      return;
    }
    if (n === 'waiting') { if (!P.opening && !P.seekP && P.played) { spin(true, ''); } return; }
    if (n === 'playing') { if (!P.opening && !P.seekP) { spin(false); } paintPP(); return; }
    if (n === 'pause' || n === 'play') { paintPP(); return; }
    if (n === 'error') {
      var code = V.error ? V.error.code : 0;
      log('error del video ' + code);
      if (P.opening) { fail('error ' + code); return; }
      if (P.live) { P.stallN++; if (P.stallN <= 6) { openAt(0, 'reconectar'); } else { fail('el canal se cortó'); } return; }
      P.stallN++; if (P.stallN <= 3) { openAt(ct(), 'reconectar'); } else { fail('error ' + code); }
      return;
    }
    if (n === 'ended') { onEnded(); }
  }
  /* modo normal empezando en un minuto: se salta en cuanto la TV conoce el video */
  function applySeek() {
    if (!P.opening || !P.seekTo || P.seekDone) { return; }
    P.seekDone = true;
    try { V.currentTime = P.seekTo; log('salto inicial a ' + fmtTime(P.seekTo)); } catch (e) { P.seekDone = false; }
  }
  function onEnded() {
    if (P.live) { P.stallN++; openAt(0, 'reconectar'); return; }
    var d = durOf(), c = ct();
    if (d > 300 && c < d - 120 && P.endN < 3) { P.endN++; log('terminó antes de tiempo en ' + fmtTime(c) + ': se sigue'); openAt(c, 'reconectar'); return; }
    setPos(P.it, 0, d);
    var nx = nextIt();
    if (P.it.t === 'episode' && P.it.ser) { if (nx) { LS.set(lastKey(P.it.ser.id), { s: nx.season, e: nx.epnum }); } }
    if (nx) { nextCount(5); return; }
    if (P.it.t === 'episode' && P.it.ser) { remHist({ t: 'series', id: P.it.ser.id }); } else { remHist(P.it); }
    exitPlayer();
  }

  /* ---------- tiempo, duracion y barra ---------- */
  function ct() {
    if (!P) { return 0; }
    if (P.scrub) { return P.scrub.t; }
    if (P.opening) { return P.opening.t; }
    if (P.seekP) { return P.seekP.t; }
    var c = V ? (V.currentTime || 0) : 0;
    return P.mode === 'fluido' ? P.off + c : c;
  }
  function durOf() {
    if (!P || P.live) { return 0; }
    var d = V ? V.duration : 0;
    if (P.mode === 'normal' && d && isFinite(d) && d > 60) { return d; }
    if (P.dur > 60) { return P.dur; }
    if (P.flInfo && P.flInfo.dur > 60) { return P.flInfo.dur; }
    return getDur(P.it) || 0;
  }
  function paintBar() {
    if (!P || P.live) { return; }
    var d = durOf(), t = ct(), W = 1720, fr = d > 0 ? clamp(t / d, 0, 1) : 0;
    setTf($('plFill'), 'scaleX(' + fr.toFixed(4) + ')');
    setTf($('plKnob'), 'translate3d(' + Math.round(fr * W) + 'px,0,0)');
    var bw = 0;
    if (!P.opening && !P.scrub) { try { var b = V.buffered, off = P.mode === 'fluido' ? P.off : 0; for (var i = 0; i < b.length; i++) { if (b.start(i) + off <= t + 2) { bw = Math.max(bw, b.end(i) + off); } } } catch (e) {} }
    setTf($('plBuf'), 'scaleX(' + (d > 0 ? clamp(bw / d, 0, 1) : 0).toFixed(3) + ')');
    setTx($('plT1'), fmtTime(t));
    setTx($('plT2'), d ? '-' + fmtTime(Math.max(0, d - t)) : '');
    var tip = $('plTip'), bar = $('plBar');
    togC(bar, 'sk', !!P.scrub || (P.ui && P.zone === 'bar'));
    if (P.scrub) { tip.style.display = 'block'; tip.textContent = fmtTime(t); tip.style.left = clamp(Math.round(fr * W) - 100, -40, W - 160) + 'px'; }
    else { tip.style.display = 'none'; }
  }
  function inBuf(t) { try { var b = V.buffered; for (var i = 0; i < b.length; i++) { if (t >= b.start(i) && t <= b.end(i) - 2) { return true; } } } catch (e) {} return false; }
  function seekTo(t) {
    var d = durOf(); t = clamp(t, 0, d > 0 ? Math.max(0, d - 3) : t);
    P.endN = 0;
    if (P.mode === 'fluido' || P.opening) { openAt(t, 'salto'); return; }
    if (inBuf(t)) { try { V.currentTime = t; } catch (e) {} paintBar(); return; }
    P.seekP = { t: t, at: now() }; P.lastCT = -1;
    spin(true, '');
    try { V.currentTime = t; } catch (e2) { P.seekP = null; openAt(t, 'salto'); }
    paintBar();
  }
  /* adelantar / retroceder: cada pulsacion suma; al soltar se va a ese minuto (una sola vez) */
  function scrubStep(dir, big) {
    if (P.live) { return; }
    if (!P.scrub) { P.scrub = { t: ct(), n: 0 }; }
    P.scrub.n++;
    var step = big ? 30 : (P.scrub.n < 4 ? 10 : (P.scrub.n < 10 ? 30 : 60)), d = durOf();
    P.scrub.t = clamp(P.scrub.t + dir * step, 0, d > 0 ? d - 5 : P.scrub.t + dir * step + 1e9);
    paintBar();
    clearTimeout(P.scrubT);
    P.scrubT = setTimeout(scrubCommit, 900);
  }
  function scrubCommit() { if (!P || !P.scrub) { return; } clearTimeout(P.scrubT); var t = P.scrub.t; P.scrub = null; seekTo(t); }
  function togglePlay() {
    if (!P || P.opening) { return; }
    if (V.paused) {
      P.userPause = false;
      if (P.mode === 'fluido' && P.pauseAt && now() - P.pauseAt > 45000) { openAt(ct(), 'reanudar'); }
      else { vPlay(); P.progAt = now(); }
    } else { P.userPause = true; P.pauseAt = now(); try { V.pause(); } catch (e) {} savePos(); }
    paintPP(); uiShow();
  }

  /* ---------- interfaz del reproductor ---------- */
  var plSpinT = 0;
  function spin(on, tx) {
    if (!P) { return; }
    P.spinOn = on; clearTimeout(plSpinT);
    if (on) { $('plSpin').style.display = 'block'; if (tx != null) { spinTx(tx); } }
    else { $('plSpin').style.display = 'none'; }
  }
  function spinTx(t) { setTx($('plSpinTx'), t); }
  function uiShow() {
    if (!P) { return; }
    P.ui = true; remC($('sPl'), 'ui0');
    clearTimeout(P.uiT); clearTimeout(P.uiT2);
    P.uiT = setTimeout(uiAuto, P.live ? 5000 : 5500);
    if (!P.live) { paintBar(); paintBtns(); }
  }
  function uiHide() { if (!P) { return; } P.ui = false; P.zone = 'bar'; addC($('sPl'), 'ui0'); paintBtns(); paintBar(); }
  function uiAuto() {
    if (!P) { return; }
    if (!P.live && (V.paused || P.scrub || P.opening || sideIsOpen() || msgIsOpen())) { P.uiT = setTimeout(uiAuto, 3000); return; }
    if (P.live && sideIsOpen()) { P.uiT = setTimeout(uiAuto, 3000); return; }
    uiHide();
  }
  function nextIt() { return (P && !P.live && P.it.t === 'episode' && P.idx + 1 < P.list.length) ? P.list[P.idx + 1] : null; }
  function buildBtns() {
    if (!P || P.live) { return; }
    var b = [];
    b.push({ id: 'pp', ic: IC.pause, l: 'Pausa', a: togglePlay });
    b.push({ ic: IC.subs, l: 'Audio y subtítulos', a: openTracks });
    if (nextIt()) { b.push({ ic: IC.next, l: 'Siguiente episodio', a: playNext }); }
    if (P.it.t === 'episode' && P.list.length > 1) { b.push({ ic: IC.lines, l: 'Episodios', a: epSide }); }
    if (flAvail()) { b.push({ id: 'fl', ic: IC.bolt, l: 'Modo fluido', a: toggleMode }); }
    b.push({ ic: IC.restart, l: 'Desde el inicio', a: function () { seekTo(0); } });
    P.btns = b;
    var box = $('plBtns'), h = '', i;
    for (i = 0; i < b.length; i++) { h += '<div class="btn"><span class="ic">' + b[i].ic + '</span><span class="bl">' + esc(b[i].l) + '</span></div>'; }
    box.innerHTML = h;
    var els = box.querySelectorAll('.btn');
    for (i = 0; i < els.length; i++) { (function (j) { b[j].el = els[j]; els[j]._h = function () { P.zone = 'btns'; P.bi = j; uiShow(); }; els[j]._a = function () { P.bi = j; b[j].a(); }; }(i)); }
    P.bi = clamp(P.bi, 0, b.length - 1);
    paintPP(); paintBtns();
  }
  function paintBtns() {
    if (!P || !P.btns) { return; }
    for (var i = 0; i < P.btns.length; i++) {
      var x = P.btns[i]; togC(x.el, 'f', P.ui && P.zone === 'btns' && i === P.bi);
      if (x.id === 'fl') { togC(x.el, 'on', P.mode === 'fluido'); }
    }
  }
  function paintPP() {
    if (!P || !P.btns || !P.btns[0] || !P.btns[0].el) { return; }
    var playing = V && !V.paused, e = P.btns[0].el;
    e.querySelector('.ic').innerHTML = playing ? IC.pause : IC.play; e.querySelector('.bl').textContent = playing ? 'Pausa' : 'Reproducir';
  }
  function toggleMode() {
    if (!flAvail()) { toast('El modo fluido no está disponible en esta TV'); return; }
    var t = ct();
    P.mode = P.mode === 'fluido' ? 'normal' : 'fluido'; P.tried = {};
    if (P.mode === 'fluido' && flSubOk() && P.sk != null && P.sk >= 0) { P.fsb = P.sk; }
    if (P.mode === 'normal' && P.fsb >= 0 && isMkv(P.it) && PX.ok) { P.sk = P.fsb; P.fsb = -1; }
    if (P.mode === 'normal') { P.route = firstRoute(P.it); P.tried[P.route] = 1; } else { P.tried.fluido = 1; }
    toast(P.mode === 'fluido' ? 'Modo fluido activado para este video' : 'Modo normal para este video', 3500);
    openAt(t, 'modo');
  }
  function playNext() { var nx = nextIt(); if (!nx) { return; } savePos(); playVod(nx, P.list, P.idx + 1, getPos(nx)); }
  function nextCard() {
    var nc = $('plNext'), nx = nextIt(), d = durOf(), c = ct();
    var on = !!nx && d > 300 && c > d - 45 && !P.scrub && !P.opening;
    if (on && !P.nextOn) { P.nextOn = true; nc.innerHTML = '<div class="nt">Siguiente episodio</div><div class="nn">' + esc('E' + nx.epnum + (epTitle(nx) ? ' · ' + epTitle(nx) : '')) + '</div><div class="nh">OK para verlo ahora</div>'; nc.style.display = 'block'; }
    else if (!on && P.nextOn && !P.nextCount) { P.nextOn = false; nc.style.display = 'none'; }
  }
  function nextCount(n) {
    var nc = $('plNext'), nx = nextIt(); if (!nx) { return; }
    P.nextOn = true; P.nextCount = true; nc.style.display = 'block';
    nc.innerHTML = '<div class="nt">Siguiente episodio en ' + n + '</div><div class="nn">' + esc('E' + nx.epnum + (epTitle(nx) ? ' · ' + epTitle(nx) : '')) + '</div><div class="nh">OK para verlo ahora · ATRÁS para salir</div>';
    clearTimeout(P.nextT);
    P.nextT = setTimeout(function () { if (!P) { return; } if (n <= 1) { playNext(); } else { nextCount(n - 1); } }, 1000);
  }

  /* ---------- mensaje de error ---------- */
  var MSG = null;
  function msgShow(t, d, btns, extra) {
    if (typeof btns === 'string') { var x0 = btns; btns = extra; extra = x0; }
    var m = $('plMsg'), h = '<div class="mt">' + esc(t) + '</div><div class="md">' + esc(d) + (extra || '') + '</div><div class="mb">', i;
    for (i = 0; i < btns.length; i++) { h += btnHtml('', btns[i][0], i === 0 ? 'pri' : ''); }
    m.innerHTML = h + '</div>'; m.style.display = 'block';
    var els = m.querySelectorAll('.btn');
    MSG = { f: 0, els: els, btns: btns };
    for (i = 0; i < els.length; i++) { (function (j) { els[j]._h = function () { MSG.f = j; msgPaint(); }; els[j]._a = function () { var b = MSG.btns[j]; msgHide(); b[1](); }; }(i)); }
    msgPaint(); uiShow();
  }
  function msgPaint() { for (var i = 0; i < MSG.els.length; i++) { togC(MSG.els[i], 'f', i === MSG.f); } }
  function msgHide() { MSG = null; var m = $('plMsg'); if (m) { m.style.display = 'none'; m.innerHTML = ''; } }
  function msgIsOpen() { return !!MSG; }

  /* ---------- teclas del reproductor ---------- */
  function plKey(k) {
    if (!P) { return true; }
    if (MSG) {
      if (k === K.L && MSG.f > 0) { MSG.f--; msgPaint(); } else if (k === K.R && MSG.f < MSG.els.length - 1) { MSG.f++; msgPaint(); }
      else if (k === K.OK) { var b = MSG.btns[MSG.f]; msgHide(); b[1](); }
      else if (k === K.BACK) { msgHide(); exitPlayer(); }
      return true;
    }
    if (SIDE) { SIDE.key(k); return true; }
    if (k === K.STOP) { exitPlayer(); return true; }
    if (P.live) { return liveKey(k); }
    if (P.nextCount) {
      if (k === K.OK) { clearTimeout(P.nextT); playNext(); return true; }
      if (k === K.BACK) { clearTimeout(P.nextT); exitPlayer(); return true; }
    }
    if (k === K.PLAY) { if (V.paused) { togglePlay(); } return true; }
    if (k === K.PAUSE) { if (!V.paused) { togglePlay(); } return true; }
    if (k === K.PP) { togglePlay(); return true; }
    if (k === K.FF || k === K.RW) { uiShow(); P.zone = 'bar'; scrubStep(k === K.FF ? 1 : -1, true); return true; }
    if (k === K.BACK) {
      if (P.scrub) { clearTimeout(P.scrubT); P.scrub = null; paintBar(); return true; }
      if (P.ui && !P.opening) { uiHide(); return true; }
      exitPlayer(); return true;
    }
    if (!P.ui) {
      if (k === K.OK && P.nextOn && nextIt()) { playNext(); return true; }
      if (k === K.L || k === K.R || k === K.U || k === K.D || k === K.OK) { P.zone = 'bar'; uiShow(); }
      return true;
    }
    uiShow();
    if (P.zone === 'bar') {
      if (k === K.L || k === K.R) { scrubStep(k === K.R ? 1 : -1, false); return true; }
      if (k === K.OK) { if (P.scrub) { scrubCommit(); } else { togglePlay(); } return true; }
      if (k === K.D) { P.zone = 'btns'; paintBtns(); paintBar(); return true; }
      if (k === K.U) { uiHide(); return true; }
      return true;
    }
    if (k === K.L && P.bi > 0) { P.bi--; } else if (k === K.R && P.bi < P.btns.length - 1) { P.bi++; }
    else if (k === K.U) { P.zone = 'bar'; paintBar(); } else if (k === K.OK) { var x = P.btns[P.bi]; if (x) { x.a(); } return true; }
    paintBtns(); return true;
  }
  function liveKey(k) {
    if (k === K.BACK) { if (P.ui) { uiHide(); return true; } exitPlayer(); return true; }
    if (k === K.U || k === K.CHD) { zap(-1); return true; }
    if (k === K.D || k === K.CHU) { zap(1); return true; }
    if (k === K.OK) { chanSide(); return true; }
    if (k === K.YEL || k === K.GREEN || k === K.BLUE || k === K.RED) { toggleFav(P.it); liveInfo(true); return true; }
    if (k === K.PLAY || k === K.PP) { if (V.paused) { vPlay(); } return true; }
    uiShow(); return true;
  }

  /* ---------- panel lateral: audio y subtitulos, episodios, canales ---------- */
  var SIDE = null;
  /* cambios de audio/subtitulos que necesitan reabrir el video: se juntan y se aplican una sola vez
     (al cerrar el panel o poco despues de la ultima eleccion), asi se elige audio y subtitulos sin salir del panel */
  var TRK = { t: 0, at: -1, t0: 0, why: '' };
  function trkMark() { if (TRK.at < 0 && P) { TRK.at = ct(); TRK.t0 = now(); } }
  function trkLater(why) { trkMark(); TRK.why = why; clearTimeout(TRK.t); TRK.t = setTimeout(trkApply, 1800); }
  function trkApply() {
    clearTimeout(TRK.t);
    if (TRK.at < 0 || !P) { TRK.at = -1; return; }
    var at = TRK.at + (V && !V.paused ? (now() - TRK.t0) / 1000 : 0), why = TRK.why;
    TRK.at = -1; TRK.why = ''; openAt(at, why); buildBtns();
  }
  function sideMark(col, i) {
    if (!SIDE || !SIDE.colEls[col]) { return; }
    var its = SIDE.colEls[col].querySelectorAll('.sdi'), it = SIDE.cols[col].items, j;
    for (j = 0; j < its.length; j++) { togC(its[j], 'sel', j === i); if (it[j]) { it[j].sel = j === i; } }
  }
  function sideIsOpen() { return !!SIDE; }
  function sideClose() { if (TRK.at >= 0) { trkApply(); } SIDE = null; remC($('sPl'), 'sdOn'); var s = $('plSide'); if (s) { s.style.display = 'none'; s.innerHTML = ''; } if (P) { uiShow(); } }
  function sideCols(cols, opt) {
    for (var dc = 0; dc < cols.length; dc++) { var seen = {}, it2 = cols[dc].items; for (var di = 0; di < it2.length; di++) { var lb = it2[di].l; if (seen[lb]) { seen[lb]++; it2[di].l = lb + ' (' + seen[lb] + ')'; } else { seen[lb] = 1; } } }
    var s = $('plSide'), h = '', i, j;
    for (i = 0; i < cols.length; i++) {
      h += '<div class="sdCol ' + (cols.length === 1 ? 'one' : 'c' + (i + 1)) + '"><div class="sdT">' + esc(cols[i].t) + '</div><div class="sdIn tf">';
      for (j = 0; j < cols[i].items.length; j++) { var x = cols[i].items[j]; h += '<div class="sdi' + (x.sel ? ' sel' : '') + (x.dis ? ' dis' : '') + '">' + (x.logo != null ? '<span class="lg" style="background-image:' + esc(cssUrl(x.logo || 'about:blank')) + '"></span>' : '') + esc(x.l) + '</div>'; }
      h += '</div>' + (cols[i].note ? '<div class="sdNote" style="position:absolute;top:' + (90 + Math.min(10, cols[i].items.length) * 74) + 'px">' + esc(cols[i].note) + '</div>' : '') + '</div>';
    }
    s.innerHTML = h; s.style.display = 'block';
    var colEls = s.querySelectorAll('.sdCol'), S = { c: opt && opt.c != null ? opt.c : 0, f: [], cols: cols, colEls: colEls };
    for (i = 0; i < cols.length; i++) {
      var f0 = 0; for (j = 0; j < cols[i].items.length; j++) { if (cols[i].items[j].sel) { f0 = j; } } S.f.push(opt && opt.f && opt.f[i] != null ? opt.f[i] : f0);
      var its = colEls[i].querySelectorAll('.sdi');
      for (j = 0; j < its.length; j++) { (function (ci, ii) { its[ii]._h = function () { S.c = ci; S.f[ci] = ii; S.paint(); }; its[ii]._a = function () { S.c = ci; S.f[ci] = ii; S.key(K.OK); }; }(i, j)); }
    }
    S.paint = function () {
      for (var a = 0; a < colEls.length; a++) {
        var its2 = colEls[a].querySelectorAll('.sdi'), b, n = its2.length;
        for (b = 0; b < n; b++) { togC(its2[b], 'f', a === S.c && b === S.f[a]); }
        var top = clamp(S.f[a] - 5, 0, Math.max(0, n - 11));
        setTf(colEls[a].querySelector('.sdIn'), 'translate3d(0,' + (-top * 74) + 'px,0)');
      }
    };
    S.key = function (k) {
      var n = cols[S.c].items.length;
      if (k === K.BACK) { sideClose(); return; }
      if (k === K.U && S.f[S.c] > 0) { S.f[S.c]--; } else if (k === K.D && S.f[S.c] < n - 1) { S.f[S.c]++; }
      else if (k === K.L && S.c > 0) { S.c--; } else if (k === K.R && S.c < cols.length - 1) { S.c++; }
      else if (k === K.R && cols[S.c].onRight) { cols[S.c].onRight(S.f[S.c]); return; }
      else if (k === K.OK) { var it = cols[S.c].items[S.f[S.c]]; if (it && !it.dis && cols[S.c].pick) { cols[S.c].pick(S.f[S.c]); } return; }
      else if (k === K.CHU || k === K.CHD) { S.f[S.c] = clamp(S.f[S.c] + (k === K.CHD ? 10 : -10), 0, n - 1); }
      S.paint();
    };
    S.paint();
    SIDE = S; clearTimeout(P.uiT); addC($('sPl'), 'sdOn');
    return S;
  }
  var LANGS = { spa: 'Español', es: 'Español', esp: 'Español', lat: 'Español latino', eng: 'Inglés', en: 'Inglés', por: 'Portugués', pt: 'Portugués',
    fre: 'Francés', fra: 'Francés', fr: 'Francés', ger: 'Alemán', deu: 'Alemán', de: 'Alemán', ita: 'Italiano', it: 'Italiano', jpn: 'Japonés', ja: 'Japonés',
    kor: 'Coreano', ko: 'Coreano', chi: 'Chino', zho: 'Chino', zh: 'Chino', rus: 'Ruso', ru: 'Ruso', hin: 'Hindi', ara: 'Árabe', tur: 'Turco', pol: 'Polaco',
    dut: 'Neerlandés', nld: 'Neerlandés', swe: 'Sueco', nor: 'Noruego', nno: 'Noruego', nob: 'Noruego', dan: 'Danés', fin: 'Finés', cat: 'Catalán', heb: 'Hebreo', tha: 'Tailandés', ukr: 'Ucraniano', gre: 'Griego', ell: 'Griego' };
  function langName(l, i, kind, extra) {
    var raw = String(l || '').toLowerCase().replace(/^[\s(\[]+|[\s)\]]+$/g, ''); if (/^(null|undefined|und|unknown|none|nil|0|-)?$/.test(raw)) { raw = ''; }
    if (/^\(?(null|undefined|none)\)?$/i.test(trim(extra || ''))) { extra = ''; }
    var k = raw.replace(/[^a-z]/g, ''), n = LANGS[raw] || LANGS[k] || LANGS[k.slice(0, 3)] || LANGS[k.slice(0, 2)];
    if (!n && extra) {
      /* sin codigo de idioma: se reconoce por el nombre de la pista (English, Spanish, Español...) */
      var xn = String(extra).toLowerCase(), w;
      var WORDS = [['espa', 'Español'], ['spanish', 'Español'], ['castellano', 'Español'], ['latino', 'Español latino'], ['english', 'Inglés'], ['ingl', 'Inglés'], ['portug', 'Portugués'], ['brazil', 'Portugués'],
        ['french', 'Francés'], ['franc', 'Francés'], ['german', 'Alemán'], ['deutsch', 'Alemán'], ['alem', 'Alemán'], ['italian', 'Italiano'], ['japan', 'Japonés'], ['japon', 'Japonés'], ['korean', 'Coreano'], ['corean', 'Coreano'],
        ['chinese', 'Chino'], ['mandarin', 'Chino'], ['russian', 'Ruso'], ['arabic', 'Árabe'], ['turkish', 'Turco'], ['hindi', 'Hindi'], ['polish', 'Polaco'], ['dutch', 'Neerlandés']];
      for (w = 0; w < WORDS.length; w++) { if (xn.indexOf(WORDS[w][0]) >= 0) { n = WORDS[w][1]; k = k || 'x'; break; } }
      if (n && /^[a-zñ ()\-\[\]]+$/i.test(trim(extra)) && /^(english|spanish|español|espanol|french|german|italian|portuguese|japanese|korean|chinese|russian|inglés|ingles|castellano|latino)$/i.test(trim(extra))) { extra = ''; }
    }
    var x = trim(extra || ''), q = [];
    if (x) {
      /* nombres que traen las pistas (Spanish (Latin America), [ForcedNarrative], SDH...) en palabras claras */
      var es = /^(spa|es|esp|lat)/.test(k) || /spanish|español|espanol|castellano|latino/i.test(x);
      if (es && /latin|latino|latam|\blat\b|m[eé]xico|419/i.test(x)) { n = 'Español latino'; }
      else if (es && /spain|españa|espana|castellano|castilian|european|es-es/i.test(x)) { n = 'Español de España'; }
      if (/audio ?descri|descriptive|\bad\b/i.test(x)) { q.push('audiodescripción'); }
      if (/forced|forzad/i.test(x)) { q.push('forzados'); }
      if (/\bcc\b|sdh|hearing|sordos/i.test(x)) { q.push('para sordos'); }
      if (/complet|full/i.test(x)) { q.push('completos'); }
      if (/original/i.test(x)) { q.push('original'); }
      if (n && (q.length || /latin|spain|españa|castellano|latino/i.test(x) || plain(x) === plain(n) || /^(english|spanish|french|german|italian|portuguese|japanese|korean|chinese|russian)\b/i.test(x))) {
        return n + (q.length ? ' · ' + q.join(', ') : '');
      }
    }
    if (n) { return n + (x && plain(x) !== plain(n) ? ' (' + x + ')' : ''); }
    if (x) { return x; }
    if (k) { return String(l).toUpperCase(); }
    return (kind === 'a' ? 'Audio ' : 'Subtítulos ') + (i + 1);
  }
  function flInfoGet(n) {
    var me = P; if (!P || P.mode !== 'fluido') { return; }
    xhr(pxBase() + '/flinfo?u=' + enc(directUrl(P.it)), 3000, function (t) {
      if (P !== me) { return; }
      var o = null; try { o = JSON.parse(t); } catch (e) {}
      if (!o || (!o.dur && !(o.audios && o.audios.length))) { if (n < 6) { setTimeout(function () { flInfoGet(n + 1); }, 1500); } return; }
      P.flInfo = o; if (o.dur > 60 && !(P.dur > 60)) { P.dur = o.dur; }
      if (SIDE && SIDE.tracks) { openTracks(true); }
    }, function () {});
  }
  function subsInfoGet(n) {
    var me = P; if (!P || !PX.ok) { return; }
    xhr(pxBase() + '/info?u=' + enc(svcUrl(P.it)), 3000, function (t) {
      if (P !== me) { return; }
      var o = null; try { o = JSON.parse(t); } catch (e) {}
      if (!o || o.pending || (!o.mkv && n < 4)) { if (n < 8) { setTimeout(function () { subsInfoGet(n + 1); }, 1500); } return; }
      P.subsInfo = o;
      if (SIDE && SIDE.tracks) { openTracks(true); }
    }, function () {});
  }
  function mkvSubsOk() { return P && !P.live && isMkv(P.it) && PX.ok; }
  /* lista de audios y subtitulos que trae el video */
  function openTracks(refresh) {
    if (!P || P.live) { return; }
    var aItems = [], sItems = [{ l: 'Desactivados' }], aNote = '', sNote = '', i, aSel = 0;
    if (P.mode === 'fluido') {
      var fa = P.flInfo && P.flInfo.audios;
      if (fa && fa.length) { aSel = P.a >= 0 ? P.a : 0; for (i = 0; i < fa.length; i++) { aItems.push({ l: langName(fa[i].lang, i, 'a', fa[i].title), sel: i === aSel }); } }
      else { aItems.push({ l: 'Original', sel: true }); aNote = 'Leyendo las pistas de audio…'; if (!P.flInfo) { flInfoGet(0); } }
    } else {
      if (WT.audio.length) { aSel = P.a >= 0 ? P.a : (WT.aCur >= 0 ? WT.aCur : 0); for (i = 0; i < WT.audio.length; i++) { aItems.push({ l: WT.audio[i], sel: i === aSel }); } }
      else { aItems.push({ l: 'Original', sel: true }); aNote = typeof PalmServiceBridge === 'undefined' ? 'Solo en la TV' : (WT.got ? 'Este video tiene un solo audio' : 'La TV aún no informa los audios…'); }
    }
    var fs2 = P.flInfo && P.flInfo.subs;
    if (P.mode === 'fluido' && flSubOk()) {
      if (fs2 && fs2.length) {
        for (i = 0; i < fs2.length; i++) { sItems.push({ l: langName(fs2[i].lang, i, 's', fs2[i].title) + (fs2[i].text ? '' : ' (imagen)'), dis: !fs2[i].text }); }
        sItems[P.fsb >= 0 && P.fsb < fs2.length ? P.fsb + 1 : 0].sel = true;
        var anyImg = false; for (i = 0; i < fs2.length; i++) { if (!fs2[i].text) { anyImg = true; } }
        if (anyImg) { sNote = 'Los subtítulos de imagen no se pueden mostrar en modo fluido.'; }
        if (P.subFail) { sNote = 'Esos subtítulos no se pudieron leer. Prueba otros.'; }
      } else { sItems[0].sel = true; sNote = P.flInfo ? 'Este video no trae subtítulos.' : 'Leyendo los subtítulos…'; if (!P.flInfo) { flInfoGet(0); } }
    } else if (mkvSubsOk()) {
      var si = P.subsInfo;
      if (si && si.subs && si.subs.length) {
        for (i = 0; i < si.subs.length; i++) { var sc = String(si.subs[i].codec || ''); sItems.push({ l: langName(si.subs[i].lang, i, 's', si.subs[i].name) + (/PGS|VOBSUB|HDMV/i.test(sc) ? ' (imagen)' : '') }); }
        var cs = P.sk != null && P.sk >= 0 ? P.sk + 1 : 0; sItems[cs].sel = true;
        if (P.mode === 'fluido') { sNote = 'Al elegir subtítulos, este video pasa al modo normal (el modo fluido no muestra subtítulos).'; }
      } else { sItems[0].sel = true; sNote = si ? 'Este video no trae subtítulos.' : 'Leyendo los subtítulos…'; if (!si) { subsInfoGet(0); } }
    } else if (P.mode === 'normal' && WT.subs.length) {
      for (i = 0; i < WT.subs.length; i++) { sItems.push({ l: WT.subs[i] }); }
      sItems[P.lsub >= 0 ? P.lsub + 1 : 0].sel = true;
    } else {
      sItems[0].sel = true;
      sNote = P.mode === 'fluido' ? 'Este video no trae subtítulos que se puedan mostrar.' : (WT.got ? 'Este video no trae subtítulos.' : 'La TV aún no informa los subtítulos…');
    }
    var keep = refresh && SIDE ? { c: SIDE.c, f: SIDE.f.slice() } : null;
    var S = sideCols([{ t: 'Audio', items: aItems, note: aNote, pick: pickAudio }, { t: 'Subtítulos', items: sItems, note: sNote, pick: pickSub }], keep);
    S.tracks = true;
  }
  function pickAudio(i) {
    var cur = P.mode === 'fluido' ? (P.a >= 0 ? P.a : 0) : (P.a >= 0 ? P.a : (WT.aCur >= 0 ? WT.aCur : 0));
    var nm = SIDE ? SIDE.cols[0].items[i].l : '';
    if (i === cur) { return; }
    if (P.mode === 'fluido') {
      if (!(P.flInfo && P.flInfo.audios && P.flInfo.audios.length > 1)) { return; }
      P.a = i; sideMark(0, i); toast('Audio: ' + nm); trkLater('audio'); return;
    }
    if (!WT.audio.length) { return; }
    P.a = i; WT.aCur = i; sideMark(0, i);
    if (WT.mid) { luna('luna://com.webos.media/selectTrack', { type: 'audio', index: i, mediaId: WT.mid }); }
    var at = V.audioTracks; if (!WT.mid && at && at.length > i) { for (var j = 0; j < at.length; j++) { try { at[j].enabled = (j === i); } catch (e) {} } }
    toast('Audio: ' + nm);
    /* la TV aplica el audio nuevo al moverse un poco: un solo mini salto */
    var t = V.currentTime; setTimeout(function () { try { if (P && !P.opening) { V.currentTime = Math.max(0, t - 1); } } catch (e) {} }, 250);
  }
  function pickSub(i) {
    var nm = SIDE ? SIDE.cols[1].items[i].l : '';
    if (P.mode === 'fluido' && flSubOk()) {
      var nsb = i - 1;
      if (nsb === P.fsb) { return; }
      P.fsb = nsb; P.subFail = false; sideMark(1, i);
      if (nsb < 0) { cueReset(); toast('Subtítulos desactivados'); return; }
      toast('Subtítulos: ' + nm); trkLater('subtitulos'); return;
    }
    if (mkvSubsOk() && P.subsInfo && P.subsInfo.subs) {
      var sk = i - 1, cur = P.sk == null ? -1 : P.sk;
      if (sk === cur) { return; }
      trkMark(); P.sk = sk; sideMark(1, i);
      if (P.mode === 'fluido') {
        if (sk < 0) { if (!TRK.why) { TRK.at = -1; } return; }
        P.mode = 'normal'; P.route = 'proxy'; P.tried = { proxy: 1 };
      } else if (P.route !== 'proxy') { P.route = 'proxy'; P.tried.proxy = 1; }
      toast(sk < 0 ? 'Subtítulos desactivados' : 'Subtítulos: ' + nm);
      trkLater('subtitulos');
      return;
    }
    if (P.mode === 'normal' && WT.mid) {
      P.lsub = i - 1; sideMark(1, i);
      if (i === 0) { luna('luna://com.webos.media/setSubtitleEnable', { enable: false, mediaId: WT.mid }); toast('Subtítulos desactivados'); }
      else { luna('luna://com.webos.media/setSubtitleEnable', { enable: true, mediaId: WT.mid }); luna('luna://com.webos.media/selectTrack', { type: 'text', index: i - 1, mediaId: WT.mid }); toast('Subtítulos: ' + nm); }
    }
  }
  function epSide() {
    var items = [], i;
    for (i = 0; i < P.list.length; i++) { var e = P.list[i]; items.push({ l: 'E' + (e.epnum || i + 1) + (epTitle(e) ? '  ·  ' + epTitle(e) : ''), sel: i === P.idx }); }
    sideCols([{ t: 'Temporada ' + (P.it.season || ''), items: items, pick: function (j) { sideClose(); if (j !== P.idx) { savePos(); playVod(P.list[j], P.list, j, getPos(P.list[j])); } } }]);
  }
  function chanSide() {
    var items = [], i, n = P.list.length, a = 0, b = n - 1;
    if (n > 400) { a = clamp(P.idx - 200, 0, n - 400); b = a + 399; }
    for (i = a; i <= b; i++) { var c = P.list[i]; items.push({ l: (c.num ? c.num + '   ' : '') + c.name + (isFav(c) ? '  ★' : ''), sel: i === P.idx, logo: img(c.icon, 'card') }); }
    var S = sideCols([{ t: 'Canales', items: items, note: '', pick: function (j) { var idx = a + j; sideClose(); if (idx !== P.idx) { stopCur(); P.dead = false; P.idx = idx; P.it = P.list[idx]; liveStart(); } },
      onRight: function (j) { var c2 = P.list[a + j]; toggleFav(c2); var el = $('plSide').querySelectorAll('.sdi')[j]; if (el) { el.lastChild.nodeValue = (c2.num ? c2.num + '   ' : '') + c2.name + (isFav(c2) ? '  ★' : ''); } } }]);
    var s = $('plSide'), nt = mk('div', 'sdNote', 'OK: ver   ·   ►: agregar o quitar de Mi lista');
    nt.style.position = 'absolute'; nt.style.left = '220px'; nt.style.top = '1010px'; s.appendChild(nt);
    S.chan = true;
  }

  /* ---------- pistas que informa la TV (modo normal) ---------- */
  var WT = { mid: null, br: null, poll: 0, audio: [], subs: [], got: false, applied: false, aCur: -1, aPend: -1 };
  function wtReset() {
    if (WT.br) { try { WT.br.cancel(); } catch (e) {} }
    clearInterval(WT.poll);
    WT = { mid: null, br: null, poll: 0, audio: [], subs: [], got: false, applied: false, aCur: -1, aPend: -1 };
  }
  function wtWatch(seq) {
    wtReset();
    if (typeof PalmServiceBridge === 'undefined') { return; }
    var n = 0;
    WT.poll = setInterval(function () {
      if (!P || P.seq !== seq) { clearInterval(WT.poll); return; }
      var id = V && V.mediaId;
      if (id) { clearInterval(WT.poll); WT.mid = id; WT.br = luna('luna://com.webos.media/subscribe', { mediaId: id, subscribe: true }, function (r) { wtMsg(r, seq); }); }
      else if (++n > 300) { clearInterval(WT.poll); }
    }, 100);
  }
  function wtAudioNow(seq) {
    var ai = WT.aPend; WT.aPend = -1;
    if (!P || P.seq !== seq || ai < 0 || !WT.mid) { return; }
    setTimeout(function () {
      if (!P || P.seq !== seq || !WT.mid) { return; }
      log('audio ' + (ai + 1) + ' aplicado');
      luna('luna://com.webos.media/selectTrack', { type: 'audio', index: ai, mediaId: WT.mid });
      var t = V.currentTime; setTimeout(function () { try { if (P && P.seq === seq && !P.opening) { V.currentTime = Math.max(0, t - 1); } } catch (e) {} }, 250);
    }, 600);
  }
  function wtMsg(r, seq) {
    if (!P || P.seq !== seq || !r || !r.sourceInfo) { return; }
    var si = r.sourceInfo, pi = (si.programInfo && si.programInfo[0]) || si, i;
    var a = pi.audioTrackInfo || pi.audio_track_info || [], t = pi.subtitleTrackInfo || pi.subtitle_track_info || [];
    WT.got = true; WT.audio = []; WT.subs = [];
    for (i = 0; i < a.length; i++) { WT.audio.push(langName(a[i].language, i, 'a')); }
    for (i = 0; i < t.length; i++) { WT.subs.push(langName(t[i].language, i, 's')); }
    if (WT.applied || P.live || P.mode !== 'normal') { return; }
    WT.applied = true;
    log('la TV informa ' + a.length + ' audio(s), ' + t.length + ' subtítulo(s)');
    /* solo lo que el usuario eligio en ESTE video, una sola vez por apertura */
    /* el audio elegido se cambia cuando el video ya avanza (cambiarlo mientras arranca deja la imagen en negro en TVs antiguas) */
    if (P.a >= 0 && P.a < WT.audio.length) { WT.aCur = P.a; WT.aPend = P.a; if (!P.opening) { wtAudioNow(seq); } }
    if (P.lsub >= 0 && P.lsub < WT.subs.length) { luna('luna://com.webos.media/setSubtitleEnable', { enable: true, mediaId: WT.mid }); luna('luna://com.webos.media/selectTrack', { type: 'text', index: P.lsub, mediaId: WT.mid }); }
    else if (P.route === 'proxy' && isMkv(P.it) && P.sk != null && P.sk >= 0) {
      /* el servicio deja solo la pista elegida: se pide a la TV que la muestre (una vez, por eleccion del usuario) */
      luna('luna://com.webos.media/setSubtitleEnable', { enable: true, mediaId: WT.mid });
      if (t.length) { luna('luna://com.webos.media/selectTrack', { type: 'text', index: 0, mediaId: WT.mid }); }
    }
    else if (!(P.route === 'proxy' && isMkv(P.it))) { luna('luna://com.webos.media/setSubtitleEnable', { enable: false, mediaId: WT.mid }); }
    if (SIDE && SIDE.tracks) { openTracks(true); }
  }

  /* ---------- subtitulos del modo fluido (texto que entrega el servicio v6, dibujado por la app) ---------- */
  function flSubOk() { return PX.ok && PX.ver >= 6; }
  var cueTimer = 0;
  function cueReset() {
    clearTimeout(cueTimer); clearInterval(cueTick);
    if (P) { P.cues = []; P.cueO = 0; P.cueT = -1; P.cueShown = ''; P.cueBuf = ''; P.cueShift = null; }
    var c = $('plCue'); if (c) { c.style.display = 'none'; c.innerHTML = ''; }
  }
  var cueTick = 0;
  function cuePoll(seq) {
    clearTimeout(cueTimer); clearInterval(cueTick);
    cueTick = setInterval(cuePaint, 250);
    (function poll() {
      if (!P || P.seq !== seq || P.mode !== 'fluido' || P.fsb < 0) { clearInterval(cueTick); return; }
      xhr(pxBase() + '/flsub?u=' + enc(directUrl(P.it)) + '&o=' + P.cueO, 4000, function (t) {
        if (!P || P.seq !== seq) { return; }
        var o = null; try { o = JSON.parse(t); } catch (e) {}
        if (o && o.ok) {
          if (o.t !== P.off) { cueTimer = setTimeout(poll, 1000); return; }
          if (o.fail) { P.subFail = true; P.fsb = -1; cueReset(); toast('Esos subtítulos no se pudieron leer'); return; }
          if (o.size < P.cueO) { P.cues = []; P.cueO = 0; P.cueBuf = ''; }
          else if (o.text) { P.cueO = o.size; cueParse(o.text); }
          if (o.shift != null) { P.cueShift = o.shift; }
        }
        cueTimer = setTimeout(poll, P.cues.length ? 2500 : 1200);
      }, function () { if (P && P.seq === seq) { cueTimer = setTimeout(poll, 3000); } });
    }());
  }
  function vttTime(x) {
    var m = /(?:(\d+):)?(\d+):(\d+)[.,](\d+)/.exec(x); if (!m) { return -1; }
    return (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / Math.pow(10, m[4].length);
  }
  /* el texto llega por partes: solo se procesan los bloques completos (terminan en linea vacia) */
  function cueParse(txt) {
    var b = (P.cueBuf || '') + txt.replace(/\r/g, ''), cut = b.lastIndexOf('\n\n');
    if (cut < 0) { P.cueBuf = b; return; }
    P.cueBuf = b.slice(cut + 2);
    var blocks = b.slice(0, cut).split(/\n\n+/), i;
    for (i = 0; i < blocks.length; i++) {
      var ln = blocks[i].split('\n'), j = 0;
      while (j < ln.length && ln[j].indexOf('-->') < 0) { j++; }
      if (j >= ln.length) { continue; }
      var tt = ln[j].split('-->'), a = vttTime(tt[0]), e = vttTime(tt[1]);
      if (a < 0 || e < 0) { continue; }
      var body = ln.slice(j + 1).join('\n').replace(/\{\\[^}]*\}/g, '').replace(/<[^>]+>/g, '');
      body = body.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
      body = trim(body.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n'));
      if (body) { P.cues.push({ s: a, e: e, x: body }); }
    }
    if (P.cues.length > 1500) { P.cues = P.cues.slice(-1000); }
  }
  function cuePaint() {
    if (!P || P.mode !== 'fluido' || P.fsb < 0 || !V) { return; }
    var c = $('plCue'); if (!c) { return; }
    if (P.cueShift == null) { return; }
    var t = (V.currentTime || 0) - P.cueShift, out = [], i;
    for (i = P.cues.length - 1; i >= 0 && out.length < 3; i--) { var q = P.cues[i]; if (t >= q.s && t < q.e) { out.unshift(q.x); } }
    var h = out.join('\n');
    if (h === P.cueShown) { return; }
    P.cueShown = h;
    if (!h) { c.style.display = 'none'; c.innerHTML = ''; return; }
    c.innerHTML = '<span>' + esc(h).replace(/\n/g, '<br>') + '</span>'; c.style.display = 'block';
  }
