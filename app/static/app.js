// Révisions — jeux, XP, avatars. Aucune dépendance.
const $ = (s, el = document) => el.querySelector(s);
const ecran = $("#ecran"), titre = $("#titre"), retour = $("#retour"), badge = $("#badge-xp");
let enfants = [], enfant = null, pile = [], direBonjour = false, tempsEtat = null, tempsAverti = false, enJeu = false;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const melange = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const api = async (u, body) => { const r = await fetch(u, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}); if (!r.ok) throw new Error(await r.text()); return r.json(); };

// ---------- voix ----------
let voix = null, voixEn = null;
function choisirVoix() {
  const toutes = speechSynthesis.getVoices(), v = toutes.filter(v => v.lang && v.lang.startsWith("fr")), e = toutes.filter(v => v.lang && /^en/i.test(v.lang));
  let pref = null; try { pref = localStorage.getItem("revisions_voix"); } catch (x) { /* navigation privée */ }
  voix = (pref && v.find(x => x.voiceURI === pref)) || v.find(x => x.default && /fr-FR/i.test(x.lang)) || v.find(x => /fr-FR/i.test(x.lang)) || v[0] || null;
  voixEn = e.find(x => /en-GB/i.test(x.lang)) || e.find(x => /en-US/i.test(x.lang)) || e[0] || null;   // pour les jeux d'anglais
}
if ("speechSynthesis" in window) { choisirVoix(); speechSynthesis.onvoiceschanged = choisirVoix; }
// 0.13.4 : navigateur sans voix (Echo Show / Silk, retour de Momo) ou qui ne parle pas → la voix du serveur prend le relais.
// « ?voix=serveur » dans l'adresse la force (essais). Inutile dans la version tablette (pas de serveur) : on y reste muet.
const VOIX_FORCEE = /[?&]voix=serveur/.test(location.search) || (() => { try { return localStorage.getItem("revisions_voix_serveur") === "1"; } catch (e) { return false; } })();
let voixServeur = VOIX_FORCEE, lecteurVoix = null;
setTimeout(() => { try { if (!("speechSynthesis" in window) || !speechSynthesis.getVoices().length) voixServeur = true; } catch (e) { voixServeur = true; } }, 1500);
function taire() { tourParole++; try { speechSynthesis.cancel(); } catch (e) { /* pas de voix du navigateur */ } if (lecteurVoix) { lecteurVoix.pause(); lecteurVoix = null; } }
function direServeur(morceaux) {
  return new Promise(r => {
    let i = 0;
    const suivant = () => {
      if (i >= morceaux.length) return r();
      const [en, x] = morceaux[i++];
      const a = lecteurVoix = new Audio(`/api/voix?l=${en ? "en" : "fr"}&t=${encodeURIComponent(x.slice(0, 400))}`);
      a.onended = a.onerror = () => { if (lecteurVoix === a) suivant(); };
      a.play().catch(() => { if (lecteurVoix === a) suivant(); });
    };
    suivant();
    setTimeout(r, 25000);
  });
}
// son des jeux : un seul contexte audio, réveillé au premier toucher (certains navigateurs le gardent muet sinon)
let _sonCtx = null;
function sonCtx() {
  if (!_sonCtx) _sonCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (_sonCtx.state === "suspended") _sonCtx.resume().catch(() => {});
  return _sonCtx;
}
document.addEventListener("pointerdown", function debloquer() {
  document.removeEventListener("pointerdown", debloquer, true);
  try { const c = sonCtx(), b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {}
}, true);
// nom des lettres tel qu'on veut l'entendre : une lettre seule est souvent mal lue par la voix (Y lu « i », W, H, X…)
// Nom des lettres à l'oral (0.13.10) : de vrais mots quand c'est possible (« aime », « haine »). Une voix d'appareil épelle
// les mots qu'elle ne connaît pas : « èn » était lu « e accent grave, N » sur la tablette de Momo.
const NOM_LETTRE = new Proxy({ A: "ah", B: "bé", C: "cé", D: "dé", E: "euh", F: "effe", G: "gé", H: "ache", I: "i", J: "ji", K: "ka",
  L: "elle", M: "aime", N: "haine", O: "o", P: "pé", Q: "ku", R: "erre", S: "esse", T: "té", U: "u", V: "vé", W: "double vé", X: "ixe",
  Y: "i grec", Z: "zède" }, { get: (o, k) => o[String(k).toUpperCase()] || k });
// à l'oral : + − × ÷ = < dits en mots, sans émojis ni balises ; [[…]] est lu avec la voix anglaise
const pourOral = t => String(t).replace(/<[^>]+>/g, " ").replace(/ \+ /g, " plus ").replace(/ − /g, " moins ").replace(/ × /g, " fois ").replace(/ ÷ /g, " divisé par ")
  .replace(/ = /g, " égale ").replace(/ [<↔] /g, ", ").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, "");
const enGras = t => String(t).replace(/\[\[(.+?)\]\]/g, "<b>$1</b>");
let tourParole = 0;      // chaque nouvelle phrase annule la relève en attente de la précédente
function dire(t) {
  if (!t) return; taire();
  const tour = ++tourParole;
  const morceaux = String(t).split(/\[\[(.+?)\]\]/).map((x, i) => [i % 2 === 1, i % 2 ? x : pourOral(x)]).filter(([, x]) => x.trim());
  if (!morceaux.length) return Promise.resolve();
  if (voixServeur || !("speechSynthesis" in window)) return direServeur(morceaux);
  return new Promise(r => {
    let parle = false;
    morceaux.forEach(([en, x], k) => {
      const u = new SpeechSynthesisUtterance(x); u.lang = en ? "en-GB" : "fr-FR"; const vx = en ? voixEn : voix; if (vx) u.voice = vx; u.rate = en ? 0.7 : 0.9;
      u.onstart = () => { parle = true; };
      if (k === morceaux.length - 1) u.onend = u.onerror = r;
      speechSynthesis.speak(u);
    });
    // la voix du navigateur ne démarre pas (voix déclarée mais muette) : la voix du serveur prend le relais, pour de bon
    setTimeout(() => { if (!parle && !VOIX_FORCEE && tour === tourParole) { voixServeur = true; taire(); direServeur(morceaux).then(r); } }, 2500);
    setTimeout(r, 25000);
  });
}
// après une erreur : l'explication s'affiche et se lit ; on continue quand l'enfant a compris
function boiteExplication(ecrit, dit, parole, ensuite) {
  ecran.insertAdjacentHTML("beforeend", `<div class="carte explication"><p>💡 ${enGras(ecrit)}</p>
    <p class="centre"><button class="haut-parleur" id="reexp">${ico("volume-2")} Réécouter</button> <button class="primaire" id="compris" disabled>J'ai compris ➜</button></p></div>`);
  const b = $("#compris"); $(".explication").scrollIntoView({ behavior: "smooth", block: "nearest" });
  Promise.race([Promise.resolve(parole), new Promise(r => setTimeout(r, 20000))]).then(() => b.disabled = false);
  $("#reexp").onclick = () => dire(dit);
  b.onclick = () => { b.disabled = true; taire(); ensuite(); };
}

// ---------- tablette : écran toujours allumé et plein écran pendant qu'un enfant joue ----------
const DOSSIER_STATIC = document.currentScript ? new URL(".", document.currentScript.src).href : "/static/";
let verrouEcran = null, videoEveil = null;
async function garderAllume() {
  try {   // API officielle (adresse en https, ou Chrome réglé pour faire confiance à l'adresse de la maison)
    if ("wakeLock" in navigator) { if (!verrouEcran) { verrouEcran = await navigator.wakeLock.request("screen"); verrouEcran.addEventListener("release", () => { verrouEcran = null; }); } return; }
  } catch (e) {}
  if (!videoEveil) {   // sinon : une toute petite vidéo muette qui tourne en boucle empêche la mise en veille
    videoEveil = document.createElement("video");
    videoEveil.src = DOSSIER_STATIC + "eveil.webm"; videoEveil.muted = true; videoEveil.loop = true; videoEveil.playsInline = true;
    videoEveil.setAttribute("muted", ""); videoEveil.setAttribute("playsinline", ""); videoEveil.className = "eveil"; document.body.appendChild(videoEveil);
  }
  videoEveil.play().catch(() => {});
}
function laisserEteindre() { if (verrouEcran) verrouEcran.release().catch(() => {}); verrouEcran = null; if (videoEveil) videoEveil.pause(); }
function pleinEcran() {
  const d = document.documentElement;
  if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
}
const enfantSurTablette = () => enfant && enfant.niveau_scolaire !== "TOUS";
// chaque toucher remet le plein écran et l'écran allumé (le navigateur les retire quand l'appli passe en arrière-plan)
document.addEventListener("pointerup", () => { if (enfantSurTablette()) { pleinEcran(); garderAllume(); } });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && enfantSurTablette()) garderAllume(); });

