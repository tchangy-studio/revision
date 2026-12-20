# Révisions — nouveautés

Versions 0.x : en construction, tout peut encore bouger.

## 0.13.11 — 20/12/2026
- **Autorité HTTPS en P-384** : les nouvelles autorités de la maison utilisent une clé P-384 (au lieu de P-256). Chrome et Edge refuseront à partir de mars 2027 les autorités publiques en P-256 ; une autorité maison n'est pas visée, mais on prend de l'avance.
- Les installations existantes gardent leur autorité. Espace parents → Réglages → HTTPS : un bouton **« Passer en P-384 »** la remplace quand vous le décidez (il faudra la réinstaller sur chaque appareil).

## 0.13.10 — 19/12/2026
- **Contributeurs** (espace parents → Réglages → À propos) : une nouvelle carte remercie celles et ceux qui aident à faire RéviXP. Premier nom : Momo, pour ses tests sur tablette, ses remontées de bugs… et son soutien sur Ko-fi. Merci ! ☕

## 0.13.9 — 19/12/2026 · correctif
- **Nom des lettres M et N** : la tablette lisait « trouve la lettre e accent grave, N » (merci Momo). La voix de l'appareil épelait le mot « èn » qu'elle ne connaissait pas. Le M se dit maintenant « aime » et le N « haine », des mots que toutes les voix savent lire.

## 0.13.8 — 19/12/2026
- **Merci à nos soutiens** (espace parents → Réglages → À propos) : les personnes qui soutiennent RéviXP sur Ko-fi et qui l'ont demandé y apparaissent, seulement dans RéviXP. Le lien Ko-fi est aussi là.

## 0.13.7 — 18/12/2026 · correctif
- **Nom des lettres, voix de l'appareil** : le souci de Momo venait de la tablette, avec sa propre voix. « eu » écrit seul se lit comme le verbe (« j'ai eu ») : le E sonnait U. Les lettres E, M et N s'écrivent désormais « euh », « èm », « èn » pour toutes les voix (appareil et serveur).

## 0.13.6 — 18/12/2026 · correctif
- **Voix du serveur** : elle lisait le E (« eu ») comme un U et le M (« ème ») comme « yèm » : dans « Écoute et trouve la lettre », la lettre entendue n'était pas dans les propositions (merci Momo). Corrigé, ainsi que les sons isolés lus de travers (« é » lu « e accent aigu », « in », « ch », « gn ») ; « j'ai eu » se lit toujours correctement.
- **Voix** : quand la voix de l'appareil ne démarrait pas, la voix du serveur pouvait relire la question précédente par-dessus la nouvelle. Corrigé.

## 0.13.5 — 18/12/2026
- **Choisir la voix** (espace parents → Réglages → Voix) : cinq voix du serveur au choix (Siwis, Jessica, Tom, Pierre, Gilles), chacune avec « Écouter » ; le choix vaut pour toute la maison. Chaque voix ne se télécharge qu'à la première écoute.
- **Toujours la voix du serveur** : une case, appareil par appareil, pour un appareil dont la voix ne plaît pas.

## 0.13.4 — 18/12/2026
- **Son sur Echo Show (et autres navigateurs sans voix)** : quand le navigateur ne sait pas lire à voix haute, c'est le serveur RéviXP qui lit les questions, avec une voix française (et anglaise pour les jeux d'anglais) installée avec l'appli. Rien ne part sur Internet. Pour essayer sur n'importe quel appareil : ajouter `?voix=serveur` à l'adresse.
- **Petits sons des jeux** : l'audio se réveille au premier toucher de l'écran (certains navigateurs le laissaient muet).

## 0.13.3 — 17/12/2026
- **Une étoile sur GitHub ?** Dans l'espace parents, une petite carte propose de mettre une étoile au projet, une semaine après la première visite (« Plus tard » la cache 30 jours, « Non merci » pour toujours). Toujours disponible dans Réglages → À propos. Ça aide d'autres familles à trouver RéviXP.

## 0.13.2 — 17/12/2026 · correctif
- **Tirage surprise** : il plantait dès qu'un lot de la boutique coûtait 50 pièces ou moins (sur l'appli maison comme sur la version tablette). Corrigé.
- **Tests automatiques** : 32 tests rejouent ce que fait une famille (quiz, boutique, tirage, espace parents, Home Assistant) sur une installation jetable, avant chaque mise à jour publiée (`tests/lancer.sh`).

