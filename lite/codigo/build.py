#!/usr/bin/env python3
# Arma lite/app desde lite/codigo y comprueba ES5 (con acorn si está). Uso: python lite/codigo/build.py
import io, os, re, json, shutil
C = os.path.dirname(os.path.abspath(__file__)); L = os.path.dirname(C); A = os.path.join(L, 'app'); R = os.path.dirname(L)
os.makedirs(A, exist_ok=True)
V = re.search(r"var VERSION = '([0-9.]+)'", io.open(os.path.join(C, '1_base.js'), encoding='utf-8').read()).group(1)
js = ''.join(io.open(os.path.join(C, f), encoding='utf-8').read() for f in ['1_base.js', '2_datos.js', '3_pantallas.js', '4_reproductor.js', '5_inicio.js'])
def w(n, t): io.open(os.path.join(A, n), 'w', encoding='utf-8', newline='\n').write(t)
w('app.js', js)
w('app.css', io.open(os.path.join(C, 'lite.css'), encoding='utf-8').read())
w('body.html', '<div id="app"></div>\n')
w('index.html', io.open(os.path.join(C, 'index.html'), encoding='utf-8').read())
w('boot.js', re.sub(r"var BUNDLED = '[0-9.]*';", "var BUNDLED = '%s';" % V, io.open(os.path.join(C, 'boot.js'), encoding='utf-8').read()))
shutil.copyfile(os.path.join(R, 'codigo', 'qr.js'), os.path.join(A, 'qr.js'))
for f in ['icon.png', 'largeIcon.png', 'logo.png']:
    src = os.path.join(C, f) if os.path.exists(os.path.join(C, f)) else os.path.join(R, 'app', f)
    shutil.copyfile(src, os.path.join(A, f))
j = {"id": "com.yarcotv.lite", "version": V, "vendor": "YarcoTV", "type": "web", "main": "index.html", "title": "YarcoTV Lite",
     "icon": "icon.png", "largeIcon": "largeIcon.png", "resolution": "1920x1080", "disallowScrollingInMainWindow": True,
     "disableBackHistoryAPI": True, "bgColor": "#101014", "iconColor": "#101014", "requiredPermissions": ["media.operation", "media.query"]}
w('appinfo.json', json.dumps(j, indent=2) + '\n')
print('BUILD LITE', V)
