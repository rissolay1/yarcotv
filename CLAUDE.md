# YarcoTV — documento de traspaso para Claude Code

Última actualización: 16 de diciembre de 2026 · versión publicada: **4.2.12** · versión de fábrica: **4.2.8** (estable)

---

## 0. Dos apps (desde 2026-12-17)
- **YarcoTV** (`codigo/`, `app/`, `servicio/`): versión 4.2.12, para webOS 3.0 en adelante. El usuario decidió dejarla así.
- **YarcoTV Lite** (`lite/`): app aparte solo para webOS 2.0, escrita desde cero (`com.yarcotv.lite`, servicio puerto 9298). Ver `lite/README.md`.
  Armar: `python lite/codigo/build.py` y `python lite/codigo/mkpkg.py`. Mismas reglas: ES5, sin flexbox/gap, sin credenciales, todo en español.

## 1. Objetivo del proyecto

App web empaquetada (`.ipk`) para **televisores LG con webOS 2 y 3 (modelos 2015–2016)** que reproduce la **lista IPTV propia del usuario** (cuentas Xtream Codes: TV en vivo, películas y series), con diseño al estilo de las apps de streaming (sin usar marcas de terceros).

La meta del usuario es que funcione **igual de fluido que IPTV Smarters Pro** en su TV, y que en su celular:
- el video arranque en 1–3 s, se pueda adelantar sin que salte de capítulo y no se trabe;
- se puedan elegir el idioma de audio y los subtítulos (incluidos los que vienen dentro de los MKV);
- el catálogo se mueva sin lag.

### La TV del usuario
- LG **UH6350** (creen que con webOS 3.0, firmware 05.70.55). El navegador es **Chrome 38**. El usuario la llama «webOS 2.0»: **respeta ese nombre al hablar con él**.
- Según LG, Chrome 38 corresponde a webOS 3.0 y webOS 2.0 usa WebKit 538 sin «Chrome». Por eso la bandera `esWebOS2` se activa con `Chrome/38` **o** con WebKit 538 (ver §4.6).
- El usuario tiene **dos listas IPTV**:
  - la primera funciona;
  - la segunda abre los canales en vivo, pero sus **películas y series .mkv no arrancan** en la TV. El diagnóstico de la app dio: `http, .mkv, readyState 0, networkState 3, HTTP 206`.

---

## 2. Reglas y preferencias que DEBES respetar

1. **Idioma**: responder siempre en **español**, corto y claro. Cuando haya que decir que no a algo, escribir en prosa, no en viñetas.
2. **Credenciales: nunca en el repositorio ni en el `.ipk`.**
   - Las listas del usuario se guardan solo en la TV, en `localStorage` con la clave `tl_accts`.
   - **Antes de cada push**, buscar con `grep -rIlE "<patrones>" . --exclude-dir=.git` que no aparezca ningún dato de las listas del usuario (servidores, usuarios, contraseñas) ni el número del puerto local del servidor de pruebas (cinco cifras; está en `mock4.py`). Debe salir vacío.
   - **La lista de patrones no se escribe en el repositorio**, porque contiene fragmentos de esas credenciales. Si no la tienes, pídele al usuario que te diga qué textos buscar, o deduce los patrones de lo que él te pase en el chat, sin copiarlos a ningún archivo.
3. **Contenido para adultos siempre oculto**, incluido «Adult Swim». La expresión regular está en `ADULT`, en `1_core.js`.
4. **Magic Remote** (puntero, clic y rueda) siempre debe funcionar.
5. **Nada de marcas de Netflix** (solo el estilo). **No integrar fuentes piratas.**
6. **Reproductor**: el usuario prohibió tocar el código del reproductor (`6_player.js`), salvo lo que pida explícitamente. Hasta ahora autorizó:
   - los subtítulos;
   - los saltos y el fin de capítulo;
   - el búfer, los atascos y los reintentos de apertura en webOS 2.

   **La parte de audio (`setAudio` con `luna selectTrack`) funciona: no tocarla.**
7. **Aislar los arreglos de webOS 2** con `if (esWebOS2)` y no alterar lo que funciona en webOS 3+. Probar siempre en los dos modos (`W2=1` y `W2=0`).
8. **OpenSubtitles fue eliminado a pedido del usuario.** No volver a agregar búsqueda de subtítulos en línea.
9. **`com.webos.media`**:
   - nunca llamarlo mientras el video carga; solo 2,5 s después de que la imagen avanza;
   - `setSubtitleEnable` está **prohibido** para apps de terceros («Denied method call… category /»);
   - no usar `com.webos.media` para subtítulos.
