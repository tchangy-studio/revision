// Révisions — CM1 et CM2 (programmes 2025 du cycle 3). Utilise jeux.js, jeux_cp.js et jeux_ce2.js ; s'ajoute à JEUX.
// Les mêmes jeux servent aux deux classes : enCM2() règle la difficulté (millièmes, passé simple, COI…).

const enCM2 = () => typeof enfant !== "undefined" && enfant && ["CM2", "TOUS"].includes(enfant.niveau_scolaire);
const NIV_CM = ["CM1", "CM2"];
// décimaux : on calcule en entiers (centièmes, millièmes) pour éviter les erreurs d'arrondi
const dec = (n, k) => { if (!k) return fmt(n); const s = String(Math.abs(n)).padStart(k + 1, "0"); return (n < 0 ? "-" : "") + fmt(Number(s.slice(0, -k))) + "," + s.slice(-k); };
const decDit = (n, k) => dec(n, k).replace(/ /g, "");
const RANG_DEC = ["dixièmes", "centièmes", "millièmes"];

// ---------- conjugaison : temps du cycle 3 ----------
const PASSE_SIMPLE = { être: ["fut", "furent"], avoir: ["eut", "eurent"], faire: ["fit", "firent"], aller: ["alla", "allèrent"], dire: ["dit", "dirent"], venir: ["vint", "vinrent"],
  pouvoir: ["put", "purent"], voir: ["vit", "virent"], vouloir: ["voulut", "voulurent"], prendre: ["prit", "prirent"], finir: ["finit", "finirent"] };
const PP = { être: "été", avoir: "eu" };
function conjCM(v, t, i) {
  const p = PERS[i];
  if (t === "passé simple") { const ps = PASSE_SIMPLE[v] || [v.slice(0, -2) + "a", v.slice(0, -2) + "èrent"]; return p === 5 ? ps[1] : ps[0]; }
  if (t === "plus-que-parfait") {
    const aux = VERBES3[v] && VERBES3[v][3] === "être" ? "être" : "avoir", pp = VERBES3[v] ? VERBES3[v][2] : PP[v] || v.slice(0, -2) + "é";
    const accord = aux === "être" ? (["elle", "elles"].includes(PRONOMS[i]) ? "e" : "") + (p >= 3 ? "s" : "") : "";
    return `${IRR[aux].imparfait[p]} ${pp}${accord}`;
  }
  return conj3(v, t, i);
}
// ---------- grammaire : phrases découpées en groupes [groupe, fonction] ----------
const PHRASES_CM = [
  [["Le chat", "sujet"], ["attrape", "verbe"], ["la souris", "COD"], ["dans la cuisine", "CC de lieu"]],
  [["Ce matin", "CC de temps"], ["mon frère", "sujet"], ["a mangé", "verbe"], ["une pomme", "COD"]],
  [["Les enfants", "sujet"], ["jouent", "verbe"], ["au ballon", "COI"], ["dans la cour", "CC de lieu"]],
  [["Ma sœur", "sujet"], ["est", "verbe"], ["très gentille", "attribut du sujet"]],
  [["Demain", "CC de temps"], ["nous", "sujet"], ["parlerons", "verbe"], ["à la directrice", "COI"]],
  [["Le pirate", "sujet"], ["cache", "verbe"], ["son trésor", "COD"], ["sous le sable", "CC de lieu"]],
  [["Ces fleurs", "sujet"], ["semblent", "verbe"], ["fanées", "attribut du sujet"]],
  [["Pendant les vacances", "CC de temps"], ["Léa", "sujet"], ["écrit", "verbe"], ["à sa grand-mère", "COI"]],
  [["Le boulanger", "sujet"], ["prépare", "verbe"], ["le pain", "COD"], ["avec soin", "CC de manière"]],
  [["Les oiseaux", "sujet"], ["chantent", "verbe"], ["joyeusement", "CC de manière"]],
];
const FONCTION_DE = { sujet: "il fait l'action ; on le trouve avec « Qui est-ce qui … ? »", verbe: "il change avec le temps (hier, demain)", COD: "il répond à « quoi ? » ou « qui ? » juste après le verbe, sans petit mot",
  COI: "il répond à « à qui ? », « à quoi ? » ou « de quoi ? » : il commence par à ou de", "CC de lieu": "il répond à « où ? » et on peut le déplacer ou l'enlever", "CC de temps": "il répond à « quand ? » et on peut le déplacer ou l'enlever",
  "CC de manière": "il répond à « comment ? » et on peut l'enlever", "attribut du sujet": "il est après être, sembler ou paraître et dit comment est le sujet" };
// ---------- homophones du cycle 3 ----------
const HOMO_CM = [
  ["ces/ses", [["J'aime ___ chaussures neuves, elles sont jolies.", "ces", "on montre : on peut dire « ces chaussures-là »"], ["Tom range ___ affaires dans son sac.", "ses", "ce sont les siennes : on peut dire « ses affaires à lui »"]]],
  ["c'est/s'est", [["___ mon anniversaire demain.", "C'est", "on peut dire « cela est »"], ["Il ___ caché derrière l'arbre.", "s'est", "le verbe se cacher : on peut dire « il s'était caché »"]]],
  ["ou/où", [["Tu veux une pomme ___ une poire ?", "ou", "on peut dire « ou bien »"], ["___ as-tu mis tes clés ?", "Où", "c'est le lieu : la question « où ? »"]]],
  ["la/là/l'a", [["Pose ton sac ___, près de la porte.", "là", "c'est un lieu : on peut dire « ici »"], ["Elle prend ___ balle rouge.", "la", "c'est un déterminant devant le nom balle"], ["Son chien ? Il ___ promené ce matin.", "l'a", "on peut dire « l'avait »"]]],
  ["leur/leurs", [["Les enfants rangent ___ jouets.", "leurs", "plusieurs jouets : leurs prend un s"], ["Je ___ donne un gâteau.", "leur", "devant un verbe, leur ne prend jamais de s"]]],
  ["ce/se", [["___ livre est passionnant.", "Ce", "on montre le livre : on peut dire « ce livre-là »"], ["Il ___ lave les mains.", "se", "c'est le verbe se laver : on peut dire « je me lave »"]]],
];
// ---------- proportionnalité ----------
const RECETTES = [["des crêpes", "g de farine", 250], ["un gâteau au chocolat", "g de chocolat", 200], ["une salade de fruits", "pommes", 3], ["une pâte à pizza", "g de farine", 300]];

