# YarcoTV

App para televisores LG con webOS (webOS 2 y 3, modelos 2015–2016, y más nuevos) que reproduce tu propia lista IPTV (cuenta Xtream): TV en vivo, películas y series, con un diseño al estilo de las apps de streaming.

Versión actual: **4.2.11** (instalador `instalador/YarcoTV_4.2.11.ipk`)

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

## webOS 2.0 (4.2.1 a 4.2.8)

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
- **4.2.6 – sin Modo Fluido; películas y series en el reproductor de la TV:** se quitó por completo el Modo Fluido (servicio, FFmpeg y sus avisos): el instalador vuelve a llevar solo la app. En webOS 2.0, las películas y series se abren en el reproductor de LG (`com.webos.app.photovideo`, y `com.webos.app.mediadiscovery` si el primero falla), como IPTV Smarters: adelanta en 4K sin volver a 0:00 y maneja sus propios idiomas y subtítulos. Ajustes › «Reproductor de películas»: **Nativo de TV** (por defecto en webOS 2.0, recomendado para 4K) o **Interno de la app**. Si la TV no deja abrir su reproductor, la película se abre en la app. Los canales en vivo y webOS 3.0+ siguen igual. El reproductor de la TV no recibe el minuto: al continuar, la app avisa por dónde ibas.
- **4.2.7 – corrector de cabecera MKV (servicio liviano, sin FFmpeg):** el instalador vuelve a llevar un servicio pequeño (`servicio/service.js`, Node, puerto local 9198) que solo usa webOS 2.0 con películas y series `.mkv`. Pasa el video tal cual y corrige unos pocos bytes del principio del archivo: (1) las pistas de subtítulos quedan ocultas para el chip de la TV (antes dibujaba solo la marcada «predeterminada/forzada», p. ej. «Español Forzado», aunque en la app estuvieran apagados); (2) si el índice de saltos (Cues) solo estaba anotado al final del archivo (pasa en 4K pesadas como Clayface), se enlaza desde el principio y la TV ya no vuelve a 0:00 al adelantar. No usa `setSubtitleEnable` ni `com.webos.media`. Los idiomas y subtítulos que eliges en la app se leen directo del proveedor y siguen igual. Si el servicio no responde, el video se abre directo como antes. Ajustes › «Reproductor de películas» vuelve a **Interno de la app** por defecto (con «Continuar viendo»); **Nativo de TV** sigue como opción. webOS 3.0+ y los canales en vivo no cambian.
- **4.2.11 – mantener presionado y flujo 4K (webOS 2.0, servicio v13):** (1) Mantener ◀ ▶: con una 4K la TV entrega las repeticiones de la tecla con pausas largas y la app aplicaba el salto a mitad de camino; ahora el salto se aplica al soltar (`keyup`, con respaldo de 1,5 s), el avance crece con el tiempo que se mantiene (10 s, 30 s y 60 s por paso, un paso cada 0,2 s como máximo) y, si ya hay un salto en camino, se suma desde ese punto. La barra muestra el destino mientras se mantiene. Toques sueltos: igual que antes. webOS 3.0: sin cambios. (2) Servicio: reserva de lectura de 16 MB por conexión (la conexión con el proveedor no se frena cada vez que la TV deja de leer un momento); si el proveedor ignora el rango pedido, no se toma como dato; la lectura del índice al final del archivo se reintenta y una falla pasajera no se guarda. Medido: el servicio procesa ~7.800 MB/s en la PC (subtítulos + tiempos), no es cuello de botella.
- **4.2.10 – adelantar en 4K pesadas (webOS 2.0, servicio v12):** (1) El MKV que arma el servicio para un salto ahora es un archivo «normal» para el chip: los tiempos de cada bloque (Cluster → Timestamp) se restan para que empiece en 0:00, la duración de la cabecera es lo que queda, y su tamaño queda por debajo de 4 GB (Equalizer 3 pesa 10 GB); al llegar a ese tope la app sigue sola con otro salto desde el mismo minuto. Solo cambian los bytes de esos números (mismo largo); los subtítulos se siguen leyendo con los tiempos originales. (2) Barra: mientras carga un salto muestra el minuto pedido (antes 0:00); la app suma el inicio del bloque (`PL.toff`, exacto con `rebase`). (3) Un salto por el servicio que no llega se reintenta desde el mismo minuto y, si sigue sin llegar, aparece «No se pudo adelantar» con «Reintentar»: nunca se pasa al video directo, que empezaba en 0:00. (4) Proveedor lento: el servicio cuenta los bytes que llegan (`/ssstat`); al abrir y durante la reproducción la app espera mientras lleguen datos (en 4K cada bloque pesa varios MB) y reabre solo tras 30 s sin recibir nada. (5) Si los datos del archivo no llegaron al abrir, se piden de nuevo con el video andando. 1080p/720p y webOS 3.0 sin cambios.
- **4.2.8 – salto por el servicio, subtítulos elegidos y webOS 3.0 limpio:** (1) webOS 2.0, `.mkv` de más de 4 GB (o en los que un salto normal volvió a 0:00, eso se recuerda por película): al adelantar o en «Continuar viendo» la app vuelve a abrir el video con `/mkv?u=…&t=SEG` y el servicio (v11) arma un MKV que empieza en el bloque de video de ese minuto (cabecera corregida, Segment de tamaño desconocido, SeekHead/Cues de la cabecera como Void, y el archivo desde ahí byte por byte, con Range). La TV no salta dentro del archivo. La app suma el minuto de inicio si la TV cuenta desde 0. Los archivos de hasta 4 GB siguen con el salto normal de la TV (1080p/720p igual que antes). (2) Subtítulos elegidos en webOS 2.0: el servicio guarda los textos de las pistas de subtítulos de los mismos bytes que pasan hacia la TV (`/subs`), sin conexiones extra al proveedor; si no responde, la app los lee como antes. (3) Conexiones: una conexión que la TV dejó más de 60 s sin leer se cierra cuando abre otra del mismo video (el proveedor cuenta las conexiones de todas las TVs de la cuenta). Por el servicio se espera hasta 60 s a que el proveedor responda antes de probar directo. (4) webOS 3.0+: el control de subtítulos de la 4.2.6 (`subGuard`, que cambiaba las pistas del video cada segundo) y el filtro de `#subBox` quedan solo para webOS 2.0: webOS 3.0 reproduce y salta como en la 4.2.1.
- **Capa de subtítulos de la app:** solo dibuja el subtítulo que el usuario eligió en «Audio y subtítulos»; las pistas que el navegador activaría solas (default) se ocultan mientras esté en «Desactivado». El menú de idiomas y subtítulos no cambió.

