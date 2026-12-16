#!/bin/sh
# Instalador .ipk de YarcoTV: la app + el servicio liviano de webOS 2.0 (corrige la cabecera de los .mkv; sin FFmpeg). No lleva datos de ninguna lista.
cd "$(dirname "$0")/.." || exit 1
python3 codigo/mkpkg.py
