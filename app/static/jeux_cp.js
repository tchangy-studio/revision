// Révisions — jeux du CP (programmes 2025). Utilise les outils de jeux.js et s'ajoute à JEUX.
// Lecture : ordre des sons « classique » (sons simples, puis ou, on, an, in, oi, ch, au, é, eu, gn) — à caler sur la méthode de l'école.

const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");   // 3 450 à l'écrit (à l'oral on garde String(n))
const surligne = (mot, re) => mot.replace(re, m => `<b>${m}</b>`);

// ---------- sons complexes : [comment ça s'écrit (regex), mot-repère, écriture affichée] ----------
const SONS_CP = {
  ou: [/ou/, "loup", "ou"], on: [/on/, "ballon", "on"], an: [/an|en/, "maman", "an / en"], in: [/in/, "lapin", "in"],
  oi: [/oi/, "roi", "oi"], ch: [/ch/, "chat", "ch"], au: [/eau|au/, "bateau", "au / eau"], é: [/é/, "vélo", "é"], eu: [/eu/, "feu", "eu"], gn: [/gn/, "montagne", "gn"],
};
const MOTS_SONS = [   // [émoji, mot, son principal]
  ["🐺", "loup", "ou"], ["🐔", "poule", "ou"], ["🐭", "souris", "ou"], ["👄", "bouche", "ou"], ["🪰", "mouche", "ou"], ["🎃", "citrouille", "ou"],
  ["🐷", "cochon", "on"], ["🍋", "citron", "on"], ["✈️", "avion", "on"], ["🦁", "lion", "on"], ["🎈", "ballon", "on"], ["🍬", "bonbon", "on"],
  ["🐘", "éléphant", "an"], ["🍊", "orange", "an"], ["🦷", "dent", "an"], ["🐍", "serpent", "an"], ["🧤", "gant", "an"], ["👼", "ange", "an"],
  ["🐰", "lapin", "in"], ["🌲", "sapin", "in"], ["🍇", "raisin", "in"], ["🚂", "train", "in"], ["🧝", "lutin", "in"],
  ["🤴", "roi", "oi"], ["🍐", "poire", "oi"], ["⭐", "étoile", "oi"], ["🚗", "voiture", "oi"], ["🌰", "noisette", "oi"],
  ["🐱", "chat", "ch"], ["🐴", "cheval", "ch"], ["🐄", "vache", "ch"], ["🍫", "chocolat", "ch"], ["🧦", "chaussette", "ch"],
  ["⛵", "bateau", "au"], ["🎂", "gâteau", "au"], ["🎩", "chapeau", "au"], ["🏰", "château", "au"], ["🦕", "dinosaure", "au"],
  ["🚲", "vélo", "é"], ["🚀", "fusée", "é"], ["🔑", "clé", "é"], ["🍵", "thé", "é"],
  ["🔥", "feu", "eu"], ["🌸", "fleur", "eu"], ["🧈", "beurre", "eu"],
  ["⛰️", "montagne", "gn"], ["🐑", "agneau", "gn"], ["🍄", "champignon", "gn"],
];
// syllabes : consonnes et voyelles par palier
const CONS_CP = () => P(["l", "m", "r", "s", "p", "t"], ["l", "m", "r", "s", "p", "t", "n", "d", "v", "f", "ch"], ["l", "m", "r", "s", "p", "t", "n", "d", "v", "f", "ch", "b", "c", "g", "j"]);
const voyellesDe = c => ["c", "g"].includes(c) ? ["a", "o", "u"] : ["a", "i", "o", "u", "é"];
const MOTS_2SYL = ["moto", "vélo", "lama", "tapis", "radis", "domino", "pirate", "tomate", "salade", "fusée", "lavabo", "piano", "judo", "kiwi", "cadeau", "melon"];
// phrases à lire : [phrase, émoji, mot important]
const PHRASES_CP = [
  ["Le chat boit du lait.", "🐱", "chat"], ["Le chien joue avec le ballon.", "🐶", "chien"], ["La vache est dans le pré.", "🐄", "vache"],
  ["Le lapin mange une carotte.", "🐰", "lapin"], ["Le poisson nage dans l'eau.", "🐟", "poisson"], ["L'oiseau vole dans le ciel.", "🐦", "oiseau"],
  ["La fusée part dans l'espace.", "🚀", "fusée"], ["Papa lave la voiture.", "🚗", "voiture"], ["Le bateau est sur la mer.", "⛵", "bateau"],
  ["La pomme est rouge.", "🍎", "pomme"], ["Le roi porte une couronne.", "🤴", "roi"], ["Le train roule vite.", "🚂", "train"],
  ["La tortue marche lentement.", "🐢", "tortue"], ["Il neige : on fait un bonhomme.", "⛄", "bonhomme"], ["Le gâteau a des bougies.", "🎂", "gâteau"],
  ["La lune brille la nuit.", "🌙", "lune"],
];
// noms avec émoji et genre (un / une, le / les)
const NOMS_CP = [["🐱", "chat", "m"], ["🐶", "chien", "m"], ["🎈", "ballon", "m"], ["🐟", "poisson", "m"], ["🦋", "papillon", "m"], ["🎂", "gâteau", "m"], ["🚂", "train", "m"], ["🐰", "lapin", "m"],
  ["🚗", "voiture", "f"], ["🌸", "fleur", "f"], ["🏠", "maison", "f"], ["🐢", "tortue", "f"], ["🍎", "pomme", "f"], ["🚀", "fusée", "f"], ["🐄", "vache", "f"], ["🌙", "lune", "f"]];
