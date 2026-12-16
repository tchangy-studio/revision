"""Révisions — mise à jour en un clic (espace parents ou Home Assistant).

Ce petit service tourne à côté de Révisions : Révisions ne peut pas se reconstruire lui-même (il s'arrêterait au milieu).
Il ne fait qu'une chose : regarder s'il y a une nouvelle version sur le dépôt, et sur demande la télécharger
(git pull), reconstruire et redémarrer Révisions. Avant : une copie de la base de données. Après : si la nouvelle
version ne répond pas, retour à la version d'avant.

Il pilote Docker (socket monté) : il n'a aucun port ouvert sur la maison, il n'est joignable que par Révisions sur le
réseau interne de Docker, et chaque appel doit donner le secret partagé (data/maj_secret, créé par Révisions).

Depuis la 0.13.1, il n'installe qu'une version **signée** par une clé de `signataires` : la copie figée dans son image
au moment de sa construction, pas celle du dépôt téléchargé. Même avec le compte GitHub piraté, une version non signée
est refusée. MAJ_SIGNATURE=non coupe ce contrôle (pour une copie modifiée de l'appli, qui n'a pas la clé de l'auteur).
"""
import glob
import hmac
import json
import os
import re
import shutil
import subprocess
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DEPOT = os.environ.get("DEPOT") or os.getcwd()            # le dossier de l'appli, au même chemin que sur la machine
SERVICE = os.environ.get("SERVICE", "revisions")           # le service docker compose à reconstruire
SANTE = os.environ.get("SANTE", "http://revisions:8010/api/config")
SECRET = os.path.join(DEPOT, "data", "maj_secret")
FICHIER_ETAT = os.path.join(DEPOT, "data", "maj_etat.json")
GARDER = 5   # copies de la base gardées dans data/sauvegardes
SIGNATAIRES = os.environ.get("SIGNATAIRES", "/signataires")   # clés autorisées, figées dans l'image

ETAT = {"en_cours": False, "etape": None, "journal": [], "resultat": None, "fin": None}
CACHE = {"t": 0.0, "res": None}
VERROU = threading.Lock()


def sh(*cmd, timeout=900):
    p = subprocess.run(cmd, cwd=DEPOT, capture_output=True, text=True, timeout=timeout, env={**os.environ, "PWD": DEPOT})
    return p.returncode, (p.stdout + p.stderr).strip()


def num(v):
    try:
        return tuple(int(x) for x in v.strip().split("."))
    except ValueError:
        return (0,)


def version():
    try:
        return open(os.path.join(DEPOT, "VERSION"), encoding="utf-8").read().strip()
    except OSError:
        return "0.0.0"


def signature_ok(ref):
    """(vrai, détail) si le commit ref est signé par une clé de SIGNATAIRES."""
    if os.environ.get("MAJ_SIGNATURE", "oui").strip().lower() == "non":
        return True, "contrôle de signature coupé (MAJ_SIGNATURE=non)"
    if not os.path.exists(SIGNATAIRES):
        return False, "aucune clé de signature connue"
    code, s = sh("git", "-c", "gpg.format=ssh", "-c", f"gpg.ssh.allowedSignersFile={SIGNATAIRES}", "verify-commit", ref, timeout=30)
    return code == 0, s.splitlines()[-1][:200] if s else ""


def branche():
    _, b = sh("git", "rev-parse", "--abbrev-ref", "HEAD")
    return b.strip() or "main"


def sauver_etat():
    try:
        with open(FICHIER_ETAT + ".tmp", "w", encoding="utf-8") as f:
            json.dump(ETAT, f, ensure_ascii=False)
        os.replace(FICHIER_ETAT + ".tmp", FICHIER_ETAT)
    except OSError:
        pass


def noter(t):
    ETAT["journal"].append(time.strftime("%H:%M:%S ") + t)
    del ETAT["journal"][:-80]
    print(t, flush=True)
    sauver_etat()


def etape(t):
    ETAT["etape"] = t
    noter(t)


