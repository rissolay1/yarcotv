# YarcoTV

App para televisores LG con webOS (desde webOS 2.0) que reproduce tu propia lista IPTV (cuenta Xtream o lista M3U): canales en vivo, películas y series, con una interfaz sencilla al estilo Netflix.

Versión actual: **3.0.0** (instalador `instalador/YarcoTV_3.0.0.ipk`)

## Qué trae

- Canales en vivo, películas y series, con búsqueda, "Continuar viendo" y "Mi lista".
- Funciona en todas las TVs LG con webOS, desde webOS 2.0 hasta las más nuevas. La app reconoce la versión por el navegador y el modelo de la TV:
  - **webOS 2 y 3** (TVs 2015–2016): películas y series van en modo fluido.
  - **webOS 4 en adelante**: la TV reproduce directo; si el audio no es compatible o el video no arranca, pasa sola al modo fluido.
- **Modo normal**: la TV reproduce el video directamente.
- **Modo fluido**: el servicio de la app prepara el video para que la TV lo reproduzca sin cortes; convierte el audio que la TV no soporta (E-AC3, AC3) y mantiene la imagen original (1080p o 4K, sin recomprimir).
- **Idioma y subtítulos** en los dos modos. Solo cambian cuando el usuario los elige; nunca cambian solos.
- Audio y subtítulos se eligen en el mismo panel, sin salir de él.
- Compatible con el control normal y con el puntero del **Magic Remote** (la flecha marca la carátula sin mover las filas; la rueda baja o sube una fila y las flechas laterales pasan las carátulas).

## Instalar en la TV

1. Descarga `instalador/YarcoTV_3.0.0.ipk`.
2. Instálalo en la TV en modo desarrollador (por ejemplo con webOS Dev Manager o `ares-install`).
3. Abre YarcoTV e ingresa los datos de tu propia cuenta IPTV.

La app no trae ninguna cuenta ni lista: cada usuario usa la suya.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `app/` | Archivos de la app tal como van en la TV |
| `servicio/` | Servicio de la app (modo fluido con FFmpeg, inicio de sesión con QR y video de prueba) |
| `codigo/` | Código fuente de la app en cuatro partes; `build.sh` las une en `app/app.js` |
| `instalador/` | Instalador `.ipk` listo para la TV |

El programa `ffmpeg` que usa el modo fluido va dentro del instalador; su licencia y origen están en `servicio/ffmpeg-*.txt` y `servicio/THIRD_PARTY.txt`.

## Si un video no abre

En el aviso de error está el botón **Probar la TV**: reproduce un video corto que viene dentro de la app, sin internet. Si ese video se ve, la TV está bien y el problema es la conexión con el proveedor en ese momento.

## Actualizaciones

La app revisa al iniciar si hay una versión nueva y ofrece instalarla. Los cambios en `app/` llegan así sin reinstalar; los cambios en `servicio/` necesitan instalar el `.ipk` nuevo.
