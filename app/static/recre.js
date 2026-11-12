// Révisions — la récré : mini-jeux débloqués quand l'objectif d'XP du jour est atteint (10 min), plus un bonus (15 min) quand les révisions du jour sont finies.
// Le temps est compté côté serveur (/api/recre/<enfant>/tic) pour que ça marche d'un appareil à l'autre ;
// il ne s'écoule que pendant un mini-jeu, écran allumé (pas dans le menu de la récré ni ailleurs dans l'appli).
// chaque mini-jeu commence par sa règle, affichée et lue (le temps de récré ne s'écoule pas pendant ce temps)
const MINIS = {
  memory: { nom: "Memory", ico: "🃏", jeu: miniMemory,
    regle: "Touche deux cartes pour les retourner. Si ce sont les mêmes images, elles restent ouvertes. Sinon, elles se cachent : souviens-toi bien où elles sont ! Retrouve toutes les paires." },
  simon: { nom: "Simon", ico: "🎹", jeu: miniSimon,
    regle: "Touche Commencer. Les couleurs s'allument l'une après l'autre : regarde bien, puis touche-les dans le même ordre. À chaque tour, il y en a une de plus !" },
  etoiles: { nom: "Attrape-étoiles", ico: "🌟", jeu: miniEtoiles,
    regle: "Des étoiles tombent du ciel : touche-les vite pour les attraper ! Mais ne touche pas les nuages de pluie 🌧️ : ils font perdre des points. Tu as 30 secondes." },
  labyrinthe: { nom: "Labyrinthe", ico: "🌀", jeu: miniLabyrinthe,
    regle: "Aide la tortue 🐢 à trouver la pizza 🍕 ! Touche les flèches pour la faire avancer. Elle ne peut pas traverser les murs : cherche le bon chemin." },
  taquin: { nom: "Taquin", ico: "🧩", jeu: miniTaquin,
    regle: "Il y a une case vide. Touche une case juste à côté du trou pour la faire glisser. Remets toutes les cases dans l'ordre : 1, 2, 3… jusqu'à 8." },
};
let RECRE = null, recreTimer = null;
const grand = () => enfant && !["PS", "MS", "GS"].includes(enfant.niveau_scolaire);   // un peu plus dur pour les grands
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

async function pageRecre() {
  RECRE = await api(`/api/recre/${enfant.id}`);
  if (!RECRE.debloquee) {
    ecran.innerHTML = `<div class="fin carte"><div class="gros">🔒</div><h2>La récré n'est pas encore ouverte</h2>
      <p>Encore <b>${RECRE.objectif - RECRE.xp_quiz_jour} XP</b> de révisions aujourd'hui pour l'ouvrir !</p></div>`;
    return;
  }
  if (RECRE.secondes_restantes <= 0) return recreFinie();
  ecran.innerHTML = `<div class="carte recre-tete">⏱️ Récré : <b id="recre-reste">${mmss(RECRE.secondes_restantes)}</b> restantes aujourd'hui</div>
    <div class="grille jeux">${Object.entries(MINIS).map(([k, m]) => `<button class="carte jeu" data-m="${k}"><span class="ico">${m.ico}</span>${m.nom}</button>`).join("")}</div>`;
  ecran.querySelectorAll("[data-m]").forEach(b => b.onclick = () => nav(() => lancerMini(b.dataset.m), MINIS[b.dataset.m].nom));
}

