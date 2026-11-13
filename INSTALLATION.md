# Révisions — installation

Appli web familiale de révisions (petite section → CM2) : jeux à la voix, XP, pièces, boutique de récompenses,
récré avec mini-jeux, espace parents protégé par un code PIN.
Tout tourne à la maison : pas de compte, pas d'abonnement, pas d'Internet nécessaire.

## Il faut
- Une machine allumée en permanence sur le réseau de la maison, avec **Docker** et **Docker Compose**
  (NAS Synology/UGREEN, Raspberry Pi 4/5, mini-PC…). L'appli prend quelques dizaines de Mo de mémoire.
- Sur les tablettes/téléphones des enfants : un navigateur récent (Chrome, Safari, Edge, Samsung Internet)
  avec une **voix française** installée (c'est la synthèse vocale de l'appareil qui parle) et le son activé.

**La voix** : espace parents → Réglages → 🔊 Voix pour la choisir, l'écouter et voir comment en installer une plus
naturelle. Sur Android : Paramètres → chercher « synthèse » → moteur **Services vocaux Google** → ⚙️ → Installer les
données vocales → Français (France) ; sur iPad : Réglages → Accessibilité → Contenu énoncé → Voix → Français (version
« améliorée »).

Pas de serveur ? La **version tablette** (plus bas) fait tourner les mêmes jeux directement dans l'appareil.

## Installer
1. Récupérer le dossier `revisions` sur la machine (`git clone …` ou copie).
2. Copier `revisions.conf.exemple` en `revisions.conf` et l'adapter (port, prénoms, Home Assistant…).
3. Créer le lien qui permet à Docker de lire le port : `ln -s revisions.conf .env`
4. Lancer : `docker compose up -d --build`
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
- Espace parents : code PIN, redemandé dès qu'on quitte la page, après 1 min dans une autre appli ou après 10 min
  sans rien faire ; blocage temporaire après plusieurs codes faux.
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
- Dépôt privé : il utilise la clé SSH de la machine (`/root/.ssh`, ou `MAJ_SSH=/chemin` dans l'environnement de `docker compose`).
- `docker compose` doit être lancé depuis le dossier de l'appli (le dossier est monté au même chemin dans le service).

À la main, ou pour l'installer la première fois : `git pull && docker compose up -d --build`. Les données (`data/`) et
`revisions.conf` ne sont pas touchés.

Pour être prévenu dans l'espace parents, renseigne dans `revisions.conf` :
- `MAJ_DEPOT=compte/revisions` (le dépôt GitHub) ;
- `MAJ_JETON=…` si le dépôt est privé : un jeton GitHub « fine-grained » limité à ce dépôt, droit *Contents* en lecture seule.

Puis `docker compose up -d`. Le serveur vérifie au plus toutes les 6 heures ; la liste des nouveautés vient de `NOUVEAUTES.md`.

### Installer avec une clé fournie (dépôt privé)

Tant que le dépôt est privé, l'auteur peut te donner une **clé de lecture** : une clé SSH qui ne peut que lire ce
dépôt (clé de déploiement GitHub, ou clé d'un compte « machine » invité en lecture). Elle ne permet ni de modifier le
code ni d'accéder à autre chose. Garde-la pour toi : si elle circule, l'auteur la remplace et tout le monde doit
mettre la nouvelle.

1. Range la clé dans un dossier à part, sous le nom `id_ed25519`, lisible seulement par toi :
   ```
   mkdir -p /root/revisions-cle && cd /root/revisions-cle
   # y copier le fichier reçu sous le nom id_ed25519, puis :
   chmod 700 . && chmod 600 id_ed25519
   ssh-keyscan github.com > known_hosts
   ```
2. Télécharge l'appli avec cette clé :
   ```
   GIT_SSH_COMMAND="ssh -i /root/revisions-cle/id_ed25519 -o IdentitiesOnly=yes -o UserKnownHostsFile=/root/revisions-cle/known_hosts" \
     git clone git@github.com:tchangy-studio/revision.git revisions
   ```
3. Suis « Installer » plus haut, en ajoutant dans `revisions.conf` : `MAJ_SSH=/root/revisions-cle`
   (le service de mise à jour lira la clé dans ce dossier, rien d'autre de la machine).

Ensuite, le bouton ⬆️ Mise à jour marche comme chez tout le monde. Si un jour il affiche « dépôt injoignable »,
c'est souvent que la clé a été changée : remplace `id_ed25519` par la nouvelle, rien d'autre à refaire.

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
