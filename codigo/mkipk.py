#!/usr/bin/env python3
# Escribe el .ipk como lo hacen las herramientas de LG: archivo "ar" con nombres sin "/" al final.
import sys, os, time
out, files = sys.argv[1], sys.argv[2:]
with open(out, 'wb') as o:
    o.write(b'!<arch>\n')
    for f in files:
        data = open(f, 'rb').read()
        name = os.path.basename(f)
        hdr = '%-16s%-12d%-6d%-6d%-8s%-10d`\n' % (name, int(time.time()), 0, 0, '100644', len(data))
        assert len(hdr) == 60
        o.write(hdr.encode()); o.write(data)
        if len(data) % 2: o.write(b'\n')
