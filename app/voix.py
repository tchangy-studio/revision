"""Voix du serveur (0.13.4-0.13.5, 18/12/2026) : quand le navigateur n'a pas de voix (Echo Show et son navigateur Silk,
certains navigateurs intégrés), ou qu'un appareil est réglé sur « toujours la voix du serveur », RéviXP lit les questions
avec Piper (MIT), sur le serveur. Plusieurs voix françaises au choix (Réglages → Voix), une anglaise pour les jeux d'anglais.
Chaque voix (rhasspy/piper-voices v1.0.0) n'est téléchargée qu'au premier besoin, empreinte vérifiée, dans le dossier des
données : les familles dont le navigateur parle n'ont rien à télécharger. Le texte lu ne part nulle part."""
import hashlib
import io
import os
import threading
import urllib.request
import wave
from pathlib import Path

DONNEES = Path(os.environ.get("REVISIONS_DB", "/data/revisions.db")).parent
MODELES_DIR = Path(os.environ.get("REVISIONS_VOIX", str(DONNEES / "voix-modeles")))
CACHE = DONNEES / "voix"
BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/"
# modèle : chemin, empreinte .onnx, empreinte .onnx.json
MODELES = {
    "fr_FR-siwis-medium": ("fr/fr_FR/siwis/medium/", "641d1ab097da2b81128c076810edb052b385decc8be3381814802a64a73baf99",
                           "39479916c2db192b5ac9764daddd0c744d83e023ad890c6976c0633ae4df8959"),
    "fr_FR-tom-medium": ("fr/fr_FR/tom/medium/", "bf65074ccdeeeeaa832e75edb1c0a513c01c9a972bdf085ff8a6e71ea234fd41",
                         "2f7f885ad5a0aad802e3cc24e4f57239febdcb142b4876de5d238094674361cc"),
    "fr_FR-upmc-medium": ("fr/fr_FR/upmc/medium/", "9abb3800c199148897a9ed64e100d224f3de83579f100044174ad19418f1786f",
                          "e8636ec15dfd5d72db37a02cb5320a20f2b8d339f2a0e4337da64c58a33a5868"),
    "fr_FR-gilles-low": ("fr/fr_FR/gilles/low/", "5cd711846720e261c2a176f6924c198a7424d0a75dd4b0a5357a5fb9cb739285",
                         "5a47cc0789e91267d17666bbec842dd92950669271a09023eb6970ee364cf88a"),
    "en_GB-alan-low": ("en/en_GB/alan/low/", "a1f60584620a2bed203de823d08f5abb336fb15f3d6f33f8c341e3e2cabf5dde",
                       "c8164cc04b6ce102c651ce4a1e788e8429fa638501fca0723860718d4b44637e"),
}
# voix proposées aux parents : identifiant → (nom affiché, modèle, locuteur)
VOIX_FR = {
    "siwis": ("Siwis (femme)", "fr_FR-siwis-medium", None),
    "jessica": ("Jessica (femme)", "fr_FR-upmc-medium", 0),
    "tom": ("Tom (homme)", "fr_FR-tom-medium", None),
    "pierre": ("Pierre (homme)", "fr_FR-upmc-medium", 1),
    "gilles": ("Gilles (homme, plus léger)", "fr_FR-gilles-low", None),
}
DEFAUT = "siwis"
ANGLAIS = ("en_GB-alan-low", None)
MAX_CACHE = 400            # phrases gardées (les consignes reviennent souvent)
MAX_TEXTE = 400

# Prononciation de Piper (espeak) : « eu » seul est lu « u », et « ème » (nom de la lettre M) « yèm » — retour de Momo
# du 18/12 : « il demandait la lettre U » alors que c'était E. On réécrit ces mots pour la voix du serveur seulement
# (les voix des navigateurs les lisent bien). « eu » participe passé (j'ai eu, il a eu…) garde sa prononciation « u ».
import re as _re
_AVOIR = r"(?:ai|as|a|avons|avez|ont|avais|avait|avions|aviez|avaient|aurai|auras|aura|aurons|aurez|auront|aurais|aurait|avoir|ayant|j'ai|n'a|n'ai|pas|jamais|bien|déjà|tout)"
_EU_SEUL = _re.compile(r"(?<![\w'’-])eu(?![\w'’-])", _re.I)