// ---------- les jeux sont dans jeux.js ----------

// ---------- écrans ----------
function nav(f, t) { pile.push(f); afficher(f, t); }
// 0.10.21 : une partie commencée se termine (un enfant quittait dès que c'était dur) : pas de bouton retour, et le geste
// « retour » d'Android est rattrapé tant que la partie n'est pas finie (même avec tout faux)
let partieVerrou = false;
function verrouPartie(on) {
  if (on === partieVerrou) return;
  partieVerrou = on; retour.hidden = on || pile.length <= 1; document.body.classList.toggle("partie-verrou", on);
  if (on) try { history.pushState({ rv: 1 }, ""); } catch (e) {}
}
window.addEventListener("popstate", () => {
  if (!partieVerrou) return;
  try { history.pushState({ rv: 1 }, ""); } catch (e) {}
  dire("Termine ta partie d'abord, même si c'est dur. Tu peux y arriver !");
});
function afficher(f, t) { retour.hidden = partieVerrou || pile.length <= 1; titre.textContent = t || "RéviXP"; f(); window.scrollTo(0, 0); }
retour.onclick = () => { if (partieVerrou) return; taire(); enJeu = false; pile.pop(); const f = pile[pile.length - 1]; if (f) f(); retour.hidden = pile.length <= 1; if (pile.length <= 1) { titre.textContent = "Révisions"; badge.hidden = true; } };
const eur = c => `${c} 🪙`;
const eurDit = c => `${c} pièce${Math.abs(c) > 1 ? "s" : ""} de platine`;
function majBadge() {
  if (!enfant) { badge.hidden = true; return; } badge.hidden = false;
  // 0.10.9 : pastille compacte (le prénom garde sa place dans l'en-tête)
  const t = enfantSurTablette() && tempsEtat && tempsEtat.restant_s !== null ? ` · ⏱️${Math.ceil(tempsEtat.restant_s / 60)}′` : "";
  badge.textContent = `⭐${enfant.xp_semaine} · ${enfant.tirelire}🪙${t}`; badge.title = `${enfant.xp_semaine} XP cette semaine · ${eurDit(enfant.tirelire)}`;
}

async function accueil() {
  laisserEteindre();
  enfant = null; badge.hidden = true; titre.textContent = "Qui joue ?"; appliquerFond(null);
  enfants = await api("/api/enfants");
  if (!enfants.length) { ecran.innerHTML = `<div class="fin carte"><div class="gros">👋</div><h2>Bienvenue !</h2><p>Aucun joueur pour l'instant.</p><a class="primaire" href="/parents">Espace parents → Joueurs</a></div>`; return; }
  // 0.10.4 : grille compacte de 2 colonnes — avatar dans un anneau de progression, badge de niveau ; tout tient sur un écran
  ecran.innerHTML = `<div class="grille profils">${enfants.map(e => {
      const bloque = e.temps && e.temps.bloque && e.niveau_scolaire !== "TOUS";
      return `<button class="carte enfant ${bloque ? "hors" : ""}" data-id="${e.id}">${bloque ? `<span class="coin">${ico(e.temps.raison === "plage" ? "moon" : "clock")}</span>` : ""}
      <div class="av-rond" style="--p:${100 - Math.min(100, e.xp_niveau_suivant)}"><span>${avImg(e.avatar)}</span><b class="niv">Niv. ${e.niveau}</b></div>
      <div class="nom">${e.nom}</div>
      <div class="info">${e.code_actif ? ico("lock") + " " : ""}${e.xp_semaine} XP cette semaine</div>
      ${bloque ? `<div class="etat">${e.temps.raison === "plage" ? "pas maintenant" : "fini pour aujourd'hui"}</div>` : ""}
    </button>`; }).join("")}</div>
    <div class="bas-accueil"><button class="haut-parleur" id="vclass">${ico("trophy")}Classement de la semaine</button>
    <a class="acces-parents" href="/parents">${ico("lock")}Parents</a></div>`;
  ecran.querySelectorAll(".enfant").forEach(b => b.onclick = () => { const e = enfants.find(x => x.id === b.dataset.id); e.code_actif ? codeSecret(e) : entrer(e); });
  $("#vclass").onclick = () => nav(classement, "Classement");
}

// ---------- entrer dans son profil : code secret (deux images), puis temps du jour ----------
const IMAGES_CODE = [["chien", "🐶", "chien"], ["chat", "🐱", "chat"], ["lion", "🦁", "lion"], ["grenouille", "🐸", "grenouille"], ["fraise", "🍓", "fraise"],
  ["banane", "🍌", "banane"], ["voiture", "🚗", "voiture"], ["fusee", "🚀", "fusée"], ["ballon", "⚽", "ballon"]];
function codeSecret(e) {
  const IM = CONFIG.images_code || IMAGES_CODE; let choix = [];
  nav(() => {
    choix = []; titre.innerHTML = titreProfil(e);
    ecran.innerHTML = `<div class="carte code-secret"><h2>🔐 Ton code secret</h2><p>Touche tes deux images secrètes</p>
      <div class="code-cases"><span class="code-case" id="cc0"></span><span class="code-case" id="cc1"></span></div>
      <div class="code-grille">${IM.map(([id, emo]) => `<button class="rep img" data-c="${id}">${emo}</button>`).join("")}</div>
      <p class="info" id="code-msg">&nbsp;</p></div>`;
    dire(`${e.nom}, touche tes deux images secrètes.`);
    const boutons = [...ecran.querySelectorAll("[data-c]")], msg = $("#code-msg");
    const vider = () => { choix = []; $("#cc0").textContent = $("#cc1").textContent = ""; boutons.forEach(b => b.disabled = false); };
    boutons.forEach(b => b.onclick = async () => {
      if (choix.length >= 2) return;
      choix.push(b.dataset.c); $("#cc" + (choix.length - 1)).textContent = b.textContent;
      if (choix.length < 2) return;
      boutons.forEach(x => x.disabled = true);
      let r; try { r = await api("/api/profil/ouvrir", { enfant: e.id, code: choix }); } catch (x) { r = { ok: true }; }
      if (r.ok) { pile.pop(); return entrer(e); }
      ecran.querySelector(".code-cases").classList.add("secoue"); setTimeout(() => { const c = ecran.querySelector(".code-cases"); if (c) c.classList.remove("secoue"); }, 600);
      if (r.bloque_s) {
        const mn = Math.ceil(r.bloque_s / 60);
        msg.innerHTML = `🔒 <b>Profil bloqué pendant ${mn} minute${mn > 1 ? "s" : ""}.</b> Demande à papa ou maman !`;
        dire(`Ce n'est pas le bon code. Le profil de ${e.nom} est bloqué pendant ${mn} minute${mn > 1 ? "s" : ""}. Demande à papa ou maman.`);
        return;
      }
      msg.textContent = "Ce n'est pas ça ! Essaie encore.";
      dire("Ce n'est pas ça ! Essaie encore.");
      setTimeout(vider, 900);
    });
  }, e.nom);
}
async function entrer(e) {
  enfant = e; direBonjour = true; tempsAverti = false; tempsEtat = e.temps || null;
  if (enfantSurTablette()) { pleinEcran(); garderAllume(); try { tempsEtat = await api(`/api/temps/${e.id}`); } catch (x) {} }
  if (enfantSurTablette() && tempsEtat && tempsEtat.bloque) { pile = [accueil, finTemps]; return afficher(finTemps, e.nom); }
  nav(pageEnfant, enfant.nom);
}
// fin du temps du jour, ou en dehors des heures d'ouverture
function finTemps() {
  const t = tempsEtat || {}, plage = t.raison === "plage", h = x => String(x || "").replace(":", " h ").replace(/ h 00$/, " h");
  laisserEteindre(); badge.hidden = true;
  titre.innerHTML = titreProfil(enfant);
  ecran.innerHTML = `<div class="fin carte"><div class="gros">${plage ? "🌙" : "⏰"}</div>
    <h2>${plage ? "Ce n'est pas l'heure de jouer" : "C'est fini pour aujourd'hui !"}</h2>
    <p>${plage ? `RéviXP est ouvert de ${h(t.plage_debut)} à ${h(t.plage_fin)}.` : "Tu as bien travaillé ! Va jouer, lire ou dessiner, et reviens demain."}</p>
    <button class="primaire" id="fin-ok">${ico("house")} À bientôt</button></div>`;
  dire(plage ? `Ce n'est pas l'heure de jouer. RéviXP est ouvert de ${h(t.plage_debut)} à ${h(t.plage_fin)}.` : "C'est fini pour aujourd'hui ! Tu as bien travaillé. Reviens demain !");
  $("#fin-ok").onclick = () => { taire(); pile = [accueil]; afficher(accueil); };
}
// le temps passé dans son profil est compté sur le serveur, par tranches de 30 secondes, écran allumé
async function majTemps(tic) {
  if (!enfant || !enfantSurTablette()) return;
  const id = enfant.id; let t;
  try { t = tic ? await api(`/api/temps/${id}/tic`, { secondes: 30 }) : await api(`/api/temps/${id}`); } catch (x) { return; }
  if (!enfant || enfant.id !== id) return;
  tempsEtat = t; majBadge();
  if (t.bloque) { if (!enJeu && pile[pile.length - 1] !== finTemps) { pile = [accueil, finTemps]; afficher(finTemps); } return; }
  if (t.restant_s !== null && t.restant_s <= 300 && !tempsAverti) {
    tempsAverti = true; const mn = Math.max(1, Math.ceil(t.restant_s / 60));
    const a = document.createElement("div"); a.className = "alerte-temps"; a.textContent = `⏰ Encore ${mn} minute${mn > 1 ? "s" : ""} aujourd'hui`;
    document.body.appendChild(a); setTimeout(() => a.remove(), 8000);
    if (!enJeu) dire(`Attention, il te reste ${mn} minute${mn > 1 ? "s" : ""} aujourd'hui.`);
  }
}
setInterval(() => { if (document.visibilityState === "visible" && enfant && pile.length > 1 && pile[pile.length - 1] !== finTemps) majTemps(true); }, 30000);

