#!/usr/bin/env python3
# Arma el .ipk de YarcoTV Lite (app + servicio local, sin binarios) con tarfile: carpetas 755, archivos 644, dueño 0/0.
# Uso: python lite/codigo/mkpkg.py  (después de build.py). Sale en instalador/YarcoTV_Lite_<versión>.ipk
import io, os, re, tarfile, gzip, time
C = os.path.dirname(os.path.abspath(__file__)); L = os.path.dirname(C); R = os.path.dirname(L)
V = re.search(r"var VERSION = '([0-9.]+)'", io.open(os.path.join(C, '1_base.js'), encoding='utf-8').read()).group(1)
APPID, SVCID = 'com.yarcotv.lite', 'com.yarcotv.lite.service'
APP = ['index.html', 'boot.js', 'body.html', 'app.css', 'qr.js', 'app.js', 'appinfo.json', 'icon.png', 'largeIcon.png', 'logo.png']
SVC = ['service.js', 'package.json', 'services.json']
T = int(time.time())
def tgz(entries):
    b = io.BytesIO()
    with tarfile.open(fileobj=b, mode='w', format=tarfile.USTAR_FORMAT) as t:
        for name, data, mode in entries:
            ti = tarfile.TarInfo(name); ti.mtime = T; ti.uid = ti.gid = 0; ti.uname = ti.gname = ''
            if data is None: ti.type = tarfile.DIRTYPE; ti.mode = 0o755; t.addfile(ti)
            else: ti.size = len(data); ti.mode = mode; t.addfile(ti, io.BytesIO(data))
    raw = b.getvalue(); z = io.BytesIO()
    with gzip.GzipFile(fileobj=z, mode='wb', compresslevel=9, mtime=0) as g: g.write(raw)
    return z.getvalue(), len(raw)
pinfo = ('{\n  "app": "%s",\n  "id": "%s",\n  "loc_name": "YarcoTV Lite",\n  "package_format_version": 2,\n  "vendor": "YarcoTV",\n  "version": "%s",\n  "services": [\n    "%s"\n  ]\n}\n' % (APPID, APPID, V, SVCID)).encode()
E = []
for d in ['./', './usr/', './usr/palm/', './usr/palm/applications/', './usr/palm/applications/%s/' % APPID, './usr/palm/packages/', './usr/palm/packages/%s/' % APPID, './usr/palm/services/', './usr/palm/services/%s/' % SVCID]: E.append((d, None, 0))
for f in APP: E.append(('./usr/palm/applications/%s/' % APPID + f, open(os.path.join(L, 'app', f), 'rb').read(), 0o644))
E.append(('./usr/palm/packages/%s/packageinfo.json' % APPID, pinfo, 0o644))
for f in SVC: E.append(('./usr/palm/services/%s/' % SVCID + f, open(os.path.join(L, 'servicio', f), 'rb').read(), 0o644))
data, rawlen = tgz(E)
ctl = ('Package: %s\nVersion: %s\nSection: misc\nPriority: optional\nArchitecture: all\nInstalled-Size: %d\nMaintainer: YarcoTV <noreply@example.com>\nDescription: YarcoTV Lite\nwebOS-Package-Format-Version: 1.1.1\nwebOS-Packager-Version: 1.1.1\n' % (APPID, V, rawlen // 1024)).encode()
control, _ = tgz([('./', None, 0), ('./control', ctl, 0o644)])
os.makedirs(os.path.join(R, 'instalador'), exist_ok=True)
out = os.path.join(R, 'instalador', 'YarcoTV_Lite_%s.ipk' % V)
with open(out, 'wb') as o:
    o.write(b'!<arch>\n')
    for name, dd in [('debian-binary', b'2.0\n'), ('control.tar.gz', control), ('data.tar.gz', data)]:
        hdr = '%-16s%-12d%-6d%-6d%-8s%-10d`\n' % (name, T, 0, 0, '100644', len(dd)); o.write(hdr.encode()); o.write(dd)
        if len(dd) % 2: o.write(b'\n')
print(out, os.path.getsize(out))