## Qué trae

- Inicio con portada y filas («Continuar viendo», «Mi lista» y categorías).
- Películas y Series con categorías y cuadrícula; TV en vivo por categorías; búsqueda con teclado en pantalla.
- Ficha con temporadas y capítulos; «Continuar» y «Desde el inicio».
- Reproductor: el primer toque de ◀ ▶ solo muestra la barra; los siguientes adelantan o retroceden y la barra muestra a dónde vas; «Atrás» oculta la barra y luego vuelve a la ficha.
- Varias listas IPTV (las que ya tenías guardadas siguen ahí). Al agregar una lista, la TV muestra un código QR: con el celular se abre `web/lista.html`, se escriben los datos y llegan a la TV cifrados (pasan por ntfy.sh con un canal de nombre al azar; la clave solo está en el QR).
- **Versión de fábrica (4.2.8, la estable):** desde la 4.2.9, Ajustes → «Versión de fábrica» vuelve a la 4.2.8, que vive en la rama `estable-4.2.8` (etiqueta `v4.2.8-estable`) y no se toca nunca. Se descarga una vez y queda guardada en la TV; tus listas, «Mi lista» y «Continuar viendo» se conservan. Instalar otro `.ipk` desde la PC vuelve a la versión del `.ipk`. La rama `fabrica-4.1.2` sigue en GitHub sin cambios.
- Control remoto normal y puntero del Magic Remote.
- El contenido para adultos está siempre oculto.

## Instalar

1. Descarga `instalador/YarcoTV_4.2.11.ipk` e instálalo en modo desarrollador (webOS Dev Manager o `ares-install`).
2. Si ya tienes una versión 3.x, la app ofrece la 4.0 sola al abrirla («Instalar ahora»).

La app no trae ninguna cuenta ni lista: cada usuario usa la suya.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `app/` | Archivos de la app tal como van en la TV (también los usa la actualización desde la app) |
| `codigo/` | Código fuente; `codigo/build.sh` arma `app/app.js` y `codigo/pack.sh` el instalador |
| `instalador/` | Instalador `.ipk` |
