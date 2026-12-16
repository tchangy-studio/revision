#!/bin/sh
# Publie la version tablette sur GitHub Pages : dépôt public revisions-tablette, qui ne contient que le résultat
# assemblé (code compacté), sous licence PolyForm Noncommercial. Le code source reste dans ce dépôt-ci.
#
# Elle est toujours construite depuis une release : un tag vX.Y.Z déjà poussé sur GitHub, jamais depuis le dossier
# de travail. Ainsi la tablette suit exactement les versions de Révisions.
#
# Usage : autonome/publier.sh            publie le dernier tag s'il n'est pas déjà en ligne
#         autonome/publier.sh v0.7.3     publie ce tag-là (même s'il est déjà en ligne)
#         autonome/publier.sh --auto     comme sans argument, mais silencieux s'il n'y a rien à faire
#                                        (lancé toutes les heures par revisions-tablette.timer)
# Il faut la clé d'écriture du dépôt revisions-tablette (hôte ssh github-revisions-tablette).
set -eu
ICI=$(cd "$(dirname "$0")" && pwd)
RACINE=$(dirname "$ICI")
DEPOT=${TABLETTE_DEPOT:-git@github-revisions-tablette:tchangy-studio/revisions-tablette.git}
ADRESSE=${TABLETTE_ADRESSE:-https://tchangy-studio.github.io/revisions-tablette/}
AUTO=""; TAG=""
case "${1:-}" in
  --auto) AUTO=1 ;;
  v*) TAG=$1 ;;
  "") ;;
  *) echo "usage : $0 [--auto | vX.Y.Z]" >&2; exit 2 ;;
esac
dire() { [ -n "$AUTO" ] || echo "$@"; }

# une seule publication à la fois
exec 9>/tmp/revisions-tablette.lock
flock -n 9 || { dire "publication déjà en cours"; exit 0; }

cd "$RACINE"
git fetch -q --tags origin
if [ -z "$TAG" ]; then
  TAG=$(git tag -l 'v[0-9]*' | sort -V | tail -1)
  [ -n "$TAG" ] || { echo "aucun tag vX.Y.Z" >&2; exit 1; }
  FORCER=""
else
  git rev-parse -q --verify "refs/tags/$TAG" >/dev/null || { echo "tag $TAG introuvable" >&2; exit 1; }
  FORCER=1
fi
COMMIT=$(git rev-list -n 1 "$TAG")
COURT=$(git rev-parse --short "$COMMIT")
VERSION=$(git show "$TAG:VERSION" | tr -d '[:space:]')
[ "v$VERSION" = "$TAG" ] || { echo "le tag $TAG contient VERSION=$VERSION : publication refusée" >&2; exit 1; }

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

if ! git clone -q --depth 1 "$DEPOT" "$TMP/pages" 2>/dev/null; then
  git init -q "$TMP/pages"
  git -C "$TMP/pages" remote add origin "$DEPOT"
fi
EN_LIGNE=$(sed -n 's/.*"tag": *"\([^"]*\)".*/\1/p' "$TMP/pages/version.json" 2>/dev/null || true)
if [ -z "$FORCER" ] && [ -n "$EN_LIGNE" ]; then
  if [ "$EN_LIGNE" = "$TAG" ]; then dire "déjà en ligne : $TAG"; exit 0; fi
  if [ "$(printf '%s\n%s\n' "$EN_LIGNE" "$TAG" | sort -V | tail -1)" = "$EN_LIGNE" ]; then dire "en ligne $EN_LIGNE, plus récent que $TAG"; exit 0; fi
fi

echo "assemblage de la version tablette $VERSION (tag $TAG, commit $COURT)…"
mkdir "$TMP/src"
git archive "$TAG" | tar -x -C "$TMP/src"
docker build -q --target tablette -t revisions-tablette-assemblage "$TMP/src" >/dev/null
docker run --rm --entrypoint tar revisions-tablette-assemblage -C /b/autonome/www -c . > "$TMP/www.tar"

cd "$TMP/pages"
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
tar -xf "$TMP/www.tar"
cp "$TMP/src/LICENSE.md" LICENSE.md
touch .nojekyll
printf '{"version": "%s", "tag": "%s", "commit": "%s", "publie": "%s"}\n' "$VERSION" "$TAG" "$COURT" "$(date -u +%Y-%m-%dT%H:%MZ)" > version.json
cat > README.md <<EOF
# Révisions — version tablette

Appli familiale de révisions (petite section → CM2) : jeux à la voix, XP, pièces, boutique de récompenses,
récré avec mini-jeux, espace parents protégé par un code. Tout tourne et tout est gardé dans la tablette :
pas de compte, pas de serveur, pas de publicité, rien n'est envoyé nulle part.

**Version $VERSION** — à ouvrir sur la tablette : $ADRESSE puis « Ajouter à l'écran d'accueil ».
Elle marche ensuite sans Internet et se met à jour toute seule quand Internet est là.

Ce dépôt ne contient que l'appli assemblée, publiée automatiquement à chaque version de Révisions.

Licence : PolyForm Noncommercial 1.0.0 (voir LICENSE.md) — libre pour les familles, les écoles et les associations ;
pas de vente ni d'usage dans un service payant sans l'accord de Tchangy Studio.
EOF
git add -A
git -c "user.name=Tchangy Studio" -c user.email=tchangystudio@gmail.com commit -q -m "Révisions tablette $VERSION (tag $TAG, commit $COURT)"
git push -q origin HEAD:main
echo "publié : Révisions tablette $VERSION → $ADRESSE"
