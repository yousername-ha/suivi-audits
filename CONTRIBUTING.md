# Contribuer

## Règles du projet
- **Aucune donnée réelle** dans le dépôt (écarts, fournisseurs, processus, noms de personnes…), **aucun secret**, pas de fichier `.env`. Les fichiers de test sont anonymisés (`tests/fixtures/`).
- Interface et documentation **en français**.
- Toute modification passe par une **branche** `claude/…` (ou `feat/…`, `fix/…`) et une **pull request vers `claude-suivi-smsi`**, fusion classique (merge commit) après les 7 contrôles verts. `main` n'évolue que par la PR `claude-suivi-smsi` → `main`, fusionnée par le RSSI ou sur son accord explicite. Personne ne pousse directement sur `main`.
- **Aucune nouvelle dépendance** sans justification dans une ADR (`docs/adr/0009-dependances-et-versions.md`, ou une nouvelle ADR).
- Une PR qui touche l'installation, la configuration, la mise à jour ou l'exploitation **met à jour `docs/INSTALLATION.md` dans la même PR**. Le job CI « guide » rejoue ce guide et échoue s'il est inexact.
- Une migration publiée (`apps/api/migrations/NNN_*.sql`) n'est **jamais modifiée** : on en ajoute une nouvelle.

## Messages de commit : Conventional Commits
Format : `type(portée): résumé à l'impératif, en français`.

| Type | Usage | Effet sur la version |
|---|---|---|
| `feat` | nouvelle fonctionnalité | MINEUR |
| `fix` | correction | CORRECTIF |
| `security` | correctif de sécurité | CORRECTIF (mentionné dans « Sécurité » du CHANGELOG) |
| `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore` | sans changement de comportement | aucun |
| `!` après le type, ou pied `BREAKING CHANGE:` | rupture (configuration, API, migration non rétrocompatible) | MAJEUR |

Portées usuelles : `api`, `web`, `shared`, `legacy`, `import`, `auth`, `docker`, `ci`, `docs`.
Exemple : `feat(api): reprise du module findings en tables normalisées`.

Un commit ou une PR qui traite une exigence de [docs/archive/BACKLOG-FONCTIONNEL.md](docs/archive/BACKLOG-FONCTIONNEL.md) cite son identifiant, dans le résumé ou en pied de message : `feat(incidents): compte rendu COMSEC (INC-03)`, ou `Exigences : INC-01, INC-02`.

## Versions et publication
- Versionnage sémantique `MAJEUR.MINEUR.CORRECTIF`. Phase 0 : `3.0.0`.
- Pour publier : mettre à jour `CHANGELOG.md` (section `[Non publié]` renommée avec le numéro), et la version des `package.json` dans une PR. Chaque section du CHANGELOG contient un paragraphe **« Notes de mise à jour »** (actions manuelles, migrations, durée estimée ; à défaut « Aucune action. »), vérifié par la CI et repris par la page de la version et par `scripts/mettre-a-jour.sh`. Après la fusion et la CI verte de `main`, poser l'étiquette `vX.Y.Z` : soit par le workflow « Poser l'étiquette de version » (`poser-etiquette.yml`, onglet Actions ou API, champ version), qui vérifie manifeste, CHANGELOG, CI et CodeQL du commit exact puis attend l'approbation du RSSI (environnement `etiquette-version`, [ADR 0102](docs/adr/0102-etiquette-de-version-par-workflow-approuve.md)) ; soit à la main sur `main`. Le workflow `release.yml` construit et analyse les images, puis attend l'approbation du RSSI (environnement `publication`, onglet Actions, « Review deployments ») avant de les signer et de publier la page de la version.
- MAJEUR : action manuelle à la mise à jour ou rupture. Les migrations sont uniquement en avant, jamais modifiées une fois publiées ; un changement destructif (suppression ou renommage de colonne) se fait en deux versions : la version N ajoute et recopie, la version N+1 supprime (ADR 0014). Le job CI « montée de version » vérifie qu'une version se met à jour depuis la précédente, retour arrière compris.
- Les images installables sont publiées uniquement depuis une **étiquette immuable**. Exception de développement demandée : `.github/publication.json` associe le numéro au canal `development`, et l'étiquette doit appartenir à `feature/gpt6-evolution-smsi-grc`, sans fusion dans `main`. La page GitHub est une préversion ; seul le numéro exact est publié, aucun alias stable. Le canal `stable` (ou l'absence du manifeste) impose `main`. Un manifeste obsolète ou incohérent bloque la publication : le mettre à jour avec chaque version. CI et CodeQL doivent avoir réussi sur le commit exact avant de créer l'étiquette ; le workflow contrôle cette condition, scanne et signe les trois images avant de les exposer. La procédure de détection du dépôt privé et ses limites sont documentées dans INSTALLATION 12.0.

## Organisation du dépôt
Voir [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) § 2. En résumé : `packages/shared` (schémas zod, format legacy), `apps/api` (Fastify), `apps/web` (React), `tests/e2e` (Playwright). L'outil historique est retiré du dépôt ; ses fonctions de référence figées servent aux tests de parité (`packages/shared/test/reference`).

## Environnement de développement
Prérequis : Node 26, pnpm 10 (`corepack enable`), Docker.

```bash
pnpm install
pnpm dev                                    # = docker compose -f docker-compose.dev.yml up
# interface : http://localhost:5173 — premier jeton : docker compose -f docker-compose.dev.yml logs api | grep -A3 JETON
```

