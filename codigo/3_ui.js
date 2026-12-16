
  /* ================= pantallas y teclas ================= */
  var SCR = null, PREV = [];
  function showScreen(s, arg) {
    if (SCR && SCR.leave) { SCR.leave(); }
    var all = document.querySelectorAll('.scr');
    for (var i = 0; i < all.length; i++) { cls(all[i], 'on', false); }
    SCR = s; cls(s.el, 'on', true);
    if (s.enter) { s.enter(arg); }
  }
  /* Magic Remote: lo que está bajo la flecha toma el foco, el clic lo activa */
  function pointable(e, onFocus, onOk) { e._pf = onFocus; e._po = onOk; return e; }
  function findUp(e, p) { while (e && e !== document.body) { if (e[p]) { return e; } e = e.parentNode; } return null; }
  var PTR = false;
  function ptr(on) { if (PTR === on) { return; } PTR = on; cls($('app'), 'ptr', on); }

  /* ---------- ventana de opciones ---------- */
  var POP = null;
  function pop(title, sub, opts, conf) {
    conf = conf || {};
    var box = $('pop'); cls(box, 'on', true);
    $('popT').innerHTML = esc(title); $('popS').innerHTML = esc(sub || ''); cls($('popS'), 'hide', !sub);
    var li = $('popLI'); li.innerHTML = '';
    var P = { opts: opts, f: 0, els: [], back: conf.back, keep: conf.keep };
    for (var i = 0; i < opts.length; i++) {
      (function (o, i) {
        var e = el('div', 'po' + (o.hd ? ' hd' : '') + (o.sel ? ' sel' : ''), esc(o.t));
        if (!o.hd) { pointable(e, function () { P.f = i; popPaint(); }, function () { popPick(i); }); }
        li.appendChild(e); P.els.push(e);
      }(opts[i], i));
    }
    var first = conf.f != null ? conf.f : -1;
    if (first < 0) { for (i = 0; i < opts.length; i++) { if (opts[i].sel && !opts[i].hd) { first = i; break; } } }
    if (first < 0) { for (i = 0; i < opts.length; i++) { if (!opts[i].hd) { first = i; break; } } }
    P.f = Math.max(0, first);
    POP = P;
    var maxRows = 9, h = 3.3 * rem();
    $('popL').style.height = (Math.min(opts.length, maxRows) * h) + 'px';
    popPaint();
    /* centrado medido (en webOS 2 el centrado con translate falla) */
    var b = $('popBox'); b.style.marginTop = -Math.round(b.offsetHeight / 2) + 'px';
  }
  function popPaint() {
    var P = POP; if (!P) { return; }
    for (var i = 0; i < P.els.length; i++) { cls(P.els[i], 'f', i === P.f); }
    var h = 3.3 * rem(), vis = 9, top = Math.max(0, Math.min(P.f - 4, P.els.length - vis));
    tf($('popLI'), 0, -top * h);
  }
  function popClose() { POP = null; cls($('pop'), 'on', false); }
  function popPick(i) {
    var P = POP, o = P && P.opts[i]; if (!o || o.hd) { return; }
    if (!P.keep && !o.keep) { popClose(); }
    if (o.ok) { o.ok(); }
  }
  function popKey(k) {
    var P = POP, n = P.opts.length, j;
    if (k === KEY.U || k === KEY.D) {
      j = P.f; do { j += k === KEY.U ? -1 : 1; } while (j >= 0 && j < n && P.opts[j].hd);
      if (j >= 0 && j < n) { P.f = j; popPaint(); }
    } else if (k === KEY.OK) { popPick(P.f); }
    else if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { var b = P.back; popClose(); if (b) { b(); } }
    return true;
  }

  /* ---------- tarjetas ---------- */
  function cardFor(it, wide) {
    var c = el('div', 'cd' + (wide ? ' wide' : ''));
    var im = el('div', 'cdI'); c.appendChild(im);
    c.appendChild(el('div', 'cdN', esc(it.k === 'ep' ? (it.sname || '') + ' T' + it.season + ':E' + it.num : it.name)));
    c._img = small((it.k === 'ep' ? (it.simg || it.img) : it.img) || '');
    c._im = im;
    return c;
  }
  /* ---------- tarjetas recicladas: un número fijo de elementos a los que solo se les cambian los datos ---------- */
  function slotNew(wide) {
    var c = el('div', 'cd' + (wide ? ' wide' : '')), im = el('div', 'cdI'), nm = el('div', 'cdN'), pr = el('div', 'cdP');
    pr.innerHTML = '<i></i>'; pr.style.display = 'none';
    c.appendChild(im); c.appendChild(nm); c.appendChild(pr);
    c._im = im; c._nm = nm; c._pr = pr; c._idx = -1; c._url = null; c._name = null;
    return c;
  }
  /* modo ligero: al mantener la flecha no se decodifican carátulas que pasan de largo */
  var IMGQ = [], IMGT = 0;
  function imgLater(c) {
    IMGQ.push(c); clearTimeout(IMGT);
    IMGT = setTimeout(function () {
      var q = IMGQ; IMGQ = [];
      for (var i = 0; i < q.length; i++) { var e = q[i]; if (e._url && e._idx >= 0 && e._shown !== e._url) { e._shown = e._url; bg(e._im, e._url); cls(e, 'img', true); } }
    }, 180);
  }
  /* webOS 2: anular las carátulas en espera y, al volver del video, recargar las que se cortaron */
  var W2STOPPED = false;
  function imgCancel() { clearTimeout(IMGT); IMGQ = []; }
  function imgReload() {
    var a = document.querySelectorAll('.cdI, .epI, #hero, #detBg, #detPo');
    for (var i = 0; i < a.length; i++) {
      (function (e) { var b = e.style.backgroundImage; if (b && b !== 'none') { e.style.backgroundImage = 'none'; setTimeout(function () { e.style.backgroundImage = b; }, 0); } }(a[i]));
    }
  }
  function slotFill(c, it, prog) {
    var url = small((it.k === 'ep' ? (it.simg || it.img) : it.img) || ''), name = it.k === 'ep' ? (it.sname || '') + ' T' + it.season + ':E' + it.num : it.name;
    if (c._url !== url) {
      c._url = url;
      if (esWebOS2) { c._im.style.backgroundImage = ''; c._shown = ''; cls(c, 'img', false); imgLater(c); }
      else { bg(c._im, url); cls(c, 'img', !!url); }
    }
    if (c._name !== name) { c._name = name; c._nm.innerHTML = esc(name); }
    if (prog && prog.dur > 0 && prog.pos > 0) { c._pr.style.display = 'block'; c._pr.firstChild.style.width = Math.min(100, Math.round(prog.pos * 100 / prog.dur)) + '%'; }
    else if (c._pr.style.display !== 'none') { c._pr.style.display = 'none'; }
  }
  /* muestra los índices [from, to) reusando los elementos que ya existen */
  function Pool(parent, wide, bind) { this.p = parent; this.slots = []; this.wide = wide; this.bind = bind; this.map = {}; }
  Pool.prototype.show = function (from, to, place, fill) {
    var used = {}, free = [], i, s;
    for (i = 0; i < this.slots.length; i++) { s = this.slots[i]; if (s._idx >= from && s._idx < to && !used[s._idx]) { used[s._idx] = s; } else { free.push(s); } }
    for (i = from; i < to; i++) {
      if (used[i]) { continue; }
      s = free.pop();
      if (!s) { s = slotNew(this.wide); this.bind(s); this.p.appendChild(s); this.slots.push(s); }
      s._idx = i; place(s, i); fill(s, i); if (s.style.display === 'none') { s.style.display = ''; } used[i] = s;
    }
    for (i = 0; i < free.length; i++) { free[i]._idx = -1; free[i].style.display = 'none'; cls(free[i], 'f', false); }
    this.map = used; return used;
  };
  Pool.prototype.clear = function () { for (var i = 0; i < this.slots.length; i++) { this.slots[i]._idx = -1; this.slots[i].style.display = 'none'; } this.map = {}; };
  function cardImg(c) { if (c && !c._set) { c._set = true; if (c._img) { bg(c._im, c._img); cls(c, 'img', true); } } }
  function cardProg(c, h) { if (h && h.dur > 0 && h.pos > 0) { var p = el('div', 'cdP'); p.innerHTML = '<i style="width:' + Math.min(100, Math.round(h.pos * 100 / h.dur)) + '%"></i>'; c.appendChild(p); } }

  /* ---------- cuadrícula con solo las filas visibles en pantalla (rápida con miles de títulos) ---------- */
  function Grid(box, onOk, onFocus) {
    var self = this;
    this.box = box; this.inner = el('div', 'gridI'); box.appendChild(this.inner);
    this.list = []; this.f = 0; this.cols = 7; this.onOk = onOk; this.onFocus = onFocus; this.cards = {}; this.active = false;
    this.pool = new Pool(this.inner, false, function (c) {
      pointable(c, function () { self.f = c._idx; self.active = true; self.focusPaint(); if (self.onPtr) { self.onPtr(); } }, function () { self.onOk(self.list[c._idx], c._idx); });
    });
  }
  Grid.prototype.metrics = function () { var r = rem(); this.cw = 10.2 * r; this.rh = 16 * r; this.cols = Math.max(1, Math.floor(((this.box.clientWidth ? this.box.clientWidth - 40 : 0) || 72 * r) / this.cw));   /* sin contar el aire de 20 px por lado */ };
  Grid.prototype.set = function (list) { this.list = list || []; this.f = 0; this.metrics(); this.pool.clear(); this.cards = {}; this.top = -1; this.paint(); };
  Grid.prototype.redraw = function () { this.pool.clear(); this.top = -1; this.paint(); };
  Grid.prototype.paint = function () {
    var r = Math.floor(this.f / this.cols), first = Math.max(0, r - 1), from = Math.max(0, first - 1) * this.cols,
      to = Math.min(this.list.length, (first + 4) * this.cols), self = this, rr = rem();
    if (this.top !== first) {
      this.top = first; tf(this.inner, 0, -first * this.rh);
      this.cards = this.pool.show(from, to, function (c, i) {
        var x = (i % self.cols) * self.cw, y = Math.floor(i / self.cols) * self.rh + 0.8 * rr;
        c.style.left = x + 'px'; c.style.top = y + 'px';
      }, function (c, i) { var it = self.list[i]; slotFill(c, it, it.k !== 'live' && it.k !== 'series' ? histPos(it) : null); });
    }
    this.focusPaint();
  };
  Grid.prototype.focusPaint = function () {
    for (var k in this.cards) { if (this.cards.hasOwnProperty(k)) { cls(this.cards[k], 'f', this.active && +k === this.f); } }
    if (this.onFocus && this.list[this.f]) { this.onFocus(this.list[this.f]); }
  };
  /* devuelve 'up' o 'left' si la flecha sale de la cuadrícula */
  Grid.prototype.key = function (k) {
    var n = this.list.length, c = this.cols, f = this.f;
    if (!n) { return k === KEY.U ? 'up' : k === KEY.L ? 'left' : ''; }
    if (k === KEY.L) { if (f % c === 0) { return 'left'; } f--; }
    else if (k === KEY.R) { if (f % c === c - 1 || f === n - 1) { return ''; } f++; }
    else if (k === KEY.U) { if (f < c) { return 'up'; } f -= c; }
    else if (k === KEY.D) { if (f + c < n) { f += c; } else if (Math.floor(f / c) < Math.floor((n - 1) / c)) { f = n - 1; } else { return ''; } }
    else if (k === KEY.OK) { this.onOk(this.list[f], f); return ''; }
    else { return ''; }
    this.f = f; this.paint(); return '';
  };

  /* ---------- lista vertical con solo las filas visibles (canales, categorías) ---------- */
  function VList(box, rowRem, make, onOk, onFocus) {
    this.box = box; this.inner = el('div', box.className === 'cats' ? 'catsI' : 'chsI'); box.appendChild(this.inner);
    this.rowRem = rowRem; this.make = make; this.onOk = onOk; this.onFocus = onFocus; this.list = []; this.f = 0; this.sel = -1; this.active = false; this.rows = {};
  }
  VList.prototype.set = function (list, f) { this.list = list || []; this.f = Math.max(0, Math.min(f || 0, this.list.length - 1)); for (var k in this.rows) { if (this.rows.hasOwnProperty(k)) { this.rows[k].style.display = 'none'; (this.free || (this.free = [])).push(this.rows[k]); } } this.rows = {}; this.first = -1; this.paint(); };
  VList.prototype.paint = function () {
    var rh = this.rowRem * rem(), vis = Math.max(3, Math.floor((this.box.offsetHeight || 40 * rem()) / rh)), first = Math.max(0, Math.min(this.f - Math.floor(vis / 2), this.list.length - vis)),
      from = Math.max(0, first - 2), to = Math.min(this.list.length, first + vis + 2), k, i, r, self = this;
    if (first !== this.first) {
      this.first = first; tf(this.inner, 0, -first * rh);
      /* filas recicladas: las que salen de pantalla se reusan para las que entran (solo cambia su contenido) */
      var free = this.free || (this.free = []);
      for (k in this.rows) { if (this.rows.hasOwnProperty(k) && (+k < from || +k >= to)) { this.rows[k].style.display = 'none'; free.push(this.rows[k]); delete this.rows[k]; } }
      for (i = from; i < to; i++) {
        if (this.rows[i]) { continue; }
        var src = this.make(this.list[i], i);
        r = free.pop();
        if (!r) {
          r = el('div', ''); r.style.position = 'absolute'; r.style.left = '0'; r.style.right = '0';
          (function (r) { pointable(r, function () { self.f = r._i; self.active = true; self.focusPaint(); if (self.onPtr) { self.onPtr(); } }, function () { self.onOk(self.list[r._i], r._i); }); }(r));
          this.inner.appendChild(r);
        }
        r._i = i; r.className = src.className; r.innerHTML = src.innerHTML; r.style.top = (i * rh) + 'px'; r.style.display = '';
        this.rows[i] = r;
      }
    }
    this.focusPaint();
  };
  VList.prototype.focusPaint = function () {
    for (var k in this.rows) { if (this.rows.hasOwnProperty(k)) { cls(this.rows[k], 'f', this.active && +k === this.f); cls(this.rows[k], 'sel', +k === this.sel); } }
    if (this.onFocus && this.list[this.f]) { this.onFocus(this.list[this.f], this.f); }
  };
  VList.prototype.key = function (k) {
    var n = this.list.length;
    if (k === KEY.U) { if (this.f <= 0) { return 'up'; } this.f--; }
    else if (k === KEY.D) { if (this.f >= n - 1) { return ''; } this.f++; }
    else if (k === KEY.CHU) { this.f = Math.max(0, this.f - 8); }
    else if (k === KEY.CHD) { this.f = Math.min(n - 1, this.f + 8); }
    else if (k === KEY.OK) { if (n) { this.onOk(this.list[this.f], this.f); } return ''; }
    else { return k === KEY.L ? 'left' : k === KEY.R ? 'right' : ''; }
    this.paint(); return '';
  };