// 0.10.9 : une couleur par matière (liseré en haut des cartes de jeux)
const COULEUR_CAT = { sons: "#ff8a5c", francais: "#ff6b8b", nombres: "#38bdf8", problemes: "#2ee59d", anglais: "#a78bfa", monde: "#2dd4bf", histoire: "#f5b041", sciences: "#84cc16" };
function pageEnfant() {
  if (enfantSurTablette() && tempsEtat && tempsEtat.bloque) { pile = [accueil, finTemps]; return afficher(finTemps); }
  titre.innerHTML = titreProfil(enfant); majBadge(); appliquerFond(enfant.fond);
  const jeux = Object.entries(JEUX).filter(([, j]) => enfant.niveau_scolaire === "TOUS" || [].concat(j.niveau).includes(enfant.niveau_scolaire));
  ecran.innerHTML = `<div class="carte tirelire"><span class="ico">🐷</span><div><b>Mes pièces de platine : ${eur(enfant.tirelire)}</b>
      <div class="info">Gagné aujourd'hui : ${eur(enfant.gagne_jour)} sur ${eur(enfant.max_jour)} maximum</div>
      <div class="barre"><div style="width:${Math.min(100, 100 * enfant.gagne_jour / enfant.max_jour)}%"></div></div>
      <div class="info" style="margin-top:8px">Révisions du jour : ${Math.min(enfant.xp_quiz_jour, enfant.xp_max_jour)} / ${enfant.xp_max_jour} XP · 🎮 récré à ${enfant.xp_objectif_jour} XP</div>
      <div class="barre repere" style="--obj:${100 * enfant.xp_objectif_jour / enfant.xp_max_jour}%"><div style="width:${Math.min(100, 100 * enfant.xp_quiz_jour / enfant.xp_max_jour)}%;background:linear-gradient(90deg,var(--bleu),var(--vert))"></div></div></div></div>
    <div class="raccourcis"><button class="carte rac" id="b-bo">${ico("shopping-bag")}<span>Boutique</span></button>
      <button class="carte rac" id="b-av"><span class="rac-av">${avImg(enfant.avatar)}</span><span>Avatars</span></button>
      <button class="carte rac" id="b-hi">${ico("scroll-text")}<span>Mes points</span></button></div>
    <button class="carte recre ${enfant.recre_libre || enfant.xp_quiz_jour >= enfant.xp_objectif_jour ? "ouverte" : ""}" id="b-recre">${enfant.recre_libre ? imgR("recre", "rec-ico") + " <b>Récré illimitée</b> <small>· compte de test</small>"
      : enfant.xp_quiz_jour >= enfant.xp_objectif_jour
      ? (enfant.recre_bonus_minutes && enfant.xp_quiz_jour >= enfant.xp_max_jour
        ? `${imgR("recre", "rec-ico")} <b>Super récré !</b> Tu as gagné ${enfant.recre_bonus_minutes} minutes de mini-jeux en plus`
        : `${imgR("recre", "rec-ico")} <b>La récré est ouverte !</b> Mini-jeux pendant ${enfant.recre_minutes || 10} minutes${enfant.recre_bonus_minutes ? ` <small>· +${enfant.recre_bonus_minutes} min si tu vas jusqu'à ${enfant.xp_max_jour} XP</small>` : ""}`)
      : `${imgR("recre", "rec-ico grise")} <b>Récré</b> : encore ${enfant.xp_objectif_jour - enfant.xp_quiz_jour} XP pour débloquer les mini-jeux`}</button>
    ${enfant.xp_quiz_jour >= enfant.xp_max_jour ? `<div class="carte fini-jour">🎉 <b>Bravo, tes révisions du jour sont finies !</b><br>${enfant.recre_bonus_minutes ? `Tu as gagné <b>${enfant.recre_bonus_minutes} minutes de récré</b> en plus ! ` : ""}Tu peux encore t'entraîner, mais sans gagner de points ni de pièces. Le mieux maintenant : va jouer, lire ou dessiner, et reviens demain !</div>` : ""}
    ${jeux.length ? "" : `<div class="carte fini-jour">🚧 <b>Les jeux de ta classe arrivent bientôt !</b><br>En attendant, demande à papa ou maman de choisir une autre classe dans l'espace parents.</div>`}
    ${CATS.map(([c, t]) => [t, jeux.filter(([, j]) => (j.cat || "nombres") === c)]).filter(([, l]) => l.length).map(([t, l]) => `<p class="section">${t}</p>
    <div class="grille jeux">${l.map(([k, j]) => { const b = bloque(j); const nv = [].concat(j.niveau || []), cl = nv.length > 2 ? `${nv[0]}–${nv[nv.length - 1]}` : nv.join("·");
      return `<button class="carte jeu ${b ? "bloque" : ""}" data-k="${k}" style="--cat:${COULEUR_CAT[j.cat || "nombres"] || "var(--bleu)"}">${enfant.niveau_scolaire === "TOUS" && cl ? `<span class="niv-jeu">${cl}</span>` : ""}${tuileJeu(b === "parfait" ? "_parfait" : b ? "_bloque" : k)}${j.nom}${b ? `<small>${b === "meme" ? "fais un autre jeu" : b === "parfait" ? "déjà 100 % aujourd'hui" : "fini pour aujourd'hui"}</small>` : (enfant.bonus_a_revoir > 1 && (enfant.a_revoir || []).includes(j.nom) ? `<small>✨ points bonus</small>` : (enfant.maitrises || []).includes(j.nom) && [].concat(j.niveau).every(x => CRAN_CLASSES.includes(x)) ? `<small>💪 version champion</small>` : "")}</button>`; }).join("")}</div>`).join("")}
`;
  ecran.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
    const raison = bloque(JEUX[b.dataset.k]);
    if (raison) { b.classList.add("secoue"); setTimeout(() => b.classList.remove("secoue"), 600); return dire(raison === "meme" ? "Tu viens de faire ce jeu ! Choisis-en un autre." : "Ce jeu est fini pour aujourd'hui. Choisis-en un autre !"); }
    nav(() => jouer(b.dataset.k), JEUX[b.dataset.k].nom);
  });
  $("#b-av").onclick = () => nav(avatars, "Avatars et fonds");
  $("#b-recre").onclick = () => nav(pageRecre, "🎮 La récré");
  majCarteRecre();
  $("#b-bo").onclick = () => nav(boutique, "La boutique");
  $("#b-hi").onclick = () => nav(historique, "Mes points");
  if (["PS", "MS", "GS", "CP"].includes(enfant.niveau_scolaire)) dire(direBonjour ? `Bonjour ${enfant.nom} ! Choisis ton jeu.` : "Choisis ton activité.");
  direBonjour = false;
}

// la carte de la récré dit combien de temps il reste (ou que c'est fini pour aujourd'hui)
async function majCarteRecre() {
  if (!enfant || enfant.recre_libre || enfant.xp_quiz_jour < enfant.xp_objectif_jour) return;
  const id = enfant.id; let r; try { r = await api(`/api/recre/${id}`); } catch (e) { return; }
  const b = $("#b-recre"); if (!b || !enfant || enfant.id !== id || !r.debloquee) return;
  if (r.secondes_restantes <= 0) {
    b.classList.remove("ouverte");
    b.innerHTML = !r.bonus_debloque && r.bonus_minutes > 0
      ? `🛝 <b>Récré finie… pour l'instant !</b> <small>· +${r.bonus_minutes} min si tu vas jusqu'à ${r.objectif_bonus} XP</small>`
      : "🛝 <b>Récré finie pour aujourd'hui</b> · reviens demain !";
  } else {
    const min = Math.ceil(r.secondes_restantes / 60);
    b.innerHTML = `🎮 <b>La récré est ouverte !</b> Il te reste ${min} minute${min > 1 ? "s" : ""} de mini-jeux`;
  }
}

// même jeu deux fois de suite, ou trop de parties dans la journée : bloqué (sauf en entraînement, quand les révisions du jour sont finies)
function bloque(j) {
  if (!enfant || enfant.niveau_scolaire === "TOUS" || enfant.xp_quiz_jour >= enfant.xp_max_jour) return null;
  if (enfant.dernier_jeu === j.nom) return "meme";
  if (enfant.sans_faute_fini && (enfant.parfaits_jour || []).includes(j.nom)) return "parfait";
  if (enfant.parties_max_jeu && (enfant.parties_jeu || {})[j.nom] >= enfant.parties_max_jeu) return "max";
  return null;
}
// félicitations : on pioche sans redire la même tant qu'il en reste d'autres
const FELICITATIONS = ["Bravo !", "Bien joué !", "Bonne réponse !", "Félicitations !", "Super !", "Génial !", "Tu as trouvé !", "Excellent !", "Champion !", "C'est ça !", "Parfait !", "Trop fort !", "Oui, bravo !", "Magnifique !", "Tu es un as !"];
let felicitationsDispo = [];
const felicitation = () => { if (!felicitationsDispo.length) felicitationsDispo = melange(FELICITATIONS); return felicitationsDispo.pop(); };
const VITESSES = [{ ico: "⚡", nom: "Éclair", dit: "Éclair !" }, { ico: "🚀", nom: "Rapide", dit: "Rapide !" }, { ico: "🐢", nom: "Bien", dit: "Bravo !" }, { ico: "⏳", nom: "Un peu lent", dit: "C'est juste, mais un peu lent !" }];
let CONFIG = { chrono: [6, 12, 25], chrono_xp: [4, 3, 2, 1], chrono_pieces: [2, 1, 1, 0] };
fetch("/api/config").then(r => r.json()).then(c => CONFIG = c).catch(() => {});
// jauge du chrono : 4 zones colorées (⚡ 🚀 🐢 ⏳) et un curseur qui avance avec le temps
function jauge() {
  const [e, r, l] = CONFIG.chrono, max = l * 1.25, w = x => (100 * x / max).toFixed(2) + "%";
  const zones = [[0, e, "var(--vert)"], [e, r, "var(--jaune)"], [r, l, "#ff9f43"], [l, max, "var(--rouge)"]];
  return `<div class="chrono"><div class="jauge">${zones.map(([a, b, c], n) => `<div class="zone" style="left:${w(a)};width:${w(b - a)};background:${c}">${VITESSES[n].ico}</div>`).join("")}<div id="curseur"></div></div><span id="chs">⏱️</span></div>`;
}
async function jouer(k, sansRegle) {
  enJeu = true;
  try { CONFIG = await api("/api/config"); } catch (e) {}
  window.JEU_EN_COURS = k;   // palier du jeu (cran en plus s'il est maîtrisé), voir jeux.js
  const jeu = JEUX[k], N = jeu.n, res = [], vit = [], bonus = { defis: 0, defis_rates: 0, ops: 0 }, recentes = [], vues = new Set();   // vues : questions déjà posées dans la partie
  const entrainement = enfant.xp_quiz_jour >= enfant.xp_max_jour;
  let i = 0, verrou = false, sel = null, t0 = null, anim = null;
  const etape = () => {
    const estDefi = !!jeu.defi && i > 0 && Math.random() < 0.2;   // ~1 question sur 5 : notion simple de la classe au-dessus
    let q;   // jamais deux fois la même question dans une partie, et pas la même réponse que lors des deux questions d'avant
    const cle = x => `${x.consigne}|${x.dire}|${x.bonne}`;
    for (let essai = 0; essai < 60; essai++) {
      q = estDefi ? jeu.defi() : jeu.gen();
      if (vues.has(cle(q))) continue;                                  // déjà posée : on en tire une autre
      if (essai < 30 && recentes.includes(String(q.bonne))) continue;  // même réponse que juste avant : on évite si possible
      break;
    }
    vues.add(cle(q)); recentes.push(String(q.bonne)); if (recentes.length > 2) recentes.shift();
    verrouPartie(true);
    sel = null; verrou = false; t0 = null; cancelAnimationFrame(anim);
    const dit = (estDefi ? "Question défi ! " : "") + q.dire;
    const prog = `<div class="progression">${Array.from({ length: N }, (_, j) => `<span class="${j < i ? (res[j] ? "ok" : "ko") : j === i ? "cur" : ""}"></span>`).join("")}</div>${entrainement ? `<div class="entr">🏋️ Entraînement : sans points</div>` : ""}${estDefi ? `<div class="defi">${ico("zap")} Question défi !</div>` : ""}`;
    const haut = (consigne, chrono) => `<div class="question">${q.gros ? `<div class="gros ${q.petit ? "moyen" : ""}">${q.gros}</div>` : ""}<div class="consigne">${consigne}</div>
      <button class="haut-parleur" id="reec">${ico("volume-2")} Réécouter</button>${chrono ? jauge() : ""}</div>`;
    const tic = () => {
      if (t0 === null || verrou) return;
      const t = (performance.now() - t0) / 1000, [e, r, l] = CONFIG.chrono, niv = t < e ? 0 : t < r ? 1 : t < l ? 2 : 3;
      const cur = $("#curseur"); if (!cur) return;
      cur.style.left = Math.min(100, 100 * t / (l * 1.25)) + "%";
      $("#chs").textContent = `${VITESSES[niv].ico} ${Math.floor(t)} s`;
      anim = requestAnimationFrame(tic);
    };
    // problèmes : d'abord choisir l'opération, ensuite le résultat
    if (q.op) {
      const question = q.opPremier ? "Quelle opération faut-il faire en premier ?" : "Quelle opération faut-il faire ?";
      ecran.innerHTML = prog + haut(q.consigne, false) + `<p class="section centre">${question}</p><div class="reponses ops">${Object.keys(OPS).map(o => `<button class="rep" data-o="${o}">${o}</button>`).join("")}</div>`;
      $("#reec").onclick = () => dire(dit + " " + question);
      setTimeout(() => dire(dit + " " + question), 250);
      let fait = false;
      ecran.querySelectorAll("[data-o]").forEach(b => b.onclick = async () => {
        if (fait) return; fait = true;
        const ok = b.dataset.o === q.op; if (ok) bonus.ops++;
        b.classList.add(ok ? "bon" : "faux"); if (!ok) { b.classList.add("secoue"); ecran.querySelector(`[data-o="${q.op}"]`).classList.add("bon"); }
        if (!ok && q.pourquoi) {   // on explique pourquoi cette opération
          const t = `Il fallait faire ${OPS[q.op]} : ${q.pourquoi}.`;
          return boiteExplication(t, t, dire(`Non. ${t}`), () => reponses(true));
        }
        const p = dire(ok ? `Oui, il faut faire ${OPS[q.op]} !` : `Non, il fallait faire ${OPS[q.op]}.`);
        await Promise.race([Promise.resolve(p), new Promise(r => setTimeout(r, 8000))]);
        setTimeout(() => reponses(true), 300);
      });
    } else reponses(false);

    function reponses(apresOp) {
      const pave = `<div class="saisie"><div class="ecran-saisie" id="sv">&nbsp;</div><div class="pave">${["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✔"].map(t => `<button class="touche ${t === "✔" ? "ok" : ""}" data-t="${t}">${t}</button>`).join("")}</div></div>`;
      ecran.innerHTML = prog + haut(apresOp ? `${q.consigne}<br><b>Quel est le résultat ?</b>` : q.consigne, jeu.chrono) + (q.saisie ? pave : "") + `
        <div class="reponses" ${q.saisie ? "hidden" : ""}>${q.choix.map((c, j) => `<button class="rep ${c.mot ? "mot" : ""} ${c.img ? "img" : ""} ${c.couleur ? "couleur" : ""}" data-j="${j}" style="${c.couleur ? `background:${c.couleur}` : ""}">${c.label}</button>`).join("")}</div>
        ${q.lireChoix ? `<p style="text-align:center"><button class="primaire" id="valider" disabled>✔ Valider</button></p>` : ""}`;
      $("#reec").onclick = () => dire(apresOp ? "Quel est le résultat ?" : q.reecoute || dit);
      setTimeout(() => { const p = dire(apresOp ? "Quel est le résultat ?" : dit); if (jeu.chrono) Promise.race([Promise.resolve(p), new Promise(r => setTimeout(r, 6000))]).then(() => { if (!verrou) { t0 = performance.now(); tic(); } }); }, 250);
      const boutons = [...ecran.querySelectorAll(".rep")];
      const repondre = (j, tape) => {
        if (verrou) return; verrou = true;
        const c = q.saisie ? { valeur: tape, label: String(tape) } : q.choix[j], ok = c.valeur === q.bonne;
        res.push(ok); cancelAnimationFrame(anim);
        if (estDefi) ok ? bonus.defis++ : bonus.defis_rates++;
        let niv = null;
        if (jeu.chrono && ok) {
          const t = t0 === null ? 0 : (performance.now() - t0) / 1000, [e, r, l] = CONFIG.chrono;
          niv = t < e ? 0 : t < r ? 1 : t < l ? 2 : 3; vit.push(niv);
          $("#chs").textContent = `${VITESSES[niv].ico} ${VITESSES[niv].nom} ! +${CONFIG.chrono_xp[niv]} XP`;
        }
        if (q.saisie) { const sv = $("#sv"); sv.classList.add(ok ? "bon" : "faux"); if (!ok) { sv.innerHTML = `<s>${tape}</s> → ${q.bonne}`; sv.classList.add("secoue"); } }
        else { boutons[j].classList.add(ok ? "bon" : "faux");
        if (!ok) { boutons[j].classList.add("secoue"); boutons[q.choix.findIndex(x => x.valeur === q.bonne)].classList.add("bon"); } }
        const parle = q.parle || (v => { const x = q.choix.find(y => y.valeur === v); return String((x && x.label) || v); });
        const bravo = estDefi ? "Défi réussi, bravo !" : niv === 0 || niv === 1 ? `${VITESSES[niv].dit} ${felicitation()}` : niv === 3 ? VITESSES[3].dit : felicitation();
        const ex = q.explique, exE = ex && (typeof ex === "object" ? ex.ecrit : ex), exD = ex && (typeof ex === "object" ? ex.dit : ex);
        const parole = dire(ok ? bravo : `Tu t'es trompé ! Tu as choisi ${parle(c.valeur)} ; il fallait choisir ${parle(q.bonne)} ! ${exD || ""}`);
        if (ok) pluie(estDefi ? ["⭐", "🏅", "✨"] : niv === 0 ? ["⚡", "⭐", "✨"] : ["⭐", "✨"], estDefi || niv === 0 ? 12 : 6);
        const suite = () => { i++; i < N ? etape() : fin(k, res, jeu.chrono ? vit : null, bonus); };
        if (ok) Promise.race([Promise.resolve(parole), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(suite, niv === 3 ? 900 : 400));
        else if (exE) boiteExplication(exE, exD, parole, suite);
        else Promise.race([Promise.resolve(parole), new Promise(r => setTimeout(r, 15000))]).then(() => setTimeout(suite, 1500));
      };
      boutons.forEach((b, j) => b.onclick = () => {
        if (q.lireChoix) { dire(q.choix[j].dit || q.choix[j].label); sel = j; boutons.forEach(x => x.style.outline = ""); b.style.outline = "4px solid var(--jaune)"; $("#valider").disabled = false; }
        else repondre(j);
      });
      if (q.lireChoix) $("#valider").onclick = () => sel !== null && repondre(sel);
      if (q.saisie) {
        let tape = "";
        const touche = t => {
          if (verrou) return;
          if (t === "⌫") tape = tape.slice(0, -1); else if (t === "✔") { if (tape) repondre(null, Number(tape)); return; } else if (tape.length < 6) tape = (tape + t).replace(/^0+(?=\d)/, "");
          $("#sv").innerHTML = tape || "&nbsp;";
        };
        ecran.querySelectorAll(".touche").forEach(b => b.onclick = () => touche(b.dataset.t));
        document.onkeydown = e => { if (!document.getElementById("sv")) return; if (/^\d$/.test(e.key)) touche(e.key); else if (e.key === "Backspace") touche("⌫"); else if (e.key === "Enter") touche("✔"); };
      }
    }
  };
  // avant la première question : la règle du jeu, affichée et lue (de la petite section au CP)
  if (!sansRegle && ["PS", "MS", "GS", "CP"].includes(enfant.niveau_scolaire) && typeof regleDe === "function") {
    const regle = regleDe(k, jeu), dit = `${jeu.nom}. ${regle}`;
    ecran.innerHTML = `<div class="carte regle" style="--cat:${COULEUR_CAT[jeu.cat || "nombres"] || "var(--bleu)"}">${tuileJeu(Object.keys(JEUX).find(x => JEUX[x] === jeu), "grande")}<h2>${jeu.nom}</h2><p>${regle}</p>
      <p><button class="haut-parleur" id="rregle">${ico("volume-2")} Réécouter</button></p><p><button class="primaire" id="go">C'est parti ➜</button></p></div>`;
    dire(dit);
    $("#rregle").onclick = () => dire(dit);
    $("#go").onclick = () => { taire(); etape(); };
    return;
  }
  etape();
}

