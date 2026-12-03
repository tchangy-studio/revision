// Révisions — la récré : mini-jeux débloqués quand l'objectif d'XP du jour est atteint (10 min), plus un bonus (15 min) quand les révisions du jour sont finies.
// Le temps est compté côté serveur (/api/recre/<enfant>/tic) pour que ça marche d'un appareil à l'autre ;
// il ne s'écoule que pendant un mini-jeu, écran allumé (pas dans le menu de la récré ni ailleurs dans l'appli).
// chaque mini-jeu commence par sa règle, affichée et lue (le temps de récré ne s'écoule pas pendant ce temps)
const MINIS = {
  memory: { nom: "Memory", ico: "🃏", jeu: miniMemory,
    regle: "Touche deux cartes pour les retourner. Si ce sont les mêmes images, elles restent ouvertes. Sinon, elles se cachent : souviens-toi bien où elles sont ! Retrouve toutes les paires." },
  simon: { nom: "Simon", ico: "🎹", jeu: miniSimon,
    regle: "Touche « C'est parti ». Les couleurs s'allument l'une après l'autre : regarde bien, puis touche-les dans le même ordre. À chaque tour, il y en a une de plus !" },
  etoiles: { nom: "Attrape-étoiles", ico: "🌟", jeu: miniEtoiles,
    regle: "Des étoiles tombent du ciel : touche-les vite pour les attraper ! Mais ne touche pas les nuages de pluie 🌧️ : ils font perdre des points. Tu as 30 secondes." },
  labyrinthe: { nom: "Labyrinthe", ico: "🌀", jeu: miniLabyrinthe,
    regle: "Aide la tortue 🐢 à trouver la pizza 🍕 ! Touche les flèches pour la faire avancer. Elle ne peut pas traverser les murs : cherche le bon chemin." },
  taquin: { nom: "Taquin", ico: "🧩", jeu: miniTaquin,
    regle: "Il y a une case vide. Touche une case juste à côté du trou pour la faire glisser. Remets toutes les cases dans l'ordre : 1, 2, 3… jusqu'à 8." },
  chemin: { nom: "Chemin des nombres", ico: "🐍", jeu: miniChemin,
    regle: "Pose ton doigt sur le 1 et glisse pour tracer un chemin : passe par le 2, puis le 3… jusqu'au dernier nombre. Le chemin doit passer par toutes les cases, une seule fois chacune ! Pour corriger, reviens en arrière avec ton doigt." },
};
let RECRE = null, recreTimer = null;
const grand = () => enfant && !["PS", "MS", "GS"].includes(enfant.niveau_scolaire);   // un peu plus dur pour les grands
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

