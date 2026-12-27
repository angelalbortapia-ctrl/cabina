#!/bin/sh
# Hace el paquete para subir a la tele: roku/Cabina-Roku.zip (el manifest va en la raíz del zip).
set -e
cd "$(dirname "$0")/../app"
python3 - <<'P'
import zipfile, os
z = zipfile.ZipFile('../Cabina-Roku.zip', 'w')
for d, _, fs in os.walk('.'):
    for f in sorted(fs):
        p = os.path.join(d, f)[2:]
        z.write(p, p, zipfile.ZIP_STORED if p.endswith(('.png', '.jpg')) else zipfile.ZIP_DEFLATED)
z.close(); print(os.path.getsize('../Cabina-Roku.zip') // 1024, 'KB')
P
