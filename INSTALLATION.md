# Révisions — installation

Appli web familiale de révisions (petite section → 3e) : jeux à la voix, XP, pièces, boutique de récompenses,
récré avec mini-jeux, espace parents protégé par un code PIN.
Tout tourne à la maison : pas de compte, pas d'abonnement, pas d'Internet nécessaire.

## Il faut
- Une machine allumée en permanence sur le réseau de la maison, avec **Docker** et **Docker Compose**
  (NAS Synology/UGREEN, Raspberry Pi 4/5, mini-PC…). L'appli prend quelques dizaines de Mo de mémoire.
- Sur les tablettes/téléphones des enfants : un navigateur récent (Chrome, Safari, Edge, Samsung Internet)
  et le son activé. La voix est celle de l'appareil (une **voix française** installée) ou, à défaut, **celle du serveur**.

**La voix** : espace parents → Réglages → 🔊 Voix pour la choisir, l'écouter et voir comment en installer une plus
naturelle. Sur Android : Paramètres → chercher « synthèse » → moteur **Services vocaux Google** → ⚙️ → Installer les
données vocales → Français (France) ; sur iPad : Réglages → Accessibilité → Contenu énoncé → Voix → Français (version
« améliorée »).
Appareil sans bonne voix (Echo Show, vieille tablette) : dans le même écran, choisir une **voix du serveur** et cocher
« Toujours utiliser la voix du serveur sur cet appareil ». La voix choisie se télécharge une fois (environ 60 Mo) à sa
première écoute : il faut Internet ce jour-là, plus ensuite.

Pas de serveur ? La **version tablette** (plus bas) fait tourner les mêmes jeux directement dans l'appareil.

## Où l'installer

Il faut une machine **allumée en permanence** sur le réseau de la maison, capable de faire tourner Docker.
L'appli est légère (quelques dizaines de Mo de mémoire) : n'importe laquelle de celles-ci suffit.

| Machine | Comment | À savoir |
|---|---|---|
| **NAS** Synology, UGREEN, QNAP, Asustor… | Docker est dans l'appli du NAS (Container Manager, Docker, Container Station…). Le plus simple : se connecter en SSH, `git clone` puis `./installer.sh` | Vérifier que le modèle accepte Docker (les NAS d'entrée de gamme ne l'ont pas toujours) |
| **Raspberry Pi** 4 ou 5 | Raspberry Pi OS 64 bits, Docker avec `curl -fsSL https://get.docker.com \| sh`, puis `./installer.sh` | Préférer un SSD à la carte SD pour la base |
| **Mini-PC, vieux PC portable** sous Linux | Debian/Ubuntu, Docker avec le même script, puis `./installer.sh` | Désactiver la mise en veille |
| **Freebox Delta ou Ultra** | Une machine virtuelle de la Freebox (voir plus bas) | Les Freebox Ultra récentes (révision r1) n'ont plus les VM ; Pop et Révolution n'en ont pas |
| **PC Windows ou Mac** | Docker Desktop, puis `docker compose up -d --build` dans le dossier (WSL ou terminal pour `./installer.sh`) | Marche seulement quand le PC est allumé et pas en veille |
| **Pas de machine du tout** | La **version tablette** (plus bas) : les jeux tournent dans l'appareil | Pas d'espace parents partagé ni de Home Assistant |

Les box Internet des autres opérateurs (Livebox, Bbox, box SFR) ne permettent pas d'installer d'application : il faut une
des machines ci-dessus branchée sur la box.

**L'IA « leçon en photo »** (facultative) : avec Ollama, il faut une machine bien plus costaude (16 Go de mémoire au
moins). Sur un NAS, un Raspberry Pi ou une Freebox, choisir plutôt un service en ligne dans Réglages → IA, ou la laisser
désactivée : tout le reste marche sans.

### Sur une Freebox Delta ou Ultra (machine virtuelle)

1. Freebox OS → Paramètres de la Freebox → **Machines virtuelles** (mode avancé) → ajouter une VM **Debian**,
   512 Mo de mémoire et 8 Go de disque suffisent (essayé sur une Delta : l'appli et son service de mise à jour
   prennent environ 70 Mo, la première construction dure 1 à 2 minutes). Noter l'utilisateur et le mot de passe choisis.
