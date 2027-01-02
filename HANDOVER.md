# Reprendre Suivi des audits

> **02/01/2027, Paris — « Trajectoire d'un risque », session « Imaginer des écrans inspirés de Tenacy »**. Page `/pilotage/risques/<périmètre>/<risque>` ([ADR 0130](docs/adr/0130-trajectoire-d-un-risque.md)), sans migration, dernier écran de la maquette du 31/12/2026. À relire par le RSSI : aucune baisse de niveau n'est calculée, contrairement à la maquette (point 2), et l'ordre des conseils (point 5). Rendu vérifié sous Chromium Linux sur API réelle et données fictives, en 1920, 1536, 1366 et 390 pixels, thèmes sombre et clair.

> **02/01/2027, Paris — « Fiche d'une mesure », session « Imaginer des écrans inspirés de Tenacy »**. Page `/pilotage/mesures/<périmètre>/<mesure>` ([ADR 0129](docs/adr/0129-fiche-d-une-mesure.md)), sans migration, d'après la maquette du 31/12/2026. À relire par le RSSI : le calcul de la tenue et ses repères à 80 et 50 % (points 2 à 4). Rendu vérifié sous Chromium Linux sur API réelle et données fictives, en 1920, 1366, 1000 et 390 pixels, thèmes sombre et clair.

> **02/01/2027, Paris — « Conformité prouvée », session « Imaginer des écrans inspirés de Tenacy »**. Page `/conformite-prouvee` ([ADR 0128](docs/adr/0128-conformite-prouvee.md)), sans migration, d'après la maquette du 31/12/2026. À relire par le RSSI : ce qui vaut preuve et pour combien de temps (points 2 et 3). Parcours joué sous Chromium Linux sur API réelle et données fictives, en 1920, 1366, 1000 et 390 pixels, thèmes sombre et clair.

> **01/01/2027, Paris — Thème clair, session « Harmoniser le thème clair »**. Même structure que le sombre, seules les couleurs changent ([ADR 0126](docs/adr/0126-theme-clair-meme-structure.md)), sans migration. Part de la PR 429 (« Mon travail »), à fusionner après elle. 22 pages comparées entre les deux thèmes à 1920 × 940 sous Chromium Linux, données fictives : mêmes dimensions et mêmes arrondis. À relire par le RSSI avant fusion ; captures de référence en clair à refaire. Windows non testé.

> **01/01/2027, Paris — « Mon travail », session « Imaginer des écrans inspirés de Tenacy »**. Page `/mon-travail` ([ADR 0125](docs/adr/0125-mon-travail.md)), migration additive `113`, d'après le prototype validé par le RSSI. À relire par lui avant fusion : ce qui attend une personne (point 2), « traités » sur 7 jours. Parcours joué sous Chromium Linux sur API réelle et données fictives, à 1920 × 940, 1366 × 650, 1000 et 390 px, en sombre et en clair. Windows non testé.

> **01/01/2027, Paris — Texte compact, session « Imaginer des écrans inspirés de Tenacy »**. Depuis `claude-suivi-smsi` (`40efdf1b`), échelle réduite dans toute l'application ([ADR 0124](docs/adr/0124-echelle-de-texte-compacte.md)), sans migration, hors de la 7.9.0. Rendu comparé avant et après sur données fictives (Chromium Linux, 1920 × 940 et 1536 × 730). Rendu accepté par le RSSI. 68 captures de référence reprises de la CI et relues. Reste : fusion.

> **31/12/2026, Paris — Version 7.9.0 préparée, session « Passer la refonte Verre sur main »**, à la demande du RSSI (« oui pour tout »). Refonte Verre, métriques (PR 418), épuration (PR 419) et images à jour (PR 420), déjà sur `main` depuis la PR 422. Le CHANGELOG garde une synthèse et le [journal détaillé](docs/07_HISTORIQUE/CHANGELOG-7.9.0-DETAIL.md) le texte intégral, trop long pour la page d'une version GitHub ; `verifier-changelog.mjs --section` refuse désormais une section de plus de 125 000 caractères. **Non publiée** : l'étiquette `v7.9.0` attend l'accord du RSSI.

> **31/12/2026, Paris — Épuration et relecture de Verre, session « Épurer et relire la refonte Verre »**. Code et styles des anciens affichages retirés, sans changement visible ([ADR 0121](docs/adr/0121-verre-style-unique.md), suite du lot B ; [recensement](docs/refonte-verre/CODE-MORT-A-TRAITER.md) à jour). Essais de fenêtres et de menu retirés, rendu par défaut gardé (décision du RSSI du 31/12/2026).

> **31/12/2026, Paris — Métriques des tâches récurrentes, session « Associer des métriques aux tâches récurrentes »**. Depuis `refonte-verre` (`f0156cce`), [ADR 0123](docs/adr/0123-metriques-des-taches-recurrentes.md), migration additive `112` : métrique (nom, unité), tâche récurrente (métriques à relever, exigées à la validation « Réalisée ») et indicateur (formule, cible) sont trois notions séparées, décision du RSSI du 31/12/2026. Affichage repris du prototype qu'il a validé le même jour : tuiles de saisie, page « Métriques », étiquettes, courbes (`apps/web/src/components/Courbe.tsx`, `packages/ui/src/verre-metriques.css`). Confirmé par le RSSI le même jour : quand la cible d'un indicateur change, les mesures passées gardent la leur (`cibleALaDate`, ADR 0123 point 9). Fiche de la série refaite en onglets (BUG-029). Le pilote choisit les métriques, le contributeur les remplit (rôles rappelés par le RSSI le 31/12/2026). Changer le responsable d'une tâche, ou y attribuer un rôle, vaut aussi pour ses occurrences pas encore validées (alignement sur Tenacy). Tests partagés, UI, web et API joués sous Linux avec PostgreSQL 16, parcours vérifié dans Chromium sur données fictives. E2E Playwright adaptés, non exécutés (CI).

> **26/12/2026, Paris — Codex Verre bleu**. Le [générateur Windows](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/scripts/evaluation-verre/README.md) assemble le ZIP de recette depuis HEAD avec des lanceurs et un diagnostic local. Les volumes restent liés à la révision applicative. Exécution native Windows à vérifier.

> **26/12/2026, Paris — Codex Verre bleu**. Sur `refonte-verre`, application `93c091b1`, repère S3 et teinte conservés après renommage et réouverture sous Chromium Linux. 27 tests web et 9 API ciblés réussis. [Recette](docs/refonte-verre/implementation-interface-2026-12-23/INTEGRATION-ET-RECETTE.md). Windows natif reste à tester.

