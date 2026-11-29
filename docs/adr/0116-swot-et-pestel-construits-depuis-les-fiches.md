# ADR 0116 — SWOT et PESTEL construits depuis les fiches du registre

- Statut : proposé (décisions du RSSI du 29/11/2026, relayées par la session « Projet audit_suivi Coeur », règle 9 d'AGENTS ;
  questions ouvertes ci-dessous)
- Date : 2026-11-29
- Numéro : 0116, attribué par la session « Projet audit_suivi Coeur » (`session_01ES6jrfuR1tD6Az1XDgAnS3`). Aucune migration.
- **Complète** la page « SWOT par processus » (refonte Neon, [ADR 0093](0093-refonte-neon-charte-menu-et-accueil.md) ; vue compacte du style
  « Verre » du 28/11/2026) et la lecture PESTEL (`apps/api/src/pilotage/pestel.ts`, BUG-053) ; lecture entre modules selon
  l'[ADR 0083](0083-porte-de-lecture-autorisee-entre-modules.md) ; droits et périmètres selon
  l'[ADR 0092](0092-refonte-des-droits-pyramide-des-perimetres.md).

## Contexte

Jusqu'ici, un SWOT n'était fait que de lignes saisies à la main dans une analyse (`strengths`, `weaknesses`,
`opportunities`, `threats` d'une fiche `swot`, ou colonnes `S`, `W`, `O`, `T` d'une analyse de l'outil de suivi), alors que
le registre connaît déjà, pour chaque processus, ses indicateurs et objectifs, ses constats et ses risques. Le RSSI a décidé
le 29/11/2026 que le SWOT d'un processus se construit depuis ces fiches, en lecture, chaque élément menant à sa fiche, et
que le PESTEL reprend aussi les risques et les pistes de progrès externes.

## Décisions du RSSI (29/11/2026)

1. Le SWOT d'un processus est **construit depuis les fiches** du registre rattachées à ce processus, en lecture, chaque
   élément étant un lien vers sa fiche :
   - **forces** : indicateurs atteints et objectifs atteints du processus ;
   - **faiblesses** : constats ouverts (non-conformités majeures, mineures, points sensibles) et indicateurs non atteints ;
   - **opportunités** : pistes de progrès (constats de nature « opportunité ») et enjeux externes favorables du contexte ;
   - **menaces** : risques du processus (niveau le plus élevé d'abord, selon la méthode d'appréciation) et enjeux externes
     défavorables.
2. Les lignes saisies à la main dans les analyses SWOT existantes sont **gardées en complément**, affichées sous les éléments
   venus des fiches et marquées « saisi ».
3. Le PESTEL reste construit depuis les fiches. Ses sources : enjeux externes des fiches de contexte, menaces et opportunités
   saisies des SWOT (complément), **plus les risques et les pistes de progrès qui sont externes**. Le classement par facteur
   reste dans le registre (mécanisme d'affectation existant), avec des références stables pour les nouvelles sources.

## Règles de lecture retenues

Chaque règle réutilise un calcul existant ; aucune règle nouvelle n'est inventée.

| Élément | Source | Règle |
| --- | --- | --- |
| Indicateur atteint / non atteint | Indicateurs de l'outil de suivi du périmètre (`app_state`, clé `indicators`, périmètre porté par la fiche, BUG-055) | `etatIndicateur` (paquet partagé, parité avec l'outil historique) : `ok` → force, `ko` → faiblesse ; « non mesuré » et « cible à définir » ne sont repris nulle part. Détail : valeur et cible (`formatValeurIndicateur`). |
| Objectif atteint | Objectifs de l'outil de suivi | `objectifAtteint` : au moins un indicateur, tous atteints — règle de la revue de direction (9.3.2 c), extraite dans le paquet partagé et réutilisée par `revue.ts`. Un objectif non atteint n'est pas une faiblesse (décision 1). |
| Constat ouvert | Fiches `nonconformity` du périmètre | Statut autre que `closed` (même règle que les compteurs d'écarts, `grc/cartes.ts`) ; nature `natureConstat` : `majeure`, `mineure`, `point_sensible` → faiblesse (dans cet ordre) ; `piste` (opportunité d'amélioration) → opportunité ; « observation » (constat non classé) n'est repris nulle part. |
| Risque | Fiches `risk` du périmètre | Niveau **résiduel** de l'appréciation retenue (validée d'abord, sinon la plus récente : règle du registre des risques, `registre-risques.ts`) ; ordre : rang du niveau dans l'échelle `levels` de la version de méthode (du plus faible au plus élevé, comme les modèles), puis score, puis nom ; sans appréciation : « Non apprécié », en dernier. |
| Ligne saisie | Analyses du processus | `lignesSwot` (paquet partagé, même lecture que la matrice) ; analyse de l'outil de suivi saisie « par processus » (`swots[].process`) ou reliée, au périmètre commun seulement ; fiche `swot` reliée par un lien transverse. |