async function fin(k, res, vit, bonus = {}) {
  enJeu = false; verrouPartie(false);
  const bonnes = res.filter(Boolean).length, total = res.length;
  const corps = { enfant: enfant.id, jeu: JEUX[k].nom, bonnes, total, ...bonus }; if (vit) corps.vitesses = vit;
  let r; try { r = await api("/api/resultat", corps); } catch (e) { r = { xp: 0, erreur: true }; }
  const avant = enfant.niveau; if (r.enfant) { enfant = r.enfant; majBadge(); }
  const monte = r.enfant && r.enfant.niveau > avant;
  ecran.innerHTML = `<div class="fin carte">
      <div class="gros">${bonnes === total ? "🏆" : bonnes >= total / 2 ? "😃" : "💪"}</div>
      <h2>${bonnes} / ${total} bonnes réponses</h2>
      ${bonus.defis ? `<p style="font-size:1.3rem">🏅 ${bonus.defis} question${bonus.defis > 1 ? "s" : ""} défi réussie${bonus.defis > 1 ? "s" : ""} !</p>` : ""}
      ${bonus.ops ? `<p style="font-size:1.1rem">🧠 Bonne opération trouvée ${bonus.ops} fois</p>` : ""}
      ${vit && vit.length ? `<p style="font-size:1.4rem">${VITESSES.map((v, n) => vit.filter(x => x === n).length ? `${v.ico} × ${vit.filter(x => x === n).length}` : "").filter(Boolean).join(" · ")}</p>` : ""}
      <div class="xp">+${r.xp} XP · +${eur(r.cents || 0)}</div>
      ${r.plafond_atteint ? `<p>Tu as gagné les ${eur(enfant.max_jour)} maximum d'aujourd'hui. Reviens demain pour remplir ta tirelire !</p>` : ""}
      ${r.bonus_a_revoir ? `<p>✨ Bonus « jeu à revoir » : +${r.bonus_a_revoir} XP en plus. Continue, tu progresses !</p>` : ""}
      ${r.entrainement ? `<p>🏋️ C'était de l'entraînement : tes révisions du jour étaient déjà finies. Bravo quand même !</p>` : ""}
      ${r.xp_fini ? `<p>🎉 Tu as fini tes révisions du jour ! Va jouer, et reviens demain pour gagner encore des points.</p>` : ""}
      ${monte ? `<p class="xp">Niveau ${enfant.niveau} ! Nouvel avatar : ${enfant.avatars_debloques.slice(-1)[0]}</p>` : ""}
      <p>Dans ta tirelire : <b>${eur(enfant.tirelire)}</b></p>
      ${r.repetition ? `<p>🔁 ${r.repetition === "meme" ? "Ce jeu vient d'être fait : pas de points cette fois." : r.repetition === "parfait" ? "Tu as déjà réussi ce jeu sans faute aujourd'hui : pas de points cette fois." : "Ce jeu a déjà rapporté assez de points aujourd'hui."} Choisis un autre jeu !</p>` : ""}
      ${tempsEtat && tempsEtat.bloque && enfantSurTablette() ? `<p>⏰ C'était la dernière partie pour aujourd'hui !</p>` : ""}
      <button class="primaire" id="menu">${ico("gamepad-2")} Choisir un autre jeu</button>${bloque(JEUX[k]) || (tempsEtat && tempsEtat.bloque && enfantSurTablette()) ? "" : `<button class="secondaire" id="rejouer">${ico("refresh-cw")} Rejouer</button>`}
    </div>`;
  pluie(bonnes === total ? ["⭐", "🎉", "✨", "🏆"] : ["⭐"], bonnes === total ? 30 : 8);
  dire(`${bonnes} sur ${total} ! Tu gagnes ${r.xp} points` + (r.cents ? ` et ${eurDit(r.cents)}.` : ".") + (monte ? ` Niveau ${enfant.niveau} !` : ""));
  if ($("#rejouer")) $("#rejouer").onclick = () => jouer(k, true);
  $("#menu").onclick = () => { pile.pop(); pageEnfant(); };
  if (monte) celebrerNiveau(r);
}

