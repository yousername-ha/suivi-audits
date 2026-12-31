# Code mort à traiter pendant la refonte Verre

- **État au 31/12/2026** (demande du RSSI, session « Épurer et relire la refonte Verre ») : sections 1 à 8 et 11 **traitées** sur `refonte-verre`. Restent
  les listes blanches Silène et Nessus de la section 4 (décision du RSSI), la section 9 (serveur, décisions du RSSI), la
  section 10 et les déclarations « utilisées seulement par des tests » de la section 11 (gardées). Quelques classes sans usage
  restent dans un sélecteur partagé avec une classe vivante, pour ne pas changer sa spécificité. Les tableaux ci-dessous
  gardent le recensement d’origine.
- **Décision du RSSI du 01/12/2026** : préparer le retrait du code mort sans rien retirer pour l'instant. La refonte
  graphique va toucher directement ces fichiers : chaque lot de la refonte traite les éléments de son écran au moment où il
  le reprend.
- **Origine** : recensement fait sur `main` 7.8.0 (commit `836ea703`), avec knip 5, le compilateur TypeScript en boucle
  (`--noUnusedLocals`, jusqu'à point fixe), le service de langage TypeScript, la liste réelle des routes et `git grep`.
- **Contrôle sur la branche `refonte-verre`** (commit `2ed303c9`, qui contient la 7.8.0), fait le 01/12/2026 :
  - les 95 déclarations relevées existent toujours ;
  - les 14 noms retrouvés ailleurs sont tous des homonymes (par exemple `BarreEtats` local à `BibliothequeStudio.tsx`,
    `BarresEmpilees` de `@suivi/ui`) ;
  - `Filtres.tsx` n'est toujours importé nulle part.
- **Listes complètes** : dossier [`code-mort/`](code-mort/).
  - `declarations-mortes.tsv` : fichier, lignes, nom ;
  - `classes-css.tsv` : classes introuvables ou construites dynamiquement ;
  - `utilises-seulement-par-tests.tsv` : déclarations lues seulement par des tests ;
  - `routes.tsv` : les 639 routes ;
  - `knip.json`, `knip-prod.json` : configurations utilisées.

## Règle de travail pour chaque lot de la refonte

1. **Avant de retirer**, refaire `git grep -w <nom>` sur la branche. La refonte déplace du code : un élément mort peut
   redevenir utile, ou l'inverse.
2. **Retirer** dans le même commit que la refonte de l'écran, et citer ce document dans le message.
3. **Ne jamais supprimer un test** ; un élément « utilisé seulement par des tests » reste en place (dernière section).
4. **Garder exportés** les quatre types exigés par `declaration: true` de l'API : `BusinessPolicyVersion`, `GrcSmsi`,
   `FenetreOccurrence`, `ConfigWebauthn`. Sinon, l'émission des déclarations échoue (TS4053, TS4058).
5. **Contrôles** : `pnpm lint`, `pnpm typecheck`, tests du paquet touché. Les captures de référence en CI détectent un
   retrait CSS de trop.

## 1. Transversal : charte, menu, barres de filtres

À traiter avec le menu épuré et le modèle de filtres allégé (une ligne d'états, le reste dans « Filtres »).

| Élément | Fichier | Confiance |
|---|---|---|
| Composant `Filtres`, remplacé par `BarreFiltres` et jamais importé | `apps/web/src/components/Filtres.tsx` (fichier entier, 40 l.) | sûr |
| Icônes `IconeAccueil`, `IconeAssistant`, `IconeCompte`, `IconeConformite`. L'assistant utilise son propre `IconeAssistant` (`IdentiteAssistant.tsx`) | `packages/ui/src/icones.tsx:21-45, 115-121` | sûr |
| Anciennes barres d'outils `fs-`, `pi-`, `pr-` : `.fs-views`, `.pi-views`, `.pr-views`, `.fs-tool`, `.pi-tool`, `.pr-tool`, `.objectifs-studio`, `.pr-summary`, `.pi-stat`, `.pr-stat`, `.pi-workspace`, `.nav-marque__texte` | `packages/ui/src/neon-densite.css:112-289` | probable |
| `.barre-registre`, `.fs-toolbar`, `.pi-toolbar`, `.pr-toolbar` et leurs `-end` | `packages/ui/src/neon-ergonomie.css:127-140` | probable |
| `.champ-m`, `.pousse-droite`, `.reprise-carte`, `.org-signature` (et `__carre`, `__nom`) | `packages/ui/src/styles.css:401, 664, 1266, 2093-2106` | probable |
| `.grid-3`, `.l-structural`, `.filtre-etiquettes` | `apps/web/src/app.css:63, 494, 4605` | probable |

## 2. Tableau de bord

| Élément | Fichier | Confiance |
|---|---|---|
| Réexportation `export type { DalleTableauDeBord }` | `apps/web/src/components/TableauDeBord.tsx:53` | sûr |
| `.na-grille`, `.na-carte`, `.na-contenu`, `.na-carte-hero`, `.tdb-etiquette`, `.tdb-etiquette--public` | `packages/ui/src/neon-analytics.css:42-1201` | probable |
| `.tdb-choix`, `.tdb-masquees` | `packages/ui/src/styles.css:2356-2360` | probable |
| Données sans lecteur : table `tableaux_de_bord_choix` | section 9 (hors refonte) | à examiner |

## 3. Organisation

| Élément | Fichier | Confiance |
|---|---|---|
| `libelleType` (homonyme vivant dans `ClesSecurite.tsx`, à ne pas confondre) | `apps/web/src/processus/types.ts:25-26` | sûr |
| `.pi-view-label`, `.pi-filter-count`, `.pi-filter-panel`, `.pi-filters`, `.pi-active-filters` (parties intéressées) | `packages/ui/src/neon-parties.css:123-152` | probable |
| `.pr-overview`, `-identity`, `.pr-scope-icon`, `.pr-overview-orbit`, `.pr-view-cluster`, `.pr-view-label`, `.pr-chips`, `.pr-filter-fields` (processus) | `packages/ui/src/neon-processus.css:68-792` | probable |
| `.fs-intro`, `.fs-toolbar-start`, `.fs-note`, `.fs-search`, `.fs-criteria` (fournisseurs) | `packages/ui/src/neon-fournisseurs.css:46-205` | probable |
| Réexportations `CritereRattache`, `EvaluationCourante` (ôter ces deux noms de la liste) | `apps/web/src/pilotage/Fournisseurs.tsx:44` | sûr |

## 4. Risques : Vulnérabilités

À traiter avec la refonte du module, dans sa structure en 6 onglets (dessins du 01/12/2026).

| Élément | Fichier | Confiance |
|---|---|---|
| `faitsAlerte` ; réexportations `oublierEcartees`, `PREFIXE_ECARTEES` | `apps/web/src/vulnerabilites/alertes.ts:50, 82` | sûr |
| `ADRESSE_DELAIS` | `apps/web/src/vulnerabilites/delais.ts:25` | sûr |
| `totalCompteurs` | `apps/web/src/vulnerabilites/failles.ts:354-355` | sûr |
| `CLE_PARC`, `zoneDe` | `apps/web/src/vulnerabilites/parc.ts:17, 88` | sûr |
| Listes blanches `CHAMPS_RACINE`, `CHAMPS_HOTE`, `CHAMPS_PORT`, `CHAMPS_CONSTAT`, `CHAMPS_LIGNE` (Silène) et `ATTRIBUTS_CONTROLE` (Nessus). L'ADR 0100 les cite, mais aucun code ne les lit : **décision du RSSI**, les retirer ou s'en servir dans un test | `apps/web/src/integrations/silene.ts:165-179`, `apps/web/src/integrations/nessus.ts:231` | probable |

## 5. Conformité et audits

| Élément | Fichier | Confiance |
|---|---|---|
| `EtatsCouverture`, et dans sa chaîne `BarreEtats`, `COULEURS_BARRE`. Corriger aussi le commentaire d'en-tête (l. 5-7), qui les cite | `apps/web/src/pilotage/Couverture.tsx:279-344` | sûr |
| Graphiques de l'historique : `BarresEmpilees`, `Anneau`, `LegendeSeries`, `BarreRepartition` et leur chaîne. Seul `Chiffres` est vivant (importé par Incidents, Crise, Évaluations du clausier) | `apps/web/src/historique/graphiques.tsx` (≈ 180 l.) | sûr |
| Règles `.gr-*` (`gr-svg`, `gr-anneau`, `gr-barre`, `gr-legende`, `gr-t0` à `gr-t5`…), mortes avec les graphiques ci-dessus | `apps/web/src/app.css:1605-1700` | sûr après le retrait des graphiques |
| `ETAT_STATUT` (veille réglementaire) | `apps/web/src/veille-reglementaire/veille-reglementaire.ts:46-51` | sûr |
| `LARGEUR_LIBELLE_ENFANT` (parcours ISO) | `apps/web/src/parcours-iso/geometrie.ts:139` | sûr |
| `.bb-sr`, `.bb-toolbar`, `.bb-tools`, `.bb-icon-button`, `.bb-search`, `.bb-criteria` (Bibliothèque) | `packages/ui/src/neon-bibliotheque.css:57-250` | probable |

## 6. Actions

| Élément | Fichier | Confiance |
|---|---|---|
| `.task-timeline-rows`, `.task-identity`, `.task-compact-labels`, `.actions-ligne-compactes` | `packages/ui/src/lignes-fiches.css:44-60` | probable |
| `.taches-commandes`, `.taches-vues`, `.taches-filtres` | `packages/ui/src/neon-taches.css:154-166` | probable |

## 7. Résilience

| Élément | Fichier | Confiance |
|---|---|---|
| `.retex-lien-ligne` (et `__id`, `__titre`) | `apps/web/src/app.css:4081-4100` | probable |

## 8. Assistant

| Élément | Fichier | Confiance |
|---|---|---|
| Type `Message` | `apps/web/src/assistant/contrats.ts:25` | sûr |
| Restes de la maquette de l'avatar : `.as-nav`, `.nav-item`, `.nav-sub`, `.as-avatar-orbit`, `-shell`, `-highlight`, `-bubble`, `-eyes`, `-smile`, `-signal`, `.as-context-chevron`, `.as-demo-label`, `.as-thread-date`, `.as-toast`, `.as-avatar-stop-a/b/c` | `packages/ui/src/neon-assistant.css:42-1217` | probable |

**Classes construites dynamiquement (176)**, par exemple `tdb-h2…12`, `hier-n0…8`, `parc-zone--*`, `vt-serie--*` : ne rien retirer
sans relire les valeurs que le code peut produire. Elles sont listées avec le statut `dynamique` dans `code-mort/classes-css.tsv`.

## 9. Hors refonte : côté serveur, en attente des décisions du RSSI

La refonte graphique ne touche pas ces éléments. Ils restent en place jusqu'à une décision, puis passent chacun par sa propre PR
vers `claude-suivi-smsi`.

| Lot | Contenu | Confiance | Décision attendue |
|---|---|---|---|
| B | Déclarations mortes de `packages/shared` (dont les restes des « constats » dans `audit/model.ts` et `audit/schema.ts`) et de `apps/api` ; méthodes `Webauthn.nbUtilisables`, `GrcFrameworks.requirements`, `GrcAnnuaires.libelle` ; réexportations `HttpError` (`app.ts:232`), `SETTINGS_SECTIONS` (`settings.ts:225`). Environ 215 lignes | sûr | feu vert du RSSI |
| D | 19 routes sans client dans l'interface : 2 sans aucun client, 9 appelées seulement par les tests de l'API, 8 seulement par les tests de bout en bout (`code-mort/routes.tsv`) | à examiner | route par route : retirer, garder comme API, ou relier à l'interface |
| D | `POST /api/account/totp/disable` : aucune interface pour désactiver la double authentification | à examiner | **fonction de sécurité** : la proposer dans l'interface ou la retirer |
| D | `DELETE /api/carto/maps/:id` : aucune interface ne supprime une carte (seul le nettoyage des tests de bout en bout l'appelle) | à examiner | manque fonctionnel ou route à retirer |
| E | `scripts/verifier-version.sh` : rien ne le lance, alors que l'écran Système cite son résultat | à examiner | le documenter (tâche planifiée) ou le retirer avec l'affichage |
| E | `scripts/dev/fusionner-apres-ci.sh`, `scripts/dev/rejouer-playwright.sh` : outils de poste cités seulement par des reprises datées | à examiner | garder ou retirer |
| F | Table `tableaux_de_bord_choix`, colonne `creneau` de `vulnerabilites_veille_sources`, `vulnerabilites_tenable_etat` et `vulnerabilites_alh_etat` : plus lues | à examiner | migration destructive en deux versions (ADR 0014) ou statu quo |

## 10. À garder : utilisé seulement par des tests

62 déclarations et méthodes, plus 3 réexportations, soit environ 440 lignes (`code-mort/utilises-seulement-par-tests.tsv`). Elles
ne sont pas mortes : les tests s'en servent comme oracle (par exemple `TABLES_SYSTEME`, `referentielsEffectifs`, les outils de
contraste de `tokens.ts`). Elles ne se reprennent qu'à l'occasion d'un changement du module concerné, sans jamais supprimer de
test.

## 11. Après le lot B de l'ADR 0121 (« Verre », style unique, 15/12/2026)

Le lot B a retiré les branches et les composants propres aux styles « Sauge » et « Clair bleuté »
([ADR 0121](../adr/0121-verre-style-unique.md)). Restent, sans effet à l'écran :

| Élément | Fichier | Confiance |
|---|---|---|
| 250 classes CSS qui n'étaient plus employées que par les rendus retirés (anciennes listes, ancienne frise, anciennes cartes du tableau de bord, balayage du radar…) ; certaines figurent aussi dans des sélecteurs des feuilles `verre*.css` | `code-mort/classes-css-adr-0121-lot-b.tsv` (classe, feuilles) | probable |
| Décor de l'écran de connexion masqué par « Verre » (`display: none`) mais toujours rendu : fond animé, onde, sceau, accroche | `apps/web/src/connexion/FondConnexion.tsx`, `fond-geometrie.ts`, `Sceau.tsx`, `apps/web/src/components/OndeMenu.tsx`, `onde-menu.ts`, `apps/web/src/pages/Login.tsx` | sûr (avec leurs tests `fond-connexion.test.ts`, `onde-menu.test.ts` et le jeton `SCEAU`) |
| Variable `--mantine-color-sauge-6` : la palette `sauge` n'existe pas dans le thème (antérieur au lot B) | `apps/web/src/app.css:960, 1019` | sûr, mais retirer la règle change la valeur calculée : à vérifier sur capture |

Déclarations devenues « utilisées seulement par des tests » (règle 3 : elles restent, avec leurs tests) :
`placerActions`, `periodeFrise`, `grouperActions`, `tachesDe`, `reperesTaches` (`grc/Timeline.tsx`), `infobulleTache`
(`grc/etat-action.ts`), `LegendeRaci` (`pilotage/MatriceRaci.tsx`), `SynthesePartiesBandeau` (`pilotage/Pestel.tsx`),
`apercuTexte` (`pilotage/contexte-dossier.ts`), `tonCertificats`, `detailCritere` (`pilotage/fournisseurs-types.ts`),
`pireEtat` (`pilotage/objectifs-presentation.ts`), `titrePerspectives` (`pilotage/pestel-presentation.ts`),
`SyntheseReglementaire`, `ListePublications` (`veille-reglementaire/VeilleReglementaire.tsx`), `NeonRadar`
(`packages/ui/src/neon-graphiques.tsx`). Les déclarations devenues mortes sans test (`NeonColonnes`, `NeonEcheances`,
`NeonMotif`, `EXPLICATIONS_ETAT`, `PastilleEtat`, `RAISON_DATE_LABELS`, `estUniteFrise`, `estCritereGroupe`) sont retirées.
