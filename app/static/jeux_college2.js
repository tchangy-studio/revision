// Révisions — collège (6e → 3e) : français, anglais, histoire-géographie et sciences. Utilise jeux_college.js.
// Les banques de questions portent leur classe : on ne pose que celles de la classe de l'enfant (et des classes d'avant,
// pour réviser), plus une question défi ⭐ de la classe suivante.

const dansClasse = l => { const i = rangCol(); return l.filter(q => NIV_COL.indexOf(q.c) <= i); };
const deClasse = (l, k) => l.filter(q => q.c === NIV_COL[k]);
const tirageCol = l => { const i = rangCol(), a = deClasse(l, i), b = dansClasse(l); return pick(a.length && Math.random() < 0.7 ? a : b); };
const tirageDefi = (l, self) => { const i = rangCol(), a = i < 3 ? deClasse(l, i + 1) : []; return a.length ? pick(a) : null; };

// ---------- conjugaison : formes écrites en entier (pas de règle devinée) ----------
const CJ = {   // présent, passé simple, subjonctif présent (je, tu, il, nous, vous, ils) ; radical de l'imparfait, du futur ; participe passé, auxiliaire
  être: { pres: "suis es est sommes êtes sont", ps: "fus fus fut fûmes fûtes furent", subj: "sois sois soit soyons soyez soient", imp: "ét", fut: "ser", pp: "été", aux: "avoir" },
  avoir: { pres: "ai as a avons avez ont", ps: "eus eus eut eûmes eûtes eurent", subj: "aie aies ait ayons ayez aient", imp: "av", fut: "aur", pp: "eu", aux: "avoir" },
  aller: { pres: "vais vas va allons allez vont", ps: "allai allas alla allâmes allâtes allèrent", subj: "aille ailles aille allions alliez aillent", imp: "all", fut: "ir", pp: "allé", aux: "être" },
  faire: { pres: "fais fais fait faisons faites font", ps: "fis fis fit fîmes fîtes firent", subj: "fasse fasses fasse fassions fassiez fassent", imp: "fais", fut: "fer", pp: "fait", aux: "avoir" },
  finir: { pres: "finis finis finit finissons finissez finissent", ps: "finis finis finit finîmes finîtes finirent", subj: "finisse finisses finisse finissions finissiez finissent", imp: "finiss", fut: "finir", pp: "fini", aux: "avoir" },
  chanter: { pres: "chante chantes chante chantons chantez chantent", ps: "chantai chantas chanta chantâmes chantâtes chantèrent", subj: "chante chantes chante chantions chantiez chantent", imp: "chant", fut: "chanter", pp: "chanté", aux: "avoir" },
  prendre: { pres: "prends prends prend prenons prenez prennent", ps: "pris pris prit prîmes prîtes prirent", subj: "prenne prennes prenne prenions preniez prennent", imp: "pren", fut: "prendr", pp: "pris", aux: "avoir" },
  venir: { pres: "viens viens vient venons venez viennent", ps: "vins vins vint vînmes vîntes vinrent", subj: "vienne viennes vienne venions veniez viennent", imp: "ven", fut: "viendr", pp: "venu", aux: "être" },
  pouvoir: { pres: "peux peux peut pouvons pouvez peuvent", ps: "pus pus put pûmes pûtes purent", subj: "puisse puisses puisse puissions puissiez puissent", imp: "pouv", fut: "pourr", pp: "pu", aux: "avoir" },
  voir: { pres: "vois vois voit voyons voyez voient", ps: "vis vis vit vîmes vîtes virent", subj: "voie voies voie voyions voyiez voient", imp: "voy", fut: "verr", pp: "vu", aux: "avoir" },
  dire: { pres: "dis dis dit disons dites disent", ps: "dis dis dit dîmes dîtes dirent", subj: "dise dises dise disions disiez disent", imp: "dis", fut: "dir", pp: "dit", aux: "avoir" },
  partir: { pres: "pars pars part partons partez partent", ps: "partis partis partit partîmes partîtes partirent", subj: "parte partes parte partions partiez partent", imp: "part", fut: "partir", pp: "parti", aux: "être" },
};
const PRON_CJ = ["je", "tu", "il", "nous", "vous", "ils"];
const TERM = { imp: ["ais", "ais", "ait", "ions", "iez", "aient"], fut: ["ai", "as", "a", "ons", "ez", "ont"], cond: ["ais", "ais", "ait", "ions", "iez", "aient"] };
const TEMPS_COL = {   // temps -> classe où on l'introduit au collège (les plus simples restent en 6e pour réviser)
  "présent": "6E", "imparfait": "6E", "futur": "6E", "passé simple": "6E", "passé composé": "6E", "impératif présent": "6E",
  "conditionnel présent": "5E", "subjonctif présent": "5E", "plus-que-parfait": "5E",
  "futur antérieur": "4E", "conditionnel passé": "4E", "passé antérieur": "4E", "subjonctif passé": "3E",
};
function simpleCJ(v, t, p) {   // temps simples (et auxiliaires des temps composés)
  const V = CJ[v];
  if (t === "présent") return V.pres.split(" ")[p];
  if (t === "passé simple") return V.ps.split(" ")[p];
  if (t === "subjonctif présent") return V.subj.split(" ")[p];
  if (t === "imparfait") return V.imp + TERM.imp[p];
  if (t === "futur") return V.fut + TERM.fut[p];
  if (t === "conditionnel présent") return V.fut + TERM.cond[p];
  return null;
}
const AUX_DE = { "passé composé": "présent", "plus-que-parfait": "imparfait", "futur antérieur": "futur", "conditionnel passé": "conditionnel présent", "passé antérieur": "passé simple", "subjonctif passé": "subjonctif présent" };
function formeCJ(v, t, p) {
  const V = CJ[v];
  if (t === "impératif présent") { if (![1, 3, 4].includes(p)) return null; const f = { être: ["sois", "soyons", "soyez"], avoir: ["aie", "ayons", "ayez"], aller: ["va", "allons", "allez"], chanter: ["chante", "chantons", "chantez"] }[v];
    return f ? f[[1, 3, 4].indexOf(p)] : V.pres.split(" ")[p]; }
  if (AUX_DE[t]) return `${simpleCJ(V.aux, AUX_DE[t], p)} ${V.pp}${V.aux === "être" && p >= 3 ? "s" : ""}`;   // il / ils : masculin
  return simpleCJ(v, t, p);
}
const avecPron = (p, f, subj) => { const pr = PRON_CJ[p], el = /^[aeiouéèêh]/i.test(f) && p === 0; const base = el ? `j'${f}` : `${pr} ${f}`; return subj ? (/^[aeiouéèêh]/i.test(base) ? `qu'${base}` : `que ${base}`) : base; };

