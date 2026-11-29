# Vérifications de l’adoption AGPL — 29 novembre 2026

Copie exclusivement Codex : `/workspace/codex-suivi-audits-agpl`, branche
`codex/agpl-3.0-only`, base `836ea703d818908984eb78139a9697cf74b142ff`.
Environnement Linux, Node 26.13.1 et pnpm 10.34.6, outils installés dans un
dossier distinct. Identifiant de session Codex non exposé par les outils ;
aucune identité de session Claude n’est réutilisée.

## Résultats locaux

| Contrôle | Résultat réellement obtenu |
|---|---|
| Installation figée | 323 paquets, `--frozen-lockfile --ignore-scripts`, lockfile inchangé |
| Texte GNU officiel | 34 523 octets, empreinte SHA-256 vérifiée par test et téléchargement GNU HTTPS |
| Licence/publication/conteneurs/étiquettes | **24 tests passés**, dont 8 nouveaux contrôles de licence/source |
| Interface web | **117 fichiers de tests, 1 089 tests passés**, dont le rendu du composant légal |
| Typage | Cinq composants du workspace passés ; interface recontrôlée après les ajouts |
| Compilation web | Réussie, archive et notices générées ; avertissement existant sur les chunks, seuil inchangé |
| Chromium | **3 scénarios passés** : connexion anonyme à 390/1 440 px, licence/source/notices téléchargés ; aucune erreur JavaScript |
| ESLint et formatage | Dépôt entier contrôlé après compilation ; copies générées des notices exclues pour préserver leurs octets ; aucun avertissement neutralisé |
| Gitleaks 8.28.0 | Historique complet local : 1 264 commits contrôlés, aucune fuite détectée après qualification des empreintes publiques APK ; portée de l’exception vérifiée avec des données synthétiques |
| Docker : étape `source` | Construction réelle réussie avec le Dockerfile web, archive générée |
| Docker : images finales API/web/updater | Trois constructions locales réussies ; licence OCI, copie GNU et empreinte de source vérifiées dans chaque image |
| Docker : étape web `build` | Construction réelle réussie, dépendances figées et compilation Vite dans le conteneur |
| Garde de redistribution | **Refus attendu** (code 1) : contenus tiers non régularisés ; aucune publication déclarée valide |

La recette navigateur utilise une réponse de session **anonyme synthétique**,
aucune base/compte réel. Les octets de la licence et l’empreinte de l’archive
téléchargée sont comparés au manifeste. Les captures ont été inspectées et
restent temporaires ; aucune référence visuelle E2E n’a été remplacée.

## Rejouer

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm --filter @suivi/shared build
pnpm --filter @suivi/web build
pnpm -r run typecheck
pnpm --filter @suivi/web test
node --test scripts/tests/licences.test.mjs scripts/tests/publication.test.mjs scripts/tests/conteneurs.test.mjs scripts/tests/etiquette.test.mjs
node tests/e2e/licence-smoke.mjs
pnpm lint
pnpm format:check
gitleaks git . --config .gitleaks.toml --redact --no-banner --exit-code 1
node scripts/licences/verifier-redistribution.mjs
```

La dernière commande refuse actuellement la publication par conception.
Le store pnpm de cette recette est isolé hors du dépôt ; `pnpm licenses list
--json` et `--prod` ont utilisé ce même store, puis le script
`auditer-dependances.mjs --input … --production …` a produit l’inventaire sans
chemins de machine. `pnpm licenses:audit` le reproduit avec le store habituel.
Les rapports publics ne contiennent ni secrets ni profils.

Docker utilise le socket géré `unix:///var/run/docker.sock`, un cache Buildx
distinct et le secret BuildKit `build_ca` déjà prévu par le projet. Aucun
certificat de l’environnement n’a été copié dans les sources ou l’archive.

## Diagnostics résolus et limites

- Au premier lancement Vitest, 82 suites n’étaient pas chargées car
  `@suivi/shared` n’était pas compilé. Construction du paquet puis relance
  complète réussie, sans désactiver ou simplifier des assertions.
- Vite aperçu décompressait un fichier `.tar.gz`, rendant ses octets différents
  du manifeste. Le nom `.tgz` corrige le service du fichier ; le contrôle
  d’empreinte est conservé et passe.
- La première CI de la PR #393 a signalé une course de lecture du fichier
  `.npmrc` dans le générateur de source. La lecture utilise désormais un
  descripteur ouvert avec `O_NOFOLLOW`, fermé systématiquement ; un test
  vérifie le refus des liens symboliques. La deuxième analyse signalait
  encore la vérification de chemin antérieure à l’ouverture ; le fichier npm
  est désormais ouvert directement, puis contrôlé et lu par son descripteur,
  sans vérification préalable du chemin. Le résultat CodeQL du correctif
  doit être lu sur son propre commit, sans réattribuer la première analyse.
- Les 302 signalements Gitleaks initiaux concernent exclusivement les champs
  d’empreinte Git et URL de recettes publiques Alpine dans `IMAGES.json`.
  Une exception à la seule règle Sourcegraph combine le chemin exact et ces
  champs au format strict. Les fixtures confirment que d’autres champs du
  même fichier et les mêmes champs ailleurs restent détectés. Aucun secret
  n’a été supprimé ni aucune référence historique réécrite.
- Aucun changement de route métier, permission ou migration. Les tests API
  nécessitant PostgreSQL et la pile métier E2E Docker complète ne sont pas
  présentés comme exécutés dans ce chantier.
- Les trois images d’exécution ont été reconstruites localement. L’inventaire
  `IMAGES.json` observe les licences déclarées des APK et les modules Go liés,
  dont les notices sont copiées. Ce relevé n’est pas un SBOM SPDX exhaustif ni
  une approbation juridique ; les offres de source des tiers et réserves restent
  à examiner. Aucune preuve d’image publiée n’est substituée à ces images locales.
- Aucune CI historique n’est réattribuée à ces changements. Aucune fusion,
  étiquette, approbation de déploiement ou publication d’image n’est effectuée.

Les réussites techniques ne lèvent pas les réserves de
[RAPPORT-AGPL.md](RAPPORT-AGPL.md) et `CONTENUS-TIERS.json`.
