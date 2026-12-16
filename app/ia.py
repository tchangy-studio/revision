"""IA de RéviXP : transformer la photo d'une leçon en questions de quiz.

Le fournisseur se choisit dans l'espace parents (Réglages → IA), chaque maison a le sien :
  - aucune        : fonction coupée (par défaut) ;
  - ollama        : un modèle local qui sait lire les images (ex. gemma4, llava, qwen2.5vl), rien ne sort de la maison ;
  - anthropic     : API Claude (clé personnelle) ;
  - google        : API Gemini (clé personnelle) ;
  - openai        : tout service « compatible OpenAI » (OpenAI, Mistral, LM Studio, vLLM, OpenRouter…) ;
  - home_assistant: la tâche IA de Home Assistant (ai_task), avec l'adresse et un jeton longue durée de HA.
La clé ou le jeton restent sur le serveur (data/ia.json) : l'espace parents ne les relit jamais, il sait seulement s'il y en a un.
Aucune dépendance en plus : tout passe par urllib.
"""
from __future__ import annotations

import base64
import json
import re
import time
import urllib.error
import urllib.request
import uuid

FOURNISSEURS = {
    "aucune": {"nom": "Aucune (désactivé)", "url": False, "cle": False, "modele": ""},
    "ollama": {"nom": "Ollama (local)", "url": "http://127.0.0.1:11434", "cle": False, "modele": "gemma4:26b"},
    "anthropic": {"nom": "Anthropic (Claude)", "url": False, "cle": True, "modele": "claude-sonnet-5-5"},
    "google": {"nom": "Google (Gemini)", "url": False, "cle": True, "modele": ""},
    "openai": {"nom": "Compatible OpenAI", "url": "https://api.openai.com/v1", "cle": True, "modele": ""},
    "home_assistant": {"nom": "Home Assistant (tâche IA)", "url": "http://homeassistant.local:8123", "cle": True, "modele": "ai_task.claude_ai_task"},
}

SCHEMA = {
    "type": "object",
    "properties": {
        "titre": {"type": "string"},
        "matiere": {"type": "string"},
        "questions": {"type": "array", "items": {"type": "object", "properties": {
            "q": {"type": "string"}, "r": {"type": "string"},
            "a": {"type": "array", "items": {"type": "string"}}, "x": {"type": "string"}},
            "required": ["q", "r", "a", "x"]}},
    },
    "required": ["titre", "questions"],
}


def consigne(classe: str, n: int, matiere: str = "") -> str:
    return f"""Tu es un professeur bienveillant. Voici la photo d'une leçon d'un élève de {classe or 'primaire'}{f' ({matiere})' if matiere else ''}.
Lis la leçon et crée exactement {n} questions de quiz à choix multiple pour vérifier qu'il l'a comprise et retenue.
Règles :
- uniquement ce qui est écrit dans la leçon, rien d'inventé ; si une partie est illisible, ignore-la ;
- des questions courtes, au niveau de la classe, en français (ou dans la langue de la leçon si c'est une langue étrangère) ;
- pour chaque question : « q » la question, « r » la bonne réponse, « a » exactement 3 mauvaises réponses plausibles
  (différentes entre elles et de la bonne), « x » une explication d'une phrase qui reprend la leçon ;
- « titre » : le titre de la leçon en quelques mots ; « matiere » : la matière.
Réponds UNIQUEMENT par un objet JSON de la forme :
{{"titre": "…", "matiere": "…", "questions": [{{"q": "…", "r": "…", "a": ["…", "…", "…"], "x": "…"}}]}}"""


class ErreurIA(Exception):
    pass


def _post(url: str, corps, entetes: dict | None = None, delai: int = 300, brut: bool = False):
    data = corps if brut else json.dumps(corps).encode()
    h = {} if brut else {"Content-Type": "application/json"}
    h.update(entetes or {})
    req = urllib.request.Request(url, data=data, headers=h, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=delai) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="ignore")[:300]
        raise ErreurIA(f"le service a répondu {e.code} : {detail}") from None
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise ErreurIA(f"service injoignable ({e})") from None


def _json(texte: str) -> dict:
    m = re.search(r"\{.*\}", texte or "", re.S)
    if not m:
        raise ErreurIA("la réponse ne contient pas de JSON")
    try:
        return json.loads(m.group(0))
    except ValueError as e:
        raise ErreurIA(f"JSON illisible : {e}") from None


def _image(data_url: str) -> tuple[str, str]:
    """« data:image/jpeg;base64,… » → (type, base64)."""
    m = re.match(r"data:(image/[\w.+-]+);base64,(.+)$", data_url or "", re.S)
    if not m:
        raise ErreurIA("photo illisible (format attendu : image JPEG ou PNG)")
    return m.group(1), m.group(2)