// ---------- grammaire : le groupe en gras, sa fonction ----------
const GRAM_COL = [
  { c: "6E", p: "**Le chien** aboie toute la nuit.", r: "sujet", x: "C'est lui qui fait l'action : « Qui est-ce qui aboie ? »" },
  { c: "6E", p: "Ma sœur lit **un roman d'aventures**.", r: "COD", x: "Il répond à « lit quoi ? », sans préposition." },
  { c: "6E", p: "Nous parlons **à notre professeur**.", r: "COI", x: "Il répond à « parlons à qui ? » : il est introduit par la préposition à." },
  { c: "6E", p: "Ce gâteau semble **délicieux**.", r: "attribut du sujet", x: "Il est relié au sujet par un verbe d'état (sembler) et dit comment est le sujet." },
  { c: "6E", p: "**Chaque matin**, Léo prend le bus.", r: "complément circonstanciel de temps", x: "Il répond à « quand ? » et on peut le déplacer ou le supprimer." },
  { c: "6E", p: "Les élèves jouent **dans la cour**.", r: "complément circonstanciel de lieu", x: "Il répond à « où ? » et on peut le supprimer." },
  { c: "6E", p: "Il a fermé la porte **avec douceur**.", r: "complément circonstanciel de manière", x: "Il répond à « comment ? »." },
  { c: "6E", p: "Elle porte une robe **rouge**.", r: "épithète", x: "C'est un adjectif placé juste à côté du nom qu'il complète, sans verbe entre les deux." },
  { c: "5E", p: "J'ai perdu la clé **du garage**.", r: "complément du nom", x: "Il complète le nom « clé », introduit par une préposition (de)." },
  { c: "5E", p: "**Fatigué par la marche**, le randonneur s'arrêta.", r: "apposition", x: "Le groupe est détaché par une virgule et apporte une précision sur le nom « randonneur »." },
  { c: "5E", p: "Paul, **mon voisin**, est pompier.", r: "apposition", x: "Le groupe nominal est encadré par des virgules et désigne la même personne que « Paul »." },
  { c: "5E", p: "Les spectateurs restaient **silencieux**.", r: "attribut du sujet", x: "« Rester » est un verbe d'état : l'adjectif qualifie le sujet à travers le verbe." },
  { c: "4E", p: "La souris a été attrapée **par le chat**.", r: "complément d'agent", x: "Dans une phrase passive, il indique qui fait vraiment l'action (introduit par « par »)." },
  { c: "4E", p: "Il est resté chez lui **à cause de la pluie**.", r: "complément circonstanciel de cause", x: "Il répond à « pourquoi ? » et donne la raison." },
  { c: "4E", p: "Elle s'entraîne **pour gagner la course**.", r: "complément circonstanciel de but", x: "Il indique l'objectif : « dans quel but ? »." },
  { c: "4E", p: "On a élu Marie **déléguée**.", r: "attribut du COD", x: "Il dit ce que devient le COD (Marie) grâce au verbe élire." },
  { c: "3E", p: "Le livre **que tu m'as prêté** est passionnant.", r: "proposition subordonnée relative", x: "Introduite par le pronom relatif « que », elle complète le nom « livre »." },
  { c: "3E", p: "Je pense **qu'il viendra demain**.", r: "proposition subordonnée conjonctive complétive", x: "Introduite par la conjonction « que », elle est COD du verbe penser." },
  { c: "3E", p: "**Quand la cloche sonna**, les élèves sortirent.", r: "proposition subordonnée circonstancielle de temps", x: "Introduite par « quand », elle situe l'action dans le temps." },
  { c: "3E", p: "Il a réussi **bien qu'il soit malade**.", r: "proposition subordonnée circonstancielle de concession", x: "Introduite par « bien que », elle exprime une opposition qui n'empêche pas l'action." },
  { c: "3E", p: "**Si tu travailles**, tu progresseras.", r: "proposition subordonnée circonstancielle de condition", x: "Introduite par « si », elle pose la condition de l'action principale." },
];
// ---------- orthographe : homophones et accords du collège ----------
const ORTHO_COL = [
  { c: "6E", p: "Il ___ venu me voir hier.", r: "est", a: ["et", "ait", "es"], x: "On peut dire « il était venu » : c'est le verbe être." },
  { c: "6E", p: "Mes amis ___ décidé de partir.", r: "ont", a: ["on", "onts", "sont"], x: "On peut dire « avaient décidé » : c'est le verbe avoir." },
  { c: "6E", p: "Je ___ vu un film hier soir.", r: "n'ai", a: ["ai", "nai", "n'ais"], x: "C'est la négation : « je n'ai pas vu » (ne… pas avec le verbe avoir)." },
  { c: "6E", p: "Il faut ___ ses devoirs avant de jouer.", r: "finir", a: ["fini", "finit", "finis"], x: "Après « il faut », le verbe est à l'infinitif : on peut dire « il faut prendre »." },
  { c: "6E", p: "Elle a ___ toute la soirée.", r: "chanté", a: ["chanter", "chantée", "chantait"], x: "Après l'auxiliaire avoir, on met le participe passé : on peut dire « elle a vendu »." },
  { c: "5E", p: "___ beau château !", r: "Quel", a: ["Qu'elle", "Quelle", "Quels"], x: "Déterminant exclamatif accordé avec « château » (masculin singulier)." },
  { c: "5E", p: "Je crois ___ est partie tôt.", r: "qu'elle", a: ["quelle", "quel", "qu'elles"], x: "On peut dire « qu'il est parti » : c'est « que » + « elle »." },
  { c: "5E", p: "___ à moi, je reste ici.", r: "Quant", a: ["Quand", "Qu'en", "Quan"], x: "« Quant à » signifie « en ce qui concerne »." },
  { c: "5E", p: "Il ___ va sans rien dire.", r: "s'en", a: ["sans", "cent", "sens"], x: "C'est le verbe « s'en aller » : on peut dire « je m'en vais »." },
  { c: "5E", p: "Il ___ venir demain.", r: "peut", a: ["peu", "peux", "peus"], x: "C'est le verbe pouvoir à la 3e personne : on peut dire « il pouvait »." },
  { c: "5E", p: "Il n'aime ___ les épinards ___ les brocolis.", r: "ni / ni", a: ["n'y / n'y", "ni / n'y", "n'i / n'i"], x: "« Ni… ni » sert à nier deux éléments à la fois." },
  { c: "4E", p: "Les pommes que j'ai ___ étaient délicieuses.", r: "mangées", a: ["mangé", "mangés", "manger"], x: "Avec avoir, le participe s'accorde avec le COD placé avant : « que » = les pommes (féminin pluriel)." },
  { c: "4E", p: "Elles ont ___ toute la journée.", r: "travaillé", a: ["travaillées", "travailler", "travaillés"], x: "Avec avoir et sans COD placé avant, le participe passé ne s'accorde pas avec le sujet." },
  { c: "4E", p: "Les fleurs se sont ___ au soleil.", r: "ouvertes", a: ["ouvert", "ouverts", "ouvrir"], x: "Verbe pronominal : ici le participe s'accorde avec le sujet « les fleurs »." },
  { c: "4E", p: "Je ___ que tu viennes.", r: "souhaite", a: ["souhaites", "souhaitent", "souhaitai"], x: "Sujet « je » au présent : terminaison -e pour un verbe du 1er groupe." },
  { c: "3E", p: "Quoi ___ tu fasses, fais-le bien.", r: "que", a: ["qu'", "quoique", "quelque"], x: "« Quoi que » (en deux mots) signifie « quelle que soit la chose que »." },
  { c: "3E", p: "___ soient tes efforts, continue.", r: "Quels que", a: ["Quelque", "Quelques", "Quel que"], x: "« Quel que » s'accorde avec le sujet du verbe être : efforts, masculin pluriel." },
  { c: "3E", p: "Les enfants se sont ___ des histoires.", r: "raconté", a: ["racontés", "racontées", "raconter"], x: "Ils ont raconté des histoires « à eux-mêmes » : le COD (des histoires) est après, pas d'accord." },
];
// ---------- figures de style ----------
const FIGURES_COL = [
  { c: "5E", p: "Il est fort comme un lion.", r: "comparaison", x: "On rapproche deux éléments avec un outil de comparaison : « comme »." },
  { c: "5E", p: "Cet homme est un lion.", r: "métaphore", x: "On rapproche deux éléments sans outil de comparaison." },
  { c: "5E", p: "Le vent hurlait dans la forêt.", r: "personnification", x: "On donne au vent une action humaine (hurler)." },
  { c: "5E", p: "Je te l'ai dit mille fois !", r: "hyperbole", x: "On exagère pour frapper les esprits." },
  { c: "4E", p: "Mon bras, qu'avec respect toute l'Espagne admire, / Mon bras, qui tant de fois a sauvé cet empire…", r: "anaphore", x: "Le même mot (« Mon bras ») est répété en début de vers." },
  { c: "4E", p: "Il n'est pas très malin… (pour dire qu'il est bête)", r: "litote", x: "On dit moins pour faire entendre plus." },
  { c: "4E", p: "Il nous a quittés. (pour dire qu'il est mort)", r: "euphémisme", x: "On adoucit une réalité pénible." },
  { c: "4E", p: "Cette obscure clarté qui tombe des étoiles", r: "oxymore", x: "Deux mots de sens contraire sont associés (obscure / clarté)." },
  { c: "3E", p: "Je suis jeune, il est vrai ; mais aux âmes bien nées / La valeur n'attend point le nombre des années.", r: "antithèse", x: "Deux idées opposées sont rapprochées (jeunesse / valeur)." },
  { c: "3E", p: "Boire un verre.", r: "métonymie", x: "On désigne le contenu (la boisson) par le contenant (le verre)." },
  { c: "3E", p: "Bravo, quelle belle réussite ! (devant un gâteau brûlé)", r: "ironie", x: "On dit le contraire de ce que l'on pense, pour se moquer." },
  { c: "3E", p: "Et l'on voyait de loin les flottes, les armées, les villes, les peuples…", r: "énumération", x: "Une suite de mots de même nature crée un effet d'abondance (gradation possible)." },
];
// ---------- anglais : verbes irréguliers (base, prétérit, participe passé, sens) ----------
const IRREG = [
  ["be", "was/were", "been", "être", "6E"], ["have", "had", "had", "avoir", "6E"], ["go", "went", "gone", "aller", "6E"], ["do", "did", "done", "faire", "6E"], ["see", "saw", "seen", "voir", "6E"],
  ["eat", "ate", "eaten", "manger", "6E"], ["come", "came", "come", "venir", "6E"], ["make", "made", "made", "fabriquer", "6E"], ["get", "got", "got", "obtenir", "6E"], ["say", "said", "said", "dire", "6E"],
  ["buy", "bought", "bought", "acheter", "5E"], ["bring", "brought", "brought", "apporter", "5E"], ["think", "thought", "thought", "penser", "5E"], ["take", "took", "taken", "prendre", "5E"], ["give", "gave", "given", "donner", "5E"],
  ["write", "wrote", "written", "écrire", "5E"], ["read", "read", "read", "lire", "5E"], ["swim", "swam", "swum", "nager", "5E"], ["drink", "drank", "drunk", "boire", "5E"], ["run", "ran", "run", "courir", "5E"],
  ["begin", "began", "begun", "commencer", "4E"], ["break", "broke", "broken", "casser", "4E"], ["choose", "chose", "chosen", "choisir", "4E"], ["fly", "flew", "flown", "voler", "4E"], ["forget", "forgot", "forgotten", "oublier", "4E"],
  ["know", "knew", "known", "savoir", "4E"], ["teach", "taught", "taught", "enseigner", "4E"], ["catch", "caught", "caught", "attraper", "4E"], ["leave", "left", "left", "partir", "4E"], ["lose", "lost", "lost", "perdre", "4E"],
  ["fall", "fell", "fallen", "tomber", "3E"], ["feel", "felt", "felt", "ressentir", "3E"], ["hide", "hid", "hidden", "cacher", "3E"], ["ride", "rode", "ridden", "faire du vélo / cheval", "3E"], ["steal", "stole", "stolen", "voler (dérober)", "3E"],
  ["throw", "threw", "thrown", "lancer", "3E"], ["wear", "wore", "worn", "porter (un vêtement)", "3E"], ["shake", "shook", "shaken", "secouer", "3E"], ["seek", "sought", "sought", "chercher", "3E"], ["forbid", "forbade", "forbidden", "interdire", "3E"],
].map(([b, p, pp, f, c]) => ({ b, p, pp, f, c }));
const EN_GRAM = [
  { c: "6E", p: "She ___ twelve years old.", r: "is", a: ["are", "am", "has"], x: "Avec he / she / it, le verbe be se conjugue « is »." },
  { c: "6E", p: "They ___ a big dog.", r: "have got", a: ["has got", "is", "haves"], x: "Avec they, on utilise « have got »." },
  { c: "6E", p: "I can ___ very fast.", r: "run", a: ["runs", "running", "to run"], x: "Après can, le verbe est à la base verbale, sans to et sans -s." },
  { c: "6E", p: "He ___ football every Saturday.", r: "plays", a: ["play", "playing", "is play"], x: "Présent simple, 3e personne du singulier : on ajoute -s." },
  { c: "5E", p: "Look! The baby ___ .", r: "is sleeping", a: ["sleeps", "sleep", "slept"], x: "« Look! » : l'action se passe maintenant → présent en be + -ing." },
  { c: "5E", p: "Yesterday, we ___ to the cinema.", r: "went", a: ["go", "goes", "have gone"], x: "« Yesterday » : action terminée dans le passé → prétérit (go → went)." },
  { c: "5E", p: "There ___ many people in the street.", r: "are", a: ["is", "be", "has"], x: "« people » est pluriel : there are." },
  { c: "5E", p: "My brother is ___ than me.", r: "taller", a: ["more tall", "tallest", "the taller"], x: "Adjectif court : comparatif en -er + than." },
  { c: "4E", p: "I ___ TV when the phone rang.", r: "was watching", a: ["watched", "am watching", "watch"], x: "Action en cours dans le passé, interrompue : prétérit en be + -ing (was watching)." },
  { c: "4E", p: "This is the ___ film I have ever seen.", r: "best", a: ["better", "goodest", "more good"], x: "Superlatif irrégulier de good : the best." },
  { c: "4E", p: "You ___ wear a helmet: it's compulsory.", r: "must", a: ["can", "may", "would"], x: "Obligation : must." },
  { c: "4E", p: "Tomorrow, it ___ rain.", r: "will", a: ["is", "did", "was"], x: "Prédiction pour le futur : will + base verbale." },
  { c: "3E", p: "I ___ in London since 2020.", r: "have lived", a: ["lived", "live", "am living"], x: "« since » + action qui dure jusqu'à maintenant : present perfect (have + participe passé)." },
  { c: "3E", p: "Have you ever ___ to New York?", r: "been", a: ["gone", "go", "was"], x: "« Ever » + expérience vécue : present perfect, avec been (to)." },
  { c: "3E", p: "If I ___ rich, I would travel around the world.", r: "were", a: ["am", "will be", "would be"], x: "Hypothèse irréelle : if + prétérit (were), puis would." },
  { c: "3E", p: "The cake ___ by my grandmother.", r: "was made", a: ["made", "has make", "was make"], x: "Voix passive : be + participe passé (made)." },
];
// ---------- histoire : repères chronologiques des programmes ----------
const REPERES = [
  { c: "6E", a: -3300, e: "les premières écritures en Mésopotamie" }, { c: "6E", a: -776, e: "les premiers Jeux olympiques" }, { c: "6E", a: -753, e: "la fondation de Rome (selon la légende)" },
  { c: "6E", a: -52, e: "la bataille d'Alésia" }, { c: "6E", a: -27, e: "Auguste devient le premier empereur romain" }, { c: "6E", a: 476, e: "la fin de l'Empire romain d'Occident" },
  { c: "5E", a: 622, e: "l'Hégire, début du calendrier musulman" }, { c: "5E", a: 800, e: "le couronnement de Charlemagne" }, { c: "5E", a: 987, e: "Hugues Capet devient roi des Francs" },
  { c: "5E", a: 1095, e: "l'appel à la première croisade" }, { c: "5E", a: 1492, e: "le premier voyage de Christophe Colomb vers l'Amérique" }, { c: "5E", a: 1517, e: "Luther et le début de la Réforme protestante" },
  { c: "5E", a: 1598, e: "l'édit de Nantes" }, { c: "4E", a: 1789, e: "le début de la Révolution française" }, { c: "4E", a: 1792, e: "la proclamation de la Première République" },
  { c: "4E", a: 1804, e: "Napoléon Bonaparte devient empereur" }, { c: "4E", a: 1848, e: "l'abolition définitive de l'esclavage en France" }, { c: "4E", a: 1870, e: "la proclamation de la IIIe République" },
  { c: "4E", a: 1905, e: "la loi de séparation des Églises et de l'État" }, { c: "3E", a: 1914, e: "le début de la Première Guerre mondiale" }, { c: "3E", a: 1918, e: "l'armistice de la Première Guerre mondiale" },
  { c: "3E", a: 1917, e: "les révolutions russes" }, { c: "3E", a: 1939, e: "le début de la Seconde Guerre mondiale" }, { c: "3E", a: 1944, e: "le droit de vote des femmes en France" },
  { c: "3E", a: 1945, e: "la fin de la Seconde Guerre mondiale" }, { c: "3E", a: 1958, e: "le début de la Ve République" }, { c: "3E", a: 1962, e: "la fin de la guerre d'Algérie" },
  { c: "3E", a: 1989, e: "la chute du mur de Berlin" },
];
const annee = a => a < 0 ? `${fmt(-a)} av. J.-C.` : String(a);
const GEO_COL = [
  { c: "6E", q: "Quel est le plus grand océan du monde ?", r: "Pacifique", a: ["Atlantique", "Indien", "Arctique"], x: "L'océan Pacifique couvre à lui seul près d'un tiers de la planète." },
  { c: "6E", q: "Sur quel continent se trouve l'Égypte ?", r: "Afrique", a: ["Asie", "Europe", "Océanie"], x: "L'Égypte est au nord-est de l'Afrique." },
  { c: "6E", q: "Combien d'habitants environ compte la Terre ?", r: "8 milliards", a: ["800 millions", "80 milliards", "2 milliards"], x: "La population mondiale a dépassé 8 milliards d'habitants." },
  { c: "6E", q: "Quel est le plus long fleuve de France ?", r: "la Loire", a: ["la Seine", "le Rhône", "la Garonne"], x: "La Loire mesure environ 1 000 km." },
  { c: "5E", q: "Quel est le pays le plus peuplé du monde ?", r: "l'Inde", a: ["la Chine", "les États-Unis", "le Brésil"], x: "L'Inde a dépassé la Chine en 2023." },
  { c: "5E", q: "Quelle ressource est indispensable et inégalement répartie, source de tensions ?", r: "l'eau", a: ["le sable", "le vent", "la lumière"], x: "L'accès à l'eau douce est un enjeu majeur du développement durable." },
  { c: "4E", q: "Comment appelle-t-on l'augmentation de la part de la population vivant en ville ?", r: "l'urbanisation", a: ["la mondialisation", "la migration", "la désertification"], x: "Plus de la moitié de l'humanité vit aujourd'hui en ville." },
  { c: "4E", q: "Quel est le plus grand port d'Europe ?", r: "Rotterdam", a: ["Marseille", "Le Havre", "Hambourg"], x: "Rotterdam, aux Pays-Bas, est une porte d'entrée majeure de la mondialisation en Europe." },
  { c: "3E", q: "Combien de pays compte l'Union européenne ?", r: "27", a: ["25", "28", "30"], x: "Depuis la sortie du Royaume-Uni (2020), l'UE compte 27 États membres." },
  { c: "3E", q: "Comment appelle-t-on les territoires français situés hors d'Europe (ex. la Réunion, la Guyane) ?", r: "les Outre-mer", a: ["les colonies", "les régions frontalières", "les métropoles"], x: "La France est présente sur tous les océans grâce à ses territoires ultramarins." },
  { c: "3E", q: "Quelle est la capitale de l'Union européenne où siège la Commission ?", r: "Bruxelles", a: ["Strasbourg", "Paris", "Berlin"], x: "La Commission siège à Bruxelles ; le Parlement européen se réunit aussi à Strasbourg." },
];
// ---------- sciences : SVT et physique-chimie ----------
const SCI_COL = [
  { c: "6E", q: "À quelle température l'eau pure bout-elle (au niveau de la mer) ?", r: "100 °C", a: ["0 °C", "50 °C", "212 °C"], x: "L'eau bout à 100 °C et gèle à 0 °C." },
  { c: "6E", q: "Comment s'appelle le passage de l'état solide à l'état liquide ?", r: "la fusion", a: ["la solidification", "la vaporisation", "la condensation"], x: "Fusion : solide → liquide (le glaçon qui fond)." },
  { c: "6E", q: "Quelle est l'unité de base du vivant ?", r: "la cellule", a: ["l'atome", "l'organe", "le tissu"], x: "Tous les êtres vivants sont faits d'une ou plusieurs cellules." },
  { c: "6E", q: "Comment les plantes vertes fabriquent-elles leur matière ?", r: "grâce à la lumière (photosynthèse)", a: ["en mangeant des insectes", "grâce au sol uniquement", "la nuit seulement"], x: "Avec la lumière, l'eau et le dioxyde de carbone, les plantes fabriquent leur matière et rejettent du dioxygène." },
  { c: "5E", q: "Quel gaz nos muscles prélèvent-ils dans le sang pour fonctionner ?", r: "le dioxygène", a: ["le dioxyde de carbone", "l'azote", "l'hélium"], x: "Les muscles consomment du dioxygène et des nutriments, et rejettent du dioxyde de carbone." },
  { c: "5E", q: "Où se fait l'essentiel de l'absorption des nutriments ?", r: "dans l'intestin grêle", a: ["dans l'estomac", "dans la bouche", "dans le foie"], x: "Les nutriments passent dans le sang à travers la paroi de l'intestin grêle." },
  { c: "5E", q: "Qu'est-ce qu'un mélange homogène ?", r: "un mélange où l'on ne distingue qu'une seule phase", a: ["un mélange qui contient de l'eau", "un mélange solide", "un mélange avec des bulles"], x: "Comme l'eau sucrée : on ne voit plus le sucre." },
  { c: "4E", q: "Quelle est la formule de la molécule d'eau ?", r: "H₂O", a: ["CO₂", "O₂", "HO₂"], x: "Deux atomes d'hydrogène et un atome d'oxygène." },
  { c: "4E", q: "Quelle relation donne la vitesse ?", r: "v = d ÷ t", a: ["v = d × t", "v = t ÷ d", "v = d + t"], x: "Vitesse = distance parcourue divisée par la durée." },
  { c: "4E", q: "Quelle est la loi d'Ohm ?", r: "U = R × I", a: ["U = R ÷ I", "I = U × R", "R = U × I"], x: "La tension (V) est égale à la résistance (Ω) multipliée par l'intensité (A)." },
  { c: "4E", q: "Quel organe commande nos mouvements volontaires ?", r: "le cerveau", a: ["le cœur", "l'estomac", "les poumons"], x: "Le cerveau envoie des messages nerveux aux muscles par les nerfs." },
  { c: "3E", q: "Combien de chromosomes possède une cellule humaine (hors cellules reproductrices) ?", r: "46", a: ["23", "44", "48"], x: "23 paires de chromosomes, soit 46." },
  { c: "3E", q: "Une solution de pH 3 est…", r: "acide", a: ["basique", "neutre", "salée"], x: "pH < 7 : acide ; pH = 7 : neutre ; pH > 7 : basique." },
  { c: "3E", q: "Quelle relation donne le poids d'un objet ?", r: "P = m × g", a: ["P = m ÷ g", "P = m + g", "m = P × g"], x: "Poids (N) = masse (kg) × intensité de la pesanteur (environ 9,8 N/kg sur Terre)." },
  { c: "3E", q: "Que produit le système immunitaire pour neutraliser un microbe précis ?", r: "des anticorps", a: ["des hormones", "des globules rouges", "des enzymes digestives"], x: "Les lymphocytes B produisent des anticorps spécifiques ; c'est le principe de la vaccination." },
  { c: "3E", q: "Quelle forme d'énergie possède un objet en mouvement ?", r: "l'énergie cinétique", a: ["l'énergie chimique", "l'énergie nucléaire", "l'énergie thermique"], x: "Ec = ½ × m × v² : elle augmente avec la vitesse au carré." },
];
const au = t => /^[aeiouéi]/i.test(t) ? `à l'${t}` : `au ${t}`;
const questionBanque = (q, consigne) => ({ gros: q.gros || "❓", consigne: q.q || consigne, dire: q.q || consigne, choix: qcm(q.r, q.a), bonne: q.r, explique: q.x });

