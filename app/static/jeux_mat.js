// Révisions — petite et moyenne section (programmes 2025 de l'école maternelle). Tout à l'oral, en images.
// PS : 3 réponses, petites quantités ; MS : 4 réponses. S'ajoute à JEUX.

const enPS = () => typeof enfant !== "undefined" && enfant && enfant.niveau_scolaire === "PS";
const nbChoix = () => enPS() ? 3 : 4;
const points = n => `<span class="points">${"●".repeat(n)}</span>`;
const NB_DIT = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"];
const ANIMAUX_MAT = ["🐱", "🐶", "🐰", "🐻", "🐸", "🐷", "🦊", "🐮", "🐔", "🐭"];
const NOMS_ANIMAUX = { "🐱": "le chat", "🐶": "le chien", "🐰": "le lapin", "🐻": "l'ours", "🐸": "la grenouille", "🐷": "le cochon", "🦊": "le renard", "🐮": "la vache", "🐔": "la poule", "🐭": "la souris" };
const RANGS_DIT = ["premier", "deuxième", "troisième", "quatrième", "cinquième", "sixième"];
const NOM_MOTIF = { "🔴": "le rond rouge", "🔵": "le rond bleu", "⭐": "l'étoile", "🌙": "la lune", "🍎": "la pomme", "🍌": "la banane", "🟩": "le carré vert", "🟨": "le carré jaune", "🐱": "le chat", "🐶": "le chien", "🌸": "la fleur", "🍃": "la feuille", "🟣": "le rond violet", "🟠": "le rond orange", "⚪": "le rond blanc" };
const MOTIFS = [["🔴", "🔵"], ["⭐", "🌙"], ["🍎", "🍌"], ["🟩", "🟨"], ["🐱", "🐶"], ["🌸", "🍃"]];
const choixPetits = (b, min, max) => { const s = new Set([b]); while (s.size < nbChoix()) s.add(rnd(min, max)); return melange([...s]); };