def verifier(forcer=False):
    """Version installée, dernière version du dépôt et nouveautés (vérifié au plus toutes les 30 min)."""
    if not forcer and CACHE["res"] and time.time() - CACHE["t"] < 1800:
        return {**CACHE["res"], "actuelle": version()}
    actuelle, b = version(), branche()
    res = {"actuelle": actuelle, "derniere": None, "maj": False, "nouveautes": [], "erreur": None, "verifie": time.strftime("%Y-%m-%d %H:%M")}
    code, sortie = sh("git", "fetch", "--quiet", "origin", b, timeout=60)
    if code:
        res["erreur"] = "dépôt injoignable : " + sortie[-200:]
    else:
        _, derniere = sh("git", "show", f"origin/{b}:VERSION")
        res.update(derniere=derniere.strip(), maj=num(derniere) > num(actuelle))
        if res["maj"]:
            ok, pourquoi = signature_ok(f"origin/{b}")
            if not ok:
                res.update(maj=False, erreur=f"version {derniere.strip()} refusée : elle n'est pas signée par Tchangy Studio ({pourquoi})")
        if res["maj"]:
            _, notes = sh("git", "show", f"origin/{b}:NOUVEAUTES.md")
            for titre, corps in re.findall(r"^## (\S+)[^\n]*\n(.*?)(?=^## |^# |\Z)", notes, re.M | re.S):
                if num(titre) > num(actuelle):
                    res["nouveautes"].append({"version": titre, "texte": corps.strip()})
    CACHE.update(t=time.time(), res=res)
    return res


def repond(attente=180):
    fin = time.time() + attente
    time.sleep(3)
    while time.time() < fin:
        try:
            with urllib.request.urlopen(SANTE, timeout=5) as r:
                if r.status == 200:
                    return True
        except Exception:  # noqa: BLE001 — pas encore démarré
            pass
        time.sleep(3)
    return False


PORT_CONNU = {}


def port_actuel():
    """Le port publié aujourd'hui par Révisions (PORT=… donné à docker compose au lancement) : à garder tel quel."""
    _, cid = sh("docker", "compose", "ps", "-a", "-q", SERVICE)
    if cid.strip():
        _, p = sh("docker", "inspect", "-f", '{{range $k, $v := .HostConfig.PortBindings}}{{range $v}}{{.HostPort}} {{end}}{{end}}', cid.split()[0])
        if p.split():
            PORT_CONNU["port"] = p.split()[0]
    return PORT_CONNU.get("port")


def reconstruire():
    """Reconstruit et redémarre seulement Révisions (--no-deps : ce service-ci n'est pas touché), sur le même port."""
    port = port_actuel()
    if port:
        os.environ["PORT"] = port
    code, s = sh("docker", "compose", "up", "-d", "--build", "--no-deps", SERVICE, timeout=1800)
    for ligne in [x for x in s.splitlines() if x.strip()][-6:]:
        noter("  " + ligne[:200])
    return code == 0