async function pageRecre() {
  RECRE = await api(`/api/recre/${enfant.id}`);
  if (!RECRE.debloquee) {
    ecran.innerHTML = `<div class="fin carte"><div class="gros">🔒</div><h2>La récré n'est pas encore ouverte</h2>
      <p>Encore <b>${RECRE.objectif - RECRE.xp_quiz_jour} XP</b> de révisions aujourd'hui pour l'ouvrir !</p></div><div class="carte classement" id="mini-classement"></div>`;
    return majClassement();
  }
  if (RECRE.secondes_restantes <= 0) return recreFinie();
  ecran.innerHTML = `<div class="carte recre-tete">${RECRE.libre ? `${ico("infinity")} Récré illimitée (compte de test)` : `${ico("timer")} Récré : <b id="recre-reste">${mmss(RECRE.secondes_restantes)}</b> restantes aujourd'hui`}</div>
    <div class="grille jeux">${Object.entries(MINIS).map(([k, m]) => `<button class="carte jeu" data-m="${k}"><span class="ico">${m.ico}</span>${m.nom}</button>`).join("")}</div>
    <div class="carte classement" id="mini-classement"></div>`;
  ecran.querySelectorAll("[data-m]").forEach(b => b.onclick = () => nav(() => lancerMini(b.dataset.m), MINIS[b.dataset.m].nom));
  majClassement();
}

function lancerMini(k, sansRegle) {
  if (!RECRE || RECRE.secondes_restantes <= 0) return recreFinie();
  const m = MINIS[k];
  if (!sansRegle && m.regle) {
    const dit = `${m.nom}. ${m.regle}`;
    ecran.innerHTML = `<div class="carte regle"><div class="gros">${m.ico}</div><h2>${m.nom}</h2><p>${m.regle}</p>
      <p><button class="haut-parleur" id="rregle">${ico("volume-2")} Réécouter</button></p><p><button class="primaire" id="go">C'est parti ➜</button></p></div>`;
    dire(dit);
    $("#rregle").onclick = () => dire(dit);
    $("#go").onclick = () => { speechSynthesis.cancel(); lancerMini(k, true); };
    return;
  }
  ecran.innerHTML = `<div class="recre-barre"><span class="pastille-r">${RECRE.libre ? `${ico("infinity")} illimitée` : `${ico("timer")} <b id="recre-reste">${mmss(RECRE.secondes_restantes)}</b>`}</span></div><div id="recre-zone"></div>`;
  clearInterval(recreTimer);
  if (RECRE.libre) return MINIS[k].jeu($("#recre-zone"));   // compte de test : pas de chrono
  let accu = 0;
  recreTimer = setInterval(async () => {
    if (!document.getElementById("recre-zone")) { clearInterval(recreTimer); if (accu) api(`/api/recre/${enfant.id}/tic`, { secondes: accu }).catch(() => {}); return; }
    if (document.hidden) return;   // écran éteint ou appli en arrière-plan : le temps de récré ne s'écoule pas
    RECRE.secondes_restantes--; accu++;
    const r = $("#recre-reste"); if (r) r.textContent = mmss(RECRE.secondes_restantes);
    if (accu >= 15 || RECRE.secondes_restantes <= 0) {
      const s = accu; accu = 0;
      try { RECRE = await api(`/api/recre/${enfant.id}/tic`, { secondes: s }); } catch (e) {}
    }
    if (RECRE.secondes_restantes <= 0) { clearInterval(recreTimer); recreFinie(); }
  }, 1000);
  MINIS[k].jeu($("#recre-zone"));
}

