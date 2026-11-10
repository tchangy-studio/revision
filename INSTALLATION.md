# Révisions — installation

Appli web familiale de révisions (grande section → CE1 pour l'instant) : jeux à la voix, XP, pièces,
boutique de récompenses, récré avec mini-jeux, espace parents protégé par un code PIN.
Tout tourne à la maison : pas de compte, pas d'abonnement, pas d'Internet nécessaire.

## Il faut
- Une machine allumée en permanence sur le réseau de la maison, avec **Docker** et **Docker Compose**
  (NAS Synology/UGREEN, Raspberry Pi 4/5, mini-PC…). L'appli prend quelques dizaines de Mo de mémoire.
- Sur les tablettes/téléphones des enfants : un navigateur récent (Chrome, Safari, Edge, Samsung Internet)
  avec une **voix française** installée (c'est la synthèse vocale de l'appareil qui parle) et le son activé.

## Installer
1. Copier le dossier `revisions` sur la machine.
2. Copier `revisions.conf.exemple` en `revisions.conf` et l'adapter (port, prénoms, Home Assistant…).
3. Créer le lien qui permet à Docker de lire le port : `ln -s revisions.conf .env`
4. Lancer : `docker compose up -d --build`
5. Sur la tablette : ouvrir `http://<ip-de-la-machine>:8010` puis « Ajouter à l'écran d'accueil ».
6. **Tout de suite** : ouvrir `http://<ip-de-la-machine>:8010/parents` et choisir le code PIN parents
   (la première personne qui ouvre cette page le définit).

## Régler
- `revisions.conf` : ce qui est propre à la maison (port, fuseau, Home Assistant, reverse proxy, prénoms
  du premier lancement, nom de l'écran). Après modification : `docker compose up -d`.
- Espace parents : joueurs (ajout, niveau, compte de test), boutique (prix, photos), fonds d'écran perso,
  barème (pièces, XP max par jour, objectif qui ouvre la récré, durée de récré, chrono), comportement.
- Données : tout est dans `data/` (base SQLite + réglages + photos). **Sauvegarder ce dossier.**

## Sécurité
- À garder **sur le réseau de la maison** : ne pas l'exposer sur Internet (le côté enfants n'a pas de mot de passe).
- Les modèles 3D et photos de la boutique ne sont pas fournis : chacun met ses propres lots
  (attention aux licences des fichiers téléchargés).

## Home Assistant (facultatif)
- Mettre l'IP de Home Assistant dans `HA_IPS` : HA peut alors ajouter/retirer des points de comportement
  (`POST /api/comportement {"enfant": "...", "code": "met_table"}`) et marquer un achat comme fait
  (`POST /api/achat/<id>/statut {"statut": "fait"}`) sans code PIN.
- Capteurs : `GET /api/ha` (pièces, XP, niveau, achats en attente, classement) → capteur REST toutes les 60 s.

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