// 0.10.16 : passage de niveau en carte de fête par-dessus la fin de partie (nouvel avatar sur son socle, gains, fanfare)
const NOM_AV = { "🐣": "Poussin", "🐱": "Chat", "🐶": "Chien", "🦊": "Renard", "🐼": "Panda", "🐨": "Koala", "🐯": "Tigre", "🦁": "Lion", "🐸": "Grenouille", "🐙": "Pieuvre", "🦄": "Licorne", "🐲": "Dragon", "🦖": "Dino", "🚀": "Fusée", "🤖": "Robot", "👑": "Couronne", "🐵": "Singe", "🥳": "Chat fêtard", "🐰": "Lapin", "🐷": "Cochon" };
const IMG_AV = { "🐱": "chat", "🦊": "renard", "🐸": "grenouille", "🐲": "dragon", "🚀": "fusee", "👑": "couronne" };   // ceux qui ont une illustration
function fanfare() {
  try {
    const ctx = sonCtx();
    [523, 659, 784, 1047].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .13; o.type = "triangle"; o.frequency.value = f; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + (i === 3 ? .7 : .25)); o.start(t); o.stop(t + .75); });
  } catch (e) {}
}
// le fêtard : visage en SVG animé (rebond, chapeau qui gigote, joues qui gonflent, langue de belle-mère qui se déroule)
function fetard() {
  return `<svg class="ft" viewBox="0 0 140 130" aria-hidden="true"><defs>
    <radialGradient id="ftV" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff2a0"/><stop offset=".55" stop-color="#ffc928"/><stop offset="1" stop-color="#ef9a00"/></radialGradient>
    <pattern id="ftR" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#7c4dff"/><rect width="4" height="8" fill="#22d3ee"/></pattern>
    <pattern id="ftC" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="10" height="10" fill="#ff5d9e"/><rect width="5" height="10" fill="#38e1c4"/></pattern></defs>
    <g class="ft-corps">
      <circle cx="58" cy="72" r="44" fill="url(#ftV)" stroke="#c87400" stroke-width="2"/>
      <ellipse class="ft-joue" cx="33" cy="84" rx="9" ry="6" fill="#ff7a5c" opacity=".5"/><ellipse class="ft-joue" cx="80" cy="84" rx="9" ry="6" fill="#ff7a5c" opacity=".5"/>
      <g class="ft-yeux" fill="none" stroke="#5a3300" stroke-width="4.5" stroke-linecap="round"><path d="M30 66q9-10 18 0"/><path d="M62 66q9-10 18 0"/></g>
      <path d="M56 86q8 2 3 6q6 3-1 7" fill="none" stroke="#5a3300" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="ft-langue"><rect x="62" y="90" width="58" height="8" rx="4" fill="url(#ftR)"/><circle class="ft-bout" cx="119" cy="94" r="5" fill="#22d3ee"/></g>
      <circle class="ft-rouleau" cx="70" cy="94" r="7" fill="none" stroke="url(#ftR)" stroke-width="6"/>
      <g class="ft-chapeau"><path d="M56 32 L92 8 L80 46 Z" fill="url(#ftC)" stroke="#a0306a" stroke-width="2" stroke-linejoin="round"/><circle cx="92" cy="8" r="6" fill="#ffd84d" stroke="#d99a00" stroke-width="1.5"/></g>
    </g></svg>`;
}
function pouet(ctx) {
  try { ctx = ctx || sonCtx(); const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = "sawtooth"; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(520, t + .18); o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.08, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.start(t); o.stop(t + .32); } catch (e) {}
}
function animerFetard(o) {
  const f = o.querySelector(".nf-fete"), bout = () => o.querySelector(".ft-bout");
  const confettis = () => { if (typeof eclats === "function" && bout()) eclats(bout(), ["#ff5d9e", "#38e1c4", "#ffd84d", "#7c4dff", "#2ee59d"], 9); };
  let n = 0; const t = setInterval(() => { if (!document.body.contains(o)) return clearInterval(t); confettis(); if (n++ < 1) pouet(); }, 1800);
  setTimeout(confettis, 450);
  f.onclick = () => { f.classList.remove("saute"); void f.offsetWidth; f.classList.add("saute"); pouet(); confettis(); };
}
function celebrerNiveau(r) {
  document.querySelectorAll(".niveau-fete").forEach(x => x.remove());
  const av = (enfant.avatars_debloques || []).slice(-1)[0], nom = NOM_AV[av] || "";
  const visuel = av ? (AV_FICHIER[av] ? avImg(av, "nf-img") : `<span class="nf-emo">${av}</span>`) : "";
  const o = document.createElement("div"); o.className = "niveau-fete";
  o.innerHTML = `<div class="nf-carte"><div class="nf-fete" title="Touche-moi !">${fetard()}</div>
      <div class="nf-plus">Tu montes d'un niveau</div><div class="nf-niv">NIVEAU ${enfant.niveau} !</div>
      ${av ? `<div class="nf-scene"><div class="nf-cone"></div><div class="nf-bulle">${visuel}</div><div class="nf-socle"></div></div>
      <div class="nf-av">Nouvel avatar${nom ? ` : ${nom}` : ""} !</div>` : ""}
      <div class="nf-gains"><span>+${r.xp} XP</span>${r.cents ? `<span>+${r.cents} 🪙</span>` : ""}</div>
      <p class="nf-tire">Dans ta tirelire : <b>${eur(enfant.tirelire)}</b></p>
      <button class="primaire nf-ok">Génial ! ➜</button>
      ${av ? `<button class="secondaire nf-av-b">Mettre mon nouvel avatar</button>` : ""}</div>`;
  document.body.appendChild(o); animerFetard(o);
  fanfare(); pluie(["⭐", "🎉", "✨", av || "🏆"], 36);
  setTimeout(() => dire(`Bravo ! Tu passes au niveau ${enfant.niveau} !` + (nom ? ` Tu débloques un nouvel avatar : ${nom} !` : "")), 700);
  o.querySelector(".nf-ok").onclick = () => o.remove();
  const b = o.querySelector(".nf-av-b");
  if (b) b.onclick = async () => {
    b.disabled = true;
    try { enfant = await api("/api/avatar", { enfant: enfant.id, avatar: av }); majBadge(); b.textContent = "C'est fait !"; setTimeout(() => o.remove(), 700); }
    catch (e) { b.textContent = "Va dans Avatars pour le choisir"; }
  };
}