> **25/12/2026, Paris — Repères enregistrés des scénarios EBIOS RM, session « Version de test GitHub Codex/Verre-bleu »**. Sur `claude/determined-euler-1zgulo` (contient `refonte-verre`), décision du RSSI du 23/12/2026 « Numéro enregistré » : [ADR 0122](docs/adr/0122-reperes-enregistres-des-scenarios-ebios.md), migration additive `111` (colonnes `repere` et `repere_etude_id` de `grc_objects`, table `grc_reperes_etudes`, reprise des études existantes dans l’ordre alphabétique affiché). Le numéro « S » suivi du repère est le même dans la carte de l’atelier 4, l’atelier 5 et la synthèse et ne change plus au renommage ; la couleur des chemins suit le repère. Tests : `apps/api/test/reperes-scenarios.test.ts` (9), `apps/web/test/ebios-reperes.test.tsx` (8) ; suite web 2024, UI 999, shared 1389, API 2048 réussis (21 échecs déjà présents au relevé du 12/12 : scripts shell dans le conteneur Alpine) ; parcours à l’écran sur la pile locale. E2E Playwright non exécutés (CI). Le dossier du 23/12 n’a plus l’anomalie « à traiter en premier ».

> **23/12/2026, Paris — Codex Verre bleu**. [Dossier d’implémentation Verre](docs/refonte-verre/implementation-interface-2026-12-23/README.md) sur la base de `de6d2865`. Persistance testée sous Docker Linux. Après renommage, les numéros de scénarios peuvent changer. Recette Windows ouverte.

> **20/12/2026, Paris — Plan technique EBIOS RM, Codex Verre bleu**. Sur `refonte-verre` depuis `d2dc9fd7`, l’atelier 4 lit le registre filtré par étude et la méthode du périmètre. Les contours concernent le scénario, sans recalcul. Vitest ciblé (186 web, 327 UI), TypeScript, ESLint, Prettier et Vite réussis. Chromium Linux sur données fictives, vue mobile et plein écran vérifiés. Windows et API réelle non testés.

> **20/12/2026, Paris — Illustrations EBIOS RM, Codex Verre bleu**. Sur `refonte-verre` depuis `37de9b49`, 16 pictogrammes et références facultatives aux fournisseurs par phase. Les images restent dans le registre. Vitest ciblé (299 web, 327 UI et 72 shared), TypeScript, ESLint, Prettier et Vite réussis. Enregistrement simulé et rendu testés sous Chromium Linux. Windows et API réelle non testés.

> **20/12/2026, Paris — Carte des scénarios opérationnels, Codex Verre bleu**. Sur `refonte-verre` depuis `dc3eda41`, regroupement visuel par scénario stratégique, phase et libellé renseigné. Les identifiants S suivent la matrice. Vitest ciblé (184 web, 327 UI), tsc --noEmit, ESLint, Prettier et Vite réussis. Vue générale et chemin isolé contrôlés dans Chromium Linux sur données fictives. Aucun changement de stockage. Windows et API réelle non testés.

> **20/12/2026, Paris — Ateliers EBIOS RM, Codex Verre bleu**. Sur `refonte-verre` depuis `c86e5b61`, parcours Verre et fiches sur les API existantes. La couleur de la matrice indique la gravité. Les scénarios sans double cotation restent dans la liste. Vitest ciblé (224 web, 327 UI), tsc --noEmit, ESLint, Prettier et Vite réussis. Chromium Linux à 1 366 et 390 pixels, données fictives. Windows et écritures sur API réelle non testés.

> **19/12/2026, Paris — Registre et fiche risque, Codex Verre bleu**. Sur `refonte-verre` depuis `2cdb1f08`, liste des actifs et des faits, périmètres disponibles et étapes de la méthode repliables. Vitest ciblé (231 web, 327 UI), tsc --noEmit, ESLint, Prettier et Vite réussis (code 0). Démo Chromium Linux à 1 366 et 1 920 pixels sur données fictives. Windows et écritures sur API réelle non testés.

> **14/12/2026, Paris — Associations de la fiche objectif, Codex Verre bleu**. Sur `refonte-verre` depuis `a31c369e`, les liens et les processus gardent leurs identifiants. Enjeux et planification utilisent les formats existants. Vérifications avec Vitest, TypeScript, ESLint, Vite et Chromium Linux à 1 366 × 768 sur données fictives. Windows et écritures sur API réelle non testés.

> **14/12/2026, Paris — Listes de réunion, Codex Verre bleu**. Sur `refonte-verre` depuis `c6c264da`, saisie ligne par ligne et suggestions du périmètre. Les libellés restent du texte dans les rapports. Vitest ciblé (92 web, 327 UI), ESLint, Vite et Chromium Linux sur données fictives réussis (code 0). Windows et API réelle non testés.

> **14/12/2026, Paris — Revues de direction, Codex Verre bleu**. Sur `refonte-verre` depuis `1519c8c3`, préparation en trois colonnes et fiche à onglets. Vitest ciblé (90 tests web et 327 UI), tsc --noEmit, ESLint et Vite ont réussi (code 0). Chromium Linux sur données fictives à 1 366 et 1 920 pixels. Préremplissage des dix points, conservation des saisies, abandon et revue vierge vérifiés. Windows et écritures sur API réelle non testés.

> **14/12/2026, Paris — Barres des objectifs, Codex Verre bleu**. Sur `refonte-verre`, la couleur de la barre suit le bilan de tous les indicateurs, y compris ceux masqués par le filtre. Contrôles Chromium Linux à 1 366, 1 600 et 1 920 pixels sur données fictives, 415 tests ciblés, TypeScript, Vite et ESLint. Windows et API réelle non testés.

> **14/12/2026, Paris — Alignement des objectifs, Codex Verre bleu**. Sur `refonte-verre`, première rangée alignée par famille de processus. Les mesures hors cible utilisent le résultat du calcul partagé. Contrôles Chromium Linux à 1 366, 1 600 et 1 920 pixels sur données fictives, 412 tests ciblés, TypeScript, Vite et ESLint. Windows et API réelle non testés.

> **14/12/2026, Paris — Deux vues des objectifs, Codex Verre bleu**. Sur `refonte-verre`, les quatre routes historiques donnent accès à deux onglets en style Verre. Vérification des filtres, fiches, sources et suivis dans Chromium Linux sur données fictives. 412 tests ciblés, TypeScript, ESLint et Vite. Windows et API réelle non testés.

> **14/12/2026, Paris — Objectifs et indicateurs, Codex Verre bleu**. Sur `refonte-verre`, les dalles reprennent les calculs existants et les accès directs par identifiant. La fiche objectif demande confirmation avant de quitter une saisie modifiée. Essais de filtrage des quatre vues, ouverture par lien, navigation et abandon dans Chromium Linux sur données fictives. Windows et écritures sur API réelle non testés.

