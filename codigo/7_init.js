
  /* ================= agregar lista ================= */
  var LOGIN = { el: null, f: 0, items: [] };
  LOGIN.enter = function (arg) {
    LOGIN.canBack = !!(arg && arg.back) && !!acct;
    var b = $('lgBox');
    b.innerHTML = '<div id="lgLogo">YarcoTV</div><div id="lgSub">Ingresa los datos de tu lista IPTV (Xtream). También puedes pegar en «Servidor» el enlace completo get.php?username=…&amp;password=…</div>' +
      '<input class="inp" id="lgH" placeholder="Servidor (ej. http://servidor.com:80)" autocomplete="off">' +
      '<input class="inp" id="lgU" placeholder="Usuario" autocomplete="off">' +
      '<input class="inp" id="lgP" placeholder="Contraseña" autocomplete="off">' +
      '<div id="lgMsg"></div><div id="lgBtns"></div>';
    var btns = $('lgBtns');
    var go = pointable(el('div', 'btn pri', 'Conectar'), function () { LOGIN.f = 3; lgPaint(); }, lgGo); btns.appendChild(go);
    LOGIN.items = [$('lgH'), $('lgU'), $('lgP'), go];
    if (LOGIN.canBack) { var bk = pointable(el('div', 'btn', 'Volver'), function () { LOGIN.f = 4; lgPaint(); }, function () { showScreen(MAIN); }); btns.appendChild(bk); LOGIN.items.push(bk); }
    for (var i = 0; i < 3; i++) {
      (function (inp, i) {
        pointable(inp, function () { LOGIN.f = i; lgPaint(); }, function () { LOGIN.f = i; lgPaint(); try { inp.focus(); } catch (e) {} });
        inp.addEventListener('keydown', function (e) {
          var k = e.keyCode;
          if (k === KEY.OK) { e.preventDefault(); e.stopPropagation(); try { inp.blur(); } catch (x) {} if (i === 0) { lgParse(); } LOGIN.f = Math.min(i + 1, 3); lgPaint(); }
          else if (k === KEY.U || k === KEY.D || k === KEY.BACK) { e.preventDefault(); e.stopPropagation(); try { inp.blur(); } catch (x2) {} if (i === 0) { lgParse(); } if (k !== KEY.BACK) { LOGIN.f = Math.max(0, Math.min(LOGIN.items.length - 1, i + (k === KEY.U ? -1 : 1))); } lgPaint(); }
        }, false);
      }(LOGIN.items[i], i));
    }
    LOGIN.f = 0; lgPaint();
  };
  function lgParse() { var a = parseAccount($('lgH').value); if (a) { $('lgH').value = a.host; $('lgU').value = a.user; $('lgP').value = a.pass; } }
  function lgPaint() { for (var i = 0; i < LOGIN.items.length; i++) { cls(LOGIN.items[i], 'f', i === LOGIN.f); } }
  function lgGo() {
    lgParse();
    var a = { host: normHost($('lgH').value), user: cleanName($('lgU').value), pass: cleanName($('lgP').value) };
    if (!a.host || !a.user || !a.pass) { $('lgMsg').innerHTML = 'Completa servidor, usuario y contraseña.'; return; }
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
        store.set('rt_upd', { ver: lv, files: pkg, at: now() }); store.set('rt_upd_new', lv);
        toast('Listo. Reiniciando YarcoTV…'); setTimeout(function () { location.reload(); }, 1200); return;
      }
      var f = files[i++];
      http(UPD + f + bust, 45000, function (t) { pkg[f] = t; next(); }, function () { toast('No se pudo descargar la actualización.'); });
    }());
  }

  /* ================= arranque ================= */
  function fit() { document.documentElement.style.fontSize = (Math.max(320, window.innerHeight || 720) / 54) + 'px'; }
  function onKey(e) {
    var k = e.keyCode, a = document.activeElement;
    if (a && a.tagName === 'INPUT') { return; }
    if (PTR && k >= 37 && k <= 40) { ptr(false); }
    if ([KEY.L, KEY.U, KEY.R, KEY.D, KEY.OK, KEY.BACK, KEY.BS, KEY.ESC, KEY.CHU, KEY.CHD].indexOf(k) >= 0) { e.preventDefault(); }
    try {
      if (POP) { popKey(k); return; }
      if (SCR && SCR.key) { SCR.key(k); }
    } catch (err) { if (window.console) { console.log('tecla', err && err.message); } }
  }
  function onOver(e) { var t = findUp(e.target, '_pf'); if (t) { if (!PTR) { ptr(true); } if (POP && !inside(t, $('pop'))) { return; } t._pf(); } }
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
      '<div id="detBtns"></div><div id="detSeas"></div><div id="detEpsW"><div id="detEps"></div></div></div>' +
      '<div id="pl" class="scr"><div id="vbox"></div><div id="plSpin"><div class="spn"></div><div id="plSpinTx"></div></div>' +
      '<div id="hud"><div id="hudTop"><div id="hudT"></div><div id="hudS"></div></div><div id="hudBot"><div id="bar"><div id="barB"></div><div id="barF"></div><div id="barK"></div><div id="barTip"></div></div>' +
      '<div id="hudT1"></div><div id="hudT2"></div><div id="hudBtns"></div></div></div><div id="subBox"></div><div id="plMsg"></div></div>' +
      '<div id="pop"><div id="popBox"><div id="popT"></div><div id="popS"></div><div id="popL"><div id="popLI"></div></div></div></div>' +
      '<div id="toast"></div><div id="boot2">Conectando con tu lista…</div>';
    LOGIN.el = $('login'); DETS.el = $('det'); PLS.el = $('pl');
    mainBuild();
    document.addEventListener('keydown', onKey, false);
    document.addEventListener('mouseover', onOver, false);
    document.addEventListener('click', onClick, false);
    document.addEventListener('mousewheel', onWheel, { passive: false });
    document.addEventListener('webOSRelaunch', function () { if (SCR === PLS) { return; } }, false);
    document.addEventListener('visibilitychange', function () { if (document.hidden && SCR === PLS && V && !V.paused) { plSave(); } }, false);
    var b2 = $('boot2');
    function ready() { if (b2 && b2.parentNode) { b2.parentNode.removeChild(b2); } }
    if (!accts.length) { ready(); showScreen(LOGIN, {}); return; }
    var lastKey = store.get('v4_cur', ''), first = accts[0];
    for (var i = 0; i < accts.length; i++) { if (srcKey(accts[i]) === lastKey) { first = accts[i]; } }
    login(first, function () { store.set('v4_cur', SRC); ready(); showScreen(MAIN); openView(0); setTimeout(function () { checkUpdate(false); }, 8000); },
      function (e) { ready(); showScreen(LOGIN, {}); $('lgMsg').innerHTML = esc(e); $('lgH').value = first.host; $('lgU').value = first.user; $('lgP').value = first.pass; });
  }
  var _login = login;
  login = function (a, ok, fail) { _login(a, function () { store.set('v4_cur', SRC); ok(); }, fail); };

  /* la página de arranque (boot.js) carga este archivo cuando el cuerpo ya existe */
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init, false); } else { init(); }
  window.YarcoTV = { version: VERSION, state: function () { return { screen: SCR === MAIN ? 'main' : SCR === DETS ? 'det' : SCR === PLS ? 'pl' : SCR === LOGIN ? 'login' : '?', view: NAV[MAIN.view].id, zone: MAIN.zone, pl: PL ? { started: PL.started, live: PL.live, hud: PL.hud, zone: PL.zone, acc: PL.acc, url: PL.urls && PL.urls[PL.ui] ? 'ok' : '' } : null }; } };
}());
