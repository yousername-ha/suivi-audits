# Résumé technique · 23 décembre 2026

## Points d’entrée dans le dépôt

| Chemin relatif à la racine | Responsabilité |
| --- | --- |
| [main.tsx](../../../apps/web/src/main.tsx) et [pilotage-navigation.ts](../../../apps/web/src/pilotage-navigation.ts) | Routes et navigation. L’accès direct à l’étude passe par `/pilotage/etudes`. |
| [Pilotage.tsx](../../../apps/web/src/pages/Pilotage.tsx) | Sélection de la rubrique et contrôle des accès. |
| [RecordEditor.tsx](../../../apps/web/src/pilotage/RecordEditor.tsx) | Édition partagée, identité, champs métier, justificatifs et historique. |
| [Risques](../../../apps/web/src/grc/) | Registre, fiche, matrice et études. |
| [Ebios.tsx](../../../apps/web/src/grc/Ebios.tsx) | Liste des études, objets liés, ateliers et logos fournisseurs. |
| [Composants visuels](../../../apps/web/src/grc/ebios-visuel/) | Ateliers, chemins stratégiques, carte opérationnelle et synthèse. |
| [modele.ts](../../../apps/web/src/grc/ebios-visuel/modele.ts) | Projection des liens enregistrés, calculs de présentation et tris. |
| [CarteOperations.tsx](../../../apps/web/src/grc/ebios-visuel/CarteOperations.tsx) | Construction du graphe, sélection, partage des nœuds, isolement et plein écran. |
| [Contours.tsx](../../../apps/web/src/grc/ebios-visuel/Contours.tsx) | Lecture des évaluations et représentation des niveaux de risque. |
| [Jeu fictif](../../../apps/api/src/demo-scenarios-ebios.ts) et [porte locale](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/scripts/evaluation-verre/porte.ts) | Étude de démonstration et ouverture de la session de recette. |
| [UI](../../../packages/ui/) et [shared](../../../packages/shared/) | Présentation commune, types et logique partagés. |

## Règles à préserver

- Les six flux suivent les objectifs hors cible, les actions en retard, les récurrences non réalisées à échéance, les écarts d’audit, la revue documentaire et les vulnérabilités critiques. La revue utilise le critère d’ancienneté du registre. Une modification ne prouve pas une revue formelle. Une vulnérabilité prise en compte reste ouverte jusqu’à clôture.
- Le bastion accepte les mêmes états que SSO et MFA. Une absence de réponse reste inconnue. Les détails rapides enregistrent immédiatement, la fiche attend la validation. Les contacts s’enregistrent indépendamment.
- Les associations d’objectifs et de processus conservent leurs identifiants. Le bilan de la barre tient compte des indicateurs masqués par le filtre.
- Dans les plans, la création intervient à l’enregistrement du brouillon. Une action annulée reste consultable.

## Chaîne de lecture EBIOS RM

1. **Cadrage et socle** — périmètre, valeurs métier, biens supports, événements redoutés et gravité.
2. **Sources de risque** — couples source et objectif visé, appréciation et sélection.
3. **Scénarios stratégiques** — parties prenantes et chemins vers les événements redoutés.
4. **Scénarios opérationnels** — étapes, mesures associées et vraisemblance. Le graphe regroupe les étapes renseignées de même phase et même libellé sous le même parent stratégique. Les 16 pictogrammes et références facultatives aux fournisseurs évitent de recopier les images.
5. **Traitement** — synthèse des risques, mesures et risque résiduel. Distinguer gravité et niveau de risque. Les contours lisent les évaluations du registre pour l’étude et la méthode du périmètre, sans nouveau calcul local.

**Avant la migration 111** — un renommage pouvait modifier l’ordre et donc les numéros affichés. L’intitulé enregistré a bien été retrouvé après redémarrage. La recette ne démontre pas la stabilité des repères.

**Corrigé le 25 décembre 2026** — le numéro affiché « S » suivi du repère vient de la colonne `repere` attribuée par le serveur dans la transaction de la fiche, par étude et par type, jamais réutilisée ([ADR 0122](../../adr/0122-reperes-enregistres-des-scenarios-ebios.md), migration `111`). [modele.ts](../../../apps/web/src/grc/ebios-visuel/modele.ts) fournit `numeroScenario` et `teinteScenario`, seule source du numéro et de la couleur pour la carte, les ateliers et la synthèse ; l’ordre d’affichage reste alphabétique.
