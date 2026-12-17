
  /* ================= actualizaciones (carpeta lite/app de GitHub) ================= */
  function vcmp(a, b) {
    a = String(a || '0').split('.'); b = String(b || '0').split('.');
    for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = parseInt(a[i] || '0', 10), y = parseInt(b[i] || '0', 10); if (x !== y) { return x > y ? 1 : -1; } }
    return 0;
  }
  function checkUpdate(manual) {
    httpJson(UPD + 'version.json?t=' + now(), 15000, function (j) {
      if (!j || !j.latest || vcmp(j.latest, window.LT_VERSION || VERSION) <= 0) { if (manual) { toast('Ya tienes la última versión (' + (window.LT_VERSION || VERSION) + ').'); } return; }
      if (!manual && store.get('lt_upd_skip', '') === j.latest) { return; }
      popOpen('Hay una versión nueva de YarcoTV Lite: ' + j.latest, [{ t: 'Instalar ahora', ok: function () { getUpdate(j.latest); } },
        { t: 'Más tarde', ok: function () { store.set('lt_upd_skip', j.latest); } }], 0);
    }, function (e) { if (manual) { toast('No se pudo buscar la actualización (' + e + ').'); } });
  }
  function getUpdate(ver) {
    var files = ['body.html', 'app.css', 'qr.js', 'app.js'], pkg = {}, i = 0;
    toast('Descargando la versión ' + ver + '...', 20000);
    (function next() {
      if (i >= files.length) {
        if (pkg['app.js'].indexOf("var VERSION = '" + ver + "'") < 0) { toast('La descarga no coincide con la versión. Intenta más tarde.'); return; }
        try { localStorage.setItem('lt_upd', JSON.stringify({ ver: ver, files: pkg })); } catch (e) { toast('No hay espacio para guardar la actualización.'); return; }
        toast('Listo. Reiniciando...'); setTimeout(function () { location.reload(); }, 800); return;
      }
      var f = files[i++];
      http(UPD + f + '?t=' + now(), 30000, function (t) { pkg[f] = t; next(); }, function (e) { toast('No se pudo descargar (' + e + ').'); });
    }());
  }

  /* ================= control remoto y puntero ================= */
  function onKey(e) {
    var k = e.keyCode;
    var t = e.target && e.target.tagName;
    if (t === 'INPUT' && k !== KEY.BACK) { return; }   /* el teclado de la TV escribe en el campo */
    if (k === KEY.BACK || k === KEY.ESC || (k >= 37 && k <= 40) || k === KEY.OK || k === KEY.BS) { e.preventDefault(); }
    if (k === KEY.BS) { k = KEY.BACK; }
    if (POP) { popKey(k); return; }
    if (SCR && SCR.key) { SCR.key(k); }
  }

  /* ================= inicio ================= */
  function build() {
    $('app').innerHTML = '<div id="lg" class="scr"></div><div id="main" class="scr"></div><div id="det" class="scr"></div>' +
      '<div id="pl" class="scr"><div id="vbox"></div><div id="subs"></div>' +
      '<div id="hud"><div id="hudTop"><div id="hudT"></div><div id="hudS"></div></div>' +
      '<div id="hudBot"><div id="tA"></div><div id="bar"><div id="barF"></div><div id="barK"></div></div><div id="tB"></div><div id="hudB"></div></div></div>' +
      '<div id="spin"><div id="spinW"><div id="spinC"></div><div id="spinP"></div></div><div id="spinT"></div></div><div id="perr"></div></div>' +
      '<div id="pop"></div><div id="toast"></div>';
    LOGIN.el = $('lg'); MAIN.el = $('main'); DET.el = $('det'); PLAYER.el = $('pl');
    $('hudB').onmouseover = function (e) { var i = hitIdx(e, $('hudB')); if (i >= 0 && PL) { PL.zone = 'btns'; PL.bf = i; hudShow(); } };
    $('hudB').onclick = function (e) { var i = hitIdx(e, $('hudB')); if (i >= 0 && PL && PL.B[i]) { PL.B[i].ok(); } };
    $('bar').onclick = function (e) {
      if (!PL || PL.live) { return; }
      var r = $('bar').getBoundingClientRect(), d = dur(); if (!d || !r.width) { return; }
      seekTo(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d);
    };
    $('pl').onmousemove = function () { if (PL && !PL.err) { hudShow(); } };
  }
  function init() {
    build();
    document.addEventListener('keydown', onKey, false);
    /* al volver a la app (botón Inicio de LG), el video se pausa y se guarda el punto */
    document.addEventListener('webkitvisibilitychange', function () {
      if (document.webkitHidden && PL && V && !PL.live) { try { V.pause(); } catch (e) {} histSave(PL.it, cur(), dur()); }
    }, false);
    WD = setInterval(watchdog, 1000);
    svcStart(null);   /* el servicio arranca ya, no al reproducir */
    var a = accts[0];
    if (!a) { showScreen(LOGIN); return; }
    acct = a; SRC = srcKey(a);
    showScreen(MAIN);
    /* se confirma la cuenta en segundo plano (no se hace esperar al usuario) */
    login(a, function () { $('navA').innerHTML = esc(acctLabel(acct)); }, function (e) { toast(e, 7000); });
    setTimeout(function () { checkUpdate(false); }, 8000);
  }
  window.YarcoLite = { version: VERSION };
  if (window.LT_TEST) { window.LT = { PL: function () { return PL; }, V: function () { return V; }, key: function (k) { onKey({ keyCode: KEY[k] || k, preventDefault: function () {}, target: {} }); }, SVC: SVC, playVod: playVod, seriesInfo: seriesInfo, cur: cur, dur: dur, QRS: function () { return QRS; } }; }
  init();
}());
