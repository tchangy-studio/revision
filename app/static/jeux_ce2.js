// Révisions — jeux du CE2 (programmes 2025). Utilise jeux.js et jeux_cp.js ; s'ajoute à JEUX.
// q.saisie = true : l'enfant tape sa réponse au pavé numérique.

// ---------- conjugaison : 3e groupe et verbes fréquents ----------
const VERBES3 = {   // présent (6 personnes), radical du futur, participe passé, auxiliaire
  faire: [["fais", "fais", "fait", "faisons", "faites", "font"], "fer", "fait", "avoir"],
  aller: [["vais", "vas", "va", "allons", "allez", "vont"], "ir", "allé", "être"],
  dire: [["dis", "dis", "dit", "disons", "dites", "disent"], "dir", "dit", "avoir"],
  venir: [["viens", "viens", "vient", "venons", "venez", "viennent"], "viendr", "venu", "être"],
  pouvoir: [["peux", "peux", "peut", "pouvons", "pouvez", "peuvent"], "pourr", "pu", "avoir"],
  voir: [["vois", "vois", "voit", "voyons", "voyez", "voient"], "verr", "vu", "avoir"],
  vouloir: [["veux", "veux", "veut", "voulons", "voulez", "veulent"], "voudr", "voulu", "avoir"],
  prendre: [["prends", "prends", "prend", "prenons", "prenez", "prennent"], "prendr", "pris", "avoir"],
  finir: [["finis", "finis", "finit", "finissons", "finissez", "finissent"], "finir", "fini", "avoir"],
};
const FIN_IMP = ["ais", "ais", "ait", "ions", "iez", "aient"], FIN_FUT = ["ai", "as", "a", "ons", "ez", "ont"];
function conj3(v, t, i) {   // i = index dans PRONOMS (je, tu, il, elle, on, nous, vous, ils, elles)
  const p = PERS[i];
  if (!VERBES3[v]) return conj(v, t, p);
  const [pres, fut, pp, aux] = VERBES3[v];
  if (t === "présent") return pres[p];
  if (t === "imparfait") return pres[3].slice(0, -3) + FIN_IMP[p];
  if (t === "futur") return fut + FIN_FUT[p];
  if (aux === "avoir") return `${IRR.avoir.présent[p]} ${pp}`;
  const accord = (["elle", "elles"].includes(PRONOMS[i]) ? "e" : "") + (p >= 3 ? "s" : "");   // passé composé avec être : accord avec le sujet
  return `${IRR.être.présent[p]} ${pp}${accord}`;
}

// ---------- homophones : [phrase avec ___, bonne réponse] ----------
const HOMOPHONES = {
  "a/à": { verbe: "a", autre: "à", remplace: "avait", phrases: [["Il ___ un vélo rouge.", "a"], ["Je vais ___ l'école.", "à"], ["Elle ___ très faim.", "a"], ["On joue ___ la balle.", "à"], ["Tom ___ perdu son ballon.", "a"], ["Nous mangeons ___ midi.", "à"]] },
  "et/est": { verbe: "est", autre: "et", remplace: "était", autreDit: "et puis", phrases: [["Le chat ___ noir.", "est"], ["J'aime les pommes ___ les poires.", "et"], ["Elle ___ dans le jardin.", "est"], ["Il prend son sac ___ il part.", "et"], ["La soupe ___ chaude.", "est"]] },
  "son/sont": { verbe: "sont", autre: "son", remplace: "étaient", autreDit: "mon", phrases: [["Ils ___ en retard.", "sont"], ["Il range ___ cartable.", "son"], ["Les chiens ___ gentils.", "sont"], ["Léo mange ___ goûter.", "son"], ["Elle cherche ___ crayon.", "son"]] },
  "on/ont": { verbe: "ont", autre: "on", remplace: "avaient", autreDit: "il", phrases: [["Demain, ___ va au parc.", "on"], ["Ils ___ un petit chat.", "ont"], ["Les enfants ___ gagné.", "ont"], ["Le soir, ___ lit une histoire.", "on"]] },
};
// ---------- phrases : [sujet, verbe, complément] ----------
const PHRASES_CE2 = [["Le petit chat", "dort", "sur le lit"], ["Mes cousins", "jouent", "au football"], ["Le soleil", "brille", "dans le ciel"], ["Nous", "mangeons", "des crêpes"],
  ["La maîtresse", "lit", "une histoire"], ["Les oiseaux", "chantent", "dans l'arbre"], ["Mon frère", "construit", "une cabane"], ["Tu", "dessines", "un dragon"],
  ["Le vent", "souffle", "très fort"], ["Les enfants", "regardent", "un film"], ["Ma voisine", "promène", "son chien"], ["Le train", "arrive", "à la gare"]];
