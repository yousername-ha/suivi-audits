# syntax=docker/dockerfile:1
# Exécutant sans serveur HTTP ; les demandes viennent exclusivement de la CLI locale authentifiée.
ARG NODE_IMAGE=node:26-alpine@sha256:40cd011b55415bc894e45b02fdd5a5dfde056921b7d23a64c74f80497af48797
ARG GO_IMAGE=golang:1.26.11-alpine@sha256:ecb67f987aa1a57794c91d19ade7ae0209f2f0f5496aaef9e6ae85ddf92d02ab
# Les échecs réseau passagers (proxy ou base de sommes de Go) sont réessayés ; la vérification des modules reste active.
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

FROM ${GO_IMAGE} AS cosign
RUN --mount=type=secret,id=build_ca --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    if [ -f /run/secrets/build_ca ]; then export SSL_CERT_FILE=/run/secrets/build_ca; fi; \
    export CGO_ENABLED=0 GOTOOLCHAIN=local; \
    essayer() { n=1; until "$@"; do [ "$n" -ge 4 ] && return 1; echo "essai $n échoué : $*" >&2; sleep $((n * 15)); n=$((n + 1)); done; }; \
    mkdir /build-cosign && cd /build-cosign && go mod init suivi-cosign \
    && go mod edit -require=github.com/sigstore/cosign/v3@v3.1.3 -require=golang.org/x/net@v0.62.0 -require=golang.org/x/mod@v0.40.0 -require=google.golang.org/grpc@v1.83.2 -require=github.com/klauspost/compress@v1.18.7 -require=github.com/go-jose/go-jose/v4@v4.1.6 \
    && essayer go build -mod=mod -o /go/bin/cosign github.com/sigstore/cosign/v3/cmd/cosign
COPY scripts/licences/notices-go.go /tmp/notices-go.go
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build GOMAXPROCS=2 go run /tmp/notices-go.go /go/bin/cosign /go/licences-cosign

FROM alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
RUN --mount=type=secret,id=build_ca \
    if [ -f /run/secrets/build_ca ]; then export SSL_CERT_FILE=/run/secrets/build_ca; fi; \
    apk upgrade --no-cache && apk add --no-cache python3 bash docker-cli docker-cli-compose git openssh-client openssl age coreutils findutils util-linux tar gzip curl
COPY --from=cosign /go/bin/cosign /usr/local/bin/cosign
COPY scripts/update-worker.py /opt/update-worker.py
LABEL org.opencontainers.image.source="https://github.com/yousername-ha/suivi-audits" \
      org.opencontainers.image.licenses="AGPL-3.0-only"
COPY --from=source /source/apps/web/public/legal/ /usr/share/suivi-audits/
COPY --from=cosign /go/licences-cosign/ /usr/share/suivi-audits/cosign/
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
CMD ["python3", "/opt/update-worker.py"]
