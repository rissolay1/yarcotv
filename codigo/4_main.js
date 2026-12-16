
  /* ================= menú principal ================= */
  var NAV = [{ id: 'home', t: 'Inicio' }, { id: 'live', t: 'TV en vivo' }, { id: 'movie', t: 'Películas' }, { id: 'series', t: 'Series' },
    { id: 'fav', t: 'Mi lista' }, { id: 'search', t: 'Buscar' }, { id: 'set', t: 'Ajustes' }];
  var MAIN = { el: null, view: 0, zone: 'view', navF: 0, views: {} };
  function mainBuild() {
    MAIN.el = $('main');
    var ni = $('navItems'); ni.innerHTML = '';
    MAIN.navEls = [];
    for (var i = 0; i < NAV.length; i++) {
      (function (i) {
        var e = el('div', 'nv', esc(NAV[i].t));
        pointable(e, function () { MAIN.zone = 'nav'; MAIN.navF = i; navPaint(); }, function () { openView(i); });
        ni.appendChild(e); MAIN.navEls.push(e);
      }(i));
    }
  }
  function navPaint() {
    for (var i = 0; i < MAIN.navEls.length; i++) { cls(MAIN.navEls[i], 'sel', i === MAIN.view); cls(MAIN.navEls[i], 'f', MAIN.zone === 'nav' && i === MAIN.navF); }
    $('navAcct').innerHTML = acct ? esc(acctLabel(acct)) : '';
  }
  function curView() { return VIEWS[NAV[MAIN.view].id]; }
  function openView(i, keepNav) {
    var old = curView(); if (old && old.hide) { old.hide(); }
    MAIN.view = i; MAIN.navF = i;
    var all = document.querySelectorAll('.view');
    for (var j = 0; j < all.length; j++) { cls(all[j], 'on', false); }
    var v = curView(); cls(v.el(), 'on', true);
    if (!v.built) { v.built = true; v.build(); }
    v.show();
    MAIN.zone = keepNav ? 'nav' : 'view';
    if (MAIN.zone === 'view') { v.focusIn(); } else { v.blur(); }
    navPaint();
  }
  function toNav() { MAIN.zone = 'nav'; MAIN.navF = MAIN.view; curView().blur(); navPaint(); }
  MAIN.enter = function () { navPaint(); var v = curView(); if (v.refresh) { v.refresh(); } if (MAIN.zone === 'view') { v.focusIn(true); } };
  MAIN.key = function (k) {
    if (MAIN.zone === 'nav') {
      if (k === KEY.L) { if (MAIN.navF > 0) { MAIN.navF--; } navPaint(); }
      else if (k === KEY.R) { if (MAIN.navF < NAV.length - 1) { MAIN.navF++; } navPaint(); }
      else if (k === KEY.OK || k === KEY.D) { if (MAIN.navF !== MAIN.view) { openView(MAIN.navF); } else { MAIN.zone = 'view'; curView().focusIn(); navPaint(); } }
      else if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { if (MAIN.view !== 0) { openView(0, true); } else { askExit(); } }
      return;
    }
    if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { if (!curView().back || !curView().back()) { toNav(); } return; }
    var r = curView().key(k);
    if (r === 'up') { toNav(); }
  };
  function askExit() {
    pop('¿Salir de YarcoTV?', '', [{ t: 'Salir', ok: appExit }, { t: 'Cancelar' }], { f: 1 });
  }

  /* ---------- Inicio: portada + filas ---------- */
  var HOME = { rows: [], r: -1, cols: [], hb: 0, heroIt: null };
  var VIEWS = {};
  VIEWS.home = {
    el: function () { return $('vHome'); },
    build: function () { homeLoad(); },
    show: function () { homeRefreshPersonal(); },
    refresh: function () { homeRefreshPersonal(); },
    blur: function () { HOME.active = false; homePaint(); },
    focusIn: function () { HOME.active = true; homePaint(); },
    key: function (k) {
      var R = HOME.rows, r = HOME.r;
      if (k === KEY.U) { if (r === -1) { return 'up'; } HOME.r = r - 1; if (HOME.r >= 0 && !R[HOME.r]) { HOME.r = -1; } homePaint(); return ''; }
      if (k === KEY.D) { if (r < R.length - 1) { HOME.r = r + 1; homePaint(); } return ''; }
      if (r === -1) {
        var nb = HOME.heroBtns ? HOME.heroBtns.length : 0;
        if (k === KEY.L) { if (HOME.hb > 0) { HOME.hb--; homePaint(); } }
        else if (k === KEY.R) { if (HOME.hb < nb - 1) { HOME.hb++; homePaint(); } }
        else if (k === KEY.OK && HOME.heroBtns && HOME.heroBtns[HOME.hb]) { HOME.heroBtns[HOME.hb]._po(); }
        return '';
      }
      var row = R[r], c = HOME.cols[r] || 0;
      if (k === KEY.L) { if (c > 0) { HOME.cols[r] = c - 1; homePaint(); } }
      else if (k === KEY.R) { if (c < row.items.length - 1) { HOME.cols[r] = c + 1; homePaint(); } }
      else if (k === KEY.OK) { openItem(row.items[c]); }
      return '';
    }
  };
  function homeLoad() {
    var v = $('vHome');
    v.innerHTML = '<div id="hero"><div id="heroShade"></div><div id="heroShade2"></div><div id="heroTx"><div id="heroKind"></div><div id="heroTitle"></div>' +
      '<div id="heroMeta"></div><div id="heroPlot"></div><div id="heroBtns"></div></div></div><div id="rowsWrap"><div id="rows"></div></div>' +
      '<div class="ld" id="homeLd" style="left:3.2rem;top:30rem">Cargando tu lista…</div>';
    HOME.rows = []; HOME.cols = []; HOME.r = -1;
    var plan = [], pend = 0;
    function addCats(kind, n, label) {
      pend++;
      cats(kind, function (e, cl) {
        for (var i = 0; i < cl.length && i < n; i++) { plan.push({ kind: kind, cat: cl[i], label: label, order: (kind === 'movie' ? i * 2 : i * 2 + 1) }); }
        if (--pend === 0) { fill(); }
      });
    }
    function fill() {
      plan.sort(function (a, b) { return a.order - b.order; });
      var got = 0, i;
      if (!plan.length) { $('homeLd').innerHTML = 'Tu lista no tiene películas ni series.'; return; }
      for (i = 0; i < plan.length; i++) {
        (function (p, idx) {
          items(p.kind, p.cat.id, function (e, list) {
            p.items = list.slice(0, 30);
            got++;
            if (got === plan.length) { homeRowsDone(plan); }
          });
        }(plan[i], i));
      }
    }
    addCats('movie', 5, 'Películas'); addCats('series', 4, 'Series');
  }
  function homeRowsDone(plan) {
    var ld = $('homeLd'); if (ld) { ld.parentNode.removeChild(ld); }
    HOME.catRows = [];
    for (var i = 0; i < plan.length; i++) { if (plan[i].items && plan[i].items.length) { HOME.catRows.push({ t: plan[i].cat.name, items: plan[i].items }); } }
    var hero = null;
    for (i = 0; i < HOME.catRows.length && !hero; i++) { hero = HOME.catRows[i].items[Math.floor(Math.random() * Math.min(8, HOME.catRows[i].items.length))]; }
    homeHero(hero);
    homeRefreshPersonal();
  }
  function homeRefreshPersonal() {
    if (!HOME.catRows) { return; }
    var rows = [], h = hist(), cw = [], i;
    for (i = 0; i < h.length && cw.length < 20; i++) { if (!h[i].done || h[i].it.k === 'ep') { cw.push(h[i].it); } }
    if (cw.length) { rows.push({ t: 'Continuar viendo', items: cw, cont: true }); }
    var fv = favs(); if (fv.length) { rows.push({ t: 'Mi lista', items: fv.slice(0, 30) }); }
    var keepT = HOME.rows[HOME.r] ? HOME.rows[HOME.r].t : null, keepC = HOME.cols[HOME.r] || 0;
    HOME.rows = rows.concat(HOME.catRows); HOME.cols = [];
    if (keepT) { for (i = 0; i < HOME.rows.length; i++) { if (HOME.rows[i].t === keepT) { HOME.r = i; HOME.cols[i] = Math.min(keepC, HOME.rows[i].items.length - 1); } } }
    if (HOME.r >= HOME.rows.length) { HOME.r = HOME.rows.length - 1; }
    homeRowsBuild();
  }
  function homeHero(it) {
    HOME.heroIt = it; if (!it) { return; }
    $('heroKind').innerHTML = it.k === 'series' ? 'S E R I E' : 'P E L Í C U L A';
    $('heroTitle').innerHTML = esc(it.name); $('heroMeta').innerHTML = it.rating ? '★ ' + esc(it.rating) : '';
    var hb = $('heroBtns'); hb.innerHTML = ''; HOME.heroBtns = [];
    var b1 = pointable(el('div', 'btn pri', '<span class="ic">▶</span>Reproducir'), function () { HOME.r = -1; HOME.hb = 0; HOME.active = true; homePaint(); }, function () { playFromCard(it); });
    var b2 = pointable(el('div', 'btn', '<span class="ic">ⓘ</span>Más información'), function () { HOME.r = -1; HOME.hb = 1; HOME.active = true; homePaint(); }, function () { openItem(it); });
    hb.appendChild(b1); hb.appendChild(b2); HOME.heroBtns = [b1, b2];
    bg($('hero'), small(it.img, 'w780'));
    var done = function (inf) { if (HOME.heroIt !== it) { return; } if (inf.back) { bg($('hero'), small(inf.back, 'w780')); } $('heroPlot').innerHTML = esc(inf.plot || ''); if (inf.year) { $('heroMeta').innerHTML = esc(inf.year) + (it.rating ? '   ★ ' + esc(it.rating) : ''); } };
    if (it.k === 'series') { seriesInfo(it, done); } else { vodInfo(it, done); }
    homePaint();
  }
  function homeRowsBuild() {
    var box = $('rows'); if (!box) { return; }
    box.innerHTML = ''; HOME.rowEls = [];
    for (var r = 0; r < HOME.rows.length; r++) {
      var row = HOME.rows[r], e = el('div', 'row'), s = el('div', 'rowS'), inner = el('div', 'rowI');
      e.appendChild(el('div', 'rowT', esc(row.t))); s.appendChild(inner); e.appendChild(s); box.appendChild(e);
      (function (r) {
        row.pool = new Pool(inner, false, function (cd) {
          pointable(cd, function () { HOME.r = r; HOME.cols[r] = cd._idx; HOME.active = true; homePaint(true); }, function () { openItem(HOME.rows[r].items[cd._idx]); });
        });
      }(r));
      row.cards = {}; row.shown = -1;
      row.inner = inner; HOME.rowEls.push(e);
    }
    homePaint();
  }
  function homePaint(fromPtr) {
    var R = HOME.rows, rr = rem(), i, r, c, row;
    if (HOME.heroBtns) { for (i = 0; i < HOME.heroBtns.length; i++) { cls(HOME.heroBtns[i], 'f', HOME.active && HOME.r === -1 && i === HOME.hb); } }
    var rowsEl = $('rows'); if (!rowsEl) { return; }
    var y = HOME.r <= 0 ? 0 : -(HOME.r * 16.6 + 13.5) * rr;
    if (!fromPtr) { tf(rowsEl, 0, y); }
    $('hero').style.opacity = HOME.r >= 1 ? '0.35' : '1'; $('heroTx').style.opacity = HOME.r >= 1 ? '0' : '1';
    for (r = 0; r < R.length; r++) {
      row = R[r]; c = HOME.cols[r] || 0;
      var near = Math.abs(r - Math.max(0, HOME.r)) <= 2;
      if (HOME.rowEls && HOME.rowEls[r]) { HOME.rowEls[r].style.opacity = r < HOME.r ? '0' : '1'; }
      var first = Math.max(0, Math.min(c - 3, row.items.length - 9));
      if (!fromPtr || r !== HOME.r) { tf(row.inner, -first * 9.3 * rr, 0); }
      /* solo las filas cercanas tienen tarjetas; cada una usa unas 12 tarjetas fijas que se reciclan */
      if (near && row.shown !== first) {
        row.shown = first;
        (function (row) {
          row.cards = row.pool.show(Math.max(0, first - 1), Math.min(row.items.length, first + 11), function (cd, i) { cd.style.left = (i * 9.3 * rr) + 'px'; },
            function (cd, i) { var it = row.items[i]; slotFill(cd, it, row.cont || it.k === 'movie' ? histPos(it) : null); });
        }(row));
      }
      for (i in row.cards) { if (row.cards.hasOwnProperty(i)) { cls(row.cards[i], 'f', HOME.active && r === HOME.r && +i === c); } }
    }
  }
  /* tarjeta elegida: película o serie → ficha; capítulo de "Continuar viendo" → sigue viendo; canal → en vivo */
  function openItem(it) {
    if (!it) { return; }
    if (it.k === 'live') { playLive(it, null); return; }
    if (it.k === 'ep') { withSubs(it, function () { playVod(it, null, true); }); return; }
    openDetail(it);
  }
  function playFromCard(it) {
    if (it.k === 'series') { openDetail(it, true); return; }
    playVod(it, null, true);
  }

  /* ---------- Películas / Series: categorías + cuadrícula ---------- */
  function catalogView(kind, vid) {
    var V = { kind: kind, zone: 'cats', loadT: 0, cur: '' };
    V.el = function () { return $(vid); };
    V.build = function () {
      var v = $(vid);
      v.innerHTML = '<div class="cats"></div><div class="grid"></div><div class="gridH"></div><div class="empty hide"></div>';
      var catsBox = v.querySelector('.cats'), gridBox = v.querySelector('.grid');
      V.gridH = v.querySelector('.gridH'); V.empty = v.querySelector('.empty');
      V.grid = new Grid(gridBox, function (it) { openItem(it); });
      V.grid.onPtr = function () { V.zone = 'grid'; V.cl.active = false; V.cl.focusPaint(); };
      V.cl = new VList(catsBox, 2.9, function (c) { return el('div', 'ct ell', esc(c.name)); }, function (c, i) { V.pick(i, true); }, function (c, i) { V.later(i); });
      V.cl.onPtr = function () { V.zone = 'cats'; V.grid.active = false; V.grid.focusPaint(); };
      V.gridH.innerHTML = 'Cargando categorías…';
      cats(kind, function (e, cl) {
        if (!cl.length) { V.gridH.innerHTML = e ? 'No se pudo cargar (' + esc(e) + ')' : 'No hay categorías.'; return; }
        V.cats = cl; V.cl.set(cl, 0); V.pick(0, false);
      });
    };
    V.later = function (i) { clearTimeout(V.loadT); V.loadT = setTimeout(function () { V.pick(i, false); }, 350); };
    V.pick = function (i, enter) {
      clearTimeout(V.loadT);
      var c = V.cats && V.cats[i]; if (!c) { return; }
      V.cl.sel = i; V.cl.focusPaint();
      if (V.cur === c.id && V.grid.list.length) { if (enter) { V.zone = 'grid'; V.paintZone(); } return; }
      if (V.cur === c.id && V.busy === c.id) { V.wantGrid = V.wantGrid || enter; return; }   /* ya se está cargando */
      if (V.cur !== c.id) { cancelKey(V.req); }
      V.cur = c.id; V.busy = c.id; V.wantGrid = enter; V.gridH.innerHTML = 'Cargando ' + esc(c.name) + '…'; cls(V.empty, 'hide', true); V.grid.set([]);
      V.req = items(kind, c.id, function (e, list) {
        if (V.busy === c.id) { V.busy = null; }
        if (V.cur !== c.id) { return; }
        enter = enter || V.wantGrid;
        V.gridH.innerHTML = '';
        if (!list.length) { V.empty.innerHTML = e ? 'No se pudo cargar esta categoría (' + esc(e) + ').' : 'Esta categoría está vacía.'; cls(V.empty, 'hide', false); return; }
        V.grid.set(list);
        if (enter) { V.zone = 'grid'; }
        V.paintZone();
      });
    };
    V.paintZone = function () { V.cl.active = MAIN.zone === 'view' && V.zone === 'cats'; V.grid.active = MAIN.zone === 'view' && V.zone === 'grid'; V.cl.focusPaint(); V.grid.focusPaint(); };
    V.show = function () { if (V.grid) { V.grid.metrics(); } };
    V.refresh = function () { if (V.grid && V.grid.list.length) { V.grid.redraw(); } };
    V.blur = function () { if (V.cl) { V.cl.active = false; V.grid.active = false; V.cl.focusPaint(); V.grid.focusPaint(); } };
    V.focusIn = function () { if (!V.cl) { return; } V.paintZone(); };
    V.key = function (k) {
      if (!V.cl) { return k === KEY.U ? 'up' : ''; }
      if (V.zone === 'cats') {
        if (k === KEY.R || k === KEY.OK) { if (k === KEY.OK || V.grid.list.length) { V.pick(V.cl.f, true); } return ''; }
        var r = V.cl.key(k); if (r === 'up') { return 'up'; } return '';
      }
      var g = V.grid.key(k);
      if (g === 'left') { V.zone = 'cats'; V.paintZone(); }
      else if (g === 'up') { return 'up'; }
      return '';
    };
    V.back = function () { if (V.zone === 'grid') { V.zone = 'cats'; V.paintZone(); return true; } return false; };
    return V;
  }
  VIEWS.movie = catalogView('movie', 'vMovie');
  VIEWS.series = catalogView('series', 'vSeries');

  /* ---------- TV en vivo ---------- */
  var LIVE = { zone: 'cats', list: [], cur: '', catIdx: 0 };
  VIEWS.live = {
    el: function () { return $('vLive'); },
    build: function () {
      var v = $('vLive');
      v.innerHTML = '<div class="cats"></div><div class="chs"></div><div class="liveSide"></div><div class="empty hide"></div>';
      LIVE.side = v.querySelector('.liveSide'); LIVE.empty = v.querySelector('.empty');
      LIVE.cl = new VList(v.querySelector('.cats'), 2.9, function (c) { return el('div', 'ct ell', esc(c.name)); }, function (c, i) { livePick(i, true); }, function (c, i) { clearTimeout(LIVE.t); LIVE.t = setTimeout(function () { livePick(i, false); }, 350); });
      LIVE.cl.onPtr = function () { LIVE.zone = 'cats'; livePaint(); };
      LIVE.ch = new VList(v.querySelector('.chs'), 4.6, function (c, i) {
        var r = el('div', 'ch'); var lg = el('div', 'chL'); r.appendChild(lg); r.appendChild(el('div', 'chN ell', esc((i + 1) + '   ' + c.name)));
        if (c.img) { bg(lg, c.img); } return r;
      }, function (c, i) { playLive(c, LIVE.list, i); }, function (c) { LIVE.side.innerHTML = '<b>' + esc(c.name) + '</b>OK para ver en pantalla completa.<br>Durante el canal: ▲ ▼ cambian de canal.'; });
      LIVE.ch.onPtr = function () { LIVE.zone = 'ch'; livePaint(); };
      LIVE.side.innerHTML = 'Cargando canales…';
      cats('live', function (e, cl) {
        var fv = [], f = favs(), i;
        for (i = 0; i < f.length; i++) { if (f[i].k === 'live') { fv.push(f[i]); } }
        LIVE.cats = (fv.length ? [{ id: '#fav', name: '★ Mis canales' }] : []).concat(cl).concat(cl.length ? [{ id: '', name: 'Todos los canales' }] : []);
        if (!cl.length) { LIVE.side.innerHTML = e ? 'No se pudieron cargar los canales (' + esc(e) + ').' : 'Tu lista no tiene canales.'; return; }
        LIVE.cl.set(LIVE.cats, 0); livePick(0, false);
      });
    },
    show: function () { },
    blur: function () { if (LIVE.cl) { LIVE.cl.active = false; LIVE.ch.active = false; LIVE.cl.focusPaint(); LIVE.ch.focusPaint(); } },
    focusIn: function () { livePaint(); },
    key: function (k) {
      if (!LIVE.cl) { return k === KEY.U ? 'up' : ''; }
      if (LIVE.zone === 'cats') {
        if (k === KEY.R || k === KEY.OK) { livePick(LIVE.cl.f, true); return ''; }
        return LIVE.cl.key(k) === 'up' ? 'up' : '';
      }
      var r = LIVE.ch.key(k);
      if (r === 'left') { LIVE.zone = 'cats'; livePaint(); }
      else if (r === 'up') { return 'up'; }
      return '';
    },
    back: function () { if (LIVE.zone === 'ch') { LIVE.zone = 'cats'; livePaint(); return true; } return false; }
  };
  function livePaint() {
    if (!LIVE.cl) { return; }
    LIVE.cl.active = MAIN.zone === 'view' && LIVE.zone === 'cats'; LIVE.ch.active = MAIN.zone === 'view' && LIVE.zone === 'ch';
    LIVE.cl.focusPaint(); LIVE.ch.focusPaint();
  }
  function livePick(i, enter) {
    clearTimeout(LIVE.t);
    var c = LIVE.cats[i]; if (!c) { return; }
    LIVE.cl.sel = i; LIVE.cl.focusPaint();
    if (LIVE.cur === c.id && LIVE.list.length) { if (enter) { LIVE.zone = 'ch'; livePaint(); } return; }
    if (LIVE.cur === c.id && LIVE.busy === c.id) { LIVE.wantCh = LIVE.wantCh || enter; return; }   /* ya se está cargando */
    if (LIVE.cur !== c.id) { cancelKey(LIVE.req); }
    LIVE.busy = c.id; LIVE.wantCh = enter;
    LIVE.cur = c.id; cls(LIVE.empty, 'hide', true); LIVE.ch.set([]); LIVE.side.innerHTML = 'Cargando ' + esc(c.name) + '…';
    function got(list) {
      if (LIVE.busy === c.id) { LIVE.busy = null; }
      if (LIVE.cur !== c.id) { return; }
      enter = enter || LIVE.wantCh;
      LIVE.list = list; LIVE.ch.set(list, 0);
      LIVE.side.innerHTML = list.length ? '<b>' + esc(c.name) + '</b>' + list.length + ' canales' : 'No hay canales en esta categoría.';
      if (enter && list.length) { LIVE.zone = 'ch'; }
      livePaint();
    }
    if (c.id === '#fav') { var f = favs(), o = []; for (var j = 0; j < f.length; j++) { if (f[j].k === 'live') { o.push(f[j]); } } got(o); return; }
    LIVE.req = items('live', c.id, function (e, list) { if (e && !list.length && LIVE.cur === c.id) { LIVE.busy = null; LIVE.side.innerHTML = 'No se pudo cargar (' + esc(e) + ').'; return; } got(list); });
  }

  /* ---------- Mi lista ---------- */
  VIEWS.fav = {
    el: function () { return $('vFav'); },
    build: function () {
      $('vFav').innerHTML = '<div class="grid" style="left:3.2rem"></div><div class="gridH" style="left:3.2rem"></div>';
      VIEWS.fav.g = new Grid($('vFav').querySelector('.grid'), function (it) { openItem(it); });
      VIEWS.fav.h = $('vFav').querySelector('.gridH');
    },
    show: function () { this.fill(); },
    refresh: function () { this.fill(); },
    fill: function () {
      var f = favs(); this.g.metrics(); var keep = this.g.f; this.g.set(f); this.g.f = Math.min(keep, Math.max(0, f.length - 1)); this.g.redraw();
      this.h.innerHTML = f.length ? '' : 'Todavía no agregaste nada. En la ficha de una película o serie elige «Mi lista».';
      this.h.style.top = f.length ? '6.2rem' : '9rem';
    },
    blur: function () { this.g.active = false; this.g.focusPaint(); },
    focusIn: function () { this.g.active = true; this.g.focusPaint(); },
    key: function (k) { return this.g.key(k) === 'up' ? 'up' : ''; }
  };

  /* ---------- Buscar (teclado propio en pantalla) ---------- */
  var SR = { q: '', zone: 'kb', kf: 0, keys: [], t: 0, all: null };
  VIEWS.search = {
    el: function () { return $('vSearch'); },
    build: function () {
      var v = $('vSearch');
      v.innerHTML = '<div id="kb"><div id="kbIn" class="ph">Escribe un título</div><div id="kbK"></div></div><div id="srch"><div class="grid"></div><div class="gridH"></div><div class="empty hide"></div></div>';
      var ks = 'abcdefghijklmnñopqrstuvwxyz1234567890'.split(''), box = $('kbK');
      ks.push('␣'); ks.push('⌫'); ks.push('Borrar');
      SR.keys = [];
      for (var i = 0; i < ks.length; i++) {
        (function (i) {
          var e = el('div', 'k' + (ks[i] === 'Borrar' ? ' wd' : ''), ks[i] === '␣' ? 'Espacio' : esc(ks[i]));
          if (ks[i] === '␣') { e.className = 'k wd'; }
          pointable(e, function () { SR.zone = 'kb'; SR.kf = i; srPaint(); }, function () { srPress(ks[i]); });
          e._k = ks[i]; box.appendChild(e); SR.keys.push(e);
        }(i));
      }
      SR.grid = new Grid(v.querySelector('#srch .grid'), function (it) { openItem(it); });
      SR.grid.onPtr = function () { SR.zone = 'res'; srPaint(); };
      SR.h = v.querySelector('#srch .gridH'); SR.empty = v.querySelector('#srch .empty');
      SR.h.innerHTML = 'Busca películas, series y canales de tu lista.';
    },
    show: function () { if (SR.grid) { SR.grid.metrics(); } },
    blur: function () { SR.active = false; srPaint(); },
    focusIn: function () { SR.active = true; srPaint(); },
    key: function (k) {
      if (SR.zone === 'res') {
        var g = SR.grid.key(k);
        if (g === 'left') { SR.zone = 'kb'; srPaint(); } else if (g === 'up') { return 'up'; }
        return '';
      }
      var cols = 7, n = SR.keys.length, f = SR.kf;
      if (k === KEY.L) { if (f % cols > 0) { f--; } }
      else if (k === KEY.R) { if (f % cols < cols - 1 && f < n - 1) { f++; } else if (SR.grid.list.length) { SR.zone = 'res'; srPaint(); return ''; } }
      else if (k === KEY.U) { if (f < cols) { return 'up'; } f -= cols; }
      else if (k === KEY.D) { f = Math.min(n - 1, f + cols); }
      else if (k === KEY.OK) { srPress(SR.keys[f]._k); return ''; }
      else if (k >= 48 && k <= 57) { srPress(String(k - 48)); return ''; }
      else if (k >= 65 && k <= 90) { srPress(String.fromCharCode(k + 32)); return ''; }
      SR.kf = f; srPaint(); return '';
    }
  };
  function srPaint() {
    for (var i = 0; i < SR.keys.length; i++) { cls(SR.keys[i], 'f', SR.active !== false && MAIN.zone === 'view' && SR.zone === 'kb' && i === SR.kf); }
    if (SR.grid) { SR.grid.active = MAIN.zone === 'view' && SR.zone === 'res'; SR.grid.focusPaint(); }
    var inp = $('kbIn'); inp.innerHTML = SR.q ? esc(SR.q) + '<span style="color:#e50914">|</span>' : 'Escribe un título'; cls(inp, 'ph', !SR.q);
  }
  function srPress(ch) {
    if (ch === '⌫') { SR.q = SR.q.slice(0, -1); } else if (ch === 'Borrar') { SR.q = ''; } else if (ch === '␣') { if (SR.q && SR.q.slice(-1) !== ' ') { SR.q += ' '; } } else if (SR.q.length < 40) { SR.q += ch; }
    srPaint(); clearTimeout(SR.t); SR.t = setTimeout(srRun, 500);
  }
  function fold(s) { return String(s || '').toLowerCase().replace(/[áàä]/g, 'a').replace(/[éèë]/g, 'e').replace(/[íìï]/g, 'i').replace(/[óòö]/g, 'o').replace(/[úùü]/g, 'u'); }
  function srRun() {
    var q = fold(SR.q).replace(/^\s+|\s+$/g, '');
    if (q.length < 2) { SR.grid.set([]); SR.h.innerHTML = q ? 'Escribe al menos 2 letras.' : 'Busca películas, series y canales de tu lista.'; cls(SR.empty, 'hide', true); return; }
    var kinds = ['movie', 'series', 'live'], got = 0, res = { movie: [], series: [], live: [] };
    SR.h.innerHTML = 'Buscando «' + esc(SR.q) + '»… (la primera vez tarda un poco)';
    var mine = q;
    for (var i = 0; i < kinds.length; i++) {
      (function (kind) {
        items(kind, '', function (e, list) {
          if (fold(SR.q).replace(/^\s+|\s+$/g, '') !== mine) { return; }
          var o = [], words = mine.split(' ');
          for (var j = 0; j < list.length && o.length < 60; j++) {
            var n = fold(list[j].name), ok = true;
            for (var w = 0; w < words.length; w++) { if (words[w] && n.indexOf(words[w]) < 0) { ok = false; break; } }
            if (ok) { o.push(list[j]); }
          }
          res[kind] = o;
          if (++got === kinds.length) {
            var all = res.movie.concat(res.series).concat(res.live);
            SR.grid.set(all); srPaint();
            SR.h.innerHTML = all.length ? all.length + ' resultado' + (all.length > 1 ? 's' : '') + ' para «' + esc(SR.q) + '»' : '';
            SR.empty.innerHTML = 'No encontré «' + esc(SR.q) + '» en tu lista.'; cls(SR.empty, 'hide', !!all.length);
          }
        });
      }(kinds[i]));
    }
  }

  /* ---------- Ajustes ---------- */
  var SET = { f: 0, els: [] };
  VIEWS.set = {
    el: function () { return $('vSet'); },
    build: function () { },
    show: function () { setBuild(); },
    refresh: function () { setBuild(); },
    blur: function () { SET.active = false; setPaint(); },
    focusIn: function () { SET.active = true; setPaint(); },
    key: function (k) {
      if (k === KEY.U) { if (SET.f === 0) { return 'up'; } SET.f--; }
      else if (k === KEY.D) { if (SET.f < SET.opts.length - 1) { SET.f++; } }
      else if (k === KEY.OK) { SET.opts[SET.f].ok(); return ''; }
      setPaint(); return '';
    }
  };
  function setBuild() {
    var fmt = store.get('v4_livefmt_' + SRC, '');
    SET.opts = [
      { t: 'Lista IPTV', v: acct ? acctLabel(acct) : '', ok: acctMenu },
      { t: 'Formato de los canales', v: fmt === 'ts' ? 'TS' : fmt === 'm3u8' ? 'HLS (m3u8)' : 'Automático', ok: function () {
        pop('Formato de los canales', 'Si los canales no abren, prueba el otro formato.', [
          { t: 'Automático', sel: !fmt, ok: function () { store.del('v4_livefmt_' + SRC); setBuild(); } },
          { t: 'HLS (m3u8)', sel: fmt === 'm3u8', ok: function () { store.set('v4_livefmt_' + SRC, 'm3u8'); setBuild(); } },
          { t: 'TS', sel: fmt === 'ts', ok: function () { store.set('v4_livefmt_' + SRC, 'ts'); setBuild(); } }]);
      } },
      { t: 'Modo ligero (webOS 2)', v: (store.get('v4_w2', '') === 'on' ? 'Activado' : store.get('v4_w2', '') === 'off' ? 'Desactivado' : 'Automático · ' + (W2AUTO ? 'activo' : 'apagado')), ok: function () {
        var m = store.get('v4_w2', '');
        pop('Modo ligero (webOS 2)', 'Para TVs con el navegador Chrome 38: arranque con colchón, saltos más seguros, catálogo sin animaciones y carátulas más livianas. En TVs más nuevas no hace falta.', [
          { t: 'Automático (esta TV: ' + (W2AUTO ? 'sí' : 'no') + ')', sel: !m, ok: function () { store.del('v4_w2'); w2Detect(); resetViews(); setBuild(); } },
          { t: 'Activado', sel: m === 'on', ok: function () { store.set('v4_w2', 'on'); w2Detect(); resetViews(); setBuild(); } },
          { t: 'Desactivado', sel: m === 'off', ok: function () { store.set('v4_w2', 'off'); w2Detect(); resetViews(); setBuild(); } }]);
      } }
    ].concat(esWebOS2 ? [
      { t: 'Reproductor de películas', v: store.get('v4_vodp', 'tv') === 'app' ? 'Interno de la app' : 'Nativo de TV', ok: function () {
        var m = store.get('v4_vodp', 'tv');
        pop('Reproductor de películas', 'Películas y series. «Nativo de TV» abre el reproductor de LG: adelanta las películas 4K al instante sin volver a 0:00 y maneja sus propios idiomas y subtítulos. Los canales en vivo siempre van en la app.', [
          { t: 'Nativo de TV (Recomendado para 4K)', sel: m !== 'app', ok: function () { store.del('v4_vodp'); setBuild(); } },
          { t: 'Interno de la app', sel: m === 'app', ok: function () { store.set('v4_vodp', 'app'); setBuild(); } }]);
      } }] : []).concat([
      { t: 'Borrar «Continuar viendo»', v: '', ok: function () { pop('¿Borrar «Continuar viendo»?', 'Se olvida por dónde ibas en cada película y serie de esta lista.', [{ t: 'Borrar', ok: function () { store.del('v4_h_' + SRC); toast('Listo'); } }, { t: 'Cancelar' }], { f: 1 }); } },
      { t: 'Buscar actualizaciones', v: 'Versión ' + VERSION, ok: function () { checkUpdate(true); } },
      { t: 'Versión de fábrica', v: (window.RT_FAB || VERSION === FAB_VER ? 'En uso · ' : 'Volver a la ') + FAB_VER, ok: fabMenu },
      { t: 'Acerca de YarcoTV', v: '', ok: function () {
        pop('YarcoTV ' + VERSION, 'Tu lista IPTV en tu TV LG. Los videos se reproducen directo con el reproductor de la TV. El contenido para adultos está siempre oculto.' +
          '\nTV: ' + (DEV.model ? DEV.model + ' · ' : '') + (DEV.sdk ? 'webOS ' + DEV.sdk : OLDWK ? 'webOS 1/2' : CHROME ? 'navegador Chrome ' + CHROME : 'desconocida'), [{ t: 'Cerrar' }]);
      } }]);
    var L = $('vSet'); L.innerHTML = '<div class="setL"></div>'; var box = L.firstChild; SET.els = [];
    for (var i = 0; i < SET.opts.length; i++) {
      (function (i) {
        var o = SET.opts[i], e = el('div', 'st', esc(o.t) + '<span class="v ell">' + esc(o.v) + '</span>');
        pointable(e, function () { SET.f = i; SET.active = true; setPaint(); }, function () { o.ok(); });
        box.appendChild(e); SET.els.push(e);
      }(i));
    }
    SET.f = Math.min(SET.f, SET.opts.length - 1); setPaint();
  }
  function setPaint() { for (var i = 0; i < SET.els.length; i++) { cls(SET.els[i], 'f', SET.active && MAIN.zone === 'view' && i === SET.f); } }
  function acctMenu() {
    var o = [{ t: 'TUS LISTAS', hd: true }], i;
    for (i = 0; i < accts.length; i++) {
      (function (a) { o.push({ t: acctLabel(a), sel: acct && a.host === acct.host && a.user === acct.user, ok: function () { switchAcct(a); } }); }(accts[i]));
    }
    o.push({ t: '＋ Agregar otra lista', ok: function () { showScreen(LOGIN, { back: true }); } });
    if (accts.length > 1) { o.push({ t: 'Quitar una lista…', ok: removeAcctMenu }); }
    pop('Lista IPTV', 'Elige qué lista ver.', o);
  }
  function removeAcctMenu() {
    var o = [];
    for (var i = 0; i < accts.length; i++) {
      (function (a, i) { o.push({ t: acctLabel(a), ok: function () { accts.splice(i, 1); store.set('tl_accts', accts); toast('Lista quitada'); if (acct && a.host === acct.host && a.user === acct.user) { switchAcct(accts[0]); } else { setBuild(); } } }); }(accts[i], i));
    }
    pop('¿Qué lista quitar?', '', o);
  }
  function switchAcct(a) {
    toast('Conectando con ' + acctLabel(a) + '…', 20000);
    login(a, function () { toast('Lista cambiada'); resetViews(); openView(0); }, function (e) { toast(e, 6000); });
  }
  function resetViews() {
    for (var k in VIEWS) { if (VIEWS.hasOwnProperty(k)) { VIEWS[k].built = false; var e = VIEWS[k].el(); if (e) { e.innerHTML = ''; } } }
    HOME.rows = []; HOME.catRows = null; LIVE.cl = null; LIVE.cur = ''; LIVE.list = []; SR.q = ''; SR.grid = null;
  }