def mettre_a_jour():
    avant = version()
    try:
        etape("Copie de sauvegarde des données")
        db, dossier = os.path.join(DEPOT, "data", "revisions.db"), os.path.join(DEPOT, "data", "sauvegardes")
        os.makedirs(dossier, exist_ok=True)
        if os.path.exists(db):
            shutil.copy2(db, os.path.join(dossier, f"revisions-{avant}-{time.strftime('%Y%m%d-%H%M%S')}.db"))
        for vieux in sorted(glob.glob(os.path.join(dossier, "revisions-*.db")), key=os.path.getmtime)[:-GARDER]:
            os.remove(vieux)
        _, ancien = sh("git", "rev-parse", "HEAD")
        ancien = ancien.strip()
        etape("Téléchargement de la nouvelle version")
        code, s = sh("git", "fetch", "--quiet", "origin", branche(), timeout=180)
        if code:
            raise RuntimeError("téléchargement impossible : " + s[-300:])
        _, cible = sh("git", "rev-parse", f"origin/{branche()}")
        cible = cible.strip()
        ok, pourquoi = signature_ok(cible)
        if not ok:
            raise RuntimeError(f"version refusée : elle n'est pas signée par Tchangy Studio ({pourquoi})")
        noter("Signature Tchangy Studio vérifiée : " + pourquoi)
        code, s = sh("git", "merge", "--ff-only", cible, timeout=180)
        if code:
            raise RuntimeError("installation impossible : " + s[-300:])
        nouvelle = version()
        if nouvelle == avant:
            noter(f"Déjà en version {nouvelle} : reconstruction quand même")
        etape(f"Construction de la version {nouvelle} (quelques minutes)")
        if reconstruire() and repond():
            ETAT["resultat"] = {"ok": True, "version": nouvelle, "texte": f"Révisions {nouvelle} est installé."}
            _, change = sh("git", "diff", "--name-only", ancien, "HEAD", "--", "majeur", "docker-compose.yml")
            if change.strip():   # ce service lui-même a changé : un conteneur jetable le reconstruit (lui ne peut pas)
                etape("Mise à jour du service de mise à jour")
                image = os.environ.get("IMAGE", "revisions-majeur:local")
                sh("docker", "run", "--rm", "-d", "-v", "/var/run/docker.sock:/var/run/docker.sock", "-v", f"{DEPOT}:{DEPOT}", "-w", DEPOT,
                   "-e", f"PWD={DEPOT}", "--entrypoint", "sh", image, "-c", "sleep 3; docker compose up -d --build --no-deps majeur")
        else:
            etape(f"La version {nouvelle} ne démarre pas : retour à la version {avant}")
            sh("git", "reset", "--hard", ancien)
            ok = reconstruire() and repond()
            ETAT["resultat"] = {"ok": False, "version": avant, "texte": f"La mise à jour vers {nouvelle} n'a pas marché : la version {avant} "
                                + ("a été remise, tout fonctionne comme avant." if ok else "ne redémarre pas non plus, regarde « docker compose logs revisions » sur le serveur.")}
    except Exception as x:  # noqa: BLE001
        ETAT["resultat"] = {"ok": False, "version": avant, "texte": f"Mise à jour impossible : {str(x)[:400]}"}
    finally:
        CACHE["res"] = None
        ETAT.update(en_cours=False, etape=None, fin=time.strftime("%Y-%m-%d %H:%M:%S"))
        noter(ETAT["resultat"]["texte"])


class Requete(BaseHTTPRequestHandler):
    def _autorise(self):
        try:
            s = open(SECRET, encoding="utf-8").read().strip()
        except OSError:
            return False
        return bool(s) and hmac.compare_digest(self.headers.get("X-Secret", "").encode(), s.encode())

    def _reponse(self, code, corps):
        b = json.dumps(corps, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if not self._autorise():
            return self._reponse(403, {"detail": "refusé"})
        if self.path.startswith("/etat"):
            return self._reponse(200, {**verifier("forcer" in self.path), **ETAT})
        return self._reponse(404, {"detail": "introuvable"})

    def do_POST(self):
        if not self._autorise():
            return self._reponse(403, {"detail": "refusé"})
        if self.path != "/lancer":
            return self._reponse(404, {"detail": "introuvable"})
        with VERROU:
            if ETAT["en_cours"]:
                return self._reponse(409, {"detail": "une mise à jour est déjà en cours"})
            ETAT.update(en_cours=True, etape="Démarrage", journal=[], resultat=None, fin=None)
            sauver_etat()
            threading.Thread(target=mettre_a_jour, daemon=True).start()
        return self._reponse(202, {"ok": True})

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    try:   # résultat de la dernière mise à jour (ce service a pu redémarrer depuis)
        ETAT.update({**json.load(open(FICHIER_ETAT, encoding="utf-8")), "en_cours": False, "etape": None})
    except (OSError, ValueError):
        pass
    print(f"service de mise à jour de Révisions : dépôt {DEPOT}, service {SERVICE}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", 8099), Requete).serve_forever()
