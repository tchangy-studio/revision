# Révisions

> 🚧 **Version 0.x : en construction.** Ça marche au quotidien, mais tout peut encore bouger (niveaux, jeux, réglages).

Petite appli web familiale pour réviser en jouant, de la grande section au CE1 pour l'instant (programmes de l'Éducation nationale). Les autres niveaux arrivent.

- Jeux courts lus à voix haute (lettres et sons, calcul, problèmes, français, anglais, heure, monnaie…), avec une explication à chaque erreur.
- XP, niveaux, avatars et fonds d'écran ; pièces à dépenser dans une boutique que les parents remplissent (temps d'écran, objets…).
- Plafond d'XP par jour et « récré » de mini-jeux quand l'objectif du jour est atteint.
- Espace parents protégé par un code : joueurs, boutique, fonds, réglages.
- API facultative pour Home Assistant.

Aucune dépendance côté navigateur, aucun service extérieur : un conteneur Docker (FastAPI + SQLite) et un navigateur avec une voix française.

👉 Installation : voir [INSTALLATION.md](INSTALLATION.md).

## Mettre à jour

```sh
git pull
docker compose up -d --build
```

Tes données (`data/`) et tes réglages (`revisions.conf`) ne sont pas dans le dépôt : une mise à jour ne les touche pas.

## Proposer une correction ou un jeu

Crée une branche, fais ta modification et ouvre une pull request. Les jeux sont tous dans `app/static/jeux.js` (une question = `gen()` qui renvoie la consigne, le texte lu, les choix, la bonne réponse et l'explication).
