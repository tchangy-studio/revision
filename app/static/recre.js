// Révisions — la récré : mini-jeux débloqués quand l'objectif d'XP du jour est atteint (10 min), plus un bonus (15 min) quand les révisions du jour sont finies.
// Le temps est compté côté serveur (/api/recre/<enfant>/tic) pour que ça marche d'un appareil à l'autre ;
// il ne s'écoule que pendant un mini-jeu, écran allumé (pas dans le menu de la récré ni ailleurs dans l'appli).
// chaque mini-jeu commence par sa règle, affichée et lue (le temps de récré ne s'écoule pas pendant ce temps)
// 0.10.15 : icônes illustrées des mini-jeux et images des cartes (app/static/img/recre), chemin relatif au script
const IMGR = (document.querySelector('script[src*="recre.js"]') ? document.querySelector('script[src*="recre.js"]').getAttribute("src") : "/static/recre.js").replace(/recre\.js.*$/, "") + "img/recre/";
const imgR = (nom, cls = "") => `<img class="${cls}" src="${IMGR}${nom}.webp" alt="" draggable="false">`;
const MINIS = {
  memory: { nom: "Memory", ico: "🃏", jeu: miniMemory,
    regle: "Touche deux cartes pour les retourner. Si ce sont les mêmes images, elles restent ouvertes. Sinon, elles se cachent : souviens-toi bien où elles sont ! Retrouve toutes les paires." },
  simon: { nom: "Simon", ico: "🎹", jeu: miniSimon,
    regle: "Touche « C'est parti ». Les couleurs s'allument l'une après l'autre : regarde bien, puis touche-les dans le même ordre. À chaque tour, il y en a une de plus !" },
  etoiles: { nom: "Attrape-étoiles", ico: "🌟", jeu: miniEtoiles,
    regle: "Des étoiles sont lancées dans le ciel : glisse ton doigt dessus pour les trancher ! Plusieurs d'un seul coup, c'est un combo. Mais ne tranche pas les nuages de pluie 🌧️ : ils font perdre des points. Tu as 30 secondes." },
  labyrinthe: { nom: "Labyrinthe", ico: "🌀", jeu: miniLabyrinthe,
    regle: "Aide la tortue 🐢 à trouver la pizza 🍕 ! Touche les flèches pour la faire avancer. Elle ne peut pas traverser les murs : cherche le bon chemin." },
  taquin: { nom: "Taquin", ico: "🧩", jeu: miniTaquin,
    regle: "Il y a une case vide. Touche une case juste à côté du trou pour la faire glisser. Remets toutes les cases dans l'ordre : 1, 2, 3… jusqu'à 8." },
  morpion: { nom: "Morpion", ico: "⭕", jeu: miniMorpion,
    regle: "Aligne 3 croix avant l'ordi : en ligne, en colonne ou en diagonale ! Toi tu as les croix, l'ordi a les ronds. Choisis ton adversaire : Facile, Moyen ou Imbattable (lui, tu ne peux faire que match nul… essaie !)." },
  casse: { nom: "Casse-briques", ico: "🧱", jeu: miniCasse,
    regle: "Glisse ton doigt n'importe où sur le jeu pour bouger la raquette. Touche l'écran pour lancer la balle et casse toutes les briques ! Attrape les capsules qui tombent : raquette géante, balles en plus ou balle au ralenti. Tu as 3 vies." },
  chemin: { nom: "Chemin des nombres", ico: "🐍", jeu: miniChemin,
    regle: "Pose ton doigt sur le 1 et glisse pour tracer un chemin : passe par le 2, puis le 3… jusqu'au dernier nombre. Le chemin doit passer par toutes les cases, une seule fois chacune ! Pour corriger, reviens en arrière avec ton doigt." },
};
let RECRE = null, recreTimer = null;
const grand = () => enfant && !["PS", "MS", "GS"].includes(enfant.niveau_scolaire);   // un peu plus dur pour les grands
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

