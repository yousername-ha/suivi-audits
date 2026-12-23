# Mission de reprise · Verre

Travaille exclusivement sur `refonte-verre`. Vérifie son état distant et les modifications locales avant d’éditer. Compare la tête courante à `de6d2865`. Préserve les travaux concurrents. Ne fusionne pas dans une autre branche.

Lis les [consignes du dépôt](../../../AGENTS.md), la [reprise](../../../HANDOVER.md), le [statut](../../../PROJECT_STATUS.md), l’[index](../../00_INDEX.md), le [DAT](../../03_ARCHITECTURE/DAT.md) et [CONTRIBUTING](../../../CONTRIBUTING.md). Consulte les règles et la recette de ce dossier. Les anciennes indications de branche dans les documents historiques ne changent pas la cible de cette mission.

## Prochain lot proposé · stabiliser les repères des scénarios

1. Reproduis le renommage dans une étude fictive à plusieurs scénarios. Relève l’identifiant enregistré, le numéro affiché et les références aux risques.
2. Repère où la carte, la matrice et la synthèse attribuent les repères. Distingue la position de tri, l’identifiant enregistré et le numéro visible.
3. Vérifie si une référence immuable par étude existe déjà. Privilégie une source commune aux vues. Si une nouvelle donnée persistée est nécessaire, documente la reprise des études existantes, l’unicité et les créations concurrentes avant migration.
4. Préserve les liens, les cotations, les permissions et la présentation technique. N’utilise ni le nom ni un cache du navigateur comme identité durable.
5. Ajoute des tests de renommage, homonymie, ajout, suppression, rechargement, changement de périmètre et cohérence carte/matrice. Vérifie le plein écran et la navigation clavier.

Livrer les fichiers modifiés, les tests réellement exécutés et les limites. Utiliser exclusivement des exemples fictifs. Ce lot est proposé et reste à implémenter.
