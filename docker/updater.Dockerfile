# syntax=docker/dockerfile:1
# Exécutant sans serveur HTTP ; les demandes viennent exclusivement de la CLI locale authentifiée.
ARG GO_IMAGE=golang:1.26.11-alpine@sha256:ecb67f987aa1a57794c91d19ade7ae0209f2f0f5496aaef9e6ae85ddf92d02ab
# Les échecs réseau passagers (proxy ou base de sommes de Go) sont réessayés ; la vérification des modules reste active.
FROM ${GO_IMAGE} AS cosign
RUN --mount=type=secret,id=build_ca --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    if [ -f /run/secrets/build_ca ]; then export SSL_CERT_FILE=/run/secrets/build_ca; fi; \
    export CGO_ENABLED=0 GOTOOLCHAIN=local; \
    essayer() { n=1; until "$@"; do [ "$n" -ge 4 ] && return 1; echo "essai $n échoué : $*" >&2; sleep $((n * 15)); n=$((n + 1)); done; }; \
    mkdir /build-cosign && cd /build-cosign && go mod init suivi-cosign \
    && go mod edit -require=github.com/sigstore/cosign/v3@v3.1.3 -require=golang.org/x/net@v0.62.0 -require=golang.org/x/mod@v0.40.0 -require=google.golang.org/grpc@v1.83.2 -require=github.com/klauspost/compress@v1.20.2 -require=github.com/go-openapi/swag/yamlutils@v0.27.1 -require=github.com/go-jose/go-jose/v4@v4.1.6 \
    && essayer go build -mod=mod -o /go/bin/cosign github.com/sigstore/cosign/v3/cmd/cosign
FROM alpine:3.25@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc
RUN --mount=type=secret,id=build_ca \
    if [ -f /run/secrets/build_ca ]; then export SSL_CERT_FILE=/run/secrets/build_ca; fi; \
    apk upgrade --no-cache && apk add --no-cache python3 bash docker-cli docker-cli-compose git openssh-client openssl age coreutils findutils util-linux tar gzip curl
COPY --from=cosign /go/bin/cosign /usr/local/bin/cosign
COPY scripts/update-worker.py /opt/update-worker.py
LABEL org.opencontainers.image.source="https://github.com/yousername-ha/suivi-audits"
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
CMD ["python3", "/opt/update-worker.py"]
