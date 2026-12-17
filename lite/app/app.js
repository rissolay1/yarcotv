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

  /* ================= listas IPTV (cuenta Xtream) ================= */
  var accts = store.get('lt_accts', []) || [];
  var acct = null, uinfo = null, SRC = 'x';
  function srcKey(a) { var s = String(a.host || '').replace(/\/+$/, '').toLowerCase() + '|' + a.user, h = 5381; for (var i = 0; i < s.length; i++) { h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; } return h.toString(36); }
  function normHost(h) {
    h = clean(h).replace(/\/+$/, '');
    if (h && !/^https?:\/\//i.test(h)) { h = 'http://' + h; }
    return h.replace(/\/(get\.php|player_api\.php).*$/i, '');
  }
  /* acepta un enlace get.php?username=..&password=.. pegado en «Servidor» */
  function parseAccount(txt) {
    var m = /^(https?:\/\/[^\s?]+)\/(?:get|player_api)\.php\?\S*username=([^&\s]+)\S*password=([^&\s]+)/i.exec(clean(txt));
    return m ? { host: normHost(m[1]), user: decodeURIComponent(m[2]), pass: decodeURIComponent(m[3]) } : null;
  }
  function api(action, extra) {
    return acct.host + '/player_api.php?username=' + encodeURIComponent(acct.user) + '&password=' + encodeURIComponent(acct.pass) +
      (action ? '&action=' + action : '') + (extra || '');
  }
  function login(a, ok, fail) {
    var prev = acct; acct = a;
    httpJson(api(''), 25000, function (d) {
      var u = d && d.user_info;
      if (!u) { acct = prev; fail('Ese servidor no respondió como una lista Xtream. Revisa la dirección y el puerto.'); return; }
      if (String(u.auth) !== '1') { acct = prev; fail('Usuario o contraseña incorrectos.'); return; }
      if (u.status && u.status !== 'Active') { acct = prev; fail('La cuenta no está activa (' + u.status + ').'); return; }
      uinfo = u; SRC = srcKey(a); clearCache();
      var out = [{ host: a.host, user: a.user, pass: a.pass }];
      for (var i = 0; i < accts.length; i++) { if (!(accts[i].host === a.host && accts[i].user === a.user)) { out.push(accts[i]); } }
      accts = out.slice(0, 10); store.set('lt_accts', accts);
      ok();
    }, function (e) { acct = prev; fail('No se pudo conectar con la lista (' + e + '). Revisa el internet de la TV.'); });
  }
  function acctLabel(a) { return String(a.host || '').replace(/^https?:\/\//, '').replace(/:80$/, '') + ' · ' + a.user; }

  /* ---------- catálogo con memoria limitada ---------- */
  var CACHE = {}, CORDER = [], WAIT = {}, INFO = {};
  function clearCache() { CACHE = {}; CORDER = []; INFO = {}; }
  function remember(k, v) { if (!CACHE[k]) { CORDER.push(k); } CACHE[k] = v; while (CORDER.length > 16) { delete CACHE[CORDER.shift()]; } }
  function cached(k, url, ms, map, cb) {
    /* siempre en diferido: las pantallas terminan de armarse antes de recibir la lista (si no, Películas se rompía cuando Inicio ya la había pedido) */
    if (CACHE[k]) { var hit = CACHE[k]; setTimeout(function () { cb(null, hit); }, 0); return; }
    if (WAIT[k]) { WAIT[k].push(cb); return; }
    WAIT[k] = [cb];
    var mine = SRC;
    httpJson(url, ms, function (d) {
      var v = []; try { v = map(d) || []; } catch (e) { v = []; }
      var w = WAIT[k]; delete WAIT[k];
      if (mine === SRC) { remember(k, v); }
      for (var i = 0; w && i < w.length; i++) { w[i](null, v); }
    }, function (e) { var w = WAIT[k]; delete WAIT[k]; for (var i = 0; w && i < w.length; i++) { w[i](e, []); } });
  }
  var ACT = { movie: ['get_vod_categories', 'get_vod_streams'], series: ['get_series_categories', 'get_series'], live: ['get_live_categories', 'get_live_streams'] };
  function cats(kind, cb) {
    cached('c' + kind, api(ACT[kind][0]), 30000, function (d) {
      var o = [], i;
      for (i = 0; d && i < d.length; i++) { if (d[i] && !adult(d[i].category_name)) { o.push({ id: String(d[i].category_id), name: clean(d[i].category_name) || 'Sin nombre' }); } }
      return o;
    }, cb);
  }
  function toItem(kind, r) {
    if (kind === 'movie') { return { k: 'movie', id: String(r.stream_id), name: clean(r.name), img: r.stream_icon || '', ext: r.container_extension || 'mp4', cat: String(r.category_id), rating: r.rating || '', added: +r.added || 0 }; }
    if (kind === 'series') { return { k: 'series', id: String(r.series_id), name: clean(r.name), img: r.cover || '', cat: String(r.category_id), rating: r.rating || '', plot: r.plot || '', year: String(r.releaseDate || r.release_date || '').slice(0, 4), added: +r.last_modified || 0 }; }
    return { k: 'live', id: String(r.stream_id), name: clean(r.name), img: r.stream_icon || '', cat: String(r.category_id), num: r.num || 0 };
  }
  /* lista de una categoría (catId vacío = todo, para buscar) sin nada de adultos */
  function items(kind, catId, cb) {
    cats(kind, function (e, cl) {
      var okCats = {}, i; for (i = 0; i < cl.length; i++) { okCats[cl[i].id] = 1; }
      cached('i' + kind + '|' + (catId || '*'), api(ACT[kind][1], catId ? '&category_id=' + encodeURIComponent(catId) : ''), catId ? 45000 : 90000, function (d) {
        var o = [], r;
        for (var j = 0; d && j < d.length; j++) {
          r = d[j]; if (!r || adult(r.name)) { continue; }
          if (!catId && cl.length && !okCats[String(r.category_id)]) { continue; }
          o.push(toItem(kind, r));
        }
        return o;
      }, cb);
    });
  }
  function vodInfo(it, cb) {
    var k = 'v' + it.id; if (INFO[k]) { cb(INFO[k]); return; }
    httpJson(api('get_vod_info', '&vod_id=' + it.id), 20000, function (d) {
      var i = (d && d.info) || {}, m = (d && d.movie_data) || {};
      var r = { plot: i.plot || i.description || '', year: String(i.releasedate || i.release_date || '').slice(0, 4), genre: i.genre || '',
        dur: i.duration || '', cast: i.cast || i.actors || '', director: i.director || '', rating: i.rating || it.rating || '',
        back: (i.backdrop_path && i.backdrop_path[0]) || '', poster: i.movie_image || i.cover_big || '', ext: m.container_extension || it.ext,
        subs: extSubs(i.subtitles || i.subtitle || m.subtitles) };
      INFO[k] = r; cb(r);
    }, function () { cb({ plot: '', back: '', poster: '', subs: [] }); });
  }
  /* subtítulos externos (.srt / .vtt) que algunas listas dan con la película */
  function extSubs(x) {
    var o = [], i, s;
    if (!x) { return o; }
    if (typeof x === 'string') { x = [x]; }
    for (i = 0; i < x.length && i < 8; i++) {
      s = x[i];
      if (typeof s === 'string') { if (/^https?:\/\/.+\.(srt|vtt)(\?|$)/i.test(s)) { o.push({ url: s, lang: '' }); } }
      else if (s && (s.url || s.file || s.src)) { o.push({ url: s.url || s.file || s.src, lang: s.language || s.lang || s.label || '' }); }
    }
    return o;
  }
  function seriesInfo(it, cb) {
    var k = 's' + it.id; if (INFO[k]) { cb(INFO[k]); return; }
    httpJson(api('get_series_info', '&series_id=' + it.id), 25000, function (d) {
      var i = (d && d.info) || {}, eps = (d && d.episodes) || {}, seasons = [], s, list, j, e, n;
      for (s in eps) {
        if (!eps.hasOwnProperty(s) || !eps[s]) { continue; }
        list = [];
        for (j = 0; j < eps[s].length; j++) {
          e = eps[s][j]; n = +e.episode_num || j + 1;
          list.push({ k: 'ep', id: String(e.id), ext: e.container_extension || 'mp4', season: +s || 0, num: n,
            name: clean(String(e.title || '').replace(/^.*?S\d+\s*E\d+\s*-\s*/i, '')) || ('Episodio ' + n), plot: (e.info && e.info.plot) || '', dur: (e.info && e.info.duration) || '',
            sid: it.id, sname: it.name, simg: it.img });
        }
        list.sort(function (a, b) { return a.num - b.num; });
        seasons.push({ n: +s || 0, eps: list });
      }
      seasons.sort(function (a, b) { return a.n - b.n; });
      var r = { plot: i.plot || it.plot || '', year: String(i.releaseDate || i.release_date || it.year || '').slice(0, 4), genre: i.genre || '',
        cast: i.cast || '', director: i.director || '', rating: i.rating || it.rating || '', back: (i.backdrop_path && i.backdrop_path[0]) || '',
        poster: i.cover || it.img, seasons: seasons };
      INFO[k] = r; cb(r);
    }, function () { cb({ plot: '', seasons: [], back: '', poster: it.img }); });
  }
  /* enlaces directos, como los usan las apps IPTV comunes */
  function cred() { return encodeURIComponent(acct.user) + '/' + encodeURIComponent(acct.pass) + '/'; }
  function vodUrl(it) { return acct.host + (it.k === 'ep' ? '/series/' : '/movie/') + cred() + it.id + '.' + (it.ext || 'mp4'); }
  function liveFormats() {
    var f = (uinfo && uinfo.allowed_output_formats) || [], o = [], i;
    for (i = 0; i < f.length; i++) { if (f[i] === 'm3u8' || f[i] === 'ts') { o.push(f[i]); } }
    if (!o.length) { o = ['ts', 'm3u8']; }
    if (o.length === 1) { o.push(o[0] === 'm3u8' ? 'ts' : 'm3u8'); }
    var pref = store.get('lt_livefmt_' + SRC, '');
    if (pref && o[0] !== pref) { o = [pref, o[0] === pref ? o[1] : o[0]]; }
    return o;
  }
  function liveUrl(ch, fmt) { return acct.host + '/live/' + cred() + ch.id + '.' + fmt; }

  /* ---------- lo visto y Mi lista (cada lista guarda lo suyo) ---------- */
  function hKey(it) { return (it.k === 'ep' ? 'e' : 'm') + it.id; }
  function hist() { return store.get('lt_h_' + SRC, []) || []; }
  function histPos(it) { var h = hist(), k = hKey(it); for (var i = 0; i < h.length; i++) { if (h[i].key === k) { return h[i]; } } return null; }
  function histSave(it, pos, dur) {
    if (!it || it.k === 'live' || !(dur > 60)) { return; }
    var h = hist(), k = hKey(it), o = [], i, done = pos > dur - Math.min(240, dur * 0.06);
    for (i = 0; i < h.length; i++) { if (h[i].key !== k && !(it.k === 'ep' && h[i].it.k === 'ep' && h[i].it.sid === it.sid)) { o.push(h[i]); } }
    var slim = { k: it.k, id: it.id, name: it.name, img: it.img, ext: it.ext, season: it.season, num: it.num, sid: it.sid, sname: it.sname, simg: it.simg };
    o.unshift({ key: k, it: slim, pos: done ? 0 : Math.floor(pos), dur: Math.floor(dur), done: done, at: now() });
    store.set('lt_h_' + SRC, o.slice(0, 40));
  }
  function histDel(key) { var h = hist(), o = []; for (var i = 0; i < h.length; i++) { if (h[i].key !== key) { o.push(h[i]); } } store.set('lt_h_' + SRC, o); }
  function favs() { return store.get('lt_f_' + SRC, []) || []; }
  function isFav(it) { var f = favs(); for (var i = 0; i < f.length; i++) { if (f[i].k === it.k && f[i].id === it.id) { return true; } } return false; }
  function favToggle(it) {
    var f = favs(), o = [], had = false;
    for (var i = 0; i < f.length; i++) { if (f[i].k === it.k && f[i].id === it.id) { had = true; } else { o.push(f[i]); } }
    if (!had) { o.unshift({ k: it.k, id: it.id, name: it.name, img: it.img, ext: it.ext, cat: it.cat, plot: it.plot, year: it.year }); }
    store.set('lt_f_' + SRC, o.slice(0, 200)); return !had;
  }

  /* ================= pantallas ================= */
  var SCR = null, POP = null;
  function showScreen(s, arg) {
    if (SCR && SCR !== s && SCR.leave) { SCR.leave(); }
    var all = ['lg', 'main', 'det', 'pl'];
    for (var i = 0; i < all.length; i++) { $(all[i]).style.display = 'none'; }
    SCR = s; s.el.style.display = 'block';
    s.enter(arg);
  }
  /* sube por el árbol hasta un elemento con data-i (para el puntero del control Magic) */
  function hitIdx(e, box) {
    var t = e.target || e.srcElement;
    while (t && t !== box) { if (t.getAttribute && t.getAttribute('data-i') != null) { return +t.getAttribute('data-i'); } t = t.parentNode; }
    return -1;
  }

  /* ---------- grilla liviana: solo existen en pantalla las filas visibles ---------- */
  function Grid(box, cols, rows, card) {
    this.box = box; this.cols = cols; this.rows = rows; this.card = card; this.list = []; this.f = 0; this.top = -1; this.on = false;
    var g = this;
    box.onmouseover = function (e) { var i = hitIdx(e, box); if (i >= 0 && g.onHover) { g.f = i; g.onHover(g); g.paint(); } };
    box.onclick = function (e) { var i = hitIdx(e, box); if (i >= 0) { g.f = i; g.paint(); if (g.onOk) { g.onOk(g.list[i], i, g); } } };
  }
  Grid.prototype.set = function (list, f) { this.list = list || []; this.f = Math.max(0, Math.min(f || 0, this.list.length - 1)); this.top = -1; this.paint(); };
  Grid.prototype.paint = function () {
    var row = Math.floor(this.f / this.cols), top = this.top < 0 ? 0 : this.top;
    if (row < top) { top = row; }
    if (row >= top + this.rows) { top = row - this.rows + 1; }
    if (top !== this.top) {
      this.top = top;
      var h = '', a = top * this.cols, b = Math.min(this.list.length, (top + this.rows) * this.cols);
      for (var i = a; i < b; i++) { h += this.card(this.list[i], i); }
      this.box.innerHTML = h;
      if (this.onScroll) { this.onScroll(this); }
    }
    var kids = this.box.childNodes;
    for (var j = 0; j < kids.length; j++) { if (kids[j].getAttribute) { cls(kids[j], 'f', this.on && +kids[j].getAttribute('data-i') === this.f); } }
  };
  Grid.prototype.focus = function (on) { this.on = on; this.paint(); };
  /* devuelve el borde por el que se quiere salir ('L','R','U','D') o '' si se movió adentro */
  Grid.prototype.key = function (k) {
    var n = this.list.length, c = this.cols, f = this.f;
    if (!n) { return k === KEY.L ? 'L' : k === KEY.R ? 'R' : k === KEY.U ? 'U' : k === KEY.D ? 'D' : ''; }
    if (k === KEY.L) { if (f % c === 0) { return 'L'; } f--; }
    else if (k === KEY.R) { if (f % c === c - 1 || f === n - 1) { if (c > 1 && f < n - 1 && this.rows === 1) { f++; } else { return 'R'; } } else { f++; } }
    else if (k === KEY.U) { if (f < c) { return 'U'; } f -= c; }
    else if (k === KEY.D) { if (Math.floor(f / c) >= Math.floor((n - 1) / c)) { return 'D'; } f = Math.min(n - 1, f + c); }
    else if (k === KEY.CHD) { f = Math.min(n - 1, f + c * this.rows); }
    else if (k === KEY.CHU) { f = Math.max(0, f - c * this.rows); }
    else if (k === KEY.OK) { if (this.onOk) { this.onOk(this.list[f], f, this); } return ''; }
    else { return ''; }
    this.f = f; this.paint(); if (this.onHover) { this.onHover(this); }
    return '';
  };
  function progOf(it) { var h = histPos(it); return h && !h.done && h.dur ? Math.min(100, Math.round(h.pos * 100 / h.dur)) : 0; }
  function posterCard(it, i) {
    var p = it.k === 'ep' ? it.simg : it.img, pr = it._prog != null ? it._prog : 0;
    var t = it.k === 'ep' ? esc(it.sname || '') + ' · T' + it.season + ':E' + it.num : esc(it.name);
    return '<div class="card' + (it.k === 'live' ? ' clive' : '') + '" data-i="' + i + '"><div class="pic" style="' + bgUrl(small(p)) + '">' +
      (p ? '' : '<span class="pnm">' + esc(it.k === 'ep' ? it.sname : it.name) + '</span>') + '</div><div class="nm">' + t + '</div>' +
      (pr ? '<div class="pr"><i style="width:' + pr + '%"></i></div>' : '') + '</div>';
  }
  function rowCard(it, i) { return '<div class="row" data-i="' + i + '">' + esc(it.name) + '</div>'; }
  function chanCard(it, i) {
    return '<div class="row ch" data-i="' + i + '"><span class="cn">' + (i + 1) + '</span><span class="cl" style="' + bgUrl(it.img) + '"></span>' + esc(it.name) + '</div>';
  }

  /* ---------- ventana con opciones (idioma, subtítulos, salir, listas) ---------- */
  function popOpen(title, opts, sel, onBack) {
    var box = $('pop');
    box.innerHTML = '<div id="popBox"><div id="popT">' + esc(title) + '</div><div id="popL"></div></div>';
    var g = new Grid($('popL'), 1, 9, function (o, i) { return '<div class="row' + (o.on ? ' on' : '') + '" data-i="' + i + '">' + (o.on ? '✓ ' : '') + esc(o.t) + '</div>'; });
    g.onOk = function (o) { popClose(); if (o.ok) { o.ok(); } };
    g.onHover = function () {};
    POP = { g: g, back: onBack };
    box.style.display = 'block';
    g.on = true; g.set(opts, sel || 0);
  }
  function popClose() { $('pop').style.display = 'none'; $('pop').innerHTML = ''; POP = null; }
  function popKey(k) {
    if (k === KEY.BACK || k === KEY.ESC) { var b = POP.back; popClose(); if (b) { b(); } return; }
    POP.g.key(k);
  }
  function askExit() {
    popOpen('¿Salir de YarcoTV Lite?', [{ t: 'Salir', ok: appExit }, { t: 'Seguir viendo' }], 1);
  }

  /* ================= agregar lista (con el celular o a mano) ================= */
  var LOGIN = { el: null, f: 0, items: [] };
  var QRS = { br: null };
  LOGIN.enter = function (arg) {
    LOGIN.canBack = !!(arg && arg.back) && !!acct;
    LOGIN.el.innerHTML = '<div id="lgQr"><div id="lgQrT">Usa tu celular</div><canvas id="lgQrC" width="360" height="360"></canvas>' +
      '<div class="lgH">1. Conecta el celular al mismo WiFi que la TV.</div><div class="lgH">2. Escanea el código y escribe tu lista.</div><div id="lgQrU"></div><div id="lgQrS"></div></div>' +
      '<div id="lgBox"><div id="lgLogo">YarcoTV <b>Lite</b></div><div id="lgSub">Para TVs LG con webOS 2.0. Ingresa los datos de tu lista IPTV (Xtream) o usa el código QR.</div>' +
      '<input class="inp" id="lgH" placeholder="Servidor (ej. http://servidor.com:80)" autocomplete="off">' +
      '<input class="inp" id="lgU" placeholder="Usuario" autocomplete="off">' +
      '<input class="inp" id="lgP" placeholder="Contraseña" autocomplete="off">' +
      '<div id="lgMsg"></div><div id="lgBtns"><div class="btn pri" id="lgGo">Conectar</div>' + (LOGIN.canBack ? '<div class="btn" id="lgBk">Volver</div>' : '') + '</div></div>';
    LOGIN.items = [$('lgH'), $('lgU'), $('lgP'), $('lgGo')];
    if (LOGIN.canBack) { LOGIN.items.push($('lgBk')); }
    for (var i = 0; i < LOGIN.items.length; i++) {
      (function (e, i) {
        e.onmouseover = function () { LOGIN.f = i; lgPaint(); };
        e.onclick = function () { LOGIN.f = i; lgPaint(); lgOk(); };
        if (i < 3) {
          e.addEventListener('keydown', function (ev) {
            var k = ev.keyCode;
            if (k === KEY.OK || k === KEY.U || k === KEY.D || k === KEY.BACK) {
              ev.preventDefault(); ev.stopPropagation(); try { e.blur(); } catch (x) {}
              if (i === 0) { lgParse(); }
              if (k === KEY.OK || k === KEY.D) { LOGIN.f = Math.min(i + 1, 3); } else if (k === KEY.U) { LOGIN.f = Math.max(0, i - 1); }
              lgPaint();
            }
          }, false);
        }
      }(LOGIN.items[i], i));
    }
    LOGIN.f = 0; lgPaint(); qrStart();
  };
  LOGIN.leave = function () { qrStop(); };
  function lgPaint() { for (var i = 0; i < LOGIN.items.length; i++) { cls(LOGIN.items[i], 'f', i === LOGIN.f); } }
  function lgOk() {
    var e = LOGIN.items[LOGIN.f];
    if (LOGIN.f < 3) { try { e.focus(); } catch (x) {} return; }
    if (LOGIN.f === 3) { lgGo(); } else { showScreen(MAIN); }
  }
  function lgParse() { var a = parseAccount($('lgH').value); if (a) { $('lgH').value = a.host; $('lgU').value = a.user; $('lgP').value = a.pass; } }
  function lgGo() {
    lgParse();
    var a = { host: normHost($('lgH').value), user: clean($('lgU').value), pass: clean($('lgP').value) };
    if (!a.host || !a.user || !a.pass) { $('lgMsg').innerHTML = 'Completa servidor, usuario y contraseña, o usa el código QR con tu celular.'; return; }
    $('lgMsg').innerHTML = 'Conectando...';
    login(a, function () { MAIN.reset(); showScreen(MAIN); }, function (e) { $('lgMsg').innerHTML = esc(e); });
  }
  LOGIN.key = function (k) {
    if (k === KEY.U) { LOGIN.f = Math.max(0, LOGIN.f - 1); }
    else if (k === KEY.D) { LOGIN.f = Math.min(LOGIN.items.length - 1, Math.max(LOGIN.f + 1, LOGIN.f < 3 ? LOGIN.f + 1 : LOGIN.f)); }
    else if (k === KEY.L && LOGIN.f > 3) { LOGIN.f--; }
    else if (k === KEY.R && LOGIN.f >= 3 && LOGIN.f < LOGIN.items.length - 1) { LOGIN.f++; }
    else if (k === KEY.OK) { lgOk(); return; }
    else if (k === KEY.BACK || k === KEY.ESC) { if (LOGIN.canBack) { showScreen(MAIN); } else { askExit(); } return; }
    lgPaint();
  };
  function qrDraw(cv, text) {
    var q = new RTQR(-1, 1); q.addData(text); q.make();
    var n = q.getModuleCount(), quiet = 3, tot = n + quiet * 2, px = Math.floor(cv.width / tot), off = Math.floor((cv.width - px * tot) / 2), g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000000';
    for (var r = 0; r < n; r++) { for (var c = 0; c < n; c++) { if (q.isDark(r, c)) { g.fillRect(off + (c + quiet) * px, off + (r + quiet) * px, px, px); } } }
  }
  /* Como en YarcoTV 2.1: el servicio de la TV abre una página en la IP de la TV (red de casa). El QR lleva a esa
     página; el celular manda los datos directo a la TV y llegan aquí por la suscripción. Nada pasa por internet. */
  function qrStart() {
    qrStop();
    var box = $('lgQr'); if (!box || typeof RTQR === 'undefined') { if (box) { box.style.display = 'none'; } return; }
    var st = $('lgQrS');
    st.innerHTML = 'Preparando...';
    if (typeof PalmServiceBridge === 'undefined' && !window.LT_LINK) { st.innerHTML = 'El código QR solo funciona en la TV.'; return; }
    function msg(r) {
      if (!LOGIN.el || !$('lgQrS')) { return; }
      if (!r || r.returnValue === false) { $('lgQrS').innerHTML = 'No se pudo preparar el código: ' + esc((r && r.errorText) || 'el servicio de la app no respondió') + '. Escribe los datos con el control.'; return; }
      if (r.url) { try { qrDraw($('lgQrC'), r.url); } catch (e) {} $('lgQrU').innerHTML = esc(r.url); $('lgQrS').innerHTML = 'Esperando los datos del celular...'; }
      else if (r.ip === '') { $('lgQrS').innerHTML = 'La TV no tiene conexión de red.'; }
      if (r.data && r.data.host && r.data.user && r.data.pass) {
        $('lgQrS').innerHTML = 'Datos recibidos. Conectando...';
        $('lgH').value = r.data.host; $('lgU').value = r.data.user; $('lgP').value = r.data.pass; lgGo();
      }
    }
    if (window.LT_LINK) { window.LT_LINK(msg); return; }   /* solo en pruebas fuera de la TV */
    QRS.br = luna('luna://com.yarcotv.lite.service/start', { subscribe: true }, msg);
  }
  function qrStop() { if (QRS.br) { try { QRS.br.cancel(); } catch (e) {} QRS.br = null; } }

  /* ================= pantalla principal: menú a la izquierda + vista ================= */
  var NAV = [{ id: 'home', t: 'Inicio' }, { id: 'movie', t: 'Películas' }, { id: 'series', t: 'Series' }, { id: 'live', t: 'TV en vivo' },
    { id: 'search', t: 'Buscar' }, { id: 'fav', t: 'Mi lista' }, { id: 'set', t: 'Ajustes' }];
  var MAIN = { el: null, nf: 0, zone: 'nav', view: null, views: {} };
  MAIN.reset = function () { MAIN.views = {}; MAIN.nf = 0; MAIN.zone = 'nav'; MAIN.view = null; };
  MAIN.enter = function () {
    if (!$('nav')) {
      MAIN.el.innerHTML = '<div id="view"></div><div id="nav"><div id="navLogo">YARCOTV <b>LITE</b></div><div id="navL"></div><div id="navA"></div></div>';
      var h = '';
      for (var i = 0; i < NAV.length; i++) { h += '<div class="nv" data-i="' + i + '">' + NAV[i].t + '</div>'; }
      $('navL').innerHTML = h;
      $('navL').onmouseover = function (e) { var i = hitIdx(e, $('navL')); if (i >= 0) { MAIN.nf = i; MAIN.zone = 'nav'; navPaint(); } };
      $('navL').onclick = function (e) { var i = hitIdx(e, $('navL')); if (i >= 0) { MAIN.nf = i; openView(i, true); } };
    }
    $('navA').innerHTML = acct ? esc(acctLabel(acct)) : '';
    if (!MAIN.view) { openView(MAIN.nf, false); } else { MAIN.view.show(); if (MAIN.view.refresh) { MAIN.view.refresh(); } }
    navPaint();
  };
  function navPaint() {
    var k = $('navL').childNodes;
    for (var i = 0; i < k.length; i++) { cls(k[i], 'sel', i === MAIN.nf); cls(k[i], 'f', MAIN.zone === 'nav' && i === MAIN.nf); }
    if (MAIN.view && MAIN.view.focus) { MAIN.view.focus(MAIN.zone === 'view'); }
  }
  function openView(i, enter) {
    MAIN.nf = i;
    var id = NAV[i].id, v = MAIN.views[id];
    if (MAIN.view && MAIN.view.hide) { MAIN.view.hide(); }
    if (!v) { v = MAIN.views[id] = VIEWS[id](); }
    MAIN.view = v; v.show(); if (v.refresh) { v.refresh(); }
    MAIN.zone = enter && v.canEnter() ? 'view' : 'nav';
    navPaint();
  }
  MAIN.key = function (k) {
    if (MAIN.zone === 'nav') {
      if (k === KEY.L && MAIN.nf > 0) { openView(MAIN.nf - 1, false); }
      else if (k === KEY.R && MAIN.nf < NAV.length - 1) { openView(MAIN.nf + 1, false); }
      else if ((k === KEY.D || k === KEY.OK) && MAIN.view.canEnter()) { MAIN.zone = 'view'; navPaint(); }
      else if (k === KEY.BACK || k === KEY.ESC) { if (MAIN.nf !== 0) { openView(0, false); } else { askExit(); } }
      return;
    }
    if (k === KEY.BACK || k === KEY.ESC) { if (!MAIN.view.back || !MAIN.view.back()) { MAIN.zone = 'nav'; navPaint(); } return; }
    if (MAIN.view.key(k) === 'U') { MAIN.zone = 'nav'; navPaint(); }
  };
  function viewBox(cls1) { var d = document.createElement('div'); d.className = 'vw ' + (cls1 || ''); d.style.display = 'none'; $('view').appendChild(d); return d; }
  function basicView(box) {
    return { box: box, show: function () { box.style.display = 'block'; }, hide: function () { box.style.display = 'none'; } };
  }
  function openItem(it, list) {
    if (it.k === 'live') { playLive(it, list || [it]); return; }
    if (it.k === 'ep') { playVod(it, null, true); return; }
    showScreen(DET, it);
  }

  var VIEWS = {};
  /* ---------- Inicio (como YarcoTV): destacada arriba + filas Continuar viendo, Mi lista y la primera categoría de películas y de series ---------- */
  VIEWS.home = function () {
    var box = viewBox('home'), v = basicView(box), extra = [], heroIt = null, heroInf = null;
    box.innerHTML = '<div id="hmHb"></div><div id="hmHs"></div><div id="hmW"><div id="hmH"><div id="hmK"></div><div id="hmT"></div><div id="hmM"></div><div id="hmP"></div><div id="hmB">' +
      '<div class="btn pri" data-i="0">▶ Reproducir</div><div class="btn" data-i="1">ⓘ Más información</div></div></div><div id="hmR"></div><div id="hmE" class="empty"></div></div>';
    v.r = -1; v.hb = 0; v.rows = [];
    function rowOk(it) { if (it && it.it) { it = it.it; } openItem(it); }
    function heroPlay() {
      var it = heroIt; if (!it) { return; }
      if (it.k === 'series') { showScreen(DET, it); return; }
      var h = histPos(it); playVod(it, it.k === 'ep' ? null : heroInf, !!(h && !h.done && h.pos > 30));
    }
    function heroMore() {
      var it = heroIt; if (!it) { return; }
      if (it.k === 'ep') { showScreen(DET, { k: 'series', id: it.sid, name: it.sname, img: it.simg }); return; }
      showScreen(DET, it);
    }
    function setHero(it) {
      if (!it) { $('hmH').style.display = 'none'; heroIt = null; return; }
      if (heroIt && heroIt.k === it.k && heroIt.id === it.id) { return; }
      heroIt = it; heroInf = null; $('hmH').style.display = '';
      var ep = it.k === 'ep';
      $('hmK').innerHTML = ep || it.k === 'series' ? 'SERIE' : 'PELÍCULA';
      $('hmT').innerHTML = esc(ep ? it.sname : it.name) + (ep ? ' <span class="dim">T' + it.season + ':E' + it.num + '</span>' : '');
      $('hmM').innerHTML = ''; $('hmP').innerHTML = '';
      $('hmHb').style.backgroundImage = (ep ? it.simg : it.img) ? 'url("' + String(small(ep ? it.simg : it.img, 'w342')).replace(/"/g, '%22') + '")' : 'none';
      cls($('hmHb'), 'poster', true);
      var want = it, go = function (inf) {
        if (heroIt !== want || !inf) { return; }
        heroInf = inf; var m = [];
        if (parseFloat(inf.rating) > 0) { m.push('<span class="rt">★ ' + esc(inf.rating) + '</span>'); } if (inf.year) { m.push(inf.year); } if (inf.genre) { m.push(esc(inf.genre)); }
        $('hmM').innerHTML = m.join('   '); $('hmP').innerHTML = esc(inf.plot || '');
        if (inf.back) { $('hmHb').style.backgroundImage = 'url("' + String(small(inf.back, 'w780')).replace(/"/g, '%22') + '")'; cls($('hmHb'), 'poster', false); }
      };
      if (ep) { seriesInfo({ k: 'series', id: it.sid, name: it.sname, img: it.simg }, go); } else if (it.k === 'series') { seriesInfo(it, go); } else { vodInfo(it, go); }
    }
    function build() {
      var h = hist(), c = [], i, R = [];
      for (i = 0; i < h.length; i++) { if (!h[i].done && h[i].pos > 0) { var x = h[i].it; x._prog = h[i].dur ? Math.round(h[i].pos * 100 / h[i].dur) : 0; c.push({ it: x, k: x.k, img: x.img, simg: x.simg, sname: x.sname, season: x.season, num: x.num, name: x.name, _prog: x._prog }); } }
      if (c.length) { R.push({ t: 'Continuar viendo', l: c }); }
      var fv = favs(); if (fv.length) { R.push({ t: 'Mi lista', l: fv }); }
      for (i = 0; i < extra.length; i++) { R.push(extra[i]); }
      var html = ''; for (i = 0; i < R.length; i++) { html += '<div class="vh">' + esc(R[i].t) + '</div><div class="gr1" id="hmG' + i + '"></div>'; }
      $('hmR').innerHTML = html;
      var old = v.rows; v.rows = [];
      for (i = 0; i < R.length; i++) {
        (function (i) {
          var g = new Grid($('hmG' + i), 8, 1, posterCard);
          g.onOk = rowOk;
          g.onHover = function () { v.r = i; MAIN.zone = 'view'; v.focus(true); navPaint(); };
          g.title = R[i].t; v.rows.push(g);
          var f0 = 0; for (var j = 0; j < old.length; j++) { if (old[j].title === R[i].t) { f0 = old[j].f; } }
          g.set(R[i].l, f0);
        })(i);
      }
      var first = c.length ? c[0].it : (fv.length ? fv[0] : (extra.length && extra[0].l.length ? extra[0].l[0] : null));
      setHero(first);
      if (v.r >= v.rows.length) { v.r = v.rows.length - 1; }
      if (v.r < 0 && !heroIt) { v.r = v.rows.length ? 0 : -1; }
      $('hmE').innerHTML = !R.length && !heroIt ? '<div class="vh">Bienvenido a YarcoTV Lite</div>Aquí aparecerá lo que empieces a ver y lo que agregues a «Mi lista».<br>Entra a «Películas», «Series» o «TV en vivo» desde el menú de arriba.' : '';
      scroll();
    }
    function scroll() {
      var w = $('hmW'), top = 0;
      if (v.r > 0) { var hs = $('hmR').getElementsByClassName('vh'); if (hs[v.r]) { top = hs[v.r].offsetTop - 150; } }
      w.style.top = -Math.max(0, top) + 'px';
      $('hmHb').style.display = $('hmHs').style.display = top > 0 ? 'none' : '';
      /* las filas que quedan arriba no se asoman detrás del menú */
      var hs2 = $('hmR').childNodes; for (var i = 0; i < hs2.length; i++) { hs2[i].style.visibility = Math.floor(i / 2) < v.r ? 'hidden' : ''; }
      $('hmH').style.visibility = top > 0 ? 'hidden' : '';
    }
    $('hmB').onmouseover = function (e) { var i = hitIdx(e, $('hmB')); if (i >= 0) { v.r = -1; v.hb = i; MAIN.zone = 'view'; v.focus(true); navPaint(); } };
    $('hmB').onclick = function (e) { var i = hitIdx(e, $('hmB')); if (i === 0) { heroPlay(); } else if (i === 1) { heroMore(); } };
    /* filas de catálogo: una sola vez (las listas quedan en la memoria de la app y se usan después en Películas y Series) */
    function addCat(kind, label) {
      cats(kind, function (e, cl) {
        if (e || !cl || !cl.length) { return; }
        var c0 = cl[0];
        items(kind, c0.id, function (e2, list) {
          if (e2 || !list || !list.length) { return; }
          extra.push({ t: label + ': ' + c0.name, l: list.slice(0, 30), kind: kind });
          extra.sort(function (x, y) { return x.kind === y.kind ? 0 : x.kind === 'movie' ? -1 : 1; });
          if (box.style.display !== 'none') { build(); v.focus(MAIN.zone === 'view'); }
        });
      });
    }
    addCat('movie', 'Películas'); addCat('series', 'Series');
    v.refresh = function () { build(); };
    v.canEnter = function () { return !!heroIt || v.rows.length > 0; };
    v.focus = function (on) {
      var b = $('hmB').childNodes;
      for (var i = 0; i < b.length; i++) { cls(b[i], 'f', on && v.r === -1 && v.hb === i); }
      for (var j = 0; j < v.rows.length; j++) { v.rows[j].focus(on && v.r === j); }
      scroll();
    };
    v.key = function (k) {
      if (v.r === -1) {
        if (k === KEY.L && v.hb > 0) { v.hb--; } else if (k === KEY.R && v.hb < 1) { v.hb++; }
        else if (k === KEY.U) { return 'U'; }
        else if (k === KEY.D && v.rows.length) { v.r = 0; }
        else if (k === KEY.OK) { if (v.hb === 0) { heroPlay(); } else { heroMore(); } return ''; }
        v.focus(true); return '';
      }
      /* arriba/abajo cambian de fila (no de página dentro de la fila) */
      var g = v.rows[v.r], out = k === KEY.D ? 'D' : k === KEY.U ? 'U' : g.key(k);
      if (out === 'D' && v.r < v.rows.length - 1) { var n = v.rows[v.r + 1], col = g.f - Math.max(0, g.top) * 8; n.f = Math.min(n.list.length - 1, Math.max(0, n.top) * 8 + col); v.r++; v.focus(true); }
      else if (out === 'U') { if (v.r > 0) { var u = v.rows[v.r - 1], c2 = g.f - Math.max(0, g.top) * 8; u.f = Math.min(u.list.length - 1, Math.max(0, u.top) * 8 + c2); v.r--; v.focus(true); } else if (heroIt) { v.r = -1; v.focus(true); } else { return 'U'; } }
      return '';
    };
    return v;
  };
  /* ---------- Películas y Series: categorías + carátulas ---------- */
  function catalogView(kind) {
    var box = viewBox('cat'), v = basicView(box), tmr = 0, want = '';
    box.innerHTML = '<div class="catL" id="cl' + kind + '"></div><div class="catR"><div class="vh" id="ch' + kind + '"></div><div class="gr" id="cg' + kind + '"></div><div class="empty" id="ce' + kind + '"></div></div>';
    var gl = new Grid($('cl' + kind), 1, 12, rowCard), gg = new Grid($('cg' + kind), 7, 3, posterCard);
    v.zone = 'cats';
    function loadCat(c) {
      $('ch' + kind).innerHTML = esc(c.name); $('ce' + kind).innerHTML = 'Cargando...'; gg.set([]); want = c.id;
      items(kind, c.id, function (e, list) {
        if (want !== c.id) { return; }
        for (var i = 0; i < list.length; i++) { list[i]._prog = kind === 'movie' ? progOf(list[i]) : 0; }
        $('ce' + kind).innerHTML = e ? 'No se pudo cargar (' + esc(e) + '). Vuelve a intentar.' : (!list.length ? 'Esta categoría está vacía.' : '');
        gg.set(list); v.focus(MAIN.zone === 'view');
      });
    }
    gl.onHover = function () { v.zone = 'cats'; MAIN.zone = 'view'; navPaint(); clearTimeout(tmr); var c = gl.list[gl.f]; tmr = setTimeout(function () { if (c && want !== c.id) { loadCat(c); } }, 400); };
    gl.onOk = function (c) { if (want !== c.id) { loadCat(c); } if (gg.list.length) { v.zone = 'grid'; v.focus(true); } };
    gg.onHover = function () { v.zone = 'grid'; MAIN.zone = 'view'; navPaint(); };
    gg.onOk = function (it) { openItem(it); };
    $('ce' + kind).innerHTML = 'Cargando categorías...';
    cats(kind, function (e, cl) {
      if (e && !cl.length) { $('ce' + kind).innerHTML = 'No se pudieron cargar las categorías (' + esc(e) + ').'; return; }
      gl.set(cl); if (cl.length) { loadCat(cl[0]); } else { $('ce' + kind).innerHTML = 'No hay categorías.'; }
      v.focus(MAIN.zone === 'view');
    });
    v.canEnter = function () { return gl.list.length > 0; };
    v.refresh = function () { if (kind === 'movie' && gg.list.length) { for (var i = 0; i < gg.list.length; i++) { gg.list[i]._prog = progOf(gg.list[i]); } gg.top = -1; gg.paint(); } };
    v.focus = function (on) { gl.focus(on && v.zone === 'cats'); gg.focus(on && v.zone === 'grid'); cls($('cl' + kind), 'dim', on && v.zone === 'grid'); };
    v.key = function (k) {
      if (v.zone === 'cats') { var o = gl.key(k); if (o === 'R' && gg.list.length) { v.zone = 'grid'; v.focus(true); return ''; } return o === 'U' ? 'U' : ''; }
      var o2 = gg.key(k); if (o2 === 'L') { v.zone = 'cats'; v.focus(true); } return o2 === 'U' ? 'U' : '';
    };
    v.back = function () { if (v.zone === 'grid') { v.zone = 'cats'; v.focus(true); return true; } return false; };
    return v;
  }
  VIEWS.movie = function () { return catalogView('movie'); };
  VIEWS.series = function () { return catalogView('series'); };
  /* ---------- TV en vivo: categorías + canales ---------- */
  VIEWS.live = function () {
    var box = viewBox('cat'), v = basicView(box), tmr = 0, want = '';
    box.innerHTML = '<div class="catL" id="lvC"></div><div class="catR"><div class="vh" id="lvH"></div><div class="lst" id="lvL"></div><div class="empty" id="lvE"></div></div>';
    var gl = new Grid($('lvC'), 1, 12, rowCard), gc = new Grid($('lvL'), 1, 11, chanCard);
    v.zone = 'cats';
    function loadCat(c) {
      $('lvH').innerHTML = esc(c.name); $('lvE').innerHTML = 'Cargando...'; gc.set([]); want = c.id;
      items('live', c.id, function (e, list) {
        if (want !== c.id) { return; }
        $('lvE').innerHTML = e ? 'No se pudo cargar (' + esc(e) + ').' : (!list.length ? 'No hay canales.' : '');
        gc.set(list); v.focus(MAIN.zone === 'view');
      });
    }
    gl.onHover = function () { v.zone = 'cats'; MAIN.zone = 'view'; navPaint(); clearTimeout(tmr); var c = gl.list[gl.f]; tmr = setTimeout(function () { if (c && want !== c.id) { loadCat(c); } }, 400); };
    gl.onOk = function (c) { if (want !== c.id) { loadCat(c); } if (gc.list.length) { v.zone = 'ch'; v.focus(true); } };
    gc.onHover = function () { v.zone = 'ch'; MAIN.zone = 'view'; navPaint(); };
    gc.onOk = function (ch, i) { playLive(ch, gc.list, i); };
    $('lvE').innerHTML = 'Cargando categorías...';
    cats('live', function (e, cl) {
      if (e && !cl.length) { $('lvE').innerHTML = 'No se pudieron cargar las categorías (' + esc(e) + ').'; return; }
      gl.set(cl); if (cl.length) { loadCat(cl[0]); }
      v.focus(MAIN.zone === 'view');
    });
    v.canEnter = function () { return gl.list.length > 0; };
    v.focus = function (on) { gl.focus(on && v.zone === 'cats'); gc.focus(on && v.zone === 'ch'); cls($('lvC'), 'dim', on && v.zone === 'ch'); };
    v.key = function (k) {
      if (v.zone === 'cats') { var o = gl.key(k); if (o === 'R' && gc.list.length) { v.zone = 'ch'; v.focus(true); return ''; } return o === 'U' ? 'U' : ''; }
      var o2 = gc.key(k); if (o2 === 'L') { v.zone = 'cats'; v.focus(true); } return o2 === 'U' ? 'U' : '';
    };
    v.back = function () { if (v.zone === 'ch') { v.zone = 'cats'; v.focus(true); return true; } return false; };
    return v;
  };
  /* ---------- Buscar: películas, series y canales ---------- */
  VIEWS.search = function () {
    var box = viewBox('srch'), v = basicView(box), tmr = 0, gen = 0;
    box.innerHTML = '<input class="inp" id="srI" placeholder="Escribe el nombre y presiona OK" autocomplete="off"><div class="vh" id="srH"></div><div class="gr" id="srG"></div><div class="empty" id="srE"></div>';
    var inp = $('srI'), gg = new Grid($('srG'), 8, 2, posterCard);
    v.zone = 'inp';
    gg.onOk = function (it) { openItem(it, it.k === 'live' ? [it] : null); };
    gg.onHover = function () { v.zone = 'grid'; MAIN.zone = 'view'; navPaint(); };
    inp.onmouseover = function () { v.zone = 'inp'; MAIN.zone = 'view'; navPaint(); };
    function run() {
      var q = fold(clean(inp.value)), my = ++gen;
      if (q.length < 2) { $('srH').innerHTML = ''; $('srE').innerHTML = 'Escribe al menos 2 letras.'; gg.set([]); return; }
      $('srE').innerHTML = 'Buscando... (la primera búsqueda tarda un poco más)'; $('srH').innerHTML = '';
      var kinds = ['movie', 'series', 'live'], out = [], left = kinds.length, words = q.split(' ');
      function match(n) { n = fold(n); for (var w = 0; w < words.length; w++) { if (n.indexOf(words[w]) < 0) { return false; } } return true; }
      for (var i = 0; i < kinds.length; i++) {
        (function (kind) {
          items(kind, '', function (e, list) {
            if (my !== gen) { return; }
            for (var j = 0; j < list.length && out.length < 120; j++) { if (match(list[j].name)) { out.push(list[j]); } }
            if (--left === 0) {
              $('srH').innerHTML = out.length ? out.length + (out.length >= 120 ? '+' : '') + ' resultados' : '';
              $('srE').innerHTML = out.length ? '' : 'No se encontró «' + esc(clean(inp.value)) + '».';
              gg.set(out); v.focus(MAIN.zone === 'view');
            }
          });
        }(kinds[i]));
      }
    }
    inp.addEventListener('keydown', function (e) {
      var k = e.keyCode;
      if (k === KEY.OK || k === KEY.D || k === KEY.BACK || k === KEY.U) {
        e.preventDefault(); e.stopPropagation(); try { inp.blur(); } catch (x) {}
        if (k === KEY.OK) { run(); }
        if ((k === KEY.D || k === KEY.OK) && gg.list.length) { v.zone = 'grid'; }
        v.focus(true);
      }
    }, false);
    inp.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(run, 900); }, false);
    v.canEnter = function () { return true; };
    v.focus = function (on) { cls(inp, 'f', on && v.zone === 'inp'); gg.focus(on && v.zone === 'grid'); };
    v.key = function (k) {
      if (v.zone === 'inp') {
        if (k === KEY.OK) { try { inp.focus(); } catch (e) {} return ''; }
        if (k === KEY.D && gg.list.length) { v.zone = 'grid'; v.focus(true); return ''; }
        return k === KEY.U ? 'U' : '';
      }
      var o = gg.key(k); if (o === 'U') { v.zone = 'inp'; v.focus(true); } return '';
    };
    v.back = function () { if (v.zone === 'grid') { v.zone = 'inp'; v.focus(true); return true; } return false; };
    return v;
  };
  /* ---------- Mi lista ---------- */
  VIEWS.fav = function () {
    var box = viewBox('favs'), v = basicView(box);
    box.innerHTML = '<div class="vh">Mi lista</div><div class="gr" id="fvG"></div><div class="empty" id="fvE"></div>';
    var gg = new Grid($('fvG'), 8, 2, posterCard);
    gg.onOk = function (it) { openItem(it); };
    gg.onHover = function () { MAIN.zone = 'view'; navPaint(); };
    v.refresh = function () {
      var f = favs(); for (var i = 0; i < f.length; i++) { f[i]._prog = f[i].k === 'movie' ? progOf(f[i]) : 0; }
      gg.set(f, gg.f); $('fvE').innerHTML = f.length ? '' : 'Todavía no agregaste nada. En la ficha de una película o serie elige «＋ Mi lista».';
    };
    v.canEnter = function () { return gg.list.length > 0; };
    v.focus = function (on) { gg.focus(on); };
    v.key = function (k) { return gg.key(k) === 'U' ? 'U' : ''; };
    return v;
  };
  /* ---------- Ajustes ---------- */
  VIEWS.set = function () {
    var box = viewBox('sets'), v = basicView(box);
    box.innerHTML = '<div class="vh">Ajustes</div><div class="lst" id="stL"></div><div id="stI"></div>';
    var g = new Grid($('stL'), 1, 10, function (o, i) { return '<div class="row' + (o.on ? ' on' : '') + '" data-i="' + i + '">' + esc(o.t) + '</div>'; });
    g.onOk = function (o) { if (o.ok) { o.ok(); } };
    g.onHover = function () { MAIN.zone = 'view'; navPaint(); };
    v.refresh = function () {
      var o = [], i;
      for (i = 0; i < accts.length; i++) {
        (function (a) {
          var cur = acct && a.host === acct.host && a.user === acct.user;
          o.push({ t: (cur ? '✓ Lista en uso: ' : 'Cambiar a: ') + acctLabel(a), on: cur, ok: cur ? null : function () { switchAcct(a); } });
        }(accts[i]));
      }
      o.push({ t: '＋ Agregar otra lista', ok: function () { showScreen(LOGIN, { back: true }); } });
      if (acct) { o.push({ t: 'Quitar la lista en uso de esta TV', ok: removeAcct }); }
      o.push({ t: 'Buscar actualización (versión ' + VERSION + ')', ok: function () { checkUpdate(true); } });
      o.push({ t: 'Salir de la app', ok: askExit });
      g.set(o, g.f);
      stInfo();
      /* las conexiones en uso cambian todo el tiempo: se le pregunta a la lista cada vez que se abre Ajustes */
      if (acct && !v.asked) { v.asked = true; httpJson(api(''), 8000, function (d) { if (d && d.user_info) { uinfo = d.user_info; if ($('stI')) { stInfo(); } } }, function () {}); }
    };
    function stInfo() {
      $('stI').innerHTML = 'YarcoTV Lite ' + VERSION + ' · hecha solo para LG webOS 2.0' + (uinfo && uinfo.exp_date ? '<br>La lista vence el ' + new Date(+uinfo.exp_date * 1000).toLocaleDateString() : '') +
        (uinfo && uinfo.max_connections ? '<br>Conexiones de la cuenta: ' + esc(uinfo.active_cons || 0) + ' en uso de ' + esc(uinfo.max_connections) + ' (ahora)' : '');
    }
    v.canEnter = function () { return true; };
    v.focus = function (on) { g.focus(on); };
    v.key = function (k) { return g.key(k) === 'U' ? 'U' : ''; };
    return v;
  };
  function switchAcct(a) {
    toast('Conectando con ' + acctLabel(a) + '...');
    login(a, function () { MAIN.reset(); $('view').innerHTML = ''; showScreen(MAIN); toast('Lista cambiada.'); }, function (e) { toast(e, 6000); });
  }
  function removeAcct() {
    popOpen('¿Quitar ' + acctLabel(acct) + ' de esta TV?', [{ t: 'Sí, quitarla', ok: function () {
      var o = []; for (var i = 0; i < accts.length; i++) { if (!(accts[i].host === acct.host && accts[i].user === acct.user)) { o.push(accts[i]); } }
      accts = o; store.set('lt_accts', accts); acct = null;
      if (accts.length) { switchAcct(accts[0]); } else { MAIN.reset(); $('view').innerHTML = ''; showScreen(LOGIN); }
    } }, { t: 'No' }], 1);
  }

  /* ================= ficha de película o serie ================= */
  var DET = { el: null };
  DET.enter = function (it) {
    if (it) { DET.it = it; DET.zone = 'btns'; DET.bf = 0; DET.info = null; DET.sf = 0; DET.sfSet = false; DET.eg = null; }
    it = DET.it;
    DET.el.innerHTML = '<div id="dBg"></div><div id="dSh"></div><div id="dPo" style="' + bgUrl(small(it.img, 'w342')) + '"></div><div id="dIn"><div id="dT">' + esc(it.name) + '</div><div id="dM"></div><div id="dP">Cargando...</div>' +
      '<div id="dB"></div><div id="dS"></div><div id="dE"></div></div>';
    var go = function (inf) { if (DET.it !== it) { return; } DET.info = inf; detPaint(); };
    if (DET.info) { detPaint(); } else if (it.k === 'series') { seriesInfo(it, go); } else { vodInfo(it, go); }
  };
  function detResume() {
    var it = DET.it;
    if (it.k !== 'series') { var h = histPos(it); return h && !h.done && h.pos > 30 ? { it: it, pos: h.pos } : null; }
    var hs = hist(); for (var i = 0; i < hs.length; i++) { if (hs[i].it.k === 'ep' && hs[i].it.sid === it.id) { return { it: hs[i].it, pos: hs[i].done ? 0 : hs[i].pos, done: hs[i].done }; } }
    return null;
  }
  function detPaint() {
    var it = DET.it, inf = DET.info || {}, m = [];
    if (inf.year) { m.push(inf.year); } if (inf.genre) { m.push(esc(inf.genre)); } if (inf.dur) { m.push(esc(inf.dur)); } if (parseFloat(inf.rating) > 0) { m.unshift('<span class="rt">★ ' + esc(inf.rating) + '</span>'); }
    $('dM').innerHTML = m.join('   ');
    $('dP').innerHTML = esc(inf.plot || '') + (inf.cast ? '<div class="dc">Reparto: ' + esc(String(inf.cast).slice(0, 160)) + '</div>' : '');
    if (inf.back) { $('dBg').style.backgroundImage = 'url("' + String(small(inf.back, 'w780')).replace(/"/g, '%22') + '")'; }
    if (inf.poster && !it.img) { $('dPo').style.backgroundImage = 'url("' + String(small(inf.poster, 'w342')).replace(/"/g, '%22') + '")'; }
    if (inf.ext && it.k === 'movie') { it.ext = inf.ext; }
    var B = [], r = detResume();
    if (it.k === 'movie') {
      if (r) { B.push({ t: '▶ Continuar (' + clock(r.pos) + ')', ok: function () { playVod(it, null, true); } }); B.push({ t: '↺ Desde el inicio', ok: function () { playVod(it, null, false); } }); }
      else { B.push({ t: '▶ Reproducir', ok: function () { playVod(it, null, false); } }); }
    } else if (r) {
      var nx = r.done ? nextEp(r.it, inf) : r.it;
      if (nx) { B.push({ t: '▶ ' + (r.done ? 'Siguiente: ' : 'Continuar ') + 'T' + nx.season + ':E' + nx.num, ok: function () { playVod(nx, inf, !r.done); } }); }
    } else if (inf.seasons && inf.seasons.length && inf.seasons[0].eps.length) {
      B.push({ t: '▶ Ver T' + inf.seasons[0].n + ':E' + inf.seasons[0].eps[0].num, ok: function () { playVod(inf.seasons[0].eps[0], inf, false); } });
    }
    B.push({ t: isFav(it) ? '✓ En Mi lista' : '＋ Mi lista', ok: function () { var on = favToggle(it); toast(on ? 'Agregado a Mi lista' : 'Quitado de Mi lista'); detPaint(); } });
    DET.B = B;
    var h = ''; for (var i = 0; i < B.length; i++) { h += '<div class="btn' + (i === 0 ? ' pri' : '') + '" data-i="' + i + '">' + esc(B[i].t) + '</div>'; }
    $('dB').innerHTML = h; DET.bf = Math.min(DET.bf, B.length - 1);
    $('dB').onmouseover = function (e) { var i = hitIdx(e, $('dB')); if (i >= 0) { DET.zone = 'btns'; DET.bf = i; detFocus(); } };
    $('dB').onclick = function (e) { var i = hitIdx(e, $('dB')); if (i >= 0) { DET.B[i].ok(); } };
    if (it.k === 'series') {
      var ss = inf.seasons || [];
      if (!ss.length) { $('dS').innerHTML = DET.info ? '<div class="empty">Esta serie no tiene capítulos en la lista.</div>' : ''; }
      else {
        if (r && DET.sf === 0 && !DET.sfSet) { for (var s = 0; s < ss.length; s++) { if (ss[s].n === r.it.season) { DET.sf = s; } } DET.sfSet = true; }
        var sh = ''; for (var j = 0; j < ss.length; j++) { sh += '<div class="tab" data-i="' + j + '">Temporada ' + ss[j].n + '</div>'; }
        $('dS').innerHTML = sh;
        $('dS').onmouseover = function (e) { var i = hitIdx(e, $('dS')); if (i >= 0) { DET.zone = 'seas'; DET.sf = i; detEps(); detFocus(); } };
        DET.eg = new Grid($('dE'), 1, 5, function (ep, i) {
          var pr = progOf(ep);
          return '<div class="row ep" data-i="' + i + '"><b>' + ep.num + '.</b> ' + esc(ep.name) + (ep.dur ? ' <span class="dim">' + esc(ep.dur) + '</span>' : '') + (pr ? '<div class="pr"><i style="width:' + pr + '%"></i></div>' : '') + '</div>';
        });
        DET.eg.onOk = function (ep) { var hp = histPos(ep); playVod(ep, inf, !!(hp && !hp.done && hp.pos > 30)); };
        DET.eg.onHover = function () { DET.zone = 'eps'; detFocus(); };
        detEps();
      }
    }
    detFocus();
  }
  function detEps() {
    var ss = DET.info.seasons, s = ss[DET.sf], r = detResume(), f = 0;
    if (r && s) { for (var i = 0; i < s.eps.length; i++) { if (s.eps[i].id === r.it.id) { f = i; } } }
    DET.eg.set(s ? s.eps : [], f);
  }
  function nextEp(ep, inf) {
    var ss = (inf && inf.seasons) || [], i, j;
    for (i = 0; i < ss.length; i++) {
      for (j = 0; j < ss[i].eps.length; j++) {
        if (ss[i].eps[j].id === ep.id) { if (j + 1 < ss[i].eps.length) { return ss[i].eps[j + 1]; } if (i + 1 < ss.length && ss[i + 1].eps.length) { return ss[i + 1].eps[0]; } return null; }
      }
    }
    return null;
  }
  function detFocus() {
    var b = $('dB').childNodes, s = $('dS').childNodes, i;
    for (i = 0; i < b.length; i++) { cls(b[i], 'f', DET.zone === 'btns' && i === DET.bf); }
    for (i = 0; i < s.length; i++) { cls(s[i], 'sel', i === DET.sf); cls(s[i], 'f', DET.zone === 'seas' && i === DET.sf); }
    if (DET.eg) { DET.eg.focus(DET.zone === 'eps'); }
  }
  DET.key = function (k) {
    var hasS = DET.it.k === 'series' && DET.info && DET.info.seasons && DET.info.seasons.length;
    if (k === KEY.BACK || k === KEY.ESC) { DET.eg = null; showScreen(MAIN); return; }
    if (!DET.B) { return; }
    if (DET.zone === 'btns') {
      if (k === KEY.L && DET.bf > 0) { DET.bf--; } else if (k === KEY.R && DET.bf < DET.B.length - 1) { DET.bf++; }
      else if (k === KEY.D && hasS) { DET.zone = 'seas'; }
      else if (k === KEY.OK && DET.B[DET.bf]) { DET.B[DET.bf].ok(); return; }
    } else if (DET.zone === 'seas') {
      var n = DET.info.seasons.length;
      if (k === KEY.L && DET.sf > 0) { DET.sf--; detEps(); } else if (k === KEY.R && DET.sf < n - 1) { DET.sf++; detEps(); }
      else if (k === KEY.U) { DET.zone = 'btns'; } else if ((k === KEY.D || k === KEY.OK) && DET.eg.list.length) { DET.zone = 'eps'; }
    } else if (DET.zone === 'eps') {
      if (DET.eg.key(k) === 'U') { DET.zone = 'seas'; }
    }
    detFocus();
  };
  DET.leave = function () {};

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
