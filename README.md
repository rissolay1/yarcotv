# YarcoTV

App para televisores LG con webOS (webOS 2 y 3, modelos 2015–2016, y más nuevos) que reproduce tu propia lista IPTV (cuenta Xtream): TV en vivo, películas y series, con un diseño al estilo de las apps de streaming.

Versión actual: **4.2.5** (instalador `instalador/YarcoTV_4.2.5.ipk`)

## Cómo reproduce

Desde la 4.0 la app se hizo de nuevo y reproduce igual que las apps IPTV comunes (por ejemplo IPTV Smarters): le pasa **el enlace directo** del proveedor al reproductor de la TV. No hay servicio, ni proxy, ni conversión dentro de la TV.

- Cada video se abre en un reproductor nuevo.
- Mientras el video carga, la app **no le consulta nada a la TV** (en la LG UH6350 con webOS 3.0 eso dejaba el video en 0:00).
- Los idiomas y subtítulos se piden a la TV unos segundos después de que la imagen ya avanza, y se cambian en «Audio y subtítulos».
- Si en 75 s la imagen no empieza, sale un aviso con «Reintentar».
- Canales: se prueba HLS (m3u8) y, si no abre, TS; la app recuerda el que funcionó.
- El enlace va en `<source>` con su tipo (`application/vnd.apple.mpegurl`, `video/mp2t`, `video/mp4`, `video/x-matroska`) solo si el reproductor dice conocerlo (`canPlayType`); si no, va sin tipo para que nunca se salte el video.
- `destruirReproductor()` libera el búfer de la TV antes de cada canal o película y al salir (pausa, quita el enlace, `load()`, vacía los subtítulos).
- Idiomas y subtítulos sin pausar ni recargar: pistas del navegador (`audioTracks` / `textTracks`, leídas en `loadedmetadata`; los subtítulos quedan en `hidden`), pistas que informa la TV, y subtítulos externos `.srt`/`.vtt` dibujados por la app.
- Nombres de subtítulos: si la TV no los informa (pasa en la UH6350), la ficha lee el encabezado del archivo (MKV o MP4) con pedidos `Range` antes de abrir el video, sin ningún video abierto, y el menú muestra Español, Inglés, forzados, etc. Si no se pueden leer, el menú ofrece «Subtítulo 1, 2, 3».
- Saltos: los toques de ◀ ▶ se juntan y el salto se aplica 400 ms después del último.
- Detección de la TV y salida con `webOSTV.js` (biblioteca oficial de LG, Apache-2.0, ver `codigo/THIRD_PARTY.txt`).
- `appinfo.json` declara `requiredPermissions: ["media.operation", "media.query"]` para las llamadas a `com.webos.media` (en webOS 2 y 3 no hacen falta; en los más nuevos sí). Esas llamadas van dentro de `try/catch` y, si la TV las rechaza, el menú de idiomas sigue funcionando con lo que sepa.
- En PC, si la página trae `hls.js`, se usa solo como respaldo para HLS; en la TV nunca.

## webOS 2.0 (4.2.1 a 4.2.5)

Solo en webOS 2.0 (Chrome 38); webOS 3.0 y más nuevos no cambian.

