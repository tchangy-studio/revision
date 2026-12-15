// Révisions — catalogue des jeux (programmes 2025 de l'Éducation nationale).
// Chaque jeu : nom, ico, niveau, cat, n (questions), chrono?, gen() et éventuellement defi() (notion simple de la classe au-dessus).
// gen() renvoie : gros (visuel), consigne, dire (phrase lue), choix [{label, valeur}], bonne, parle(v) (pour lire une réponse),
// op (problèmes : opération attendue, demandée avant le résultat).

const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const COULEURS = [["rouge", "#ff3b3b"], ["bleu", "#2f7bff"], ["vert", "#2fc76a"], ["jaune", "#ffd400"], ["orange", "#ff8c1a"], ["violet", "#9b4dff"], ["rose", "#ff6fb5"], ["noir", "#111"], ["blanc", "#fff"], ["marron", "#8b5a2b"]];
const OBJETS = ["⭐", "🍎", "🐟", "🚗", "🎈", "🐞", "🌸", "⚽"];
const de = m => (/^[aeiouyéèêàâîôûh]/i.test(m) ? "d'" : "de ") + m;
const NOMS_OBJETS = { "⭐": "étoiles", "🍎": "pommes", "🐟": "poissons", "🚗": "voitures", "🎈": "ballons", "🐞": "coccinelles", "🌸": "fleurs", "⚽": "ballons" };
const CATS = [["sons", "🔤 Lettres et sons"], ["nombres", "🔢 Nombres et calcul"], ["problemes", "🧩 Problèmes"], ["francais", "✍️ Français"], ["anglais", "💂 Anglais"], ["monde", "📐 Formes, temps et mesures"], ["histoire", "🏛️ Histoire-géographie"], ["sciences", "🔬 Sciences"]];
const COULEUR_DE = { rouge: "comme une fraise", bleu: "comme le ciel", vert: "comme l'herbe", jaune: "comme le soleil", orange: "comme une orange", violet: "comme une aubergine", rose: "comme un flamant rose", noir: "comme la nuit", blanc: "comme la neige", marron: "comme le chocolat" };
const FORME_DE = { carré: "4 côtés tous pareils", rectangle: "4 côtés : 2 longs et 2 courts", triangle: "3 côtés et 3 pointes", rond: "tout rond, sans aucun coin", cube: "comme un dé : 6 faces carrées", pavé: "comme une boîte à chaussures", boule: "comme un ballon", cylindre: "comme une boîte de conserve", cône: "comme un cornet de glace", pyramide: "une base et une pointe en haut" };
const NATURE_DE = { nom: "il désigne une personne, un animal ou une chose", verbe: "il dit ce que l'on fait : c'est l'action", adjectif: "il dit comment est le nom", déterminant: "c'est le petit mot devant le nom, comme le, la, un, une, mon", pronom: "il remplace le nom, comme il, elle, nous", adverbe: "il dit comment se fait l'action" };

// palier de difficulté selon le niveau du joueur dans l'appli (1 = début, 3 = fin d'année)
// palier de difficulté : selon le niveau de l'enfant ; un jeu maîtrisé (3 sans-faute sur 3 jours différents, toujours ≥ 60 %)
// monte d'un cran, seulement pour les jeux de maternelle et de CP, dont le palier 3 reste dans le programme de la classe
const CRAN_CLASSES = ["PS", "MS", "GS", "CP"];
const palier = () => {
  const e = typeof enfant !== "undefined" && enfant, n = (e && e.niveau) || 1; let p = n <= 3 ? 1 : n <= 6 ? 2 : 3;
  const k = typeof window !== "undefined" && window.JEU_EN_COURS, j = k && typeof JEUX !== "undefined" && JEUX[k];
  if (j && e && (e.maitrises || []).includes(j.nom) && [].concat(j.niveau).every(x => CRAN_CLASSES.includes(x))) p = Math.min(3, p + 1);
  return p;
};
const P = (a, b, c) => [a, b, c][palier() - 1];
function choixNombres(bonne, autour, min = 0, max = 1000) {
  const s = new Set([bonne]); let g = 0;
  while (s.size < 4 && g++ < 200) { const c = bonne + pick(autour); if (c >= min && c <= max) s.add(c); }
  while (s.size < 4) s.add(rnd(min, Math.max(min + 4, max)));
  return melange([...s]).map(v => ({ label: String(v), valeur: v }));
}
const choixMots = (bonne, autres, n = 4) => melange([bonne, ...melange(autres.filter(x => x !== bonne)).slice(0, n - 1)]).map(m => ({ label: m, valeur: m, mot: true }));
const prenoms = () => { const l = (typeof enfants !== "undefined" ? enfants : []).filter(e => !e.test).map(e => e.nom); return melange(l.length >= 2 ? l : ["Léo", "Lina", "Tom", "Jade"]); };
const rep = (e, n) => e.repeat(n);

// ---------- explications : montrées et lues quand l'enfant se trompe (champ « explique » d'une question) ----------
// Écrites avec + − × = (lues « plus, moins, fois, égale ») ; [[mot]] = mot anglais, lu avec une voix anglaise.
// Une explication peut aussi être { ecrit, dit } quand l'écrit et l'oral doivent différer.
const serie = (a, b) => { const l = []; for (let x = a; a <= b ? x <= b : x >= b; x += a <= b ? 1 : -1) l.push(x); return l; };
function etapes(a, b, signe) {   // a + b ou a − b, en ajoutant / enlevant b morceau par morceau (centaines, dizaines, unités)
  const parts = [Math.floor(b / 100) * 100, (Math.floor(b / 10) % 10) * 10, b % 10].filter(x => x), r = signe === "+" ? a + b : a - b;
  if (parts.length < 2) {
    if (b < 10 && signe === "+" && a % 10 + b > 10) { const c = 10 - a % 10; return `On complète d'abord jusqu'à la dizaine : ${a} + ${c} = ${a + c}, puis ${a + c} + ${b - c} = ${r}.`; }
    if (b < 10 && signe === "−" && b > a % 10 && a % 10) { const c = a % 10; return `On descend d'abord à la dizaine : ${a} − ${c} = ${a - c}, puis ${a - c} − ${b - c} = ${r}.`; }
    if (b % 100 === 0) return `On ${signe === "+" ? "ajoute" : "enlève"} ${b / 100} centaine${b > 100 ? "s" : ""} : ${a} ${signe} ${b} = ${r}.`;
    if (b % 10 === 0) return `On ${signe === "+" ? "ajoute" : "enlève"} ${b / 10} dizaine${b > 10 ? "s" : ""} : ${a} ${signe} ${b} = ${r}.`;
    return `${a} ${signe} ${b} = ${r}.`;
  }
  let s = a; const l = parts.map(p => { const avant = s; s = signe === "+" ? s + p : s - p; return `${avant} ${signe} ${p} = ${s}`; });
  return `On ${signe === "+" ? "ajoute" : "enlève"} ${b} en ${parts.length === 3 ? "trois" : "deux"} fois : ${l.join(", puis ")}.`;
}
function expTable(t, k) {        // t × k
  const r = t * k;
  if (k === 1 || t === 1) return `1 fois un nombre, c'est le nombre tout seul : ${t} × ${k} = ${r}.`;
  if (k === 10 || t === 10) return `Fois 10, on écrit un zéro à droite : ${t} × ${k} = ${r}.`;
  if (k <= 5) return `${t} × ${k} = ${Array(k).fill(t).join(" + ")} = ${r}.`;
  return `${t} × ${k} = ${t} × 5 + ${t} × ${k - 5} = ${5 * t} + ${t * (k - 5)} = ${r}.`;
}
const ecritNombre = n => n < 10 ? `${n} s'écrit avec un seul chiffre : ${n}.` : `${n} s'écrit avec deux chiffres : d'abord un ${Math.floor(n / 10)}, puis un ${n % 10}. Ça donne ${n}.`;
const DCU = n => { const c = Math.floor(n / 100), d = Math.floor(n / 10) % 10, u = n % 10, pl = (x, m) => `${x} ${m}${x > 1 ? "s" : ""}`; return `${c ? pl(c, "centaine") + ", " : ""}${pl(d, "dizaine")} et ${pl(u, "unité")}`; };

// ---------- mots illustrés (maternelle) : émoji, mot, nombre de syllabes à l'oral, mot-repère du 1er son, rime ----------
// son = groupe du premier son (k = c/k/qu), rime = famille de rime (null si pas utilisée)
const MOTS = [
  ["🐱", "chat", 1, "ch", "a"], ["🐶", "chien", 1, "ch", "in"], ["🎩", "chapeau", 2, "ch", "o"], ["🍫", "chocolat", 3, "ch", "a"], ["🧦", "chaussette", 2, "ch", "ette"], ["🐴", "cheval", 2, "ch", null], ["🏰", "château", 2, "ch", "o"], ["🍄", "champignon", 3, "ch", "on"],
  ["🐟", "poisson", 2, "p", "on"], ["🍎", "pomme", 1, "p", null], ["🦋", "papillon", 3, "p", "on"], ["🍕", "pizza", 2, "p", "a"], ["🐧", "pingouin", 2, "p", "in"], ["🍐", "poire", 1, "p", null], ["🍑", "pêche", 1, "p", null],
  ["🍌", "banane", 2, "b", null], ["🎈", "ballon", 2, "b", "on"], ["🍬", "bonbon", 2, "b", "on"], ["🥖", "baguette", 2, "b", "ette"], ["🐳", "baleine", 2, "b", null], ["⛵", "bateau", 2, "b", "o"], ["🍪", "biscuit", 2, "b", "i"], ["🚌", "bus", 1, "b", null],
  ["🏠", "maison", 2, "m", "on"], ["🐑", "mouton", 2, "m", "on"], ["🏍️", "moto", 2, "m", "o"], ["🍯", "miel", 1, "m", null],
  ["🐭", "souris", 2, "s", "i"], ["☀️", "soleil", 2, "s", null], ["🐍", "serpent", 2, "s", "an"], ["🌲", "sapin", 2, "s", "in"], ["🍋", "citron", 2, "s", "on"], ["🍭", "sucette", 2, "s", "ette"],
  ["🐰", "lapin", 2, "l", "in"], ["🌙", "lune", 1, "l", null], ["🛏️", "lit", 1, "l", "i"],
  ["🦊", "renard", 2, "r", "ar"], ["🐀", "rat", 1, "r", "a"], ["🌹", "rose", 1, "r", null], ["🍇", "raisin", 2, "r", "in"],
  ["🚗", "voiture", 2, "v", null], ["🐄", "vache", 1, "v", null], ["🚲", "vélo", 2, "v", "o"],
  ["🐢", "tortue", 2, "t", null], ["🍅", "tomate", 2, "t", null], ["🚂", "train", 1, "t", "in"], ["🐯", "tigre", 1, "t", null], ["📞", "téléphone", 3, "t", null], ["🌻", "tournesol", 3, "t", null],
  ["🎁", "cadeau", 2, "k", "o"], ["🐞", "coccinelle", 3, "k", null], ["👑", "couronne", 2, "k", null], ["🐷", "cochon", 2, "k", "on"], ["🦆", "canard", 2, "k", "ar"], ["🥕", "carotte", 2, "k", null], ["🥐", "croissant", 2, "k", "an"], ["🐊", "crocodile", 3, "k", null], ["🔑", "clé", 1, "k", "é"],
  ["🚀", "fusée", 2, "f", "é"], ["🍓", "fraise", 1, "f", null], ["🧀", "fromage", 2, "f", null],
  ["🦷", "dent", 1, "d", "an"], ["🦖", "dinosaure", 3, "d", null],
  ["🎂", "gâteau", 2, "g", "o"], ["🎸", "guitare", 2, "g", null], ["🍦", "glace", 1, "g", null],
  ["🦒", "girafe", 2, "j", null], ["🦓", "zèbre", 1, "z", null], ["🧸", "nounours", 2, "n", "ours"], ["🐻", "ours", 1, null, "ours"],
  ["🐘", "éléphant", 3, "é", "an"], ["🐌", "escargot", 3, null, "o"], ["🦉", "hibou", 2, null, null], ["🐦", "oiseau", 2, null, "o"],
];
const MOTS4 = [["📺", "télévision", 4], ["💻", "ordinateur", 4]];
// pas de mots finissant par un « e » muet après consonne (pomme, tigre…) : à l'école on ne les compte pas tous pareil
const sylOK = m => !/[^aeiouyéè]e$/.test(m[1]);
const mot = m => `<span class="illu">${m[0]}</span>`;
const motDit = m => m[1];

