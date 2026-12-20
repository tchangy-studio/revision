"""RéviXP (ex-Révisions) — révisions gamifiées des enfants (XP, niveaux, avatars, comportement) + API pour Home Assistant."""
import os, mimetypes
mimetypes.add_type("image/webp", ".webp")   # 0.10.15 : sinon servi en text/plain dans l image Docker
from pathlib import Path
import sqlite3, datetime as dt
from contextlib import contextmanager
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

DB = os.environ.get("REVISIONS_DB", "/data/revisions.db")
# tout ce qui est propre à une maison vient de revisions.conf (passé en variables d'environnement par docker compose)
HA_IPS = set(filter(None, (os.environ.get("HA_IPS", "") + ",127.0.0.1").replace(" ", "").split(",")))
ECRAN_NOM = os.environ.get("ECRAN_NOM", "").strip() or "écran"
# mises à jour : version installée (fichier VERSION) et dépôt GitHub à surveiller (revisions.conf : MAJ_DEPOT, MAJ_JETON)
_RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def _fichier(nom, defaut=""):
    try: return open(os.path.join(_RACINE, nom), encoding="utf-8").read().strip()
    except OSError: return defaut
VERSION = _fichier("VERSION", "0.0.0")
MAJ_DEPOT = os.environ.get("MAJ_DEPOT", "").strip().strip("/")          # ex. compte/revisions
MAJ_JETON = os.environ.get("MAJ_JETON", "").strip()                     # jeton GitHub en lecture seule (dépôt privé)
MAJ_BRANCHE = os.environ.get("MAJ_BRANCHE", "").strip() or "main"
import json, hashlib, hmac, secrets, time, re
from urllib.parse import urlsplit
DATA = os.path.dirname(DB)
REGLAGES_DEFAUT = {
    "voix_serveur": "siwis",              # 0.13.5 : voix du serveur (navigateurs sans voix, ou appareil réglé dessus)
    "xp_bonne": 2, "xp_parfait": 5,
    "pieces_bonne": 1, "pieces_parfait": 2, "pieces_max_jour": 50, "xp_max_jour": 200, "xp_objectif_jour": 100, "recre_minutes": 10, "fonds_animes": 1,
    "recre_bonus_minutes": 15,            # récré en plus quand les révisions du jour sont finies (0 = pas de bonus)
    "temps_max_minutes": 60,              # temps d'utilisation par enfant et par jour (0 = sans limite ; réglable aussi enfant par enfant)
    "plage_debut": "08:00", "plage_fin": "19:30",   # heures où l'appli est ouverte aux enfants ("" = toute la journée)
    "parties_max_jeu": 3,                 # parties qui rapportent par jeu et par jour (0 = sans limite) ; jamais deux fois de suite le même jeu
    "sans_faute_fini": 1,                 # 1 : un jeu réussi sans faute ne rapporte plus de la journée (on passe aux autres)
    "bonus_a_revoir": 1.5,                # multiplie les gains d'un jeu « à revoir » (≥ 2 parties sur 30 jours, < 60 % de réussite) ; 1 = sans bonus
    "ratio_comportement": 0.5,            # pièces = XP × ratio pour les bonus/malus
    "switch_prix": 50, "switch_minutes": 30,
    "tirage_prix": 30, "tirage_max_prix": 50,
    "chrono_eclair": 6, "chrono_rapide": 12, "chrono_lent": 25,   # secondes (jeux de calcul CE1)
    "comportements": [
        {"code": "ecoute_pas", "nom": "N'écoute pas", "xp": -10},
        {"code": "violence", "nom": "Violence", "xp": -10},
        {"code": "hurle", "nom": "Hurle", "xp": -5},
        {"code": "range_pas", "nom": "Ne range pas", "xp": -10},
        {"code": "met_table", "nom": "Met la table", "xp": 5},
    ],
}
CHRONO_XP = [4, 3, 2, 1]       # ⚡ éclair, 🚀 rapide, 🐢 normal, ⏳ trop long
CHRONO_PIECES = [2, 1, 1, 0]
XP_QUIZ_MAX_JOUR = 300  # garde-fou anti-triche
# code secret des enfants : deux images à toucher dans cet ordre (trop petits pour un mot de passe)
IMAGES_CODE = [("chien", "🐶", "chien"), ("chat", "🐱", "chat"), ("lion", "🦁", "lion"), ("grenouille", "🐸", "grenouille"), ("fraise", "🍓", "fraise"),
               ("banane", "🍌", "banane"), ("voiture", "🚗", "voiture"), ("fusee", "🚀", "fusée"), ("ballon", "⚽", "ballon")]
CODES_OK = {i for i, _, _ in IMAGES_CODE}
CODE_ESSAIS, CODE_BLOCAGE = 3, 5 * 60   # 3 erreurs de suite → profil bloqué 5 minutes
def _lire(nom, defaut):
    f = os.path.join(DATA, nom)
    if not os.path.exists(f):
        _ecrire(nom, defaut)
    with open(f, encoding="utf-8") as h: return json.load(h)
def _ecrire(nom, val):
    os.makedirs(DATA, exist_ok=True)
    f = os.path.join(DATA, nom); tmp = f + ".tmp"
    with open(tmp, "w", encoding="utf-8") as h: json.dump(val, h, ensure_ascii=False, indent=1)
    os.replace(tmp, f)
def R():
    r = {**REGLAGES_DEFAUT, **_lire("reglages.json", REGLAGES_DEFAUT)}
    return r

NIVEAUX = ["PS", "MS", "GS", "CP", "CE1", "CE2", "CM1", "CM2", "6E", "5E", "4E", "3E", "TOUS"]   # collège depuis la 0.11.1
def _joueurs_conf():
    """JOUEURS=Prénom:NIVEAU[:switch],... (revisions.conf) : joueurs créés au tout premier lancement"""
    import unicodedata, re
    out = []
    for bout in filter(None, (x.strip() for x in os.environ.get("JOUEURS", "").split(","))):
        p = [x.strip() for x in bout.split(":")]
        nom = p[0][:20]
        jid = re.sub(r"[^a-z0-9]+", "", unicodedata.normalize("NFKD", nom).encode("ascii", "ignore").decode().lower()) or f"joueur{len(out) + 1}"
        out.append({"id": jid, "nom": nom, "niveau_scolaire": p[1].upper() if len(p) > 1 and p[1].upper() in NIVEAUX else "GS",
                    "switch": "switch" in [x.lower() for x in p[2:]], "actif": True, "test": False})
    return out
JOUEURS_DEFAUT = _joueurs_conf()
def joueurs(tous=False):
    j = _lire("joueurs.json", JOUEURS_DEFAUT)
    if any(not x.get("classe_depuis") for x in j):   # installations d'avant 0.5 : la classe actuelle compte comme choisie aujourd'hui
        j = [{**x, "classe_depuis": x.get("classe_depuis") or dt.date.today().isoformat()} for x in j]; _ecrire("joueurs.json", j)
    return j if tous else [x for x in j if x.get("actif", True)]
CATALOGUE_DEFAUT = [   # boutique de départ d'une nouvelle installation (à remplacer dans l'espace parents)
    {"id": "petit_jouet", "nom": "Petit jouet", "ico": "🧸", "prix": 60, "grammes": 15},
    {"id": "porte_cles", "nom": "Porte-clés", "ico": "🔑", "prix": 60, "grammes": 15},
    {"id": "figurine", "nom": "Figurine", "ico": "🦖", "prix": 200, "grammes": 40},
    {"id": "gros_jouet", "nom": "Gros jouet articulé", "ico": "🐉", "prix": 350, "grammes": 150},
]
def catalogue(tous=False):
    c = _lire("catalogue.json", CATALOGUE_DEFAUT)
    return c if tous else [x for x in c if x.get("actif", True)]
# fonds d'écran : (id, niveau requis) — le dessin est côté appli (static/app.js, FONDS)
FONDS = [("nuit", 1), ("ocean", 2), ("jungle", 3), ("bonbons", 4), ("orage", 5), ("espace", 6), ("champignons", 7), ("coucher", 8),
         ("cubes", 9), ("neige", 10), ("sorciers", 11), ("lave", 12), ("concert", 13), ("arcenciel", 14), ("tambours", 15),
         ("ninja", 16), ("vaisseaux", 17), ("galaxie", 18), ("royal", 20)]
def fonds_perso(): return _lire("fonds_perso.json", [])   # [{id, nom, image, niveau, enfant (None = tous)}]
AVATARS = ["🐣", "🐱", "🐶", "🦊", "🐼", "🐨", "🐯", "🦁", "🐸", "🐙", "🦄", "🐲", "🦖", "🚀", "🤖", "👑", "🐵", "🥳", "🐰", "🐷"]

@contextmanager
def db():
    c = sqlite3.connect(DB); c.row_factory = sqlite3.Row
    try:
        yield c; c.commit()
    finally:
        c.close()

def init():
    os.makedirs(os.path.dirname(DB), exist_ok=True)
    with db() as c:
        c.execute("""CREATE TABLE IF NOT EXISTS xp (id INTEGER PRIMARY KEY, enfant TEXT, delta INTEGER, type TEXT,
                     raison TEXT, detail TEXT, ts TEXT DEFAULT (datetime('now','localtime')))""")
        c.execute("CREATE TABLE IF NOT EXISTS profil (enfant TEXT PRIMARY KEY, avatar TEXT)")
        if "cents" not in [r[1] for r in c.execute("PRAGMA table_info(xp)")]:
            c.execute("ALTER TABLE xp ADD COLUMN cents INTEGER DEFAULT 0")
        c.execute("""CREATE TABLE IF NOT EXISTS achat (id INTEGER PRIMARY KEY, enfant TEXT, article TEXT, nom TEXT, ico TEXT,
                     prix INTEGER, type TEXT, statut TEXT DEFAULT 'en_attente', ts TEXT DEFAULT (datetime('now','localtime')))""")
init()

def _init_parties(c):
    """Statistiques (0.10) : chaque partie jouée, même sans points (entraînement, même jeu deux fois de suite).
    Au premier lancement, les parties d'avant sont reprises des points gagnés (mode « ancien » : seules celles qui ont rapporté)."""
    neuve = not c.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='partie'").fetchone()
    c.execute("""CREATE TABLE IF NOT EXISTS partie (id INTEGER PRIMARY KEY, enfant TEXT, jeu TEXT, bonnes INTEGER, total INTEGER,
                 defis INTEGER DEFAULT 0, defis_rates INTEGER DEFAULT 0, vitesses TEXT, xp INTEGER DEFAULT 0, cents INTEGER DEFAULT 0,
                 mode TEXT, ts TEXT DEFAULT (datetime('now','localtime')))""")
    c.execute("CREATE INDEX IF NOT EXISTS partie_enfant_ts ON partie(enfant, ts)")
    if neuve:
        for r in c.execute("SELECT enfant, raison, detail, delta, cents, ts FROM xp WHERE type='quiz'").fetchall():
            m = re.fullmatch(r"(\d+)/(\d+)", r[2] or "")
            if m: c.execute("INSERT INTO partie(enfant,jeu,bonnes,total,xp,cents,mode,ts) VALUES(?,?,?,?,?,?,?,?)",
                            (r[0], r[1], int(m[1]), int(m[2]), r[3], r[4], "ancien", r[5]))

def _noter_partie(c, enfant, jeu, bonnes, total, defis=0, defis_rates=0, vitesses=None, xp=0, cents=0, mode="normal", ts=None):
    c.execute("INSERT INTO partie(enfant,jeu,bonnes,total,defis,defis_rates,vitesses,xp,cents,mode,ts) VALUES(?,?,?,?,?,?,?,?,?,?,COALESCE(?, datetime('now','localtime')))",
              (enfant, str(jeu)[:60], int(bonnes), int(total), int(defis or 0), int(defis_rates or 0),
               json.dumps(vitesses) if vitesses is not None else None, int(xp or 0), int(cents or 0), mode, ts))

with db() as _c: _init_parties(_c)

def debut_semaine():
    d = dt.date.today(); return (d - dt.timedelta(days=d.weekday())).isoformat()

