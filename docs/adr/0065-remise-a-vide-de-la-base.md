# ADR 0065 — Remise à vide de la base pour la recette

- Statut : acceptée
- Date : 2026-10-27
- Contexte : demande du RSSI du 27/10/2026 : un bouton rouge pour « purger la base et revenir à vide », afin de faciliter la recette. Choix du RSSI : portée **au choix à chaque fois** (données de travail seulement, ou tout comptes compris) et **interrupteur désactivé par défaut**.

## Décision

1. **Où.** Administration > Sauvegardes et restauration, panneau « Remise à vide de la base » (administrateurs seulement : `administration:administrer`). Aucune carte nouvelle : la page d'Administration et ses captures de référence ne changent pas.
2. **Interrupteur.** « Autoriser la remise à vide sur ce serveur » est **désactivé par défaut**. L'activer exige le code de double authentification ; le désactiver n'en exige pas. Désactivé, le bouton rouge n'apparaît pas et la route refuse (403) sans consommer le code. La portée « tout » efface aussi ce réglage : la fonction redevient désactivée.
3. **Deux portées, deux phrases.** « Données de travail » (phrase `VIDER LES DONNÉES`) efface tout ce qui a été saisi ou importé (pilotage, risques, actions, écarts, documents, référentiels et kit importés, configuration GRC publiée) et garde comptes, groupes, rôles, réglages : la session reste valable. « Tout » (phrase `TOUT EFFACER`) efface en plus comptes, groupes, fonctions, rôles personnalisés, réglages, calendriers de plateforme : retour à l'écran d'installation, avec un **nouveau jeton** émis dans les journaux du service comme à la première installation. La phrase d'une portée ne vaut pas pour l'autre.
4. **Avant d'effacer** (contrôlé sous le verrou consultatif des sauvegardes) : interrupteur actif, phrase exacte, code de double authentification valide (même limiteur et même anti-rejeu que l'installation d'une mise à jour), **sauvegarde réussie de moins de 30 minutes**, aucune sauvegarde ni opération d'exploitation en cours. Sans sauvegarde récente, la demande est refusée (409) et l'écran dit de la lancer d'abord : l'API n'a pas d'accès shell, la sauvegarde reste l'affaire de l'exécutant serveur.
5. **Effacement.** Une seule transaction. Les triggers d'immuabilité (décisions, versions publiées, évaluations, historiques) sont **suspendus puis rétablis dans cette même transaction** (`ALTER TABLE … DISABLE/ENABLE TRIGGER USER`, l'API étant propriétaire de ses tables), les tables sont vidées par un seul `TRUNCATE … RESTART IDENTITY`, puis le service est réamorcé comme au démarrage (état initial vide, configuration par défaut, jeton si plus aucun compte). Au moindre échec, tout est annulé. C'est le **seul chemin** qui contourne l'immuabilité.
6. **Jamais touché** : journal d'audit (qui reçoit `remise_a_vide.executee` avec la portée), historique des migrations, sauvegardes, opérations et mises à jour, rôles prédéfinis, réglages à valeur unique créés par les migrations (modules activés, politique métier, paramètres d'investissement, types de processus).
7. **Garde contre l'oubli.** Chaque table du schéma est classée dans `apps/api/src/remise-a-vide.ts` (système, configuration, travail). Un test échoue si une table nouvelle n'est pas classée ou si le classement contient une table inconnue.

## Limites

- Les autres personnes connectées doivent recharger la page ; les documents sont stockés en base (aucun fichier à supprimer).
- Les journaux du conteneur et les archives de sauvegarde ne sont pas effacés.
- Les réglages à valeur unique listés en 6 ne reviennent pas à leur valeur d'origine.
- Fonction pensée pour un serveur de recette : sur un serveur de production, laisser l'interrupteur désactivé.

## Addendum du 23/11/2026 — régénérer la démonstration depuis l'écran

Demande du RSSI du 23/11/2026 : un bouton pour régénérer les jeux de test directement dans la plateforme. Choix du RSSI
(23/11/2026) : **les protections de la remise à vide**.

1. **Où.** Même panneau, même fenêtre : un troisième choix, « Les données de travail, puis recharger la démonstration »,
   entre les deux portées. Il n'apparaît donc que si l'interrupteur est actif (désactivé par défaut, à laisser désactivé en
   production).