> **14/12/2026, Paris — Parcours guidé et revue du bureau, Codex Verre bleu**. Sur `refonte-verre`, la liste ISO présente une seule fiche à côté des étapes. Contrôles sur 21 vues à 1 366 et 1 920 pixels et sept fenêtres dans Chromium Linux. Le menu a été vérifié de 1 280 à 1 920 pixels. Vitest ciblé (873 tests), TypeScript, ESLint et Vite. La démo autonome corrige cinq réponses simulées hors dépôt. Windows, API réelle et toutes les variantes de droits restent à vérifier.

> **14/12/2026, Paris — Synthèse du pilotage, Codex Verre bleu**. Les barres de conformité affichent la mise en œuvre totale sur les exigences applicables. Les plans affichent les réalisations sur le total et les volumes par état. Tests ciblés Vitest (398), TypeScript, ESLint, Vite et Chromium Linux sur données fictives à 1 366, 1 600 et 1 920 pixels. Windows et API réelle non testés.

> **14/12/2026, Paris — Lecture des plans, Codex Verre bleu**. Sur `refonte-verre`, les quatre types de plans s’ouvrent en lecture. La modification et la suppression confirmée restent soumises aux droits existants. Vérifications Vitest (387 tests), TypeScript, ESLint, compilation de la démo et essais de lecture, annulation et enregistrement dans Chromium Linux sur données fictives. Windows et API réelle non testés.

> **14/12/2026, Paris — Fiches des plans, Codex Verre bleu**. Sur `refonte-verre`, la vue Fiches filtre par année et type, inclut les actions à programmer et laisse les actions annulées consultables. Les accès par type gardent toutes les années. Vitest web et UI, TypeScript, ESLint et compilation Vite de la démo. Essais Chromium Linux sur données fictives à 1 366 et 1 600 pixels. Windows et API réelle non testés.

> **13/12/2026, Paris — Plans annuels, Codex Verre bleu**. Sur `refonte-verre`, l’agenda crée une action par POST à l’enregistrement du brouillon. Vérifications sur données fictives dans Chromium Linux à 1 366 × 768 (changement d’année, ajout, abandon, coche et décoche). Tests ciblés Vitest web et UI, compilation Vite de la démo. Windows et API réelle non testés.

> **13/12/2026, Paris — Fiche fournisseur, Codex Verre bleu**. Sur `refonte-verre`, onglets à soulignement turquoise, synthèse limitée à l’évaluation et aux alertes, contact principal à droite. Vérifié dans Chromium Linux à 1 366 et 1 920 pixels sur données fictives. Aucun changement de contrat API.

> **13/12/2026, Paris — Rôles et responsabilités, Codex Verre bleu**. Sur `refonte-verre`, panneau latéral des décisions et dalles du registre. Vérifié dans Chromium Linux sur données fictives à 1 366, 1 440 et 1 920 pixels. Le dialogue de la matrice conserve le brouillon à la fermeture et rend la main à la fiche. Aucun changement de contrat API.

> **13/12/2026, Paris — Images, Codex Verre bleu**. Trivy a signalé CVE-2026-116591 dans Caddy lors du contrôle de la PR 414. Les deux images utilisant cette bibliothèque Go demandent maintenant la version 1.20.2. Le contrôle du frontal passe sur `15f72c5c`. Dans Cosign, Trivy demande aussi yamlutils 0.27.1 pour CVE-2026-85280.

> **13/12/2026, Paris — Fiche fournisseur, Codex Verre bleu**. La branche de Claude et la branche de travail partageaient le commit `1ffd10da`. Les contacts conservent leur API et leur enregistrement indépendant. Vérification sous Chromium Linux avec données fictives des cinq onglets, des deux lectures RACI et de l’ajout, la recherche, la modification et la suppression de contacts. Windows natif non testé.

> **13/12/2026, Paris — Bastion**. Depuis `df877bac`, le registre conserve `bastion` avec les mêmes choix que SSO et MFA. Une absence reste non renseignée. Les modifications depuis Détails sont immédiates. La fiche utilise son bouton d’enregistrement. Vérifications réussies sur 43 tests web et 25 API avec PostgreSQL 18, TypeScript, ESLint et Chromium Linux à 1 366 et 1 920 pixels. Windows natif non testé.

> **13/12/2026, Paris — Dalles fournisseurs**. Depuis `f9590383`, les dalles de Verre séparent l’ouverture de la fiche du bouton Détails. Le compteur MFA suit la sélection visible. Aucun changement de données ou de droits. Vérifications réussies sur 43 tests fournisseurs, TypeScript, ESLint et Chromium Linux à 1 366 et 1 920 pixels (souris et clavier). Windows natif non testé.

> **13/12/2026, Paris — Vulnérabilités critiques**. Depuis `c5444599`, le sixième flux reprend `enCours` des dalles Verre avec le droit de lecture du module. Les alertes prises en compte restent incluses jusqu’à clôture. Vérifications réussies sur 58 tests web ciblés, TypeScript, ESLint et Chromium Linux (lien filtré et états rouge et vert sur données fictives). Windows natif non testé.

> **13/12/2026, Paris — Revue documentaire**. Depuis `69323e67`, le cinquième flux reprend le critère d’ancienneté du registre accessible et ouvre `/documents?revue=1`. Une modification ne prouve pas une revue formelle. Le flux reste gris si les données sont indisponibles.
>
> 56 tests web ciblés, TypeScript et ESLint réussis. Parcours vérifié sous Chromium Linux avec des documents fictifs, sélection et retour au registre complet inclus. Windows natif non testé.

> **13/12/2026, Paris — Flux de pilotage**. Depuis `584bb29d`, la vue Verre lit les référentiels actifs des cartes et les compteurs globaux des périmètres lisibles dans la synthèse connectée. Un clic ouvre la rubrique dans son périmètre courant. Les validations non réalisées sont comptées sans limite annuelle si la dernière validation reste négative. Gris si la mesure manque, rouge dès un échec. Aucun ajout aux chiffres publics ni à la vue murale.
>
> Linux, Vitest ciblé (38 web, 15 partagés, 21 API avec PostgreSQL 18), TypeScript et ESLint réussis. Chromium vérifié à trois résolutions avec données fictives. Windows natif non testé. Le contrôle de confiance local de pnpm 11 a signalé semver 6.3.1 dans le verrou existant, inchangé. Les scripts d’installation étaient désactivés.