## 0.13.1 — 16/12/2026 · sécurité
- **Mises à jour signées** : chaque version est signée par Tchangy Studio, et la mise à jour en un clic refuse une version sans cette signature (« version refusée : elle n'est pas signée »). Même si le compte GitHub était piraté, personne ne pourrait installer une fausse version chez toi.

## 0.13.0 — 16/12/2026 · sécurité
- **IA** : la clé (ou le jeton Home Assistant) est effacée dès qu'on change l'adresse du service, pas seulement le service : impossible de la faire envoyer ailleurs avec « Tester ». Les adresses internes de RéviXP sont refusées.
- **Code parent** : après 5 codes faux, seul **l'appareil** qui se trompe attend (1 min, puis 2, 4, 8… jusqu'à 1 h) ; un enfant ne peut plus bloquer le téléphone des parents. Le code est haché plus solidement (converti tout seul à la prochaine connexion) ; 6 chiffres conseillés.
- **Premier lancement** : le code parent se choisit avec un **code d'installation** affiché par `./installer.sh` (ou `docker logs revisions`), pour que personne d'autre sur le réseau ne le choisisse avant les parents.
- **Docker** : le service de mise à jour ne reçoit plus les clés SSH de la machine (seulement avec `MAJ_SSH`, pour un dépôt cloné en SSH) ; l'appli écoute en IPv4 seulement, et `HOTE_ECOUTE` limite à une adresse.

## 0.12.1 — 16/12/2026
- **Version tablette** : nouvelle page **« Version maison »** (espace parents → Réglages) qui explique ce qu'apporte l'appli installée à la maison (plusieurs appareils, Home Assistant, leçon en photo…), sur quoi l'installer (NAS, Raspberry Pi, mini-PC, Freebox Delta ou Ultra) et comment y reprendre les points des enfants.
- **Installation** : le dépôt est public, plus besoin de clé ni de jeton. `./installer.sh` vérifie que les ports sont libres et propose d'en changer avant de lancer l'appli ; la doc couvre tous les cas (NAS, Raspberry Pi, Freebox, Windows / Mac…).

## 0.12.0 — 16/12/2026
- **Une leçon en photo devient un quiz** (espace parents → Réglages → IA) : on photographie la leçon du cahier, l'IA en tire des questions à choix multiple avec leur explication, qu'on relit avant de les proposer. *Première étape : les leçons se préparent et se relisent côté parents ; le jeu « Mes leçons » côté enfants viendra ensuite.*
- **Chaque maison choisit son IA** : aucune (par défaut), un modèle local avec Ollama (rien ne sort de la maison), Anthropic (Claude), Google (Gemini), tout service compatible OpenAI, ou la tâche IA de Home Assistant. La clé reste sur le serveur et ne se réaffiche jamais ; un bouton « Tester » vérifie que le service répond.
- **Collège** : beaucoup plus de questions en histoire (27 repères de plus), en géographie (20 de plus) et en sciences (22 de plus).

## 0.11.1 — correctif : l’appli restait vide (nom en double dans les jeux du collège)

## 0.11.0 — 15/12/2026
- **Le collège arrive : 6e, 5e, 4e et 3e** (programmes du cycle 3 pour la 6e, du cycle 4 ensuite). Dans l'espace parents, chaque enfant peut être mis dans l'une de ces classes ; à la rentrée, le CM2 passe en 6e.
- Nombres et calcul : priorités de calcul, décimaux, nombres relatifs, fractions (de la 6e à la 3e), calcul littéral (réduire, développer, identités remarquables, factoriser), équations (dont produit nul), puissances et écriture scientifique, fonctions (image, antécédent, linéaire / affine), diviseurs, nombres premiers et PGCD.
- Problèmes : pourcentages (hausses et baisses), statistiques (moyenne, médiane, étendue) et probabilités, vitesses et conversions.
- Géométrie : cercle et disque, angles, aires, Pythagore, Thalès, volumes, agrandissement-réduction, trigonométrie.
- Français : conjugaison de tous les temps du collège (subjonctif, conditionnel, temps composés), fonctions grammaticales et propositions, orthographe et accord du participe passé, figures de style.
- Anglais : verbes irréguliers, grammaire (présent, prétérit, present perfect, comparatifs, modaux, passif).
- Deux nouvelles familles : **Histoire-géographie** (repères chronologiques des programmes, géographie) et **Sciences** (SVT, physique-chimie).
- Comme pour l'école : on reste dans le programme de la classe (les notions des classes d'avant reviennent pour réviser), avec une question défi ⭐ de la classe suivante, sauf en 3e.

## 0.10.32 — 06/12/2026
- Maternelle, « Ma lettre » : six sortes de questions au lieu d'une (reconnaître son prénom parmi ceux de la famille, retrouver la même lettre, la première lettre ; en moyenne section aussi une lettre du prénom, la lettre qui manque, compter les lettres). Défi : la dernière lettre.

## 0.10.31 — 05/12/2026
- Trésor royal devient un fond animé (la couronne s'entoure de pièces d'or, le renardeau sur son trône) : les 19 fonds sont maintenant illustrés.

## 0.10.30 — 05/12/2026
- Galaxie devient un fond animé : la galaxie tourne et le petit extraterrestre passe en soucoupe (image fixe si les fonds animés sont coupés).

## 0.10.29 — 05/12/2026
- Jungle sauvage illustrée (les animaux aux tambours).
- Vaisseaux de l'espace devient un fond animé : la vidéo du poste de pilotage tourne en boucle derrière l'appli (image fixe si les fonds animés sont coupés).

