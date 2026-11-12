# Révisions — service de mise à jour en un clic (voir majeur.py)
FROM alpine:3.20
RUN apk add --no-cache python3 git openssh-client docker-cli docker-cli-compose \
 && git config --global --add safe.directory '*'
COPY majeur.py /majeur.py
CMD ["python3", "-u", "/majeur.py"]
