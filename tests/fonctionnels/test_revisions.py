"""Tests fonctionnels de Révisions : ce que ferait une famille, sur une installation neuve et jetable.
Lancés par tests/lancer.sh (jamais sur les vraies données). Les tests s'enchaînent dans l'ordre du fichier."""
import os

import httpx
import pytest

URL = os.environ.get("REVISIONS_URL", "http://127.0.0.1:8010")
DATA = os.environ.get("REVISIONS_DATA", "/data-test")
PIN = "4826"


@pytest.fixture(scope="module")
def web():
    with httpx.Client(base_url=URL, timeout=15) as c:
        yield c


@pytest.fixture(scope="module")
def parent():
    """Un navigateur de parent (cookies gardés d'un test à l'autre)."""
    with httpx.Client(base_url=URL, timeout=15) as c:
        yield c


def enfant(web, eid):
    return next(e for e in web.get("/api/enfants").json() if e["id"] == eid)


# ---------- pages ----------
@pytest.mark.parametrize("chemin", ["/", "/parents", "/installer", "/manifest.webmanifest", "/sw.js", "/api/config"])
def test_pages_repondent(web, chemin):
    r = web.get(chemin)
    assert r.status_code == 200, f"{chemin} → {r.status_code}"


def test_voix_du_serveur(web):
    """0.13.4 : navigateur sans voix (Echo Show) → le serveur lit la phrase (Piper, en français et en anglais)."""
    r = web.get("/api/voix", params={"t": "Combien font deux plus trois ?"}, timeout=60)
    assert r.status_code == 200 and r.headers["content-type"] == "audio/wav", r.text[:200]
    assert r.content[:4] == b"RIFF" and len(r.content) > 20_000          # au moins une seconde de voix
    en = web.get("/api/voix", params={"t": "the cat", "l": "en"}, timeout=60)
    assert en.status_code == 200 and en.content[:4] == b"RIFF"
    L = web.get("/api/voix/liste").json()                               # 0.13.5 : voix au choix
    assert L["disponible"] and L["choisie"] == "siwis"
    assert [v["id"] for v in L["voix"]] == ["siwis", "jessica", "tom", "pierre", "gilles"]
    assert next(v for v in L["voix"] if v["id"] == "siwis")["telechargee"]
    pierre = web.get("/api/voix", params={"t": "Bonjour", "v": "pierre"}, timeout=120)  # voix à deux locuteurs
    assert pierre.status_code == 200 and pierre.content[:4] == b"RIFF" and pierre.content != r.content
    # 0.13.6 (retour de Momo) : « eu » (lettre E) lu « u », « ème » (M) lu « yèm » → réécrits pour la voix du serveur
    lu = lambda x: web.get("/api/voix", params={"t": x}, timeout=60).content
    assert lu("Trouve la lettre : eu !") == lu("Trouve la lettre : euh !")
    assert lu("Trouve la lettre : ème !") == lu("Trouve la lettre : èm !")
    assert lu("Il a eu froid.") != lu("Il a euh froid.")                 # participe passé : inchangé
    assert web.get("/api/voix", params={"t": "a" * 401}).status_code == 413
    assert web.get("/api/voix", params={"t": "  "}).status_code == 400


def test_config(web):
    r = web.get("/api/config").json()
    assert r["chrono"] and r["images_code"]


# ---------- joueurs créés au premier lancement (JOUEURS=) ----------
def test_joueurs_de_depart(web):
    ids = {e["id"]: e for e in web.get("/api/enfants").json()}
    assert set(ids) == {"alice", "bob"}
    assert ids["alice"]["tirelire"] == 0


def test_enfant_inconnu(web):
    assert web.get("/api/recre/personne").status_code == 404


# ---------- un quiz ----------
def test_quiz_rapporte_xp_et_pieces(web):
    r = web.post("/api/resultat", json={"enfant": "alice", "jeu": "Additions", "bonnes": 8, "total": 10})
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["xp"] == 16 and d["cents"] == 8           # 2 XP et 1 pièce par bonne réponse (réglages par défaut)
    assert enfant(web, "alice")["tirelire"] == 8


def test_sans_faute_donne_le_bonus(web):
    d = web.post("/api/resultat", json={"enfant": "alice", "jeu": "Dictée", "bonnes": 10, "total": 10}).json()
    assert d["xp"] == 25 and d["cents"] == 12


def test_meme_jeu_deux_fois_de_suite_ne_rapporte_rien(web):
    d = web.post("/api/resultat", json={"enfant": "alice", "jeu": "Dictée", "bonnes": 10, "total": 10}).json()
    assert d["repetition"] == "meme" and d["xp"] == 0 and d["cents"] == 0


def test_jeu_chronometre(web):
    d = web.post("/api/resultat", json={"enfant": "bob", "jeu": "Tables", "bonnes": 3, "total": 5, "vitesses": [3, 2, 0]}).json()
    assert d["xp"] > 0


