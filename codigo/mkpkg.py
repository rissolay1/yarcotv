#!/usr/bin/env python3
# Arma el .ipk de YarcoTV con tarfile (permisos fijos: ffmpeg y carpetas 755, el resto 644; dueño 0/0).
# Uso: python3 codigo/mkpkg.py  (desde la raíz del repositorio). Necesita servicio/ffmpeg (ver README).
import io, os, sys, tarfile, gzip, re, time
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = re.search(r"var VERSION = '([0-9.]+)'", open(os.path.join(R, 'codigo/1_core.js'), encoding='utf-8').read()).group(1)
APP = ['index.html', 'boot.js', 'body.html', 'app.css', 'qr.js', 'app.js', 'appinfo.json', 'icon.png', 'largeIcon.png', 'logo.png']
SVC = ['service.js', 'package.json', 'services.json', 'ffmpeg', 'ffmpeg-LICENSE.txt', 'ffmpeg-README.txt', 'ffmpeg-SOURCE.txt', 'THIRD_PARTY.txt']
if not os.path.isfile(os.path.join(R, 'servicio/ffmpeg')): sys.exit('falta servicio/ffmpeg (binario armhf, ver README)')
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
pinfo = ('{\n  "app": "com.yarcotv.app",\n  "id": "com.yarcotv.app",\n  "loc_name": "YarcoTV",\n  "package_format_version": 2,\n  "vendor": "YarcoTV",\n  "version": "%s",\n  "services": [\n    "com.yarcotv.app.service"\n  ]\n}\n' % V).encode()
E = []
for d in ['./', './usr/', './usr/palm/', './usr/palm/applications/', './usr/palm/applications/com.yarcotv.app/', './usr/palm/packages/', './usr/palm/packages/com.yarcotv.app/', './usr/palm/services/', './usr/palm/services/com.yarcotv.app.service/']: E.append((d, None, 0))
for f in APP: E.append(('./usr/palm/applications/com.yarcotv.app/' + f, open(os.path.join(R, 'app', f), 'rb').read(), 0o644))
E.append(('./usr/palm/packages/com.yarcotv.app/packageinfo.json', pinfo, 0o644))
for f in SVC: E.append(('./usr/palm/services/com.yarcotv.app.service/' + f, open(os.path.join(R, 'servicio', f), 'rb').read(), 0o755 if f == 'ffmpeg' else 0o644))
data, rawlen = tgz(E)
ctl = ('Package: com.yarcotv.app\nVersion: %s\nSection: misc\nPriority: optional\nArchitecture: all\nInstalled-Size: %d\nMaintainer: YarcoTV <noreply@example.com>\nDescription: YarcoTV\nwebOS-Package-Format-Version: 1.1.1\nwebOS-Packager-Version: 1.1.1\n' % (V, rawlen // 1024)).encode()
control, _ = tgz([('./', None, 0), ('./control', ctl, 0o644)])
os.makedirs(os.path.join(R, 'instalador'), exist_ok=True)
out = os.path.join(R, 'instalador', 'YarcoTV_%s.ipk' % V)
with open(out, 'wb') as o:
    o.write(b'!<arch>\n')
    for name, dd in [('debian-binary', b'2.0\n'), ('control.tar.gz', control), ('data.tar.gz', data)]:
        hdr = '%-16s%-12d%-6d%-6d%-8s%-10d`\n' % (name, T, 0, 0, '100644', len(dd)); o.write(hdr.encode()); o.write(dd)
        if len(dd) % 2: o.write(b'\n')
print(out, os.path.getsize(out))