10. **Versión de fábrica 4.2.8 (estable, desde la 4.2.9)**:
    - antes era la 4.1.2, que vive en la rama `fabrica-4.1.2` (el proxy bloquea los tags, por eso se usan ramas);
    - `FAB_VER` = `'4.2.8'`, se baja de la rama `estable-4.2.8` (no se toca nunca). La rama `fabrica-4.1.2` tampoco se toca.
11. Commits con:
    ```
    git -c user.name="RissoTv" -c user.email="rissolay1@users.noreply.github.com" commit
    ```
    Push con `git -c push.negotiate=true push -q origin HEAD:main`.
12. Cada versión nueva se entrega con:
    - `VERSION` subida en `codigo/1_core.js`;
    - el `.ipk` en `instalador/`, borrando el anterior;
    - `app/` actualizado, para la actualización desde la app;
    - `app/version.json` con `latest` y `notas`;
    - el README actualizado.

    Además, mandarle el `.ipk` al usuario.
13. Probar antes de entregar y decirle con honestidad qué se probó (TV simulada en Chromium con UA de Chrome 38) y qué **no** (su TV real).

---

## 3. Estructura del repositorio (`rissolay1/yarcotv`)

| Ruta | Qué es |
|---|---|
| `app/` | Lo que se instala en la TV y lo que baja la actualización desde la app: `index.html`, `boot.js`, `body.html`, `app.css`, `app.js` (generado), `qr.js`, `appinfo.json`, íconos y `version.json` |
| `codigo/0_webOSTV.js` | Biblioteca oficial de LG (Apache-2.0); va primero en `app.js` |
| `codigo/1_core.js` | `VERSION`, `FAB_VER`, `UPD`, teclas, utilidades (`$`, `el`, `esc`, `cls`, `tf`, `rem`, `bg`, `small`, `store`, `toast`, `http`, `httpJson`, `luna`), detección de plataforma, **`esWebOS2`/`w2Detect()`**, `ADULT` |
| `codigo/2_data.js` | API Xtream (cuentas, categorías, `items` con caché LRU y `cancelKey`), historial y favoritos, **lectura de cabeceras MKV/MP4**, **subtítulos de texto dentro del MKV**, `inflate` (zlib) |
| `codigo/3_ui.js` | Pantallas, ventana de opciones (`pop`), **tarjetas recicladas (`Pool`, `slotFill`)**, `Grid` y `VList` virtualizadas, carga de carátulas en modo ligero |
| `codigo/4_main.js` | Navegación, Inicio (portada y filas), Películas, Series, TV en vivo, Mi lista, Buscar y Ajustes (incluye «Modo ligero (webOS 2)») |
| `codigo/5_det.js` | Ficha de película o serie (botones, temporadas, capítulos, «Más de…») |
| `codigo/6_player.js` | **Reproductor**: `<video>` nativo, HUD, saltos, menú «Audio y subtítulos», subtítulos dibujados en `#subBox`, todo lo de `esWebOS2` |
| `codigo/7_init.js` | Pantalla de lista + QR del celular, actualizaciones, versión de fábrica, `init()`, `window.YarcoTV.state()` (para pruebas) |
| `codigo/app.css` | Estilos; el modo ligero va bajo `html.webos2` |
| `codigo/build.sh` | Concatena `0`–`7` en `app/app.js`, escribe `appinfo.json`, fija `BUNDLED` en `boot.js` y verifica **ES5** con acorn |
| `codigo/pack.sh` + `codigo/mkipk.py` | Arman el `.ipk` (ar estilo BSD, tar ustar, `gzip -9n`); verificar con `dpkg-deb -I` |
| `web/lista.html` | Página del celular que abre el QR; se sirve por raw.githack desde `main` |
| `instalador/YarcoTV_<versión>.ipk` | Instalador actual |

`build.sh` usa `NODE_PATH=/opt/node-tools/node_modules` para acorn. Si lo corres en otra máquina, instala acorn y ajusta esa ruta.