// ---------- dessins (SVG générés, pas d'image externe) ----------
function horloge(h, m) {
  const a = (deg, r) => [50 + r * Math.sin(deg * Math.PI / 180), 50 - r * Math.cos(deg * Math.PI / 180)];
  const nums = Array.from({ length: 12 }, (_, i) => { const [x, y] = a((i + 1) * 30, 38); return `<text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="#1e1650">${i + 1}</text>`; }).join("");
  const traits = Array.from({ length: 60 }, (_, i) => { const [x1, y1] = a(i * 6, 46), [x2, y2] = a(i * 6, i % 5 ? 44 : 42); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1e1650" stroke-width="${i % 5 ? .6 : 1.4}"/>`; }).join("");
  const [hx, hy] = a(((h % 12) + m / 60) * 30, 22), [mx, my] = a(m * 6, 34);
  return `<svg viewBox="0 0 100 100" width="190" height="190"><circle cx="50" cy="50" r="48" fill="#fff" stroke="#ffd23f" stroke-width="3"/>${traits}${nums}
    <line x1="50" y1="50" x2="${hx}" y2="${hy}" stroke="#ff5c5c" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="50" y1="50" x2="${mx}" y2="${my}" stroke="#2f7bff" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="3" fill="#1e1650"/></svg>`;
}
function pizza(n, k, taille = 150) {
  const parts = Array.from({ length: n }, (_, i) => {
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const p = (a) => `${50 + 44 * Math.cos(a)} ${50 + 44 * Math.sin(a)}`;
    return `<path d="M50 50 L${p(a0)} A44 44 0 ${n === 1 ? 1 : 0} 1 ${p(a1)} Z" fill="${i < k ? "#ff9f43" : "#fff4d6"}" stroke="#7a3d00" stroke-width="1.5"/>`;
  }).join("");
  return `<svg viewBox="0 0 100 100" width="${taille}" height="${taille}">${parts}</svg>`;
}
const FORMES = {
  carré: `<rect x="20" y="20" width="60" height="60" fill="#4cc9f0"/>`,
  rectangle: `<rect x="8" y="30" width="84" height="42" fill="#3ddc84"/>`,
  triangle: `<polygon points="50,14 88,84 12,84" fill="#ffd23f"/>`,
  rond: `<circle cx="50" cy="50" r="38" fill="#ff5c5c"/>`,
  cube: `<polygon points="30,35 60,35 60,80 30,80" fill="#f7a"/><polygon points="30,35 45,22 75,22 60,35" fill="#fbd"/><polygon points="60,35 75,22 75,67 60,80" fill="#c58"/>`,
  pavé: `<polygon points="14,45 70,45 70,80 14,80" fill="#9b4dff"/><polygon points="14,45 30,30 86,30 70,45" fill="#c8a4ff"/><polygon points="70,45 86,30 86,65 70,80" fill="#6a2fc0"/>`,
  boule: `<defs><radialGradient id="gb" cx="35%" cy="35%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#2f7bff"/></radialGradient></defs><circle cx="50" cy="52" r="36" fill="url(#gb)"/>`,
  cylindre: `<rect x="28" y="24" width="44" height="54" fill="#3ddc84"/><ellipse cx="50" cy="78" rx="22" ry="8" fill="#2a9d5c"/><ellipse cx="50" cy="24" rx="22" ry="8" fill="#9ff0c2"/>`,
  cône: `<polygon points="50,12 76,78 24,78" fill="#ff9f43"/><ellipse cx="50" cy="78" rx="26" ry="9" fill="#d9771a"/>`,
  pyramide: `<polygon points="50,12 22,76 56,86" fill="#ffd23f"/><polygon points="50,12 56,86 82,70" fill="#c9a200"/>`,
};
const forme = (f, t = 84) => `<svg viewBox="0 0 100 100" width="${t}" height="${t}">${FORMES[f]}</svg>`;
const PLANES = ["carré", "rectangle", "triangle", "rond"], SOLIDES = ["cube", "pavé", "boule", "cylindre", "cône", "pyramide"];

// ---------- argent (vraies pièces : c'est au programme du CP/CE1) ----------
const piece = v => v >= 5 ? `<span class="billet b${v}">${v} €</span>` : v >= 1 ? `<span class="piece p${v}">${v} €</span>` : `<span class="piece cts">${Math.round(v * 100)} c</span>`;
const prixDit = c => { const e = Math.floor(c / 100), ct = c % 100; return (e ? `${e} euro${e > 1 ? "s" : ""}` : "") + (e && ct ? " " : "") + (ct ? `${ct} centime${ct > 1 ? "s" : ""}` : "") || "0 euro"; };
const prixEcrit = c => c % 100 ? `${Math.floor(c / 100)},${String(c % 100).padStart(2, "0")} €` : `${c / 100} €`;

// ---------- fractions ----------
const DENOM = { 2: "demi", 3: "tiers", 4: "quart", 5: "cinquième", 6: "sixième", 8: "huitième", 10: "dixième" };
const nomFraction = (a, b) => { const NB = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"]; let d = DENOM[b]; if (a > 1 && b !== 3) d += "s"; return `${NB[a]} ${d}`; };
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;

// ---------- heure ----------
const heureDit = (h, m) => m === 0 ? `${h} heure${h > 1 ? "s" : ""}` : m === 30 ? `${h} heure${h > 1 ? "s" : ""} et demie` : m === 15 ? `${h} heure${h > 1 ? "s" : ""} et quart` : m === 45 ? `${h % 12 + 1} heure${h % 12 + 1 > 1 ? "s" : ""} moins le quart` : `${h} heure${h > 1 ? "s" : ""} ${m}`;
const heureEcrit = (h, m) => `${h} h${m ? " " + String(m).padStart(2, "0") : ""}`;

// ---------- conjugaison (CE1 : être, avoir, 1er groupe ; défi : faire, aller, venir) ----------
const PRONOMS = ["je", "tu", "il", "elle", "on", "nous", "vous", "ils", "elles"], PERS = [0, 1, 2, 2, 2, 3, 4, 5, 5];
const IRR = {
  être: { présent: ["suis", "es", "est", "sommes", "êtes", "sont"], imparfait: ["étais", "étais", "était", "étions", "étiez", "étaient"], futur: ["serai", "seras", "sera", "serons", "serez", "seront"], pp: "été" },
  avoir: { présent: ["ai", "as", "a", "avons", "avez", "ont"], imparfait: ["avais", "avais", "avait", "avions", "aviez", "avaient"], futur: ["aurai", "auras", "aura", "aurons", "aurez", "auront"], pp: "eu" },
  faire: { présent: ["fais", "fais", "fait", "faisons", "faites", "font"] }, aller: { présent: ["vais", "vas", "va", "allons", "allez", "vont"] }, venir: { présent: ["viens", "viens", "vient", "venons", "venez", "viennent"] },
};
const PREMIER = ["chanter", "jouer", "parler", "danser", "regarder", "dessiner", "sauter", "marcher", "aimer", "écouter", "chercher", "tomber", "raconter", "colorier"];
function conj(v, t, p) {           // p = 0..5
  if (t === "passé composé") return `${IRR.avoir.présent[p]} ${IRR[v] ? IRR[v].pp : v.slice(0, -2) + "é"}`;
  if (IRR[v]) return IRR[v][t][p];
  const r = v.slice(0, -2);
  if (t === "présent") return r + ["e", "es", "e", "ons", "ez", "ent"][p];
  if (t === "imparfait") return r + ["ais", "ais", "ait", "ions", "iez", "aient"][p];
  if (t === "futur") return v + ["ai", "as", "a", "ons", "ez", "ont"][p];
}
const auTemps = t => t === "imparfait" ? "à l'imparfait" : `au ${t}`;
const avecPronom = (pr, forme) => pr === "je" && /^[aeiouéèêh]/i.test(forme) ? `j'${forme}` : `${pr} ${forme}`;

// ---------- français CE1 : nature des mots, contraires, accords ----------
// phrases étiquetées : [mot, nature]
const PHRASES = [
  [["Le", "déterminant"], ["petit", "adjectif"], ["chat", "nom"], ["dort", "verbe"]],
  [["Tom", "nom"], ["mange", "verbe"], ["une", "déterminant"], ["pomme", "nom"], ["rouge", "adjectif"]],
  [["Les", "déterminant"], ["oiseaux", "nom"], ["chantent", "verbe"]],
  [["Ma", "déterminant"], ["grande", "adjectif"], ["sœur", "nom"], ["lit", "verbe"], ["un", "déterminant"], ["livre", "nom"]],
  [["Il", "pronom"], ["court", "verbe"], ["dans", "autre"], ["le", "déterminant"], ["jardin", "nom"]],
  [["Nous", "pronom"], ["regardons", "verbe"], ["un", "déterminant"], ["joli", "adjectif"], ["dessin", "nom"]],
  [["Elle", "pronom"], ["porte", "verbe"], ["une", "déterminant"], ["robe", "nom"], ["bleue", "adjectif"]],
  [["Le", "déterminant"], ["chien", "nom"], ["noir", "adjectif"], ["aboie", "verbe"]],
  [["Les", "déterminant"], ["enfants", "nom"], ["jouent", "verbe"], ["au", "autre"], ["ballon", "nom"]],
  [["Cette", "déterminant"], ["fusée", "nom"], ["rapide", "adjectif"], ["décolle", "verbe"]],
  [["Tu", "pronom"], ["dessines", "verbe"], ["une", "déterminant"], ["maison", "nom"], ["verte", "adjectif"]],
  [["Mon", "déterminant"], ["frère", "nom"], ["construit", "verbe"], ["une", "déterminant"], ["tour", "nom"], ["immense", "adjectif"]],
];
const PHRASES_ADV = [[["Le", "déterminant"], ["lapin", "nom"], ["court", "verbe"], ["vite", "adverbe"]], [["Nous", "pronom"], ["chantons", "verbe"], ["souvent", "adverbe"]], [["Elle", "pronom"], ["dessine", "verbe"], ["bien", "adverbe"]], [["Je", "pronom"], ["marche", "verbe"], ["lentement", "adverbe"]]];
const CONTRAIRES = [["grand", "petit"], ["chaud", "froid"], ["rapide", "lent"], ["content", "triste"], ["jour", "nuit"], ["ouvrir", "fermer"], ["monter", "descendre"], ["gentil", "méchant"], ["plein", "vide"], ["propre", "sale"], ["fort", "faible"], ["haut", "bas"], ["dur", "mou"], ["léger", "lourd"], ["entrer", "sortir"], ["devant", "derrière"], ["allumer", "éteindre"], ["gagner", "perdre"]];
const SYNONYMES = [["joli", "beau"], ["content", "heureux"], ["commencer", "débuter"], ["rapide", "vite"], ["peur", "frayeur"], ["maison", "habitation"], ["finir", "terminer"], ["crier", "hurler"], ["grand", "immense"], ["petit", "minuscule"]];
const NOMS_G = [["chat", "m"], ["chien", "m"], ["ballon", "m"], ["crayon", "m"], ["livre", "m"], ["camion", "m"], ["fleur", "f"], ["voiture", "f"], ["maison", "f"], ["robe", "f"], ["tortue", "f"], ["fusée", "f"]];
const ADJ_G = ["noir", "vert", "petit", "grand", "joli", "bleu", "rond", "lourd"], ADJ_AVANT = ["petit", "grand", "joli"];
const accordAdj = (a, g, n) => a + (g === "f" ? "e" : "") + (n === "p" ? "s" : "");

// ---------- problèmes (énoncés à partir des prénoms de la famille) ----------
const OPS = { "+": "une addition", "−": "une soustraction", "×": "une multiplication", "÷": "une division" };
function probleme(niv, defi) {
  const [A, B] = prenoms();
  if (defi) {
    const n = rnd(2, 5), c = rnd(2, 6);
    return pick([
      { e: `${A} partage ${n * c} bonbons entre ${n} enfants. Chacun en reçoit autant. Combien de bonbons pour chaque enfant ?`, op: "÷", r: c, x: "on partage en parts égales", c: `${n * c} ÷ ${n} = ${c}, car ${n} × ${c} = ${n * c}` },
      { e: `${A} a 50 pièces. ${A} gagne 25 pièces, puis achète un jouet à 30 pièces, puis gagne encore 10 pièces. Combien de pièces a ${A} à la fin ?`, op: "+", r: 55, etapes: true, x: `d'abord ${A} gagne des pièces : on ajoute`, c: "50 + 25 = 75, puis 75 − 30 = 45, puis 45 + 10 = 55" },
    ]);
  }
  const a = rnd(P(12, 25, 40), P(40, 60, 90)), b = rnd(5, P(20, 35, 50));
  const t = [
    () => ({ e: `${A} a ${a} pièces de platine. En jouant, ${A} gagne encore ${b} pièces. Combien de pièces a ${A} maintenant ?`, op: "+", r: a + b, x: `${A} gagne des pièces, donc en a plus qu'avant : on ajoute`, c: etapes(a, b, "+") }),
    () => ({ e: `${A} a ${a + b} billes. À la récré, ${A} en perd ${b}. Combien de billes reste-t-il à ${A} ?`, op: "−", r: a, x: `${A} perd des billes, donc en a moins qu'avant : on enlève`, c: etapes(a + b, b, "−") }),
    () => ({ e: `Dans la boutique, il y a ${a} jouets rouges et ${b} jouets bleus. Combien de jouets y a-t-il en tout ?`, op: "+", r: a + b, x: "on réunit les deux paquets pour avoir le total : on ajoute", c: etapes(a, b, "+") }),
    () => ({ e: `Le dragon coûte ${a + b} pièces. ${A} a seulement ${a} pièces. Combien de pièces manque-t-il à ${A} ?`, op: "−", r: b, x: "on cherche l'écart entre le prix et ce qu'on a : on enlève", c: `${a + b} − ${a} = ${b}. On vérifie : ${a} + ${b} = ${a + b}` }),
    () => ({ e: `${A} a ${a} cartes. ${B} a ${b} cartes de plus que ${A}. Combien de cartes a ${B} ?`, op: "+", r: a + b, x: `${B} en a « de plus » : on ajoute ${b} à ce qu'a ${A}`, c: etapes(a, b, "+") }),
    () => ({ e: `${A} a ${a + b} perles et ${B} en a ${a}. Combien de perles de plus a ${A} ?`, op: "−", r: b, x: "on cherche la différence entre les deux : on enlève le plus petit au plus grand", c: `${a + b} − ${a} = ${b}. On vérifie : ${a} + ${b} = ${a + b}` }),
    () => { const s = rnd(2, 5), c = rnd(2, P(5, 8, 10)); return { e: `${A} range des billes dans ${s} sacs. Dans chaque sac, il y a ${c} billes. Combien de billes y a-t-il en tout ?`, op: "×", r: s * c, x: `il y a ${s} fois le même nombre de billes : c'est une multiplication`, c: `${s} × ${c} = ${Array(s).fill(c).join(" + ")} = ${s * c}` }; },
  ];
  if (niv >= 2) {
    const c = rnd(5, 25), s = rnd(2, 5), k = rnd(3, 10), don = Math.min(c, s * k - 1);
    const deux = [
      () => { const p = Math.min(c, a + b - 1); return { e: `${A} a ${a} pièces. ${A} gagne ${b} pièces, puis achète un porte-clés à ${p} pièces. Combien de pièces reste-t-il à ${A} ?`, op: "+", r: a + b - p, etapes: true, x: `d'abord ${A} gagne des pièces : on ajoute, et ensuite on enlève le prix`, c: `${a} + ${b} = ${a + b}, puis ${a + b} − ${p} = ${a + b - p}` }; },
      () => ({ e: `Un paquet contient ${k} images. ${A} achète ${s} paquets, puis donne ${don} images à ${B}. Combien d'images reste-t-il à ${A} ?`, op: "×", r: s * k - don, etapes: true, x: `d'abord on compte les images des ${s} paquets pareils : c'est une multiplication, et ensuite on enlève celles données`, c: `${s} × ${k} = ${s * k}, puis ${s * k} − ${don} = ${s * k - don}` }),
      () => ({ e: `${A} achète ${s} toupies à ${k} pièces chacune. ${A} avait ${s * k + b} pièces. Combien de pièces reste-t-il ?`, op: "×", r: b, etapes: true, x: `d'abord on calcule le prix des ${s} toupies pareilles : c'est une multiplication, et ensuite on l'enlève`, c: `${s} × ${k} = ${s * k}, puis ${s * k + b} − ${s * k} = ${b}` }),
    ];
    t.push(...deux, ...(niv === 3 ? deux : []));
  }
  return pick(t)();
}

// ---------- anglais : surtout de l'oral (écouter, comprendre, répondre), comme au programme ----------
// [[mot]] = lu avec une voix anglaise
const EN = {
  couleurs: [["red", "rouge"], ["blue", "bleu"], ["green", "vert"], ["yellow", "jaune"], ["orange", "orange"], ["purple", "violet"], ["pink", "rose"], ["black", "noir"], ["white", "blanc"], ["brown", "marron"]],
  animaux: [["🐱", "cat", "le chat"], ["🐶", "dog", "le chien"], ["🐦", "bird", "l'oiseau"], ["🐟", "fish", "le poisson"], ["🐰", "rabbit", "le lapin"], ["🐴", "horse", "le cheval"], ["🐄", "cow", "la vache"], ["🐷", "pig", "le cochon"], ["🦆", "duck", "le canard"], ["🐭", "mouse", "la souris"], ["🦁", "lion", "le lion"], ["🐘", "elephant", "l'éléphant"], ["🐵", "monkey", "le singe"], ["🐸", "frog", "la grenouille"], ["🐻", "bear", "l'ours"], ["🐍", "snake", "le serpent"]],
  nourriture: [["🍎", "apple", "la pomme"], ["🍌", "banana", "la banane"], ["🎂", "cake", "le gâteau"], ["🥖", "bread", "le pain"], ["🥛", "milk", "le lait"], ["🧀", "cheese", "le fromage"], ["🥚", "egg", "l'œuf"], ["🍓", "strawberry", "la fraise"], ["🍦", "ice cream", "la glace"], ["🥕", "carrot", "la carotte"]],
  corps: [["👁️", "eye", "l'œil"], ["👂", "ear", "l'oreille"], ["👃", "nose", "le nez"], ["👄", "mouth", "la bouche"], ["✋", "hand", "la main"], ["🦶", "foot", "le pied"], ["🦵", "leg", "la jambe"], ["🦷", "tooth", "la dent"]],
  vetements: [["🧢", "cap", "la casquette"], ["👟", "shoes", "les chaussures"], ["👗", "dress", "la robe"], ["👕", "T-shirt", "le tee-shirt"], ["🧦", "socks", "les chaussettes"], ["👖", "trousers", "le pantalon"], ["🧥", "coat", "le manteau"], ["🧣", "scarf", "l'écharpe"], ["🧤", "gloves", "les gants"]],
};
const NOMBRES_EN = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const JOURS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const FORMULES_EN = [["bonjour", "Hello!"], ["au revoir", "Goodbye!"], ["merci", "Thank you!"], ["s'il te plaît", "Please!"], ["oui", "Yes"], ["non", "No"], ["bonne nuit", "Good night!"]];
// [question entendue, bonne réponse, mauvaises réponses, ce que veut dire la question]
const DIALOGUES_EN = [
  ["How are you?", "I'm fine, thank you.", ["My name is Tom.", "I'm seven.", "It's red."], "Comment vas-tu ? On répond : je vais bien, merci."],
  ["What's your name?", "My name is Lina.", ["I'm fine.", "I'm eight.", "It's blue."], "Comment t'appelles-tu ? On répond : je m'appelle…"],
  ["How old are you?", "I'm seven.", ["My name is Léo.", "I'm fine.", "It's green."], "Quel âge as-tu ? On répond : j'ai… ans."],
  ["What colour is it?", "It's red.", ["I'm six.", "I'm fine.", "My name is Jade."], "De quelle couleur est-ce ? On répond : c'est…"],
  ["Do you like apples?", "Yes, I do.", ["I'm fine.", "It's yellow.", "Good night!"], "Aimes-tu les pommes ? On répond : oui, j'aime ça."],
  ["Thank you!", "You're welcome.", ["Goodbye!", "I'm seven.", "It's pink."], "Merci ! On répond : de rien."],
  ["Goodbye!", "Bye-bye!", ["Hello!", "I'm fine.", "It's black."], "Au revoir ! On répond aussi au revoir."],
];
const hexCouleur = fr => COULEURS.find(c => c[0] === fr)[1];
// le mot anglais écrit en grand : on l'entend ET on le lit (gloves / clothes se confondent à l'oreille)
const motEn = m => `<span class="mot-en">${m}</span>`;
function ecouteAnglais(themes, nbMax) {   // on entend et on lit un mot anglais, on touche l'image
  const th = pick(themes);
  if (th === "couleurs") { const c = melange(EN.couleurs).slice(0, 4), b = c[0];
    return { gros: motEn(b[0]), petit: true, consigne: "Retrouve la couleur qui va avec ce mot anglais", dire: `Retrouve la couleur qui va avec ce mot anglais : [[${b[0]}]]`, reecoute: `[[${b[0]}]]`, parle: v => `le ${v}`, choix: melange(c).map(x => ({ label: "", valeur: x[1], couleur: hexCouleur(x[1]) })), bonne: b[1], explique: `[[${b[0]}]], en anglais, ça veut dire ${b[1]}.` }; }
  if (th === "nombres") { const n = rnd(1, nbMax);
    return { gros: motEn(NOMBRES_EN[n]), petit: true, consigne: "Retrouve le nombre qui va avec ce mot anglais", dire: `Retrouve le nombre qui va avec ce mot anglais : [[${NOMBRES_EN[n]}]]`, reecoute: `[[${NOMBRES_EN[n]}]]`, choix: choixNombres(n, [-2, -1, 1, 2, 10, -10], 1, nbMax), bonne: n, explique: `[[${NOMBRES_EN[n]}]], en anglais, c'est ${n}. On compte : [[${NOMBRES_EN.slice(1, n + 1).join(", ")}]].` }; }
  const l = EN[th], [b, ...aut] = melange(l).slice(0, 4);
  return { gros: motEn(b[1]), petit: true, consigne: "Retrouve l'image qui va avec ce mot anglais", dire: `Retrouve l'image qui va avec ce mot anglais : [[${b[1]}]]`, reecoute: `[[${b[1]}]]`, parle: v => l.find(x => x[1] === v)[2], choix: melange([b, ...aut]).map(x => ({ label: mot([x[0]]), valeur: x[1], img: true })), bonne: b[1], explique: `[[${b[1]}]], en anglais, ça veut dire ${b[2]}.` };
}
function commentDit() {                   // on voit le mot en français, on choisit le mot anglais (chaque bouton se fait écouter)
  if (Math.random() < 0.3) { const [fr, b] = pick(FORMULES_EN), aut = melange(FORMULES_EN.filter(x => x[1] !== b)).slice(0, 3).map(x => x[1]);
    return { gros: "💬", consigne: `Comment dit-on « ${fr} » en anglais ?`, dire: `Comment dit-on : ${fr}, en anglais ? Touche un mot pour l'écouter, puis valide.`, lireChoix: true, parle: v => `[[${v}]]`, choix: melange([b, ...aut]).map(x => ({ label: x, valeur: x, mot: true, dit: `[[${x}]]` })), bonne: b, explique: `« ${fr} » se dit [[${b}]] en anglais.` }; }
  const th = pick(["animaux", "nourriture", "corps", "vetements"]), l = EN[th], [b, ...aut] = melange(l).slice(0, 4);
  return { gros: mot([b[0]]), consigne: `Comment dit-on « ${b[2]} » en anglais ?`, dire: `Comment dit-on : ${b[2]}, en anglais ? Touche un mot pour l'écouter, puis valide.`, lireChoix: true, parle: v => `[[${v}]]`, choix: melange([b, ...aut]).map(x => ({ label: x[1], valeur: x[1], mot: true, dit: `[[${x[1]}]]` })), bonne: b[1], explique: `${b[2]} se dit [[${b[1]}]] en anglais.` };
}
function dialogueAnglais() {              // on entend une question, on choisit la bonne réponse
  const [q, b, aut, sens] = pick(DIALOGUES_EN);
  return { gros: "🗣️", consigne: "Écoute la question et choisis la bonne réponse", dire: `Écoute : [[${q}]]. Quelle est la bonne réponse ? Touche une réponse pour l'écouter, puis valide.`, reecoute: `[[${q}]]`, lireChoix: true, parle: v => `[[${v}]]`,
    choix: melange([b, ...aut]).map(x => ({ label: x, valeur: x, mot: true, dit: `[[${x}]]` })), bonne: b, explique: { ecrit: `« ${q} » veut dire : ${sens} La bonne réponse : « ${b.replace(/[.]$/, "")} ».`, dit: `[[${q}]] veut dire : ${sens} La bonne réponse : [[${b}]].` } };
}
function jourAnglais() {
  const i = rnd(0, 6), aut = melange(JOURS.filter((_, k) => k !== i)).slice(0, 3);
  return { gros: motEn(JOURS_EN[i]), petit: true, consigne: "Quel jour est-ce ?", dire: `Écoute : [[${JOURS_EN[i]}]]. Quel jour est-ce ?`, reecoute: `[[${JOURS_EN[i]}]]`, choix: melange([JOURS[i], ...aut]).map(j => ({ label: j, valeur: j, mot: true })), bonne: JOURS[i],
    explique: `[[${JOURS_EN[i]}]], c'est ${JOURS[i]}. La semaine en anglais : [[${JOURS_EN.join(", ")}]].` };
}

// ---------- les jeux ----------
const JEUX = {
  // ======================= GRANDE SECTION =======================
  lettres: { nom: "Les lettres", ico: "🔤", niveau: "GS", cat: "sons", n: 8,
    gen() {
      const pal = palier();
      const pool = pal === 3 && Math.random() < 0.5 ? ["B", "D", "P", "Q"] : LETTRES;
      const b = pick(pool), autres = melange(pool.filter(l => l !== b)).slice(0, 3);
      const min = pal >= 2 && Math.random() < 0.5;   // à partir du palier 2 : lettres en minuscules
      const aff = l => min ? l.toLowerCase() : l;
      const m = MOTS.find(x => x[1][0].toUpperCase() === b && x[3] && (x[3] === b.toLowerCase() || (b === "C" && x[3] === "k")));
      return { gros: "🔊", consigne: "Écoute et trouve la lettre", dire: `Trouve la lettre : ${NOM_LETTRE[b]} !`, parle: v => `la lettre, ${NOM_LETTRE[v]}`, choix: melange([b, ...autres]).map(l => ({ label: aff(l), valeur: l })), bonne: b,
        explique: { ecrit: `La lettre demandée, c'est celle-ci : ${aff(b)}${m ? ` ${m[0]} comme ${m[1]}` : ""}.`, dit: `Regarde bien la lettre, ${NOM_LETTRE[b]}${m ? `, comme dans ${m[1]}` : ""}.` } };
    },
    defi() {   // CP : le son de la lettre → par quelle lettre commence le mot ?
      const regs = { serpent: "S", moto: "M", lapin: "L", vélo: "V", rat: "R", tomate: "T", fusée: "F", nounours: "N", pizza: "P", ballon: "B", dent: "D", zèbre: "Z", lune: "L", maison: "M", sapin: "S", renard: "R", bateau: "B" };
      const m = pick(MOTS.filter(x => regs[x[1]])), b = regs[m[1]];
      return { gros: mot(m), consigne: "Par quelle lettre commence ce mot ?", dire: `Par quelle lettre commence le mot : ${m[1]} ?`, parle: v => `la lettre, ${NOM_LETTRE[v]}`, choix: melange([b, ...melange(LETTRES.filter(l => l !== b)).slice(0, 3)]).map(l => ({ label: l, valeur: l })), bonne: b,
        explique: { ecrit: `${m[1]} s'écrit ${m[1].toUpperCase()} : la première lettre est ${b}.`, dit: `Dis le mot doucement : ${m[1]}. Il commence par la lettre, ${NOM_LETTRE[b]}.` } };
    } },
  premier_son: { nom: "Le premier son", ico: "👂", niveau: "GS", cat: "sons", n: 8,
    gen() {
      const sons = [...new Set(MOTS.filter(m => m[3]).map(m => m[3]))].filter(s => MOTS.filter(m => m[3] === s).length >= 2);
      const s = pick(sons), [ref, bon] = melange(MOTS.filter(m => m[3] === s)).slice(0, 2);
      const autres = melange(MOTS.filter(m => m[3] && m[3] !== s)).slice(0, P(2, 3, 3));
      return { gros: mot(ref), consigne: "Quel mot commence par le même son ?", dire: `Quel mot commence par le même son que : ${ref[1]} ?`, parle: v => v,
        choix: melange([bon, ...autres]).map(m => ({ label: mot(m), valeur: m[1], img: true })), bonne: bon[1],
        explique: `Écoute le début : ${ref[1]}… ${bon[1]}… Ils commencent par le même son.` };
    } },
  rimes: { nom: "Les rimes", ico: "🎵", niveau: "GS", cat: "sons", n: 8,
    gen() {
      const fams = [...new Set(MOTS.filter(m => m[4]).map(m => m[4]))].filter(f => MOTS.filter(m => m[4] === f).length >= 2);
      const f = pick(fams), [ref, bon] = melange(MOTS.filter(m => m[4] === f)).slice(0, 2);
      const autres = melange(MOTS.filter(m => m[4] && m[4] !== f)).slice(0, P(2, 3, 3));
      return { gros: mot(ref), consigne: "Quel mot rime avec lui ?", dire: `Quel mot rime avec : ${ref[1]} ?`, parle: v => v,
        choix: melange([bon, ...autres]).map(m => ({ label: mot(m), valeur: m[1], img: true })), bonne: bon[1],
        explique: `Écoute la fin : ${ref[1]}… ${bon[1]}… Ils finissent par le même son : ils riment !` };
    } },
  syllabes: { nom: "Les syllabes", ico: "👏", niveau: "GS", cat: "sons", n: 8,
    gen() {
      const m = pick(MOTS.filter(x => x[2] <= P(2, 3, 3) && sylOK(x)));
      return { gros: mot(m), consigne: "Combien de syllabes ? Tape dans tes mains !", dire: `${m[1]}. Combien de syllabes dans : ${m[1]} ?`, parle: v => `${v}`,
        choix: [1, 2, 3, 4].map(v => ({ label: "👏".repeat(v), valeur: v })), bonne: m[2],
        explique: `Dis ${m[1]} doucement en tapant dans tes mains à chaque morceau : ${"👏".repeat(m[2])} ça fait ${m[2]} syllabe${m[2] > 1 ? "s" : ""}.` };
    },
    defi() { const m = pick(MOTS4); return { gros: mot(m), consigne: "Combien de syllabes ?", dire: `${m[1]}. Combien de syllabes dans : ${m[1]} ?`, parle: v => `${v}`, choix: [2, 3, 4, 5].map(v => ({ label: "👏".repeat(v), valeur: v })), bonne: m[2], explique: `Dis ${m[1]} doucement en tapant dans tes mains : ${"👏".repeat(m[2])} ça fait ${m[2]} syllabes.` }; } },
  compter: { nom: "Compter", ico: "🍎", niveau: "GS", cat: "nombres", n: 8,
    gen() {
      const n = rnd(1, P(5, 8, 10)), o = pick(OBJETS);
      return { gros: o.repeat(n), petit: true, consigne: `Combien y a-t-il ${de(NOMS_OBJETS[o])} ?`, dire: `Combien y a-t-il ${de(NOMS_OBJETS[o])} ?`, choix: choixNombres(n, [-2, -1, 1, 2, 3], 1, 10), bonne: n,
        explique: `On compte en touchant chaque objet une seule fois : ${serie(1, n).join(", ")}. Il y en a ${n}.` };
    },
    defi() { const n = rnd(11, 15), o = pick(OBJETS); return { gros: o.repeat(5) + "<br>" + o.repeat(5) + "<br>" + o.repeat(n - 10), petit: true, consigne: `Combien y a-t-il ${de(NOMS_OBJETS[o])} ?`, dire: `Combien y a-t-il ${de(NOMS_OBJETS[o])} ?`, choix: choixNombres(n, [-2, -1, 1, 2], 8, 20), bonne: n, explique: `Une ligne pleine, c'est 5. Deux lignes, ça fait 10, et on continue : ${serie(11, n).join(", ")}. Il y en a ${n}.` }; } },
  chiffres: { nom: "Les nombres", ico: "🔢", niveau: "GS", cat: "nombres", n: 8,
    gen() { const n = rnd(0, P(10, 15, 20)); return { gros: "🔊", consigne: "Écoute et trouve le nombre", dire: `Trouve le nombre : ${n} !`, choix: choixNombres(n, [-10, -2, -1, 1, 2, 10], 0, 20), bonne: n, explique: ecritNombre(n) }; },
    defi() { const n = rnd(21, 30); return { gros: "🔊", consigne: "Écoute et trouve le nombre", dire: `Trouve le nombre : ${n} !`, choix: choixNombres(n, [-10, -1, 1, 10], 10, 40), bonne: n, explique: ecritNombre(n) }; } },
  decomposer: { nom: "Décomposer", ico: "🖐️", niveau: "GS", cat: "nombres", n: 8,
    gen() {
      const t = rnd(3, P(5, 8, 10)), a = rnd(1, t - 1), o = pick(OBJETS);
      return { gros: `${rep(o, a)} ➕ ❓<div class="sous">= ${t} ${o}</div>`, petit: true, consigne: `${t}, c'est ${a} et combien ?`, dire: `${t}, c'est ${a}, et combien ?`, choix: choixNombres(t - a, [-2, -1, 1, 2], 0, 10), bonne: t - a,
        explique: `On part de ${a} et on avance jusqu'à ${t} : ${serie(a + 1, t).join(", ")}. On a avancé de ${t - a}. ${a} + ${t - a} = ${t}.` };
    },
    defi() { const t = rnd(11, 20), a = rnd(10, t - 1); return { gros: `${a} + ❓ = ${t}`, consigne: `${t}, c'est ${a} et combien ?`, dire: `${t}, c'est ${a}, et combien ?`, choix: choixNombres(t - a, [-2, -1, 1, 2], 0, 10), bonne: t - a,
      explique: `On part de ${a} et on avance jusqu'à ${t} : ${serie(a + 1, t).join(", ")}. On a avancé de ${t - a}. ${a} + ${t - a} = ${t}.` }; } },
  bande: { nom: "Le nombre caché", ico: "🔍", niveau: "GS", cat: "nombres", n: 8,
    gen() {
      const pal = palier(), pas = pal === 3 && Math.random() < 0.4 ? 2 : 1, rebours = pal >= 2 && Math.random() < 0.4;
      const max = P(10, 20, 30), d = rnd(pas === 2 ? 0 : 1, max - 4 * pas);
      let suite = [0, 1, 2, 3].map(i => d + i * pas); if (rebours) suite = suite.reverse();
      const trou = rnd(1, 2), b = suite[trou];
      const aff = suite.map((v, i) => i === trou ? "❓" : v).join("  ");
      const dit = suite.map((v, i) => i === trou ? "…" : v).join(", ");
      return { gros: aff, consigne: rebours ? "On compte à l'envers : quel nombre est caché ?" : pas === 2 ? "On compte de 2 en 2 : quel nombre est caché ?" : "Quel nombre est caché ?", dire: `${dit}. Quel nombre est caché ?`, choix: choixNombres(b, [-2, -1, 1, 2], 0, 40), bonne: b,
        explique: `On compte ${pas === 2 ? "de 2 en 2" : "de 1 en 1"}${rebours ? " à l'envers" : ""} : ${suite.join(", ")}. Le nombre caché, c'est ${b}.` };
    },
    defi() { const d = rnd(30, 46), s = [d, d + 1, d + 2, d + 3]; return { gros: `${s[0]}  ${s[1]}  ❓  ${s[3]}`, consigne: "Quel nombre est caché ?", dire: `${s[0]}, ${s[1]}, …, ${s[3]}. Quel nombre est caché ?`, choix: choixNombres(s[2], [-10, -1, 1, 10], 20, 60), bonne: s[2], explique: `On compte de 1 en 1 : ${s.join(", ")}. Juste après ${s[1]}, il y a ${s[2]}.` }; } },
  petits_problemes: { nom: "Petits problèmes", ico: "🧩", niveau: "GS", cat: "problemes", n: 6,
    gen() {
      const [A, B] = prenoms(), max = P(5, 8, 10), a = rnd(1, max - 1), b = rnd(1, max - a);
      const t = pick([
        () => ({ g: `${rep("🔵", a)} ➕ ${rep("🔵", b)}`, e: `${A} a ${a} bille${a > 1 ? "s" : ""}. ${A} en gagne ${b}. Combien de billes a ${A} maintenant ?`, r: a + b, x: `${A} en gagne, donc en a plus : on compte ${a}, puis on continue ${serie(a + 1, a + b).join(", ")}. ${a} + ${b} = ${a + b}.` }),
        () => ({ g: `${rep("🍬", a + b)}`, e: `${A} a ${a + b} bonbons. ${A} en mange ${a}. Combien de bonbons reste-t-il ?`, r: b, x: `Cache les ${a} bonbons mangés avec ton doigt et compte ceux qui restent : ${serie(1, b).join(", ")}. ${a + b} − ${a} = ${b}.` }),
        () => ({ g: `${rep("🐱", a)} ${rep("🐶", b)}`, e: `Il y a ${a} chat${a > 1 ? "s" : ""} et ${b} chien${b > 1 ? "s" : ""}. Combien d'animaux en tout ?`, r: a + b, x: `En tout, on compte les chats et les chiens ensemble : ${serie(1, a + b).join(", ")}. ${a} + ${b} = ${a + b}.` }),
        () => { const c = rnd(1, Math.floor(max / 2)); return { g: `${rep("🍪", 2 * c)}`, e: `On partage ${2 * c} gâteaux entre ${A} et ${B}. Chacun en a autant. Combien de gâteaux pour ${A} ?`, r: c, x: `On donne un gâteau à chacun, chacun son tour, jusqu'à ce qu'il n'y en ait plus : chacun en a ${c}. ${c} + ${c} = ${2 * c}.` }; },
        () => { const x = Math.max(a, b) + 1, y = Math.min(a, b); return { g: `${A} ${rep("⭐", x)}<br>${B} ${rep("⭐", y)}`, e: `${A} a ${x} étoiles. ${B} en a ${y}. Combien d'étoiles ${A} a de plus que ${B} ?`, r: x - y, x: `On met les étoiles l'une en face de l'autre : ${A} en a ${x - y} qui n'ont pas de partenaire. ${x} − ${y} = ${x - y}.` }; },
      ])();
      return { gros: t.g, petit: true, consigne: t.e, dire: t.e, choix: choixNombres(t.r, [-2, -1, 1, 2], 0, 10), bonne: t.r, explique: t.x };
    },
    defi() { const a = rnd(2, 6), b = rnd(1, 10 - a); return { gros: `${a} + ${b}`, consigne: "Combien ça fait ?", dire: `${a} plus ${b}`, choix: choixNombres(a + b, [-2, -1, 1, 2], 0, 12), bonne: a + b, explique: `On part de ${a} et on avance de ${b} : ${serie(a + 1, a + b).join(", ")}. ${a} + ${b} = ${a + b}.` }; } },
  formes: { nom: "Formes et solides", ico: "🔷", niveau: ["GS", "CP"], cat: "monde", n: 8,
    gen() {
      const pal = palier(), pool = pal === 1 ? PLANES : pal === 3 ? [...PLANES, ...SOLIDES] : Math.random() < 0.5 ? PLANES : SOLIDES;
      const b = pick(pool), autres = melange(pool.filter(f => f !== b)).slice(0, pal === 3 ? 5 : 3);   // palier 3 : 6 choix, formes et solides mêlés
      const art = ["boule", "pyramide"].includes(b) ? "la" : "le";
      return { consigne: `Touche ${art} ${b}`, dire: `Touche ${art} ${b}.`, parle: v => v, choix: melange([b, ...autres]).map(f => ({ label: forme(f), valeur: f, img: true })), bonne: b,
        explique: `${art === "la" ? "La" : "Le"} ${b}, c'est celui en vert : ${FORME_DE[b]}.` };
    } },
  jours: { nom: "Les jours", ico: "📅", niveau: ["GS", "CP"], cat: "monde", n: 6,
    gen() {
      const i = rnd(0, 6), apres = palier() >= 2 ? Math.random() < 0.6 : true;  // « avant » à partir du palier 2
      const b = apres ? JOURS[(i + 1) % 7] : JOURS[(i + 6) % 7];
      const q = apres ? `Quel jour vient après ${JOURS[i]} ?` : `Quel jour vient avant ${JOURS[i]} ?`;
      const autres = melange(JOURS.filter(j => j !== b && j !== JOURS[i])).slice(0, 3);
      return { consigne: q, dire: q, lireChoix: true, choix: melange([b, ...autres]).map(j => ({ label: j, valeur: j, mot: true })), bonne: b,
        explique: `Les jours dans l'ordre : ${JOURS.join(", ")}. ${apres ? `Après ${JOURS[i]} vient ${b}` : `Avant ${JOURS[i]} il y a ${b}`}.` };
    } },
  couleurs: { nom: "Les couleurs", ico: "🎨", niveau: "GS", cat: "monde", n: 8,
    gen() {
      // palier 1 : couleurs franches ; 2 : toutes ; 3 : six choix avec les couleurs proches (rose/violet/rouge, orange/marron/jaune)
      const FRANCHES = COULEURS.filter(x => ["rouge", "bleu", "vert", "jaune", "noir", "blanc"].includes(x[0]));
      const pal = palier(), c = pal === 1 ? melange(FRANCHES).slice(0, 4) : melange(COULEURS).slice(0, pal === 3 ? 6 : 4), b = c[0];
      return { consigne: `Touche le ${b[0]}`, dire: `Touche le ${b[0]}.`, parle: v => `le ${v}`, choix: melange(c).map(x => ({ label: "", valeur: x[0], couleur: x[1] })), bonne: b[0],
        explique: `Le ${b[0]}, ${COULEUR_DE[b[0]]}.` };
    } },

  // ======================= CE1 =======================
  additions: { nom: "Additions", ico: "➕", niveau: "CE1", cat: "nombres", n: 10, chrono: true,
    gen() {
      const pal = palier(); let a, b;
      if (pal === 1) { a = rnd(1, 6) * 10 + rnd(1, 7); b = rnd(0, 9 - Math.floor(a / 10) - 1) * 10 + rnd(1, 9 - a % 10); }   // sans retenue
      else if (pal === 2) { a = rnd(15, 70); b = rnd(5, 99 - a); }                                      // avec retenue ≤ 100
      else { a = rnd(100, 600); b = rnd(20, 999 - a); }                                                 // jusqu'à 1 000
      if (Math.random() < 0.3) return { gros: `${a} + ❓ = ${a + b}`, consigne: "Trouve le nombre caché pour que le calcul soit juste", dire: `Trouve le nombre caché : combien faut-il ajouter à ${a} pour avoir ${a + b} ?`, choix: choixNombres(b, [-10, -1, 1, 10], 0, 999), bonne: b,
        explique: `Pour trouver ce qu'il faut ajouter, on calcule l'écart : ${a + b} − ${a} = ${b}. On vérifie : ${a} + ${b} = ${a + b}.` };
      return { gros: `${a} + ${b}`, consigne: "Combien ça fait ?", dire: `${a} plus ${b}`, choix: choixNombres(a + b, [-10, -1, 1, 10, 2], 0, 1100), bonne: a + b, explique: etapes(a, b, "+") };
    },
    defi() { const a = rnd(1000, 4000), b = rnd(100, 900); return { gros: `${a} + ${b}`, consigne: "Combien ça fait ?", dire: `${a} plus ${b}`, choix: choixNombres(a + b, [-100, -10, 10, 100], 0, 6000), bonne: a + b, explique: etapes(a, b, "+") }; } },
  soustractions: { nom: "Soustractions", ico: "➖", niveau: "CE1", cat: "nombres", n: 10, chrono: true,
    gen() {
      const pal = palier(); let a, b;
      if (pal === 1) { a = rnd(2, 9) * 10 + rnd(1, 9); b = Math.max(1, rnd(0, a % 10) + 10 * rnd(0, Math.floor(a / 10) - 1)); }   // sans retenue
      else if (pal === 2) { a = rnd(20, 99); b = rnd(5, a - 1); }
      else { a = rnd(200, 999); b = rnd(20, a - 50); }
      if (Math.random() < 0.3) return { gros: `❓ − ${b} = ${a - b}`, consigne: "Trouve le nombre caché pour que le calcul soit juste", dire: `Trouve le nombre caché : à quel nombre faut-il enlever ${b} pour qu'il reste ${a - b} ?`, choix: choixNombres(a, [-10, -1, 1, 10], 0, 999), bonne: a,
        explique: `On fait le chemin à l'envers : on remet les ${b} enlevés. ${a - b} + ${b} = ${a}. On vérifie : ${a} − ${b} = ${a - b}.` };
      return { gros: `${a} − ${b}`, consigne: "Combien ça fait ?", dire: `${a} moins ${b}`, choix: choixNombres(a - b, [-10, -1, 1, 10, 2], 0, 999), bonne: a - b, explique: etapes(a, b, "−") + ` On vérifie : ${a - b} + ${b} = ${a}.` };
    } },
  tables: { nom: "Tables de multiplication", ico: "✖️", niveau: "CE1", cat: "nombres", n: 10, chrono: true,
    gen() {
      const t = pick(P([2, 3, 4, 5, 10], [2, 3, 4, 5, 6, 7, 10], [2, 3, 4, 5, 6, 7, 8, 9, 10])), k = rnd(1, 10);
      if (Math.random() < 0.3) return { gros: `❓ × ${t} = ${t * k}`, consigne: "Trouve le nombre caché pour que le calcul soit juste", dire: `Trouve le nombre caché : combien de fois ${t} faut-il pour faire ${t * k} ?`, choix: choixNombres(k, [-2, -1, 1, 2], 1, 10), bonne: k,
        explique: k === 1 ? `Une seule fois ${t}, ça fait déjà ${t} : 1 × ${t} = ${t}.` : `Il faut ${k} fois ${t} pour faire ${t * k}${k <= 5 ? ` : ${Array(k).fill(t).join(" + ")} = ${t * k}` : ""}. Donc ${k} × ${t} = ${t * k}.` };
      return { gros: `${t} × ${k}`, consigne: "Combien ça fait ?", dire: `${t} fois ${k}`, choix: choixNombres(t * k, [-t, t, -1, 1, 10], 0, 100), bonne: t * k, explique: expTable(t, k) };
    },
    defi() { const n = rnd(11, 99), m = pick([10, 100]); return { gros: `${n} × ${m}`, consigne: "Combien ça fait ?", dire: `${n} fois ${m}`, choix: choixNombres(n * m, [n, -n, m, -m, 9 * n, 10 * m], 0, 10000), bonne: n * m,
      explique: `Fois ${m}, on écrit ${m === 10 ? "un zéro" : "deux zéros"} à droite du nombre : ${n} × ${m} = ${n * m}.` }; } },
  doubles: { nom: "Doubles et moitiés", ico: "⚖️", niveau: "CE1", cat: "nombres", n: 10, chrono: true,
    gen() {
      const max = P(20, 50, 100);
      if (Math.random() < 0.5) { const n = rnd(2, max), d = n - n % 10, u = n % 10;
        return { gros: `double de ${n}`, consigne: "Quel est le double ?", dire: `Le double de ${n}`, choix: choixNombres(2 * n, [-2, 2, -10, 10, 1], 0, 200), bonne: 2 * n,
          explique: `Le double, c'est deux fois le même nombre : ${n} + ${n} = ${2 * n}.` + (d && u ? ` Astuce : le double de ${d}, c'est ${2 * d}, le double de ${u}, c'est ${2 * u}, et ${2 * d} + ${2 * u} = ${2 * n}.` : "") }; }
      const n = 2 * rnd(1, max), h = n / 2; return { gros: `moitié de ${n}`, consigne: "Quelle est la moitié ?", dire: `La moitié de ${n}`, choix: choixNombres(h, [-1, 1, -10, 10, 2], 0, 200), bonne: h,
        explique: `La moitié, c'est partager en deux parts égales : ${h} + ${h} = ${n}, donc la moitié de ${n}, c'est ${h}.` };
    } },
  dictee: { nom: "Nombres dictés", ico: "👂", niveau: "CE1", cat: "nombres", n: 10, chrono: true,
    gen() {
      const pal = palier(), n = pal === 1 ? rnd(11, 99) : pal === 2 ? rnd(100, 500) : rnd(100, 999);
      const c = Math.floor(n / 100), d = Math.floor(n / 10) % 10, u = n % 10;
      const pieges = [...new Set([n + 10, n - 10, n + 1, n - 1, c ? c * 100 + u * 10 + d : u * 10 + d, n + 100, n - 100])].filter(x => x !== n && x >= 0 && x <= 999);
      return { gros: "🔊", consigne: "Écoute et trouve le nombre", dire: String(n), choix: melange([n, ...melange(pieges).slice(0, 3)]).map(v => ({ label: String(v), valeur: v })), bonne: n,
        explique: `${n}, c'est ${DCU(n)} : on écrit ${n}.` };
    },
    defi() { const n = rnd(1000, 9999), m = Math.floor(n / 1000); return { gros: "🔊", consigne: "Écoute et trouve le nombre", dire: String(n), choix: melange([n, n + 100, n - 1000, n + 10]).map(v => ({ label: String(v), valeur: v })), bonne: n,
      explique: `${n}, c'est ${m} mille${m > 1 ? "s" : ""}, puis ${n % 1000} : on écrit ${n}.` }; } },
  nombres: { nom: "Les nombres jusqu'à 1 000", ico: "💯", niveau: "CE1", cat: "nombres", n: 8,
    gen() {
      const n = rnd(P(20, 100, 100), P(99, 500, 999)), c = Math.floor(n / 100), d = Math.floor(n / 10) % 10, u = n % 10;
      return pick([
        () => { const k = n >= 100 ? pick(["centaines", "dizaines", "unités"]) : pick(["dizaines", "unités"]), b = { centaines: c, dizaines: d, unités: u }[k]; return { gros: String(n), consigne: `Quel est le chiffre des ${k} ?`, dire: `Dans ${n}, quel est le chiffre des ${k} ?`, choix: choixNombres(b, [-1, 1, 2, -2, 3], 0, 9), bonne: b,
          explique: `${n}, c'est ${DCU(n)}. En partant de la droite : les unités, puis les dizaines, puis les centaines. Le chiffre des ${k}, c'est ${b}.` }; },
        () => { const b = n % 2 ? "impair" : "pair"; return { gros: String(n), consigne: "Ce nombre est-il pair ou impair ?", dire: `${n} est-il pair ou impair ?`, choix: ["pair", "impair"].map(x => ({ label: x, valeur: x, mot: true })), bonne: b,
          explique: `On regarde seulement le dernier chiffre : ${u}. Un nombre est pair s'il finit par 0, 2, 4, 6 ou 8. Donc ${n} est ${b}.` }; },
        () => { const s = new Set([n]); while (s.size < 4) s.add(Math.max(1, n + pick([-1, 1]) * rnd(1, P(9, 50, 200)))); const l = [...s], petit = Math.random() < 0.4, b = petit ? Math.min(...l) : Math.max(...l); return { gros: petit ? "⬇️" : "⬆️", consigne: petit ? "Quel est le plus petit nombre ?" : "Quel est le plus grand nombre ?", dire: petit ? "Quel est le plus petit nombre ?" : "Quel est le plus grand nombre ?", choix: melange(l).map(v => ({ label: String(v), valeur: v })), bonne: b,
          explique: `On compare d'abord les centaines, puis les dizaines, puis les unités. Rangés du plus petit au plus grand : ${l.slice().sort((x, y) => x - y).join(" < ")}.` }; },
        () => { const avant = Math.random() < 0.5, b = avant ? n - 1 : n + 1; return { gros: avant ? `❓ → ${n}` : `${n} → ❓`, consigne: avant ? "Quel nombre vient juste avant ?" : "Quel nombre vient juste après ?", dire: avant ? `Quel nombre vient juste avant ${n} ?` : `Quel nombre vient juste après ${n} ?`, choix: choixNombres(b, [-10, 10, -2, 2], 0, 1000), bonne: b,
          explique: avant ? `Juste avant, c'est 1 de moins : ${n} − 1 = ${b}.` : `Juste après, c'est 1 de plus : ${n} + 1 = ${b}.` }; },
        () => { const b = c * 100 + d * 10 + u, pl = (x, m) => `${x} ${m}${x > 1 ? "s" : ""}`; return { gros: `${c ? pl(c, "centaine") + " + " : ""}${pl(d, "dizaine")} + ${pl(u, "unité")}`, petit: true, consigne: "Quel nombre est-ce ?", dire: `${c ? pl(c, "centaine") + ", " : ""}${pl(d, "dizaine")} et ${pl(u, "unité")} : quel nombre est-ce ?`, choix: choixNombres(b, [-10, 10, -100, 100, 1], 0, 1000), bonne: b,
          explique: `${c ? `${pl(c, "centaine")}, c'est ${c * 100}. ` : ""}${pl(d, "dizaine")}, c'est ${d * 10}. ${pl(u, "unité")}, c'est ${u}. ${c ? `${c * 100} + ` : ""}${d * 10} + ${u} = ${b}.` }; },
      ])();
    },
    defi() { const n = rnd(1000, 9999), m = Math.floor(n / 1000); return { gros: String(n), consigne: "Quel est le chiffre des milliers ?", dire: `Dans ${n}, quel est le chiffre des milliers ?`, choix: choixNombres(m, [-1, 1, 2], 1, 9), bonne: m,
      explique: `Dans un nombre à 4 chiffres, le premier chiffre à gauche est celui des milliers : dans ${n}, c'est ${m}.` }; } },
  problemes: { nom: "Problèmes", ico: "🧩", niveau: "CE1", cat: "problemes", n: 6,
    gen() { const p = probleme(palier(), false); return { gros: "🧩", consigne: p.e, dire: p.e, op: p.op, opPremier: p.etapes, pourquoi: p.x, choix: choixNombres(p.r, [-10, -1, 1, 10, 2], 0, 200), bonne: p.r, explique: p.c.endsWith(".") ? p.c : `Le calcul : ${p.c}.` }; },
    defi() { const p = probleme(1, true); return { gros: "🧩", consigne: p.e, dire: p.e, op: p.op, opPremier: p.etapes, pourquoi: p.x, choix: choixNombres(p.r, [-10, -1, 1, 10, 2], 0, 200), bonne: p.r, explique: p.c.endsWith(".") ? p.c : `Le calcul : ${p.c}.` }; } },
  fractions: { nom: "Les fractions", ico: "🍕", niveau: ["CE1", "CE2"], cat: "nombres", n: 8,
    gen() {
      const pal = palier(), dens = P([2, 3, 4], [2, 3, 4, 5, 6], [2, 3, 4, 5, 6, 8, 10]);
      if (pal === 3 && Math.random() < 0.35) {   // comparer deux fractions de numérateur 1
        const [x, y] = melange(dens).slice(0, 2), b = Math.min(x, y);
        return { gros: `${frac(1, x)} ou ${frac(1, y)}`, consigne: "Quelle fraction est la plus grande ?", dire: `Qui est le plus grand : ${nomFraction(1, x)}, ou ${nomFraction(1, y)} ?`, parle: v => nomFraction(1, v), choix: [x, y].map(d => ({ label: frac(1, d), valeur: d })), bonne: b,
          explique: `Plus on coupe la pizza en beaucoup de parts, plus chaque part est petite. Couper en ${b}, c'est moins de parts que couper en ${Math.max(x, y)} : ${nomFraction(1, b)} est plus grand.` };
      }
      const n = pick(dens), k = pal === 1 ? 1 : rnd(1, n - 1), cle = `${k}/${n}`;
      const autres = new Set(); while (autres.size < 3) { const d = pick(dens.concat([n, n])), a = rnd(1, d - 1); if (`${a}/${d}` !== cle) autres.add(`${a}/${d}`); }
      return { gros: pizza(n, k), consigne: "Quelle part de la pizza est coloriée ?", dire: "Quelle part de la pizza est coloriée ?", parle: v => { const [a, d] = v.split("/").map(Number); return nomFraction(a, d); },
        choix: melange([cle, ...autres]).map(v => { const [a, d] = v.split("/"); return { label: frac(a, d), valeur: v }; }), bonne: cle,
        explique: { ecrit: `La pizza est coupée en ${n} parts égales (le nombre du bas) et ${k} part${k > 1 ? "s sont coloriées" : " est coloriée"} (le nombre du haut) : ${k}/${n}.`, dit: `La pizza est coupée en ${n} parts égales, c'est le nombre du bas. ${k} part${k > 1 ? "s sont coloriées" : " est coloriée"}, c'est le nombre du haut. C'est ${nomFraction(k, n)}.` } };
    },
    defi() { const n = pick([2, 3, 4, 5]), b = 2 * n; return { gros: `${frac(1, n)} = ${frac(2, "❓")}`, consigne: "Complète l'égalité", dire: `${nomFraction(1, n)}, c'est égal à deux sur combien ?`, parle: v => `${v}`, choix: choixNombres(b, [-2, -1, 1, 2, n], 2, 20), bonne: b,
      explique: { ecrit: `En haut, 1 est devenu 2 : on a fait × 2. On fait pareil en bas : ${n} × 2 = ${b}. Donc 1/${n} = 2/${b}.`, dit: `En haut, 1 est devenu 2 : on a fait fois 2. On fait pareil en bas : ${n} fois 2 égale ${b}.` } }; } },
  heure: { nom: "Lire l'heure", ico: "🕒", niveau: "CE1", cat: "monde", n: 8,
    gen() {
      const h = rnd(1, 12), m = pick(P([0, 30], [0, 15, 30, 45], [0, 15, 30, 45]));
      const cle = `${h}:${m}`, aut = new Set();
      while (aut.size < 3) { const hh = pick([h, h % 12 + 1, (h + 10) % 12 + 1, rnd(1, 12)]), mm = pick([0, 15, 30, 45]); if (`${hh}:${mm}` !== cle) aut.add(`${hh}:${mm}`); }
      const mk = v => { const [a, b] = v.split(":").map(Number); return { label: heureEcrit(a, b), valeur: v }; };
      const ou = { 0: "sur le 12 : heure pile", 15: "sur le 3 : et quart", 30: "sur le 6 : et demie", 45: "sur le 9 : moins le quart" }[m];
      return { gros: horloge(h, m), consigne: "Quelle heure est-il ?", dire: "Quelle heure est-il ?", parle: v => { const [a, b] = v.split(":").map(Number); return heureDit(a, b); }, choix: melange([cle, ...aut]).map(mk), bonne: cle,
        explique: { ecrit: `La petite aiguille rouge montre l'heure, la grande bleue montre les minutes. La grande est ${ou}. Il est ${heureEcrit(h, m)}.`, dit: `La petite aiguille rouge montre l'heure, la grande aiguille bleue montre les minutes. La grande est ${ou}. Il est ${heureDit(h, m)}.` } };
    },
    defi() { const h = rnd(1, 12), m = 5 * rnd(1, 11), cle = `${h}:${m}`; const aut = [`${h}:${(m + 10) % 60}`, `${h % 12 + 1}:${m}`, `${h}:${(m + 50) % 60}`].filter(v => v !== cle);
      return { gros: horloge(h, m), consigne: "Quelle heure est-il ?", dire: "Quelle heure est-il ?", parle: v => { const [a, b] = v.split(":").map(Number); return heureDit(a, b); }, choix: melange([cle, ...aut]).map(v => { const [a, b] = v.split(":").map(Number); return { label: heureEcrit(a, b), valeur: v }; }), bonne: cle,
      explique: { ecrit: `La grande aiguille est sur le ${m / 5}. Chaque chiffre vaut 5 minutes : ${m / 5} × 5 = ${m} minutes. Il est ${heureEcrit(h, m)}.`, dit: `La grande aiguille est sur le ${m / 5}. Chaque chiffre vaut 5 minutes, donc ${m} minutes. Il est ${heureDit(h, m)}.` } }; } },
  monnaie: { nom: "La monnaie", ico: "💶", niveau: ["CE1", "CE2"], cat: "monde", n: 8,
    gen() {
      const pal = palier(), vals = P([1, 2, 5, 10], [1, 2, 5, 10, 20], [0.1, 0.2, 0.5, 1, 2, 5, 10]);
      const l = Array.from({ length: rnd(2, P(4, 5, 5)) }, () => pick(vals)).sort((a, b) => b - a);
      const c = Math.round(l.reduce((s, v) => s + v, 0) * 100);
      const ch = [...new Set([c, c + 100, c - 100, c + (pal === 3 ? 50 : 500), c + 200].filter(x => x > 0))].slice(0, 4);
      return { gros: `<div class="porte-monnaie">${l.map(piece).join("")}</div>`, consigne: "Combien d'argent y a-t-il ?", dire: "Combien d'argent y a-t-il ?", parle: prixDit, choix: melange(ch).map(v => ({ label: prixEcrit(v), valeur: v })), bonne: c,
        explique: { ecrit: `On commence par les plus gros et on ajoute : ${l.map(v => prixEcrit(Math.round(v * 100))).join(" + ")} = ${prixEcrit(c)}.`, dit: `On commence par les plus gros et on ajoute : ${l.map(v => prixDit(Math.round(v * 100))).join(", plus ")}. Ça fait ${prixDit(c)}.` } };
    },
    defi() { const p = rnd(2, 9), donne = pick([10, 20].filter(x => x > p)), r = (donne - p) * 100; const [A] = prenoms();
      const e = `${A} achète un livre à ${p} euros et paie avec un billet de ${donne} euros. Combien la vendeuse rend-elle ?`;
      return { gros: `📕 ${p} € ← ${piece(donne)}`, consigne: e, dire: e, parle: prixDit, choix: choixNombres(r, [-100, 100, -200, 200], 100, 2000).map(c => ({ label: prixEcrit(c.valeur), valeur: c.valeur })), bonne: r,
        explique: `La vendeuse rend ce qui dépasse : on compte de ${p} jusqu'à ${donne}. ${donne} − ${p} = ${donne - p}, elle rend ${donne - p} euros.` }; } },
  conjugaison: { nom: "Conjugaison", ico: "📝", niveau: "CE1", cat: "francais", n: 8,
    gen() {
      const pal = palier(), temps = pick(P(["présent"], ["présent", "futur", "imparfait"], ["présent", "futur", "imparfait", "passé composé"]));
      const v = Math.random() < 0.35 ? pick(["être", "avoir"]) : pick(PREMIER), i = rnd(0, 8), pr = PRONOMS[i], p = PERS[i];
      const bonne = conj(v, temps, p);
      const pieges = [...new Set([...[0, 1, 2, 3, 4, 5].map(q => conj(v, temps, q)), conj(v, temps === "présent" ? "futur" : "présent", p)])].filter(f => f !== bonne);
      const PR6 = ["je", "tu", "il", "nous", "vous", "ils"], tout = PR6.map((x, q) => avecPronom(x, conj(v, temps, q))).join(", ");
      const fin = { présent: ["e", "es", "e", "ons", "ez", "ent"], imparfait: ["ais", "ais", "ait", "ions", "iez", "aient"], futur: ["ai", "as", "a", "ons", "ez", "ont"] }[temps];
      const regle = IRR[v] ? `${v} est un verbe à apprendre par cœur. ${auTemps(temps).replace(/^./, c => c.toUpperCase())} : ${tout}.`
        : temps === "passé composé" ? `Au passé composé, on met avoir puis le verbe en é : ${avecPronom(pr, bonne)}.`
        : `${v} est un verbe en -er. ${auTemps(temps).replace(/^./, c => c.toUpperCase())}, avec ${pr}, ${temps === "futur" ? "on garde tout le verbe et on ajoute" : "la fin est"} « -${fin[p]} » : ${avecPronom(pr, bonne)}.`;
      return { gros: `${pr === "je" && /^[aeiouéèêh]/i.test(bonne) ? "j'" : pr + " "}❓ <span class="petit-mot">(${v})</span>`, consigne: `Conjugue ${auTemps(temps)}`, dire: `Conjugue le verbe ${v} ${auTemps(temps)}, avec : ${pr}.`, parle: f => avecPronom(pr, f),
        choix: melange([bonne, ...melange(pieges).slice(0, 3)]).map(f => ({ label: f, valeur: f, mot: true })), bonne, explique: { ecrit: regle, dit: IRR[v] || temps === "passé composé" ? regle : `${auTemps(temps).replace(/^./, c => c.toUpperCase())}, le verbe ${v} se conjugue comme ça : ${tout}.` } };
    },
    defi() { const v = pick(["faire", "aller", "venir"]), i = rnd(0, 8), pr = PRONOMS[i], bonne = IRR[v].présent[PERS[i]], pieges = [...new Set(IRR[v].présent)].filter(f => f !== bonne);
      return { gros: `${pr} ❓ <span class="petit-mot">(${v})</span>`, consigne: "Conjugue au présent", dire: `Conjugue le verbe ${v} au présent, avec : ${pr}.`, parle: f => `${pr} ${f}`, choix: melange([bonne, ...melange(pieges).slice(0, 3)]).map(f => ({ label: f, valeur: f, mot: true })), bonne,
        explique: `${v} est un verbe à apprendre par cœur. Au présent : ${["je", "tu", "il", "nous", "vous", "ils"].map((x, q) => `${x} ${IRR[v].présent[q]}`).join(", ")}.` }; } },
  nature: { nom: "La nature des mots", ico: "🏷️", niveau: ["CE1", "CE2"], cat: "francais", n: 8,
    gen() {
      if (Math.random() < 0.35) {   // contraires (palier 1-2) et synonymes (palier 3)
        const syn = palier() === 3 && Math.random() < 0.5, l = syn ? SYNONYMES : CONTRAIRES, [m, b] = pick(l), autres = l.map(x => x[1]).filter(x => x !== b);
        return { gros: m, consigne: syn ? "Quel mot veut dire presque la même chose ?" : "Quel est le contraire ?", dire: syn ? `Quel mot veut dire presque la même chose que : ${m} ?` : `Quel est le contraire de : ${m} ?`, choix: choixMots(b, autres), bonne: b,
          explique: syn ? `${m} et ${b} veulent dire presque la même chose : on peut mettre l'un à la place de l'autre dans une phrase.` : `Le contraire, c'est le mot qui veut dire l'inverse : ${m} ↔ ${b}.` };
      }
      const ph = pick(PHRASES), cibles = ph.filter(([, n]) => n !== "autre" && (palier() > 1 || n !== "pronom")), [m, nat] = pick(cibles);
      const texte = ph.map(([w]) => w === m ? `<u>${w}</u>` : w).join(" ") + ".";
      const nats = palier() === 1 ? ["nom", "verbe", "adjectif", "déterminant"] : ["nom", "verbe", "adjectif", "déterminant", "pronom"];
      return { gros: texte, petit: true, consigne: `Quelle est la nature du mot « ${m} » ?`, dire: `${ph.map(x => x[0]).join(" ")}. Quelle est la nature du mot : ${m} ?`, choix: choixMots(nat, nats), bonne: nat,
        explique: `« ${m} » est un ${nat} : ${NATURE_DE[nat]}.` };
    },
    defi() { const ph = pick(PHRASES_ADV), [m] = ph.find(x => x[1] === "adverbe"); return { gros: ph.map(([w]) => w === m ? `<u>${w}</u>` : w).join(" ") + ".", petit: true, consigne: `Quelle est la nature du mot « ${m} » ?`, dire: `${ph.map(x => x[0]).join(" ")}. Quelle est la nature du mot : ${m} ?`, choix: choixMots("adverbe", ["nom", "verbe", "adjectif"]), bonne: "adverbe", explique: `« ${m} » est un adverbe : ${NATURE_DE.adverbe}.` }; } },
  accords: { nom: "Les accords", ico: "🔗", niveau: ["CE1", "CE2"], cat: "francais", n: 8,
    gen() {
      const [nom, g] = pick(NOMS_G), n = Math.random() < 0.5 ? "s" : "p", plur = nom === "souris" ? nom : nom + (n === "p" ? "s" : "");
      if (palier() === 1 || Math.random() < 0.3) {   // trouver le bon déterminant
        const b = n === "p" ? "les" : g === "f" ? "la" : "le";
        return { gros: `❓ ${plur}`, consigne: "Le, la ou les ?", dire: `Le, la ou les : ${plur} ?`, choix: ["le", "la", "les"].map(x => ({ label: x, valeur: x, mot: true })), bonne: b,
          explique: n === "p" ? `Il y en a plusieurs (regarde le « s » à la fin de ${plur}) : on met « les ». On dit : les ${plur}.` : `Il n'y en a qu'un, et on dit « ${g === "f" ? "une" : "un"} ${nom} » : c'est ${g === "f" ? "féminin, on met « la »" : "masculin, on met « le »"}. On dit : ${b} ${plur}.` };
      }
      const adj = pick(ADJ_G), det = n === "p" ? "les" : g === "f" ? "la" : "le", b = accordAdj(adj, g, n);
      const formes = [...new Set([accordAdj(adj, "m", "s"), accordAdj(adj, "f", "s"), accordAdj(adj, "m", "p"), accordAdj(adj, "f", "p")])];
      const ajout = [g === "f" ? "un « e » parce que c'est féminin" : "", n === "p" ? "un « s » parce que c'est pluriel" : ""].filter(Boolean);
      const avant = ADJ_AVANT.includes(adj), groupe = x => avant ? `${det} ${x} ${plur}` : `${det} ${plur} ${x}`;
      return { gros: `${groupe("❓")} <span class="petit-mot">(${adj})</span>`, consigne: "Accorde l'adjectif", dire: `Accorde le mot ${adj} avec : ${det} ${plur}.`, parle: f => f, choix: melange(formes).map(f => ({ label: f, valeur: f, mot: true })), bonne: b,
        explique: `L'adjectif s'accorde avec le nom ${nom}. ${ajout.length ? `On ajoute ${ajout.join(" et ")}` : "Masculin et singulier : on ne change rien"} : ${groupe(b)}.` };
    } },

  // ======================= ANGLAIS =======================
  anglais_gs: { nom: "Mots en anglais", ico: "💂", niveau: ["GS", "CP"], cat: "anglais", n: 8,
    gen() { return ecouteAnglais(P(["couleurs", "nombres", "animaux"], ["couleurs", "nombres", "animaux", "nourriture"], ["couleurs", "nombres", "animaux", "nourriture"]), P(5, 10, 10)); },
    defi() { return ecouteAnglais(["corps", "vetements"], 10); } },
  anglais_ce1: { nom: "Anglais", ico: "💂", niveau: ["CE1", "CE2"], cat: "anglais", n: 8,
    gen() {
      const pal = palier(), r = Math.random();
      if (pal >= 2 && r < 0.25) return dialogueAnglais();
      if (pal >= 2 && r < 0.4) return jourAnglais();
      if (r < 0.65) return commentDit();
      return ecouteAnglais(["couleurs", "nombres", "animaux", "nourriture", "corps", "vetements"], P(10, 20, 20));
    },
    defi() { return palier() === 1 ? dialogueAnglais() : pick([dialogueAnglais, jourAnglais])(); } },
};
