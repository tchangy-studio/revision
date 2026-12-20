"""HTTPS maison de Révisions (0.8).

Chaque maison a sa propre autorité de certification, **limitée par construction** aux adresses choisies par les parents
(contraintes de noms X.509, critiques) : une fois installée sur un téléphone, elle ne peut rien certifier d'autre que Révisions.
Elle signe le certificat du serveur, renouvelé tout seul. Rien à acheter, pas de nom de domaine, pas de changement d'adresse.
"""
from __future__ import annotations

import datetime as dt
import hashlib
import ipaddress
import json
import os
import plistlib
import re
import uuid

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import ExtendedKeyUsageOID, NameOID

DOSSIER = os.path.join(os.path.dirname(os.environ.get("REVISIONS_DB", "/data/revisions.db")), "https")
PORT_INTERNE = 8443                     # port HTTPS dans le conteneur (publié par docker-compose)
DUREE_AUTORITE = dt.timedelta(days=3650)
DUREE_CERTIFICAT = dt.timedelta(days=397)
RENOUVELER_AVANT = dt.timedelta(days=30)
NOM_HOTE = re.compile(r"^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$")


# 20/12/2026 : nouvelles autorités en P-384. Chrome et Edge refuseront à partir du 15/03/2027 les autorités publiques en P-256 ;
# une autorité maison installée à la main n'est pas visée, mais on prend de l'avance. Les anciennes (P-256) restent valables :
# « moderniser » en crée une nouvelle quand les parents le décident (il faut alors la réinstaller sur chaque appareil).
COURBE = ec.SECP384R1()


def _hachage(cle):
    """SHA-384 pour une clé P-384, SHA-256 pour une ancienne autorité P-256 (la signature suit la taille de la clé)."""
    return hashes.SHA384() if getattr(cle, "key_size", 256) >= 384 else hashes.SHA256()


def algorithme() -> str:
    """Algorithme de l'autorité en place : « P-384 », « P-256 »… ou "" si pas d'autorité."""
    try:
        k = x509.load_pem_x509_certificate(open(f("autorite.crt"), "rb").read()).public_key()
    except (OSError, ValueError):
        return ""
    return f"P-{k.curve.key_size}" if isinstance(k, ec.EllipticCurvePublicKey) else type(k).__name__


def moderniser() -> dict:
    """Recrée l'autorité en P-384 pour les mêmes adresses, puis le certificat du serveur. À réinstaller sur chaque appareil."""
    etat = lire_etat()
    adresses = etat.get("adresses") or []
    if not adresses or not os.path.exists(f("autorite.key")):
        raise ValueError("Pas encore d'autorité à mettre à jour")
    creer_autorite(adresses, etat.get("maison") or "la maison")
    creer_certificat(adresses)
    etat["autorite_creee"] = dt.datetime.now().astimezone().isoformat(timespec="seconds")
    _ecrire("etat.json", json.dumps(etat, ensure_ascii=False, indent=1).encode())
    return {"nouvelle_autorite": True, **infos()}


def f(nom: str) -> str:
    return os.path.join(DOSSIER, nom)