async function pageRecre() {
  titre.innerHTML = imgR("recre", "titre-ico") + "<span>La récré</span>";
  RECRE = await api(`/api/recre/${enfant.id}`);
  if (!RECRE.debloquee) {
    ecran.innerHTML = `<div class="fin carte"><div class="gros">🔒</div><h2>La récré n'est pas encore ouverte</h2>
      <p>Encore <b>${RECRE.objectif - RECRE.xp_quiz_jour} XP</b> de révisions aujourd'hui pour l'ouvrir !</p></div><div class="carte classement" id="mini-classement"></div>`;
    return majClassement();
  }
  if (RECRE.secondes_restantes <= 0) return recreFinie();
  ecran.innerHTML = `<div class="carte recre-tete">${RECRE.libre ? `${ico("infinity")} Récré illimitée (compte de test)` : `${ico("timer")} Récré : <b id="recre-reste">${mmss(RECRE.secondes_restantes)}</b> restantes aujourd'hui`}</div>
    <div class="grille jeux jeux-recre">${Object.entries(MINIS).map(([k, m]) => `<button class="carte jeu" data-m="${k}">${imgR(k, "jeu-img")}<span>${m.nom}</span></button>`).join("")}</div>
    <div class="carte classement" id="mini-classement"></div>`;
  ecran.querySelectorAll("[data-m]").forEach(b => b.onclick = () => nav(() => lancerMini(b.dataset.m), MINIS[b.dataset.m].nom));
  majClassement();
}

function lancerMini(k, sansRegle) {
  if (!RECRE || RECRE.secondes_restantes <= 0) return recreFinie();
  const m = MINIS[k]; titre.innerHTML = imgR(k, "titre-ico") + `<span>${m.nom}</span>`;
  if (!sansRegle && m.regle) {
    const dit = `${m.nom}. ${m.regle}`;
    ecran.innerHTML = `<div class="carte regle">${imgR(k, "regle-img")}<h2>${m.nom}</h2><p>${m.regle}</p>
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
const UNITE = { memory: "coups", simon: "points", etoiles: "étoiles attrapées", labyrinthe: "secondes", taquin: "coups", chemin: "secondes", casse: "points", morpion: "victoires d'affilée" };
async function majClassement() {
  const el = $("#mini-classement"); if (!el) return;
  let r; try { r = await api(`/api/mini/${enfant.id}`); } catch (e) { return el.remove(); }
  if (!r.classement.length) return el.remove();
  const med = ["🥇", "🥈", "🥉"];
  el.innerHTML = `<h3>🏆 Classement de la semaine</h3>` + r.classement.map(x => {
    const rang = r.classement.filter(y => y.etoiles > x.etoiles).length;
    return `<div class="cl-ligne ${x.id === enfant.id ? "moi" : ""}"><span>${x.etoiles ? med[rang] || "" : ""} ${avImg(x.avatar)} ${echapNom(x.nom)}</span><b>${x.etoiles} ⭐</b></div>`;
  }).join("") + (r.champion ? `<p class="cl-info">👑 Champion de la semaine dernière : <b>${avImg(r.champion.avatar)} ${echapNom(r.champion.nom)}</b> <span class="nw">(${r.champion.etoiles} ⭐)</span></p>` : "")
    + `<p class="cl-info">Gagne jusqu'à 3 ⭐ à chaque partie. Le classement repart à zéro le lundi.</p>`;
}
// fin d'une partie : étoiles gagnées, record perso (chaque taille de grille a son propre record)
// 0.10.12 : fin de mini-jeu en carte posée par-dessus le plateau (étoiles, message, record, Rejouer) : tout tient à l'écran
async function finMini(zone, jeu, variante, etoiles, valeur, texte, rejouer) {
  document.querySelectorAll(".mini-fin").forEach(x => x.remove());
  const o = document.createElement("div"); o.className = "mini-fin";
  o.innerHTML = `<div class="carte mini-fin-c"><div class="mini-et">${ETOILES(etoiles)}</div>${texte ? `<b class="mini-txt">${texte}</b>` : ""}<div class="mini-rec"></div>
    <div class="mini-act"><button class="primaire" data-q="1">${ico("gamepad-2")} Changer de jeu</button>${rejouer ? `<button class="discret" data-r="1">${ico("refresh-cw")} Rejouer</button>` : ""}</div></div>`;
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

// ---------- effets communs (0.10.14) ----------
// éclats de particules et texte flottant (+1, −2…) posés en position fixe au-dessus d'un élément
function eclats(el, coul, n = 10) {
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let k = 0; k < n; k++) {
    const s = document.createElement("i"), a = Math.PI * 2 * k / n + Math.random() * .6, d = rnd(28, 70);
    s.className = "eclat"; s.style.cssText = `left:${cx}px;top:${cy}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;background:${pick(coul)}`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 650);
  }
}
function flotte(el, txt, cls = "") {
  const r = el.getBoundingClientRect(), s = document.createElement("b");
  s.className = "flotte " + cls; s.textContent = txt; s.style.left = r.left + r.width / 2 + "px"; s.style.top = r.top + r.height / 2 + "px";
  document.body.appendChild(s); setTimeout(() => s.remove(), 850);
}
const relance = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

