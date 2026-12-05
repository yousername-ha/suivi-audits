# ADR 0118 — Scénarios EBIOS RM dans la carte des risques

- Statut : acceptée (décisions du RSSI du 03/12/2026, relayées par la session « Projet audit_suivi Coeur », règle 9
  d'AGENTS) ; lots 1 (données) et 2 (saisie dans les fiches) réalisés ; lot 3 (vue « Scénarios ») réalisé dans la
  refonte Verre, selon le dessin validé par le RSSI (décision 10).
- Date : 2026-12-03
- Numéro : 0118, attribué par la session « Projet audit_suivi Coeur » (`session_01ES6jrfuR1tD6Az1XDgAnS3`). **Aucune
  migration** : le numéro de migration `109` n'est pas consommé.
- **Complète** l'[ADR 0027](0027-risques-ebios-rm-iso27005.md) (étude EBIOS RM par ateliers d'objets typés) ; porteur
  selon l'[ADR 0111](0111-taches-d-une-action-et-avancement.md) (responsable d'affichage) et l'[ADR 0092](0092-refonte-des-droits-pyramide-des-perimetres.md)
  (droits) ; interface sous la CSP stricte de l'[ADR 0006](0006-front-react-mantine-csp-stricte.md).

## Contexte

La carte des risques doit recevoir une vue « Scénarios » qui montre, pour chaque scénario de l'étude, son mode opératoire
étape par étape (Connaître, Rentrer, Trouver, Exploiter), les mesures qui coupent le chemin à chaque étape, les mesures de
protection qui jouent après l'événement redouté, l'état et l'échéance de ces mesures, et le risque qui en découle. Les
objets de l'étude existent déjà (`grc_objects`, ADR 0027) mais le mode opératoire n'est qu'un texte libre
(`attackSequence`, `attackPath`), une mesure de sécurité (`measure`, module Audit) n'a pas de schéma, ni état de mise en
œuvre ni échéance, et une étude n'a pas de date d'évaluation ni de prochaine revue. Les lots 1 et 2 préparent les
données et leur saisie dans les fiches ; la vue elle-même (lot 3) viendra sur une autre branche.

## Décision

1. **Champs facultatifs dans le JSON des fiches** (`grc_objects.data`), validés par zod (`packages/shared`), rétrocompatibles :
   une fiche antérieure reste valide et reçoit des valeurs vides. Les textes libres `attackPath` (scénario stratégique) et
   `attackSequence` (scénario opérationnel) sont conservés tels quels. Aucune migration SQL, aucune reprise de données
   (consigne du 14/11/2026).
