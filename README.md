# RéviXP

[![Version](https://img.shields.io/github/v/tag/tchangy-studio/revision?label=version&sort=semver)](https://github.com/tchangy-studio/revision/tags)
[![Licence](https://img.shields.io/badge/licence-PolyForm%20Noncommercial-blue)](LICENSE.md)

> Anciennement « Révisions ». Les adresses (revisions.home), le dépôt et l'intégration Home Assistant gardent l'ancien nom.

> 🚧 **Version 0.x : en construction.** Ça marche au quotidien, mais tout peut encore bouger (niveaux, jeux, réglages).

Appli web familiale pour réviser en jouant, de la **petite section à la 3e**, en suivant les programmes de l'Éducation nationale.
Tout tourne à la maison : pas de compte, pas d'abonnement, pas besoin d'Internet.

⭐ **RéviXP vous plaît ?** Une étoile sur GitHub aide d'autres familles à le trouver.

## Ce que fait l'appli

**Pour les enfants**
- Des jeux courts lus à voix haute, avec une explication à chaque erreur :
  - **PS / MS** : combien, le plus, grand ou petit, suites, ma lettre, le rang, en tout ;
  - **GS** : lettres, premier son, rimes, syllabes, compter, formes, jours, couleurs ;
  - **CP** : sons, syllabes, lecture de mots et de phrases, nombres jusqu'à 100, calcul mental, problèmes, monnaie, heure ;
  - **CE1** : additions, soustractions, tables, doubles et moitiés, nombres jusqu'à 1 000, fractions, heure, monnaie,
    conjugaison, nature des mots, accords, anglais ;
  - **CE2** : calcul mental, opérations posées, divisions, nombres jusqu'à 10 000, problèmes, mesures, durées, conjugaison,
    homophones, sujet et verbe (pavé numérique à partir du CE2) ;
  - **CM1 / CM2** : calcul, opérations posées, décimaux, fractions, grands nombres, multiples, proportionnalité, problèmes,
    mesures, conjugaison, fonctions, homophones, participe passé ;
  - **6e → 3e** (programmes des cycles 3 et 4) : nombres et calcul (relatifs, fractions, calcul littéral, équations,
    puissances, fonctions), problèmes (pourcentages, statistiques, probabilités), géométrie (Pythagore, Thalès,
    trigonométrie…), français, anglais, **histoire-géographie** et **sciences** ; une question défi ⭐ de la classe suivante.
- XP, niveaux, avatars et fonds d'écran ; un plafond d'XP par jour.
- **Récré** : des mini-jeux quand l'objectif du jour est atteint, et une **récré bonus** quand les révisions du jour sont finies.
- **Pièces** à dépenser dans une **boutique** remplie par les parents (temps d'écran, objets, tirage au sort…).
- Un jeu ne rapporte plus de points s'il est refait juste après lui-même ni au-delà de quelques parties par jour (réglable).
- **Temps d'utilisation** : une limite par jour et par enfant (1 h au départ), comptée sur le serveur même quand les enfants
  se partagent la tablette ; l'appli prévient 5 minutes avant la fin et laisse finir la partie en cours.
- **Heures d'ouverture** (8 h – 19 h 30 au départ) : en dehors, l'appli dit que ce n'est pas l'heure de jouer.
- **Code secret en images** (facultatif) : l'enfant ouvre son profil en touchant ses deux images ; après 3 erreurs, le profil
  est bloqué 5 minutes (un parent peut le rouvrir tout de suite).
- Chaque jeu commence par sa règle, affichée et lue ; en jeu, l'appli passe en plein écran et l'écran ne se met pas en veille.

**Pour les parents** (espace protégé par un code PIN, redemandé dès qu'on quitte la page ou après 10 min sans rien faire)
- Cinq onglets : **Aujourd'hui** (lots à préparer, temps de chaque enfant avec +15 min d'un toucher, bonus / malus,
  profils bloqués), **Enfants**, **Stats** (parties et réussite par jeu), **Boutique**, **Réglages**.
- Joueurs (classe, compte de test, suppression avec archive), boutique (prix, photos), fonds d'écran perso, barème, comportements
  (bonus / malus comme « Met la table » ou « N'écoute pas »), historique.
- **Voix** : la voix française de l'appareil (à choisir et écouter, avec les étapes pour en installer une plus naturelle),
  ou **la voix du serveur** pour les appareils qui n'en ont pas de bonne (Echo Show, vieilles tablettes) : cinq voix
  françaises au choix (Siwis, Jessica, Tom, Pierre, Gilles), et une case pour l'imposer appareil par appareil. Si la voix
  de l'appareil ne démarre pas, celle du serveur prend le relais toute seule.
- **IA : leçon en photo** (facultatif) : photographier une leçon pour en faire un quiz. Le service se choisit dans Réglages → IA :
  aucun, Ollama en local, Anthropic, Google, compatible OpenAI ou la tâche IA de Home Assistant (la clé reste sur le serveur).
- **Rentrée** : à partir du 1er septembre, l'appli propose de passer chaque enfant dans la classe au-dessus.
- **Mise à jour en un clic**, avec un bandeau et les nouveautés quand une version sort.
- **À propos** : version, licence, toutes les nouveautés, les remerciements à nos soutiens, et un bouton pour signaler
  un bug ou proposer une idée.

**Trois façons de l'utiliser**
- **Avec un serveur** (Docker) : les données sont sur le serveur, plusieurs tablettes peuvent jouer.
- **Hors ligne sur les téléphones** (avec un serveur) : ouvert en `https://` (HTTPS « maison » créé par l'appli, rien à
  acheter, page `/installer` avec QR code), on l'active appareil par appareil. En voiture ou en vacances, les enfants jouent
  quand même ; tout est renvoyé au serveur au retour sur le Wi-Fi de la maison, chaque partie comptée une seule fois, avec
  les plafonds du jour où elle a été jouée.
- **Version tablette** : les mêmes jeux sans serveur, tout est gardé dans l'appareil, avec un onglet Sauvegarde.
  Cette sauvegarde peut ensuite être importée dans un serveur (fusion enfant par enfant) le jour où tu en installes un.
  À ouvrir sur https://tchangy-studio.github.io/revisions-tablette/ (elle se met à jour toute seule), ou sur `/tablette` d'un serveur pour l'essayer.

**Home Assistant** (facultatif) : tirelire, révisions du jour, récré et niveau de chaque enfant, temps utilisé et restant
(avec la limite réglable et du temps à donner en plus), un bouton par bonus / malus, « Débloquer le profil », les lots à
préparer, une notification quand un enfant achète, et la mise à jour dans Paramètres → Mises à jour. Avec l'intégration
[revisions-ha](https://github.com/tchangy-studio/revisions-ha) (installable depuis HACS / Marketplace).
L'accès de Home Assistant est protégé par son adresse IP **et** un jeton (voir [INSTALLATION.md](INSTALLATION.md#home-assistant-facultatif)).

Aucune dépendance côté navigateur, aucun service extérieur : un conteneur Docker (FastAPI + SQLite) et un navigateur.
Seule exception, facultative : chaque voix du serveur se télécharge une fois (environ 60 Mo, vérifiée), à sa première
écoute ; ensuite tout reste à la maison.

## Installer

Il faut une machine allumée en permanence avec Docker : NAS, Raspberry Pi, mini-PC, Freebox Delta / Ultra…
(tous les cas : [où l'installer](INSTALLATION.md#où-linstaller)). Pas de compte ni de clé : le dépôt est public.

```sh
git clone https://github.com/tchangy-studio/revision.git revisions
cd revisions
./installer.sh
```

`installer.sh` crée `revisions.conf`, vérifie que les ports (8010 et 8443) sont libres et **propose d'en prendre
d'autres s'ils sont déjà utilisés** (par un autre conteneur, par exemple), puis lance l'appli. `./installer.sh --verifier`
vérifie sans rien lancer ; `--oui` répond tout seul. Prénoms, Home Assistant… se règlent ensuite dans `revisions.conf`.

Puis ouvrir `http://<ip-de-la-machine>:8010/parents` pour choisir le code PIN parents. Le détail (voix, HTTPS, Home Assistant,
version tablette) est dans [INSTALLATION.md](INSTALLATION.md) · Nouveautés : [NOUVEAUTES.md](NOUVEAUTES.md)

### Versions

Chaque version publiée porte un **tag** `vX.Y.Z` (liste : [tags](https://github.com/tchangy-studio/revision/tags),
ou `git tag` dans le dossier). La branche `main` est toujours sur la dernière version publiée ; c'est elle que suit la
mise à jour en un clic. Pour installer une version précise :

```sh
git clone --branch v0.13.8 https://github.com/tchangy-studio/revision.git revisions
```

Sur un tag, la mise à jour en un clic est en pause (elle suit une branche) : pour la retrouver, `git switch main`
puis `docker compose up -d --build`.

## Mettre à jour

**En un clic** : espace parents → Réglages → Mise à jour (ou dans Home Assistant avec l'intégration Révisions :
Paramètres → Mises à jour). Une copie des données est faite avant, et si la nouvelle version ne démarre pas, la version
d'avant est remise toute seule.

À la main, ou la toute première fois (pour installer le service de mise à jour) :

```sh
git pull
docker compose up -d --build
```

Tes données (`data/`) et tes réglages (`revisions.conf`) ne sont pas dans le dépôt : une mise à jour ne les touche pas.

## Proposer une correction ou un jeu

Crée une branche, fais ta modification et ouvre une pull request. Les jeux sont dans `app/static/` : `jeux_mat.js` (PS / MS),
`jeux.js` (GS / CE1), `jeux_cp.js`, `jeux_ce2.js`, `jeux_cm.js` (CM1 / CM2), `jeux_college.js` et `jeux_college2.js` (6e → 3e). Une question = `gen()` qui renvoie la consigne, le texte lu,
les choix, la bonne réponse et l'explication.

## Soutenir

Fait en binôme avec Claude, sur le temps libre d'un papa de 4 enfants.
Si RéviXP aide tes enfants, un café est toujours apprécié : [ko-fi.com/tchangystudio](https://ko-fi.com/tchangystudio) ☕

Tu veux apparaître dans les remerciements de l'appli (espace parents → Réglages → À propos) ? Écris « RéviXP »
dans ton message Ko-fi. Ton nom n'apparaît que dans RéviXP, pas dans les autres applis Tchangy Studio, et il est
retiré sur simple demande.

**Contributeurs** : Momo (moms93), tests sur tablette et remontées de bugs. Merci aussi pour son soutien sur Ko-fi ☕

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE.md) : Révisions est libre pour un usage **non commercial** : les familles, les
écoles, les associations, les bibliothèques peuvent l'installer, le modifier et le partager gratuitement. Le vendre, ou
l'utiliser dans un produit ou un service payant, demande l'accord de Tchangy Studio.