// fonds d'écran : dégradé + petit motif d'émojis en filigrane
const motif = e => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><text x='10' y='40' font-size='26' opacity='.16'>${e}</text><text x='70' y='100' font-size='22' opacity='.12'>${e}</text></svg>`)}")`;
const FONDS = {
  nuit: { nom: "Nuit étoilée", fond: "radial-gradient(circle at 20% 0%,#3b2a8f 0,#1e1650 55%)", e: "✨", img: "nuit" },
  ocean: { nom: "Océan", fond: "linear-gradient(180deg,#0a4f8a,#06253f)", e: "🐠", img: "ocean" },
  jungle: { nom: "Jungle", fond: "linear-gradient(180deg,#1f6b3a,#0b2e19)", e: "🌿", img: "jungle" },
  bonbons: { nom: "Bonbons", fond: "linear-gradient(160deg,#b8327a,#5a1a6b)", e: "🍬", img: "bonbons" },
  espace: { nom: "Espace", fond: "radial-gradient(circle at 70% 20%,#1b2a6b 0,#03030f 70%)", e: "🪐", img: "espace" },
  coucher: { nom: "Coucher de soleil", fond: "linear-gradient(180deg,#e2563f,#6b2a7a 60%,#241040)", e: "🌅", img: "coucher" },
  neige: { nom: "Neige", fond: "linear-gradient(180deg,#3a6ea5,#1b3657)", e: "❄️", img: "neige" },
  lave: { nom: "Volcan", fond: "linear-gradient(180deg,#8a1c0c,#2a0703)", e: "🔥", img: "lave" },
  arcenciel: { nom: "Arc-en-ciel", fond: "linear-gradient(160deg,#c0392b,#d68910,#1e8449,#1f618d,#6c3483)", e: "🌈", img: "arcenciel" },
  ninja: { nom: "Égouts ninja", fond: "linear-gradient(180deg,#1d4d2b,#0e1f14)", e: "🐢", img: "ninja" },
  galaxie: { nom: "Galaxie", fond: "radial-gradient(ellipse at 30% 30%,#7b2ff7 0,#1a0b3d 45%,#000 100%)", e: "🌌", img: "galaxie", video: "galaxie" },
  royal: { nom: "Trésor royal", fond: "linear-gradient(160deg,#7a5a00,#3d2a00)", e: "👑", img: "royal", video: "royal" },
  orage: { nom: "Orage électrique", fond: "linear-gradient(180deg,#2b3a55,#11151f)", e: "⚡", img: "orage" },
  champignons: { nom: "Champignons géants", fond: "linear-gradient(180deg,#2e7d32,#123d16)", e: "🍄", img: "champignons" },
  cubes: { nom: "Monde en cubes", fond: "linear-gradient(180deg,#4f8f3a 0,#4f8f3a 35%,#7a5230 35%,#4a3018)", e: "🟩", img: "cubes" },
  sorciers: { nom: "Sorciers", fond: "radial-gradient(circle at 50% 10%,#5b3b8c 0,#1c0f33 70%)", e: "🧙", img: "sorciers" },
  concert: { nom: "Concert", fond: "radial-gradient(ellipse at 50% 0%,#ff4fa3 0,#5a1660 40%,#12051c 80%)", e: "🎤", img: "concert" },
  tambours: { nom: "Jungle sauvage", fond: "linear-gradient(180deg,#5d7a2a,#26340f)", e: "🥁", img: "tambours" },
  vaisseaux: { nom: "Vaisseaux de l'espace", fond: "radial-gradient(circle at 80% 80%,#24427a 0,#060a1a 60%)", e: "🛸", img: "vaisseaux", video: "vaisseaux" },
};
const ORDRE_FONDS = ["nuit", "ocean", "jungle", "bonbons", "orage", "espace", "champignons", "coucher", "cubes", "neige", "sorciers", "lave", "concert", "arcenciel", "tambours", "ninja", "vaisseaux", "galaxie", "royal"];
const fondPerso = id => ((enfant && enfant.fonds_perso) || []).find(f => f.id === id);
// animations des fonds : type de mouvement + émojis (légères : ~16 éléments, coupées si l'appareil demande moins d'animations)
const ANIM = {
  nuit: ["scintille", ["✨", "⭐"]], ocean: ["monte", ["🫧", "🫧", "🐟"]], jungle: ["tombe", ["🍃", "🌿"]], bonbons: ["tombe", ["🍬", "🍭", "🍩"]],
  orage: ["eclair", ["🌧️", "💧"]], espace: ["scintille", ["⭐", "✨", "🪐"]], champignons: ["monte", ["✨", "🍄"]], coucher: ["derive", ["🐦", "☁️"]],
  cubes: ["tombe", ["🟩", "🟫", "🟨"]], neige: ["tombe", ["❄️", "❄️", "⛄"]], sorciers: ["scintille", ["✨", "🌙", "🦉"]], lave: ["monte", ["🔥", "✨"]],
  concert: ["faisceaux", ["🎵", "🎶", "✨"]], arcenciel: ["monte", ["🌈", "☁️", "✨"]], tambours: ["tombe", ["🍃", "🥁"]], ninja: ["monte", ["🫧", "🐢"]],
  vaisseaux: ["derive", ["🛸", "🚀", "⭐"]], galaxie: ["scintille", ["⭐", "✨", "💫"]], royal: ["scintille", ["✨", "💎", "👑"]],
};
function couche() { let d = document.getElementById("deco"); if (!d) { d = document.createElement("div"); d.id = "deco"; document.body.prepend(d); } return d; }
function animerFond(id, p) {
  const d = couche(); d.innerHTML = ""; d.className = "";
  if (!id || !enfant || !enfant.fonds_animes || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (p && /\.(mp4|webm)$/.test(p.image)) { d.innerHTML = `<video src="${p.image}" autoplay muted loop playsinline></video>`; return; }
  // 0.10.29 : fond illustré animé (vidéo muette en boucle par-dessus son image fixe, qui reste si les animations sont coupées)
  const fv = FONDS[id];
  if (fv && fv.video) { d.className = "video-fond"; d.innerHTML = `<video src="${FONDS_BASE}${fv.video}.mp4" poster="${FONDS_BASE}${fv.img}.webp" autoplay muted loop playsinline></video>`; return; }
  const a = ANIM[id]; if (!a) return;
  const [type, emos] = a; d.className = type;
  if (type === "faisceaux") d.innerHTML = `<i class="faisceau f1"></i><i class="faisceau f2"></i><i class="faisceau f3"></i>`;
  if (type === "eclair") d.innerHTML = `<i class="flash"></i>`;
  for (let k = 0; k < 16; k++) {
    const s = document.createElement("span"); s.textContent = emos[k % emos.length];
    s.style.left = rnd(0, 96) + "%"; s.style.top = rnd(0, 96) + "%"; s.style.fontSize = rnd(14, 34) + "px";
    s.style.animationDuration = (type === "scintille" ? rnd(20, 50) / 10 : rnd(90, 220) / 10) + "s"; s.style.animationDelay = -rnd(0, 200) / 10 + "s";
    d.appendChild(s);
  }
}
const FONDS_BASE = AV_BASE.replace(/avatars\/$/, "fonds/");
function coucheImg() { let d = document.getElementById("fond-img"); if (!d) { d = document.createElement("div"); d.id = "fond-img"; document.body.prepend(d); } return d; }
function appliquerFond(id) {
  const p = fondPerso(id);
  if (p) { coucheImg().style.backgroundImage = ""; document.documentElement.style.background = ""; }
  animerFond(id, p);
  if (p) { document.body.style.background = /\.(mp4|webm)$/.test(p.image) ? "#1e1650" : `linear-gradient(rgba(20,12,60,.35),rgba(20,12,60,.55)), url("${p.image}") center / cover no-repeat, #1e1650`; document.body.style.backgroundAttachment = "fixed"; return; }
  const f = FONDS[id] || FONDS.nuit;
  // 0.10.24 : fonds illustrés — l'image est sur un calque fixe (background-attachment:fixed ne marche pas sur Android)
  coucheImg().style.backgroundImage = id && FONDS[id] && f.img ? `linear-gradient(rgba(10,8,40,.28),rgba(10,8,40,.42)), url("${FONDS_BASE}${f.img}.webp")` : "";
  // le fond de <body> se peindrait par-dessus le calque : avec une image, la couleur passe sur <html> et <body> devient transparent
  document.documentElement.style.background = id && FONDS[id] && f.img ? f.fond : "";
  document.body.style.background = id && FONDS[id] ? (f.img ? "transparent" : `${motif(f.e)}, ${f.fond}`) : "";
  document.body.style.backgroundAttachment = "fixed";
}
function avatars() {
  ecran.innerHTML = `<p class="section">Gagne des XP pour débloquer de nouveaux avatars (un tous les 100 XP).</p>
    <div class="avatars">${AV_LISTE.map(a => {
      const ok = enfant.avatars_debloques.includes(a);
      return `<button class="${ok ? "" : "verrou"} ${a === enfant.avatar ? "sel" : ""}" data-a="${a}" ${ok ? "" : "disabled"}>${avImg(a)}</button>`; }).join("")}</div>
    <p style="text-align:center">Encore <b>${enfant.xp_niveau_suivant} XP</b> pour le prochain !</p>`;
  const perso = (enfant.fonds_perso || []).map(p => {
    const ok = (enfant.fonds_debloques || []).includes(p.id);
    return `<button class="fond-choix ${ok ? "" : "verrou"} ${p.id === enfant.fond ? "sel" : ""}" data-f="${p.id}" ${ok ? "" : "disabled"} style="background:url('${p.image}') center / cover">
      <span class="fe">${ok ? (/\.(mp4|webm)$/.test(p.image) ? "🎬" : "") : `<span class="cadenas">${ico("lock")}</span>`}</span><span class="fond-nom">${p.nom}</span>${ok ? "" : `<small>niveau ${p.niveau}</small>`}</button>`; }).join("");
  ecran.innerHTML += `<p class="section">Mes fonds d'écran</p><div class="fonds">${perso}${ORDRE_FONDS.map(id => [id, FONDS[id]]).map(([id, f]) => {
      const ok = (enfant.fonds_debloques || ["nuit"]).includes(id), niv = (enfant.fonds_niveaux || {})[id] || 1;
      return `<button class="fond-choix ${ok ? "" : "verrou"} ${id === enfant.fond ? "sel" : ""} ${f.img ? "illu" : ""}" data-f="${id}" ${ok ? "" : "disabled"} style="background:${f.img ? `url('${FONDS_BASE}${f.img}_v.webp') center / cover, ${f.fond}` : `${motif(f.e).replace(/"/g, "&quot;")}, ${f.fond}`}">
        <span class="fe">${ok ? (f.img ? "" : f.e) : `<span class="cadenas">${ico("lock")}</span>`}</span><span class="fond-nom">${f.nom}</span>${ok ? "" : `<small>niveau ${niv}</small>`}</button>`; }).join("")}</div>`;
  ecran.querySelectorAll("[data-a]:not([disabled])").forEach(b => b.onclick = async () => { enfant = await api("/api/avatar", { enfant: enfant.id, avatar: b.dataset.a }); titre.innerHTML = titreProfil(enfant); avatars(); pluie([enfant.avatar], 10); });
  ecran.querySelectorAll("[data-f]:not([disabled])").forEach(b => b.onclick = async () => { enfant = await api("/api/fond", { enfant: enfant.id, fond: b.dataset.f }); appliquerFond(enfant.fond); avatars(); pluie([FONDS[enfant.fond] ? FONDS[enfant.fond].e : "🌟"], 10); });
}

async function historique() {
  const h = await api(`/api/historique?enfant=${enfant.id}`);
  ecran.innerHTML = `<div class="carte points-l">${h.map(x => `<div class="pt-l"><div class="pt-g"><b>${x.raison}${x.detail ? ` <span class="pt-d">(${x.detail})</span>` : ""}</b>
      <small>le ${x.ts.slice(8, 10)}/${x.ts.slice(5, 7)} à ${x.ts.slice(11, 16)}</small></div>
      <div class="pt-r"><span class="${x.delta >= 0 ? "plus" : "moins"}">${x.delta >= 0 ? "+" : ""}${x.delta} XP</span>${x.cents ? `<span class="${x.cents >= 0 ? "plus" : "moins"}">${(x.cents > 0 ? "+" : "−") + eur(Math.abs(x.cents))}</span>` : ""}</div></div>`).join("") || "<p>Rien pour l'instant</p>"}</div>`;
}

async function classement() {
  const l = (await api("/api/enfants")).filter(e => !e.test).sort((a, b) => b.xp_semaine - a.xp_semaine);
  // 0.10.6 : vrai podium (2e · 1er · 3e) avec marches dorée, argentée et bronze, puis la liste complète
  const med = ["🥇", "🥈", "🥉"], cls = ["or", "argent", "bronze"], rang = ["1<sup>er</sup>", "2<sup>e</sup>", "3<sup>e</sup>"];
  const place = i => l[i] ? `<div class="pod ${cls[i]}"><div class="pod-av"><span>${avImg(l[i].avatar)}</span><i>${med[i]}</i></div>
      <b class="pod-nom">${l[i].nom}</b><div class="pod-xp">${l[i].xp_semaine} XP</div><div class="marche">${rang[i]}</div></div>` : "";
  ecran.innerHTML = `<div class="podium2">${place(1)}${place(0)}${place(2)}</div>
    <p class="pod-note">Classement de la semaine · remis à zéro chaque lundi</p>
    <div class="carte cl-liste">${l.map((e, i) => `<div class="cl-l ${cls[i] || ""}"><span class="cl-r">${i + 1}</span><span class="cl-a">${avImg(e.avatar)}</span>
      <b>${e.nom}</b><span class="cl-x">${e.xp_semaine} XP</span></div>`).join("")}</div>`;
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const jourMois = d => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const jourMoisDit = d => `${+d.slice(8, 10)} ${MOIS[+d.slice(5, 7) - 1]}`;
const visuel = a => a.photo ? `<img class="photo" src="${a.photo}" alt="" loading="lazy">` : `<span class="ico">${a.ico}</span>`;
const grandVisuel = a => a.photo ? `<img class="grande-photo" src="${a.photo}" alt="">` : `<div class="gros">${a.ico}</div>`;
async function boutique() {
  const b = await api(`/api/boutique?enfant=${enfant.id}`); enfant.tirelire = b.tirelire; majBadge();
  ecran.innerHTML = `<div class="carte tirelire"><span class="ico">🐷</span><div><b>Mes pièces de platine : ${eur(b.tirelire)}</b>
      <div class="info">Économise pour t'offrir ce que tu veux !</div></div></div>
    ${(() => {
      const carte = a => {
        const ok = b.tirelire >= a.prix && !a.prochain, pc = Math.min(100, Math.round(100 * b.tirelire / a.prix));
        return `<button class="carte jeu article ${a.type !== "jouet" ? "special" : ""} ${ok ? "" : "cher"}" data-id="${a.id}">${visuel(a)}<span class="art-nom">${a.nom}</span>
          <div class="prix">${eur(a.prix)}</div>${a.prochain ? `<div class="info">De nouveau le ${jourMois(a.prochain)}</div>`
          : ok ? "" : `<div class="jauge-prix"><i style="width:${pc}%"></i></div><div class="info">${b.tirelire} / ${a.prix}</div>`}</button>`; };
      const spec = b.articles.filter(a => a.type !== "jouet"), jouets = b.articles.filter(a => a.type === "jouet");
      return `${spec.length ? `<div class="speciaux">${spec.map(carte).join("")}</div>` : ""}<div class="grille-boutique">${jouets.map(carte).join("")}</div>`; })()}
    <p class="section">Mes achats :</p>
    <div class="carte" style="text-align:left"><table>${b.achats.map(x => `<tr><td>${x.ico} ${x.nom}</td><td>${eur(x.prix)}</td><td style="white-space:nowrap">${x.statut === "fait" ? "✅ reçu" : "⏳ en préparation"}</td></tr>`).join("") || "<tr><td>Pas encore d'achat</td></tr>"}</table></div>`;
  ecran.querySelectorAll(".article").forEach(btn => btn.onclick = () => {
    const a = b.articles.find(x => x.id === btn.dataset.id);
    if (a.prochain) { dire(`Tu l'as déjà eu. Tu pourras le reprendre le ${jourMoisDit(a.prochain)}.`); btn.classList.add("secoue"); setTimeout(() => btn.classList.remove("secoue"), 400); return; }
    if (b.tirelire < a.prix) { dire(`Il te manque ${eurDit(a.prix - b.tirelire)}. Continue à jouer !`); btn.classList.add("secoue"); setTimeout(() => btn.classList.remove("secoue"), 400); return; }
    confirmer(a, b.tirelire);
  });
}