// ---------- mesures ----------
const UNITES = [["Un crayon mesure 15 …", "cm", ["mm", "m", "km"]], ["La porte mesure 2 …", "m", ["cm", "mm", "km"]], ["Entre deux villes, il y a 120 …", "km", ["m", "cm", "mm"]],
  ["Une fourmi mesure 5 …", "mm", ["cm", "m", "km"]], ["Une pomme pèse 150 …", "g", ["kg", "t", "mg"]], ["Un bébé pèse 4 …", "kg", ["g", "t", "mg"]],
  ["Une bouteille d'eau contient 1 …", "L", ["cL", "mL", "kg"]], ["Un verre contient 20 …", "cL", ["L", "mL", "g"]], ["Un camion pèse 8 …", "t", ["kg", "g", "L"]]];
const UNITE_DE = { mm: "le millimètre, c'est tout petit, l'épaisseur d'une pièce", cm: "le centimètre, c'est la largeur d'un doigt", m: "le mètre, c'est un grand pas", km: "le kilomètre, c'est une longue marche de 15 minutes",
  g: "le gramme, c'est le poids d'un trombone", kg: "le kilogramme, c'est le poids d'un paquet de sucre", t: "la tonne, c'est 1 000 kg, comme une voiture", L: "le litre, c'est une grande bouteille d'eau", cL: "le centilitre, c'est une gorgée", mL: "le millilitre, c'est une goutte", mg: "le milligramme, c'est minuscule" };
const UNIT_NOM = { mm: "millimètres", cm: "centimètres", m: "mètres", dm: "décimètres", km: "kilomètres", g: "grammes", kg: "kilos", t: "tonnes", L: "litres", cL: "centilitres", mL: "millilitres", mg: "milligrammes", h: "heures", min: "minutes" };
const dit24 = (h, m) => `${h} heure${h > 1 ? "s" : ""}${m ? " " + m : ""}`, ecrit24 = (h, m) => `${h} h${m ? " " + String(m).padStart(2, "0") : ""}`;
function expDuree(h, m, hf, mf) {   // de h:m à hf:mf
  if (hf === h) return `De ${ecrit24(h, m)} à ${ecrit24(hf, mf)} : ${mf} − ${m} = ${mf - m} minutes.`;
  const parts = [60 - m, ...Array(hf - h - 1).fill(60), mf].filter(x => x);
  return `De ${ecrit24(h, m)} à ${ecrit24(h + 1, 0)}, il y a ${60 - m} minutes${hf - h > 1 ? `, puis ${hf - h - 1} heure de 60 minutes` : ""}${mf ? `, puis ${mf} minutes jusqu'à ${ecrit24(hf, mf)}` : ""}. ${parts.join(" + ")} = ${parts.reduce((a, b) => a + b, 0)} minutes.`;
}
const CONVERSIONS = [["m", "cm", 100], ["cm", "mm", 10], ["km", "m", 1000], ["kg", "g", 1000], ["L", "cL", 100], ["h", "min", 60]];

// ---------- opérations posées ----------
const pose = (a, b, s) => { const w = Math.max(String(a).length, String(b).length) + 2; return `<div class="pose"><span>${String(a).padStart(w)}</span><span>${s} ${String(b).padStart(w - 2)}</span><span class="trait"></span></div>`; };
const RANGS = ["Unités", "Dizaines", "Centaines", "Milliers"];
function expAdd(a, b) {
  const da = String(a).split("").reverse().map(Number), db = String(b).split("").reverse().map(Number), l = []; let r = 0;
  for (let k = 0; k < Math.max(da.length, db.length); k++) {
    const x = da[k] || 0, y = db[k] || 0, s = x + y + r;
    l.push(`${RANGS[k]} : ${x} + ${y}${r ? " + 1 de retenue" : ""} = ${s}${s >= 10 && k < Math.max(da.length, db.length) - 1 ? `, on écrit ${s % 10} et on retient 1` : ""}`); r = s >= 10 ? 1 : 0;
  }
  return `On commence par les unités. ${l.join(". ")}. Résultat : ${fmt(a + b)}.`;
}
function expSous(a, b) {
  const da = String(a).split("").reverse().map(Number), db = String(b).split("").reverse().map(Number), l = []; let r = 0;
  for (let k = 0; k < da.length; k++) {
    const x = da[k], y = (db[k] || 0) + r;
    if (x < y) { l.push(`${RANGS[k]} : ${x} − ${y}, c'est impossible : on prend 10, ${x + 10} − ${y} = ${x + 10 - y}, et on retient 1`); r = 1; }
    else { if (y || k < db.length) l.push(`${RANGS[k]} : ${x} − ${y} = ${x - y}`); r = 0; }
  }
  return `On commence par les unités. ${l.join(". ")}. Résultat : ${fmt(a - b)}. On vérifie : ${fmt(a - b)} + ${fmt(b)} = ${fmt(a)}.`;
}
function expMul(a, k) {
  const da = String(a).split("").reverse().map(Number), l = []; let r = 0;
  da.forEach((x, i) => { const p = x * k + r; l.push(`${k} × ${x}${r ? ` + ${r} de retenue` : ""} = ${p}${p >= 10 && i < da.length - 1 ? `, on écrit ${p % 10} et on retient ${Math.floor(p / 10)}` : ""}`); r = Math.floor(p / 10); });
  return `On multiplie chaque chiffre par ${k}, en commençant par les unités. ${l.join(". ")}. Résultat : ${fmt(a * k)}.`;
}