**Rattachement au processus** (`legacy:processes:<id>` ou `object:<uuid>` d'une fiche `process`) : objectifs par leur champ
`processes` et indicateurs de ces objectifs (règle des cartes des processus) ; indicateurs, constats, risques et analyses aussi
par un lien transverse (`grc_links`), dans un sens ou dans l'autre ; constats et risques par une référence de leur fiche
(`grcReferences` : `refs`, champs de liaison typés comme `assetRefs`, valeurs des étapes). Les fiches archivées sont exclues.

**Ordre** : quadrant par quadrant (forces, faiblesses, opportunités, menaces), éléments des fiches puis lignes saisies.

## API

- `GET /api/grc/:smsi/pilotage/swot/fiches?processus=<ref>` (`pilotage:lire`, schémas `SwotFichesQuery` et `SwotFiches` de
  `packages/shared/src/swot-fiches.ts`) rend `{ processus: { ref, nom }, elements, tronque }`, chaque élément
  `{ quadrant, source, ref, intitule, detail, lien, analyse }` ; `source` parmi `indicateur`, `objectif`, `constat`,
  `risque`, `enjeu` (réservé, voir les questions), `saisi`. `lien` : adresse de l'écran qui ouvre la fiche
  (`lienFicheSwot` : `/pilotage/indicateurs?perimetre=…&fiche=<id>`, `/pilotage/objectifs?…&fiche=<id>`,
  `/pilotage/amelioration?…&ouvrir=<uuid>`, `/pilotage/risques?…&ouvrir=<uuid>`) ; nul pour une ligne saisie, dont
  `analyse` désigne l'analyse. Lecture seule : aucune écriture, aucun journal, aucun événement.
- PESTEL : `EnjeuPestel` porte désormais `source` (`enjeu`, `saisi`, `risque`, `piste`) et `lien` ; le schéma du classement
  (`PestelBody`, déplacé dans le paquet partagé) admet en plus `risk:<uuid>` et `nc:<uuid>`, les références existantes
  (`issue:…`, `swot:<id>:<O|T>:<n>`, `context:<id>:<n>`) restant inchangées.

## Porte de lecture, droits et périmètre

Service `apps/api/src/pilotage/swot-fiches.ts`, inscrit dans la liste blanche du garde-fou d'architecture (catégorie
« agrégat ») : accès au périmètre (404 sinon, rien ne sort), droit de lire le pilotage (403 sinon) ; état historique rédigé
pour le lecteur (`PorteeLecture.etatHistorique`) ; types d'objets lisibles (`typesLisibles` : sans `ecarts:lire`, aucun
constat ; le reste demeure) ; registres restreints du périmètre masqués (`masquesDuPerimetre`, `horsRegistresMasques`) et
prédicat de la porte appliqué à chaque fiche ; processus du Pilotage lu par la lecture unitaire (`Grc.object`). Requêtes
Kysely à valeurs liées (ADR 0062) ; la présélection par `jsonb_path_exists` lie la référence, la règle exacte est appliquée
ensuite. Borne de 2 000 fiches par lecture, signalée par `tronque`.

## Écran (style « Verre » seulement)

