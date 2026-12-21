/* YarcoTV 4 — escrito desde cero para LG webOS 2 y 3 (ES5, sin librerías).
   Idea central: igual que IPTV Smarters, el video va DIRECTO al reproductor de la TV
   (sin servicio, sin proxy, sin convertir). A la TV no se le pregunta nada mientras
   el video carga; los idiomas se piden cuando el video ya avanza. */
(function () {
  'use strict';
  var VERSION = '4.2.17';
  /* versión de fábrica: a la que se puede volver desde Ajustes si una actualización futura falla */
  /* versión de fábrica = la estable elegida por el usuario (4.2.8). Vive en la rama estable-4.2.8, que no se toca nunca */
  var FAB_VER = '4.2.8';
  var FAB_URL = window.RT_FABURL || 'https://raw.githubusercontent.com/rissolay1/yarcotv/estable-' + FAB_VER + '/app/';
  var UPD = 'https://raw.githubusercontent.com/rissolay1/yarcotv/main/app/';
  var KEY = { L: 37, U: 38, R: 39, D: 40, OK: 13, BACK: 461, ESC: 27, BS: 8, PLAY: 415, PAUSE: 19, PP: 10252, STOP: 413,
    FF: 417, RW: 412, CHU: 33, CHD: 34, RED: 403, GREEN: 404, YELLOW: 405, BLUE: 406 };

  /* ---------- utilidades ---------- */
  function $(id) { return document.getElementById(id); }
  /* íconos dibujados con CSS: la letra de las TVs LG antiguas no trae ☰ ↺ ⓘ ✓ y salían como cuadritos */
  var ICONS = { '\u2630': 'ic-list', '\u21BA': 'ic-redo', '\u24D8': 'ic-info', '\u2713': 'ic-check', '\uFF0B': 'ic-plus' };
  /* «Desde el inicio»: flecha circular con un triángulo de reproducir, dibujada en SVG */
  var SVG_REDO = '<svg class="svgi" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 4.5V1.6L7.4 5.8 12 10V7a5.6 5.6 0 1 1-5.6 5.6H4A8 8 0 1 0 12 4.5z"/>' +
    '<path fill="currentColor" d="M10.4 9.9v5.4l4.4-2.7z"/></svg>';
  function icons(html) {
    return String(html).replace(/[\u2630\u21BA\u24D8\u2713\uFF0B]/g, function (c) { return c === '\u21BA' ? SVG_REDO : '<i class="ico ' + ICONS[c] + '"></i>'; });
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (html != null) { e.innerHTML = icons(html); } return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function now() { return new Date().getTime(); }
  function cls(e, c, on) { if (!e) { return; } var s = ' ' + e.className + ' ', h = s.indexOf(' ' + c + ' ') >= 0; if (on && !h) { e.className = (e.className + ' ' + c).replace(/^\s+/, ''); } else if (!on && h) { e.className = s.replace(' ' + c + ' ', ' ').replace(/^\s+|\s+$/g, ''); } }
  function tf(e, x, y) { var v = 'translate3d(' + (x || 0) + 'px,' + (y || 0) + 'px,0)'; e.style.webkitTransform = v; e.style.transform = v; }
  function rem() { return parseFloat(document.documentElement.style.fontSize) || 20; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clock(s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? h + ':' + pad(m) + ':' + pad(x) : m + ':' + pad(x);
  }
  /* carátulas de TMDB en tamaño chico (w300) y fondos en w780: menos memoria gráfica en la TV */
  function small(url, w) { return String(url || '').replace(/(image\.tmdb\.org\/t\/p\/)(original|w\d+)\//, '$1' + (w || (esWebOS2 ? 'w185' : 'w300')) + '/'); }
  function bg(e, url) { if (e) { e.style.backgroundImage = url ? 'url("' + String(url).replace(/"/g, '%22') + '")' : ''; } }
  function cleanName(s) { return String(s || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  var toastT = 0;
  function toast(msg, ms) {
    var t = $('toast'); if (!t) { return; }
    t.innerHTML = '<span>' + esc(msg) + '</span>'; cls(t, 'on', true);
    clearTimeout(toastT); toastT = setTimeout(function () { cls(t, 'on', false); }, ms || 3500);
  }

  /* pedido HTTP con tiempo límite */
  function http(url, ms, ok, fail) {
    var x = new XMLHttpRequest(), done = false;
    function end(err, txt) { if (done) { return; } done = true; clearTimeout(tm); if (err) { if (fail) { fail(err); } } else { ok(txt); } }
    var tm = setTimeout(function () { try { x.abort(); } catch (e) {} end('el servidor no respondió a tiempo'); }, ms);
    try {
      x.open('GET', url, true);
      x.onreadystatechange = function () {
        if (x.readyState !== 4) { return; }
        if (x.status >= 200 && x.status < 300 || (x.status === 0 && x.responseText)) { end(null, x.responseText); }
        else { end(x.status ? 'error ' + x.status : 'sin conexión'); }
      };
      x.send(null);
    } catch (e) { end('sin conexión'); }
    return { abort: function () { if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e2) {} } };
  }
  function httpJson(url, ms, ok, fail) {
    return http(url, ms, function (t) { var d; try { d = JSON.parse(t); } catch (e) { if (fail) { fail('respuesta no válida'); } return; } ok(d); }, fail);
  }

  /* servicios del sistema de la TV (solo se usan con el video YA reproduciendo) */
  function luna(uri, params, cb) {
    if (typeof PalmServiceBridge === 'undefined') { if (cb) { cb(null); } return null; }
    try {
      var b = new PalmServiceBridge();
      b.onservicecallback = function (m) { var r = null; try { r = JSON.parse(m); } catch (e) {} if (cb) { cb(r); } };
      b.call(uri, JSON.stringify(params || {}));
      return b;
    } catch (e) { if (cb) { cb(null); } return null; }
  }

  /* ---------- plataforma (con webOSTV.js de LG) ----------
     ¿Es una TV LG? y ¿qué tan vieja? webOS 1/2 no tienen "Chrome" en el navegador; webOS 3 = Chrome 38. */
  var UA = navigator.userAgent || '';
  var OLDWK = !/Chrome\//.test(UA) && /AppleWebKit\/53\d/.test(UA);
  var CHROME = (/Chrome\/(\d+)/.exec(UA) || [0, 0])[1] | 0;
  var WEBOS = window.webOS || null;
  var IS_TV = typeof window.PalmSystem !== 'undefined' || !!(WEBOS && WEBOS.platform && WEBOS.platform.tv);
  var DEV = { model: '', sdk: '' };
  /* ---------- esWebOS2: TVs con el navegador Chrome 38 (o WebKit 538 sin Chrome) ----------
     Solo con esta bandera se activan los arreglos de video y el modo ligero; en TVs más nuevas nada cambia.
     Ajustes › «Modo ligero» permite forzarlo (v4_w2 = 'on' / 'off'). */
  var esWebOS2 = false;
  function w2Detect() {
    var f = store.get('v4_w2', ''), auto = UA.indexOf('Chrome/38') !== -1 || OLDWK || /^[12]\./.test(DEV.sdk || '');
    if (window.RT_W2 != null) { f = window.RT_W2 ? 'on' : 'off'; }
    esWebOS2 = f === 'on' ? true : f === 'off' ? false : auto;
    W2AUTO = auto;
    try { cls(document.documentElement, 'webos2', esWebOS2); if (document.body) { cls(document.body, 'webos2', esWebOS2); } } catch (e) {}
    return esWebOS2;
  }
  var W2AUTO = false;
  /* se pide una sola vez al arrancar (nunca durante un video) */
  function devLoad() {
    try { if (IS_TV && WEBOS && WEBOS.deviceInfo) { WEBOS.deviceInfo(function (d) { DEV.model = (d && d.modelName) || ''; DEV.sdk = (d && (d.sdkVersion || d.version)) || ''; w2Detect(); }); } } catch (e) {}
  }
  /* salir de la app como pide LG (tecla Atrás en el inicio) */
  function appExit() {
    /* window.close() cierra la app de verdad (platformBack solo la mandaba al fondo y quedaba abierta);
       si la TV no la cierra, se vuelve al menú de LG como antes */
    try { window.close(); } catch (e3) {}
    setTimeout(function () {
      try { if (WEBOS && WEBOS.platformBack) { WEBOS.platformBack(); return; } } catch (e) {}
      try { if (window.PalmSystem && PalmSystem.platformBack) { PalmSystem.platformBack(); } } catch (e2) {}
    }, 400);
  }

  /* ---------- contenido para adultos: siempre oculto ---------- */
  var ADULT = /(^|[^a-z])(xxx|porn|porno|adult|adults|adultos?|\+ ?18|18 ?\+|hentai|erotic|er[oó]tic[oa]s?|playboy|brazzers|onlyfans|hustler)([^a-z]|$)|para adultos|adult swim|hot ?club|sexy ?hot/i;
  function adult(name) { return ADULT.test(String(name || '')); }
