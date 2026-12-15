#!/bin/sh
# Une las cuatro partes del codigo en app/app.js y comprueba que no tenga errores de sintaxis.
cd "$(dirname "$0")" || exit 1
cat p1_core.js p2_ui.js p3_player.js p4_init.js > ../app/app.js || exit 1
node -e "new Function(require('fs').readFileSync('../app/app.js','utf8'))" && echo BUILD_OK