- **Saltos seguros:** antes de adelantar se mira `video.seekable`. Si la TV no da un tramo (vacío, 0 o infinito) el salto no se hace y sale «Este video 4K no permite adelantar en webOS 2.0»; el destino se limita a `[inicio, fin − 5 s]`. Si aun así la TV deja el video en 0:00, la app vuelve al punto donde estaba, bloquea los saltos de ese video y no guarda 0:00 como progreso.
- **Audio con idiomas reales:** no se inventan «Audio 1/2/3». Los idiomas salen de la cabecera del archivo (MKV: pistas de audio con idioma, nombre y pista por defecto; MP4: pistas `soun`) y se muestran como «Audio Español», «Audio Inglés», «Audio Portugués»… Si hay una sola pista o la TV no deja cambiarla: «Audio Español (Pista única en webOS 2.0)». Con varias pistas el cambio usa la misma llamada de antes (`selectTrack`).
- **Subtítulos:** «Desactivado», «Subtítulo Español», «Subtítulo Inglés»… leídos del MKV y dibujados por la app sincronizados con el video. «Desactivado» oculta y vacía la capa. Si la TV muestra subtítulos propios, se apagan en Ajustes de la TV › Accesibilidad › Subtítulos (el menú lo recuerda).
- MKV sin índice de subtítulos: la lectura empieza unos segundos por delante de la imagen, pide trozos más grandes si se atrasa y se realinea sola si encuentra datos ilegibles.
- **4.2.2 – películas 4K:** se toman por 4K si la TV informa `videoWidth >= 3840` o si el nombre dice 4K/UHD/2160 (muchas listas llaman «4K» a archivos de 7–10 GB que la TV entrega como 1920). En 4K no se toca `currentTime`: las flechas y la barra muestran «Película 4K: usa 'Abrir en Reproductor de la TV' en el menú para adelantar sin que se reinicie». «Desde el inicio» sigue funcionando. Si al continuar la TV empieza en 0:00, no se pisa el punto guardado.
- **4.2.2 – «Abrir en Reproductor de la TV»** (botón del reproductor en webOS 2.0): guarda el punto, pausa y libera el `<video>` y lanza `com.webos.app.photovideo` con `{target, title}` por `luna://com.webos.applicationManager` `launch`. Si falla, avisa (en 4K vuelve a la ficha; si no, retoma la película donde estaba).
- **4.2.2 – «Desactivado»:** además de ocultar la capa de la app, aviso de 4 s: «Si aún ves subtítulos en pantalla, apágalos con el botón SUBTITLE o en Ajustes de la TV > Accesibilidad» (el chip de webOS 2.0 dibuja la primera pista del MKV por su cuenta).
- **4.2.3 – películas 4K (reemplaza el bloqueo de la 4.2.2):** ya no se bloquea ni se avisa. En 4K (nombre 4K/UHD/2160 o `videoWidth >= 3840`) «Continuar» y adelantar no tocan `currentTime`: la app vuelve a abrir el video en el minuto pedido con `mediaOption` `option.transmission.playTime.start` (ms), como documenta LG. Mientras carga, la barra muestra ese minuto («Yendo a mm:ss…»). Si la TV no respeta ese inicio, avisa una vez, conserva el punto guardado y no vuelve a intentarlo con esa película.
- **4.2.3 – subtítulos que dibuja la TV:** en los MKV la app tapa con negro la franja de abajo (13 % o la banda negra de la película), donde el chip dibuja la primera pista. «Tapar subtítulos de la TV: Sí/No» en «Audio y subtítulos». Los subtítulos elegidos en la app se ven encima. Se mantienen el aviso de 4 s de «Desactivado» y «Abrir en Reproductor de la TV».
- **4.2.4 – Modo Fluido (reemplaza la apertura con `mediaOption` de la 4.2.3, que hacía aparecer subtítulos del MKV):** las películas normales vuelven a ir directo como en la 4.2.1 (sin servicio ni FFmpeg). Solo en webOS 2.0, las películas 4K (`videoWidth >= 3840`, o nombre 4K/UHD/2160: los «4K» de las listas suelen ser MKV de 7–10 GB que la TV entrega como 1920) se abren por el servicio de la app con FFmpeg en **copia directa** (`-c copy`, sin recodificar), **sin subtítulos** (`-sn -dn`) y **desde el segundo pedido** (`-ss`), en MPEG-TS. Adelantar y «Continuar viendo» son un pedido nuevo: la TV nunca salta dentro del MKV. El botón «Modo Fluido: Sí/No» del reproductor lo prende o apaga para cualquier película. Con varios audios, el idioma se elige en «Audio y subtítulos» (FFmpeg entrega ese). Al salir de la película o cambiar de video se corta FFmpeg de inmediato (`/flstop` y, al salir del reproductor, se cancela la suscripción al servicio); con control de flujo, FFmpeg espera si la TV no lee (no acumula memoria). Si el servicio o FFmpeg fallan, la película se abre de forma normal con un aviso.
- **Servicio (`servicio/`, v9):** `service.js` (Node 0.10, ES5) + FFmpeg 7.0.2 estático armhf (el mismo de la 3.0.5; SHA-256 del binario `0afba4a11110e6e402053e0fc14c33a7eb207d7a588688ae87dba471a0f06c71`). El binario no está en git (`.gitignore`): `codigo/pack.sh` → `codigo/mkpkg.py` lo toma de `servicio/ffmpeg` y arma el `.ipk` con ffmpeg 755.
- **4.2.5 – arreglo del «error 0» del Modo Fluido:** la 4.2.4 entregaba MPEG-TS con el audio EAC3 copiado y el reproductor de webOS 2.0 lo rechazaba (error 0). Ahora el servicio entrega como la 3.x que funcionaba en la TV: **MP4 fragmentado, imagen copiada (`-c:v copy`), audio a AAC estéreo** (solo se copia si ya es AAC/MP3), `-sn -dn`, `-ss`. Si la TV cierra y vuelve a pedir el mismo video enseguida, el servicio lo reusa (3 s). Con enlaces `https` se agrega `-tls_verify 0`. Si el Modo Fluido falla, el aviso muestra el error exacto (lo que dijo FFmpeg, vía `/flerr`, o el error del servicio de Luna) y, si es una película 4K, se abre en el **Reproductor de la TV** (`com.webos.app.photovideo`) con el enlace de la película; si no es 4K, de forma normal. El punto de «Continuar viendo» no se pisa.

