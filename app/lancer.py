"""Démarre Révisions : HTTP (port 8010, comme avant) et, si les parents l'ont réglé, HTTPS (port 8443) avec le certificat maison.
Les deux servent la même appli, dans le même processus (mêmes données, même mémoire)."""
import asyncio
import os

import uvicorn

from app import https


async def principal() -> None:
    proxys = os.environ.get("PROXY_IPS", "127.0.0.1")
    commun = dict(proxy_headers=True, forwarded_allow_ips=proxys, log_level="info")
    serveurs = [uvicorn.Server(uvicorn.Config("app.main:app", host="0.0.0.0", port=8010, **commun))]
    try:
        cert = https.preparer()
    except Exception as x:  # noqa: BLE001 — un souci de certificat ne doit jamais empêcher l'appli de tourner en HTTP
        print(f"HTTPS désactivé : {x}", flush=True)
        cert = None
    if cert:
        serveurs.append(uvicorn.Server(uvicorn.Config("app.main:app", host="0.0.0.0", port=https.PORT_INTERNE,
                                                      ssl_certfile=cert[0], ssl_keyfile=cert[1], **commun)))
    await asyncio.gather(*(s.serve() for s in serveurs))


if __name__ == "__main__":
    asyncio.run(principal())