## 0.10.28 — 04/12/2026
- 2 nouveaux fonds illustrés : Neige et Égouts ninja.

## 0.10.27 — 04/12/2026
- 5 nouveaux fonds illustrés : Monde en cubes, Sorciers, Volcan, Concert et Arc-en-ciel.

## 0.10.26 — 04/12/2026
- 3 nouveaux fonds illustrés : Espace, Champignons géants et Coucher de soleil.

## 0.10.25 — 04/12/2026
- 4 nouveaux fonds illustrés : Océan, Jungle, Bonbons et Orage électrique.

## 0.10.24 — 04/12/2026
- Fonds d'écran illustrés : le premier, « Nuit étoilée » (forêt, lanternes et ciel étoilé), est un vrai dessin derrière l'appli ; les autres suivront.
- Page « Avatars et fonds » : les fonds en grandes cartes sur 2 colonnes, avec le nom et le niveau en pastilles, un cadenas rond et un cadre doré sur le fond choisi.

## 0.10.23 — 04/12/2026
- Avatars illustrés : les 16 avatars sont maintenant de vrais dessins (poussin, chat, chien, renard, panda…) à la place des emojis, partout (« Qui joue ? », en-tête, avatars, classements, récré, passage de niveau).
- 4 nouveaux avatars à débloquer après la couronne : singe, chat fêtard, lapin et cochon (niveaux 17 à 20).

## 0.10.22 — 04/12/2026
- « Qui joue ? » : le bouton « Parents » passe sous « Classement de la semaine » au lieu d'être à côté.
- Récré : le classement de la semaine ne mord plus sur la dernière rangée de jeux.

## 0.10.21 — 04/12/2026
- Une partie commencée se termine : après « C'est parti », plus de bouton retour, et le geste « retour » de la tablette est rattrapé (« Termine ta partie d'abord »), même si tout est faux. Le retour revient sur l'écran de fin.
- Fin d'un mini-jeu de la récré : « Changer de jeu » devient le gros bouton, « Rejouer » passe en petit bouton discret en dessous.
- Espace parents, Enfants : les colonnes restent alignées que l'enfant ait un code en images ou non, et « min/j » n'est plus coupé sur tablette.

## 0.10.20 — 04/12/2026
- Les 67 exercices ont de nouvelles icônes : des tuiles néon dans la couleur de leur matière, dans le même style que les icônes de la récré (fini les emojis).
- Attrape-étoiles façon « Fruit Ninja » : les étoiles sont lancées dans le ciel et on les tranche d'un glissé de doigt (lame lumineuse, étoile coupée en deux, éclats). Plusieurs d'un coup = combo et point bonus ; trancher un nuage fait perdre 2 points.

## 0.10.19 — 04/12/2026
- L'appli s'appelle maintenant **RéviXP** (révise + XP). Le nouveau nom s'affiche dans l'en-tête, l'icône installée sur l'écran d'accueil, l'espace parents et la page d'installation. Les adresses (revisions.home), les sauvegardes et l'intégration Home Assistant ne changent pas.

## 0.10.18 — 04/12/2026
- Espace enfants : plus de surlignage de texte ni de menu « appui long » (Copier, Dictionnaire, Google Lens…) quand on laisse le doigt appuyé. Les champs de saisie restent normaux.

## 0.10.17 — 04/12/2026
- Nouveau mini-jeu dans la récré : le Morpion contre l'ordi (idée d'un jeune testeur). Croix cyan contre ronds roses, un petit robot qui réfléchit, rit ou boude, un trait laser sur la ligne gagnante. Trois adversaires : Facile, Moyen et Imbattable (contre lui, le match nul est déjà une victoire). Le score des manches est gardé pendant la récré et le record compte les victoires d'affilée.

## 0.10.16 — 04/12/2026
- Passage de niveau : grande carte de fête par-dessus la fin de partie. Un fêtard animé souffle dans sa langue de belle-mère et lance des confettis (on peut le toucher pour le faire sauter), « NIVEAU N ! » en lettres d'or, le nouvel avatar sur son socle lumineux, les XP et les pièces gagnées, une petite fanfare.
- Bouton « Mettre mon nouvel avatar » pour l'adopter tout de suite.

## 0.10.15 — 04/12/2026
- La récré a ses propres illustrations : une icône dessinée pour chaque mini-jeu (menu, règle, en-tête) et la manette pour le bouton d'accès et l'en-tête de la récré.
- Memory : les cartes montrent des images illustrées (chat, renard, grenouille, tortue, dragon, fusée, pizza, glace, éclair, arc-en-ciel, ballon, couronne) au lieu des emojis. La tortue et la pizza du labyrinthe et les tuiles du Taquin des petits aussi.

