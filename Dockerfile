FROM python:3.12-slim
RUN pip install --no-cache-dir fastapi==0.115.6 uvicorn==0.32.1
WORKDIR /srv
COPY app /srv/app
COPY VERSION NOUVEAUTES.md /srv/
ENV REVISIONS_DB=/data/revisions.db PROXY_IPS=127.0.0.1
EXPOSE 8010
# PROXY_IPS (revisions.conf) : IP du reverse proxy dont on croit les en-têtes X-Forwarded-For
CMD exec uvicorn app.main:app --host 0.0.0.0 --port 8010 --proxy-headers --forwarded-allow-ips "$PROXY_IPS"
