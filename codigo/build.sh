#!/bin/sh
# Une el código en app/app.js y comprueba que sea ES5 puro (lo que entiende webOS 2 y 3).
cd "$(dirname "$0")/.." || exit 1
V=$(grep -o "var VERSION = '[0-9.]*'" codigo/1_core.js | grep -o "[0-9.]*")
cat codigo/0_webOSTV.js codigo/1_core.js codigo/2_data.js codigo/3_ui.js codigo/4_main.js codigo/5_det.js codigo/6_player.js codigo/7_init.js > app/app.js
cp codigo/app.css app/app.css
printf '<div id="app"></div>\n' > app/body.html
printf '/* YarcoTV %s: sin código QR */\n' "$V" > app/qr.js
sed -i "s/var BUNDLED = '[0-9.]*';/var BUNDLED = '$V';/" app/boot.js
python3 - "$V" <<'PY'
import json,sys
p='app/appinfo.json'
j={"id":"com.yarcotv.app","version":sys.argv[1],"vendor":"YarcoTV","type":"web","main":"index.html","title":"YarcoTV","icon":"icon.png","largeIcon":"largeIcon.png","resolution":"1920x1080","disallowScrollingInMainWindow":True,"disableBackHistoryAPI":True,"bgColor":"#000000","iconColor":"#000000","requiredPermissions":["media.operation","media.query"]}
open(p,'w').write(json.dumps(j,indent=2)+'\n')
PY
NODE_PATH=/opt/node-tools/node_modules node -e "
var a=require('acorn'),fs=require('fs');
['app/app.js','app/boot.js'].forEach(function(f){a.parse(fs.readFileSync(f,'utf8'),{ecmaVersion:5});});
console.log('ES5 OK');" || exit 1
echo "BUILD $V OK"