def resume(c, e):
    q = lambda sql, *a: c.execute(sql, (e["id"], *a)).fetchone()[0] or 0
    total = q("SELECT SUM(delta) FROM xp WHERE enfant=?")
    jour = q("SELECT SUM(delta) FROM xp WHERE enfant=? AND date(ts)=date('now','localtime')")
    semaine = q("SELECT SUM(delta) FROM xp WHERE enfant=? AND date(ts)>=?", debut_semaine())
    quiz_jour = q("SELECT SUM(delta) FROM xp WHERE enfant=? AND type='quiz' AND date(ts)=date('now','localtime')")
    gagne = q("SELECT SUM(delta) FROM xp WHERE enfant=? AND delta>0")
    niveau = 1 + max(0, gagne) // 100          # le niveau ne redescend jamais (basé sur les XP gagnés)
    debloques = AVATARS[:min(len(AVATARS), niveau)]
    row = c.execute("SELECT avatar FROM profil WHERE enfant=?", (e["id"],)).fetchone()
    avatar = row["avatar"] if row and row["avatar"] in debloques else debloques[-1]
    c.execute("CREATE TABLE IF NOT EXISTS fond (enfant TEXT PRIMARY KEY, fond TEXT)")
    perso = [f for f in fonds_perso() if not f.get("enfant") or f.get("enfant") == e["id"]]
    fonds_ok = [f for f, n in FONDS if niveau >= n] + [f["id"] for f in perso if niveau >= int(f.get("niveau", 1))]
    rf = c.execute("SELECT fond FROM fond WHERE enfant=?", (e["id"],)).fetchone()
    fond_choisi = rf[0] if rf and rf[0] in fonds_ok else "nuit"
    jeux_jour = [r[0] for r in c.execute("SELECT raison FROM xp WHERE enfant=? AND type='quiz' AND date(ts)=date('now','localtime') ORDER BY ts, id", (e["id"],))]
    parties_jeu = {j: jeux_jour.count(j) for j in set(jeux_jour)}
    parfaits = sorted({r[0] for r in c.execute("""SELECT jeu FROM partie WHERE enfant=? AND date(ts)=date('now','localtime')
                       AND total>=5 AND bonnes=total-defis_rates""", (e["id"],))})
    # jeux maîtrisés : sans-faute sur au moins 3 jours différents (30 derniers jours) et ≥ 60 % sur les 5 dernières parties
    hist = {}
    for jeu, b, tot, dr, ts in c.execute("""SELECT jeu, bonnes, total, defis_rates, ts FROM partie WHERE enfant=?
                                            AND date(ts)>=date('now','localtime','-29 days') ORDER BY ts""", (e["id"],)):
        h = hist.setdefault(jeu, {"jours": set(), "der": []})
        if tot >= 5 and b == tot - (dr or 0): h["jours"].add(ts[:10])
        h["der"] = (h["der"] + [(b, tot)])[-5:]
    maitrises = sorted(j for j, h in hist.items() if len(h["jours"]) >= 3 and sum(x[1] for x in h["der"]) and
                       100 * sum(x[0] for x in h["der"]) / sum(x[1] for x in h["der"]) >= 60)
    a_revoir = sorted(r[0] for r in c.execute("""SELECT jeu FROM partie WHERE enfant=? AND date(ts)>=date('now','localtime','-29 days')
                       GROUP BY jeu HAVING COUNT(*)>=2 AND SUM(total)>0 AND 100.0*SUM(bonnes)/SUM(total)<60""", (e["id"],)))
    gains = q("SELECT SUM(cents) FROM xp WHERE enfant=?")
    depenses = q("SELECT SUM(prix) FROM achat WHERE enfant=?")
    cts_jour = q("SELECT SUM(cents) FROM xp WHERE enfant=? AND cents>0 AND date(ts)=date('now','localtime')")
    pub = {k: v for k, v in e.items() if k != "code"}
    return {**pub, "code_actif": bool(e.get("code")), "temps": _temps(c, e), "tirelire": gains - depenses, "gagne_jour": cts_jour, "max_jour": R()["pieces_max_jour"], "xp_max_jour": R()["xp_max_jour"], "xp_objectif_jour": R()["xp_objectif_jour"], "recre_minutes": R()["recre_minutes"], "recre_bonus_minutes": R()["recre_bonus_minutes"], "recre_libre": bool(e.get("test")) or e.get("niveau_scolaire") == "TOUS", "fonds_animes": R()["fonds_animes"], "switch": bool(e.get("switch")),
            "xp_total": total, "xp_jour": jour, "xp_semaine": semaine, "xp_quiz_jour": quiz_jour,
            "niveau": niveau, "xp_niveau_suivant": niveau * 100 - max(0, gagne),
            "avatar": avatar, "avatars_debloques": debloques, "fond": fond_choisi, "fonds_debloques": fonds_ok,
            "fonds_niveaux": dict(FONDS), "fonds_perso": perso,
            "dernier_jeu": jeux_jour[-1] if jeux_jour else None, "parties_jeu": parties_jeu, "parties_max_jeu": R()["parties_max_jeu"],
            "parfaits_jour": parfaits, "sans_faute_fini": bool(R().get("sans_faute_fini", 1)),
            "a_revoir": a_revoir, "bonus_a_revoir": float(R().get("bonus_a_revoir", 1.5)), "maitrises": maitrises}

def get_enfant(eid):
    for e in joueurs():
        if e["id"] == eid: return e
    raise HTTPException(404, "enfant inconnu")

app = FastAPI(title="RéviXP")

@app.get("/api/voix/liste")
def api_voix_liste():
    """Voix du serveur proposées dans Réglages → Voix (celles déjà téléchargées se lancent tout de suite)."""
    from app import voix as VOIX
    return {"disponible": VOIX.disponible(), "choisie": R().get("voix_serveur") or VOIX.DEFAUT,
            "voix": [{"id": k, "nom": n, "telechargee": VOIX.telechargee(k)} for k, (n, _, _) in VOIX.VOIX_FR.items()]}


@app.get("/api/voix")
def api_voix(t: str = "", l: str = "fr", v: str = ""):
    """Une phrase lue par la voix du serveur (navigateurs sans voix). Texte court seulement ; rien ne sort de la maison."""
    from app import voix as VOIX
    if not VOIX.disponible():
        raise HTTPException(404, "Voix du serveur absente.")
    l = l if l in VOIX.MODELES else "fr"
    if len(t) > VOIX.MAX_TEXTE:
        raise HTTPException(413, "Texte trop long.")
    try:
        son = VOIX.lire(t, l, v if v in VOIX.VOIX_FR else (R().get("voix_serveur") or VOIX.DEFAUT))
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:  # noqa: BLE001 — voix pas encore téléchargée et pas d'Internet, empreinte refusée…
        raise HTTPException(503, f"Voix du serveur indisponible : {e}")
    return Response(son, media_type="audio/wav", headers={"Cache-Control": "max-age=86400"})


@app.get("/api/config")
def config():
    g = R(); return {"chrono": [g["chrono_eclair"], g["chrono_rapide"], g["chrono_lent"]], "chrono_xp": CHRONO_XP, "chrono_pieces": CHRONO_PIECES,
                     "images_code": [list(x) for x in IMAGES_CODE]}

@app.get("/api/enfants")
def enfants():
    with db() as c: return [resume(c, e) for e in joueurs()]

class Resultat(BaseModel):
    enfant: str; jeu: str; bonnes: int; total: int; vitesses: list[int] | None = None
    defis: int = 0; defis_rates: int = 0; ops: int = 0   # questions défi réussies / ratées, opérations bien choisies (problèmes)

@app.post("/api/resultat")
def resultat(r: Resultat):
    e = get_enfant(r.enfant)
    if not (0 <= r.bonnes <= r.total <= 30): raise HTTPException(400, "résultat invalide")
    if not (0 <= r.defis <= r.bonnes and 0 <= r.defis_rates <= r.total - r.bonnes and 0 <= r.ops <= r.total): raise HTTPException(400, "résultat invalide")
    g = R(); parfait = r.bonnes == r.total - r.defis_rates and r.total >= 5   # une question défi ratée ne casse pas le sans-faute
    if r.vitesses is not None:   # jeu chronométré : plus c'est rapide, plus ça rapporte
        if len(r.vitesses) != r.bonnes or any(v not in (0, 1, 2, 3) for v in r.vitesses): raise HTTPException(400, "chrono invalide")
        xp = sum(CHRONO_XP[v] for v in r.vitesses) + (g["xp_parfait"] if parfait else 0)
        cts = sum(CHRONO_PIECES[v] for v in r.vitesses) + (g["pieces_parfait"] if parfait else 0)
    else:
        xp = r.bonnes * g["xp_bonne"] + (g["xp_parfait"] if parfait else 0)
        cts = r.bonnes * g["pieces_bonne"] + (g["pieces_parfait"] if parfait else 0)
    xp += 2 * r.defis + r.ops
    bonus = 0
    with db() as c0: a_revoir = r.jeu in resume(c0, e)["a_revoir"]
    mult = float(g.get("bonus_a_revoir", 1.5) or 1)
    if a_revoir and mult > 1:   # jeu « à revoir » : il rapporte plus, pour donner envie d'y retourner
        bonus = round(xp * (mult - 1)); xp += bonus; cts += round(cts * (mult - 1))
    with db() as c:
        avant = resume(c, e)
        plafond_xp = min(XP_QUIZ_MAX_JOUR, g["xp_max_jour"])
        entrainement = avant["xp_quiz_jour"] >= plafond_xp      # révisions du jour finies : on joue sans points
        repetition = ("meme" if avant["dernier_jeu"] == r.jeu
                      else "parfait" if g.get("sans_faute_fini", 1) and r.jeu in avant["parfaits_jour"]
                      else "max" if g["parties_max_jeu"] and avant["parties_jeu"].get(r.jeu, 0) >= g["parties_max_jeu"] else None)
        if repetition and not entrainement: xp = cts = 0
        xp_ok = max(0, min(xp, plafond_xp - avant["xp_quiz_jour"]))
        cts_ok = 0 if entrainement else max(0, min(cts, g["pieces_max_jour"] - avant["gagne_jour"]))
        if xp_ok or cts_ok:
            c.execute("INSERT INTO xp(enfant,delta,cents,type,raison,detail) VALUES(?,?,?,?,?,?)",
                      (e["id"], xp_ok, cts_ok, "quiz", r.jeu, f"{r.bonnes}/{r.total}"))
        _noter_partie(c, e["id"], r.jeu, r.bonnes, r.total, r.defis, r.defis_rates, r.vitesses, xp_ok, cts_ok,
                      "entrainement" if entrainement else ("repetition" if repetition else "normal"))
        return {"xp": xp_ok, "cents": cts_ok, "bonus_a_revoir": bonus if xp_ok else 0, "plafond_atteint": cts_ok < cts and not entrainement, "entrainement": entrainement, "repetition": repetition,
                "xp_fini": not entrainement and xp_ok < xp, "enfant": resume(c, e)}

def _recre(c, e):
    c.execute("CREATE TABLE IF NOT EXISTS recre (enfant TEXT, jour TEXT, secondes INTEGER, PRIMARY KEY(enfant, jour))")
    g = R(); r = resume(c, e)
    row = c.execute("SELECT secondes FROM recre WHERE enfant=? AND jour=date('now','localtime')", (e["id"],)).fetchone()
    utilise = row[0] if row else 0
    # 2e palier : révisions du jour finies → récré bonus
    objectif_bonus = min(XP_QUIZ_MAX_JOUR, g["xp_max_jour"]); bonus = g["recre_bonus_minutes"] > 0 and r["xp_quiz_jour"] >= objectif_bonus
    total = int(g["recre_minutes"] * 60) + (int(g["recre_bonus_minutes"] * 60) if bonus else 0)
    libre = bool(e.get("test")) or e.get("niveau_scolaire") == "TOUS"      # comptes de test : récré toujours ouverte, sans limite
    return {"debloquee": libre or r["xp_quiz_jour"] >= g["xp_objectif_jour"], "objectif": g["xp_objectif_jour"], "xp_quiz_jour": r["xp_quiz_jour"],
            "secondes_restantes": 3600 if libre else max(0, total - utilise), "libre": libre,
            "bonus_debloque": bonus, "bonus_minutes": g["recre_bonus_minutes"], "objectif_bonus": objectif_bonus}

@app.get("/api/recre/{eid}")
def recre(eid: str):
    e = get_enfant(eid)
    with db() as c: return _recre(c, e)

class Tic(BaseModel):
    secondes: int

@app.post("/api/recre/{eid}/tic")
def recre_tic(eid: str, t: Tic):
    e = get_enfant(eid)
    with db() as c:
        etat = _recre(c, e)
        if etat["debloquee"] and not etat["libre"]:
            s = max(0, min(t.secondes, 30))
            c.execute("""INSERT INTO recre(enfant, jour, secondes) VALUES(?, date('now','localtime'), ?)
                         ON CONFLICT(enfant, jour) DO UPDATE SET secondes = secondes + excluded.secondes""", (e["id"], s))
        return _recre(c, e)

# ---------------- mini-jeux : étoiles (0 à 3 par partie, selon la difficulté de chacun), classement de la semaine, records ----------------
MINI_SENS = {"memory": "petit", "simon": "grand", "etoiles": "grand", "labyrinthe": "petit", "taquin": "petit", "chemin": "petit", "casse": "grand", "morpion": "grand"}   # le meilleur score est le plus petit ou le plus grand

def _mini_table(c):
    c.execute("""CREATE TABLE IF NOT EXISTS mini (id INTEGER PRIMARY KEY, enfant TEXT, jeu TEXT, variante TEXT, etoiles INTEGER, valeur REAL,
                 ts TEXT DEFAULT (datetime('now','localtime')))""")

def _mini_record(c, eid, jeu, variante):
    f = "MIN" if MINI_SENS[jeu] == "petit" else "MAX"
    return c.execute(f"SELECT {f}(valeur) FROM mini WHERE enfant=? AND jeu=? AND variante=?", (eid, jeu, variante)).fetchone()[0]

def _mini_etat(c, e):
    _mini_table(c)
    ds = debut_semaine(); dp = (dt.date.fromisoformat(ds) - dt.timedelta(days=7)).isoformat()
    vrais = [j for j in joueurs() if not j.get("test") and j.get("niveau_scolaire") != "TOUS"]
    def somme(debut, fin):
        return {r[0]: (r[1] or 0, r[2]) for r in c.execute("SELECT enfant, SUM(etoiles), COUNT(*) FROM mini WHERE date(ts) >= ? AND date(ts) < ? GROUP BY enfant", (debut, fin))}
    cette, avant = somme(ds, "9999-12-31"), somme(dp, ds)
    av = {j["id"]: resume(c, j)["avatar"] for j in vrais}
    classement = sorted(({"id": j["id"], "nom": j["nom"], "avatar": av[j["id"]], "etoiles": cette.get(j["id"], (0, 0))[0], "parties": cette.get(j["id"], (0, 0))[1]} for j in vrais),
                        key=lambda x: (-x["etoiles"], x["nom"]))
    champion = max(vrais, key=lambda j: avant.get(j["id"], (0, 0))[0], default=None)
    champion = {"nom": champion["nom"], "avatar": av[champion["id"]], "etoiles": avant[champion["id"]][0]} if champion and avant.get(champion["id"], (0, 0))[0] > 0 else None
    return {"classement": classement, "champion": champion}