## 0.10.14 — 03/12/2026
- Nouveau mini-jeu dans la récré : le Casse-briques. Briques néon, balle comète, raquette qui suit le doigt n'importe où sur le jeu, capsules bonus (raquette géante, balles en plus, balle lente), 3 vies et des niveaux qui s'enchaînent.
- Memory : vraies cartes qui se retournent en 3D, paire trouvée qui rebondit avec des éclats, badge « Combo » quand on enchaîne les paires.
- Attrape-étoiles : étoiles à traînée lumineuse, éclats et « +1 » à chaque étoile attrapée, « −2 » et tremblement sur un nuage.
- Labyrinthe : murs néon, la tortue glisse de case en case et laisse une traînée, la pizza pulse ; on peut aussi glisser du doigt sur le labyrinthe.
- Chemin des nombres : tracé lumineux, bout du chemin qui pulse sous le doigt, vague de lumière quand la grille est remplie.
- Simon et Taquin : couleurs plus vives, reflets et tuiles « bien placées » en vert menthe.

## 0.10.13 — 03/12/2026
- Simon façon borne d'arcade : plateau rond en 4 quarts autour d'un moyeu qui affiche le score et « Regarde » / « À toi ! », halo néon quand une couleur s'allume, effet d'enfoncement au toucher.
- Taquin : tuiles en relief qui glissent jusqu'à leur nouvelle place ; une tuile à sa bonne place devient verte ; petite secousse si on touche une tuile qui ne peut pas bouger.

## 0.10.12 — 03/12/2026
- Récré : la fin de chaque mini-jeu s'affiche dans une carte par-dessus le plateau (étoiles, message, record, Rejouer, Autres jeux) : plus de bouton coupé en bas de l'écran.
- Simon : bouton « C'est parti » comme dans la règle, pavés de couleur pleins (sombres au repos, lumineux quand ils s'allument), Rejouer comme les autres jeux.
- Attrape-étoiles : score et chrono dans deux pastilles, plateau un peu moins haut. Labyrinthe : flèches dessinées. Chemin des nombres : Annuler / Effacer lisibles, avec icônes.

## 0.10.11 — 03/12/2026
- Micro-finitions : icône éclair foncée sur le badge « Question défi ! » ; score du champion de la semaine sans retour à la ligne.
- Memory : un « ? » discret au dos des cartes, petit effet de retournement, et le compteur de coups dans une pastille.
- Récré : le temps restant (ou « illimitée » pour un compte de test) dans une pastille avec icône, à la place de ⏱️ / ♾️.

## 0.10.10 — 03/12/2026
- Fin de partie : « Choisir un autre jeu » devient le bouton principal, « Rejouer » passe en contour (rejouer tout de suite ne rapporte pas de points).
- Le fond couvre toute la hauteur de l'écran (plus de bande sombre en bas sur Mes points, les jeux et la fin de partie).
- Fonds animés plus discrets (particules moins opaques) : ils ne gênent plus la lecture des titres.
- Icônes dessinées sur Réécouter, Rejouer et Choisir un autre jeu ; « J'ai compris » plus lisible pendant que la voix lit l'explication.