2. Une fois la VM démarrée, s'y connecter (console de Freebox OS ou `ssh <utilisateur>@<ip-de-la-vm>`), puis :
   ```
   sudo apt update && sudo apt install -y git curl
   curl -fsSL https://get.docker.com | sudo sh
   git clone https://github.com/tchangy-studio/revision.git revisions && cd revisions
   sudo ./installer.sh
   ```
3. Dans Freebox OS, donner une **adresse IP fixe** à la VM (Paramètres → DHCP → baux statiques), pour que les
   tablettes la retrouvent toujours.

La Freebox est en ARM 64 bits : pas de souci, l'appli est construite sur place. Si un autre routeur est branché derrière
la Freebox (Wi-Fi maillé en mode routeur, par exemple), vérifier que les tablettes peuvent joindre l'adresse de la VM.

## Installer
1. Récupérer l'appli sur la machine (dépôt public, rien à configurer) :
   `git clone https://github.com/tchangy-studio/revision.git revisions && cd revisions`
   (une version précise : ajouter `--branch v0.13.8`, voir les [tags](https://github.com/tchangy-studio/revision/tags)).
   **Le plus simple** : `./installer.sh` fait les étapes 2 à 4, vérifie que les ports sont libres et propose d'en
   changer sinon (`--verifier` pour vérifier seulement). Ou à la main :
2. Copier `revisions.conf.exemple` en `revisions.conf` et l'adapter (port, prénoms, Home Assistant…).
3. Créer le lien qui permet à Docker de lire le port : `ln -s revisions.conf .env`
4. Lancer : `docker compose up -d --build`
   (erreur « port is already allocated » / « address already in use » : un autre service prend déjà ce port ;
   `./installer.sh --verifier` dit lequel et propose un port libre, à mettre dans `PORT=` ou `HTTPS_PORT=`).
5. Sur la tablette : ouvrir `http://<ip-de-la-machine>:8010` puis « Ajouter à l'écran d'accueil ».
6. **Tout de suite** : ouvrir `http://<ip-de-la-machine>:8010/parents` et choisir le code PIN parents
   (la première personne qui ouvre cette page le définit).

## Régler
- `revisions.conf` : ce qui est propre à la maison (port, fuseau, Home Assistant, reverse proxy, prénoms
  du premier lancement, nom de l'écran, mises à jour). Après modification : `docker compose up -d`.
- Espace parents : joueurs (ajout, classe, compte de test, suppression), boutique (prix, photos, tirage au sort),
  fonds d'écran perso, barème (pièces, XP max par jour, objectif qui ouvre la récré, durée de récré et de récré bonus,
  parties qui rapportent par jeu, chrono), comportements (bonus / malus), rentrée scolaire.
- Données : tout est dans `data/` (base SQLite, réglages, photos, jeton Home Assistant). **Sauvegarder ce dossier.**

## Sécurité
- À garder **sur le réseau de la maison** : ne pas l'exposer sur Internet (le côté enfants n'a pas de mot de passe).
  L'appli écoute en IPv4 seulement ; pour la limiter à une seule adresse de la machine : `HOTE_ECOUTE=<ip-locale>`.
- Premier lancement : le code parent ne peut être choisi qu'avec le **code d'installation** (affiché par
  `./installer.sh`, ou `docker logs revisions`), pour que personne d'autre sur le réseau ne le choisisse avant toi.
- Espace parents : code PIN (6 chiffres conseillés), redemandé dès qu'on quitte la page, après 1 min dans une autre
  appli ou après 10 min sans rien faire. Après 5 codes faux, **cet appareil** attend 1 min, puis 2, 4, 8… jusqu'à 1 h :
  un enfant qui se trompe exprès ne bloque pas le téléphone des parents.
- IA : la clé n'est jamais réaffichée, et elle est effacée si on change d'adresse ou de service (il faut la retaper).
  Avec la tâche IA de Home Assistant, crée un **utilisateur HA non administrateur** pour son jeton.
- Mises à jour : le service `majeur` pilote Docker (c'est ce qui permet la mise à jour en un clic) et n'a aucune clé
  de la machine (dossier vide à la place de `~/.ssh`, sauf `MAJ_SSH`). Il n'installe que des versions **signées par
  Tchangy Studio** : la clé publique (`majeur/signataires`) est figée dans son image, une version non signée est refusée.
  Tu as modifié l'appli toi-même ? `MAJ_SIGNATURE=non` dans `revisions.conf` coupe ce contrôle.
- Home Assistant : son adresse IP **et** un jeton (voir plus bas). Un appareil de la maison ne peut ni lire ni
  modifier les points des enfants à sa place.
- Derrière un reverse proxy (Caddy, Nginx…), mettre son IP dans `PROXY_IPS` : l'appli ne croit l'adresse transmise
  par un proxy (`X-Forwarded-For`) que si elle vient de lui.
- Les modèles 3D et photos de la boutique ne sont pas fournis : chacun met ses propres lots
  (attention aux licences des fichiers téléchargés).

## HTTPS et hors ligne (téléphones)

Espace parents → Réglages → 🔒 **HTTPS et hors ligne**.

1. **Adresse** : celle qu'on tape pour ouvrir Révisions (`revisions.maison`, `192.168.1.20`… plusieurs possibles). Révisions crée
   l'autorité de la maison, **limitée à ces adresses** : installée sur un téléphone, elle ne peut rien certifier d'autre.
   Le HTTPS répond sur le port 8443 (`HTTPS_PORT` dans revisions.conf). Rien à acheter, pas de nom de domaine.
2. **Installer l'autorité** sur chaque appareil : page `/installer` (QR code, étapes Android, iPhone/iPad, Windows, Mac).
3. **Hors ligne** : sur le téléphone, ouvrir l'adresse en https://, puis dans ce même réglage « Activer sur cet appareil ».
   Sans le réseau de la maison, parties, XP, récré, temps d'écran et réglages parents continuent ; boutique et bonus/malus
   attendent le retour. Tout est envoyé au retour sur le Wi-Fi de la maison. Après 7 jours sans synchro, les jeux se bloquent.

Révisions derrière un proxy (Caddy, nginx) qui fait déjà son propre HTTPS : rien à régler ici, ouvrir l'adresse https://
du proxy (c'est alors le certificat du proxy qu'on installe sur les téléphones) ; le hors ligne s'active pareil.
Le réglage vérifie l'adresse et explique ce cas.

## Home Assistant (facultatif)

1. Dans `revisions.conf`, mettre l'adresse IP de Home Assistant dans `HA_IPS`, puis `docker compose up -d`.
2. Dans Home Assistant, installer l'intégration **Révisions** : Paramètres → Marketplace (ou HACS) → ⋮ →
   Dépôts personnalisés → `tchangy-studio/revisions-ha`, catégorie **Intégration** → installer, puis redémarrer.
3. Paramètres → Appareils et services → Ajouter une intégration → **Révisions** :
   - l'adresse **directe** de Révisions (IP et port, par ex. `http://192.168.1.20:8010`), pas une adresse qui passe par un proxy ;
   - le **jeton** : espace parents → onglet 🏠 Home Assistant → Afficher / Copier.

Home Assistant reçoit la tirelire, les révisions du jour, la récré et le niveau de chaque enfant, un bouton par
comportement et les lots à préparer. Un joueur ou un comportement ajouté apparaît tout seul.
Le détail des entités est dans le dépôt [revisions-ha](https://github.com/tchangy-studio/revisions-ha).

Le jeton est créé au premier démarrage (`data/jeton_ha.json`). Si tu penses qu'il a fuité, crée-en un nouveau dans
l'onglet Home Assistant : Home Assistant le redemandera. Pour le fixer toi-même : `HA_JETON=` dans `revisions.conf`.

Sans l'intégration, l'onglet Home Assistant génère aussi une configuration YAML (capteurs REST, commandes, tableau de bord) ;
le jeton se met alors dans `secrets.yaml` (`revisions_jeton: "Bearer <jeton>"`).

Ce que Home Assistant utilise :

| Adresse | Rôle | Accès |
|---|---|---|
| `GET /api/ha` | tirelires, XP, niveaux, récré, achats en attente, classement | Home Assistant (IP + jeton) ou parents |
| `GET /api/comportements` | liste des bonus / malus | libre (rien de personnel) |
| `POST /api/comportement` | donner un bonus / malus | Home Assistant (IP + jeton) ou parents |
| `POST /api/achat/<id>/statut` | marquer un lot comme donné | Home Assistant (IP + jeton) ou parents |

## Mises à jour

**En un clic** : espace parents → ⚙️ Réglages → ⬆️ Mise à jour, ou Home Assistant (Paramètres → Mises à jour) avec
l'intégration Révisions. C'est le petit service `majeur` de `docker-compose.yml` qui s'en charge : il regarde le dépôt
(au plus toutes les 30 minutes), et sur demande fait une copie de `data/revisions.db` (dans `data/sauvegardes/`, les 5
dernières), `git pull`, reconstruit et redémarre Révisions, et remet la version d'avant si la nouvelle ne répond pas.

- Il pilote Docker : il n'a aucun port ouvert, seul Révisions peut l'appeler, avec un secret créé tout seul (`data/maj_secret`).
- Il suit la branche installée (`main` = dernière version publiée) : sur un tag `vX.Y.Z`, il ne propose rien ; `git switch main` pour reprendre.
- Dépôt cloné en `https://` : rien à régler. Cloné en SSH : il utilise la clé de la machine (`/root/.ssh`, ou `MAJ_SSH=/chemin`).
- `docker compose` doit être lancé depuis le dossier de l'appli (le dossier est monté au même chemin dans le service).

À la main, ou pour l'installer la première fois : `git pull && docker compose up -d --build`. Les données (`data/`) et
`revisions.conf` ne sont pas touchés.

Pour être prévenu dans l'espace parents, renseigne dans `revisions.conf` :
- `MAJ_DEPOT=tchangy-studio/revision` (le dépôt GitHub ; c'est la valeur de `revisions.conf.exemple`).
- `MAJ_JETON=` reste vide : il ne sert que pour un dépôt privé (une copie à toi, par exemple).

Puis `docker compose up -d`. Le serveur vérifie au plus toutes les 6 heures ; la liste des nouveautés vient de `NOUVEAUTES.md`.


## Version tablette (sans serveur)

Les mêmes jeux, mais tout tourne et tout est stocké dans la tablette : pour une famille sans serveur.

**Installer** : sur la tablette, ouvrir https://tchangy-studio.github.io/revisions-tablette/ dans Chrome (Android) ou
Safari (iPad), puis « Ajouter à l'écran d'accueil ». Après cette première ouverture, elle marche sans Internet.
Sur iPad, passer par l'écran d'accueil est important : Safari peut effacer les données d'un site ouvert seulement
dans le navigateur et pas utilisé pendant quelques semaines.

**Mises à jour** : toutes seules. Quand la tablette a Internet, elle regarde s'il y a une nouvelle version, la
télécharge en arrière-plan et l'installe quand l'appli n'est pas à l'écran (jamais au milieu d'un jeu) ; au retour,
« ✨ Nouvelle version installée ». Les données des enfants ne sont pas touchées.

**Données** : elles ne sont que dans la tablette. L'espace parents a un onglet 💾 Sauvegarde : à utiliser
régulièrement (une tablette réinitialisée ou un navigateur vidé efface tout). La version tablette n'a pas de lien avec
Home Assistant, et deux tablettes ne partagent rien.

Pour les curieux : elle est assemblée par `autonome/construire.mjs` (aussi au build Docker, et servie sur `/tablette`
d'un serveur pour l'essayer). `autonome/publier.sh` la publie sur le dépôt public `revisions-tablette` (GitHub Pages) :
seul le résultat assemblé est publié, le code source reste ici. Elle est toujours construite depuis un tag `vX.Y.Z`
déjà poussé (jamais depuis le dossier de travail), et chez l'auteur `revisions-tablette.timer` (dans `autonome/`)
publie tout seul chaque nouveau tag, au plus une heure après.
