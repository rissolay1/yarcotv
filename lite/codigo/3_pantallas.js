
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
