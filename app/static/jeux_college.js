// Révisions — collège, de la 6e à la 3e (programmes du cycle 3 pour la 6e, du cycle 4 pour la 5e, la 4e et la 3e).
// Utilise jeux.js, jeux_cp.js, jeux_ce2.js et jeux_cm.js ; s'ajoute à JEUX.
// Principe de l'appli : chaque jeu reste dans le programme de la classe de l'enfant ; classe() choisit les notions,
// P() (palier du joueur) règle la difficulté, et defi() pioche une notion simple de la classe au-dessus (jamais après la 3e).

const NIV_COL = ["6E", "5E", "4E", "3E"];
const classe = () => { const n = typeof enfant !== "undefined" && enfant && enfant.niveau_scolaire; return NIV_COL.includes(n) ? n : "3E"; };
const rangCol = () => NIV_COL.indexOf(classe());               // 0 = 6e … 3 = 3e
const des = (...n) => NIV_COL.slice(NIV_COL.indexOf(n[0]), n[1] ? NIV_COL.indexOf(n[1]) + 1 : 4);   // des("5E") = 5e→3e ; des("6E", "4E")
const pgcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const rel = n => n < 0 ? `−${Math.abs(n)}` : String(n);         // nombre relatif écrit avec le vrai signe moins
const relP = n => n < 0 ? `(−${Math.abs(n)})` : String(n);      // entre parenthèses quand il suit une opération
const fr = (a, b) => { if (b < 0) { a = -a; b = -b; } return b === 1 ? rel(a) : `${a < 0 ? "−" : ""}${frac(Math.abs(a), b)}`; };
const frTxt = (a, b) => { if (b < 0) { a = -a; b = -b; } return b === 1 ? rel(a) : `${rel(a)}/${b}`; };
const frDit = v => String(v).replace(/−/g, "moins ").replace("/", " sur ");
const sup = (a, n) => `${a}<sup>${n}</sup>`;
const qcm = (bonne, autres) => melange([bonne, ...melange([...new Set(autres)].filter(x => x !== bonne)).slice(0, 3)]).map(v => ({ label: v, valeur: v, mot: true }));
// expressions littérales : a·x + b écrit proprement (3x − 5, −x + 2, x…)
const terme = (a, v, premier) => { if (!a) return ""; const s = a < 0 ? (premier ? "−" : " − ") : premier ? "" : " + ", k = Math.abs(a); return s + (v ? (k === 1 ? "" : k) + v : k); };
const expr = (...t) => { let s = "", p = true; for (const [a, v] of t) { if (!a) continue; s += terme(a, v, p); p = false; } return s || "0"; };