## 0.10.9 — 03/12/2026
- Espace enfants : bouton retour rond et pastille compacte (bleu nuit bordé d'or) : le prénom garde sa place dans l'en-tête.
- Boutique, Avatars et Mes points en 3 boutons juste sous la carte de progression (plus besoin de descendre sous tous les jeux).
- Une couleur par matière sur les cartes de jeux ; en mode « Tous les jeux », un badge de classe dans le coin (CP, CE1…).
- Mes points : chaque ligne sur 2 niveaux (jeu et date à gauche, gains à droite, sans retour à la ligne).
- Boutique : spéciaux (temps d'écran, tirage) en pleine largeur, puis les jouets en grille de 2 ; la photo reste vive même trop chère, avec une jauge vers le prix.
- Fonds animés : les étoiles ne passent plus devant les cartes atténuées. Fonds verrouillés : couleurs du thème visibles derrière le cadenas.

## 0.10.8 — 03/12/2026
- Finitions de l'espace parents : barres de boutons sur 2 niveaux (Enfants), boutons 50/50 ou pleine largeur partout (bonus et malus, fonds d'écran, Home Assistant, mise à jour, HTTPS, code parent).
- Home Assistant : le jeton est rangé (titre, jeton, puis Afficher / Copier / Nouveau). Mise à jour : la date de vérification passe sous le bouton.
- À propos : « Ce que fait l'appli » replié par défaut, champ du bug au thème sombre, GitHub en vrai bouton ; texte mis à jour (cinq onglets) et paragraphes recollés.
- Code parent : champ pleine largeur, « Changer le code » en bouton principal, « Se déconnecter » en contour rouge. Sauvegarde : grande zone « Choisir un fichier ».
- Plus aucun emoji dans l'interface parents : tout est en icônes dessinées (les emojis des enfants et du chrono restent).

## 0.10.7 — 03/12/2026
- « Qui joue ? » : l'anneau indigo des profils endormis reste un anneau fin (plus d'effet camembert derrière l'avatar).
- Enfants et Boutique : la barre Ajouter / Enregistrer est collée au-dessus de la navigation du bas, sur fond plein ; on peut descendre jusqu'au dernier élément.
- Réglages : « Jeu réussi sans faute » et « Fonds animés » deviennent des interrupteurs ; boutons Enregistrer en pleine largeur ; derniers emojis retirés des textes d'aide.

## 0.10.6 — 03/12/2026
- Classement : un vrai podium (2e · 1er · 3e) avec des marches dorée, argentée et bronze, de grosses médailles, puis la liste complète avec le rang de chacun.
- « Qui joue ? » : un profil hors horaires a l'air vraiment endormi (avatar et prénom grisés, jauge indigo, lune en coin).
- Boutique (parents) : le lot ouvert est encadré avec un liseré bleu ; l'interrupteur « en vente » est en haut de son formulaire ; libellés plus précis.
- Aujourd'hui : l'ajustement manuel se cache derrière « Ajustement sur mesure » ; on ne voit d'abord que les bonus / malus.

## 0.10.5 — 03/12/2026
- Espace parents sur téléphone : les 5 onglets passent en barre en bas de l'écran (plus rien de coupé, à portée du pouce).
- Boutique : une ligne compacte par lot (image, nom, prix, interrupteur « en vente ») ; on touche un lot pour modifier ses réglages. Le bouton Enregistrer reste à portée en bas de l'écran.
- Enfants : interrupteurs à la place des cases à cocher ; « Supprimer » est mis à part pour éviter un clic de travers.
- Stats : 7 j / 30 j / Tout sur une seule ligne. Aujourd'hui : ajustement manuel sur deux lignes (pièces et XP, puis raison et OK).
- Heures d'ouverture : les heures ne débordent plus de la carte.
- « Qui joue ? » : profils hors horaires atténués avec une lune (ou une horloge) en coin ; la dernière carte est centrée quand le nombre de joueurs est impair.
- Icônes dessinées aussi dans les réglages et les derniers boutons (enregistrer, ajouter, supprimer, code secret).

## 0.10.4 — 03/12/2026
- Nouvelle peinture : espace enfants bleu nuit « aventure » (or pour les pièces, vert pour l'XP, bleu pour l'action), police Nunito ; espace parents sobre avec le même bleu, police Inter. Les polices sont dans l'appli : rien n'est chargé ailleurs, ça marche hors ligne.
- Icônes dessinées (Lucide) à la place des emojis dans la navigation : retour, parents, classement, onglets de l'espace parents.
- « Qui joue ? » : profils en grille de 2 colonnes, avatar dans un anneau de progression avec le niveau ; tout tient sur un écran.
- Stats : une ligne par jeu sur 2 étages (nom et réussite, puis barre et détails) ; plus de tableau qui déborde sur téléphone.
- Aujourd'hui : les bonus / malus et l'ajustement manuel sont repliés sous chaque enfant ; ils restent ouverts après un clic.
- Nouvelle icône d'appli : le bouclier doré avec l'étoile et le crayon.

## 0.10.3 — 30/11/2026
- **Version champion** 💪 : un jeu de maternelle ou de CP réussi sans faute sur trois jours différents (et toujours à plus
  de 60 %) passe à sa version plus difficile, qui reste dans le programme de la classe. S'il redevient difficile, il revient
  à la version d'avant. Les jeux à partir du CE1 ne sont pas concernés.
- **Les couleurs** ont maintenant des niveaux : couleurs franches, puis toutes les couleurs, puis six choix avec les couleurs
  proches (rose, violet, rouge ; orange, marron, jaune).
- **Formes et solides**, version la plus difficile : six choix, formes et solides mélangés.

## 0.10.2 — 30/11/2026
- **Bonus sur les jeux « à revoir »** : un jeu joué au moins deux fois ces 30 derniers jours avec moins de 60 % de réussite
  rapporte 50 % de points en plus (✨ « points bonus » sur l'écran des jeux). Plutôt que d'éviter ce qui est difficile,
  l'enfant a intérêt à y retourner. Réglable dans ⚙️ Réglages → Gains (1,5 = +50 % ; 1 = pas de bonus).

## 0.10.1 — 30/11/2026
- **Un jeu réussi sans faute ne rapporte plus de la journée** : pour ne pas refaire en boucle les jeux faciles, l'enfant passe
  aux autres. Le jeu reste jouable (entraînement), marqué ⭐ « déjà 100 % aujourd'hui ». Réglable dans ⚙️ Réglages →
  Gains (« Jeu réussi sans faute : plus de points de la journée », 1 = oui, 0 = non).

## 0.10.0 — 30/11/2026
- **Statistiques** : nouvel onglet 📊 Stats dans l'espace parents. Pour chaque enfant, sur 7 jours, 30 jours ou depuis le début :
  le nombre de parties et de jours joués, le taux de bonnes réponses, les XP gagnés, et le détail par jeu (parties, réussite,
  meilleur score, sans-faute, dernière partie). Les jeux joués plusieurs fois avec moins de 60 % de réussite sont signalés « à revoir ».
- Toutes les parties sont maintenant gardées, même celles qui ne rapportent plus de points (entraînement après le plafond du jour,
  même jeu rejoué). Les parties d'avant cette version sont reprises des points gagnés.
- Fonctionne aussi sur la version tablette ; avec le relais hors ligne, les parties remontent au serveur à la synchronisation.

## 0.9.4 — 19/11/2026
- **Passer de la tablette au serveur** : l'espace parents du serveur a maintenant un onglet 💾 Sauvegarde (⚙️ Réglages) pour
  importer une sauvegarde de la version tablette. Pour chaque enfant, tu choisis de le créer ou de l'ajouter à un joueur déjà là.
- C'est une fusion : rien n'est effacé, les points, pièces, achats, records de récré et temps d'écran s'ajoutent. La boutique,
  les réglages et le code parent du serveur ne changent pas. Une copie de sécurité est faite avant (data/archives).
- Les plafonds du jour du serveur restent respectés : si l'enfant a joué le même jour des deux côtés, le surplus n'est pas compté.
- Réimporter une sauvegarde plus récente n'ajoute que ce qui est nouveau.

## 0.9.3 — 16/11/2026
- **Nouvel écran « ℹ️ À propos »** (espace parents → ⚙️ Réglages) : la version installée et son type (serveur, tablette,
  hors ligne), le copyright et la licence, ce que fait l'appli, et toutes les nouveautés version par version.
- **Signaler un bug ou proposer une idée** depuis ce même écran : tu décris le problème, la version et le type d'appareil
  sont ajoutés au message, puis tu l'envoies par e-mail (ou tu le copies, ou tu ouvres un ticket GitHub).
  Rien n'est envoyé automatiquement.

## 0.9.2 — 15/11/2026
- **Nouveau mini-jeu de récré : le Chemin des nombres 🐍.** Avec le doigt, on trace un chemin du 1 jusqu'au dernier
  nombre, dans l'ordre, en passant par toutes les cases. La grille est différente à chaque partie, et sa taille dépend
  de la classe : 4 × 4 en maternelle, 5 × 5 en CP et CE1, 6 × 6 à partir du CE2. Le temps mis est affiché à la fin.
- **Classement de la récré** : chaque partie de mini-jeu rapporte de 0 à 3 ⭐ selon la réussite, avec des barèmes adaptés
  à la difficulté de chacun (les grands ont des grilles plus grandes). Le menu de la récré affiche le classement de la semaine
  entre frères et sœurs (remis à zéro le lundi) et le champion de la semaine dernière. Chaque jeu garde aussi ton record
  perso (« 🏅 Nouveau record ! »). Les comptes de test ne sont pas classés.
- **Comptes de test : la récré est toujours ouverte**, sans minimum d'XP ni chrono, pour pouvoir essayer les mini-jeux.

## 0.9.1 — 15/11/2026
- **Jeux de lettres** : la voix dit maintenant le vrai nom de chaque lettre (« i grec », « double vé », « ache », « ixe »,
  « zède »…). Avant, une lettre seule était lue comme un son : le Y était lu « i ».
- **Plus jamais deux fois la même question dans une partie** (c'était possible dans les jeux à petit choix, comme
  les dialogues d'anglais). On évitait seulement la même réponse que lors des deux questions d'avant.

## 0.9.0 — 15/11/2026
- **Délai entre deux achats du même lot** : espace parents → 🛍️ Boutique, colonne ⏳ (en jours, 0 = pas de limite ;
  90 ≈ 3 mois). Une fois le lot acheté (ou gagné au tirage surprise), l'enfant voit « ⏳ De nouveau le JJ/MM » et ne peut
  pas le reprendre avant ; le tirage surprise ne le fait plus sortir pour lui pendant ce temps. Marche aussi sur la
  version tablette.

## 0.8.1
- **Tablettes Family Link** : Android y interdit d'installer l'autorité HTTPS. Le hors ligne marche maintenant aussi en
  `http://`, si Chrome considère l'adresse comme sûre : `chrome://flags` → *Insecure origins treated as secure* →
  `http://revisions.home` → *Enabled* → Relaunch, puis ouvrir `http://revisions.home/installer`.

## 0.8.0 — 13/11/2026
- **HTTPS sans rien acheter** : espace parents → Réglages → 🔒 HTTPS et hors ligne. On choisit l'adresse qu'on tape pour ouvrir Révisions (nom ou IP) ; Révisions crée l'autorité de la maison, limitée à cette adresse (elle ne peut rien certifier d'autre), et un certificat renouvelé tout seul. HTTPS sur le port 8443 ; l'adresse en http:// continue de marcher.
- **Page d'installation** `/installer` avec un QR code et les étapes pour Android, iPhone/iPad, Windows et Mac (profil iPhone fourni).
- Le réglage **vérifie l'adresse** : où elle mène, si le port répond, quel certificat est présenté. Si l'adresse passe par un proxy (Caddy, nginx) qui fait déjà son propre HTTPS, il le dit et indique l'adresse à ouvrir.
- **Hors ligne sur les téléphones** : ouvert en https://, on l'active appareil par appareil. Sans le réseau de la maison (voiture, vacances), les enfants jouent quand même : parties, XP, récré, temps d'écran et réglages parents. La boutique et les bonus/malus attendent le retour. Tout est envoyé au serveur dès que l'appareil revient sur le Wi-Fi de la maison, chaque partie comptée une seule fois et avec les plafonds du jour où elle a été jouée. Après 7 jours sans synchro, les jeux se bloquent jusqu'au retour. Les appareils se retirent depuis l'espace parents.
- Ouvert en http:// alors qu'une adresse https:// existe : un bandeau le propose dans l'espace parents.
- Le service de mise à jour suit le fuseau horaire de l'appli (`TZ` de revisions.conf, Paris par défaut).

## 0.7.7 — 12/11/2026
- Code secret raté trop de fois : le profil bloqué apparaît dans l'espace parents (📅 Aujourd'hui, avec le temps restant) et un bouton « Débloquer » le rouvre tout de suite. Avant, il fallait attendre la fin des 5 minutes. Marche aussi sur la version tablette.
- Home Assistant : avec l'intégration 0.3.2, un bouton « Débloquer le profil » par enfant.

## 0.7.6 — 12/11/2026
- Espace parents → Réglages → 🔊 Voix : choisir la voix française de l'appareil, l'écouter, et les étapes pour en installer une plus naturelle (Android selon la marque, iPad, ordinateur). Le choix est gardé sur l'appareil.
- Sans choix, l'appli prend la voix française par défaut du système (celle réglée dans les paramètres).

## 0.7.5 — 12/11/2026
- Premier lancement sur un téléphone : le bouton « Espace parents → Joueurs » était coupé en deux et souligné, illisible. C'est maintenant un vrai bouton, sur une ou deux lignes propres.

## 0.7.4 — 12/11/2026
- Version tablette : elle est maintenant publiée automatiquement à chaque nouvelle version de Révisions, construite exactement depuis cette version (plus de décalage possible entre les deux). Elle indique sa version dans `version.json`.

## 0.7.3 — 12/11/2026
- « Qui joue ? » : un bouton discret « 🔒 Parents » en bas de l'écran (le code parent est demandé).
- Espace parents : « 👧 Retour aux enfants » bien visible en haut, pour rendre la tablette aux enfants.

## 0.7.2 — 12/11/2026
- Version tablette en ligne : https://tchangy-studio.github.io/revisions-tablette/ — elle marche chez soi sans serveur, même sans Internet une fois ouverte.
- Elle se met à jour toute seule : la nouvelle version se télécharge quand Internet est là et s'installe quand l'appli n'est pas à l'écran (jamais au milieu d'un jeu), puis « ✨ Nouvelle version installée ». Les données restent dans la tablette.
- Installation sur un serveur : on peut installer et recevoir les mises à jour avec une clé de lecture fournie (voir INSTALLATION).

## 0.7.1 — 12/11/2026
- Mise à jour en un clic : espace parents → Réglages → ⬆️ Mise à jour (et un bandeau quand une version sort). Copie des données avant, retour automatique à la version d'avant si la nouvelle ne démarre pas.
- Home Assistant (intégration Révisions 0.3.1) : la mise à jour apparaît dans Paramètres → Mises à jour, avec ses nouveautés et le bouton « Installer ».

## 0.7.0 — 12/11/2026
- Temps d'utilisation : une limite par jour et par enfant (1 h au départ), comptée sur le serveur, donc même quand les enfants se partagent la tablette. 5 minutes avant la fin, l'appli prévient ; une partie commencée peut se terminer, puis « C'est fini pour aujourd'hui ! ».
- Heures d'ouverture : en dehors (8 h – 19 h 30 au départ), l'appli dit que ce n'est pas l'heure de jouer.
- Code secret en images : pour ouvrir son profil, l'enfant touche ses deux images secrètes (chien, fraise, fusée…). Après 3 erreurs, le profil est bloqué 5 minutes. Facultatif, enfant par enfant.
- Espace parents plus simple : 4 onglets (📅 Aujourd'hui, 👧 Enfants, 🛍️ Boutique, ⚙️ Réglages). « Aujourd'hui » réunit les lots à préparer, le temps de chaque enfant (+15 min d'un toucher) et les bonus / malus ; les réglages sont rangés dans un menu.
- Home Assistant : temps utilisé et restant, profil bloqué, et de quoi régler la limite ou donner du temps en plus.
- Récré : chaque mini-jeu commence par sa règle, affichée et lue (« touche les étoiles, pas les nuages »), avec « C'est parti ».
- Syllabes : la moto est une vraie moto, plus un scooter.

## 0.6.3 — 11/11/2026
- Tablette : quand un enfant joue, l'appli passe en plein écran et l'écran ne se met plus en veille (il a le temps de réfléchir).
- Le bouton « ⬅ Retour » est plus gros, en jaune, avec son nom : on le trouve pour changer de jeu.
- De la petite section au CP, chaque jeu commence par sa règle, affichée et lue à voix haute, avec « C'est parti ».
- Plus la même réponse deux fois de suite (même couleur, même nombre…).
- Récré : la carte de l'accueil dit combien de minutes il reste, ou que la récré est finie ; le temps ne s'écoule que pendant un mini-jeu, écran allumé.
- « Bonjour … ! » seulement quand on choisit son profil ; en revenant à la liste des jeux : « Choisis ton activité ».
- Bonnes réponses : une quinzaine de félicitations différentes, sans répéter la même tant qu'il en reste.
- Anglais : le mot est écrit en grand en plus d'être dit, la consigne dit ce qu'il faut faire (« Retrouve l'image qui va avec ce mot anglais »), la voix anglaise parle plus lentement et « Réécouter » ne redit que le mot.

## 0.6.2 — 11/11/2026
- Nouvelle icône pour l’appli : un chapeau de diplômé, la même que celle de l’intégration Home Assistant.

## 0.6.1 — 10/11/2026
- Espace parents : les boutons « Copier » (jeton, configuration) marchent aussi quand l'appli est ouverte en http:// ; le jeton se sélectionne en entier d'une touche.

## 0.6.0 — 10/11/2026
- Sécurité Home Assistant : en plus de son adresse IP (HA_IPS), Home Assistant doit donner un jeton. Il est créé tout seul et se lit dans l'espace parents (onglet 🏠 Home Assistant), où l'on peut aussi en créer un nouveau.
- Les données des enfants (/api/ha) ne sont plus lisibles par n'importe quel appareil de la maison : seulement Home Assistant et les parents.
- Onglet Home Assistant : l'intégration Révisions (HACS / Marketplace) est la façon conseillée ; la configuration YAML reste disponible.
- README et guide d'installation à jour (de la petite section au CM2, version tablette, Home Assistant).

## 0.5.4 — 10/11/2026
- Nouvelle icône (Tchangy Studio) pour l'appli, l'espace parents et l'écran d'accueil de la tablette.

## 0.5.3 — 10/11/2026
- Espace parents : un bandeau rappelle de mettre à jour Home Assistant quand les joueurs ou les comportements ont changé depuis la dernière génération.

## 0.5.2 — 10/11/2026
- Tableau de bord Home Assistant : bonus en vert et malus en rouge, en petites tuiles séparées.

## 0.5.1 — 10/11/2026
- Espace parents, onglet 🏠 Home Assistant : génère pour ta famille le paquet Home Assistant (capteurs, bonus / malus, lots à préparer, notification d'achat) et un tableau de bord prêt à coller.
- Home Assistant reçoit aussi les révisions du jour, l'état de la récré, la classe et le classement de la semaine.

## 0.5.0 — 10/11/2026
- Récré bonus : quand les révisions du jour sont finies (200 XP), 15 minutes de récré en plus (réglable, 0 = pas de bonus).
- Rentrée : à partir du 1er septembre, l'espace parents propose de passer chaque enfant dans la classe au-dessus (à valider, décocher en cas de redoublement).
- Espace parents plus sûr : le code est redemandé dès qu'on quitte la page, après 1 min dans une autre appli, ou après 10 min sans rien faire.

## 0.4.0 — 10/11/2026
- Version tablette (autonome) : les mêmes jeux sans serveur, données gardées dans l'appareil, installable et hors ligne. À essayer sur /tablette.
- Espace parents de la version tablette : onglet Sauvegarde (télécharger / restaurer) et alerte si les données ont été modifiées hors de l'appli.

## 0.3.2 — 10/11/2026
- Bandeau « nouvelle version disponible » dans l'espace parents, avec les nouveautés et la commande de mise à jour.

## 0.3.1 — 10/11/2026
- Espace parents : supprimer un joueur (bouton 🗑️, une copie de ses données est gardée dans data/archives).
- Un jeu ne rapporte plus de points s'il est refait juste après lui-même, ni au-delà de 3 parties par jour (réglable).

## 0.3.0 — 10/11/2026
- Petite et moyenne section : combien, le plus, grand ou petit, suites, ma lettre, le rang, en tout.
- CM1 et CM2 : calcul, opérations posées, décimaux, fractions, grands nombres, multiples, proportionnalité, problèmes, mesures, conjugaison, fonctions, homophones, participe passé.

## 0.2.0 — 10/11/2026
- CP et CE2 (28 jeux), pavé numérique à partir du CE2, toutes les classes sélectionnables.

## 0.1.0 — 10/11/2026
- Grande section et CE1, explications après chaque erreur, anglais, boutique, récré, espace parents.