### Pruebas (no están en el repositorio)
Estaban en el espacio de trabajo de la sesión anterior y **no se subieron**, porque usan el puerto local de pruebas y la cuenta falsa `tester/1234`.

**Arnés**: Playwright + Chromium con el UA de Chrome 38 (el UA de WebKit 538 con `old: true`).
- `h.js` abre la app con una cuenta de prueba.
- `W2=1` o `W2=0` fuerza el modo con `window.RT_W2`.

**Servidor falso `mock4.py`** (Xtream falso en `127.0.0.1`, en el puerto definido por `PORT` dentro del archivo; cuenta `tester/1234`). Variables de entorno:
- archivos: `MP4FILE`, `MKVFILE`; `MOVIEEXT=mkv` para que las películas sean MKV; `NOEXTSUB` para quitar el subtítulo externo;
- redirección: `REDIR` hace 302 a `/vod/tok…`;
- velocidad: `CHUNKDELAY`.

Hay que arrancarlo con `setsid nohup`; si no, se muere.

**Hooks de prueba en la app**:
- `window.RT_W2`, `RT_NOSUBCUES`, `RT_NOCUESALL`;
- `RT_NTFY`, `RT_PHONE` (QR);
- `RT_FABURL` (versión de fábrica);
- `YarcoTV.state()`, que devuelve `w2`, `subs` y `pl`.

**Pruebas clave** (rehacerlas si se necesitan):

| Prueba | Qué cubre |
|---|---|
| t2, t3 | Navegación, ficha, reproducción, volver a la ficha |
| t12, t17, t20 | Pistas del navegador, menú de subtítulos, subtítulos MP4 dibujados |
| t13 | Versión de fábrica |
| t16 | QR de punta a punta |
| t21, t22, t24 | Tarjetas recicladas, corte de pedidos, recortes del zoom |
| t26 | Subtítulos MKV: con índice, `nocues`, `nocuesall` |
| t27 | webOS 2: «ended» falso, salto al final, barra 1 vez/s, atasco, sin tareas de fondo |
| t28 | Catálogo ligero |
| t29, t31 | https rechazado o colgado → http, `.ts` → `.m3u8`, diagnóstico 403 |
| t30 | Redirecciones |
| t32 | MKV H.265 → `.mp4` → reproductor del sistema |

Hay pruebas viejas desactualizadas (t4, t5: el recorrido a «Buscar» falla igual en versiones anteriores).

---

## 4. Decisiones técnicas tomadas

### 4.1 Plataforma
- **ES5 puro.** Sin flexbox ni `gap`. Prefijos `-webkit-`. Imágenes como `background-image`.
- `1rem = innerHeight/54`.
- Íconos dibujados en CSS/SVG: los glifos ☰ ↺ salían como cuadros en la TV. «Desde el inicio» usa `SVG_REDO`.

### 4.2 Reproductor (webOS 3+ y base)
- `<video>` nativo nuevo en cada apertura; el enlace va en `<source>`.
- `destruirReproductor()` siempre antes de abrir otro video o al salir: `pause`, quitar `src`, `load()`, eliminar el elemento.
- Saltos:
  - el primer ◀ ▶ solo muestra la barra;
  - los toques se acumulan y el salto se aplica 400 ms después del último;
  - nunca a menos de 5 s del final.
- `ended` se ignora si hay un salto en curso o si faltan más de 4 s. Si el video de verdad terminó y no avanza, igual se pasa al siguiente capítulo a los 6 s (`PL.endSusp`).
- Audio: `audioTracks` del navegador o `luna selectTrack` (funciona).
- Subtítulos, sin servicios privados de la TV, en este orden:
  1. `video.textTracks` (`showing` / `hidden`), revisados en `loadedmetadata`, `playing`, `addtrack` y a los +3 y +8 s;
  2. texto del MP4 (tx3g/wvtt) leído por Range y dibujado en `#subBox`;
  3. **texto del MKV** (§4.3);
  4. externos `.srt` / `.vtt`.
- Botones «Adelantar / Atrasar 0.5 s» (`SUBS.off`) para los subtítulos que dibuja la app.