def lire_etat() -> dict:
    try:
        return json.load(open(f("etat.json"), encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def actif() -> bool:
    return all(os.path.exists(f(n)) for n in ("autorite.crt", "serveur.crt", "serveur.key"))


def _ip(a: str):
    try:
        return ipaddress.ip_address(a)
    except ValueError:
        return None


def normaliser(adresses) -> list[str]:
    """Noms (revisions.home, etude.maison…) ou adresses IP ; on refuse le reste."""
    if isinstance(adresses, str):
        adresses = re.split(r"[\s,;]+", adresses)
    res = []
    for a in adresses or []:
        a = str(a).strip().lower().rstrip(".")
        a = re.sub(r"^https?://", "", a).split("/")[0]
        if not a:
            continue
        if a.count(":") == 1 and not _ip(a):      # « nom:port » : on garde le nom
            a = a.split(":")[0]
        if not (_ip(a) or NOM_HOTE.match(a)) or a in ("localhost",):
            raise ValueError(f"« {a} » n'est pas une adresse valable (ex. revisions.home ou 192.168.1.20)")
        if a not in res:
            res.append(a)
    if not res:
        raise ValueError("Donne au moins une adresse : celle que tu tapes pour ouvrir Révisions")
    if len(res) > 6:
        raise ValueError("6 adresses au plus")
    return res


def _ecrire(nom: str, data: bytes, prive: bool = False) -> None:
    os.makedirs(DOSSIER, mode=0o700, exist_ok=True)
    tmp = f(nom) + ".tmp"
    with open(tmp, "wb") as out:
        out.write(data)
    os.chmod(tmp, 0o600 if prive else 0o644)
    os.replace(tmp, f(nom))


def _maintenant() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def _contraintes(adresses: list[str]) -> list:
    """Sous-arbres permis. Un type absent n'est PAS contraint (RFC 5280) : on verrouille donc aussi les types inutilisés
    (noms → seulement « .invalid », IP → une adresse impossible), sinon l'autorité pourrait certifier n'importe quelle IP."""
    noms = [x509.DNSName(a) for a in adresses if not _ip(a)]
    v4 = [x509.IPAddress(ipaddress.ip_network(f"{a}/32")) for a in adresses if _ip(a) and _ip(a).version == 4]
    v6 = [x509.IPAddress(ipaddress.ip_network(f"{a}/128")) for a in adresses if _ip(a) and _ip(a).version == 6]
    return ((noms or [x509.DNSName("invalid")])
            + (v4 or [x509.IPAddress(ipaddress.ip_network("255.255.255.255/32"))])
            + (v6 or [x509.IPAddress(ipaddress.ip_network("::/128"))]))


def creer_autorite(adresses: list[str], maison: str) -> None:
    cle = ec.generate_private_key(COURBE)
    nom = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, f"Révisions — {maison}"[:64]),
                     x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Révisions (autorité de la maison)")])
    debut = _maintenant() - dt.timedelta(days=1)
    cert = (x509.CertificateBuilder().subject_name(nom).issuer_name(nom).public_key(cle.public_key())
            .serial_number(x509.random_serial_number()).not_valid_before(debut).not_valid_after(debut + DUREE_AUTORITE)
            .add_extension(x509.BasicConstraints(ca=True, path_length=0), critical=True)
            .add_extension(x509.KeyUsage(digital_signature=True, content_commitment=False, key_encipherment=False,
                                         data_encipherment=False, key_agreement=False, key_cert_sign=True, crl_sign=True,
                                         encipher_only=False, decipher_only=False), critical=True)
            .add_extension(x509.NameConstraints(permitted_subtrees=_contraintes(adresses), excluded_subtrees=None), critical=True)
            .add_extension(x509.SubjectKeyIdentifier.from_public_key(cle.public_key()), critical=False)
            .sign(cle, _hachage(cle)))
    _ecrire("autorite.key", cle.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                              serialization.NoEncryption()), prive=True)
    _ecrire("autorite.crt", cert.public_bytes(serialization.Encoding.PEM))