function lancerMini(k, sansRegle) {
  if (!RECRE || RECRE.secondes_restantes <= 0) return recreFinie();
  const m = MINIS[k];
  if (!sansRegle && m.regle) {
    const dit = `${m.nom}. ${m.regle}`;
    ecran.innerHTML = `<div class="carte regle"><div class="gros">${m.ico}</div><h2>${m.nom}</h2><p>${m.regle}</p>
      <p><button class="haut-parleur" id="rregle">🔊 Réécouter</button></p><p><button class="primaire" id="go">C'est parti ➜</button></p></div>`;
    dire(dit);
    $("#rregle").onclick = () => dire(dit);
    $("#go").onclick = () => { speechSynthesis.cancel(); lancerMini(k, true); };
    return;
  }
  ecran.innerHTML = `<div class="recre-barre">⏱️ <b id="recre-reste">${mmss(RECRE.secondes_restantes)}</b></div><div id="recre-zone"></div>`;
  clearInterval(recreTimer);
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
const bravoMini = (zone, texte, rejouer) => {
  pluie(["⭐", "🎉", "✨"], 14); dire(texte);
  const p = document.createElement("p"); p.className = "centre";
  p.innerHTML = `<b style="font-size:1.4rem">${texte}</b><br><button class="primaire">🔁 Rejouer</button>`;
  p.querySelector("button").onclick = rejouer; zone.appendChild(p);
};

// ---------- Memory ----------
function miniMemory(zone) {
  const n = grand() ? 8 : 6, emo = melange(["🐢", "🍕", "🐉", "🦄", "⚡", "🐱", "🚀", "🌈", "🍦", "🎈", "🦊", "🐸"]).slice(0, n);
  const cartes = melange([...emo, ...emo]); let ouvertes = [], trouvees = 0, coups = 0, bloque = false;
  zone.innerHTML = `<p class="centre">Retrouve les paires ! <span id="mm-coups">0</span> coups</p><div class="memory" style="grid-template-columns:repeat(4,1fr)">${cartes.map((e, i) => `<button class="mm" data-i="${i}"><span>${e}</span></button>`).join("")}</div>`;
  zone.querySelectorAll(".mm").forEach(b => b.onclick = () => {
    if (bloque || b.classList.contains("ouverte")) return;
    b.classList.add("ouverte"); ouvertes.push(b);
    if (ouvertes.length < 2) return;
    coups++; $("#mm-coups").textContent = coups;
    const [a, c] = ouvertes; ouvertes = [];
    if (cartes[a.dataset.i] === cartes[c.dataset.i]) { a.classList.add("ok"); c.classList.add("ok"); if (++trouvees === n) bravoMini(zone, `Bravo, en ${coups} coups !`, () => miniMemory(zone)); }
    else { bloque = true; setTimeout(() => { a.classList.remove("ouverte"); c.classList.remove("ouverte"); bloque = false; }, 800); }
  });
}

// ---------- Simon ----------
function miniSimon(zone) {
  const pads = [["#ff5c5c", 262], ["#3ddc84", 330], ["#4cc9f0", 392], ["#ffd23f", 523]];
  let suite = [], pos = 0, ecoute = false, ctx;
  zone.innerHTML = `<p class="centre">Regarde, écoute, puis répète ! Score : <b id="sm-score">0</b></p>
    <div class="simon">${pads.map((p, i) => `<button class="sm" data-i="${i}" style="background:${p[0]}"></button>`).join("")}</div>
    <p class="centre"><button class="primaire" id="sm-go">▶ Commencer</button></p>`;
  const son = i => { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = pads[i][1]; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.25, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .4); o.start(); o.stop(ctx.currentTime + .4); } catch (e) {} };
  const allume = i => { const b = zone.querySelector(`.sm[data-i="${i}"]`); if (!b) return; b.classList.add("on"); son(i); setTimeout(() => b.classList.remove("on"), 350); };
  const montrer = () => { ecoute = false; pos = 0; suite.forEach((i, k) => setTimeout(() => allume(i), 600 * k + 500)); setTimeout(() => ecoute = true, 600 * suite.length + 500); };
  const tour = () => { suite.push(rnd(0, 3)); montrer(); };
  $("#sm-go").onclick = () => { $("#sm-go").hidden = true; suite = []; $("#sm-score").textContent = 0; tour(); };
  zone.querySelectorAll(".sm").forEach(b => b.onclick = () => {
    if (!ecoute) return; const i = +b.dataset.i; allume(i);
    if (i !== suite[pos]) { ecoute = false; const sc = suite.length - 1; dire(`Perdu ! Ton score : ${sc}`); $("#sm-go").hidden = false; $("#sm-go").textContent = "🔁 Rejouer"; if (sc >= 5) pluie(["⭐"], 8); return; }
    if (++pos === suite.length) { $("#sm-score").textContent = suite.length; ecoute = false; setTimeout(tour, 700); }
  });
}