const pluriel = m => /eau$/.test(m) ? m + "x" : m + "s";

Object.assign(JEUX, {
  // ======================= CP : lecture =======================
  cp_sons: { nom: "Les sons", ico: "👂", niveau: "CP", cat: "sons", n: 8,
    gen() {
      const pool = P(["ou", "on", "an", "in", "ch", "oi"], ["ou", "on", "an", "in", "ch", "oi", "au", "é"], Object.keys(SONS_CP));
      const s = pick(pool), m = pick(MOTS_SONS.filter(x => x[2] === s));
      const autres = melange(pool.filter(x => x !== s && !SONS_CP[x][0].test(m[1]))).slice(0, 3);
      const rep = SONS_CP[s][1] !== m[1] ? SONS_CP[s][1] : MOTS_SONS.find(x => x[2] === s && x[1] !== m[1])[1];
      return { gros: mot(m), consigne: "Quel son entends-tu dans ce mot ?", dire: `Écoute bien : ${m[1]}. Quel son entends-tu dans : ${m[1]} ?`, parle: v => `le son de ${SONS_CP[v][1]}`,
        choix: melange([s, ...autres]).map(x => ({ label: SONS_CP[x][2], valeur: x, mot: true })), bonne: s,
        explique: { ecrit: `<span class="son-mot">${m[0]} ${surligne(m[1], SONS_CP[s][0])}</span> : on entend le son <b>${SONS_CP[s][2]}</b>, comme dans ${rep}.`, dit: `Écoute : ${m[1]}. On entend le même son que dans ${rep}.` } };
    } },
  cp_syllabes: { nom: "Je lis des syllabes", ico: "🔡", niveau: "CP", cat: "sons", n: 8,
    gen() {
      const cs = CONS_CP(), c = pick(cs), v = pick(voyellesDe(c)), syl = c + v, s = new Set([syl]);
      const options = [...voyellesDe(c).filter(x => x !== v).map(x => c + x), ...cs.filter(x => x !== c && voyellesDe(x).includes(v)).map(x => x + v)];
      if (c.length === 1) options.push(v + c);
      for (const o of melange(options)) { if (s.size >= 4) break; s.add(o); }
      return { gros: "🔊", consigne: "Écoute et touche la bonne syllabe", dire: `Touche la syllabe : ${syl} !`, parle: x => x, choix: melange([...s]).map(x => ({ label: x, valeur: x, mot: true })), bonne: syl,
        explique: { ecrit: `<b>${c}</b> et <b>${v}</b>, ça fait <b>${syl}</b>.`, dit: `On fait glisser les deux sons ensemble, et ça fait : ${syl}.` } };
    },
    defi() {
      const m = pick(MOTS_2SYL), aut = melange(MOTS_2SYL.filter(x => x !== m && (x[0] === m[0] || x.length === m.length))).slice(0, 3);
      while (aut.length < 3) { const x = pick(MOTS_2SYL); if (x !== m && !aut.includes(x)) aut.push(x); }
      return { gros: "🔊", consigne: "Écoute et touche le bon mot", dire: `Touche le mot : ${m} !`, parle: x => x, choix: melange([m, ...aut]).map(x => ({ label: x, valeur: x, mot: true })), bonne: m,
        explique: `On lit syllabe par syllabe : « ${m} ». Regarde bien la première syllabe.` };
    } },
  cp_mots: { nom: "Je lis des mots", ico: "📖", niveau: "CP", cat: "sons", n: 8,
    gen() {
      const max = P(5, 7, 12), l = MOTS.filter(x => x[1].length <= max), m = pick(l);
      const proches = l.filter(x => x[1] !== m[1] && (x[1][0] === m[1][0] || x[1].slice(-2) === m[1].slice(-2)));
      const aut = melange(proches).slice(0, 3); for (const x of melange(l)) { if (aut.length >= 3) break; if (x[1] !== m[1] && !aut.includes(x)) aut.push(x); }
      return { gros: mot(m), consigne: "Lis les mots et touche celui de l'image", dire: "Lis les mots, et touche celui qui va avec l'image.", parle: x => x,
        choix: melange([m, ...aut]).map(x => ({ label: x[1], valeur: x[1], mot: true })), bonne: m[1],
        explique: { ecrit: `${m[0]} se lit « <b>${m[1]}</b> ». Lis doucement chaque mot en suivant avec ton doigt.`, dit: `L'image, c'est : ${m[1]}. Regarde bien comment il s'écrit.` } };
    } },
  cp_phrases: { nom: "Je lis des phrases", ico: "📝", niveau: "CP", cat: "francais", n: 6,
    gen() {
      const [p, e, cle] = pick(PHRASES_CP), aut = melange(PHRASES_CP.filter(x => x[1] !== e)).slice(0, 3).map(x => x[1]);
      return { gros: p, petit: true, consigne: "Lis la phrase, puis touche la bonne image", dire: "Lis la phrase, puis touche la bonne image.", parle: v => (PHRASES_CP.find(x => x[1] === v) || [])[2] || "",
        choix: melange([e, ...aut]).map(x => ({ label: `<span class="illu">${x}</span>`, valeur: x, img: true })), bonne: e,
        explique: { ecrit: `On lit : « ${surligne(p.replace(/[.]$/, ""), new RegExp(cle))} ». Le mot important, c'est « ${cle} » : ${e}.`, dit: `La phrase dit : ${p} Le mot important, c'est : ${cle}.` } };
    } },
  cp_un_une: { nom: "Un, une, le, les", ico: "🔗", niveau: "CP", cat: "francais", n: 8,
    gen() {
      const [e, nom, g] = pick(NOMS_CP);
      if (palier() === 1 || Math.random() < 0.5) {
        const b = g === "f" ? "une" : "un";
        return { gros: `<span class="illu">${e}</span><br>❓ ${nom}`, petit: true, consigne: "Un ou une ?", dire: `Un ou une : ${nom} ?`, choix: ["un", "une"].map(x => ({ label: x, valeur: x, mot: true })), bonne: b,
          explique: `On dit « ${b} ${nom} » : ${nom} est un mot ${g === "f" ? "féminin" : "masculin"}. Essaie avec « la » ou « le » : on dit « ${g === "f" ? "la" : "le"} ${nom} ».` };
      }
      const plu = Math.random() < 0.5, ecrit = plu ? pluriel(nom) : nom, b = plu ? "les" : g === "f" ? "la" : "le";
      return { gros: `<span class="illu">${plu ? e + e + e : e}</span><br>❓ ${ecrit}`, petit: true, consigne: "Le, la ou les ?", dire: `Le, la ou les : ${ecrit} ?`, choix: ["le", "la", "les"].map(x => ({ label: x, valeur: x, mot: true })), bonne: b,
        explique: plu ? `Il y en a plusieurs, et ${ecrit} finit par « ${ecrit.slice(-1)} » : on met « les ».` : `Il n'y en a qu'un, et ${nom} est ${g === "f" ? "féminin : on met « la »" : "masculin : on met « le »"}.` };
    } },

  // ======================= CP : nombres et calcul =======================
  cp_nombres: { nom: "Les nombres jusqu'à 100", ico: "💯", niveau: "CP", cat: "nombres", n: 8,
    gen() {
      const max = P(30, 69, 100), n = rnd(P(1, 10, 10), max), d = Math.floor(n / 10), u = n % 10;
      return pick([
        () => { const pieges = [...new Set([u * 10 + d, n + 1, n - 1, n + 10, n - 10].filter(x => x !== n && x >= 0 && x <= 100))];
          return { gros: "🔊", consigne: "Écoute et trouve le nombre", dire: `Trouve le nombre : ${n} !`, choix: melange([n, ...melange(pieges).slice(0, 3)]).map(v => ({ label: String(v), valeur: v })), bonne: n,
            explique: `${n}, c'est ${d} dizaine${d > 1 ? "s" : ""} et ${u} unité${u > 1 ? "s" : ""} : on écrit ${d ? d : ""}${u}.` }; },
        () => { const m = Math.random() < 0.15 ? n : Math.max(0, Math.min(max, n + pick([-1, 1]) * rnd(1, 20))), b = n < m ? "<" : n > m ? ">" : "=";
          const dit = { "<": "plus petit que", ">": "plus grand que", "=": "égal à" };
          return { gros: `${n} ❓ ${m}`, consigne: "Plus petit, plus grand ou égal ?", dire: `Compare ${n} et ${m}.`, parle: v => dit[v], choix: ["<", ">", "="].map(x => ({ label: x, valeur: x })), bonne: b,
            explique: { ecrit: `On compare d'abord les dizaines, puis les unités. ${n} est ${dit[b]} ${m} : ${n} ${b} ${m}. La pointe du signe montre le plus petit.`, dit: `${n} est ${dit[b]} ${m}. La pointe du signe montre toujours le plus petit.` } }; },
        () => { const k = pick(["dizaines", "unités"]), b = k === "dizaines" ? d : u;
          return { gros: String(n), consigne: `Combien de ${k} dans ce nombre ?`, dire: `Dans ${n}, combien y a-t-il de ${k} ?`, choix: choixNombres(b, [-1, 1, 2, -2], 0, 10), bonne: b,
            explique: `${n}, c'est ${d} dizaine${d > 1 ? "s" : ""} et ${u} unité${u > 1 ? "s" : ""}. Le chiffre des dizaines est à gauche, celui des unités à droite.` }; },
        () => { const t = pick(["avant", "après", "+10"]), b = t === "avant" ? n - 1 : t === "après" ? n + 1 : n + 10;
          return { gros: t === "avant" ? `❓ → ${n}` : t === "après" ? `${n} → ❓` : `${n} + 10 = ❓`, consigne: t === "+10" ? "Combien ça fait ?" : `Quel nombre vient juste ${t} ?`, dire: t === "+10" ? `${n} plus 10` : `Quel nombre vient juste ${t} ${n} ?`,
            choix: choixNombres(b, [-1, 1, 10, -10, 2], 0, 110), bonne: b,
            explique: t === "+10" ? `Ajouter 10, c'est ajouter une dizaine : le chiffre des dizaines augmente de 1. ${n} + 10 = ${b}.` : t === "avant" ? `Juste avant, c'est 1 de moins : ${n} − 1 = ${b}.` : `Juste après, c'est 1 de plus : ${n} + 1 = ${b}.` }; },
      ])();
    },
    defi() { const n = rnd(101, 199); return { gros: "🔊", consigne: "Écoute et trouve le nombre", dire: `Trouve le nombre : ${n} !`, choix: choixNombres(n, [-10, 10, -1, 1, -100], 0, 300), bonne: n, explique: `${n}, c'est ${DCU(n)} : on écrit ${n}.` }; } },
  cp_calcul: { nom: "Calcul mental", ico: "🧮", niveau: "CP", cat: "nombres", n: 10, chrono: true,
    gen() {
      const t = pick(P(["plus", "plus", "moins", "complement"], ["plus", "moins", "complement", "plus10", "double"], ["plus20", "moins", "complement", "plus10", "double", "moitie"]));
      if (t === "plus" || t === "plus20") { const max = t === "plus20" ? 20 : 10, a = rnd(1, max - 1), b = rnd(1, max - a);
        if (Math.random() < 0.3) return { gros: `${a} + ❓ = ${a + b}`, consigne: "Trouve le nombre caché", dire: `Trouve le nombre caché : ${a} plus combien font ${a + b} ?`, choix: choixNombres(b, [-2, -1, 1, 2], 0, 20), bonne: b,
          explique: `On part de ${a} et on avance jusqu'à ${a + b} : ${serie(a + 1, a + b).join(", ")}. On a avancé de ${b}.` };
        return { gros: `${a} + ${b}`, consigne: "Combien ça fait ?", dire: `${a} plus ${b}`, choix: choixNombres(a + b, [-2, -1, 1, 2], 0, 20), bonne: a + b,
          explique: a + b > 10 && a < 10 && b < 10 ? etapes(a, b, "+") : `On part de ${Math.max(a, b)} et on avance de ${Math.min(a, b)} : ${serie(Math.max(a, b) + 1, a + b).join(", ")}. ${a} + ${b} = ${a + b}.` }; }
      if (t === "moins") { const a = rnd(2, P(10, 10, 20)), b = rnd(1, Math.min(a, 9));
        return { gros: `${a} − ${b}`, consigne: "Combien ça fait ?", dire: `${a} moins ${b}`, choix: choixNombres(a - b, [-2, -1, 1, 2], 0, 20), bonne: a - b,
          explique: `On part de ${a} et on recule de ${b} : ${serie(a - 1, a - b).join(", ")}. ${a} − ${b} = ${a - b}.` }; }
      if (t === "complement") { const a = rnd(1, 9);
        return { gros: `${a} + ❓ = 10`, consigne: "Combien pour faire 10 ?", dire: `${a}, et combien pour faire 10 ?`, choix: choixNombres(10 - a, [-2, -1, 1, 2], 0, 10), bonne: 10 - a,
          explique: `Pense à tes doigts : ${a} doigts levés, il en reste ${10 - a} baissés. ${a} + ${10 - a} = 10.` }; }
      if (t === "plus10") { const a = rnd(1, 89);
        return { gros: `${a} + 10`, consigne: "Combien ça fait ?", dire: `${a} plus 10`, choix: choixNombres(a + 10, [-10, -1, 1, 10], 0, 110), bonne: a + 10, explique: `Ajouter 10, c'est ajouter une dizaine : ${a} + 10 = ${a + 10}.` }; }
      if (t === "double") { const a = rnd(1, 10);
        return { gros: `${a} + ${a}`, consigne: "Le double, combien ça fait ?", dire: `${a} plus ${a}`, choix: choixNombres(2 * a, [-2, -1, 1, 2], 0, 20), bonne: 2 * a, explique: `C'est un double : ${a} + ${a} = ${2 * a}. Les doubles s'apprennent par cœur, comme une comptine.` }; }
      const a = 2 * rnd(1, 10);
      return { gros: `moitié de ${a}`, consigne: "Quelle est la moitié ?", dire: `La moitié de ${a}`, choix: choixNombres(a / 2, [-2, -1, 1, 2], 0, 20), bonne: a / 2, explique: `La moitié, c'est partager en deux parts égales : ${a / 2} + ${a / 2} = ${a}.` };
    },
    defi() {
      if (Math.random() < 0.5) { const a = rnd(11, 80); return { gros: `${a} + 9`, consigne: "Combien ça fait ?", dire: `${a} plus 9`, choix: choixNombres(a + 9, [-10, -1, 1, 10], 0, 100), bonne: a + 9, explique: `Astuce : ajouter 9, c'est ajouter 10 puis enlever 1. ${a} + 10 = ${a + 10}, puis ${a + 10} − 1 = ${a + 9}.` }; }
      const a = 10 * rnd(1, 5), b = 10 * rnd(1, 4); return { gros: `${a} + ${b}`, consigne: "Combien ça fait ?", dire: `${a} plus ${b}`, choix: choixNombres(a + b, [-10, 10, -1, 1], 0, 100), bonne: a + b, explique: `${a / 10} dizaines + ${b / 10} dizaines = ${(a + b) / 10} dizaines. ${a} + ${b} = ${a + b}.` };
    } },
  cp_problemes: { nom: "Problèmes", ico: "🧩", niveau: "CP", cat: "problemes", n: 6,
    gen() {
      const [A, B] = prenoms(), max = P(10, 20, 30), a = rnd(2, max - 2), b = rnd(1, Math.min(9, max - a));
      const t = pick([
        () => ({ e: `${A} a ${a} billes. ${A} en gagne ${b}. Combien de billes a ${A} maintenant ?`, r: a + b, x: `${A} en gagne : on ajoute. ${etapes(a, b, "+")}` }),
        () => ({ e: `${A} a ${a + b} images. ${A} en donne ${b} à ${B}. Combien d'images reste-t-il à ${A} ?`, r: a, x: `${A} en donne : il en reste moins, on enlève. ${a + b} − ${b} = ${a}.` }),
        () => ({ e: `Dans le bus, il y a ${a} enfants. À l'arrêt, ${b} enfants montent. Combien d'enfants y a-t-il dans le bus ?`, r: a + b, x: `Des enfants montent : il y en a plus, on ajoute. ${a} + ${b} = ${a + b}.` }),
        () => ({ e: `${A} a ${a + b} bonbons. ${B} en a ${a}. Combien de bonbons ${A} a-t-il de plus que ${B} ?`, r: b, x: `On cherche l'écart entre les deux : ${a + b} − ${a} = ${b}. On vérifie : ${a} + ${b} = ${a + b}.` }),
        ...(palier() === 3 ? [() => { const s = rnd(2, 4), c = rnd(2, 5); return { e: `${A} a ${s} sacs. Dans chaque sac, il y a ${c} billes. Combien de billes en tout ?`, r: s * c, x: `${s} sacs de ${c} billes : ${Array(s).fill(c).join(" + ")} = ${s * c}.` }; }] : []),
      ])();
      return { gros: "🧩", consigne: t.e, dire: t.e, choix: choixNombres(t.r, [-2, -1, 1, 2, 10], 0, 60), bonne: t.r, explique: t.x };
    },
    defi() { const [A] = prenoms(), a = rnd(5, 12), b = rnd(2, 6), c = rnd(1, Math.min(b + 4, a + b - 1));
      const e = `${A} a ${a} cartes. ${A} en gagne ${b}, puis en perd ${c}. Combien de cartes a ${A} à la fin ?`;
      return { gros: "🧩", consigne: e, dire: e, choix: choixNombres(a + b - c, [-2, -1, 1, 2], 0, 40), bonne: a + b - c, explique: `En deux étapes : ${a} + ${b} = ${a + b}, puis ${a + b} − ${c} = ${a + b - c}.` }; } },
  cp_monnaie: { nom: "La monnaie", ico: "💶", niveau: "CP", cat: "monde", n: 8,
    gen() {
      const vals = P([1, 2, 5], [1, 2, 5, 10], [1, 2, 5, 10, 20]), l = Array.from({ length: rnd(2, P(3, 4, 4)) }, () => pick(vals)).sort((a, b) => b - a), c = l.reduce((s, v) => s + v, 0);
      return { gros: `<div class="porte-monnaie">${l.map(piece).join("")}</div>`, consigne: "Combien d'euros y a-t-il ?", dire: "Combien d'euros y a-t-il ?", parle: v => `${v} euro${v > 1 ? "s" : ""}`,
        choix: choixNombres(c, [-1, 1, -2, 2, 5, -5], 1, 80).map(x => ({ label: `${x.valeur} €`, valeur: x.valeur })), bonne: c,
        explique: { ecrit: `On commence par le plus gros et on ajoute : ${l.map(v => `${v} €`).join(" + ")} = ${c} €.`, dit: `On commence par le plus gros et on ajoute : ${l.join(", plus ")}. Ça fait ${c} euros.` } };
    },
    defi() { const p = rnd(3, 9), r = 10 - p, [A] = prenoms(), e = `${A} achète un jouet à ${p} euros avec un billet de 10 euros. Combien la vendeuse rend-elle ?`;
      return { gros: `🧸 ${p} € ← ${piece(10)}`, consigne: e, dire: e, parle: v => `${v} euro${v > 1 ? "s" : ""}`, choix: choixNombres(r, [-1, 1, -2, 2], 0, 10).map(x => ({ label: `${x.valeur} €`, valeur: x.valeur })), bonne: r,
        explique: `On compte de ${p} jusqu'à 10 : ${serie(p + 1, 10).join(", ")}. Ça fait ${r} euros à rendre. ${p} + ${r} = 10.` }; } },
  cp_heure: { nom: "Lire l'heure", ico: "🕒", niveau: "CP", cat: "monde", n: 6,
    gen() {
      const h = rnd(1, 12), m = palier() === 3 && Math.random() < 0.5 ? 30 : 0, cle = `${h}:${m}`, aut = new Set();
      while (aut.size < 3) { const hh = pick([h % 12 + 1, (h + 10) % 12 + 1, rnd(1, 12)]), mm = palier() === 3 ? pick([0, 30]) : 0; if (`${hh}:${mm}` !== cle) aut.add(`${hh}:${mm}`); }
      const lit = v => { const [a, b] = v.split(":").map(Number); return heureDit(a, b); };
      return { gros: horloge(h, m), consigne: "Quelle heure est-il ?", dire: "Quelle heure est-il ?", parle: lit, choix: melange([cle, ...aut]).map(v => { const [a, b] = v.split(":").map(Number); return { label: heureEcrit(a, b), valeur: v }; }), bonne: cle,
        explique: { ecrit: `La petite aiguille rouge montre l'heure : elle est sur le ${h}. La grande aiguille bleue est ${m ? "sur le 6 : et demie" : "sur le 12 : heure pile"}. Il est ${heureEcrit(h, m)}.`, dit: `La petite aiguille rouge montre l'heure : elle est sur le ${h}. La grande aiguille est ${m ? "sur le 6, c'est et demie" : "sur le 12, c'est l'heure pile"}. Il est ${heureDit(h, m)}.` } };
    },
    defi() { const h = rnd(1, 12), m = pick([15, 45]), cle = `${h}:${m}`, aut = [`${h}:${60 - m}`, `${h % 12 + 1}:${m}`, `${h}:30`];
      return { gros: horloge(h, m), consigne: "Quelle heure est-il ?", dire: "Quelle heure est-il ?", parle: v => { const [a, b] = v.split(":").map(Number); return heureDit(a, b); }, choix: melange([cle, ...aut]).map(v => { const [a, b] = v.split(":").map(Number); return { label: heureEcrit(a, b), valeur: v }; }), bonne: cle,
        explique: { ecrit: `La grande aiguille est sur le ${m === 15 ? "3 : et quart" : "9 : moins le quart"}. Il est ${heureEcrit(h, m)}.`, dit: `La grande aiguille est sur le ${m === 15 ? "3, c'est et quart" : "9, c'est moins le quart"}. Il est ${heureDit(h, m)}.` } }; } },
});
