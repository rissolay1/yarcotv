#!/bin/sh
# Instalador .ipk de YarcoTV (solo la app: no lleva servicio ni datos de ninguna lista).
cd "$(dirname "$0")/.." || exit 1
V=$(grep -o "var VERSION = '[0-9.]*'" codigo/1_core.js | grep -o "[0-9.]*")
W=$(mktemp -d); A=$W/d/usr/palm/applications/com.yarcotv.app; K=$W/d/usr/palm/packages/com.yarcotv.app
mkdir -p $A $K $W/c
cp app/index.html app/boot.js app/body.html app/app.css app/qr.js app/app.js app/appinfo.json app/icon.png app/largeIcon.png app/logo.png $A/
printf '{\n  "app": "com.yarcotv.app",\n  "id": "com.yarcotv.app",\n  "loc_name": "YarcoTV",\n  "package_format_version": 2,\n  "vendor": "YarcoTV",\n  "version": "%s"\n}\n' "$V" > $K/packageinfo.json
SZ=$(du -sk $W/d | cut -f1)
printf 'Package: com.yarcotv.app\nVersion: %s\nSection: misc\nPriority: optional\nArchitecture: all\nInstalled-Size: %s\nMaintainer: YarcoTV <noreply@example.com>\nDescription: YarcoTV\nwebOS-Package-Format-Version: 1.1.1\nwebOS-Packager-Version: 1.1.1\n' "$V" "$SZ" > $W/c/control
printf '2.0\n' > $W/debian-binary
(cd $W/d && tar --format=ustar --numeric-owner --owner=0 --group=0 -cf - . | gzip -9n > ../data.tar.gz) && (cd $W/c && tar --format=ustar --numeric-owner --owner=0 --group=0 -cf - . | gzip -9n > ../control.tar.gz)
mkdir -p instalador && rm -f instalador/YarcoTV_$V.ipk
R=$(pwd); python3 "$(dirname "$0")/mkipk.py" "$R/instalador/YarcoTV_$V.ipk" $W/debian-binary $W/control.tar.gz $W/data.tar.gz
rm -rf $W; ls -la instalador/YarcoTV_$V.ipk