class MiniRes(BaseModel):
    jeu: str
    variante: str = ""
    etoiles: int
    valeur: float

@app.get("/api/mini/{eid}")
def mini_etat(eid: str):
    e = get_enfant(eid)
    with db() as c: return _mini_etat(c, e)

@app.post("/api/mini/{eid}")
def mini_resultat(eid: str, m: MiniRes):
    e = get_enfant(eid)
    if m.jeu not in MINI_SENS: raise HTTPException(400, "mini-jeu inconnu")
    with db() as c:
        _mini_table(c); v = str(m.variante)[:10]
        avant = _mini_record(c, e["id"], m.jeu, v)
        c.execute("INSERT INTO mini(enfant, jeu, variante, etoiles, valeur) VALUES(?,?,?,?,?)", (e["id"], m.jeu, v, max(0, min(int(m.etoiles), 3)), float(m.valeur)))
        record = avant is not None and (m.valeur < avant if MINI_SENS[m.jeu] == "petit" else m.valeur > avant)
        return {"record": record, "meilleur": avant if avant is not None and not record else m.valeur, "premier": avant is None, **_mini_etat(c, e)}

# ---------------- temps d'utilisation (compté sur le serveur : la tablette est partagée) ----------------
def _hm(t):
    try: h, mn = str(t).split(":"); return int(h) * 60 + int(mn)
    except ValueError: return None
def _temps(c, e):
    c.execute("CREATE TABLE IF NOT EXISTS temps (enfant TEXT, jour TEXT, secondes INTEGER DEFAULT 0, bonus INTEGER DEFAULT 0, PRIMARY KEY(enfant, jour))")
    g = R()
    row = c.execute("SELECT secondes, bonus FROM temps WHERE enfant=? AND jour=date('now','localtime')", (e["id"],)).fetchone()
    utilise, bonus = (row[0] or 0, row[1] or 0) if row else (0, 0)
    libre = bool(e.get("test")) or e.get("niveau_scolaire") == "TOUS"      # comptes de test et « tous les jeux » (parents) : sans limite
    tmax = e.get("temps_max_minutes"); tmax = g["temps_max_minutes"] if tmax is None else tmax
    limite = None if libre or not tmax else int(tmax) * 60 + bonus
    d, f = _hm(g.get("plage_debut") or ""), _hm(g.get("plage_fin") or "")
    maintenant = dt.datetime.now(); mn = maintenant.hour * 60 + maintenant.minute
    dans_plage = True if libre or d is None or f is None or d == f else (d <= mn < f if d < f else mn >= d or mn < f)
    restant = None if limite is None else max(0, limite - utilise)
    raison = "plage" if not dans_plage else "temps" if restant == 0 else None
    return {"utilise_s": utilise, "bonus_s": bonus, "limite_s": limite, "restant_s": restant, "dans_plage": dans_plage,
            "plage_debut": g.get("plage_debut") or "", "plage_fin": g.get("plage_fin") or "", "bloque": raison is not None, "raison": raison}

@app.get("/api/temps/{eid}")
def temps(eid: str):
    e = get_enfant(eid)
    with db() as c: return _temps(c, e)

@app.post("/api/temps/{eid}/tic")
def temps_tic(eid: str, t: Tic):
    e = get_enfant(eid)
    with db() as c:
        if not _temps(c, e)["bloque"]:
            c.execute("""INSERT INTO temps(enfant, jour, secondes) VALUES(?, date('now','localtime'), ?)
                         ON CONFLICT(enfant, jour) DO UPDATE SET secondes = secondes + excluded.secondes""", (e["id"], max(0, min(t.secondes, 35))))
        return _temps(c, e)

class Rab(BaseModel):
    minutes: int = 15

@app.post("/api/parent/temps/{eid}/bonus")
def temps_bonus(eid: str, b: Rab, request: Request):
    """Du temps en plus pour aujourd'hui (minutes négatives : en retirer)."""
    exiger_parent(request)
    e = get_enfant(eid); s = max(-600, min(b.minutes, 180)) * 60
    with db() as c:
        _temps(c, e)
        c.execute("""INSERT INTO temps(enfant, jour, bonus) VALUES(?, date('now','localtime'), MAX(0, ?))
                     ON CONFLICT(enfant, jour) DO UPDATE SET bonus = MAX(0, bonus + ?)""", (e["id"], s, s))
        return _temps(c, e)

class TempsMax(BaseModel):
    minutes: int | None = None

@app.post("/api/parent/joueur/{jid}/temps_max")
def joueur_temps_max(jid: str, t: TempsMax, request: Request):
    """Limite d'un enfant (minutes par jour, 0 = sans limite, vide = réglage général) : utilisé par Home Assistant."""
    exiger_parent(request)
    tous = joueurs(tous=True)
    if not any(j["id"] == jid for j in tous): raise HTTPException(404, "joueur inconnu")
    v = None if t.minutes is None else max(0, min(600, t.minutes))
    _ecrire("joueurs.json", [{**j, "temps_max_minutes": v} if j["id"] == jid else j for j in tous]); return {"ok": True, "temps_max_minutes": v}

# ---------------- code secret en images (pour ouvrir son profil) ----------------
ESSAIS_CODE = {}   # enfant → erreurs de suite, fin du blocage, blocages du jour (en mémoire : un redémarrage remet à zéro)
def _essais(eid):
    s = ESSAIS_CODE.setdefault(eid, {"n": 0, "bloque": 0.0, "jour": "", "blocages": 0, "dernier": None})
    if s["jour"] != dt.date.today().isoformat(): s.update(jour=dt.date.today().isoformat(), blocages=0)
    return s

def _bloque_s(eid):
    reste = _essais(eid)["bloque"] - time.time()
    return int(reste) + 1 if reste > 0 else 0

class CodeProfil(BaseModel):
    enfant: str; code: list[str] = []

@app.post("/api/profil/ouvrir")
def profil_ouvrir(p: CodeProfil):
    e = get_enfant(p.enfant)
    if not e.get("code"): return {"ok": True}
    s = _essais(e["id"])
    if time.time() < s["bloque"]: return {"ok": False, "bloque_s": int(s["bloque"] - time.time()) + 1}
    if p.code == e["code"]: s["n"] = 0; return {"ok": True}
    s["n"] += 1
    if s["n"] >= CODE_ESSAIS:
        s.update(n=0, bloque=time.time() + CODE_BLOCAGE, blocages=s["blocages"] + 1, dernier=dt.datetime.now().isoformat(timespec="seconds"))
        return {"ok": False, "bloque_s": CODE_BLOCAGE}
    return {"ok": False, "essais_restants": CODE_ESSAIS - s["n"]}

@app.post("/api/parent/profil/{jid}/debloquer")
def profil_debloquer(jid: str, request: Request):
    exiger_parent(request); _essais(jid).update(n=0, bloque=0.0); return {"ok": True}

class Comportement(BaseModel):
    enfant: str; code: str

def mouvement(c, e, xp, pieces, typ, raison, plafonner=True):
    r = resume(c, e)
    if pieces > 0 and plafonner: pieces = max(0, min(pieces, R()["pieces_max_jour"] - r["gagne_jour"]))
    elif pieces < 0: pieces = -min(-pieces, max(0, r["tirelire"]))          # la cagnotte ne descend pas sous 0
    c.execute("INSERT INTO xp(enfant,delta,cents,type,raison) VALUES(?,?,?,?,?)", (e["id"], xp, pieces, typ, raison))
    return pieces

@app.post("/api/comportement")
def comportement(b: Comportement, request: Request):
    exiger_parent(request)
    e = get_enfant(b.enfant)
    comp = next((x for x in R()["comportements"] if x["code"] == b.code), None)
    if not comp: raise HTTPException(400, "code inconnu")
    delta = int(comp["xp"]); pieces = int(delta * R()["ratio_comportement"])
    with db() as c:
        pieces = mouvement(c, e, delta, pieces, "comportement", comp["nom"])
        return {"delta": delta, "cents": pieces, "raison": comp["nom"], "enfant": resume(c, e)}

class Avatar(BaseModel):
    enfant: str; avatar: str

class Fond(BaseModel):
    enfant: str; fond: str

@app.post("/api/fond")
def choisir_fond(f: Fond):
    e = get_enfant(f.enfant)
    with db() as c:
        if f.fond not in resume(c, e)["fonds_debloques"]: raise HTTPException(400, "fond pas encore débloqué")
        c.execute("INSERT INTO fond(enfant,fond) VALUES(?,?) ON CONFLICT(enfant) DO UPDATE SET fond=excluded.fond", (e["id"], f.fond))
        return resume(c, e)

@app.post("/api/avatar")
def avatar(a: Avatar):
    e = get_enfant(a.enfant)
    with db() as c:
        if a.avatar not in resume(c, e)["avatars_debloques"]: raise HTTPException(400, "avatar pas encore débloqué")
        c.execute("INSERT INTO profil(enfant,avatar) VALUES(?,?) ON CONFLICT(enfant) DO UPDATE SET avatar=excluded.avatar", (e["id"], a.avatar))
        return resume(c, e)

@app.get("/api/historique")
def historique(enfant: str, n: int = 30):
    get_enfant(enfant)
    with db() as c:
        return [dict(r) for r in c.execute("SELECT delta,cents,type,raison,detail,ts FROM xp WHERE enfant=? ORDER BY id DESC LIMIT ?", (enfant, n))]

@app.get("/api/comportements")
def liste_comportements():
    return R()["comportements"]

