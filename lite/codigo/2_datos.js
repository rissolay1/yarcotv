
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
