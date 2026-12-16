#!/bin/sh
# Instalador .ipk de YarcoTV: la app y el servicio «Modo Fluido» (solo lo usa webOS 2.0). No lleva datos de ninguna lista.
cd "$(dirname "$0")/.." || exit 1
python3 codigo/mkpkg.py
