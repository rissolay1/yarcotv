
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
    if (!P.keep) { popClose(); }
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
    c._img = (it.k === 'ep' ? (it.simg || it.img) : it.img) || '';
    c._im = im;
    return c;
  }
  function cardImg(c) { if (c && !c._set) { c._set = true; if (c._img) { bg(c._im, c._img); cls(c, 'img', true); } } }
  function cardProg(c, h) { if (h && h.dur > 0 && h.pos > 0) { var p = el('div', 'cdP'); p.innerHTML = '<i style="width:' + Math.min(100, Math.round(h.pos * 100 / h.dur)) + '%"></i>'; c.appendChild(p); } }

  /* ---------- cuadrícula con solo las filas visibles en pantalla (rápida con miles de títulos) ---------- */
  function Grid(box, onOk, onFocus) {
    this.box = box; this.inner = el('div', 'gridI'); box.appendChild(this.inner);
    this.list = []; this.f = 0; this.cols = 7; this.onOk = onOk; this.onFocus = onFocus; this.cards = {}; this.active = false;
  }
  Grid.prototype.metrics = function () { var r = rem(); this.cw = 10.2 * r; this.rh = 16 * r; this.cols = Math.max(1, Math.floor((this.box.offsetWidth || 72 * r) / this.cw)); };
  Grid.prototype.set = function (list) { this.list = list || []; this.f = 0; this.metrics(); this.inner.innerHTML = ''; this.cards = {}; this.top = -1; this.paint(); };
  Grid.prototype.paint = function () {
    var r = Math.floor(this.f / this.cols), first = Math.max(0, r - 1), from = Math.max(0, first - 1) * this.cols,
      to = Math.min(this.list.length, (first + 4) * this.cols), k, i, c, self = this;
    if (this.top !== first) {
      this.top = first; tf(this.inner, 0, -first * this.rh);
      for (k in this.cards) { if (this.cards.hasOwnProperty(k) && (+k < from || +k >= to)) { this.inner.removeChild(this.cards[k]); delete this.cards[k]; } }
      for (i = from; i < to; i++) {
        if (this.cards[i]) { continue; }
        c = cardFor(this.list[i]);
        c.style.left = ((i % this.cols) * this.cw) + 'px'; c.style.top = (Math.floor(i / this.cols) * this.rh + 0.8 * rem()) + 'px';
        (function (i) { pointable(c, function () { self.f = i; self.active = true; self.focusPaint(); if (self.onPtr) { self.onPtr(); } }, function () { self.onOk(self.list[i], i); }); }(i));
        if (this.list[i].k !== 'live' && this.list[i].k !== 'series') { cardProg(c, histPos(this.list[i])); }
        this.inner.appendChild(c); this.cards[i] = c; cardImg(c);
      }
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
  VList.prototype.set = function (list, f) { this.list = list || []; this.f = Math.max(0, Math.min(f || 0, this.list.length - 1)); this.inner.innerHTML = ''; this.rows = {}; this.first = -1; this.paint(); };
  VList.prototype.paint = function () {
    var rh = this.rowRem * rem(), vis = Math.max(3, Math.floor((this.box.offsetHeight || 40 * rem()) / rh)), first = Math.max(0, Math.min(this.f - Math.floor(vis / 2), this.list.length - vis)),
      from = Math.max(0, first - 2), to = Math.min(this.list.length, first + vis + 2), k, i, r, self = this;
    if (first !== this.first) {
      this.first = first; tf(this.inner, 0, -first * rh);
      for (k in this.rows) { if (this.rows.hasOwnProperty(k) && (+k < from || +k >= to)) { this.inner.removeChild(this.rows[k]); delete this.rows[k]; } }
      for (i = from; i < to; i++) {
        if (this.rows[i]) { continue; }
        r = this.make(this.list[i], i); r.style.position = 'absolute'; r.style.left = '0'; r.style.right = '0'; r.style.top = (i * rh) + 'px';
        (function (i) { pointable(r, function () { self.f = i; self.active = true; self.focusPaint(); if (self.onPtr) { self.onPtr(); } }, function () { self.onOk(self.list[i], i); }); }(i));
        this.inner.appendChild(r); this.rows[i] = r;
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
