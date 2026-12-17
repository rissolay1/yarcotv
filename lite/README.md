# YarcoTV Lite (solo LG webOS 2.0)

App aparte, escrita desde cero para la TV con webOS 2.0. YarcoTV 4.2.12 queda para webOS 3.0 en adelante.
Se instala al lado de YarcoTV (otro ícono, `com.yarcotv.lite`), con su propio servicio (`com.yarcotv.lite.service`, puerto 9298).
Las listas se guardan aparte: hay que agregarlas una vez en Lite (con el código QR o a mano).

## Por qué
En la TV con webOS 2.0, YarcoTV no siempre reconocía la versión de la TV (el navegador de webOS 2 dice «Chrome/34»)
y abría las películas por el camino de webOS 3: sin el servicio, la TV daba «código 0». Lite no adivina nada: está hecha solo para webOS 2.

## Cómo reproduce
- **.mkv**: siempre por el servicio local. Corrige la cabecera para el chip de webOS 2 (oculta las pistas de subtítulos,
  enlaza el índice). «Continuar» y adelantar piden al servicio un MKV que empieza en ese minuto (`/mkv?u=…&t=…`): la TV
  nunca vuelve a 0:00. Mantener la tecla acelera (10 s → 30 s → 1 min) y el salto se hace una sola vez al soltar.
- **Audio**: lo elige el usuario (nunca cambia solo). Con `&a=N` el servicio deja solo esa pista de audio para el chip
  (las otras pasan a tipo 33 en lo que recibe la TV, mismo largo; el archivo no cambia) y el video sigue en el mismo punto.
- **Subtítulos**: los dibuja la app con los textos que el servicio va guardando (`/subs`). También .srt/.vtt externos.
- **.mp4 y TV en vivo**: directo al reproductor de la TV (en vivo: m3u8 o ts, prueba el otro si uno falla).
- Si el video se detiene 25 s, se reconecta desde el mismo punto (hasta 3 veces). Si no arranca en 75 s, avisa el motivo
  y ofrece Reintentar, «Abrir en Reproductor de la TV» o Volver.

## Carpetas
- `codigo/`: fuentes (ES5, CSS sin flexbox ni gap). `python lite/codigo/build.py` arma `app/`; `python lite/codigo/mkpkg.py` arma el .ipk en `instalador/`.
- `app/`: lo que se instala (y de donde se descargan las actualizaciones: `lite/app/version.json`).
- `servicio/`: servicio local (copia del de YarcoTV v14 + lista de pistas con idioma + elección de audio).

## Versiones
- **1.0.0**: primera versión. Probada en el simulador con la lista real: película .mkv 4K-pesada arranca en ~10 s,
  «Continuar» 15:21 → reproduciendo 15:27 en 10 s, mantener → 3 s saltó 0:14 → 14:11 y reprodujo ahí en ~10 s,
  cambio de audio sin perder el minuto, subtítulos en español sincronizados, lista enviada por QR desde el celular.
  Falta confirmar en la TV real con webOS 2.0 (audio Dolby y TV en vivo no se pueden reproducir en el simulador).