// ---------- Memory ----------
// 0.10.14 : vraies cartes 3D (dos étoilé), paire trouvée qui rebondit avec des éclats, badge « Combo ×N » sur les paires d'affilée
function miniMemory(zone) {
  const n = grand() ? 8 : 6, emo = melange(["tortue", "pizza", "dragon", "couronne", "eclair", "chat", "fusee", "arc", "glace", "ballon", "renard", "grenouille"]).slice(0, n);
  const cartes = melange([...emo, ...emo]); let ouvertes = [], trouvees = 0, coups = 0, bloque = false, combo = 0;
  zone.innerHTML = `<p class="centre mm-haut">Retrouve les paires ! <span class="pastille-r"><span id="mm-coups">0</span> coups</span><span class="combo" id="mm-combo" hidden></span></p>
    <div class="memory" style="grid-template-columns:repeat(4,1fr)">${cartes.map((e, i) => `<button class="mm" data-i="${i}" aria-label="carte"><span class="mm-in"><span class="mm-dos">${ico("star")}</span><span class="mm-face">${imgR(e)}</span></span></button>`).join("")}</div>`;
  const badge = $("#mm-combo");
  zone.querySelectorAll(".mm").forEach(b => b.onclick = () => {
    if (bloque || b.classList.contains("ouverte")) return;
    b.classList.add("ouverte"); ouvertes.push(b);
    if (ouvertes.length < 2) return;
    coups++; $("#mm-coups").textContent = coups;
    const [a, c] = ouvertes; ouvertes = [];
    if (cartes[a.dataset.i] === cartes[c.dataset.i]) {
      combo++; setTimeout(() => { a.classList.add("ok"); c.classList.add("ok"); [a, c].forEach(x => eclats(x, ["#2ee59d", "#f5b700", "#38bdf8", "#ff7ad9"], 8)); }, 380);
      if (combo >= 2) { badge.textContent = `Combo ×${combo} !`; badge.hidden = false; relance(badge, "pop"); }
      if (++trouvees === n) setTimeout(() => finMini(zone, "memory", n, coups <= 1.6 * n ? 3 : coups <= 2.3 * n ? 2 : 1, coups, `Bravo, en ${coups} coups !`, () => miniMemory(zone)), 900);
    }
    else { combo = 0; badge.hidden = true; bloque = true; setTimeout(() => { a.classList.remove("ouverte"); c.classList.remove("ouverte"); bloque = false; }, 900); }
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
// 0.10.20 : façon « Fruit Ninja » — les étoiles sont lancées en cloche depuis le bas, on les tranche d'un glissé de doigt
// (lame lumineuse), elles se coupent en deux avec des éclats ; plusieurs d'un coup = combo ; trancher un nuage = −2 et l'écran tremble.
function miniEtoiles(zone) {
  const g = grand();
  zone.innerHTML = `<div class="hud2"><span>Score : <b id="et-score">0</b></span><span>${ico("timer")} <b id="et-t">30</b>&nbsp;s</span></div><div class="ciel ninja" id="ciel"><canvas id="et-cv"></canvas></div>`;
  const ciel = $("#ciel"), cv = $("#et-cv"), cx = cv.getContext("2d"), dpr = window.devicePixelRatio || 1;
  const r0 = cv.getBoundingClientRect(), W = r0.width, H = r0.height; cv.width = W * dpr; cv.height = H * dpr; cx.scale(dpr, dpr);
  const k = Math.min(W, H) / 400, GR = H * (g ? 1.15 : 0.9);
  let score = 0, temps = 30, fin = false, objets = [], moities = [], parts = [], textes = [], lame = [], prochain = 0.4, dernier = performance.now(), flash = 0;
  let coup = { n: 0, t: 0 };
  const lance = () => {
    const n = 1 + (Math.random() < (g ? .45 : .3)) + (Math.random() < (g ? .2 : .08));
    for (let q = 0; q < n; q++) {
      const nuage = Math.random() < (g ? .2 : .14), x = W * (.15 + Math.random() * .7), h = H * (.55 + Math.random() * .3);
      objets.push({ x, y: H + 40 * k, vx: (W / 2 - x) * (.25 + Math.random() * .35) + (Math.random() - .5) * 60 * k, vy: -Math.sqrt(2 * GR * h),
        r: (nuage ? 30 : 27) * k, nuage, a: Math.random() * 6, va: (Math.random() - .5) * 4, e: nuage ? "🌧️" : pick(["⭐", "🌟", "⭐", "💫"]) });
    }
  };
  const maj = () => { $("#et-score").textContent = score; };
  const texte = (x, y, t, c) => textes.push({ x, y, t, c, v: 1 });
  const tranche = (o, ang) => {
    o.mort = true;
    if (o.nuage) {
      score = Math.max(0, score - 2); maj(); texte(o.x, o.y, "−2", "#ff5d6c"); flash = 1;
      ciel.classList.remove("secousse"); void ciel.offsetWidth; ciel.classList.add("secousse");
      try { navigator.vibrate && navigator.vibrate(90); } catch (e) {}
      for (let q = 0; q < 16; q++) { const a = Math.random() * 6.28, v = rnd(80, 260) * k; parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: "#7cc7ff", v: 1, r: 3 * k }); }
      coup.n = 0; return;
    }
    score++; maj();
    const now = performance.now(); coup = now - coup.t < 300 ? { n: coup.n + 1, t: now } : { n: 1, t: now };
    if (coup.n >= 3) { score++; maj(); texte(o.x, o.y - 30 * k, `Combo ×${coup.n} !`, "#ff7ad9"); } else texte(o.x, o.y, "+1", "#ffd84d");
    const nx = -Math.sin(ang), ny = Math.cos(ang);        // perpendiculaire à la lame : les deux moitiés s'écartent
    for (const s2 of [1, -1]) moities.push({ x: o.x, y: o.y, vx: o.vx * .4 + nx * s2 * 110 * k, vy: o.vy * .3 + ny * s2 * 110 * k - 60 * k, a: o.a, va: s2 * 5, ang, s: s2, r: o.r, e: o.e, v: 1 });
    for (let q = 0; q < 14; q++) { const a = Math.random() * 6.28, v = rnd(60, 240) * k; parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * k, c: pick(["#ffd84d", "#fff3b0", "#f5b700", "#ffffff"]), v: 1, r: rnd(2, 4) * k }); }
  };
  // la lame : on garde les derniers points du doigt ; chaque segment tranche ce qu'il traverse
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, performance.now()]; };
  let appui = false;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); appui = true; lame = [pos(e)]; coupe(lame[0], lame[0]); };
  cv.onpointermove = e => { if (!appui || fin) return; const p = pos(e), a = lame[lame.length - 1]; lame.push(p); coupe(a, p); };
  cv.onpointerup = cv.onpointercancel = () => { appui = false; };
  const coupe = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, ang = Math.atan2(dy, dx);
    for (const o of objets) {
      if (o.mort) continue;
      let t = L2 ? ((o.x - a[0]) * dx + (o.y - a[1]) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
      const px = a[0] + t * dx - o.x, py = a[1] + t * dy - o.y;
      if (px * px + py * py < (o.r * 1.05) ** 2) tranche(o, L2 ? ang : Math.random() * 3);
    }
  };
  const chrono = setInterval(() => {
    if (!document.body.contains(cv)) return clearInterval(chrono);
    temps--; $("#et-t").textContent = temps; if (temps <= 5) $("#et-t").parentNode.classList.add("presse");
    if (temps <= 0) { clearInterval(chrono); fin = true; finMini(zone, "etoiles", g ? "g" : "p", score >= (g ? 30 : 20) ? 3 : score >= (g ? 18 : 12) ? 2 : score >= (g ? 6 : 4) ? 1 : 0, score, `Fini ! ${score} étoiles tranchées !`, () => miniEtoiles(zone)); }
  }, 1000);
  const emo = (e, x, y, r, a) => { cx.save(); cx.translate(x, y); cx.rotate(a); cx.font = `${r * 2}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(e, 0, r * .08); cx.restore(); };
  const boucle = t => {
    if (!document.body.contains(cv)) return;
    const dt = Math.min(.033, (t - dernier) / 1000); dernier = t;
    if (!fin) { prochain -= dt; if (prochain <= 0) { lance(); prochain = g ? rnd(55, 95) / 100 : rnd(80, 130) / 100; } }
    for (const o of objets) { o.vy += GR * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt; }
    objets = objets.filter(o => !o.mort && o.y < H + 80 * k);
    for (const m of moities) { m.vy += GR * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.a += m.va * dt; m.v -= dt * .9; }
    moities = moities.filter(m => m.v > 0 && m.y < H + 80 * k);
    for (const q of parts) { q.vy += GR * .6 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.v -= dt * 1.6; }
    parts = parts.filter(q => q.v > 0);
    for (const x of textes) { x.y -= 60 * k * dt; x.v -= dt * 1.1; } textes = textes.filter(x => x.v > 0);
    const now = performance.now(); lame = lame.filter(p => now - p[2] < 140);
    // dessin
    cx.clearRect(0, 0, W, H);
    if (flash > 0) { cx.fillStyle = `rgba(255,70,90,${flash * .25})`; cx.fillRect(0, 0, W, H); flash -= dt * 3; }
    for (const o of objets) {
      if (!o.nuage) { cx.save(); cx.shadowColor = "#f5b700"; cx.shadowBlur = 22 * k; emo(o.e, o.x, o.y, o.r, o.a); cx.restore(); }
      else { cx.save(); cx.globalAlpha = .95; emo(o.e, o.x, o.y, o.r, 0); cx.restore(); }
    }
    for (const m of moities) {     // chaque moitié = l'étoile découpée par la ligne de la lame
      cx.save(); cx.globalAlpha = Math.min(1, m.v * 1.6); cx.translate(m.x, m.y); cx.rotate(m.a * .15);
      cx.beginPath(); const L = m.r * 3, c = Math.cos(m.ang), s = Math.sin(m.ang), nx = -s * m.s, ny = c * m.s;
      cx.moveTo(-c * L, -s * L); cx.lineTo(c * L, s * L); cx.lineTo(c * L + nx * L, s * L + ny * L); cx.lineTo(-c * L + nx * L, -s * L + ny * L); cx.closePath(); cx.clip();
      emo(m.e, 0, 0, m.r, m.a); cx.restore();
    }
    for (const q of parts) { cx.globalAlpha = Math.max(0, q.v); cx.fillStyle = q.c; cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.28); cx.fill(); } cx.globalAlpha = 1;
    if (lame.length > 1) {          // lame : trait effilé et lumineux
      cx.save(); cx.lineCap = "round"; cx.lineJoin = "round"; cx.shadowColor = "#7ff5ff"; cx.shadowBlur = 18 * k;
      for (let q = 1; q < lame.length; q++) {
        const f = q / lame.length; cx.strokeStyle = `rgba(230,255,255,${.25 + .75 * f})`; cx.lineWidth = (2 + 9 * f) * k;
        cx.beginPath(); cx.moveTo(lame[q - 1][0], lame[q - 1][1]); cx.lineTo(lame[q][0], lame[q][1]); cx.stroke();
      }
      cx.restore();
    }
    for (const x of textes) { cx.save(); cx.globalAlpha = Math.max(0, Math.min(1, x.v * 1.5)); cx.font = `900 ${30 * k}px Nunito, sans-serif`; cx.textAlign = "center";
      cx.lineWidth = 5 * k; cx.strokeStyle = "rgba(0,0,0,.45)"; cx.strokeText(x.t, x.x, x.y); cx.fillStyle = x.c; cx.shadowColor = x.c; cx.shadowBlur = 12 * k; cx.fillText(x.t, x.x, x.y); cx.restore(); }
    if (!fin || parts.length || moities.length) requestAnimationFrame(boucle);
  };
  requestAnimationFrame(t => { dernier = t; boucle(t); });
}

// ---------- Labyrinthe ----------
// 0.10.14 : murs néon en SVG, tortue qui glisse d'une case à l'autre, traînée pointillée, pizza qui pulse,
// glisser du doigt sur le labyrinthe (en plus des flèches et du clavier), petite secousse contre un mur
function miniLabyrinthe(zone) {
  const N = grand() ? 11 : 7, mur = Array.from({ length: N }, () => Array.from({ length: N }, () => [1, 1, 1, 1])); // haut droite bas gauche
  const vu = Array.from({ length: N }, () => Array(N).fill(false)), pile = [[0, 0]]; vu[0][0] = true;
  const D = [[-1, 0, 0, 2], [0, 1, 1, 3], [1, 0, 2, 0], [0, -1, 3, 1]];
  while (pile.length) {
    const [y, x] = pile[pile.length - 1], v = melange(D).filter(([dy, dx]) => { const a = y + dy, b = x + dx; return a >= 0 && b >= 0 && a < N && b < N && !vu[a][b]; });
    if (!v.length) { pile.pop(); continue; }
    const [dy, dx, m, o] = v[0], a = y + dy, b = x + dx; mur[y][x][m] = 0; mur[a][b][o] = 0; vu[a][b] = true; pile.push([a, b]);
  }
  let segs = "";
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (mur[y][x][0]) segs += `M${x} ${y}H${x + 1}`; if (mur[y][x][3]) segs += `M${x} ${y}V${y + 1}`;
    if (x === N - 1 && mur[y][x][1]) segs += `M${x + 1} ${y}V${y + 1}`; if (y === N - 1 && mur[y][x][2]) segs += `M${x} ${y + 1}H${x + 1}`;
  }
  let py = 0, px = 0, trace = [[0, 0]], fini = false; const t0 = Date.now();
  const pos = (el, y, x) => { el.style.left = (x + .15) / (N + .3) * 100 + "%"; el.style.top = (y + .15) / (N + .3) * 100 + "%"; };
  zone.innerHTML = `<p class="centre">Amène la tortue jusqu'à la pizza !</p>
    <div class="laby2" style="--n:${N}"><svg viewBox="-.15 -.15 ${N + .3} ${N + .3}"><path d="${segs}" class="lb-halo"/><path d="${segs}" class="lb-mur"/><polyline id="lb-trace" class="lb-trace"/></svg>
      <span class="pion pizza">${imgR("pizza")}</span><span class="pion tortue" id="lb-tortue">${imgR("tortue")}</span></div>
    <div class="fleches2"><button data-d="0" style="grid-area:h" aria-label="haut">${ico("arrow-up")}</button><button data-d="3" style="grid-area:g" aria-label="gauche">${ico("arrow-left")}</button><button data-d="1" style="grid-area:d" aria-label="droite">${ico("arrow-right")}</button><button data-d="2" style="grid-area:b" aria-label="bas">${ico("arrow-down")}</button></div>`;
  const tortue = $("#lb-tortue"), lab = zone.querySelector(".laby2");
  pos(zone.querySelector(".pizza"), N - 1, N - 1); pos(tortue, 0, 0);
  const dessin = () => { $("#lb-trace").setAttribute("points", trace.map(([y, x]) => `${x + .5},${y + .5}`).join(" ")); pos(tortue, py, px); };
  const bouge = d => {
    if (fini) return;
    if (mur[py][px][d]) { relance(tortue, "bute"); try { navigator.vibrate && navigator.vibrate(30); } catch (e) {} return; }
    py += D[d][0]; px += D[d][1];
    const av = trace[trace.length - 2]; if (av && av[0] === py && av[1] === px) trace.pop(); else trace.push([py, px]);   // revenir en arrière efface la traînée
    if (d === 1) tortue.classList.add("droite"); else if (d === 3) tortue.classList.remove("droite");
    dessin();
    if (py === N - 1 && px === N - 1) { fini = true; eclats(tortue, ["#f5b700", "#ff7ad9", "#2ee59d"], 14); const s = Math.round((Date.now() - t0) / 1000); setTimeout(() => finMini(zone, "labyrinthe", N, s <= N * 4 ? 3 : s <= N * 8 ? 2 : 1, s, `Miam, la tortue a trouvé la pizza en ${s} secondes !`, () => miniLabyrinthe(zone)), 450); }
  };
  zone.querySelectorAll("[data-d]").forEach(b => b.onclick = () => bouge(+b.dataset.d));
  // glisser du doigt : un pas par glissé, et on peut enchaîner sans lever le doigt (un pas tous les ~28 px)
  let dep = null;
  lab.onpointerdown = e => { dep = [e.clientX, e.clientY]; lab.setPointerCapture(e.pointerId); };
  lab.onpointermove = e => { if (!dep) return; const dx = e.clientX - dep[0], dy = e.clientY - dep[1], pas = Math.max(22, lab.clientWidth / N * .8); if (Math.max(Math.abs(dx), Math.abs(dy)) < pas) return; bouge(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); dep = [e.clientX, e.clientY]; };
  lab.onpointerup = lab.onpointercancel = () => dep = null;
  const touches = e => { if (!document.body.contains(zone) || !zone.querySelector(".laby2")) return document.removeEventListener("keydown", touches); const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key]; if (d !== undefined) { e.preventDefault(); bouge(d); } };
  document.addEventListener("keydown", touches);
  dessin();
}

// ---------- Taquin ----------
// 0.10.13 : tuiles 3D qui glissent (transition) et deviennent vertes quand elles sont à leur place
function miniTaquin(zone) {
  const T = 3, but = [1, 2, 3, 4, 5, 6, 7, 8, 0], emo = grand() ? null : ["", "tortue", "pizza", "dragon", "couronne", "eclair", "chat", "fusee", "arc"];
  let g = but.slice(), vide = 8, coups = 0, fini = false;
  const voisins = v => [v - T, v + T, v % T ? v - 1 : -1, v % T < T - 1 ? v + 1 : -1].filter(x => x >= 0 && x < T * T);
  for (let k = 0, prec = -1; k < (grand() ? 80 : 30); k++) { const c = pick(voisins(vide).filter(x => x !== prec)); prec = vide; [g[vide], g[c]] = [g[c], g[vide]]; vide = c; }
  zone.innerHTML = `<p class="centre">Remets les cases dans l'ordre de 1 à 8 ! <span class="pastille-r"><span id="tq-coups">0</span> coups</span></p>
    <div class="taquin2">${[1, 2, 3, 4, 5, 6, 7, 8].map(v => `<button class="tq2" data-v="${v}">${emo ? `<span class="tq-e">${imgR(emo[v])}</span><small>${v}</small>` : v}</button>`).join("")}</div>`;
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
    for (let c = 0; c < N * N; c++) { const [y, x] = yx(c), k = trace.indexOf(c); s += `<rect x="${x + .05}" y="${y + .05}" width=".9" height=".9" rx=".16" class="${k >= 0 ? "ch-on" : "ch-off"}" style="--k:${k}"/>`; }
    if (trace.length) { const pts = trace.map(centre).join(" "); s += `<polyline points="${pts}" class="ch-halo"/><polyline points="${pts}" class="ch-ligne"/>`; }
    if (trace.length && !gagne()) { const [y, x] = yx(trace[trace.length - 1]); s += `<circle cx="${x + .5}" cy="${y + .5}" r=".3" class="ch-tete"/>`; }   // le bout du chemin, sous le doigt
    for (const [c, n] of Object.entries(nums)) { const [y, x] = yx(+c); s += `<circle cx="${x + .5}" cy="${y + .5}" r=".32" class="ch-num ${trace.includes(+c) ? "fait" : ""}"/><text x="${x + .5}" y="${y + .63}" class="ch-txt ${trace.includes(+c) ? "fait" : ""}">${n}</text>`; }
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
    if (gagne()) { suivre = false; svg.classList.add("gagne"); const s = Math.round((Date.now() - debut) / 1000); setTimeout(() => finMini(zone, "chemin", N, s <= 1.5 * N * N ? 3 : s <= 3 * N * N ? 2 : 1, s, `Bravo, grille remplie en ${s} secondes !`, () => miniChemin(zone)), Math.min(1600, 35 * N * N + 500)); }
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

// ---------- Casse-briques (0.10.14) ----------
// Canvas néon : raquette cyan qui suit le doigt sur toute la zone, balle comète, éclats à chaque brique,
// capsules bonus (raquette géante, multi-balle, balle lente), 3 vies, niveaux qui s'enchaînent
function miniCasse(zone) {
  const g = grand(), COUL = ["#ff4d6d", "#f5b700", "#5ff0b4", "#3b8bff", "#b45cff", "#ff8a3d"];
  zone.innerHTML = `<div class="hud2"><span>Score : <b id="cb-score">0</b></span><span id="cb-vies"></span></div><div class="casse"><canvas id="cb"></canvas></div>`;
  const cv = $("#cb"), cx = cv.getContext("2d"), dpr = window.devicePixelRatio || 1;
  const r0 = cv.getBoundingClientRect(), W = r0.width, H = r0.height; cv.width = W * dpr; cv.height = H * dpr; cx.scale(dpr, dpr);
  const k = W / 360, R = 7 * k, PH = 12 * k, PY = H - 34 * k;
  let score = 0, vies = 3, niveau = 1, briques = [], balles = [], caps = [], parts = [], fini = false, colle = true;
  let px = W / 2, pw0 = (g ? .22 : .28) * W, pw = pw0, geantJusqua = 0, lentJusqua = 0, dernier = performance.now();
  const vitesse = () => (g ? 330 : 260) * k * (1 + .1 * (niveau - 1)) * (performance.now() < lentJusqua ? .6 : 1);
  const majHud = () => { $("#cb-score").textContent = score; $("#cb-vies").innerHTML = "❤️".repeat(vies) + `<span class="perdu">${"🖤".repeat(3 - vies)}</span>`; };
  const niveauNeuf = () => {
    const lignes = Math.min(7, (g ? 5 : 4) + niveau - 1), col = 6, m = 16 * k, gap = 6 * k, bw = (W - 2 * m - gap * (col - 1)) / col, bh = 18 * k;
    briques = [];
    for (let l = 0; l < lignes; l++) for (let c = 0; c < col; c++) if (niveau === 1 || Math.random() > .12)
      briques.push({ x: m + c * (bw + gap), y: 22 * k + l * (bh + gap), w: bw, h: bh, c: COUL[l % COUL.length], cap: Math.random() < (g ? .12 : .18) });
  };
  const surRaquette = () => { balles = [{ x: px, y: PY - R - 1, vx: 0, vy: 0, t: [] }]; colle = true; };
  const lance = () => { if (!colle || fini) return; colle = false; const a = (Math.random() - .5) * .8, v = vitesse(); balles.forEach(b => { b.vx = v * Math.sin(a); b.vy = -v * Math.cos(a); }); };
  // la raquette suit le doigt n'importe où dans la zone ; toucher lance la balle
  const suit = e => { const r = cv.getBoundingClientRect(); px = Math.max(pw / 2, Math.min(W - pw / 2, e.clientX - r.left)); };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); suit(e); }; cv.onpointermove = suit; cv.onpointerup = () => lance();
  const eclate = (x, y, c, n = 10) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(60, 180) * k; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, v: 1 }); } };
  const bonus = t => {
    if (t === "geant") { geantJusqua = performance.now() + 10000; }
    else if (t === "lent") { lentJusqua = performance.now() + 8000; balles.forEach(b => { const n = Math.hypot(b.vx, b.vy) || 1, v = vitesse(); b.vx *= v / n; b.vy *= v / n; }); }
    else if (t === "multi" && !colle) { const b = balles[0]; if (b) for (const a of [-.5, .5]) { const v = vitesse(), ang = Math.atan2(b.vx, -b.vy) + a; balles.push({ x: b.x, y: b.y, vx: v * Math.sin(ang), vy: -v * Math.cos(ang), t: [] }); } }
  };
  const CAP = { geant: ["#2ee59d", "↔"], multi: ["#38bdf8", "×3"], lent: ["#ff7ad9", "🐢"] };
  const finPartie = () => {
    fini = true; const e = score >= (g ? 450 : 300) ? 3 : score >= (g ? 220 : 150) ? 2 : score >= (g ? 60 : 40) ? 1 : 0;
    setTimeout(() => finMini(zone, "casse", g ? "g" : "p", e, score, `Partie finie ! ${score} points (niveau ${niveau})`, () => miniCasse(zone)), 500);
  };
  const pas = dt => {
    const now = performance.now(); pw += ((now < geantJusqua ? pw0 * 1.6 : pw0) - pw) * Math.min(1, dt * 8);
    px = Math.max(pw / 2, Math.min(W - pw / 2, px));
    if (colle) balles.forEach(b => { b.x = px; b.y = PY - R - 1; });
    // vitesse cible (balle lente qui se termine)
    if (!colle) balles.forEach(b => { const n = Math.hypot(b.vx, b.vy) || 1, v = vitesse(); if (Math.abs(n - v) > 1) { const f = n + (v - n) * Math.min(1, dt * 3); b.vx *= f / n; b.vy *= f / n; } });
    for (const b of balles) {
      if (colle) continue;
      b.t.push([b.x, b.y]); if (b.t.length > 12) b.t.shift();
      const sub = 3; for (let s = 0; s < sub; s++) {
        b.x += b.vx * dt / sub; b.y += b.vy * dt / sub;
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); } if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y + R >= PY && b.y + R <= PY + PH + 8 * k && Math.abs(b.x - px) <= pw / 2 + R) {      // raquette : l'angle dépend de l'endroit touché
          const o = Math.max(-1, Math.min(1, (b.x - px) / (pw / 2))), v = Math.hypot(b.vx, b.vy), a = o * 1.05;
          b.vx = v * Math.sin(a); b.vy = -v * Math.cos(a); b.y = PY - R;
        }
        for (let i = 0; i < briques.length; i++) {
          const q = briques[i], nx = Math.max(q.x, Math.min(b.x, q.x + q.w)), ny = Math.max(q.y, Math.min(b.y, q.y + q.h));
          if ((b.x - nx) ** 2 + (b.y - ny) ** 2 > R * R) continue;
          const ox = Math.min(b.x + R - q.x, q.x + q.w - (b.x - R)), oy = Math.min(b.y + R - q.y, q.y + q.h - (b.y - R));
          if (ox < oy) b.vx = b.x < q.x + q.w / 2 ? -Math.abs(b.vx) : Math.abs(b.vx); else b.vy = b.y < q.y + q.h / 2 ? -Math.abs(b.vy) : Math.abs(b.vy);
          briques.splice(i, 1); score += 10; majHud(); eclate(q.x + q.w / 2, q.y + q.h / 2, q.c);
          if (q.cap) caps.push({ x: q.x + q.w / 2, y: q.y + q.h / 2, t: pick(g ? ["geant", "multi", "multi", "lent"] : ["geant", "multi", "lent", "lent"]) });
          break;
        }
      }
    }
    const avant = balles.length; balles = balles.filter(b => b.y < H + R * 2);
    if (avant && !balles.length) { vies--; majHud(); try { navigator.vibrate && navigator.vibrate(120); } catch (e) {} cv.parentNode.classList.remove("secousse"); void cv.offsetWidth; cv.parentNode.classList.add("secousse"); if (vies <= 0) return finPartie(); geantJusqua = lentJusqua = 0; caps = []; surRaquette(); }
    caps.forEach(c => c.y += 130 * k * dt);
    caps = caps.filter(c => { if (c.y > PY - 8 * k && c.y < PY + PH + 8 * k && Math.abs(c.x - px) < pw / 2 + 10 * k) { bonus(c.t); eclate(c.x, PY, CAP[c.t][0], 14); return false; } return c.y < H + 20; });
    parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * k * dt; p.v -= dt * 1.8; }); parts = parts.filter(p => p.v > 0);
    if (!briques.length && !fini) { score += 50; niveau++; majHud(); pluie(["⭐", "✨"], 8); dire(`Niveau ${niveau} !`); niveauNeuf(); caps = []; surRaquette(); }
  };
  const pilule = (x, y, w, h, r) => { cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h); };
  const dessine = () => {
    cx.clearRect(0, 0, W, H);
    for (const q of briques) {
      cx.shadowColor = q.c; cx.shadowBlur = 12 * k; cx.fillStyle = q.c + "cc"; pilule(q.x, q.y, q.w, q.h, 5 * k); cx.fill();
      cx.shadowBlur = 0; cx.fillStyle = "rgba(255,255,255,.35)"; pilule(q.x + 4 * k, q.y + 3 * k, q.w - 8 * k, q.h * .3, 3 * k); cx.fill();
      if (q.cap) { cx.fillStyle = "rgba(255,255,255,.8)"; cx.beginPath(); cx.arc(q.x + q.w / 2, q.y + q.h * .6, 2.2 * k, 0, 6.28); cx.fill(); }
    }
    for (const c of caps) { const [col, t] = CAP[c.t]; cx.shadowColor = col; cx.shadowBlur = 14 * k; cx.fillStyle = col; pilule(c.x - 13 * k, c.y - 8 * k, 26 * k, 16 * k, 8 * k); cx.fill(); cx.shadowBlur = 0; cx.fillStyle = "#0b0e1f"; cx.font = `900 ${10 * k}px Nunito, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(t, c.x, c.y + .5); }
    for (const p of parts) { cx.globalAlpha = Math.max(0, p.v); cx.fillStyle = p.c; cx.fillRect(p.x - 2 * k, p.y - 2 * k, 4 * k, 4 * k); } cx.globalAlpha = 1;
    // raquette cyan
    cx.shadowColor = "#22e1ff"; cx.shadowBlur = 18 * k; cx.fillStyle = "#22d3ee"; pilule(px - pw / 2, PY, pw, PH, PH / 2); cx.fill();
    cx.shadowBlur = 0; cx.fillStyle = "rgba(255,255,255,.55)"; pilule(px - pw / 2 + 6 * k, PY + 2 * k, pw - 12 * k, PH * .3, 3 * k); cx.fill();
    // balles comètes
    const lente = performance.now() < lentJusqua;
    for (const b of balles) {
      b.t.forEach(([x, y], i) => { const f = (i + 1) / b.t.length; cx.globalAlpha = f * .45; cx.fillStyle = lente ? "#ff7ad9" : "#f5b700"; cx.beginPath(); cx.arc(x, y, R * f, 0, 6.28); cx.fill(); });
      cx.globalAlpha = 1; cx.shadowColor = lente ? "#ff7ad9" : "#ffd257"; cx.shadowBlur = 20 * k; cx.fillStyle = "#fff6d6"; cx.beginPath(); cx.arc(b.x, b.y, R, 0, 6.28); cx.fill(); cx.shadowBlur = 0;
    }
    if (colle && !fini) { cx.fillStyle = "rgba(255,255,255,.75)"; cx.font = `800 ${15 * k}px Nunito, sans-serif`; cx.textAlign = "center"; cx.fillText("Touche pour lancer !", W / 2, PY - 46 * k); }
  };
  const boucle = t => {
    if (!document.body.contains(cv)) return;
    const dt = Math.min(.033, (t - dernier) / 1000); dernier = t;
    if (!fini) pas(dt); dessine();
    if (!fini || parts.length) requestAnimationFrame(boucle);
  };
  niveauNeuf(); surRaquette(); majHud(); requestAnimationFrame(t => { dernier = t; boucle(t); });
}

