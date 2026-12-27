#!/bin/bash
# publica.sh "mensaje" : corre las pruebas y pasa esta rama a main sin TRASPASO.md ni traspaso/
set -e; cd "$(dirname "$(readlink -f "$0")")/.."; node --test tests/*.test.js >/tmp/pruebas.txt 2>&1 || { tail -40 /tmp/pruebas.txt; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo 'Falta guardar cambios en la rama'; exit 1; }
git fetch -q origin main; X=$(mktemp -u); GIT_INDEX_FILE=$X git read-tree HEAD; GIT_INDEX_FILE=$X git rm -rq --cached TRASPASO.md traspaso; T=$(GIT_INDEX_FILE=$X git write-tree); rm -f $X
C=$(git commit-tree $T -p origin/main -m "$1"); echo "antes: $(git rev-parse --short origin/main)  ahora: $(git rev-parse --short $C)"; git diff --stat origin/main $C | tail -1; git push -q origin $C:refs/heads/main
