// Révisions — la règle de chaque jeu, montrée et lue avant la première question (de la petite section au CP).
// Phrases courtes, pour être comprises à l'oral par un enfant qui ne lit pas encore.
const REGLES = {
  // maternelle
  mat_combien: "Compte les objets, un par un, puis touche la carte avec le bon nombre.",
  mat_plus: "Regarde les deux groupes. Touche celui que je te demande : celui où il y en a le plus, ou le moins.",
  mat_taille: "Regarde les images. Touche celle que je te demande : la plus grande, la plus petite, ou la moyenne.",
  mat_suites: "Regarde bien la suite d'images : elle se répète. Touche l'image qui vient après.",
  mat_prenom: "Cherche les lettres de ton prénom, et touche celle que je te demande.",
  mat_rang: "Les animaux font le train derrière la locomotive. Touche l'animal qui est à la place que je te dis.",
  mat_en_tout: "Écoute la petite histoire. On ajoute des objets : combien y en a-t-il en tout ? Touche le bon nombre.",
  // grande section
  lettres: "Je dis le nom d'une lettre. Touche la carte où cette lettre est écrite.",
  premier_son: "Je te montre une image et je dis son nom. Touche l'image dont le nom commence par le même son.",
  rimes: "Je te montre une image et je dis son nom. Touche l'image dont le nom finit pareil : c'est une rime.",
  syllabes: "Je dis un mot. Tape dans tes mains pour chaque morceau du mot, puis touche la carte avec autant de mains.",
  compter: "Compte les objets, un par un, puis touche la carte avec le bon nombre.",
  chiffres: "Je dis un nombre. Touche la carte où ce nombre est écrit.",
  decomposer: "Il y a déjà quelques objets, mais il en manque. Combien faut-il en ajouter pour arriver au bon nombre ?",
  bande: "Les nombres se suivent, mais l'un d'eux est caché derrière le point d'interrogation. Touche le nombre caché.",
  petits_problemes: "Écoute la petite histoire jusqu'au bout, puis touche le bon nombre.",
  formes: "Je dis le nom d'une forme. Touche la bonne forme.",
  jours: "Écoute la question sur les jours de la semaine. Touche un jour pour l'entendre, puis appuie sur Valider.",
  couleurs: "Je dis une couleur. Touche le rond de cette couleur.",
  anglais_gs: "Je dis un mot en anglais, et il est écrit en haut. Retrouve l'image qui va avec ce mot. Le haut-parleur redit le mot.",
  // CP
  cp_sons: "Écoute bien le son, puis touche la bonne réponse.",
  cp_syllabes: "Lis la syllabe, ou écoute-la, puis touche la bonne réponse.",
  cp_mots: "Lis le mot, puis touche la bonne réponse.",
  cp_phrases: "Lis la phrase, puis touche la bonne réponse.",
  cp_un_une: "Choisis le petit mot qui va devant : un, une, le, la ou les.",
  cp_nombres: "Écoute ou lis la question sur les nombres, puis touche la bonne réponse.",
  cp_calcul: "Fais le calcul dans ta tête, puis touche le bon résultat.",
  cp_problemes: "Écoute la petite histoire, choisis le calcul à faire, puis le résultat.",
  cp_monnaie: "Compte l'argent, puis touche la bonne réponse.",
  cp_heure: "Regarde les aiguilles de l'horloge, puis touche la bonne heure.",
};
function regleDe(k, jeu) {
  const r = REGLES[k] || "Écoute ou lis la question, puis touche la bonne réponse.";
  return `${r} Il y a ${jeu.n} questions. Pour réécouter une question, appuie sur le haut-parleur.`;
}
