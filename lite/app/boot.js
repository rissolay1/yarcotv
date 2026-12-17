/* YarcoTV Lite - arranque: usa la versión instalada o una actualización ya descargada (más nueva). ES5. */
(function () {
  'use strict';
  var BUNDLED = '1.0.0';
  var FILES = ['body.html', 'app.css', 'qr.js', 'app.js'];
  function cmp(a, b) {
    a = String(a || '0').split('.'); b = String(b || '0').split('.');
    for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = parseInt(a[i] || '0', 10), y = parseInt(b[i] || '0', 10); if (x !== y) { return x > y ? 1 : -1; } }
    return 0;
  }
  function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function get(url, ok, fail) {
    var x = new XMLHttpRequest();
    try {
      x.open('GET', url, true);
      x.onreadystatechange = function () { if (x.readyState === 4) { if (x.responseText) { ok(x.responseText); } else { fail(); } } };
      x.send(null);
    } catch (e) { fail(); }
  }
  function run(pkg, ver, remote) {
    window.LT_VERSION = ver;
    document.getElementById('ltCss').textContent = pkg['app.css'];
    var boot = document.getElementById('ltBoot'), holder = document.createElement('div'), t0 = new Date().getTime();
    holder.innerHTML = pkg['body.html'];
    while (holder.firstChild) { document.body.insertBefore(holder.firstChild, boot); }
    if (remote) {
      /* si una actualización falla al arrancar, se descarta y vuelve la versión instalada */
      window.onerror = function () { if (new Date().getTime() - t0 < 15000) { try { localStorage.setItem('lt_upd_bad', JSON.stringify(ver)); localStorage.removeItem('lt_upd'); } catch (e) {} location.reload(); } };
    }
    var names = ['qr.js', 'app.js'];
    for (var i = 0; i < names.length; i++) { var s = document.createElement('script'); s.text = pkg[names[i]] + '\n//# sourceURL=' + names[i]; document.body.appendChild(s); }
    if (boot && boot.parentNode) { boot.parentNode.removeChild(boot); }
  }
  var c = lsGet('lt_upd');
  if (c && c.ver && cmp(c.ver, BUNDLED) > 0 && c.files && c.files['app.js'] && c.ver !== lsGet('lt_upd_bad')) { run(c.files, c.ver, true); return; }
  var pkg = {}, i = 0;
  (function next() {
    if (i >= FILES.length) { run(pkg, BUNDLED, false); return; }
    var f = FILES[i++];
    get(f, function (t) { pkg[f] = t; next(); }, function () { document.getElementById('ltMsg').textContent = 'No se pudo iniciar la app'; });
  }());
}());
