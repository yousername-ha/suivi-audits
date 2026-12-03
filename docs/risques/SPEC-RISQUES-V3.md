# Gestion des risques — refonte (lot U3)

Date : 2026-10-11 (Europe/Paris). Branche `claude-suivi-smsi`. Constat de départ : [audit L1](../unification/L1-AUDIT-ET-CORRESPONDANCE.md),
§ 6. Décisions : [ADR 0027](../adr/0027-risques-ebios-rm-iso27005.md). Exigences : `RISK-01` à `RISK-10`
([backlog](../archive/BACKLOG-FONCTIONNEL.md), section 9).

> **Aucune conformité n'est revendiquée.** L'application outille une démarche *inspirée* d'EBIOS Risk Manager (guide
> de l'ANSSI) et un processus *inspiré* de l'ISO/IEC 27005. Les libellés reprennent le vocabulaire courant des
> méthodes, sans reproduire de texte normatif. Les échelles, les seuils et les critères d'acceptation sont ceux que
> l'organisation publie dans sa méthode (versions immuables existantes).

## 1. Principes

- **Deux démarches distinctes, un registre commun.** Une étude EBIOS RM est un objet à part entière, organisé en
  cinq ateliers dont chaque élément est un objet typé et relié. Le processus ISO/IEC 27005 s'applique fiche par fiche
  dans le registre. Les risques issus d'une étude rejoignent le registre avec leur filiation.
- **Réutiliser l'existant** : objets GRC (`grc_objects`), versions, liens (`grc_links`), méthodes publiées
  (`grc_method_versions`), appréciations immuables (`grc_risk_evaluations`), décisions immuables
  (`pilotage_decisions`), tâches et actions. Aucune table nouvelle n'est nécessaire : les nouveaux types sont des
  valeurs de `grc_objects.kind`, validées par le serveur (schémas zod).
- **Références typées.** Chaque champ de liaison déclare les types d'objets acceptés ; le serveur les vérifie
  (type, périmètre, droit de lecture). L'interface ne propose que ces types.
- **Une action terminée ne modifie jamais un risque** : la réévaluation reste explicite (règle existante).

## 2. Étude EBIOS RM (`risk_study`)

