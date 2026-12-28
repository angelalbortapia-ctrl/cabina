# sube.sh VIEJA NUEVA: cambia el número de versión en todos lados
cd "$(dirname "$(readlink -f "$0")")/../.."; sed -i "s/?v=$1/?v=$2/g; s/^const V = $1;/const V = $2;/" sw.js index.html; sed -i "s/^const VER = $1;/const VER = $2;/" app.js; sed -i "s/^const VER = $1; /const VER = $2; /" vuela/js/app.js; sed -i "s/?v=$1\b/?v=$2/g" vuela/index.html; echo "{\"v\":$2}" > version.json
grep -rn "v=$1\b\|V = $1;\|VER = $1;" sw.js index.html app.js; grep -c "v=$2" sw.js index.html; cat version.json
