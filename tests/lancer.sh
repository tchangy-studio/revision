#!/bin/sh
# Tests fonctionnels de Révisions sur une installation neuve et jetable (jamais les vraies données).
# Usage : tests/lancer.sh [image]   (par défaut : construit l'image du dossier courant, sans toucher à l'appli en service)
# Code de sortie 0 = tout passe. Résultat lisible dans tests/dernier.txt
set -u
cd "$(dirname "$0")/.."
IMAGE=${1:-}
NOM=revisions-test-$$
TMP=$(mktemp -d /tmp/revisions-test.XXXXXX)
fin() { docker rm -f $NOM >/dev/null 2>&1; rm -rf "$TMP"; }
trap fin EXIT INT TERM
if [ -z "$IMAGE" ]; then
  IMAGE=revisions-test:local
  docker build -q -t $IMAGE . >/dev/null || { echo "ÉCHEC : construction de l'image"; exit 2; }
fi
docker run -d --name $NOM -v "$TMP":/data -e JOUEURS="Alice:CE1:switch,Bob:CP" -e TZ=CET-1CEST,M3.5.0,M10.5.0/3 \
  -e HA_IPS=127.0.0.1 "$IMAGE" >/dev/null || { echo "ÉCHEC : démarrage"; exit 2; }
i=0
until docker exec $NOM python -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8010/api/config')" 2>/dev/null; do
  i=$((i + 1)); [ $i -gt 30 ] && { echo "ÉCHEC : l'appli ne démarre pas"; docker logs --tail 30 $NOM; exit 2; }; sleep 1
done
# le testeur partage le réseau du conteneur (127.0.0.1 = Home Assistant autorisé) et lit son dossier data
mkdir -p /var/cache/revisions-tests-pip
docker run --rm --network container:$NOM -v "$TMP":/data-test -v "$PWD/tests":/tests:ro -v /var/cache/revisions-tests-pip:/root/.cache/pip \
  python:3.12-slim sh -c "pip install -q --root-user-action=ignore pytest==8.3.4 httpx==0.28.1 2>/dev/null && cd /tmp && python -m pytest -q -p no:cacheprovider /tests/fonctionnels" \
  > tests/dernier.txt 2>&1
R=$?
tail -25 tests/dernier.txt
exit $R