2. **Garde-fous.** Ceux de la portée « données de travail » (point 4) : interrupteur, **phrase propre**
   `RÉGÉNÉRER LA DÉMONSTRATION` (celle des données de travail ne vaut pas pour elle, ni l'inverse), code de double
   authentification, sauvegarde réussie de moins de 30 minutes, exploitation libre, administrateurs seulement. Le choix est
   refusé avec la portée « tout » (les comptes seraient effacés avant le chargement).
3. **Effet.** Effacement des données de travail (point 5, inchangé), amorçage comme au démarrage, puis chargement du jeu
   de démonstration fictif : le même que `suivi jeu-de-test` et que la case de l'installation (`chargerJeuDeTest`, par
   l'API publique, au nom de l'administrateur qui le demande), module Vulnérabilités compris, sans aucun appel vers
   Tenable. Environ une minute, dans la même requête (comme à l'installation).
4. **Journal.** `remise_a_vide.executee` (portée « travail »), puis `remise_a_vide.demonstration_chargee`, ou
   `remise_a_vide.demonstration_echec` avec le message d'erreur. Un échec du chargement laisse la base vide : l'effacement
   est déjà fait ; l'écran le dit et la régénération peut être relancée.
5. **Contrat.** `RemiseAVideRequest.demonstration` (facultatif, portée « travail » seulement), `phrases.demonstration`
   dans l'état, `demonstration: 'chargee' | 'echec'` dans le résultat. Aucune migration, aucun droit nouveau, aucune
   dépendance.

## Addendum du 15/12/2026 — instance de test : charger les données de test, tout effacer

Demande du RSSI du 15/12/2026 : « un bouton pour ajouter des données de test […] Et un bouton pour effacer tout et avoir
l'instance de zéro comme une fresh install avec quand même recette / recette ».

1. **Où.** Administration > Configuration système : panneau « Instance de test » en tête de la page, au-dessus des cartes.
   Il n'apparaît **qu'en recette locale** (adresse du site « localhost » **et** double authentification désactivée,
   `MFA_REQUIRED=false` : la condition de `suivi recette-locale`, `refusPosteDeTest` dans `apps/api/src/recette-locale.ts`)
   et pour le droit `administration:administrer`. L'état est lu par `GET /api/admin/instance-de-test` (`active`).
2. **Garde-fous.** Les deux actions (`POST /api/admin/instance-de-test/donnees` et `/effacement`) passent par `route()`
   (session, droit `administration:administrer`, origine, jeton CSRF) et répondent **404 hors recette locale**, sans rien
   toucher. Une seule action à la fois (409). Ni interrupteur, ni sauvegarde récente, ni code de double authentification :
   la recette locale n'en a pas (double authentification désactivée) et elle est jetable, ce qui est précisément la condition
   contrôlée. « Tout effacer » exige la phrase `TOUT EFFACER` (celle de la portée « tout »), recopiée dans la fenêtre de
   confirmation (ConfirmDialog de la charte, paramètre `phrase`).
3. **Charger les données de test.** Le jeu fictif de `suivi jeu-de-test` (`chargerJeuDeTest`, par l'API publique, au nom de
   la personne), complété le même jour (`demo-rubriques.ts`) : rôles et groupes de machines reliés aux fournisseurs,
   produits surveillés reliés aux machines, surface externe par deux imports Silène fictifs, deux imports de l'Active
   Directory, délais et instantanés des tendances, contacts des fournisseurs, « Qui décide quoi », documents et liens. Sur
   une instance qui contient déjà des données de pilotage, refus (409, `non_vide`) : l'écran propose « Tout effacer »
   d'abord (choix le plus simple, sans effacement implicite). Un échec en cours de route laisse les données déjà chargées
   (500, détail au journal) : « Tout effacer », puis recommencer.
4. **Tout effacer.** Portée « tout » (point 5, même transaction, mêmes déclencheurs suspendus puis rétablis), plus, dans la
   même transaction, les réglages à valeur unique remis à l'état d'une installation neuve : modules tous actifs, assistant
   non réglé et profils par défaut, politique de sauvegarde et niveau du journal technique par défaut, flux vers l'extérieur
   voulus fermés (l'état appliqué reste rapporté par l'exécutant). Puis amorçage comme au démarrage, **sans jeton**, et
   compte administrateur `recette` / `recette` recréé par la route d'installation normale (`installerRecetteLocale` :
   nouveaux poivre et clé de secours, aucun changement de mot de passe imposé). La session de la personne disparaît avec les
   comptes : l'écran ferme la session locale et revient à la connexion.
5. **Jamais touché** (point 6, inchangé) : journal d'audit, historique des migrations, sauvegardes, opérations et mises à
   jour, rôles prédéfinis ; restent aussi la politique métier publiée (versions immuables) et les types de processus.
6. **Journal.** `remise_a_vide.executee` (portée « tout », `installationNeuve`), `instance_de_test.effacee`,
   `instance_de_test.donnees_chargees`, `instance_de_test.donnees_refusees`, `instance_de_test.donnees_echec`, en plus de
   `jeu-de-test.loaded`.
7. **Contrat.** `InstanceDeTestEtat`, `InstanceDeTestEffacement`, `InstanceDeTestEffacee`, `InstanceDeTestChargee`
   (`packages/shared/src/instance-de-test.ts`). Aucune migration, aucun droit nouveau, aucune dépendance.