function recreFinie() {
  if (RECRE && !RECRE.bonus_debloque && RECRE.bonus_minutes > 0) {   // il reste le bonus à gagner
    ecran.innerHTML = `<div class="fin carte"><div class="gros">⏳</div><h2>La récré est finie… pour l'instant !</h2>
      <p>Continue tes révisions jusqu'à <b>${RECRE.objectif_bonus} XP</b> (encore ${Math.max(0, RECRE.objectif_bonus - RECRE.xp_quiz_jour)} XP) et tu gagnes <b>${RECRE.bonus_minutes} minutes</b> de récré en plus !</p></div>`;
    return dire(`La récré est finie pour l'instant ! Continue tes révisions et tu gagnes ${RECRE.bonus_minutes} minutes de récré en plus !`);
  }
  ecran.innerHTML = `<div class="fin carte"><div class="gros">🛝</div><h2>La récré est finie pour aujourd'hui !</h2>
    <p>Tu as bien travaillé et bien joué. Maintenant, va jouer pour de vrai, et reviens demain !</p></div>`;
  dire("La récré est finie pour aujourd'hui ! Reviens demain !");
}
// ---------- étoiles et classement de la semaine (entre frères et sœurs ; les comptes de test n'y sont pas) ----------
const ETOILES = n => "⭐".repeat(n) + "☆".repeat(3 - n);
const UNITE = { memory: "coups", simon: "points", etoiles: "étoiles attrapées", labyrinthe: "secondes", taquin: "coups", chemin: "secondes" };
async function majClassement() {
  const el = $("#mini-classement"); if (!el) return;
  let r; try { r = await api(`/api/mini/${enfant.id}`); } catch (e) { return el.remove(); }
  if (!r.classement.length) return el.remove();
  const med = ["🥇", "🥈", "🥉"];
  el.innerHTML = `<h3>🏆 Classement de la semaine</h3>` + r.classement.map(x => {
    const rang = r.classement.filter(y => y.etoiles > x.etoiles).length;
    return `<div class="cl-ligne ${x.id === enfant.id ? "moi" : ""}"><span>${x.etoiles ? med[rang] || "" : ""} ${x.avatar} ${x.nom}</span><b>${x.etoiles} ⭐</b></div>`;
  }).join("") + (r.champion ? `<p class="cl-info">👑 Champion de la semaine dernière : <b>${r.champion.avatar} ${r.champion.nom}</b> <span class="nw">(${r.champion.etoiles} ⭐)</span></p>` : "")
    + `<p class="cl-info">Gagne jusqu'à 3 ⭐ à chaque partie. Le classement repart à zéro le lundi.</p>`;
}
// fin d'une partie : étoiles gagnées, record perso (chaque taille de grille a son propre record)
// 0.10.12 : fin de mini-jeu en carte posée par-dessus le plateau (étoiles, message, record, Rejouer) : tout tient à l'écran
async function finMini(zone, jeu, variante, etoiles, valeur, texte, rejouer) {
  document.querySelectorAll(".mini-fin").forEach(x => x.remove());
  const o = document.createElement("div"); o.className = "mini-fin";
  o.innerHTML = `<div class="carte mini-fin-c"><div class="mini-et">${ETOILES(etoiles)}</div>${texte ? `<b class="mini-txt">${texte}</b>` : ""}<div class="mini-rec"></div>
    <div class="mini-act">${rejouer ? `<button class="primaire" data-r="1">${ico("refresh-cw")} Rejouer</button>` : ""}<button class="secondaire" data-q="1">${ico("gamepad-2")} Autres jeux</button></div></div>`;
  document.body.appendChild(o);
  const fermer = () => o.remove();
  if (rejouer) o.querySelector("[data-r]").onclick = () => { fermer(); rejouer(); };
  o.querySelector("[data-q]").onclick = () => { fermer(); document.getElementById("retour").click(); };
  if (etoiles) pluie(["⭐", "🎉", "✨"], 14);
  if (texte) dire(texte);
  try {
    const r = await api(`/api/mini/${enfant.id}`, { jeu, variante: String(variante), etoiles, valeur });
    o.querySelector(".mini-rec").innerHTML = r.record ? `🏅 <b>Nouveau record !</b> ${valeur} ${UNITE[jeu]}` : r.premier ? "" : `<small>Ton record : ${r.meilleur} ${UNITE[jeu]}</small>`;
    if (r.record) setTimeout(() => dire("Nouveau record !"), 2500);
  } catch (e) {}
}
// la carte de fin disparaît si on quitte le jeu (bouton retour)
document.getElementById("retour").addEventListener("click", () => document.querySelectorAll(".mini-fin").forEach(x => x.remove()));

// ---------- Memory ----------
function miniMemory(zone) {
  const n = grand() ? 8 : 6, emo = melange(["🐢", "🍕", "🐉", "🦄", "⚡", "🐱", "🚀", "🌈", "🍦", "🎈", "🦊", "🐸"]).slice(0, n);
  const cartes = melange([...emo, ...emo]); let ouvertes = [], trouvees = 0, coups = 0, bloque = false;
  zone.innerHTML = `<p class="centre">Retrouve les paires ! <span class="pastille-r"><span id="mm-coups">0</span> coups</span></p><div class="memory" style="grid-template-columns:repeat(4,1fr)">${cartes.map((e, i) => `<button class="mm" data-i="${i}"><span>${e}</span></button>`).join("")}</div>`;
  zone.querySelectorAll(".mm").forEach(b => b.onclick = () => {
    if (bloque || b.classList.contains("ouverte")) return;
    b.classList.add("ouverte"); ouvertes.push(b);
    if (ouvertes.length < 2) return;
    coups++; $("#mm-coups").textContent = coups;
    const [a, c] = ouvertes; ouvertes = [];
    if (cartes[a.dataset.i] === cartes[c.dataset.i]) { a.classList.add("ok"); c.classList.add("ok"); if (++trouvees === n) finMini(zone, "memory", n, coups <= 1.6 * n ? 3 : coups <= 2.3 * n ? 2 : 1, coups, `Bravo, en ${coups} coups !`, () => miniMemory(zone)); }
    else { bloque = true; setTimeout(() => { a.classList.remove("ouverte"); c.classList.remove("ouverte"); bloque = false; }, 800); }
  });
}

