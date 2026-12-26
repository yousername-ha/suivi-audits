# Mission de reprise · Verre

Travaille exclusivement sur `refonte-verre`. Vérifie son état distant et les modifications locales avant d’éditer. Compare la tête courante à `93c091b1`. Préserve les travaux concurrents. Ne fusionne pas dans une autre branche.

Lis les [consignes du dépôt](../../../AGENTS.md), la [reprise](../../../HANDOVER.md), le [statut](../../../PROJECT_STATUS.md), l’[index](../../00_INDEX.md), le [DAT](../../03_ARCHITECTURE/DAT.md) et [CONTRIBUTING](../../../CONTRIBUTING.md). Consulte les règles et la recette de ce dossier. Les anciennes indications de branche dans les documents historiques ne changent pas la cible de cette mission.

## Reprise après stabilisation des repères

La [décision 0122](../../adr/0122-reperes-enregistres-des-scenarios-ebios.md) est implémentée. Conserve la numérotation serveur par étude et type de scénario. Pour vérifier une évolution, suis ce parcours dans une instance de test.

1. Relève le numéro et la couleur d’un chemin de l’atelier 4. Renomme son scénario pour changer sa position alphabétique.
2. Rouvre l’étude dans un autre navigateur. Compare la carte, la matrice et la synthèse. Le repère doit rester identique.
3. Vérifie les homonymes, une suppression suivie d’une création et les droits en changeant de périmètre. Un déplacement vers une autre étude attribue un nouveau repère dans l’étude de destination.
4. Exécute les tests de [l’API](../../../apps/api/test/reperes-scenarios.test.ts) et du [frontend](../../../apps/web/test/ebios-reperes.test.tsx). Consigne les résultats et les limites dans la recette.

La prochaine vérification manuelle porte sur les lanceurs Windows. Utilise uniquement des exemples fictifs.
