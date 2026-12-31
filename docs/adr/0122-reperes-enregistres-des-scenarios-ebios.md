# ADR 0122 — Repères enregistrés des scénarios EBIOS RM

- Statut : acceptée (décision du RSSI du 23/12/2026, « Numéro enregistré », relayée par la session principale, règle 9
  d'AGENTS).
- Date : 2026-12-25
- Numéro : 0122 ; migration `111`.
- **Complète** l'[ADR 0027](0027-risques-ebios-rm-iso27005.md) (étude EBIOS RM par ateliers d'objets typés) et
  l'[ADR 0118](0118-scenarios-ebios-dans-la-carte-des-risques.md) (carte des scénarios) ; concurrence selon
  l'[ADR 0004](0004-concurrence-par-enregistrement.md) ; interface sous la CSP stricte de
  l'[ADR 0006](0006-front-react-mantine-csp-stricte.md), style unique de l'[ADR 0121](0121-verre-style-unique.md).

## Contexte

Les repères « S1, S2… » des scénarios opérationnels ne sont enregistrés nulle part : chaque vue (carte de l'atelier 4,
matrice de l'atelier 5, synthèse) les recalcule comme la position du scénario dans une liste triée par nom
(`apps/web/src/grc/ebios-visuel/modele.ts`). Renommer un scénario change donc son numéro et celui des suivants, et la recette
du 22/12/2026 l'a reproduit (dossier `docs/refonte-verre/implementation-interface-2026-12-23/`). Une fiche (`grc_objects`)
n'a aucune référence métier immuable : seulement son identifiant technique et sa date de création. Le RSSI a retenu le
23/12/2026 un **numéro enregistré** : attribué une fois par le serveur, par étude, jamais réutilisé, qui résiste au
renommage, au tri, à l'ajout, à la suppression, au rechargement et au changement de navigateur ; ni dérivé de la date ou du
nom, ni tenu par un cache du navigateur.

## Décision

1. **Donnée.** Deux colonnes nouvelles de `grc_objects` : `repere` (entier strictement positif) et `repere_etude_id`
   (étude dans laquelle ce numéro a été attribué, clé étrangère vers `grc_objects`), nulles ensemble ou renseignées ensemble.
   Elles sont exposées dans toutes les lectures d'objet (`GrcObject.repere`) et dans la vue d'étude
   `GET /api/grc/:smsi/risk-studies/:id` (`repere` de chaque objet). Une table `grc_reperes_etudes` (étude, type, dernier
   numéro attribué) tient le compteur.
2. **Types concernés** : scénarios stratégiques (`strategic_scenario`) et opérationnels (`operational_scenario`), chacun
   avec sa propre suite dans l'étude. Les autres objets d'une étude (valeurs métier, biens supports, événements redoutés,
   sources, couples, parties prenantes, risques, traitements) ne sont pas numérotés aujourd'hui : aucune vue ne leur
   attribue de repère, rien n'est donc à stabiliser. Le même mécanisme s'étendra à un autre type par une liste
   (`TYPES_REPERE`, `packages/shared`) et un nouvel ajout à la contrainte de la table, si un repère y est un jour montré.
   Le numéro visible reste « S » suivi du repère pour un scénario opérationnel, comme aujourd'hui ; le repère d'un
   scénario stratégique est enregistré et lu, sans changement d'affichage pour l'instant.
3. **Unicité** par étude et par type : index unique partiel `(repere_etude_id, kind, repere)`, en plus du compteur.
4. **Attribution par le serveur seul**, dans la transaction qui écrit la fiche (`Grc.insert` et `Grc.write`, chemins de
   toutes les créations et modifications, démonstration et jeu de test compris, qui passent par l'API publique) :
   - à la création d'un scénario rattaché à une étude (`data.studyRef`) ;
   - à la première modification qui le rattache à une étude, s'il a été créé sans étude ;
   - à la modification qui le rattache à **une autre** étude : il reçoit le numéro suivant de cette étude ; son ancien
     numéro reste consommé dans la première. Détaché (étude vidée), il garde son repère ; rattaché de nouveau à la même
     étude, il le retrouve.
   Le client ne peut ni imposer ni modifier le repère : le corps d'une fiche (`GrcObjectBody`) est strict et refuse un
   champ `repere` (422, erreur de validation) ; une clé `repere` glissée dans `data` reste une donnée libre de la fiche, jamais lue comme
   repère. Il n'existe ni import, ni copie, ni duplication d'étude ou de scénario (voir 9).
5. **Pas de faux conflit de version.** Le repère est posé par la même instruction que l'écriture de la fiche (création, ou
   modification qui incrémente déjà la version) : aucune écriture supplémentaire, aucune version de plus. La reprise (8)
   ne touche ni `version` ni `updated_at` : aucun `If-Match` en cours ne devient obsolète et aucun atelier validé ne
   passe « à revoir ».
6. **Non-réutilisation.** Le compteur ne décroît jamais : un scénario archivé (la suppression de l'interface est un
   archivage) garde son repère, et le numéro suivant de l'étude est toujours supérieur au plus grand numéro attribué. Un
   scénario archivé n'est jamais renuméroté.
7. **Créations concurrentes.** Le numéro sort d'un `INSERT … ON CONFLICT (etude, type) DO UPDATE SET dernier = dernier + 1
   RETURNING dernier` dans la transaction de la fiche : sous l'isolement par défaut (lecture validée, `Db.tx`), la ligne du
   compteur est verrouillée jusqu'à la fin de la transaction, une deuxième création attend puis reçoit le numéro suivant ;
   une transaction annulée rend sa ligne sans consommer de numéro. Même principe que le compteur des séries récurrentes
   (`grc_series.next_index`, verrou de ligne) ; l'index unique de 3 rejette tout doublon restant.
8. **Reprise des études existantes** (exception à la consigne du 14/11/2026 décidée par le RSSI : sans elle, une étude
   existante n'aurait aucun repère). La migration `111` numérote, dans chaque étude et pour chaque type, les scénarios
   **non archivés** dans l'ordre alphabétique de leur nom (collation française ICU `fr-x-icu` si le serveur la fournit,
   celle de la base sinon), à égalité par identifiant : c'est l'ordre que montrent aujourd'hui la carte, la matrice et la
   synthèse (`localeCompare(…, 'fr')`, la lecture triant à égalité par identifiant), donc les numéros visibles ne changent
   pas au moment de la mise à jour. Les scénarios archivés ne sont pas numérotés (aucune vue ne les montre). Le compteur
   repart du plus grand numéro repris. La migration est déterministe et rejouable sans effet (colonnes et table `IF NOT
   EXISTS`, seuls les scénarios encore sans repère sont numérotés, à la suite des numéros déjà attribués ; compteur porté
   au maximum, jamais abaissé). Elle n'écrit pas dans l'historique immuable des versions (`grc_object_versions`) : les
   versions suivantes contiendront le repère.
9. **Cas limites.**
   - Renommage, tri, ajout, rechargement, autre navigateur : le repère est relu du serveur, inchangé.
   - Homonymie : deux scénarios de même nom ont deux repères distincts.
   - Suppression (archivage) : le numéro n'est pas réattribué.
   - Changement de périmètre : une étude et ses scénarios restent dans leur périmètre (`smsi_id` immuable, aucun
     déplacement d'objet EBIOS) ; changer de périmètre dans l'écran montre les études de l'autre périmètre avec leurs
     propres repères.
   - Duplication d'étude, copie entre périmètres, import et export : n'existent pas pour les objets EBIOS (l'export des
     objets du pilotage ne reprend que l'étude, l'import au format historique ne crée aucun scénario). Une future copie
     devra passer par `Grc.insert`, donc recevoir des numéros neufs dans l'étude d'arrivée.
   - Sauvegarde et restauration : la base est restaurée entière, repères et compteurs compris.
   - Remise à vide : `grc_reperes_etudes` est effacée avec les données de travail.
10. **Interface.** Une seule source pour toutes les vues : `numeroScenario()` (`modele.ts`) lit le repère enregistré ;
    l'ordre d'affichage (position de tri, alphabétique) reste celui d'aujourd'hui et n'est jamais montré comme un numéro.
    La carte de l'atelier 4 (sélecteur, nœuds, boîte de choix, aide des nœuds), la matrice et la liste de l'atelier 5, le
    cercle, la matrice, la liste et les noms accessibles de la synthèse affichent le même « S<repère> ». La couleur d'un
    chemin de la carte est tirée du repère et non plus de la position : elle ne change plus au renommage. Un scénario
    sans repère (cas qui ne doit pas se produire) affiche « S? » plutôt qu'une position.

## Conséquences

- Migration additive `111` (deux colonnes, une table, un index, la reprise) ; rien n'est supprimé. Durée négligeable.
- Après une suppression, la suite visible a un trou (S1, S3) : c'est voulu, un numéro disparu ne désigne jamais un autre
  scénario. La synthèse passe d'un numéro nu (« 3 ») au même « S3 » que la carte et l'atelier 5.
- Tests : migration sur une étude existante (ordre repris, homonymes, archivés, rejouée sans effet), attribution, renommage,
  homonymie, ajout, suppression, déplacement entre études, créations concurrentes, refus d'écriture cliente, absence de
  version supplémentaire (`apps/api/test/reperes-scenarios.test.ts`) ; numéro visible commun et couleurs
  (`apps/web/test/ebios-reperes.test.tsx`).