@app.get("/api/ha")
def ha(request: Request):
    """Résumé compact pour Home Assistant (intégration Révisions) : réservé à Home Assistant (IP + jeton) et aux parents."""
    exiger_parent(request)
    with db() as c:
        out = {}
        for e in joueurs():
            r = resume(c, e)
            dernier = c.execute("SELECT raison,delta,ts FROM xp WHERE enfant=? ORDER BY id DESC LIMIT 1", (e["id"],)).fetchone()
            rc = _recre(c, e); tp = r["temps"]; ess = _essais(e["id"])
            out[e["id"]] = {k: r[k] for k in ("nom", "xp_total", "xp_jour", "xp_semaine", "niveau", "avatar", "tirelire", "gagne_jour", "xp_max_jour")}
            out[e["id"]].update(pieces=r["tirelire"], dernier=dict(dernier) if dernier else None, classe=e.get("niveau_scolaire"), test=bool(e.get("test")),
                                xp_revisions_jour=r["xp_quiz_jour"], objectif_recre=r["xp_objectif_jour"], recre_restante_min=rc["secondes_restantes"] // 60,
                                recre="bonus" if rc["bonus_debloque"] else "ouverte" if rc["debloquee"] else "fermee",
                                temps_utilise_min=tp["utilise_s"] // 60, temps_max_min=None if tp["limite_s"] is None else tp["limite_s"] // 60,
                                temps_restant_min=None if tp["restant_s"] is None else -(-tp["restant_s"] // 60), temps_bonus_min=tp["bonus_s"] // 60,
                                temps_bloque=tp["bloque"], temps_raison=tp["raison"], limite_perso=e.get("temps_max_minutes"),
                                code_actif=bool(e.get("code")), profil_bloque=time.time() < ess["bloque"], profil_blocages_jour=ess["blocages"], profil_dernier_blocage=ess["dernier"])
        vrais = [e["id"] for e in joueurs() if not e.get("test")]
        classement = sorted(vrais, key=lambda k: -out[k]["xp_semaine"])
        noms = {e["id"]: e["nom"] for e in joueurs(tous=True)}
        attente = [{**dict(a), "enfant_nom": noms.get(a["enfant"], a["enfant"])} for a in c.execute("SELECT id,enfant,nom,ico,prix,type,ts FROM achat WHERE statut='en_attente' ORDER BY id")]
        return {"enfants": out, "classement": [out[k]["nom"] for k in classement], "podium": [{k: out[j][k] for k in ("nom", "avatar", "xp_semaine")} for j in classement],
                "achats_en_attente": attente, "nb_achats_en_attente": len(attente),
                "temps": {k: R()[k] for k in ("temps_max_minutes", "plage_debut", "plage_fin")}}

# ---------------- boutique ----------------
@app.get("/api/boutique")
def boutique(enfant: str):
    e = get_enfant(enfant); items = []
    g = R(); cat = catalogue()
    if e.get("switch") and g["switch_prix"] > 0:
        items.append({"id": "switch30", "nom": f"{g['switch_minutes']} min de {ECRAN_NOM}", "ico": "🎮", "prix": g["switch_prix"], "type": "switch"})
    if g["tirage_prix"] > 0 and any(x["prix"] <= g["tirage_max_prix"] for x in cat):
        items.append({"id": "tirage", "nom": "Tirage surprise : un petit jouet au hasard", "ico": "🎁", "prix": g["tirage_prix"], "type": "tirage"})
    with db() as c:
        bloques = lots_bloques(c, e["id"], cat)
        jouets = [{**a, "type": "jouet", **({"prochain": bloques[a["id"]]} if a["id"] in bloques else {})} for a in cat]
        jouets.sort(key=lambda a: (not a.get("vedette"), a["prix"]))
        items += jouets
        r = resume(c, e)
        mes = [dict(a) for a in c.execute("SELECT id,nom,ico,prix,type,statut,ts FROM achat WHERE enfant=? ORDER BY id DESC LIMIT 30", (e["id"],))]
    return {"tirelire": r["tirelire"], "articles": items, "achats": mes}

def lots_bloques(c, enfant, cat):
    """Lots avec un délai (delai_jours) déjà obtenus par cet enfant (achat ou tirage) trop récemment :
    id du lot -> date (AAAA-MM-JJ) à partir de laquelle il redevient disponible."""
    out = {}
    for a in cat:
        d = int(a.get("delai_jours") or 0)
        if d <= 0: continue
        r = c.execute("SELECT MAX(ts) FROM achat WHERE enfant=? AND article=?", (enfant, a["id"])).fetchone()[0]
        if not r: continue
        dispo = dt.datetime.fromisoformat(r[:19]).date() + dt.timedelta(days=d)
        if dispo > dt.date.today(): out[a["id"]] = dispo.isoformat()
    return out

class Achat(BaseModel):
    enfant: str; article: str

@app.post("/api/acheter")
def acheter(a: Achat):
    import random
    e = get_enfant(a.enfant)
    b = boutique(e["id"]); art = next((x for x in b["articles"] if x["id"] == a.article), None)
    if not art: raise HTTPException(404, "article inconnu")
    if art.get("prochain"): raise HTTPException(400, f"déjà obtenu : de nouveau disponible le {art['prochain'][8:10]}/{art['prochain'][5:7]}")
    if b["tirelire"] < art["prix"]: raise HTTPException(400, "pas assez dans la tirelire")
    obtenu = art
    if art["type"] == "tirage":
        bloques = {x["id"] for x in b["articles"] if x.get("prochain")}
        pool = [x for x in catalogue() if x["prix"] <= R()["tirage_max_prix"] and x["id"] not in bloques]
        if not pool: raise HTTPException(400, "plus rien à gagner au tirage pour le moment")
        poids = [1000 / max(10, x["prix"]) for x in pool]   # les petits lots sortent plus souvent que les moyens
        obtenu = {**random.choices(pool, weights=poids)[0], "type": "tirage"}
    with db() as c:
        c.execute("INSERT INTO achat(enfant,article,nom,ico,prix,type) VALUES(?,?,?,?,?,?)",
                  (e["id"], obtenu["id"], obtenu["nom"], obtenu["ico"], art["prix"], art["type"]))
        return {"obtenu": obtenu, "enfant": resume(c, e)}

class Statut(BaseModel):
    statut: str

@app.post("/api/achat/{aid}/statut")
def statut_achat(aid: int, s: Statut, request: Request):
    exiger_parent(request)
    if s.statut not in ("en_attente", "fait"): raise HTTPException(400, "statut inconnu")
    with db() as c:
        c.execute("UPDATE achat SET statut=? WHERE id=?", (s.statut, aid)); return {"ok": True}

# ---------------- espace parents (code PIN) ----------------
# Code parent haché en PBKDF2 (un ancien code en SHA-256 est converti à la première connexion réussie).
PBKDF2_TOURS = 200_000
def _hash(pin, sel, algo="pbkdf2"):
    if algo == "sha256": return hashlib.sha256((sel + pin).encode()).hexdigest()
    return hashlib.pbkdf2_hmac("sha256", pin.encode(), sel.encode(), PBKDF2_TOURS).hex()
def _parent(): return _lire("parent.json", {})
def _pin_ok(pin, cur):
    return bool(cur.get("hash")) and hmac.compare_digest(_hash(pin, cur.get("sel", ""), cur.get("algo", "sha256")), cur["hash"])
def _enregistrer_pin(pin):
    sel = secrets.token_hex(16); _ecrire("parent.json", {"algo": "pbkdf2", "sel": sel, "hash": _hash(pin, sel)})
    try: os.chmod(os.path.join(DATA, "parent.json"), 0o600)
    except OSError: pass

# Blocage par appareil (adresse IP) et de plus en plus long : 5 erreurs → 1 min, puis 2, 4, 8… jusqu'à 1 h.
# Un enfant qui se trompe exprès ne bloque que son appareil. Garde-fou commun : 40 erreurs en une heure → pause de 15 min.
ESSAIS: dict = {}
ESSAIS_TOUS: list = []
BLOCAGE_TOUS = {"jusqu": 0.0}
def _essais_ip(request):
    ip = request.client.host if request.client else "?"
    s = ESSAIS.setdefault(ip, {"n": 0, "jusqu": 0.0, "palier": 0, "vu": 0.0})
    if time.time() - s["vu"] > 86400: s.update(n=0, palier=0)
    s["vu"] = time.time(); return s
def _verifier_blocage(s):
    reste = max(s["jusqu"], BLOCAGE_TOUS["jusqu"]) - time.time()
    if reste > 0: raise HTTPException(429, f"trop d'essais, réessaie dans {int(reste // 60) + 1} min")
def _echec(s):
    now = time.time(); s["n"] += 1
    if s["n"] >= 5: s.update(n=0, jusqu=now + min(60 * 2 ** s["palier"], 3600), palier=s["palier"] + 1)
    ESSAIS_TOUS[:] = [t for t in ESSAIS_TOUS if now - t < 3600] + [now]
    if len(ESSAIS_TOUS) >= 40: BLOCAGE_TOUS["jusqu"] = now + 900; ESSAIS_TOUS.clear()

def _code_installation():
    """Tant qu'aucun code parent n'est choisi : un code à 6 chiffres (data/code_installation.txt, et dans le journal)
    à donner pour choisir le code parent. Sans lui, n'importe qui sur le réseau pourrait le choisir avant les parents."""
    if _parent().get("hash"): return ""
    f = os.path.join(DATA, "code_installation.txt")
    try:
        code = open(f, encoding="utf-8").read().strip()
        if code: return code
    except OSError: pass
    code = f"{secrets.randbelow(10 ** 6):06d}"
    os.makedirs(DATA, exist_ok=True)
    with open(f, "w", encoding="utf-8") as h: h.write(code + "\n")
    try: os.chmod(f, 0o600)
    except OSError: pass
    return code
if not _parent().get("hash"):
    print(f"RéviXP : code d'installation {_code_installation()} — à taper sur la page parents pour choisir le code parent", flush=True)
SESSION_PARENT = 10 * 60   # secondes sans rien faire avant de redemander le code (et redemandé dès qu'on quitte l'espace parents)
# ---------------- Home Assistant : adresse IP (HA_IPS) ET jeton ----------------
# Le jeton est créé au premier démarrage (data/jeton_ha.json) et se lit dans l'espace parents (onglet Home Assistant).
# HA_JETON dans revisions.conf le remplace si on préfère le fixer soi-même.
def jeton_ha():
    fixe = os.environ.get("HA_JETON", "").strip()
    if fixe: return fixe
    d = _lire("jeton_ha.json", {})
    if not d.get("jeton"):
        d = {"jeton": secrets.token_urlsafe(30), "cree": dt.datetime.now().isoformat(timespec="seconds")}
        _ecrire("jeton_ha.json", d)
    return d["jeton"]
def ha_ok(request: Request):
    if request.client.host not in HA_IPS: return False
    fourni = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
    return bool(fourni) and hmac.compare_digest(fourni.encode(), jeton_ha().encode())

def parent_ok(request: Request):
    if ha_ok(request): return True
    tok = request.cookies.get("parent", "")
    if not tok: return False
    h = hashlib.sha256(tok.encode()).hexdigest()
    with db() as c:   # chaque action prolonge la session
        return c.execute("UPDATE session_parent SET expire=? WHERE h=? AND expire > ?", (time.time() + SESSION_PARENT, h, time.time())).rowcount > 0
def exiger_parent(request: Request):
    """Parents (session ouverte avec le code) ou Home Assistant (IP de HA_IPS + jeton) ; des messages distincts pour aider au réglage."""
    if parent_ok(request): return
    ip_ha = request.client.host in HA_IPS
    if request.headers.get("authorization") and not ip_ha:
        raise HTTPException(403, f"adresse IP {request.client.host} absente de HA_IPS (revisions.conf)")
    if ip_ha:
        raise HTTPException(401, "jeton Home Assistant absent ou incorrect")
    raise HTTPException(403, "réservé aux parents")

with db() as _c:
    _c.execute("CREATE TABLE IF NOT EXISTS session_parent (h TEXT PRIMARY KEY, expire REAL)")

@app.get("/api/parent/etat")
def parent_etat(request: Request):
    defini = bool(_parent().get("hash"))
    return {"pin_defini": defini, "connecte": parent_ok(request), "code_installation": not defini}

class Pin(BaseModel):
    pin: str; ancien: str | None = None; installation: str | None = None

def _ouvrir_session(response):
    tok = secrets.token_urlsafe(32)
    with db() as c:
        c.execute("DELETE FROM session_parent WHERE expire < ?", (time.time(),))
        c.execute("INSERT INTO session_parent VALUES(?,?)", (hashlib.sha256(tok.encode()).hexdigest(), time.time() + SESSION_PARENT))
    response.set_cookie("parent", tok, httponly=True, samesite="strict")   # pas de durée : oublié à la fermeture du navigateur

from fastapi import Response
@app.post("/api/parent/pin")
def parent_pin(p: Pin, request: Request, response: Response):
    if not (p.pin.isdigit() and 4 <= len(p.pin) <= 8): raise HTTPException(400, "le code doit faire 4 à 8 chiffres")
    cur = _parent()
    if cur.get("hash") and not parent_ok(request):
        raise HTTPException(403, "connecte-toi d'abord avec l'ancien code")
    if not cur.get("hash"):
        s = _essais_ip(request); _verifier_blocage(s)
        if not hmac.compare_digest((p.installation or "").strip().encode(), _code_installation().encode()):
            _echec(s)
            raise HTTPException(403, "code d'installation incorrect : il est affiché à la fin de ./installer.sh (ou : docker logs revisions)")
    _enregistrer_pin(p.pin)
    try: os.remove(os.path.join(DATA, "code_installation.txt"))
    except OSError: pass
    _ouvrir_session(response); return {"ok": True}

@app.post("/api/parent/login")
def parent_login(p: Pin, request: Request, response: Response):
    s = _essais_ip(request); _verifier_blocage(s)
    cur = _parent()
    if not _pin_ok(p.pin, cur):
        _echec(s)
        raise HTTPException(403, "code incorrect")
    s.update(n=0, palier=0, jusqu=0.0)
    if cur.get("algo") != "pbkdf2": _enregistrer_pin(p.pin)
    _ouvrir_session(response); return {"ok": True}

@app.post("/api/parent/logout")
def parent_logout(request: Request, response: Response):
    tok = request.cookies.get("parent", "")
    if tok:
        with db() as c: c.execute("DELETE FROM session_parent WHERE h=?", (hashlib.sha256(tok.encode()).hexdigest(),))
    response.delete_cookie("parent"); return {"ok": True}

# ---------------- rentrée : proposer de passer chaque enfant dans la classe au-dessus ----------------
CLASSE_SUIVANTE = dict(zip(NIVEAUX[:-2], NIVEAUX[1:-1]))   # PS → MS … CM2 → 6E … 4E → 3E
def _rentree():
    auj = dt.date.today(); an = auj.year if auj.month >= 9 else auj.year - 1
    if _lire("rentree.json", {}).get("traitee") == an: return {"annee": an, "passages": [], "restent": []}
    anciens = [j for j in joueurs() if not j.get("test") and j.get("niveau_scolaire") in NIVEAUX[:-1] and j.get("classe_depuis", "") < f"{an}-09-01"]
    return {"annee": an, "passages": [{"id": j["id"], "nom": j["nom"], "de": j["niveau_scolaire"], "vers": CLASSE_SUIVANTE[j["niveau_scolaire"]]} for j in anciens if j["niveau_scolaire"] in CLASSE_SUIVANTE],
            "restent": [j["nom"] for j in anciens if j["niveau_scolaire"] == NIVEAUX[-2]]}

@app.get("/api/parent/rentree")
def parent_rentree(request: Request):
    exiger_parent(request); return _rentree()

class Rentree(BaseModel):
    action: str; ids: list[str] = []

@app.post("/api/parent/rentree")
def parent_rentree_choix(r: Rentree, request: Request):
    exiger_parent(request)
    if r.action not in ("valider", "ignorer"): raise HTTPException(400, "action inconnue")
    etat = _rentree(); passer = {p["id"]: p["vers"] for p in etat["passages"] if p["id"] in r.ids} if r.action == "valider" else {}
    if passer:
        auj = dt.date.today().isoformat()
        _ecrire("joueurs.json", [{**j, "niveau_scolaire": passer[j["id"]], "classe_depuis": auj} if j["id"] in passer else j for j in joueurs(tous=True)])
    _ecrire("rentree.json", {"traitee": etat["annee"]}); return {"ok": True, "passes": len(passer)}

@app.get("/api/parent/tout")
def parent_tout(request: Request):
    exiger_parent(request)
    with db() as c:
        achats = [dict(a) for a in c.execute("SELECT id,enfant,nom,ico,prix,type,statut,ts FROM achat ORDER BY statut='fait', id DESC LIMIT 60")]
        enf = [{**resume(c, e), "profil_bloque_s": _bloque_s(e["id"])} for e in joueurs()]
        hist = [dict(a) for a in c.execute("SELECT enfant,delta,cents,type,raison,ts FROM xp WHERE type!='quiz' ORDER BY id DESC LIMIT 30")]
    return {"reglages": R(), "catalogue": catalogue(tous=True), "achats": achats, "enfants": enf, "historique": hist,
            "joueurs": joueurs(tous=True), "niveaux": NIVEAUX, "fonds_perso": fonds_perso(), "ha_signature": _lire("ha.json", {}).get("signature")}

# ---------------- statistiques : exercices joués et scores ----------------
def _icones_jeux():
    """nom affiché d'un jeu -> son émoji, lus dans les fichiers de jeux (le nom est ce qui est enregistré)"""
    ico = {}
    for f in sorted(Path(os.path.dirname(__file__), "static").glob("jeux*.js")):
        for nom, i in re.findall(r'nom: "([^"]+)", ico: "([^"]+)"', f.read_text(encoding="utf-8")):
            ico.setdefault(nom, i)
    return ico
_ICONES = None

@app.get("/api/parent/stats/{jours}")
def parent_stats(jours: int, request: Request):
    """jours = 7, 30… ou 0 pour tout. Par enfant : totaux, détail par jeu, dernières parties."""
    global _ICONES
    exiger_parent(request)
    if _ICONES is None: _ICONES = _icones_jeux()
    depuis = (dt.date.today() - dt.timedelta(days=max(jours, 1) - 1)).isoformat() if jours > 0 else "0000"
    out = []
    with db() as c:
        for e in joueurs():
            ps = [dict(r) for r in c.execute("SELECT jeu,bonnes,total,defis,defis_rates,xp,cents,mode,ts FROM partie WHERE enfant=? AND ts>=? ORDER BY ts",
                                             (e["id"], depuis))]
            par = {}
            for p in ps:
                j = par.setdefault(p["jeu"], {"jeu": p["jeu"], "ico": _ICONES.get(p["jeu"], "🎮"), "parties": 0, "bonnes": 0, "total": 0, "meilleur": 0,
                                             "sans_faute": 0, "dernier": None, "dernier_score": None, "scores": []})
                pct = round(100 * p["bonnes"] / p["total"]) if p["total"] else 0
                j["parties"] += 1; j["bonnes"] += p["bonnes"]; j["total"] += p["total"]; j["meilleur"] = max(j["meilleur"], pct)
                j["sans_faute"] += p["total"] > 0 and p["bonnes"] == p["total"]
                j["dernier"] = p["ts"]; j["dernier_score"] = f"{p['bonnes']}/{p['total']}"; j["scores"] = (j["scores"] + [pct])[-10:]
            jeux = sorted(par.values(), key=lambda j: (-j["parties"], j["jeu"]))
            for j in jeux: j["taux"] = round(100 * j["bonnes"] / j["total"]) if j["total"] else 0
            jours_actifs = sorted({p["ts"][:10] for p in ps})
            bon = sum(p["bonnes"] for p in ps); tot = sum(p["total"] for p in ps)
            out.append({"id": e["id"], "nom": e["nom"], "parties": len(ps), "questions": tot, "bonnes": bon, "taux": round(100 * bon / tot) if tot else 0,
                        "xp": sum(p["xp"] for p in ps), "jours_actifs": len(jours_actifs),
                        "a_revoir": [j["jeu"] for j in jeux if j["parties"] >= 2 and j["taux"] < 60][:5],
                        "jeux": jeux, "recentes": [{**p, "ico": _ICONES.get(p["jeu"], "🎮")} for p in ps[-40:][::-1]],
                        "anciennes": any(p["mode"] == "ancien" for p in ps)})
    return {"jours": jours, "enfants": out}

# empreinte des joueurs et comportements au moment où la config Home Assistant a été générée (sert au rappel « à mettre à jour »)
@app.get("/api/parent/jeton_ha")
def parent_jeton_ha(request: Request):
    exiger_parent(request); return {"jeton": jeton_ha(), "fixe": bool(os.environ.get("HA_JETON", "").strip()), "ips": sorted(i for i in HA_IPS if i != "127.0.0.1")}

@app.post("/api/parent/jeton_ha/nouveau")
def parent_jeton_ha_nouveau(request: Request):
    """Nouveau jeton (si l'ancien a pu fuiter) : Home Assistant le redemandera."""
    exiger_parent(request)
    if os.environ.get("HA_JETON", "").strip(): raise HTTPException(409, "le jeton est fixé dans revisions.conf (HA_JETON)")
    _ecrire("jeton_ha.json", {"jeton": secrets.token_urlsafe(30), "cree": dt.datetime.now().isoformat(timespec="seconds")}); return {"jeton": jeton_ha()}

@app.post("/api/parent/ha_signature")
def parent_ha_signature(s: dict, request: Request):
    exiger_parent(request); _ecrire("ha.json", {"signature": str(s.get("signature", ""))[:20000]}); return {"ok": True}

@app.post("/api/parent/fonds")
def parent_fonds(liste: list[dict], request: Request):
    exiger_parent(request)
    ids = {j["id"] for j in joueurs(tous=True)}; ok = []
    for x in liste:
        img = str(x.get("image", ""))
        if not img.startswith("/photos/") or len(img) > 80: continue
        fid = x.get("id") or "p_" + secrets.token_hex(4)
        ok.append({"id": str(fid)[:20], "nom": str(x.get("nom", "") or "Mon fond")[:30], "image": img,
                   "niveau": max(1, min(50, int(x.get("niveau", 1) or 1))), "enfant": x.get("enfant") if x.get("enfant") in ids else None})
    _ecrire("fonds_perso.json", ok); return ok

@app.post("/api/parent/joueurs")
def parent_joueurs(liste: list[dict], request: Request):
    import unicodedata, re
    exiger_parent(request)
    avant = {j["id"]: j for j in joueurs(tous=True)}; anciens = set(avant); ok = []; vus = set(); auj = dt.date.today().isoformat()
    for x in liste:
        nom = str(x.get("nom", "")).strip()[:20]
        if not nom: continue
        jid = x.get("id")
        if not jid:
            base = re.sub(r"[^a-z0-9]+", "", unicodedata.normalize("NFKD", nom).encode("ascii", "ignore").decode().lower()) or "joueur"
            jid, k = base, 2
            while jid in anciens or jid in vus: jid = f"{base}{k}"; k += 1
        vus.add(jid)
        niv = x.get("niveau_scolaire") if x.get("niveau_scolaire") in NIVEAUX else "GS"
        a = avant.get(jid, {})   # classe_depuis : date du dernier changement de classe (sert au passage de la rentrée)
        code = [str(v) for v in x.get("code")] if isinstance(x.get("code"), list) else None
        if not code or len(code) != 2 or any(v not in CODES_OK for v in code): code = None
        tmax = x.get("temps_max_minutes")
        try: tmax = None if tmax in (None, "") else max(0, min(600, int(tmax)))
        except (TypeError, ValueError): tmax = None
        ok.append({"id": jid, "nom": nom, "niveau_scolaire": niv, "switch": bool(x.get("switch")),
                   "actif": bool(x.get("actif", True)), "test": bool(x.get("test")), "code": code, "temps_max_minutes": tmax,
                   "classe_depuis": a.get("classe_depuis") if a.get("niveau_scolaire") == niv and a.get("classe_depuis") else auj})
    # un joueur supprimé de la liste n'est jamais effacé : il est seulement désactivé
    for j in joueurs(tous=True):
        if j["id"] not in vus: ok.append({**j, "actif": False})
    _ecrire("joueurs.json", ok); return ok

@app.post("/api/parent/joueur/{jid}/raz")
def parent_raz(jid: str, request: Request):
    exiger_parent(request)
    j = next((x for x in joueurs(tous=True) if x["id"] == jid), None)
    if not j or not j.get("test"): raise HTTPException(400, "remise à zéro possible seulement pour un compte de test")
    with db() as c:
        c.execute("DELETE FROM xp WHERE enfant=?", (jid,)); c.execute("DELETE FROM achat WHERE enfant=?", (jid,))
        c.execute("DELETE FROM profil WHERE enfant=?", (jid,)); _mini_table(c); c.execute("DELETE FROM mini WHERE enfant=?", (jid,))
    return {"ok": True}

@app.post("/api/parent/joueur/{jid}/supprimer")
def parent_supprimer(jid: str, request: Request):
    exiger_parent(request)
    tous = joueurs(tous=True); j = next((x for x in tous if x["id"] == jid), None)
    if not j: raise HTTPException(404, "joueur inconnu")
    tables = ["xp", "achat", "profil", "fond", "recre", "temps", "mini"]
    with db() as c:
        existe = {r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        archive = {"joueur": j, "supprime_le": dt.datetime.now().isoformat(timespec="seconds"),
                   **{t: [dict(r) for r in c.execute(f"SELECT * FROM {t} WHERE enfant=?", (jid,))] for t in tables if t in existe}}
        dossier = os.path.join(os.path.dirname(DB), "archives"); os.makedirs(dossier, exist_ok=True)
        with open(os.path.join(dossier, f"joueur-{jid}-{dt.datetime.now():%Y%m%d-%H%M%S}.json"), "w", encoding="utf-8") as f:
            json.dump(archive, f, ensure_ascii=False, indent=1)
        for t in tables:
            if t in existe: c.execute(f"DELETE FROM {t} WHERE enfant=?", (jid,))
    _ecrire("joueurs.json", [x for x in tous if x["id"] != jid])
    _ecrire("fonds_perso.json", [{**f, "enfant": None} if f.get("enfant") == jid else f for f in fonds_perso()])
    return {"ok": True}

_maj = {"t": 0.0, "res": None}
def _num(v):
    try: return tuple(int(x) for x in v.split("."))
    except ValueError: return (0,)
def _github(chemin):
    import urllib.request
    h = {"User-Agent": "revisions", **({"Authorization": f"token {MAJ_JETON}"} if MAJ_JETON else {})}
    req = urllib.request.Request(f"https://raw.githubusercontent.com/{MAJ_DEPOT}/{MAJ_BRANCHE}/{chemin}", headers=h)
    with urllib.request.urlopen(req, timeout=6) as r: return r.read().decode("utf-8")

# ---------------- mise à jour en un clic (service « majeur », voir docker-compose.yml) ----------------
MAJEUR = os.environ.get("MAJEUR_URL", "http://majeur:8099")
def _secret_maj():
    f = os.path.join(DATA, "maj_secret")
    if not os.path.exists(f):
        os.makedirs(DATA, exist_ok=True)
        with open(f, "w", encoding="utf-8") as h: h.write(secrets.token_urlsafe(32))
        os.chmod(f, 0o600)
    return open(f, encoding="utf-8").read().strip()
_secret_maj()
def _majeur(methode, chemin):
    import urllib.request, urllib.error
    req = urllib.request.Request(MAJEUR + chemin, method=methode, headers={"X-Secret": _secret_maj()}, data=b"" if methode == "POST" else None)
    try:
        with urllib.request.urlopen(req, timeout=90) as r: return json.load(r)
    except urllib.error.HTTPError as x:
        try: detail = json.load(x).get("detail", "erreur")
        except Exception: detail = "erreur"
        raise HTTPException(x.code, detail)
    except Exception:
        return None

@app.get("/api/parent/maj")
def parent_maj(request: Request, forcer: bool = False):
    """Version installée, dernière version, nouveautés, mise à jour en cours et son journal (parents et Home Assistant)."""
    exiger_parent(request)
    r = _majeur("GET", "/etat" + ("?forcer=1" if forcer else ""))
    return {"disponible": False, "actuelle": VERSION} if r is None else {"disponible": True, **r}

@app.post("/api/parent/maj")
def parent_maj_lancer(request: Request):
    exiger_parent(request)
    r = _majeur("POST", "/lancer")
    if r is None: raise HTTPException(503, "le service de mise à jour ne répond pas (sur le serveur : docker compose up -d)")
    return r

@app.get("/api/parent/version")
def parent_version(request: Request):
    """version installée, et dernière version publiée sur le dépôt (vérifiée au plus toutes les 6 h)"""
    exiger_parent(request)
    res = {"actuelle": VERSION, "configure": bool(MAJ_DEPOT), "derniere": None, "maj": False, "nouveautes": [], "erreur": None}
    if not MAJ_DEPOT: return res
    if _maj["res"] and time.time() - _maj["t"] < 6 * 3600: return {**_maj["res"], "actuelle": VERSION}
    try:
        derniere = _github("VERSION").strip()
        res.update(derniere=derniere, maj=_num(derniere) > _num(VERSION))
        if res["maj"]:   # sections de NOUVEAUTES.md plus récentes que la version installée
            import re
            for titre, corps in re.findall(r"^## (\S+)[^\n]*\n(.*?)(?=^## |^# |\Z)", _github("NOUVEAUTES.md"), re.M | re.S):
                if _num(titre) > _num(VERSION): res["nouveautes"].append({"version": titre, "texte": corps.strip()})
    except Exception as x:
        res["erreur"] = "dépôt injoignable" if "404" not in str(x) else "dépôt ou fichier introuvable (MAJ_DEPOT, MAJ_JETON ?)"
    _maj.update(t=time.time(), res=res); return res

@app.post("/api/parent/reglages")
def parent_reglages(val: dict, request: Request):
    exiger_parent(request); return _reglages(val)

def _reglages(val: dict):
    r = R()
    for k, v in val.items():
        if k not in REGLAGES_DEFAUT: continue
        if k == "comportements":
            ok = []
            for x in v:
                nom = str(x.get("nom", "")).strip()[:40]
                if not nom: continue
                code = x.get("code") or "c_" + secrets.token_hex(3)
                ok.append({"code": code, "nom": nom, "xp": max(-100, min(100, int(x.get("xp", 0))))})
            r[k] = ok
        elif k == "voix_serveur":
            from app import voix as VOIX
            if v not in VOIX.VOIX_FR: raise HTTPException(400, "voix inconnue")
            r[k] = v
        elif k in ("plage_debut", "plage_fin"):
            v = str(v or "").strip()
            if v and not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", v): raise HTTPException(400, "heure invalide (HH:MM)")
            r[k] = v
        else:
            r[k] = max(0, float(v)) if k in ("ratio_comportement", "bonus_a_revoir") else max(0, int(v))
    _ecrire("reglages.json", r); return r

@app.post("/api/parent/catalogue")
def parent_catalogue(lots: list[dict], request: Request):
    exiger_parent(request)
    ok = []
    for x in lots:
        nom = str(x.get("nom", "")).strip()[:50]
        if not nom: continue
        ok.append({"id": x.get("id") or "lot_" + secrets.token_hex(3), "nom": nom, "ico": str(x.get("ico") or "🎁")[:4],
                   "prix": max(1, int(x.get("prix", 10))), "grammes": max(0, int(x.get("grammes", 0) or 0)),
                   "actif": bool(x.get("actif", True)), "vedette": bool(x.get("vedette", False)),
                   "delai_jours": max(0, min(3650, int(x.get("delai_jours", 0) or 0))),
                   "fichier": str(x.get("fichier", "") or "")[:200],
                   "photo": p if (p := str(x.get("photo", "") or "")).startswith("/photos/") and len(p) < 80 else ""})
    _ecrire("catalogue.json", ok); return ok

class Ajuste(BaseModel):
    enfant: str; pieces: int = 0; xp: int = 0; raison: str = "Ajustement parent"

@app.post("/api/parent/ajuster")
def parent_ajuster(a: Ajuste, request: Request):
    exiger_parent(request)
    e = get_enfant(a.enfant)
    with db() as c:
        p = mouvement(c, e, a.xp, a.pieces, "parent", a.raison[:60] or "Ajustement parent", plafonner=False)
        return {"pieces": p, "enfant": resume(c, e)}

class Photo(BaseModel):
    data: str

@app.post("/api/parent/photo")
def parent_photo(ph: Photo, request: Request):
    import base64
    exiger_parent(request)
    try: brut = base64.b64decode(ph.data.split(",", 1)[-1], validate=True)
    except Exception: raise HTTPException(400, "photo illisible")
    ext = ".jpg" if brut[:3] == b"\xff\xd8\xff" else ".png" if brut[:8] == b"\x89PNG\r\n\x1a\n" else ".webp" if brut[8:12] == b"WEBP" \
        else ".gif" if brut[:4] == b"GIF8" else ".mp4" if brut[4:8] == b"ftyp" else ".webm" if brut[:4] == b"\x1a\x45\xdf\xa3" else None
    if len(brut) > (12_000_000 if ext in (".gif", ".mp4", ".webm") else 3_000_000): raise HTTPException(400, "fichier trop lourd (12 Mo max pour une animation)")
    if not ext: raise HTTPException(400, "format non reconnu (jpg, png ou webp)")
    os.makedirs(os.path.join(DATA, "photos"), exist_ok=True)
    nom = secrets.token_hex(8) + ext
    with open(os.path.join(DATA, "photos", nom), "wb") as f: f.write(brut)
    return {"url": "/photos/" + nom}

@app.get("/photos/{nom}")
def photo(nom: str):
    import re
    if not re.fullmatch(r"[0-9a-f]{16}\.(jpg|png|webp|gif|mp4|webm)", nom): raise HTTPException(404)
    f = os.path.join(DATA, "photos", nom)
    if not os.path.isfile(f): raise HTTPException(404)
    return FileResponse(f, headers={"Cache-Control": "public, max-age=31536000, immutable"})

# ---------------- IA (0.12) : photo d'une leçon → quiz, avec le fournisseur choisi par la maison ----------------
from app import ia as IA
import threading as _th
_IA_TRAVAUX: dict = {}

def _ia_conf():
    c = _lire("ia.json", {"fournisseur": "aucune"})
    return c if isinstance(c, dict) else {"fournisseur": "aucune"}

def _ia_publique(c):
    """Ce que l'espace parents peut relire : jamais la clé, seulement s'il y en a une."""
    return {"fournisseur": c.get("fournisseur", "aucune"), "url": c.get("url", ""), "modele": c.get("modele", ""),
            "cle_definie": bool(c.get("cle")), "fournisseurs": {k: {"nom": v["nom"], "url": v["url"], "cle": v["cle"], "modele": v["modele"]} for k, v in IA.FOURNISSEURS.items()}}

@app.get("/api/parent/ia")
def parent_ia(request: Request):
    exiger_parent(request)
    return _ia_publique(_ia_conf())

class ConfIA(BaseModel):
    fournisseur: str
    url: str = ""
    modele: str = ""
    cle: str | None = None          # None = garder la clé déjà enregistrée ; "" = l'effacer

@app.put("/api/parent/ia")
def parent_ia_regler(c: ConfIA, request: Request):
    exiger_parent(request)
    if c.fournisseur not in IA.FOURNISSEURS: raise HTTPException(400, "fournisseur inconnu")
    if c.url and not re.match(r"^https?://[\w.\-:\[\]]+(/[\w.\-/]*)?$", c.url.strip()): raise HTTPException(400, "adresse invalide")
    hote = (urlsplit(c.url.strip()).hostname or "") if c.url else ""
    if hote in ("majeur", "revisions-majeur", "revisions") or hote.startswith("169.254.") or hote.startswith("fe80"):
        raise HTTPException(400, "adresse refusée (service interne de RéviXP ou adresse locale de lien)")
    avant = _ia_conf()
    neuf = {"fournisseur": c.fournisseur, "url": c.url.strip(), "modele": c.modele.strip()[:120],
            "cle": avant.get("cle", "") if c.cle is None else c.cle.strip()[:400]}
    url_avant = str(avant.get("url") or IA.FOURNISSEURS.get(avant.get("fournisseur"), {}).get("url") or "").rstrip("/")
    url_neuf = str(neuf["url"] or IA.FOURNISSEURS[c.fournisseur]["url"] or "").rstrip("/")
    if c.cle is None and (neuf["fournisseur"] != avant.get("fournisseur") or url_neuf != url_avant):
        neuf["cle"] = ""               # une clé ne suit ni vers un autre service ni vers une autre adresse : il faut la retaper
    _ecrire("ia.json", neuf)
    try: os.chmod(os.path.join(DATA, "ia.json"), 0o600)
    except OSError: pass
    return _ia_publique(neuf)

@app.post("/api/parent/ia/tester")
def parent_ia_tester(request: Request):
    exiger_parent(request)
    try: return IA.tester(_ia_conf())
    except IA.ErreurIA as e: return {"ok": False, "erreur": str(e)}

class PhotoLecon(BaseModel):
    image: str                       # data:image/jpeg;base64,…
    classe: str = ""
    matiere: str = ""
    n: int = 8
    enfant: str = ""                 # pour qui (vide = tout le monde)

@app.post("/api/parent/ia/quiz")
def parent_ia_quiz(p: PhotoLecon, request: Request):
    """Lance la lecture d'une leçon en tâche de fond (un modèle local peut prendre quelques minutes) ; suivre avec GET …/quiz/{id}."""
    exiger_parent(request)
    if len(p.image) > 12_000_000: raise HTTPException(413, "photo trop lourde (12 Mo max)")
    conf = _ia_conf()
    if conf.get("fournisseur", "aucune") == "aucune": raise HTTPException(400, "aucune IA configurée (Réglages → IA)")
    tid = secrets.token_hex(6)
    _IA_TRAVAUX[tid] = {"etat": "en cours", "debut": time.time()}
    for k in [k for k, v in _IA_TRAVAUX.items() if time.time() - v["debut"] > 3600]: _IA_TRAVAUX.pop(k, None)
    def travail():
        try:
            q = IA.quiz_depuis_photo(conf, p.image, p.classe, p.n, p.matiere)
            lecon = {"id": tid, "titre": q["titre"], "matiere": q["matiere"], "classe": p.classe, "enfant": p.enfant,
                     "questions": q["questions"], "cree": dt.datetime.now().isoformat(timespec="minutes"), "fournisseur": conf.get("fournisseur"), "actif": False}
            liste = _lire("lecons.json", [])
            liste.insert(0, lecon); _ecrire("lecons.json", liste[:200])
            _IA_TRAVAUX[tid] = {"etat": "fini", "debut": _IA_TRAVAUX[tid]["debut"], "lecon": lecon, "secondes": round(time.time() - _IA_TRAVAUX[tid]["debut"])}
        except Exception as e:  # noqa: BLE001
            _IA_TRAVAUX[tid] = {"etat": "erreur", "debut": _IA_TRAVAUX[tid]["debut"], "erreur": str(e)[:400]}
    _th.Thread(target=travail, daemon=True).start()
    return {"id": tid}

@app.get("/api/parent/ia/quiz/{tid}")
def parent_ia_quiz_etat(tid: str, request: Request):
    exiger_parent(request)
    t = _IA_TRAVAUX.get(tid)
    if not t: raise HTTPException(404, "travail inconnu")
    return {k: v for k, v in t.items() if k != "debut"} | {"secondes": t.get("secondes", round(time.time() - t["debut"]))}

@app.get("/api/parent/lecons")
def parent_lecons(request: Request):
    exiger_parent(request)
    return _lire("lecons.json", [])

class LeconMaj(BaseModel):
    titre: str | None = None
    actif: bool | None = None
    enfant: str | None = None
    questions: list[dict] | None = None

@app.post("/api/parent/lecons/{lid}")
def parent_lecon_maj(lid: str, m: LeconMaj, request: Request):
    exiger_parent(request)
    liste = _lire("lecons.json", [])
    for l in liste:
        if l.get("id") == lid:
            if m.titre is not None: l["titre"] = m.titre.strip()[:80] or l["titre"]
            if m.actif is not None: l["actif"] = m.actif
            if m.enfant is not None: l["enfant"] = m.enfant
            if m.questions is not None:
                l["questions"] = [{"q": str(q.get("q", ""))[:300], "r": str(q.get("r", ""))[:150], "a": [str(a)[:150] for a in q.get("a", [])][:3], "x": str(q.get("x", ""))[:400]}
                                  for q in m.questions if q.get("q") and q.get("r") and len(q.get("a", [])) >= 2]
            _ecrire("lecons.json", liste)
            return l
    raise HTTPException(404, "leçon inconnue")

@app.delete("/api/parent/lecons/{lid}")
def parent_lecon_suppr(lid: str, request: Request):
    exiger_parent(request)
    liste = _lire("lecons.json", [])
    _ecrire("lecons.json", [l for l in liste if l.get("id") != lid])
    return {"ok": True}

# ---------------- HTTPS maison (0.8) : autorité limitée aux adresses choisies, page d'installation ----------------
from app import https as HTTPS
import threading

@app.get("/api/https")
def https_etat():
    return HTTPS.infos()

class ReglageHttps(BaseModel):
    adresses: list[str] | str; port: int = 8443

@app.post("/api/parent/https")
def https_regler(r: ReglageHttps, request: Request):
    exiger_parent(request)
    maison = R().get("nom_maison") or "la maison"
    try:
        res = HTTPS.configurer(r.adresses, r.port, maison)
    except ValueError as x:
        raise HTTPException(400, str(x))
    # le serveur HTTPS ne relit pas son certificat à chaud : on redémarre (Docker relance le conteneur)
    threading.Timer(2.0, lambda: os._exit(0)).start()
    return {**res, "redemarrage": True}

@app.post("/api/parent/https/moderniser")
def https_moderniser(request: Request):
    """Nouvelle autorité P-384 pour les mêmes adresses (l'ancienne P-256 reste à désinstaller des appareils)."""
    exiger_parent(request)
    try:
        res = HTTPS.moderniser()
    except ValueError as x:
        raise HTTPException(400, str(x))
    threading.Timer(2.0, lambda: os._exit(0)).start()
    return {**res, "redemarrage": True}

@app.get("/api/parent/https/verifier")
def https_verifier(request: Request):
    exiger_parent(request)
    return {"resultats": HTTPS.verifier()}

@app.get("/autorite.crt")
def autorite_crt():
    if not HTTPS.actif(): raise HTTPException(404, "HTTPS pas encore réglé")
    return Response(HTTPS.autorite_der(), media_type="application/x-x509-ca-cert",
                    headers={"Content-Disposition": 'attachment; filename="revisions-autorite.crt"'})

@app.get("/autorite.mobileconfig")
def autorite_ios():
    if not HTTPS.actif(): raise HTTPException(404, "HTTPS pas encore réglé")
    return Response(HTTPS.mobileconfig(), media_type="application/x-apple-aspen-config",
                    headers={"Content-Disposition": 'attachment; filename="revisions.mobileconfig"'})

@app.get("/qr.svg")
def qr_svg(texte: str):
    import segno, io
    if len(texte) > 300: raise HTTPException(400, "trop long")
    buf = io.BytesIO(); segno.make(texte, error="m").save(buf, kind="svg", scale=6, border=2, dark="#000", light="#fff")
    return Response(buf.getvalue(), media_type="image/svg+xml", headers={"Cache-Control": "max-age=3600"})

@app.get("/installer")
def page_installer():
    return FileResponse(os.path.join(os.path.dirname(__file__), "static", "installer.html"))

@app.get("/parents")
def page_parents():
    return FileResponse(os.path.join(os.path.dirname(__file__), "static", "parents.html"))

# ---------------- hors ligne sur téléphone (0.8) : appareils inscrits, état à emporter, journal rejoué au retour ----------------
def _appareils(): return _lire("appareils.json", [])

class NouvelAppareil(BaseModel):
    nom: str = ""

@app.post("/api/parent/appareil")
def appareil_ajouter(a: NouvelAppareil, request: Request):
    exiger_parent(request)
    jeton, ident = secrets.token_urlsafe(32), secrets.token_hex(4)
    _ecrire("appareils.json", _appareils() + [{"id": ident, "nom": (a.nom.strip() or "Téléphone")[:40], "h": hashlib.sha256(jeton.encode()).hexdigest(),
                                               "cree": dt.datetime.now().isoformat(timespec="seconds"), "synchro": None}])
    return {"id": ident, "jeton": jeton}

@app.get("/api/parent/appareils")
def appareils_liste(request: Request):
    exiger_parent(request); return [{k: v for k, v in x.items() if k != "h"} for x in _appareils()]

@app.post("/api/parent/appareil/{ident}/retirer")
def appareil_retirer(ident: str, request: Request):
    exiger_parent(request); _ecrire("appareils.json", [x for x in _appareils() if x["id"] != ident]); return {"ok": True}

def _appareil(request: Request):
    tok = request.headers.get("x-appareil", "")
    h = hashlib.sha256(tok.encode()).hexdigest()
    for x in _appareils():
        if tok and hmac.compare_digest(x["h"], h): return x
    raise HTTPException(401, "appareil inconnu ou retiré")

def _vu_synchro(ident):
    l = _appareils()
    for x in l:
        if x["id"] == ident: x["synchro"] = dt.datetime.now().isoformat(timespec="seconds")
    _ecrire("appareils.json", l)

@app.get("/api/sync/etat")
def sync_etat(request: Request):
    """Ce que l'appareil emporte : réglages, joueurs, les 8 derniers jours de points (le reste résumé en une ligne par enfant), compteurs du jour."""
    ap = _appareil(request)
    lim = "date('now','localtime','-8 day')"
    with db() as c:
        for e in joueurs(): _recre(c, e)   # crée les tables au besoin
        xp = [dict(r) for r in c.execute(f"SELECT id, enfant, delta, cents, type, raison, detail, ts FROM xp WHERE date(ts) >= {lim} ORDER BY id")]
        for r in c.execute(f"""SELECT enfant, SUM(CASE WHEN delta > 0 THEN delta ELSE 0 END) p, SUM(CASE WHEN delta < 0 THEN delta ELSE 0 END) n,
                               SUM(cents) ct FROM xp WHERE date(ts) < {lim} GROUP BY enfant"""):
            for delta, cents in ((r["p"] or 0, r["ct"] or 0), (r["n"] or 0, 0)):
                xp.insert(0, {"id": 0, "enfant": r["enfant"], "delta": delta, "cents": cents, "type": "report", "raison": "report", "detail": None, "ts": "2000-01-01 00:00:00"})
        achats = [dict(r) for r in c.execute("SELECT id, enfant, article, nom, ico, prix, type, statut, ts FROM achat ORDER BY id DESC LIMIT 60")][::-1]
        premier = min([a["id"] for a in achats] or [0])
        for r in c.execute("SELECT enfant, SUM(prix) p FROM achat WHERE id < ? GROUP BY enfant", (premier,)):
            achats.insert(0, {"id": 0, "enfant": r["enfant"], "article": "", "nom": "report", "ico": "", "prix": r["p"] or 0, "type": "report", "statut": "fait", "ts": "2000-01-01 00:00:00"})
        profil = {r[0]: r[1] for r in c.execute("SELECT enfant, avatar FROM profil")}
        fond = {r[0]: r[1] for r in c.execute("SELECT enfant, fond FROM fond")}
        recre = {f"{r[0]}|{r[1]}": r[2] or 0 for r in c.execute("SELECT enfant, jour, secondes FROM recre WHERE jour = date('now','localtime')")}
        temps = {f"{r[0]}|{r[1]}": {"s": r[2] or 0, "bonus": r[3] or 0} for r in c.execute("SELECT enfant, jour, secondes, bonus FROM temps WHERE jour = date('now','localtime')")}
        _mini_table(c)
        mini = [dict(r) for r in c.execute("SELECT enfant, jeu, variante, etoiles, valeur, ts FROM mini WHERE date(ts) >= date('now','localtime','-15 day') ORDER BY id")]
        for r in c.execute("SELECT enfant, jeu, variante, MIN(valeur) mn, MAX(valeur) mx FROM mini GROUP BY enfant, jeu, variante"):
            if r["jeu"] in MINI_SENS:
                mini.insert(0, {"enfant": r["enfant"], "jeu": r["jeu"], "variante": r["variante"], "etoiles": 0, "valeur": r["mn"] if MINI_SENS[r["jeu"]] == "petit" else r["mx"], "ts": "2000-01-01 00:00:00"})
        seq = max([0] + [r[0] or 0 for r in c.execute("SELECT MAX(id) FROM xp UNION ALL SELECT MAX(id) FROM achat")])
    p, rt = _parent(), _rentree()
    _vu_synchro(ap["id"])
    return {"version": VERSION, "etat": {"format": 1, "joueurs": joueurs(True), "catalogue": catalogue(True), "reglages": R(), "fonds_perso": fonds_perso(),
            "parent": {"sel": p["sel"], "hash": p["hash"]} if p.get("hash") else {}, "xp": xp, "achat": achats, "profil": profil, "fond": fond,
            "recre": recre, "temps": temps, "mini": mini, "seq": seq, "rentree": rt["annee"] if not rt["passages"] else None}}

class Journal(BaseModel):
    evenements: list[dict]

_TS, _JOUR = re.compile(r"\d{4}-\d\d-\d\d \d\d:\d\d:\d\d"), re.compile(r"\d{4}-\d\d-\d\d")
def _appliquer(c, ev, maintenant):
    """Un événement noté hors ligne, revérifié ici (plafonds du jour où il a eu lieu, fonds et avatars débloqués)."""
    t, g = ev.get("t"), R()
    if t == "reglages":
        if isinstance(ev.get("val"), dict): _reglages(ev["val"])
        return
    e = get_enfant(str(ev.get("enfant", "")))
    if t == "quiz":
        ts = str(ev.get("ts", ""))
        if not _TS.fullmatch(ts) or ts > (maintenant + dt.timedelta(minutes=10)).strftime("%Y-%m-%d %H:%M:%S"): ts = maintenant.strftime("%Y-%m-%d %H:%M:%S")
        jour = ts[:10]
        deja = c.execute("SELECT COALESCE(SUM(delta), 0) FROM xp WHERE enfant=? AND type='quiz' AND date(ts)=?", (e["id"], jour)).fetchone()[0]
        cts_jour = c.execute("SELECT COALESCE(SUM(cents), 0) FROM xp WHERE enfant=? AND cents>0 AND date(ts)=?", (e["id"], jour)).fetchone()[0]
        xp = max(0, min(int(ev.get("xp", 0)), min(XP_QUIZ_MAX_JOUR, g["xp_max_jour"]) - deja))
        cts = max(0, min(int(ev.get("cents", 0)), g["pieces_max_jour"] - cts_jour))
        if xp or cts:
            c.execute("INSERT INTO xp(enfant,delta,cents,type,raison,detail,ts) VALUES(?,?,?,?,?,?,?)",
                      (e["id"], xp, cts, "quiz", str(ev.get("raison", ""))[:60], str(ev.get("detail") or "")[:20], ts))
    elif t == "partie":   # statistiques notées hors ligne (version tablette 0.10+)
        ts = str(ev.get("ts", ""))
        if not _TS.fullmatch(ts) or ts > (maintenant + dt.timedelta(minutes=10)).strftime("%Y-%m-%d %H:%M:%S"): ts = maintenant.strftime("%Y-%m-%d %H:%M:%S")
        tot = max(0, min(int(ev.get("total", 0)), 30)); bon = max(0, min(int(ev.get("bonnes", 0)), tot))
        mode = ev.get("mode") if ev.get("mode") in ("normal", "entrainement", "repetition") else "normal"
        _noter_partie(c, e["id"], ev.get("jeu", ""), bon, tot, ev.get("defis", 0), ev.get("defis_rates", 0), None,
                      max(0, int(ev.get("xp", 0))), max(0, int(ev.get("cents", 0))), mode, ts)
    elif t in ("temps", "recre", "bonus_temps"):
        jour, s = str(ev.get("jour", "")), int(ev.get("s", 0))
        if not _JOUR.fullmatch(jour) or jour > maintenant.date().isoformat(): return
        if t == "temps":
            c.execute("""INSERT INTO temps(enfant, jour, secondes) VALUES(?, ?, ?)
                         ON CONFLICT(enfant, jour) DO UPDATE SET secondes = secondes + excluded.secondes""", (e["id"], jour, max(0, min(s, 86400))))
        elif t == "recre":
            c.execute("""INSERT INTO recre(enfant, jour, secondes) VALUES(?, ?, ?)
                         ON CONFLICT(enfant, jour) DO UPDATE SET secondes = secondes + excluded.secondes""", (e["id"], jour, max(0, min(s, 86400))))
        else:
            s = max(-36000, min(s, 36000))
            c.execute("""INSERT INTO temps(enfant, jour, bonus) VALUES(?, ?, MAX(0, ?))
                         ON CONFLICT(enfant, jour) DO UPDATE SET bonus = MAX(0, bonus + ?)""", (e["id"], jour, s, s))
    elif t == "mini":
        ts = str(ev.get("ts", ""))
        if not _TS.fullmatch(ts) or ts > (maintenant + dt.timedelta(minutes=10)).strftime("%Y-%m-%d %H:%M:%S"): ts = maintenant.strftime("%Y-%m-%d %H:%M:%S")
        if ev.get("jeu") in MINI_SENS:
            _mini_table(c)
            c.execute("INSERT INTO mini(enfant, jeu, variante, etoiles, valeur, ts) VALUES(?,?,?,?,?,?)",
                      (e["id"], ev["jeu"], str(ev.get("variante", ""))[:10], max(0, min(int(ev.get("etoiles", 0)), 3)), float(ev.get("valeur", 0)), ts))
    elif t == "fond":
        f = str(ev.get("fond", ""))
        if f in resume(c, e)["fonds_debloques"]:
            c.execute("INSERT INTO fond(enfant,fond) VALUES(?,?) ON CONFLICT(enfant) DO UPDATE SET fond=excluded.fond", (e["id"], f))
    elif t == "avatar":
        a = str(ev.get("avatar", ""))
        if a in resume(c, e)["avatars_debloques"]:
            c.execute("INSERT INTO profil(enfant,avatar) VALUES(?,?) ON CONFLICT(enfant) DO UPDATE SET avatar=excluded.avatar", (e["id"], a))

@app.post("/api/sync/envoyer")
def sync_envoyer(j: Journal, request: Request):
    """Le journal de l'appareil : chaque événement n'est appliqué qu'une fois (identifiant gardé), même si l'envoi est refait."""
    ap = _appareil(request); recus = []; maintenant = dt.datetime.now()
    with db() as c:
        c.execute("CREATE TABLE IF NOT EXISTS sync_vu (id TEXT PRIMARY KEY, appareil TEXT, ts TEXT DEFAULT (datetime('now','localtime')))")
        for e in joueurs(): _recre(c, e)   # crée les tables au besoin
        for ev in j.evenements[:500]:
            ident = str(ev.get("id", ""))[:40]
            if not ident: continue
            if not c.execute("SELECT 1 FROM sync_vu WHERE id=?", (ident,)).fetchone():
                try: _appliquer(c, ev, maintenant)
                except (HTTPException, ValueError, TypeError, KeyError): pass   # enfant retiré entre-temps, valeur abîmée : ignoré
                c.execute("INSERT INTO sync_vu(id, appareil) VALUES(?, ?)", (ident, ap["id"]))
            recus.append(ident)
    _vu_synchro(ap["id"]); return {"recus": recus}

# ---------------- sauvegarde de la version tablette → serveur : fusion enfant par enfant ----------------
_TS = re.compile(r"^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$")
def _ent(v, mini=-100000, maxi=100000):
    try: return max(mini, min(maxi, int(v)))
    except (TypeError, ValueError): return 0

@app.post("/api/parent/import")
def parent_import(s: dict, request: Request):
    """Fusionne une sauvegarde de la version tablette. choix = [{source, cible}] : cible = id d'un joueur d'ici, ou vide pour le créer.
    Rien n'est remplacé : points, pièces, achats, records et temps s'ajoutent à ce qu'il y a déjà. La boutique, les réglages et le
    code parent du serveur ne bougent pas. Réimporter une sauvegarde plus récente n'ajoute que le nouveau (table import_vu)."""
    import unicodedata
    exiger_parent(request)
    etat = s.get("etat")
    if s.get("format") != "revisions-sauvegarde" or not isinstance(etat, dict) or not isinstance(etat.get("joueurs"), list):
        raise HTTPException(400, "ce fichier n'est pas une sauvegarde de Révisions")
    src = {str(j["id"]): j for j in etat["joueurs"] if isinstance(j, dict) and j.get("id")}
    choix = [(str(x.get("source")), str(x.get("cible") or "")) for x in (s.get("choix") or []) if isinstance(x, dict) and str(x.get("source")) in src]
    if not choix: raise HTTPException(400, "aucun enfant choisi")
    if len({a for a, _ in choix}) != len(choix): raise HTTPException(400, "un enfant de la sauvegarde est choisi deux fois")
    tous = joueurs(tous=True); connus = {j["id"] for j in tous}; cibles = [b for _, b in choix if b]
    if len(set(cibles)) != len(cibles): raise HTTPException(400, "deux enfants de la sauvegarde vont vers le même joueur")
    if any(b not in connus for b in cibles): raise HTTPException(404, "joueur inconnu sur ce serveur")
    # copie de sécurité avant de toucher à quoi que ce soit (data/archives)
    horo = f"{dt.datetime.now():%Y%m%d-%H%M%S}-{secrets.token_hex(2)}"; dossier = os.path.join(DATA, "archives"); os.makedirs(dossier, exist_ok=True)
    a = sqlite3.connect(DB); b = sqlite3.connect(os.path.join(dossier, f"avant-import-{horo}.db"))
    try: a.backup(b)
    finally: a.close(); b.close()
    with open(os.path.join(dossier, f"avant-import-{horo}-joueurs.json"), "w", encoding="utf-8") as f: json.dump(tous, f, ensure_ascii=False, indent=1)
    auj = dt.date.today().isoformat(); bilan = []; crees = []
    g = R(); plafond_xp = min(XP_QUIZ_MAX_JOUR, _ent(g["xp_max_jour"], 0)); plafond_pieces = _ent(g["pieces_max_jour"], 0)
    liste = lambda cle: [x for x in (etat.get(cle) or []) if isinstance(x, dict)]
    with db() as c:
        c.execute("CREATE TABLE IF NOT EXISTS import_vu (cle TEXT PRIMARY KEY, val INTEGER DEFAULT 0)")
        c.execute("CREATE TABLE IF NOT EXISTS fond (enfant TEXT PRIMARY KEY, fond TEXT)")
        c.execute("CREATE TABLE IF NOT EXISTS recre (enfant TEXT, jour TEXT, secondes INTEGER, PRIMARY KEY(enfant, jour))")
        c.execute("CREATE TABLE IF NOT EXISTS temps (enfant TEXT, jour TEXT, secondes INTEGER DEFAULT 0, bonus INTEGER DEFAULT 0, PRIMARY KEY(enfant, jour))")
        _mini_table(c)
        nouveau = lambda cle: c.execute("INSERT OR IGNORE INTO import_vu(cle) VALUES(?)", (cle,)).rowcount > 0
        for sid, cid in choix:
            j = src[sid]; cree = not cid
            if cree:
                nom = str(j.get("nom") or "").strip()[:20] or "Joueur"
                base = re.sub(r"[^a-z0-9]+", "", unicodedata.normalize("NFKD", nom).encode("ascii", "ignore").decode().lower()) or "joueur"
                cid, k = base, 2
                while cid in connus: cid = f"{base}{k}"; k += 1
                connus.add(cid)
                code = [str(v) for v in j["code"]] if isinstance(j.get("code"), list) else None
                if not code or len(code) != 2 or any(v not in CODES_OK for v in code): code = None
                tmax = j.get("temps_max_minutes"); tmax = None if tmax in (None, "") else _ent(tmax, 0, 600)
                crees.append({"id": cid, "nom": nom, "niveau_scolaire": j.get("niveau_scolaire") if j.get("niveau_scolaire") in NIVEAUX else "GS",
                              "switch": bool(j.get("switch")), "actif": j.get("actif") is not False, "test": bool(j.get("test")), "code": code,
                              "temps_max_minutes": tmax, "classe_depuis": str(j.get("classe_depuis") or auj)[:10]})
            n = {"lignes": 0, "xp": 0, "pieces": 0, "achats": 0, "depense": 0, "records": 0, "xp_tronques": 0, "pieces_tronquees": 0}
            # plafonds du jour (réglages de CE serveur) : ce qui a été gagné ici ce jour-là compte, le surplus de la tablette est tronqué
            deja_xp, deja_pieces = {}, {}
            for x in sorted(liste("xp"), key=lambda v: str(v.get("ts") or "")):
                ts = str(x.get("ts") or "")
                if str(x.get("enfant")) != sid or not _TS.match(ts): continue
                delta, cents = _ent(x.get("delta")), _ent(x.get("cents"))
                if not nouveau(f"xp|{cid}|{x.get('id')}|{ts}|{delta}|{cents}"): continue
                jour = ts[:10]
                if jour not in deja_xp:
                    deja_xp[jour] = c.execute("SELECT COALESCE(SUM(delta),0) FROM xp WHERE enfant=? AND type='quiz' AND substr(ts,1,10)=?", (cid, jour)).fetchone()[0]
                    deja_pieces[jour] = c.execute("SELECT COALESCE(SUM(cents),0) FROM xp WHERE enfant=? AND cents>0 AND substr(ts,1,10)=?", (cid, jour)).fetchone()[0]
                if x.get("type") == "quiz" and delta > 0:
                    ok = max(0, min(delta, plafond_xp - deja_xp[jour])); n["xp_tronques"] += delta - ok; delta = ok
                if cents > 0:
                    ok = max(0, min(cents, plafond_pieces - deja_pieces[jour])); n["pieces_tronquees"] += cents - ok; cents = ok
                if x.get("type") == "quiz":
                    deja_xp[jour] += delta
                    if not delta and not cents: continue   # tout était au-dessus du plafond : rien à noter
                if cents > 0: deja_pieces[jour] += cents
                detail = x.get("detail")
                if detail is not None and not isinstance(detail, str): detail = json.dumps(detail, ensure_ascii=False)
                c.execute("INSERT INTO xp(enfant,delta,type,raison,detail,ts,cents) VALUES(?,?,?,?,?,?,?)",
                          (cid, delta, str(x.get("type") or "")[:30], str(x.get("raison") or "")[:80], detail, ts, cents))
                n["lignes"] += 1; n["xp"] += delta; n["pieces"] += cents
            for x in liste("achat"):
                ts = str(x.get("ts") or "")
                if str(x.get("enfant")) != sid or not _TS.match(ts): continue
                prix = _ent(x.get("prix"), 0)
                if not nouveau(f"achat|{cid}|{x.get('id')}|{ts}|{prix}"): continue
                c.execute("INSERT INTO achat(enfant,article,nom,ico,prix,type,statut,ts) VALUES(?,?,?,?,?,?,?,?)",
                          (cid, str(x.get("article") or "")[:40], str(x.get("nom") or "")[:60], str(x.get("ico") or "")[:300], prix,
                           str(x.get("type") or "")[:20], "fait" if x.get("statut") == "fait" else "en_attente", ts))
                n["achats"] += 1; n["depense"] += prix
            for x in liste("mini"):
                ts = str(x.get("ts") or ""); jeu = str(x.get("jeu") or "")
                if str(x.get("enfant")) != sid or not _TS.match(ts) or jeu not in MINI_SENS: continue
                var = str(x.get("variante") or "")[:10]
                try: val = float(x.get("valeur") or 0)
                except (TypeError, ValueError): continue
                if not nouveau(f"mini|{cid}|{jeu}|{var}|{ts}|{val}"): continue
                c.execute("INSERT INTO mini(enfant,jeu,variante,etoiles,valeur,ts) VALUES(?,?,?,?,?,?)", (cid, jeu, var, _ent(x.get("etoiles"), 0, 3), val, ts))
                n["records"] += 1
            # temps d'écran et récré : compteurs par jour, on n'ajoute que ce qui n'a pas déjà été importé
            for table, source, lire in (("temps", etat.get("temps"), lambda v: v.get("s") if isinstance(v, dict) else 0), ("recre", etat.get("recre"), lambda v: v)):
                for k, v in (source.items() if isinstance(source, dict) else []):
                    e, _, jour = str(k).partition("|")
                    if e != sid or not re.match(r"^\d{4}-\d{2}-\d{2}$", jour): continue
                    sec = _ent(lire(v), 0, 86400); cle = f"{table}|{cid}|{sid}|{jour}"
                    deja = c.execute("SELECT val FROM import_vu WHERE cle=?", (cle,)).fetchone()
                    plus = sec - (deja["val"] if deja else 0)
                    if plus <= 0: continue
                    c.execute(f"INSERT INTO {table}(enfant,jour,secondes) VALUES(?,?,?) ON CONFLICT(enfant,jour) DO UPDATE SET secondes=secondes+excluded.secondes", (cid, jour, plus))
                    c.execute("INSERT INTO import_vu(cle,val) VALUES(?,?) ON CONFLICT(cle) DO UPDATE SET val=excluded.val", (cle, sec))
            # avatar et fond d'écran : seulement si le joueur d'ici n'en a pas encore choisi
            av = (etat.get("profil") or {}).get(sid) if isinstance(etat.get("profil"), dict) else None
            if av in AVATARS: c.execute("INSERT OR IGNORE INTO profil(enfant,avatar) VALUES(?,?)", (cid, av))
            fd = (etat.get("fond") or {}).get(sid) if isinstance(etat.get("fond"), dict) else None
            if isinstance(fd, str) and fd in dict(FONDS): c.execute("INSERT OR IGNORE INTO fond(enfant,fond) VALUES(?,?)", (cid, fd))
            bilan.append({"source": str(j.get("nom") or sid), "cible": cid, "cree": cree, **n})
        if crees: _ecrire("joueurs.json", tous + crees)   # dans la même transaction : si l'écriture échoue, rien n'est importé
    noms = {x["id"]: x["nom"] for x in tous + crees}
    return {"ok": True, "copie": f"archives/avant-import-{horo}.db", "bilan": [{**x, "cible_nom": noms.get(x["cible"], x["cible"])} for x in bilan]}

@app.get("/sw.js")
def service_worker():
    """Appareils hors ligne : l'appli est gardée sur l'appareil. Réseau d'abord (le serveur reste la référence), copie gardée sinon."""
    ici = os.path.dirname(__file__)
    urls = ["/", "/parents", "/installer", "/manifest.webmanifest"]
    for nom in ("index.html", "parents.html"):
        urls += [u for u in re.findall(r'(?:src|href)="(/[^"]+)"', open(os.path.join(ici, "static", nom), encoding="utf-8").read())
                 if not u.startswith(("/api/", "/parents", "/installer"))]
    urls += ["/static/" + f for f in sorted(os.listdir(os.path.join(ici, "static")))
             if not re.search(r"\.(bak|avant)|\.html$", f) and os.path.isfile(os.path.join(ici, "static", f))]
    pol = os.path.join(ici, "static", "polices")
    if os.path.isdir(pol):
        urls += ["/static/polices/" + f for f in sorted(os.listdir(pol)) if f.endswith(".woff2")]
    for sous in ("recre", "avatars", "fonds"):   # 0.10.15 : images des mini-jeux ; 0.10.23 : avatars illustrés
        img = os.path.join(ici, "static", "img", sous)
        if os.path.isdir(img):
            urls += [f"/static/img/{sous}/" + f for f in sorted(os.listdir(img)) if f.endswith((".webp", ".mp4"))]
    urls = list(dict.fromkeys(urls))
    js = f"""// Révisions {VERSION} : appli gardée sur l'appareil (mode hors ligne)
const C = "revisions-serveur-{VERSION}", F = {json.dumps(urls)};
self.addEventListener("install", e => {{ e.waitUntil(caches.open(C).then(c => Promise.all(F.map(u => c.add(new Request(u, {{ cache: "reload" }})).catch(() => {{}}))))); self.skipWaiting(); }});
self.addEventListener("activate", e => {{ e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("revisions-serveur-") && k !== C).map(k => caches.delete(k))))); self.clients.claim(); }});
self.addEventListener("fetch", e => {{
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || u.pathname === "/sw.js") return;
  if (u.pathname.startsWith("/photos/")) {{
    e.respondWith(caches.open(C).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => {{ if (n.ok) c.put(e.request, n.clone()); return n; }}))));
    return;
  }}
  e.respondWith((async () => {{
    const c = await caches.open(C);
    try {{
      const n = await Promise.race([fetch(e.request), new Promise((_, ko) => setTimeout(() => ko(new Error("délai")), 6000))]);
      if (n.ok) c.put(e.request, n.clone());
      return n;
    }} catch (x) {{
      return (await c.match(e.request, {{ ignoreSearch: true }})) || (e.request.mode === "navigate" ? await c.match("/") : Response.error());
    }}
  }})());
}});
"""
    return Response(js, media_type="application/javascript", headers={"Cache-Control": "no-cache"})

app.mount("/static", StaticFiles(directory=os.path.join(os.path.dirname(__file__), "static")), name="static")
# version tablette (autonome/), assemblée au build Docker : à essayer sur /tablette, ou à installer sur une tablette
TABLETTE = os.path.join(_RACINE, "tablette")
if os.path.isdir(TABLETTE): app.mount("/tablette", StaticFiles(directory=TABLETTE, html=True), name="tablette")

@app.get("/")
def index():
    return FileResponse(os.path.join(os.path.dirname(__file__), "static", "index.html"))

@app.get("/manifest.webmanifest")
def manifest():
    return FileResponse(os.path.join(os.path.dirname(__file__), "static", "manifest.webmanifest"), media_type="application/manifest+json")
