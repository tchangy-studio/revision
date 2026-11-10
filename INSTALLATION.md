# Révisions — installation

Appli web familiale de révisions (petite section → CM2) : jeux à la voix, XP, pièces, boutique de récompenses,
récré avec mini-jeux, espace parents protégé par un code PIN.
Tout tourne à la maison : pas de compte, pas d'abonnement, pas d'Internet nécessaire.

## Il faut
- Une machine allumée en permanence sur le réseau de la maison, avec **Docker** et **Docker Compose**
  (NAS Synology/UGREEN, Raspberry Pi 4/5, mini-PC…). L'appli prend quelques dizaines de Mo de mémoire.
- Sur les tablettes/téléphones des enfants : un navigateur récent (Chrome, Safari, Edge, Samsung Internet)
  avec une **voix française** installée (c'est la synthèse vocale de l'appareil qui parle) et le son activé.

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

Dans le dossier de l'appli : `git pull && docker compose up -d --build`. Les données (`data/`) et `revisions.conf` ne sont pas touchés.

Pour être prévenu dans l'espace parents, renseigne dans `revisions.conf` :
- `MAJ_DEPOT=compte/revisions` (le dépôt GitHub) ;
- `MAJ_JETON=…` si le dépôt est privé : un jeton GitHub « fine-grained » limité à ce dépôt, droit *Contents* en lecture seule.

Puis `docker compose up -d`. Le serveur vérifie au plus toutes les 6 heures ; la liste des nouveautés vient de `NOUVEAUTES.md`.

## Version tablette (sans serveur)

Les mêmes jeux, mais tout tourne et tout est stocké dans la tablette : pour une famille sans serveur.
Elle est assemblée automatiquement au build Docker et servie sur `/tablette` pour l'essayer.
Pour l'assembler à la main : `cd autonome && npm install terser@5.36.0 && node construire.mjs` (résultat dans `autonome/www`).
L'espace parents a un onglet 💾 Sauvegarde : à utiliser régulièrement, car les données ne sont que dans l'appareil.
La version tablette n'a pas de lien avec Home Assistant.