> **12/12/2026, Paris — Verre bleu**. Pour la suite, lire les [repères visuels du bureau](docs/refonte-verre/REPERES-VISUELS.md). Ils décrivent les quatre compositions de référence du tableau de bord, du registre, de la fiche et de la synthèse.
>
> Intégration de `refonte-verre` à `90381b0f` dans `codex/verre-bleu` depuis `bbb06fb4`. Recompiler le module partagé avec `tsc -p packages/shared/tsconfig.build.json` avant les tests web. Sous Linux, Vitest UI a validé 729 tests. Sur 1 864 tests web, les trois échecs ont été corrigés et les cinq fichiers concernés ou retouchés ont été rejoués avec succès (71 tests). Chromium sur données fictives a permis de vérifier le contexte, le pilotage, les plans, l’accueil et le graphe des périmètres à trois résolutions. Windows natif et parcours serveur non vérifiés lors de cette synchronisation.

> **12/12/2026, Paris — Verre**. Périmètres sans panneau, cadrage sur deux axes et colonne fournisseurs centrée. Les grandes arborescences défilent dès le seuil de lecture de 80 %. La commande Ajuster permet de voir l’ensemble. Matrices de risque translucides. Vitest (646 UI et 67 web ciblés), Chromium Linux (1366 × 768, 1440 × 900 et 1920 × 1080) avec données fictives. Windows natif non testé.

> **12/12/2026 — Verre**. Palette des risques adoucie, commune aux dalles, matrices et pastilles jusqu’à quatre niveaux. Les seuils restent ceux de chaque méthode.

> **12/12/2026, Paris — Bureau Verre**. Tableau de bord et boîtes de pilotage à hauteur variable, contexte en trois colonnes, registre SWOT à la demande. Fournisseurs, responsabilités et indicateurs en dalles. Agenda des plans avec coche de réalisation.
> Recette sur données fictives avec Docker et Chromium sous Linux. Les deux parcours du clausier, le dépliage des processus, la création et la réalisation d’une action ont été essayés. Vérifier les lanceurs sur un poste Windows.

> **12/12/2026, Paris — Mire de connexion Verre**. Modifications limitées au panneau initial de /login.
> Vite, TypeScript, ESLint, Prettier, 646 tests UI et 49 tests de connexion réussis. Chromium en mode clair et sombre avec API simulée.
> Affichage SSO contrôlé. Authentification serveur et second facteur non testés. Prochaine rubrique dans Organisation, « Rôles et responsabilités ».

> **12/12/2026, Paris — Objectifs partagés**. Processus rattache les objectifs existants par identifiant. Invalidation commune après écriture dans Pilotage ou Processus.
> Vite, TypeScript, ESLint et 9 tests ciblés réussis. Chromium avec API simulée pour les homonymes et les liens multiples. Recette serveur non exécutée.

> **12/12/2026, Paris — Processus**. Une fiche par processus dans Verre. Le sélecteur du Pilotage détermine le périmètre.
> Vite, TypeScript, ESLint, Prettier, 646 tests UI et 27 tests web réussis. Chromium sur API simulée à 1440 × 900 et 1280 × 800.
> Recette E2E serveur non exécutée. Prochaine rubrique dans Organisation, « Rôles et responsabilités ».

> **12/12/2026, Paris — Sélection du périmètre**. Le menu fournit l’identifiant actif. La fiche ne saisit plus la description historique.
> Vite, TypeScript et 32 tests web ciblés réussis. Création et modification vérifiées avec API simulée. Recette serveur non exécutée.

> **12/12/2026, Paris — Périmètres**. Liste et saisie compactes dans Verre. Le graphe reste la vue initiale.
> Vite, TypeScript, 646 tests UI et 32 tests web ciblés réussis. Chromium avec API simulée à 1440 × 900 en administration
> et 1280 × 800 en lecture seule. Écritures serveur non testées. Prochaine fiche à examiner dans Organisation, « Processus ».

> **12/12/2026, Paris — Typographie Verre**. Inter variable est fournie localement. Compilation Vite et 646 tests UI réussis.
> Chromium sur données fictives, matrice SWOT et ajout à 1440 et 390 px. Contrôler ensuite les tableaux de Périmètres.

> **12/12/2026, Paris — Revue fiche par fiche dans l’ordre du menu**. Première fiche métier traitée dans
> Organisation → Contexte, « Périmètre et contexte ». Deuxième fiche « Parties intéressées » en liste compacte, avec panorama disponible.
> Troisième fiche « SWOT par processus » avec saisie en ligne. La matrice enregistre chaque validation.
> Dans la matrice, le menu ⋯ donne accès au nom, au responsable, aux liens, à l’historique et à la confirmation
> d’archivage selon les droits. Le registre conserve la fiche complète.
> La fiche regroupe les changements avant enregistrement, y compris dès la création via « Éléments SWOT ».
> Les éléments issus des fiches restent consultables à leur source. Chromium sur API simulée à 1440 × 900,
> 1280 × 800 et 390 × 844. Les écritures historiques restent à vérifier avec le serveur.
> Quatrième fiche « PESTEL des enjeux externes ». Le bouton + classe un enjeu existant.
> La corbeille retire un classement ou un lien sans supprimer la source. Les enjeux internes restent
> hors PESTEL. La destination Périmètres vient ensuite.
> Verre affiche une fiche en lecture. Les modifications portent sur un seul texte ou une seule ligne.
> Le champ facultatif rangsEnjeuxRetires réserve les identifiants PESTEL des lignes supprimées.
> Vérification Chromium locale à 1440 × 900 et 1280 × 800 avec une API simulée pour l’ajout,
> la modification, l’annulation et la suppression. La persistance réelle reste à vérifier.

> **12/12/2026, Paris — Risque compact**. Vérification avec Chromium sur la compilation Vite et les
> données fictives à 1280 × 800 et 1440 × 900. Le nom, le domaine et le périmètre restent distincts et renseignés après le passage par les quatre
> onglets. Aucune écriture serveur pendant cette vérification.

> **12/12/2026, Paris — Menu et fiches Verre bleu** sur la même base. Sur ordinateur en Verre sombre,
> le menu complet passe en haut. Le rail reste accessible par la bascule existante. Les fiches de risque
> et de fournisseur ont une action turquoise. Contrôles locaux sous Linux avec Node 24, code 0 pour
> le typage web, la compilation Vite et les 376 tests web ciblés (menu, verre et layout) après compilation
> de shared. Les données de démonstration sont fictives. Les tests Docker restent à faire.

> **11/12/2026, Paris — Verre sombre bleu** sur la base de refonte-verre 69783bc. Dans le Cloud Linux
> (Node 24), vite build et vitest run dans packages/ui (646 tests) ont terminé avec le code 0.
> Chromium à 1440 × 900 avec les données fictives du dépôt a permis de relire les fournisseurs, les risques
> et la fiche Risque. Installation pnpm interrompue au contrôle de confiance de semver 6.3.1, fichiers
> identiques à la copie préinstallée. Restent à vérifier sur Node 26 l’installation et la suite Docker.