function confirmer(a, tirelire) {
  ecran.innerHTML = `<div class="fin carte">${grandVisuel(a)}<h2>${a.nom}</h2>
      <p class="xp">${eur(a.prix)}</p><p>Il te restera <b>${eur(tirelire - a.prix)}</b>.</p>
      <button class="primaire" id="oui">✔ J'achète</button><button class="primaire" id="non" style="background:#8a86b8">✖ Non, j'économise</button></div>`;
  dire(`Tu veux acheter ${a.nom} pour ${eurDit(a.prix)} ? Il te restera ${eurDit(tirelire - a.prix)}.`);
  $("#non").onclick = () => boutique();
  $("#oui").onclick = async () => {
    const r = await api("/api/acheter", { enfant: enfant.id, article: a.id }); enfant = r.enfant; majBadge();
    if (a.id === "tirage") return tirage(r.obtenu);
    ecran.innerHTML = `<div class="fin carte">${grandVisuel(r.obtenu)}<h2>Acheté !</h2><p>${r.obtenu.nom}</p>
      <p>${a.type === "switch" ? "Papa ou maman vont ajouter ton temps d'écran." : "Il va être fabriqué pour toi !"}</p><button class="primaire" id="ok">👍 Super</button></div>`;
    pluie(["🪙", "✨", r.obtenu.ico], 20); dire(`Bravo ! Tu as acheté ${r.obtenu.nom}.`);
    $("#ok").onclick = () => boutique();
  };
}

