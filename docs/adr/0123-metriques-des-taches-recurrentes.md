# ADR 0123 — Métriques des tâches récurrentes

- Statut : proposée. Le besoin vient du RSSI (30/12/2026). Le point 1 est sa décision du 31/12/2026 : séparer la métrique de
  l'indicateur. Le point 5 (droits) applique les deux rôles qu'il a rappelés le même jour, pilote et contributeur.
- Date : 2026-12-30
- Numéro : 0123 ; migration `112`.
- **Complète** les validations d'occurrences (migration `030`) et les objectifs et indicateurs du Pilotage.

## Contexte

Une tâche récurrente comme « Vérifier les vulnérabilités Defender » produit des chiffres (vulnérabilités de l'organisation,
exploitables, critiques) qu'il fallait ensuite recopier dans les indicateurs. Le RSSI demande qu'ils soient saisis au moment
de valider la tâche et qu'ils alimentent les KPI, les tableaux de bord et les objectifs.

## Décision

1. **Trois notions séparées** (décision du RSSI, 31/12/2026).
   - La **métrique** est un chiffre brut du périmètre : un nom et une unité facultative, rien d'autre. Seule, elle n'est ni
     bonne ni mauvaise.
   - La **tâche récurrente** choisit les métriques à relever (`metriques`, 20 au plus).
   - L'**indicateur** porte la formule, l'unité du résultat et la cible.
   La première version de cette décision faisait de la métrique un indicateur existant : un total qui ne sert qu'au calcul
   serait alors apparu parmi les indicateurs, avec une « cible à définir ». Elle n'a pas été publiée.
2. **Saisie exigée pour « Réalisée » seulement.** « Non réalisée » et « Non applicable » n'en demandent aucune. Une valeur est
   un nombre, avec ou sans son unité ; « 1 250 » vaut 1250 et un nombre suivi d'un autre texte est refusé.
3. **Une transaction.** La validation, les relevés et le recalcul des indicateurs s'enregistrent ensemble ou pas du tout. Un
   relevé porte la date de l'échéance, pas celle de la saisie. Rouvrir puis revalider remplace le relevé sans ajouter de
   point ; revalider en « Non réalisée » le retire. Le journal immuable garde le nom et la valeur
   (`occurrence_validations.mesures`).
4. **Formule.** Nombres, métriques, `+ - * / ( )`. Une métrique y est enregistrée par son identifiant : la renommer ne casse
   rien. L'indicateur a un point par date d'échéance où toutes ses métriques ont un relevé ; une division par zéro n'en
   donne pas. Le serveur inscrit ces points dans les mesures de l'indicateur : objectifs, synthèse, exports et tableaux de
   bord les lisent sans règle nouvelle. Une valeur calculée ne se saisit ni ne se supprime à la main ; les mesures saisies
   avant la formule sont gardées. L'unité du résultat est proposée et modifiable. Additionner deux unités différentes est
   signalé, sans être bloqué. Un indicateur sans formule se saisit à la main, comme avant.
5. **Droits.** Le pilote du périmètre crée les métriques et choisit celles d'une tâche (il faut pouvoir modifier le module Pilotage et écrire
   dans le périmètre). Le contributeur, personne ou groupe ajouté sur la tâche récurrente ou sur son registre (ADR 0092), les
   remplit en validant : il n'écrit que les métriques associées à la tâche et ne change pas leur liste, même sur une
   tâche qu'il a créée. Preuves : `apps/api/test/metriques-roles.test.ts`.
6. **L'attribution se fait sur la tâche.** Demande du RSSI (31/12/2026) : s'aligner sur Tenacy, où le responsable (personne
   ou groupe) est porté par la tâche récurrente et non par chaque période. Changer « Attribuer à » sur la tâche change donc le
   responsable de toutes ses occurrences pas encore validées, y compris celles réattribuées une par une ; l'ancien
   responsable n'y accède plus. Une occurrence validée garde le sien. Un rôle attribué sur la tâche (« Droits sur cet
   élément ») vaut aussi pour ses occurrences, tant qu'il est en place. L'aide de Tenacy ne décrit pas l'effet d'un
   changement de responsable : cette règle est déduite de son modèle.
7. **Suppression.** Une métrique utilisée par un indicateur ne se supprime pas : il perdrait ses valeurs. Sinon, elle part
   avec ses relevés et quitte les tâches ; le journal des validations garde les siennes. Module Pilotage désactivé : aucune
   métrique n'est demandée.
8. **Affichage**, repris du prototype validé par le RSSI (31/12/2026). La validation montre une tuile par métrique (valeur,
   écart, cible, courbe) et l'effet sur les indicateurs avant d'enregistrer. La page « Métriques » du Pilotage les liste,
   avec leurs actions. Un clic sur une métrique ouvre son évolution. Les courbes partent de zéro, sauf des pourcentages
   resserrés ; le rouge commence exactement au seuil. Un pic isolé (plus de 4 fois le niveau habituel et la cible) sort de
   l'échelle et porte sa valeur. La cible montrée pour une métrique est celle de l'indicateur dont la formule est cette
   seule métrique ; sans lui, aucun seuil. Elle est lue par la personne qui valide, avec les relevés précédents.
9. **Cible modifiée (choix provisoire, à confirmer par le RSSI).** Les mesures passées restent jugées avec la cible en
   vigueur à leur date ; la dernière mesure et l'état de l'indicateur suivent la nouvelle. L'indicateur garde les cibles
   remplacées (`ciblesPassees`), sauf si sa formule ou son unité change. Cela ne sert qu'aux courbes. Pour juger tout le
   passé avec la cible actuelle, une seule fonction est à changer : `cibleALaDate` (`packages/shared/src/metriques.ts`).

## Limites

- Une formule qui réunit des métriques de tâches différentes n'a de valeur qu'aux dates où leurs échéances coïncident. Le
  RSSI n'a pas demandé de regroupement par mois ou par site : il n'est pas ajouté.
- Changer l'unité d'une métrique ne convertit pas les relevés déjà saisis.
- Changer l'état d'une occurrence dans sa fiche d'action, sans passer par la validation, ne demande pas les métriques.
- BUG-028 (une cible de 1 lue comme 100 %) reste ouvert pour les indicateurs saisis à la main ; il ne touche pas les
  indicateurs à formule, qui portent leur unité.
