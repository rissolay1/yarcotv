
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
  function mkvTracks(s, a, n, meta) {
    var out = [];
    ebmlEach(s, a, Math.min(s.length, a + n), function (id, st, sz) {
      if (id !== 0xAE) { return; }
      var t = { type: 0, num: 0, lang: '', name: '', forced: false, codec: '', comp: null, def: 1 };
      ebmlEach(s, st, st + sz, function (id2, s2, z2) {
        if (id2 === 0x83) { t.type = ebmlUint(s, s2, z2); }
        else if (id2 === 0xD7) { t.num = ebmlUint(s, s2, z2); }
        else if (id2 === 0x86) { t.codec = ebmlStr(s, s2, z2); }
        else if (id2 === 0x22B59C) { t.lang = t.lang || ebmlStr(s, s2, z2); }
        else if (id2 === 0x22B59D) { t.lang = ebmlStr(s, s2, z2); }
        else if (id2 === 0x536E) { t.name = utf8(s.substr(s2, z2)).replace(/\0+$/, ''); }
        else if (id2 === 0x55AA) { t.forced = ebmlUint(s, s2, z2) === 1; }
        else if (id2 === 0x88) { t.def = ebmlUint(s, s2, z2); }   /* FlagDefault */
        else if (id2 === 0x6D80) {   /* ContentEncodings: compresión zlib (0) o de cabecera (3) */
          ebmlEach(s, s2, s2 + z2, function (id3, s3, z3) {
            if (id3 !== 0x6240) { return; }
            ebmlEach(s, s3, s3 + z3, function (id4, s4, z4) {
              if (id4 !== 0x5034) { return; }
              t.comp = { algo: 0, set: '' };
              ebmlEach(s, s4, s4 + z4, function (id5, s5, z5) { if (id5 === 0x4254) { t.comp.algo = ebmlUint(s, s5, z5); } if (id5 === 0x4255) { t.comp.set = bytes(s.substr(s5, z5)); } });
            });
          });
        }
      });
      if (t.type === 17) { out.push({ lang: t.lang || 'eng', name: t.name, forced: t.forced, codec: t.codec, fmt: 'mkv', num: t.num, comp: t.comp }); }
      if (meta && t.type === 1 && !meta.v) { meta.v = t.codec; }   /* códec de video (V_MPEGH/ISO/HEVC = H.265) */
      if (meta && t.type === 2) { meta.a = (meta.a ? meta.a + ',' : '') + t.codec; }
      /* pistas de audio reales (idioma y nombre), en el orden del archivo */
      if (t.type === 2) { out.al = out.al || []; out.al.push({ lang: t.lang || 'eng', name: t.name, def: t.def ? 1 : 0 }); }
    });
    return out;
  }
  /* cabecera del MKV: dónde empieza el segmento, escala de tiempo, dónde están Tracks, Cues y el primer Cluster */
  function mkvProbe(url, s, cb) {
    var mk = { seg: -1, ts: 1000000, cues: -1, c1: -1 }, tracks = null, tracksPos = -1;
    ebmlEach(s, 0, s.length, function (id, st, sz) {
      if (id !== 0x18538067) { return; }
      mk.seg = st;
      ebmlEach(s, st, s.length, function (id2, s2, z2) {
        if (id2 === 0x1654AE6B) { tracks = mkvTracks(s, s2, z2, mk); }
        else if (id2 === 0x1549A966) { ebmlEach(s, s2, s2 + z2, function (id3, s3, z3) { if (id3 === 0x2AD7B1) { mk.ts = ebmlUint(s, s3, z3) || 1000000; } }); }
        else if (id2 === 0x114D9B74) {
          ebmlEach(s, s2, s2 + z2, function (id3, s3, z3) {
            if (id3 !== 0x4DBB) { return; }
            var sid = 0, pos = -1;
            ebmlEach(s, s3, s3 + z3, function (id4, s4, z4) { if (id4 === 0x53AB) { sid = ebmlUint(s, s4, z4); } if (id4 === 0x53AC) { pos = ebmlUint(s, s4, z4); } });
            if (sid === 0x1654AE6B) { tracksPos = pos; }
            if (sid === 0x1C53BB6B) { mk.cues = pos; }
          });
        }
        else if (id2 === 0x1C53BB6B && mk.cues < 0) { mk.cues = s2 - mk.seg - 1; }   /* Cues al principio (raro) */
        if (id2 === 0x1F43B675) { mk.c1 = s2 - mk.seg; return false; }
      });
      return false;
    });
    function done(r) { if (r) { r.mk = mk; } cb(r); }
    if (tracks) { done(tracks); return; }
    if (mk.seg >= 0 && tracksPos >= 0) {
      rangeGet(url, mk.seg + tracksPos, 262144, function (t) {
        var r = null;
        if (t) { ebmlEach(t, 0, t.length, function (id, st, sz) { if (id === 0x1654AE6B) { r = mkvTracks(t, st, sz, mk); } return false; }); }
        done(r);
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
            if (esWebOS2 && !/^[a-z]{3}$/.test(lang)) { lang = 'und'; }   /* webOS 2: idioma vacío en el archivo: no se muestran signos raros */
          }
          if (t3 === 'minf') {
            mp4Boxes(s, s3, s3 + z3, function (t4, s4, z4) {
              if (t4 !== 'stbl') { return; }
              mp4Boxes(s, s4, s4 + z4, function (t5, s5) { T[t5] = s5; if (t5 === 'stsd') { codec = bytes(s.substr(s5 + 12, 4)); } });
            });
          }
        });
      });
      if (h === 'soun') { out.al = out.al || []; out.al.push({ lang: lang && lang !== 'und' ? lang : '', name: '', def: out.al.length ? 0 : 1 }); return; }
      if (h !== 'sbtl' && h !== 'subt' && h !== 'text') { return; }
      var tr = { lang: lang && lang !== 'und' ? lang : (esWebOS2 ? '' : 'eng'), name: '', forced: false, codec: codec, fmt: 'mp4' };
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
        if (r) { slim = []; for (i = 0; i < r.length; i++) { slim.push({ lang: r[i].lang, name: r[i].name, forced: r[i].forced, codec: r[i].codec || '', fmt: r[i].fmt || '', num: r[i].num || 0, comp: r[i].comp || null }); if (r[i].samples) { SPTAB[k + '#' + i] = r[i].samples; } } }
        if (r && r.mk) { r.mk.total = total || 0; store.set(k + '_mk', r.mk); }
        if (r) { store.set(k + '_al', r.al || []); }   /* idiomas de audio reales leídos del archivo (si la lectura falló, se reintenta otra vez) */
        SPROBE[k] = slim; if (slim) { store.set(k, slim); } cb(slim);
      }
      if (!s || s.length < 16) { fin(null); return; }
      if (u32(s, 0) === 0x1A45DFA3) { mkvProbe(url, s, fin); return; }
      if (s.substr(4, 4) === 'ftyp' || s.substr(4, 4) === 'moov') { mp4Probe(url, s, total, fin); return; }
      fin(null);
    });
  }
  /* antes de abrir el video: si todavía no se leyeron sus subtítulos, se leen (máximo 3 s) */
  function withSubs(it, fn) {
    if (esWebOS2) { fn(); return; }   /* webOS 2: el video arranca ya; los subtítulos del archivo se leen al abrir el menú */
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
  /* idiomas de audio leídos de la cabecera: [{lang, name, def}], [] si no se encontró ninguno, undefined si todavía no se leyó */
  function audKnown(it) { return store.get('v4_sp_' + SRC + '_' + hKey(it) + '_al', undefined); }
  function subsKnown(it) { var k = 'v4_sp_' + SRC + '_' + hKey(it); return SPROBE[k] !== undefined ? SPROBE[k] : store.get(k, null); }


  /* ================= subtítulos de texto dentro de un MKV (S_TEXT/UTF8, ASS, SSA, WEBVTT) =================
     La TV no los expone (textTracks vacío) y bloquea setSubtitleEnable, así que la app los lee del archivo:
     1) con el índice Cues del MKV (mkvmerge y ffmpeg indexan cada subtítulo): se baja solo cada bloque de texto;
     2) si el archivo no indexa los subtítulos: se lee por trozos de 1 MB desde cerca del minuto actual y se
        guardan solo los bloques de la pista elegida (más pesado, pero funciona). */
  function mkvTextCodec(c) { return /^S_TEXT\/(UTF8|ASS|SSA|WEBVTT|ASCII)$/i.test(c || '') || c === 'S_TEXT' || !c; }
  /* zlib (mkvmerge antiguo comprime los subtítulos): inflado mínimo según RFC 1950/1951 */
  var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258],
    LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0],
    DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577],
    DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13],
    CLO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function inflate(src) {
    var out = [], pos = 0, bb = 0, bc = 0, i;
    function bit() { if (!bc) { if (pos >= src.length) { throw new Error('fin'); } bb = src[pos++]; bc = 8; } var b = bb & 1; bb >>>= 1; bc--; return b; }
    function bits(n) { var v = 0; for (var k = 0; k < n; k++) { v |= bit() << k; } return v; }
    function huff(len, n) {
      var cnt = [], off = [], sym = [], k;
      for (k = 0; k < 16; k++) { cnt[k] = 0; }
      for (k = 0; k < n; k++) { cnt[len[k]]++; }
      cnt[0] = 0; off[1] = 0;
      for (k = 1; k < 15; k++) { off[k + 1] = off[k] + cnt[k]; }
      for (k = 0; k < n; k++) { if (len[k]) { sym[off[len[k]]++] = k; } }
      return { c: cnt, s: sym };
    }
    function dec(h) {
      var code = 0, first = 0, idx = 0;
      for (var l = 1; l < 16; l++) { code |= bit(); var c = h.c[l]; if (code - c < first) { return h.s[idx + (code - first)]; } idx += c; first = (first + c) << 1; code <<= 1; }
      throw new Error('código');
    }
    var last, type, lit, dist, L;
    do {
      last = bit(); type = bits(2);
      if (type === 0) {
        bc = 0; var n = src[pos] | (src[pos + 1] << 8); pos += 4;
        for (i = 0; i < n; i++) { out.push(src[pos++]); }
        continue;
      }
      if (type === 1) {
        L = []; for (i = 0; i < 288; i++) { L[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; }
        lit = huff(L, 288); L = []; for (i = 0; i < 30; i++) { L[i] = 5; } dist = huff(L, 30);
      } else if (type === 2) {
        var hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = [];
        for (i = 0; i < 19; i++) { cl[i] = 0; }
        for (i = 0; i < hc; i++) { cl[CLO[i]] = bits(3); }
        var ch = huff(cl, 19); L = [];
        while (L.length < hl + hd) {
          var sy = dec(ch);
          if (sy < 16) { L.push(sy); }
          else if (sy === 16) { var pv = L[L.length - 1], r = 3 + bits(2); while (r--) { L.push(pv); } }
          else { var z = sy === 17 ? 3 + bits(3) : 11 + bits(7); while (z--) { L.push(0); } }
        }
        lit = huff(L.slice(0, hl), hl); dist = huff(L.slice(hl), hd);
      } else { throw new Error('tipo'); }
      for (;;) {
        var c = dec(lit);
        if (c < 256) { out.push(c); continue; }
        if (c === 256) { break; }
        c -= 257;
        var len = LB[c] + bits(LX[c]), dc = dec(dist), d = DB[dc] + bits(DX[dc]), from = out.length - d;
        for (i = 0; i < len; i++) { out.push(out[from + i]); }
      }
    } while (!last);
    return out;
  }
  function unzlib(str) {
    var a = []; for (var i = 0; i < str.length; i++) { a.push(str.charCodeAt(i) & 255); }
    if ((a[0] & 15) === 8 && ((a[0] << 8) | a[1]) % 31 === 0) { a = a.slice(2); }   /* cabecera zlib */
    var o = inflate(a), t = '';
    for (i = 0; i < o.length; i++) { t += String.fromCharCode(o[i]); }
    return t;
  }
  /* texto visible de un bloque de subtítulo */
  function mkvSubText(trk, raw) {
    var p = bytes(raw), c = trk.codec || '';
    if (trk.comp) {
      if (trk.comp.algo === 3) { p = (trk.comp.set || '') + p; }
      else if (trk.comp.algo === 0) { try { p = unzlib(p); } catch (e) { return ''; } }
      else { return ''; }
    }
    var t; try { t = decodeURIComponent(escape(p)); } catch (e2) { t = p; }
    if (/ASS|SSA/i.test(c)) {   /* ReadOrder, Layer, Style, Name, MarginL, MarginR, MarginV, Effect, Text */
      var parts = t.split(','); if (parts.length >= 9) { t = parts.slice(8).join(','); }
      t = t.replace(/\{[^}]*\}/g, '').replace(/\\[Nn]/g, '\n').replace(/\\h/g, ' ');
    } else {
      t = t.replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, '');
    }
    return t.replace(/\r/g, '').replace(/^\s+|\s+$/g, '');
  }
  /* un SimpleBlock (0xA3) o BlockGroup (0xA0) ya leído: pista, tiempo relativo al cluster, duración y texto crudo */
  function mkvBlockAt(s, i) {
    var id = ebmlVint(s, i, true); if (!id) { return null; }
    var sz = ebmlVint(s, i + id.n, false); if (!sz) { return null; }
    var st = i + id.n + sz.n, end = st + sz.v, blk = -1, bz = 0, dur = -1;
    if (end > s.length) { return { need: end - i }; }
    if (id.v === 0xA3) { blk = st; bz = sz.v; }
    else if (id.v === 0xA0) {
      ebmlEach(s, st, end, function (id2, s2, z2) { if (id2 === 0xA1) { blk = s2; bz = z2; } if (id2 === 0x9B) { dur = ebmlUint(s, s2, z2); } });
    } else { return { other: true, end: end - i }; }
    if (blk < 0) { return { other: true, end: end - i }; }
    var tn = ebmlVint(s, blk, false); if (!tn) { return null; }
    var rel = (B(s, blk + tn.n) << 8) | B(s, blk + tn.n + 1); if (rel > 32767) { rel -= 65536; }
    var data = blk + tn.n + 3;
    return { track: tn.v, rel: rel, dur: dur, raw: s.substr(data, blk + bz - data), end: end - i };
  }
  /* datos del MKV (se vuelven a leer si el sondeo guardado es de una versión anterior) */
  function mkvMeta(it, cb) {
    var k = 'v4_sp_' + SRC + '_' + hKey(it), mk = store.get(k + '_mk', null), sl = subsKnown(it);
    if (mk && sl && sl.length && sl[0].num) { cb(mk, sl); return; }
    delete SPROBE[k]; store.del(k);
    subsProbe(it, function (r) { cb(store.get(k + '_mk', null), r); });
  }
  /* índice Cues: tiempos y posiciones de cada subtítulo (y de cada cluster, para la lectura por trozos) */
  var MKIDX = {};
  function mkvIndex(it, cb) {
    var k = 'v4_sp_' + SRC + '_' + hKey(it);
    if (MKIDX[k]) { cb(MKIDX[k]); return; }
    mkvMeta(it, function (mk, sl) {
      if (!mk || mk.seg < 0) { cb(null); return; }
      var url = vodUrl(it), X = { mk: mk, tracks: sl || [], by: {}, all: [] };
      if (mk.cues < 0 || window.RT_NOCUESALL) { MKIDX[k] = X; cb(X); return; }
      var at = mk.seg + mk.cues;
      rangeGet(url, at, 16, function (h) {
        var id = h && ebmlVint(h, 0, true), sz = id && ebmlVint(h, id.n, false);
        if (!sz || id.v !== 0x1C53BB6B) { MKIDX[k] = X; cb(X); return; }
        var start = at + id.n + sz.n, total = Math.min(sz.v, 8388608), buf = '';
        (function more() {   /* el índice se baja en trozos de 512 KB */
          rangeGet(url, start + buf.length, Math.min(524288, total - buf.length), function (t) {
            if (!t) { done(); return; }
            buf += t;
            if (buf.length < total) { more(); } else { done(); }
          });
        }());
        function done() {
          ebmlEach(buf, 0, buf.length, function (id1, s1, z1) {
            if (id1 !== 0xBB) { return; }
            var tm = -1;
            ebmlEach(buf, s1, s1 + z1, function (id2, s2, z2) {
              if (id2 === 0xB3) { tm = ebmlUint(buf, s2, z2); return; }
              if (id2 !== 0xB7) { return; }
              var e = { tr: 0, cp: -1, rp: -1, d: 0 };
              ebmlEach(buf, s2, s2 + z2, function (id3, s3, z3) {
                var v = ebmlUint(buf, s3, z3);
                if (id3 === 0xF7) { e.tr = v; } else if (id3 === 0xF1) { e.cp = v; } else if (id3 === 0xF0) { e.rp = v; } else if (id3 === 0xB2) { e.d = v; }
              });
              if (e.cp < 0 || tm < 0) { return; }
              var sec = tm * mk.ts / 1e9;
              X.all.push({ t: sec, cp: e.cp });
              if (e.rp >= 0 && !(window.RT_NOSUBCUES && e.tr !== 1)) { (X.by[e.tr] = X.by[e.tr] || []).push({ t: sec, d: e.d * mk.ts / 1e9, cp: e.cp, rp: e.rp }); }
            });
          });
          X.all.sort(function (a, b) { return a.t - b.t; });
          for (var n in X.by) { if (X.by.hasOwnProperty(n)) { X.by[n].sort(function (a, b) { return a.t - b.t; }); } }
          MKIDX[k] = X; cb(X);
        }
      });
    });
  }
  /* baja un subtítulo indicado por el índice (2 lecturas pequeñas: cabecera del cluster, si no se conoce, y el bloque) */
  var MKCH = {};
  function mkvSample(it, X, trk, e, cb) {
    var url = vodUrl(it), base = X.mk.seg + e.cp, ck = url + '#' + e.cp;
    function block(hl) {
      rangeGet(url, base + hl + e.rp, 4096, function (s) {
        if (!s) { cb(null); return; }
        var b = mkvBlockAt(s, 0);
        if (b && b.need && b.need <= 262144) { rangeGet(url, base + hl + e.rp, b.need, function (s2) { var b2 = s2 && mkvBlockAt(s2, 0); fin(b2); }); return; }
        fin(b);
      });
    }
    function fin(b) {
      if (!b || b.need || b.other || b.track !== trk.num) { cb(''); return; }
      cb({ text: mkvSubText(trk, b.raw), d: b.dur > 0 ? b.dur * X.mk.ts / 1e9 : 0 });
    }
    if (MKCH[ck] != null) { block(MKCH[ck]); return; }
    rangeGet(url, base, 16, function (h) {
      var id = h && ebmlVint(h, 0, true), sz = id && ebmlVint(h, id.n, false);
      if (!sz || id.v !== 0x1F43B675) { cb(null); return; }
      MKCH[ck] = id.n + sz.n; block(MKCH[ck]);
    });
  }
  /* lectura por trozos cuando el archivo no indexa sus subtítulos: avanza hasta ~25 s por delante del video */
  function mkvScanner(it, X, trk, onCue, durFn) {
    var url = vodUrl(it), S = { pos: -1, tc: 0, upto: -1, busy: false, stop: false, fails: 0 };
    function startAt(t) {
      var p = X.mk.c1, i, dur = durFn ? durFn() : 0, first = X.mk.seg + X.mk.c1;
      S.sync = false; S.upto = -1; S.from = t;
      /* webOS 2: la lectura va casi a la misma velocidad que la película; si empieza donde está la imagen siempre llega tarde.
         Se empieza ~12 s más adelante para que cada línea ya esté leída cuando la imagen llegue a ella. */
      if (esWebOS2 && t > 20) { t += 12; }
      if (X.all.length) {
        for (i = 0; i < X.all.length; i++) { if (X.all[i].t <= t - 1) { p = X.all[i].cp; } else { break; } }
        S.pos = p < 0 ? -1 : X.mk.seg + p; return;
      }
      /* sin índice: se calcula la posición por la duración y se busca el siguiente cluster */
      if (t > 20 && dur > 0 && X.mk.total > first) { S.pos = first + Math.floor(Math.max(0, (t - 8) / dur) * (X.mk.total - first)); S.sync = true; S.tries = 0; S.target = t; S.bps = (X.mk.total - first) / dur; }
      else { S.pos = p < 0 ? -1 : first; }
    }
    function step(now) {
      if (S.stop || S.busy || S.pos < 0) { return; }
      if (S.upto > now + 25) { return; }
      S.busy = true;
      /* webOS 2: cada pedido al proveedor tarda ~3 s en arrancar; con trozos de 1 MB la lectura va más lenta que la película
         (los subtítulos nunca alcanzan a la imagen). Si va atrasada se piden trozos de 3 MB y se sigue sin esperar. */
      var big = esWebOS2 && !S.sync && S.upto >= 0 && S.upto < now + 15;
      rangeGet(url, S.pos, big ? 4194304 : 1048576, function (s) {
        S.busy = false;
        if (S.stop) { return; }
        if (esWebOS2) { setTimeout(function () { step(S.now || now); }, 0); }
        if (!s || s.length < 16) { if (++S.fails >= 3) { S.pos = -1; } return; }
        S.fails = 0;
        var i = 0, adv = 0;
        if (S.sync) {
          var j = -1, q, tcv = -1;
          for (q = 0; q < s.length - 16; q++) { if (B(s, q) === 0x1F && B(s, q + 1) === 0x43 && B(s, q + 2) === 0xB6 && B(s, q + 3) === 0x75) { var cz = ebmlVint(s, q + 4, false), e7 = cz ? q + 4 + cz.n : 0;
              if (cz && B(s, e7) === 0xBF && B(s, e7 + 1) === 0x84) { e7 += 6; }   /* CRC-32 que ffmpeg pone al inicio del cluster */
              if (cz && B(s, e7) === 0xE7) { j = q; var tz = ebmlVint(s, e7 + 1, false); if (tz) { tcv = ebmlUint(s, e7 + 1 + tz.n, tz.v); } break; } } }
          if (j < 0) { S.pos += s.length - 16; return; }
          var ct = tcv * X.mk.ts / 1e9;
          if (ct > S.target - 1 && S.tries < 4) { S.tries++; S.pos = Math.max(X.mk.seg + X.mk.c1, S.pos + j - Math.floor((ct - S.target + 10) * S.bps)); return; }
          S.sync = false; i = j;
        }
        while (i < s.length - 12) {
          var id = ebmlVint(s, i, true), sz = id && ebmlVint(s, i + id.n, false);
          if (!sz) {
            /* webOS 2: dato ilegible: en vez de saltar el trozo entero (y caer en medio de la imagen) se busca el siguiente cluster */
            if (esWebOS2) { S.sync = true; S.tries = 4; adv = Math.max(i, 1); i = 0; break; }
            adv = s.length; break;
          }
          var st = i + id.n + sz.n;
          if (id.v === 0x1F43B675) { i = st; continue; }                    /* entrar al cluster */
          if (id.v === 0xE7) {
            if (st + sz.v > s.length) { break; }
            var ntc = ebmlUint(s, st, sz.v), nup = ntc * X.mk.ts / 1e9, dd = durFn ? durFn() : 0;
            /* webOS 2: un tiempo imposible quiere decir que la lectura se desalineó: se vuelve a buscar un cluster de verdad */
            if (esWebOS2 && (sz.v > 8 || !(nup >= 0) || (dd > 0 && nup > dd + 60) || (S.upto >= 0 && Math.abs(nup - S.upto) > 300))) { S.sync = true; S.tries = 4; i = st; break; }
            S.tc = ntc; S.upto = nup; i = st + sz.v; continue;
          }
          if (id.v === 0xA3 || id.v === 0xA0) {
            if (st + sz.v > s.length) {
              /* bloque cortado: si se ve que es de otra pista, se salta sin bajarlo */
              var bs = id.v === 0xA3 ? st : -1;
              if (bs < 0 && st + 8 < s.length) { var g = ebmlVint(s, st, true), gz = g && ebmlVint(s, st + g.n, false); if (g && g.v === 0xA1 && gz) { bs = st + g.n + gz.n; } }
              var tn = bs >= 0 && bs + 8 < s.length ? ebmlVint(s, bs, false) : null;
              if (tn && tn.v !== trk.num) { i = st + sz.v; } 
              break;
            }
            var b = mkvBlockAt(s, i);
            if (b && b.track === trk.num) {
              var t0 = (S.tc + b.rel) * X.mk.ts / 1e9, txt = mkvSubText(trk, b.raw);
              if (txt) { onCue({ start: t0, end: t0 + (b.dur > 0 ? b.dur * X.mk.ts / 1e9 : 4), text: txt }); }
            }
            i = st + sz.v; continue;
          }
          if (id.v === 0x1C53BB6B || id.v === 0x1254C367 || id.v === 0x1043A770 || id.v === 0xEC) {   /* Cues, Tags, Chapters, Void */
            i = sz.unknown ? s.length : st + sz.v; continue;
          }
          i = sz.unknown ? st : st + sz.v;
        }
        if (!i && !adv) { S.pos = -1; S.dead = true; return; }   /* no se pudo avanzar: se deja */
        S.pos += i || adv;
      });
    }
    return { at: function (t) {
      S.now = t;
      /* webOS 2: si la lectura quedó más de 20 s detrás de la imagen, salta a donde va la película */
      var jump = S.from != null && (t < S.from - 1 || (S.upto >= 0 && t > S.upto + (esWebOS2 ? 20 : 60)));
      if (S.from == null || jump || (S.pos < 0 && !S.dead)) { S.dead = false; startAt(t); }
      step(t);
    }, stop: function () { S.stop = true; }, st: S };
  }