def appeler(conf: dict, texte: str, image: str | None = None) -> str:
    """Envoie la consigne (et la photo) au fournisseur choisi ; rend le texte de sa réponse."""
    f = conf.get("fournisseur", "aucune")
    url = (conf.get("url") or FOURNISSEURS.get(f, {}).get("url") or "").rstrip("/")
    cle, modele = conf.get("cle", ""), conf.get("modele") or FOURNISSEURS.get(f, {}).get("modele", "")
    typ, b64 = _image(image) if image else (None, None)
    if f == "aucune" or f not in FOURNISSEURS:
        raise ErreurIA("aucune IA n'est configurée (espace parents → Réglages → IA)")
    if FOURNISSEURS[f]["cle"] and not cle:
        raise ErreurIA("il manque la clé (ou le jeton) du service")
    if not modele:
        raise ErreurIA("il manque le nom du modèle")
    if f == "ollama":
        msg = {"role": "user", "content": texte}
        if b64:
            msg["images"] = [b64]
        # think: False — sans ça les modèles « qui réfléchissent » (gemma4, qwen3…) écrivent d'abord des pages de brouillon (> 10 min sur CPU)
        corps = {"model": modele, "messages": [msg], "stream": False, "think": False, "options": {"temperature": 0.3, "num_ctx": 8192}}
        if image:
            corps["format"] = SCHEMA
        r = _post(f"{url}/api/chat", corps, delai=600)
        return r.get("message", {}).get("content", "")
    if f == "anthropic":
        contenu = ([{"type": "image", "source": {"type": "base64", "media_type": typ, "data": b64}}] if b64 else []) + [{"type": "text", "text": texte}]
        r = _post("https://api.anthropic.com/v1/messages", {"model": modele, "max_tokens": 4000, "messages": [{"role": "user", "content": contenu}]},
                  {"x-api-key": cle, "anthropic-version": "2023-06-01"})
        return "".join(b.get("text", "") for b in r.get("content", []) if b.get("type") == "text")
    if f == "google":
        parts = ([{"inline_data": {"mime_type": typ, "data": b64}}] if b64 else []) + [{"text": texte}]
        r = _post(f"https://generativelanguage.googleapis.com/v1beta/models/{modele}:generateContent",
                  {"contents": [{"parts": parts}], "generationConfig": {"temperature": 0.3, "responseMimeType": "application/json" if image else "text/plain"}},
                  {"x-goog-api-key": cle})
        try:
            return "".join(p.get("text", "") for p in r["candidates"][0]["content"]["parts"])
        except (KeyError, IndexError):
            raise ErreurIA(f"réponse inattendue de Gemini : {str(r)[:200]}") from None
    if f == "openai":
        contenu = [{"type": "text", "text": texte}] + ([{"type": "image_url", "image_url": {"url": image}}] if image else [])
        corps = {"model": modele, "messages": [{"role": "user", "content": contenu}], "temperature": 0.3}
        if image:
            corps["response_format"] = {"type": "json_object"}
        r = _post(f"{url}/chat/completions", corps, {"Authorization": f"Bearer {cle}"}, delai=600)
        try:
            return r["choices"][0]["message"]["content"]
        except (KeyError, IndexError):
            raise ErreurIA(f"réponse inattendue : {str(r)[:200]}") from None
    if f == "home_assistant":
        auth = {"Authorization": f"Bearer {cle}"}
        donnees = {"entity_id": modele, "task_name": "RéviXP", "instructions": texte}
        if image:
            # la photo passe par le dossier média local de HA (dossier « revixp »), puis la tâche IA la lit en pièce jointe
            nom = f"lecon-{uuid.uuid4().hex[:10]}.{typ.split('/')[1].replace('jpeg', 'jpg')}"
            borne = uuid.uuid4().hex
            corps = (f"--{borne}\r\nContent-Disposition: form-data; name=\"media_content_id\"\r\n\r\nmedia-source://media_source/local/revixp\r\n"
                     f"--{borne}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{nom}\"\r\nContent-Type: {typ}\r\n\r\n").encode() \
                + base64.b64decode(b64) + f"\r\n--{borne}--\r\n".encode()
            up = _post(f"{url}/api/media_source/local_source/upload", corps, {**auth, "Content-Type": f"multipart/form-data; boundary={borne}"}, brut=True)
            donnees["attachments"] = [{"media_content_id": up.get("media_content_id"), "media_content_type": typ}]
        r = _post(f"{url}/api/services/ai_task/generate_data?return_response", donnees, auth)
        rep = (r.get("service_response") or {}).get("data")
        return rep if isinstance(rep, str) else json.dumps(rep or {}, ensure_ascii=False)
    raise ErreurIA(f"fournisseur inconnu : {f}")


def tester(conf: dict) -> dict:
    t0 = time.time()
    rep = appeler(conf, "Réponds seulement par le mot : bonjour")
    return {"ok": True, "reponse": rep.strip()[:80], "secondes": round(time.time() - t0, 1)}


def quiz_depuis_photo(conf: dict, image: str, classe: str, n: int = 8, matiere: str = "") -> dict:
    """Photo d'une leçon → {titre, matiere, questions[]} vérifié (4 choix distincts, bonne réponse présente)."""
    n = max(3, min(int(n or 8), 15))
    d = _json(appeler(conf, consigne(classe, n, matiere), image))
    propres = []
    for q in d.get("questions", []) if isinstance(d, dict) else []:
        if not isinstance(q, dict):
            continue
        qq, r, x = str(q.get("q", "")).strip(), str(q.get("r", "")).strip(), str(q.get("x", "")).strip()
        faux = []
        for a in q.get("a", []) if isinstance(q.get("a"), list) else []:
            a = str(a).strip()
            # écarte les doublons et les « mauvaises » réponses qui contiennent la bonne (« 0 °C (mais c'est la fusion) »)
            if a and r.lower() not in a.lower() and a.lower() not in (f.lower() for f in faux):
                faux.append(a)
        if qq and r and len(faux) >= 2:
            propres.append({"q": qq[:300], "r": r[:150], "a": faux[:3], "x": x[:400]})
    if not propres:
        raise ErreurIA("l'IA n'a rendu aucune question utilisable (photo trop floue ?)")
    return {"titre": str(d.get("titre", "Ma leçon"))[:80] or "Ma leçon", "matiere": str(d.get("matiere", matiere))[:40], "questions": propres[:n]}