## Vérifications avant une pull request

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm build
docker run -d --name pgtest -e POSTGRES_PASSWORD=test -p 127.0.0.1:55432:5432 postgres:18-alpine   # une fois
pnpm test                                   # paquet partagé, puis API sur PostgreSQL (TEST_PG_HOST, TEST_PG_PORT…)
```

Tests de bout en bout, sur la pile Docker construite localement :

```bash
cp .env.example .env && sed -i 's/^SITE_ADDRESS=.*/SITE_ADDRESS=localhost/; s/^APP_VERSION=.*/APP_VERSION=local/' .env
sudo ./scripts/preparer-donnees.sh                  # dossier des données DATA_DIR (/srv/suivi-audits/donnees)
docker compose -f docker-compose.yml -f docker-compose.build.yml build && docker compose up -d
./tests/e2e/run-in-container.sh                     # conteneur Playwright officiel (rendu identique à la CI)
docker compose down && sudo rm -rf /srv/suivi-audits/donnees   # remise à zéro (down -v ne touche pas aux données)
```

En CI, un test de bout en bout en échec est rejoué une fois. S'il réussit au rejeu, la CI passe, mais le test est signalé « instable » par une annotation sur la PR (`scripts/ci/rapport-e2e.mjs`, lisible sans télécharger les journaux) et doit être corrigé : le rejeu ne sert pas à accepter un test instable. Deux échecs de suite font échouer la CI. En local, aucun rejeu.

Rejouer le guide d'installation (comme la CI) : `node scripts/ci/guide-extraire.mjs docs/INSTALLATION.md nom_dns=localhost version=ci` produit le script exécuté par le job « guide ». Chaque bloc ```` ```bash ```` du guide doit porter un marqueur `<!-- ci: run -->`, `<!-- ci: skip — raison -->` ou `<!-- ci: instead: commande -->` (voir l'en-tête du script).

## Charte graphique et captures de référence
- Couleurs, espacements, rayons et largeurs viennent de `packages/ui` (ADR 0011). Le test `apps/web/test/charte.test.ts` refuse toute valeur codée en dur dans l'interface.
- Les pages Paramètres et Administration sont comparées à des captures de référence (1440, 768 et 390 px, clair et sombre), ainsi que le tableau de bord, une liste avec sa fiche, l'administration et les Paramètres de 390 à 3840 px (ADR 0012), dans `tests/e2e/specs/__captures__/`. Les éléments variables (dates, présence) portent les classes `horodatage` ou `presence-liste`, masquées dans les captures. Après une évolution visuelle voulue : `./tests/e2e/run-in-container.sh --update-snapshots`, puis relire les images modifiées dans la PR.

## Accès aux données (ADR 0062)
- Le schéma est défini **uniquement** par les migrations SQL. Après une nouvelle migration : `pnpm --filter @suivi/api db:types` (PostgreSQL de test requis), puis versionner `apps/api/src/db/types.generated.ts`. La CI échoue si ce fichier diffère.
- Le nouveau code d'accès aux données utilise Kysely : `svc.db.k` hors transaction, `db.tx(async (c, k) => …)` dans une transaction (même connexion). Le SQL paramétré existant (`$1`, `$2`) reste accepté et se convertit module par module, dans une PR dédiée.
- Jamais de texte concaténé dans une requête : `sql.raw` et `sql.lit` sont interdits par ESLint ; pour un identifiant dynamique, `sql.ref` sur une liste fermée.

## Ajouter une route d'API
1. La déclarer avec `route()` (`apps/api/src/http/route.ts`) : niveau d'accès (`any`, `rw`, `admin`…), schémas zod d'entrée et de sortie (dans `packages/shared` s'ils servent à l'interface).
2. Journaliser les actions sensibles (`svc.db.audit(...)`).
3. Pour une modification d'enregistrement : `If-Match` et `version` (`apps/api/src/http/concurrency.ts`).
4. Tester : accès refusé aux rôles insuffisants, CSRF, validation.

## Reprendre un module de l'outil historique
Voir [ADR 0007](docs/adr/0007-transition-legacy.md) : migration des tables, `ModuleMapper` enregistré dans `apps/api/src/legacy/store.ts`, mise à jour de `docs/legacy/MAPPING-LEGACY.md` (colonne « Cible »), test d'aller-retour sur la fixture.

## Licence des contributions

Les nouvelles contributions originales proposées pour ce projet sont destinées
à être distribuées sous **AGPL-3.0-only**, sans cession obligatoire des droits.
Conserver les attributions et signaler les fichiers modifiés. Ne pas incorporer
un contenu tiers sans provenance, licence et droits suffisants ; ne pas
relicencier une œuvre tierce par modification de sa notice. Les contributeurs
doivent pouvoir accorder les droits nécessaires sur ce qu’ils proposent.
Voir [AUTHORS](AUTHORS.md), [NOTICE](NOTICE.md) et le
[guide de redistribution](docs/licences/REDISTRIBUTION.md).

L’adoption de licence préparée sur `codex/agpl-3.0-only` suit la demande explicite
du créateur : copie Codex séparée, aucune modification des branches/dossiers
Claude et aucune fusion automatique. Le garde de publication reste bloquant
jusqu’à régularisation des contenus signalés dans le rapport.
