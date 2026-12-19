# 1) version tablette : les mêmes jeux, sans serveur (autonome/construire.mjs)
FROM node:20-alpine AS tablette
WORKDIR /b
COPY VERSION ./
COPY app/static app/static
COPY README.md NOUVEAUTES.md LICENSE.md SOUTIENS.json ./
COPY autonome/local.js autonome/construire.mjs autonome/a_propos.mjs autonome/
RUN node autonome/a_propos.mjs && cd autonome && npm install --no-audit --no-fund --silent terser@5.36.0 && node construire.mjs

# 2) l'appli serveur
FROM python:3.12-slim
RUN pip install --no-cache-dir fastapi==0.168.1 uvicorn==0.57.0 cryptography==51.0.1 segno==1.6.6 piper-tts==1.9.2
# piper-tts (0.13.4) : voix du serveur pour les navigateurs sans voix (Echo Show…) ; voix téléchargées au premier besoin
WORKDIR /srv
COPY app /srv/app
COPY VERSION NOUVEAUTES.md /srv/
COPY --from=tablette /b/autonome/www /srv/tablette
COPY --from=tablette /b/app/static/a_propos.js /srv/app/static/a_propos.js
ENV REVISIONS_DB=/data/revisions.db PROXY_IPS=127.0.0.1
EXPOSE 8010 8443
# PROXY_IPS (revisions.conf) : IP du reverse proxy dont on croit les en-têtes X-Forwarded-For
# HTTP sur 8010 ; HTTPS sur 8443 quand les parents l'ont réglé (espace parents → Réglages → HTTPS et hors ligne)
CMD exec python -m app.lancer