// ---------- problèmes du CE2 (opération d'abord, puis résultat) ----------
function problemeCE2(defi) {
  const [A, B] = prenoms();
  if (defi) { const n = rnd(2, 5), p = rnd(2, 6), k = rnd(2, 3);
    return { e: `${n} croissants coûtent ${n * p} euros. Combien coûtent ${n * k} croissants ?`, op: "×", r: n * k * p, etapes: true, x: `${n * k} croissants, c'est ${k} fois plus que ${n} : on multiplie le prix par ${k}`, c: `${n * p} × ${k} = ${n * k * p}` }; }
  const a = rnd(P(40, 120, 300), P(150, 400, 900)), b = rnd(20, P(90, 200, 400)), s = rnd(3, 9), k = rnd(3, 9);
  return pick([
    () => ({ e: `La bibliothèque a ${a} livres. Elle en achète ${b}, puis en prête ${Math.min(b, 30)}. Combien de livres reste-t-il dans la bibliothèque ?`, op: "+", r: a + b - Math.min(b, 30), etapes: true, x: "d'abord la bibliothèque reçoit des livres : on ajoute, puis on enlève ceux prêtés", c: `${a} + ${b} = ${a + b}, puis ${a + b} − ${Math.min(b, 30)} = ${a + b - Math.min(b, 30)}` }),
    () => ({ e: `${A} a ${s} billes. ${B} en a ${k} fois plus. Combien de billes a ${B} ?`, op: "×", r: s * k, x: `« ${k} fois plus » : c'est une multiplication`, c: `${s} × ${k} = ${s * k}` }),
    () => { const t = rnd(2, 4), sh = rnd(2, 4); return { e: `${A} a ${t} tee-shirts et ${sh} shorts. Combien de tenues différentes peut-on faire avec un tee-shirt et un short ?`, op: "×", r: t * sh, x: `chaque tee-shirt va avec chaque short : ${t} fois ${sh} possibilités, c'est une multiplication`, c: `${t} × ${sh} = ${t * sh}` }; },
    () => ({ e: `Une école a ${a + b} élèves. ${a} élèves mangent à la cantine. Combien d'élèves ne mangent pas à la cantine ?`, op: "−", r: b, x: "on cherche la partie qui manque : on enlève", c: `${a + b} − ${a} = ${b}` }),
    () => ({ e: `${A} range ${s * k} photos dans un album. Chaque page contient ${k} photos. Combien de pages remplit ${A} ?`, op: "÷", r: s, x: `on fait des paquets de ${k} : c'est un partage, une division`, c: `${s * k} ÷ ${k} = ${s}, car ${s} × ${k} = ${s * k}` }),
    () => { const p = rnd(4, 12), n = rnd(3, 6), budget = p * n + rnd(5, 20); return { e: `${A} a ${budget} euros. ${A} achète ${n} livres à ${p} euros chacun. Combien d'argent lui reste-t-il ?`, op: "×", r: budget - n * p, etapes: true, x: `d'abord on calcule le prix des ${n} livres pareils : une multiplication, puis on l'enlève`, c: `${n} × ${p} = ${n * p}, puis ${budget} − ${n * p} = ${budget - n * p}` }; },
    () => { const d = 10 * rnd(1, 5), h = rnd(8, 15); return { e: `Le cours de piscine commence à ${h} heures et dure ${d} minutes. Il y a ensuite ${60 - d} minutes de jeux. À quelle heure tout se termine ?`, op: "+", r: h + 1, x: "on ajoute les durées", c: `${d} min + ${60 - d} min = 60 min = 1 heure, et ${h} h + 1 h = ${h + 1} h` }; },
  ])();
}

