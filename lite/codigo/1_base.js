/* YarcoTV Lite — app escrita desde cero SOLO para LG webOS 2.0 (ES5, sin librerías, sin flexbox).
   Idea central: nada de adivinar la versión de la TV. Los .mkv siempre pasan por el servicio local de la app
   (corrige la cabecera para el chip de webOS 2 y permite adelantar sin volver a 0:00); los .mp4 y la TV en vivo
   van directo al reproductor de la TV. Pantallas livianas: solo se dibujan las tarjetas que se ven. */
(function () {
  'use strict';
  var VERSION = '1.0.2';
  var UPD = window.LT_UPD || 'https://raw.githubusercontent.com/rissolay1/yarcotv/main/lite/app/';
  var KEY = { L: 37, U: 38, R: 39, D: 40, OK: 13, BACK: 461, ESC: 27, BS: 8, PLAY: 415, PAUSE: 19, PP: 10252, STOP: 413,
    FF: 417, RW: 412, CHU: 33, CHD: 34, RED: 403, GREEN: 404, YELLOW: 405, BLUE: 406 };

  /* ---------- utilidades ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function now() { return new Date().getTime(); }
  function cls(e, c, on) {
    if (!e) { return; }
    var s = ' ' + e.className + ' ', h = s.indexOf(' ' + c + ' ') >= 0;
    if (on && !h) { e.className = (e.className + ' ' + c).replace(/^\s+/, ''); }
    else if (!on && h) { e.className = s.replace(' ' + c + ' ', ' ').replace(/^\s+|\s+$/g, ''); }
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clock(s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? h + ':' + pad(m) + ':' + pad(x) : m + ':' + pad(x);
  }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }
  /* carátulas chicas: menos memoria gráfica en la TV */
  function small(url, w) { return String(url || '').replace(/(image\.tmdb\.org\/t\/p\/)(original|w\d+)\//, '$1' + (w || 'w185') + '/'); }
  function bgUrl(url) { return url ? 'background-image:url(&quot;' + esc(String(url).replace(/"/g, '%22')) + '&quot;)' : ''; }
  function fold(s) {
    return String(s || '').toLowerCase().replace(/[áàäâ]/g, 'a').replace(/[éèëê]/g, 'e').replace(/[íìïî]/g, 'i').replace(/[óòöô]/g, 'o').replace(/[úùüû]/g, 'u').replace(/ñ/g, 'n');
  }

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

  /* pedido HTTP con tiempo límite; se puede cortar */
  function http(url, ms, ok, fail) {
    var x = new XMLHttpRequest(), done = false, tm;
    function end(err, txt) { if (done) { return; } done = true; clearTimeout(tm); if (err) { if (fail) { fail(err); } } else { ok(txt); } }
    tm = setTimeout(function () { try { x.abort(); } catch (e) {} end('el servidor no respondió a tiempo'); }, ms);
    try {
      x.open('GET', url, true);
      x.onreadystatechange = function () {
        if (x.readyState !== 4) { return; }
        if ((x.status >= 200 && x.status < 300) || (x.status === 0 && x.responseText)) { end(null, x.responseText); }
        else { end(x.status ? 'error ' + x.status : 'sin conexión'); }
      };
      x.send(null);
    } catch (e) { end('sin conexión'); }
    return { abort: function () { if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e2) {} } };
  }
  function httpJson(url, ms, ok, fail) {
    return http(url, ms, function (t) { var d; try { d = JSON.parse(t); } catch (e) { if (fail) { fail('respuesta no válida'); } return; } ok(d); }, fail);
  }

  /* servicios del sistema (solo con el video YA reproduciendo, nunca mientras carga) */
  function luna(uri, params, cb) {
    if (typeof PalmServiceBridge === 'undefined') { if (cb) { cb(null); } return null; }
    try {
      var b = new PalmServiceBridge();
      b.onservicecallback = function (m) { var r = null; try { r = JSON.parse(m); } catch (e) {} if (cb) { cb(r); } };
      b.call(uri, JSON.stringify(params || {}));
      return b;
    } catch (e) { if (cb) { cb(null); } return null; }
  }
  function appExit() {
    /* window.close() cierra la app de verdad (platformBack solo la mandaba al fondo y quedaba abierta);
       si la TV no la cierra, se vuelve al menú de LG como antes */
    try { window.close(); } catch (e2) {}
    setTimeout(function () { try { if (window.PalmSystem && PalmSystem.platformBack) { PalmSystem.platformBack(); } } catch (e) {} }, 400);
  }

  /* ---------- contenido para adultos: siempre oculto ---------- */
  var ADULT = /(^|[^a-z])(xxx|porn|porno|adult|adults|adultos?|\+ ?18|18 ?\+|hentai|erotic|er[oó]tic[oa]s?|playboy|brazzers|onlyfans|hustler)([^a-z]|$)|para adultos|adult swim|hot ?club|sexy ?hot/i;
  function adult(name) { return ADULT.test(String(name || '')); }

  /* ---------- nombres de idiomas ---------- */
  var LANGS = { spa: 'Español', es: 'Español', esp: 'Español', 'es-419': 'Español latino', 'es-mx': 'Español latino', 'es-es': 'Español (España)',
    lat: 'Español latino', eng: 'Inglés', en: 'Inglés', 'en-us': 'Inglés', 'en-gb': 'Inglés', por: 'Portugués', pt: 'Portugués', 'pt-br': 'Portugués (Brasil)',
    fre: 'Francés', fra: 'Francés', fr: 'Francés', ger: 'Alemán', deu: 'Alemán', de: 'Alemán', ita: 'Italiano', it: 'Italiano', jpn: 'Japonés', ja: 'Japonés',
    kor: 'Coreano', ko: 'Coreano', chi: 'Chino', zho: 'Chino', zh: 'Chino', rus: 'Ruso', ru: 'Ruso', ara: 'Árabe', ar: 'Árabe', hin: 'Hindi', hi: 'Hindi',
    tur: 'Turco', tr: 'Turco', pol: 'Polaco', pl: 'Polaco', dut: 'Neerlandés', nld: 'Neerlandés', nl: 'Neerlandés', swe: 'Sueco', sv: 'Sueco',
    nor: 'Noruego', nob: 'Noruego', no: 'Noruego', dan: 'Danés', da: 'Danés', fin: 'Finés', fi: 'Finés', gre: 'Griego', ell: 'Griego', el: 'Griego',
    heb: 'Hebreo', he: 'Hebreo', hun: 'Húngaro', hu: 'Húngaro', cze: 'Checo', ces: 'Checo', cs: 'Checo', rum: 'Rumano', ron: 'Rumano', ro: 'Rumano',
    tha: 'Tailandés', th: 'Tailandés', vie: 'Vietnamita', vi: 'Vietnamita', ind: 'Indonesio', id: 'Indonesio', ukr: 'Ucraniano', uk: 'Ucraniano',
    cat: 'Catalán', ca: 'Catalán', und: '' };
  function trackName(p, i, kind) {
    var k = String(p.lang || '').toLowerCase(), n = LANGS.hasOwnProperty(k) ? LANGS[k] : (k ? k.toUpperCase() : ''), x = String(p.name || '');
    if (/latin|lat\b|419|m[eé]x/i.test(x + ' ' + k) && /^Español$/.test(n)) { n = 'Español latino'; }
    if (/castell|spain|españa|\bes-es\b/i.test(x + ' ' + k) && /^Español/.test(n)) { n = 'Español (España)'; }
    if (!n) { n = x || (kind === 'a' ? 'Audio ' + (i + 1) : 'Subtítulo ' + (i + 1)); }
    if (kind === 's') {
      if (p.forced || /forz|forced/i.test(x)) { n += ' (forzados)'; }
      else if (/sdh|\bcc\b|sordos/i.test(x)) { n += ' (para sordos)'; }
    }
    return n;
  }
