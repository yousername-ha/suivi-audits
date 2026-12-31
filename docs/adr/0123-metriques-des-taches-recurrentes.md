# ADR 0123 — Métriques des tâches récurrentes

- Statut : proposée. Le besoin vient du RSSI (30/12/2026). Le point 4 (droits) applique les deux rôles qu'il a rappelés le
  31/12/2026, pilote et contributeur.
- Date : 2026-12-30
- Numéro : 0123 ; migration `112`.
- **Complète** les validations d'occurrences (migration `030`) et les objectifs et indicateurs du Pilotage.

## Contexte

Une tâche récurrente comme « Vérifier les vulnérabilités Defender » produit des chiffres (vulnérabilités de l'organisation,
exploitables, critiques) qu'il fallait ensuite recopier dans les indicateurs. Le RSSI demande qu'ils soient saisis au moment
de valider la tâche et qu'ils alimentent les KPI, les tableaux de bord et les objectifs.

## Décision

1. **Une métrique est un indicateur existant.** La série porte `indicateurs`, liste d'au plus 20 identifiants
   d'indicateurs de son périmètre. Aucune seconde notion de métrique : objectifs, synthèse et tableaux de bord lisent déjà
   les indicateurs. Un indicateur calculé par l'application ne s'associe pas.
2. **Saisie exigée pour « Réalisée » seulement.** « Non réalisée » et « Non applicable » n'en demandent aucune. Un nombre est
   exigé si la cible utilise ≤ ou ≥ ; « 1 250 » vaut 1250 et un nombre suivi de texte est refusé.
3. **Une transaction.** La validation et toutes ses mesures s'enregistrent ensemble ou pas du tout. Le journal immuable garde
   le nom et la valeur (`occurrence_validations.mesures`). La mesure porte l'identifiant de l'occurrence : rouvrir puis
   revalider remplace la valeur et conserve sa date, sans ajouter de point à la courbe.
4. **Droits.** Le pilote du périmètre choisit les métriques d'une tâche (il faut pouvoir modifier le module Pilotage et écrire
   dans le périmètre). Le contributeur, personne ou groupe ajouté sur la tâche récurrente ou sur son registre (ADR 0092), les
   remplit en validant : il n'écrit que dans les indicateurs associés à la tâche et ne change pas leur liste, même sur une
   tâche qu'il a créée. Preuves : `apps/api/test/metriques-roles.test.ts`.
5. **L'attribution se fait sur la tâche.** Demande du RSSI (31/12/2026) : s'aligner sur Tenacy, où le responsable (personne
   ou groupe) est porté par la tâche récurrente et non par chaque période. Changer « Attribuer à » sur la tâche change donc le
   responsable de toutes ses occurrences pas encore validées, y compris celles réattribuées une par une ; l'ancien
   responsable n'y accède plus. Une occurrence validée garde le sien. Un rôle attribué sur la tâche (« Droits sur cet
   élément ») vaut aussi pour ses occurrences, tant qu'il est en place. L'aide de Tenacy ne décrit pas l'effet d'un
   changement de responsable : cette règle est déduite de son modèle.
6. **Suppression.** Supprimer un indicateur (ou son objectif) le retire des séries, car son identifiant peut resservir.
   Module Pilotage désactivé : aucune métrique n'est demandée.

## Limites

- BUG-028, antérieur : une cible de 1 est lue comme 100 %, donc une valeur 3 y devient 3 %. Pour compter des vulnérabilités,
  choisir une cible de 0 ou supérieure à 1.
- Changer l'état d'une occurrence dans sa fiche d'action, sans passer par la validation, ne demande pas les métriques.
- Une occurrence rouverte puis déclarée « Non réalisée » garde sa mesure précédente dans l'indicateur ; elle se supprime dans
  la fiche de l'indicateur.