Object.assign(JEUX, {
  // ======================= CE2 : calcul =======================
  ce2_calcul: { nom: "Calcul mental", ico: "🧮", niveau: "CE2", cat: "nombres", n: 10, chrono: true,
    gen() {
      const t = pick(P(["table", "table", "x10", "plus9", "complement"], ["table", "table", "x10", "plus9", "moins9", "complement"], ["table", "table", "x100", "plus19", "moins9", "complement", "double"]));
      if (t === "table") { const a = rnd(2, 9), b = rnd(2, 9);
        if (Math.random() < 0.25) return { gros: `❓ × ${a} = ${a * b}`, consigne: "Trouve le nombre caché", dire: `Trouve le nombre caché : combien de fois ${a} faut-il pour faire ${a * b} ?`, saisie: true, choix: [], bonne: b, explique: `Dans la table de ${a} : ${b} × ${a} = ${a * b}. Il faut ${b} fois ${a}.` };
        return { gros: `${a} × ${b}`, consigne: "Combien ça fait ?", dire: `${a} fois ${b}`, saisie: true, choix: [], bonne: a * b, explique: expTable(a, b) }; }
      if (t === "x10" || t === "x100") { const a = rnd(2, t === "x10" ? 99 : 45), m = t === "x10" ? 10 : 100;
        return { gros: `${a} × ${m}`, consigne: "Combien ça fait ?", dire: `${a} fois ${m}`, saisie: true, choix: [], bonne: a * m, explique: `Fois ${m}, on écrit ${m === 10 ? "un zéro" : "deux zéros"} à droite : ${a} × ${m} = ${fmt(a * m)}.` }; }
      if (t === "plus9" || t === "plus19") { const a = rnd(12, 80), b = t === "plus9" ? 9 : 19;
        return { gros: `${a} + ${b}`, consigne: "Combien ça fait ?", dire: `${a} plus ${b}`, saisie: true, choix: [], bonne: a + b, explique: `Astuce : ajouter ${b}, c'est ajouter ${b + 1} puis enlever 1. ${a} + ${b + 1} = ${a + b + 1}, puis ${a + b + 1} − 1 = ${a + b}.` }; }
      if (t === "moins9") { const a = rnd(20, 99);
        return { gros: `${a} − 9`, consigne: "Combien ça fait ?", dire: `${a} moins 9`, saisie: true, choix: [], bonne: a - 9, explique: `Astuce : enlever 9, c'est enlever 10 puis rajouter 1. ${a} − 10 = ${a - 10}, puis ${a - 10} + 1 = ${a - 9}.` }; }
      if (t === "complement") { const a = 10 * rnd(1, 9);
        return { gros: `${a} + ❓ = 100`, consigne: "Combien pour faire 100 ?", dire: `${a}, et combien pour faire 100 ?`, saisie: true, choix: [], bonne: 100 - a, explique: `Pense aux dizaines : ${a / 10} + ${10 - a / 10} = 10, donc ${a} + ${100 - a} = 100.` }; }
      const a = rnd(11, 49), dz = a - a % 10, u = a % 10;
      return { gros: `double de ${a}`, consigne: "Quel est le double ?", dire: `Le double de ${a}`, saisie: true, choix: [], bonne: 2 * a, explique: u ? `Double de ${dz} = ${2 * dz}, double de ${u} = ${2 * u}, et ${2 * dz} + ${2 * u} = ${2 * a}.` : `${a} + ${a} = ${2 * a}.` };
    },
    defi() { const a = rnd(11, 30), k = pick([4, 5]);
      return { gros: `${a} × ${k}`, consigne: "Combien ça fait ?", dire: `${a} fois ${k}`, saisie: true, choix: [], bonne: a * k,
        explique: k === 4 ? `Astuce : fois 4, c'est le double du double. ${a} × 2 = ${2 * a}, puis ${2 * a} × 2 = ${4 * a}.` : `Astuce : fois 5, c'est la moitié de fois 10. ${a} × 10 = ${10 * a}, la moitié c'est ${5 * a}.` }; } },
  ce2_operations: { nom: "Opérations posées", ico: "📐", niveau: "CE2", cat: "nombres", n: 6,
    gen() {
      const t = pick(P(["+", "−"], ["+", "−", "×"], ["+", "−", "×", "×"]));
      if (t === "+") { const a = rnd(P(100, 200, 1000), P(500, 900, 5000)), b = rnd(P(50, 100, 500), P(400, 900, 4000));
        return { gros: pose(a, b, "+"), consigne: "Pose et calcule l'addition", dire: `${a} plus ${b}`, saisie: true, choix: [], bonne: a + b, explique: expAdd(a, b) }; }
      if (t === "−") { const a = rnd(P(200, 300, 1000), P(900, 999, 9999)), b = rnd(P(20, 50, 100), a - 10);
        return { gros: pose(a, b, "−"), consigne: "Pose et calcule la soustraction", dire: `${a} moins ${b}`, saisie: true, choix: [], bonne: a - b, explique: expSous(a, b) }; }
      const a = rnd(P(12, 12, 102), P(49, 99, 399)), k = rnd(2, 9);
      return { gros: pose(a, k, "×"), consigne: "Pose et calcule la multiplication", dire: `${a} fois ${k}`, saisie: true, choix: [], bonne: a * k, explique: expMul(a, k) };
    },
    defi() { const a = rnd(23, 99), b = rnd(12, 30); return { gros: pose(a, b, "×"), consigne: "Multiplication à 2 chiffres", dire: `${a} fois ${b}`, saisie: true, choix: [], bonne: a * b,
      explique: `On fait en deux fois : ${a} × ${b % 10} = ${a * (b % 10)}, et ${a} × ${b - b % 10} = ${a * (b - b % 10)}. Puis on ajoute : ${a * (b % 10)} + ${a * (b - b % 10)} = ${a * b}.` }; } },
  ce2_division: { nom: "Partages et divisions", ico: "🍪", niveau: "CE2", cat: "nombres", n: 8,
    gen() {
      const d = rnd(2, P(5, 9, 9)), q = rnd(2, 9), reste = palier() === 3 && Math.random() < 0.5 ? rnd(1, d - 1) : 0, n = d * q + reste, [A] = prenoms();
      if (reste) { const e = `${A} partage ${n} bonbons entre ${d} enfants, autant chacun. Combien de bonbons pour chaque enfant ?`;
        return { gros: "🍬", consigne: e, dire: e, saisie: true, choix: [], bonne: q, explique: `On cherche dans la table de ${d} le plus grand résultat qui ne dépasse pas ${n} : ${d} × ${q} = ${d * q}. Chacun en a ${q}, et il en reste ${reste}.` }; }
      if (Math.random() < 0.5) return { gros: `${n} ÷ ${d}`, consigne: "Combien ça fait ?", dire: `${n} divisé par ${d}`, saisie: true, choix: [], bonne: q, explique: `Diviser, c'est chercher dans la table : combien de fois ${d} pour faire ${n} ? ${d} × ${q} = ${n}, donc ${n} ÷ ${d} = ${q}.` };
      const e = `On range ${n} œufs dans des boîtes de ${d}. Combien de boîtes remplit-on ?`;
      return { gros: "🥚", consigne: e, dire: e, saisie: true, choix: [], bonne: q, explique: `On fait des paquets de ${d} : combien de fois ${d} dans ${n} ? ${q} × ${d} = ${n}, donc ${q} boîtes.` };
    } },
  ce2_nombres: { nom: "Les nombres jusqu'à 10 000", ico: "🔢", niveau: "CE2", cat: "nombres", n: 8,
    gen() {
      const n = rnd(P(100, 1000, 1000), P(2000, 5000, 9999)), m = Math.floor(n / 1000), c = Math.floor(n / 100) % 10, d = Math.floor(n / 10) % 10, u = n % 10;
      const decomp = [m && `${m} millier${m > 1 ? "s" : ""}`, `${c} centaine${c > 1 ? "s" : ""}`, `${d} dizaine${d > 1 ? "s" : ""}`, `${u} unité${u > 1 ? "s" : ""}`].filter(Boolean).join(", ");
      return pick([
        () => { const k = pick(n >= 1000 ? ["milliers", "centaines", "dizaines", "unités"] : ["centaines", "dizaines", "unités"]), b = { milliers: m, centaines: c, dizaines: d, unités: u }[k];
          return { gros: fmt(n), consigne: `Quel est le chiffre des ${k} ?`, dire: `Dans ${n}, quel est le chiffre des ${k} ?`, choix: choixNombres(b, [-1, 1, 2, -2, 3], 0, 9), bonne: b, explique: `${fmt(n)}, c'est ${decomp}. Le chiffre des ${k}, c'est ${b}.` }; },
        () => { const pieges = [...new Set([n + 1000, n - 100, n + 10, Number(String(n).split("").reverse().join("")), n + 100].filter(x => x !== n && x > 0 && x < 10000))];
          return { gros: "🔊", consigne: "Écoute et trouve le nombre", dire: String(n), choix: melange([n, ...melange(pieges).slice(0, 3)]).map(v => ({ label: fmt(v), valeur: v })), bonne: n, explique: `${n} : c'est ${decomp}. On écrit ${fmt(n)}.` }; },
        () => { const b = m * 1000 + c * 100 + d * 10 + u, parts = [m && `${m * 1000}`, c && `${c * 100}`, d && `${d * 10}`, u && `${u}`].filter(Boolean);
          return { gros: parts.join(" + "), petit: true, consigne: "Quel nombre est-ce ?", dire: `${parts.join(" plus ")} : quel nombre est-ce ?`, choix: choixNombres(b, [-1000, 1000, -100, 100, 10], 0, 9999).map(x => ({ label: fmt(x.valeur), valeur: x.valeur })), bonne: b, explique: `${parts.join(" + ")} = ${fmt(b)} : on met chaque chiffre à sa place.` }; },
        () => { const s = new Set([n]); while (s.size < 4) s.add(Math.max(100, n + pick([-1, 1]) * pick([1, 10, 100, 1000]) * rnd(1, 3))); const l = [...s].filter(x => x < 10000), petit = Math.random() < 0.5, b = petit ? Math.min(...l) : Math.max(...l);
          return { gros: petit ? "⬇️" : "⬆️", consigne: petit ? "Quel est le plus petit nombre ?" : "Quel est le plus grand nombre ?", dire: petit ? "Quel est le plus petit nombre ?" : "Quel est le plus grand nombre ?", choix: melange(l).map(v => ({ label: fmt(v), valeur: v })), bonne: b,
            explique: `On compare d'abord le nombre de chiffres, puis les milliers, les centaines, les dizaines et les unités. Rangés : ${l.slice().sort((x, y) => x - y).map(fmt).join(" < ")}.` }; },
      ])();
    },
    defi() { const n = rnd(1000, 9999), b = Math.floor(n / 100);
      return { gros: fmt(n), consigne: "Combien de centaines en tout dans ce nombre ?", dire: `Dans ${n}, combien y a-t-il de centaines en tout ?`, choix: choixNombres(b, [-1, 1, 10, -10, -Math.floor(b / 10) * 10], 0, 99), bonne: b, explique: `« Combien de centaines en tout » : on garde tout ce qui est à gauche des dizaines. Dans ${fmt(n)}, il y a ${b} centaines.` }; } },
  ce2_problemes: { nom: "Problèmes", ico: "🧩", niveau: "CE2", cat: "problemes", n: 6,
    gen() { const p = problemeCE2(false); return { gros: "🧩", consigne: p.e, dire: p.e, op: p.op, opPremier: p.etapes, pourquoi: p.x, choix: choixNombres(p.r, [-10, -1, 1, 10, 100], 0, 2000), bonne: p.r, explique: `Le calcul : ${p.c}.` }; },
    defi() { const p = problemeCE2(true); return { gros: "🧩", consigne: p.e, dire: p.e, op: p.op, opPremier: p.etapes, pourquoi: p.x, choix: choixNombres(p.r, [-10, -1, 1, 10, 5], 0, 2000), bonne: p.r, explique: `Le calcul : ${p.c}.` }; } },

  // ======================= CE2 : mesures et temps =======================
  ce2_mesures: { nom: "Les mesures", ico: "📏", niveau: "CE2", cat: "monde", n: 8,
    gen() {
      const t = pick(P(["unite", "unite", "conv"], ["unite", "conv", "conv"], ["unite", "conv", "perimetre"]));
      if (t === "unite") { const [p, b, aut] = pick(UNITES);
        return { gros: "📏", consigne: p.replace("…", "❓"), dire: `${p.replace(" …", "")}… quoi ? Choisis la bonne unité.`, parle: v => UNIT_NOM[v], choix: melange([b, ...aut]).map(x => ({ label: x, valeur: x, mot: true })), bonne: b, explique: `Ici, c'est en ${b} : ${UNITE_DE[b]}.` }; }
      if (t === "conv") { const [u1, u2, f] = pick(CONVERSIONS), k = rnd(1, P(5, 9, 9)), avec = palier() === 3 && u1 !== "h" && Math.random() < 0.5 ? rnd(1, f - 1) : 0;
        const e = avec ? `${k} ${u1} ${avec} ${u2} = ❓ ${u2}` : `${k} ${u1} = ❓ ${u2}`, b = k * f + avec;
        return { gros: e, consigne: "Convertis", dire: avec ? `${k} ${UNIT_NOM[u1]} et ${avec} ${UNIT_NOM[u2]}, ça fait combien de ${UNIT_NOM[u2]} ?` : `${k} ${UNIT_NOM[u1]}, ça fait combien de ${UNIT_NOM[u2]} ?`, choix: choixNombres(b, [f, -f, 10, -10, 1], 1, 100000).map(x => ({ label: fmt(x.valeur), valeur: x.valeur })), bonne: b,
          explique: { ecrit: `1 ${u1} = ${f} ${u2}, donc ${k} ${u1} = ${k} × ${f} = ${fmt(k * f)} ${u2}${avec ? `, plus ${avec} ${u2} : ${fmt(b)} ${u2}` : ""}.`, dit: `Dans 1 ${UNIT_NOM[u1].replace(/s$/, "")}, il y a ${f} ${UNIT_NOM[u2]}. Donc ${k} fois ${f}, ça fait ${k * f}${avec ? `, plus ${avec} : ${b}` : ""} ${UNIT_NOM[u2]}.` } }; }
      const a = rnd(3, 12), b = rnd(2, a), p = 2 * (a + b);
      return { gros: `<svg viewBox="0 0 160 110" width="200"><rect x="20" y="20" width="${8 * a}" height="${8 * b}" fill="#4cc9f0" stroke="#fff" stroke-width="2"/><text x="${20 + 4 * a}" y="14" fill="#fff" text-anchor="middle" font-size="12">${a} cm</text><text x="${26 + 8 * a}" y="${24 + 4 * b}" fill="#fff" font-size="12">${b} cm</text></svg>`,
        consigne: "Quel est le périmètre du rectangle ?", dire: `Un rectangle mesure ${a} centimètres de long et ${b} centimètres de large. Quel est son périmètre ?`, choix: choixNombres(p, [-2, 2, a * b - p, -a, b], 1, 200).map(x => ({ label: `${x.valeur} cm`, valeur: x.valeur })), bonne: p,
        explique: `Le périmètre, c'est le tour : ${a} + ${b} + ${a} + ${b} = ${p} cm.` };
    },
    defi() { const k = rnd(1, 9); return { gros: `${k} m = ❓ dm`, consigne: "Convertis", dire: `${k} mètres, ça fait combien de décimètres ?`, choix: choixNombres(10 * k, [10, -10, 90 * k, 1], 1, 1000), bonne: 10 * k, explique: `1 m = 10 dm (un décimètre, c'est 10 cm). Donc ${k} m = ${10 * k} dm.` }; } },
  ce2_durees: { nom: "Heures et durées", ico: "⏱️", niveau: "CE2", cat: "monde", n: 8,
    gen() {
      const t = pick(P(["lire", "lire", "duree"], ["lire", "duree", "fin"], ["duree", "fin", "conv"]));
      if (t === "lire") { const h = rnd(1, 12), m = 5 * rnd(1, 11), cle = `${h}:${m}`, aut = [...new Set([`${h}:${(m + 10) % 60}`, `${h % 12 + 1}:${m}`, `${h}:${(m + 30) % 60}`, `${(h + 10) % 12 + 1}:${m}`])].filter(v => v !== cle).slice(0, 3);
        return { gros: horloge(h, m), consigne: "Quelle heure est-il ?", dire: "Quelle heure est-il ?", parle: v => { const [a, b] = v.split(":").map(Number); return heureDit(a, b); }, choix: melange([cle, ...aut]).map(v => { const [a, b] = v.split(":").map(Number); return { label: heureEcrit(a, b), valeur: v }; }), bonne: cle,
          explique: { ecrit: `La grande aiguille est sur le ${m / 5} : ${m / 5} × 5 = ${m} minutes. La petite est après le ${h}. Il est ${heureEcrit(h, m)}.`, dit: `La grande aiguille est sur le ${m / 5}, ça fait ${m} minutes. Il est ${heureDit(h, m)}.` } }; }
      if (t === "conv") { const h = rnd(1, 3), m = pick([0, 15, 30, 45]), b = 60 * h + m;
        return { gros: `${h} h ${m ? m + " min" : ""} = ❓ min`, consigne: "Combien de minutes ?", dire: `${h} heure${h > 1 ? "s" : ""}${m ? ` et ${m} minutes` : ""}, ça fait combien de minutes ?`, saisie: true, choix: [], bonne: b, explique: `1 heure = 60 minutes. ${h} h = ${h} × 60 = ${60 * h} min${m ? `, plus ${m} min = ${b} min` : ""}.` }; }
      const h = rnd(8, 17), m = 5 * rnd(0, 6), d = pick(P([30, 60], [15, 30, 45, 60], [20, 35, 45, 50, 75])), fin = h * 60 + m + d, hf = Math.floor(fin / 60), mf = fin % 60, deb = `${h} h${m ? " " + String(m).padStart(2, "0") : ""}`, finE = `${hf} h${mf ? " " + String(mf).padStart(2, "0") : ""}`;
      if (t === "fin") { const cle = `${hf}:${mf}`, aut = [...new Set([`${hf}:${(mf + 10) % 60}`, `${hf + 1}:${mf}`, `${h}:${(m + d) % 60}`, `${hf}:${(mf + 50) % 60}`])].filter(v => v !== cle).slice(0, 3);
        const e = `Le film commence à ${deb} et dure ${d} minutes. À quelle heure finit-il ?`;
        return { gros: "🎬", consigne: e, dire: `Le film commence à ${dit24(h, m)} et dure ${d} minutes. À quelle heure finit-il ?`, parle: v => { const [a, b] = v.split(":").map(Number); return dit24(a, b); }, choix: melange([cle, ...aut]).map(v => { const [a, b] = v.split(":").map(Number); return { label: `${a} h${b ? " " + String(b).padStart(2, "0") : ""}`, valeur: v }; }), bonne: cle,
          explique: `On avance de ${d} minutes à partir de ${deb}. ${expDuree(h, m, hf, mf)} Le film finit à ${finE}.` }; }
      const e = `L'entraînement commence à ${deb} et finit à ${finE}. Combien de temps dure-t-il ?`;
      return { gros: "⚽", consigne: e + " (en minutes)", dire: `L'entraînement commence à ${dit24(h, m)} et finit à ${dit24(hf, mf)}. Combien de minutes dure-t-il ?`, saisie: true, choix: [], bonne: d, explique: expDuree(h, m, hf, mf) };
    } },

  // ======================= CE2 : français =======================
  ce2_conjugaison: { nom: "Conjugaison", ico: "📝", niveau: "CE2", cat: "francais", n: 8,
    gen() {
      const temps = pick(P(["présent"], ["présent", "futur", "imparfait"], ["présent", "futur", "imparfait", "passé composé"]));
      const v = pick(P(["être", "avoir", "faire", "aller", "dire", "venir", "chanter"], ["être", "avoir", "faire", "aller", "dire", "venir", "pouvoir", "voir", "vouloir", "prendre", "jouer"], ["faire", "aller", "dire", "venir", "pouvoir", "voir", "vouloir", "prendre", "être", "avoir"]));
      const i = rnd(0, 8), pr = PRONOMS[i], bonne = conj3(v, temps, i);
      const pieges = [...new Set([...[0, 1, 2, 5, 6, 7].map(q => conj3(v, temps, q)), conj3(v, temps === "présent" ? "futur" : "présent", i)])].filter(f => f !== bonne);
      const tout = [0, 1, 2, 5, 6, 7].map(q => avecPronom(PRONOMS[q], conj3(v, temps, q))).join(", ");
      const regle = temps === "imparfait" ? "À l'imparfait, les terminaisons sont toujours -ais, -ais, -ait, -ions, -iez, -aient." : temps === "futur" ? "Au futur, les terminaisons sont toujours -ai, -as, -a, -ons, -ez, -ont." : temps === "passé composé" ? `Au passé composé : ${v === "aller" || v === "venir" ? "être" : "avoir"} au présent + le participe passé.` : `${v} au présent, à connaître par cœur.`;
      return { gros: `${pr === "je" && /^[aeiouéèêh]/i.test(bonne) ? "j'" : pr + " "}❓ <span class="petit-mot">(${v})</span>`, consigne: `Conjugue ${auTemps(temps)}`, dire: `Conjugue le verbe ${v} ${auTemps(temps)}, avec : ${pr}.`, parle: f => avecPronom(pr, f),
        choix: melange([bonne, ...melange(pieges).slice(0, 3)]).map(f => ({ label: f, valeur: f, mot: true })), bonne, explique: { ecrit: `${regle} ${v} ${auTemps(temps)} : ${tout}.`, dit: `${regle.replace(/-/g, "")} ${auTemps(temps).replace(/^./, c => c.toUpperCase())} : ${tout}.` } };
    },
    defi() { const i = rnd(0, 8), pr = PRONOMS[i], bonne = conj3("finir", "présent", i), pieges = [...new Set(VERBES3.finir[0])].filter(f => f !== bonne);
      return { gros: `${pr} ❓ <span class="petit-mot">(finir)</span>`, consigne: "Conjugue au présent (2e groupe)", dire: `Conjugue le verbe finir au présent, avec : ${pr}.`, parle: f => `${pr} ${f}`, choix: melange([bonne, ...melange(pieges).slice(0, 3)]).map(f => ({ label: f, valeur: f, mot: true })), bonne,
        explique: `Finir est du 2e groupe (comme choisir, grandir) : je finis, tu finis, il finit, nous finissons, vous finissez, ils finissent.` }; } },
  ce2_homophones: { nom: "a/à, et/est, son/sont, on/ont", ico: "🔀", niveau: "CE2", cat: "francais", n: 8,
    gen() {
      const k = pick(Object.keys(HOMOPHONES)), H = HOMOPHONES[k], [ph, b] = pick(H.phrases), avec = ph.replace("___", b);
      const essai = ph.replace("___", H.remplace), ok = b === H.verbe;
      return { gros: ph.replace("___", "❓"), petit: true, consigne: `${k.replace("/", " ou ")} ?`, dire: `Écoute : ${avec} Comment s'écrit le mot qui manque ?`, choix: [H.verbe, H.autre].map(x => ({ label: x, valeur: x, mot: true })), bonne: b,
        explique: ok ? `On peut dire « ${essai} » : c'est le verbe ${["a", "ont"].includes(b) ? "avoir" : "être"}, donc on écrit « ${b} ».`
          : `On ne peut pas dire « ${essai} » : ce n'est pas le verbe, donc on écrit « ${b} »${H.autreDit ? ` (on peut dire « ${ph.replace("___", H.autreDit)} »)` : ""}.` };
    } },
  ce2_phrase: { nom: "Sujet et verbe", ico: "🎯", niveau: "CE2", cat: "francais", n: 8,
    gen() {
      const [s, v, c] = pick(PHRASES_CE2), phrase = `${s} ${v} ${c}.`, verbe = Math.random() < 0.5;
      const mots = `${s} ${c}`.split(" ").filter(x => x.length > 2 && x !== v);
      const choix = verbe ? [v, ...melange(mots).slice(0, 3)] : [s, c, v, ...(s.includes(" ") ? [s.split(" ").pop()] : [])];
      return { gros: phrase, petit: true, consigne: verbe ? "Quel est le verbe ?" : "Quel est le sujet ?", dire: `${phrase} ${verbe ? "Quel est le verbe ?" : "Quel est le sujet du verbe ?"}`, parle: x => x,
        choix: melange([...new Set(choix)]).map(x => ({ label: x, valeur: x, mot: true })), bonne: verbe ? v : s,
        explique: verbe ? `Le verbe dit ce que fait le sujet, et il change si on parle d'hier ou de demain : « ${v} ». On peut l'encadrer par « ne … pas » : ${s} ne ${v} pas.`.replace(/ne ([aeiouéèh])/i, "n'$1")
          : `Pour trouver le sujet, on pose la question « Qui est-ce qui ? » devant le verbe « ${v} » : la réponse, c'est « ${s} ». Le sujet commande le verbe.` };
    } },
});
