# ADR 0116 — SWOT et PESTEL construits depuis les fiches du registre

- Statut : proposé (décisions du RSSI du 29/11/2026, trois lots, relayées par la session « Projet audit_suivi Coeur », règle 9
  d'AGENTS ; questions ouvertes ci-dessous)
- Date : 2026-11-29
- Numéro : 0116, attribué par la session « Projet audit_suivi Coeur » (`session_01ES6jrfuR1tD6Az1XDgAnS3`). Aucune migration
  (les réglages du second lot sont rangés dans la table `settings`, comme le classement PESTEL des fiches du Pilotage).
- **Complète** la page « SWOT par processus » (refonte Neon, [ADR 0093](0093-refonte-neon-charte-menu-et-accueil.md) ; vue compacte du style
  « Verre » du 28/11/2026) et la lecture PESTEL (`apps/api/src/pilotage/pestel.ts`, BUG-053) ; lecture entre modules selon
  l'[ADR 0083](0083-porte-de-lecture-autorisee-entre-modules.md) ; droits et périmètres selon
  l'[ADR 0092](0092-refonte-des-droits-pyramide-des-perimetres.md).

## Contexte

Jusqu'ici, un SWOT n'était fait que de lignes saisies à la main dans une analyse (`strengths`, `weaknesses`,
`opportunities`, `threats` d'une fiche `swot`, ou colonnes `S`, `W`, `O`, `T` d'une analyse de l'outil de suivi), alors que
le registre connaît déjà, pour chaque processus, ses indicateurs et objectifs, ses constats et ses risques. Le RSSI a décidé
le 29/11/2026 que le SWOT d'un processus se construit depuis ces fiches, en lecture, chaque élément menant à sa fiche, et
que le PESTEL reprend aussi les risques et les pistes de progrès externes. Un second lot de décisions, le même jour, a précisé
le sens des enjeux et ramené le PESTEL aux seuls enjeux (voir « Lecture des normes » et « Décisions du RSSI, second lot »).

## Lecture des normes (ISO/IEC 27001:2022 d'abord, puis ISO 9001:2015)

- **ISO/IEC 27001:2022, 4.1** : l'organisme détermine les enjeux externes et internes pertinents ; la note renvoie à
  l'ISO 31000:2018, 5.4.1 (contexte externe et interne). Ce sont des **enjeux**, pas des risques : le PESTEL, présentation
  facultative des enjeux externes, ne range donc que des enjeux.
- **ISO/IEC 27001:2022, 6.1.1** : en planifiant le système, l'organisme **tient compte des enjeux du 4.1** (et des exigences
  du 4.2) pour déterminer les risques et opportunités. D'où la traçabilité retenue : chaque risque (et piste de progrès)
  se rattache à l'enjeu dont il découle, et non l'inverse (un risque n'est pas un enjeu).
- **ISO 9001:2015, 4.1, note 1** : les enjeux peuvent comprendre des facteurs ou conditions **positifs ou négatifs**. D'où le
  sens « favorable / défavorable » d'un enjeu, que le SWOT reprend pour ses quadrants externes (opportunités, menaces).
- Ni l'une ni l'autre norme n'exige un SWOT ni un PESTEL : ce sont des présentations des enjeux, l'application ne crée aucun
  objet pour elles.

## Décisions du RSSI (29/11/2026, premier lot)

1. Le SWOT d'un processus est **construit depuis les fiches** du registre rattachées à ce processus, en lecture, chaque
   élément étant un lien vers sa fiche :
   - **forces** : indicateurs atteints et objectifs atteints du processus ;
   - **faiblesses** : constats ouverts (non-conformités majeures, mineures, points sensibles) et indicateurs non atteints ;
   - **opportunités** : pistes de progrès (constats de nature « opportunité ») et enjeux externes favorables du contexte ;
   - **menaces** : risques du processus (niveau le plus élevé d'abord, selon la méthode d'appréciation) et enjeux externes
     défavorables (sens précisé par le second lot).
2. Les lignes saisies à la main dans les analyses SWOT existantes sont **gardées en complément**, affichées sous les éléments
   venus des fiches et marquées « saisi ».
3. Le PESTEL reste construit depuis les fiches. Ses sources : enjeux externes des fiches de contexte, menaces et opportunités
   saisies des SWOT (complément), plus les risques et les pistes de progrès qui sont externes. Le classement par facteur
   reste dans le registre (mécanisme d'affectation existant), avec des références stables pour les nouvelles sources.
   **Remplacée par la décision 6 du second lot** : les risques et pistes de progrès n'entrent pas dans le PESTEL.

## Décisions du RSSI (29/11/2026, second lot)

4. **Sens d'un enjeu** : chaque enjeu du contexte (enjeux de la carte de contexte, lignes des fiches de contexte ; mêmes
   références stables que le PESTEL) reçoit un réglage « favorable / défavorable » (9001, 4.1, note 1), rangé comme le
   classement PESTEL (`settings`, clé par périmètre, sous verrou, journal d'audit) et posé depuis le **registre des enjeux**
   (même endroit et même mécanisme que la liste « Classement » : liste « Sens », Non renseigné / Favorable / Défavorable).
   Dans le SWOT d'un processus : enjeu **externe** favorable → opportunités ; externe défavorable → menaces ; un enjeu sans
   sens n'entre pas. L'enjeu doit être rattaché au processus.
5. **Enjeux internes** (forces, faiblesses ?) : non décidé au second lot ; tranché par la décision 8 du troisième lot.
6. **PESTEL = enjeux seulement** (27001, 4.1 et note → 31000, 5.4.1 ; risques et opportunités en 6.1.1 « en tenant compte des
   enjeux du 4.1 ») : les références `risk:` et `nc:` admises par le premier lot sont retirées du schéma du classement. À la
   place, **traçabilité 4.1 → 6.1** : chaque risque (et piste de progrès) est relié à l'enjeu dont il découle ; le PESTEL
   affiche sous chaque enjeu « N risques liés », qui ouvre la liste des fiches, chacune s'ouvrant dans son écran.
7. Le SWOT est construit **automatiquement pour tous les processus** (processus de l'outil de suivi ou du Pilotage, avec ou
   sans analyse saisie) : aucun traitement propre à un processus.

## Décisions du RSSI (29/11/2026, troisième lot)

8. **Enjeux internes, symétrie** : les enjeux internes sont listés aussi dans le registre des enjeux, avec leur « Sens » (sans
   « Classement » : le PESTEL reste externe). Dans le SWOT d'un processus : interne favorable → **forces**, interne
   défavorable → **faiblesses** ; un interne sans sens n'entre pas. Risques et pistes de progrès se relient à un enjeu interne
   comme à un externe (6.1.1 tient compte de tous les enjeux du 4.1) ; « N risques liés » s'affiche sous l'enjeu interne,
   dans la fenêtre « Enjeux internes » du PESTEL et dans le registre. Mêmes clés de réglages, mêmes droits, même journal.
9. **Doublons du périmètre commun** (BUG-053) : une seule ligne par enjeu dans le registre ; sens, classement et fiches déjà
   posés sur l'une ou l'autre référence sont conservés (fusion déterministe, sans perte, documentée) ; si deux valeurs
   divergent, celle de la **référence de fiche** est gardée et le cas est signalé. Pas de réécriture destructive sans trace.
10. **Rail des processus** : le repère des quatre pastilles est calculé pour **tous** les processus, en **une** requête
    groupée au serveur (porte de lecture, mêmes droits), pas une requête par processus.

### Mécanismes retenus (troisième lot)

- **Internes** : `orienter` et `relier` admettent tout enjeu existant du contexte (externe ou interne) ; `affecter` reste
  réservé aux externes (422). Le SWOT range un enjeu orienté selon sa nature (externe : O/T ; interne : S/W), détail
  « Enjeu interne favorable / défavorable ». Écran (Verre) : le registre liste les internes après les externes (sans filtre
  « Classement » actif), avec « Interne · hors PESTEL » à la place de la liste « Classement », la liste « Sens » et « N risques
  liés » ; la fenêtre « Enjeux internes » affiche « N risques liés » en lecture.
- **Fusion des doublons** (`PilotagePestel.enjeuxFusionnes`, `apps/api/src/pilotage/pestel.ts`) : au périmètre commun, une
  ligne d'une fiche du Pilotage (`swot:<id>:<O|T>:<n>`, `context:<id>:<n>`) dont le libellé donne une ligne de la carte
  (`issueRef(libellé)` : même empreinte que la carte) est **absorbée** par la ligne de la carte (`issue:…`), seule affichée ;
  la carte réunit déjà par libellé les enjeux des objectifs, des analyses et des fiches, et porte leurs processus. Lecture :
  sens et classement = première valeur posée sur une référence absorbée (ordre des fiches : nom, puis rang de ligne), sinon
  celle de la carte ; fiches rattachées = réunion des listes. Les valeurs écartées sont rendues par `divergences` (non
  effacées). Écriture sur la ligne : la même transaction retire la valeur propre des références absorbées et la **trace
  dans le journal** (`fusion` dans les détails de `pilotage.enjeux.sens.updated`, `pilotage.enjeux.fiches.updated` — les
  fiches des références absorbées rejoignent la ligne — et `pilotage.pestel.updated`). Rien n'est réécrit tant que personne
  n'écrit sur la ligne. Hors du périmètre commun, il n'y a pas de carte : les lignes des fiches restent seules. Le SWOT lit
  la même fusion : une ligne de fiche de contexte rattachée au processus fait entrer sa ligne de la carte.
- **Rail** : `GET /api/grc/:smsi/pilotage/swot/synthese` (`pilotage:lire`, schéma `SwotSynthese`) rend, pour chaque processus
  du périmètre (processus de l'outil de suivi du périmètre, fiches de processus du Pilotage lisibles), le nombre d'éléments
  par quadrant (fiches et lignes saisies de ses analyses). Une lecture groupée côté serveur : un état rédigé, une requête de
  liens pour tous les processus, une requête de fiches (présélection `jsonb_path_exists(data, '$.** ? (@ == $refs[*])')`
  sur toutes les références), les mêmes règles que la lecture d'un processus (même code), sans le niveau des risques. Borne
  : 2 000 fiches par processus, dix processus au plus dans le calcul de la borne, signalée par `tronque`. L'écran l'utilise
  pour les processus non affichés (« SWOT du processus : … renseignés ») ; un processus au SWOT vide garde « aucune » ou le
  nombre de ses analyses ; le processus affiché garde son repère (fiches et analyse affichée).

## Règles de lecture retenues

Chaque règle réutilise un calcul existant ; aucune règle nouvelle n'est inventée.

| Élément | Source | Règle |
| --- | --- | --- |
| Indicateur atteint / non atteint | Indicateurs de l'outil de suivi du périmètre (`app_state`, clé `indicators`, périmètre porté par la fiche, BUG-055) | `etatIndicateur` (paquet partagé, parité avec l'outil historique) : `ok` → force, `ko` → faiblesse ; « non mesuré » et « cible à définir » ne sont repris nulle part. Détail : valeur et cible (`formatValeurIndicateur`). |
| Objectif atteint | Objectifs de l'outil de suivi | `objectifAtteint` : au moins un indicateur, tous atteints — règle de la revue de direction (9.3.2 c), extraite dans le paquet partagé et réutilisée par `revue.ts`. Un objectif non atteint n'est pas une faiblesse (décision 1). |
| Constat ouvert | Fiches `nonconformity` du périmètre | Statut autre que `closed` (même règle que les compteurs d'écarts, `grc/cartes.ts`) ; nature `natureConstat` : `majeure`, `mineure`, `point_sensible` → faiblesse (dans cet ordre) ; `piste` (opportunité d'amélioration) → opportunité ; « observation » (constat non classé) n'est repris nulle part. |
| Risque | Fiches `risk` du périmètre | Niveau **résiduel** de l'appréciation retenue (validée d'abord, sinon la plus récente : règle du registre des risques, `registre-risques.ts`) ; ordre : rang du niveau dans l'échelle `levels` de la version de méthode (du plus faible au plus élevé, comme les modèles), puis score, puis nom ; sans appréciation : « Non apprécié », en dernier. |
| Enjeu externe orienté | Enjeux de la carte de contexte (périmètre commun, lecture du PESTEL) ; lignes « Enjeux internes et externes » des fiches `context` du périmètre (`lignesContexte`) | Sens réglé (`swot-enjeux:<périmètre>`) : `favorable` → opportunité, `defavorable` → menace, après les fiches du quadrant, par intitulé ; enjeu interne, ou sans sens : absent. Détail « Enjeu externe favorable / défavorable » ; lien vers la ligne du registre des enjeux. |
| Ligne saisie | Analyses du processus | `lignesSwot` (paquet partagé, même lecture que la matrice) ; analyse de l'outil de suivi saisie « par processus » (`swots[].process`) ou reliée, au périmètre commun seulement ; fiche `swot` reliée par un lien transverse. |

**Rattachement au processus** (`legacy:processes:<id>` ou `object:<uuid>` d'une fiche `process`) : objectifs par leur champ
`processes` et indicateurs de ces objectifs (règle des cartes des processus) ; indicateurs, constats, risques et analyses aussi
par un lien transverse (`grc_links`), dans un sens ou dans l'autre ; constats et risques par une référence de leur fiche
(`grcReferences` : `refs`, champs de liaison typés comme `assetRefs`, valeurs des étapes). Les fiches archivées sont exclues.
Enjeux (second lot) : enjeux de la carte de contexte par leurs processus (`procs`, déjà portés par la carte : processus des
objectifs qui citent l'enjeu, processus de l'analyse SWOT d'où il vient) ; lignes d'une fiche de contexte quand la **fiche** est
reliée au processus par un lien transverse ou le cite dans ses références (rattachement existant : il n'existe pas de
rattachement ligne par ligne). Un enjeu de la carte tiré de l'analyse SWOT du processus lui-même n'est pas repris : il y
figure déjà comme ligne saisie.

**Ordre** : quadrant par quadrant (forces, faiblesses, opportunités, menaces), éléments des fiches puis lignes saisies.

## API

- `GET /api/grc/:smsi/pilotage/swot/fiches?processus=<ref>` (`pilotage:lire`, schémas `SwotFichesQuery` et `SwotFiches` de
  `packages/shared/src/swot-fiches.ts`) rend `{ processus: { ref, nom }, elements, tronque }`, chaque élément
  `{ quadrant, source, ref, intitule, detail, lien, analyse }` ; `source` parmi `indicateur`, `objectif`, `constat`,
  `risque`, `enjeu` (réservé, voir les questions), `saisi`. `lien` : adresse de l'écran qui ouvre la fiche
  (`lienFicheSwot` : `/pilotage/indicateurs?perimetre=…&fiche=<id>`, `/pilotage/objectifs?…&fiche=<id>`,
  `/pilotage/amelioration?…&ouvrir=<uuid>`, `/pilotage/risques?…&ouvrir=<uuid>`) ; nul pour une ligne saisie, dont
  `analyse` désigne l'analyse. Lecture seule : aucune écriture, aucun journal, aucun événement.
- `source` `enjeu` (second lot) : `ref` `issue:…` ou `context:<uuid>:<n>`, `lien` `/pilotage/pestel?perimetre=…&enjeu=<ref>`
  (le registre des enjeux s'ouvre sur la ligne, dans tous les styles).
- PESTEL : `EnjeuPestel` porte `source` (`enjeu`, `saisi`), `sens` (`favorable`, `defavorable` ou nul ; enjeux du contexte) et
  `fiches` (`{ ref, intitule, source: 'risque' | 'piste', lien }`, risques d'abord, fiches lisibles seulement). Le schéma du
  classement (`PestelBody`, paquet partagé) n'admet que les références d'enjeux existantes (`issue:…`,
  `swot:<id>:<O|T>:<n>`, `context:<id>:<n>`) : `risk:` et `nc:` du premier lot sont retirées.
- `PUT /api/grc/:smsi/pilotage/pestel/sens` (`SensEnjeuxBody` : `{ sens: { <ref>: 'favorable' | 'defavorable' | '' } }`,
  1 000 au plus ; enjeu externe existant du contexte, `issue:…` ou `context:…` ; une ligne saisie d'un SWOT porte le sens de
  son quadrant et n'en reçoit pas) → `{ orientes }`.
- `PUT /api/grc/:smsi/pilotage/pestel/fiches` (`FichesEnjeuBody` : `{ enjeu, ajouter, retirer }`, références `object:<uuid>`,
  200 au plus par enjeu) → `{ fiches }`. Ajouts et retraits plutôt qu'une liste complète : une personne qui ne voit pas une
  fiche (registre restreint) ne l'efface pas en enregistrant. Une fiche ajoutée doit être un risque ou une piste de progrès
  non archivé du périmètre, lisible par la personne (422 sinon) ; un retrait d'une fiche qu'elle ne lit pas est ignoré.

## Mécanismes retenus (second lot)

- **Sens** : clé `swot-enjeux:<périmètre>` de la table `settings`, valeur `{ sens: { <ref>: 'favorable' | 'defavorable' } }`
  (`apps/api/src/pilotage/enjeux-reglages.ts`). Le classement des enjeux de la carte reste dans la fiche de périmètre de
  l'outil de suivi (`scope.issueFactors`) ; le sens, lui, est rangé dans `settings` pour toutes les références, comme le
  demandait la décision.
- **Traçabilité 4.1 → 6.1** — enquête : aucun moyen existant ne relie un risque à un enjeu. Les enjeux ne sont pas des objets
  (`issue:<empreinte du libellé>` est calculé par la carte ; `context:<id>:<n>` est une ligne d'un champ texte) : un lien
  transverse (`grc_links`, `GrcRef`) ne peut pas les viser, et `Grc.resolve` ne les connaît pas ; la fiche risque (`RiskData`,
  schéma strict) n'a aucun champ d'enjeu, et ses références (`refs`, champs de liaison) n'admettent que des `GrcRef` ; un lien
  vers la fiche de contexte entière ne dirait pas de quelle ligne le risque découle. Mécanisme retenu, le plus simple sans
  migration et dans l'esprit du classement : table de correspondance par périmètre, clé `enjeux-fiches:<périmètre>`, valeur
  `{ liens: { <ref d'enjeu>: ['object:<uuid>', …] } }`, posée depuis le registre des enjeux (fenêtre « N risques liés » de la
  ligne : liste des fiches et choix multiple des risques et pistes de progrès du périmètre, lus par les listes existantes).
  Les enjeux externes du registre (dont les lignes saisies des SWOT) reçoivent des fiches ; plusieurs enjeux peuvent viser
  la même fiche.
- **Écriture** : transaction, accès en écriture au périmètre (403 en lecture seule, 404 hors périmètre), droit de modifier
  le pilotage (module du contexte, 403), ligne de réglage créée vide puis verrouillée (`FOR UPDATE`), journal d'audit
  `pilotage.enjeux.sens.updated` (sens posés) et `pilotage.enjeux.fiches.updated` (enjeu, fiches ajoutées et retirées). Aucun
  objet créé, aucune donnée reprise.
- **Lecture** : `fichesLisibles` (`swot-fiches.ts`, liste blanche « agrégat » déjà accordée) : types lisibles, registres
  masqués du périmètre, prédicat de la porte, fiches non archivées ; une fiche illisible ne compte pas dans « N risques liés ».
- **Écran** (style « Verre », comme le SWOT construit depuis les fiches ; autres styles inchangés) : registre des enjeux,
  « Classement » et « Sens » côte à côte à droite de chaque ligne (lecture seule : valeurs affichées) ; sous l'enjeu,
  « N risques liés » (ou « Relier des risques » pour qui peut modifier) ouvre une fenêtre : liste des fiches (pictogramme,
  lien avec retour) et, dans le registre, le choix des fiches. Dans la liste du facteur, la mention n'apparaît que si l'enjeu
  a des fiches, et s'ouvre en lecture. Une ligne saisie d'un SWOT affiche le sens de son quadrant, sans liste.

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
périmètre affiché). Un enjeu externe orienté (second lot) s'y liste de la même façon, pictogramme « boussole », son lien ouvrant
le registre des enjeux sur sa ligne. PESTEL compact : enjeux seulement ; sens et risques liés décrits ci-dessus (« Mécanismes
retenus »). Les autres styles sont inchangés (voir les questions).

## Ce qui n'est pas couvert

- Indicateurs et objectifs saisis comme fiches du Pilotage (`indicator`, `objective`) : ni sens ni règle d'atteinte ; non
  repris. Observations et écarts non classés : non repris.
- Le registre affiche « Aucun processus renseigné » pour un enjeu rattaché à un processus seulement par sa fiche de contexte
  (lien transverse) : il n'affiche que les processus de la carte (question 7).

## Questions ouvertes au RSSI (chacune sans migration)

1. ~~Enjeux internes → forces et faiblesses ?~~ Tranché (décision 8).
2. **Niveau d'un risque** : le niveau résiduel est retenu (base par défaut des projections). Le brut est-il préféré ?
3. **Pistes de progrès closes** : écartées comme les constats clos dans le SWOT ; elles restent rattachables à un enjeu. À
   confirmer.
4. **Autres styles** : les éléments des fiches, le sens et les risques liés ne s'affichent qu'en style « Verre » (consigne de
   rendu inchangé). Les étendre aux styles « Sauge » et « Clair bleuté » ?
5. ~~Enjeux en double au périmètre commun~~ : tranché (décision 9).
6. ~~Risques liés aux enjeux internes~~ : tranché (décision 8).
7. **Processus d'un enjeu rattaché par sa fiche de contexte** : les afficher dans le registre (ils font déjà entrer l'enjeu
   dans le SWOT) ?
8. **Sens d'une ligne de SWOT absorbée par la carte** (périmètre commun) : une menace ou une opportunité saisie dans une fiche
   SWOT du Pilotage devient, par la fusion, une ligne de la carte dont le sens se règle (« Non renseigné » au départ). Faut-il
   en déduire le sens du quadrant (menace → défavorable, opportunité → favorable) ? De même pour les forces et faiblesses
   des analyses historiques, qui figurent sur la carte comme enjeux internes réglables.

## Conséquences

- Aucune migration, aucune donnée reprise, aucun flux nouveau. Lecture du SWOT sans journal ; réglages du registre des enjeux
  (sens, fiches liées) journalisés.
- Refactorisation sans changement de comportement : lecture des lignes d'une analyse déplacée dans le paquet partagé
  (`lignesSwot`, `elementsSwot` de l'écran la reprend) ; `objectifAtteint` partagé et repris par la revue de direction ;
  `PestelBody` déplacé dans le paquet partagé.
- Tests : `packages/shared/test/swot-fiches.test.ts` ; `apps/api/test/pilotage-swot-fiches.test.ts` (règles, ordre, liens,
  lecteur sans droit, périmètre non lisible, registre restreint, module illisible) ; ajouts à
  `apps/api/test/pilotage-pestel.test.ts` ; `apps/web/test/swot-fiches-verre.test.tsx` ;
  `packages/ui/test/verre-swot-fiches-css.test.ts` ; entrée de liste blanche dans `apps/api/test/architecture-acces.test.ts`.
  Second lot : `apps/api/test/pilotage-enjeux.test.ts` (sens, SWOT de tous les processus, fiches liées, droits, journal,
  registre restreint) ; troisième lot, même fichier : internes (forces, faiblesses, fiches liées), fusion des doublons
  (préséance de la fiche, retrait tracé dans le journal pour le sens, le classement et les fiches), synthèse groupée (comptes
  égaux à la lecture de chaque processus, droits) ; tests du premier lot adaptés (références `risk:`/`nc:` désormais refusées par le schéma, lien d'un
  enjeu, PESTEL sans risque ni piste listés comme enjeux).
