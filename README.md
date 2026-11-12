# Révisions

> 🚧 **Version 0.x : en construction.** Ça marche au quotidien, mais tout peut encore bouger (niveaux, jeux, réglages).

Appli web familiale pour réviser en jouant, de la **petite section au CM2**, en suivant les programmes de l'Éducation nationale.
Tout tourne à la maison : pas de compte, pas d'abonnement, pas besoin d'Internet.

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
    mesures, conjugaison, fonctions, homophones, participe passé.
- XP, niveaux, avatars et fonds d'écran ; un plafond d'XP par jour.
- **Récré** : des mini-jeux quand l'objectif du jour est atteint, et une **récré bonus** quand les révisions du jour sont finies.
- **Pièces** à dépenser dans une **boutique** remplie par les parents (temps d'écran, objets, tirage au sort…).
- Un jeu ne rapporte plus de points s'il est refait juste après lui-même ni au-delà de quelques parties par jour (réglable).

**Pour les parents** (espace protégé par un code PIN, redemandé dès qu'on quitte la page ou après 10 min sans rien faire)
- Joueurs (classe, compte de test, suppression avec archive), boutique (prix, photos), fonds d'écran perso, barème, comportements
  (bonus / malus comme « Met la table » ou « N'écoute pas »).
- Achats à préparer, historique.
- **Rentrée** : à partir du 1er septembre, l'appli propose de passer chaque enfant dans la classe au-dessus.
- Bandeau quand une **nouvelle version** est disponible, avec les nouveautés.

**Deux façons de l'utiliser**
- **Avec un serveur** (Docker) : les données sont sur le serveur, plusieurs tablettes peuvent jouer.
- **Version tablette** : les mêmes jeux sans serveur, tout est gardé dans l'appareil, avec un onglet Sauvegarde.
  À ouvrir sur https://tchangy-studio.github.io/revisions-tablette/ (elle se met à jour toute seule), ou sur `/tablette` d'un serveur pour l'essayer.

**Home Assistant** (facultatif) : tirelire, révisions du jour, récré et niveau de chaque enfant, un bouton par bonus / malus,
les lots à préparer et une notification quand un enfant achète. Avec l'intégration
[revisions-ha](https://github.com/tchangy-studio/revisions-ha) (installable depuis HACS / Marketplace).
L'accès de Home Assistant est protégé par son adresse IP **et** un jeton (voir [INSTALLATION.md](INSTALLATION.md#home-assistant-facultatif)).

Aucune dépendance côté navigateur, aucun service extérieur : un conteneur Docker (FastAPI + SQLite) et un navigateur avec une voix française.

👉 Installation : [INSTALLATION.md](INSTALLATION.md) · Nouveautés : [NOUVEAUTES.md](NOUVEAUTES.md)

## Mettre à jour

**En un clic** : espace parents → ⚙️ Réglages → ⬆️ Mise à jour (ou dans Home Assistant avec l'intégration Révisions :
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
`jeux.js` (GS / CE1), `jeux_cp.js`, `jeux_ce2.js`, `jeux_cm.js` (CM1 / CM2). Une question = `gen()` qui renvoie la consigne, le texte lu,
les choix, la bonne réponse et l'explication.

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE.md) : Révisions est libre pour un usage **non commercial** : les familles, les
écoles, les associations, les bibliothèques peuvent l'installer, le modifier et le partager gratuitement. Le vendre, ou
l'utiliser dans un produit ou un service payant, demande l'accord de Tchangy Studio.