### 4.3 Subtítulos dentro del MKV (`2_data.js`)
- Se leen las pistas `TrackType 17` con número, códec, idioma, nombre y compresión (zlib o de cabecera). Se guardan en `localStorage` en `v4_sp_<SRC>_<m|e><id>` y los datos del archivo en `…_mk` (`seg`, `ts`, `cues`, `c1`, `total`, `v` = códec de video, `a` = códecs de audio).
- **Con índice Cues** (ffmpeg y mkvmerge indexan cada subtítulo): se baja solo cada bloque de texto. Unas 2 lecturas pequeñas por línea; en la prueba, 1,3 MB en total.
- **Sin índice de subtítulos**: lectura por trozos de 1 MB desde el cluster más cercano, unos 25 s por delante. Sin ningún índice, se calcula la posición por la duración y se busca el siguiente cluster (acepta CRC-32).
- Se dibujan S_TEXT/UTF8, ASS, SSA y WEBVTT. PGS y VobSub aparecen como «(imagen)» y no se pueden mostrar.

### 4.4 Catálogo
- Carátulas TMDB en `w300` (`w185` en modo ligero) y fondos en `w780`.
- Sin `box-shadow` ni `filter`. Foco: `outline` + `scale(1.12)`; en modo ligero, borde blanco de 3 px sin zoom ni transición.
- Tarjetas **recicladas** (`Pool`): un número fijo de elementos a los que solo se les cambian los datos. Lo mismo para las filas de `VList`.
- Debounce de 350 ms en categorías, y `xhr.abort()` del pedido anterior (`cancelKey`), sin cortarse a sí mismo (`busy`).
- Aire de 18–20 px en carruseles y cuadrícula para que el zoom no se recorte; foco con `z-index: 10`.
- El puntero solo roba el foco si de verdad se movió (`MOVED`).

### 4.5 Actualizaciones y fábrica
- `boot.js` carga `body.html`, `app.css`, `qr.js` y `app.js`.
  - Las actualizaciones desde la app se guardan en `rt_upd`.
  - Si una versión falla en los primeros 15 s, vuelve sola a la anterior.
  - Fábrica: `rt_fab`, `rt_fab_on`, `rt_fab_bundled`.
- `checkUpdate` lee `UPD + 'version.json'` (raw.githubusercontent, rama `main`).

### 4.6 Modo `esWebOS2` (solo con la bandera; webOS 3+ sin cambios)
- **Detección**: `UA` con `Chrome/38`, o WebKit 538 sin Chrome, o `deviceInfo.sdkVersion` 1.x/2.x. Se puede forzar en **Ajustes › Modo ligero (webOS 2)** (`v4_w2` = `on` / `off`). Pone la clase `html.webos2`.
- **Arranque directo** (pedido del usuario, 4.2.0):
  - el primer intento pasa la URL **tal cual, sin `type`**, con `play()` inmediato;
  - **sin consultas XHR previas** y sin esperar búfer.
- **Cascada si falla** (por `error`, por `networkState === 3`, por https sin datos a los 4 s o por 10 s sin datos):
  1. https → http
  2. canales: `.ts` → `.m3u8`
  3. películas y series: `.mkv` → `.mp4`
  4. la URL original con `type=…;mediaOption=%7B%22htmlMediaOption%22%3A%7B%22useMediaPlayer%22%3Atrue%7D%7D`
  5. si es un MKV: se lanza el **reproductor del sistema** con `luna://com.webos.applicationManager/launch`. Primero `com.webos.app.photovideo` y, si falla, `com.webos.app.mediadiscovery`. Params: `{target, title, payload:[{fullPath, mediaType:'VIDEO', fileName}]}`.
- **Diagnóstico** en el cartel de error. Recién al fallar se consulta el HTTP y se lee la cabecera del MKV. Muestra:
  - protocolo, formato, `readyState` y `networkState`;
  - HTTP por protocolo, con redirección si la hubo;
  - cada intento con su estado;
  - el códec si es H.265/HEVC, AC3 o DTS.
- **Al abrir el reproductor** se corta toda la red pendiente: `subsAbort`, `imgCancel` y `window.stop()`. Al volver, `imgReload()` recarga las carátulas cortadas.
- Mientras se ve un video:
  - la barra se repinta 1 vez por segundo;
  - la búsqueda de actualizaciones y la copia de fábrica se postergan (`bgBusy`);
  - si hay `waiting`/`stalled` más de 3 s con datos por delante, se llama a `play()`.
- Saltos: se exige `readyState >= 2`, luego `pause` → `currentTime` → `play` en `seeked` (debounce de 500 ms).
- Los subtítulos del archivo **no se leen antes de reproducir**: se leen al abrir «Audio y subtítulos».