// ---------- Simon ----------
// 0.10.13 : plateau circulaire façon borne d'arcade (4 quarts autour d'un moyeu qui donne le tour et « Regarde » / « À toi ! »)
function miniSimon(zone) {
  const pads = [["#ff4d5e", 262], ["#2ee59d", 330], ["#38bdf8", 392], ["#f5b700", 523]];
  let suite = [], pos = 0, ecoute = false, ctx;
  zone.innerHTML = `<p class="centre">Regarde, écoute, puis répète !</p>
    <div class="simon2">${pads.map((p, i) => `<button class="sq q${i}" data-i="${i}" style="--c:${p[0]}" aria-label="couleur ${i + 1}"></button>`).join("")}
      <div class="moyeu"><b id="sm-score">0</b><span id="sm-etat">Prêt ?</span></div></div>
    <p class="centre"><button class="primaire" id="sm-go">${ico("play")} C'est parti</button></p>`;
  const etat = (t, on) => { const e = $("#sm-etat"); if (e) { e.textContent = t; e.classList.toggle("a-toi", !!on); } };
  const son = i => { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = pads[i][1]; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.25, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .4); o.start(); o.stop(ctx.currentTime + .4); } catch (e) {} };
  const allume = i => { const b = zone.querySelector(`.sq[data-i="${i}"]`); if (!b) return; b.classList.add("on"); son(i); setTimeout(() => b.classList.remove("on"), 350); };
  const montrer = () => { ecoute = false; pos = 0; etat("Regarde"); suite.forEach((i, k) => setTimeout(() => allume(i), 600 * k + 500)); setTimeout(() => { ecoute = true; etat("À toi !", true); }, 600 * suite.length + 500); };
  const tour = () => { suite.push(rnd(0, 3)); montrer(); };
  $("#sm-go").onclick = () => { $("#sm-go").hidden = true; suite = []; $("#sm-score").textContent = 0; tour(); };
  zone.querySelectorAll(".sq").forEach(b => b.onclick = () => {
    if (!ecoute) return; const i = +b.dataset.i; allume(i);
    if (i !== suite[pos]) { ecoute = false; etat("Perdu"); const sc = suite.length - 1, g = grand(); finMini(zone, "simon", g ? "g" : "p", sc >= (g ? 8 : 6) ? 3 : sc >= (g ? 5 : 4) ? 2 : sc >= (g ? 2 : 1) ? 1 : 0, sc, `Perdu ! Ton score : ${sc}`, () => miniSimon(zone)); if (sc >= 5) pluie(["⭐"], 8); return; }
    if (++pos === suite.length) { $("#sm-score").textContent = suite.length; ecoute = false; etat("Bravo !"); setTimeout(tour, 700); }
  });
}