@pytest.mark.parametrize("corps", [
    {"enfant": "alice", "jeu": "X", "bonnes": 6, "total": 5},                       # plus de bonnes que de questions
    {"enfant": "alice", "jeu": "X", "bonnes": 31, "total": 31},                     # trop de questions
    {"enfant": "alice", "jeu": "X", "bonnes": 2, "total": 5, "vitesses": [1]},      # chrono incohérent
    {"enfant": "alice", "jeu": "X", "bonnes": 2, "total": 5, "vitesses": [1, 9]},   # vitesse inconnue
])
def test_triche_refusee(web, corps):
    assert web.post("/api/resultat", json=corps).status_code == 400


def test_recre_fermee_avant_l_objectif(web):
    r = web.get("/api/recre/bob").json()
    assert r["debloquee"] is False and r["objectif"] == 100


# ---------- boutique ----------
def test_boutique_selon_le_joueur(web):
    alice = {a["id"] for a in web.get("/api/boutique", params={"enfant": "alice"}).json()["articles"]}
    bob = {a["id"] for a in web.get("/api/boutique", params={"enfant": "bob"}).json()["articles"]}
    assert "switch30" in alice and "switch30" not in bob       # temps d'écran seulement pour qui l'a (JOUEURS=…:switch)
    assert "petit_jouet" in alice


def test_achat_sans_assez_de_pieces(web):
    r = web.post("/api/acheter", json={"enfant": "bob", "article": "petit_jouet"})
    assert r.status_code == 400 and "tirelire" in r.text


# ---------- espace parents ----------
def test_parents_premier_lancement(parent):
    e = parent.get("/api/parent/etat").json()
    assert e == {"pin_defini": False, "connecte": False, "code_installation": True}


def test_espace_parents_ferme_sans_code(web):
    # 401 ici : le testeur est sur 127.0.0.1, l'adresse de Home Assistant, sans jeton ; 403 pour un autre appareil
    assert web.get("/api/parent/tout").status_code in (401, 403)
    assert web.post("/api/parent/ajuster", json={"enfant": "bob", "pieces": 999}).status_code in (401, 403)


def test_code_installation_obligatoire(parent):
    assert parent.post("/api/parent/pin", json={"pin": PIN}).status_code == 403
    assert parent.post("/api/parent/pin", json={"pin": PIN, "installation": "000000x"}).status_code == 403


def test_choix_du_code_parent(parent):
    code = open(os.path.join(DATA, "code_installation.txt")).read().strip()
    r = parent.post("/api/parent/pin", json={"pin": PIN, "installation": code})
    assert r.status_code == 200, r.text
    assert parent.get("/api/parent/etat").json()["connecte"] is True
    assert not os.path.exists(os.path.join(DATA, "code_installation.txt"))   # usage unique


def test_parent_voit_tout(parent):
    d = parent.get("/api/parent/tout").json()
    assert {j["id"] for j in d["joueurs"]} == {"alice", "bob"}


def test_parent_donne_des_pieces(parent, web):
    r = parent.post("/api/parent/ajuster", json={"enfant": "bob", "pieces": 200, "raison": "test"})
    assert r.status_code == 200, r.text
    assert enfant(web, "bob")["tirelire"] >= 200


def test_achat_d_un_jouet(web, parent):
    avant = enfant(web, "bob")["tirelire"]
    r = web.post("/api/acheter", json={"enfant": "bob", "article": "petit_jouet"})
    assert r.status_code == 200, r.text
    assert r.json()["enfant"]["tirelire"] == avant - 60
    achats = [a for a in parent.get("/api/parent/tout").json()["achats"] if a["enfant"] == "bob"]
    assert achats and achats[0]["nom"] == "Petit jouet"


def test_tirage_surprise(web, parent):
    """Le tirage n'apparaît que s'il y a des lots à 50 pièces ou moins : on en ajoute un."""
    cat = parent.get("/api/parent/tout").json()["catalogue"]
    cat.append({"id": "autocollant", "nom": "Autocollant", "ico": "⭐", "prix": 20})
    assert parent.post("/api/parent/catalogue", json=cat).status_code == 200
    arts = {a["id"] for a in web.get("/api/boutique", params={"enfant": "bob"}).json()["articles"]}
    assert "tirage" in arts
    r = web.post("/api/acheter", json={"enfant": "bob", "article": "tirage"})
    assert r.status_code == 200, f"tirage surprise en erreur : {r.status_code} {r.text[:200]}"
    assert r.json()["obtenu"]["id"] == "autocollant"


def test_deconnexion_puis_mauvais_code(parent):
    assert parent.post("/api/parent/logout").status_code == 200
    assert parent.get("/api/parent/tout").status_code in (401, 403)
    assert parent.post("/api/parent/login", json={"pin": "0000"}).status_code == 403


def test_reconnexion(parent):
    assert parent.post("/api/parent/login", json={"pin": PIN}).status_code == 200
    assert parent.get("/api/parent/tout").status_code == 200


# ---------- Home Assistant ----------
def test_home_assistant_avec_jeton(parent, web):
    jeton = parent.get("/api/parent/jeton_ha").json()["jeton"]
    r = web.get("/api/ha", headers={"Authorization": f"Bearer {jeton}"})
    assert r.status_code == 200, r.text
    d = r.json()
    assert set(d["enfants"]) == {"alice", "bob"} and d["nb_achats_en_attente"] >= 1


def test_home_assistant_mauvais_jeton(web):
    assert web.get("/api/ha", headers={"Authorization": "Bearer faux"}).status_code == 401