| Atelier | Objets (type) | Champs principaux | Calcul affiché |
|---|---|---|---|
| 1. Cadrage et socle de sécurité | `risk_study` (objet, périmètre, participants, période) ; `business_asset` (valeur métier) ; `support_asset` (bien support) ; `feared_event` (événement redouté) ; socle : écarts au référentiel | valeur métier : nature, responsable, processus ; bien support : valeurs métier soutenues ; événement redouté : valeur métier, impacts, **gravité** (échelle publiée) | gravité maximale par valeur métier |
| 2. Sources de risque | `risk_source` ; `sr_ov` (couple source de risque / objectif visé) | motivation, ressources, activité (1 à 4), **retenu** et justification | couples retenus |
| 3. Scénarios stratégiques | `ecosystem_party` (partie prenante) ; `strategic_scenario` | partie prenante : dépendance, pénétration, maturité, confiance (1 à 4) ; scénario : couple SR/OV, événements redoutés, parties prenantes du chemin d'attaque, **gravité** | indice de menace d'une partie prenante = (dépendance × pénétration) / (maturité × confiance), présenté comme aide à la décision ; gravité proposée = maximum des événements redoutés liés |
| 4. Scénarios opérationnels | `operational_scenario` | scénario stratégique, biens supports visés, mode opératoire (texte libre, et mode opératoire structuré de l'ADR 0118 : étapes Connaître, Rentrer, Trouver, Exploiter, mesures qui coupent chaque étape, mesures de protection), **vraisemblance** (échelle publiée) | étapes saisies et nombre de mesures par étape |
| 5. Traitement | `treatment` (mesure de traitement) ; risques du registre ; actions | stratégie, mesures (mesures et DdA), risques résiduels, plan d'amélioration continue (actions) | matrice gravité × vraisemblance des risques de l'étude |

Chaque atelier a un statut (brouillon, revu, validé). La **validation d'un atelier** est une décision immuable
(`pilotage_decisions`, opération `step_validation`), exige `pilotage:administrer` et une justification. Une étude
liste ses objets par atelier ; « Créer le risque » sur un scénario opérationnel crée une fiche du registre reliée à
l'étude, au scénario stratégique, au couple SR/OV et aux événements redoutés.

### Scénarios dans la carte des risques (ADR 0118, 03/12/2026)

Décisions : [ADR 0118](../adr/0118-scenarios-ebios-dans-la-carte-des-risques.md). Champs facultatifs du JSON des fiches,
sans migration ni reprise :

- **Scénario opérationnel** : `knowStep`, `enterStep`, `findStep`, `exploitStep` (une ligne, 200 caractères au plus) ;
  `knowMeasureRefs`, `enterMeasureRefs`, `findMeasureRefs`, `exploitMeasureRefs` (prévention) et `protectionMeasureRefs`
  (protection, après l'événement redouté) : 50 mesures au plus par liste, sans doublon, cibles `object:measure` seulement ;
  une liste d'étape non vide exige le libellé de l'étape (422). Ordre et libellés : `PHASES_MODE_OPERATOIRE`.
- **Mesure** (module Audit) : `implementationState` (En place, En cours, Prévue), `dueAt`, `responsable` (porteur :
  personne, groupe ou fonction ; simple affichage, aucun accès ouvert). Échéance affichée : celle de la mesure, sinon celle
  de l'action ouverte liée la plus proche, « d'après l'action », sans recopie (`echeanceMesure`).
- **Étude** : `assessedAt` (« Évaluée le ») et `reviewAt` (« Prochaine revue »), la revue ne précède pas l'évaluation.
- **Vue « Scénarios »** (lot 3, à venir) : une ligne par scénario opérationnel ; un scénario stratégique sans scénario
  opérationnel est « mode opératoire à décrire », un scénario sans risque lié « non apprécié » ; une mesure d'un traitement
  qui ne coupe aucune étape du scénario traité sera signalée « hors chemin ».

## 3. Processus ISO/IEC 27005 (fiche de risque du registre)

| Activité | Champs |
|---|---|
| Identification | actifs ou processus concernés (références), menace, vulnérabilité, conséquences |
| Analyse | vraisemblance, impacts par dimension (disponibilité, intégrité, confidentialité, traçabilité, et dimensions de la méthode publiée) — appréciation existante (brut, résiduel) |
| Évaluation | comparaison au critère d'acceptation publié (niveau calculé par la méthode) |
| Traitement | option (réduire, accepter, transférer, éviter), plans de traitement (`treatment`) reliés aux mesures et aux actions |
| Acceptation | **décision formelle immuable** : responsable, date, conditions, échéance de revue (opération `risk_acceptance`) |
| Surveillance | date de prochaine revue ; rappel existant (tâches) ; historique des appréciations |

Une fiche dont l'option est « accepter » est signalée **non acceptée** tant qu'aucune décision d'acceptation
valide n'existe ; une acceptation échue (date de revue dépassée) est signalée.

## 4. Registre commun

Colonnes : code, intitulé, démarche (EBIOS RM, ISO/IEC 27005, autre), niveau brut et résiduel (dernière appréciation
validée), responsable, option de traitement, état d'acceptation, prochaine revue. Filtres serveur (démarche, niveau,
option, acceptation, retard). La carte des risques existante reste la vue graphique.

Risques historiques : les scénarios IA (`ai.evals`) et les risques des comités (`reviews[].cs.risks`) restent dans
l'outil historique ; le registre les **référence en lecture** (lien vers leur source) sans les copier.

## 5. Droits et sécurité

Lecture `pilotage:lire`, modification `pilotage:modifier`, validation d'atelier et acceptation `pilotage:administrer`,
création d'actions `ecarts:modifier`. Rattacher une mesure à une étape exige aussi de pouvoir la lire (`audit:lire`) ; son
état, son échéance et son porteur relèvent de `audit:modifier` (ADR 0118). Contrôles serveur à chaque requête, périmètres respectés, références typées
vérifiées, décisions immuables et idempotentes, journal d'audit. Aucune exécution de règle fournie par l'utilisateur.

## 6. Tests attendus

Vitest `packages/shared` : schémas, indice de menace, gravité proposée, état d'acceptation. Vitest `apps/api` :
création par atelier, références typées refusées (mauvais type, autre périmètre, droit manquant), validation d'atelier
et acceptation réservées à `pilotage:administrer`, décision immuable, aucune réévaluation automatique, absence de fuite
entre périmètres. Playwright : parcours étude EBIOS RM (ateliers 1 à 5 jusqu'au risque du registre) et parcours
ISO/IEC 27005 (identification → acceptation formelle), téléphone et ordinateur, aucune violation de CSP.

## 7. Limites assumées

- Pas de bibliothèque de menaces, de vulnérabilités ou de scénarios préremplie : aucune source sous licence n'est
  reproduite.
- Les échelles par défaut sont celles des modèles de méthode existants ; l'organisation publie les siennes.
- MÉHARI reste un modèle configurable sans barèmes ni services de sécurité.