## Qué trae

- Inicio con portada y filas («Continuar viendo», «Mi lista» y categorías).
- Películas y Series con categorías y cuadrícula; TV en vivo por categorías; búsqueda con teclado en pantalla.
- Ficha con temporadas y capítulos; «Continuar» y «Desde el inicio».
- Reproductor: el primer toque de ◀ ▶ solo muestra la barra; los siguientes adelantan o retroceden y la barra muestra a dónde vas; «Atrás» oculta la barra y luego vuelve a la ficha.
- Varias listas IPTV (las que ya tenías guardadas siguen ahí). Al agregar una lista, la TV muestra un código QR: con el celular se abre `web/lista.html`, se escriben los datos y llegan a la TV cifrados (pasan por ntfy.sh con un canal de nombre al azar; la clave solo está en el QR).
- **Versión de fábrica (4.1.2):** en Ajustes → «Versión de fábrica» se puede volver a la 4.1.2 si una actualización futura falla. La TV guarda una copia completa al usarla por primera vez y, si no la tiene, la baja de la rama `fabrica-4.1.2` de este repositorio, que no se toca nunca. Las listas, «Mi lista» y lo visto se conservan. Si después se instala otro `.ipk` desde la PC, manda ese `.ipk`.
- Control remoto normal y puntero del Magic Remote.
- El contenido para adultos está siempre oculto.

## Instalar

1. Descarga `instalador/YarcoTV_4.2.5.ipk` e instálalo en modo desarrollador (webOS Dev Manager o `ares-install`).
2. Si ya tienes una versión 3.x, la app ofrece la 4.0 sola al abrirla («Instalar ahora»).

La app no trae ninguna cuenta ni lista: cada usuario usa la suya.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `app/` | Archivos de la app tal como van en la TV (también los usa la actualización desde la app) |
| `codigo/` | Código fuente; `codigo/build.sh` arma `app/app.js` y `codigo/pack.sh` el instalador |
| `instalador/` | Instalador `.ipk` |