def creer_certificat(adresses: list[str]) -> None:
    ca_cert = x509.load_pem_x509_certificate(open(f("autorite.crt"), "rb").read())
    ca_cle = serialization.load_pem_private_key(open(f("autorite.key"), "rb").read(), password=None)
    cle = ec.generate_private_key(COURBE)
    san = [x509.IPAddress(_ip(a)) if _ip(a) else x509.DNSName(a) for a in adresses]
    debut = _maintenant() - dt.timedelta(days=1)
    cert = (x509.CertificateBuilder()
            .subject_name(x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, adresses[0])]))
            .issuer_name(ca_cert.subject).public_key(cle.public_key())
            .serial_number(x509.random_serial_number()).not_valid_before(debut).not_valid_after(debut + DUREE_CERTIFICAT)
            .add_extension(x509.SubjectAlternativeName(san), critical=False)
            .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
            .add_extension(x509.KeyUsage(digital_signature=True, content_commitment=False, key_encipherment=False,
                                         data_encipherment=False, key_agreement=False, key_cert_sign=False, crl_sign=False,
                                         encipher_only=False, decipher_only=False), critical=True)
            .add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH]), critical=False)
            .add_extension(x509.AuthorityKeyIdentifier.from_issuer_public_key(ca_cle.public_key()), critical=False)
            .sign(ca_cle, _hachage(ca_cle)))
    _ecrire("serveur.key", cle.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                             serialization.NoEncryption()), prive=True)
    # chaîne complète : certains clients veulent l'autorité derrière le certificat
    _ecrire("serveur.crt", cert.public_bytes(serialization.Encoding.PEM) + open(f("autorite.crt"), "rb").read())


def configurer(adresses, port_public: int, maison: str = "la maison") -> dict:
    """Crée (ou recrée) l'autorité si les adresses changent, puis le certificat du serveur."""
    adresses = normaliser(adresses)
    port_public = int(port_public or PORT_INTERNE)
    if not 1 <= port_public <= 65535:
        raise ValueError("port invalide")
    etat = lire_etat()
    nouvelle = adresses != etat.get("adresses") or not os.path.exists(f("autorite.key"))
    if nouvelle:
        creer_autorite(adresses, maison)
    creer_certificat(adresses)
    etat.update(adresses=adresses, port=port_public, maison=maison, autorite_creee=etat.get("autorite_creee") if not nouvelle
                else dt.datetime.now().astimezone().isoformat(timespec="seconds"))   # heure locale (TZ du conteneur)
    _ecrire("etat.json", json.dumps(etat, ensure_ascii=False, indent=1).encode())
    return {"nouvelle_autorite": nouvelle, **infos()}


def preparer() -> tuple[str, str] | None:
    """Au démarrage : certificat renouvelé s'il expire bientôt ; rend (certificat, clé) ou None si le HTTPS n'est pas réglé."""
    if not actif():
        return None
    cert = x509.load_pem_x509_certificate(open(f("serveur.crt"), "rb").read())
    if cert.not_valid_after_utc - _maintenant() < RENOUVELER_AVANT:
        creer_certificat(lire_etat().get("adresses") or [])
    return f("serveur.crt"), f("serveur.key")


def autorite_der() -> bytes:
    return x509.load_pem_x509_certificate(open(f("autorite.crt"), "rb").read()).public_bytes(serialization.Encoding.DER)


def empreinte() -> str:
    h = hashlib.sha256(autorite_der()).hexdigest().upper()
    return " ".join(h[i:i + 4] for i in range(0, 32, 4))   # 32 premiers chiffres : assez pour vérifier à l'œil


def infos() -> dict:
    etat = lire_etat()
    if not actif():
        return {"actif": False}
    cert = x509.load_pem_x509_certificate(open(f("serveur.crt"), "rb").read())
    port = etat.get("port") or PORT_INTERNE
    adr = (etat.get("adresses") or [""])[0]
    hote = f"[{adr}]" if _ip(adr) and _ip(adr).version == 6 else adr
    return {"actif": True, "adresses": etat.get("adresses", []), "port": port,
            "url": f"https://{hote}{'' if port == 443 else f':{port}'}/", "empreinte": empreinte(),
            "certificat_expire": cert.not_valid_after_utc.date().isoformat(), "autorite_creee": etat.get("autorite_creee"),
            "algorithme": algorithme(), "a_moderniser": algorithme() == "P-256"}