Object.assign(JEUX, {
  // ======================= français =======================
  col_conjugaison: { nom: "Conjugaison", ico: "📝", niveau: [...NIV_COL], cat: "francais", n: 8,
    gen() {
      const i = rangCol(), temps = Object.keys(TEMPS_COL).filter(t => NIV_COL.indexOf(TEMPS_COL[t]) <= i), nouveaux = temps.filter(t => TEMPS_COL[t] === NIV_COL[i]);
      const t = pick(nouveaux.length && Math.random() < 0.6 ? nouveaux : temps), v = pick(Object.keys(CJ).filter(x => t !== "impératif présent" || x !== "pouvoir")); let p = rnd(0, 5);
      if (t === "impératif présent") p = pick([1, 3, 4]);
      const subj = t.startsWith("subjonctif"), f = formeCJ(v, t, p), bon = t === "impératif présent" ? f + (p === 1 ? " !" : " !") : avecPron(p, f, subj);
      const autres = [...new Set(["présent", "imparfait", "futur", "passé simple", "conditionnel présent", "subjonctif présent", "passé composé", "plus-que-parfait"].filter(x => x !== t)
        .map(x => formeCJ(v, x, p)).filter(x => x && x !== f))].map(x => t === "impératif présent" ? x + " !" : avecPron(p, x, subj));
      return { gros: `${t === "impératif présent" ? ["", "2e pers. du singulier", "", "1re pers. du pluriel", "2e pers. du pluriel"][p] : PRON_CJ[p]} (${v})`, consigne: `Conjugue ${au(t)}`, dire: `Conjugue le verbe ${v} ${au(t)}${t === "impératif présent" ? "" : `, avec ${PRON_CJ[p]}`}.`,
        choix: qcm(bon, autres), bonne: bon, explique: `${au(t)[0].toUpperCase() + au(t).slice(1)}, ${v} donne : ${bon}.${CJ[v].aux === "être" && /passé|antérieur|plus-que/.test(t) ? ` (${v} se conjugue avec l'auxiliaire être aux temps composés.)` : ""}` };
    } },
  col_grammaire: { nom: "Fonctions grammaticales", ico: "🔎", niveau: [...NIV_COL], cat: "francais", n: 8,
    gen() { const q = tirageCol(GRAM_COL), toutes = [...new Set(dansClasse(GRAM_COL).map(x => x.r))], ph = q.p.replace(/\*\*(.+?)\*\*/, "<b><u>$1</u></b>");
      return { gros: `<span style="font-size:.7em">${ph}</span>`, consigne: "Quelle est la fonction du groupe souligné ?", dire: `${q.p.replace(/\*\*/g, "")} Quelle est la fonction de : ${q.p.match(/\*\*(.+?)\*\*/)[1]} ?`, choix: qcm(q.r, toutes), bonne: q.r, explique: q.x }; },
    defi() { const q = tirageDefi(GRAM_COL); return q ? (() => { const toutes = [...new Set(GRAM_COL.map(x => x.r))], ph = q.p.replace(/\*\*(.+?)\*\*/, "<b><u>$1</u></b>");
      return { gros: `<span style="font-size:.7em">${ph}</span>`, consigne: "Quelle est la fonction du groupe souligné ?", dire: `${q.p.replace(/\*\*/g, "")} Quelle est la fonction de : ${q.p.match(/\*\*(.+?)\*\*/)[1]} ?`, choix: qcm(q.r, toutes), bonne: q.r, explique: q.x }; })() : this.gen(); } },
  col_orthographe: { nom: "Orthographe et accords", ico: "✏️", niveau: [...NIV_COL], cat: "francais", n: 8,
    gen() { const q = tirageCol(ORTHO_COL); return { gros: `<span style="font-size:.7em">${q.p.replace(/___/g, "❓")}</span>`, consigne: "Choisis la bonne écriture", dire: q.p.replace(/___/g, "…"), choix: qcm(q.r, q.a), bonne: q.r, explique: q.x }; },
    defi() { const q = tirageDefi(ORTHO_COL); return q ? { gros: `<span style="font-size:.7em">${q.p.replace(/___/g, "❓")}</span>`, consigne: "Choisis la bonne écriture", dire: q.p.replace(/___/g, "…"), choix: qcm(q.r, q.a), bonne: q.r, explique: q.x } : this.gen(); } },
  col_figures: { nom: "Figures de style", ico: "🎭", niveau: des("5E"), cat: "francais", n: 6,
    gen() { const q = tirageCol(FIGURES_COL), toutes = [...new Set(dansClasse(FIGURES_COL).map(x => x.r))];
      return { gros: `<span style="font-size:.6em">« ${q.p} »</span>`, consigne: "Quelle figure de style reconnais-tu ?", dire: `${q.p}. Quelle figure de style reconnais-tu ?`, choix: qcm(q.r, toutes), bonne: q.r, explique: q.x }; } },

  // ======================= anglais =======================
  col_irreguliers: { nom: "Verbes irréguliers", ico: "🇬🇧", niveau: [...NIV_COL], cat: "anglais", n: 10, chrono: true,
    gen() {
      const v = tirageCol(IRREG.map(x => ({ ...x }))), forme = rangCol() === 0 ? "p" : pick(["p", "pp"]), bon = v[forme];
      const autres = [...new Set([v.b + "ed", v[forme === "p" ? "pp" : "p"], v.b, pick(IRREG.filter(x => x !== v))[forme]])].filter(x => x !== bon);
      return { gros: `[[${v.b}]] <small>(${v.f})</small>`.replace(/\[\[|\]\]/g, ""), consigne: forme === "p" ? "Quel est le prétérit ?" : "Quel est le participe passé ?", dire: `${forme === "p" ? "Prétérit" : "Participe passé"} de [[to ${v.b}]] ?`,
        parle: x => `[[${x}]]`, choix: qcm(bon, autres), bonne: bon, explique: `[[${v.b}]] – [[${v.p}]] – [[${v.pp}]] (${v.f}).` };
    } },
  col_anglais: { nom: "Grammaire anglaise", ico: "💬", niveau: [...NIV_COL], cat: "anglais", n: 8,
    gen() { const q = tirageCol(EN_GRAM); return { gros: `<span style="font-size:.7em">${q.p.replace("___", "❓")}</span>`, consigne: "Choose the right answer", dire: `[[${q.p.replace("___", "…")}]]`, parle: x => `[[${x}]]`, choix: qcm(q.r, q.a), bonne: q.r, explique: q.x }; },
    defi() { const q = tirageDefi(EN_GRAM); return q ? { gros: `<span style="font-size:.7em">${q.p.replace("___", "❓")}</span>`, consigne: "Choose the right answer", dire: `[[${q.p.replace("___", "…")}]]`, parle: x => `[[${x}]]`, choix: qcm(q.r, q.a), bonne: q.r, explique: q.x } : this.gen(); } },

  // ======================= histoire-géographie =======================
  col_reperes: { nom: "Repères d'histoire", ico: "🏛️", niveau: [...NIV_COL], cat: "histoire", n: 8,
    gen() {
      const q = tirageCol(REPERES), l = dansClasse(REPERES);
      if (Math.random() < 0.5) { const autres = [...new Set([q.a + pick([-1, 1]) * rnd(5, 60), ...melange(l.filter(x => x !== q)).slice(0, 3).map(x => x.a)])].filter(x => x !== q.a).map(annee);
        return { gros: "📜", consigne: `En quelle année : ${q.e} ?`, dire: `En quelle année a eu lieu ${q.e} ?`, choix: qcm(annee(q.a), autres), bonne: annee(q.a), explique: `${q.e[0].toUpperCase() + q.e.slice(1)} : ${annee(q.a)}.` }; }
      return { gros: annee(q.a), consigne: "Que s'est-il passé cette année-là ?", dire: `Que s'est-il passé en ${annee(q.a)} ?`, choix: qcm(q.e, l.filter(x => x !== q && x.a !== q.a).map(x => x.e)), bonne: q.e, explique: `En ${annee(q.a)} : ${q.e}.` };
    } },
  col_geographie: { nom: "Géographie", ico: "🌍", niveau: [...NIV_COL], cat: "histoire", n: 6,
    gen() { return questionBanque(tirageCol(GEO_COL)); } },

  // ======================= sciences =======================
  col_sciences: { nom: "Sciences", ico: "🔬", niveau: [...NIV_COL], cat: "sciences", n: 8,
    gen() { return questionBanque(tirageCol(SCI_COL)); },
    defi() { const q = tirageDefi(SCI_COL); return q ? questionBanque(q) : this.gen(); } },
});
