#!/bin/sh
# Publie la version tablette sur GitHub Pages : dépôt public revisions-tablette, qui ne contient que le résultat
# assemblé (code compacté), sous licence PolyForm Noncommercial. Le code source reste dans ce dépôt-ci.
# Usage : autonome/publier.sh   (depuis la machine qui a la clé d'écriture du dépôt revisions-tablette)
set -eu
ICI=$(cd "$(dirname "$0")" && pwd)
RACINE=$(dirname "$ICI")
DEPOT=${TABLETTE_DEPOT:-git@github-revisions-tablette:tchangy-studio/revisions-tablette.git}
ADRESSE=${TABLETTE_ADRESSE:-https://tchangy-studio.github.io/revisions-tablette/}
VERSION=$(cat "$RACINE/VERSION")

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

echo "assemblage de la version tablette $VERSION…"
cd "$RACINE"
docker build -q --target tablette -t revisions-tablette-assemblage . >/dev/null
docker run --rm --entrypoint tar revisions-tablette-assemblage -C /b/autonome/www -c . > "$TMP/www.tar"

if ! git clone -q --depth 1 "$DEPOT" "$TMP/pages" 2>/dev/null; then
  git init -q "$TMP/pages"
  git -C "$TMP/pages" remote add origin "$DEPOT"
fi
cd "$TMP/pages"
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
tar -xf "$TMP/www.tar"
cp "$RACINE/LICENSE.md" LICENSE.md
touch .nojekyll
cat > README.md <<EOF
# Révisions — version tablette

Appli familiale de révisions (petite section → CM2) : jeux à la voix, XP, pièces, boutique de récompenses,
récré avec mini-jeux, espace parents protégé par un code. Tout tourne et tout est gardé dans la tablette :
pas de compte, pas de serveur, pas de publicité, rien n'est envoyé nulle part.

**Version $VERSION** — à ouvrir sur la tablette : $ADRESSE puis « Ajouter à l'écran d'accueil ».
Elle marche ensuite sans Internet et se met à jour toute seule quand Internet est là.

Ce dépôt ne contient que l'appli assemblée, publiée automatiquement à chaque version.

Licence : PolyForm Noncommercial 1.0.0 (voir LICENSE.md) — libre pour les familles, les écoles et les associations ;
pas de vente ni d'usage dans un service payant sans l'accord de Tchangy Studio.
EOF
git add -A
if git diff --cached --quiet; then
  echo "rien de nouveau à publier ($VERSION)"
  exit 0
fi
git -c user.name=tchangy -c user.email=tchangystudio@gmail.com commit -q -m "Révisions tablette $VERSION"
git push -q origin HEAD:main
echo "publié : Révisions tablette $VERSION → $ADRESSE"
