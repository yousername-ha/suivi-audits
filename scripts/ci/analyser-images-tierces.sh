#!/usr/bin/env bash
# Analyse Trivy des images tierces du compose de production (PostgreSQL, ClamAV), lues par empreinte dans le registre public.
# Relevé NON bloquant (ADR 0063, addendum du 31/12/2026) : ces images ne sont pas construites ici, une faille de leurs paquets
# ne se corrige qu'en adoptant une nouvelle image de l'éditeur. Les failles HIGH et CRITICAL sont signalées par un
# avertissement et détaillées dans le résumé du job. Une analyse impossible (image introuvable, réseau) fait échouer l'étape.
# Limite : Trivy lit les paquets de l'image, pas le numéro de version de PostgreSQL ni de ClamAV, compilés par l'éditeur.
#   scripts/ci/analyser-images-tierces.sh [docker-compose.yml]
set -euo pipefail

COMPOSE="${1:-docker-compose.yml}"
RESUME="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
travail=$(mktemp -d)
trap 'rm -rf "$travail"' EXIT

# Images désignées par empreinte ; celles du projet (GHCR, par version) ont leur propre analyse, bloquante.
mapfile -t images < <(sed -nE 's/^[[:space:]]*image:[[:space:]]*([a-z0-9][^[:space:]]*@sha256:[a-f0-9]{64})[[:space:]]*$/\1/p' "$COMPOSE" | sort -u)
[ "${#images[@]}" -gt 0 ] || { echo "Aucune image tierce épinglée dans $COMPOSE." >&2; exit 1; }

echo "### Images tierces : failles HIGH et CRITICAL (relevé non bloquant)" >> "$RESUME"
for image in "${images[@]}"; do
  nom="${image%@*}"
  trivy image --image-src remote --scanners vuln --severity HIGH,CRITICAL --no-progress --format json \
    --output "$travail/rapport.json" "$image"
  total=$(jq '[.Results[]?.Vulnerabilities[]?] | length' "$travail/rapport.json")
  {
    echo
    echo "**$nom** : $total"
    if [ "$total" -gt 0 ]; then
      echo
      echo '| Composant | Version | CRITICAL | HIGH |'
      echo '| --- | --- | --- | --- |'
      jq -r '[.Results[]?.Vulnerabilities[]?] | group_by(.PkgName + " " + .InstalledVersion)[]
        | "| \(.[0].PkgName) | \(.[0].InstalledVersion) | \(map(select(.Severity == "CRITICAL")) | length) | \(map(select(.Severity == "HIGH")) | length) |"' \
        "$travail/rapport.json"
    fi
  } >> "$RESUME"
  if [ "$total" -gt 0 ]; then
    echo "::warning title=Image tierce $nom::$total failles HIGH ou CRITICAL dans ses paquets (détail dans le résumé du job)."
  fi
done
