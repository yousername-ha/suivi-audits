# shellcheck shell=bash
# Fonctions communes aux scripts d'exploitation du serveur (bash). À inclure : . "$REPO/scripts/lib-commun.sh"
# REPO : dossier de l'application (par défaut, le dossier parent de scripts/).

REPO="${REPO:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
DATA_DIR_DEFAUT=/srv/suivi-audits/donnees
MARQUEUR=.suivi-audits-donnees

etape() { printf '\n== %s\n' "$*"; }
info() { printf '%s\n' "$*"; }
avertir() { printf 'ATTENTION : %s\n' "$*" >&2; }
erreur() { printf 'ERREUR : %s\n' "$*" >&2; }
arret() {
  erreur "$*"
  exit 1
}

exiger_root() { [ "$(id -u)" = 0 ] || arret "à lancer en administrateur : sudo $0 $*"; }

# Valeur d'une variable du fichier .env (sans les guillemets), ou la valeur par défaut.
valeur_env() {
  local v=''
  if [ -f "$REPO/.env" ]; then
    v=$(grep -E "^$1=" "$REPO/.env" | tail -n 1 | cut -d= -f2- || true)
    v=${v%\"}
    v=${v#\"}
    v=${v%\'}
    v=${v#\'}
  fi
  printf '%s' "${v:-${2:-}}"
}

# Version du dépôt téléchargé (package.json), vide si introuvable.
version_du_depot() { [ -f "$REPO/package.json" ] && sed -n 's/^ *"version": *"\([0-9][0-9.]*\)".*/\1/p' "$REPO/package.json" | head -n 1 || true; }

# Signale (sans rien modifier) un .env dont APP_VERSION n'est pas la version du dépôt téléchargé : un .env conservé d'un
# essai précédent fait demander des images d'une autre version, parfois jamais publiée (« manifest unknown »).
# Sans objet pour les versions non numériques (« test », « local » : images construites ou présentes sur le serveur).
verifier_version_env() {
  local demandee depot
  demandee=$(valeur_env APP_VERSION)
  depot=$(version_du_depot)
  [[ "$demandee" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && -n "$depot" && "$demandee" != "$depot" ]] || return 0
  avertir "APP_VERSION=$demandee dans .env, mais le dépôt téléchargé est en $depot : les images demandées peuvent ne pas exister (« manifest unknown ») ou ne pas correspondre aux scripts du dépôt. Pour installer $depot : sudo sed -i 's/^APP_VERSION=.*/APP_VERSION=$depot/' .env, puis relancer sudo ./installer.sh. Pour une installation neuve, supprimer l'ancien dossier de l'application avant de le télécharger à nouveau (docs/INSTALLATION.md, étape 14)."
}

# Remplace (ou ajoute) une ligne NOM=valeur dans .env, sans toucher aux autres lignes ni aux droits du fichier.
ecrire_env() {
  local f="$REPO/.env"
  if grep -qE "^$1=" "$f"; then
    sed -i "s|^$1=.*|$1=$2|" "$f"
  else
    printf '%s=%s\n' "$1" "$2" >> "$f"
  fi
}

dossier_donnees() { valeur_env DATA_DIR "$DATA_DIR_DEFAUT"; }
# Clés age des sauvegardes (ADR 0077) : dans le dossier des données, créées et tenues à jour par l'exécutant des sauvegardes
# (clé du serveur générée, clé publique de secours recopiée de l'application), sauf chemins explicites dans l'environnement.
cle_sauvegarde_serveur() { printf '%s\n' "${BACKUP_KEY_FILE:-$(dossier_donnees)/cles-sauvegarde/serveur.key}"; }
cles_sauvegarde_secours() { printf '%s\n' "${BACKUP_RECIPIENTS_FILE:-$(dossier_donnees)/cles-sauvegarde/secours.pub}"; }

# Contrôle de l'emplacement de DATA_DIR (mêmes règles que le service init, plus le système de fichiers réel).
verifier_chemin_donnees() {
  local d="$1" n reel repo_reel t
  case "$d" in /*) ;; *) arret "DATA_DIR doit être un chemin absolu (reçu : « $d »)." ;; esac
  n=$(printf '%s' "$d" | sed -e 's|/\{2,\}|/|g' -e 's|/$||')
  [ -n "$n" ] || arret "DATA_DIR ne peut pas être la racine « / »."
  for x in /var/lib/docker /var/lib/containerd /proc /sys /dev /run /var/run /tmp /var/tmp /boot /etc /usr /bin /sbin /lib /lib64; do
    case "$n/" in "$x"/*) arret "DATA_DIR ne peut pas être dans $x (dossier système, Docker ou temporaire)." ;; esac
  done
  reel=$(realpath -m "$n")
  repo_reel=$(realpath -m "$REPO")
  case "$reel/" in "$repo_reel"/*) arret "DATA_DIR ($d) est dans le dossier de l'application : choisir par exemple $DATA_DIR_DEFAUT." ;; esac
  # Système de fichiers du premier dossier existant du chemin.
  local p="$reel"
  while [ ! -e "$p" ]; do p=$(dirname "$p"); done
  t=$(stat -f -c %T "$p" 2>/dev/null || echo inconnu)
  case "$t" in tmpfs | ramfs | overlayfs | overlay) arret "DATA_DIR ($d) est sur un système de fichiers non persistant ($t)." ;; esac
}

donnees_preparees() { [ -f "$(dossier_donnees)/$MARQUEUR" ]; }

# Dossier non vide, sans compter les rapports (etat/).
dossier_occupe() {
  [ -d "$1" ] && find "$1" -mindepth 1 -maxdepth 1 ! -name etat | grep -q .
}

# Écriture atomique d'un fichier JSON lisible par l'application (etat/ : root, 0644).
ecrire_etat() {
  local f="$1" tmp
  install -d -m 0755 "$(dirname "$f")"
  tmp=$(mktemp "$f.XXXXXX")
  cat > "$tmp"
  chmod 0644 "$tmp"
  mv -f "$tmp" "$f"
}

# Échappement d'une chaîne pour JSON.
json_chaine() {
  local s="$1"
  s=${s//\\/\\\\}
  s=${s//\"/\\\"}
  s=${s//$'\n'/\\n}
  s=${s//$'\t'/ }
  printf '"%s"' "$s"
}

horodatage() { date -u +%Y-%m-%dT%H:%M:%SZ; }

# Octets libres sur le système de fichiers d'un dossier (ou de son premier parent existant).
octets_libres() {
  local p="$1"
  while [ ! -e "$p" ]; do p=$(dirname "$p"); done
  df -PB1 "$p" | awk 'NR == 2 { print $4 }'
}

# ---------------------------------------------------------------- PostgreSQL
# Statistiques du planificateur recalculées après une restauration (pg_restore ne les restaure pas) : sans elles, PostgreSQL
# choisit de mauvais plans jusqu'au passage de l'autovacuum. Un échec ne remet pas en cause une restauration réussie :
# avertissement seulement, la fonction réussit toujours.
postgresql_analyser() {
  info "Calcul des statistiques de la base restaurée (ANALYZE)."
  dc exec -T -u postgres db psql -v ON_ERROR_STOP=1 -d suivi -c 'ANALYZE' < /dev/null > /dev/null && return 0
  avertir "statistiques de la base non recalculées (ANALYZE) : l'autovacuum s'en chargera ; pour les recalculer tout de suite : sudo docker compose exec -T -u postgres db psql -d suivi -c 'ANALYZE'"
  return 0
}

# Commande docker compose dans le dossier de l'application.
dc() {
  if [ "${SUIVI_MAJ_WEB:-}" = 1 ] && [ "${1:-}" = up ]; then
    (cd "$REPO" && docker compose "$@" db app web)
  else
    (cd "$REPO" && docker compose "$@")
  fi
}

# Attente de la santé de « app » (conteneur healthy), puis du site HTTPS (« ok »). Délai en secondes.
attendre_sante() {
  local delai="${1:-300}" fin st
  fin=$(($(date +%s) + delai))
  # Au moins un contrôle, même si le délai est court ou écoulé avant le premier tour (seconde qui change).
  while :; do
    st=$(docker inspect -f '{{.State.Health.Status}}' "$(dc ps -q app 2> /dev/null)" 2> /dev/null || true)
    [ "$st" = healthy ] && return 0
    [ "$(date +%s)" -lt "$fin" ] || return 1
    sleep 3
  done
}

# Liste des migrations appliquées à la base (une par ligne ; vide si la base est inaccessible).
migrations_appliquees() {
  dc exec -T -u postgres db psql -d suivi -Atc 'SELECT name FROM schema_migrations ORDER BY name' 2> /dev/null || true
}

# Sauvegardes chiffrées avec age (ADR 0071) : contrôle de l'identité du serveur et des clés publiques de secours.
# Aucune clé privée n'est jamais affichée. Arrête le script au moindre défaut, avant toute écriture.
controler_cles_sauvegarde() { # identite secours
  local id="$1" secours="$2" mode ligne n=0
  command -v age > /dev/null && command -v age-keygen > /dev/null || arret "outil « age » absent : l'installer (Debian ou Ubuntu : sudo apt-get install -y age ; Rocky Linux : sudo dnf install -y epel-release age), voir docs/INSTALLATION.md."
  [ -f "$id" ] && [ ! -L "$id" ] && [ -s "$id" ] || arret "clé de sauvegarde du serveur absente ou vide ($id) : elle est créée par l'exécutant des sauvegardes au démarrage de la pile (ou sudo ./scripts/generer-cles-sauvegarde.sh)."
  mode=$(stat -c %a "$id")
  (( (8#$mode & 077) == 0 )) || arret "droits trop larges sur la clé de sauvegarde ($id) : 0600 requis (chmod 600)."
  age-keygen -y "$id" > /dev/null 2>&1 || arret "la clé de sauvegarde du serveur ($id) n'est pas une identité age valide."
  [ -f "$secours" ] && [ ! -L "$secours" ] && [ -s "$secours" ] || arret "clé publique de secours absente ou vide ($secours) : la définir dans l'application (Administration, Sauvegardes), ou sudo ./scripts/generer-cles-sauvegarde.sh --secours age1…."
  while IFS= read -r ligne || [ -n "$ligne" ]; do
    case "$ligne" in ''|'#'*) continue ;; esac
    [[ "$ligne" =~ ^age1[023456789acdefghjklmnpqrstuvwxyz]{58}$ ]] || arret "le fichier de clés de secours ($secours) ne doit contenir que des clés publiques age (age1…), une par ligne."
    n=$((n + 1))
  done < "$secours"
  [ "$n" -ge 1 ] || arret "aucune clé publique de secours dans $secours."
}