2. **Mode opératoire structuré du scénario opérationnel** (`OperationalScenarioData`, `packages/shared/src/risques.ts`) :
   - `knowStep`, `enterStep`, `findStep`, `exploitStep` : libellé de l'étape Connaître, Rentrer, Trouver, Exploiter ; une
     ligne (caractères de contrôle et espaces superflus retirés), 200 caractères au plus, vide par défaut ;
   - `knowMeasureRefs`, `enterMeasureRefs`, `findMeasureRefs`, `exploitMeasureRefs` (prévention : la mesure coupe le chemin
     à cette étape) et `protectionMeasureRefs` (protection, après l'événement redouté) : listes de références d'au plus
     **50** éléments, sans doublon dans une même liste, vers des fiches `object:measure` **seulement** (ni DdA, ni exigence,
     ni fiche historique) ; une même mesure peut couper plusieurs étapes ;
   - une liste d'étape non vide exige le libellé de son étape : sinon 422 « Décrivez l'étape « Connaître » avant d'y
     rattacher des mesures. » ;
   - `PHASES_MODE_OPERATOIRE` donne l'ordre, les libellés et les champs des quatre phases ; `etapesModeOperatoire` en
     résume les étapes saisies et le nombre de mesures.
   Les cinq listes sont déclarées dans `RISK_REF_KINDS` et `CHAMPS_REF_RISQUES` (`packages/shared/src/grc.ts`) : la
   résolution, le contrôle du type de cible, le droit de lecture de la mesure, les liens dans les deux sens, le graphe de
   la carte des risques et le formulaire générique les prennent en charge sans code propre.
3. **Mesure** (`MeasureData`, `packages/shared/src/pilotage.ts`, ajoutée à `PILOTAGE_SCHEMAS`) : champs existants
   conservés (`category`, `implementation`, `verification`, et tout autre champ par `passthrough`), plus
   `implementationState` (`''`, `in_place` « En place », `in_progress` « En cours », `planned` « Prévue »), `dueAt` (date
   AAAA-MM-JJ ou vide) et `responsable` (porteur : `ResponsableRef`, personne, groupe ou fonction, comme les actions et les
   tâches de l'ADR 0111 ; une personne reste portée par `ownerId`). Le serveur (`normalize`, `apps/api/src/grc/core.ts`)
   impose une seule désignation et contrôle une désignation nouvelle ou changée (compte actif, groupe ou fonction
   existants et peuplés) ; une désignation déjà enregistrée ne bloque pas la mise à jour. Le porteur est un **simple
   affichage** : une mesure n'appartient à aucun registre, son accès suit le périmètre et le module Audit, jamais la
   désignation ; une personne désignée doit déjà accéder au périmètre (règle existante de `ownerId`).
4. **Étude** (`RiskStudyData`) : `assessedAt` (« Évaluée le ») et `reviewAt` (« Prochaine revue »), dates facultatives ;
   une revue antérieure à l'évaluation est refusée (422).
5. **Échéance affichée d'une mesure** : son champ propre ; s'il est vide, la future vue affichera celle de l'action liée
   ouverte la plus proche, présentée « d'après l'action ». Rien n'est recopié dans la mesure. La fonction pure
   `echeanceMesure` (`packages/shared/src/pilotage.ts`) fait ce choix : la mesure d'abord, sinon la plus ancienne
   échéance des actions ouvertes (une échéance dépassée reste donc affichée), dates comparées au jour, choix stable à
   échéance égale.
6. **Ligne de la future vue** : une ligne est un scénario **opérationnel**. Un scénario stratégique sans scénario
   opérationnel apparaîtra « mode opératoire à décrire » ; un scénario sans risque lié apparaîtra « non apprécié ». (Rien à
   coder dans les lots 1 et 2.)
7. **Droits.** Étapes et rattachements : `pilotage:modifier` sur le scénario, plus le droit de lire chaque mesure
   rattachée (résolution existante : `audit:lire`, même périmètre). État, échéance et porteur d'une mesure :
   `audit:modifier`. Dates de l'étude : `pilotage:modifier`. L'assistant (`lire_element`) masque `responsable` comme il
   masque `ownerId` : seul le fait qu'un responsable est désigné est transmis.
8. **Saisie (lot 2).** Formulaire générique des fiches (`PILOTAGE_FIELDS`, `RecordEditor`) :
   - mesure : « État » (liste), « Échéance » (date), « Porteur » (sélecteur typé des actions, `SelecteurResponsableTypé`,
     qui remplace le choix d'une seule personne), avec l'aide « la désignation n'ouvre l'accès à la mesure à personne » ;
   - étude : « Évaluée le », « Prochaine revue » ;
   - scénario opérationnel, après la séquence d'attaque, groupe « Mode opératoire structuré » : pour chaque phase
     « 1 · Connaître »… (champ d'une ligne avec son aide), puis « Mesures qui coupent l'étape « Connaître » »… (liste de
     mesures), enfin « Mesures de protection (après l'événement) ». Les libellés des listes nomment leur étape pour rester
     distincts à la lecture d'écran.
   - atelier 4 de l'étude (`Ebios.tsx`) : sous la synthèse d'un scénario opérationnel, liste sobre des étapes saisies avec
     le nombre de mesures (« 2 · Rentrer Hameçonnage… (2 mesures) », « Protection (1 mesure) ») ; en-tête de l'étude
     « Évaluée le … · Prochaine revue le … » (ou « Évaluation non datée », « Prochaine revue non planifiée »). Textes de
     14 px (`sm`) au moins, graisse 500 à 700, classes `champs-groupe` et `texte-*` de la charte
     (`packages/ui/src/neon-fiches-sobres.css`), aucun style en ligne ni prop de style responsive.
9. **Import et export.** Le format historique (schéma 15) est inchangé : il ne porte aucun objet EBIOS. L'export JSON de la
   carte des risques reprend la projection du serveur (nœuds avec leurs données, arêtes déduites des champs de liaison) :
   les nouveaux champs et liens y figurent sans code propre. Aucune dépendance, aucune destination Internet.
10. **Vue « Scénarios » (lot 3, refonte Verre).** Troisième représentation de la carte des risques, affichée sous le style
   « Verre » seulement (`apps/web/src/grc/ScenariosRisques.tsx`, logique pure `scenarios-risques.ts`, feuille
   `packages/ui/src/verre-scenarios.css`), selon le dessin validé par le RSSI :
   - lecture unique `GET /api/grc/:smsi/risk-studies/:id/scenarios` (`apps/api/src/grc/scenarios-carte.ts`, schéma
     `ScenariosEtudeOut` de `packages/shared/src/scenarios-carte.ts`, déclarée dans le document OpenAPI), droit
     `pilotage:lire`, étude lue par le contrôle d'accès d'un objet ; fiches de l'étude, risques liés, mesures, liens et
     actions filtrés par la porte de lecture (ADR 0083) : une fiche illisible est absente, une mesure illisible n'est ni
     montrée ni comptée, une action illisible (registre restreint) ne donne pas d'échéance ;
   - une ligne par scénario opérationnel (décision 6), plus une ligne « mode opératoire à décrire » par scénario
     stratégique sans scénario opérationnel ; tri par niveau résiduel décroissant (le risque lié le plus fort), lignes non
     appréciées puis stratégiques en dernier ;
   - cotation brute : gravité du scénario stratégique et vraisemblance du scénario opérationnel, libellés des échelles de
     l'application ; niveaux brut et résiduel : évaluation retenue du risque lié (approuvée, sinon la plus récente) ;
   - mesures d'une ligne : ensemble distinct des mesures lisibles citées par les étapes et la protection, le même pour
     « N en place sur M » et pour le détail ; une étape est tracée en pointillés quand aucune de ses mesures n'est
     « En place » ; échéance du « Reste à faire » par `echeanceMesure` (décision 5) ;
   - seule la recherche de la carte s'applique ; les autres filtres de la carte, propres aux risques, sont signalés comme
     sans effet sur la vue ; la bascule Brut/Résiduel de la matrice n'y figure pas (la vue montre les deux niveaux).
   Le signalement « hors chemin » (Conséquences) ne figure pas dans le dessin validé : il n'est pas réalisé dans ce lot.

## Options écartées

- **Nouvelles tables** (étapes, rattachements étape-mesure) : une migration et un second modèle de droits pour des
  données qui tiennent dans la fiche ; les références typées existantes donnent déjà contrôle de cible, droits, liens et
  graphe.
- **Tableau d'étapes imbriqué** (`steps: [{ phase, libelle, mesures }]`) : les champs de liaison typés sont des champs de
  premier niveau ; un tableau imbriqué aurait demandé un parcours propre dans la résolution, les liens, le graphe et le
  formulaire générique. Quatre phases fixes se nomment mieux en champs.
- **Étapes sur le scénario stratégique** : le mode opératoire et les biens supports relèvent de l'atelier 4 ; le chemin
  d'attaque stratégique reste un texte libre.
- **Prévention ou protection comme attribut de la mesure** : une même mesure peut couper une étape d'un scénario et
  protéger dans un autre ; le rôle tient au rattachement, pas à la mesure.
- **État déduit de la déclaration d'applicabilité** (niveau « Total », « Partiel »…) : la DdA porte l'applicabilité d'une
  exigence, pas l'avancement d'une mesure ; la déduction aurait été implicite et fausse dès qu'une mesure couvre plusieurs
  exigences.
- **Échéance portée seulement par l'action** : une mesure sans action n'aurait aucune échéance, et une recopie de
  l'échéance de l'action se désynchroniserait ; la mesure porte la sienne, l'action ne sert que de repli à l'affichage.

## Conséquences

- **Double saisie assumée** : `treatment.measureRefs` (mesures d'un traitement, atelier 5) et les rattachements du mode
  opératoire sont saisis séparément. La vue future signalera « hors chemin » une mesure d'un traitement qui ne coupe
  aucune étape du scénario traité.
- Une fiche de mesure ou d'étude enregistrée après ce changement reçoit les nouveaux champs vides ; le rapport imprimable
  d'une rubrique reprend « État » et « Échéance » (le porteur, objet, n'y est pas écrit, comme les autres références).
- Le message d'erreur d'un champ de porteur se libelle « Porteur » (premier libellé de la clé `responsable` dans le
  formulaire générique).
- Tests : schémas, bornes, nettoyage, étape vide avec mesures, doublons, cibles, états, dates d'étude, échéance affichée
  (`packages/shared/test/scenarios-ebios.test.ts`) ; cible DdA refusée, droits `audit:modifier` et lecture de la mesure,
  porteur sans effet d'accès, `If-Match`, liens et carte des risques, masquage de l'assistant
  (`apps/api/test/scenarios-ebios.test.ts`) ; champs rendus, groupe, atelier 4 et en-tête d'étude
  (`apps/web/test/scenarios-ebios-saisie.test.ts`).