---

## 5. Estado actual (4.2.0)

- **Publicado** en `main`; `instalador/YarcoTV_4.2.0.ipk`.
- **Probado en la TV simulada**, en modo webOS 2 y en modo normal:
  - Inicio, catálogo, fichas, reproducción, saltos y fin de capítulo;
  - subtítulos MP4, externos y MKV (11/11 a 13/13 aciertos);
  - QR, versión de fábrica, recortes;
  - redirecciones, https→http, `.ts`→`.m3u8`, `.mkv`→`.mp4` y el lanzamiento del reproductor del sistema (con un `PalmServiceBridge` falso);
  - arranque: `play()` a los 0,1 s en modo webOS 2.
- **No probado en la TV real**:
  - si `mediaOption` ayuda en el chip de LG;
  - si `com.webos.app.photovideo` acepta esos parámetros y abre una URL http;
  - si el proveedor deja leer partes del MKV mientras se reproduce (para los subtítulos).

---

## 6. Pendientes

1. **Esperar la respuesta del usuario con la 4.2.0 en su TV**, sobre todo con la segunda lista (MKV que no abren). Pedirle foto del cartel con la línea «Diagnóstico». Si el reproductor del sistema no abre la URL, investigar los parámetros correctos de `com.webos.app.photovideo` o `mediadiscovery` para webOS 3.
2. Si los MKV son H.265/HEVC o traen audio DTS/AC3, el navegador de la UH6350 probablemente no los reproduzca. Opciones honestas:
   - versión `.mp4` del panel;
   - reproductor del sistema;
   - otra lista.
3. Confirmar en la TV real que los subtítulos del MKV se ven (que el proveedor responda a los pedidos Range durante la reproducción).
4. Actualizar las pruebas viejas t4 y t5 (recorrido a «Buscar»).
5. Quitar los campos de depuración de `YarcoTV.state()` (`pl.w2`) cuando ya no hagan falta.
6. El servidor falso todavía tiene rutas `/os/…` de OpenSubtitles que ya no se usan; se pueden borrar.

---

## 7. Cómo publicar una versión

```sh
# 1. editar codigo/*.js y codigo/app.css; subir VERSION en codigo/1_core.js
sh codigo/build.sh                     # debe decir "ES5 OK" y "BUILD x.y.z OK"
sh codigo/pack.sh                      # crea instalador/YarcoTV_x.y.z.ipk (borra a mano el anterior)
dpkg-deb -I instalador/YarcoTV_x.y.z.ipk
# 2. app/version.json: "latest": "x.y.z" y "notas"; README con la versión nueva
grep -rIlE "<patrones de las listas del usuario>|<puerto de pruebas>" . --exclude-dir=.git   # debe salir vacío (ver §2.2)
git add -A
git -c user.name="RissoTv" -c user.email="rissolay1@users.noreply.github.com" commit -m "YarcoTV x.y.z: …"
git -c push.negotiate=true push -q origin HEAD:main
```

La TV ofrece la versión nueva en «Buscar actualizaciones». La rama `fabrica-4.1.2` no se toca.