// ---------- Attrape-étoiles ----------
function miniEtoiles(zone) {
  let score = 0, fin = false, temps = 30;
  zone.innerHTML = `<p class="centre">Touche les étoiles ⭐, évite les nuages 🌧️ !</p><div class="hud"><span class="pastille-r">⭐ <b id="et-score">0</b></span><span class="pastille-r">${ico("timer")} <b id="et-t">30</b>&nbsp;s</span></div><div class="ciel" id="ciel"></div>`;
  const ciel = $("#ciel");
  const chrono = setInterval(() => { if (!document.body.contains(ciel)) return clearInterval(chrono); temps--; $("#et-t").textContent = temps; if (temps <= 0) { clearInterval(chrono); fin = true; ciel.innerHTML = ""; const g = grand(); finMini(zone, "etoiles", g ? "g" : "p", score >= (g ? 25 : 18) ? 3 : score >= (g ? 15 : 10) ? 2 : score >= (g ? 5 : 3) ? 1 : 0, score, `Fini ! ${score} étoiles attrapées !`, () => miniEtoiles(zone)); } }, 1000);
  const tombe = () => {
    if (fin || !document.body.contains(ciel)) return;
    const mauvais = Math.random() < 0.2, d = document.createElement("button");
    d.className = "tombe"; d.textContent = mauvais ? "🌧️" : pick(["⭐", "🌟", "✨"]);
    d.style.left = rnd(2, 86) + "%"; d.style.animationDuration = (grand() ? rnd(20, 32) : rnd(28, 42)) / 10 + "s";
    d.onpointerdown = () => { if (d.dataset.fait) return; d.dataset.fait = 1; score += mauvais ? -2 : 1; score = Math.max(0, score); $("#et-score").textContent = score; d.textContent = mauvais ? "💦" : "💥"; setTimeout(() => d.remove(), 200); };
    d.addEventListener("animationend", () => d.remove()); ciel.appendChild(d);
    setTimeout(tombe, grand() ? rnd(350, 700) : rnd(550, 950));
  };
  tombe();
}

// ---------- Labyrinthe ----------
function miniLabyrinthe(zone) {
  const N = grand() ? 11 : 7, mur = Array.from({ length: N }, () => Array.from({ length: N }, () => [1, 1, 1, 1])); // haut droite bas gauche
  const vu = Array.from({ length: N }, () => Array(N).fill(false)), pile = [[0, 0]]; vu[0][0] = true;
  const D = [[-1, 0, 0, 2], [0, 1, 1, 3], [1, 0, 2, 0], [0, -1, 3, 1]];
  while (pile.length) {
    const [y, x] = pile[pile.length - 1], v = melange(D).filter(([dy, dx]) => { const a = y + dy, b = x + dx; return a >= 0 && b >= 0 && a < N && b < N && !vu[a][b]; });
    if (!v.length) { pile.pop(); continue; }
    const [dy, dx, m, o] = v[0], a = y + dy, b = x + dx; mur[y][x][m] = 0; mur[a][b][o] = 0; vu[a][b] = true; pile.push([a, b]);
  }
  let py = 0, px = 0; const t0 = Date.now();
  const dessin = () => {
    zone.querySelector(".laby").innerHTML = mur.map((l, y) => l.map((m, x) => `<div class="case" style="border-width:${m.map(w => w ? "3px" : "0").join(" ")}">${y === py && x === px ? "🐢" : y === N - 1 && x === N - 1 ? "🍕" : ""}</div>`).join("")).join("");
  };
  zone.innerHTML = `<p class="centre">Amène la tortue jusqu'à la pizza !</p><div class="laby" style="grid-template-columns:repeat(${N},1fr)"></div>
    <div class="fleches"><span></span><button data-d="0" aria-label="haut">${ico("arrow-up")}</button><span></span><button data-d="3" aria-label="gauche">${ico("arrow-left")}</button><button data-d="2" aria-label="bas">${ico("arrow-down")}</button><button data-d="1" aria-label="droite">${ico("arrow-right")}</button></div>`;
  const bouge = d => {
    if (mur[py][px][d]) return; py += D[d][0]; px += D[d][1]; dessin();
    if (py === N - 1 && px === N - 1) { const s = Math.round((Date.now() - t0) / 1000); finMini(zone, "labyrinthe", N, s <= N * 4 ? 3 : s <= N * 8 ? 2 : 1, s, `Miam, la tortue a trouvé la pizza en ${s} secondes !`, () => miniLabyrinthe(zone)); }
  };
  zone.querySelectorAll("[data-d]").forEach(b => b.onclick = () => bouge(+b.dataset.d));
  const touches = e => { if (!document.body.contains(zone)) return document.removeEventListener("keydown", touches); const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key]; if (d !== undefined) { e.preventDefault(); bouge(d); } };
  document.addEventListener("keydown", touches);
  dessin();
}