Object.assign(JEUX, {
  // ======================= CM : nombres et calcul =======================
  cm_calcul: { nom: "Calcul mental", ico: "🧮", niveau: NIV_CM, cat: "nombres", n: 10, chrono: true,
    gen() {
      const t = pick(enCM2() ? ["x4", "x5", "x8", "x1000", "div10", "moitie", "x50", "x25", "inverse", "c1000"] : ["x4", "x5", "x8", "x10", "x100", "div10", "moitie", "inverse"]);
      if (["x4", "x5", "x8"].includes(t)) { const k = Number(t[1]), a = rnd(11, 60);
        const ex = k === 4 ? `Fois 4, c'est le double du double : ${a} × 2 = ${2 * a}, puis ${2 * a} × 2 = ${4 * a}.` : k === 5 ? `Fois 5, c'est la moitié de fois 10 : ${a} × 10 = ${10 * a}, la moitié c'est ${5 * a}.` : `Fois 8, c'est trois fois le double : ${a} → ${2 * a} → ${4 * a} → ${8 * a}.`;
        return { gros: `${a} × ${k}`, consigne: "Combien ça fait ?", dire: `${a} fois ${k}`, saisie: true, choix: [], bonne: a * k, explique: ex }; }
      if (["x10", "x100", "x1000"].includes(t)) { const m = Number(t.slice(1)), a = rnd(2, 999);
        return { gros: `${a} × ${fmt(m)}`, consigne: "Combien ça fait ?", dire: `${a} fois ${m}`, saisie: true, choix: [], bonne: a * m, explique: `Fois ${fmt(m)}, chaque chiffre avance de ${String(m).length - 1} rang${m > 10 ? "s" : ""} : on écrit ${String(m).length - 1} zéro${m > 10 ? "s" : ""} à droite. ${a} × ${fmt(m)} = ${fmt(a * m)}.` }; }
      if (t === "div10") { const m = pick(enCM2() ? [10, 100] : [10]), a = rnd(2, 99) * m;
        return { gros: `${fmt(a)} ÷ ${m}`, consigne: "Combien ça fait ?", dire: `${a} divisé par ${m}`, saisie: true, choix: [], bonne: a / m, explique: `Diviser par ${m}, c'est enlever ${m === 10 ? "un zéro" : "deux zéros"} : chaque chiffre recule de ${m === 10 ? "1 rang" : "2 rangs"}. ${fmt(a)} ÷ ${m} = ${fmt(a / m)}.` }; }
      if (t === "moitie") { const a = 2 * rnd(11, 99);
        return { gros: `moitié de ${a}`, consigne: "Quelle est la moitié ?", dire: `La moitié de ${a}`, saisie: true, choix: [], bonne: a / 2, explique: a % 20 && a > 20 ? `On coupe en deux : moitié de ${a - a % 20} = ${(a - a % 20) / 2}, moitié de ${a % 20} = ${(a % 20) / 2}. ${(a - a % 20) / 2} + ${(a % 20) / 2} = ${a / 2}.` : `La moitié de ${a}, c'est ${a / 2}, car ${a / 2} + ${a / 2} = ${a}.` }; }
      if (t === "x50" || t === "x25") { const k = Number(t.slice(1)), a = rnd(2, 40) * (k === 25 ? 4 : 2);
        return { gros: `${a} × ${k}`, consigne: "Combien ça fait ?", dire: `${a} fois ${k}`, saisie: true, choix: [], bonne: a * k, explique: k === 50 ? `Fois 50, c'est fois 100 puis la moitié : ${a} × 100 = ${fmt(100 * a)}, la moitié c'est ${fmt(50 * a)}.` : `Fois 25, c'est fois 100 puis le quart : ${a} × 100 = ${fmt(100 * a)}, ÷ 4 = ${fmt(25 * a)}.` }; }
      if (t === "inverse") { const d = rnd(3, 9), q = rnd(3, 12);
        return { gros: `${d * q} ÷ ${d}`, consigne: "Combien ça fait ?", dire: `${d * q} divisé par ${d}`, saisie: true, choix: [], bonne: q, explique: `On cherche dans la table de ${d} : ${d} × ${q} = ${d * q}. Donc ${d * q} ÷ ${d} = ${q}.` }; }
      const a = 50 * rnd(1, 19);
      return { gros: `${a} + ❓ = 1 000`, consigne: "Combien pour faire 1 000 ?", dire: `${a}, et combien pour faire 1000 ?`, saisie: true, choix: [], bonne: 1000 - a, explique: a % 100 ? `On complète d'abord à la centaine, puis à 1 000 : ${a} + ${100 - a % 100} = ${a + 100 - a % 100}, puis + ${1000 - a - 100 + a % 100} = 1 000. En tout : ${100 - a % 100} + ${1000 - a - 100 + a % 100} = ${1000 - a}.` : `Pense aux centaines : ${a / 100} + ${10 - a / 100} = 10, donc ${a} + ${1000 - a} = 1 000.` };
    },
    defi() { const a = rnd(12, 99); return { gros: `${a} × 11`, consigne: "Combien ça fait ?", dire: `${a} fois 11`, saisie: true, choix: [], bonne: 11 * a, explique: `Fois 11, c'est fois 10 plus une fois : ${a} × 10 = ${10 * a}, + ${a} = ${11 * a}.` }; } },
  cm_operations: { nom: "Opérations posées", ico: "📐", niveau: NIV_CM, cat: "nombres", n: 6,
    gen() {
      if (Math.random() < 0.5) { const a = rnd(102, enCM2() ? 999 : 499), b = rnd(12, enCM2() ? 99 : 39), u = b % 10, d = b - u;
        return { gros: pose(a, b, "×"), consigne: "Pose et calcule la multiplication", dire: `${a} fois ${b}`, saisie: true, choix: [], bonne: a * b,
          explique: `On multiplie d'abord par les unités, puis par les dizaines (on décale d'un rang) : ${a} × ${u} = ${fmt(a * u)}, ${a} × ${d} = ${fmt(a * d)}. On ajoute : ${fmt(a * u)} + ${fmt(a * d)} = ${fmt(a * b)}.` }; }
      const d = enCM2() ? rnd(11, 25) : rnd(3, 9), q = rnd(enCM2() ? 12 : 21, enCM2() ? 60 : 199), r = rnd(0, d - 1), n = d * q + r;
      return { gros: `${fmt(n)} ÷ ${d}`, consigne: "Divise : combien de fois ? (le quotient)", dire: `${n} divisé par ${d}. Quel est le quotient ?`, saisie: true, choix: [], bonne: q,
        explique: `On cherche combien de fois ${d} dans ${fmt(n)} : ${d} × ${q} = ${fmt(d * q)}${r ? `, et il reste ${r} (plus petit que ${d})` : ", et il ne reste rien"}. Le quotient est ${q}. On vérifie : ${d} × ${q}${r ? ` + ${r}` : ""} = ${fmt(n)}.` };
    } },
  cm_decimaux: { nom: "Les nombres décimaux", ico: "🔟", niveau: NIV_CM, cat: "nombres", n: 8,
    gen() {
      const k = enCM2() ? pick([2, 3]) : pick([1, 2]), base = 10 ** k, n = rnd(base + 1, 99 * base);
      return pick([
        () => { const r = rnd(0, k - 1), chiffre = Math.floor(n / 10 ** (k - 1 - r)) % 10;
          return { gros: dec(n, k), consigne: `Quel est le chiffre des ${RANG_DEC[r]} ?`, dire: `Dans ${decDit(n, k)}, quel est le chiffre des ${RANG_DEC[r]} ?`, choix: choixNombres(chiffre, [-1, 1, 2, -2, 3], 0, 9), bonne: chiffre,
            explique: `Après la virgule : le 1er chiffre est celui des dixièmes, le 2e des centièmes${k > 2 ? ", le 3e des millièmes" : ""}. Dans ${dec(n, k)}, le chiffre des ${RANG_DEC[r]} est ${chiffre}.` }; },
        () => { const ent = rnd(1, 9), l = [...new Set([ent * 100 + rnd(10, 90), ent * 100 + rnd(1, 9) * 10, ent * 100 + rnd(1, 9), ent * 100 + rnd(10, 99)])], grand = Math.random() < 0.5, b = grand ? Math.max(...l) : Math.min(...l);
          const lab = v => v % 10 ? dec(v, 2) : dec(v / 10, 1);
          return { gros: grand ? "⬆️" : "⬇️", consigne: grand ? "Quel est le plus grand nombre ?" : "Quel est le plus petit nombre ?", dire: grand ? "Quel est le plus grand nombre ?" : "Quel est le plus petit nombre ?", parle: v => lab(v).replace(/ /g, ""), choix: melange(l).map(v => ({ label: lab(v), valeur: v })), bonne: b,
            explique: `Les parties entières sont égales : on compare les dixièmes, puis les centièmes. Astuce : on écrit tout avec 2 chiffres après la virgule (${l.map(v => dec(v, 2)).join(" ; ")}). Le plus ${grand ? "grand" : "petit"} est ${lab(b)}.` }; },
        () => { const a = rnd(1, 99), d = pick([10, 100, ...(enCM2() ? [1000] : [])]), kk = String(d).length - 1, b = `${a}/${d}`;
          const opts = [...new Set([dec(a, kk), dec(a, Math.max(0, kk - 1)), dec(a, kk + 1), dec(a * 10, kk)])].slice(0, 4);
          return { gros: frac(a, fmt(d)), consigne: "Quelle est l'écriture décimale ?", dire: `${a} sur ${d}, c'est égal à quel nombre décimal ?`, parle: v => v.replace(/ /g, ""), choix: melange(opts).map(x => ({ label: x, valeur: x })), bonne: dec(a, kk),
            explique: `${a}/${fmt(d)}, c'est ${a} ${["", "dixièmes", "centièmes", "millièmes"][kk]} : le dernier chiffre de ${a} va au rang des ${["", "dixièmes", "centièmes", "millièmes"][kk]}. ${a}/${fmt(d)} = ${dec(a, kk)}.` }; },
        () => { const centieme = k >= 2 && Math.random() < 0.5, aj = centieme ? base / 100 : base / 10, x = rnd(1, 9) * base + rnd(0, base - 1), r = x + aj, nomAj = centieme ? "0,01" : "0,1";
          const opts = [...new Set([r, x + 10 * aj, x + base, Number.isInteger(aj / 10) ? x + aj / 10 : x - aj])], lab = v => dec(v, k);
          return { gros: `${lab(x)} + ${nomAj}`, consigne: "Combien ça fait ?", dire: `${decDit(x, k)} plus ${nomAj}`, parle: v => lab(v).replace(/ /g, ""), choix: melange(opts).map(v => ({ label: lab(v), valeur: v })), bonne: r,
            explique: `${nomAj}, c'est 1 ${centieme ? "centième" : "dixième"} : on ajoute 1 au chiffre des ${centieme ? "centièmes" : "dixièmes"}${Math.floor(x / aj) % 10 === 9 ? " (il passe à 0 et on fait une retenue)" : ""}. ${lab(x)} + ${nomAj} = ${lab(r)}.` }; },
      ])();
    },
    defi() { const m = rnd(1, 9), c = rnd(1, 99), b = m * 100 + c;
      return { gros: `${dec(b, 2)} m = ❓ cm`, consigne: "Convertis", dire: `${decDit(b, 2)} mètres, ça fait combien de centimètres ?`, choix: choixNombres(b, [-90, 90, 9 * b, -c], 1, 100000), bonne: b, explique: `1 m = 100 cm : on multiplie par 100, la virgule avance de 2 rangs. ${dec(b, 2)} m = ${b} cm.` }; } },
  cm_fractions: { nom: "Les fractions", ico: "🍕", niveau: NIV_CM, cat: "nombres", n: 8,
    gen() {
      const t = pick(enCM2() ? ["quantite", "unite", "egale", "somme", "decompose"] : ["quantite", "unite", "egale", "somme"]);
      if (t === "quantite") { const d = pick([2, 3, 4, 5, 10]), a = rnd(1, d - 1), n = d * rnd(2, 12), b = n / d * a;
        return { gros: `${frac(a, d)} de ${n}`, consigne: "Combien ça fait ?", dire: `Combien font ${nomFraction(a, d)} de ${n} ?`, choix: choixNombres(b, [-1, 1, n / d, -n / d, 2], 0, 500), bonne: b,
          explique: `On partage ${n} en ${d} parts égales : ${n} ÷ ${d} = ${n / d}. On en prend ${a} : ${n / d} × ${a} = ${b}.` }; }
      if (t === "unite") { const d = pick([2, 3, 4, 5, 6, 8]), a = pick([rnd(1, d - 1), d, rnd(d + 1, 2 * d)]), b = a < d ? "plus petite que 1" : a === d ? "égale à 1" : "plus grande que 1";
        return { gros: frac(a, d), consigne: "Cette fraction est…", dire: `${a} sur ${d} : est-ce plus petit que 1, égal à 1, ou plus grand que 1 ?`, choix: ["plus petite que 1", "égale à 1", "plus grande que 1"].map(x => ({ label: x, valeur: x, mot: true })), bonne: b,
          explique: `${d}/${d} = 1 (toute la pizza). Ici on a ${a} parts sur ${d} : ${a < d ? "il en manque, c'est moins que 1" : a === d ? "c'est exactement une pizza entière" : "c'est plus qu'une pizza entière"}.` }; }
      if (t === "egale") { const d = pick([2, 3, 4, 5]), a = rnd(1, d - 1), k = pick([2, 3, 4]), b = a * k;
        return { gros: `${frac(a, d)} = ${frac("❓", d * k)}`, consigne: "Complète l'égalité", dire: `${a} sur ${d}, c'est égal à combien sur ${d * k} ?`, choix: choixNombres(b, [-1, 1, k, -k, a], 1, 40), bonne: b,
          explique: `En bas, ${d} est devenu ${d * k} : on a multiplié par ${k}. On fait pareil en haut : ${a} × ${k} = ${b}. Donc ${a}/${d} = ${b}/${d * k}.` }; }
      if (t === "somme") { const d = pick([4, 5, 6, 8, 10]), a = rnd(1, d - 2), c = rnd(1, d - a - 1), b = `${a + c}/${d}`;
        const opts = [...new Set([b, `${a + c}/${2 * d}`, `${a * c}/${d}`, `${a + c + 1}/${d}`])];
        return { gros: `${frac(a, d)} + ${frac(c, d)}`, consigne: "Combien ça fait ?", dire: `${a} sur ${d}, plus ${c} sur ${d}`, parle: v => v.replace("/", " sur "), choix: melange(opts).map(v => { const [x, y] = v.split("/"); return { label: frac(x, y), valeur: v }; }), bonne: b,
          explique: `Les parts ont la même taille (des ${d}e) : on ajoute seulement les parts, le nombre du bas ne change pas. ${a} + ${c} = ${a + c}, donc ${a + c}/${d}.` }; }
      const d = pick([3, 4, 5]), e = rnd(1, 2), r = rnd(1, d - 1), a = e * d + r, b = `${e} + ${r}/${d}`;
      const opts = [...new Set([b, `${e + 1} + ${r}/${d}`, `${e} + ${r + 1 < d ? r + 1 : r - 1}/${d}`, `${a} + 1/${d}`])];
      return { gros: frac(a, d), consigne: "Décompose en entier + fraction", dire: `${a} sur ${d} : combien d'unités entières, et quelle fraction en plus ?`, parle: v => v.replace("/", " sur "), choix: melange(opts).map(v => ({ label: v, valeur: v, mot: true })), bonne: b,
        explique: `${d}/${d} = 1. Dans ${a}, il y a ${e} fois ${d} (= ${e * d}) et il reste ${r} : ${a}/${d} = ${e} + ${r}/${d}.` };
    } },
  cm_nombres: { nom: "Les grands nombres", ico: "🔢", niveau: NIV_CM, cat: "nombres", n: 8,
    gen() {
      const max = enCM2() ? 999999999 : 999999, n = rnd(enCM2() ? 1000000 : 10000, max);
      const RG = ["unités", "dizaines", "centaines", "unités de mille", "dizaines de mille", "centaines de mille", "unités de millions", "dizaines de millions", "centaines de millions"];
      return pick([
        () => { const r = rnd(2, String(n).length - 1), ch = Math.floor(n / 10 ** r) % 10;
          return { gros: fmt(n), consigne: `Quel est le chiffre des ${RG[r]} ?`, dire: `Dans ${n}, quel est le chiffre des ${RG[r]} ?`, choix: choixNombres(ch, [-1, 1, 2, -2, 3], 0, 9), bonne: ch,
            explique: `On découpe par classes de 3 chiffres en partant de la droite : ${fmt(n)}. Classe des unités, puis des mille${n >= 1e6 ? ", puis des millions" : ""}. Le chiffre des ${RG[r]} est ${ch}.` }; },
        () => { const pieges = [...new Set([n + 10 ** rnd(3, 5), n - 10 ** rnd(2, 4), Number(String(n).replace(/0/, "")) || n + 1, n + 1000])].filter(x => x !== n && x > 0);
          return { gros: "🔊", consigne: "Écoute et trouve le nombre", dire: String(n), choix: melange([n, ...melange(pieges).slice(0, 3)]).map(v => ({ label: fmt(v), valeur: v })), bonne: n,
            explique: `On écrit classe par classe : ${fmt(n).split(" ").map((c, i, a) => `${c} ${["", "mille", "millions"][a.length - 1 - i] || ""}`.trim()).join(", ")}. On écrit ${fmt(n)}.` }; },
        () => { const k = pick(enCM2() ? [1000, 10000, 1000000] : [100, 1000, 10000]), b = Math.round(n / k) * k, opts = [...new Set([b, Math.floor(n / k) * k === b ? b + k : Math.floor(n / k) * k, b - k, Math.round(n / (k * 10)) * k * 10])].filter(x => x >= 0);
          return { gros: fmt(n), consigne: `Arrondis au ${fmt(k)} le plus proche`, dire: `Arrondis ${n} au ${k} le plus proche.`, choix: melange(opts).map(v => ({ label: fmt(v), valeur: v })), bonne: b,
            explique: `${fmt(n)} est entre ${fmt(Math.floor(n / k) * k)} et ${fmt(Math.floor(n / k) * k + k)}. Le plus proche, c'est ${fmt(b)} (on regarde le chiffre juste à droite : 5 ou plus → on monte).` }; },
      ])();
    } },
  cm_multiples: { nom: "Multiples et diviseurs", ico: "➗", niveau: NIV_CM, cat: "nombres", n: 8,
    gen() {
      const k = pick(enCM2() ? [2, 3, 5, 9, 10] : [2, 5, 10, 3, 4]), oui = Math.random() < 0.5, n = oui ? k * rnd(4, enCM2() ? 120 : 30) : k * rnd(4, 30) + rnd(1, k - 1);
      const regle = { 2: "il est pair : il finit par 0, 2, 4, 6 ou 8", 5: "il finit par 0 ou 5", 10: "il finit par 0", 3: "la somme de ses chiffres est dans la table de 3", 9: "la somme de ses chiffres est dans la table de 9", 4: "on le trouve en faisant des bonds de 4" }[k];
      const somme = String(n).split("").reduce((s, c) => s + Number(c), 0);
      return { gros: `${n}`, consigne: `${n} est-il un multiple de ${k} ?`, dire: `${n} est-il dans la table de ${k} ? Est-ce un multiple de ${k} ?`, choix: ["oui", "non"].map(x => ({ label: x, valeur: x, mot: true })), bonne: oui ? "oui" : "non",
        explique: `Un nombre est un multiple de ${k} si ${regle}. ${[3, 9].includes(k) ? `Ici : ${String(n).split("").join(" + ")} = ${somme}. ` : ""}${oui ? `C'est le cas : ${n} = ${k} × ${n / k}.` : `Ce n'est pas le cas : ${k} × ${Math.floor(n / k)} = ${k * Math.floor(n / k)}, il reste ${n % k}.`}` };
    } },
  cm_proportions: { nom: "Proportionnalité", ico: "🧁", niveau: NIV_CM, cat: "problemes", n: 6,
    gen() {
      if (Math.random() < 0.5) { const [plat, ing, q] = pick(RECETTES), p = pick([2, 4]), k = pick(enCM2() ? [3, 6, 5] : [2, 3]), pers = p * k / (enCM2() && Math.random() < 0.4 ? 2 : 1), b = q * pers / p;
        if (!Number.isInteger(b) || (pers % p && q % 2)) return this.gen();
        const e = `Pour faire ${plat} pour ${p} personnes, il faut ${q} ${ing}. Combien en faut-il pour ${pers} personnes ?`;
        return { gros: "🧁", consigne: e, dire: e, choix: choixNombres(b, [q, -q, q / 2, 10], 1, 5000).filter(c => Number.isInteger(c.valeur)), bonne: b,
          explique: pers % p === 0 ? `${pers} personnes, c'est ${pers / p} fois plus que ${p} : ${q} × ${pers / p} = ${b}.` : `Pour ${p / 2} personnes (la moitié), il faut ${q} ÷ 2 = ${q / 2}. Et ${pers} = ${(pers - p / 2) / p} × ${p} + ${p / 2}, donc ${q} × ${(pers - p / 2) / p} + ${q / 2} = ${b}.` }; }
      const n = rnd(2, 5), pu = rnd(2, 9), m = rnd(2, 10), [A] = prenoms(), e = `${n} cahiers coûtent ${n * pu} euros. ${A} veut acheter ${m} cahiers. Combien va-t-il payer ?`;
      return { gros: "📒", consigne: e, dire: e, choix: choixNombres(m * pu, [pu, -pu, n * pu, 1], 1, 500), bonne: m * pu,
        explique: `On cherche le prix d'un cahier : ${n * pu} ÷ ${n} = ${pu} euros. Puis pour ${m} cahiers : ${pu} × ${m} = ${m * pu} euros.` };
    } },
  cm_problemes: { nom: "Problèmes", ico: "🧩", niveau: NIV_CM, cat: "problemes", n: 6,
    gen() {
      const [A, B] = prenoms(), p = pick([
        () => { const el = rnd(150, 400), pl = pick([40, 50, 60]), r = Math.ceil(el / pl); return { e: `${el} élèves partent en sortie. Un car a ${pl} places. Combien de cars faut-il au minimum ?`, op: "÷", r, x: `on fait des groupes de ${pl} : c'est une division, et il faut un car de plus pour ceux qui restent`, c: `${el} ÷ ${pl} = ${Math.floor(el / pl)} reste ${el % pl}${el % pl ? `, donc il faut ${r} cars` : ""}` }; },
        () => { const pr = rnd(12, 45), n = rnd(3, 8), donne = 50 * Math.ceil(pr * n / 50) + 50; return { e: `${A} achète ${n} livres à ${pr} euros. ${A} paie avec ${donne} euros. Combien lui rend-on ?`, op: "×", r: donne - n * pr, etapes: true, x: `d'abord on calcule le prix des ${n} livres : une multiplication, puis on enlève`, c: `${n} × ${pr} = ${n * pr}, puis ${donne} − ${n * pr} = ${donne - n * pr}` }; },
        () => { const t = 4 * rnd(30, 150); return { e: `Un jardin a la forme d'un carré de ${t / 4} mètres de côté. On veut l'entourer d'une clôture. Quelle longueur de clôture faut-il ?`, op: "×", r: t, x: "un carré a 4 côtés égaux : on multiplie le côté par 4", c: `${t / 4} × 4 = ${t} m` }; },
        () => { const tot = rnd(200, 900), f = pick([2, 4, 5]), part = tot - tot % f; return { e: `Une boulangerie fabrique ${part} croissants. Elle en vend 1/${f} le matin. Combien de croissants vend-elle le matin ?`, op: "÷", r: part / f, x: `prendre 1/${f}, c'est partager en ${f} parts égales : une division`, c: `${part} ÷ ${f} = ${part / f}` }; },
        () => { const a = rnd(1200, 4500), b = rnd(800, 2500), c = rnd(500, 1500); return { e: `Un club a ${a} euros. Il reçoit ${b} euros, puis achète des maillots pour ${c} euros. Combien d'argent a-t-il maintenant ?`, op: "+", r: a + b - c, etapes: true, x: "d'abord le club reçoit de l'argent : on ajoute, puis on enlève les achats", c: `${a} + ${b} = ${a + b}, puis ${a + b} − ${c} = ${a + b - c}` }; },
        () => { const v = rnd(60, 90), h = rnd(2, 5); return { e: `Une voiture roule à ${v} km par heure pendant ${h} heures. Quelle distance parcourt-elle ?`, op: "×", r: v * h, x: `chaque heure, elle fait ${v} km : ${h} fois la même distance, c'est une multiplication`, c: `${v} × ${h} = ${v * h} km` }; },
      ])();
      return { gros: "🧩", consigne: p.e, dire: p.e, op: p.op, opPremier: p.etapes, pourquoi: p.x, choix: choixNombres(p.r, [-10, -1, 1, 10, 100], 0, 10000), bonne: p.r, explique: `Le calcul : ${p.c}.` };
    } },
  cm_mesures: { nom: "Mesures et géométrie", ico: "📏", niveau: NIV_CM, cat: "monde", n: 8,
    gen() {
      const t = pick(enCM2() ? ["conv", "conv", "aire", "angle", "temps"] : ["conv", "conv", "aire", "perimetre", "temps"]);
      if (t === "conv") { const C = pick([["km", "m", 1000], ["m", "cm", 100], ["m", "mm", 1000], ["kg", "g", 1000], ["L", "mL", 1000], ["L", "cL", 100], ["t", "kg", 1000]]), k = rnd(2, 15), inv = Math.random() < 0.4;
        const [u1, u2, f] = C, b = inv ? k : k * f, g = inv ? `${fmt(k * f)} ${u2} = ❓ ${u1}` : `${k} ${u1} = ❓ ${u2}`;
        return { gros: g, consigne: "Convertis", dire: inv ? `${k * f} ${UNIT_NOM[u2] || u2}, ça fait combien de ${UNIT_NOM[u1] || u1} ?` : `${k} ${UNIT_NOM[u1] || u1}, ça fait combien de ${UNIT_NOM[u2] || u2} ?`, choix: choixNombres(b, inv ? [1, -1, 10, k * 9] : [f, -f, k * f * 9, 10], 1, 1e7).map(x => ({ label: fmt(x.valeur), valeur: x.valeur })), bonne: b,
          explique: `1 ${u1} = ${fmt(f)} ${u2}. ${inv ? `On divise par ${fmt(f)} : ${fmt(k * f)} ÷ ${fmt(f)} = ${k}` : `On multiplie par ${fmt(f)} : ${k} × ${fmt(f)} = ${fmt(k * f)}`}.` }; }
      if (t === "aire" || t === "perimetre") { const L = rnd(3, 12), l = rnd(2, L), aire = t === "aire", b = aire ? L * l : 2 * (L + l);
        return { gros: `<svg viewBox="0 0 160 110" width="200"><rect x="20" y="20" width="${8 * L}" height="${8 * l}" fill="#4cc9f0" stroke="#fff" stroke-width="2"/><text x="${20 + 4 * L}" y="14" fill="#fff" text-anchor="middle" font-size="12">${L} cm</text><text x="${26 + 8 * L}" y="${24 + 4 * l}" fill="#fff" font-size="12">${l} cm</text></svg>`,
          consigne: aire ? "Quelle est l'aire du rectangle ?" : "Quel est le périmètre du rectangle ?", dire: `Un rectangle mesure ${L} centimètres sur ${l}. Quel est son ${aire ? "aire" : "périmètre"} ?`,
          choix: choixNombres(b, aire ? [2 * (L + l) - b, L, -l, 1] : [L * l - b, -2, 2, L], 1, 300).map(x => ({ label: `${x.valeur} ${aire ? "cm²" : "cm"}`, valeur: x.valeur })), bonne: b,
          explique: aire ? `L'aire, c'est la surface : longueur × largeur = ${L} × ${l} = ${b} cm² (${b} petits carrés de 1 cm).` : `Le périmètre, c'est le tour : (${L} + ${l}) × 2 = ${b} cm.` }; }
      if (t === "angle") { const a = pick([30, 45, 60, 90, 120, 150]), b = a < 90 ? "aigu" : a === 90 ? "droit" : "obtus", r = a * Math.PI / 180, x = 20 + 110 * Math.cos(r), y = 100 - 110 * Math.sin(r);
        return { gros: `<svg viewBox="-60 0 220 110" width="220"><line x1="20" y1="100" x2="140" y2="100" stroke="#fff" stroke-width="4"/><line x1="20" y1="100" x2="${x}" y2="${y}" stroke="#ffd23f" stroke-width="4"/></svg>`, consigne: "Cet angle est…", dire: "Cet angle est-il aigu, droit, ou obtus ?",
          choix: ["aigu", "droit", "obtus"].map(v => ({ label: v, valeur: v, mot: true })), bonne: b, explique: `Un angle droit fait un coin de carré (90°). Plus fermé, il est aigu ; plus ouvert, il est obtus. Ici il fait ${a}° : il est ${b}.` }; }
      const h = rnd(1, 3), m = rnd(1, 59), s = enCM2() && Math.random() < 0.5;
      if (s) { const mi = rnd(2, 9), se = rnd(1, 59); return { gros: `${mi} min ${se} s = ❓ s`, consigne: "Combien de secondes ?", dire: `${mi} minutes et ${se} secondes, ça fait combien de secondes ?`, saisie: true, choix: [], bonne: 60 * mi + se, explique: `1 min = 60 s. ${mi} × 60 = ${60 * mi} s, + ${se} s = ${60 * mi + se} s.` }; }
      return { gros: `${h} h ${m} min = ❓ min`, consigne: "Combien de minutes ?", dire: `${h} heure${h > 1 ? "s" : ""} et ${m} minutes, ça fait combien de minutes ?`, saisie: true, choix: [], bonne: 60 * h + m, explique: `1 h = 60 min. ${h} × 60 = ${60 * h} min, + ${m} min = ${60 * h + m} min.` };
    } },

  // ======================= CM : français =======================
  cm_conjugaison: { nom: "Conjugaison", ico: "📝", niveau: NIV_CM, cat: "francais", n: 8,
    gen() {
      const temps = pick(enCM2() ? ["présent", "imparfait", "futur", "passé composé", "passé simple", "passé simple", "plus-que-parfait"] : ["présent", "imparfait", "futur", "passé composé"]);
      const v = pick(["être", "avoir", "faire", "aller", "dire", "venir", "pouvoir", "voir", "vouloir", "prendre", "finir", "chanter", "jouer", "regarder"]);
      const idx = temps === "passé simple" ? [2, 3, 4, 7, 8] : [0, 1, 2, 3, 4, 5, 6, 7, 8], i = pick(idx), pr = PRONOMS[i], bonne = conjCM(v, temps, i);
      const autresT = ["présent", "imparfait", "futur", "passé composé", ...(enCM2() ? ["passé simple"] : [])].filter(x => x !== temps);
      const pieges = [...new Set([...autresT.map(t2 => t2 === "passé simple" && ![2, 3, 4, 7, 8].includes(i) ? null : conjCM(v, t2, i)), ...[0, 1, 2, 5, 6, 7].filter(q => temps !== "passé simple" || [2, 7].includes(q)).map(q => conjCM(v, temps, q))])].filter(f => f && f !== bonne);
      const tout = temps === "passé simple" ? "" : [0, 1, 2, 5, 6, 7].map(q => avecPronom(PRONOMS[q], conjCM(v, temps, q))).join(", ");
      const regle = { "présent": `${v} au présent : ${tout}`, imparfait: "À l'imparfait : -ais, -ais, -ait, -ions, -iez, -aient", futur: "Au futur : -ai, -as, -a, -ons, -ez, -ont", "passé composé": "Passé composé : être ou avoir au présent + participe passé",
        "passé simple": "Au passé simple (temps du récit), à la 3e personne : il chanta, ils chantèrent ; il finit, ils finirent ; il fut, ils furent", "plus-que-parfait": "Plus-que-parfait : être ou avoir à l'imparfait + participe passé" }[temps];
      return { gros: `${pr === "je" && /^[aeiouéèêh]/i.test(bonne) ? "j'" : pr + " "}❓ <span class="petit-mot">(${v})</span>`, consigne: `Conjugue ${auTemps(temps)}`, dire: `Conjugue le verbe ${v} ${auTemps(temps)}, avec : ${pr}.`, parle: f => avecPronom(pr, f),
        choix: melange([bonne, ...melange(pieges).slice(0, 3)]).map(f => ({ label: f, valeur: f, mot: true })), bonne, explique: { ecrit: `${regle}. Avec « ${pr} » : ${avecPronom(pr, bonne)}.`, dit: `${regle.replace(/(^|[ ,(])-/g, "$1")}. Avec ${pr}, on dit : ${avecPronom(pr, bonne)}.` } };
    } },
  cm_fonctions: { nom: "Fonctions dans la phrase", ico: "🎯", niveau: NIV_CM, cat: "francais", n: 8,
    gen() {
      const ok = enCM2() ? Object.keys(FONCTION_DE) : ["sujet", "verbe", "COD", "CC de lieu", "CC de temps", "CC de manière"];
      const ph = pick(PHRASES_CM.filter(p => p.every(g => ok.includes(g[1])))), cibles = ph.filter(g => g[1] !== "verbe"), [g, f] = pick(cibles);
      const autres = melange(ok.filter(x => x !== f && x !== "verbe")).slice(0, 3);
      const texte = ph.map(([w]) => w === g ? `<u>${w}</u>` : w).join(" ") + ".";
      return { gros: texte.charAt(0).toUpperCase() + texte.slice(1), petit: true, consigne: `Quelle est la fonction de « ${g} » ?`, dire: `${ph.map(x => x[0]).join(" ")}. Quelle est la fonction de : ${g} ?`, parle: x => x.replace("CC", "complément circonstanciel").replace("COD", "complément d'objet direct").replace("COI", "complément d'objet indirect"),
        choix: melange([f, ...autres]).map(x => ({ label: x, valeur: x, mot: true })), bonne: f,
        explique: `« ${g} » est ${f === "sujet" || f === "attribut du sujet" ? "le" : "un"} ${f} : ${FONCTION_DE[f]}.` };
    } },
  cm_homophones: { nom: "Homophones", ico: "🔀", niveau: NIV_CM, cat: "francais", n: 8,
    gen() {
      const [k, l] = pick(HOMO_CM), [ph, b, pourquoi] = pick(l), opts = k.split("/").map(x => ph.startsWith("___") ? x.charAt(0).toUpperCase() + x.slice(1) : x);
      return { gros: ph.replace("___", "❓"), petit: true, consigne: `${k.split("/").join(" ou ")} ?`, dire: `Écoute : ${ph.replace("___", b)} Comment s'écrit le mot qui manque ?`, choix: opts.map(x => ({ label: x, valeur: x, mot: true })), bonne: b,
        explique: `On écrit « ${b} » : ${pourquoi}.` };
    } },
  cm_participe: { nom: "Le participe passé", ico: "✒️", niveau: NIV_CM, cat: "francais", n: 8,
    gen() {
      const [v, pp] = pick([["partir", "parti"], ["arriver", "arrivé"], ["tomber", "tombé"], ["venir", "venu"], ["rester", "resté"], ["sortir", "sorti"], ["monter", "monté"]]);
      const sujets = [["Il", "m", "s"], ["Elle", "f", "s"], ["Ils", "m", "p"], ["Elles", "f", "p"], ["Les filles", "f", "p"], ["Mon frère", "m", "s"], ["Ma tante", "f", "s"], ["Les garçons", "m", "p"]];
      const [suj, g, nb] = pick(sujets), avecAvoir = enCM2() && Math.random() < 0.35;
      if (avecAvoir) { const [v2, pp2] = pick([["manger", "mangé"], ["chanter", "chanté"], ["finir", "fini"], ["prendre", "pris"]]), aux = nb === "p" ? "ont" : "a", opts = pp2.endsWith("s") ? [pp2, pp2 + "e", pp2 + "es"] : [pp2, pp2 + "e", pp2 + "s", pp2 + "es"];
        return { gros: `${suj} ${aux} ${pp2.slice(0, -1)}❓ un gâteau.`, petit: true, consigne: "Accorde le participe passé", dire: `${suj} ${aux} ${pp2} un gâteau. Comment s'écrit ${pp2} ?`, choix: melange(opts).map(x => ({ label: x, valeur: x, mot: true })), bonne: pp2,
          explique: `Avec l'auxiliaire avoir, le participe passé ne s'accorde pas avec le sujet : ${suj} ${aux} ${pp2} un gâteau.` }; }
      const aux = { s: "est", p: "sont" }[nb], b = pp + (g === "f" ? "e" : "") + (nb === "p" ? "s" : ""), opts = [pp, pp + "e", pp + "s", pp + "es"];
      return { gros: `${suj} ${aux} ${pp.slice(0, -1)}❓`, petit: true, consigne: "Accorde le participe passé", dire: `${suj} ${aux} ${pp}. Comment s'écrit ${pp} ?`, choix: melange(opts).map(x => ({ label: x, valeur: x, mot: true })), bonne: b,
        explique: `Avec l'auxiliaire être, le participe passé s'accorde avec le sujet comme un adjectif. « ${suj} » est ${g === "f" ? "féminin" : "masculin"} ${nb === "p" ? "pluriel" : "singulier"} : ${[g === "f" ? "on ajoute -e" : "", nb === "p" ? "on ajoute -s" : ""].filter(Boolean).join(" et ") || "on ne change rien"}. ${suj} ${aux} ${b}.` };
    } },
});
// l'anglais du CE sert aussi au CM
JEUX.anglais_ce1.niveau = ["CE1", "CE2", "CM1", "CM2"];