## 4.2.4 (2026-12-16): Modo Fluido solo en webOS 2.0
- Pedido del usuario: películas normales como la 4.2.1; Modo Fluido (servicio + FFmpeg `-c copy -sn -ss`, MPEG-TS) SOLO para 4K en esWebOS2 y con botón manual; FFmpeg se mata al salir (`destruirReproductor` → `/flstop`; `PLS.leave` → se cancela la suscripción).
- La 4.2.3 (apertura con `mediaOption` `playTime.start`) hizo que la TV mostrara subtítulos del MKV: NO volver a usarla.
- `servicio/ffmpeg` no está en git: copiarlo del instalador 3.0.5/4.2.4 antes de `codigo/pack.sh`.
- 4.2.5: el MPEG-TS con EAC3 copiado dio «error 0» en la TV real → el Modo Fluido entrega MP4 fragmentado + AAC (como la 3.x). Si falla en 4K → Reproductor de la TV (photovideo) con el enlace real, nunca el de 127.0.0.1.
- 4.2.6 (pedido del usuario): Modo Fluido ELIMINADO (servicio, FFmpeg). webOS 2.0: VOD en photovideo (respaldo mediadiscovery), opción Ajustes › «Reproductor de películas» (v4_vodp: 'tv' por defecto / 'app'). La capa #subBox solo dibuja si PL.sSel != null; subGuard() oculta pistas default del navegador.
- 4.2.7 (elegido por el usuario: «Servicio liviano»): servicio v10 = corrector de cabecera MKV en 127.0.0.1:9198 (/mkv?u=, /mkvinfo, /ping, /log; luna `proxy` con suscripción). Subtítulos: TrackType 17→33, códec S_→X_, FlagDefault/FlagForced→0. 4K: el SeekHead de cabecera que apuntaba a otro SeekHead pasa a apuntar a los Cues (mismo largo). Solo esWebOS2 + VOD .mkv (fixWanted); respaldo directo en w2Next y fixCheck(). v4_vodp por defecto 'app'. SIN FFmpeg, sin setSubtitleEnable, sin com.webos.media.
- 4.2.8: servicio v11. Salto por el servicio (/mkv?u=&t=, /sspos) en webOS 2 para .mkv > 4 GB o tras un salto que volvió a 0:00 (store v4_ss_*; ssFallback vigila 12 s tras cada salto). vT()/vD() = minuto/duración de la película (PL.toff si la TV cuenta desde 0). Subtítulos elegidos: svcEmb pide /subs al servicio (lee los bloques del stream). Conexiones abandonadas >60 s se cierran. webOS 3: subGuard y el filtro de subShow solo esWebOS2 (igual que 4.2.1). Espera por el servicio: 60 s antes de w2Next.
- 4.2.9 (pedido del usuario): FAB_VER = '4.2.8', FAB_URL = rama estable-4.2.8 (no se toca nunca; etiqueta v4.2.8-estable). fabRestore corrige al bajar el app.js de la 4.2.8 su FAB_VER/FAB_URL para que se reconozca como fábrica («En uso»). La rama fabrica-4.1.2 sigue intacta.
- 4.2.10: servicio v12 (TsFix: Cluster Timestamp − inicio del bloque; Duration = lo que queda; SS_CAP 4,2 GB; /ssstat = bytes enviados por video). App: vT() = seekTo mientras carga el salto; toff = ssAt con sp.rebase; w2Next en salto por el servicio reintenta 2 veces y luego aviso «No se pudo adelantar» (nunca directo desde 0:00); sspos fallido también reintenta; flowPoll: espera mientras lleguen datos (abrir: hasta 4 min; reproducción: reabre tras 30 s sin datos); plEnded con ssCap sigue con ssJump; fiLater. PL.reLog guarda motivos de reapertura. Medido el 2026-12-16: proveedor de la lista 1 entre 0,15 y 1,5 MB/s con cortes; Clayface pide ~1,07 MB/s.
- 4.2.11: webOS 2: seekStep → w2SeekStep (aplica al soltar con PLS.keyUp / keyup en 7_init; respaldo 1,5 s; paso por tiempo mantenido; base = salto pendiente). webOS 3 usa el seekStep de siempre. Servicio v13: pipeUp con reserva READ_AHEAD 16 MB; upBytes rechaza 200 cuando se pidió desde la mitad; el segundo SeekHead se reintenta 3 veces y la falla no se guarda (delete INFO[u]).
- 4.2.12: webOS 3: subtítulo de MKV elegido → w3SubVia reabre por el servicio (W3SVC, plOpen rama !esWebOS2 con fixUrl) y svcEmb lee /subs; en MKV se listan los 'emb' (no 'html'). webOS 2: playVodApp no espera /mkvinfo (fiLater en paralelo), ssWanted sin exigir fi.ss (también si fi desconocido), seekTo sin fi → ssJump, ssFallback sin exigir fi.ss, vD usa PL.ssDur (de /sspos). svcVerCheck avisa si FIX.ver < 14. Servicio v14: mkvHandle desde el byte 0 sin cabecera conocida lee la cabecera del mismo stream (mkvInfo con headSrc) y escribe esos bytes antes de pipeUp; upBytes con tiempo máximo (45 s + 1 s/100 KB); actPrune cierra conexiones en pausa >3 s al llegar un pedido nuevo; /log empieza con «servicio vNN» y la app lo lee en svcVerAsk al conectar. fiLater solo después de started (no compite con la cabecera).
