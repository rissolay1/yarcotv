/* YarcoTV 2 - app nueva desde cero para LG webOS 2.0 en adelante.
   ES5 solamente (WebKit 538 de webOS 2). Un solo <video> para todo.
   El servicio de la TV (proxy y modo fluido con FFmpeg) se usa tal cual, sin cambios. */
(function () {
  'use strict';
  var VERSION = '2.1.12';
  var UPD_BASE = 'https://raw.githubusercontent.com/rissolay1/yarcotv/main/app/';
  var OLD_VER = '1.1.12', OLD_BASE = 'https://raw.githubusercontent.com/rissolay1/rissotv/7adda30/yarco/app/';
  var K = { L: 37, U: 38, R: 39, D: 40, OK: 13, BACK: 461, ESC: 27, BS: 8, PLAY: 415, PAUSE: 19, PP: 10252, STOP: 413, FF: 417, RW: 412,
    CHU: 33, CHD: 34, RED: 403, GREEN: 404, YEL: 405, BLUE: 406, INFO: 457 };

  /* ================= utilidades ================= */
  function $(id) { return document.getElementById(id); }
  function mk(tag, cls, html) { var d = document.createElement(tag || 'div'); if (cls) { d.className = cls; } if (html != null) { d.innerHTML = html; } return d; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function now() { return new Date().getTime(); }
  /* puntero del Magic Remote: on = la flecha esta en pantalla; hov = se esta atendiendo un paso del puntero
     (mientras hov, las listas marcan la seleccion pero no se desplazan) */
  var PTR = { on: false, hov: false, whl: false };
  /* con la flecha en pantalla ninguna lista se acomoda sola (ni al pasar, ni cuando algo termina de cargar);
     solo la rueda, las flechas de las filas o los botones de direccion la desplazan */
  function ptrKeep() { return (PTR.hov || PTR.on) && !PTR.whl; }
  function trim(s) { return String(s == null ? '' : s).replace(/^\s+|\s+$/g, ''); }
  function enc(s) { return encodeURIComponent(String(s)); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function cssUrl(u) { return 'url("' + String(u).replace(/"/g, '%22').replace(/\\/g, '%5C') + '")'; }
  function addC(el, c) { if (el && el.classList) { el.classList.add(c); } }
  function remC(el, c) { if (el && el.classList) { el.classList.remove(c); } }
  function togC(el, c, on) { if (el && el.classList) { if (on) { el.classList.add(c); } else { el.classList.remove(c); } } }
  function setTf(el, v) { if (el && el._tf !== v) { el._tf = v; el.style.webkitTransform = v; el.style.transform = v; } }
  function setTx(el, v) { if (el && el._tx !== v) { el._tx = v; el.textContent = v; } }
  function plain(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[áàäâã]/g, 'a').replace(/[éèëê]/g, 'e').replace(/[íìïî]/g, 'i').replace(/[óòöôõ]/g, 'o').replace(/[úùüû]/g, 'u').replace(/ñ/g, 'n');
  }
  var LS = {
    get: function (k, d) { try { var v = window.localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  };
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? h + ':' + pad2(m) + ':' + pad2(x) : m + ':' + pad2(x);
  }
  function fmtDur(s) {
    s = Math.floor(s || 0); if (s < 60) { return ''; }
    var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
    return h ? h + ' h ' + (m ? m + ' min' : '') : m + ' min';
  }
  function parseDur(v) {
    if (v == null || v === '') { return 0; }
    if (typeof v === 'number') { return v; }
    var m = /^(\d+):(\d+):(\d+)/.exec(String(v));
    if (m) { return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]); }
    var n = parseInt(v, 10); return isNaN(n) ? 0 : n;
  }
  function clockNow() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function hm(ts) { var d = new Date(ts * 1000); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }

  /* registro para el diagnostico (sin usuario ni contrasena) */
  var LOG = [], T0 = now();
  function hideCred(s) {
    s = String(s);
    if (acct && acct.user) { s = s.split(acct.user).join('***'); s = s.split(enc(acct.user)).join('***'); }
    if (acct && acct.pass) { s = s.split(acct.pass).join('***'); s = s.split(enc(acct.pass)).join('***'); }
    return s;
  }
  function log(s) { LOG.push(Math.round((now() - T0) / 100) / 10 + 's ' + hideCred(s)); if (LOG.length > 150) { LOG.shift(); } }

  /* ---------- filtro de adultos (siempre activo) ---------- */
  var ADULT_CAT = /(xxx|porn|porno|adult|adulto|adultos|erotic|erotico|erotica|sexo|\bsex\b|sexy|hentai|playboy|brazzers|nsfw|onlyfans|xvideos|private|\+\s?18|18\s?\+|for adults|blue movie|hustler|redlight|red light|penthouse|dorcel)/;
  var ADULT_ITEM = /(\bxxx|porn|porno|hentai|erotic|playboy|brazzers|nsfw|onlyfans|xvideos|\+\s?18|18\s?\+|penthouse|hustler|dorcel|redlight|red light|\bsex\b|sexo|sexual|desnud|\bnude|naked|lesbian|milf|stripper|swinger|ecchi|^adult\s*\|)/;
  var ADULT_OK = /(pistola desnuda|supervivencia al desnudo|naked gun|^xxx\s*[\(:2]|maxxxine)/;
  function adultCat(name) { return ADULT_CAT.test(plain(name)); }
  function adultItem(name, flag) {
    if (String(flag) === '1') { return true; }
    var s = plain(name);
    if (ADULT_OK.test(s)) { return false; }
    return ADULT_ITEM.test(s);
  }
  var KIDS_RE = /(infantil|kids|nino|nina|disney|cartoon|animad|animacion|dibujo|pixar|nickelodeon|toons|peppa|paw patrol|barbie|lego|familia)/;

  /* ---------- red ---------- */
  function xhr(url, ms, ok, fail) {
    var x = new XMLHttpRequest(), done = false, tm = null;
    function end(err, t) { if (done) { return; } done = true; clearTimeout(tm); if (err) { if (fail) { fail(err); } } else { ok(t); } }
    try {
      x.open('GET', url, true);
      x.onreadystatechange = function () {
        if (x.readyState === 4) {
          if ((x.status >= 200 && x.status < 300) || (x.status === 0 && x.responseText)) { end(null, x.responseText); }
          else { end(x.status ? 'error ' + x.status : 'sin conexion'); }
        }
      };
      x.send(null);
    } catch (e) { end('sin conexion'); return { abort: function () {} }; }
    tm = setTimeout(function () { try { x.abort(); } catch (e2) {} end('tiempo agotado'); }, ms || 20000);
    return { abort: function () { if (!done) { done = true; clearTimeout(tm); try { x.abort(); } catch (e3) {} } } };
  }
  function getJSON(url, ms, ok, fail) {
    return xhr(url, ms, function (t) {
      var o = null; try { o = JSON.parse(t); } catch (e) { if (fail) { fail('respuesta no valida'); } return; }
      ok(o);
    }, fail);
  }

  /* ---------- servicios de la TV (luna) ---------- */
  function luna(uri, params, cb) {
    if (typeof PalmServiceBridge === 'undefined') { if (cb) { cb(null); } return null; }
    try {
      var br = new PalmServiceBridge();
      br.onservicecallback = function (m) { var r = null; try { r = JSON.parse(m); } catch (e) {} if (cb) { cb(r); } };
      br.call(uri, JSON.stringify(params || {}));
      return br;
    } catch (e2) { if (cb) { cb(null); } return null; }
  }
  function devInfo() { try { var d = window.PalmSystem && window.PalmSystem.deviceInfo; return (typeof d === 'string' ? JSON.parse(d) : d) || {}; } catch (e) { return {}; } }
  /* version de webOS. OJO: en webOS 3.0 la TV entrega el numero de firmware (p. ej. 05.70.55) donde deberia ir
     la version, y la app la confundia con webOS 5. Se usa primero el navegador de la TV, que no engaña:
     Chrome 38 = webOS 3.0, Chrome 53 = webOS 3.5/4, Chrome 68 = webOS 5, Chrome 79 = webOS 6; sin Chrome = webOS 1/2.
     Despues el año del modelo (UH/LH = 2016 = webOS 3.0). */
  function chromeMajor() { var m = /Chrome\/(\d+)/.exec(navigator.userAgent || ''); return m ? parseInt(m[1], 10) : 0; }
  function modelWebos() {
    var md = String(devInfo().modelName || '').toUpperCase();
    if (/^\d{2}(LB|UB)/.test(md)) { return 1; }
    if (/^\d{2}(LF|UF|EF|EG)/.test(md)) { return 2; }
    if (/^\d{2}(LH|UH|SH)|^OLED\d{2}[BCEG]6/.test(md)) { return 3; }
    return 0;
  }
  function webosMajor() {
    var mw = modelWebos(); if (mw) { return mw; }
    var cr = chromeMajor();
    if (cr) { return cr <= 38 ? 3 : cr <= 53 ? 4 : cr <= 68 ? 5 : cr <= 79 ? 6 : 7; }
    if (/Web0S|webOS/i.test(navigator.userAgent || '') && /AppleWebKit\/53[0-8]/.test(navigator.userAgent || '') && typeof PalmServiceBridge !== 'undefined') { return 2; }
    var d = devInfo(), v = d.platformVersionMajor != null ? d.platformVersionMajor : (d.platformVersion || d.version || '');
    var n = parseInt(String(v), 10);
    if (!n) { var m = /Web0S[\/ ]?(\d+)/i.exec(navigator.userAgent || ''); n = m ? parseInt(m[1], 10) : 0; }
    return n || 0;
  }
  var LEGACY = null;
  /* TV antigua (webOS 1.x, 2.x y 3.x): su reproductor falla con muchos archivos; ahi el modo fluido va primero
     (en webOS 3.0 las peliculas se quedaban cargando en modo normal) */
  function isLegacy() {
    if (LEGACY !== null) { return LEGACY; }
    if (window.RT_LEGACY_TEST != null) { LEGACY = !!window.RT_LEGACY_TEST; return LEGACY; }
    var v = webosMajor(), model = String(devInfo().modelName || '');
    LEGACY = (v > 0 && v <= 3) || /^\d{2}(UB|UF|UG|LF|UH|LH|SH)/i.test(model) || (chromeMajor() > 0 && chromeMajor() <= 38) || (!v && /AppleWebKit\/53[0-8]/.test(navigator.userAgent || '') && typeof PalmServiceBridge !== 'undefined');
    return LEGACY;
  }

  /* ---------- servicio de YarcoTV en la TV: proxy de video y modo fluido (FFmpeg). Se usa tal cual. ---------- */
  var PX = { port: 0, ok: false, ver: 0, ff: '', ffOk: null, br: null, why: 'sin probar' };
  function pxBase() { return 'http://127.0.0.1:' + PX.port; }
  function pxStart() {
    if (window.RT_PX_TEST) { PX.port = window.RT_PX_TEST; PX.ver = window.RT_PX_VER || 5; pxPing(0); return; }
    if (typeof PalmServiceBridge === 'undefined') { PX.why = 'no es una TV'; return; }
    PX.br = luna('luna://com.yarcotv.app.service/proxy', { subscribe: true }, function (r) {
      if (r && r.returnValue && r.port) { PX.port = r.port; PX.ver = r.ver || 0; if (r.ff) { PX.ff = r.ff; } pxPing(0); }
      else if (!PX.ok) { PX.why = (r && r.errorText) ? r.errorText : 'servicio no disponible'; log('servicio: ' + PX.why); }
    });
  }
  /* se vuelve a pedir el servicio a la TV (ella lo arranca de nuevo); se insiste cada 5 s durante 2 minutos */
  var pxRsT = 0;
  function pxRestart() {
    if (pxRsT) { return; } /* ya se esta reiniciando */
    var n = 0;
    function again() {
      if (PX.ok || ++n > 24) { pxRsT = 0; return; }
      if (PX.br) { try { PX.br.cancel(); } catch (e) {} PX.br = null; }
      pxStart(); pxRsT = setTimeout(again, 5000);
    }
    pxRsT = setTimeout(again, 1500);
  }
  function pxPing(n) {
    xhr(pxBase() + '/ping', 3000, function (t) {
      if (t === 'ok' && !PX.ok) { PX.ok = true; PX.why = 'listo'; log('servicio listo v' + PX.ver); ffCheck(0); }
    }, function () { if (PX.ok) { return; } if (PX.why !== 'se reinicia') { PX.why = 'sin respuesta'; } if (n < 6) { setTimeout(function () { pxPing(n + 1); }, 2000); } });
  }
  function ffCheck(n) {
    xhr(pxBase() + '/flinfo', 3000, function (t) {
      var o = null; try { o = JSON.parse(t); } catch (e) {}
      if (!o) { return; }
      PX.ff = o.ff || PX.ff;
      if (o.ok) { PX.ffOk = true; log('fluido listo: ' + PX.ff); }
      else if (!/preparando|sin probar/.test(o.ff || '')) { PX.ffOk = false; log('fluido no disponible: ' + o.ff); }
      else if (n < 40) { setTimeout(function () { ffCheck(n + 1); }, 3000); }
    }, function () {});
  }
  function flAvail() { return PX.ok && PX.ver >= 5 && PX.ffOk !== false; }

  /* ================= cuentas, perfiles y datos guardados ================= */
  var accts = LS.get('tl_accts', []);
  var m3uLists = LS.get('rt_m3u', []);
  var acct = null, userInfo = null;
  var profiles = [], prof = null, favs = [], hist = [];
  var COLORS = ['#e50914', '#f5a623', '#2e9e5b', '#3d7bd9', '#9b59b6', '#e87ab0', '#7f8c8d'];
  function loadProfiles() {
    profiles = LS.get('rt_profiles', null);
    if (!profiles || !profiles.length) {
      profiles = [{ id: 'p1', name: 'Perfil 1', color: COLORS[0], kids: false }];
      var oldFav = LS.get('tl_fav', null);
      if (oldFav && oldFav.length) { LS.set('rt_fav_p1', oldFav); }
      LS.set('rt_profiles', profiles);
    }
  }
  function saveProfiles() { LS.set('rt_profiles', profiles); }
  /* cada lista IPTV guarda aparte lo visto, Mi lista y por donde se quedo */
  var SRC = 'x';
  function srcOf(a) {
    if (!a) { return 'x'; }
    var s = a.m3u ? 'm3u|' + a.m3u : String(a.host || '').replace(/\/+$/, '').toLowerCase() + '|' + (a.user || ''), h = 5381, i;
    for (i = 0; i < s.length; i++) { h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; }
    return 's' + h.toString(36);
  }
  function lsKeys(pre) { var o = [], i, k; try { for (i = 0; i < window.localStorage.length; i++) { k = window.localStorage.key(i); if (k && k.indexOf(pre) === 0) { o.push(k); } } } catch (e) {} return o; }
  /* lo guardado antes de separar por lista pasa a la primera lista que se agrego (la mas antigua) */
  function srcMigrate() {
    var m = LS.get('yv_srcmig', null), i, k, ks;
    if (!m) {
      var old = accts.length ? accts[accts.length - 1] : (m3uLists.length ? m3uLists[m3uLists.length - 1] : acct);
      m = { to: srcOf(old), done: false }; LS.set('yv_srcmig', m);
    }
    if (m.done || m.to !== SRC) { return; }
    for (i = 0; i < profiles.length; i++) {
      k = profiles[i].id;
      if (LS.get('rt_fav_' + k, null)) { LS.set('rt_fav_' + k + '_' + SRC, LS.get('rt_fav_' + k, [])); LS.del('rt_fav_' + k); }
      if (LS.get('rt_hist_' + k, null)) { LS.set('rt_hist_' + k + '_' + SRC, LS.get('rt_hist_' + k, [])); LS.del('rt_hist_' + k); }
    }
    if (LS.get('rt_pos', null)) { LS.set('rt_pos_' + SRC, LS.get('rt_pos', {})); LS.del('rt_pos'); }
    if (LS.get('yv_dur', null)) { LS.set('yv_dur_' + SRC, LS.get('yv_dur', {})); LS.del('yv_dur'); }
    ks = lsKeys('yt_last_');
    for (i = 0; i < ks.length; i++) { if (/^yt_last_\d+$/.test(ks[i])) { LS.set('yt_last_' + SRC + '_' + ks[i].slice(8), LS.get(ks[i], null)); LS.del(ks[i]); } }
    m.done = true; LS.set('yv_srcmig', m);
  }
  function lastKey(id) { return 'yt_last_' + SRC + '_' + id; }
  function useProfile(p) {
    prof = p; LS.set('yv_lastprof', p.id);
    SRC = srcOf(acct); srcMigrate();
    favs = LS.get('rt_fav_' + p.id + '_' + SRC, []); hist = LS.get('rt_hist_' + p.id + '_' + SRC, []);
    var o = [], i;
    for (i = 0; i < favs.length; i++) { if (favs[i] && !adultItem(favs[i].name)) { o.push(favs[i]); } }
    favs = o;
  }
  function itKey(it) { return it.t + ':' + (it.t === 'url' ? it.url : it.id); }
  function slim(it) {
    var o = { t: it.t, id: it.id, name: it.name, icon: it.icon };
    if (it.ext) { o.ext = it.ext; } if (it.url) { o.url = it.url; } if (it.live) { o.live = it.live; } if (it.rating) { o.rating = it.rating; }
    if (it.cat) { o.cat = it.cat; } if (it.backdrop) { o.backdrop = it.backdrop; } if (it.num) { o.num = it.num; } if (it.epg) { o.epg = it.epg; }
    return o;
  }
  function favIdx(it) { var k = itKey(it), i; for (i = 0; i < favs.length; i++) { if (itKey(favs[i]) === k) { return i; } } return -1; }
  function isFav(it) { return favIdx(it) >= 0; }
  function toggleFav(it) {
    var i = favIdx(it);
    if (i >= 0) { favs.splice(i, 1); toast('Quitado de Mi lista'); }
    else { favs.unshift(slim(it)); if (favs.length > 200) { favs.length = 200; } verMark(it, 1); toast('Agregado a Mi lista'); }
    LS.set('rt_fav_' + prof.id + '_' + SRC, favs);
    return i < 0;
  }
  function addHist(it) {
    var s = slim(it), k = itKey(s), i;
    for (i = 0; i < hist.length; i++) { if (itKey(hist[i]) === k) { hist.splice(i, 1); break; } }
    hist.unshift(s); if (hist.length > 30) { hist.length = 30; }
    verMark(s, 1);
    LS.set('rt_hist_' + prof.id + '_' + SRC, hist);
  }
  function remHist(it) {
    var k = itKey(it), i;
    for (i = 0; i < hist.length; i++) { if (itKey(hist[i]) === k) { hist.splice(i, 1); LS.set('rt_hist_' + prof.id + '_' + SRC, hist); return; } }
  }
  function posKey(it) { return it.t + ':' + (it.t === 'url' ? it.url : it.id); }
  function getPos(it) { return LS.get('rt_pos_' + SRC, {})[posKey(it)] || 0; }
  function setPos(it, sec, dur) {
    var o = LS.get('rt_pos_' + SRC, {}), k = posKey(it), n = 0, x;
    if (sec < 20 || (dur > 0 && sec > dur - 60)) { delete o[k]; } else { o[k] = Math.floor(sec); }
    for (x in o) { if (o.hasOwnProperty(x)) { n++; } }
    if (n > 200) { o = {}; if (sec >= 20) { o[k] = Math.floor(sec); } }
    LS.set('rt_pos_' + SRC, o);
    if (dur > 60) { var d = LS.get('yv_dur_' + SRC, {}), m = 0; d[k] = Math.floor(dur); for (x in d) { if (d.hasOwnProperty(x)) { m++; } } if (m > 250) { d = {}; d[k] = Math.floor(dur); } LS.set('yv_dur_' + SRC, d); }
  }
  function getDur(it) { return LS.get('yv_dur_' + SRC, {})[posKey(it)] || 0; }
  function progOf(it) { var p = getPos(it), d = getDur(it) || parseDur(it.dur); return (p > 0 && d > 0) ? clamp(p / d, 0.02, 1) : 0; }

  /* ================= imagenes ================= */
  var SMALL = false;
  function img(u, kind) {
    if (!u) { return ''; }
    u = String(u);
    var m = /^(https?):\/\/(?:image\.tmdb\.org|media\.themoviedb\.org)\/t\/p\/[^\/]+\/(.+)$/.exec(u);
    if (m) {
      var sz = kind === 'bg' ? (SMALL ? 'w780' : 'w1280') : (kind === 'ep' ? 'w300' : (SMALL ? 'w185' : 'w342'));
      return m[1] + '://image.tmdb.org/t/p/' + sz + '/' + m[2];
    }
    return u;
  }

  /* ================= escala de la pantalla ================= */
  var SCALE = 1;
  function fit() {
    var w = window.innerWidth || 1920, h = window.innerHeight || 1080, s = Math.min(w / 1920, h / 1080), a = $('app');
    SCALE = s; SMALL = w <= 1300;
    if (!a) { return; }
    if ('zoom' in a.style) { a.style.zoom = s; }
    else { a.style.webkitTransformOrigin = '0 0'; a.style.transformOrigin = '0 0'; setTf(a, 'scale(' + s + ')'); }
  }

  /* ================= iconos ================= */
  function svg(p) { return '<svg viewBox="0 0 24 24"><path d="' + p + '"/></svg>'; }
  var IC = {
    search: svg('M10 2a8 8 0 0 1 6.32 12.9l5.39 5.4-1.41 1.4-5.4-5.39A8 8 0 1 1 10 2zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12z'),
    home: svg('M12 3l9 7.5V21h-6.5v-6h-5v6H3V10.5z'),
    tv: svg('M3 5h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2v9h16V7z'),
    movie: svg('M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 2v2h2V6zm12 0v2h2V6zM5 10v4h2v-4zm12 0v4h2v-4zM5 16v2h2v-2zm12 0v2h2v-2zM9 6v12h6V6z'),
    series: svg('M4 9h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zm1 2v8h14v-8zM6 5h12v2H6zm2-3h8v2H8z'),
    list: svg('M6 2h12a1 1 0 0 1 1 1v19l-7-4.5L5 22V3a1 1 0 0 1 1-1z'),
    gear: svg('M19.14 12.94a7.5 7.5 0 0 0 0-1.88l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.84a.5.5 0 0 0-.49.42l-.36 2.54a7 7 0 0 0-1.62.94l-2.39-.96a.5.5 0 0 0-.61.22L2.67 8.48a.5.5 0 0 0 .12.64l2.03 1.58a7.5 7.5 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.3.61.22l2.39-.96c.5.38 1.04.7 1.62.94l.36 2.54c.05.24.25.42.49.42h3.84c.24 0 .44-.18.49-.42l.36-2.54a7 7 0 0 0 1.62-.94l2.39.96c.22.08.48 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z'),
    play: svg('M8 5v14l11-7z'),
    pause: svg('M6 5h4v14H6zm8 0h4v14h-4z'),
    plus: svg('M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z'),
    check: svg('M9 16.2l-4.2-4.2-1.4 1.4L9 19 21 7l-1.4-1.4z'),
    info: svg('M11 7h2v2h-2zm0 4h2v6h-2zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16z'),
    subs: svg('M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm0 2v10h16V7zm2 6h3v2H6zm5 0h7v2h-7zM6 10h8v2H6zm10 0h2v2h-2z'),
    next: svg('M6 6l8.5 6L6 18zM16 6h2v12h-2z'),
    restart: svg('M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z'),
    bolt: svg('M13 2L4 14h7l-1 8 9-12h-7z'),
    star: svg('M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z'),
    lines: svg('M3 5h18v2H3zm0 6h18v2H3zm0 6h18v2H3z'),
    back: svg('M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20z')
  };
  function btnHtml(icon, label, cls) { return '<div class="btn' + (cls ? ' ' + cls : '') + '">' + (icon ? '<span class="ic">' + icon + '</span>' : '') + esc(label) + '</div>'; }

  /* ================= aviso ================= */
  var toastT = null;
  function toast(msg, ms) {
    var t = $('toast'); if (!t) { return; }
    t.innerHTML = '<div>' + esc(msg) + '</div>'; t.style.display = 'block';
    clearTimeout(toastT); toastT = setTimeout(function () { t.style.display = 'none'; }, ms || 3500);
  }

  /* ================= foco y teclas =================
     Cada pantalla tiene un "manejador" con key(k). Las ventanas (menus) se apilan encima. */
  var SCR = null, OVER = [];
  function topLayer() { return OVER.length ? OVER[OVER.length - 1] : SCR; }

  /* lista de filas de elementos enfocables (formularios, botones) */
  function FL(rows, r, c) {
    var self = this; this.rows = rows; this.r = r || 0; this.c = c || 0;
    var i, j;
    for (i = 0; i < rows.length; i++) {
      for (j = 0; j < rows[i].length; j++) {
        (function (el, ri, ci) { el._h = function () { self.r = ri; self.c = ci; self.paint(); }; }(rows[i][j], i, j));
      }
    }
  }
  FL.prototype.cur = function () { var row = this.rows[this.r]; return row && row.length ? row[Math.min(this.c, row.length - 1)] : null; };
  FL.prototype.paint = function () {
    var i, j; for (i = 0; i < this.rows.length; i++) { for (j = 0; j < this.rows[i].length; j++) { remC(this.rows[i][j], 'f'); } }
    var e = this.cur(); addC(e, 'f'); if (this.onMove) { this.onMove(e, this.r, this.c); }
  };
  FL.prototype.key = function (k) {
    var n = this.rows.length, r = this.r;
    if (k === K.U || k === K.D) {
      do { r += (k === K.U ? -1 : 1); } while (r >= 0 && r < n && !this.rows[r].length);
      if (r < 0 || r >= n) { return false; }
      this.r = r; this.c = Math.min(this.c, this.rows[r].length - 1); this.paint(); return true;
    }
    if (k === K.L || k === K.R) {
      var row = this.rows[this.r], c = Math.min(this.c, row.length - 1) + (k === K.L ? -1 : 1);
      if (c < 0 || c >= row.length) { return false; }
      this.c = c; this.paint(); return true;
    }
    if (k === K.OK) { var e = this.cur(); if (e && e._a) { e._a(); } return true; }
    return false;
  };

  /* ================= ventana de opciones ================= */
  function menu(title, desc, items, opt) {
    opt = opt || {};
    var pop = $('pop'), box = mk('div', 'pbox'), html = '';
    if (title) { html += '<div class="pT">' + esc(title) + '</div>'; }
    if (desc) { html += '<div class="pD">' + esc(desc) + '</div>'; }
    html += '<div class="pL"><div class="pLIn tf"></div></div>';
    box.innerHTML = html;
    var lin = box.querySelector('.pLIn'), els = [], i, f = 0;
    for (i = 0; i < items.length; i++) {
      var e = mk('div', 'pi' + (items[i].sel ? ' sel' : ''), esc(items[i].l) + (items[i].v != null ? '<span>' + esc(items[i].v) + '</span>' : ''));
      lin.appendChild(e); els.push(e);
      if (items[i].sel) { f = i; }
    }
    if (opt.f != null) { f = opt.f; }
    pop.innerHTML = ''; pop.appendChild(box); pop.style.display = 'block';
    var h = {
      key: function (k) {
        if (k === K.U && f > 0) { f--; paint(); } else if (k === K.D && f < els.length - 1) { f++; paint(); }
        else if (k === K.OK) { var it = items[f]; if (it && it.a) { if (!it.keep) { h.close(); } it.a(); } }
        else if (k === K.BACK) { h.close(); if (opt.onBack) { opt.onBack(); } }
        return true;
      },
      close: function () { var i2 = OVER.indexOf(h); if (i2 >= 0) { OVER.splice(i2, 1); } if (!OVER.length || OVER[OVER.length - 1].isPop !== true) { pop.style.display = 'none'; pop.innerHTML = ''; } },
      isPop: true, set: function (i3, l, v) { if (els[i3]) { els[i3].innerHTML = esc(l) + (v != null ? '<span>' + esc(v) + '</span>' : ''); } }
    };
    function paint() {
      for (var j = 0; j < els.length; j++) { togC(els[j], 'f', j === f); }
      var top = Math.max(0, Math.min(f - 3, els.length - 7));
      setTf(lin, 'translate3d(0,' + (-top * 76) + 'px,0)');
    }
    for (i = 0; i < els.length; i++) { (function (j) { els[j]._h = function () { f = j; paint(); }; els[j]._a = function () { f = j; h.key(K.OK); }; }(i)); }
    paint();
    OVER.push(h);
    return h;
  }
  function confirmBox(title, desc, yes, no, onYes) {
    return menu(title, desc, [{ l: yes, a: onYes }, { l: no, a: function () {} }], { f: 0 });
  }

  /* ================= API del proveedor (Xtream) ================= */
  var CACHE = {}, CACHEL = [], PEND = {};
  function apiUrl(action, extra) {
    return acct.host + '/player_api.php?username=' + enc(acct.user) + '&password=' + enc(acct.pass) + (action ? '&action=' + action : '') + (extra || '');
  }
  function cachePut(key, v) {
    CACHE[key] = v;
    if (/^cats:/.test(key)) { return; }
    var i = CACHEL.indexOf(key); if (i >= 0) { CACHEL.splice(i, 1); } CACHEL.push(key);
    while (CACHEL.length > 14) { delete CACHE[CACHEL.shift()]; }
  }
  function api(key, action, extra, ms, map, ok, fail) {
    if (CACHE[key]) { ok(CACHE[key]); return; }
    if (PEND[key]) { PEND[key].push([ok, fail]); return; }
    PEND[key] = [[ok, fail]];
    var a = acct;
    getJSON(apiUrl(action, extra), ms, function (d) {
      if (acct !== a) { return; }
      var v; try { v = map(d); } catch (e) { v = null; log('datos raros en ' + action + ': ' + e); }
      var cbs = PEND[key]; delete PEND[key];
      if (v == null) { for (var i = 0; i < cbs.length; i++) { if (cbs[i][1]) { cbs[i][1]('datos no validos'); } } return; }
      cachePut(key, v);
      for (var j = 0; j < cbs.length; j++) { cbs[j][0](v); }
    }, function (err) {
      var cbs = PEND[key]; delete PEND[key];
      log('proveedor ' + action + ': ' + err);
      for (var i = 0; cbs && i < cbs.length; i++) { if (cbs[i][1]) { cbs[i][1](err); } }
    });
  }
  function arr(d) { if (d && d.length !== undefined) { return d; } if (d && typeof d === 'object') { var o = [], k; for (k in d) { if (d.hasOwnProperty(k)) { o.push(d[k]); } } return o; } return []; }
  function yearOf(name, rel) {
    var m = /\((19\d\d|20\d\d)\)\s*$/.exec(String(name || '')) || /\b(19\d\d|20\d\d)\b/.exec(String(rel || ''));
    return m ? m[1] : '';
  }
  function titleOf(name) { return trim(String(name || '').replace(/\s*\((19\d\d|20\d\d)\)\s*$/, '')); }
  function mkMovie(o, cat) {
    return { t: 'movie', id: o.stream_id, name: String(o.name || ''), icon: o.stream_icon || '', ext: String(o.container_extension || 'mp4').toLowerCase(),
      cat: o.category_id || cat, added: o.added, rating: o.rating || '' };
  }
  function mkSeries(o, cat) {
    var bd = o.backdrop_path; bd = (bd && bd.length && typeof bd !== 'string') ? bd[0] : (typeof bd === 'string' ? bd : '');
    return { t: 'series', id: o.series_id, name: String(o.name || ''), icon: o.cover || '', backdrop: bd || '', plot: o.plot || '', rating: o.rating || '',
      year: String(o.releaseDate || o.release_date || o.year || '').slice(0, 4), genre: o.genre || '', cat: o.category_id || cat };
  }
  function mkLive(o, cat) {
    return { t: 'live', id: o.stream_id, name: String(o.name || ''), icon: o.stream_icon || '', num: o.num, epg: o.epg_channel_id || '', cat: o.category_id || cat };
  }
  var KIND_ACT = { live: ['get_live_categories', 'get_live_streams', mkLive], movie: ['get_vod_categories', 'get_vod_streams', mkMovie], series: ['get_series_categories', 'get_series', mkSeries] };
  /* categorias de un tipo (sin adultos; en perfil infantil solo las infantiles) */
  function getCats(kind, ok, fail) {
    if (acct && acct.m3u) { m3uCats(kind, ok, fail); return; }
    api('cats:' + kind, KIND_ACT[kind][0], '', 30000, function (d) {
      var a = arr(d), o = [], i;
      for (i = 0; i < a.length; i++) {
        var c = a[i]; if (!c || adultCat(c.category_name)) { continue; }
        o.push({ id: String(c.category_id), name: trim(c.category_name) || 'Sin nombre' });
      }
      return o;
    }, function (cats) {
      if (prof && prof.kids) { var o = [], i; for (i = 0; i < cats.length; i++) { if (KIDS_RE.test(plain(cats[i].name))) { o.push(cats[i]); } } ok(o); return; }
      ok(cats);
    }, fail);
  }
  function getItems(kind, catId, ok, fail) {
    if (acct && acct.m3u) { m3uItems(kind, catId, ok, fail); return; }
    var mkf = KIND_ACT[kind][2];
    api('items:' + kind + ':' + catId, KIND_ACT[kind][1], '&category_id=' + enc(catId), 60000, function (d) {
      var a = arr(d), o = [], i;
      for (i = 0; i < a.length; i++) { var x = a[i]; if (!x || adultItem(x.name, x.is_adult)) { continue; } o.push(mkf(x, catId)); }
      return o;
    }, ok, fail);
  }
  var INFO = {}, INFOL = [];
  function infoPut(k, v) { INFO[k] = v; INFOL.push(k); while (INFOL.length > 120) { delete INFO[INFOL.shift()]; } }
  function vodInfo(id, ok, fail) {
    var k = 'm' + id; if (INFO[k]) { ok(INFO[k]); return; }
    getJSON(apiUrl('get_vod_info', '&vod_id=' + enc(id)), 20000, function (d) {
      var i = (d && d.info) || {}, md = (d && d.movie_data) || {};
      if (i.length !== undefined) { i = {}; }
      var bd = i.backdrop_path; bd = (bd && bd.length && typeof bd !== 'string') ? bd[0] : (typeof bd === 'string' ? bd : '');
      var a = i.audio || {}, v = i.video || {};
      var o = { plot: i.plot || i.description || '', cast: i.cast || i.actors || '', director: i.director || '', genre: i.genre || '',
        year: String(i.releasedate || i.release_date || '').slice(0, 4), dur: parseDur(i.duration_secs) || parseDur(i.duration),
        backdrop: bd || '', rating: i.rating || '', acodec: String(a.codec_name || '').toLowerCase(), alang: (a.tags && a.tags.language) || '',
        vcodec: String(v.codec_name || '').toLowerCase(), w: v.width || 0, h: v.height || 0, ext: String(md.container_extension || '').toLowerCase(),
        poster: i.movie_image || i.cover_big || '' };
      infoPut(k, o); ok(o);
    }, fail);
  }
  function seriesInfo(ser, ok, fail) {
    var k = 's' + ser.id; if (INFO[k]) { ok(INFO[k]); return; }
    getJSON(apiUrl('get_series_info', '&series_id=' + enc(ser.id)), 30000, function (d) {
      var i = (d && d.info) || {}, eps = (d && d.episodes) || {}, seasons = [], byS = {}, k2, j;
      var bd = i.backdrop_path; bd = (bd && bd.length && typeof bd !== 'string') ? bd[0] : (typeof bd === 'string' ? bd : '');
      var sinfo = {}; var sl = arr(d && d.seasons);
      for (j = 0; j < sl.length; j++) { if (sl[j]) { sinfo[String(sl[j].season_number)] = sl[j]; } }
      var sv = { id: ser.id, name: ser.name || i.name, icon: ser.icon || i.cover || '', backdrop: bd || ser.backdrop || '' };
      var list = eps.length !== undefined ? eps : null;
      function addEp(e, sk) {
        if (!e) { return; }
        var ei = e.info || {}; if (ei.length !== undefined) { ei = {}; }
        var sn = String(e.season || sk || '1');
        var it = { t: 'episode', id: e.id, name: String(e.title || ''), ext: String(e.container_extension || 'mp4').toLowerCase(), season: sn,
          epnum: parseInt(e.episode_num, 10) || 0, icon: ei.movie_image || '', plot: ei.plot || '', dur: parseDur(ei.duration_secs) || parseDur(ei.duration),
          acodec: String((ei.audio && ei.audio.codec_name) || '').toLowerCase(), vcodec: String((ei.video && ei.video.codec_name) || '').toLowerCase(), ser: sv };
        if (!byS[sn]) { byS[sn] = []; seasons.push(sn); }
        byS[sn].push(it);
      }
      if (list) { for (j = 0; j < list.length; j++) { var grp = list[j]; if (grp && grp.length !== undefined) { for (var q = 0; q < grp.length; q++) { addEp(grp[q]); } } else { addEp(grp); } } }
      else { for (k2 in eps) { if (eps.hasOwnProperty(k2)) { var g = arr(eps[k2]); for (j = 0; j < g.length; j++) { addEp(g[j], k2); } } } }
      seasons.sort(function (a, b) { return (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0); });
      for (j = 0; j < seasons.length; j++) { byS[seasons[j]].sort(function (a, b) { return a.epnum - b.epnum; }); }
      var o = { plot: i.plot || ser.plot || '', cast: i.cast || '', director: i.director || '', genre: i.genre || ser.genre || '',
        year: String(i.releaseDate || i.release_date || ser.year || '').slice(0, 4), rating: i.rating || ser.rating || '', backdrop: sv.backdrop,
        seasons: seasons, eps: byS, sinfo: sinfo, ser: sv, runtime: parseDur(i.episode_run_time) * 60 };
      infoPut(k, o); ok(o);
    }, fail);
  }
  /* guia de canales: lo que se ve ahora y lo siguiente */
  var EPG = {};
  function b64(s) { try { return decodeURIComponent(escape(window.atob(String(s || '')))); } catch (e) { try { return window.atob(String(s || '')); } catch (e2) { return String(s || ''); } } }
  function epgShort(it, ok) {
    if (!acct || acct.m3u || !it || it.t !== 'live') { ok(null); return; }
    var c = EPG[it.id]; if (c && now() - c.at < 600000) { ok(c.v); return; }
    getJSON(apiUrl('get_short_epg', '&stream_id=' + enc(it.id) + '&limit=3'), 12000, function (d) {
      var l = arr(d && d.epg_listings), o = [], i, t = now() / 1000;
      for (i = 0; i < l.length; i++) {
        var s = parseInt(l[i].start_timestamp, 10), e = parseInt(l[i].stop_timestamp, 10);
        if (!s || !e || e < t) { continue; }
        o.push({ title: b64(l[i].title), s: s, e: e });
      }
      EPG[it.id] = { at: now(), v: o }; ok(o);
    }, function () { ok(null); });
  }
  function epgLine(l, short) {
    if (!l || !l.length) { return ''; }
    var a = l[0], t = now() / 1000;
    if (a.s > t) { return 'A las ' + hm(a.s) + ': ' + a.title; }
    return (short ? '' : 'Ahora: ') + a.title + '  ·  ' + hm(a.s) + '–' + hm(a.e);
  }
