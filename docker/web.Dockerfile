# syntax=docker/dockerfile:1
# Suivi des audits SMSI — frontal HTTPS (Caddy 2) avec l'interface web (React) compilée.
# Caddy s'exécute sans privilège (utilisateur caddy, ports internes 8080 et 8443).
ARG NODE_IMAGE=node:26-alpine@sha256:40cd011b55415bc894e45b02fdd5a5dfde056921b7d23a64c74f80497af48797
ARG CADDY_IMAGE=caddy:2.11.7-alpine@sha256:eb4d35b7452d1ab6171fbdbe8d9275b2301dad6dad92115d91e19fb9b24d510f
ARG GO_IMAGE=golang:1.26.11-alpine@sha256:ecb67f987aa1a57794c91d19ade7ae0209f2f0f5496aaef9e6ae85ddf92d02ab

# Même Caddy et modules standards, compilés avec la bibliothèque Go corrigée.
# Les modules sont vérifiés par Go (sum.golang.org) ; aucune toolchain secondaire téléchargée.
# Les échecs réseau passagers sont réessayés (4 essais), sans désactiver cette vérification.
FROM ${NODE_IMAGE} AS source
WORKDIR /source
COPY LICENSE NOTICE.md AUTHORS.md README.md CONTRIBUTING.md AGENTS.md CHANGELOG.md installer.sh package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json eslint.config.js .npmrc .env.example .dockerignore .gitignore .prettierrc.json .prettierignore ./
COPY docker-compose*.yml ./
COPY apps ./apps
COPY packages ./packages
COPY scripts ./scripts
COPY docker ./docker
COPY tests ./tests
COPY docs/licences ./docs/licences
COPY docs/adr ./docs/adr
COPY docs/INSTALLATION.md docs/ARCHITECTURE.md ./docs/
RUN node scripts/licences/preparer-source.mjs

FROM ${GO_IMAGE} AS caddy-build
RUN --mount=type=secret,id=build_ca --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    if [ -f /run/secrets/build_ca ]; then export SSL_CERT_FILE=/run/secrets/build_ca; fi; \
    export CGO_ENABLED=0 GOTOOLCHAIN=local; \
    essayer() { n=1; until "$@"; do [ "$n" -ge 4 ] && return 1; echo "essai $n échoué : $*" >&2; sleep $((n * 15)); n=$((n + 1)); done; }; \
    essayer go mod download github.com/caddyserver/caddy/v2@v2.11.7 \
    && mkdir /src-caddy \
    && cp /go/pkg/mod/github.com/caddyserver/caddy/v2@v2.11.7/cmd/caddy/main.go /src-caddy/main.go \
    && cd /src-caddy && go mod init suivi-caddy \
    && go mod edit -require=github.com/caddyserver/caddy/v2@v2.11.7 -require=golang.org/x/net@v0.62.0 -require=github.com/go-jose/go-jose/v4@v4.1.6 \
    && essayer go build -mod=mod -o /go/bin/caddy .

COPY scripts/licences/notices-go.go /tmp/notices-go.go
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build GOMAXPROCS=2 go run /tmp/notices-go.go /go/bin/caddy /go/licences-caddy

FROM ${NODE_IMAGE} AS build
RUN --mount=type=secret,id=build_ca \
    if [ -f /run/secrets/build_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/build_ca; fi; \
    npm install -g pnpm@10.34.6 --no-audit --no-fund
WORKDIR /src
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN --mount=type=secret,id=build_ca \
    if [ -f /run/secrets/build_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/build_ca; fi; \
    pnpm install --frozen-lockfile --filter "@suivi/web..." --ignore-scripts
COPY --from=source /source/ /src/
RUN pnpm --filter @suivi/web build

FROM ${CADDY_IMAGE}
# Redéclarée pour l'étape finale : son identité épinglée entre dans l'empreinte du frontal (ADR 0103, addendum du 19/11/2026).
ARG CADDY_IMAGE
COPY --from=caddy-build /go/bin/caddy /usr/local/bin/caddy
COPY --from=source /source/apps/web/public/legal/ /usr/share/suivi-audits/
COPY --from=caddy-build /go/licences-caddy/ /usr/share/suivi-audits/caddy/
LABEL org.opencontainers.image.title="suivi-audits-web" \
      org.opencontainers.image.description="Suivi des audits SMSI ISO 27001 / HDS — frontal HTTPS et interface web" \
      org.opencontainers.image.source="https://github.com/yousername-ha/suivi-audits" \
      org.opencontainers.image.licenses="AGPL-3.0-only"
RUN --mount=type=secret,id=build_ca \
    if [ -f /run/secrets/build_ca ]; then export SSL_CERT_FILE=/run/secrets/build_ca; fi; \
    apk upgrade --no-cache \
 && addgroup -S -g 1001 caddy && adduser -S -D -H -u 1001 -G caddy caddy \
 && mkdir -p /data /config && chown -R caddy:caddy /data /config \
 # Copie du binaire SANS sa capacité de fichier cap_net_bind_service : inutile sur les ports 8080/8443,
 # et incompatible avec cap_drop: ALL (exécution refusée).
 && chmod 0555 /usr/local/bin/caddy && rm /usr/bin/caddy
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY docker/Caddyfile.gateway docker/Caddyfile.internal /etc/caddy/
COPY docker/maintenance /maintenance
COPY --from=build /src/apps/web/src/generated/mantine-vars.css /maintenance/theme.css
COPY packages/ui/src/fonts /maintenance/fonts
COPY --chmod=0555 docker/demarrer-web.sh /usr/local/bin/demarrer-web
COPY --chmod=0555 docker/demarrer-gateway.sh /usr/local/bin/demarrer-gateway
COPY --from=build /src/apps/web/dist /srv
RUN chown -R root:root /srv /etc/caddy /maintenance && chmod -R a-w,a+rX /srv /etc/caddy /maintenance \
 && chmod 0555 /usr/local/bin/demarrer-web /usr/local/bin/demarrer-gateway
# Empreinte du frontal « gateway » (ADR 0103), comparée par l'exécutant de mise à jour à celle du frontal en service, écrite
# dans /etc/suivi-frontal.sha256 après la dernière copie des fichiers du frontal (et la mise à jour des paquets de l'image de
# base, certificats racines compris). Calcul et liste des fichiers dans le script partagé avec la recette CI ; monté pour cette
# seule étape, il n'est pas copié dans l'image. L'identité de l'image de base (CADDY_IMAGE) entre dans le calcul.
RUN --mount=type=bind,source=docker/empreinte-frontal.sh,target=/tmp/empreinte-frontal.sh SUIVI_IMAGE_DE_BASE="$CADDY_IMAGE" sh /tmp/empreinte-frontal.sh
USER caddy
EXPOSE 8080 8443
CMD ["/usr/local/bin/demarrer-web"]