def _pour_piper(texte: str) -> str:
    morceaux = []
    pos = 0
    for m in _EU_SEUL.finditer(texte):
        avant = texte[max(0, m.start() - 12):m.start()].lower().split()
        if avant and _re.fullmatch(_AVOIR, avant[-1].strip(",;:!?.")):
            continue                                   # « j'ai eu », « il a eu » : participe passé, lu « u »
        morceaux.append(texte[pos:m.start()] + ("Euh" if m.group(0)[0].isupper() else "euh"))
        pos = m.end()
    texte = "".join(morceaux) + texte[pos:]
    # sons isolés (jeux de lecture) : espeak lit « é » « e accent aigu », « in » à l'anglaise, « ch » « cé ache »
    for seul, dit in (("ème", "èm"), ("é", "hé"), ("è", "hè"), ("ê", "hè"), ("in", "hein"), ("ch", "che"), ("gn", "gne")):
        texte = _re.sub(r"(?<![\w'’-])" + seul + r"(?![\w'’-])", dit, texte)
    return texte


_verrou = threading.Lock()
_voix: dict = {}


def disponible() -> bool:
    try:
        import piper  # noqa: F401
        return True
    except ImportError:
        return False


def telechargee(cle: str) -> bool:
    modele = VOIX_FR.get(cle, VOIX_FR[DEFAUT])[1]
    return (MODELES_DIR / f"{modele}.onnx").exists()


def _telecharger(chemin: str, empreinte: str, cible: Path) -> None:
    tmp = cible.with_suffix(cible.suffix + ".part")
    h = hashlib.sha256()
    with urllib.request.urlopen(BASE + chemin, timeout=120) as r, open(tmp, "wb") as f:
        for bloc in iter(lambda: r.read(1 << 20), b""):
            h.update(bloc)
            f.write(bloc)
    if h.hexdigest() != empreinte:
        tmp.unlink(missing_ok=True)
        raise RuntimeError(f"voix {cible.name} : empreinte inattendue, fichier refusé")
    tmp.replace(cible)


def _charger(modele: str):
    if modele not in _voix:
        dossier, e_onnx, e_json = MODELES[modele]
        MODELES_DIR.mkdir(parents=True, exist_ok=True)
        onnx, js = MODELES_DIR / f"{modele}.onnx", MODELES_DIR / f"{modele}.onnx.json"
        if not js.exists():
            _telecharger(f"{dossier}{modele}.onnx.json", e_json, js)
        if not onnx.exists():
            _telecharger(f"{dossier}{modele}.onnx", e_onnx, onnx)
        from piper import PiperVoice
        _voix[modele] = PiperVoice.load(str(onnx))
    return _voix[modele]


def lire(texte: str, langue: str = "fr", voix: str = DEFAUT) -> bytes:
    texte = " ".join(str(texte or "").split())[:MAX_TEXTE]
    if not texte:
        raise ValueError("Rien à lire.")
    if langue != "en":
        texte = _pour_piper(texte)
    modele, locuteur = ANGLAIS if langue == "en" else VOIX_FR.get(voix, VOIX_FR[DEFAUT])[1:]
    cle = hashlib.sha256(f"{modele}|{locuteur}|{texte}".encode()).hexdigest()[:32]
    fichier = CACHE / f"{cle}.wav"
    if fichier.exists():
        return fichier.read_bytes()
    with _verrou:                  # une phrase à la fois : le serveur reste fluide pour le reste
        v = _charger(modele)
        tampon = io.BytesIO()
        with wave.open(tampon, "wb") as w:
            if locuteur is None:
                v.synthesize_wav(texte, w)
            else:
                from piper import SynthesisConfig
                v.synthesize_wav(texte, w, syn_config=SynthesisConfig(speaker_id=locuteur))
        donnees = tampon.getvalue()
    try:
        CACHE.mkdir(parents=True, exist_ok=True)
        fichier.write_bytes(donnees)
        anciens = sorted(CACHE.glob("*.wav"), key=lambda p: p.stat().st_mtime)
        for p in anciens[:-MAX_CACHE]:
            p.unlink(missing_ok=True)
    except OSError:
        pass
    return donnees