Page « SWOT par processus », vue compacte validée le 28/11/2026, visuel et disposition inchangés : dans chaque quadrant, les
éléments des fiches d'abord (petit pictogramme de la source, intitulé en lien vers la fiche, avec `?retour=` vers la page du
SWOT ; source et détail lus par les aides techniques, détail visible dans la lecture agrandie « Lire »), puis les lignes
saisies de l'analyse affichée, marquées « saisi ». Le compteur du quadrant compte les deux. La matrice s'affiche sans analyse
dès qu'une fiche du processus y figure (pied « Processus PRn », sans « Ouvrir la fiche ») ; sinon le message habituel. Le
repère du rail du processus affiché tient compte des fiches. Les indicateurs et objectifs s'ouvrent par `?fiche=<id>` sur
l'écran des objectifs et indicateurs (paramètre retiré après ouverture ; message si la fiche n'existe pas dans le
périmètre affiché). PESTEL compact : un risque ou une piste de progrès s'y liste de la même façon (pictogramme, intitulé qui
ouvre la fiche). Les autres styles sont inchangés (voir les questions).

## Ce qui n'est pas couvert

- **Enjeux du contexte dans le SWOT** : aucun enjeu ne porte de sens favorable ou défavorable (les lignes des fiches de
  contexte n'ont qu'un préfixe « Externes : » / « Internes : », les enjeux de la carte de contexte une nature externe ou
  interne). Ils ne sont donc pas répartis entre opportunités et menaces.
- **Risques et pistes de progrès dans le PESTEL** : aucune donnée ne dit qu'un risque ou une piste est externe (`RiskData` :
  ni nature ni origine ; constat : `origin` vaut audit, risque, incident, mesure, contrôle, revue ou autre). Aucun n'est
  repris ; leurs références sont admises par le schéma mais leur classement est refusé (422) comme celui de tout élément
  inconnu.
- Indicateurs et objectifs saisis comme fiches du Pilotage (`indicator`, `objective`) : ni sens ni règle d'atteinte ; non
  repris. Observations et écarts non classés : non repris.

## Questions ouvertes au RSSI (chacune sans migration)

1. **Sens d'un enjeu** (opportunités et menaces) : proposition — un réglage par enjeu « favorable / défavorable », rangé
   comme le classement PESTEL (`settings`, clé `swot-enjeux:<périmètre>`, mêmes références stables), posé dans le registre
   des enjeux ; un enjeu externe sans sens n'entre pas dans le SWOT. Les enjeux devront aussi désigner leur processus (déjà
   le cas sur la carte de contexte ; lien transverse pour une fiche de contexte).
2. **Risque ou piste « externe »** (PESTEL) : proposition — le classer dans un facteur PESTEL vaut le déclarer externe ;
   les risques et pistes du périmètre seraient proposés dans le registre des enjeux sous un filtre « à qualifier », hors de
   l'alerte « à classer ». Variante : case « externe » dans une clé de réglage par périmètre.
3. **Niveau d'un risque** : le niveau résiduel est retenu (base par défaut des projections). Le brut est-il préféré ?
4. **Pistes de progrès closes** : écartées comme les constats clos. À confirmer.
5. **Autres styles** : les éléments des fiches ne s'affichent qu'en style « Verre » (consigne de rendu inchangé). Les étendre
   aux styles « Sauge » et « Clair bleuté » ?

## Conséquences

- Aucune migration, aucune donnée reprise, aucun flux nouveau. Aucun journal (lecture).
- Refactorisation sans changement de comportement : lecture des lignes d'une analyse déplacée dans le paquet partagé
  (`lignesSwot`, `elementsSwot` de l'écran la reprend) ; `objectifAtteint` partagé et repris par la revue de direction ;
  `PestelBody` déplacé dans le paquet partagé.
- Tests : `packages/shared/test/swot-fiches.test.ts` ; `apps/api/test/pilotage-swot-fiches.test.ts` (règles, ordre, liens,
  lecteur sans droit, périmètre non lisible, registre restreint, module illisible) ; ajouts à
  `apps/api/test/pilotage-pestel.test.ts` ; `apps/web/test/swot-fiches-verre.test.tsx` ;
  `packages/ui/test/verre-swot-fiches-css.test.ts` ; entrée de liste blanche dans `apps/api/test/architecture-acces.test.ts`.
