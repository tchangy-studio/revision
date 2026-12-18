"""Voix du serveur (0.13.4, 18/12/2026) : quand le navigateur n'a pas de voix (Echo Show et son navigateur Silk, certains
navigateurs intégrés), RéviXP lit les questions avec Piper (MIT), sur le serveur.
Les voix (fr_FR-siwis-medium, en_GB-alan-low, rhasspy/piper-voices v1.0.0) ne sont téléchargées qu'au premier besoin,
empreinte vérifiée, dans le dossier des données : les familles dont le navigateur parle n'ont rien à télécharger.
Ensuite tout se passe à la maison : le texte lu ne part nulle part."""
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
MODELES = {
    "fr": ("fr/fr_FR/siwis/medium/fr_FR-siwis-medium",
           "641d1ab097da2b81128c076810edb052b385decc8be3381814802a64a73baf99",
           "39479916c2db192b5ac9764daddd0c744d83e023ad890c6976c0633ae4df8959"),
    "en": ("en/en_GB/alan/low/en_GB-alan-low",
           "a1f60584620a2bed203de823d08f5abb336fb15f3d6f33f8c341e3e2cabf5dde",
           "c8164cc04b6ce102c651ce4a1e788e8429fa638501fca0723860718d4b44637e"),
}
MAX_CACHE = 400            # phrases gardées (les consignes reviennent souvent)
MAX_TEXTE = 400

_verrou = threading.Lock()
_voix: dict = {}


def disponible() -> bool:
    try:
        import piper  # noqa: F401
        return True
    except ImportError:
        return False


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


def _charger(langue: str):
    if langue not in _voix:
        chemin, e_onnx, e_json = MODELES[langue]
        nom = chemin.rsplit("/", 1)[1]
        MODELES_DIR.mkdir(parents=True, exist_ok=True)
        onnx, js = MODELES_DIR / f"{nom}.onnx", MODELES_DIR / f"{nom}.onnx.json"
        if not js.exists():
            _telecharger(chemin + ".onnx.json", e_json, js)
        if not onnx.exists():
            _telecharger(chemin + ".onnx", e_onnx, onnx)
        from piper import PiperVoice
        _voix[langue] = PiperVoice.load(str(onnx))
    return _voix[langue]


def lire(texte: str, langue: str = "fr") -> bytes:
    texte = " ".join(str(texte or "").split())[:MAX_TEXTE]
    langue = langue if langue in MODELES else "fr"
    if not texte:
        raise ValueError("Rien à lire.")
    cle = hashlib.sha256(f"{langue}|{texte}".encode()).hexdigest()[:32]
    fichier = CACHE / f"{cle}.wav"
    if fichier.exists():
        return fichier.read_bytes()
    with _verrou:                  # une phrase à la fois : le serveur reste fluide pour le reste
        tampon = io.BytesIO()
        with wave.open(tampon, "wb") as w:
            _charger(langue).synthesize_wav(texte, w)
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