function tirage(obtenu) {
  const icos = ["🔑", "🌀", "🌪️", "🎵", "⚪", "🎶", "🐱", "🪀", "🐴", "🐉", "🦄", "🐲"]; let k = 0;
  ecran.innerHTML = `<div class="fin carte"><div class="gros" id="roue">🎁</div><h2 id="t-nom">Tirage en cours…</h2><div id="t-suite"></div></div>`;
  dire("Tirage en cours !");
  const t = setInterval(() => { $("#roue").textContent = icos[k++ % icos.length]; }, 90 + k);
  setTimeout(() => {
    clearInterval(t); if (obtenu.photo) $("#roue").outerHTML = grandVisuel(obtenu); else $("#roue").textContent = obtenu.ico; $("#t-nom").textContent = obtenu.nom;
    $("#t-suite").innerHTML = `<p>Papa va l'imprimer pour toi !</p><button class="primaire" id="ok">🎉 Trop bien</button>`;
    pluie(["🎉", "✨", obtenu.ico], 30); dire(`Tu as gagné : ${obtenu.nom} !`);
    $("#ok").onclick = () => boutique();
  }, 2600);
}

function pluie(emojis, n) {
  const p = $("#pluie");
  for (let k = 0; k < n; k++) { const e = document.createElement("i"); e.textContent = pick(emojis); e.style.left = rnd(0, 95) + "vw"; e.style.animationDelay = (Math.random() * .5) + "s"; p.appendChild(e); setTimeout(() => e.remove(), 2300); }
}

pile = [accueil]; accueil().catch(e => { ecran.innerHTML = `<p>Erreur de connexion : ${e.message}</p>`; });

// 0.10.18 : appui long sans menu contextuel (sauf dans les champs de saisie)
document.addEventListener("contextmenu", e => { if (!e.target.closest("input,textarea,[contenteditable]")) e.preventDefault(); });
document.addEventListener("selectstart", e => { if (!e.target.closest || !e.target.closest("input,textarea,[contenteditable]")) e.preventDefault(); });
