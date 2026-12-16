#!/bin/sh
# Instalador .ipk de YarcoTV (solo la app: no lleva servicio ni datos de ninguna lista).
cd "$(dirname "$0")/.." || exit 1
V=$(grep -o "var VERSION = '[0-9.]*'" codigo/1_core.js | grep -o "[0-9.]*")
W=$(mktemp -d); A=$W/d/usr/palm/applications/com.yarcotv.app; K=$W/d/usr/palm/packages/com.yarcotv.app
mkdir -p $A $K $W/c
cp app/index.html app/boot.js app/body.html app/app.css app/qr.js app/app.js app/appinfo.json app/icon.png app/largeIcon.png app/logo.png $A/
printf '{\n  "app": "com.yarcotv.app",\n  "id": "com.yarcotv.app",\n  "loc_name": "YarcoTV",\n  "package_format_version": 2,\n  "vendor": "YarcoTV",\n  "version": "%s"\n}\n' "$V" > $K/packageinfo.json
SZ=$(du -sk $W/d | cut -f1)
printf 'Package: com.yarcotv.app\nVersion: %s\nSection: misc\nPriority: optional\nArchitecture: all\nInstalled-Size: %s\nMaintainer: YarcoTV <noreply@example.com>\nDescription: YarcoTV\nwebOS-Package-Format-Version: 2\nwebOS-Packager-Version: x.y.x\n' "$V" "$SZ" > $W/c/control
printf '2.0\n' > $W/debian-binary
(cd $W/d && tar --owner=0 --group=0 -czf ../data.tar.gz .) && (cd $W/c && tar --owner=0 --group=0 -czf ../control.tar.gz .)
mkdir -p instalador && rm -f instalador/YarcoTV_$V.ipk
R=$(pwd); (cd $W && ar rc "$R/instalador/YarcoTV_$V.ipk" debian-binary control.tar.gz data.tar.gz)
rm -rf $W; ls -la instalador/YarcoTV_$V.ipk
