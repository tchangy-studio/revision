# Révisions — service de mise à jour en un clic (voir majeur.py)
FROM alpine:3.20
RUN apk add --no-cache python3 git openssh-client openssh-keygen docker-cli docker-cli-compose \
 && git config --global --add safe.directory '*'
COPY majeur.py /majeur.py
# clés qui signent les versions (0.13.1) : figées dans l'image, c'est elles que l'on croit
COPY signataires /signataires
CMD ["python3", "-u", "/majeur.py"]
