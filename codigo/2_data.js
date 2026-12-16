
  /* ================= listas IPTV (cuenta Xtream) ================= */
  var accts = store.get('tl_accts', []);          /* las mismas listas que ya guardó la versión anterior */
  if (!accts || !accts.length) { accts = []; }
  var acct = null, uinfo = null, SRC = 'x';
  function srcKey(a) { var s = String(a.host || '').replace(/\/+$/, '').toLowerCase() + '|' + a.user, h = 5381; for (var i = 0; i < s.length; i++) { h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; } return h.toString(36); }
  function normHost(h) {
    h = cleanName(h).replace(/\/+$/, '');
    if (h && !/^https?:\/\//i.test(h)) { h = 'http://' + h; }
    return h.replace(/\/(get\.php|player_api\.php).*$/i, '');
  }
  /* acepta "http://host:80  usuario : clave" o un enlace get.php?username=..&password=.. */
  function parseAccount(txt) {
    txt = cleanName(txt);
    var m = /^(https?:\/\/[^\s?]+)\/(?:get|player_api)\.php\?[^\s]*username=([^&\s]+)[^\s]*password=([^&\s]+)/i.exec(txt);
    if (m) { return { host: normHost(m[1]), user: decodeURIComponent(m[2]), pass: decodeURIComponent(m[3]) }; }
    return null;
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
      accts = out.slice(0, 10); store.set('tl_accts', accts);
      ok();
    }, function (e) { acct = prev; fail('No se pudo conectar con la lista (' + e + '). Revisa el internet de la TV.'); });
  }
  function acctLabel(a) { return String(a.host || '').replace(/^https?:\/\//, '').replace(/:80$/, '') + ' · ' + a.user; }

  /* ---------- catálogo, con memoria limitada para no llenar la TV ---------- */
  var CACHE = {}, CORDER = [];
  function clearCache() { CACHE = {}; CORDER = []; INFO = {}; }
  function remember(k, v) { if (!CACHE[k]) { CORDER.push(k); } CACHE[k] = v; while (CORDER.length > 24) { delete CACHE[CORDER.shift()]; } }
  var WAIT = {};
  function cached(k, url, ms, map, cb) {
    if (CACHE[k]) { cb(null, CACHE[k]); return; }
    if (WAIT[k]) { WAIT[k].push(cb); return; }
    WAIT[k] = [cb];
    var mine = SRC;
    httpJson(url, ms, function (d) {
      var v = []; try { v = map(d) || []; } catch (e) { v = []; }
      var w = WAIT[k]; delete WAIT[k];
      if (mine === SRC) { remember(k, v); }
      for (var i = 0; i < w.length; i++) { w[i](null, v); }
    }, function (e) { var w = WAIT[k]; delete WAIT[k]; for (var i = 0; i < w.length; i++) { w[i](e, []); } });
  }
  var ACT = { movie: ['get_vod_categories', 'get_vod_streams'], series: ['get_series_categories', 'get_series'], live: ['get_live_categories', 'get_live_streams'] };
  function cats(kind, cb) {
    cached('c' + kind, api(ACT[kind][0]), 30000, function (d) {
      var o = [], i;
      for (i = 0; d && i < d.length; i++) { if (d[i] && !adult(d[i].category_name)) { o.push({ id: String(d[i].category_id), name: cleanName(d[i].category_name) || 'Sin nombre' }); } }
      return o;
    }, cb);
  }
  function toItem(kind, r) {
    if (kind === 'movie') { return { k: 'movie', id: String(r.stream_id), name: cleanName(r.name), img: r.stream_icon || '', ext: r.container_extension || 'mp4', cat: String(r.category_id), rating: r.rating || '', added: +r.added || 0 }; }
    if (kind === 'series') { return { k: 'series', id: String(r.series_id), name: cleanName(r.name), img: r.cover || '', cat: String(r.category_id), rating: r.rating || '', plot: r.plot || '', year: String(r.releaseDate || r.release_date || '').slice(0, 4), added: +r.last_modified || 0 }; }
    return { k: 'live', id: String(r.stream_id), name: cleanName(r.name), img: r.stream_icon || '', cat: String(r.category_id), num: r.num || 0 };
  }
  /* lista de una categoría (catId vacío = todo, solo para buscar) */
  function items(kind, catId, cb) {
    cats(kind, function (e, cl) {
      var okCats = {}, i; for (i = 0; i < cl.length; i++) { okCats[cl[i].id] = 1; }
      cached('i' + kind + '|' + (catId || '*'), api(ACT[kind][1], catId ? '&category_id=' + encodeURIComponent(catId) : ''), catId ? 45000 : 90000, function (d) {
        var o = [], r;
        for (var j = 0; d && j < d.length; j++) {
          r = d[j]; if (!r || adult(r.name)) { continue; }
          if (!catId && cl.length && !okCats[String(r.category_id)]) { continue; }   /* sin categorías de adultos */
          o.push(toItem(kind, r));
        }
        return o;
      }, cb);
    });
  }
  var INFO = {};
  function vodInfo(it, cb) {
    var k = 'v' + it.id; if (INFO[k]) { cb(INFO[k]); return; }
    httpJson(api('get_vod_info', '&vod_id=' + it.id), 20000, function (d) {
      var i = (d && d.info) || {}, m = (d && d.movie_data) || {};
      var r = { plot: i.plot || i.description || '', year: String(i.releasedate || i.release_date || '').slice(0, 4), genre: i.genre || '',
        dur: i.duration || '', cast: i.cast || i.actors || '', director: i.director || '', rating: i.rating || it.rating || '',
        back: (i.backdrop_path && i.backdrop_path[0]) || '', poster: i.movie_image || i.cover_big || '', ext: m.container_extension || it.ext,
        subs: extSubs(i.subtitles || i.subtitle || m.subtitles) };
      INFO[k] = r; cb(r);
    }, function () { cb({ plot: '', back: '', poster: '' }); });
  }
  /* subtítulos externos que algunas listas dan junto a la película (.srt / .vtt) */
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
        if (!eps.hasOwnProperty(s)) { continue; }
        list = [];
        for (j = 0; j < eps[s].length; j++) {
          e = eps[s][j]; n = +e.episode_num || j + 1;
          list.push({ k: 'ep', id: String(e.id), ext: e.container_extension || 'mp4', season: +s || 0, num: n,
            name: cleanName(e.title) || ('Episodio ' + n), plot: (e.info && e.info.plot) || '', img: (e.info && (e.info.movie_image || e.info.cover_big)) || '',
            dur: (e.info && e.info.duration) || '', sid: it.id, sname: it.name, simg: it.img });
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
  /* enlace directo del video, como lo usan las apps IPTV comunes */
  function cred() { return encodeURIComponent(acct.user) + '/' + encodeURIComponent(acct.pass) + '/'; }
  function vodUrl(it) { return acct.host + (it.k === 'ep' ? '/series/' : '/movie/') + cred() + it.id + '.' + (it.ext || 'mp4'); }
  function liveFormats() {
    var f = (uinfo && uinfo.allowed_output_formats) || [], o = [], i;
    for (i = 0; i < f.length; i++) { if (f[i] === 'm3u8' || f[i] === 'ts') { o.push(f[i]); } }
    if (!o.length) { o = ['m3u8', 'ts']; }
    if (o.length === 1) { o.push(o[0] === 'm3u8' ? 'ts' : 'm3u8'); }
    var pref = store.get('v4_livefmt_' + SRC, '') || store.get('v4_liveauto_' + SRC, '');
    if (pref && o[0] !== pref && o.indexOf(pref) > 0) { o = [pref, o[0] === pref ? o[1] : o[0]]; }
    return o;
  }
  function liveUrl(ch, fmt) { return acct.host + '/live/' + cred() + ch.id + '.' + fmt; }

  /* ---------- lo visto y Mi lista (cada lista guarda lo suyo) ---------- */
  function hKey(it) { return (it.k === 'ep' ? 'e' : 'm') + it.id; }
  function hist() { return store.get('v4_h_' + SRC, []); }
  function histPos(it) { var h = hist(), k = hKey(it); for (var i = 0; i < h.length; i++) { if (h[i].key === k) { return h[i]; } } return null; }
  function histSave(it, pos, dur) {
    if (!it || it.k === 'live' || !(dur > 60)) { return; }
    var h = hist(), k = hKey(it), o = [], i, done = pos > dur - Math.min(240, dur * 0.06);
    for (i = 0; i < h.length; i++) { if (h[i].key !== k && !(it.k === 'ep' && h[i].it.k === 'ep' && h[i].it.sid === it.sid)) { o.push(h[i]); } }
    var slim = { k: it.k, id: it.id, name: it.name, img: it.img, ext: it.ext, season: it.season, num: it.num, sid: it.sid, sname: it.sname, simg: it.simg };
    o.unshift({ key: k, it: slim, pos: done ? 0 : Math.floor(pos), dur: Math.floor(dur), done: done, at: now() });
    store.set('v4_h_' + SRC, o.slice(0, 40));
  }
  function favs() { return store.get('v4_f_' + SRC, []); }
  function isFav(it) { var f = favs(); for (var i = 0; i < f.length; i++) { if (f[i].k === it.k && f[i].id === it.id) { return true; } } return false; }
  function favToggle(it) {
    var f = favs(), o = [], had = false;
    for (var i = 0; i < f.length; i++) { if (f[i].k === it.k && f[i].id === it.id) { had = true; } else { o.push(f[i]); } }
    if (!had) { o.unshift({ k: it.k, id: it.id, name: it.name, img: it.img, ext: it.ext, cat: it.cat }); }
    store.set('v4_f_' + SRC, o.slice(0, 200)); return !had;
  }

  /* ================= nombres de los subtítulos que trae el archivo =================
     Algunas TVs (como la UH6350) no informan los subtítulos del video. Antes de reproducir
     (en la ficha, cuando no hay ningún video abierto) se leen las primeras partes del archivo
     con pedidos "Range" y se sacan las pistas de subtítulos del encabezado MKV o MP4.
     Se guarda el resultado para no volver a pedirlo. */
  var SPROBE = {};
  function rangeGet(url, from, len, cb) {
    var x = new XMLHttpRequest(), done = false, tm;
    function end(txt, total) { if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e) {} cb(txt, total); }
    tm = setTimeout(function () { end(x.readyState >= 3 ? x.responseText : null, 0); }, 15000);
    try {
      x.open('GET', url, true);
      x.setRequestHeader('Range', 'bytes=' + from + '-' + (from + len - 1));
      x.overrideMimeType('text/plain; charset=x-user-defined');
      x.onreadystatechange = function () {
        if (x.readyState >= 3 && x.status && x.status !== 200 && x.status !== 206) { end(null, 0); return; }
        var t = x.readyState >= 3 ? x.responseText : '';
        var total = 0, cr = x.readyState >= 2 ? (x.getResponseHeader('Content-Range') || '') : '', m = /\/(\d+)/.exec(cr);
        if (m) { total = +m[1]; }
        if (t && t.length >= len) { end(t.substr(0, len), total); return; }   /* si el servidor ignora Range, se corta aquí */
        if (x.readyState === 4) { end(t || null, total); }
      };
      x.send(null);
    } catch (e) { end(null, 0); }
  }
  function B(s, i) { return s.charCodeAt(i) & 255; }
  function u32(s, i) { return ((B(s, i) << 24) >>> 0) + (B(s, i + 1) << 16) + (B(s, i + 2) << 8) + B(s, i + 3); }
  /* --- Matroska / MKV --- */
  function ebmlVint(s, i, isId) {
    var b = B(s, i), n = 1, m = 128;
    while (n <= 8 && !(b & m)) { n++; m >>= 1; }
    if (n > 8) { return null; }
    var v = isId ? b : (b & (m - 1)), allOnes = (b & (m - 1)) === m - 1;
    for (var k = 1; k < n; k++) { v = v * 256 + B(s, i + k); if (B(s, i + k) !== 255) { allOnes = false; } }
    return { v: v, n: n, unknown: !isId && allOnes };
  }
  function ebmlEach(s, from, to, fn) {
    var i = from;
    while (i < to && i < s.length - 2) {
      var id = ebmlVint(s, i, true); if (!id) { return; }
      var sz = ebmlVint(s, i + id.n, false); if (!sz) { return; }
      var start = i + id.n + sz.n, size = sz.unknown ? (to - start) : sz.v;
      if (fn(id.v, start, size) === false) { return; }
      if (sz.unknown) { i = start; } else { i = start + size; }
    }
  }
  function ebmlStr(s, a, n) { return s.substr(a, n).replace(/\0+$/, ''); }
  function ebmlUint(s, a, n) { var v = 0; for (var k = 0; k < n; k++) { v = v * 256 + B(s, a + k); } return v; }
  function mkvTracks(s, a, n) {
    var out = [];
    ebmlEach(s, a, Math.min(s.length, a + n), function (id, st, sz) {
      if (id !== 0xAE) { return; }
      var t = { type: 0, lang: '', name: '', forced: false, codec: '' };
      ebmlEach(s, st, st + sz, function (id2, s2, z2) {
        if (id2 === 0x83) { t.type = ebmlUint(s, s2, z2); }
        else if (id2 === 0x86) { t.codec = ebmlStr(s, s2, z2); }
        else if (id2 === 0x22B59C) { t.lang = t.lang || ebmlStr(s, s2, z2); }
        else if (id2 === 0x22B59D) { t.lang = ebmlStr(s, s2, z2); }
        else if (id2 === 0x536E) { try { t.name = decodeURIComponent(escape(ebmlStr(s, s2, z2))); } catch (e) { t.name = ebmlStr(s, s2, z2); } }
        else if (id2 === 0x55AA) { t.forced = ebmlUint(s, s2, z2) === 1; }
      });
      if (t.type === 17) { out.push({ lang: t.lang || 'eng', name: t.name, forced: t.forced, codec: t.codec }); }
    });
    return out;
  }
  function mkvProbe(url, s, cb) {
    var segStart = -1, tracks = null, tracksPos = -1;
    ebmlEach(s, 0, s.length, function (id, st, sz) {
      if (id !== 0x18538067) { return; }
      segStart = st;
      ebmlEach(s, st, s.length, function (id2, s2, z2) {
        if (id2 === 0x1654AE6B) { tracks = mkvTracks(s, s2, z2); return false; }
        if (id2 === 0x114D9B74) {
          ebmlEach(s, s2, s2 + z2, function (id3, s3, z3) {
            if (id3 !== 0x4DBB) { return; }
            var sid = 0, pos = -1;
            ebmlEach(s, s3, s3 + z3, function (id4, s4, z4) { if (id4 === 0x53AB) { sid = ebmlUint(s, s4, z4); } if (id4 === 0x53AC) { pos = ebmlUint(s, s4, z4); } });
            if (sid === 0x1654AE6B) { tracksPos = pos; }
          });
        }
        if (id2 === 0x1F43B675) { return false; }
      });
      return false;
    });
    if (tracks) { cb(tracks); return; }
    if (segStart >= 0 && tracksPos >= 0) {
      rangeGet(url, segStart + tracksPos, 262144, function (t) {
        var r = null;
        if (t) { ebmlEach(t, 0, t.length, function (id, st, sz) { if (id === 0x1654AE6B) { r = mkvTracks(t, st, sz); } return false; }); }
        cb(r);
      });
      return;
    }
    cb(null);
  }
  /* --- MP4 --- */
  function mp4Boxes(s, a, end, fn) {
    var i = a;
    while (i + 8 <= end && i + 8 <= s.length) {
      var sz = u32(s, i), ty = s.substr(i + 4, 4), hd = 8;
      if (sz === 1) { sz = u32(s, i + 8) * 4294967296 + u32(s, i + 12); hd = 16; } else if (sz === 0) { sz = end - i; }
      if (sz < hd) { return; }
      if (fn(ty, i + hd, sz - hd, i, sz) === false) { return; }
      i += sz;
    }
  }
  function mp4Tracks(s, a, n) {
    var out = [];
    mp4Boxes(s, a, a + n, function (ty, st, sz) {
      if (ty !== 'trak') { return; }
      var h = '', lang = '';
      mp4Boxes(s, st, st + sz, function (t2, s2, z2) {
        if (t2 !== 'mdia') { return; }
        mp4Boxes(s, s2, s2 + z2, function (t3, s3) {
          if (t3 === 'hdlr') { h = s.substr(s3 + 8, 4); }
          if (t3 === 'mdhd') {
            var v = B(s, s3), off = s3 + (v === 1 ? 32 : 20), L = (B(s, off) << 8) | B(s, off + 1);
            lang = String.fromCharCode(((L >> 10) & 31) + 96, ((L >> 5) & 31) + 96, (L & 31) + 96);
          }
        });
      });
      if (h === 'sbtl' || h === 'subt' || h === 'text') { out.push({ lang: lang && lang !== 'und' ? lang : 'eng', name: '', forced: false }); }
    });
    return out;
  }
  function mp4Probe(url, s, total, cb) {
    var moov = null, next = -1;
    mp4Boxes(s, 0, 1e15, function (ty, st, sz, at, full) {
      if (ty === 'moov') { moov = [st, sz]; return false; }
      next = at + full;
    });
    if (moov && moov[0] + moov[1] <= s.length) { cb(mp4Tracks(s, moov[0], moov[1])); return; }
    if (moov) { rangeGet(url, moov[0] - 8, Math.min(moov[1] + 8, 16777216), function (t) { cb(t ? mp4Tracks(t, 8, t.length - 8) : null); }); return; }
    if (next > 0 && (!total || next < total)) {
      /* el índice (moov) va al final: se pide solo esa parte */
      rangeGet(url, next, 16, function (h) {
        if (!h || h.length < 8 || h.substr(4, 4) !== 'moov') { cb(null); return; }
        var sz = u32(h, 0);
        rangeGet(url, next, Math.min(sz, 16777216), function (t) { cb(t ? mp4Tracks(t, 8, t.length - 8) : null); });
      });
      return;
    }
    cb(null);
  }
  /* devuelve [{lang, name, forced}] o null si no se pudo saber */
  function subsProbe(it, cb) {
    if (!it || (it.k !== 'movie' && it.k !== 'ep')) { cb(null); return; }
    var k = 'v4_sp_' + SRC + '_' + hKey(it);
    if (SPROBE[k] !== undefined) { cb(SPROBE[k]); return; }
    var saved = store.get(k, undefined);
    if (saved !== undefined) { SPROBE[k] = saved; cb(saved); return; }
    var url = vodUrl(it);
    rangeGet(url, 0, 1048576, function (s, total) {
      function fin(r) { SPROBE[k] = r; if (r) { store.set(k, r); } cb(r); }
      if (!s || s.length < 16) { fin(null); return; }
      if (u32(s, 0) === 0x1A45DFA3) { mkvProbe(url, s, fin); return; }
      if (s.substr(4, 4) === 'ftyp' || s.substr(4, 4) === 'moov') { mp4Probe(url, s, total, fin); return; }
      fin(null);
    });
  }
  /* antes de abrir el video: si todavía no se leyeron sus subtítulos, se leen (máximo 3 s) */
  function withSubs(it, fn) {
    var k = 'v4_sp_' + SRC + '_' + hKey(it), done = false;
    if (!it || (it.k !== 'movie' && it.k !== 'ep') || SPROBE[k] !== undefined || store.get(k, undefined) !== undefined) { fn(); return; }
    var go = function () { if (!done) { done = true; fn(); } };
    setTimeout(go, 3000); subsProbe(it, go);
  }
  function subsKnown(it) { var k = 'v4_sp_' + SRC + '_' + hKey(it); return SPROBE[k] !== undefined ? SPROBE[k] : store.get(k, null); }
