
  /* ================= actualizaciones desde GitHub ================= */
  function verCmp(a, b) {
    a = String(a || '0').split('.'); b = String(b || '0').split('.');
    for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = parseInt(a[i] || '0', 10), y = parseInt(b[i] || '0', 10); if (x !== y) { return x > y ? 1 : -1; } }
    return 0;
  }
  function latestOf(info) { return info ? String(info.latest || info.version || '') : ''; }
  var updShown = false;
  function checkUpdate(manual) {
    if (manual) { toast('Buscando una versión nueva…', 4000); }
    xhr(UPD_BASE + 'version.json?t=' + now(), 10000, function (t) {
      var info = null; try { info = JSON.parse(t); } catch (e) {}
      var lv = latestOf(info);
      if (!lv) { if (manual) { toast('No se pudo leer la información de la versión'); } return; }
      if (verCmp(lv, VERSION) <= 0) { if (manual) { toast('Ya tienes la versión más reciente (' + VERSION + ')'); } return; }
      info.version = lv;
      if (manual) { askUpdate(info); return; }
      (function ask(n) {
        if (updShown) { return; }
        if (SCR === PLS || OVER.length || SCR !== MAIN) { if (n < 120) { setTimeout(function () { ask(n + 1); }, 5000); } return; }
        updShown = true; askUpdate(info);
      }(0));
    }, function () { if (manual) { toast('Sin conexión con GitHub. Revisa el internet de la TV.'); } });
  }
  function askUpdate(info) {
    menu('Hay una versión nueva: ' + info.version, info.notas || 'Mejoras y correcciones.', [
      { l: 'Instalar ahora', a: function () { downloadUpdate(info, UPD_BASE); } },
      { l: 'Más tarde', a: function () { updShown = false; } }], { f: 0, onBack: function () { updShown = false; } });
  }
  function downloadUpdate(info, base) {
    var files = ['body.html', 'app.css', 'qr.js', 'app.js'], pkg = {}, i = 0, bust = '?t=' + now();
    toast('Descargando la versión ' + info.version + '…', 60000);
    function next() {
      if (i >= files.length) {
        if (!pkg['app.js'] || pkg['app.js'].length < 1000) { toast('La descarga llegó incompleta, intenta otra vez'); return; }
        try {
          localStorage.setItem('rt_upd', JSON.stringify({ ver: info.version, files: pkg, at: now() }));
          localStorage.setItem('rt_upd_new', JSON.stringify(info.version));
        } catch (e) { toast('No hay espacio para guardar la actualización'); return; }
        toast('Listo. Reiniciando YarcoTV…', 3000);
        setTimeout(function () { location.reload(); }, 1200);
        return;
      }
      var f = files[i++];
      xhr(base + f + bust, 40000, function (t) { pkg[f] = t; next(); }, function () { toast('No se pudo descargar la actualización'); });
    }
    next();
  }

  /* ================= arranque ================= */
  function findUp(el, prop) { while (el && el !== document) { if (el[prop]) { return el; } el = el.parentNode; } return null; }
  function ptrSet(on) { PTR.on = on; var a = $('app'); if (a) { togC(a, 'ptr', on); } }
  function onKey(e) {
    if (PTR.on && e.keyCode >= 37 && e.keyCode <= 40) { ptrSet(false); }
    var k = e.keyCode, ae = document.activeElement, inInp = ae && ae.tagName === 'INPUT';
    if (inInp) {
      if (k === K.OK) { e.preventDefault(); var f = ae._enter; try { ae.blur(); } catch (er) {} if (f) { f(); } return; }
      if (k === K.U || k === K.D || k === K.BACK || k === K.ESC) { try { ae.blur(); } catch (er2) {} if (k === K.BACK || k === K.ESC) { e.preventDefault(); return; } }
      else { return; }
    }
    if (k === K.ESC || k === K.BS) { k = K.BACK; }
    var L = topLayer(); if (!L || !L.key) { return; }
    var r = true;
    try { r = L.key(k, e); } catch (er3) { log('tecla ' + k + ': ' + er3); }
    if (r !== false || k === K.BACK) { e.preventDefault(); }
  }
  function boot() {
    fit();
    window.addEventListener('resize', fit, false);
    document.addEventListener('keydown', onKey, false);
    /* Magic Remote: la flecha solo marca lo que esta debajo; no mueve las listas (antes las filas "corrian" solas) */
    document.addEventListener('mouseover', function (e) {
      if (!PTR.on) { return; }
      var el = findUp(e.target, '_h'); if (!el) { return; }
      PTR.hov = true; try { el._h(); } catch (er) {} PTR.hov = false;
    }, false);
    var mx = -1, my = -1;
    document.addEventListener('mousemove', function (e) {
      if (Math.abs(e.clientX - mx) + Math.abs(e.clientY - my) < 3) { return; }
      var first = mx < 0; mx = e.clientX; my = e.clientY;
      if (!first && !PTR.on) { ptrSet(true); var el = findUp(document.elementFromPoint(mx, my), '_h'); if (el) { PTR.hov = true; try { el._h(); } catch (er) {} PTR.hov = false; } }
    }, false);
    document.addEventListener('cursorStateChange', function (e) { var d = e && e.detail; if (d && d.visibility != null) { ptrSet(!!d.visibility); } }, false);
    var wT = 0;
    function onWheel(e) {
      var d = e.deltaY || -(e.wheelDelta || 0); if (!d) { return; }
      if (e.preventDefault) { e.preventDefault(); }
      var t = now(); if (t - wT < 230) { return; } wT = t;
      /* la rueda mueve la lista que esta bajo la flecha */
      if (PTR.on && e.clientX != null) { var he = findUp(document.elementFromPoint(e.clientX, e.clientY), '_h'); if (he) { PTR.hov = true; try { he._h(); } catch (er0) {} PTR.hov = false; } }
      var k = d > 0 ? K.D : K.U;
      if (SCR === DETS && DET && DET.zone === 'eps') { k = d > 0 ? K.R : K.L; }
      var L = topLayer(); if (L && L.key) { PTR.whl = true; try { L.key(k, e); } catch (er) { log('rueda: ' + er); } PTR.whl = false; }
    }
    document.addEventListener('mousewheel', onWheel, false);
    document.addEventListener('wheel', onWheel, false);
    document.addEventListener('click', function (e) { if (!PTR.on) { ptrSet(true); } var el = findUp(e.target, '_a'); if (el) { e.preventDefault(); try { el._a(); } catch (er) { log('clic: ' + er); } } }, false);
    function vis() {
      if (document.hidden || document.webkitHidden) {
        if (P && V) { savePos(); if (!P.live && !V.paused) { P.userPause = true; P.pauseAt = now(); try { V.pause(); } catch (e) {} } }
      }
    }
    document.addEventListener('visibilitychange', vis, false);
    document.addEventListener('webkitvisibilitychange', vis, false);
    vEl();
    pxStart();
    loadProfiles();
    log('inicio ' + VERSION + ' webOS ' + (webosMajor() || '?') + (isLegacy() ? ' (TV antigua)' : '') + ' pantalla ' + window.innerWidth + 'x' + window.innerHeight);
    if (accts.length) {
      openSplash('Conectando…');
      var tries = 0;
      (function tryConnect() {
        connect(accts[0], afterLogin, function (e) {
          if (++tries < 3) { var m = $('splMsg'); if (m) { m.textContent = 'Esperando la conexión a internet…'; } setTimeout(tryConnect, 3000); return; }
          openLogin(e);
        });
      }());
    } else if (m3uLists.length) {
      openSplash('Abriendo la lista…');
      connectM3u({ m3u: m3uLists[0].url, name: m3uLists[0].name }, afterLogin, function (e) { openLogin('No se pudo abrir la lista: ' + e); });
    } else { openLogin(''); }
    var nv = LS.get('rt_upd_new', null);
    if (nv) { LS.set('rt_upd_new', null); setTimeout(function () { toast('YarcoTV se actualizó a la versión ' + nv, 6000); }, 2500); }
    setTimeout(function () { checkUpdate(false); }, 9000);
    /* desde aqui, un error de la app se anota en el diagnostico (no se descarta la version) */
    window.onerror = function (msg, src, line) { log('ERROR ' + msg + ' (línea ' + line + ')'); return true; };
  }
  window.YV = { log: LOG, P: function () { return P; }, PX: PX, ver: VERSION, lang: langName,
    /* para diagnostico: abrir un titulo por su numero */
    vod: function (id, ext, name, at) { playVod({ t: 'movie', id: id, ext: ext, name: name || ('#' + id) }, null, 0, at || 0); },
    live: function (it) { playLive(it, [it], 0); }, ct: function () { return ct(); }, tvTest: function () { tvTest(); } };
  boot();
}());
