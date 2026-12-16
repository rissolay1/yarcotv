#!/bin/sh
# Instalador .ipk de YarcoTV: solo la app (sin servicios ni FFmpeg). No lleva datos de ninguna lista.
cd "$(dirname "$0")/.." || exit 1
python3 codigo/mkpkg.py
