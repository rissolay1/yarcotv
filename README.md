# YarcoTV

App para televisores LG con webOS (desde webOS 2.0) que reproduce tu propia lista IPTV (cuenta Xtream o lista M3U): canales en vivo, películas y series, con una interfaz sencilla al estilo Netflix.

Versión actual: **2.1.12** (el instalador es la 2.1.8 y se actualiza sola a la 2.1.12 al abrirla)

## Qué trae

- Canales en vivo, películas y series, con búsqueda, "Continuar viendo" y "Mi lista".
- **Modo normal**: la TV reproduce el video directamente.
- **Modo fluido**: el servicio de la app prepara el video para que la TV lo reproduzca sin cortes; convierte el audio que la TV no soporta (E-AC3, AC3) y mantiene la imagen original (1080p o 4K, sin recomprimir).
- **Idioma y subtítulos** en los dos modos. Solo cambian cuando el usuario los elige; nunca cambian solos.
- Audio y subtítulos se eligen en el mismo panel, sin salir de él.
- Compatible con el control normal y con el puntero del **Magic Remote** (la flecha marca la carátula sin mover las filas; la rueda baja o sube una fila y las flechas laterales pasan las carátulas).

## Instalar en la TV

1. Descarga `instalador/YarcoTV_2.1.8.ipk`.
2. Instálalo en la TV en modo desarrollador (por ejemplo con webOS Dev Manager o `ares-install`).
3. Abre YarcoTV e ingresa los datos de tu propia cuenta IPTV.

La app no trae ninguna cuenta ni lista: cada usuario usa la suya.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `app/` | Archivos de la app tal como van en la TV |
| `servicio/` | Servicio de la app (proxy local y modo fluido) |
| `codigo/` | Código fuente de la app en cuatro partes; `build.sh` las une en `app/app.js` |
| `instalador/` | Instalador `.ipk` listo para la TV |

El programa `ffmpeg` que usa el modo fluido va dentro del instalador; su licencia y origen están en `servicio/ffmpeg-*.txt` y `servicio/THIRD_PARTY.txt`.

## Actualizaciones

La app revisa al iniciar si hay una versión nueva y ofrece instalarla. Los cambios en `app/` llegan así sin reinstalar; los cambios en `servicio/` necesitan instalar el `.ipk` nuevo.