Object.assign(JEUX, {
  mat_combien: { nom: "Combien ?", ico: "🖐️", niveau: ["PS", "MS"], cat: "nombres", n: 6,
    gen() {
      const max = enPS() ? P(3, 3, 4) : P(4, 5, 6), n = rnd(1, max), o = pick(OBJETS);
      return { gros: o.repeat(n), petit: true, consigne: `Combien y a-t-il ${de(NOMS_OBJETS[o])} ?`, dire: `Combien y a-t-il ${de(NOMS_OBJETS[o])} ? Touche la bonne carte.`, parle: v => NB_DIT[v],
        choix: choixPetits(n, 1, max + 1).map(v => ({ label: enPS() ? points(v) : String(v), valeur: v })), bonne: n,
        explique: `On compte en touchant chaque ${NOMS_OBJETS[o].replace(/s$/, "")} une seule fois : ${serie(1, n).map(x => NB_DIT[x]).join(", ")}. Il y en a ${NB_DIT[n]}.` };
    },
    defi() { const n = rnd(enPS() ? 4 : 7, enPS() ? 6 : 10), o = pick(OBJETS);
      return { gros: o.repeat(n), petit: true, consigne: `Combien y a-t-il ${de(NOMS_OBJETS[o])} ?`, dire: `Combien y a-t-il ${de(NOMS_OBJETS[o])} ?`, parle: v => NB_DIT[v], choix: choixPetits(n, Math.max(1, n - 3), n + 2).map(v => ({ label: String(v), valeur: v })), bonne: n,
        explique: `On compte doucement, un par un : ${serie(1, n).map(x => NB_DIT[x]).join(", ")}. Il y en a ${NB_DIT[n]}.` }; } },
  mat_plus: { nom: "Où y en a le plus ?", ico: "⚖️", niveau: ["PS", "MS"], cat: "nombres", n: 6,
    gen() {
      const max = enPS() ? 4 : 6, o = pick(OBJETS), a = rnd(1, max - 1), b = rnd(a + 1, max), moins = !enPS() && Math.random() < 0.4;
      const groupes = melange([a, b]), bonne = moins ? a : b;
      return { consigne: moins ? "Touche le groupe où il y en a le moins" : "Touche le groupe où il y en a le plus", dire: moins ? `Où y a-t-il le moins ${de(NOMS_OBJETS[o])} ?` : `Où y a-t-il le plus ${de(NOMS_OBJETS[o])} ?`,
        parle: v => `le groupe de ${NB_DIT[v]}`, choix: groupes.map(v => ({ label: `<span class="petit-groupe">${o.repeat(v)}</span>`, valeur: v, img: true })), bonne,
        explique: `D'un côté, il y en a ${NB_DIT[a]}, de l'autre ${NB_DIT[b]}. ${NB_DIT[b].replace(/^./, c => c.toUpperCase())}, c'est plus que ${NB_DIT[a]} : le groupe de ${NB_DIT[bonne]} en a le ${moins ? "moins" : "plus"}.` };
    },
    defi() { const a = rnd(1, 3), b = rnd(1, 3), o = pick(OBJETS);
      return { gros: `${o.repeat(a)} ➕ ${o.repeat(b)}`, petit: true, consigne: "Combien en tout ?", dire: `Combien ${de(NOMS_OBJETS[o])} en tout ?`, parle: v => NB_DIT[v], choix: choixPetits(a + b, 1, 7).map(v => ({ label: String(v), valeur: v })), bonne: a + b,
        explique: `On compte tout ensemble : ${serie(1, a + b).map(x => NB_DIT[x]).join(", ")}. ${a} et ${b}, ça fait ${a + b}.` }; } },
  mat_taille: { nom: "Grand ou petit", ico: "🐘", niveau: ["PS", "MS"], cat: "monde", n: 6,
    gen() {
      const e = pick(["🐘", "🌳", "🏠", "🐻", "🎈", "⭐", "🍎", "🚗"]), tailles = enPS() ? [36, 64, 100] : [30, 50, 75, 100];
      const q = pick(enPS() ? ["grand", "petit"] : ["grand", "petit", "moyen"]), b = q === "grand" ? Math.max(...tailles) : q === "petit" ? Math.min(...tailles) : tailles[1];
      if (q === "moyen" && tailles.length === 4) tailles.splice(2, 1);
      const nomQ = { grand: "le plus grand", petit: "le plus petit", moyen: "le moyen, ni trop grand ni trop petit" }[q];
      return { consigne: `Touche ${nomQ.split(",")[0]}`, dire: `Touche ${nomQ} !`, parle: v => v === Math.max(...tailles) ? "le plus grand" : v === Math.min(...tailles) ? "le plus petit" : "le moyen",
        choix: melange(tailles).map(t => ({ label: `<span style="font-size:${t}px;line-height:1">${e}</span>`, valeur: t, img: true })), bonne: b,
        explique: `On compare les tailles : ${q === "grand" ? "celui qui prend le plus de place est le plus grand" : q === "petit" ? "celui qui prend le moins de place est le plus petit" : "le moyen est entre le plus petit et le plus grand"}. C'est celui en vert.` };
    } },
  mat_suites: { nom: "Les suites", ico: "🔁", niveau: ["PS", "MS", "GS"], cat: "monde", n: 6,
    gen() {
      const [a, b] = pick(MOTIFS), c = pick(["🟣", "🟠", "⚪"]);
      const motif = enPS() ? [a, b] : pick(P([[a, b], [a, b, b]], [[a, b, b], [a, a, b], [a, b, c]], [[a, b, c], [a, a, b, b], [a, b, b, c]]));
      const suite = Array.from({ length: motif.length * 2 + 1 }, (_, i) => motif[i % motif.length]), bonne = suite.pop();
      const autres = [...new Set([a, b, c, ...pick(MOTIFS.filter(m => m[0] !== a))])].filter(x => x !== bonne);
      const options = [bonne, ...melange(autres).slice(0, nbChoix() - 1)];
      return { gros: suite.join(" ") + " ❓", petit: true, consigne: "Qu'est-ce qui vient après ?", dire: "Regarde bien la suite. Qu'est-ce qui vient après ?", parle: v => NOM_MOTIF[v],
        choix: melange(options).map(x => ({ label: x, valeur: x, img: true })), bonne,
        explique: `La suite répète toujours ${motif.join(" ")}. Après ${suite[suite.length - 1]}, on recommence : ${bonne}.` };
    } },
  mat_prenom: { nom: "Ma lettre", ico: "🅰️", niveau: ["PS", "MS"], cat: "sons", n: 6,
    // 0.10.32 : six sortes de questions autour du prénom (avant : toujours « la première lettre »)
    gen() {
      const brut = ((typeof enfant !== "undefined" && enfant && enfant.nom) || "Léo");
      const nom = brut.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "") || "LEO";
      const lettreDit = v => `la lettre, ${NOM_LETTRE[v]}`;
      const sortes = enPS() ? ["premiere", "prenom", "pareille", "premiere", "prenom", "pareille"]
                            : ["premiere", "prenom", "pareille", "dedans", "manque", "combien"];
      const sorte = pick(sortes);
      if (sorte === "prenom") {   // reconnaître son prénom écrit parmi ceux des frères et sœurs
        const autres = [...new Set(prenoms().map(x => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "")))]
          .filter(x => x && x !== nom);
        const secours = ["LEO", "LINA", "TOM", "JADE", "NOE", "ALIX"].filter(x => x !== nom);
        const opts = [nom, ...melange([...autres, ...melange(secours)]).filter((x, i, t) => t.indexOf(x) === i).slice(0, nbChoix() - 1)];
        return { gros: "👤", consigne: "Touche ton prénom", dire: "Où est écrit ton prénom ? Touche-le !", parle: v => v === nom ? brut : v.toLowerCase(),
          choix: melange(opts).map(x => ({ label: x, valeur: x })), bonne: nom,
          explique: { ecrit: `Ton prénom s'écrit ${nom} : il commence par ${nom[0]}.`, dit: `Ton prénom commence par la lettre, ${NOM_LETTRE[nom[0]]}. C'est celui-là.` } };
      }
      if (sorte === "pareille") {   // retrouver la même lettre (une lettre du prénom)
        const b = pick([...new Set(nom)]), aut = melange(LETTRES.filter(l => l !== b)).slice(0, nbChoix() - 1);
        return { gros: b, consigne: "Touche la même lettre", dire: `Regarde cette lettre. C'est ${lettreDit(b)}. Touche la même !`, parle: lettreDit,
          choix: melange([b, ...aut]).map(l => ({ label: l, valeur: l })), bonne: b,
          explique: { ecrit: `C'est la lettre ${b}, comme dans ${nom}.`, dit: `C'est ${lettreDit(b)}, elle est dans ton prénom.` } };
      }
      if (sorte === "dedans") {   // une lettre qui est dans le prénom
        const b = pick([...nom]), aut = melange(LETTRES.filter(l => !nom.includes(l))).slice(0, nbChoix() - 1);
        return { gros: nom, consigne: "Touche une lettre de ton prénom", dire: "Voici ton prénom. Touche la lettre qui est dedans !", parle: lettreDit,
          choix: melange([b, ...aut]).map(l => ({ label: l, valeur: l })), bonne: b,
          explique: { ecrit: `Ton prénom s'écrit ${nom}. La lettre ${b} est dedans.`, dit: `${lettreDit(b)} est dans ton prénom.` } };
      }
      if (sorte === "manque" && nom.length >= 3) {   // la lettre qui manque
        const k = rnd(1, nom.length - 1), b = nom[k], trou = nom.slice(0, k) + "_" + nom.slice(k + 1);
        const aut = melange(LETTRES.filter(l => l !== b && !nom.includes(l))).slice(0, nbChoix() - 1);
        return { gros: trou, consigne: "Quelle lettre manque dans ton prénom ?", dire: "Il manque une lettre dans ton prénom. Laquelle ?", parle: lettreDit,
          choix: melange([b, ...aut]).map(l => ({ label: l, valeur: l })), bonne: b,
          explique: { ecrit: `Ton prénom s'écrit ${nom} : il manquait ${b}.`, dit: `Il manquait ${lettreDit(b)}.` } };
      }
      if (sorte === "combien" && nom.length <= 9) {   // compter les lettres
        const n = nom.length;
        return { gros: nom.split("").join(" "), consigne: "Combien de lettres dans ton prénom ?", dire: "Compte les lettres de ton prénom. Combien y en a-t-il ?", parle: v => NB_DIT[v],
          choix: choixPetits(n, 1, 9).map(v => ({ label: String(v), valeur: v })), bonne: n,
          explique: { ecrit: `${nom.split("").join(" ")} : ${n} lettres.`, dit: `On compte : ${serie(1, n).map(x => NB_DIT[x]).join(", ")}. Il y a ${NB_DIT[n]} lettres.` } };
      }
      const b = nom[0], aut = melange(LETTRES.filter(l => !nom.includes(l))).slice(0, nbChoix() - 1);
      return { gros: "👤", consigne: "Touche la première lettre de ton prénom", dire: "Touche la première lettre de ton prénom !", parle: lettreDit,
        choix: melange([b, ...aut]).map(l => ({ label: l, valeur: l })), bonne: b,
        explique: { ecrit: `Ton prénom s'écrit ${nom} : il commence par ${b}.`, dit: `Ton prénom commence par la lettre, ${NOM_LETTRE[b]}.` } };
    },
    defi() {
      const nom = ((typeof enfant !== "undefined" && enfant && enfant.nom) || "Léo").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "") || "LEO";
      const d = nom[nom.length - 1], aut = melange(LETTRES.filter(l => !nom.includes(l))).slice(0, 3);
      return { gros: nom, consigne: "Touche la dernière lettre de ton prénom", dire: "Voici ton prénom. Touche la toute dernière lettre !", parle: v => `la lettre, ${NOM_LETTRE[v]}`,
        choix: melange([d, ...aut]).map(l => ({ label: l, valeur: l })), bonne: d,
        explique: { ecrit: `${nom} finit par ${d}.`, dit: `Ton prénom finit par la lettre, ${NOM_LETTRE[d]}.` } }; } },
  mat_rang: { nom: "Le rang", ico: "🚂", niveau: "MS", cat: "nombres", n: 6,
    gen() {
      const l = melange(ANIMAUX_MAT).slice(0, P(4, 5, 6)), k = rnd(0, l.length - 1);
      return { gros: `🚂 ${l.join(" ")}`, petit: true, consigne: `Touche le ${RANGS_DIT[k]} animal derrière la locomotive`, dire: `Les animaux font le train. Qui est le ${RANGS_DIT[k]}, derrière la locomotive ?`, parle: v => NOMS_ANIMAUX[v],
        choix: melange([l[k], ...melange(l.filter((_, i) => i !== k)).slice(0, 3)]).map(x => ({ label: x, valeur: x, img: true })), bonne: l[k],
        explique: `On compte depuis la locomotive : ${l.slice(0, k + 1).map((x, i) => `${RANGS_DIT[i]}, ${NOMS_ANIMAUX[x]}`).join(" ; ")}. Le ${RANGS_DIT[k]}, c'est ${NOMS_ANIMAUX[l[k]]}.` };
    } },
  mat_en_tout: { nom: "En tout", ico: "🧺", niveau: "MS", cat: "problemes", n: 6,
    gen() {
      const [A] = prenoms(), o = pick(["🍎", "🍓", "🍪", "🎈", "🌸"]), nomO = { "🍎": "pommes", "🍓": "fraises", "🍪": "gâteaux", "🎈": "ballons", "🌸": "fleurs" }[o], a = rnd(1, 3), b = rnd(1, 3);
      const e = `${A} a ${NB_DIT[a]} ${nomO}. On lui en donne ${NB_DIT[b]}. Combien de ${nomO} a ${A} maintenant ?`;
      return { gros: `${o.repeat(a)} ➕ ${o.repeat(b)}`, petit: true, consigne: e, dire: e, parle: v => NB_DIT[v], choix: choixPetits(a + b, 1, 7).map(v => ({ label: String(v), valeur: v })), bonne: a + b,
        explique: `On met tout ensemble et on compte : ${serie(1, a + b).map(x => NB_DIT[x]).join(", ")}. ${A} a ${NB_DIT[a + b]} ${nomO}.` };
    },
    defi() { const c = rnd(1, 3), o = "🍪", [A, B] = prenoms(), e = `On partage ${NB_DIT[2 * c]} gâteaux entre ${A} et ${B}. Chacun en a autant. Combien pour ${A} ?`;
      return { gros: o.repeat(2 * c), petit: true, consigne: e, dire: e, parle: v => NB_DIT[v], choix: choixPetits(c, 1, 6).map(v => ({ label: String(v), valeur: v })), bonne: c,
        explique: `On donne un gâteau à ${A}, un à ${B}, et on recommence jusqu'à la fin : chacun en a ${NB_DIT[c]}.` }; } },
});
// jeux de GS qui servent aussi en maternelle
JEUX.formes.niveau = ["PS", "MS", "GS", "CP"];
JEUX.couleurs.niveau = ["PS", "MS", "GS"];
JEUX.syllabes.niveau = ["MS", "GS"];
JEUX.lettres.niveau = ["MS", "GS"];