Object.assign(JEUX, {
  // ======================= nombres et calcul =======================
  col_priorites: { nom: "Priorités de calcul", ico: "🧮", niveau: des("6E", "5E"), cat: "nombres", n: 8, chrono: true,
    gen() {
      const a = rnd(2, 12), b = rnd(2, 9), c = rnd(2, 9), d = rnd(2, 6);
      const l = [
        [`${a} + ${b} × ${c}`, a + b * c, `La multiplication passe avant l'addition : ${b} × ${c} = ${b * c}, puis ${a} + ${b * c} = ${a + b * c}.`],
        [`(${a} + ${b}) × ${c}`, (a + b) * c, `Les parenthèses d'abord : ${a} + ${b} = ${a + b}, puis ${a + b} × ${c} = ${(a + b) * c}.`],
        [`${b * c + a} − ${b} × ${c}`, a, `La multiplication d'abord : ${b} × ${c} = ${b * c}, puis ${b * c + a} − ${b * c} = ${a}.`],
      ];
      if (classe() !== "6E" || palier() > 1) l.push(
        [`${a * d} ÷ ${d} + ${b} × ${c}`, a + b * c, `Divisions et multiplications d'abord : ${a * d} ÷ ${d} = ${a} et ${b} × ${c} = ${b * c}, puis ${a} + ${b * c} = ${a + b * c}.`],
        [`${a} × (${b + c} − ${c})`, a * b, `Les parenthèses d'abord : ${b + c} − ${c} = ${b}, puis ${a} × ${b} = ${a * b}.`]);
      if (classe() === "5E" && palier() > 1) l.push(
        [`${c} × [${a} + (${b} + ${d}) × 2]`, c * (a + 2 * (b + d)), `On part des parenthèses les plus à l'intérieur : ${b} + ${d} = ${b + d} ; puis dans les crochets : ${a} + ${b + d} × 2 = ${a} + ${2 * (b + d)} = ${a + 2 * (b + d)} ; enfin ${c} × ${a + 2 * (b + d)} = ${c * (a + 2 * (b + d))}.`]);
      const [e, r, x] = pick(l);
      return { gros: e, consigne: "Calcule en respectant les priorités", dire: e, saisie: true, choix: [], bonne: r, explique: x };
    },
    defi() { const a = rnd(2, 9), b = rnd(2, 9); return { gros: `(−${a}) × ${b}`, consigne: "Combien ça fait ? (5e : les nombres relatifs)", dire: `moins ${a} fois ${b}`, choix: qcm(rel(-a * b), [rel(a * b), rel(-a - b), rel(a - b)]), bonne: rel(-a * b), parle: frDit,
      explique: `Un nombre négatif multiplié par un positif donne un négatif : ${a} × ${b} = ${a * b}, donc (−${a}) × ${b} = −${a * b}.` }; } },

  col_decimaux: { nom: "Décimaux et grands calculs", ico: "🔟", niveau: ["6E"], cat: "nombres", n: 8,
    gen() {
      return pick([
        () => { const n = rnd(11, 9999), k = pick([1, 2]), m = pick([10, 100, 1000]), r = n * m, lab = v => dec(v, k);
          return { gros: `${lab(n)} × ${fmt(m)}`, consigne: "Combien ça fait ?", dire: `${decDit(n, k)} fois ${m}`, parle: v => lab(v).replace(/ /g, ""), choix: melange([...new Set([r, n * m / 10, n * m * 10, n])]).map(v => ({ label: lab(v), valeur: v })), bonne: r,
            explique: `Multiplier par ${fmt(m)}, c'est décaler chaque chiffre de ${String(m).length - 1} rang${m > 10 ? "s" : ""} vers la gauche (la virgule « avance » de ${String(m).length - 1}). ${lab(n)} × ${fmt(m)} = ${lab(r)}.` }; },
        () => { const n = rnd(101, 9999), m = pick([10, 100]), lab = v => dec(v, 3);
          return { gros: `${dec(n, 1)} × ${m === 10 ? "0,1" : "0,01"}`, consigne: "Combien ça fait ?", dire: `${decDit(n, 1)} fois ${m === 10 ? "0,1" : "0,01"}`, parle: v => lab(v).replace(/ /g, ""),
            choix: melange([...new Set([n * 100 / m, n * 100, n * 1000 / m, n * 10 / m])]).map(v => ({ label: lab(v), valeur: v })), bonne: n * 100 / m,
            explique: `Multiplier par ${m === 10 ? "0,1" : "0,01"}, c'est diviser par ${m} : la virgule recule de ${m === 10 ? "1 rang" : "2 rangs"}. ${dec(n, 1)} × ${m === 10 ? "0,1" : "0,01"} = ${lab(n * 100 / m)}.` }; },
        () => { const a = rnd(2, 9), b = rnd(11, 99), r = a * b, lab = v => dec(v, 2);
          return { gros: `${a} × ${dec(b, 1)}`, consigne: "Combien ça fait ?", dire: `${a} fois ${decDit(b, 1)}`, parle: v => lab(v).replace(/ /g, ""), choix: melange([...new Set([10 * r, r, 100 * r, 10 * r + 10])]).map(v => ({ label: lab(v), valeur: v })), bonne: 10 * r,
            explique: `On calcule ${a} × ${b} = ${r}, puis on remet la virgule : ${dec(b, 1)} a 1 chiffre après la virgule, le résultat aussi. ${a} × ${dec(b, 1)} = ${dec(r, 1)}.` }; },
        () => { const q = rnd(12, 99), d = pick([4, 5, 8]), n = q * d / 10, lab = v => dec(v, 2);
          if (!Number.isInteger(q * d) || (q * d) % 10) return { gros: `${q * d} ÷ ${d}`, consigne: "Combien ça fait ?", dire: `${q * d} divisé par ${d}`, saisie: true, choix: [], bonne: q, explique: `${d} × ${q} = ${q * d}, donc ${q * d} ÷ ${d} = ${q}.` };
          return { gros: `${q * d / 10} ÷ ${d}`, consigne: "Combien ça fait ?", dire: `${n} divisé par ${d}`, parle: v => lab(v).replace(/ /g, ""), choix: melange([...new Set([10 * q, 100 * q, q, 10 * q + 10])]).map(v => ({ label: lab(v), valeur: v })), bonne: 10 * q,
            explique: `${n} ÷ ${d} : on pense à ${q * d} ÷ ${d} = ${q} (dix fois plus grand), donc ${n} ÷ ${d} = ${dec(q, 1)}.` }; },
      ])();
    },
    defi() { return JEUX.col_priorites.gen.call(JEUX.col_priorites); } },

  col_relatifs: { nom: "Nombres relatifs", ico: "➖", niveau: des("5E"), cat: "nombres", n: 10, chrono: true,
    gen() {
      const a = rnd(-20, 20) || 7, b = rnd(-15, 15) || -3, mult = classe() !== "5E" && Math.random() < 0.5;
      if (mult) {
        const x = rnd(-12, 12) || 4, y = rnd(-9, 9) || -2, div = Math.random() < 0.4, p = x * y;
        const g = div ? `${rel(p)} ÷ ${relP(y)}` : `${rel(x)} × ${relP(y)}`, r = div ? x : p;
        const sg = (div ? (p < 0) !== (y < 0) : (x < 0) !== (y < 0)) ? "différents : le résultat est négatif" : "identiques : le résultat est positif";
        return { gros: g, consigne: "Combien ça fait ?", dire: g, parle: frDit, choix: qcm(rel(r), [rel(-r), rel(div ? x + 1 : p + y), rel(div ? -x - 1 : x + y)]), bonne: rel(r),
          explique: `Règle des signes : les signes sont ${sg}. ${div ? `${Math.abs(p)} ÷ ${Math.abs(y)} = ${Math.abs(x)}` : `${Math.abs(x)} × ${Math.abs(y)} = ${Math.abs(p)}`}, donc ${g} = ${rel(r)}.` };
      }
      const sous = Math.random() < 0.5, r = sous ? a - b : a + b, g = `${rel(a)} ${sous ? "−" : "+"} ${relP(b)}`;
      const x = sous ? `Soustraire ${relP(b)}, c'est ajouter son opposé ${rel(-b)} : ${rel(a)} + ${relP(-b)} = ${rel(r)}.`
        : (a < 0) === (b < 0) ? `Même signe : on ajoute les distances à zéro (${Math.abs(a)} + ${Math.abs(b)} = ${Math.abs(r)}) et on garde le signe : ${rel(r)}.`
        : `Signes contraires : on fait la différence des distances à zéro (${Math.max(Math.abs(a), Math.abs(b))} − ${Math.min(Math.abs(a), Math.abs(b))} = ${Math.abs(r)}) et on prend le signe du plus éloigné de zéro : ${rel(r)}.`;
      return { gros: g, consigne: "Combien ça fait ?", dire: g, parle: frDit, choix: qcm(rel(r), [rel(-r), rel(sous ? a + b : a - b), rel(-(sous ? a + b : a - b))]), bonne: rel(r), explique: x };
    },
    defi() { if (classe() === "3E") return this.gen(); const n = rnd(2, 5), a = -rnd(2, 3); return { gros: sup(`(${rel(a)})`, n), consigne: "Combien ça fait ? (4e : les puissances)", dire: `moins ${-a} puissance ${n}`, parle: frDit,
      choix: qcm(rel(a ** n), [rel(-(a ** n)), rel(a * n), rel(-a * n)]), bonne: rel(a ** n), explique: `${sup(`(${rel(a)})`, n)}, c'est ${rel(a)} multiplié ${n} fois par lui-même : le signe est ${n % 2 ? "négatif (nombre impair de signes moins)" : "positif (nombre pair de signes moins)"}. Résultat : ${rel(a ** n)}.` }; } },

  col_fractions: { nom: "Fractions", ico: "🍕", niveau: [...NIV_COL], cat: "nombres", n: 8,
    gen() {
      const c = classe(), t = pick({ "6E": ["quotient", "quantite", "egale"], "5E": ["simplifie", "somme_mult", "quantite", "compare"], "4E": ["somme", "produit", "quotient_fr", "simplifie"], "3E": ["somme", "produit", "quotient_fr", "irreductible"] }[c]);
      if (t === "quotient") { const d = pick([2, 4, 5, 8, 10]), a = rnd(1, 4 * d); if (a % d === 0) return this.gen(); const v = a / d, lab = String(v).replace(".", ",");
        return { gros: frac(a, d), consigne: "Quelle est l'écriture décimale ?", dire: `${a} sur ${d}`, choix: qcm(lab, [String(a / 10).replace(".", ","), `${a},${d}`, String((a + 1) / d).replace(".", ",")]), bonne: lab,
          explique: `Une fraction est un quotient : ${a}/${d} = ${a} ÷ ${d} = ${lab}.` }; }
      if (t === "quantite") { const d = pick([3, 4, 5, 6, 8]), a = rnd(2, d - 1), n = d * rnd(3, 15), r = n / d * a;
        return { gros: `${frac(a, d)} de ${n}`, consigne: "Combien ça fait ?", dire: `${a} sur ${d} de ${n}`, choix: choixNombres(r, [n / d, -n / d, 1, -1], 1, 1000), bonne: r,
          explique: `On divise par le dénominateur, puis on multiplie par le numérateur : ${n} ÷ ${d} = ${n / d}, × ${a} = ${r}.` }; }
      if (t === "egale") { const d = pick([3, 4, 5, 6, 7]), a = rnd(1, d - 1), k = rnd(2, 6);
        return { gros: `${frac(a, d)} = ${frac("❓", d * k)}`, consigne: "Complète l'égalité", dire: `${a} sur ${d} égale combien sur ${d * k} ?`, choix: choixNombres(a * k, [1, -1, k, a], 1, 60), bonne: a * k,
          explique: `On a multiplié le dénominateur par ${k} (${d} × ${k} = ${d * k}) : on fait pareil en haut, ${a} × ${k} = ${a * k}.` }; }
      if (t === "simplifie" || t === "irreductible") { let a = rnd(1, 9), b = rnd(a + 1, 12); const g = pgcd(a, b); a /= g; b /= g; const k = t === "irreductible" ? pick([6, 12, 14, 15, 18]) : pick([2, 3, 4, 5]);
        const A = a * k, B = b * k, bon = frTxt(a, b);
        return { gros: frac(A, B), consigne: t === "irreductible" ? "Écris-la sous forme irréductible" : "Simplifie cette fraction", dire: `${A} sur ${B}`, parle: frDit, choix: qcm(bon, [frTxt(a, B), frTxt(a + 1, b), frTxt(A - 1, B - 1), frTxt(a, b + 1)]), bonne: bon,
          explique: `${A} et ${B} sont tous les deux dans la table de ${k} : on divise en haut et en bas par ${k}. ${A} ÷ ${k} = ${a}, ${B} ÷ ${k} = ${b}, donc ${A}/${B} = ${a}/${b}${t === "irreductible" ? ` (${a} et ${b} n'ont plus de diviseur commun : elle est irréductible)` : ""}.` }; }
      if (t === "compare") { const d = pick([3, 4, 5]), k = pick([2, 3]), a = rnd(1, d - 1), b = rnd(1, d * k - 1); if (a * k === b) return this.gen(); const plus = a * k > b ? frTxt(a, d) : frTxt(b, d * k);
        return { gros: `${frac(a, d)} ou ${frac(b, d * k)} ?`, consigne: "Quelle est la plus grande ?", dire: `${a} sur ${d} ou ${b} sur ${d * k} : laquelle est la plus grande ?`, parle: frDit, choix: [frTxt(a, d), frTxt(b, d * k)].map(v => ({ label: v, valeur: v, mot: true })), bonne: plus,
          explique: `On met au même dénominateur : ${a}/${d} = ${a * k}/${d * k}. On compare ${a * k}/${d * k} et ${b}/${d * k} : la plus grande est ${plus}.` }; }
      if (t === "somme_mult") { const d = pick([3, 4, 5]), k = pick([2, 3]), a = rnd(1, d - 1), b = rnd(1, d * k - 1), n = a * k + b, D = d * k, g = pgcd(n, D), bon = frTxt(n / g, D / g);
        return { gros: `${frac(a, d)} + ${frac(b, D)}`, consigne: "Combien ça fait ? (forme simplifiée)", dire: `${a} sur ${d} plus ${b} sur ${D}`, parle: frDit, choix: qcm(bon, [frTxt(a + b, d + D), frTxt(a + b, D), frTxt(n + 1, D)]), bonne: bon,
          explique: `On met au même dénominateur : ${a}/${d} = ${a * k}/${D}. Puis on ajoute les numérateurs : ${a * k} + ${b} = ${n}, donc ${n}/${D}${g > 1 ? ` = ${n / g}/${D / g}` : ""}.` }; }
      if (t === "somme") { const b = pick([2, 3, 4, 5]), d = pick([3, 5, 7].filter(x => x !== b && pgcd(x, b) === 1)), a = rnd(1, b * 2) * (Math.random() < 0.3 ? -1 : 1), c2 = rnd(1, d * 2), sous = Math.random() < 0.4;
        const n = a * d + (sous ? -1 : 1) * c2 * b, D = b * d, g = pgcd(n, D) || 1, bon = frTxt(n / g, D / g);
        return { gros: `${fr(a, b)} ${sous ? "−" : "+"} ${frac(c2, d)}`, consigne: "Combien ça fait ? (forme simplifiée)", dire: `${frDit(frTxt(a, b))} ${sous ? "moins" : "plus"} ${c2} sur ${d}`, parle: frDit,
          choix: qcm(bon, [frTxt(a + (sous ? -c2 : c2), b + d), frTxt(n + 1, D), frTxt(-n, D), frTxt(a * d - c2 * b * (sous ? -1 : 1), D)]), bonne: bon,
          explique: `Dénominateur commun : ${D}. ${frTxt(a, b)} = ${frTxt(a * d, D)} et ${c2}/${d} = ${c2 * b}/${D}. ${a * d} ${sous ? "−" : "+"} ${c2 * b} = ${rel(n)}, donc ${frTxt(n, D)}${g > 1 ? ` = ${bon}` : ""}.` }; }
      if (t === "produit") { const a = rnd(1, 7) * (Math.random() < 0.3 ? -1 : 1), b = rnd(2, 9), c2 = rnd(1, 9), d = rnd(2, 9), n = a * c2, D = b * d, g = pgcd(n, D), bon = frTxt(n / g, D / g);
        return { gros: `${fr(a, b)} × ${frac(c2, d)}`, consigne: "Combien ça fait ? (forme simplifiée)", dire: `${frDit(frTxt(a, b))} fois ${c2} sur ${d}`, parle: frDit, choix: qcm(bon, [frTxt(a + c2, b + d), frTxt(a * d, b * c2), frTxt(-n / g, D / g)]), bonne: bon,
          explique: `On multiplie les numérateurs entre eux et les dénominateurs entre eux : ${rel(a)} × ${c2} = ${rel(n)}, ${b} × ${d} = ${D}, donc ${frTxt(n, D)}${g > 1 ? ` = ${bon}` : ""}.` }; }
      const a = rnd(1, 7), b = rnd(2, 9), c2 = rnd(1, 7), d = rnd(2, 9), n = a * d, D = b * c2, g = pgcd(n, D), bon = frTxt(n / g, D / g);
      return { gros: `${frac(a, b)} ÷ ${frac(c2, d)}`, consigne: "Combien ça fait ? (forme simplifiée)", dire: `${a} sur ${b} divisé par ${c2} sur ${d}`, parle: frDit, choix: qcm(bon, [frTxt(a * c2, b * d), frTxt(D, n), frTxt(a + d, b + c2)]), bonne: bon,
        explique: `Diviser par une fraction, c'est multiplier par son inverse : ${a}/${b} × ${d}/${c2} = ${n}/${D}${g > 1 ? ` = ${bon}` : ""}.` };
    },
    defi() { const i = rangCol(); if (i === 3) return this.gen(); const sauve = enfant.niveau_scolaire; enfant.niveau_scolaire = NIV_COL[i + 1]; try { return this.gen(); } finally { enfant.niveau_scolaire = sauve; } } },

  col_litteral: { nom: "Calcul littéral", ico: "✖️", niveau: des("5E"), cat: "nombres", n: 8,
    gen() {
      const c = classe(), t = pick({ "5E": ["valeur", "reduire"], "4E": ["reduire", "developpe", "valeur2"], "3E": ["developpe", "double", "factorise", "identite"] }[c]);
      if (t === "valeur" || t === "valeur2") { const a = rnd(2, 9), b = rnd(1, 12) * (Math.random() < 0.3 ? -1 : 1), x = t === "valeur2" ? rnd(-5, 5) || 2 : rnd(1, 9), carre = t === "valeur2" && Math.random() < 0.5;
        const e = carre ? `x² + ${a}x` : expr([a, "x"], [b, ""]), r = carre ? x * x + a * x : a * x + b;
        return { gros: `${e}<br><small>pour x = ${rel(x)}</small>`, consigne: "Calcule la valeur de l'expression", dire: `Combien vaut ${e} quand x vaut ${rel(x)} ?`, parle: frDit, choix: qcm(rel(r), [rel(r + 1), rel(carre ? -x * x + a * x : a + x + b), rel(-r), rel(carre ? 2 * x + a * x : a * 10 + x + b)]), bonne: rel(r),
          explique: carre ? `On remplace x par ${relP(x)} : ${relP(x)}² + ${a} × ${relP(x)} = ${x * x} + ${rel(a * x)} = ${rel(r)}.` : `On remplace x par ${relP(x)} : ${a} × ${relP(x)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${rel(a * x)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${rel(r)}.` }; }
      if (t === "reduire") { const a = rnd(-6, 9) || 3, b = rnd(-6, 9) || -2, k = rnd(-9, 9) || 4, m = rnd(-9, 9) || 5, carre = c !== "5E" && Math.random() < 0.4;
        const g = carre ? `${expr([a, "x²"], [k, "x"])} ${b < 0 ? "−" : "+"} ${terme(Math.abs(b), "x²", true)} ${m < 0 ? "−" : "+"} ${Math.abs(m)}x` : `${expr([a, "x"], [k, ""])} ${b < 0 ? "−" : "+"} ${terme(Math.abs(b), "x", true)} ${m < 0 ? "−" : "+"} ${Math.abs(m)}`;
        const bon = carre ? expr([a + b, "x²"], [k + m, "x"]) : expr([a + b, "x"], [k + m, ""]);
        const autres = carre ? [expr([a + b + k + m, "x²"]), expr([a + b, "x⁴"], [k + m, "x"]), expr([a - b, "x²"], [k + m, "x"])] : [expr([a + b + k + m, "x"]), expr([a + b, "x"], [k - m, ""]), expr([a * b, "x"], [k + m, ""])];
        return { gros: g, consigne: "Réduis l'expression", dire: g, choix: qcm(bon, autres), bonne: bon,
          explique: carre ? `On regroupe les termes de même nature : les x² ensemble (${rel(a)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${rel(a + b)}) et les x ensemble (${rel(k)} ${m < 0 ? "−" : "+"} ${Math.abs(m)} = ${rel(k + m)}). Résultat : ${bon}.`
            : `On regroupe les x ensemble (${rel(a)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${rel(a + b)}) et les nombres ensemble (${rel(k)} ${m < 0 ? "−" : "+"} ${Math.abs(m)} = ${rel(k + m)}). Résultat : ${bon}.` }; }
      if (t === "developpe") { const k = (rnd(2, 7)) * (Math.random() < 0.35 ? -1 : 1), a = rnd(1, 5), b = rnd(-9, 9) || 3, g = `${k < 0 ? `−${-k}` : k}(${expr([a, "x"], [b, ""])})`, bon = expr([k * a, "x"], [k * b, ""]);
        return { gros: g, consigne: "Développe", dire: `${k} facteur de ${expr([a, "x"], [b, ""])}`, choix: qcm(bon, [expr([k * a, "x"], [b, ""]), expr([k + a, "x"], [k * b, ""]), expr([k * a, "x"], [-k * b, ""])]), bonne: bon,
          explique: `On distribue ${rel(k)} à chaque terme de la parenthèse : ${rel(k)} × ${terme(a, "x", true)} = ${terme(k * a, "x", true)} et ${rel(k)} × ${relP(b)} = ${rel(k * b)}. Résultat : ${bon}.` }; }
      if (t === "double") { const a = rnd(1, 3), b = rnd(-6, 6) || 2, c2 = rnd(1, 3), d = rnd(-6, 6) || -3, g = `(${expr([a, "x"], [b, ""])})(${expr([c2, "x"], [d, ""])})`, bon = expr([a * c2, "x²"], [a * d + b * c2, "x"], [b * d, ""]);
        return { gros: g, consigne: "Développe et réduis", dire: g, choix: qcm(bon, [expr([a * c2, "x²"], [b * d, ""]), expr([a * c2, "x²"], [a * d - b * c2, "x"], [b * d, ""]), expr([a * c2, "x"], [a * d + b * c2, "x"], [b + d, ""])]), bonne: bon,
          explique: `Chaque terme de la 1re parenthèse multiplie chaque terme de la 2de : ${terme(a * c2, "x²", true)}, puis ${terme(a * d, "x", true)} et ${terme(b * c2, "x", true)} (ensemble ${terme(a * d + b * c2, "x", true) || "0"}), puis ${rel(b * d)}. Résultat : ${bon}.` }; }
      if (t === "identite") { const a = rnd(1, 9), s = pick(["+", "−", "×"]), g = s === "×" ? `(x + ${a})(x − ${a})` : `(x ${s} ${a})²`;
        const bon = s === "+" ? `x² + ${2 * a}x + ${a * a}` : s === "−" ? `x² − ${2 * a}x + ${a * a}` : `x² − ${a * a}`;
        return { gros: g, consigne: "Développe (identité remarquable)", dire: g.replace("²", " au carré"), choix: qcm(bon, s === "×" ? [`x² + ${a * a}`, `x² − ${2 * a}x − ${a * a}`, `x² − ${a}`] : [`x² ${s} ${a * a}`, `x² ${s} ${a}x + ${a * a}`, `x² ${s === "+" ? "−" : "+"} ${2 * a}x + ${a * a}`]), bonne: bon,
          explique: s === "+" ? `(a + b)² = a² + 2ab + b² : x² + 2 × x × ${a} + ${a}² = ${bon}.` : s === "−" ? `(a − b)² = a² − 2ab + b² : x² − 2 × x × ${a} + ${a}² = ${bon}.` : `(a + b)(a − b) = a² − b² : x² − ${a}² = ${bon}.` }; }
      const k = rnd(2, 9), a = rnd(1, 6), b = rnd(1, 9) * (Math.random() < 0.4 ? -1 : 1); if (pgcd(a, b) !== 1) return this.gen();
      const g = expr([k * a, "x"], [k * b, ""]), bon = `${k}(${expr([a, "x"], [b, ""])})`;
      return { gros: g, consigne: "Factorise", dire: g, choix: qcm(bon, [`${k}(${expr([k * a, "x"], [b, ""])})`, `${k}x(${expr([a, ""], [b, ""])})`, `${k}(${expr([a, "x"], [-b, ""])})`]), bonne: bon,
        explique: `${k * a} et ${Math.abs(k * b)} sont tous les deux dans la table de ${k} : ${k} est un facteur commun. ${g} = ${k} × ${terme(a, "x", true)} ${b < 0 ? "−" : "+"} ${k} × ${Math.abs(b)} = ${bon}.` };
    },
    defi() { const i = rangCol(); if (i === 3) return this.gen(); const s = enfant.niveau_scolaire; enfant.niveau_scolaire = NIV_COL[i + 1]; try { return this.gen(); } finally { enfant.niveau_scolaire = s; } } },

  col_equations: { nom: "Équations", ico: "⚖️", niveau: des("4E"), cat: "nombres", n: 6,
    gen() {
      const x = rnd(-9, 12) || 3, a = rnd(2, 9) * (Math.random() < 0.25 ? -1 : 1);
      if (classe() === "3E" && Math.random() < 0.6) {
        if (Math.random() < 0.35) { const r1 = rnd(-9, 9), r2 = rnd(-9, 9); if (r1 === r2) return this.gen(); const g = `(x ${r1 < 0 ? "+" : "−"} ${Math.abs(r1)})(x ${r2 < 0 ? "+" : "−"} ${Math.abs(r2)}) = 0`, bon = `x = ${rel(Math.min(r1, r2))} ou x = ${rel(Math.max(r1, r2))}`;
          return { gros: g, consigne: "Résous (équation produit nul)", dire: g, choix: qcm(bon, [`x = ${rel(-Math.min(r1, r2))} ou x = ${rel(-Math.max(r1, r2))}`, `x = ${rel(r1 + r2)}`, `x = ${rel(Math.min(r1, r2))} seulement`]), bonne: bon,
            explique: `Un produit est nul si l'un de ses facteurs est nul : x ${r1 < 0 ? "+" : "−"} ${Math.abs(r1)} = 0 donne x = ${rel(r1)}, et x ${r2 < 0 ? "+" : "−"} ${Math.abs(r2)} = 0 donne x = ${rel(r2)}.` }; }
        const c2 = rnd(1, 8); if (c2 === a) return this.gen(); const b = rnd(-12, 12), d = (a - c2) * x + b;
        const g = `${expr([a, "x"], [b, ""])} = ${expr([c2, "x"], [d, ""])}`;
        return { gros: g, consigne: "Résous l'équation", dire: g, parle: v => frDit(v.replace("x = ", "")), choix: qcm(`x = ${rel(x)}`, [`x = ${rel(-x)}`, `x = ${rel(x + 1)}`, `x = ${rel(d - b)}`]), bonne: `x = ${rel(x)}`,
          explique: `On regroupe les x d'un côté : ${terme(a, "x", true)} − ${terme(c2, "x", true)} = ${terme(a - c2, "x", true)}, et les nombres de l'autre : ${rel(d)} − ${relP(b)} = ${rel(d - b)}. Donc ${terme(a - c2, "x", true)} = ${rel(d - b)} et x = ${rel(d - b)} ÷ ${relP(a - c2)} = ${rel(x)}.` };
      }
      const b = rnd(-15, 15), c2 = a * x + b, g = `${expr([a, "x"], [b, ""])} = ${rel(c2)}`;
      return { gros: g, consigne: "Résous l'équation", dire: g, parle: v => frDit(v.replace("x = ", "")), choix: qcm(`x = ${rel(x)}`, [`x = ${rel(-x)}`, `x = ${rel(c2 - b)}`, `x = ${rel(x + 2)}`]), bonne: `x = ${rel(x)}`,
        explique: `On enlève ${relP(b)} des deux côtés : ${terme(a, "x", true)} = ${rel(c2)} − ${relP(b)} = ${rel(c2 - b)}. Puis on divise par ${rel(a)} : x = ${rel(c2 - b)} ÷ ${relP(a)} = ${rel(x)}. Vérification : ${rel(a)} × ${relP(x)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${rel(c2)}.` };
    } },

  col_puissances: { nom: "Puissances", ico: "⚡", niveau: des("4E"), cat: "nombres", n: 8,
    gen() {
      const q = pick([
        () => { const a = rnd(2, 5), n = rnd(2, a === 2 ? 6 : 3), r = a ** n; return { gros: sup(a, n), consigne: "Combien ça fait ?", dire: `${a} puissance ${n}`, choix: choixNombres(r, [a, -a, a * n - r, 1], 1, 2000), bonne: r,
          explique: `${sup(a, n)}, c'est ${a} multiplié ${n} fois par lui-même : ${Array(n).fill(a).join(" × ")} = ${r} (et pas ${a} × ${n}).` }; },
        () => { const n = rnd(-3, 6), lab = n >= 0 ? fmt(10 ** n) : `0,${"0".repeat(-n - 1)}1`; return { gros: sup(10, n < 0 ? `−${-n}` : n), consigne: "Quelle est l'écriture décimale ?", dire: `10 puissance ${rel(n)}`.replace("−", "moins "), choix: qcm(lab, [n >= 1 ? fmt(10 ** (n - 1)) : "10", n >= 0 ? fmt(10 ** (n + 1)) : `0,${"0".repeat(-n)}1`, n < 0 ? `−${fmt(10 ** -n)}` : fmt(10 * n || 1)]), bonne: lab,
          explique: n >= 0 ? `${sup(10, n)} : un 1 suivi de ${n} zéro${n > 1 ? "s" : ""}, soit ${lab}.` : `10 puissance ${rel(n)} = 1 ÷ ${sup(10, -n)} : le 1 est au ${-n}e rang après la virgule, soit ${lab}.` }; },
        () => { const m = rnd(1, 9), p = rnd(1, 9), e = rnd(-4, 7), n = m + p / 10, lab = `${m},${p} × 10^${rel(e)}`;
          const ecrit = e >= 0 ? fmt(Math.round(n * 10 ** e * 10) / 10).replace(".", ",") : (n * 10 ** e).toFixed(-e + 1).replace(".", ",");
          return { gros: ecrit, consigne: "Quelle est son écriture scientifique ?", dire: ecrit.replace(/ /g, ""), choix: qcm(lab, [`${m},${p} × 10^${rel(e + 1)}`, `${m}${p} × 10^${rel(e - 1)}`, `${m},${p} × 10^${rel(-e)}`]), bonne: lab,
            explique: `Écriture scientifique : un nombre entre 1 et 10 (un seul chiffre non nul avant la virgule), fois une puissance de 10. Ici ${m},${p} et on a décalé la virgule de ${Math.abs(e)} rang${Math.abs(e) > 1 ? "s" : ""} ${e >= 0 ? "vers la gauche" : "vers la droite"} : ${lab}.` }; },
        () => { const a = rnd(2, 7), n = rnd(2, 6), m = rnd(2, 6), op = pick(["×", "÷", "^"]), r = op === "×" ? n + m : op === "÷" ? n - m : n * m;
          if (op === "÷" && r <= 0) return this.gen();
          const g = op === "×" ? `${sup(a, n)} × ${sup(a, m)}` : op === "÷" ? `${sup(a, n)} ÷ ${sup(a, m)}` : sup(`(${sup(a, n)})`, m), lab = `${a}^${r}`;
          return { gros: g, consigne: `Écris sous la forme ${a}ⁿ`, dire: g.replace(/<[^>]+>/g, " "), choix: qcm(lab, [`${a}^${op === "×" ? n * m : n + m}`, `${a}^${op === "÷" ? n + m : Math.abs(n - m) || 1}`, `${a * a}^${r}`]), bonne: lab,
            explique: op === "×" ? `On multiplie ${n} facteurs ${a} et ${m} facteurs ${a} : en tout ${n} + ${m} = ${r}.` : op === "÷" ? `On simplifie ${m} facteurs ${a} en haut et en bas : il en reste ${n} − ${m} = ${r}.` : `${m} fois ${n} facteurs ${a} : ${n} × ${m} = ${r} facteurs.` }; },
      ])();
      const html = t => String(t).replace(/\^(−?\d+)/g, "<sup>$1</sup>");
      return { ...q, choix: q.choix.map(c => ({ ...c, label: html(c.label) })), explique: html(q.explique), parle: v => String(v).replace(/\^/, " puissance ").replace(/−/g, "moins ") };
    } },

  col_arithmetique: { nom: "Diviseurs et nombres premiers", ico: "🔑", niveau: ["6E", "5E", "3E"], cat: "nombres", n: 8,
    gen() {
      const PREM = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
      if (classe() === "6E") { const k = pick([2, 3, 5, 9, 10]), oui = Math.random() < 0.5, n = oui ? k * rnd(12, 1111) : k * rnd(12, 1111) + rnd(1, k - 1), s = String(n).split("").reduce((x, c) => x + Number(c), 0);
        const regle = { 2: "il est pair", 3: "la somme de ses chiffres est divisible par 3", 5: "il se termine par 0 ou 5", 9: "la somme de ses chiffres est divisible par 9", 10: "il se termine par 0" }[k];
        return { gros: fmt(n), consigne: `${fmt(n)} est-il divisible par ${k} ?`, dire: `${n} est-il divisible par ${k} ?`, choix: ["oui", "non"].map(x => ({ label: x, valeur: x, mot: true })), bonne: oui ? "oui" : "non",
          explique: `Un nombre est divisible par ${k} si ${regle}.${[3, 9].includes(k) ? ` Ici ${String(n).split("").join(" + ")} = ${s}.` : ""} ${oui ? "C'est le cas." : "Ce n'est pas le cas."}` }; }
      if (classe() === "5E" || Math.random() < 0.3) { const p = Math.random() < 0.5, n = p ? pick(PREM.slice(3)) : pick([9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 57, 63, 69, 77, 81, 87, 91]);
        const dv = [2, 3, 5, 7].find(d => n % d === 0 && d !== n);
        return { gros: String(n), consigne: `${n} est-il un nombre premier ?`, dire: `${n} est-il un nombre premier ?`, choix: ["oui", "non"].map(x => ({ label: x, valeur: x, mot: true })), bonne: p ? "oui" : "non",
          explique: p ? `${n} n'a que deux diviseurs, 1 et lui-même : il est premier.` : `${n} = ${dv} × ${n / dv} : il a d'autres diviseurs que 1 et lui-même, il n'est pas premier.` }; }
      if (Math.random() < 0.5) { const f = Array.from({ length: rnd(3, 4) }, () => pick([2, 2, 3, 3, 5, 7])).sort((a, b) => a - b), n = f.reduce((a, b) => a * b, 1);
        const ecr = l => { const c = {}; l.forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).map(([b, e]) => e > 1 ? `${b}^${e}` : b).join(" × "); }, bon = ecr(f);
        const f2 = f.slice(); f2[f2.length - 1] = f2[f2.length - 1] * (f2[0] || 2);
        return { gros: String(n), consigne: "Décompose en produit de facteurs premiers", dire: String(n), choix: qcm(bon, [ecr(f2.slice(1)), `${f[0]} × ${n / f[0]}`, ecr([...f.slice(0, -1), f[f.length - 1] === 7 ? 5 : 7])].filter(x => x !== bon)), bonne: bon,
          explique: `On divise par les nombres premiers dans l'ordre : ${f.map((x, i) => `${f.slice(i).reduce((a, b) => a * b, 1)} ÷ ${x}`).join(", ")}. Donc ${n} = ${bon}.` }; }
      const g = pick([2, 3, 4, 5, 6, 7, 8, 9, 12]), a = rnd(2, 9), b = rnd(2, 9); if (pgcd(a, b) !== 1 || a === b) return this.gen();
      return { gros: `PGCD(${g * a} ; ${g * b})`, consigne: "Quel est le plus grand diviseur commun ?", dire: `Quel est le plus grand diviseur commun à ${g * a} et ${g * b} ?`, choix: choixNombres(g, [g, -1, 1, 2 * g], 1, 100), bonne: g,
        explique: `${g * a} = ${g} × ${a} et ${g * b} = ${g} × ${b}, et ${a} et ${b} n'ont pas de diviseur commun : le PGCD est ${g}.` };
    } },

  col_pourcentages: { nom: "Pourcentages", ico: "💯", niveau: [...NIV_COL], cat: "problemes", n: 6,
    gen() {
      const c = classe();
      if (c === "6E" || c === "5E" || Math.random() < 0.3) { const p = pick([10, 20, 25, 50, 75, c === "6E" ? 10 : 15, 5, 30]), n = pick([20, 40, 60, 80, 120, 200, 240, 360]), r = n * p / 100; if (!Number.isInteger(r)) return this.gen();
        return { gros: `${p} % de ${n}`, consigne: "Combien ça fait ?", dire: `${p} pour cent de ${n}`, choix: choixNombres(r, [n / 10, -n / 10, 5, -5], 0, 1000), bonne: r,
          explique: `${p} %, c'est ${p}/100 : ${n} × ${p} ÷ 100 = ${r}.${p === 25 ? " (25 %, c'est le quart.)" : p === 50 ? " (50 %, c'est la moitié.)" : p === 10 ? " (10 %, c'est diviser par 10.)" : ""}` }; }
      const prix = pick([20, 40, 50, 60, 80, 120, 150, 200]), p = pick([10, 20, 25, 30, 50]), hausse = Math.random() < 0.5, r = prix * (100 + (hausse ? p : -p)) / 100, coef = (100 + (hausse ? p : -p)) / 100;
      const e = `Un article coûte ${prix} €. Son prix ${hausse ? "augmente" : "baisse"} de ${p} %. Quel est son nouveau prix ?`;
      return { gros: hausse ? "📈" : "🏷️", consigne: e, dire: e, choix: choixNombres(r, [prix * p / 100, -prix * p / 100, 2 * prix * p / 100], 1, 1000).map(x => ({ label: `${String(x.valeur).replace(".", ",")} €`, valeur: x.valeur })), bonne: r,
        explique: c === "3E" ? `${hausse ? "Augmenter" : "Baisser"} de ${p} %, c'est multiplier par ${String(coef).replace(".", ",")} : ${prix} × ${String(coef).replace(".", ",")} = ${String(r).replace(".", ",")} €.` : `${p} % de ${prix} = ${prix * p / 100} €. Nouveau prix : ${prix} ${hausse ? "+" : "−"} ${prix * p / 100} = ${String(r).replace(".", ",")} €.` };
    } },

  col_stats: { nom: "Statistiques et probabilités", ico: "📊", niveau: des("5E"), cat: "problemes", n: 6,
    gen() {
      const c = classe(), t = pick(c === "5E" ? ["moyenne", "frequence", "proba"] : c === "4E" ? ["moyenne", "mediane", "proba"] : ["mediane", "etendue", "proba", "proba2"]);
      if (t === "moyenne") { const k = rnd(3, 5), m = rnd(8, 16), l = Array.from({ length: k }, () => m + rnd(-4, 4)); const s = l.reduce((a, b) => a + b, 0); l[k - 1] += m * k - s; if (l[k - 1] < 0 || l[k - 1] > 20) return this.gen();
        return { gros: l.join(" ; "), consigne: "Quelle est la moyenne de ces notes ?", dire: `Notes : ${l.join(", ")}. Quelle est la moyenne ?`, choix: choixNombres(m, [1, -1, 2, -2], 0, 20), bonne: m,
          explique: `On additionne toutes les notes (${l.join(" + ")} = ${m * k}) et on divise par leur nombre : ${m * k} ÷ ${k} = ${m}.` }; }
      if (t === "mediane") { const k = pick([5, 7]), l = Array.from({ length: k }, () => rnd(1, 20)), tri = l.slice().sort((a, b) => a - b), med = tri[(k - 1) / 2];
        return { gros: l.join(" ; "), consigne: "Quelle est la médiane de cette série ?", dire: `Série : ${l.join(", ")}. Quelle est la médiane ?`, choix: choixNombres(med, [1, -1, tri[0] - med, tri[k - 1] - med, l[(k - 1) / 2] - med].filter(x => x), 0, 20), bonne: med,
          explique: `On range les valeurs dans l'ordre : ${tri.join(" ; ")}. La médiane est celle du milieu (la ${(k + 1) / 2}e) : ${med}.` }; }
      if (t === "etendue") { const l = Array.from({ length: 6 }, () => rnd(2, 40)), r = Math.max(...l) - Math.min(...l);
        return { gros: l.join(" ; "), consigne: "Quelle est l'étendue de cette série ?", dire: `Série : ${l.join(", ")}. Quelle est l'étendue ?`, choix: choixNombres(r, [1, -1, Math.min(...l), -Math.min(...l)], 0, 60), bonne: r,
          explique: `L'étendue, c'est la plus grande valeur moins la plus petite : ${Math.max(...l)} − ${Math.min(...l)} = ${r}.` }; }
      if (t === "frequence") { const tot = pick([20, 25, 40, 50]), n = rnd(1, tot - 1), p = n / tot * 100; if (!Number.isInteger(p)) return this.gen();
        const e = `Dans une classe de ${tot} élèves, ${n} font du foot. Quel pourcentage de la classe cela représente-t-il ?`;
        return { gros: "⚽", consigne: e, dire: e, choix: choixNombres(p, [5, -5, 10, -10], 0, 100).map(x => ({ label: `${x.valeur} %`, valeur: x.valeur })), bonne: p,
          explique: `Fréquence = effectif ÷ effectif total : ${n} ÷ ${tot} = ${n / tot}, soit ${p} %.` }; }
      if (t === "proba") { const r = rnd(1, 6), b = rnd(1, 6), v = rnd(0, 5), tot = r + b + v, bon = frTxt(r / pgcd(r, tot), tot / pgcd(r, tot));
        const e = `Un sac contient ${r} boule${r > 1 ? "s" : ""} rouge${r > 1 ? "s" : ""}, ${b} bleue${b > 1 ? "s" : ""}${v ? ` et ${v} verte${v > 1 ? "s" : ""}` : ""}. On tire une boule au hasard. Quelle est la probabilité qu'elle soit rouge ?`;
        return { gros: "🔴🔵", consigne: e, dire: e, parle: frDit, choix: qcm(bon, [frTxt(r, b + v || 1), frTxt(1, 3), frTxt(r + 1, tot), frTxt(b, tot)]), bonne: bon,
          explique: `Probabilité = issues favorables ÷ issues possibles : ${r} boule${r > 1 ? "s" : ""} rouge${r > 1 ? "s" : ""} sur ${tot} boules, soit ${r}/${tot}${pgcd(r, tot) > 1 ? ` = ${bon}` : ""}.` }; }
      const e = "On lance deux pièces de monnaie. Quelle est la probabilité d'obtenir deux fois « pile » ?";
      return { gros: "🪙🪙", consigne: e, dire: e, parle: frDit, choix: qcm("1/4", ["1/2", "1/3", "2/4"]), bonne: "1/4", explique: "Les issues possibles : PP, PF, FP, FF, soit 4 issues équiprobables. Une seule donne deux « pile » : 1/4." };
    } },

  col_fonctions: { nom: "Fonctions", ico: "📈", niveau: des("4E"), cat: "nombres", n: 6,
    gen() {
      const a = rnd(-5, 6) || 2, b = rnd(-9, 9), x = rnd(-5, 6), f = expr([a, "x"], [b, ""]);
      if (classe() === "4E" || Math.random() < 0.5) { const carre = classe() === "3E" && Math.random() < 0.4, r = carre ? x * x + b : a * x + b, fx = carre ? expr([1, "x²"], [b, ""]) : f;
        return { gros: `f(x) = ${fx}`, consigne: `Quelle est l'image de ${rel(x)} par f ?`, dire: `f de x égale ${fx}. Quelle est l'image de ${rel(x)} ?`, parle: frDit, choix: qcm(rel(r), [rel(-r), rel(r + a), rel(carre ? 2 * x + b : x + b)]), bonne: rel(r),
          explique: `L'image de ${rel(x)}, c'est f(${rel(x)}) : on remplace x par ${relP(x)}. ${carre ? `${relP(x)}² ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${x * x} ${b < 0 ? "−" : "+"} ${Math.abs(b)}` : `${a} × ${relP(x)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${rel(a * x)} ${b < 0 ? "−" : "+"} ${Math.abs(b)}`} = ${rel(r)}.` }; }
      if (Math.random() < 0.5) { const y = a * x + b;
        return { gros: `f(x) = ${f}`, consigne: `Quel est l'antécédent de ${rel(y)} par f ?`, dire: `f de x égale ${f}. Quel est l'antécédent de ${rel(y)} ?`, parle: frDit, choix: qcm(rel(x), [rel(y), rel(-x), rel(x + 1)]), bonne: rel(x),
          explique: `On cherche x tel que ${f} = ${rel(y)} : ${terme(a, "x", true)} = ${rel(y)} − ${relP(b)} = ${rel(y - b)}, donc x = ${rel(y - b)} ÷ ${relP(a)} = ${rel(x)}.` }; }
      const lin = Math.random() < 0.5, g = lin ? expr([a, "x"]) : f, bon = lin || b === 0 ? "linéaire" : "affine";
      return { gros: `f(x) = ${g}`, consigne: "Cette fonction est…", dire: `f de x égale ${g}`, choix: ["linéaire", "affine"].map(v => ({ label: v, valeur: v, mot: true })), bonne: bon,
        explique: bon === "linéaire" ? `f(x) = ax sans nombre ajouté : c'est une fonction linéaire (sa courbe est une droite qui passe par l'origine). Elle est aussi affine (avec b = 0).` : `f(x) = ax + b avec b ≠ 0 : c'est une fonction affine (droite qui ne passe pas par l'origine).` };
    } },

  // ======================= géométrie et mesures =======================
  col_geometrie: { nom: "Géométrie", ico: "📐", niveau: [...NIV_COL], cat: "monde", n: 6,
    gen() {
      const c = classe(), t = pick({ "6E": ["cercle", "disque", "aire_rect", "angle_droit"], "5E": ["angles", "aire_triangle", "disque", "parallelo"], "4E": ["pythagore", "pythagore", "volume", "thales"], "3E": ["trigo", "pythagore", "agrandissement", "thales", "boule"] }[c]);
      if (t === "cercle" || t === "disque") { const r = rnd(2, 10), aire = t === "disque" && c !== "6E" || (t === "disque" && Math.random() < 0.5), v = aire ? Math.round(Math.PI * r * r) : Math.round(2 * Math.PI * r), u = aire ? "cm²" : "cm";
        return { gros: `⭕ r = ${r} cm`, consigne: aire ? "Aire du disque, arrondie à l'unité ?" : "Périmètre du cercle, arrondi à l'unité ?", dire: `Un cercle de rayon ${r} centimètres. ${aire ? "Quelle est l'aire du disque" : "Quel est son périmètre"}, arrondi à l'unité ?`,
          choix: choixNombres(v, aire ? [Math.round(2 * Math.PI * r) - v, Math.round(Math.PI * r) - v, 3, -3] : [Math.round(Math.PI * r * r) - v, Math.round(Math.PI * r) - v, 2, -2], 1, 400).map(x => ({ label: `${x.valeur} ${u}`, valeur: x.valeur })), bonne: v,
          explique: aire ? `Aire du disque = π × r × r = π × ${r} × ${r} ≈ ${(Math.PI * r * r).toFixed(1).replace(".", ",")}, soit ${v} cm².` : `Périmètre = 2 × π × r = 2 × π × ${r} ≈ ${(2 * Math.PI * r).toFixed(1).replace(".", ",")}, soit ${v} cm.` }; }
      if (t === "aire_rect") { const L = rnd(4, 15), l = rnd(2, L - 1), b = L * l;
        return { gros: `▭ ${L} cm × ${l} cm`, consigne: "Quelle est l'aire du rectangle ?", dire: `Un rectangle de ${L} centimètres sur ${l}. Quelle est son aire ?`, choix: choixNombres(b, [2 * (L + l) - b, L, -l, 1], 1, 300).map(x => ({ label: `${x.valeur} cm²`, valeur: x.valeur })), bonne: b,
          explique: `Aire du rectangle = longueur × largeur = ${L} × ${l} = ${b} cm². (Le périmètre, c'est le tour : ${2 * (L + l)} cm.)` }; }
      if (t === "angle_droit") { const a = rnd(10, 80);
        return { gros: `∠ = ${a}° + ❓ = 90°`, consigne: "Combien mesure l'angle qui manque pour faire un angle droit ?", dire: `Un angle droit est partagé en deux angles. L'un mesure ${a} degrés. Combien mesure l'autre ?`, choix: choixNombres(90 - a, [10, -10, 90, 5], 1, 180).map(x => ({ label: `${x.valeur}°`, valeur: x.valeur })), bonne: 90 - a,
          explique: `Un angle droit mesure 90° : 90 − ${a} = ${90 - a}°.` }; }
      if (t === "angles") { const a = rnd(20, 100), b = rnd(20, 150 - a), r = 180 - a - b;
        return { gros: `🔺 ${a}° · ${b}° · ❓`, consigne: "Combien mesure le troisième angle du triangle ?", dire: `Dans un triangle, deux angles mesurent ${a} et ${b} degrés. Combien mesure le troisième ?`, choix: choixNombres(r, [10, -10, 90 - r, 360 - a - b - r].filter(x => x), 1, 300).map(x => ({ label: `${x.valeur}°`, valeur: x.valeur })), bonne: r,
          explique: `La somme des angles d'un triangle fait toujours 180° : 180 − ${a} − ${b} = ${r}°.` }; }
      if (t === "aire_triangle" || t === "parallelo") { const b = rnd(3, 14), h = rnd(2, 12), tri = t === "aire_triangle", r = tri ? b * h / 2 : b * h; if (!Number.isInteger(r)) return this.gen();
        return { gros: `${tri ? "🔺" : "▱"} base ${b} cm, hauteur ${h} cm`, consigne: `Quelle est l'aire du ${tri ? "triangle" : "parallélogramme"} ?`, dire: `Un ${tri ? "triangle" : "parallélogramme"} a une base de ${b} centimètres et une hauteur de ${h}. Quelle est son aire ?`,
          choix: choixNombres(r, tri ? [r, -r / 2, 1] : [-r / 2, 2, b + h - r], 1, 300).map(x => ({ label: `${x.valeur} cm²`, valeur: x.valeur })), bonne: r,
          explique: tri ? `Aire du triangle = base × hauteur ÷ 2 = ${b} × ${h} ÷ 2 = ${r} cm².` : `Aire du parallélogramme = base × hauteur = ${b} × ${h} = ${r} cm².` }; }
      if (t === "pythagore") { const [a, b, h] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25]]), cote = Math.random() < 0.4;
        return { gros: cote ? `🔺 rectangle : hypoténuse ${h} cm, un côté ${a} cm` : `🔺 rectangle : côtés de l'angle droit ${a} cm et ${b} cm`, consigne: cote ? "Combien mesure le troisième côté ?" : "Combien mesure l'hypoténuse ?",
          dire: cote ? `Un triangle rectangle a une hypoténuse de ${h} centimètres et un côté de ${a}. Combien mesure le troisième côté ?` : `Un triangle rectangle a des côtés de l'angle droit de ${a} et ${b} centimètres. Combien mesure l'hypoténuse ?`,
          choix: choixNombres(cote ? b : h, [1, -1, 2, a - (cote ? b : h)], 1, 50).map(x => ({ label: `${x.valeur} cm`, valeur: x.valeur })), bonne: cote ? b : h,
          explique: cote ? `Pythagore : hypoténuse² = somme des carrés des deux autres côtés. ${h}² − ${a}² = ${h * h} − ${a * a} = ${b * b}, et √${b * b} = ${b} cm.` : `Pythagore : ${a}² + ${b}² = ${a * a} + ${b * b} = ${h * h}, et √${h * h} = ${h} cm.` }; }
      if (t === "thales") { const k = pick([2, 3, 4]), AM = rnd(2, 6), MN = rnd(2, 7);
        const e = `Dans le triangle ABC, M est sur [AB] et N sur [AC], avec (MN) parallèle à (BC). AM = ${AM} cm, AB = ${AM * k} cm et MN = ${MN} cm. Combien mesure BC ?`;
        return { gros: "📐", consigne: e, dire: e, choix: choixNombres(MN * k, [MN, -MN, AM, 1], 1, 100).map(x => ({ label: `${x.valeur} cm`, valeur: x.valeur })), bonne: MN * k,
          explique: `Thalès : AM/AB = MN/BC, et AB = ${k} × AM. Les longueurs sont proportionnelles : BC = ${k} × MN = ${k} × ${MN} = ${MN * k} cm.` }; }
      if (t === "volume") { const pyr = Math.random() < 0.5, b = rnd(2, 8), h = 3 * rnd(1, 5), r = pyr ? b * b * h / 3 : b * b * h;
        return { gros: `${pyr ? "🔺" : "🧊"} base carrée de ${b} cm, hauteur ${h} cm`, consigne: `Quel est le volume ${pyr ? "de la pyramide" : "du pavé droit"} ?`, dire: `${pyr ? "Une pyramide" : "Un pavé droit"} a une base carrée de ${b} centimètres de côté et une hauteur de ${h}. Quel est son volume ?`,
          choix: choixNombres(r, pyr ? [2 * r, -r / 3 * 2 || 1, b * h - r] : [-r / 3 * 2, b * h - r, b], 1, 2000).map(x => ({ label: `${x.valeur} cm³`, valeur: x.valeur })), bonne: r,
          explique: pyr ? `Volume de la pyramide = aire de la base × hauteur ÷ 3 = ${b * b} × ${h} ÷ 3 = ${r} cm³.` : `Volume du pavé = aire de la base × hauteur = ${b * b} × ${h} = ${r} cm³.` }; }
      if (t === "boule") { const r = rnd(1, 6), v = Math.round(4 / 3 * Math.PI * r ** 3);
        return { gros: `⚪ boule de rayon ${r} cm`, consigne: "Volume de la boule, arrondi à l'unité ?", dire: `Une boule a un rayon de ${r} centimètres. Quel est son volume, arrondi à l'unité ?`, choix: choixNombres(v, [Math.round(4 * Math.PI * r * r) - v, Math.round(Math.PI * r ** 3) - v, 5, -5].filter(x => x), 1, 2000).map(x => ({ label: `${x.valeur} cm³`, valeur: x.valeur })), bonne: v,
          explique: `Volume de la boule = 4/3 × π × r³ = 4/3 × π × ${r}³ ≈ ${(4 / 3 * Math.PI * r ** 3).toFixed(1).replace(".", ",")}, soit ${v} cm³.` }; }
      if (t === "agrandissement") { const k = pick([2, 3, 0.5]), A = pick([8, 12, 20, 36]), vol = Math.random() < 0.5, r = vol ? A * k ** 3 : A * k * k, kk = String(k).replace(".", ",");
        return { gros: `× ${kk}`, consigne: `On ${k > 1 ? "agrandit" : "réduit"} une figure à l'échelle ${kk}. ${vol ? `Son volume valait ${A} cm³ : combien vaut-il` : `Son aire valait ${A} cm² : combien vaut-elle`} maintenant ?`,
          dire: `On ${k > 1 ? "agrandit" : "réduit"} une figure à l'échelle ${kk}. ${vol ? `Son volume valait ${A} centimètres cubes` : `Son aire valait ${A} centimètres carrés`}. Combien maintenant ?`,
          choix: melange([...new Set([r, A * k, vol ? A * k * k : A * k ** 3, A + k])]).map(v => ({ label: `${String(v).replace(".", ",")} ${vol ? "cm³" : "cm²"}`, valeur: v })), bonne: r,
          explique: `Quand les longueurs sont multipliées par ${kk}, les aires sont multipliées par ${kk}² et les volumes par ${kk}³ : ${A} × ${String(vol ? k ** 3 : k * k).replace(".", ",")} = ${String(r).replace(".", ",")}.` }; }
      const T = pick([["cos", "côté adjacent", "hypoténuse"], ["sin", "côté opposé", "hypoténuse"], ["tan", "côté opposé", "côté adjacent"]]), bon = `${T[1]} ÷ ${T[2]}`;
      return { gros: `${T[0]}(angle) = ❓`, consigne: `Dans un triangle rectangle, que vaut le ${T[0] === "cos" ? "cosinus" : T[0] === "sin" ? "sinus" : "la tangente"} d'un angle aigu ?`, dire: `Dans un triangle rectangle, que vaut ${T[0] === "tan" ? "la tangente" : T[0] === "sin" ? "le sinus" : "le cosinus"} d'un angle aigu ?`,
        choix: qcm(bon, ["côté adjacent ÷ hypoténuse", "côté opposé ÷ hypoténuse", "côté opposé ÷ côté adjacent", "hypoténuse ÷ côté opposé"]), bonne: bon, explique: `Pour retenir : SOH CAH TOA. ${T[0]} = ${T[1]} ÷ ${T[2]}.` };
    },
    defi() { const i = rangCol(); if (i === 3) return this.gen(); const s = enfant.niveau_scolaire; enfant.niveau_scolaire = NIV_COL[i + 1]; try { return this.gen(); } finally { enfant.niveau_scolaire = s; } } },

  col_vitesse: { nom: "Vitesses et grandeurs", ico: "🚄", niveau: des("4E"), cat: "problemes", n: 6,
    gen() {
      const t = pick(["distance", "vitesse", "conversion", "duree"]);
      if (t === "distance") { const v = pick([60, 80, 90, 100, 120]), h = pick([0.5, 1.5, 2, 2.5, 3]), d = v * h, e = `Une voiture roule à ${v} km/h pendant ${String(h).replace(".", ",")} h. Quelle distance parcourt-elle ?`;
        return { gros: "🚗", consigne: e, dire: e, choix: choixNombres(d, [v, -v / 2, 10, -10], 1, 1000).map(x => ({ label: `${x.valeur} km`, valeur: x.valeur })), bonne: d, explique: `Distance = vitesse × temps = ${v} × ${String(h).replace(".", ",")} = ${d} km.` }; }
      if (t === "vitesse") { const h = pick([2, 3, 4]), v = pick([15, 20, 25, 50, 75]), d = v * h, e = `Un cycliste parcourt ${d} km en ${h} h. Quelle est sa vitesse moyenne ?`;
        return { gros: "🚴", consigne: e, dire: e, choix: choixNombres(v, [5, -5, 10, d - v], 1, 300).map(x => ({ label: `${x.valeur} km/h`, valeur: x.valeur })), bonne: v, explique: `Vitesse = distance ÷ temps = ${d} ÷ ${h} = ${v} km/h.` }; }
      if (t === "conversion") { const v = pick([36, 54, 72, 90, 108]), r = v / 3.6, e = `Convertis ${v} km/h en m/s.`;
        return { gros: `${v} km/h = ❓ m/s`, consigne: e, dire: e, choix: choixNombres(r, [5, -5, 10, -2], 1, 200).map(x => ({ label: `${x.valeur} m/s`, valeur: x.valeur })), bonne: r, explique: `${v} km/h, c'est ${v} 000 m en 3 600 s : on divise par 3,6. ${v} ÷ 3,6 = ${r} m/s.` }; }
      const [d, v] = pick([[45, 90], [90, 60], [135, 90], [150, 60], [180, 120], [45, 60]]), m = d / v * 60, e = `Un train parcourt ${d} km à ${v} km/h. Combien de minutes dure le trajet ?`;
      return { gros: "🚆", consigne: e, dire: e, choix: choixNombres(m, [15, -15, 30, 60], 1, 600).map(x => ({ label: `${x.valeur} min`, valeur: x.valeur })), bonne: m, explique: `Temps = distance ÷ vitesse = ${d} ÷ ${v} = ${String(d / v).replace(".", ",")} h, soit ${m} min.` };
    } },
});
