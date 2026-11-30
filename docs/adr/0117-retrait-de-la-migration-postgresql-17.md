# ADR 0117 — Retrait de la migration PostgreSQL 17 et du passage des volumes Docker

- Statut : acceptée (décisions du RSSI du 30/11/2026, relayées par la session « Projet audit_suivi Coeur », règle 9 d'AGENTS)
- Date : 2026-11-30
- Numéro : 0117, attribué par la session « Projet audit_suivi Coeur » (`session_01ES6jrfuR1tD6Az1XDgAnS3`).
- **Remplace** l'[ADR 0035](0035-postgresql-18-migration-automatique.md) pour sa migration automatique depuis PostgreSQL 17
  (points 3 à 8) ; Node 26 et PostgreSQL 18 dans `DATA_DIR/postgres18` restent en vigueur. **Remplace en partie**
  l'[ADR 0014](0014-donnees-sur-le-serveur-et-mises-a-jour.md) : la reprise des volumes Docker (`EXPL-02`) est retirée, le
  dossier des données et les mises à jour outillées restent en vigueur. Retire le point 5 de
  l'[ADR 0037](0037-standards-verrouilles-jeu-de-test-et-relations.md) (contrôle des contraintes pendant la migration 17 → 18).

## Contexte

Depuis la version 3.2, l'application utilise PostgreSQL 18, dont la base est rangée dans `DATA_DIR/postgres18`
(`postgres18/18/docker`). L'ADR 0035 avait ajouté, pour les serveurs encore en PostgreSQL 17, une migration automatique avant
tout `docker compose up` (export avec le moteur 17 dans un conteneur éphémère `db-pg17`, base 18 vierge, restauration, contrôle
des lignes et des contraintes), un refus de démarrer du service `init` devant une base 17 non migrée, la mise de côté d'une base
18 périmée et un script de nettoyage de l'ancien dossier `DATA_DIR/postgres`.

Avant la version 3.1, les données vivaient dans des volumes Docker nommés. L'ADR 0014 avait prévu leur reprise dans
`DATA_DIR` : `scripts/migrer-donnees-vers-dossier.sh` (copie, contrôle, suppression des anciens volumes à la demande), lancé
aussi par `scripts/mettre-a-jour.sh` (voie `MIGRATION_DOSSIER`, retour sur les volumes en cas d'échec). Un serveur encore en
volumes était forcément en PostgreSQL 17 : sans la migration 17 → 18, cette reprise copiait une base que plus rien ne lisait.

Toutes les installations tournent désormais dans `DATA_DIR`, en PostgreSQL 18 ; l'application n'est pas déployée
officiellement et se réinstalle sans reprise des données (consigne du 14/11/2026). Ce code ne sert plus. Décisions du RSSI
du 30/11/2026 : « Retirer tout ce qui est lié à la migration PostgreSQL 17 vers 18, qui n'a plus de sens : l'application
tourne directement en 18 » ; sur le cas d'un serveur encore en 17 : « tout retirer, il n'y a plus de SQL 17 » ; le passage des
anciens volumes Docker vers le dossier du serveur est retiré aussi, dans le même lot.

## Décision

1. **Retrait complet de la migration 17 → 18**, sans garde ni message résiduel : plus de migration avant `docker compose up`,
   plus de conteneur `db-pg17` (profil `migration-postgresql`), plus de refus de démarrer du service `init` devant une base 17,
   plus de script de nettoyage de l'ancienne base.
2. **Retrait complet du passage des volumes Docker** : plus de script `migrer-donnees-vers-dossier.sh`, plus de voie
   `MIGRATION_DOSSIER` dans `mettre-a-jour.sh` (ni copie, ni mise de côté `.echec-*`, ni champ `migrationDossier` du rapport
   de mise à jour), plus de détection des anciens volumes (`anciens_volumes`, `ANCIENS_VOLUMES`) dans les scripts du serveur,
   ni de refus correspondant dans `preparer-donnees.sh` et `restore.sh`.
3. **Une seule base** : `DATA_DIR/postgres18`, créée et protégée par le service `init` (uid 70, 0700). Les scripts du serveur
   la désignent directement, sans déduire le dossier de la version de l'image.
4. **Le service `init` exige `DONNEES`** (le dossier des données monté sur `/donnees`, toujours fourni par
   `docker-compose.yml`) : la voie sans `DONNEES` des anciens déploiements à volumes nommés (`SECRETS_DIR`, `CADDY_DIRS`) est
   retirée. Le fichier témoin `.suivi-audits-donnees`, déposé par `preparer-donnees.sh` (appelé par `installer.sh`), reste :
   il protège une installation neuve contre un dossier non préparé.
5. Les fonctions de `scripts/lib-commun.sh` qui ne servaient qu'à ces deux reprises sont retirées avec elles (comptes de
   lignes, lecture et validation des contraintes, recréation de la base, liste des anciens volumes). `postgresql_analyser`
   (ANALYZE après restauration) reste : `restore.sh` l'utilise.

## Conséquences

- Un serveur encore en PostgreSQL 17 ou en volumes Docker n'est plus pris en charge par cette version : il n'est ni migré ni
  détecté. Démarrer cette version sur un serveur en PostgreSQL 17 crée une base 18 vide dans `postgres18/` ; un serveur en
  volumes s'arrête au contrôle du dossier des données (`init` : dossier non préparé). La voie est la réinstallation, ou la
  restauration d'une sauvegarde (étape 11.4 du guide).
- L'ancien dossier `DATA_DIR/postgres` et les copies `DATA_DIR/.echec-*`, s'ils subsistent quelque part, ne sont plus lus,
  ni protégés par `init`, ni comptés dans l'espace disque, ni contrôlés par la recette du serveur ; ils peuvent être supprimés
  à la main. Un dossier `.echec-*` compte désormais comme contenu pour `preparer-donnees.sh` (dossier occupé).
- Le job CI « Montée de version » ne vérifie plus ni la migration 17 → 18 ni la reprise des volumes ; il vérifie toujours
  que la base 18 est dans `DATA_DIR/postgres18`, et le job « pile » qu'aucun volume nommé n'est créé.
- Guide d'installation : étapes « 3 bis » (PostgreSQL 17 à 18), 12.4 (serveur v2) et 12.5 (volumes Docker) retirées, avec la
  note « Première mise à jour avec le script » (versions sans `mettre-a-jour.sh`, antérieures à la 3.0.1) et les renvois vers
  elles (6.7, 10, 12.0, 12.1, dépannage, glossaire).
- Retiré :
  - `docker/migration-postgresql/exporter-pg17.sh` et le service `db-pg17` de `docker-compose.yml` ;
  - `scripts/nettoyer-ancienne-base-postgresql.sh` et `scripts/migrer-donnees-vers-dossier.sh` ;
  - dans `scripts/lib-commun.sh` : `migrer_postgresql`, `migrer_postgresql_si_necessaire`, `abandonner_migration_postgresql`,
    `postgresql_majeure_compose`, `postgresql_majeure_ancienne`, `dossier_base_postgresql`, `postgresql_comptes`,
    `postgresql_contraintes`, `postgresql_contraintes_non_validees`, `postgresql_recreer_base`, `anciens_volumes`,
    `ANCIENS_VOLUMES`, `PROJET_COMPOSE`, l'exception `.echec-*` de `dossier_occupe` et l'appel de la migration dans `dc()` ;
  - dans `apps/api/src/init-secrets.ts` : `migrationPostgresqlRequise`, le refus de démarrer associé, la protection du
    dossier `postgres/`, la voie sans `DONNEES` et le renvoi vers `migrer-donnees-vers-dossier.sh` ;
  - dans `scripts/mettre-a-jour.sh` : la voie `MIGRATION_DOSSIER`, `ecarter_copie_donnees`, le champ `migrationDossier` du
    rapport, la taille du volume `pgdata` et du dossier `postgres/` dans le contrôle d'espace ;
  - le dossier `postgres/` dans l'estimation d'espace de `scripts/update-worker.py` et dans le contrôle des droits de
    `scripts/recette-serveur.sh` ; le refus « volumes Docker » de `scripts/preparer-donnees.sh` et de `scripts/restore.sh` ;
  - dans `scripts/ci/montee-version.sh` : le bloc de vérification de la migration et celui de la suppression des volumes ;
  - les tests propres à la migration : `apps/api/test/donnees.test.ts` (bloc « migration PostgreSQL 17 → 18 »),
    `scripts/tests/test_restoration.py` (`test_engine_migration_analyzes_after_pg_restore_and_failure_only_warns`), et
    `db-pg17` de la liste des services jamais exposés d'`apps/api/test/architecture-flux.test.ts` ; le total attendu des
    tests Python de restauration (`apps/api/test/restore-scripts.test.ts`, 48 → 47), le nombre minimal d'images tierces du
    compose (`scripts/tests/conteneurs.test.mjs`, 4 → 3, avec PostgreSQL 18 et les deux images ClamAV désormais exigées) et
    la borne de découpage du retour arrière dans `scripts/tests/test_canal_mise_a_jour.py` suivent.
- Aucune migration de schéma, aucune dépendance, aucun flux vers l'extérieur. Le nom du fichier de cette ADR est conservé.