// ---------- Morpion contre l'ordi (0.10.17) ----------
// X néon cyan (l'enfant) contre O rose (l'ordi, une petite tête de robot qui réfléchit). 3 niveaux : facile (souvent au hasard),
// moyen (gagne/bloque, rate parfois), imbattable (minimax). Score de manches et série de victoires gardés pendant la séance.
const MORPION = { moi: 0, ordi: 0, nul: 0, serie: 0, niv: null, premier: "x" };
function miniMorpion(zone) {
  const M = MORPION; if (!M.niv) M.niv = grand() ? "m" : "f";
  const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const g = Array(9).fill(""); let tour = M.premier, fini = false;
  M.premier = M.premier === "x" ? "o" : "x";      // on alterne qui commence
  const NIV = { f: "Facile", m: "Moyen", i: "Imbattable" };
  zone.innerHTML = `<div class="seg mp-niv">${Object.entries(NIV).map(([k, n]) => `<button data-n="${k}" class="${k === M.niv ? "actif" : ""}">${n}</button>`).join("")}</div>
    <div class="mp-tete"><div class="mp-score"><span class="mp-x">Toi <b>${M.moi}</b></span><span class="mp-n">${M.nul} nul${M.nul > 1 ? "s" : ""}</span><span class="mp-o"><b>${M.ordi}</b> Ordi</span></div>
      ${robot()}<div class="mp-msg" id="mp-msg"></div></div>
    <div class="mp-grille" id="mp-g">${g.map((_, i) => `<button class="mp-c" data-i="${i}" aria-label="case ${i + 1}"></button>`).join("")}<svg class="mp-ligne" viewBox="0 0 3 3"><line id="mp-l" x1="0" y1="0" x2="0" y2="0"/></svg></div>`;
  const cases = [...zone.querySelectorAll(".mp-c")], rob = zone.querySelector(".mp-robot"), msg = $("#mp-msg");
  zone.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { if (b.dataset.n === M.niv) return; M.niv = b.dataset.n; M.moi = M.ordi = M.nul = M.serie = 0; M.premier = "x"; miniMorpion(zone); });
  const gagnant = t => { for (const l of L) if (l.every(i => t[i] === t[l[0]]) && t[l[0]]) return l; return null; };
  const libres = t => t.map((v, i) => v ? -1 : i).filter(i => i >= 0);
  const minimax = (t, joueur) => {   // score du point de vue de l'ordi (o)
    const w = gagnant(t); if (w) return { s: t[w[0]] === "o" ? 10 : -10 }; const lib = libres(t); if (!lib.length) return { s: 0 };
    let best = null;
    for (const i of lib) { t[i] = joueur; const r = minimax(t, joueur === "o" ? "x" : "o"); t[i] = ""; const s = r.s * .9;
      if (!best || (joueur === "o" ? s > best.s : s < best.s)) best = { s, i }; }
    return best;
  };
  const coupQuiGagne = (t, j) => libres(t).find(i => { t[i] = j; const w = gagnant(t); t[i] = ""; return w; });
  const choixOrdi = () => {
    const lib = libres(g), hasard = () => pick(lib);
    if (M.niv === "i") { if (lib.length === 9) return pick([0, 2, 4, 6, 8]); return minimax(g.slice(), "o").i; }
    if (M.niv === "f" && Math.random() < .6) return hasard();
    const gagne = coupQuiGagne(g, "o"); if (gagne !== undefined && Math.random() < (M.niv === "m" ? .95 : .7)) return gagne;
    const bloque = coupQuiGagne(g, "x"); if (bloque !== undefined && Math.random() < (M.niv === "m" ? .8 : .5)) return bloque;
    if (M.niv === "m" && !g[4] && Math.random() < .6) return 4;
    return hasard();
  };
  const dessine = (i, j) => {
    g[i] = j; cases[i].classList.add("prise", j);
    cases[i].innerHTML = j === "x" ? `<svg viewBox="0 0 100 100"><path d="M24 24L76 76" pathLength="1"/><path d="M76 24L24 76" pathLength="1"/></svg>` : `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="27" pathLength="1"/></svg>`;
    try { const ctx = new (window.AudioContext || window.webkitAudioContext)(), o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime; o.type = "sine"; o.frequency.value = j === "x" ? 660 : 440; o.connect(v); v.connect(ctx.destination); v.gain.setValueAtTime(.12, t); v.gain.exponentialRampToValueAtTime(.001, t + .15); o.start(t); o.stop(t + .16); } catch (e) {}
  };
  const humeur = h => { rob.dataset.h = h; };
  const bilan = () => {
    const w = gagnant(g), plein = !libres(g).length; if (!w && !plein) return false;
    fini = true;
    if (w) { const a = w[0], b = w[2], c = i => [i % 3 + .5, Math.floor(i / 3) + .5], [x1, y1] = c(a), [x2, y2] = c(b), dx = (x2 - x1) * .18, dy = (y2 - y1) * .18, l = $("#mp-l");
      l.setAttribute("x1", x1 - dx); l.setAttribute("y1", y1 - dy); l.setAttribute("x2", x2 + dx); l.setAttribute("y2", y2 + dy); l.parentNode.classList.add("on", g[a]);
      w.forEach(i => cases[i].classList.add("gagne")); }
    const res = w ? g[w[0]] : "nul";
    if (res === "x") { M.moi++; M.serie++; humeur("triste"); msg.textContent = "Tu as gagné !"; w.forEach(i => eclats(cases[i], ["#22d3ee", "#7ff5ff", "#ffd84d"], 8)); pluie(["⭐", "✨", "🎉"], 18); }
    else if (res === "o") { M.ordi++; M.serie = 0; humeur("rit"); msg.textContent = "L'ordi a gagné…"; }
    else { M.nul++; humeur("ok"); msg.textContent = "Match nul !"; }
    const et = res === "x" ? (M.niv === "m" ? 3 : 2) : res === "nul" ? (M.niv === "i" ? 3 : M.niv === "m" ? 2 : 1) : 0;
    const txt = res === "x" ? `Bravo, tu as battu l'ordi${M.serie > 1 ? ` ${M.serie} fois d'affilée` : ""} !` : res === "nul" ? (M.niv === "i" ? "Match nul contre l'Imbattable : bien joué !" : "Match nul ! Personne n'a gagné.") : "L'ordi a gagné cette fois. Revanche ?";
    setTimeout(() => finMini(zone, "morpion", M.niv, et, M.serie, `${txt} (Toi ${M.moi} – ${M.ordi} Ordi)`, () => miniMorpion(zone)), 1300);
    return true;
  };
  const jeuOrdi = () => {
    tour = "o"; humeur("pense"); msg.textContent = "L'ordi réfléchit…";
    setTimeout(() => { if (!document.body.contains(zone) || fini) return; dessine(choixOrdi(), "o"); if (!bilan()) { tour = "x"; humeur(""); msg.textContent = "À toi !"; } }, rnd(550, 950));
  };
  cases.forEach((c, i) => c.onclick = () => {
    if (fini || tour !== "x" || g[i]) return;
    dessine(i, "x"); if (!bilan()) jeuOrdi();
  });
  if (tour === "o") jeuOrdi(); else msg.textContent = "À toi de commencer !";
}
function robot() {
  return `<svg class="mp-robot" viewBox="0 0 100 100" aria-hidden="true"><line x1="50" y1="6" x2="50" y2="20" stroke="#8ea0d8" stroke-width="4"/><circle class="mp-ant" cx="50" cy="7" r="6" fill="#ff5d9e"/>
    <rect x="14" y="20" width="72" height="62" rx="18" fill="#2a3566" stroke="#ff5d9e" stroke-width="3.5"/><rect x="24" y="30" width="52" height="34" rx="10" fill="#0d1230"/>
    <g class="mp-yeux"><circle cx="40" cy="46" r="6" fill="#ff8ac2"/><circle cx="60" cy="46" r="6" fill="#ff8ac2"/></g>
    <path class="mp-bouche" d="M38 72 Q50 78 62 72" fill="none" stroke="#ff8ac2" stroke-width="4" stroke-linecap="round"/></svg>`;
}
