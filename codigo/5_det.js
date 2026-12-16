
  /* ================= ficha de película o serie ================= */
  var DET = { el: null, it: null, inf: null, zone: 'btns', bf: 0, sf: 0, ef: 0, btns: [], seasonEls: [], epEls: [] };
  function openDetail(it, autoplay) {
    DET.it = it; DET.inf = null; DET.zone = 'btns'; DET.bf = 0; DET.sf = 0; DET.ef = 0; DET.auto = !!autoplay;
    showScreen(DETS);
  }
  var DETS = {
    el: null,
    enter: function () {
      var it = DET.it;
      $('detTitle').innerHTML = esc(it.name); $('detMeta').innerHTML = ''; $('detPlot').innerHTML = 'Cargando…'; $('detCast').innerHTML = '';
      bg($('detPo'), it.img); bg($('detBg'), it.img); $('detBg').style.opacity = '0.35';
      $('detSeas').innerHTML = ''; $('detEps').innerHTML = ''; DET.seasonEls = []; DET.epEls = [];
      detButtons();
      var mine = it;
      var done = function (inf) {
        if (DET.it !== mine) { return; }
        DET.inf = inf;
        var meta = '';
        if (inf.rating && +inf.rating > 0) { meta += '<span class="r">★ ' + esc(inf.rating) + '</span>'; }
        if (inf.year) { meta += esc(inf.year) + '   '; }
        if (inf.dur) { meta += esc(String(inf.dur).replace(/^00:/, '')) + '   '; }
        if (inf.seasons) { meta += inf.seasons.length + ' temporada' + (inf.seasons.length === 1 ? '' : 's') + '   '; }
        if (inf.genre) { meta += esc(inf.genre); }
        $('detMeta').innerHTML = meta;
        $('detPlot').innerHTML = esc(inf.plot || 'Sin descripción.');
        $('detCast').innerHTML = (inf.cast ? 'Reparto: ' + esc(inf.cast) : '') + (inf.director ? '<br>Dirección: ' + esc(inf.director) : '');
        if (inf.back) { bg($('detBg'), inf.back); $('detBg').style.opacity = '1'; }
        if (inf.poster) { bg($('detPo'), inf.poster); }
        if (inf.ext && mine.k === 'movie') { mine.ext = inf.ext; }
        if (mine.k === 'series') {
          var last = seriesLast(mine);
          DET.sf = 0;
          if (last) { for (var s = 0; s < inf.seasons.length; s++) { if (inf.seasons[s].n === last.it.season) { DET.sf = s; } } }
          detSeasons(); detEpisodes(last ? last.it.id : null);
          if (DET.auto) { DET.auto = false; detPlayMain(); return; }
        }
        detButtons(); detPaint();
      };
      if (it.k === 'series') { seriesInfo(it, done); } else { vodInfo(it, done); }
      detPaint();
    },
    key: function (k) {
      if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { showScreen(MAIN); return; }
      var hasS = DET.seasonEls.length > 0, hasE = DET.epEls.length > 0;
      if (DET.zone === 'btns') {
        if (k === KEY.L) { DET.bf = Math.max(0, DET.bf - 1); }
        else if (k === KEY.R) { DET.bf = Math.min(DET.btns.length - 1, DET.bf + 1); }
        else if (k === KEY.D) { if (hasS) { DET.zone = 'seas'; } else if (hasE) { DET.zone = 'eps'; } }
        else if (k === KEY.OK) { if (DET.btns[DET.bf]) { DET.btns[DET.bf]._po(); } return; }
      } else if (DET.zone === 'seas') {
        if (k === KEY.L && DET.sf > 0) { DET.sf--; detSeasonPick(); }
        else if (k === KEY.R && DET.sf < DET.seasonEls.length - 1) { DET.sf++; detSeasonPick(); }
        else if (k === KEY.U) { DET.zone = 'btns'; }
        else if (k === KEY.D && hasE) { DET.zone = 'eps'; }
        else if (k === KEY.OK && hasE) { DET.zone = 'eps'; }
      } else if (DET.zone === 'eps') {
        if (k === KEY.L && DET.ef > 0) { DET.ef--; }
        else if (k === KEY.R && DET.ef < DET.epEls.length - 1) { DET.ef++; }
        else if (k === KEY.U) { DET.zone = hasS ? 'seas' : 'btns'; }
        else if (k === KEY.OK) { var ep = DET.eps[DET.ef]; if (ep) { playVod(ep, DET.it, true); } return; }
      }
      detPaint();
    }
  };
  function seriesLast(s) { var h = hist(); for (var i = 0; i < h.length; i++) { if (h[i].it.k === 'ep' && h[i].it.sid === s.id) { return h[i]; } } return null; }
  /* siguiente capítulo después de uno terminado */
  function nextEp(ep) {
    var inf = INFO['s' + ep.sid]; if (!inf) { return null; }
    for (var s = 0; s < inf.seasons.length; s++) {
      var L = inf.seasons[s].eps;
      for (var i = 0; i < L.length; i++) {
        if (L[i].id === ep.id) { if (i + 1 < L.length) { return L[i + 1]; } if (s + 1 < inf.seasons.length && inf.seasons[s + 1].eps.length) { return inf.seasons[s + 1].eps[0]; } return null; }
      }
    }
    return null;
  }
  function detPlayMain() {
    var it = DET.it;
    if (it.k === 'series') {
      var inf = DET.inf; if (!inf || !inf.seasons.length) { toast('Esta serie todavía no tiene capítulos.'); return; }
      var last = seriesLast(it), ep = null;
      if (last) { ep = last.done ? nextEp(last.it) || last.it : findEp(inf, last.it.id) || last.it; }
      if (!ep) { ep = inf.seasons[0].eps[0]; }
      playVod(ep, it, true);
    } else { playVod(it, null, true); }
  }
  function findEp(inf, id) { for (var s = 0; s < inf.seasons.length; s++) { for (var i = 0; i < inf.seasons[s].eps.length; i++) { if (inf.seasons[s].eps[i].id === id) { return inf.seasons[s].eps[i]; } } } return null; }
  function detButtons() {
    var it = DET.it, box = $('detBtns'); box.innerHTML = ''; DET.btns = [];
    var h = it.k === 'movie' ? histPos(it) : null, last = it.k === 'series' ? seriesLast(it) : null, label = 'Reproducir';
    if (h && h.pos > 30 && !h.done) { label = 'Continuar ' + clock(h.pos); }
    if (last) { label = (last.done ? 'Siguiente: ' : 'Continuar ') + 'T' + last.it.season + ':E' + last.it.num; }
    function add(txt, pri, fn) {
      var i = DET.btns.length, b = pointable(el('div', 'btn' + (pri ? ' pri' : ''), txt), function () { DET.zone = 'btns'; DET.bf = i; detPaint(); }, fn);
      box.appendChild(b); DET.btns.push(b);
    }
    add('<span class="ic">▶</span>' + esc(label), true, detPlayMain);
    if (h && h.pos > 30 && !h.done) { add('<span class="ic">↺</span>Desde el inicio', false, function () { playVod(it, null, false); }); }
    add(isFav(it) ? '✓ En Mi lista' : '＋ Mi lista', false, function () { var on = favToggle(it); toast(on ? 'Agregado a Mi lista' : 'Quitado de Mi lista'); detButtons(); detPaint(); });
    DET.bf = Math.min(DET.bf, DET.btns.length - 1);
  }
  function detSeasons() {
    var box = $('detSeas'), inf = DET.inf; box.innerHTML = ''; DET.seasonEls = [];
    for (var i = 0; i < inf.seasons.length; i++) {
      (function (i) {
        var e = pointable(el('div', 'sn', 'Temporada ' + inf.seasons[i].n), function () { DET.zone = 'seas'; if (DET.sf !== i) { DET.sf = i; detSeasonPick(); } detPaint(); }, function () { DET.zone = 'eps'; detPaint(); });
        box.appendChild(e); DET.seasonEls.push(e);
      }(i));
    }
  }
  function detSeasonPick() { DET.ef = 0; detEpisodes(null); }
  function detEpisodes(focusId) {
    var box = $('detEps'), inf = DET.inf, S = inf.seasons[DET.sf]; box.innerHTML = ''; DET.epEls = []; DET.eps = S ? S.eps : [];
    for (var i = 0; i < DET.eps.length; i++) {
      (function (i) {
        var ep = DET.eps[i], e = el('div', 'ep');
        var im = el('div', 'epI', '<div class="epN">' + ep.num + '</div>');
        if (ep.img || DET.it.img) { bg(im, ep.img || inf.back || DET.it.img); }
        e.appendChild(im); e.appendChild(el('div', 'epT ell', esc(ep.name))); e.appendChild(el('div', 'epD', esc(ep.plot || (ep.dur ? String(ep.dur).replace(/^00:/, '') : ''))));
        cardProg(e, histPos(ep));
        pointable(e, function () { DET.zone = 'eps'; DET.ef = i; detPaint(true); }, function () { playVod(ep, DET.it, true); });
        if (focusId && ep.id === focusId) { DET.ef = i; }
        box.appendChild(e); DET.epEls.push(e);
      }(i));
    }
    detPaint();
  }
  function detPaint(fromPtr) {
    var i;
    for (i = 0; i < DET.btns.length; i++) { cls(DET.btns[i], 'f', DET.zone === 'btns' && i === DET.bf); }
    for (i = 0; i < DET.seasonEls.length; i++) { cls(DET.seasonEls[i], 'sel', i === DET.sf); cls(DET.seasonEls[i], 'f', DET.zone === 'seas' && i === DET.sf); }
    for (i = 0; i < DET.epEls.length; i++) { cls(DET.epEls[i], 'f', DET.zone === 'eps' && i === DET.ef); }
    if (!fromPtr) { tf($('detEps'), -Math.max(0, DET.ef - 2) * 17.9 * rem(), 0); }
  }