// ---------- Attrape-étoiles ----------
function miniEtoiles(zone) {
  let score = 0, fin = false, temps = 30;
  zone.innerHTML = `<p class="centre">Touche les étoiles ⭐, évite les nuages 🌧️ ! Score <b id="et-score">0</b> · <b id="et-t">30</b> s</p><div class="ciel" id="ciel"></div>`;
  const ciel = $("#ciel");
  const chrono = setInterval(() => { if (!document.body.contains(ciel)) return clearInterval(chrono); temps--; $("#et-t").textContent = temps; if (temps <= 0) { clearInterval(chrono); fin = true; ciel.innerHTML = ""; bravoMini(zone, `Fini ! ${score} étoiles attrapées !`, () => miniEtoiles(zone)); } }, 1000);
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
  let py = 0, px = 0;
  const dessin = () => {
    zone.querySelector(".laby").innerHTML = mur.map((l, y) => l.map((m, x) => `<div class="case" style="border-width:${m.map(w => w ? "3px" : "0").join(" ")}">${y === py && x === px ? "🐢" : y === N - 1 && x === N - 1 ? "🍕" : ""}</div>`).join("")).join("");
  };
  zone.innerHTML = `<p class="centre">Amène la tortue jusqu'à la pizza !</p><div class="laby" style="grid-template-columns:repeat(${N},1fr)"></div>
    <div class="fleches"><span></span><button data-d="0">⬆️</button><span></span><button data-d="3">⬅️</button><button data-d="2">⬇️</button><button data-d="1">➡️</button></div>`;
  const bouge = d => {
    if (mur[py][px][d]) return; py += D[d][0]; px += D[d][1]; dessin();
    if (py === N - 1 && px === N - 1) bravoMini(zone, "Miam, la tortue a trouvé la pizza !", () => miniLabyrinthe(zone));
  };
  zone.querySelectorAll("[data-d]").forEach(b => b.onclick = () => bouge(+b.dataset.d));
  const touches = e => { if (!document.body.contains(zone)) return document.removeEventListener("keydown", touches); const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key]; if (d !== undefined) { e.preventDefault(); bouge(d); } };
  document.addEventListener("keydown", touches);
  dessin();
}

// ---------- Taquin ----------
function miniTaquin(zone) {
  const T = 3, but = [1, 2, 3, 4, 5, 6, 7, 8, 0], emo = grand() ? null : ["", "🐢", "🍕", "🐉", "🦄", "⚡", "🐱", "🚀", "🌈"];
  let g = but.slice(), vide = 8, coups = 0;
  const voisins = v => [v - T, v + T, v % T ? v - 1 : -1, v % T < T - 1 ? v + 1 : -1].filter(x => x >= 0 && x < T * T);
  for (let k = 0, prec = -1; k < (grand() ? 80 : 30); k++) { const c = pick(voisins(vide).filter(x => x !== prec)); prec = vide; [g[vide], g[c]] = [g[c], g[vide]]; vide = c; }
  const dessin = () => {
    zone.querySelector(".taquin").innerHTML = g.map((v, i) => `<button class="tq ${v ? "" : "vide"}" data-i="${i}">${v ? (emo ? `${emo[v]}<small>${v}</small>` : v) : ""}</button>`).join("");
    zone.querySelectorAll(".tq").forEach(b => b.onclick = () => {
      const i = +b.dataset.i; if (!voisins(vide).includes(i)) return;
      [g[vide], g[i]] = [g[i], g[vide]]; vide = i; coups++; $("#tq-coups").textContent = coups; dessin();
      if (g.every((v, k) => v === but[k])) bravoMini(zone, `Bravo, rangé en ${coups} coups !`, () => miniTaquin(zone));
    });
  };
  zone.innerHTML = `<p class="centre">Remets les cases dans l'ordre de 1 à 8 ! <span id="tq-coups">0</span> coups</p><div class="taquin"></div>`;
  dessin();
}
