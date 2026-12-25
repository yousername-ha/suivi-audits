# Intégration et recette

## Deux modes à distinguer

Le ZIP de test Windows remis séparément inclut les lanceurs. L’archive GitHub contient les sources. Pour travailler depuis les sources, suivre le [README du projet](../../../README.md) et les [règles de contribution](../../../CONTRIBUTING.md).

**Essai rapide** — extraire le ZIP de test, ouvrir `SMSI-Demo.html` ou lancer `Apercu.cmd` avec Docker Desktop sur le port 5174. L’étude concerne les rendez-vous en ligne. F5 réinitialise la simulation.

**Essai avec enregistrement** — utiliser un poste individuel, Docker Desktop en conteneurs Linux, Compose v2, Internet et le port 5173 libre. Lancer `Demarrer.cmd` et attendre l’ouverture de `http://localhost:5173/pilotage/etudes`. La session administrateur de test s’ouvre automatiquement. Garder l’accès sur la boucle locale et utiliser uniquement des données fictives. Ne jamais déployer la porte de recette en production.

## Parcours reproductible

1. Dans l’étude des services numériques de soins, ouvrir la case 4 même si elle est indiquée « À venir ».
2. Sélectionner « Compromission de la messagerie des agents » puis « Comparaison ». Vérifier le niveau initial modéré et le niveau résiduel faible sur le jeu livré.
3. Activer « Plein écran » et « Isoler ce chemin ». Vérifier les quatre phases, les séparateurs et le retour à l’ensemble des chemins.
4. Quitter le plein écran. Ouvrir la fiche, ajouter un préfixe distinctif au titre et enregistrer. Vérifier le nouveau titre dans la carte.
5. Arrêter avec `Arreter.cmd`, puis redémarrer sans supprimer les volumes. Rechercher le titre modifié dans la liste et la fiche, même s’il a changé de position. Rétablir le titre initial.

## Vérifications consignées

| Date | Exécution | Résultat et limites |
| --- | --- | --- |
| 20 décembre | Plan technique, tests ciblés | Le journal mentionne 186 tests web, 327 UI, TypeScript, ESLint, Prettier et Vite réussis. Voir [historique](../../../HANDOVER.md). |
| 21 décembre | Docker Linux et Chromium | Démo et version complète, comparaison, deux contours, isolement et ouverture de fiche vérifiés. Certificats de confiance du Cloud montés localement pour les téléchargements. |
| 22 décembre | Docker Linux, PostgreSQL et Chromium | Renommage, arrêt, recréation avec volumes conservés, relecture dans la carte et la fiche puis restauration du titre. Changement de numéro observé. |
| 23 décembre | Relecture GitHub | Documentation sur la branche. Aucun nouvel essai Windows ni déploiement. |
| 25 décembre | Docker Linux, PostgreSQL et Chromium | Migration `111` passée sur la base existante : repères S1 à S7 repris dans l’ordre affiché, versions et dates des fiches inchangées. Renommage avec préfixe « ZZ-ESSAI » (rang alphabétique changé) : tous les repères et couleurs inchangés dans la carte, l’atelier 5 et la synthèse, puis après réouverture dans un nouveau navigateur. Plein écran, sélection au clavier et sortie vérifiés. Scénario fictif ajouté (S8) puis supprimé : le suivant reçoit S9. Titre rétabli. Aucun essai Windows. |

## Recette encore ouverte

- Exécuter les trois lanceurs sur Windows 10 ou 11, y compris depuis un chemin avec espaces. Contrôler le premier démarrage, l’arrêt et la reprise.
- Vérifier les rôles en lecture seule et les changements de périmètre. Aucun compteur ni logo ne doit exposer un objet inaccessible.
- Contrôler un scénario partagé, un niveau absent, une étape vide et un intitulé très long. Comparer les références entre la carte, le registre et la synthèse.
- Après stabilisation, vérifier que les repères résistent aux tris, au renommage et à la réouverture depuis un autre navigateur. *(Vérifié sous Docker Linux le 25 décembre ; reste à rejouer sous Windows.)*
