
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
  var WAIT = {}, XH = {};
  /* si el usuario sigue moviéndose, el pedido que ya no se necesita se corta (xhr.abort) */
  function cancelKey(k) { if (k && WAIT[k] && XH[k] && WAIT[k].length === 1) { XH[k].abort(); delete WAIT[k]; delete XH[k]; } }
  function cached(k, url, ms, map, cb) {
    if (CACHE[k]) { cb(null, CACHE[k]); return; }
    if (WAIT[k]) { WAIT[k].push(cb); return; }
    WAIT[k] = [cb];
    var mine = SRC;
    XH[k] = httpJson(url, ms, function (d) {
      delete XH[k]; if (!WAIT[k]) { return; }
      var v = []; try { v = map(d) || []; } catch (e) { v = []; }
      var w = WAIT[k]; delete WAIT[k];
      if (mine === SRC) { remember(k, v); }
      for (var i = 0; i < w.length; i++) { w[i](null, v); }
    }, function (e) { delete XH[k]; var w = WAIT[k]; if (!w) { return; } delete WAIT[k]; for (var i = 0; i < w.length; i++) { w[i](e, []); } });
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
    var key = 'i' + kind + '|' + (catId || '*');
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
    return key;
  }
  var INFO = {};
  function vodInfo(it, cb) {
    var k = 'v' + it.id; if (INFO[k]) { cb(INFO[k]); return; }
    httpJson(api('get_vod_info', '&vod_id=' + it.id), 20000, function (d) {
      var i = (d && d.info) || {}, m = (d && d.movie_data) || {};
      var r = { plot: i.plot || i.description || '', year: String(i.releasedate || i.release_date || '').slice(0, 4), genre: i.genre || '',
        dur: i.duration || '', cast: i.cast || i.actors || '', director: i.director || '', rating: i.rating || it.rating || '',
        back: (i.backdrop_path && i.backdrop_path[0]) || '', poster: i.movie_image || i.cover_big || '', ext: m.container_extension || it.ext,
        subs: extSubs(i.subtitles || i.subtitle || m.subtitles), tmdb: String(i.tmdb_id || i.tmdb || ''), oname: i.o_name || i.name || '' };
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
            dur: (e.info && e.info.duration) || '', sid: it.id, sname: it.name, simg: it.img, tmdb: String((e.info && e.info.tmdb_id) || '') });
        }
        list.sort(function (a, b) { return a.num - b.num; });
        seasons.push({ n: +s || 0, eps: list });
      }
      seasons.sort(function (a, b) { return a.n - b.n; });
      var r = { plot: i.plot || it.plot || '', year: String(i.releaseDate || i.release_date || it.year || '').slice(0, 4), genre: i.genre || '',
        cast: i.cast || '', director: i.director || '', rating: i.rating || it.rating || '', back: (i.backdrop_path && i.backdrop_path[0]) || '',
        poster: i.cover || it.img, seasons: seasons, tmdb: String(i.tmdb || i.tmdb_id || ''), oname: i.name || '' };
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
  var SPROBE = {}, PGEN = 0, RG = [];
  /* corta las lecturas de subtítulos de la ficha que ya no hacen falta */
  function subsAbort() { PGEN++; while (RG.length) { try { RG.pop().abort(); } catch (e) {} } }
  function rangeGet(url, from, len, cb) {
    var x = new XMLHttpRequest(), done = false, tm;
    RG.push(x); if (RG.length > 8) { RG.shift(); }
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
  /* los bytes llegan como letras "x-user-defined" (0xF7xx): se pasan a bytes reales antes de leer texto UTF-8 */
  function bytes(s) { var o = ''; for (var i = 0; i < s.length; i++) { o += String.fromCharCode(s.charCodeAt(i) & 255); } return o; }
  function utf8(s) { s = bytes(s); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } }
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
  function ebmlStr(s, a, n) { return bytes(s.substr(a, n)).replace(/\0+$/, ''); }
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
        else if (id2 === 0x536E) { t.name = utf8(s.substr(s2, z2)).replace(/\0+$/, ''); }
        else if (id2 === 0x55AA) { t.forced = ebmlUint(s, s2, z2) === 1; }
      });
      if (t.type === 17) { out.push({ lang: t.lang || 'eng', name: t.name, forced: t.forced, codec: t.codec, fmt: 'mkv' }); }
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
      var sz = u32(s, i), ty = bytes(s.substr(i + 4, 4)), hd = 8;
      if (sz === 1) { sz = u32(s, i + 8) * 4294967296 + u32(s, i + 12); hd = 16; } else if (sz === 0) { sz = end - i; }
      if (sz < hd) { return; }
      if (fn(ty, i + hd, sz - hd, i, sz) === false) { return; }
      i += sz;
    }
  }
  /* además del idioma, de cada pista de subtítulos se guarda dónde está y cuándo va cada línea
     (tablas stts, stsc, stsz, stco del MP4): así la app puede bajar solo esos textos */
  function mp4Tracks(s, a, n, withTables) {
    var out = [];
    mp4Boxes(s, a, a + n, function (ty, st, sz) {
      if (ty !== 'trak') { return; }
      var h = '', lang = '', ts = 1000, codec = '', T = {};
      mp4Boxes(s, st, st + sz, function (t2, s2, z2) {
        if (t2 !== 'mdia') { return; }
        mp4Boxes(s, s2, s2 + z2, function (t3, s3, z3) {
          if (t3 === 'hdlr') { h = bytes(s.substr(s3 + 8, 4)); }
          if (t3 === 'mdhd') {
            var v = B(s, s3), off = s3 + (v === 1 ? 32 : 20), L = (B(s, off) << 8) | B(s, off + 1);
            ts = u32(s, s3 + (v === 1 ? 20 : 12)) || 1000;
            lang = String.fromCharCode(((L >> 10) & 31) + 96, ((L >> 5) & 31) + 96, (L & 31) + 96);
          }
          if (t3 === 'minf') {
            mp4Boxes(s, s3, s3 + z3, function (t4, s4, z4) {
              if (t4 !== 'stbl') { return; }
              mp4Boxes(s, s4, s4 + z4, function (t5, s5) { T[t5] = s5; if (t5 === 'stsd') { codec = bytes(s.substr(s5 + 12, 4)); } });
            });
          }
        });
      });
      if (h !== 'sbtl' && h !== 'subt' && h !== 'text') { return; }
      var tr = { lang: lang && lang !== 'und' ? lang : 'eng', name: '', forced: false, codec: codec, fmt: 'mp4' };
      if (withTables) { try { tr.samples = mp4Samples(s, T, ts); } catch (e) { tr.samples = null; } }
      out.push(tr);
    });
    return out;
  }
  function mp4Samples(s, T, ts) {
    if (T.stsz == null || T.stsc == null || (T.stco == null && T.co64 == null) || T.stts == null) { return null; }
    var i, j, n = u32(s, T.stsz + 8), fixed = u32(s, T.stsz + 4), sizes = [], offs = [], times = [], durs = [];
    for (i = 0; i < n; i++) { sizes.push(fixed || u32(s, T.stsz + 12 + i * 4)); }
    var chunks = [], cn;
    if (T.stco != null) { cn = u32(s, T.stco + 4); for (i = 0; i < cn; i++) { chunks.push(u32(s, T.stco + 8 + i * 4)); } }
    else { cn = u32(s, T.co64 + 4); for (i = 0; i < cn; i++) { chunks.push(u32(s, T.co64 + 8 + i * 8) * 4294967296 + u32(s, T.co64 + 12 + i * 8)); } }
    var sc = u32(s, T.stsc + 4), runs = [];
    for (i = 0; i < sc; i++) { runs.push([u32(s, T.stsc + 8 + i * 12), u32(s, T.stsc + 12 + i * 12)]); }
    var k = 0;
    for (i = 0; i < runs.length && k < n; i++) {
      var last = i + 1 < runs.length ? runs[i + 1][0] - 1 : chunks.length;
      for (var c = runs[i][0]; c <= last && k < n; c++) {
        var o = chunks[c - 1];
        for (j = 0; j < runs[i][1] && k < n; j++) { offs.push(o); o += sizes[k]; k++; }
      }
    }
    var en = u32(s, T.stts + 4), t = 0;
    for (i = 0; i < en; i++) { var cnt = u32(s, T.stts + 8 + i * 8), d = u32(s, T.stts + 12 + i * 8); for (j = 0; j < cnt; j++) { times.push(t / ts); durs.push(d / ts); t += d; } }
    var out = [];
    for (i = 0; i < n && i < offs.length && i < times.length; i++) { if (sizes[i] > 2) { out.push({ o: offs[i], s: sizes[i], t: times[i], d: durs[i] }); } }
    return out;
  }
  function mp4Probe(url, s, total, cb) {
    var moov = null, next = -1;
    mp4Boxes(s, 0, 1e15, function (ty, st, sz, at, full) {
      if (ty === 'moov') { moov = [st, sz]; return false; }
      next = at + full;
    });
    if (moov && moov[0] + moov[1] <= s.length) { cb(mp4Tracks(s, moov[0], moov[1], true)); return; }
    if (moov) { rangeGet(url, moov[0] - 8, Math.min(moov[1] + 8, 16777216), function (t) { cb(t ? mp4Tracks(t, 8, t.length - 8, true) : null); }); return; }
    if (next > 0 && (!total || next < total)) {
      /* el índice (moov) va al final: se pide solo esa parte */
      rangeGet(url, next, 16, function (h) {
        if (!h || h.length < 8 || h.substr(4, 4) !== 'moov') { cb(null); return; }
        var sz = u32(h, 0);
        rangeGet(url, next, Math.min(sz, 16777216), function (t) { cb(t ? mp4Tracks(t, 8, t.length - 8, true) : null); });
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
    var url = vodUrl(it), gen = PGEN;
    rangeGet(url, 0, 1048576, function (s, total) {
      function fin(r) {
        if (gen !== PGEN) { cb(null); return; }   /* cancelado: no se guarda nada */
        var slim = null, i;
        if (r) { slim = []; for (i = 0; i < r.length; i++) { slim.push({ lang: r[i].lang, name: r[i].name, forced: r[i].forced, codec: r[i].codec || '', fmt: r[i].fmt || '' }); if (r[i].samples) { SPTAB[k + '#' + i] = r[i].samples; } } }
        SPROBE[k] = slim; if (slim) { store.set(k, slim); } cb(slim);
      }
      if (!s || s.length < 16) { fin(null); return; }
      var go = function () {
        if (u32(s, 0) === 0x1A45DFA3) { mkvProbe(url, s, fin); return; }
        if (s.substr(4, 4) === 'ftyp' || s.substr(4, 4) === 'moov') { mp4Probe(url, s, total, fin); return; }
        fin(null);
      };
      /* huella del archivo para OpenSubtitles (64 KB del inicio + 64 KB del final): encuentra subtítulos ya sincronizados */
      if (osCfg() && total > 131072 && s.length >= 65536) {
        rangeGet(url, total - 65536, 65536, function (t) { if (t && t.length === 65536) { store.set('v4_oh_' + SRC + '_' + hKey(it), osHash(s.substr(0, 65536), t, total)); } go(); });
      } else { go(); }
    });
  }
  /* antes de abrir el video: si todavía no se leyeron sus subtítulos, se leen (máximo 3 s) */
  function withSubs(it, fn) {
    var k = 'v4_sp_' + SRC + '_' + hKey(it), done = false;
    if (!it || (it.k !== 'movie' && it.k !== 'ep') || SPROBE[k] !== undefined || store.get(k, undefined) !== undefined) { fn(); return; }
    var go = function () { if (!done) { done = true; fn(); } };
    setTimeout(go, 3000); subsProbe(it, go);
  }
  /* posiciones de las líneas de una pista MP4 (si se borraron de la memoria, se vuelven a leer) */
  var SPTAB = {};
  function subsTable(it, idx, cb) {
    var k = 'v4_sp_' + SRC + '_' + hKey(it);
    if (SPTAB[k + '#' + idx]) { cb(SPTAB[k + '#' + idx]); return; }
    delete SPROBE[k]; store.del(k);
    subsProbe(it, function () { cb(SPTAB[k + '#' + idx] || null); });
  }
  /* baja el texto de una línea de subtítulo MP4 (tx3g o WebVTT en MP4) */
  function subsSample(it, smp, cb) {
    rangeGet(vodUrl(it), smp.o, smp.s, function (t) {
      if (!t || t.length < 2) { cb(null); return; }
      var txt = '';
      if (t.substr(4, 4) === 'vttc' || t.substr(4, 4) === 'vtte') {
        mp4Boxes(t, 0, t.length, function (ty, st, sz) { if (ty === 'vttc') { mp4Boxes(t, st, st + sz, function (t2, s2, z2) { if (t2 === 'payl') { txt = t.substr(s2, z2); } }); } });
      } else { var L = (B(t, 0) << 8) | B(t, 1); txt = t.substr(2, L); }
      txt = utf8(txt);
      cb(txt.replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').replace(/^\s+|\s+$/g, ''));
    });
  }
  function subsKnown(it) { var k = 'v4_sp_' + SRC + '_' + hKey(it); return SPROBE[k] !== undefined ? SPROBE[k] : store.get(k, null); }

  /* ================= subtítulos en línea (OpenSubtitles.com, con la clave del usuario guardada solo en la TV) ================= */
  var OS = { api: window.RT_OSAPI || 'https://api.opensubtitles.com/api/v1', tok: null, files: {} };
  function osCfg() { var c = store.get('v4_os', null); return c && c.key ? c : null; }
  /* huella oficial de OpenSubtitles: tamaño + suma de palabras de 64 bits del inicio y del final (sumas de 16 en 16 bits) */
  function osHash(head, tail, size) {
    var L = [size % 65536, Math.floor(size / 65536) % 65536, Math.floor(size / 4294967296) % 65536, Math.floor(size / 281474976710656) % 65536];
    function add(x) {
      for (var i = 0; i + 8 <= x.length; i += 8) {
        var c = 0;
        for (var j = 0; j < 4; j++) { c += L[j] + (B(x, i + 2 * j) | (B(x, i + 2 * j + 1) << 8)); L[j] = c & 65535; c = c >>> 16; }
      }
    }
    add(head); add(tail);
    var h = ''; for (var j = 3; j >= 0; j--) { h += ('000' + L[j].toString(16)).slice(-4); }
    return h;
  }
  function osErr(st, d, path) {
    var m = String((d && (d.message || (d.errors && d.errors.join ? d.errors.join(', ') : ''))) || '');
    if (!st) { return 'la TV no pudo conectarse con OpenSubtitles'; }
    if (st === 401 || st === 403) { return /login|user|password|usuario/i.test(m) ? 'usuario o contraseña de OpenSubtitles incorrectos' : 'la clave (API Key) de OpenSubtitles no es válida'; }
    if (st === 406 || (st === 429 && /download/.test(path))) { return 'se acabaron las descargas de hoy en OpenSubtitles' + (d && d.reset_time ? ' (se renuevan en ' + d.reset_time + ')' : ''); }
    if (st === 429) { return 'OpenSubtitles pide esperar unos segundos'; }
    return 'OpenSubtitles respondió ' + st + (m ? ': ' + m : '');
  }
  function osReq(method, path, body, cb) {
    var c = osCfg(); if (!c) { cb('falta la clave de OpenSubtitles'); return null; }
    var x = new XMLHttpRequest(), done = false, tm;
    function end(e, d) { if (done) { return; } done = true; clearTimeout(tm); cb(e, d); }
    tm = setTimeout(function () { try { x.abort(); } catch (e) {} end('OpenSubtitles no respondió a tiempo'); }, 20000);
    try {
      x.open(method, OS.api + path, true);
      x.setRequestHeader('Api-Key', c.key);
      x.setRequestHeader('X-User-Agent', 'YarcoTV v' + VERSION);   /* el navegador no deja cambiar User-Agent */
      x.setRequestHeader('Accept', 'application/json');
      if (OS.tok) { x.setRequestHeader('Authorization', 'Bearer ' + OS.tok); }
      if (body) { x.setRequestHeader('Content-Type', 'application/json'); }
      x.onreadystatechange = function () {
        if (x.readyState !== 4) { return; }
        var d = null; try { d = JSON.parse(x.responseText); } catch (e) {}
        if (x.status >= 200 && x.status < 300 && d) { end(null, d); } else { end(osErr(x.status, d, path), d); }
      };
      x.send(body ? JSON.stringify(body) : null);
    } catch (e) { end('la TV no pudo conectarse con OpenSubtitles'); }
    return { abort: function () { if (!done) { done = true; clearTimeout(tm); try { x.abort(); } catch (e2) {} } } };
  }
  /* con usuario y contraseña (opcionales) OpenSubtitles da más descargas por día */
  function osLogin(cb) {
    var c = osCfg();
    if (!c || !c.user || !c.pass || OS.tok) { cb(); return; }
    osReq('POST', '/login', { username: c.user, password: c.pass }, function (e, d) { if (!e && d && d.token) { OS.tok = d.token; } cb(e && /usuario/.test(e) ? e : null); });
  }
  /* título limpio para buscar: sin "LAT |", "(2024)", "4K", "[Dual]"… */
  function cleanTitle(n) {
    var s = String(n || ''), y = '', m;
    s = s.replace(/^\s*[\[(]?(?:es|en|lat|latino|cast|sub|4k|hd|fhd|uhd|vip|mx|ar|us|uk|co|pe|cl)[\])]?\s*[|:\-–]\s*/i, '');
    var re = /[\[(]?\b(19\d\d|20\d\d)\b[\])]?/g, last = null;
    while ((m = re.exec(s))) { if (m.index > 0) { last = { i: m.index, t: m[0], y: m[1] }; } }   /* el último año que no sea el título ("2012 (2009)") */
    if (last) { y = last.y; s = s.slice(0, last.i) + ' ' + s.slice(last.i + last.t.length); }
    s = s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
      .replace(/\b(4k|uhd|fhd|hd|sd|1080p?|720p?|2160p?|hdr|latino|castellano|espa[nñ]ol|dual|multi|subtitulad[ao]|sub|vose|web[- ]?dl|webrip|bluray|brrip|x26[45]|hevc|h26[45])\b/gi, ' ')
      .replace(/[._]+/g, ' ').replace(/\s*[|:\-–]+\s*$/, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    return { q: s, y: y };
  }
  function osQuery(p) {
    var k = [], i, q = [];
    for (i in p) { if (p.hasOwnProperty(i) && p[i] !== '' && p[i] != null) { k.push(i); } }
    k.sort();   /* OpenSubtitles pide los parámetros en orden y en minúsculas (si no, redirige) */
    for (i = 0; i < k.length; i++) { q.push(k[i] + '=' + encodeURIComponent(String(p[k[i]]).toLowerCase()).replace(/%2C/g, ',').replace(/%20/g, '+')); }
    return '?' + q.join('&');
  }
  function osLang(l) { l = String(l || '').toLowerCase(); return l === 'en' ? 'en' : /^(es|ea|sp|spa|spl)/.test(l) ? 'es' : ''; }
  /* busca en español e inglés; con la huella del archivo, primero los que coinciden exacto */
  function osSearch(it, cb) {
    var p = { languages: 'en,es' }, ct, inf;
    if (it.k === 'ep') {
      inf = INFO['s' + it.sid];
      if (it.tmdb && /^\d+$/.test(it.tmdb)) { p.tmdb_id = it.tmdb; }
      else if (inf && /^\d+$/.test(inf.tmdb || '')) { p.parent_tmdb_id = inf.tmdb; p.season_number = it.season; p.episode_number = it.num; }
      else { p.query = cleanTitle(it.sname).q; p.season_number = it.season; p.episode_number = it.num; p.type = 'episode'; }
    } else {
      inf = INFO['v' + it.id];
      if (inf && /^\d+$/.test(inf.tmdb || '')) { p.tmdb_id = inf.tmdb; }
      else { ct = cleanTitle((inf && inf.oname) || it.name); p.query = ct.q; p.type = 'movie'; if (ct.y || it.year || (inf && inf.year)) { p.year = ct.y || it.year || inf.year; } }
    }
    if (!p.tmdb_id && !p.parent_tmdb_id && !p.query) { cb('no hay un título para buscar', []); return; }
    var hash = store.get('v4_oh_' + SRC + '_' + hKey(it), ''), res = [], left = hash ? 2 : 1, err = null;
    function got(e, d, byHash) {
      if (e) { err = err || e; }
      var arr = (d && d.data) || [], i, a, f;
      for (i = 0; i < arr.length; i++) {
        a = arr[i] && arr[i].attributes; f = a && a.files && a.files[0];
        if (!f || !f.file_id || !osLang(a.language)) { continue; }
        res.push({ fid: f.file_id, lang: osLang(a.language), raw: String(a.language || ''), rel: String(a.release || f.file_name || ''), dl: +a.download_count || 0,
          hi: !!a.hearing_impaired, mt: !!(a.machine_translated || a.ai_translated), hm: byHash || !!a.moviehash_match });
      }
      if (--left > 0) { return; }
      var seen = {}, out = [], per = { es: 0, en: 0 };
      res.sort(function (x, y) { return (y.hm - x.hm) || (x.mt - y.mt) || (x.hi - y.hi) || (y.dl - x.dl); });
      for (i = 0; i < res.length; i++) { if (seen[res[i].fid] || per[res[i].lang] >= 3) { continue; } seen[res[i].fid] = 1; per[res[i].lang]++; out.push(res[i]); }
      out.sort(function (x, y) { return (x.lang === y.lang ? 0 : x.lang === 'es' ? -1 : 1); });
      cb(out.length ? null : err, out);
    }
    osLogin(function () {
      osReq('GET', '/subtitles' + osQuery(p), null, function (e, d) { got(e, d, false); });
      if (hash) { osReq('GET', '/subtitles' + osQuery({ languages: 'en,es', moviehash: hash }), null, function (e, d) { got(null, d, true); }); }
    });
  }
  /* baja un subtítulo en memoria (texto .srt); si no viene en UTF-8 se relee como Windows-1252 */
  function osGet(fid, cb) {
    if (OS.files[fid]) { cb(null, OS.files[fid], null); return; }
    osLogin(function () {
      osReq('POST', '/download', { file_id: fid, sub_format: 'srt' }, function (e, d) {
        if (e || !d || !d.link) { cb(e || 'OpenSubtitles no dio el enlace del subtítulo'); return; }
        var rem = d.remaining != null ? d.remaining : null;
        textGet(d.link, '', function (t) {
          if (t != null && (t.match(/�/g) || []).length > 3) { textGet(d.link, 'windows-1252', function (t2) { fin(t2 != null ? t2 : t); }); return; }
          fin(t);
        });
        function fin(t) { if (t == null || t.indexOf('-->') < 0) { cb('el subtítulo descargado está vacío'); return; } OS.files[fid] = t; cb(null, t, rem); }
      });
    });
  }
  function textGet(url, cs, cb) {
    var x = new XMLHttpRequest(), done = false, tm = setTimeout(function () { if (!done) { done = true; try { x.abort(); } catch (e) {} cb(null); } }, 20000);
    try {
      x.open('GET', url, true);
      if (cs) { x.overrideMimeType('text/plain; charset=' + cs); }
      x.onreadystatechange = function () { if (x.readyState !== 4 || done) { return; } done = true; clearTimeout(tm); cb(x.status >= 200 && x.status < 300 ? x.responseText : null); };
      x.send(null);
    } catch (e) { done = true; clearTimeout(tm); cb(null); }
  }
  function osTest(cb) { osReq('GET', '/infos/languages', null, function (e) { if (e) { cb(e); return; } OS.tok = null; osLogin(function (e2) { cb(e2 || null); }); }); }