> **22/11/2026 — version 7.6.0 (session Coeur)** : préparée le soir du 22/11 à la demande du RSSI (« tout dans main ce
> soir »). Contenu : fiches sobres et refonte Neon compacte (PR 363 et 358, **validées par le RSSI le 22/11/2026** :
> habillage, captures de référence et tests modifiés), aspect graphique du module Vulnérabilités (PR 366), ACR et AES de
> Tenable (PR 359, migration `100`), recherche CPE (PR 362, migration `101`) et veille active du service de mise à jour
> (PR 360), correctifs regroupés de Tenable (PR 365, migration `102`), jeu de démonstration du module Vulnérabilités
> (PR 364), performance du socle (PR 361). L'étiquette `v7.6.0` est posée par le RSSI. Reportés : alerte précoce sur les
> CVE inconnues, veille réglementaire tranche 2. Reste à faire côté socle : mesurer les délais réels de la veille active
> de la recherche CPE ; rendre visible un acquittement (`--acquitter`) refusé parce qu'un passage de l'exécutant tient
> le verrou ; décider si le jeu de démonstration doit laisser ses alertes critiques en attente.
>
> **22/11/2026 — fiches sobres et harmonisation de l'interface Neon (session Coeur)** : branche `claude/fiches-sobres`
> (elle contient `claude/refonte-neon-compacte`), **validée par le RSSI et fusionnée le 22/11/2026 (PR 363), livrée en
> 7.6.0**. [Résumé technique](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/integration-fiches-sobres-2026-11-22/README.md),
> [recette](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/integration-fiches-sobres-2026-11-22/RECETTE.md) et
> [captures](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/integration-fiches-sobres-2026-11-22/captures/README.md). Habillage sobre validé par le
> RSSI et aides contextuelles repris de la livraison Codex `0ac9992d` ; moteur des fiches terminé (élargissement sur
> écran de bureau, parties nommées par leur premier champ, « Sécurité » découpée, journaux et longs tableaux en
> défilement). Validation du RSSI donnée le 22/11/2026.
> La suite graphique revient à la session Neon.
>
> **22/11/2026 — refonte Neon compacte intégrée et recettée sur pile réelle (session Coeur)** : branche
> `claude/refonte-neon-compacte`, PR de travail vers `claude-suivi-smsi`, **sans fusion ni déploiement**.
> [Résumé technique](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/integration-2026-11-22/README.md) et [recette](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/integration-2026-11-22/RECETTE.md).
> Le dossier Codex est repris ; le moteur des fiches en parties est réécrit (hauteur au contenu, parties nommées, pied
> réservé, accrochage natif, repli sur le défilement habituel quand le découpage n'est pas sûr) et trois défauts de la
> barre d'outils sont corrigés. **Attendu du RSSI** : valider les 68 captures de référence régénérées et les tests de
> bout en bout modifiés, puis décider de la fusion. La suite de l'apparence revient à la session Neon. À lire avant
> toute reprise de ce lot.
>

> **22/11/2026 — dossier d’implémentation pour l’IA** : [point d’entrée](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/implementation-interface-2026-11-21/README.md),
> [prompt complet](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/implementation-interface-2026-11-21/PROMPT-IA.md) et résumé technique avec neuf captures natives.
> Sources, règles et limites regroupées pour comparer l’existant avant report. Proportions `2742e16`, commandes bleu/cyan
> en contour et prototype de mini-menu sans défilement vertical. Ce prototype reste à finaliser : limites de partie,
> sections trop vides, titres et pieds atypiques. 1 221 tests web/UI réussis, contrôles du code et 11 cas client / 27 ouvertures
> de 7 variantes ; API simulée. Validation humaine et recette Docker/API réelle non exécutées. Aucune fusion ou publication.
>

> **21/11/2026 — proportions et alignements des fenêtres** : [complément documenté](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/proportions-fenetres-2026-11-21/README.md).
> Largeurs différenciées pour codes, dates, états et responsables ; aides sous les saisies et alignement à gauche.
> Fiches lg/xl ramenées à 736/864 px à 100 %, grandes présentations graphiques conservées. Inventaire de 302 sélecteurs,
> sans prétendre les avoir tous ouverts individuellement. Validation des images et recette Docker réelle à effectuer.
>

> **21/11/2026 — harmonisation transversale de l’interface** : le [dossier et les images](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/harmonisation-plateforme-2026-11-21/README.md)
> décrivent le complément au lot de densité : 58 points d’intégration dans 50 fichiers consommateurs pour les vues,
> recherches et filtres ; cadre commun des fenêtres, formulaires courts en colonnes, aides repliées et icônes centrées.
> **1 214 tests web/UI réussis**, TypeScript web/UI/E2E, lint, format et build verts ; 72 cas de pages et 56 ouvertures de
> 7 variantes de fenêtres, API simulée et données fictives. Les 127 déclarations de fenêtres sont inventoriées, sans
> prétendre avoir testé chaque formulaire. Prochaine action : validation des images puis recette Docker/API réelle,
> non exécutée ici. Aucune fusion de PR, publication de version ou mise en production.
> Code du complément : `e29d6f6` ; raccordement de la 7.5.1 (`01130ce`), métadonnées seulement. Les changements UI restent non publiés.
>

> **21/11/2026 — refonte de densité contrôlée localement** : le [dossier de reprise et de recette](https://github.com/yousername-ha/suivi-audits/blob/v7.9.0/docs/refonte-neon/densite-2026-11-21/README.md)
> décrit le lot parti de `15dc5a6748f6105b6a1367fa7e3a3c944521efd5` (7.5.0), après analyse d’une vidéo privée non publiée.
> Le nouveau normal est resserré au-delà de l’ancien compact ; le nouveau compact resserre encore le cadre et les commandes.
> Sont inclus : planning SVG à l’échelle 1:1, aides Vulnérabilités repliées, correction de collision du cache des périmètres,
> retrait visuel de la signature d’organisation et du badge Live, thème en icônes et onglets/actions d’ajout en verre transparent.
> Authentification, API, base et sources de cartographie/génération SMSI inchangées. **352 tests ciblés réussis**, TypeScript/lint/format/build verts ; 60 rendus finaux et 24 cas
> d’interaction client sans erreur (API interceptée, données fictives). Captures et mesures dans le dossier. Prochaine action :
> validation visuelle et recette Docker/API réelle, non exécutée ici ; aucune fusion ou mise en production effectuée.
>
> **Dernière reprise générale : [22/11/2026](docs/01_REPRISE_IA/REPRISE-2026-11-22.md)** (module Vulnérabilités : versions 7.5.0
> et 7.5.1, ACR et AES de Tenable, migration `100`, dictionnaire CPE de la NVD, migration `101`, veille active de l'exécutant ;
> décisions du RSSI des 21 et 22/11/2026 et file de la 7.6.0). Précédente : **[20/11/2026](docs/01_REPRISE_IA/REPRISE-2026-11-20.md)** (module Vulnérabilités,
> [ADR 0100](docs/adr/0100-module-vulnerabilites.md) : recherche du module, intégrations dans la page Plateforme, fréquences de
> synchronisation, imports Nessus et Silène, surface externe à deux sources en page entière, migrations `090`, `093`, `094` et
> `095` ; correctifs de performance PERF-01 à PERF-04 en PR ; décisions du RSSI prises et en attente, ordre de la file).
> Précédente : **[15/11/2026](docs/01_REPRISE_IA/REPRISE-2026-11-15.md)** (flux vers l'extérieur fermés par défaut et
> ouverts par l'activation du module, [ADR 0097](docs/adr/0097-flux-sortants-pilotes-par-les-modules.md), lots 1 à 3, migration `071` ;
> critères fournisseurs, [ADR 0098](docs/adr/0098-criteres-rattaches-aux-fournisseurs.md), migration `070` ; animations en continu,
> [ADR 0099](docs/adr/0099-animations-en-continu-sans-bouton-de-pause.md) ; versions 7.0.0 à 7.1.1 publiées). Précédente :
> **[13/11/2026](docs/01_REPRISE_IA/REPRISE-2026-11-13.md)** (refonte des droits, [ADR 0092](docs/adr/0092-refonte-des-droits-pyramide-des-perimetres.md) : pyramide des
> périmètres, migration `060` additive ; contributeur par « Attribuer à », côté serveur ; écran du contributeur et lot 3 à faire). Précédente : **[11/11/2026](docs/01_REPRISE_IA/REPRISE-2026-11-11.md)** (retrait définitif des modules CRRC et
> Investissements, [ADR 0084](docs/adr/0084-retrait-des-modules-crrc-et-investissements.md), migration `053` destructive) ; avant elle :
> **[10/11/2026](docs/01_REPRISE_IA/REPRISE-2026-11-10.md)** (porte de lecture autorisée entre
> modules, [ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md) acceptée le 11/11/2026, garde-fous d'architecture, routes
> découpées) ; avant elle : **[06/11/2026](docs/01_REPRISE_IA/REPRISE-2026-11-06.md)** (correctifs issus d'un audit externe, lots A à D) ; avant elle : **[05/11/2026](docs/01_REPRISE_IA/REPRISE-2026-11-05.md)** (bibliothèque figée, copie du
> référentiel propre au périmètre, application pour le suivi de conformité, [ADR 0082](docs/adr/0082-referentiels-du-perimetre-copie-et-application.md)
> proposée, migration `052`) ; avant elle : **[30/10/2026](docs/01_REPRISE_IA/REPRISE-2026-10-30.md)** (clés de sécurité FIDO2 / WebAuthn,
> ADR 0079, PR ouverte vers `claude-suivi-smsi` ; § 6 : module RETEX d'incident sur `claude/retex-incidents`,
> [ADR 0080](docs/adr/0080-habilitation-deleguee-contribution-retex.md) acceptée), qui complète celle du [29/10/2026](docs/01_REPRISE_IA/REPRISE-2026-10-29.md)
> (version 6.0.0 préparée, PR de sécurité fusionnées, écran de connexion refondu par la PR #181, reste à faire) et celle du
> [27/10/2026](docs/01_REPRISE_IA/REPRISE-2026-10-27.md) (règles de fusion, conversion Kysely, tests de bout en bout instables).
> Les sections ci-dessous sont datées.
>
> **Recette du 12-13/11/2026** : campagne à plusieurs agents sur les piles Docker, 1 712 cases couvertes, 40 défauts inscrits
> (BUG-038 à BUG-077, dont BUG-064 devenu sans objet après les ADR 0089 à 0091) et 47 tests `test.fail` ; [rapport](docs/05_RECETTE/rssi-virtuel/RAPPORT-CAMPAGNE-2026-11-13.md),
> [demande de correctifs](docs/05_RECETTE/rssi-virtuel/DEMANDE-CORRECTIFS-2026-11-13.md). BUG-051 arbitré par le RSSI le 13/11
> (cloisonnement par périmètre, visibilité du parent vers ses enfants). BUG-049 arbitré (seul le gestionnaire archive et désarchive un registre). BUG-042 arbitré (revue propre à chaque enfant, sauf héritage des référentiels). BUG-024 (matrice obligatoire) et BUG-031
> (entrées 9.3.2 de l'ISO/IEC 27001, plus d'ISO 9001) arbitrés ; rôle d'auditeur interne accepté comme évolution (DEV-016). Prochaine action : correction par la session de développement (DEV-014).

Dernière mise à jour : **2026-10-11T04:04:46+02:00 (Europe/Paris)**.
Référence applicative analysée : **`c704fa6e6d6d516db75f963db8dd5d2049ab42c8`** ; version 3.0.2.
Branche de travail de l'unification : **`claude-suivi-smsi`** (créée depuis `feature/gpt6-evolution-smsi-grc`,
préservée comme `main`). Les sections suivantes décrivent l'état de `feature/gpt6-evolution-smsi-grc` au 11/10 matin.

Application auto-hébergée de suivi d’audit et de pilotage qualité/sécurité/HDS
multi-référentiels. On ne doit pas imposer la création d’un SMSI pour un SMQ.
Stack : Node 26+, pnpm 10.34.6, TypeScript 6.0.3, Fastify 5.12.7, React 19.3.1,
Vite 8, Vitest 5, React Router 8, Mantine 9, zod 4.6.7, PostgreSQL 18, Docker Compose, Caddy 2.11.9.

Architecture actuelle : `gateway → web → app → db` ; gateway sert la maintenance
indépendante, updater exécute les mises à jour et l’exploitation. API/base isolées
sans Internet. Documents chiffrés ; données persistantes dans DATA_DIR.
L’écran `/legacy` est retiré (ADR 0042) ; les modules sont en tables et la nouvelle interface lit
l’état par `/api/suivi/etat`. Les tables `grc_smsis` et API `/api/grc` gardent leurs
noms techniques pour compatibilité ; le parcours normal s’appelle Pilotage.

## Unification sur `claude-suivi-smsi` (11/10/2026)

Cahier de consignes « Unification et évolution de l’application SMSI/GRC ». Lire d'abord
[l'audit L1](docs/unification/L1-AUDIT-ET-CORRESPONDANCE.md) puis [le plan](docs/unification/PLAN-EVOLUTION.md).

- Réalisé : U0 (carte libre CARTO-15 à 19, socle Audit), U1 (tableau de bord unique et graphiques, menu), U2
  (DdA historique éditable, objectifs par processus, plans historiques, synthèse graphique du Pilotage), U3 (risques :
  études EBIOS RM par ateliers, fiche ISO/IEC 27005, acceptation formelle, registre ; ADR 0027, migration additive
  `016`), U4 (catalogue des relations, sens, archivés, responsables ; ADR 0028).
- Contrôles : Vitest shared, ui, web et API sur PostgreSQL 18 et Playwright complet sur la pile Docker locale ; puis,
  le dépôt étant devenu public, [CI complète verte sur `6e921fe`](https://github.com/yousername-ha/suivi-audits/actions/runs/38146426254)
  (déclenchement manuel, sans PR). Détail : `PROJECT_STATUS.md`.
- Fusionné dans `main` (11/10) par les PR #14 et #15 ; `main` = `claude-suivi-smsi`. Publiée le 12/10 : étiquette et [release v3.1.0](https://github.com/yousername-ha/suivi-audits/releases/tag/v3.1.0) (images signées) ; branches nettoyées (`main`, `claude-suivi-smsi`, `legacy` ; anciennes branches sous `archive/*`). Reste : validation du RSSI sur son serveur.
- Aucune donnée réelle ni aucun secret dans le dépôt.

## État et preuves

- 40 domaines inventoriés ; 27 validés
  automatiquement dans le périmètre décrit ; 6 partiels.
  6 familles sans remplacement Sauge complet
  identifié ; leur source legacy demeure.
- A, B1, B2a/B2b, C, G/H/K et début E ont des implémentations. B2 complet et E
  complet ne sont pas déclarés terminés. D/J/I/F exclus ; L non réalisé.
- [CI du code analysé](https://github.com/yousername-ha/suivi-audits/actions/runs/38087692231) : 587 Vitest et 143 Playwright, cinq jobs verts,
  installation, rollback, restauration et persistance compris.
  [CodeQL](https://github.com/yousername-ha/suivi-audits/actions/runs/38087692214) vert. Une seule tentative de chacun.
- Audit documentaire : **360 tests locaux sans base réussis**. Aucun test API,
  déploiement, restauration ni migration rejoué pendant cette mission.
- Dernier lot code : Trivy images 6 → 3, toujours bloquant HIGH/CRITICAL ;
  annulation CodeQL obsolète. Aucun nouveau numéro d’application pour ce lot.
- Dernier correctif fonctionnel : clic Pilotage rétabli et sauvegarde sans
  cron supplémentaire (cc285b4), updater avec GNU find et verrous de rollback
  corrigés, puis préversion **v3.0.2** au commit `fad0205`.
- 5 bugs corrigés et validés automatiquement ;
  0 bugs ouverts confirmés dans le registre.
  L’ergonomie signalée par l’utilisateur reste **CORRIGÉ NON VALIDÉ** humainement.
  « Aucun bug ouvert enregistré » ne signifie pas « aucun bug possible ».
- Résultat du test du serveur utilisateur **NON REÇU** ; aucun PV accepté.

## Assistant RSSI : réalignement du 14/11/2026

`claude/assistant-rssi` a repris `claude-suivi-smsi` (refonte Neon, pyramide des périmètres ADR 0092, jeu de démonstration).
Migrations de l'assistant : `055` à `057`, puis **`063` à `069`** (l'application a `058` à `062`). La version 7.0.0 est publiée sans l'assistant : ses entrées restent sous « Non publié » ;
backlog DEV-017 et DEV-018.
Les destinataires des rappels et des questions suivent la pyramide (`grc_smsi_visible`). Détail et contrôles : dernier
addendum de l'ADR 0086. Une recette locale antérieure doit être recréée. Jamais essayé sous Docker ni en CI complète ;
captures de référence à régénérer.

## Assistant RSSI : réalignement du 13/11/2026

`claude/assistant-rssi` a repris `claude-suivi-smsi` (6.3.0, ADR 0088 à 0091). Migrations de l'assistant renumérotées :
`055` à `057`, puis `060` à `066` (l'application a pris `058` et `059`). Outil `applications_a_integrer` retiré ; couverture lue
par `Grc.couverture`. Détail : dernier addendum de l'ADR 0086. Une recette locale antérieure doit être recréée. La copie
construite de `packages/shared` se refait par `pnpm --filter @suivi/shared build` (les tests web la lisent).

## Assistant RSSI : panneau global (12/11/2026, branche `claude/assistant-rssi`)

Portage de l'interface validée du paquet « assistant-ia-implementation-2026-11-12 » (frontend de référence `04a310f` sur
`codex/refonte-neon-main`), **sans modification du backend**. Session « Assistant RSSI intégré plateforme »
(`session_01EnWdzfTjPHLznQbaTS7Ugc`).

- **Fichiers ajoutés** : `apps/web/src/assistant/AssistantGlobal.tsx` (hôte `AssistantGlobal`, panneau `PanneauAssistant`,
  formulaires `Decision` et `MissionForm`), `IdentiteAssistant.tsx` (avatar, icônes), `contrats.ts`, `cles.ts`,
  `packages/ui/src/neon-assistant.css`, `apps/web/test/assistant-global.test.ts` (9 cas).
- **`contrats.ts`** : les interfaces du pont sont remplacées par des alias des DTO de `@suivi/shared` (`EtatAssistantDto`,
  `ConversationAssistantDto`, `ConversationAssistantDetailDto`, `MessageAssistantDto`, `SourceAssistant`,
  `PropositionAssistantDto`, `MissionAssistantDto`, `ProfilAssistant`) ; longueurs maximales lues dans les constantes
  partagées (`LONGUEURS`). Restent locales : `NotificationAssistant` (la liste `/api/grc/notifications` n'a pas de contrat
  partagé), `messageAEnvoyer`, `contexteJoint`, `indisponibilite`, `estNotificationAssistant`, `pointEnAttente`, et le
  nouveau `conversationDuChemin`.
- **Raccordements** : `Layout.tsx` monte `<AssistantGlobal onPinned=…>` en frère du contenu, hors de l'Outlet, et pose
  `data-assistant-pinned` sur `.shell` ; l'entrée de menu « Assistant RSSI » est retirée. `main.tsx` : `/admin/:tab?` passe
  dans le cadre authentifié commun derrière la garde enfant `RequireAdministration` (`canAdminArea`), `RequireAuth` ne
  reçoit plus `admin`. `packages/ui/src/styles.css` importe `neon-assistant.css` une seule fois (ce dépôt n'a pas `neon.css`).
- **Écarts d'adaptation avec le paquet** : droits lus par `useCan` (plus par chaînes) ; « Demander un suivi » et la lecture
  des missions exigent `assistant:administrer`, parce que les routes des missions l'exigent sur cette branche (le paquet
  supposait `assistant:modifier`) ; une source de type `document` (périmètre vide) n'offre pas de lien de périmètre ; la
  suggestion sur la « revue des accès » est remplacée (module retiré, ADR 0087) ; règle `.as-dock .rr-kicker` ajoutée à la
  feuille (la classe venait d'une feuille de la refonte).
- **Une seule interface de dialogue** : `AssistantPage` (`/assistant/:id?`) devient « Suivi de l'assistant RSSI » (rondes,
  propositions, questions) et n'affiche plus de conversation. Un lien direct `/assistant/:id` ouvre la conversation dans
  le panneau, dans son profil réel. La page de suivi est liée depuis l'onglet « Pour vous ».
- **Caches** : clés `['assistant-global', <id du compte>, …]` ; les réglages et les décisions prises sur la page de suivi
  invalident cette racine. La purge de session existante (`isPrivateSessionQuery`) s'applique.
- **Contrôles exécutés le 12/11/2026** (Node 22) : `tsc` web ; Vitest web 27 fichiers 227/227 (dont 9 de l’assistant global)
  et UI 235/235 ; ESLint et Prettier ; `vite build`. Recette dans un navigateur réel sur l'**API réelle** (base de test),
  relais réel et **faux fournisseur de modèle** : 18 points vérifiés (panneau fermé au démarrage, pas d'entrée de menu,
  brouillon remis à zéro au rechargement et conservé entre rubriques et vers `/admin`, corps strict `{texte}` avec contexte
  joint visible, sources du serveur, rappel reçu sans ouverture forcée, lecture d'un rappel, largeur réservée à 1920 px
  mais pas sur `/cartographie`, lien direct, pas de second dialogue, Échap et retour du focus, 1366×768 sombre dans la
  hauteur), aucune erreur de console.
- **Non exécuté** : les dix scénarios Playwright et les analyses Axe du paquet (ils dépendent de supports de la refonte,
  non portés) ; les seize dispositions d'écran et la taille 150 % (deux dispositions vues) ; réponse à une question,
  avis, décision, mission et séparation des profils dans le panneau (couvertes par les tests du service, pas par une
  recette du panneau) ; Mistral réel à travers le panneau ; pile Docker. Les preuves historiques du paquet ne sont pas
  des tests de cette branche.
- **Reste à faire** : porter des scénarios de bout en bout sur les supports du dépôt ; contrôler les tailles d'écran
  restantes ; la feuille de l'assistant garde ses tailles en pixels (hors périmètre du test de charte, limité à
  `apps/web/src`).

## Prochaine action

Recetter sur le serveur de l’utilisateur : version/santé, clic Pilotage,
sauvegarde complète depuis le menu et téléchargement des données existantes
(TEST-041), puis acceptation ergonomique (TEST-042). Un ancien updater demande
un premier redéploiement ; une image immuable ancienne ne se corrige pas seule.
Consulter [le plan de reprise](docs/01_REPRISE_IA/PLAN_REPRISE.md).

Ensuite cadrer les reprises v2 restantes et compléter B2/E selon les sources
officielles disponibles. Ne pas démarrer D/J/I/F par déduction.

## Démarrer et vérifier

Développement local : installer les dépendances puis
`docker compose -f docker-compose.dev.yml up`, interface `http://localhost:5173`.
Cette pile locale ne comporte pas tous les services d’exploitation production.

```bash
git status --short --branch
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm build
pnpm --filter @suivi/shared test
pnpm --filter @suivi/ui test
pnpm --filter @suivi/web test
node --test scripts/tests/publication.test.mjs
python3 -m unittest discover -s scripts/tests -p test_updates.py
```

Ces commandes supposent Node 26+, pnpm 10.34.6 et un clone de développement.
L’installation de dépendances accède aux registres externes ; elle n’a pas été
rejouée pendant l’audit, car les dépendances étaient présentes. Les tests API,
`pnpm test` et les recettes Docker demandent une base et un environnement
explicitement dédiés. Leur setup peut supprimer les bases `suivi_t_%` :
ne jamais les pointer vers une base partagée ou de production.

Installation/serveur : suivre [le guide CI de référence](docs/INSTALLATION.md),
complété par [le guide de cette reprise](docs/06_GUIDES/GUIDE_INSTALLATION.md).
Dans le dossier installé, contrôles en lecture :

```bash
sudo docker compose ps -a
sudo docker compose logs --tail=100 app web gateway updater
```

Les logs peuvent contenir des informations privées : ne pas les committer.
Ne pas écraser .env, changer DATA_DIR, supprimer les données ou utiliser un
reset pour débloquer Git. Aucun secret dans cette documentation.

## Documents avant intervention

[AGENTS](AGENTS.md) → [PROJECT_STATUS](PROJECT_STATUS.md) →
[index](docs/00_INDEX.md) → [DAT](docs/03_ARCHITECTURE/DAT.md) →
[registre fonctionnel](docs/02_FONCTIONNALITES/INVENTAIRE_FONCTIONNEL.md) →
[comparaison v2](docs/02_FONCTIONNALITES/COMPARAISON_ANCIEN_NOUVEAU.md) →
[recette](docs/05_RECETTE/RAPPORT_RECETTE.md) →
[backlog](docs/08_PILOTAGE/BACKLOG.md).

Le dépôt reste privé et main est toujours `b148c1ba303954b7023996fce3d0eff2923326b5`.
[PR #12](https://github.com/yousername-ha/suivi-audits/pull/12) constatée ouverte
en brouillon, sans auto-merge. La documentation a été publiée sur cette branche
au commit `7cc35dc` après demande explicite. La CI historique ci-dessus reste
une preuve de c704fa6 ; la publication documentaire a déclenché les workflows
habituels. Aucun déploiement ni fusion.

## Entretien du dépôt

Nettoyage du 11 octobre : ancien prompt et rapport ponctuel retirés ; consignes
Claude regroupées autour d’AGENTS, exclusions de dossier absent supprimées,
renvois historiques clarifiés. Voir [diagnostic](docs/archive/diagnostics/2026-10-11-nettoyage-depot.md)
et [preuves](docs/05_RECETTE/preuves/2026-10-11-nettoyage.json). Les sources
applicatives, données de départ, archives et références de test sont préservées.

La CI documentaire de 7cc35dc a échoué sur une simulation API de retour arrière ;
qualité, guide et CodeQL passent. Voir le diagnostic de nettoyage. La preuve
complète verte de c704fa6 reste historique ; la prochaine CI sera celle du
nettoyage publié. Cause de l’échec NON CONFIRMÉE à ce stade.