// ---------- Taquin ----------
// 0.10.13 : tuiles 3D qui glissent (transition) et deviennent vertes quand elles sont à leur place
function miniTaquin(zone) {
  const T = 3, but = [1, 2, 3, 4, 5, 6, 7, 8, 0], emo = grand() ? null : ["", "🐢", "🍕", "🐉", "🦄", "⚡", "🐱", "🚀", "🌈"];
  let g = but.slice(), vide = 8, coups = 0, fini = false;
  const voisins = v => [v - T, v + T, v % T ? v - 1 : -1, v % T < T - 1 ? v + 1 : -1].filter(x => x >= 0 && x < T * T);
  for (let k = 0, prec = -1; k < (grand() ? 80 : 30); k++) { const c = pick(voisins(vide).filter(x => x !== prec)); prec = vide; [g[vide], g[c]] = [g[c], g[vide]]; vide = c; }
  zone.innerHTML = `<p class="centre">Remets les cases dans l'ordre de 1 à 8 ! <span class="pastille-r"><span id="tq-coups">0</span> coups</span></p>
    <div class="taquin2">${[1, 2, 3, 4, 5, 6, 7, 8].map(v => `<button class="tq2" data-v="${v}">${emo ? `<span class="tq-e">${emo[v]}</span><small>${v}</small>` : v}</button>`).join("")}</div>`;
  const placer = () => zone.querySelectorAll(".tq2").forEach(b => {
    const i = g.indexOf(+b.dataset.v); b.style.setProperty("--x", i % T); b.style.setProperty("--y", Math.floor(i / T));
    b.classList.toggle("bien", but[i] === +b.dataset.v);
  });
  zone.querySelectorAll(".tq2").forEach(b => b.onclick = () => {
    if (fini) return; const i = g.indexOf(+b.dataset.v); if (!voisins(vide).includes(i)) { b.classList.add("non"); setTimeout(() => b.classList.remove("non"), 250); return; }
    [g[vide], g[i]] = [g[i], g[vide]]; vide = i; coups++; $("#tq-coups").textContent = coups; placer();
    if (g.every((v, k) => v === but[k])) { fini = true; const gr = grand(); setTimeout(() => finMini(zone, "taquin", gr ? "g" : "p", coups <= (gr ? 60 : 40) ? 3 : coups <= (gr ? 150 : 90) ? 2 : 1, coups, `Bravo, rangé en ${coups} coups !`, () => miniTaquin(zone)), 350); }
  });
  placer();
}

