
  /* ================= listas M3U (sin cuenta Xtream) ================= */
  var M3U = null;
  function m3uParse(text) {
    var out = { live: { cats: [], map: {} }, movie: { cats: [], map: {} }, series: { cats: [], map: {} } };
    var lines = String(text).split(/\r?\n/), i, inf = null;
    function attr(s, a) { var m = new RegExp(a + '="([^"]*)"', 'i').exec(s); return m ? m[1] : ''; }
    for (i = 0; i < lines.length; i++) {
      var L = trim(lines[i]);
      if (!L) { continue; }
      if (L.indexOf('#EXTINF') === 0) { inf = { name: trim(L.slice(L.lastIndexOf(',') + 1)), logo: attr(L, 'tvg-logo'), grp: attr(L, 'group-title') || 'Sin grupo' }; continue; }
      if (L.charAt(0) === '#') { continue; }
      if (!inf) { inf = { name: L, logo: '', grp: 'Sin grupo' }; }
      var kind = /\/(movie|series)\//i.test(L) || /\.(mp4|mkv|avi|m4v|mov)(\?|$)/i.test(L) ? 'movie' : 'live';
      if (adultCat(inf.grp) || adultItem(inf.name)) { inf = null; continue; }
      var b = out[kind], g = b.map[inf.grp];
      if (!g) { g = b.map[inf.grp] = []; b.cats.push({ id: inf.grp, name: inf.grp }); }
      g.push({ t: 'url', url: L, name: inf.name, icon: inf.logo, live: kind === 'live', cat: inf.grp, ext: (/\.(\w{2,4})(\?|$)/.exec(L) || [0, ''])[1].toLowerCase() });
      inf = null;
    }
    return out;
  }
  function m3uCats(kind, ok, fail) { if (!M3U) { fail('lista no cargada'); return; } ok(M3U[kind].cats); }
  function m3uItems(kind, catId, ok, fail) { if (!M3U) { fail('lista no cargada'); return; } ok(M3U[kind].map[catId] || []); }

  /* ================= busqueda: indice liviano de todo el catalogo =================
     Las listas completas pesan mucho (decenas de MB). Se leen UNA vez, por partes, sin crear objetos grandes,
     y se guarda solo nombre, numero e imagen. Se arma recien cuando se abre Buscar. */
  var IDX = null, IDXB = null;
  var RX = { name: /"name":"((?:[^"\\]|\\.)*)"/, sid: /"stream_id":"?(\d+)/, ser: /"series_id":"?(\d+)/, icon: /"stream_icon":"((?:[^"\\]|\\.)*)"/,
    cover: /"cover":"((?:[^"\\]|\\.)*)"/, ext: /"container_extension":"([^"]*)"/, cat: /"category_id":"?([^",}]*)/, adult: /"is_adult":"?1/ };
  function jstr(s) { if (s.indexOf('\\') < 0) { return s; } try { return JSON.parse('"' + s + '"'); } catch (e) { return s; } }
  function icPack(u) { var m = /^https?:\/\/image\.tmdb\.org\/t\/p\/[^\/]+\/(.+)$/.exec(u); return m ? '~' + m[1] : u; }
  function icUnpack(u) { return u && u.charAt(0) === '~' ? 'https://image.tmdb.org/t/p/w342/' + u.slice(1) : u; }
  function buildIndex(progress, done) {
    if (IDX) { done(IDX); return; }
    if (IDXB) { IDXB.cbs.push(done); IDXB.prog = progress; return; }
    IDXB = { cbs: [done], prog: progress };
    var kinds = ['movie', 'series', 'live'], names = { movie: 'películas', series: 'series', live: 'canales' }, res = {}, ki = 0, a = acct;
    var tB = now();
    function fin() { IDX = res; log('búsqueda lista: ' + ((res.movie ? res.movie.n.length : 0) + (res.series ? res.series.n.length : 0) + (res.live ? res.live.n.length : 0)) + ' títulos en ' + Math.round((now() - tB) / 1000) + ' s'); var c = IDXB.cbs; IDXB = null; for (var i = 0; i < c.length; i++) { c[i](IDX); } }
    function next() {
      if (acct !== a) { IDXB = null; return; }
      if (ki >= kinds.length) { fin(); return; }
      var kind = kinds[ki++];
      if (IDXB.prog) { IDXB.prog('Preparando la búsqueda: ' + names[kind] + '…'); }
      if (acct.m3u) {
        var o = { n: [], p: [], id: [], ic: [], ex: [] }, b = M3U ? M3U[kind] : null, c2, j;
        if (b) { for (c2 = 0; c2 < b.cats.length; c2++) { var g = b.map[b.cats[c2].id]; for (j = 0; j < g.length; j++) { o.n.push(g[j].name); o.p.push(plain(g[j].name)); o.id.push(g[j].url); o.ic.push(g[j].icon); o.ex.push(g[j].ext); } } }
        res[kind] = o; setTimeout(next, 0); return;
      }
      getCats(kind, function (cats) {
        var allow = {}, i; for (i = 0; i < cats.length; i++) { allow[cats[i].id] = 1; }
        xhr(apiUrl(KIND_ACT[kind][1]), 240000, function (text) {
          scanList(text, kind, allow, function (o) { res[kind] = o; text = null; setTimeout(next, 30); });
        }, function (err) { log('busqueda ' + kind + ': ' + err); res[kind] = { n: [], p: [], id: [], ic: [], ex: [] }; next(); });
      }, function () { res[kind] = { n: [], p: [], id: [], ic: [], ex: [] }; next(); });
    }
    next();
  }
  function scanList(text, kind, allow, cb) {
    var re = /\{[^{}]*\}/g, m, o = { n: [], p: [], id: [], ic: [], ex: [] }, cnt = 0;
    var idRx = kind === 'series' ? RX.ser : RX.sid, icRx = kind === 'series' ? RX.cover : RX.icon;
    function step() {
      var t0 = now();
      while ((m = re.exec(text))) {
        var s = m[0], nm = RX.name.exec(s), id = idRx.exec(s);
        if (nm && id) {
          var c = RX.cat.exec(s), name = jstr(nm[1]);
          if ((!c || allow[c[1]]) && !RX.adult.test(s) && !adultItem(name)) {
            var ic = icRx.exec(s), ex = kind === 'movie' ? RX.ext.exec(s) : null;
            o.n.push(name); o.p.push(plain(name)); o.id.push(id[1]); o.ic.push(ic ? icPack(jstr(ic[1]).replace(/\\\//g, '/')) : ''); o.ex.push(ex ? ex[1].toLowerCase() : '');
          }
        }
        if (++cnt % 400 === 0 && now() - t0 > 35) { setTimeout(step, 0); return; }
      }
      text = null; cb(o);
    }
    step();
  }
  function searchIdx(q) {
    var toks = plain(trim(q)).split(/\s+/), out = [], kinds = ['movie', 'series', 'live'], ki, i, j;
    if (!IDX || !toks[0]) { return out; }
    for (ki = 0; ki < kinds.length; ki++) {
      var kd = kinds[ki], o = IDX[kd]; if (!o) { continue; }
      for (i = 0; i < o.p.length; i++) {
        var p = o.p[i], ok = true;
        for (j = 0; j < toks.length; j++) { if (p.indexOf(toks[j]) < 0) { ok = false; break; } }
        if (!ok) { continue; }
        var sc = p.indexOf(toks[0]) === 0 ? 0 : (p.indexOf(' ' + toks[0]) >= 0 ? 1 : 2);
        out.push({ sc: sc * 10 + ki, k: kd, i: i });
        if (out.length > 3000) { break; }
      }
    }
    out.sort(function (a, b) { return a.sc - b.sc; });
    var res = [];
    for (i = 0; i < out.length && res.length < 140; i++) {
      var x = out[i], src = IDX[x.k], it;
      if (acct.m3u) { it = { t: 'url', url: src.id[x.i], name: src.n[x.i], icon: src.ic[x.i], live: x.k === 'live', ext: src.ex[x.i] }; }
      else if (x.k === 'movie') { it = { t: 'movie', id: src.id[x.i], name: src.n[x.i], icon: icUnpack(src.ic[x.i]), ext: src.ex[x.i] || 'mp4' }; }
      else if (x.k === 'series') { it = { t: 'series', id: src.id[x.i], name: src.n[x.i], icon: icUnpack(src.ic[x.i]) }; }
      else { it = { t: 'live', id: src.id[x.i], name: src.n[x.i], icon: icUnpack(src.ic[x.i]) }; }
      res.push(it);
    }
    return res;
  }

  /* ================= pantallas ================= */
  var SCREENS = ['sLogin', 'sProf', 'sMain', 'sDet', 'sPl'];
  function show(id) { for (var i = 0; i < SCREENS.length; i++) { $(SCREENS[i]).style.display = SCREENS[i] === id ? 'block' : 'none'; } }
  function isLiveIt(it) { return it && (it.t === 'live' || (it.t === 'url' && it.live)); }
  function kindLabel(it) { return it.t === 'series' ? 'SERIE' : (it.t === 'episode' ? 'EPISODIO' : (isLiveIt(it) ? 'EN VIVO' : 'PELÍCULA')); }
  function ratingTx(r) { var n = parseFloat(r); return n > 0 ? '★ ' + (Math.round(n * 10) / 10) : ''; }
  function metaHtml(o) {
    var p = [];
    if (o.year) { p.push(esc(o.year)); }
    if (o.dur) { p.push(esc(fmtDur(o.dur))); }
    if (o.genre) { p.push(esc(String(o.genre).split(/[,\/]/).slice(0, 2).join(' · '))); }
    var rt = ratingTx(o.rating);
    return (rt ? '<b>' + esc(rt) + '</b>' : '') + p.join('   ·   ') + (o.q ? '<i>' + esc(o.q) + '</i>' : '');
  }
  function qOf(info) { if (!info) { return ''; } return info.w >= 3000 ? '4K' : (info.w >= 1800 ? 'HD' : (info.w >= 1200 ? 'HD' : '')); }

  /* tarjeta (poster) */
  function cardHtml(it, opt) {
    var name = it.t === 'episode' ? (it.ser ? it.ser.name : it.name) : it.name, ic = img(it.t === 'episode' && it.ser ? it.ser.icon : it.icon, 'card');
    if (isLiveIt(it)) {
      return '<div class="card lv">' + (ic ? '<div class="im" style="background-image:' + esc(cssUrl(ic)) + '"></div>' : '') + '<div class="lvn ell">' + esc(name) + '</div></div>';
    }
    var pr = opt && opt.prog ? '<div class="pr"><div style="width:' + Math.round(opt.prog * 100) + '%"></div></div>' : '';
    var bd = opt && opt.badge ? '<div class="bdg">' + esc(opt.badge) + '</div>' : '';
    return '<div class="card"><div class="ph"><div>' + esc(titleOf(name)) + '</div></div>' + (ic ? '<div class="im" style="background-image:' + esc(cssUrl(ic)) + '"></div>' : '') + pr + bd + '</div>';
  }

  /* ---------- cuadricula con solo las filas visibles en pantalla ---------- */
  function Grid(inner, cols, cw, ch, cellFn, visRows) {
    this.inn = inner; this.cols = cols; this.cw = cw; this.ch = ch; this.cellFn = cellFn; this.vis = visRows || 3;
    this.items = []; this.f = 0; this.els = {}; this.active = false;
  }
  Grid.prototype.set = function (items, f) { this.sr = null; this.items = items || []; this.f = clamp(f || 0, 0, Math.max(0, this.items.length - 1)); this.inn.innerHTML = ''; this.els = {}; this.paint(); };
  Grid.prototype.paint = function () {
    var n = this.items.length, cols = this.cols, fr = Math.floor(this.f / cols), rows = Math.ceil(n / cols);
    var sr = Math.max(0, Math.min(fr, rows - (this.vis - 1)));
    if (ptrKeep() && this.sr != null) { sr = this.sr; }
    this.sr = sr;
    var a = Math.max(0, (sr - 1) * cols), b = Math.min(n - 1, (sr + this.vis + 1) * cols - 1), k, self = this;
    for (k in this.els) { if (this.els.hasOwnProperty(k) && (k < a || k > b)) { this.inn.removeChild(this.els[k]); delete this.els[k]; } }
    for (k = a; k <= b; k++) {
      var e = this.els[k];
      if (!e) {
        e = this.cellFn(this.items[k], k);
        e.style.left = ((k % cols) * this.cw) + 'px'; e.style.top = (Math.floor(k / cols) * this.ch) + 'px';
        (function (i) { e._h = function () { if (self.onHover) { self.onHover(i); } }; e._a = function () { if (self.onHover) { self.onHover(i); } if (self.onOk) { self.onOk(i); } }; }(k));
        this.inn.appendChild(e); this.els[k] = e;
      }
      togC(e, 'f', this.active && k === this.f);
    }
    setTf(this.inn, 'translate3d(0,' + (-sr * this.ch) + 'px,0)');
  };
  Grid.prototype.key = function (k) {
    var n = this.items.length, c = this.cols, f = this.f;
    if (!n) { return false; }
    if (k === K.L) { if (f % c === 0) { return false; } f--; }
    else if (k === K.R) { if (f % c === c - 1 || f >= n - 1) { return f >= n - 1 ? true : false; } f++; }
    else if (k === K.U) { if (f < c) { return false; } f -= c; }
    else if (k === K.D) { if (f + c >= n) { if (Math.floor(f / c) < Math.floor((n - 1) / c)) { f = n - 1; } else { return true; } } else { f += c; } }
    else { return false; }
    this.f = f; this.paint(); if (this.onMove) { this.onMove(f); } return true;
  };
  function gcell(it) {
    var e = mk('div', 'gcell');
    e.innerHTML = cardHtml(it, { prog: (it.t === 'movie' ? progOf(it) : 0) }) + '<div class="gt">' + esc(titleOf(it.name)) + '</div>';
    return e;
  }

  /* ================= inicio de sesion ================= */
  var loginBack = null;
  function normHost(h) {
    h = trim(h);
    var mh = /^(https?:\/\/[^\/?#\s]+)/i.exec(h);
    if (mh) { return mh[1]; }
    if (h) { return 'http://' + h.replace(/[\/?#].*$/, ''); }
    return '';
  }
  function openSplash(msg) {
    show('sLogin');
    $('sLogin').innerHTML = '<div class="lgBox" style="top:400px;left:510px;text-align:center"><div class="lgLogo" style="text-align:center"><img src="logo.png" alt="YarcoTV"></div><div class="lgS" id="splMsg">' + esc(msg) + '</div></div>';
    SCR = { key: function (k) { if (k === K.BACK) { exitAsk(); } return true; } };
  }
  function openLogin(msg, back) {
    loginBack = back || null;
    show('sLogin');
    var s = $('sLogin');
    s.innerHTML = '<div class="lgBox"><div class="lgLogo"><img src="logo.png" alt="YarcoTV"></div>' +
      '<div class="lgT">Inicia sesión</div><div class="lgS">Escribe los datos de tu proveedor, o pega el enlace completo en Servidor.</div>' +
      '<div class="lbl">Servidor</div><input id="iH" class="inp" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="http://servidor.com:8080">' +
      '<div class="lbl">Usuario</div><input id="iU" class="inp" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">' +
      '<div class="lbl">Contraseña</div><input id="iP" class="inp" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">' +
      '<div class="lgBtns" id="lgB">' + btnHtml('', 'Entrar', 'pri') + btnHtml('', 'Usar el celular') + '</div>' +
      '<div class="lgMsg" id="lgMsg">' + esc(msg || '') + '</div></div>' +
      '<div class="lgSide"><div class="lgST">Cuentas guardadas</div><div id="lgSaved"></div></div>';
    var iH = $('iH'), iU = $('iU'), iP = $('iP'), bs = $('lgB').querySelectorAll('.btn'), rows = [[iH], [iU], [iP], [bs[0], bs[1]]];
    var fl = new FL(rows, 0, 0), side = [], zone = 'f', sf = 0;
    function inpAct(el) { el._a = function () { try { el.focus(); } catch (e) {} }; el._enter = function () { fl.key(K.D); }; }
    inpAct(iH); inpAct(iU); inpAct(iP);
    bs[0]._a = function () { doLogin({ host: iH.value, user: iU.value, pass: iP.value }); };
    bs[1]._a = function () { openPhone(); };
    var sv = $('lgSaved'), i, list = [];
    for (i = 0; i < accts.length && list.length < 6; i++) { list.push({ a: accts[i], l: accts[i].user, s: accts[i].host.replace(/^https?:\/\//, '') }); }
    for (i = 0; i < m3uLists.length && list.length < 7; i++) { list.push({ a: { m3u: m3uLists[i].url, name: m3uLists[i].name }, l: m3uLists[i].name || 'Lista M3U', s: 'Lista M3U' }); }
    if (!list.length) { sv.innerHTML = '<div class="lgS">Aún no hay cuentas guardadas.</div>'; }
    for (i = 0; i < list.length; i++) {
      var e = mk('div', 'acc', esc(list[i].l) + '<span>' + esc(list[i].s) + '</span>');
      (function (x, j) { e._a = function () { doLogin(x.a); }; e._h = function () { zone = 's'; sf = j; paint(); }; }(list[i], i));
      sv.appendChild(e); side.push(e);
    }
    function paint() {
      if (zone === 'f') { fl.paint(); } else { var r, c; for (r = 0; r < rows.length; r++) { for (c = 0; c < rows[r].length; c++) { remC(rows[r][c], 'f'); } } }
      for (var j = 0; j < side.length; j++) { togC(side[j], 'f', zone === 's' && j === sf); }
    }
    var oldH = fl.paint; fl.paint = function () { zone = 'f'; oldH.call(fl); for (var j = 0; j < side.length; j++) { remC(side[j], 'f'); } };
    for (var r = 0; r < rows.length; r++) { for (var c = 0; c < rows[r].length; c++) { (function (el, ri, ci) { el._h = function () { fl.r = ri; fl.c = ci; fl.paint(); }; }(rows[r][c], r, c)); } }
    if (accts.length) { iH.value = accts[0].host; iU.value = accts[0].user; iP.value = accts[0].pass; }
    fl.r = list.length && !msg ? 3 : 0; paint();
    if (list.length && msg) { zone = 's'; sf = 0; paint(); }
    SCR = {
      key: function (k) {
        if (k === K.BACK) { if (loginBack) { loginBack(); } else { exitAsk(); } return true; }
        if (zone === 's') {
          if (k === K.U && sf > 0) { sf--; } else if (k === K.D && sf < side.length - 1) { sf++; } else if (k === K.L) { zone = 'f'; }
          else if (k === K.OK) { side[sf]._a(); return true; }
          paint(); return true;
        }
        if (k === K.R && side.length && !fl.key(k)) { zone = 's'; sf = Math.min(sf, side.length - 1); paint(); return true; }
        return fl.key(k) || true;
      }
    };
  }
  function loginMsg(t) { var m = $('lgMsg'); if (m) { m.textContent = t; } else { openLogin(t); } }
  function doLogin(a) {
    if (a.m3u) {
      var mu = /[?&]username=([^&\s]+)/.exec(a.m3u), mp = /[?&]password=([^&\s]+)/.exec(a.m3u);
      if (mu && mp) { a = { host: normHost(a.m3u), user: decodeURIComponent(mu[1]), pass: decodeURIComponent(mp[1]) }; }
      else { loginMsg('Abriendo la lista…'); connectM3u(a, afterLogin, function (e) { loginMsg('No se pudo abrir la lista: ' + e); }); return; }
    }
    var raw = String(a.host || ''), mu2 = /[?&]username=([^&\s]+)/.exec(raw), mp2 = /[?&]password=([^&\s]+)/.exec(raw);
    if (mu2 && !trim(a.user)) { a.user = decodeURIComponent(mu2[1]); }
    if (mp2 && !trim(a.pass)) { a.pass = decodeURIComponent(mp2[1]); }
    a = { host: normHost(a.host), user: trim(a.user), pass: trim(a.pass) };
    if (!a.host || !a.user || !a.pass) { loginMsg('Completa servidor, usuario y contraseña.'); return; }
    loginMsg('Conectando…');
    connect(a, afterLogin, function (e) { loginMsg(e); });
  }
  function resetData() { CACHE = {}; CACHEL = []; PEND = {}; INFO = {}; INFOL = []; IDX = null; IDXB = null; EPG = {}; XS = {}; HOME = { r: 0, c: {} }; VIEWID = 'home'; }
  function connect(a, ok, fail) {
    acct = { host: a.host, user: a.user, pass: a.pass }; M3U = null;
    getJSON(apiUrl(''), 25000, function (d) {
      var ui = d && d.user_info;
      if (!ui) { acct = null; fail('Ese servidor no respondió como Xtream. Revisa el servidor y el puerto.'); return; }
      if (String(ui.auth) !== '1') { acct = null; fail('Usuario o contraseña incorrectos.'); return; }
      if (ui.status && ui.status !== 'Active') { acct = null; fail('La cuenta no está activa (' + ui.status + ').'); return; }
      userInfo = ui;
      var out = [{ host: acct.host, user: acct.user, pass: acct.pass }], i;
      for (i = 0; i < accts.length; i++) { if (!(accts[i].host === acct.host && accts[i].user === acct.user)) { out.push(accts[i]); } }
      accts = out.slice(0, 20); LS.set('tl_accts', accts);
      resetData(); log('cuenta conectada, formatos: ' + (ui.allowed_output_formats || []).join(','));
      ok();
    }, function (e) { acct = null; fail('No se pudo conectar (' + e + '). Revisa el internet de la TV y el servidor.'); });
  }
  function connectM3u(a, ok, fail) {
    xhr(a.m3u, 180000, function (t) {
      var d = m3uParse(t); t = null;
      if (!d.live.cats.length && !d.movie.cats.length) { fail('la lista está vacía o no es M3U'); return; }
      acct = { m3u: a.m3u, name: a.name || 'Lista M3U', host: 'm3u' }; M3U = d; userInfo = null;
      var o = [{ name: acct.name, url: a.m3u }], i; for (i = 0; i < m3uLists.length; i++) { if (m3uLists[i].url !== a.m3u) { o.push(m3uLists[i]); } }
      m3uLists = o.slice(0, 10); LS.set('rt_m3u', m3uLists);
      resetData(); ok();
    }, fail);
  }
  function afterLogin() { loadProfiles(); openProfiles(false); }

  /* ---------- cuenta desde el celular (codigo QR, servicio de la TV) ---------- */
  function drawQR(cv, text) {
    var q = new RTQR(-1, 1); q.addData(text); q.make();
    var n = q.getModuleCount(), quiet = 3, tot = n + quiet * 2, px = Math.floor(cv.width / tot), off = Math.floor((cv.width - px * tot) / 2), g = cv.getContext('2d'), r, c;
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000';
    for (r = 0; r < n; r++) { for (c = 0; c < n; c++) { if (q.isDark(r, c)) { g.fillRect(off + (c + quiet) * px, off + (r + quiet) * px, px, px); } } }
  }
  function openPhone() {
    var pop = $('pop'), box = mk('div', 'pbox');
    box.style.top = '90px'; box.style.paddingBottom = '40px';
    box.innerHTML = '<div class="pT">Usar el celular</div><div class="pD">Conecta el celular al mismo WiFi que la TV, escanea el código y escribe tus datos. Pulsa ATRÁS para cerrar.</div>' +
      '<div class="pQr"><canvas width="380" height="380"></canvas></div><div class="pU"></div><div class="pD" style="text-align:center" id="qrSt">Preparando…</div>';
    pop.innerHTML = ''; pop.appendChild(box); pop.style.display = 'block';
    var br = null, st = box.querySelector('#qrSt'), h = {
      key: function (k) { if (k === K.BACK) { h.close(); } return true; },
      close: function () { if (br) { try { br.cancel(); } catch (e) {} br = null; } var i = OVER.indexOf(h); if (i >= 0) { OVER.splice(i, 1); } pop.style.display = 'none'; pop.innerHTML = ''; }
    };
    OVER.push(h);
    if (typeof PalmServiceBridge === 'undefined') { st.textContent = 'Esta función solo está disponible en la TV.'; return; }
    br = luna('luna://com.yarcotv.app.service/start', { subscribe: true }, function (r) {
      if (!r || r.returnValue === false) { st.textContent = 'No se pudo iniciar: ' + ((r && r.errorText) || 'servicio no disponible'); return; }
      if (r.url) { try { drawQR(box.querySelector('canvas'), r.url); } catch (e) {} box.querySelector('.pU').textContent = r.url; st.textContent = 'Esperando los datos del celular…'; }
      else if (r.ip === '') { st.textContent = 'La TV no tiene conexión de red.'; }
      if (r.data) {
        h.close();
        if (r.data.kind === 'm3u') { doLogin({ m3u: r.data.url, name: r.data.name }); }
        else { if (!$('lgMsg')) { openLogin('', loginBack); } doLogin({ host: r.data.host, user: r.data.user, pass: r.data.pass }); }
      }
    });
  }

  /* ================= perfiles ================= */
  function openProfiles(force) {
    loadProfiles();
    if (profiles.length === 1 && !force) { useProfile(profiles[0]); enterMain('home'); return; }
    show('sProf');
    var s = $('sProf'), i, els = [];
    s.innerHTML = '<div class="pfT">¿Quién está viendo?</div><div class="pfRow"></div><div class="pfHint">Los perfiles se administran en Ajustes</div>';
    var row = s.querySelector('.pfRow'), last = LS.get('yv_lastprof', ''), f = 0;
    for (i = 0; i < profiles.length; i++) {
      var p = profiles[i], e = mk('div', 'pf', '<div class="pfA" style="background:' + esc(p.color || COLORS[0]) + '">' + esc(String(p.name || '?').charAt(0).toUpperCase()) + '</div><div class="pfN">' + esc(p.name) + (p.kids ? ' (niños)' : '') + '</div>');
      row.appendChild(e); els.push(e); if (p.id === last) { f = i; }
    }
    var add = mk('div', 'pf pfAdd', '<div class="pfA">+</div><div class="pfN">Agregar</div>'); row.appendChild(add); els.push(add);
    function paint() { for (var j = 0; j < els.length; j++) { togC(els[j], 'f', j === f); } }
    function act() {
      if (f === profiles.length) { addProfile(); openProfiles(true); return; }
      useProfile(profiles[f]); enterMain('home');
    }
    for (i = 0; i < els.length; i++) { (function (j) { els[j]._h = function () { f = j; paint(); }; els[j]._a = function () { f = j; act(); }; }(i)); }
    paint();
    SCR = { key: function (k) {
      if (k === K.L && f > 0) { f--; } else if (k === K.R && f < els.length - 1) { f++; } else if (k === K.OK) { act(); return true; }
      else if (k === K.BACK) { if (prof) { enterMain(VIEWID); } else { exitAsk(); } return true; }
      paint(); return true;
    } };
  }
  function addProfile() {
    var n = profiles.length + 1, id = 'p' + now();
    profiles.push({ id: id, name: 'Perfil ' + n, color: COLORS[(n - 1) % COLORS.length], kids: false }); saveProfiles();
    return profiles[profiles.length - 1];
  }
  function askText(title, val, cb) {
    var pop = $('pop'), box = mk('div', 'pbox');
    box.innerHTML = '<div class="pT">' + esc(title) + '</div><div style="padding:10px 44px 10px 44px"><input class="inp" type="text" style="width:712px" autocomplete="off" spellcheck="false"></div>' +
      '<div class="pD" style="margin-top:14px">OK para escribir · OK otra vez para guardar · ATRÁS para cancelar</div>';
    pop.innerHTML = ''; pop.appendChild(box); pop.style.display = 'block';
    var inp = box.querySelector('input'); inp.value = val || ''; addC(inp, 'f');
    var h = {
      key: function (k) { if (k === K.BACK) { h.close(); } else if (k === K.OK) { if (inp._typed) { h.close(); cb(trim(inp.value)); } else { inp._typed = true; try { inp.focus(); } catch (e) {} } } return true; },
      close: function () { try { inp.blur(); } catch (e) {} var i = OVER.indexOf(h); if (i >= 0) { OVER.splice(i, 1); } pop.style.display = 'none'; pop.innerHTML = ''; }
    };
    inp._enter = function () { h.close(); cb(trim(inp.value)); };
    inp._a = function () { h.key(K.OK); };
    OVER.push(h);
  }
  function profilesMenu() {
    var items = [], i;
    for (i = 0; i < profiles.length; i++) { (function (p) { items.push({ l: p.name + (p.kids ? ' (niños)' : ''), v: p === prof ? 'En uso' : '', sel: p === prof, a: function () { profileEdit(p); } }); }(profiles[i])); }
    items.push({ l: '+ Agregar perfil', a: function () { var p = addProfile(); profileEdit(p); } });
    items.push({ l: 'Cambiar de perfil', a: function () { openProfiles(true); } });
    menu('Perfiles', 'Cada perfil tiene su propia lista y su historial.', items);
  }
  function profileEdit(p) {
    menu(p.name, null, [
      { l: 'Usar este perfil', a: function () { useProfile(p); resetData(); enterMain('home'); } },
      { l: 'Cambiar el nombre', a: function () { askText('Nombre del perfil', p.name, function (v) { if (v) { p.name = v.slice(0, 20); saveProfiles(); } profilesMenu(); }); } },
      { l: 'Perfil infantil', v: p.kids ? 'Sí' : 'No', a: function () { p.kids = !p.kids; saveProfiles(); if (p === prof) { resetData(); enterMain('settings'); } profileEdit(p); } },
      { l: 'Cambiar el color', a: function () { var i = COLORS.indexOf(p.color); p.color = COLORS[(i + 1) % COLORS.length]; saveProfiles(); toast('Color cambiado'); profileEdit(p); } },
      { l: 'Eliminar este perfil', a: function () {
        if (profiles.length < 2) { toast('Debe quedar al menos un perfil'); return; }
        confirmBox('¿Eliminar ' + p.name + '?', 'Se borran su lista y su historial.', 'Eliminar', 'Cancelar', function () {
          var i = profiles.indexOf(p); profiles.splice(i, 1); saveProfiles(); var dk = lsKeys('rt_fav_' + p.id + '_').concat(lsKeys('rt_hist_' + p.id + '_')), di; for (di = 0; di < dk.length; di++) { LS.del(dk[di]); } LS.del('rt_fav_' + p.id); LS.del('rt_hist_' + p.id);
          if (p === prof) { openProfiles(true); } else { profilesMenu(); }
        });
      } }
    ], { onBack: profilesMenu });
  }

  /* ================= pantalla principal: menu lateral y vistas ================= */
  var NAV = [['search', 'Buscar', IC.search], ['home', 'Inicio', IC.home], ['live', 'TV en vivo', IC.tv], ['movie', 'Películas', IC.movie],
    ['series', 'Series', IC.series], ['mylist', 'Mi lista', IC.list], ['settings', 'Ajustes', IC.gear]];
  var VIEW = null, VIEWID = 'home', navOpen = false, navF = 1, VIEWS = {}, XS = {}, HOME = { r: 0, c: {} };
  var MAIN = { key: function (k) { if (navOpen) { return navKey(k); } if (VIEW && VIEW.key && VIEW.key(k)) { return true; } if (k === K.BACK || k === K.L) { navShow(true); } return true; } };
  function enterMain(view) {
    show('sMain'); SCR = MAIN;
    if (!$('nav').firstChild) { buildNav(); }
    navShow(false);
    openView(view || VIEWID || 'home');
  }
  function buildNav() {
    var n = $('nav'), i, h = '<div class="navLogo"><img src="logo.png" alt=""></div><div class="navIn">';
    for (i = 0; i < NAV.length; i++) { h += '<div class="ni"><div class="nic">' + NAV[i][2] + '</div><div class="nl">' + esc(NAV[i][1]) + '</div></div>'; }
    n.innerHTML = h + '</div>';
    var els = n.querySelectorAll('.ni');
    for (i = 0; i < els.length; i++) { (function (j) { els[j]._h = function () { if (!navOpen) { navShow(true); } navF = j; paintNav(); }; els[j]._a = function () { navF = j; navKey(K.OK); }; }(i)); }
  }
  function paintNav() {
    var els = $('nav').querySelectorAll('.ni'), i;
    for (i = 0; i < els.length; i++) { togC(els[i], 'sel', NAV[i][0] === VIEWID); togC(els[i], 'f', navOpen && i === navF); }
  }
  function navShow(on) {
    navOpen = on; togC($('sMain'), 'navOn', on);
    if (on) { for (var i = 0; i < NAV.length; i++) { if (NAV[i][0] === VIEWID) { navF = i; } } }
    if (VIEW && VIEW.blur) { VIEW.blur(on); }
    paintNav();
  }
  function navKey(k) {
    if (k === K.U && navF > 0) { navF--; paintNav(); }
    else if (k === K.D && navF < NAV.length - 1) { navF++; paintNav(); }
    else if (k === K.OK || k === K.R) { var id = NAV[navF][0]; navShow(false); if (id !== VIEWID) { openView(id); } }
    else if (k === K.BACK) { if (VIEWID !== 'home') { navShow(false); openView('home'); } else { exitAsk(); } }
    return true;
  }
  function openView(id) {
    if (VIEW && VIEW.leave) { VIEW.leave(); }
    VIEWID = id; var vw = $('vw'); vw.innerHTML = ''; VIEW = null;
    VIEW = VIEWS[id](vw) || {};
    paintNav();
  }
  function exitAsk() {
    confirmBox('¿Salir de YarcoTV?', null, 'Salir', 'Cancelar', function () {
      try { if (window.PalmSystem && window.PalmSystem.platformBack) { window.PalmSystem.platformBack(); return; } } catch (e) {}
      try { window.close(); } catch (e2) {}
    });
  }

  /* ---------- solo se muestra lo que existe en la lista activa ----------
     Continuar viendo y Mi lista se comprueban contra el proveedor de la lista activa (una consulta corta por titulo).
     Lo que no esta en esta lista no se muestra. */
  var VER = { src: '', ok: {}, busy: false };
  var VER_DAY = 86400000;
  function verLoad() { if (VER.src !== SRC) { var o = LS.get('yv_ver_' + SRC, null); VER = { src: SRC, ok: (o && o.ok) || {}, busy: false }; } }
  function verSave() { LS.set('yv_ver_' + SRC, { ok: VER.ok }); }
  function verKind(it) { return it && (it.t === 'movie' || it.t === 'series' || (it.t === 'url' && !it.live)); }
  /* 1 = esta en la lista, -1 = no esta, 0 = sin comprobar */
  function verState(it) { if (!verKind(it)) { return 1; } verLoad(); var v = VER.ok[itKey(it)]; return v ? v[0] : 0; }
  function verShown(it) { return verState(it) === 1; }
  function verMark(it, st) { if (!verKind(it)) { return; } verLoad(); VER.ok[itKey(it)] = [st, now()]; verSave(); }
  function favShown() { var o = [], i; for (i = 0; i < favs.length; i++) { if (verShown(favs[i])) { o.push(favs[i]); } } return o; }
  function m3uHas(url) {
    if (!M3U) { return 0; }
    var kinds = ['movie', 'series'], k, c, j, b;
    for (k = 0; k < kinds.length; k++) { b = M3U[kinds[k]]; if (!b) { continue; } for (c = 0; c < b.cats.length; c++) { var g = b.map[b.cats[c].id] || []; for (j = 0; j < g.length; j++) { if (g[j].url === url) { return 1; } } } }
    return -1;
  }
  /* respuesta del proveedor: el titulo existe si trae datos; si llega vacia ({} o info:[]), no esta en esta lista */
  function verAnswer(it, d) {
    if (!d || typeof d !== 'object') { return 0; }
    var inf = d.info, hasInfo = inf && typeof inf === 'object' && inf.length === undefined && (inf.name || inf.plot || inf.cover || inf.movie_image || inf.duration || inf.genre || inf.releasedate || inf.releaseDate);
    if (it.t === 'movie') { return (d.movie_data && d.movie_data.stream_id) || hasInfo ? 1 : -1; }
    var eps = d.episodes, hasEps = false, k;
    if (eps) { if (eps.length !== undefined) { hasEps = eps.length > 0; } else { for (k in eps) { if (eps.hasOwnProperty(k)) { hasEps = true; break; } } } }
    return hasEps || hasInfo ? 1 : -1;
  }
  function verRun() {
    verLoad();
    if (VER.busy || !acct) { return; }
    var list = hist.concat(favs), todo = [], seen = {}, i, t = now();
    for (i = 0; i < list.length; i++) {
      var it = list[i]; if (!verKind(it)) { continue; }
      var k = itKey(it); if (seen[k]) { continue; } seen[k] = 1;
      var v = VER.ok[k]; if (!v || t - v[1] > VER_DAY) { todo.push(it); }
    }
    if (!todo.length) { return; }
    VER.busy = true; var src = SRC, changed = false, n = 0;
    function fin() {
      if (SRC !== src) { return; }
      VER.busy = false; verSave();
      if (changed) { log('Continuar viendo y Mi lista: revisados ' + n + ' títulos de esta lista'); verRefresh(); }
    }
    function one() {
      if (SRC !== src || !acct) { VER.busy = false; return; }
      if (n >= todo.length || n >= 40) { fin(); return; }
      var it = todo[n++], k = itKey(it), before = VER.ok[k] ? VER.ok[k][0] : 0;
      function put(st) { if (st !== 0) { VER.ok[k] = [st, now()]; if (st !== before) { changed = true; } } else if (!before) { VER.ok[k] = [1, now() - VER_DAY + 600000]; changed = true; } setTimeout(one, 60); }
      if (it.t === 'url') { put(m3uHas(it.url)); return; }
      if (acct.m3u) { put(0); return; }
      getJSON(apiUrl(it.t === 'movie' ? 'get_vod_info' : 'get_series_info', (it.t === 'movie' ? '&vod_id=' : '&series_id=') + enc(it.id)), 15000,
        function (d) { put(verAnswer(it, d)); }, function () { put(0); });
    }
    one();
  }
  /* si cambio lo que se puede mostrar, se vuelve a dibujar Inicio o Mi lista (solo si se estan viendo) */
  function verRefresh() {
    if (SCR !== MAIN || navOpen) { return; }
    if (VIEWID === 'home' || VIEWID === 'mylist') { openView(VIEWID); }
  }

  /* ---------- Inicio: portada grande y filas (como Netflix) ---------- */
  var ROWH = 400, CW = 224;
  function contList() {
    var o = [], i;
    for (i = 0; i < hist.length && o.length < 20; i++) {
      var h = hist[i];
      if (!verShown(h)) { continue; }
      if (h.t === 'movie' && getPos(h) > 0) { o.push(h); } else if (h.t === 'series') { o.push(h); } else if (h.t === 'url' && !h.live && getPos(h) > 0) { o.push(h); }
    }
    return o;
  }
  VIEWS.home = function (vw) {
    vw.innerHTML = '<div class="hero"><div class="hbg"></div><div class="hbg"></div><div class="hshL"></div><div class="hshB"></div>' +
      '<div class="hinfo"><div class="hkind"></div><div class="htitle cl2"></div><div class="hmeta"></div><div class="hplot cl3"></div></div></div>' +
      '<div class="rows"><div class="rowsIn tf"></div></div>';
    var rowsIn = vw.querySelector('.rowsIn'), bgs = vw.querySelectorAll('.hbg'), bgi = 0, rows = [], dead = false, hT = 0, hT2 = 0, heroIt = null, blurred = false;
    var cw = contList();
    if (cw.length) { rows.push({ key: 'cont', t: 'Continuar viendo', items: cw, cont: true }); }
    var fsh = favShown(); if (fsh.length) { rows.push({ key: 'fav', t: 'Mi lista', items: fsh.slice(0, 40) }); }
    setTimeout(verRun, 1500);
    function catRow(kind, c) { return { key: kind + ':' + c.id, t: c.name, sub: kind === 'series' ? 'Series' : '', load: function (cb) { getItems(kind, c.id, function (l) { cb(l.slice(0, 40)); }, function () { cb([]); }); } }; }
    var pend = 2, mc = [], sc = [];
    function built() {
      if (dead) { return; }
      var i = 0, j = 0, n = 0;
      while ((i < mc.length || j < sc.length) && n < 16) {
        if (i < mc.length && i < 10) { rows.push(catRow('movie', mc[i])); n++; } i++;
        if (j < sc.length && (i % 2 === 0) && j < 6) { rows.push(catRow('series', sc[j])); n++; j++; }
        if (i >= 10 && j >= Math.min(6, sc.length)) { break; }
      }
      if (!rows.length) { rowsIn.innerHTML = '<div class="rowE" style="top:40px">No hay contenido en esta cuenta.</div>'; return; }
      HOME.r = clamp(HOME.r, 0, rows.length - 1);
      render(); focusHero();
    }
    getCats('movie', function (c) { mc = c; if (--pend === 0) { built(); } }, function () { if (--pend === 0) { built(); } });
    getCats('series', function (c) { sc = c; if (--pend === 0) { built(); } }, function () { if (--pend === 0) { built(); } });
    if (rows.length) { render(); focusHero(); }

    function rowEl(R, idx) {
      var e = mk('div', 'row'); e.style.top = (idx * ROWH) + 'px';
      e.innerHTML = '<div class="rowT">' + esc(R.t) + (R.sub ? '<span>' + esc(R.sub) + '</span>' : '') + '</div><div class="rowS"><div class="strip tf"></div></div>';
      R.el = e; R.strip = e.querySelector('.strip'); R.cards = {};
      var pl = mk('div', 'pdl l'), pr = mk('div', 'pdl r');
      pl._a = function () { pageRow(R, -1); }; pr._a = function () { pageRow(R, 1); };
      e.appendChild(pl); e.appendChild(pr);
      if (R.f == null) { R.f = HOME.c[R.key] || 0; }
      if (!R.items) {
        R.strip.innerHTML = '<div class="rowE">Cargando…</div>';
        if (!R.loading) { R.loading = true; R.load(function (l) { R.items = l; R.loading = false; if (dead) { return; } if (R.el) { R.strip.innerHTML = ''; R.cards = {}; paintRow(R, rows.indexOf(R) === HOME.r); } if (rows.indexOf(R) === HOME.r) { focusHero(); } }); }
      } else { paintRow(R, idx === HOME.r); }
      return e;
    }
    function paintRow(R, focused) {
      if (!R.items || !R.strip) { return; }
      var n = R.items.length, k;
      if (!n) { R.strip.innerHTML = '<div class="rowE">' + (R.loading ? 'Cargando…' : 'No hay títulos en esta categoría') + '</div>'; return; }
      R.f = clamp(R.f, 0, n - 1);
      var sc2 = Math.min(R.f, Math.max(0, n - 7));
      if (ptrKeep() && R.sc != null) { sc2 = R.sc; }
      R.sc = sc2; var a = Math.max(0, sc2 - 2), b = Math.min(n - 1, sc2 + 9);
      for (k in R.cards) { if (R.cards.hasOwnProperty(k) && (k < a || k > b)) { R.strip.removeChild(R.cards[k]); delete R.cards[k]; } }
      for (k = a; k <= b; k++) {
        var c = R.cards[k];
        if (!c) {
          var it = R.items[k], opt = {};
          if (R.cont) { opt.prog = it.t === 'series' ? 0 : progOf(it); if (it.t === 'series') { var le = LS.get(lastKey(it.id), null); if (le) { opt.badge = 'T' + le.s + ':E' + le.e; } } }
          var w = mk('div', '', cardHtml(it, opt)); c = w.firstChild; c.style.left = (k * CW) + 'px';
          (function (R2, i2) { c._h = function () { var ri = rows.indexOf(R2); if (ri !== HOME.r) { HOME.r = ri; render(); } R2.f = i2; paintRow(R2, true); focusHero(); }; c._a = function () { this._h(); openIt(R2, i2); }; }(R, k));
          R.strip.appendChild(c); R.cards[k] = c;
        }
        togC(c, 'f', focused && !blurred && k === R.f);
      }
      setTf(R.strip, 'translate3d(' + (-sc2 * CW) + 'px,0,0)');
      HOME.c[R.key] = R.f;
    }
    function render() {
      if (!ptrKeep() || HOME.top == null || HOME.r < HOME.top || HOME.r > HOME.top + 1) { HOME.top = HOME.r; }
      var a = Math.max(0, HOME.top - 1), b = Math.min(rows.length - 1, HOME.top + 2), i;
      for (i = 0; i < rows.length; i++) {
        var R = rows[i];
        if (i < a || i > b) { if (R.el) { rowsIn.removeChild(R.el); R.el = null; R.strip = null; R.cards = {}; } continue; }
        if (!R.el) { rowsIn.appendChild(rowEl(R, i)); } else { paintRow(R, i === HOME.r); }
      }
      setTf(rowsIn, 'translate3d(0,' + (-HOME.top * ROWH) + 'px,0)');
    }
    /* flechas de la fila (puntero): pasa una pagina de caratulas sin mover el resto */
    function pageRow(R, d) {
      if (!R.items || !R.items.length) { return; }
      var n = R.items.length, sc = R.sc || 0, nsc = clamp(sc + d * 6, 0, Math.max(0, n - 7)), ri = rows.indexOf(R), o = PTR.hov;
      if (nsc === sc) { return; }
      R.sc = nsc; R.f = d > 0 ? nsc : Math.min(n - 1, nsc + 6);
      PTR.hov = true;
      try { if (ri !== HOME.r) { HOME.r = ri; render(); } paintRow(R, true); focusHero(); } finally { PTR.hov = o; }
    }
    function curIt() { var R = rows[HOME.r]; return R && R.items && R.items.length ? R.items[clamp(R.f || 0, 0, R.items.length - 1)] : null; }
    function focusHero() {
      var it = curIt(); if (!it || it === heroIt) { return; }
      heroIt = it; clearTimeout(hT); clearTimeout(hT2);
      hT = setTimeout(function () { heroText(it, null); }, 90);
      hT2 = setTimeout(function () { heroDeep(it); }, 650);
    }
    function heroText(it, info) {
      if (dead || it !== heroIt) { return; }
      var q = vw.querySelector('.hinfo');
      q.querySelector('.hkind').textContent = kindLabel(it);
      q.querySelector('.htitle').textContent = titleOf(it.t === 'episode' && it.ser ? it.ser.name : it.name);
      var m = { year: (info && info.year) || it.year || yearOf(it.name), rating: (info && info.rating) || it.rating, dur: info && info.dur, genre: (info && info.genre) || it.genre, q: qOf(info) };
      q.querySelector('.hmeta').innerHTML = isLiveIt(it) ? 'Canal en vivo' : metaHtml(m);
      var pl = (info && info.plot) || it.plot || '';
      if (!pl && it.t === 'series' && !info) { pl = ''; }
      q.querySelector('.hplot').textContent = pl;
      if (it.t === 'series' && it.backdrop) { heroBg(img(it.backdrop, 'bg'), false); }
      else if (isLiveIt(it)) { heroBg('', false); }
      else if (info) { heroBg(info.backdrop ? img(info.backdrop, 'bg') : img(it.icon, 'card'), !info.backdrop); }
    }
    function heroDeep(it) {
      if (dead || it !== heroIt) { return; }
      if (it.t === 'movie' && !acct.m3u) { vodInfo(it.id, function (o) { heroText(it, o); }, function () { heroText(it, { backdrop: '' }); }); }
      else if (it.t === 'series' && !it.plot && !acct.m3u) { seriesInfo(it, function (o) { heroText(it, o); }, function () {}); }
      else if (it.t === 'series' && !it.backdrop) { heroBg(img(it.icon, 'card'), true); }
      else if (it.t === 'url' && !it.live) { heroBg(img(it.icon, 'card'), true); }
    }
    function heroBg(u, poster) {
      var cur = bgs[bgi];
      if (cur._u === u) { return; }
      bgi = 1 - bgi; var nx = bgs[bgi];
      nx._u = u; togC(nx, 'pst', !!poster);
      if (u) { nx.style.backgroundImage = cssUrl(u); addC(nx, 'on'); } else { remC(nx, 'on'); }
      remC(cur, 'on'); cur._u = '';
      setTimeout(function () { if (!cur.classList.contains('on')) { cur.style.backgroundImage = 'none'; } }, 600);
    }
    function openIt(R, i) {
      var it = R.items[i];
      if (R.cont) { if (it.t === 'series') { resumeSeries(it); } else { playVod(it, [it], 0, getPos(it)); } return; }
      openItem(it, R.items, i);
    }
    return {
      key: function (k) {
        var R = rows[HOME.r]; if (!R) { return false; }
        var n = R.items ? R.items.length : 0;
        if (k === K.U) { if (HOME.r > 0) { HOME.r--; render(); focusHero(); } return true; }
        if (k === K.D) { if (HOME.r < rows.length - 1) { HOME.r++; render(); focusHero(); } return true; }
        if (k === K.L) { if ((R.f || 0) > 0) { R.f--; paintRow(R, true); focusHero(); return true; } return false; }
        if (k === K.R) { if ((R.f || 0) < n - 1) { R.f++; paintRow(R, true); focusHero(); } return true; }
        if (k === K.OK && n) { openIt(R, R.f || 0); return true; }
        if ((k === K.PLAY || k === K.PP) && n) { var it = R.items[R.f || 0]; if (it.t === 'movie' || it.t === 'url') { playVod(it, [it], 0, getPos(it)); return true; } openIt(R, R.f || 0); return true; }
        return false;
      },
      blur: function (b) { blurred = b; var R = rows[HOME.r]; if (R) { paintRow(R, true); } },
      leave: function () { dead = true; clearTimeout(hT); clearTimeout(hT2); }
    };
  };
  function openItem(it, list, idx) {
    if (isLiveIt(it)) { playLive(it, list, idx); return; }
    if (it.t === 'movie' || it.t === 'series') { openDetail(it); return; }
    if (it.t === 'url') { playVod(it, [it], 0, getPos(it)); return; }
    if (it.t === 'episode') { playVod(it, list, idx, getPos(it)); }
  }

  /* ---------- Peliculas / Series / TV en vivo: categorias a la izquierda ---------- */
  var CATH = 74;
  function explorer(vw, kind) {
    var live = kind === 'live', label = live ? 'TV en vivo' : (kind === 'movie' ? 'Películas' : 'Series');
    var st = XS[kind] || (XS[kind] = { ci: 0, sel: -1, gi: 0, zone: 'cats' });
    vw.innerHTML = '<div class="xT">' + esc(label) + '<span></span></div><div class="cats"><div class="catsIn tf"></div></div>' +
      (live ? '<div class="chs"><div class="chsIn tf"></div></div>' : '<div class="grid"><div class="gridIn tf"></div></div>');
    var catsIn = vw.querySelector('.catsIn'), sub = vw.querySelector('.xT span'), cats = [], cels = [], dead = false, ldT = 0, items = [], blurred = false, epT = 0;
    var G = null, CH = null;
    if (live) { CH = new ChList(vw.querySelector('.chsIn')); } else {
      G = new Grid(vw.querySelector('.gridIn'), 6, 216, 356, gcell, 3);
      G.onOk = function (i) { st.gi = i; openItem(items[i], items, i); };
      G.onHover = function (i) { st.zone = 'grid'; st.gi = i; G.f = i; G.active = true; paintCats(); G.paint(); };
    }
    if (CH) {
      CH.onOk = function (i) { st.gi = i; playLive(items[i], items, i); };
      CH.onHover = function (i) { st.zone = 'grid'; st.gi = i; CH.f = i; CH.active = true; paintCats(); CH.paint(); epgSoon(); };
    }
    var GG = G || CH;
    getCats(kind, function (c) {
      if (dead) { return; }
      cats = c;
      if (!cats.length) { sub.textContent = ''; vw.querySelector(live ? '.chsIn' : '.gridIn').innerHTML = '<div class="gEmpty">No hay categorías disponibles.</div>'; return; }
      st.ci = clamp(st.ci, 0, cats.length - 1);
      for (var i = 0; i < cats.length; i++) {
        var e = mk('div', 'cat', esc(cats[i].name)); e.style.top = (i * CATH) + 'px';
        (function (j) { e._h = function () { st.zone = 'cats'; st.ci = j; paintCats(); GG.active = false; GG.paint(); loadSoon(); }; e._a = function () { this._h(); loadCat(j, true); }; }(i));
        catsIn.appendChild(e); cels.push(e);
      }
      paintCats();
      loadCat(st.sel >= 0 ? clamp(st.sel, 0, cats.length - 1) : st.ci, false, st.gi);
    }, function (e) { if (!dead) { vw.querySelector(live ? '.chsIn' : '.gridIn').innerHTML = '<div class="gEmpty">No se pudieron cargar las categorías (' + esc(e) + ').<br>Pulsa OK para reintentar.</div>'; } });
    function paintCats() {
      for (var i = 0; i < cels.length; i++) { togC(cels[i], 'sel', i === st.sel); togC(cels[i], 'f', !blurred && st.zone === 'cats' && i === st.ci); }
      var top = clamp(st.ci - 5, 0, Math.max(0, cats.length - 12));
      if (ptrKeep() && st.catTop != null) { top = st.catTop; }
      else if (PTR.whl && st.catTop != null) { top = clamp(st.catTop, Math.max(0, st.ci - 11), st.ci); }
      st.catTop = top;
      setTf(catsIn, 'translate3d(0,' + (-top * CATH) + 'px,0)');
    }
    function loadSoon() { clearTimeout(ldT); ldT = setTimeout(function () { if (st.ci !== st.sel) { loadCat(st.ci, false); } }, 450); }
    function loadCat(ci, focusGrid, gi) {
      if (!cats[ci]) { return; }
      st.sel = ci; paintCats();
      var c = cats[ci];
      sub.textContent = c.name;
      if (GG.inn) { GG.set([]); }
      vw.querySelector(live ? '.chsIn' : '.gridIn').innerHTML = '<div class="gEmpty">Cargando…</div>';
      getItems(kind, c.id, function (l) {
        if (dead || st.sel !== ci) { return; }
        items = l; GG.inn.innerHTML = '';
        sub.textContent = c.name + '   ·   ' + l.length + (live ? ' canales' : ' títulos');
        GG.active = st.zone === 'grid' && !blurred;
        GG.set(l, gi || 0); st.gi = GG.f;
        if (!l.length) { GG.inn.innerHTML = '<div class="gEmpty">No hay nada en esta categoría.</div>'; if (st.zone === 'grid') { st.zone = 'cats'; paintCats(); } return; }
        if (focusGrid) { st.zone = 'grid'; GG.active = true; paintCats(); GG.paint(); }
        if (live) { epgSoon(); }
      }, function (e) { if (!dead && st.sel === ci) { GG.inn.innerHTML = '<div class="gEmpty">No se pudo cargar (' + esc(e) + '). Pulsa OK para reintentar.</div>'; st.sel = -1; } });
    }
    function epgSoon() {
      clearTimeout(epT);
      if (!live || !items.length) { return; }
      var it = items[st.gi], i0 = st.gi;
      epT = setTimeout(function () { epgShort(it, function (l) { if (dead || !CH) { return; } it._epg = epgLine(l); CH.refresh(i0); }); }, 650);
    }
    return {
      key: function (k) {
        if (!cats.length) { if (k === K.OK) { openView(kind); return true; } return false; }
        if (st.zone === 'cats') {
          if (k === K.U && st.ci > 0) { st.ci--; paintCats(); loadSoon(); return true; }
          if (k === K.D && st.ci < cats.length - 1) { st.ci++; paintCats(); loadSoon(); return true; }
          if (k === K.U || k === K.D) { return true; }
          if (k === K.R || k === K.OK) {
            if (st.sel !== st.ci) { loadCat(st.ci, true); return true; }
            if (items.length) { st.zone = 'grid'; GG.active = true; paintCats(); GG.paint(); if (live) { epgSoon(); } }
            return true;
          }
          return false;
        }
        if (k === K.BACK || (k === K.L && GG.f % (GG.cols || 1) === 0)) { st.zone = 'cats'; st.ci = st.sel >= 0 ? st.sel : st.ci; GG.active = false; GG.paint(); paintCats(); return true; }
        if (GG.key(k)) { st.gi = GG.f; if (live) { epgSoon(); } return true; }
        if (k === K.OK && items.length) { st.gi = GG.f; GG.onOk(GG.f); return true; }
        if ((k === K.YEL || k === K.GREEN || k === K.BLUE || k === K.RED) && items.length) {
          var it = items[GG.f]; toggleFav(it); if (CH) { CH.refresh(GG.f); } return true;
        }
        if ((k === K.PLAY || k === K.PP) && items.length && !live && kind === 'movie') { var m = items[GG.f]; playVod(m, [m], 0, getPos(m)); return true; }
        return k === K.U || k === K.D || k === K.R;
      },
      blur: function (b) { blurred = b; paintCats(); GG.active = !b && st.zone === 'grid'; GG.paint(); },
      leave: function () { dead = true; clearTimeout(ldT); clearTimeout(epT); }
    };
  }
  /* lista de canales (filas) */
  function ChList(inner) { this.inn = inner; this.cols = 1; this.items = []; this.f = 0; this.els = {}; this.active = false; }
  ChList.prototype.set = function (items, f) { this.sr = null; this.items = items || []; this.f = clamp(f || 0, 0, Math.max(0, this.items.length - 1)); this.inn.innerHTML = ''; this.els = {}; this.paint(); };
  ChList.prototype.row = function (it, i) {
    var e = mk('div', 'ch' + (isFav(it) ? ' fav' : ''));
    var ic = img(it.icon, 'card');
    e.innerHTML = '<div class="cn">' + esc(it.num || (i + 1)) + '</div><div class="cl">' + (ic ? '<div style="background-image:' + esc(cssUrl(ic)) + '"></div>' : '') + '</div>' +
      '<div class="cnm">' + esc(it.name) + '</div><div class="cep">' + esc(it._epg || '') + '</div><div class="cst">' + IC.star + '</div>';
    return e;
  };
  ChList.prototype.paint = function () {
    var n = this.items.length, RH = 112, vis = 8, sr = clamp(this.f - 3, 0, Math.max(0, n - vis)), k, self = this;
    if (ptrKeep() && this.sr != null) { sr = this.sr; }
    this.sr = sr; var a = Math.max(0, sr - 2), b = Math.min(n - 1, sr + vis + 2);
    for (k in this.els) { if (this.els.hasOwnProperty(k) && (k < a || k > b)) { this.inn.removeChild(this.els[k]); delete this.els[k]; } }
    for (k = a; k <= b; k++) {
      var e = this.els[k];
      if (!e) {
        e = this.row(this.items[k], k); e.style.top = (k * RH) + 'px';
        (function (i) { e._h = function () { if (self.onHover) { self.onHover(i); } }; e._a = function () { if (self.onHover) { self.onHover(i); } if (self.onOk) { self.onOk(i); } }; }(k));
        this.inn.appendChild(e); this.els[k] = e;
      }
      togC(e, 'f', this.active && k === this.f);
    }
    setTf(this.inn, 'translate3d(0,' + (-sr * RH) + 'px,0)');
  };
  ChList.prototype.refresh = function (i) {
    var e = this.els[i]; if (!e) { return; }
    var it = this.items[i]; togC(e, 'fav', isFav(it));
    var ep = e.querySelector('.cep'); if (ep) { ep.textContent = it._epg || ''; }
  };
  ChList.prototype.key = function (k) {
    var n = this.items.length; if (!n) { return false; }
    if (k === K.U) { if (this.f === 0) { return true; } this.f--; }
    else if (k === K.D) { if (this.f >= n - 1) { return true; } this.f++; }
    else if (k === K.CHU) { this.f = Math.max(0, this.f - 8); }
    else if (k === K.CHD) { this.f = Math.min(n - 1, this.f + 8); }
    else { return false; }
    this.paint(); return true;
  };
  VIEWS.movie = function (vw) { return explorer(vw, 'movie'); };
  VIEWS.series = function (vw) { return explorer(vw, 'series'); };
  VIEWS.live = function (vw) { return explorer(vw, 'live'); };

  /* ---------- Mi lista ---------- */
  VIEWS.mylist = function (vw) {
    vw.innerHTML = '<div class="xT">Mi lista<span></span></div><div class="grid sGrid"><div class="gridIn tf"></div></div>';
    var G = new Grid(vw.querySelector('.gridIn'), 7, 248, 356, gcell, 3), blurred = false, favs = favShown();
    setTimeout(verRun, 800);
    vw.querySelector('.xT span').textContent = favs.length ? favs.length + ' títulos' : '';
    G.onOk = function (i) { openItem(favs[i], favs, i); };
    G.onHover = function (i) { G.f = i; G.active = true; G.paint(); };
    G.active = true; G.set(favs.slice(), XS.fav || 0);
    if (!favs.length) { G.inn.innerHTML = '<div class="gEmpty">Tu lista está vacía.<br>Agrega películas y series desde su ficha (botón Mi lista), o canales con el botón amarillo.</div>'; }
    return {
      key: function (k) {
        if (!favs.length) { return false; }
        if (G.key(k)) { XS.fav = G.f; return true; }
        if (k === K.OK) { XS.fav = G.f; G.onOk(G.f); return true; }
        if (k === K.YEL || k === K.RED) { toggleFav(favs[G.f]); openView('mylist'); return true; }
        return k === K.U || k === K.D || k === K.R;
      },
      blur: function (b) { blurred = b; G.active = !b; G.paint(); }
    };
  };

  /* ---------- Buscar ---------- */
  VIEWS.search = function (vw) {
    vw.innerHTML = '<div class="sBox"><input class="inp" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Títulos, series o canales"><div class="sHint">OK para escribir</div></div>' +
      '<div class="grid sGrid"><div class="gridIn tf"></div></div>';
    var inp = vw.querySelector('input'), hint = vw.querySelector('.sHint'), G = new Grid(vw.querySelector('.gridIn'), 7, 248, 356, gcell, 3);
    var zone = 'inp', res = [], qT = 0, dead = false, blurred = false, st = XS.search || (XS.search = { q: '', f: 0 });
    G.onOk = function (i) { st.f = i; openItem(res[i], res, i); };
    G.onHover = function (i) { zone = 'grid'; G.f = i; G.active = true; paint(); };
    function paint() { togC(inp, 'f', !blurred && zone === 'inp'); G.active = !blurred && zone === 'grid'; G.paint(); }
    function msg(t) { G.set([]); G.inn.innerHTML = '<div class="gEmpty">' + t + '</div>'; }
    function run(q) {
      st.q = q;
      if (!trim(q)) { res = []; msg('Escribe el nombre de una película, serie o canal.'); return; }
      if (!IDX) { msg('Preparando la búsqueda…'); buildIndex(function (t) { if (!dead) { msg(esc(t)); } }, function () { if (!dead) { run(st.q); } }); return; }
      res = searchIdx(q);
      if (!res.length) { msg('No se encontró «' + esc(q) + '».'); return; }
      G.set(res, st.f || 0); st.f = G.f;
    }
    inp.value = st.q;
    inp.addEventListener('input', function () { clearTimeout(qT); qT = setTimeout(function () { st.f = 0; run(inp.value); }, 450); }, false);
    inp.addEventListener('focus', function () { hint.textContent = 'Escribe y pulsa OK'; }, false);
    inp.addEventListener('blur', function () { hint.textContent = 'OK para escribir'; }, false);
    inp._enter = function () { clearTimeout(qT); st.f = 0; run(inp.value); if (res.length) { zone = 'grid'; paint(); } };
    inp._a = function () { zone = 'inp'; paint(); try { inp.focus(); } catch (e) {} };
    inp._h = function () { zone = 'inp'; paint(); };
    run(st.q);
    if (!IDX) { buildIndex(function () {}, function () {}); }
    if (st.q && res.length) { zone = 'grid'; }
    paint();
    return {
      key: function (k) {
        if (zone === 'inp') {
          if (k === K.OK) { inp._a(); return true; }
          if (k === K.D && res.length) { zone = 'grid'; paint(); return true; }
          return k === K.U || k === K.R || k === K.D;
        }
        if (G.key(k)) { st.f = G.f; return true; }
        if (k === K.U) { zone = 'inp'; paint(); return true; }
        if (k === K.OK && res.length) { G.onOk(G.f); return true; }
        if (k === K.BACK) { zone = 'inp'; paint(); return true; }
        return k === K.D || k === K.R;
      },
      blur: function (b) { blurred = b; paint(); },
      leave: function () { dead = true; clearTimeout(qT); try { inp.blur(); } catch (e) {} }
    };
  };

  /* ---------- Ajustes ---------- */
  function modeName(m) { return m === 'fluido' ? 'Siempre modo fluido' : (m === 'normal' ? 'Siempre modo normal' : 'Automático (recomendado)'); }
  function fmtName(m) { return m === 'm3u8' ? 'HLS (m3u8)' : (m === 'ts' ? 'TS' : 'Automático (recomendado)'); }
  function expTx() { var e = userInfo && parseInt(userInfo.exp_date, 10); if (!e) { return ''; } var d = new Date(e * 1000); return 'vence ' + pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear(); }
  VIEWS.settings = function (vw) {
    vw.innerHTML = '<div class="xT">Ajustes</div><div class="stL"></div><div class="stInfo"></div>';
    var L = vw.querySelector('.stL'), rows = [], blurred = false;
    var defs = [
      { l: 'Cuenta', v: function () { return acct ? (acct.m3u ? acct.name : acct.user + '   ·   ' + expTx()) : ''; }, a: accountMenu },
      { l: 'Perfil', v: function () { return prof ? prof.name + (prof.kids ? ' (niños)' : '') : ''; }, a: profilesMenu },
      { l: 'Películas y series', v: function () { return modeName(LS.get('yv_mode', 'auto')); }, a: function () {
        var cur = LS.get('yv_mode', 'auto');
        menu('Películas y series', 'Automático: en tu TV usa el modo fluido (más estable) y pasa solo al modo normal cuando eliges subtítulos. Si un modo no carga, prueba el otro solo.', [
          { l: modeName('auto'), sel: cur === 'auto', a: function () { LS.set('yv_mode', 'auto'); refresh(); } },
          { l: modeName('fluido'), sel: cur === 'fluido', a: function () { LS.set('yv_mode', 'fluido'); refresh(); } },
          { l: modeName('normal'), sel: cur === 'normal', a: function () { LS.set('yv_mode', 'normal'); refresh(); } }]);
      } },
      { l: 'Canales en vivo', v: function () { return fmtName(LS.get('yv_livefmt', 'auto')); }, a: function () {
        var cur = LS.get('yv_livefmt', 'auto');
        menu('Formato de los canales', 'Automático prueba HLS y, si el canal no abre, TS; y recuerda el que funcionó.', [
          { l: fmtName('auto'), sel: cur === 'auto', a: function () { LS.set('yv_livefmt', 'auto'); refresh(); } },
          { l: fmtName('m3u8'), sel: cur === 'm3u8', a: function () { LS.set('yv_livefmt', 'm3u8'); refresh(); } },
          { l: fmtName('ts'), sel: cur === 'ts', a: function () { LS.set('yv_livefmt', 'ts'); refresh(); } }]);
      } },
      { l: 'Buscar actualizaciones', v: function () { return 'Versión ' + VERSION; }, a: function () { checkUpdate(true); } },
      { l: 'Volver a la versión anterior', v: function () { return OLD_VER; }, a: function () {
        confirmBox('¿Volver a la versión ' + OLD_VER + '?', 'Se instala la versión anterior de YarcoTV. Desde ahí puedes volver a esta cuando quieras con "Instalar ahora".', 'Volver a ' + OLD_VER, 'Cancelar', function () { downloadUpdate({ version: OLD_VER }, OLD_BASE); });
      } },
      { l: 'Diagnóstico', v: function () { return ''; }, a: diagShow }
    ];
    var fl;
    function build() {
      L.innerHTML = ''; rows = [];
      for (var i = 0; i < defs.length; i++) {
        var e = mk('div', 'st', esc(defs[i].l) + '<span>' + esc(defs[i].v()) + '</span>');
        e._a = defs[i].a; L.appendChild(e); rows.push([e]);
      }
      var r0 = fl ? fl.r : 0; fl = new FL(rows, r0, 0);
      if (!blurred) { fl.paint(); }
      vw.querySelector('.stInfo').textContent = 'YarcoTV ' + VERSION + '   ·   webOS ' + (webosMajor() || '?') + '   ·   servicio de la TV: ' + (PX.ok ? 'listo' : PX.why) + '   ·   modo fluido: ' + (flAvail() ? 'listo' : (PX.ff || 'no disponible'));
    }
    function refresh() { build(); }
    build();
    return {
      key: function (k) { if (k === K.L) { return false; } return fl.key(k) || k === K.U || k === K.D || k === K.R; },
      blur: function (b) { blurred = b; if (b) { for (var i = 0; i < rows.length; i++) { remC(rows[i][0], 'f'); } } else { fl.paint(); } }
    };
  };
  function accountMenu() {
    var items = [];
    if (userInfo) {
      items.push({ l: 'Usuario', v: userInfo.username || acct.user, a: function () {} , keep: true });
      items.push({ l: 'Vencimiento', v: expTx().replace('vence ', '') || 'sin fecha', keep: true, a: function () {} });
      items.push({ l: 'Conexiones', v: (userInfo.active_cons || 0) + ' de ' + (userInfo.max_connections || '?'), keep: true, a: function () {} });
    }
    var i;
    for (i = 0; i < accts.length; i++) {
      (function (a) { if (acct && a.host === acct.host && a.user === acct.user) { return; } items.push({ l: 'Cambiar a ' + a.user, v: a.host.replace(/^https?:\/\//, ''), a: function () { openSplash('Conectando…'); connect(a, afterLogin, function (e) { openLogin(e); }); } }); }(accts[i]));
    }
    items.push({ l: '+ Agregar otra cuenta', a: function () { openLogin('', function () { enterMain('settings'); }); } });
    items.push({ l: 'Olvidar esta cuenta', a: function () {
      confirmBox('¿Olvidar esta cuenta?', 'Se quita de la lista de cuentas guardadas de la TV.', 'Olvidar', 'Cancelar', function () {
        var o = [], j; for (j = 0; j < accts.length; j++) { if (!(acct && accts[j].host === acct.host && accts[j].user === acct.user)) { o.push(accts[j]); } }
        accts = o; LS.set('tl_accts', accts); acct = null; openLogin('');
      });
    } });
    menu('Cuenta', null, items);
  }
  function diagShow() {
    var d = devInfo(), pop = $('pop'), box = mk('div', 'pbox');
    box.style.left = '260px'; box.style.width = '1400px'; box.style.top = '80px';
    var head = 'YarcoTV ' + VERSION + ' · webOS ' + (webosMajor() || '?') + ' · ' + (d.modelName || '') + ' · pantalla ' + (window.innerWidth + 'x' + window.innerHeight) +
      '\nservicio: ' + (PX.ok ? 'listo v' + PX.ver : PX.why) + ' · fluido: ' + (PX.ff || '?') + ' · modo: ' + LS.get('yv_mode', 'auto') + ' · canales: ' + LS.get('yv_livefmt', 'auto') + (isLegacy() ? ' · TV antigua' : '') + '\n\n';
    box.innerHTML = '<div class="pT">Diagnóstico</div><div class="pLog"></div><div class="pD" style="margin-top:16px">ATRÁS para cerrar</div>';
    box.querySelector('.pLog').textContent = head + LOG.slice(-18).join('\n');
    pop.innerHTML = ''; pop.appendChild(box); pop.style.display = 'block';
    var h = { key: function (k) { if (k === K.BACK || k === K.OK) { h.close(); } return true; }, close: function () { var i = OVER.indexOf(h); if (i >= 0) { OVER.splice(i, 1); } pop.style.display = 'none'; pop.innerHTML = ''; } };
    OVER.push(h);
  }

  /* ================= ficha de pelicula o serie ================= */
  var DET = null;
  function openDetail(it, keep) {
    if (!keep || !DET || DET.it !== it) { DET = { it: it, zone: 'btn', bi: 0, si: -1, ei: 0, info: null }; }
    show('sDet'); SCR = DETS;
    var s = $('sDet'), ser = it.t === 'series';
    s.innerHTML = '<div class="dbg"></div><div class="dshL"></div><div class="dshB"></div><div class="dinfo"><div class="dkind">' + kindLabel(it) + '</div>' +
      '<div class="dtitle cl2"></div><div class="dmeta"></div><div class="dplot ' + (ser ? 'cl3' : 'cl5') + '"></div>' + (ser ? '' : '<div class="dcast cl2"></div>') +
      '<div class="dbtns"></div>' + (ser ? '' : '<div class="dpos"></div>') + '</div>' +
      (ser ? '<div class="seas"><div class="seasIn tf"></div></div><div class="eps"><div class="strip tf"></div></div><div class="dload">Cargando episodios…</div>' : '');
    s.querySelector('.dtitle').textContent = titleOf(it.name);
    s.querySelector('.dmeta').innerHTML = metaHtml({ year: it.year || yearOf(it.name), rating: it.rating, genre: it.genre });
    s.querySelector('.dplot').textContent = it.plot || '';
    if (ser && it.backdrop) { detBg(img(it.backdrop, 'bg'), false); }
    detButtons();
    var me = DET;
    function got(o) {
      if (DET !== me) { return; }
      DET.info = o;
      s.querySelector('.dmeta').innerHTML = metaHtml({ year: o.year || it.year || yearOf(it.name), rating: o.rating || it.rating, dur: ser ? 0 : o.dur, genre: o.genre || it.genre, q: qOf(o) });
      s.querySelector('.dplot').textContent = o.plot || it.plot || '';
      var cast = s.querySelector('.dcast'); if (cast) { cast.textContent = (o.director ? 'Dirección: ' + o.director + (o.cast ? '   ·   ' : '') : '') + (o.cast ? 'Reparto: ' + o.cast : ''); }
      if (o.backdrop) { detBg(img(o.backdrop, 'bg'), false); } else if (!it.backdrop) { detBg(img(o.poster || it.icon, 'card'), true); }
      if (ser) { seasonsInit(); }
      detButtons();
    }
    if (acct.m3u) { got({}); return; }
    if (ser) { seriesInfo(it, got, function (e) { if (DET === me) { var dl = s.querySelector('.dload'); if (dl) { dl.textContent = 'No se pudieron cargar los episodios (' + e + '). Pulsa OK para reintentar.'; } DET.err = true; } }); }
    else { vodInfo(it.id, got, function () { got({}); }); }
  }
  function detBg(u, poster) {
    var b = $('sDet').querySelector('.dbg'); if (!b || !u) { return; }
    togC(b, 'pst', !!poster); b.style.backgroundImage = cssUrl(u);
    setTimeout(function () { addC(b, 'on'); }, 30);
  }
  function serLast(it) { return LS.get(lastKey(it.id), null); }
  function epFind(o, s, e) { var l = o.eps[String(s)]; if (!l) { return -1; } for (var i = 0; i < l.length; i++) { if (l[i].epnum === e) { return i; } } return -1; }
  function detButtons() {
    var s = $('sDet'), it = DET.it, box = s.querySelector('.dbtns'), b = [], h = '';
    if (it.t === 'series') {
      var o = DET.info, last = serLast(it), lab = 'Reproducir';
      if (o && o.seasons && o.seasons.length) {
        if (last && epFind(o, last.s, last.e) >= 0) { lab = (getPos(o.eps[String(last.s)][epFind(o, last.s, last.e)]) > 0 ? 'Continuar ' : 'Reproducir ') + 'T' + last.s + ':E' + last.e; }
        else { lab = 'Reproducir T' + o.seasons[0] + ':E' + (o.eps[o.seasons[0]][0].epnum || 1); }
      }
      h += btnHtml(IC.play, lab, 'pri'); b.push(function () { resumeSeries(it); });
    } else {
      var p = getPos(it);
      h += btnHtml(IC.play, p > 0 ? 'Continuar desde ' + fmtTime(p) : 'Reproducir', 'pri'); b.push(function () { playVod(it, [it], 0, getPos(it)); });
      if (p > 0) { h += btnHtml(IC.restart, 'Desde el inicio'); b.push(function () { playVod(it, [it], 0, 0); }); }
      var pos = s.querySelector('.dpos'), d = (DET.info && DET.info.dur) || getDur(it);
      if (pos) { pos.innerHTML = (p > 0 && d > 0) ? '<span class="pr"><div style="width:' + Math.round(clamp(p / d, 0, 1) * 100) + '%"></div></span>Quedan ' + esc(fmtDur(Math.max(60, d - p))) : ''; }
    }
    h += btnHtml(isFav(it) ? IC.check : IC.plus, 'Mi lista'); b.push(function () { toggleFav(it); detButtons(); });
    box.innerHTML = h;
    var els = box.querySelectorAll('.btn'), i;
    for (i = 0; i < els.length; i++) { (function (j) { els[j]._a = b[j]; els[j]._h = function () { DET.zone = 'btn'; DET.bi = j; detPaint(); }; }(i)); }
    DET.btns = els; DET.bi = clamp(DET.bi, 0, els.length - 1);
    detPaint();
  }
  function seasonsInit() {
    var s = $('sDet'), o = DET.info, si = s.querySelector('.seasIn'), dl = s.querySelector('.dload');
    if (!o || !o.seasons || !o.seasons.length) { if (dl) { dl.textContent = 'Esta serie aún no tiene episodios.'; } return; }
    if (dl) { dl.parentNode.removeChild(dl); }
    if (DET.si < 0) { var last = serLast(DET.it), k = last ? o.seasons.indexOf(String(last.s)) : -1; DET.si = k >= 0 ? k : 0; if (k >= 0) { DET.ei = Math.max(0, epFind(o, last.s, last.e)); } }
    var h = '', i;
    for (i = 0; i < o.seasons.length; i++) { h += '<div class="sea">Temporada ' + esc(o.seasons[i]) + '</div>'; }
    si.innerHTML = h;
    var els = si.querySelectorAll('.sea');
    for (i = 0; i < els.length; i++) { (function (j) { els[j]._h = function () { DET.zone = 'sea'; if (DET.si !== j) { DET.si = j; DET.ei = 0; epsRender(); } detPaint(); }; els[j]._a = els[j]._h; }(i)); }
    DET.seas = els; epsRender();
  }
  var EW = 424;
  function epsList() { var o = DET.info; return o && o.seasons ? o.eps[o.seasons[DET.si]] || [] : []; }
  function epsRender() {
    var s = $('sDet'), st = s.querySelector('.eps .strip'); if (!st) { return; }
    st.innerHTML = ''; DET.epEls = {}; epsPaint();
  }
  function epsPaint() {
    var s = $('sDet'), st = s.querySelector('.eps .strip'); if (!st) { return; }
    var l = epsList(), n = l.length, k; DET.ei = clamp(DET.ei, 0, Math.max(0, n - 1));
    var sc = Math.min(DET.ei, Math.max(0, n - 4));
    if (ptrKeep() && DET.epSc != null) { sc = DET.epSc; }
    DET.epSc = sc; var a = Math.max(0, sc - 2), b = Math.min(n - 1, sc + 6);
    for (k in DET.epEls) { if (DET.epEls.hasOwnProperty(k) && (k < a || k > b)) { st.removeChild(DET.epEls[k]); delete DET.epEls[k]; } }
    for (k = a; k <= b; k++) {
      var e = DET.epEls[k];
      if (!e) {
        var ep = l[k], u = img(ep.icon || (ep.ser && ep.ser.backdrop), ep.icon ? 'ep' : 'bg'), pr = progOf(ep);
        e = mk('div', 'ep', '<div class="eth"><div class="en">' + esc(ep.epnum || (k + 1)) + '</div>' + (u ? '<div class="im" style="background-image:' + esc(cssUrl(u)) + '"></div>' : '') +
          (pr ? '<div class="pr"><div style="width:' + Math.round(pr * 100) + '%"></div></div>' : '') + '</div>' +
          '<div class="et">' + esc((ep.epnum ? ep.epnum + '. ' : '') + (epTitle(ep) || 'Episodio ' + (k + 1))) + '</div><div class="ed">' + esc(ep.dur ? fmtDur(ep.dur) : '') + '</div>');
        e.style.left = (k * EW) + 'px';
        (function (j) { e._h = function () { DET.zone = 'eps'; DET.ei = j; detPaint(); }; e._a = function () { DET.ei = j; playEp(j); }; }(k));
        st.appendChild(e); DET.epEls[k] = e;
      }
      togC(e, 'f', DET.zone === 'eps' && k === DET.ei);
    }
    setTf(st, 'translate3d(' + (-sc * EW) + 'px,0,0)');
  }
  function epTitle(ep) {
    var t = trim(ep.name || ''), sn = ep.ser ? plain(ep.ser.name).replace(/\s*\(\d{4}\)\s*$/, '') : '';
    if (sn && plain(t).indexOf(sn) === 0) { t = trim(t.slice(sn.length).replace(/^\s*(\(\d{4}\))?\s*[-:·|]?\s*/, '')); }
    t = t.replace(/^s\d+\s*e\d+\s*[-:·|]?\s*/i, '');
    return t;
  }
  function detPaint() {
    var i, s = $('sDet');
    if (DET.btns) { for (i = 0; i < DET.btns.length; i++) { togC(DET.btns[i], 'f', DET.zone === 'btn' && i === DET.bi); } }
    if (DET.seas) {
      for (i = 0; i < DET.seas.length; i++) { togC(DET.seas[i], 'sel', i === DET.si); togC(DET.seas[i], 'f', DET.zone === 'sea' && i === DET.si); }
      var si = s.querySelector('.seasIn'), el = DET.seas[DET.si];
      if (si && el && !ptrKeep()) { var x = el.offsetLeft; setTf(si, 'translate3d(' + (-Math.max(0, x - 600)) + 'px,0,0)'); }
    }
    epsPaint();
    var pl = s.querySelector('.dplot');
    if (pl && DET.it.t === 'series') {
      if (DET.zone === 'eps') { var ep = epsList()[DET.ei]; if (ep) { pl.textContent = 'T' + ep.season + ':E' + ep.epnum + '  ' + (epTitle(ep) ? epTitle(ep) + ' — ' : '') + (ep.plot || ''); } }
      else { pl.textContent = (DET.info && DET.info.plot) || DET.it.plot || ''; }
    }
  }
  function playEp(j) { var l = epsList(); if (l[j]) { playVod(l[j], l, j, getPos(l[j])); } }
  function resumeSeries(ser) {
    function go(o) {
      if (!o.seasons || !o.seasons.length) { toast('Esta serie aún no tiene episodios'); return; }
      var last = serLast(ser), s = o.seasons[0], i = 0;
      if (last && epFind(o, last.s, last.e) >= 0) { s = String(last.s); i = epFind(o, last.s, last.e); }
      var l = o.eps[s]; playVod(l[i], l, i, getPos(l[i]));
    }
    if (DET && DET.it === ser && DET.info) { go(DET.info); return; }
    toast('Abriendo…', 1500);
    seriesInfo(ser, go, function (e) { toast('No se pudo abrir la serie (' + e + ')'); });
  }
  var DETS = { key: function (k) {
    var hasS = !!DET.seas;
    if (k === K.BACK) { closeDetail(); return true; }
    if (k === K.OK && DET.err) { openDetail(DET.it); return true; }
    if (DET.zone === 'btn') {
      if (k === K.L && DET.bi > 0) { DET.bi--; } else if (k === K.R && DET.bi < DET.btns.length - 1) { DET.bi++; }
      else if (k === K.D && hasS) { DET.zone = 'sea'; } else if (k === K.OK) { DET.btns[DET.bi]._a(); return true; }
    } else if (DET.zone === 'sea') {
      if (k === K.L && DET.si > 0) { DET.si--; DET.ei = 0; epsRender(); } else if (k === K.R && DET.si < DET.seas.length - 1) { DET.si++; DET.ei = 0; epsRender(); }
      else if (k === K.U) { DET.zone = 'btn'; } else if (k === K.D || k === K.OK) { DET.zone = 'eps'; }
    } else if (DET.zone === 'eps') {
      var n = epsList().length;
      if (k === K.L && DET.ei > 0) { DET.ei--; } else if (k === K.R && DET.ei < n - 1) { DET.ei++; }
      else if (k === K.U) { DET.zone = 'sea'; } else if (k === K.OK || k === K.PLAY || k === K.PP) { playEp(DET.ei); return true; }
    }
    if ((k === K.PLAY || k === K.PP) && DET.zone !== 'eps' && DET.btns) { DET.btns[0]._a(); return true; }
    detPaint(); return true;
  } };
  function closeDetail() {
    $('sDet').innerHTML = ''; DET = null;
    show('sMain'); SCR = MAIN;
    if (!VIEW) { openView(VIEWID); }
  }
