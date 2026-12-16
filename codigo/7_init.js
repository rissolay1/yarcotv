
  /* ================= agregar lista ================= */
  var LOGIN = { el: null, f: 0, items: [] };
  LOGIN.enter = function (arg) {
    LOGIN.mode = arg && arg.mode === 'os' ? 'os' : '';
    LOGIN.canBack = !!(arg && arg.back) && (!!acct || LOGIN.mode === 'os');
    var b = $('lgBox');
    var q = $('lgQr');
    if (!q) { q = el('div', ''); q.id = 'lgQr'; LOGIN.el.appendChild(q); }
    q.innerHTML = '<div id="lgQrT">Usa tu celular</div><canvas id="lgQrC" width="360" height="360"></canvas>' +
      '<div class="lgQrH">1. Escanea el código con la cámara del celular.</div><div class="lgQrH">2. Escribe tu lista y toca «Enviar a la TV».</div><div id="lgQrS"></div>';
    b.innerHTML = '<div id="lgLogo">YarcoTV</div><div id="lgSub">Ingresa los datos de tu lista IPTV (Xtream). También puedes pegar en «Servidor» el enlace completo get.php?username=…&amp;password=…</div>' +
      '<input class="inp" id="lgH" placeholder="Servidor (ej. http://servidor.com:80)" autocomplete="off">' +
      '<input class="inp" id="lgU" placeholder="Usuario" autocomplete="off">' +
      '<input class="inp" id="lgP" placeholder="Contraseña" autocomplete="off">' +
      '<div id="lgMsg"></div><div id="lgBtns"></div>';
    if (LOGIN.mode === 'os') {
      var oc = osCfg() || {};
      q.innerHTML = q.innerHTML.replace('Escribe tu lista', 'Escribe tu clave');
      b.innerHTML = '<div id="lgLogo">Subtítulos en línea</div><div id="lgSub">Pon tu clave (API Key) de OpenSubtitles.com. Se crea gratis en opensubtitles.com/consumers. El usuario y la contraseña son opcionales y dan más descargas por día. Todo queda guardado solo en esta TV.</div>' +
        '<input class="inp" id="lgH" placeholder="API Key de OpenSubtitles" autocomplete="off">' +
        '<input class="inp" id="lgU" placeholder="Usuario de OpenSubtitles (opcional)" autocomplete="off">' +
        '<input class="inp" id="lgP" placeholder="Contraseña de OpenSubtitles (opcional)" autocomplete="off">' +
        '<div id="lgMsg"></div><div id="lgBtns"></div>';
      $('lgH').value = oc.key || ''; $('lgU').value = oc.user || ''; $('lgP').value = oc.pass || '';
    }
    var btns = $('lgBtns');
    var go = pointable(el('div', 'btn pri', LOGIN.mode === 'os' ? 'Guardar' : 'Conectar'), function () { LOGIN.f = 3; lgPaint(); }, lgGo); btns.appendChild(go);
    LOGIN.items = [$('lgH'), $('lgU'), $('lgP'), go];
    if (LOGIN.canBack) { var bk = pointable(el('div', 'btn', 'Volver'), function () { LOGIN.f = 4; lgPaint(); }, function () { showScreen(MAIN); }); btns.appendChild(bk); LOGIN.items.push(bk); }
    for (var i = 0; i < 3; i++) {
      (function (inp, i) {
        pointable(inp, function () { LOGIN.f = i; lgPaint(); }, function () { LOGIN.f = i; lgPaint(); try { inp.focus(); } catch (e) {} });
        inp.addEventListener('keydown', function (e) {
          var k = e.keyCode;
          if (k === KEY.OK) { e.preventDefault(); e.stopPropagation(); try { inp.blur(); } catch (x) {} if (i === 0 && !LOGIN.mode) { lgParse(); } LOGIN.f = Math.min(i + 1, 3); lgPaint(); }
          else if (k === KEY.U || k === KEY.D || k === KEY.BACK) { e.preventDefault(); e.stopPropagation(); try { inp.blur(); } catch (x2) {} if (i === 0) { lgParse(); } if (k !== KEY.BACK) { LOGIN.f = Math.max(0, Math.min(LOGIN.items.length - 1, i + (k === KEY.U ? -1 : 1))); } lgPaint(); }
        }, false);
      }(LOGIN.items[i], i));
    }
    LOGIN.f = 0; lgPaint();
    qrStart();
  };
  LOGIN.leave = function () { qrStop(); };

  /* ---------- poner la lista desde el celular (código QR) ----------
     La TV muestra un QR con una página para el celular. El celular cifra los datos con la clave del QR
     y los deja en un canal público de paso (ntfy.sh) con un nombre al azar; la TV los recoge y descifra. */
  var NTFY = window.RT_NTFY || 'http://ntfy.sh';   /* http en la TV: las TVs antiguas no reconocen el certificado de ntfy.sh; el contenido va cifrado */
  var PHONE = window.RT_PHONE || 'https://raw.githack.com/rissolay1/yarcotv/main/web/lista.html';
  var QRS = { t: 0 };
  function rnd(n) { var c = 'abcdefghijkmnpqrstuvwxyz23456789', s = ''; for (var i = 0; i < n; i++) { s += c.charAt(Math.floor(Math.random() * c.length)); } return s; }
  function imul(a, b) { var ah = (a >>> 16) & 65535, al = a & 65535, bh = (b >>> 16) & 65535, bl = b & 65535; return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0)) | 0; }
  function keyStream(key, n) {
    var s = 2166136261, i, out = [];
    for (i = 0; i < key.length; i++) { s = imul(s ^ key.charCodeAt(i), 16777619) >>> 0; }
    if (!s) { s = 1; }
    for (i = 0; i < n; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; out.push(s & 255); }
    return out;
  }
  function unseal(txt, key) {
    try {
      if (String(txt).indexOf('yv1:') !== 0) { return null; }
      var raw = atob(String(txt).slice(4)), ks = keyStream(key, raw.length), o = '';
      for (var i = 0; i < raw.length; i++) { o += String.fromCharCode(raw.charCodeAt(i) ^ ks[i]); }
      return JSON.parse(decodeURIComponent(escape(o)));
    } catch (e) { return null; }
  }
  function qrDraw(cv, text) {
    var q = new RTQR(-1, 1); q.addData(text); q.make();
    var n = q.getModuleCount(), quiet = 3, tot = n + quiet * 2, px = Math.floor(cv.width / tot), off = Math.floor((cv.width - px * tot) / 2), g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000000';
    for (var r = 0; r < n; r++) { for (var c = 0; c < n; c++) { if (q.isDark(r, c)) { g.fillRect(off + (c + quiet) * px, off + (r + quiet) * px, px, px); } } }
  }
  function qrStart() {
    qrStop();
    var box = $('lgQr'); if (!box || typeof RTQR === 'undefined') { if (box) { box.style.display = 'none'; } return; }
    QRS.topic = 'yarcotv-' + rnd(20); QRS.key = rnd(20); QRS.since = Math.floor(now() / 1000) - 10; QRS.busy = false;
    var url = PHONE + '#t=' + QRS.topic + '&k=' + QRS.key + (LOGIN.mode === 'os' ? '&m=os' : '') + (window.RT_NTFY ? '&n=' + encodeURIComponent(NTFY) : '');
    try { qrDraw($('lgQrC'), url); } catch (e) { box.style.display = 'none'; return; }
    $('lgQrS').innerHTML = 'Esperando los datos del celular…';
    var mine = QRS.topic;
    QRS.t = setInterval(function () {
      if (QRS.busy || QRS.topic !== mine) { return; }
      QRS.busy = true;
      http(NTFY + '/' + mine + '/json?poll=1&since=' + QRS.since, 10000, function (t) {
        QRS.busy = false;
        var lines = String(t || '').split(/\r?\n/), j, m, a;
        for (j = 0; j < lines.length; j++) {
          try { m = JSON.parse(lines[j]); } catch (e) { continue; }
          if (!m || m.event !== 'message') { continue; }
          a = unseal(m.message, QRS.key);
          if (a && a.oskey && LOGIN.mode === 'os' && QRS.topic === mine) {
            qrStop(); $('lgQrS').innerHTML = 'Clave recibida.';
            $('lgH').value = a.oskey; $('lgU').value = a.osuser || ''; $('lgP').value = a.ospass || ''; lgGo(); return;
          }
          if (a && a.host && a.user && a.pass && QRS.topic === mine && !LOGIN.mode) {
            qrStop(); $('lgQrS').innerHTML = 'Datos recibidos. Conectando…';
            $('lgH').value = a.host; $('lgU').value = a.user; $('lgP').value = a.pass; lgGo(); return;
          }
        }
      }, function () { QRS.busy = false; });
    }, 3000);
  }
  function qrStop() { clearInterval(QRS.t); QRS.t = 0; QRS.topic = ''; }
  function lgParse() { if (LOGIN.mode) { return; } var a = parseAccount($('lgH').value); if (a) { $('lgH').value = a.host; $('lgU').value = a.user; $('lgP').value = a.pass; } }
  function lgPaint() { for (var i = 0; i < LOGIN.items.length; i++) { cls(LOGIN.items[i], 'f', i === LOGIN.f); } }
  function lgGo() {
    if (LOGIN.mode === 'os') {
      var k = String($('lgH').value || '').replace(/\s+/g, ''), u = String($('lgU').value || '').replace(/^\s+|\s+$/g, ''), pw = String($('lgP').value || '');
      if (k.length < 10) { $('lgMsg').innerHTML = 'Escribe la API Key (la ves en opensubtitles.com/consumers), o usa el código QR con tu celular.'; return; }
      var old = store.get('v4_os', null);
      store.set('v4_os', { key: k, user: u, pass: u ? pw : '' }); OS.tok = null;
      $('lgMsg').innerHTML = 'Probando la clave…';
      osTest(function (e) {
        if (e && /no es válida|incorrectos/.test(e)) {   /* clave o usuario malos: no se guardan */
          if (old) { store.set('v4_os', old); } else { store.del('v4_os'); }
          OS.tok = null; $('lgMsg').innerHTML = 'No se guardó: ' + esc(e) + '.'; if (!QRS.topic) { qrStart(); } return;
        }
        if (e) { $('lgMsg').innerHTML = 'Se guardó, pero la TV no pudo comprobarla: ' + esc(e) + '.'; return; }
        toast('Subtítulos en línea activados'); showScreen(MAIN); if (typeof setBuild === 'function') { setBuild(); }
      });
      return;
    }
    lgParse();
    var a = { host: normHost($('lgH').value), user: cleanName($('lgU').value), pass: cleanName($('lgP').value) };
    if (!a.host || !a.user || !a.pass) { $('lgMsg').innerHTML = 'Completa servidor, usuario y contraseña, o usa el código QR con tu celular.'; return; }
    $('lgMsg').innerHTML = 'Conectando…';
    login(a, function () { resetViews(); showScreen(MAIN); openView(0); }, function (e) { $('lgMsg').innerHTML = esc(e); });
  }
  LOGIN.key = function (k) {
    if (k === KEY.U) { LOGIN.f = Math.max(0, LOGIN.f - 1); }
    else if (k === KEY.D) { LOGIN.f = Math.min(LOGIN.items.length - 1, LOGIN.f + 1); }
    else if (k === KEY.L && LOGIN.f > 3) { LOGIN.f--; }
    else if (k === KEY.R && LOGIN.f >= 3 && LOGIN.f < LOGIN.items.length - 1) { LOGIN.f++; }
    else if (k === KEY.OK) { var e = LOGIN.items[LOGIN.f]; if (e._po) { e._po(); } return; }
    else if (k === KEY.BACK || k === KEY.ESC) { if (LOGIN.canBack) { showScreen(MAIN); } else { askExit(); } return; }
    lgPaint();
  };

  /* ================= actualizaciones (misma carpeta de GitHub que la versión anterior) ================= */
  function vcmp(a, b) { a = String(a || '0').split('.'); b = String(b || '0').split('.'); for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = +a[i] || 0, y = +b[i] || 0; if (x !== y) { return x > y ? 1 : -1; } } return 0; }
  function checkUpdate(manual) {
    if (manual) { toast('Buscando una versión nueva…'); }
    httpJson(UPD + 'version.json?t=' + now(), 12000, function (j) {
      var lv = String((j && (j.latest || j.version)) || '');
      if (!lv || vcmp(lv, VERSION) <= 0) { if (manual) { toast('Ya tienes la versión más reciente (' + VERSION + ')'); } return; }
      var ask = function () {
        if (SCR === PLS || POP) { setTimeout(ask, 20000); return; }
        pop('Hay una versión nueva: ' + lv, j.notas || 'Mejoras y correcciones.', [{ t: 'Instalar ahora', ok: function () { getUpdate(lv); } }, { t: 'Más tarde' }]);
      };
      ask();
    }, function () { if (manual) { toast('Sin conexión con GitHub. Revisa el internet de la TV.'); } });
  }
  function getUpdate(lv) {
    var files = ['body.html', 'app.css', 'qr.js', 'app.js'], pkg = {}, i = 0, bust = '?t=' + now();
    toast('Descargando la versión ' + lv + '…', 60000);
    (function next() {
      if (i >= files.length) {
        if (!pkg['app.js'] || pkg['app.js'].length < 2000) { toast('La descarga llegó incompleta. Intenta otra vez.'); return; }
        store.set('rt_upd', { ver: lv, files: pkg, at: now() }); store.set('rt_upd_new', lv); store.del('rt_fab_on');
        toast('Listo. Reiniciando YarcoTV…'); setTimeout(function () { location.reload(); }, 1200); return;
      }
      var f = files[i++];
      http(UPD + f + bust, 45000, function (t) { pkg[f] = t; next(); }, function () { toast('No se pudo descargar la actualización.'); });
    }());
  }

  /* ================= versión de fábrica ================= */
  var FAB_FILES = ['body.html', 'app.css', 'qr.js', 'app.js'];
  function fabSaved() { var f = store.get('rt_fab', null); return f && f.ver === FAB_VER && f.files && f.files['app.js'] ? f : null; }
  /* la primera vez que corre la versión de fábrica, se guarda una copia completa en la TV */
  function fabSnapshot() {
    if (VERSION !== FAB_VER || fabSaved()) { return; }
    var up = store.get('rt_upd', null);
    if (window.RT_REMOTE && up && up.ver === FAB_VER && up.files) { store.set('rt_fab', { ver: FAB_VER, files: up.files, at: now() }); return; }
    if (window.RT_REMOTE) { return; }
    var pkg = {}, i = 0;
    (function next() {
      if (i >= FAB_FILES.length) { store.set('rt_fab', { ver: FAB_VER, files: pkg, at: now() }); return; }
      var f = FAB_FILES[i++];
      http(f, 8000, function (t) { pkg[f] = t; next(); }, function () {});
    }());
  }
  function fabUse(files) {
    if (files) { store.set('rt_fab', { ver: FAB_VER, files: files, at: now() }); }
    store.set('rt_fab_on', true); store.set('rt_fab_bundled', window.RT_BUNDLED || '');
    store.del('rt_upd');
    toast('Volviendo a la versión de fábrica ' + FAB_VER + '…'); setTimeout(function () { location.reload(); }, 1200);
  }
  function fabRestore() {
    if (fabSaved()) { fabUse(null); return; }
    /* sin copia en la TV: se baja desde GitHub (etiqueta fija que nunca cambia) */
    toast('Descargando la versión de fábrica…', 60000);
    var pkg = {}, i = 0;
    (function next() {
      if (i >= FAB_FILES.length) { if (pkg['app.js'] && pkg['app.js'].length > 2000) { fabUse(pkg); } else { toast('La descarga llegó incompleta. Intenta otra vez.'); } return; }
      var f = FAB_FILES[i++];
      http(FAB_URL + f, 45000, function (t) { pkg[f] = t; next(); }, function () { toast('No se pudo descargar la versión de fábrica. Revisa el internet de la TV.'); });
    }());
  }
  function fabMenu() {
    var on = !!window.RT_FAB || (VERSION === FAB_VER);
    pop('Versión de fábrica: ' + FAB_VER,
      on ? 'Ya estás usando la versión de fábrica. Si una actualización futura falla, vuelve aquí para regresar a ella.' :
        'Estás en la versión ' + VERSION + '. Si algo anda mal, puedes volver a la ' + FAB_VER + '. Tus listas, «Mi lista» y lo que estabas viendo se conservan.',
      on ? [{ t: 'Cerrar' }] : [{ t: 'Volver a la versión ' + FAB_VER, ok: fabRestore }, { t: 'Cancelar' }], { f: on ? 0 : 1 });
  }

  /* ================= arranque ================= */
  function fit() { document.documentElement.style.fontSize = (Math.max(320, window.innerHeight || 720) / 54) + 'px'; }
  function onKey(e) {
    var k = e.keyCode, a = document.activeElement;
    if (a && a.tagName === 'INPUT') { return; }
    if (k >= 37 && k <= 40) { MOVED = false; if (PTR) { ptr(false); } }
    if ([KEY.L, KEY.U, KEY.R, KEY.D, KEY.OK, KEY.BACK, KEY.BS, KEY.ESC, KEY.CHU, KEY.CHD].indexOf(k) >= 0) { e.preventDefault(); }
    try {
      if (POP) { popKey(k); return; }
      if (SCR && SCR.key) { SCR.key(k); }
    } catch (err) { if (window.console) { console.log('tecla', err && err.message); } }
  }
  /* el puntero solo cuenta si de verdad se movió: una tarjeta que aparece debajo del puntero quieto no se roba el foco */
  var MOVED = false;
  function onMove() { MOVED = true; }
  function onOver(e) { if (!MOVED) { return; } var t = findUp(e.target, '_pf'); if (t) { if (!PTR) { ptr(true); } if (POP && !inside(t, $('pop'))) { return; } t._pf(); } }
  function inside(e, box) { while (e) { if (e === box) { return true; } e = e.parentNode; } return false; }
  function onClick(e) { var t = findUp(e.target, '_po'); if (t) { if (POP && !inside(t, $('pop'))) { return; } if (t.tagName === 'INPUT') { t._pf && t._pf(); try { t.focus(); } catch (x) {} return; } t._po(); } }
  function onWheel(e) {
    var d = (e.wheelDelta || -e.deltaY || 0) > 0 ? KEY.U : KEY.D; e.preventDefault();
    if (POP) { popKey(d); return; }
    if (SCR && SCR.key && SCR !== PLS) { SCR.key(d); }
  }
  function init() {
    fit(); devLoad(); window.addEventListener('resize', fit, false);
    var app = $('app');
    app.innerHTML =
      '<div id="login" class="scr"><div id="lgBox"></div></div>' +
      '<div id="main" class="scr"><div id="vHome" class="view"></div><div id="vLive" class="view"></div><div id="vMovie" class="view"></div><div id="vSeries" class="view"></div>' +
      '<div id="vFav" class="view"></div><div id="vSearch" class="view"></div><div id="vSet" class="view"></div>' +
      '<div id="nav"><div id="navLogo">YARCOTV</div><div id="navItems"></div><div id="navAcct" class="ell"></div></div></div>' +
      '<div id="det" class="scr"><div id="detBg"></div><div id="detShade"></div><div id="detPo"></div><div id="detTx"><div id="detTitle"></div><div id="detMeta"></div><div id="detPlot"></div><div id="detCast"></div></div>' +
      '<div id="detBtns"></div><div id="detSeas"></div><div id="detEpsW"><div id="detEps"></div></div>' +
      '<div id="detMore" class="hide"><div id="detMoreT"></div><div id="detMoreS"><div id="detMoreI"></div></div></div></div>' +
      '<div id="pl" class="scr"><div id="vbox"></div><div id="plSpin"><div class="spn"></div><div id="plSpinTx"></div></div>' +
      '<div id="hud"><div id="hudTop"><div id="hudT"></div><div id="hudS"></div></div><div id="hudBot"><div id="bar"><div id="barB"></div><div id="barF"></div><div id="barK"></div><div id="barTip"></div></div>' +
      '<div id="hudT1"></div><div id="hudT2"></div><div id="hudBtns"></div></div></div><div id="subBox"></div><div id="plMsg"></div></div>' +
      '<div id="pop"><div id="popBox"><div id="popT"></div><div id="popS"></div><div id="popL"><div id="popLI"></div></div></div></div>' +
      '<div id="toast"></div><div id="boot2">Conectando con tu lista…</div>';
    LOGIN.el = $('login'); DETS.el = $('det'); PLS.el = $('pl');
    mainBuild();
    document.addEventListener('keydown', onKey, false);
    document.addEventListener('mouseover', onOver, false);
    document.addEventListener('mousemove', onMove, false);
    document.addEventListener('click', onClick, false);
    document.addEventListener('mousewheel', onWheel, { passive: false });
    document.addEventListener('webOSRelaunch', function () { if (SCR === PLS) { return; } }, false);
    document.addEventListener('visibilitychange', function () { if (document.hidden && SCR === PLS && V && !V.paused) { plSave(); } }, false);
    var b2 = $('boot2');
    function ready() { if (b2 && b2.parentNode) { b2.parentNode.removeChild(b2); } }
    if (!accts.length) { ready(); showScreen(LOGIN, {}); return; }
    var lastKey = store.get('v4_cur', ''), first = accts[0];
    for (var i = 0; i < accts.length; i++) { if (srcKey(accts[i]) === lastKey) { first = accts[i]; } }
    login(first, function () { store.set('v4_cur', SRC); ready(); showScreen(MAIN); openView(0); setTimeout(function () { checkUpdate(false); }, 8000); setTimeout(fabSnapshot, 12000); },
      function (e) { ready(); showScreen(LOGIN, {}); $('lgMsg').innerHTML = esc(e); $('lgH').value = first.host; $('lgU').value = first.user; $('lgP').value = first.pass; });
  }
  var _login = login;
  login = function (a, ok, fail) { _login(a, function () { store.set('v4_cur', SRC); ok(); }, fail); };

  /* la página de arranque (boot.js) carga este archivo cuando el cuerpo ya existe */
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init, false); } else { init(); }
  window.YarcoTV = { version: VERSION, state: function () { return { screen: SCR === MAIN ? 'main' : SCR === DETS ? 'det' : SCR === PLS ? 'pl' : SCR === LOGIN ? 'login' : '?', view: NAV[MAIN.view].id, zone: MAIN.zone, subs: { on: SUBS.on, off: SUBS.off, n: SUBS.list.length }, pl: PL ? { started: PL.started, live: PL.live, hud: PL.hud, zone: PL.zone, acc: PL.acc, url: PL.urls && PL.urls[PL.ui] ? 'ok' : '' } : null }; } };
}());
