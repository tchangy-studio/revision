#!/bin/sh
# Révisions — installation et vérification des ports (Tchangy Studio)
#   ./installer.sh             vérifie les ports, propose d'en changer s'ils sont pris, puis lance l'appli
#   ./installer.sh --verifier  vérifie seulement (ne lance rien)
#   ./installer.sh --oui       sans questions : prend tout seul le premier port libre
set -e
cd "$(dirname "$0")"

OUI=0; VERIF=0
for a in "$@"; do
  case "$a" in
    -y|--oui) OUI=1 ;;
    --verifier) VERIF=1 ;;
    -h|--aide|--help) sed -n '2,5p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Option inconnue : $a (voir --aide)"; exit 1 ;;
  esac
done

DOSSIER=$(pwd)

# ---------- Docker ----------
command -v docker >/dev/null 2>&1 || { echo "❌ Docker n'est pas installé : https://docs.docker.com/engine/install/"; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "❌ « docker compose » est introuvable (paquet docker-compose-plugin)."; exit 1; }

# ---------- revisions.conf et .env ----------
if [ ! -f revisions.conf ]; then
  cp revisions.conf.exemple revisions.conf
  echo "📝 revisions.conf créé à partir de l'exemple (prénoms, Home Assistant… à adapter ensuite)."
fi
[ -e .env ] || { ln -s revisions.conf .env; echo "🔗 Lien .env créé (Docker y lit les ports)."; }

lire() { # lire VAR DEFAUT
  v=$(grep -E "^$1=" revisions.conf | tail -1 | cut -d= -f2- | tr -d ' "'"'")
  [ -n "$v" ] && echo "$v" || echo "$2"
}
ecrire() { # ecrire VAR VALEUR : remplace la ligne, ou la ligne commentée, ou ajoute à la fin
  awk -v var="$1" -v val="$2" '
    BEGIN { fait = 0 }
    !fait && ($0 ~ "^" var "=" || $0 ~ "^# *" var "=") { print var "=" val; fait = 1; next }
    { print }
    END { if (!fait) print var "=" val }' revisions.conf > revisions.conf.tmp
  cat revisions.conf.tmp > revisions.conf && rm -f revisions.conf.tmp   # garde le lien .env intact
}

# ---------- ports ----------
ecoute() { # un programme de la machine écoute-t-il ce port ?
  if command -v ss >/dev/null 2>&1; then
    ss -ltn 2>/dev/null | awk 'NR>1 {print $4}' | grep -Eq "[:.]$1\$"
  elif command -v netstat >/dev/null 2>&1; then
    netstat -ltn 2>/dev/null | awk '{print $4}' | grep -Eq "[:.]$1\$"
  else
    return 1
  fi
}
conteneur() { # nom du conteneur Docker qui publie ce port (vide sinon)
  docker ps --format '{{.Names}}|{{.Ports}}' 2>/dev/null | grep -E "[:]$1->" | head -1 | cut -d'|' -f1
}
a_nous() { # le port est-il déjà celui de Révisions (installation déjà lancée) ?
  docker ps --filter "label=com.docker.compose.project.working_dir=$DOSSIER" --format '{{.Ports}}' 2>/dev/null \
    | grep -Eq "[:]$1->"
}
pris() { a_nous "$1" && return 1; ecoute "$1" || [ -n "$(conteneur "$1")" ]; }
libre() { p=$(($1 + 1)); while pris "$p"; do p=$((p + 1)); done; echo "$p"; }

demander() { # demander QUESTION DEFAUT -> réponse (défaut si --oui ou pas de terminal)
  if [ "$OUI" = 1 ] || [ ! -r /dev/tty ]; then echo "$2"; return; fi
  printf '%s ' "$1" > /dev/tty
  read -r r < /dev/tty || r=""
  echo "${r:-$2}"
}

verifier() { # verifier VAR DEFAUT NOM
  port=$(lire "$1" "$2")
  if a_nous "$port"; then echo "✅ $3 : port $port (Révisions tourne déjà dessus)."; return; fi
  if ! pris "$port"; then
    echo "✅ $3 : port $port libre."
    return
  fi
  qui=$(conteneur "$port"); [ -n "$qui" ] && qui=" (conteneur « $qui »)" || qui=""
  prop=$(libre "$port")
  echo "⚠️  $3 : le port $port est déjà utilisé sur cette machine$qui."
  if [ "$VERIF" = 1 ]; then
    echo "    → mets par exemple $1=$prop dans revisions.conf (ou relance sans --verifier)."
    PROBLEME=1; return
  fi
  while :; do
    rep=$(demander "    Utiliser le port $prop à la place ? [O/n ou un autre numéro]" "o")
    case "$rep" in
      o|O|oui|Oui|"") choix=$prop ;;
      n|N|non|Non) echo "    ❌ Arrêt : choisis un port libre pour $1 dans revisions.conf."; exit 1 ;;
      *[!0-9]*) echo "    Réponds o, n ou un numéro de port."; continue ;;
      *) choix=$rep ;;
    esac
    if [ "$choix" -lt 1024 ] || [ "$choix" -gt 65535 ]; then echo "    Choisis un port entre 1024 et 65535."; continue; fi
    if pris "$choix"; then echo "    Le port $choix est pris aussi."; prop=$(libre "$choix"); continue; fi
    ecrire "$1" "$choix"
    echo "    ✅ $1=$choix enregistré dans revisions.conf."
    break
  done
}

PROBLEME=0
echo "🔎 Vérification des ports…"
verifier PORT 8010 "Appli (http)"
verifier HTTPS_PORT 8443 "HTTPS"
[ "$VERIF" = 1 ] && exit $PROBLEME

# ---------- lancement ----------
echo "🚀 Lancement…"
docker compose up -d --build
ip=$(hostname -I 2>/dev/null | awk '{print $1}'); [ -n "$ip" ] || ip="<ip-de-la-machine>"
port=$(lire PORT 8010)
echo
echo "✅ Révisions tourne : http://$ip:$port"
# code d'installation : dans data/ (lisible par root seulement) ou, sinon, dans le journal de l'appli
code_inst() {
  [ -e data/parent.json ] && return 0
  c=$(cat data/code_installation.txt 2>/dev/null | tr -dc 0-9)
  [ -n "$c" ] || c=$(docker logs revisions 2>&1 | sed -n "s/.*code d'installation \([0-9]\{6\}\).*/\1/p" | tail -1)
  echo "$c"
}
deja_choisi() { [ -e data/parent.json ]; }
i=0; code=""
while [ $i -lt 40 ]; do
  code=$(code_inst); [ -n "$code" ] && break
  deja_choisi && break
  sleep 1; i=$((i + 1))
done
if [ -n "$code" ]; then
  echo "👉 Tout de suite : http://$ip:$port/parents pour choisir le code parent."
  echo "🔑 Code d'installation à taper sur cette page : $code"
  echo "   (il protège le choix du code parent : sans lui, n'importe qui sur le réseau pourrait le choisir avant toi)"
elif ! deja_choisi; then
  echo "👉 http://$ip:$port/parents pour choisir le code parent ; le code d'installation : docker logs revisions | grep installation"
fi