// ---------- Chemin des nombres ----------
// Un chemin unique passe par toutes les cases ; on le fabrique au hasard (serpentin puis « backbite »),
// puis on pose quelques numéros dessus. L'enfant trace du 1 au dernier numéro en remplissant toute la grille.
function miniChemin(zone) {
  const niv = enfant ? enfant.niveau_scolaire : "CE2";
  const N = ["PS", "MS", "GS"].includes(niv) ? 4 : ["CP", "CE1"].includes(niv) ? 5 : 6;
  const K = N === 4 ? 4 : N === 5 ? 6 : 8;                       // nombre de numéros posés
  const id = (y, x) => y * N + x, yx = c => [Math.floor(c / N), c % N];
  const voisins = c => { const [y, x] = yx(c); return [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N).map(([a, b]) => id(a, b)); };
  // 1) chemin hamiltonien au hasard
  let ch = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) ch.push(id(y, y % 2 ? N - 1 - x : x));
  for (let k = 0; k < 30 * N * N; k++) {
    if (Math.random() < .5) ch.reverse();
    const v = pick(voisins(ch[0])), i = ch.indexOf(v);
    if (i > 1) ch = ch.slice(0, i).reverse().concat(ch.slice(i));
  }
  // 2) numéros : début, fin, et des étapes à peu près régulières
  const nums = {}; const pas = (ch.length - 1) / (K - 1);
  for (let n = 0; n < K; n++) nums[ch[Math.round(n * pas)]] = n + 1;
  // 3) jeu
  let trace = [], debut = null;
  zone.innerHTML = `<p class="centre">Relie les nombres de 1 à ${K} en passant par <b>toutes</b> les cases !</p>
    <div class="chemin"><svg id="ch-svg" viewBox="0 0 ${N} ${N}"></svg></div>
    <p class="centre"><button class="secondaire" id="ch-annule">${ico("undo-2")} Annuler</button><button class="secondaire" id="ch-raz">${ico("trash-2")} Effacer</button></p>`;
  const svg = $("#ch-svg");
  const centre = c => { const [y, x] = yx(c); return `${x + .5},${y + .5}`; };
  const attendu = () => { let n = 1; trace.forEach(c => { if (nums[c] === n) n++; }); return n; };
  const dessin = () => {
    let s = "";
    for (let c = 0; c < N * N; c++) { const [y, x] = yx(c); s += `<rect x="${x + .03}" y="${y + .03}" width=".94" height=".94" rx=".12" class="${trace.includes(c) ? "ch-on" : "ch-off"}"/>`; }
    if (trace.length) s += `<polyline points="${trace.map(centre).join(" ")}" class="ch-ligne"/>`;
    if (trace.length === 1) { const [y, x] = yx(trace[0]); s += `<circle cx="${x + .5}" cy="${y + .5}" r=".2" fill="var(--vert)"/>`; }
    for (const [c, n] of Object.entries(nums)) { const [y, x] = yx(+c); s += `<circle cx="${x + .5}" cy="${y + .5}" r=".34" class="ch-num ${trace.includes(+c) ? "fait" : ""}"/><text x="${x + .5}" y="${y + .62}" class="ch-txt">${n}</text>`; }
    svg.innerHTML = s;
  };
  const gagne = () => trace.length === N * N && attendu() === K + 1;
  const ajoute = c => {
    const fin = trace[trace.length - 1];
    if (c === fin) return;
    if (trace.length > 1 && c === trace[trace.length - 2]) { trace.pop(); return dessin(); }     // on revient en arrière
    const i = trace.indexOf(c); if (i >= 0) { trace = trace.slice(0, i + 1); return dessin(); }   // on retouche le chemin : on coupe là
    if (!voisins(fin).includes(c)) return;
    if (nums[c] && nums[c] !== attendu()) return;            // pas le bon numéro
    if (attendu() > K) return;                                // le dernier numéro est déjà atteint
    trace.push(c); dessin();
    if (!debut) debut = Date.now();
    if (gagne()) { suivre = false; const s = Math.round((Date.now() - debut) / 1000); finMini(zone, "chemin", N, s <= 1.5 * N * N ? 3 : s <= 3 * N * N ? 2 : 1, s, `Bravo, grille remplie en ${s} secondes !`, () => miniChemin(zone)); }
    else if (attendu() > K) dire("Il reste des cases vides ! Reviens en arrière et passe partout.");
  };
  const caseSous = e => { const r = svg.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); return x >= 0 && y >= 0 && x < N && y < N ? id(y, x) : null; };
  let suivre = false;
  svg.onpointerdown = e => {
    const c = caseSous(e); if (c === null || gagne()) return;
    if (!trace.length) { if (nums[c] !== 1) return dire("Commence sur le 1 !"); trace = [c]; dessin(); }
    else ajoute(c);
    suivre = true; svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = e => { if (!suivre) return; const c = caseSous(e); if (c !== null) ajoute(c); };
  svg.onpointerup = svg.onpointercancel = () => suivre = false;
  $("#ch-annule").onclick = () => { if (!gagne()) { trace.pop(); dessin(); } };
  $("#ch-raz").onclick = () => { if (!gagne()) { trace = []; dessin(); } };
  dessin();
}