def _certificat_servi(ip: str, port: int, nom: str | None) -> bytes | None:
    """Certificat présenté à cette adresse (sans le vérifier), ou None si rien n'écoute en TLS."""
    import socket
    import ssl
    ctx = ssl.create_default_context()
    ctx.check_hostname, ctx.verify_mode = False, ssl.CERT_NONE
    try:
        with socket.create_connection((ip, port), timeout=3) as s, ctx.wrap_socket(s, server_hostname=nom) as t:
            return t.getpeercert(binary_form=True)
    except OSError:
        return None


def verifier() -> list[dict]:
    """Pour chaque adresse : où mène-t-elle, et est-ce bien Révisions qui répond en HTTPS sur le port choisi ?
    Cas classique : le nom mène à un proxy (Caddy, nginx…) qui n'écoute pas sur 8443, ou qui fait son propre HTTPS sur 443."""
    import socket
    if not actif():
        return []
    etat = lire_etat()
    port = int(etat.get("port") or PORT_INTERNE)
    a_nous = x509.load_pem_x509_certificate(open(f("serveur.crt"), "rb").read()).public_bytes(serialization.Encoding.DER)
    res = []
    for a in etat.get("adresses", []):
        nom = None if _ip(a) else a
        try:
            ip = a if _ip(a) else socket.getaddrinfo(a, port, proto=socket.IPPROTO_TCP)[0][4][0]
        except OSError:
            res.append({"adresse": a, "ok": False, "ip": None,
                        "message": f"{a} ne mène nulle part depuis Révisions (nom inconnu du DNS de la maison)."})
            continue
        cert = _certificat_servi(ip, port, nom)
        if cert == a_nous:
            res.append({"adresse": a, "ok": True, "ip": ip, "message": f"https://{a}:{port}/ répond bien avec le certificat de Révisions."})
            continue
        autre = _certificat_servi(ip, 443, nom) if port != 443 else None
        if cert is None and autre is not None and autre != a_nous:
            msg = (f"{a} mène à {ip}, un proxy (Caddy, nginx…) qui fait déjà son propre HTTPS : ouvre https://{a}/ (sans :{port}). "
                   f"C'est alors le certificat du proxy qu'il faut installer sur les téléphones, pas celui de Révisions.")
        elif cert is None:
            msg = (f"{a} mène à {ip}, mais rien ne répond en HTTPS sur le port {port}. Si ce nom passe par un proxy, "
                   f"faites-lui faire le HTTPS (port 443), ou utilisez plutôt l'adresse IP de la machine de Révisions.")
        else:
            msg = (f"{a} mène à {ip}:{port}, mais c'est un autre certificat qui répond (un proxy ?). "
                   f"Port 443 : le proxy doit utiliser les fichiers serveur.crt / serveur.key de Révisions.")
        res.append({"adresse": a, "ok": False, "ip": ip, "message": msg})
    return res


def mobileconfig() -> bytes:
    """Profil iPhone / iPad : installe l'autorité (à activer ensuite dans Réglages → Général → Informations → Réglages des certificats)."""
    etat = lire_etat()
    racine = "studio.tchangy.revisions." + hashlib.sha256(autorite_der()).hexdigest()[:12]
    profil = {
        "PayloadContent": [{
            "PayloadType": "com.apple.security.root", "PayloadVersion": 1, "PayloadIdentifier": racine + ".autorite",
            "PayloadUUID": str(uuid.uuid5(uuid.NAMESPACE_URL, racine + ".autorite")).upper(),
            "PayloadDisplayName": "Autorité Révisions", "PayloadContent": autorite_der(),
        }],
        "PayloadType": "Configuration", "PayloadVersion": 1, "PayloadIdentifier": racine,
        "PayloadUUID": str(uuid.uuid5(uuid.NAMESPACE_URL, racine)).upper(),
        "PayloadDisplayName": "Révisions — " + str(etat.get("maison") or "la maison"),
        "PayloadDescription": "Permet d'ouvrir Révisions en HTTPS (mode hors ligne). Limitée à : " + ", ".join(etat.get("adresses", [])),
        "PayloadOrganization": "Révisions",
    }
    return plistlib.dumps(profil)
