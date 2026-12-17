// Révisions — version tablette : le « serveur » tourne dans le navigateur.
// Toutes les requêtes /api/... de l'appli sont interceptées ici et traitées avec les mêmes règles que app/main.py.
// Données : IndexedDB de l'appareil (rien ne sort), signées pour repérer une modification faite hors de l'appli.
(() => {
  "use strict";
  const VERSION = "__VERSION__";
  // Mode « relais » (0.8) : sur un appareil inscrit (espace parents → Réglages → HTTPS et hors ligne), la version serveur
  // charge aussi ce fichier. Avec le réseau de la maison, tout passe par le serveur ; sans réseau, ce moteur prend le relais
  // avec les mêmes règles, note ce qui s'est passé et l'envoie au serveur au retour.
  const RELAIS = !!window.REVISIONS_RELAIS;
  const lireLS0 = k => { try { return localStorage.getItem(k); } catch (x) { return null; } };
  const APPAREIL = RELAIS ? lireLS0("revisions_appareil") : null;
  if (RELAIS && (!APPAREIL || !window.isSecureContext || !window.indexedDB)) return;   // appareil non inscrit : version serveur normale
  if (!RELAIS) window.AUTONOME = true;

  // ---------- SHA-256 / HMAC (sans dépendance, marche aussi hors HTTPS) ----------
  const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  function sha256(bytes) {
    const l = bytes.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n); m.set(bytes); m[l] = 0x80;
    const dv = new DataView(m.buffer); dv.setUint32(n - 4, l * 8); dv.setUint32(n - 8, Math.floor(l / 0x20000000));
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), W = new Uint32Array(64);
    const r = (x, k) => (x >>> k) | (x << (32 - k));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + 4 * i);
      for (let i = 16; i < 64; i++) W[i] = (r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3)) + W[i - 16] + (r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10)) + W[i - 7];
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    const out = new Uint8Array(32); for (let i = 0; i < 8; i++) new DataView(out.buffer).setUint32(4 * i, H[i]); return out;
  }
  const enc = s => new TextEncoder().encode(s), hex = b => [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  const hacher = s => hex(sha256(enc(s)));
  function hmac(cle, msg) {
    let k = enc(cle); if (k.length > 64) k = sha256(k);
    const ki = new Uint8Array(64), ko = new Uint8Array(64); for (let i = 0; i < 64; i++) { ki[i] = (k[i] || 0) ^ 0x36; ko[i] = (k[i] || 0) ^ 0x5c; }
    const m = enc(msg), a = new Uint8Array(64 + m.length); a.set(ki); a.set(m, 64);
    const ih = sha256(a), b = new Uint8Array(96); b.set(ko); b.set(ih, 64); return hex(sha256(b));
  }
  const aleatoire = n => hex(crypto.getRandomValues(new Uint8Array(n)));

  // ---------- stockage (IndexedDB : état + photos) ----------
  const ouvrir = () => new Promise((ok, ko) => { const r = indexedDB.open(RELAIS ? "revisions-relais" : "revisions", 1); r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("photos"); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  let BASE; const st = (nom, mode = "readonly") => BASE.transaction(nom, mode).objectStore(nom);
  const lire = (nom, k) => req(st(nom).get(k)), ecrire = (nom, k, v) => req(st(nom, "readwrite").put(v, k));

  // ---------- règles (mêmes valeurs que main.py) ----------
  const REGLAGES_DEFAUT = { xp_bonne: 2, xp_parfait: 5, pieces_bonne: 1, pieces_parfait: 2, pieces_max_jour: 50, xp_max_jour: 200, xp_objectif_jour: 100, recre_minutes: 10, fonds_animes: 1, recre_bonus_minutes: 15,
    parties_max_jeu: 3, sans_faute_fini: 1, bonus_a_revoir: 1.5, temps_max_minutes: 60, plage_debut: "08:00", plage_fin: "19:30", ratio_comportement: 0.5, switch_prix: 50, switch_minutes: 30, tirage_prix: 30, tirage_max_prix: 50, chrono_eclair: 6, chrono_rapide: 12, chrono_lent: 25,
    comportements: [{ code: "ecoute_pas", nom: "N'écoute pas", xp: -10 }, { code: "violence", nom: "Violence", xp: -10 }, { code: "hurle", nom: "Hurle", xp: -5 }, { code: "range_pas", nom: "Ne range pas", xp: -10 }, { code: "met_table", nom: "Met la table", xp: 5 }] };
  const CHRONO_XP = [4, 3, 2, 1], CHRONO_PIECES = [2, 1, 1, 0], XP_QUIZ_MAX_JOUR = 300, ECRAN_NOM = "écran";
  const NIVEAUX = ["PS", "MS", "GS", "CP", "CE1", "CE2", "CM1", "CM2", "6E", "5E", "4E", "3E", "TOUS"];
  const CATALOGUE_DEFAUT = [{ id: "petit_jouet", nom: "Petit jouet", ico: "🧸", prix: 60, grammes: 15 }, { id: "porte_cles", nom: "Porte-clés", ico: "🔑", prix: 60, grammes: 15 },
    { id: "figurine", nom: "Figurine", ico: "🦖", prix: 200, grammes: 40 }, { id: "gros_jouet", nom: "Gros jouet articulé", ico: "🐉", prix: 350, grammes: 150 }];
  const FONDS = [["nuit", 1], ["ocean", 2], ["jungle", 3], ["bonbons", 4], ["orage", 5], ["espace", 6], ["champignons", 7], ["coucher", 8], ["cubes", 9], ["neige", 10], ["sorciers", 11], ["lave", 12],
    ["concert", 13], ["arcenciel", 14], ["tambours", 15], ["ninja", 16], ["vaisseaux", 17], ["galaxie", 18], ["royal", 20]];
  const AVATARS = ["🐣", "🐱", "🐶", "🦊", "🐼", "🐨", "🐯", "🦁", "🐸", "🐙", "🦄", "🐲", "🦖", "🚀", "🤖", "👑", "🐵", "🥳", "🐰", "🐷"];
  const VIDE = () => ({ format: 1, joueurs: [], catalogue: CATALOGUE_DEFAUT, reglages: {}, fonds_perso: [], parent: {}, xp: [], achat: [], profil: {}, fond: {}, recre: {}, temps: {}, mini: [], parties: [], seq: 0 });
  const IMAGES_CODE = [["chien", "🐶", "chien"], ["chat", "🐱", "chat"], ["lion", "🦁", "lion"], ["grenouille", "🐸", "grenouille"], ["fraise", "🍓", "fraise"],
    ["banane", "🍌", "banane"], ["voiture", "🚗", "voiture"], ["fusee", "🚀", "fusée"], ["ballon", "⚽", "ballon"]], CODES_OK = new Set(IMAGES_CODE.map(x => x[0]));
  const ESSAIS_CODE = {}, CODE_ESSAIS = 3, CODE_BLOCAGE = 300;

  let E = VIDE(), CLE = null, ALTEREE = false;
  const R = () => ({ ...REGLAGES_DEFAUT, ...E.reglages });
  const joueurs = (tous = false) => tous ? E.joueurs : E.joueurs.filter(x => x.actif !== false);
  const catalogue = (tous = false) => tous ? E.catalogue : E.catalogue.filter(x => x.actif !== false);
  const pad = n => String(n).padStart(2, "0");
  const jourDe = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, ajd = () => jourDe(new Date());
  const maintenant = () => { const d = new Date(); return `${jourDe(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const debutSemaine = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return jourDe(d); };
  class Err extends Error { constructor(s, m) { super(m); this.status = s; } }
  const sauver = async () => { const t = JSON.stringify(E); await ecrire("kv", "etat", t); await ecrire("kv", "sig", hmac(CLE, t)); };

  function resume(e) {
    const mes = E.xp.filter(x => x.enfant === e.id), j = ajd(), s = (l, f) => l.reduce((a, x) => a + (f(x) || 0), 0);
    const total = s(mes, x => x.delta), jour = s(mes.filter(x => x.ts.slice(0, 10) === j), x => x.delta), semaine = s(mes.filter(x => x.ts.slice(0, 10) >= debutSemaine()), x => x.delta);
    const quiz = mes.filter(x => x.type === "quiz" && x.ts.slice(0, 10) === j), quizJour = s(quiz, x => x.delta), gagne = s(mes.filter(x => x.delta > 0), x => x.delta);
    const niveau = 1 + Math.floor(Math.max(0, gagne) / 100), debloques = AVATARS.slice(0, Math.min(AVATARS.length, niveau));
    const avatar = debloques.includes(E.profil[e.id]) ? E.profil[e.id] : debloques[debloques.length - 1];
    const perso = E.fonds_perso.filter(f => !f.enfant || f.enfant === e.id);
    const fondsOk = [...FONDS.filter(([, n]) => niveau >= n).map(([f]) => f), ...perso.filter(f => niveau >= (+f.niveau || 1)).map(f => f.id)];
    const jeuxJour = quiz.map(x => x.raison), partiesJeu = {}; jeuxJour.forEach(k => partiesJeu[k] = (partiesJeu[k] || 0) + 1);
    const gains = s(mes, x => x.cents), depenses = s(E.achat.filter(a => a.enfant === e.id), a => a.prix), ctsJour = s(mes.filter(x => x.cents > 0 && x.ts.slice(0, 10) === j), x => x.cents);
    const g = R(), { code, ...pub } = e;
    return { ...pub, code_actif: !!code, temps: tempsEtat(e), tirelire: gains - depenses, gagne_jour: ctsJour, max_jour: g.pieces_max_jour, xp_max_jour: g.xp_max_jour, xp_objectif_jour: g.xp_objectif_jour, recre_minutes: g.recre_minutes, recre_bonus_minutes: g.recre_bonus_minutes, recre_libre: !!e.test || e.niveau_scolaire === "TOUS",
      fonds_animes: g.fonds_animes, switch: !!e.switch, xp_total: total, xp_jour: jour, xp_semaine: semaine, xp_quiz_jour: quizJour, niveau, xp_niveau_suivant: niveau * 100 - Math.max(0, gagne),
      avatar, avatars_debloques: debloques, fond: fondsOk.includes(E.fond[e.id]) ? E.fond[e.id] : "nuit", fonds_debloques: fondsOk, fonds_niveaux: Object.fromEntries(FONDS), fonds_perso: perso,
      dernier_jeu: jeuxJour.length ? jeuxJour[jeuxJour.length - 1] : null, parties_jeu: partiesJeu, parties_max_jeu: g.parties_max_jeu,
      parfaits_jour: [...new Set((E.parties || []).filter(p => p.enfant === e.id && p.ts.slice(0, 10) === j && p.total >= 5 && p.bonnes === p.total - (p.defis_rates || 0)).map(p => p.jeu))],
      sans_faute_fini: !!(g.sans_faute_fini ?? 1), bonus_a_revoir: +(g.bonus_a_revoir ?? 1.5),
      a_revoir: (() => { const d = new Date(); d.setDate(d.getDate() - 29); const dep = jourDe(d), par = {};
        (E.parties || []).filter(p => p.enfant === e.id && p.ts.slice(0, 10) >= dep).forEach(p => { const x = par[p.jeu] = par[p.jeu] || [0, 0, 0]; x[0]++; x[1] += p.bonnes; x[2] += p.total; });
        return Object.keys(par).filter(k => par[k][0] >= 2 && par[k][2] > 0 && 100 * par[k][1] / par[k][2] < 60).sort(); })(),
      maitrises: (() => { const d = new Date(); d.setDate(d.getDate() - 29); const dep = jourDe(d), h = {};
        (E.parties || []).filter(p => p.enfant === e.id && p.ts.slice(0, 10) >= dep).sort((a, b) => a.ts < b.ts ? -1 : 1).forEach(p => {
          const x = h[p.jeu] = h[p.jeu] || { jours: new Set(), der: [] };
          if (p.total >= 5 && p.bonnes === p.total - (p.defis_rates || 0)) x.jours.add(p.ts.slice(0, 10));
          x.der = [...x.der, [p.bonnes, p.total]].slice(-5); });
        return Object.keys(h).filter(k => { const t = h[k].der.reduce((a, v) => a + v[1], 0); return h[k].jours.size >= 3 && t && 100 * h[k].der.reduce((a, v) => a + v[0], 0) / t >= 60; }).sort(); })() };
  }
  const getEnfant = id => { const e = joueurs().find(x => x.id === id); if (!e) throw new Err(404, "enfant inconnu"); return e; };
  const ajouterXp = (enfant, delta, cents, type, raison, detail = null) => E.xp.push({ id: ++E.seq, enfant, delta, cents, type, raison, detail, ts: maintenant() });
  // relais : ce qui se passe hors ligne est noté pour le serveur (les compteurs d'un même jour sont regroupés, sauf s'ils sont en cours d'envoi)
  function noter(ev) {
    if (!RELAIS) return;
    const j = E.journal = E.journal || [], d = j[j.length - 1];
    if (["temps", "recre", "bonus_temps"].includes(ev.t) && d && d.t === ev.t && d.enfant === ev.enfant && d.jour === ev.jour && !d.envoi) { d.s += ev.s; return; }
    j.push({ id: aleatoire(8), ts: maintenant(), ...ev });
  }
  let derniereSynchro = 0, enLigne = null;
  function etatSynchro() {
    if (!RELAIS) return { bloque: false };
    if (!derniereSynchro) return { bloque: true, message: "Ouvre Révisions une fois avec le Wi-Fi de la maison pour l'avoir hors ligne." };
    const jours = Math.floor((Date.now() - derniereSynchro) / 86400e3);
    return Date.now() - derniereSynchro > 7 * 86400e3 ? { bloque: true, jours, message: `Dernière synchro il y a ${jours} jours : repasse par le Wi-Fi de la maison pour rejouer.` } : { bloque: false, jours };
  }
  function mouvement(e, xp, pieces, typ, raison, plafonner = true) {
    const r = resume(e);
    if (pieces > 0 && plafonner) pieces = Math.max(0, Math.min(pieces, R().pieces_max_jour - r.gagne_jour));
    else if (pieces < 0) pieces = -Math.min(-pieces, Math.max(0, r.tirelire));
    ajouterXp(e.id, xp, pieces, typ, raison); return pieces;
  }
  const idDe = nom => (nom.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "")) || "joueur";

  // ---------- session parent : courte, car la tablette est partagée avec les enfants ----------
  const SESSION_MIN = 10, ESSAIS = { n: 0, bloque: 0 };
  const parentOk = () => { const t = +(sessionStorage.getItem("parent_jusqu") || 0); if (t > Date.now()) { sessionStorage.setItem("parent_jusqu", Date.now() + SESSION_MIN * 60000); return true; } return false; };
  const exigerParent = () => { if (!parentOk()) throw new Err(403, "réservé aux parents"); };
  const ouvrirSession = () => sessionStorage.setItem("parent_jusqu", Date.now() + SESSION_MIN * 60000);

  // lots avec un délai (delai_jours) obtenus trop récemment par cet enfant : id -> date de retour (AAAA-MM-JJ)
  function lotsBloques(enfant, cat) {
    const out = {};
    for (const a of cat) {
      const d = parseInt(a.delai_jours) || 0; if (d <= 0) continue;
      const der = E.achat.filter(x => x.enfant === enfant && x.article === a.id).map(x => x.ts).sort().pop(); if (!der) continue;
      const t = new Date(der.slice(0, 10) + "T12:00:00"); t.setDate(t.getDate() + d);
      const dispo = jourDe(t); if (dispo > jourDe(new Date())) out[a.id] = dispo;
    }
    return out;
  }
  function boutique(enfant) {
    const e = getEnfant(enfant), g = R(), cat = catalogue(), items = [];
    if (e.switch && g.switch_prix > 0) items.push({ id: "switch30", nom: `${g.switch_minutes} min de ${ECRAN_NOM}`, ico: "🎮", prix: g.switch_prix, type: "switch" });
    if (g.tirage_prix > 0 && cat.some(x => x.prix <= g.tirage_max_prix)) items.push({ id: "tirage", nom: "Tirage surprise : un petit jouet au hasard", ico: "🎁", prix: g.tirage_prix, type: "tirage" });
    const bl = lotsBloques(e.id, cat);
    items.push(...cat.map(a => ({ ...a, type: "jouet", ...(bl[a.id] ? { prochain: bl[a.id] } : {}) })).sort((a, b) => (!a.vedette - !b.vedette) || a.prix - b.prix));
    const mes = E.achat.filter(a => a.enfant === e.id).slice(-30).reverse().map(({ id, nom, ico, prix, type, statut, ts }) => ({ id, nom, ico, prix, type, statut, ts }));
    return { tirelire: resume(e).tirelire, articles: items, achats: mes };
  }
  // rentrée : proposer de passer chaque enfant dans la classe au-dessus (une fois par année scolaire)
  function rentree() {
    const d = new Date(), an = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
    if (E.rentree === an) return { annee: an, passages: [], restent: [] };
    const anciens = E.joueurs.filter(j => j.actif !== false && !j.test && NIVEAUX.indexOf(j.niveau_scolaire) < NIVEAUX.length - 1 && (j.classe_depuis || "") < `${an}-09-01`);
    return { annee: an, passages: anciens.filter(j => NIVEAUX.indexOf(j.niveau_scolaire) < NIVEAUX.length - 2).map(j => ({ id: j.id, nom: j.nom, de: j.niveau_scolaire, vers: NIVEAUX[NIVEAUX.indexOf(j.niveau_scolaire) + 1] })),
      restent: anciens.filter(j => j.niveau_scolaire === NIVEAUX[NIVEAUX.length - 2]).map(j => j.nom) };
  }
  // temps d'utilisation du jour (comptes de test et « tous les jeux » : sans limite)
  const hm = t => { const m = /^(\d\d):(\d\d)$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
  function tempsEtat(e) {
    const g = R(), k = `${e.id}|${ajd()}`, t = (E.temps || {})[k] || { s: 0, bonus: 0 }, libre = !!e.test || e.niveau_scolaire === "TOUS";
    const tmax = e.temps_max_minutes == null ? g.temps_max_minutes : e.temps_max_minutes, limite = libre || !tmax ? null : tmax * 60 + t.bonus;
    const d = hm(g.plage_debut), f = hm(g.plage_fin), n = new Date(), mn = n.getHours() * 60 + n.getMinutes();
    const dansPlage = libre || d === null || f === null || d === f ? true : d < f ? d <= mn && mn < f : mn >= d || mn < f;
    const restant = limite === null ? null : Math.max(0, limite - t.s), raison = !dansPlage ? "plage" : restant === 0 ? "temps" : null;
    return { utilise_s: t.s, bonus_s: t.bonus, limite_s: limite, restant_s: restant, dans_plage: dansPlage, plage_debut: g.plage_debut || "", plage_fin: g.plage_fin || "", bloque: raison !== null, raison };
  }
  const tempsDe = id => { E.temps = E.temps || {}; const k = `${id}|${ajd()}`; return E.temps[k] = E.temps[k] || { s: 0, bonus: 0 }; };
  function recreEtat(e) {
    const g = R(), r = resume(e), utilise = E.recre[`${e.id}|${ajd()}`] || 0;
    const objectifBonus = Math.min(XP_QUIZ_MAX_JOUR, g.xp_max_jour), bonus = g.recre_bonus_minutes > 0 && r.xp_quiz_jour >= objectifBonus;
    const total = Math.floor(g.recre_minutes * 60) + (bonus ? Math.floor(g.recre_bonus_minutes * 60) : 0);
    const libre = !!e.test || e.niveau_scolaire === "TOUS";   // comptes de test : récré toujours ouverte, sans limite
    return { debloquee: libre || r.xp_quiz_jour >= g.xp_objectif_jour, objectif: g.xp_objectif_jour, xp_quiz_jour: r.xp_quiz_jour, secondes_restantes: libre ? 3600 : Math.max(0, total - utilise), libre,
      bonus_debloque: bonus, bonus_minutes: g.recre_bonus_minutes, objectif_bonus: objectifBonus };
  }

  // ---------- photos : stockées dans l'appareil, montrées via des adresses blob: (avec #nom pour garder l'extension) ----------
  const URLS = {};
  const versBlob = nom => URLS[nom] ? `${URLS[nom]}#${nom}` : "";
  const sortie = v => typeof v === "string" ? (v.startsWith("/photos/") && !RELAIS ? versBlob(v.slice(8)) : v) : Array.isArray(v) ? v.map(sortie) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sortie(x)])) : v;
  const entree = v => typeof v === "string" ? v.replace(/^blob:.*#([0-9a-f]{16}\.(jpg|png|webp|gif|mp4|webm))$/, "/photos/$1") : Array.isArray(v) ? v.map(entree) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, entree(x)])) : v;
  const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", mp4: "video/mp4", webm: "video/webm" };
  const b64 = { de: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), vers: async blob => { const b = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); } };

  // ---------- mini-jeux : étoiles, classement de la semaine, records (mêmes règles que le serveur) ----------
  const MINI_SENS = { memory: "petit", simon: "grand", etoiles: "grand", labyrinthe: "petit", taquin: "petit", chemin: "petit" };
  function miniRecord(eid, jeu, variante) {
    const v = (E.mini || []).filter(x => x.enfant === eid && x.jeu === jeu && x.variante === variante).map(x => +x.valeur);
    return v.length ? (MINI_SENS[jeu] === "petit" ? Math.min(...v) : Math.max(...v)) : null;
  }
  function miniEtat() {
    const ds = debutSemaine(), d = new Date(ds + "T12:00:00"); d.setDate(d.getDate() - 7); const dp = jourDe(d);
    const vrais = joueurs().filter(j => !j.test && j.niveau_scolaire !== "TOUS");
    const somme = (a, b, id) => (E.mini || []).filter(x => x.enfant === id && x.ts.slice(0, 10) >= a && x.ts.slice(0, 10) < b);
    const classement = vrais.map(j => { const l = somme(ds, "9999", j.id); return { id: j.id, nom: j.nom, avatar: resume(j).avatar, etoiles: l.reduce((s, x) => s + x.etoiles, 0), parties: l.length }; })
      .sort((a, b) => b.etoiles - a.etoiles || a.nom.localeCompare(b.nom));
    let champion = null;
    for (const j of vrais) { const n = somme(dp, ds, j.id).reduce((s, x) => s + x.etoiles, 0); if (n > 0 && (!champion || n > champion.etoiles)) champion = { nom: j.nom, avatar: resume(j).avatar, etoiles: n }; }
    return { classement, champion };
  }

  // ---------- les routes (mêmes adresses que le serveur) ----------
  const ROUTES = [
    ["GET", /^\/api\/config$/, () => { const g = R(); return { chrono: [g.chrono_eclair, g.chrono_rapide, g.chrono_lent], chrono_xp: CHRONO_XP, chrono_pieces: CHRONO_PIECES, images_code: IMAGES_CODE }; }],
    ["GET", /^\/api\/temps\/([^/]+)$/, m => tempsEtat(getEnfant(m[1]))],
    ["POST", /^\/api\/temps\/([^/]+)\/tic$/, (m, t) => { const e = getEnfant(m[1]); if (!tempsEtat(e).bloque) { const s = Math.max(0, Math.min(+t.secondes || 0, 35)); tempsDe(e.id).s += s; noter({ t: "temps", enfant: e.id, jour: ajd(), s }); } return { ...tempsEtat(e), _sauver: true }; }],
    ["POST", /^\/api\/parent\/temps\/([^/]+)\/bonus$/, (m, b) => { exigerParent(); const e = getEnfant(m[1]), t = tempsDe(e.id); const s = Math.max(-600, Math.min(+b.minutes || 0, 180)) * 60; t.bonus = Math.max(0, t.bonus + s); noter({ t: "bonus_temps", enfant: e.id, jour: ajd(), s }); return { ...tempsEtat(e), _sauver: true }; }],
    ["POST", /^\/api\/profil\/ouvrir$/, (m, p) => {
      const e = getEnfant(p.enfant); if (!e.code) return { ok: true };
      const s = ESSAIS_CODE[e.id] = ESSAIS_CODE[e.id] || { n: 0, bloque: 0 };
      if (Date.now() < s.bloque) return { ok: false, bloque_s: Math.ceil((s.bloque - Date.now()) / 1000) };
      if (JSON.stringify(p.code) === JSON.stringify(e.code)) { s.n = 0; return { ok: true }; }
      if (++s.n >= CODE_ESSAIS) { s.n = 0; s.bloque = Date.now() + CODE_BLOCAGE * 1000; return { ok: false, bloque_s: CODE_BLOCAGE }; }
      return { ok: false, essais_restants: CODE_ESSAIS - s.n };
    }],
    ["POST", /^\/api\/parent\/profil\/([^/]+)\/debloquer$/, (m) => { exigerParent(); const e = getEnfant(m[1]); ESSAIS_CODE[e.id] = { n: 0, bloque: 0 }; return { ok: true }; }],
    ["GET", /^\/api\/enfants$/, () => joueurs().map(resume)],
    ["POST", /^\/api\/resultat$/, (m, r) => {
      const e = getEnfant(r.enfant), defis = r.defis || 0, rates = r.defis_rates || 0, ops = r.ops || 0;
      if (!(0 <= r.bonnes && r.bonnes <= r.total && r.total <= 30)) throw new Err(400, "résultat invalide");
      if (!(0 <= defis && defis <= r.bonnes && 0 <= rates && rates <= r.total - r.bonnes && 0 <= ops && ops <= r.total)) throw new Err(400, "résultat invalide");
      const g = R(), parfait = r.bonnes === r.total - rates && r.total >= 5; let xp, cts;
      if (r.vitesses != null) {
        if (r.vitesses.length !== r.bonnes || r.vitesses.some(v => ![0, 1, 2, 3].includes(v))) throw new Err(400, "chrono invalide");
        xp = r.vitesses.reduce((a, v) => a + CHRONO_XP[v], 0) + (parfait ? g.xp_parfait : 0); cts = r.vitesses.reduce((a, v) => a + CHRONO_PIECES[v], 0) + (parfait ? g.pieces_parfait : 0);
      } else { xp = r.bonnes * g.xp_bonne + (parfait ? g.xp_parfait : 0); cts = r.bonnes * g.pieces_bonne + (parfait ? g.pieces_parfait : 0); }
      xp += 2 * defis + ops;
      let bonusRevoir = 0; const mult = +(g.bonus_a_revoir ?? 1.5) || 1;
      if (mult > 1 && resume(e).a_revoir.includes(r.jeu)) { bonusRevoir = Math.round(xp * (mult - 1)); xp += bonusRevoir; cts += Math.round(cts * (mult - 1)); }
      const avant = resume(e), plafond = Math.min(XP_QUIZ_MAX_JOUR, g.xp_max_jour), entrainement = avant.xp_quiz_jour >= plafond;
      const repetition = avant.dernier_jeu === r.jeu ? "meme" : (g.sans_faute_fini ?? 1) && avant.parfaits_jour.includes(r.jeu) ? "parfait"
        : g.parties_max_jeu && (avant.parties_jeu[r.jeu] || 0) >= g.parties_max_jeu ? "max" : null;
      if (repetition && !entrainement) xp = cts = 0;
      const xpOk = Math.max(0, Math.min(xp, plafond - avant.xp_quiz_jour)), ctsOk = entrainement ? 0 : Math.max(0, Math.min(cts, g.pieces_max_jour - avant.gagne_jour));
      if (xpOk || ctsOk) { ajouterXp(e.id, xpOk, ctsOk, "quiz", String(r.jeu).slice(0, 60), `${r.bonnes}/${r.total}`); noter({ t: "quiz", enfant: e.id, xp: xpOk, cents: ctsOk, raison: String(r.jeu).slice(0, 60), detail: `${r.bonnes}/${r.total}` }); }
      { const pa = { enfant: e.id, jeu: String(r.jeu).slice(0, 60), bonnes: r.bonnes, total: r.total, defis, defis_rates: rates, xp: xpOk, cents: ctsOk,
                     mode: entrainement ? "entrainement" : repetition ? "repetition" : "normal", ts: maintenant() };
        (E.parties = E.parties || []).push(pa); noter({ t: "partie", ...pa }); }
      return { xp: xpOk, cents: ctsOk, bonus_a_revoir: xpOk ? bonusRevoir : 0, plafond_atteint: ctsOk < cts && !entrainement, entrainement, repetition, xp_fini: !entrainement && xpOk < xp, enfant: resume(e), _sauver: true };
    }],
    ["GET", /^\/api\/recre\/([^/]+)$/, m => recreEtat(getEnfant(m[1]))],
    ["GET", /^\/api\/mini\/([^/]+)$/, m => { getEnfant(m[1]); return miniEtat(); }],
    ["POST", /^\/api\/mini\/([^/]+)$/, (m, r) => {
      const e = getEnfant(m[1]); if (!(r.jeu in MINI_SENS)) throw new Err(400, "mini-jeu inconnu");
      const v = String(r.variante || "").slice(0, 10), avant = miniRecord(e.id, r.jeu, v), ev = { enfant: e.id, jeu: r.jeu, variante: v, etoiles: Math.max(0, Math.min(+r.etoiles | 0, 3)), valeur: +r.valeur || 0, ts: maintenant() };
      (E.mini = E.mini || []).push(ev); noter({ t: "mini", ...ev });
      const record = avant !== null && (MINI_SENS[r.jeu] === "petit" ? ev.valeur < avant : ev.valeur > avant);
      return { record, meilleur: avant !== null && !record ? avant : ev.valeur, premier: avant === null, ...miniEtat(), _sauver: true };
    }],
    ["POST", /^\/api\/recre\/([^/]+)\/tic$/, (m, t) => { const e = getEnfant(m[1]), etat = recreEtat(e); if (etat.debloquee && !etat.libre) { const k = `${e.id}|${ajd()}`; const s = Math.max(0, Math.min(+t.secondes || 0, 30)); E.recre[k] = (E.recre[k] || 0) + s; noter({ t: "recre", enfant: e.id, jour: ajd(), s }); } return { ...recreEtat(e), _sauver: true }; }],
    ["POST", /^\/api\/comportement$/, (m, b) => {
      exigerParent(); const e = getEnfant(b.enfant), comp = R().comportements.find(x => x.code === b.code); if (!comp) throw new Err(400, "code inconnu");
      const delta = +comp.xp, p = mouvement(e, delta, Math.trunc(delta * R().ratio_comportement), "comportement", comp.nom); return { delta, cents: p, raison: comp.nom, enfant: resume(e), _sauver: true };
    }],
    ["POST", /^\/api\/fond$/, (m, f) => { const e = getEnfant(f.enfant); if (!resume(e).fonds_debloques.includes(f.fond)) throw new Err(400, "fond pas encore débloqué"); E.fond[e.id] = f.fond; noter({ t: "fond", enfant: e.id, fond: f.fond }); return { ...resume(e), _sauver: true }; }],
    ["POST", /^\/api\/avatar$/, (m, a) => { const e = getEnfant(a.enfant); if (!resume(e).avatars_debloques.includes(a.avatar)) throw new Err(400, "avatar pas encore débloqué"); E.profil[e.id] = a.avatar; noter({ t: "avatar", enfant: e.id, avatar: a.avatar }); return { ...resume(e), _sauver: true }; }],
    ["GET", /^\/api\/historique$/, (m, b, q) => { getEnfant(q.get("enfant")); return E.xp.filter(x => x.enfant === q.get("enfant") && x.type !== "report").slice(-(+q.get("n") || 30)).reverse().map(({ delta, cents, type, raison, detail, ts }) => ({ delta, cents, type, raison, detail, ts })); }],
    ["GET", /^\/api\/comportements$/, () => R().comportements],
    ["GET", /^\/api\/boutique$/, (m, b, q) => boutique(q.get("enfant"))],
    ["POST", /^\/api\/acheter$/, (m, a) => {
      const e = getEnfant(a.enfant), b = boutique(e.id), art = b.articles.find(x => x.id === a.article);
      if (!art) throw new Err(404, "article inconnu");
      if (art.prochain) throw new Err(400, `déjà obtenu : de nouveau disponible le ${art.prochain.slice(8, 10)}/${art.prochain.slice(5, 7)}`);
      if (b.tirelire < art.prix) throw new Err(400, "pas assez dans la tirelire");
      let obtenu = art;
      if (art.type === "tirage") { const bl = new Set(b.articles.filter(x => x.prochain).map(x => x.id)), pool = catalogue().filter(x => x.prix <= R().tirage_max_prix && !bl.has(x.id));
        if (!pool.length) throw new Err(400, "plus rien à gagner au tirage pour le moment"); const poids = pool.map(x => 1000 / Math.max(10, x.prix)); let t = Math.random() * poids.reduce((s, p) => s + p, 0), i = 0; while ((t -= poids[i]) > 0) i++; obtenu = { ...pool[i], type: "tirage" }; }
      E.achat.push({ id: ++E.seq, enfant: e.id, article: obtenu.id, nom: obtenu.nom, ico: obtenu.ico, prix: art.prix, type: art.type, statut: "en_attente", ts: maintenant() });
      return { obtenu, enfant: resume(e), _sauver: true };
    }],
    ["POST", /^\/api\/achat\/(\d+)\/statut$/, (m, s) => { exigerParent(); if (!["en_attente", "fait"].includes(s.statut)) throw new Err(400, "statut inconnu"); const a = E.achat.find(x => x.id === +m[1]); if (a) a.statut = s.statut; return { ok: true, _sauver: true }; }],
    // ----- espace parents -----
    ["GET", /^\/api\/parent\/etat$/, () => ({ pin_defini: !!E.parent.hash, connecte: parentOk() })],
    ["POST", /^\/api\/parent\/pin$/, (m, p) => {
      if (!/^\d{4,8}$/.test(p.pin || "")) throw new Err(400, "le code doit faire 4 à 8 chiffres");
      if (E.parent.hash && !parentOk()) throw new Err(403, "connecte-toi d'abord avec l'ancien code");
      const sel = aleatoire(8); E.parent = { sel, hash: hacher(sel + p.pin) }; ouvrirSession(); return { ok: true, _sauver: true };
    }],
    ["POST", /^\/api\/parent\/login$/, (m, p) => {
      if (Date.now() < ESSAIS.bloque) throw new Err(429, "trop d'essais, réessaie dans quelques minutes");
      if (!E.parent.hash || hacher(E.parent.sel + (p.pin || "")) !== E.parent.hash) { if (++ESSAIS.n >= 5) Object.assign(ESSAIS, { n: 0, bloque: Date.now() + 600000 }); throw new Err(403, "code incorrect"); }
      ESSAIS.n = 0; ouvrirSession(); return { ok: true };
    }],
    ["POST", /^\/api\/parent\/logout$/, () => { sessionStorage.removeItem("parent_jusqu"); return { ok: true }; }],
    ["GET", /^\/api\/parent\/stats\/(\d+)$/, m => {
      exigerParent();
      const jours = +m[1], d = new Date(); d.setDate(d.getDate() - Math.max(jours, 1) + 1);
      const depuis = jours > 0 ? jourDe(d) : "0000";
      return { jours, enfants: joueurs().map(e => {
        const ps = (E.parties || []).filter(p => p.enfant === e.id && p.ts >= depuis).sort((a, b) => a.ts < b.ts ? -1 : 1), par = {};
        for (const p of ps) {
          const j = par[p.jeu] = par[p.jeu] || { jeu: p.jeu, ico: "🎮", parties: 0, bonnes: 0, total: 0, meilleur: 0, sans_faute: 0, dernier: null, dernier_score: null, scores: [] };
          const pct = p.total ? Math.round(100 * p.bonnes / p.total) : 0;
          j.parties++; j.bonnes += p.bonnes; j.total += p.total; j.meilleur = Math.max(j.meilleur, pct); j.sans_faute += p.total > 0 && p.bonnes === p.total;
          j.dernier = p.ts; j.dernier_score = `${p.bonnes}/${p.total}`; j.scores = [...j.scores, pct].slice(-10);
        }
        const jeux = Object.values(par).sort((a, b) => b.parties - a.parties || (a.jeu < b.jeu ? -1 : 1)); jeux.forEach(j => j.taux = j.total ? Math.round(100 * j.bonnes / j.total) : 0);
        const bon = ps.reduce((a, p) => a + p.bonnes, 0), tot = ps.reduce((a, p) => a + p.total, 0);
        return { id: e.id, nom: e.nom, parties: ps.length, questions: tot, bonnes: bon, taux: tot ? Math.round(100 * bon / tot) : 0, xp: ps.reduce((a, p) => a + (p.xp || 0), 0),
                 jours_actifs: new Set(ps.map(p => p.ts.slice(0, 10))).size, a_revoir: jeux.filter(j => j.parties >= 2 && j.taux < 60).slice(0, 5).map(j => j.jeu),
                 jeux, recentes: ps.slice(-40).reverse().map(p => ({ ...p, ico: "🎮" })), anciennes: false };
      }) };
    }],
    ["GET", /^\/api\/parent\/tout$/, () => {
      exigerParent();
      const achats = [...E.achat].sort((a, b) => (a.statut === "fait") - (b.statut === "fait") || b.id - a.id).slice(0, 60).map(({ id, enfant, nom, ico, prix, type, statut, ts }) => ({ id, enfant, nom, ico, prix, type, statut, ts }));
      const hist = E.xp.filter(x => x.type !== "quiz").slice(-30).reverse().map(({ enfant, delta, cents, type, raison, ts }) => ({ enfant, delta, cents, type, raison, ts }));
      return { reglages: R(), catalogue: catalogue(true), achats, enfants: joueurs().map(e => ({ ...resume(e), profil_bloque_s: Math.max(0, Math.ceil(((ESSAIS_CODE[e.id] || {}).bloque - Date.now()) / 1000) || 0) })), historique: hist, joueurs: joueurs(true), niveaux: NIVEAUX, fonds_perso: E.fonds_perso };
    }],
    ["GET", /^\/api\/parent\/version$/, () => { exigerParent(); return { actuelle: VERSION + (RELAIS ? " (hors ligne)" : " (tablette)"), configure: false, derniere: null, maj: false, nouveautes: [], erreur: null, alteree: ALTEREE }; }],
    ["POST", /^\/api\/parent\/fonds$/, (m, liste) => {
      exigerParent(); const ids = new Set(E.joueurs.map(j => j.id));
      E.fonds_perso = liste.filter(x => String(x.image || "").startsWith("/photos/")).map(x => ({ id: String(x.id || "p_" + aleatoire(4)).slice(0, 20), nom: String(x.nom || "Mon fond").slice(0, 30), image: x.image,
        niveau: Math.max(1, Math.min(50, parseInt(x.niveau) || 1)), enfant: ids.has(x.enfant) ? x.enfant : null }));
      return Object.assign(E.fonds_perso.slice(), { _sauver: true });
    }],
    ["POST", /^\/api\/parent\/joueurs$/, (m, liste) => {
      exigerParent(); const avant = Object.fromEntries(E.joueurs.map(j => [j.id, j])), anciens = new Set(Object.keys(avant)), vus = new Set(), ok = [];
      for (const x of liste) {
        const nom = String(x.nom || "").trim().slice(0, 20); if (!nom) continue;
        let id = x.id; if (!id) { const base = idDe(nom); id = base; for (let k = 2; anciens.has(id) || vus.has(id); k++) id = base + k; }
        const niv = NIVEAUX.includes(x.niveau_scolaire) ? x.niveau_scolaire : "GS", a = avant[id] || {};
        const code = Array.isArray(x.code) && x.code.length === 2 && x.code.every(c => CODES_OK.has(String(c))) ? x.code.map(String) : null;
        const tmax = x.temps_max_minutes === null || x.temps_max_minutes === undefined || x.temps_max_minutes === "" || isNaN(+x.temps_max_minutes) ? null : Math.max(0, Math.min(600, parseInt(x.temps_max_minutes)));
        vus.add(id); ok.push({ id, nom, niveau_scolaire: niv, switch: !!x.switch, actif: x.actif !== false, test: !!x.test, code, temps_max_minutes: tmax, classe_depuis: a.niveau_scolaire === niv && a.classe_depuis ? a.classe_depuis : ajd() });
      }
      for (const j of E.joueurs) if (!vus.has(j.id)) ok.push({ ...j, actif: false });   // jamais effacé ici : seulement désactivé
      E.joueurs = ok; return Object.assign(ok.slice(), { _sauver: true });
    }],
    ["GET", /^\/api\/parent\/rentree$/, () => { exigerParent(); return rentree(); }],
    ["POST", /^\/api\/parent\/rentree$/, (m, r) => {
      exigerParent(); if (!["valider", "ignorer"].includes(r.action)) throw new Err(400, "action inconnue");
      const etat = rentree(), passer = r.action === "valider" ? Object.fromEntries(etat.passages.filter(p => (r.ids || []).includes(p.id)).map(p => [p.id, p.vers])) : {};
      E.joueurs = E.joueurs.map(j => passer[j.id] ? { ...j, niveau_scolaire: passer[j.id], classe_depuis: ajd() } : j);
      E.rentree = etat.annee; return { ok: true, passes: Object.keys(passer).length, _sauver: true };
    }],
    ["POST", /^\/api\/parent\/joueur\/([^/]+)\/raz$/, m => {
      exigerParent(); const j = E.joueurs.find(x => x.id === m[1]); if (!j || !j.test) throw new Err(400, "remise à zéro possible seulement pour un compte de test");
      E.xp = E.xp.filter(x => x.enfant !== j.id); E.achat = E.achat.filter(x => x.enfant !== j.id); E.mini = (E.mini || []).filter(x => x.enfant !== j.id); E.parties = (E.parties || []).filter(x => x.enfant !== j.id); delete E.profil[j.id]; return { ok: true, _sauver: true };
    }],
    ["POST", /^\/api\/parent\/joueur\/([^/]+)\/supprimer$/, m => {
      exigerParent(); const id = m[1]; if (!E.joueurs.some(x => x.id === id)) throw new Err(404, "joueur inconnu");
      E.joueurs = E.joueurs.filter(x => x.id !== id); E.xp = E.xp.filter(x => x.enfant !== id); E.achat = E.achat.filter(x => x.enfant !== id); E.mini = (E.mini || []).filter(x => x.enfant !== id);
      delete E.profil[id]; delete E.fond[id]; Object.keys(E.recre).filter(k => k.startsWith(id + "|")).forEach(k => delete E.recre[k]);
      Object.keys(E.temps || {}).filter(k => k.startsWith(id + "|")).forEach(k => delete E.temps[k]);
      E.fonds_perso = E.fonds_perso.map(f => f.enfant === id ? { ...f, enfant: null } : f); return { ok: true, _sauver: true };
    }],
    ["POST", /^\/api\/parent\/reglages$/, (m, val) => {
      exigerParent(); const r = R();
      for (const [k, v] of Object.entries(val)) {
        if (!(k in REGLAGES_DEFAUT)) continue;
        if (k === "plage_debut" || k === "plage_fin") { const h = String(v || "").trim(); if (h && !/^([01]\d|2[0-3]):[0-5]\d$/.test(h)) throw new Err(400, "heure invalide (HH:MM)"); r[k] = h; }
        else if (k === "comportements") r[k] = v.filter(x => String(x.nom || "").trim()).map(x => ({ code: x.code || "c_" + aleatoire(3), nom: String(x.nom).trim().slice(0, 40), xp: Math.max(-100, Math.min(100, parseInt(x.xp) || 0)) }));
        else r[k] = ["ratio_comportement", "bonus_a_revoir"].includes(k) ? Math.max(0, parseFloat(v) || 0) : Math.max(0, parseInt(v) || 0);
      }
      E.reglages = r; noter({ t: "reglages", val }); return { ...r, _sauver: true };
    }],
    ["POST", /^\/api\/parent\/catalogue$/, (m, lots) => {
      exigerParent();
      E.catalogue = lots.filter(x => String(x.nom || "").trim()).map(x => ({ id: x.id || "lot_" + aleatoire(3), nom: String(x.nom).trim().slice(0, 50), ico: String(x.ico || "🎁").slice(0, 4), prix: Math.max(1, parseInt(x.prix) || 10),
        grammes: Math.max(0, parseInt(x.grammes) || 0), actif: x.actif !== false, vedette: !!x.vedette, delai_jours: Math.max(0, Math.min(3650, parseInt(x.delai_jours) || 0)), fichier: String(x.fichier || "").slice(0, 200), photo: String(x.photo || "").startsWith("/photos/") ? x.photo : "" }));
      return Object.assign(E.catalogue.slice(), { _sauver: true });
    }],
    ["POST", /^\/api\/parent\/ajuster$/, (m, a) => { exigerParent(); const e = getEnfant(a.enfant), p = mouvement(e, parseInt(a.xp) || 0, parseInt(a.pieces) || 0, "parent", String(a.raison || "Ajustement parent").slice(0, 60), false); return { pieces: p, enfant: resume(e), _sauver: true }; }],
    ["POST", /^\/api\/parent\/photo$/, async (m, ph) => {
      exigerParent(); let b; try { b = b64.de(String(ph.data).split(",").pop()); } catch (x) { throw new Err(400, "photo illisible"); }
      const tag = String.fromCharCode(...b.subarray(0, 12)), ext = b[0] === 0xff && b[1] === 0xd8 ? "jpg" : tag.startsWith("\x89PNG") ? "png" : tag.slice(8, 12) === "WEBP" ? "webp" : tag.startsWith("GIF8") ? "gif" : tag.slice(4, 8) === "ftyp" ? "mp4" : b[0] === 0x1a && b[1] === 0x45 ? "webm" : null;
      if (!ext) throw new Err(400, "format non reconnu (jpg, png ou webp)");
      if (b.length > (["gif", "mp4", "webm"].includes(ext) ? 12e6 : 3e6)) throw new Err(400, "fichier trop lourd (12 Mo max pour une animation)");
      const nom = `${aleatoire(8)}.${ext}`, blob = new Blob([b], { type: TYPES[ext] }); await ecrire("photos", nom, blob); URLS[nom] = URL.createObjectURL(blob);
      return { url: "/photos/" + nom };
    }],
    // ----- sauvegarde : un fichier à garder (ou à mettre sur un autre appareil) -----
    ["GET", /^\/api\/parent\/export$/, async () => {
      exigerParent(); const photos = {};
      for (const nom of await req(st("photos").getAllKeys())) photos[nom] = await b64.vers(await lire("photos", nom));
      return { format: "revisions-sauvegarde", version: VERSION, date: maintenant(), etat: E, photos };
    }],
    ["POST", /^\/api\/parent\/import$/, async (m, s) => {
      exigerParent(); if (!s || s.format !== "revisions-sauvegarde" || !s.etat || !Array.isArray(s.etat.joueurs)) throw new Err(400, "ce fichier n'est pas une sauvegarde de Révisions");
      for (const [nom, d] of Object.entries(s.photos || {})) { if (!/^[0-9a-f]{16}\.(jpg|png|webp|gif|mp4|webm)$/.test(nom)) continue; const blob = new Blob([b64.de(d)], { type: TYPES[nom.split(".")[1]] }); await ecrire("photos", nom, blob); URLS[nom] = URL.createObjectURL(blob); }
      E = { ...VIDE(), ...s.etat }; ALTEREE = false; ouvrirSession(); return { ok: true, joueurs: E.joueurs.length, _sauver: true };
    }],
  ];

  // ---------- démarrage : on charge (et on vérifie) les données avant de répondre à l'appli ----------
  const pret = (async () => {
    BASE = await ouvrir();
    CLE = await lire("kv", "cle"); if (!CLE) { CLE = aleatoire(32); await ecrire("kv", "cle", CLE); }
    const t = await lire("kv", "etat");
    if (t) { E = { ...VIDE(), ...JSON.parse(t) }; ALTEREE = hmac(CLE, t) !== await lire("kv", "sig"); }
    if (RELAIS) derniereSynchro = +(await lire("kv", "synchro")) || 0;
    if (E.joueurs.some(j => !j.classe_depuis)) { E.joueurs = E.joueurs.map(j => ({ ...j, classe_depuis: j.classe_depuis || ajd() })); if (!ALTEREE) await sauver(); }
    for (const nom of await req(st("photos").getAllKeys())) URLS[nom] = URL.createObjectURL(await lire("photos", nom));
  })();

  const vraiFetch = window.fetch.bind(window);
  const reponse = (code, corps) => new Response(JSON.stringify(corps), { status: code, headers: { "Content-Type": "application/json" } });
  // relais : sans le réseau de la maison, la boutique, les bonus/malus et ce qui touche aux comptes attendent le retour
  const EN_LIGNE_SEULEMENT = /^\/api\/(acheter|comportement|achat\/|parent\/(ajuster|catalogue|joueurs|joueur\/|fonds|photo|export|import|rentree|jeton_ha|ha_signature|maj|https|appareil))/;
  const BLOQUABLE = /^\/api\/(resultat|temps\/[^/]+\/tic|recre\/[^/]+\/tic|mini\/[^/]+|fond|avatar)$/;
  async function traiterLocal(url, methode, init) {
    try {
      await pret;
      if (RELAIS && methode !== "GET" && EN_LIGNE_SEULEMENT.test(url.pathname)) throw new Err(503, "Seulement avec le réseau de la maison : ce sera possible au retour.");
      if (RELAIS && BLOQUABLE.test(url.pathname) && etatSynchro().bloque) throw new Err(423, etatSynchro().message);
      for (const [mth, re, f] of ROUTES) {
        const m = url.pathname.match(re); if (!m || mth !== methode) continue;
        const corps = init.body ? entree(JSON.parse(init.body)) : null;
        const res = await f(m, corps, url.searchParams);
        if (res && res._sauver) { delete res._sauver; await sauver(); }
        return reponse(200, sortie(res));
      }
      return reponse(404, { detail: "introuvable" });
    } catch (x) { return reponse(x.status || 500, { detail: x.message || "erreur" }); }
  }

  if (!RELAIS) {
    window.fetch = async (entreeReq, init = {}) => {
      const url = new URL(typeof entreeReq === "string" ? entreeReq : entreeReq.url, location.href);
      if (!url.pathname.startsWith("/api/")) return vraiFetch(entreeReq, init);
      return traiterLocal(url, (init.method || "GET").toUpperCase(), init);
    };
  } else {
    // ---------- relais : le serveur d'abord, le moteur local quand il ne répond pas ----------
    const ENTETES = { "X-Appareil": APPAREIL };
    let pause = 0, enCours = null, minuterie = null;
    const oublierAppareil = () => { try { localStorage.removeItem("revisions_appareil"); localStorage.removeItem("revisions_appareil_id"); } catch (x) {} location.reload(); };
    function synchroniser() {
      if (enCours) return enCours;
      enCours = (async () => {
        await pret;
        const lot = (E.journal || []).slice(0, 300); lot.forEach(x => { x.envoi = true; });
        if (lot.length) {
          const r = await vraiFetch("/api/sync/envoyer", { method: "POST", headers: { ...ENTETES, "Content-Type": "application/json" }, body: JSON.stringify({ evenements: lot }) });
          if (r.status === 401) return oublierAppareil();
          if (!r.ok) throw new Error(`envoi ${r.status}`);
          const recus = new Set((await r.json()).recus || []);
          E.journal = (E.journal || []).filter(x => !recus.has(x.id)); await sauver();
        }
        const r = await vraiFetch("/api/sync/etat", { headers: ENTETES, cache: "no-store" });
        if (r.status === 401) return oublierAppareil();
        if (!r.ok) throw new Error(`état ${r.status}`);
        const s = await r.json();
        E = { ...VIDE(), ...s.etat, journal: E.journal || [] }; ALTEREE = false;
        derniereSynchro = Date.now(); await ecrire("kv", "synchro", derniereSynchro); await sauver();
        enLigne = true; pause = 0;
      })().catch(() => { enLigne = false; }).finally(() => { enCours = null; (E.journal || []).forEach(x => { delete x.envoi; }); bandeau(); });
      return enCours;
    }
    const planifier = () => { clearTimeout(minuterie); minuterie = setTimeout(synchroniser, 4000); };
    window.fetch = async (entreeReq, init = {}) => {
      const url = new URL(typeof entreeReq === "string" ? entreeReq : entreeReq.url, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith("/api/") || url.pathname.startsWith("/api/sync/")) return vraiFetch(entreeReq, init);
      const methode = (init.method || (typeof entreeReq === "object" && entreeReq.method) || "GET").toUpperCase();
      if (Date.now() >= pause) {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
        try {
          const r = await vraiFetch(entreeReq, { ...init, signal: ctl.signal });
          if (![502, 503, 504].includes(r.status)) {
            if (enLigne !== true) { enLigne = true; synchroniser(); } else if (methode !== "GET") planifier();
            bandeau(); return r;
          }
        } catch (x) {
          // un envoi parti mais sans réponse a peut-être été enregistré : on ne le rejoue pas en local
          if (x.name === "AbortError" && methode !== "GET") return reponse(504, { detail: "Le serveur ne répond pas : réessaie dans un instant." });
        } finally { clearTimeout(t); }
        enLigne = false; pause = Date.now() + 30000; bandeau();
      }
      const rep = await traiterLocal(url, methode, init); bandeau(); return rep;
    };
    function bandeau() {
      if (!document.body) return;
      const s = etatSynchro(), n = (E.journal || []).length;
      let b = document.getElementById("relais-bandeau"), voile = document.getElementById("relais-voile");
      if (enLigne !== false) { if (b) b.remove(); if (voile) voile.remove(); return; }
      if (!b) {
        b = document.createElement("div"); b.id = "relais-bandeau";
        b.style.cssText = "position:fixed;left:10px;bottom:10px;z-index:9998;color:#fff;padding:6px 12px;border-radius:12px;font:600 14px system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.3);max-width:calc(100vw - 20px)";
        b.onclick = () => { pause = 0; synchroniser(); };
        document.body.appendChild(b);
      }
      b.style.background = s.bloque ? "#b3261e" : "#37306b";
      b.textContent = s.bloque ? `📶 ${s.message}` : `📴 Hors ligne${n ? ` · ${n} en attente d'envoi` : ""}`;
      if (s.bloque && location.pathname === "/") {
        if (!voile) {
          voile = document.createElement("div"); voile.id = "relais-voile";
          voile.style.cssText = "position:fixed;inset:0;z-index:9997;background:rgba(20,18,40,.94);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;font:600 20px system-ui,sans-serif";
          document.body.appendChild(voile);
        }
        voile.innerHTML = `<div style="font-size:56px">📶</div><div>${s.message}</div><button style="font:600 18px system-ui;padding:10px 20px;border-radius:12px;border:0">Réessayer</button><a href="/parents" style="color:#c9c2ff;font-size:16px">🔒 Parents</a>`;
        voile.querySelector("button").onclick = () => { pause = 0; synchroniser(); };
      } else if (voile) voile.remove();
    }
    pret.then(() => synchroniser());
    window.addEventListener("online", () => { pause = 0; synchroniser(); });
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") synchroniser(); });
    setInterval(() => { if (document.visibilityState === "visible") synchroniser(); }, 120000);
    window.addEventListener("load", bandeau);
  }

  // ---------- hors ligne : l'appli est gardée dans l'appareil, et une nouvelle version s'installe toute seule ----------
  // Le navigateur regarde s'il y a une nouvelle version (au lancement, au retour sur l'appli, toutes les heures si
  // Internet est là). Elle se télécharge en arrière-plan, et l'appli se recharge quand elle n'est pas à l'écran
  // (jamais au milieu d'un jeu). Les données (IndexedDB) ne sont pas touchées.
  const VUE = "revisions_version_vue";
  const lireLS = k => { try { return localStorage.getItem(k); } catch (x) { return null; } };
  const ecrireLS = (k, v) => { try { localStorage.setItem(k, v); } catch (x) { /* navigation privée */ } };
  window.addEventListener("load", () => {
    const vue = lireLS(VUE);
    if (vue && vue !== VERSION) {
      const b = document.createElement("div");
      b.className = "nouvelle-version";
      b.textContent = `✨ Nouvelle version installée : Révisions ${VERSION}`;
      b.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:9999;background:#2e7d32;color:#fff;padding:10px 18px;border-radius:14px;font:600 17px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);text-align:center;max-width:90vw";
      b.onclick = () => b.remove();
      document.body.appendChild(b);
      setTimeout(() => b.remove(), 7000);
    }
    ecrireLS(VUE, VERSION);
  });
  if ("serviceWorker" in navigator && window.isSecureContext) {   // https://, localhost, ou adresse autorisée dans Chrome
    const dejaInstallee = !!navigator.serviceWorker.controller;
    let nouvelle = false;
    navigator.serviceWorker.register("sw.js").then(reg => {
      const verifier = () => { if (navigator.onLine !== false) reg.update().catch(() => {}); };
      setInterval(verifier, 3600 * 1000);
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") verifier(); });
    }).catch(() => {});
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!dejaInstallee) return;   // toute première installation : rien à recharger
      nouvelle = true;
      if (document.visibilityState === "hidden") location.reload();
    });
    document.addEventListener("visibilitychange", () => { if (nouvelle && document.visibilityState === "hidden") location.reload(); });
  }
})();
