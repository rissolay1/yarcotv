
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
  var NTFY = window.LT_NTFY || 'http://ntfy.sh';   /* http: las TVs antiguas no reconocen el certificado; el contenido va cifrado */
  var PHONE = window.LT_PHONE || 'https://raw.githack.com/rissolay1/yarcotv/main/web/lista.html';
  var QRS = { t: 0 };
  LOGIN.enter = function (arg) {
    LOGIN.canBack = !!(arg && arg.back) && !!acct;
    LOGIN.el.innerHTML = '<div id="lgQr"><div id="lgQrT">Usa tu celular</div><canvas id="lgQrC" width="360" height="360"></canvas>' +
      '<div class="lgH">1. Escanea el código con la cámara del celular.</div><div class="lgH">2. Escribe tu lista y toca «Enviar a la TV».</div><div id="lgQrS"></div></div>' +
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
    $('lgMsg').innerHTML = 'Conectando…';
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
  /* el celular cifra los datos con la clave del QR y los deja en un canal de paso (ntfy.sh); la TV los recoge */
  function rnd(n) { var c = 'abcdefghijkmnpqrstuvwxyz23456789', s = ''; for (var i = 0; i < n; i++) { s += c.charAt(Math.floor(Math.random() * c.length)); } return s; }
  function imul(a, b) { var ah = (a >>> 16) & 65535, al = a & 65535, bh = (b >>> 16) & 65535, bl = b & 65535; return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0)) | 0; }
  function keyStream(key, n) {
    var s = 2166136261, i, out = [];
    for (i = 0; i < key.length; i++) { s = imul(s ^ key.charCodeAt(i), 16777619) >>> 0; }
    if (!s) { s = 1; }
    for (i = 0; i < n; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; out.push(s & 255); }
    return out;
  }
  function unseal(txt, key) {
    try {
      if (String(txt).indexOf('yv1:') !== 0) { return null; }
      var raw = atob(String(txt).slice(4)), ks = keyStream(key, raw.length), o = '';
      for (var i = 0; i < raw.length; i++) { o += String.fromCharCode(raw.charCodeAt(i) ^ ks[i]); }
      return JSON.parse(decodeURIComponent(escape(o)));
    } catch (e) { return null; }
  }
  function qrDraw(cv, text) {
    var q = new RTQR(-1, 1); q.addData(text); q.make();
    var n = q.getModuleCount(), quiet = 3, tot = n + quiet * 2, px = Math.floor(cv.width / tot), off = Math.floor((cv.width - px * tot) / 2), g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000000';
    for (var r = 0; r < n; r++) { for (var c = 0; c < n; c++) { if (q.isDark(r, c)) { g.fillRect(off + (c + quiet) * px, off + (r + quiet) * px, px, px); } } }
  }
  function qrStart() {
    qrStop();
    var box = $('lgQr'); if (!box || typeof RTQR === 'undefined') { if (box) { box.style.display = 'none'; } return; }
    QRS.topic = 'yarcotv-' + rnd(20); QRS.key = rnd(20); QRS.since = Math.floor(now() / 1000) - 10; QRS.busy = false;
    var url = PHONE + '#t=' + QRS.topic + '&k=' + QRS.key + (window.LT_NTFY ? '&n=' + encodeURIComponent(NTFY) : '');
    try { qrDraw($('lgQrC'), url); } catch (e) { box.style.display = 'none'; return; }
    $('lgQrS').innerHTML = 'Esperando los datos del celular…';
    var mine = QRS.topic;
    QRS.t = setInterval(function () {
      if (QRS.busy || QRS.topic !== mine) { return; }
      QRS.busy = true;
      http(NTFY + '/' + mine + '/json?poll=1&since=' + QRS.since, 10000, function (t) {
        QRS.busy = false;
        var lines = String(t || '').split(/\r?\n/), j, m, a;
        for (j = 0; j < lines.length; j++) {
          try { m = JSON.parse(lines[j]); } catch (e) { continue; }
          if (!m || m.event !== 'message') { continue; }
          a = unseal(m.message, QRS.key);
          if (a && a.host && a.user && a.pass && QRS.topic === mine) {
            qrStop(); $('lgQrS').innerHTML = 'Datos recibidos. Conectando…';
            $('lgH').value = a.host; $('lgU').value = a.user; $('lgP').value = a.pass; lgGo(); return;
          }
        }
      }, function () { QRS.busy = false; });
    }, 3000);
  }
  function qrStop() { clearInterval(QRS.t); QRS.t = 0; QRS.topic = ''; }

  /* ================= pantalla principal: menú a la izquierda + vista ================= */
  var NAV = [{ id: 'home', t: 'Inicio' }, { id: 'movie', t: 'Películas' }, { id: 'series', t: 'Series' }, { id: 'live', t: 'TV en vivo' },
    { id: 'search', t: 'Buscar' }, { id: 'fav', t: 'Mi lista' }, { id: 'set', t: 'Ajustes' }];
  var MAIN = { el: null, nf: 0, zone: 'nav', view: null, views: {} };
  MAIN.reset = function () { MAIN.views = {}; MAIN.nf = 0; MAIN.zone = 'nav'; MAIN.view = null; };
  MAIN.enter = function () {
    if (!$('nav')) {
      MAIN.el.innerHTML = '<div id="nav"><div id="navLogo">YarcoTV <b>Lite</b></div><div id="navL"></div><div id="navA"></div></div><div id="view"></div>';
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
      if (k === KEY.U && MAIN.nf > 0) { openView(MAIN.nf - 1, false); }
      else if (k === KEY.D && MAIN.nf < NAV.length - 1) { openView(MAIN.nf + 1, false); }
      else if ((k === KEY.R || k === KEY.OK) && MAIN.view.canEnter()) { MAIN.zone = 'view'; navPaint(); }
      else if (k === KEY.BACK || k === KEY.ESC) { if (MAIN.nf !== 0) { openView(0, false); } else { askExit(); } }
      return;
    }
    if (k === KEY.BACK || k === KEY.ESC) { if (!MAIN.view.back || !MAIN.view.back()) { MAIN.zone = 'nav'; navPaint(); } return; }
    if (MAIN.view.key(k) === 'L') { MAIN.zone = 'nav'; navPaint(); }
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
  /* ---------- Inicio: Continuar viendo + Mi lista ---------- */
  VIEWS.home = function () {
    var box = viewBox('home'), v = basicView(box);
    box.innerHTML = '<div class="vh">Continuar viendo</div><div class="gr1" id="hmC"></div><div class="vh">Mi lista</div><div class="gr1" id="hmF"></div><div id="hmE" class="empty"></div>';
    var gc = new Grid($('hmC'), 7, 1, posterCard), gf = new Grid($('hmF'), 7, 1, posterCard), rows = [gc, gf];
    v.r = 0;
    gc.onOk = function (h) { var it = h.it; if (it.k === 'ep') { playVod(it, null, true); } else { showScreen(DET, it); } };
    gf.onOk = function (it) { openItem(it); };
    gc.onHover = function () { v.r = 0; MAIN.zone = 'view'; v.focus(true); navPaint(); };
    gf.onHover = function () { v.r = 1; MAIN.zone = 'view'; v.focus(true); navPaint(); };
    v.refresh = function () {
      var h = hist(), c = [], i;
      for (i = 0; i < h.length; i++) { if (!h[i].done && h[i].pos > 0) { var x = h[i].it; x._prog = h[i].dur ? Math.round(h[i].pos * 100 / h[i].dur) : 0; c.push({ it: x, k: x.k, img: x.img, simg: x.simg, sname: x.sname, season: x.season, num: x.num, name: x.name, _prog: x._prog }); } }
      gc.set(c, gc.f); gf.set(favs(), gf.f);
      var none = !c.length && !gf.list.length, hs = box.getElementsByClassName('vh');
      hs[0].style.display = c.length ? '' : 'none'; $('hmC').style.display = c.length ? '' : 'none';
      hs[1].style.display = gf.list.length ? '' : 'none'; $('hmF').style.display = gf.list.length ? '' : 'none';
      $('hmE').innerHTML = none ? '<div class="vh">Bienvenido a YarcoTV Lite</div>Aquí aparecerá lo que empieces a ver y lo que agregues a «Mi lista».<br>Entra a «Películas», «Series» o «TV en vivo» desde el menú de la izquierda.' : '';
      if (!rows[v.r].list.length) { v.r = c.length ? 0 : 1; }
    };
    v.canEnter = function () { return gc.list.length + gf.list.length > 0; };
    v.focus = function (on) { gc.focus(on && v.r === 0); gf.focus(on && v.r === 1); };
    v.key = function (k) {
      var g = rows[v.r], out = g.key(k);
      if (out === 'D' && v.r === 0 && gf.list.length) { v.r = 1; gf.f = Math.min(gf.list.length - 1, gc.f % 7); v.focus(true); }
      else if (out === 'U' && v.r === 1 && gc.list.length) { v.r = 0; gc.f = Math.min(gc.list.length - 1, gf.f % 7); v.focus(true); }
      return out === 'L' ? 'L' : '';
    };
    return v;
  };
  /* ---------- Películas y Series: categorías + carátulas ---------- */
  function catalogView(kind) {
    var box = viewBox('cat'), v = basicView(box), tmr = 0, want = '';
    box.innerHTML = '<div class="catL" id="cl' + kind + '"></div><div class="catR"><div class="vh" id="ch' + kind + '"></div><div class="gr" id="cg' + kind + '"></div><div class="empty" id="ce' + kind + '"></div></div>';
    var gl = new Grid($('cl' + kind), 1, 12, rowCard), gg = new Grid($('cg' + kind), 5, 2, posterCard);
    v.zone = 'cats';
    function loadCat(c) {
      $('ch' + kind).innerHTML = esc(c.name); $('ce' + kind).innerHTML = 'Cargando…'; gg.set([]); want = c.id;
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
    $('ce' + kind).innerHTML = 'Cargando categorías…';
    cats(kind, function (e, cl) {
      if (e && !cl.length) { $('ce' + kind).innerHTML = 'No se pudieron cargar las categorías (' + esc(e) + ').'; return; }
      gl.set(cl); if (cl.length) { loadCat(cl[0]); } else { $('ce' + kind).innerHTML = 'No hay categorías.'; }
      v.focus(MAIN.zone === 'view');
    });
    v.canEnter = function () { return gl.list.length > 0; };
    v.refresh = function () { if (kind === 'movie' && gg.list.length) { for (var i = 0; i < gg.list.length; i++) { gg.list[i]._prog = progOf(gg.list[i]); } gg.top = -1; gg.paint(); } };
    v.focus = function (on) { gl.focus(on && v.zone === 'cats'); gg.focus(on && v.zone === 'grid'); cls($('cl' + kind), 'dim', on && v.zone === 'grid'); };
    v.key = function (k) {
      if (v.zone === 'cats') { var o = gl.key(k); if (o === 'R' && gg.list.length) { v.zone = 'grid'; v.focus(true); return ''; } return o === 'L' ? 'L' : ''; }
      var o2 = gg.key(k); if (o2 === 'L') { v.zone = 'cats'; v.focus(true); } return '';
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
      $('lvH').innerHTML = esc(c.name); $('lvE').innerHTML = 'Cargando…'; gc.set([]); want = c.id;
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
    $('lvE').innerHTML = 'Cargando categorías…';
    cats('live', function (e, cl) {
      if (e && !cl.length) { $('lvE').innerHTML = 'No se pudieron cargar las categorías (' + esc(e) + ').'; return; }
      gl.set(cl); if (cl.length) { loadCat(cl[0]); }
      v.focus(MAIN.zone === 'view');
    });
    v.canEnter = function () { return gl.list.length > 0; };
    v.focus = function (on) { gl.focus(on && v.zone === 'cats'); gc.focus(on && v.zone === 'ch'); cls($('lvC'), 'dim', on && v.zone === 'ch'); };
    v.key = function (k) {
      if (v.zone === 'cats') { var o = gl.key(k); if (o === 'R' && gc.list.length) { v.zone = 'ch'; v.focus(true); return ''; } return o === 'L' ? 'L' : ''; }
      var o2 = gc.key(k); if (o2 === 'L') { v.zone = 'cats'; v.focus(true); } return '';
    };
    v.back = function () { if (v.zone === 'ch') { v.zone = 'cats'; v.focus(true); return true; } return false; };
    return v;
  };
  /* ---------- Buscar: películas, series y canales ---------- */
  VIEWS.search = function () {
    var box = viewBox('srch'), v = basicView(box), tmr = 0, gen = 0;
    box.innerHTML = '<input class="inp" id="srI" placeholder="Escribe el nombre y presiona OK" autocomplete="off"><div class="vh" id="srH"></div><div class="gr" id="srG"></div><div class="empty" id="srE"></div>';
    var inp = $('srI'), gg = new Grid($('srG'), 7, 2, posterCard);
    v.zone = 'inp';
    gg.onOk = function (it) { openItem(it, it.k === 'live' ? [it] : null); };
    gg.onHover = function () { v.zone = 'grid'; MAIN.zone = 'view'; navPaint(); };
    inp.onmouseover = function () { v.zone = 'inp'; MAIN.zone = 'view'; navPaint(); };
    function run() {
      var q = fold(clean(inp.value)), my = ++gen;
      if (q.length < 2) { $('srH').innerHTML = ''; $('srE').innerHTML = 'Escribe al menos 2 letras.'; gg.set([]); return; }
      $('srE').innerHTML = 'Buscando… (la primera búsqueda tarda un poco más)'; $('srH').innerHTML = '';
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
        return k === KEY.L ? 'L' : '';
      }
      var o = gg.key(k); if (o === 'U') { v.zone = 'inp'; v.focus(true); } return o === 'L' ? 'L' : '';
    };
    v.back = function () { if (v.zone === 'grid') { v.zone = 'inp'; v.focus(true); return true; } return false; };
    return v;
  };
  /* ---------- Mi lista ---------- */
  VIEWS.fav = function () {
    var box = viewBox('favs'), v = basicView(box);
    box.innerHTML = '<div class="vh">Mi lista</div><div class="gr" id="fvG"></div><div class="empty" id="fvE"></div>';
    var gg = new Grid($('fvG'), 7, 2, posterCard);
    gg.onOk = function (it) { openItem(it); };
    gg.onHover = function () { MAIN.zone = 'view'; navPaint(); };
    v.refresh = function () {
      var f = favs(); for (var i = 0; i < f.length; i++) { f[i]._prog = f[i].k === 'movie' ? progOf(f[i]) : 0; }
      gg.set(f, gg.f); $('fvE').innerHTML = f.length ? '' : 'Todavía no agregaste nada. En la ficha de una película o serie elige «＋ Mi lista».';
    };
    v.canEnter = function () { return gg.list.length > 0; };
    v.focus = function (on) { gg.focus(on); };
    v.key = function (k) { return gg.key(k) === 'L' ? 'L' : ''; };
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
      $('stI').innerHTML = 'YarcoTV Lite ' + VERSION + ' · hecha solo para LG webOS 2.0' + (uinfo && uinfo.exp_date ? '<br>La lista vence el ' + new Date(+uinfo.exp_date * 1000).toLocaleDateString() : '') +
        (uinfo && uinfo.max_connections ? '<br>Conexiones de la cuenta: ' + esc(uinfo.active_cons || 0) + ' en uso de ' + esc(uinfo.max_connections) : '');
    };
    v.canEnter = function () { return true; };
    v.focus = function (on) { g.focus(on); };
    v.key = function (k) { return g.key(k) === 'L' ? 'L' : ''; };
    return v;
  };
  function switchAcct(a) {
    toast('Conectando con ' + acctLabel(a) + '…');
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
    DET.el.innerHTML = '<div id="dBg"></div><div id="dPo" style="' + bgUrl(small(it.img, 'w342')) + '"></div><div id="dIn"><div id="dT">' + esc(it.name) + '</div><div id="dM"></div><div id="dP">Cargando…</div>' +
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
    if (inf.year) { m.push(inf.year); } if (inf.genre) { m.push(esc(inf.genre)); } if (inf.dur) { m.push(esc(inf.dur)); } if (inf.rating) { m.push('★ ' + esc(inf.rating)); }
    $('dM').innerHTML = m.join('   ·   ');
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
    var h = ''; for (var i = 0; i < B.length; i++) { h += '<div class="btn" data-i="' + i + '">' + esc(B[i].t) + '</div>'; }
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
