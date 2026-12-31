# Journal des modifications

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Numérotation : [versionnage sémantique](https://semver.org/lang/fr/) (`MAJEUR.MINEUR.CORRECTIF`). Chaque version publiée correspond à une étiquette `vX.Y.Z` et aux images `ghcr.io/yousername-ha/suivi-audits-api` et `suivi-audits-web` de même numéro.

## [Non publié]

- Texte plus compact dans toute l'application (demande du RSSI, [ADR 0124](docs/adr/0124-echelle-de-texte-compacte.md)) : texte courant 13 px (14 auparavant), libellés 12 px (13), titres de page 20 px (24). Les champs et les boutons gardent leur hauteur, les pages leur largeur, les écrans muraux leur taille. Mon compte > « Taille d'affichage » à 115 % redonne à peu près l'ancien texte (session « Imaginer des écrans inspirés de Tenacy »).

- Tâches récurrentes : changer le responsable d'une tâche (« Attribuer à ») vaut aussi pour ses occurrences déjà créées et pas encore validées ; l'ancien responsable n'y accède plus, les occurrences validées ne changent pas. Un rôle attribué sur une tâche vaut de même pour ses occurrences. Auparavant, un contributeur ajouté sur une tâche ne pouvait pas valider l'échéance en cours (demande du RSSI, [ADR 0123](docs/adr/0123-metriques-des-taches-recurrentes.md)). (session « Associer des métriques aux tâches récurrentes »)

- Fiche d'une tâche récurrente refaite (demande du RSSI, constat RSSI-15) : quatre onglets, « Tâche », « Planification », « Jours exclus » et « Liens ». Les réglages aux noms techniques (« start », « time », « count »…) deviennent « Première échéance », « Heure », « Fin de la série » (sans fin, à une date, après un nombre d'échéances), « Rappel » et « Série active ». (session « Associer des métriques aux tâches récurrentes »)

- Tâches récurrentes : une ou plusieurs métriques s'associent à une tâche (demande du RSSI, [ADR 0123](docs/adr/0123-metriques-des-taches-recurrentes.md)). Une métrique est un chiffre brut, avec un nom et une unité. Déclarer une occurrence « Réalisée » demande la valeur de chacune. L'indicateur porte désormais une formule sur ces métriques (`+ - * /` et parenthèses), l'unité du résultat et la cible : ses valeurs se calculent à chaque validation et alimentent les objectifs, la synthèse et les tableaux de bord. Rouvrir puis revalider corrige la valeur au lieu d'en ajouter une. Les indicateurs sans formule se saisissent à la main, comme avant. Migration additive `112`. (session « Associer des métriques aux tâches récurrentes »)

- Métriques, affichage validé par le RSSI (31/12/2026) : tuiles de saisie avec écart, cible et courbe, aperçu des indicateurs alimentés, page « Métriques » (évolution, modifier, dupliquer, créer un indicateur, supprimer), association par étiquettes. Les courbes des indicateurs passent au rouge exactement au seuil et une bulle détaille chaque mesure. Quand la cible change, les mesures passées gardent la leur (choix provisoire, [ADR 0123](docs/adr/0123-metriques-des-taches-recurrentes.md)). (session « Associer des métriques aux tâches récurrentes »)

- Images techniques mises à jour (contrôle de sécurité du 31/12/2026, demande du RSSI) : PostgreSQL 18.7 (18.6 auparavant) et 17.12 pour la migration depuis la version 17, ClamAV 1.5.5, Node 26.15.1 (26.12.1 auparavant) et Caddy 2.11.9 (2.11.7 auparavant). Ces versions corrigent des failles publiées en novembre et décembre 2026. La CI relève désormais aussi, sans bloquer, les failles des paquets des images PostgreSQL et ClamAV ([ADR 0063](docs/adr/0063-chaine-de-publication-durcie.md)). Le frontal change : il sera mis à jour avec l'application, avec une courte coupure. (session « Contrôler la sécurité des briques techniques »)

- Validation de la refonte Verre (30/12/2026, demande du RSSI) : première passe complète des parcours de bout en bout sur `refonte-verre`. Défauts corrigés : sur téléphone et tablette, l'accueil garde son titre « Bonjour » pour les lecteurs d'écran (il disparaissait entièrement) et la légende des référentiels du bandeau des flux passe sous le dessin au lieu de s'écrire une lettre par ligne ; la frise du plan d'actions retrouve les bascules « Jours fériés » et « Autres calendriers » en fond (ADR 0047), éteintes par défaut ; dans la fenêtre d'un fournisseur, le bas des lettres des boutons n'est plus coupé ; dans le menu en thème clair, « Plateforme » ne se coupe plus en deux lignes sous son bouton rond. Performance : le menu fixe ne porte plus de flou d'arrière-plan, invisible à cet endroit mais recalculé à chaque image à cause des icônes animées ; sans carte graphique, une page au repos occupait un cœur de processeur. Les parcours de bout en bout sont adaptés au rendu Verre (menu en familles, fiches en fenêtre et en onglets, cartes de la Plateforme rangées par section), sans retirer de vérification. Dépendances : vite 8.3.8 et semver 6.3.2 et 7.8.6 (avis de sécurité), bibliothèque réseau Go 0.64.0 et Go 1.26.12 pour Caddy et l'exécutant (quatre avis de gravité haute dans la bibliothèque standard). L'exception Trivy sur go-jose v3, échue le 27/12/2026, est prolongée jusqu'au 27/01/2027 (décision du RSSI, ADR 0063). Outil de développement : `minimatch` 11.0.25 et `@isaacs/nonrecursive-glob-match` 1.1.13 (avis de sécurité), par exception ponctuelle au délai de 7 jours (décision du RSSI du 31/12/2026). Les captures de référence sont régénérées. CI : limites de temps relevées pour les tests (35 min) et les parcours (60 min), dépassées sur un exécuteur lent.

- Refonte Verre épurée et relue (31/12/2026, demande du RSSI). Retirés, sans changement à l’écran : environ 400 classes CSS et une trentaine de déclarations qui ne servaient plus, le décor caché de l’écran de connexion (il restait dessiné en continu derrière le panneau), l’essai de polices et ses trois polices, et les préférences d’affichage sans effet (accueil, forme des onglets, boîte d’outils) ; un réglage déjà enregistré est ignoré à la lecture. Les essais de fenêtres et de menu sont terminés, le rendu par défaut est gardé : les deux boutons d’essai de l’en-tête et le réglage « Fenêtres (essai) » de Plateforme > Apparence disparaissent. Corrigés à la relecture : choisir de nouveau le même fichier après un refus, un échec ou un retrait relance bien l’envoi (logos, documents, imports) ; dans la fiche d’un fournisseur, les évaluations par le clausier qui ne peuvent pas être lues sont annoncées comme indisponibles au lieu d’un chargement sans fin. (session « Épurer et relire la refonte Verre »)

- Verre dispose d’un générateur du ZIP Windows de recette EBIOS et d’un diagnostic local des services. Les lanceurs conservent les volumes à l’arrêt.

- Dossier Verre actualisé après vérification des repères EBIOS sur une installation Docker neuve. La consigne de reprise couvre désormais leur contrôle après renommage.

- Études EBIOS RM : les repères « S1, S2… » des scénarios sont enregistrés par le serveur ([ADR 0122](docs/adr/0122-reperes-enregistres-des-scenarios-ebios.md), décision du RSSI du 23/12/2026, « Numéro enregistré »). Chaque scénario stratégique et opérationnel reçoit à sa création un numéro propre à son étude, jamais réutilisé ni modifiable par le client : renommer, trier, ajouter, supprimer, recharger ou changer de navigateur ne change plus le numéro affiché ni celui des autres scénarios. La carte de l'atelier 4, la matrice et la liste de l'atelier 5 et la synthèse affichent le même « S » suivi du repère (la synthèse affichait un numéro nu), y compris dans les noms accessibles ; la couleur d'un chemin de la carte suit le repère. Après une suppression, la suite garde un trou (S1, S3). L'ordre d'affichage, alphabétique, est inchangé. Un scénario rattaché à une autre étude y reçoit le numéro suivant. Migration `111`. (session « Version de test GitHub Codex/Verre-bleu »)

- Style Verre : la police de l'interface devient Open Sans (décision du RSSI, police des images de référence), à la place d'Inter ; elle est servie avec l'application (SIL OFL, licence à côté des fichiers), rien n'est chargé de l'extérieur. L'échelle des tailles et des graisses ne change pas ; la chasse fixe reste JetBrains Mono. (session « Version de test GitHub Codex/Verre-bleu »)
- Actions et Tâches récurrentes : le registre des fiches s'ouvre en fenêtre depuis un bouton de la barre d'outils (« Registres de tâches », « Registres d’actions ») ; la liste des fiches n'est plus affichée sous le planning des tâches récurrentes (demande du RSSI). La fenêtre est refaite en vrai registre (demande du RSSI), au vocabulaire des pages Tâches récurrentes et Vulnérabilités et au même rendu sur les deux pages : fenêtre large à hauteur stable, synthèse (« 6 tâches · 2 en retard »), recherche, onglets comptés soulignés de cyan (tâches : Toutes, En retard, À jour ; actions : Ouvertes par défaut, En retard, Terminées, Toutes), tableau à en-tête collant et rangées alternées, liseré rose des lignes en retard, tri par intitulé, échéance, priorité ou tenue, pied « N affichées sur M » et état vide avec « Effacer la recherche et les filtres ». Tâches : rythme, responsable, prochaine échéance et tenue, pastille « Inactive » pour une série en pause ; actions : état et résultat, priorité, responsable et échéance. Correction de conception (demande du RSSI : « un registre contient des actions ») : la fenêtre s'ouvre sur la liste des registres de la famille qui portent le périmètre affiché (« Registres d’actions », « Registres de tâches récurrentes ») : nom, description et pastilles (statut du plan, « Par défaut », « Restreint », « Archivé »), responsable du plan, nombre d'actions ou de tâches, retards, avancement du plan ou tenue des tâches, périmètres ; recherche, tri, bascule « Archivés » et « Créer un registre » (même formulaire que l'écran Registres et droits, famille fixée, périmètre affiché proposé ; le registre créé s'ouvre aussitôt). Un clic sur un registre ouvre son contenu dans la même fenêtre (« ← Registres », nom, synthèse, le tableau des fiches de ce registre) ; « Ajouter une action » ou « Ajouter une tâche récurrente » crée la fiche dans ce registre (registre d'accueil préréglé dans l'éditeur), le menu « ⋯ » d'une ligne propose « Déplacer vers un autre registre » (commande existante : aperçu de l'impact, motif, confirmation) et « Gérer le registre » mène à sa fiche. La bascule « Occurrences récurrentes » disparaît : les occurrences vivent dans les registres de tâches récurrentes, avec leur série. La fenêtre se ferme quand on ouvre ou ajoute une fiche et se rouvre sur le registre quitté. Aucun changement de donnée, de droit ni d'API. (session « Version de test GitHub Codex/Verre-bleu »)
- Page Tâches récurrentes, refonte visuelle (demande du RSSI), dans le vocabulaire du module Vulnérabilités : fond indigo profond, surfaces à plat aux angles nets, filets fins. Les quatre indicateurs forment un seul bandeau à filets verticaux (grand chiffre, libellé, précision en gris ; barre de progression fine sous « Tenue des échéances »). Les vues (Frise, Liste, Calendrier) et les échelles du planning deviennent des onglets écrits soulignés de cyan. Le planning des séries est posé sur la page en rangées alternées sans cadre : liseré rose pour une série en retard, nom de la série écrit en entier avec son rythme et son responsable en gris dessous, colonne d'aujourd'hui en cyan fin, repères d'occurrence en anneaux fins (coche, croix, tiret, point, « ! », pointillés : la forme dit le sens, la couleur le double), total en chiffres simples et résultats en mini-barres fines. Le registre des séries gagne les colonnes Rythme, Responsable, Prochaine échéance (avec pastille d'état) et Tenue (pourcentage et mini-barre), calculées sur les fiches déjà lues, et un bouton discret « ⋯ » pour « Autres actions ». Vue Liste et calendrier au même vocabulaire (rangées alternées, pastilles contournées, jour courant en cyan) ; fenêtres et volet « … » à en-tête sobre, journal des résultats en lignes à liseré. Thème clair harmonisé ; contrastes AA vérifiés. Le plan d'actions et les autres rubriques ne changent pas. Aucun changement de donnée, de droit ni d'API. (session « Version de test GitHub Codex/Verre-bleu »)

- Module Vulnérabilités, refonte visuelle (demande du RSSI) : fond indigo profond, panneaux à plat aux angles nets, sans ombre ni cadres empilés, filets fins. Les trois rangées d'onglets deviennent deux niveaux soulignés de cyan (le groupe, puis la page) ; aucune page ni adresse ne change. Les tableaux ont des rangées alternées sans bordure, une ligne par élément (titre tronqué, nom entier en info-bulle), des pastilles contournées et une mini-barre à côté des nombres (machines touchées, score EPSS, part dans les délais). La vue d'ensemble regroupe le niveau d'alerte (anneau), les chiffres clés avec leur évolution sur 7 jours et les failles par priorité avec leurs nouvelles ; les secteurs se lisent en barres segmentées par priorité, le journal en lignes à liseré, les capteurs en cartes d'inventaire. Le bandeau des alertes critiques devient une bande discrète, toujours visible. Thème clair harmonisé ; contrastes AA vérifiés. Aucun changement de donnée, de droit ni d'API. (session « Version de test GitHub Codex/Verre-bleu »)

- « Verre », style unique (ADR 0121, lot B) : le code des anciens styles « Sauge » et « Clair bleuté » est retiré. Chaque écran n'a plus qu'un rendu, celui de « Verre », inchangé à l'écran : les variantes d'affichage qui ne servaient qu'aux anciens styles (anciennes listes des documents, des liens, de la veille réglementaire, des fournisseurs, des plans et des parties intéressées, ancienne frise des actions, anciennes cartes du tableau de bord et de la vue d'ensemble des vulnérabilités…) disparaissent, ainsi que le bloc « Clair bleuté » de la charte et ses couleurs. L'aide en ligne ne parle plus que de ce qui s'affiche (radar « Situation » des vulnérabilités, tri des documents par la liste « Trier »). Aucune migration ; le réglage `apparence.style` reste dans l'API avec la seule valeur `verre`. (session « Version de test GitHub Codex/Verre-bleu »)

- « Verre » devient le seul style de l'application (décision du RSSI du 15/12/2026, ADR 0121) : les styles « Sauge » et « Clair bleuté » sont retirés, ainsi que le choix « Style de l'application » de Paramètres > Apparence et son aide. Le thème sombre est celui par défaut ; le thème clair reste au choix de l'instance (Paramètres > Apparence) et de chacun (Mon compte, bouton du thème de l'en-tête). La page de connexion, l'installation et les pages d'erreur s'affichent en « Verre » dès le premier rendu. Un style déjà enregistré (« Sauge », « Clair bleuté » ou absent) est relu comme « Verre », sans migration et sans perdre les autres réglages d'apparence. Le retrait du code propre aux anciens styles suit dans un second lot. (session « Version de test GitHub Codex/Verre-bleu »)

- Recette locale (poste de test sur `localhost`, double authentification désactivée) : un panneau « Instance de test » en tête d'Administration > Configuration système, réservé aux administrateurs et absent de tout serveur réel, propose deux boutons. « Charger les données de test » remplit toutes les rubriques d'un établissement de santé fictif ; il est refusé si l'instance contient déjà des données. « Tout effacer… » demande de recopier `TOUT EFFACER`, remet l'instance comme une installation neuve (données, comptes et réglages ; le journal d'audit est gardé), recrée le compte `recette` / `recette` et ramène à l'écran de connexion. Le jeu de données fictif complète les rubriques restées vides : rôles des serveurs et groupes de machines reliés aux fournisseurs, produits surveillés reliés à leurs machines, surface externe (deux rapports Silène fictifs), deux imports de l'Active Directory, délais et tendances des vulnérabilités, contacts des fournisseurs, matrice « Qui décide quoi », documents et liens. La fenêtre de confirmation de la charte accepte une phrase à recopier. Addendum du 15/12/2026 de l'ADR 0065. (session « Version de test GitHub Codex/Verre-bleu »)

- En style Verre, le tableau de bord est allégé (demande du RSSI) : le bandeau des flux est moins haut, la pile « Référentiels » et le bouclier sont plus petits, les cylindres rouges et verts laissent place à de petits nœuds lumineux, les flux sont plus fins et rejoignent chacun le signe de son chiffre dans la liste ; le rouge d’alerte et le vert « à jour » sont adoucis. La grille « Niveau de risque » garde sa transparence : les cases vides ne portent plus qu’un voile léger de la teinte de leur niveau, les cases chiffrées gagnent un liseré lumineux et un halo doux. Les cases du « Plan d’action » sont plus fines, en verre teinté des couleurs de leur légende (rouge d’alerte adouci pour le retard) ; la priorité devient un fin contour or détaché de la case, et chaque entrée de la légende porte une pastille de sa teinte. Les styles Sauge et Clair bleuté ne changent pas ; les animations restent coupées quand le système demande moins de mouvement. (session « Version de test GitHub Codex/Verre-bleu »)

- Recette locale (poste de test sur `localhost`, double authentification désactivée) : le compte administrateur est toujours `recette`, mot de passe `recette`, sans changement imposé. Relancer `sudo docker compose exec app suivi recette-locale` (ou le script `scripts/dev/recette-locale.sh`) remet ce mot de passe et déverrouille le compte ; la commande reste refusée hors de `localhost` ou si la double authentification est exigée, et l'action est inscrite au journal d'audit. Ne jamais l'utiliser sur un serveur réel. (session « Version de test GitHub Codex/Verre-bleu »)

- Documentation Verre du 23 décembre 2026. Le dossier d’implémentation regroupe les règles d’interface, les composants et la recette EBIOS RM.

- Dans Verre, le plan technique de l’atelier 4 affiche les niveaux de risque initial et résiduel du registre. Les contours des étapes communes restent neutres quand les niveaux divergent. Le volet des scénarios peut être masqué. (session « Codex Verre bleu »)

- Dans Verre, chaque phase d’un scénario opérationnel EBIOS RM peut afficher un pictogramme et le logo d’un fournisseur du registre. Les parties prenantes liées affichent aussi leur logo dans l’atelier 3. (session « Codex Verre bleu »)

- Dans Verre, la carte interactive de l’atelier 4 EBIOS RM relie les quatre phases des scénarios opérationnels, permet de suivre un chemin et donne accès aux fiches. (session « Codex Verre bleu »)

- Dans Verre, les études EBIOS RM se reprennent au premier atelier non validé. Les cinq ateliers relient le cadrage, les sources et les scénarios au registre des risques et aux traitements. Les fiches regroupent les associations et signalent les modifications non enregistrées. (session « Codex Verre bleu »)

- Dans Verre, la tuile Revues échues filtre le registre des risques. La fiche propose les périmètres existants et un ajout par ligne pour les actifs, les processus, les menaces, les vulnérabilités et les conséquences. Chaque étape de la méthode affiche son statut. (session « Codex Verre bleu »)

- Dans Verre, le bouton + permet d’associer un processus, un enjeu ou un élément lié. La fiche objectif regroupe les actions, les moyens et les critères de réussite dans un volet repliable. (session « Codex Verre bleu »)

- Dans Verre, la fiche de réunion propose deux listes compactes pour les participants et les éléments examinés. Le bouton + permet de rechercher une suggestion ou de saisir une ligne. (session « Codex Verre bleu »)

- Dans Verre, les revues de direction regroupent les dix points à examiner en trois colonnes. La fiche sépare la réunion, les points, les décisions et les justificatifs. Une confirmation protège les modifications avant fermeture. (session « Codex Verre bleu »)

- Dans Verre, la barre et le compteur de chaque objectif signalent un résultat hors cible en rouge, un bilan incomplet en ambre ou un objectif atteint en turquoise. Les chiffres mesurés et les cibles se distinguent davantage. (session « Codex Verre bleu »)

- Dans Verre, les dalles des processus et leurs liens de suivi sont alignés. Une mesure hors cible apparaît en rouge selon le sens du seuil. (session « Codex Verre bleu »)

- Dans Verre, les objectifs et indicateurs se consultent par objectif ou par processus. Les sources et le suivi du processus se déplient sur place. Les anciens liens restent valables. (session « Codex Verre bleu »)

- Dans Verre, les résultats se lisent par objectif ou par famille de processus. Les filtres masquent les dalles sans correspondance. La fiche objectif regroupe les champs de planification et protège les modifications en cours. (session « Codex Verre bleu »)

- Dans Verre, le parcours ISO 27001 et HDS affiche le détail à côté des étapes filtrables. Les démarches regroupent les travaux en dalles. Le menu laisse la place aux commandes et les formulaires simples ont un pied allégé. (session « Codex Verre bleu »)

- Dans Verre, la synthèse du pilotage harmonise les chiffres, les anneaux et les jauges. Les titres ouvrent les registres autorisés. Les barres des plans distinguent les actions réalisées, à venir et en retard. La conformité affiche la part des exigences applicables entièrement mises en œuvre. (session « Codex Verre bleu »)

- Dans Verre, les fiches des plans affichent un résumé sans bandeau de boutons en bas. « Modifier » donne accès aux champs, à la corbeille avec confirmation et à l’enregistrement en haut de la fenêtre. (session « Codex Verre bleu »)

- Dans Verre, la vue Fiches des plans annuels réunit formations, sensibilisations, audits et exercices. Chaque dalle ouvre la fiche et propose une coche de réalisation indépendante. Les deux liens sous le calendrier ont été retirés. (session « Codex Verre bleu »)

- Dans Verre, les Plans annuels affichent la progression mensuelle et les retards. Le bouton + de chaque jour prépare une fiche datée. Fermer sans enregistrer ne crée aucune action. Un filtre permet d’isoler un type de plan dans les vues Mois et Année. (session « Codex Verre bleu »)

- Dans Verre, la fiche fournisseur regroupe le nom et le rattachement à gauche et le contact principal à droite. Les onglets masquent les compteurs à zéro. L’évaluation et les alertes de certificat ou de matrice RACI ouvrent directement leur onglet. (session « Codex Verre bleu »)

- Dans Verre, les dalles des rôles ouvrent la fiche en un clic. Le volet « Qui décide quoi » présente les approbateurs, les exécutants et les décisions à revoir. La matrice complète s’ouvre depuis ce volet ou depuis la fiche sans en perdre la saisie. (session « Codex Verre bleu »)

- Sécurité des images web et de mise à jour. La compilation de Caddy et de Cosign fixe `github.com/klauspost/compress` à la version 1.20.2 pour CVE-2026-116591. Cosign utilise aussi `github.com/go-openapi/swag/yamlutils` 0.27.1 pour CVE-2026-85280 (session « Codex Verre bleu »).

- Dans Verre, la fiche fournisseur regroupe les accès, ajuste la hauteur du répertoire et propose une recherche dès six contacts. La matrice RACI aligne les responsabilités par acteur et propose aussi une lecture par activité, privilégiée au-delà de six colonnes d’acteurs. (session « Codex Verre bleu »)

- En style Verre, la fiche d’un fournisseur corrige les derniers défauts de sa critique (lot 2) : une bande de synthèse sous le titre résume l’évaluation (évalué le…, à réévaluer, non évalué), la criticité, le SaaS, l’hébergeur HDS, la MFA, le SSO, le nombre de contacts, la prochaine échéance de certificat et les alertes de la matrice RACI ; les onglets portent leurs compteurs, et « Contrats » devient « Contrôles et certificats ». L’onglet « Fiche » règle aussi l’hébergeur HDS, la MFA et le SSO, rappelle le contact principal avec un lien vers l’onglet « Contacts » (le champ « Contact » du registre est gardé), donne une aide courte des termes (bastion, HDS, SaaS, critique, MFA, SSO, RACI), s’enregistre par Entrée, place sur le nom l’erreur qui le vise et dit pourquoi « Enregistrer la fiche » est grisé ; le bandeau « MFA non confirmée » ne vise plus qu’un service SaaS. Les contrôles se lisent en lignes qui se déplient, « Ajouter les contrôles types » n’ajoute plus de doublon, « Retirer le certificat » est un vrai bouton à corbeille. Les évaluations par le clausier apparaissent dans l’onglet « Évaluations », « Évaluer le fournisseur » rouvre la fiche après l’évaluation, « Détacher » un critère demande confirmation, les dates sont au format français. Accessibilité : le nom de la fenêtre est « Fiche de … » (logo hors du titre), l’en-tête ne double plus la bannière de la page, le corps n’est plus un arrêt de tabulation, les cases ont un contour de focus cyan et 24 px, la corbeille du logo (qui remplace la seconde croix) n’apparaît qu’au survol ou au focus ; un seul jeu d’icônes ; en-tête de hauteur fixe. Sur téléphone, les onglets passent sur deux lignes, les champs sur une colonne et le pied garde sa hauteur avec « Enregistrer la fiche » en entier. Les boîtes de confirmation ont un pied plat. (session « Version de test GitHub Codex/Verre-bleu »)

- En style Verre, la fiche d’un fournisseur s’ouvre dans une fenêtre plus grande (72rem au plus, plus haute) et ne perd plus de saisie : tant que des modifications ne sont pas enregistrées (champs de la fiche, matrice RACI, contact en cours), un repère « Modifications non enregistrées » s’affiche au pied et toute sortie (Échap, clic à côté, croix, « Fermer », « Évaluer le fournisseur », « Voir le parc ») demande « Quitter sans enregistrer ? » (« Rester » ou « Quitter sans enregistrer »). « Enregistrer la fiche » reste au pied sur tous les onglets, désactivé sans modification ; il enregistre aussi la matrice RACI et annonce « Fiche enregistrée ». Contacts et critères disent qu’ils s’enregistrent immédiatement et le confirment par une notification. Si quelqu’un d’autre a modifié la fiche entre-temps, l’enregistrement est refusé avec un message clair et un bouton « Recharger la fiche » (l’API accepte un If-Match facultatif sur l’empreinte de la fiche, rendue dans `sourceSha`). La matrice RACI se lit par défaut « qui décide quoi » (acteurs de chaque activité avec leur pastille R, A, C, I, alerte s’il manque un A ou un R) ; « Modifier la matrice » ouvre la grille, aux noms d’activité lisibles, aux flèches désactivées atténuées, et signale quand elle défile. (session « Version de test GitHub Codex/Verre-bleu »)

- En style Verre, la fiche d’un fournisseur garde sa place et sa hauteur d’un onglet à l’autre : la fenêtre est ancrée en haut, seul son contenu défile, l’en-tête, les onglets et le pied restent visibles. Le pied devient plat, sous un simple filet. L’onglet « Fiche » aligne ses champs sur deux colonnes, l’avertissement MFA passe en ton d’attention discret, les titres de section partagent une seule taille, la matrice RACI perd son cadre et « Nouvelle évaluation » devient « Évaluer le fournisseur ». Les boutons réagissent au survol et à l’appui, la croix de fermeture est agrandie. (session « Version de test GitHub Codex/Verre-bleu »)

- En style Verre, la fiche d’un fournisseur gagne un onglet « Contacts » : plusieurs interlocuteurs typés (technique, commercial, contractuel, sécurité, facturation, autre), avec nom, rôle, e-mail et téléphone cliquables, ajoutés par un bouton rond « + », modifiables et retirables. Le champ « Contact » de la fiche reste.

- En style Verre, la page des fournisseurs remplace ses liens et sa ligne de résumé par une rangée d’indicateurs (fournisseurs, non évalués, à réévaluer, critiques, SaaS sans MFA confirmée, contrôles en retard), qui filtrent la liste d’un clic, sauf « Contrôles en retard ». L’ajout devient un bouton rond « + » ; un bouton « … » mène aux critères personnalisés, aux évaluations de sécurité et aux fournisseurs par périmètre.

- En style Verre, les cartes des fournisseurs reprennent le dessin de la session « Codex Verre bleu » (carte entièrement cliquable, initiales en hexagone, accès SSO, MFA et bastion, pied « Non évalué … Détails »). Sur une carte « Non évalué », ce libellé propose l’évaluation par le clausier Conformité Numérique (Club RSSI Santé) ou par les critères personnalisés. Le détail d’une carte s’ouvre sous sa rangée entière : les autres cartes ne sautent plus.

- En style Verre, la fiche d’un fournisseur s’ouvre dans une fenêtre plus compacte ; son logo se change d’un clic sur son carré, marqué d’un petit crayon.

- En style Verre, le planning des tâches récurrentes repose directement sur la page, sans dalle autour.

- En style Verre, la barre d’outils des actions et des tâches récurrentes est épurée : un bouton rond « + » propose les deux ajouts, les actions closes s’affichent par un bouton rond (œil), « Plus de filtres » et « Tout afficher » deviennent des icônes, et la mention « adapté au rythme affiché » disparaît.

- En style Verre, « Tâches récurrentes » n’offre plus que trois vues (Timeline, Liste, Calendrier) et des lignes plus aérées. Les échéances hors période, les actions hors série et les séries proposées par la norme quittent le bas de la page : elles s’ouvrent dans un volet, par le bouton « … » du planning.

- En style Verre, la fiche d’un fournisseur peut porter son logo (PNG ou JPEG, 256 Ko au plus), affiché près de son nom dans la fiche et, à la place des initiales, sur sa carte de la liste.

- En style Verre, « Qui décide quoi » (Rôles et responsabilités) devient une matrice RACI visuelle : une pastille colorée par case, qui change d’un clic, le contrôle de chaque décision et la charge de chaque rôle. « Modifier les décisions » ouvre la grille de saisie pour nommer, ordonner ou retirer les lignes.

- En style Verre, le registre détaillé des parties intéressées s’ouvre dans un volet à gauche, par un bouton rond discret placé à gauche du titre. Il ne s’ajoute plus sous le panorama.

- En style Verre, l’accueil gagne de la hauteur : le « Bonjour » passe dans la barre du haut, à droite, et « Modifier la disposition » et « Partager » deviennent deux boutons ronds à côté des outils du tableau de bord.

- En style Verre, le menu global du haut est centré sur l’écran, entre la marque et les commandes de droite.

- En style Verre, le panorama des parties intéressées est épuré : plus de recherche ni de filtres au-dessus, plus de dalle sous le schéma, qui est centré. La zone n’a plus de défilement propre : la page défile seule.

- En style Verre, « Parties intéressées » n’a plus qu’une vue : le panorama. La liste compacte n’y est plus proposée. Le registre détaillé reste accessible par « … ».

- En style Verre, les exclusions de la fiche « Périmètre et contexte » forment une liste. Chaque exclusion a son intitulé et sa justification dessous, s’ajoute par « + », se modifie au crayon et se supprime après confirmation. Un texte déjà saisi reste affiché tel quel.

- En style Verre, l’onglet « Liens » de la fiche « Périmètre et contexte » se réduit à un champ. Il cherche et relie un élément ou un document de l’application. Les relations déjà posées restent affichées et retirables.

- En style Verre, les courbes du tableau de bord et des tendances sont lissées et portent une lueur de leur couleur sous le trait. Le graphe des périmètres grandit automatiquement pour occuper un grand écran.

- Dans le graphe des périmètres du style Verre, les fournisseurs extérieurs sont reliés par des voies à angles droits, une par périmètre, avec des points d’attache distincts. Les liaisons ne se superposent plus.

- Les fournisseurs disposent du champ facultatif « Accès via un bastion » à la création, en fiche et dans le registre. Le détail Verre regroupe les cinq états de sécurité dans une colonne modifiable (session « Codex Verre bleu »).

- Les dalles fournisseurs de Verre ouvrent la fiche sur toute leur surface. Détails déplie les commandes sur place. Les états SSO et MFA restent alignés et les valeurs manquantes sont explicites (session « Codex Verre bleu »).

- Le sixième flux du tableau de bord Verre affiche les alertes critiques de vulnérabilités non clôturées et ouvre leur liste filtrée (session « Codex Verre bleu »).

- Le flux Revue documentaire ouvre les documents hors corbeille non modifiés depuis plus d’un an (session « Codex Verre bleu »).

- Le tableau de bord Verre relie les référentiels actifs aux objectifs hors cible, actions en retard, tâches récurrentes en retard ou non réalisées et non-conformités ouvertes. Les quatre compteurs ouvrent leurs rubriques (session « Codex Verre bleu »).

- Synchronisation de Verre bleu avec les formulaires, les filtres, les aides et les redirections de la refonte du 11 décembre. Le contraste des pastilles indigo et encre est adapté au fond bleu. Les dalles et le cadrage des périmètres sont conservés (session « Codex Verre bleu »).

- En style Verre, le graphe des périmètres se centre directement sur la page et adapte son zoom à la hauteur disponible. Les matrices de risque laissent apparaître le fond du bureau (session « Codex Verre bleu »).

- Les risques en style Verre utilisent un vert sauge, un jaune doux, un orange cuivré et un rouge atténué. La légende de la dalle reprend les niveaux de la méthode active (session « Codex Verre bleu »).

- Le bureau Verre adapte le tableau de bord et le pilotage à la hauteur disponible. Le contexte regroupe les informations par thème et le registre SWOT s’ouvre sur demande. Les fournisseurs, les rôles et les indicateurs apparaissent en dalles. Le choix du clausier accompagne la création du fournisseur. Les plans proposent une vue mensuelle, une vue annuelle et le planning avec accès direct à la création (session « Codex Verre bleu »).

- La mire de connexion Verre utilise deux plans translucides à angles coupés. La saisie reste fixe et les effets respectent les préférences de mouvement et de transparence (session « Codex Verre bleu »).

- Les vues Objectifs et Processus se réactualisent après une écriture. Le sélecteur de rattachement distingue les objectifs homonymes par leur code (session « Codex Verre bleu »).

- Dans Organisation → Processus, le style Verre permet de modifier l’identité et de gérer les rattachements depuis la fiche. Le retrait se confirme sur la ligne et respecte les liens issus d’autres fiches (session « Codex Verre bleu »).

- Suppression du champ libre « Périmètre » en création et modification. La sélection du Pilotage reste la référence et les descriptions antérieures sont conservées (session « Codex Verre bleu »).

- Dans la liste Périmètres du style Verre, le bouton + préremplit le rattachement. La fenêtre compacte affiche les options selon le type et le parent (session « Codex Verre bleu »).

- Le style Verre utilise Inter en local. Les titres sont plus compacts et les textes courants et champs gardent au moins 14 px sur mobile (session « Codex Verre bleu »).

- Dans la matrice SWOT du style Verre, le menu ⋯ remplace « Ouvrir la fiche ». Chaque action
  ouvre directement la rubrique choisie. L’archivage reste soumis à confirmation. (session « Codex Verre bleu »)

- En mode Verre, le classement PESTEL, le sens et les liens vers les risques et les pistes de progrès
  se modifient dans le facteur. Les retraits se confirment sur place. Les enjeux internes et la note
  sur ISO/IEC 27001 se consultent dans le panneau central. (session « Codex Verre bleu »)

- En mode Verre, la matrice SWOT permet d’ajouter, de modifier et de retirer après confirmation une
  ligne sans ouvrir une autre fenêtre. Dans la fiche, plusieurs modifications peuvent être enregistrées
  ensemble, dès la création. Le résumé du processus reste accessible depuis son en-tête.
  (session « Codex Verre bleu »)

- En mode Verre, « Parties intéressées » ouvre la liste compacte. La création se limite à l’identité et
  au responsable. Les besoins, les exigences pertinentes et leur traitement dans le SMSI se modifient
  séparément. La suppression d’un texte demande confirmation. (session « Codex Verre bleu »)

- Dans le style Verre, la fiche « Périmètre et contexte » sépare l’organisation, les enjeux et le périmètre
  du SMSI. Le bouton « + » ouvre une petite fenêtre d’ajout. Chaque ligne se modifie au crayon
  et se supprime après confirmation. Les rangs des enjeux retirés restent réservés pour PESTEL.
  (session « Codex Verre bleu »)

- La fiche Risque du style Verre présente le risque, son propriétaire et la description en premier.
  Le domaine de sécurité et le périmètre concerné restent deux champs distincts dans une section repliable. Les onglets séparent les informations,
  l’analyse, le traitement et, pour une fiche existante, les liens et preuves. (session « Codex Verre bleu »)

- Le style Verre sombre adopte un fond bleu profond, des fenêtres légèrement translucides et des lignes
  alternées dans les tableaux. Sur ordinateur, les rubriques du menu complet se déroulent depuis le haut.
  La grille donne accès au compte et à l’administration. Le mode clair conserve sa palette. (session « Codex Verre bleu »)

### Notes de mise à jour

- Migration automatique additive `111` (colonnes `repere` et `repere_etude_id` de `grc_objects`, table
  `grc_reperes_etudes`, [ADR 0122](docs/adr/0122-reperes-enregistres-des-scenarios-ebios.md)), appliquée au démarrage en
  quelques secondes. Elle numérote les scénarios des études existantes dans l'ordre alphabétique déjà affiché, donc sans
  changer les numéros visibles à la mise à jour, sans modifier la version ni la date des fiches (aucun conflit de
  modification, aucun atelier validé à revoir) ; les scénarios déjà supprimés ne sont pas numérotés. Aucune commande sur le
  serveur, aucun flux nouveau vers l'extérieur. Aucune action. (session « Version de test GitHub Codex/Verre-bleu »)
- Style « Verre » unique ([ADR 0121](docs/adr/0121-verre-style-unique.md)) : aucune migration ni action. Une instance qui
  utilisait « Sauge » ou « Clair bleuté » s'affiche en « Verre » dès la mise à jour ; un thème déjà enregistré dans
  Paramètres > Apparence est gardé, sinon le thème sombre s'applique. (session « Version de test GitHub Codex/Verre-bleu »)
- Migration automatique additive `110` (table `fournisseurs_contacts`, vide au départ,
  [ADR 0120](docs/adr/0120-contacts-des-fournisseurs.md)), appliquée au démarrage en quelques secondes ; sans reprise de
  données ni commande sur le serveur. Aucun flux nouveau vers l'extérieur. Aucune action.
- Migration automatique additive `109` (table `fournisseurs_logos`, vide au départ,
  [ADR 0119](docs/adr/0119-logo-des-fournisseurs.md)), appliquée au démarrage en quelques secondes ; sans reprise de données
  ni commande sur le serveur. Aucun flux nouveau vers l'extérieur. Aucune action.
- Migration automatique additive `108` (table `responsabilites_raci`, vide au départ), appliquée au démarrage, quelques
  secondes ; sans reprise de données ni commande sur le serveur. Aucun flux nouveau vers l'extérieur. Le style par défaut
  ne change pas : le style « Verre » ne s'applique que si un administrateur le choisit dans Paramètres > Apparence. Aucune
  action.
  (session « Projet audit_suivi Coeur »)
- Scénarios EBIOS RM ([ADR 0118](docs/adr/0118-scenarios-ebios-dans-la-carte-des-risques.md)) : champs facultatifs des
  fiches, sans migration ni reprise de données ; les fiches existantes restent valides. Aucune action.
  (session « Projet audit_suivi Coeur »)
- Refonte Verre : la teinte « Nuit technique » et le fond « bleu nuit », à l'essai, sont retirés ; un navigateur qui les
  avait choisis revient seul à Verre violet. Aucune action. (session « Projet audit_suivi Coeur »)

### Ajouté

- **Jeu de démonstration : tâches récurrentes renseignées** (demande du RSSI du 08/12/2026 : la page restait vide).
  Les séries de la démonstration commencent dans le passé : vérification mensuelle des certificats des fournisseurs,
  contrôle hebdomadaire des sauvegardes, contrôle mensuel des journaux d'administration, test semestriel de restauration,
  revue annuelle de la politique de sécurité (à venir). Au chargement, l'automate génère les occurrences échues, puis
  17 résultats (OK, KO et NA commentés) sont enregistrés par la route publique de validation ; deux séries restent en
  retard. La revue trimestrielle des accès, rattachée au processus PR4, garde son début futur. Données fictives. Test
  `jeu-de-test` adapté avec l'accord du RSSI (nombre de séries, résultats). Aucune migration. (session « Projet
  audit_suivi Coeur »)
- **Vue « Scénarios EBIOS RM » de la carte des risques** (lot 3, dessin validé par le RSSI,
  [ADR 0118](docs/adr/0118-scenarios-ebios-dans-la-carte-des-risques.md)) : dans le style « Verre » seulement, la carte
  des risques reçoit une troisième représentation. Une ligne par scénario opérationnel de l'étude, lue dans l'ordre EBIOS
  RM : source et objectif, partie prenante, bien support, événement redouté et valeur métier, cotation brute en mots avec
  « G4 · V3 » en petit, niveaux brut et résiduel du risque lié, « N en place sur M » avec une barre des mesures ; tri par
  niveau résiduel décroissant, noms sur deux lignes au plus avec le nom complet au survol, « Afficher la suite » au-delà
  de 12 lignes. Bandeau : étude (sélecteur s'il y en a plusieurs ; par défaut la plus récemment évaluée), dates
  d'évaluation et de prochaine revue, aide, légende. Une seule ligne ouverte à la fois : étapes Connaître, Rentrer,
  Trouver, Exploiter avec les mesures de prévention sous l'étape qu'elles coupent (trait en pointillés et « Aucune mesure
  en place » quand aucune ne l'est), bien support, événement redouté, mesures de protection et impact ; état de chaque
  mesure par la forme et le mot (pleine « En place », hachurée « En cours », contour « Prévue », rond pointillé « État non
  renseigné ») ; bloc « Reste à faire » avec porteur et échéance, reprise de l'action liée ouverte « d'après l'action »
  quand la mesure n'en a pas. Un scénario sans étapes montre sa séquence en texte libre et invite à la structurer ; un
  scénario stratégique encore sans scénario opérationnel apparaît « mode opératoire à décrire », un scénario sans risque
  « non apprécié ». La recherche de la carte filtre les lignes ; les autres filtres, propres aux risques, ne s'y
  appliquent pas (une note le dit). Lecture en une requête, `GET /api/grc/:smsi/risk-studies/:id/scenarios` (droit de lire
  le pilotage, porte de lecture : une fiche illisible est absente, une mesure illisible n'est ni montrée ni comptée, une
  action d'un plan restreint illisible ne donne pas son échéance). Feuille `packages/ui/src/verre-scenarios.css` (teintes
  Verre et Nuit technique, clair et sombre, replis opaques, couleurs forcées, impression). Le jeu de démonstration reçoit
  une étude fictive de sept scénarios opérationnels. Aucune migration ; autres styles inchangés.
  (session « Projet audit_suivi Coeur »)
- **SWOT d'un processus construit depuis les fiches** (décisions du RSSI du 29/11/2026, ADR 0116, proposée) : la page
  « SWOT par processus », style « Verre », liste dans chaque quadrant les fiches du registre rattachées au processus, chacune
  avec le pictogramme de sa source et un lien qui ouvre la fiche : forces (indicateurs atteints, objectifs dont tous les
  indicateurs sont atteints), faiblesses (constats ouverts classés non-conformité majeure, mineure ou point sensible, puis
  indicateurs non atteints), opportunités (pistes de progrès ouvertes), menaces (risques, niveau résiduel le plus élevé
  d'abord). Les lignes saisies de l'analyse affichée suivent, marquées « saisi » ; la matrice s'affiche sans analyse dès
  qu'une fiche y figure ; visuel et disposition de la vue compacte inchangés, autres styles inchangés. Lecture agrégée
  `GET /api/grc/:smsi/pilotage/swot/fiches?processus=…` (droit de lire le pilotage, porte de lecture : module de chaque fiche,
  périmètre, registres restreints). L'écran des objectifs et indicateurs ouvre une fiche par `?fiche=<identifiant>`. PESTEL :
  chaque élément dit son origine (enjeu du contexte, ligne saisie d'un SWOT). Aucune migration.
  (session « Projet audit_suivi Coeur »)
- **Enjeux internes, doublons et rail du SWOT** (décisions du RSSI du 29/11/2026, troisième lot, ADR 0116, proposée) : le
  registre des enjeux (style « Verre ») liste aussi les enjeux internes, avec leur « Sens » et « N risques liés », sans
  classement PESTEL ; dans le SWOT d'un processus, interne favorable → force, interne défavorable → faiblesse ; risques et
  pistes de progrès se relient à un enjeu interne (fenêtre « Enjeux internes » du PESTEL). Au périmètre commun, une ligne de
  fiche SWOT ou de contexte du Pilotage qui figurait aussi sur la carte de contexte n'apparaît plus qu'une fois (ligne de la
  carte) : sens, classement et fiches des deux références réunis à la lecture, la valeur de la fiche l'emportant en cas
  d'écart ; une écriture sur la ligne retire la valeur propre de la fiche et la trace dans le journal (`fusion`). Le rail du
  SWOT montre les quatre pastilles de chaque processus, lues en une fois par `GET /api/grc/:smsi/pilotage/swot/synthese`
  (porte de lecture, droit de lire le pilotage). Aucune migration. (session « Projet audit_suivi Coeur »)
- **Sens des enjeux, SWOT et traçabilité 4.1 → 6.1** (décisions du RSSI du 29/11/2026, ADR 0116, proposée) : le registre des
  enjeux du PESTEL (style « Verre ») porte, à côté de « Classement », une liste « Sens » (Non renseigné, Favorable,
  Défavorable ; ISO 9001:2015, 4.1, note 1) pour chaque enjeu externe du contexte. Le SWOT de chaque processus reprend les
  enjeux externes orientés qui lui sont rattachés (enjeux de la carte de contexte par leurs processus ; lignes des fiches de
  contexte reliées au processus par un lien transverse ou une référence) : favorable → opportunité, défavorable → menace,
  avec un lien vers la ligne du registre (`/pilotage/pestel?enjeu=…`) ; un enjeu sans sens n'y entre pas, un enjeu tiré de
  l'analyse SWOT du processus n'y figure qu'une fois. Le PESTEL ne range que des enjeux (ISO/IEC 27001:2022, 4.1) : les
  références `risk:`/`nc:` admises par le premier lot pour le classement sont retirées. À la place, chaque enjeu reçoit, depuis le
  registre, les risques et pistes de progrès qui en découlent (6.1.1) ; « N risques liés » s'affiche sous l'enjeu et ouvre leur
  liste, chaque fiche s'ouvrant dans son écran (porte de lecture : registres restreints masqués). Réglages rangés par
  périmètre dans `settings` (`swot-enjeux:<périmètre>`, `enjeux-fiches:<périmètre>`), sous verrou, avec journal d'audit
  (`pilotage.enjeux.sens.updated`, `pilotage.enjeux.fiches.updated`) ; API `PUT /api/grc/:smsi/pilotage/pestel/sens` et
  `PUT …/pestel/fiches` (ajouts et retraits), droit de modifier le pilotage et accès en écriture au périmètre. Autres styles
  inchangés. Aucune migration. (session « Projet audit_suivi Coeur »)
- **Essai du style « Nuit technique »** (refonte Verre, décision du RSSI du 02/12/2026) : en style « Verre », en mode
  sombre comme en mode clair, un bouton de l'en-tête (étincelle, après la goutte du fond bleu nuit) bascule toute la
  plateforme entre le style actuel et le style Nuit technique des planches validées : fond bleu nuit à lueurs sarcelle et
  cyan, dalles en verre bleu pétrole (coins de 16 px, bord plus clair en haut, reflet diagonal, liseré lumineux), un seul
  accent sarcelle à la place du violet (focus, sélection, liens, bouton principal en verre sarcelle, bulles actives du menu,
  onglets soulignés d'un trait lumineux), coins de 10 px pour boutons, champs, puces et segments, titres en Barlow Semi
  Condensed et identifiants et chiffres en JetBrains Mono (polices SIL OFL hébergées avec l'application, chargées seulement
  si l'essai est choisi) ; mode clair : verre blanc teinté, accent sarcelle foncé, bouton principal sarcelle plein à texte
  blanc. Couleurs de la donnée (priorités, états) inchangées ; module Vulnérabilités : style seulement, fonctionnement et
  structure inchangés. L'essai l'emporte sur ceux du fond bleu nuit et des fenêtres en verre. Feuille
  `packages/ui/src/verre-nuit.css`, limitée à `html[data-style='verre'][data-teinte='nuit']` ; replis opaques (transparence
  réduite, contraste renforcé, navigateur sans flou). Choix gardé dans le navigateur, pour comparer ; désactivé par défaut,
  rendu inchangé ; aucun réglage de l'instance, aucun flux nouveau. (session « Projet audit_suivi Coeur »)
- **Essai « Menu épuré »** (refonte Verre, variante A, décision du RSSI du 30/11/2026) : en style « Verre », en mode
  sombre et sur ordinateur, un troisième bouton de l'en-tête, après celui des fenêtres et icônes en verre, bascule entre le
  menu complet et un menu épuré. Au repos, seule la famille de la page garde son libellé, son compteur et ses
  destinations ; les autres familles et le tableau de bord ne montrent que leur icône, à la même place, les légendes
  s'effacent et la recherche se réduit à sa loupe ; une alerte reste visible en point sur l'icône (rouge si l'alerte est
  rouge) ; le menu garde sa largeur ; en quittant le menu, seule la famille de la page reste dépliée. Le survol du menu ou le focus clavier dedans
  le rend complet, en fondu (120 ms à l'apparition, 250 ms à la disparition ; sans fondu si le mouvement est réduit).
  Choix gardé dans le navigateur, pour comparer ; désactivé par défaut, rendu inchangé ; aucun réglage de l'instance ;
  tablette et téléphone inchangés. (session « Projet audit_suivi Coeur »)
- **Essai « Fenêtres et icônes en verre »** (refonte Verre, demande du RSSI du 29/11/2026) : en style « Verre » et en
  mode sombre, un deuxième bouton de l'en-tête, à côté de la goutte du fond bleu nuit, bascule toute la plateforme entre le
  rendu actuel et un rendu d'essai : fenêtres sur fond bleu nuit à halos colorés (blocs, champs, pied et listes flottantes
  teintés de bleu, plus de gris), icônes du menu, de « Compte et administration » et des en-têtes de fiche en tuiles de
  verre dépoli avec halo. Choix gardé dans le navigateur, pour comparer ; désactivé par défaut, rendu inchangé ; aucun
  réglage de l'instance. (session « Projet audit_suivi Coeur »)
- **Essai du fond bleu nuit** (refonte Verre, demande du RSSI du 27/11/2026) : en style « Verre » et en mode sombre, un
  bouton de l'en-tête (goutte, à côté du thème) bascule toute la plateforme entre le fond actuel et un fond bleu nuit
  (halos bleus, verre teinté de bleu). Choix gardé dans le navigateur, pour comparer ; aucun réglage de l'instance.
- **Style d'instance « Verre »** (refonte verre, lot 1, décision du RSSI du 26/11/2026) : troisième style de Paramètres >
  Apparence, à côté de « Référence 08 — Sauge » (défaut, inchangé) et « Clair bleuté », choisi d'un clic pour toute
  l'instance et réversible. Fond sombre à halos violet, sarcelle et ambre ; cartes, sections, fenêtres, tiroirs et listes
  flottantes en verre translucide ; boutons en gélule (principal en dégradé violet), sélecteurs segmentés et onglets en
  rail, champs creux, lignes de tableau en verre, pastilles translucides ; police Plex Sans (sauf autre police d'essai
  choisie) et aucun petit texte sous 13 px. Menu officiel : entrées en gélules, icône dans une bulle de verre à la couleur
  de la rubrique, compteurs discrets, rubrique ouverte et entrée active en relief, sous-entrées à filet vertical, recherche
  Ctrl K en gélule creuse, « Compte et administration » en rangée de boutons ronds (libellé lu par les lecteurs d'écran et
  montré en info-bulle). Tableau de bord : dalles en verre, grands chiffres colorés selon leur sens, en-tête allégé ; mêmes
  données. Variante claire en verre blanc ; repli opaque pour la transparence réduite, le contraste renforcé et les
  navigateurs sans `backdrop-filter`. Feuille `packages/ui/src/verre.css`, dont chaque règle est limitée à
  `html[data-style='verre']` (test de charte). (session « Projet audit_suivi Coeur »)
- **« Le contexte en bref »** (Périmètre et contexte, décision du RSSI du 27/11/2026, maquette « Organisation · Contexte de
  l'organisation ») : encadré à droite de la liste des fiches (dessous quand la place manque), dans tous les styles, en
  panneau de verre dans le style « Verre ». Trois tuiles, chacune vers son onglet : parties intéressées et celles dont la
  dernière revue est absente ou date de plus d'un an ; analyses SWOT et processus du périmètre sans analyse rattachée ;
  enjeux PESTEL externes et ceux du facteur « Légal ». Puis le rappel de la clause 4 de l'ISO 27001. Chiffres calculés dans
  le navigateur à partir des API existantes du périmètre affiché, sans nouvelle route. (session « Projet audit_suivi
  Coeur »)
- **Tableau de bord au dessin validé, cliquable, dans le style « Verre »** (décision du RSSI du 27/11/2026) : sept dalles
  reprennent la structure du dessin (titre et flèche en haut, chiffre clé et graphique centrés, rangée de chiffres du bas
  alignée d'une dalle à l'autre) : Conformité en arcs concentriques par référentiel autour de leur moyenne ; Applicabilité
  et mesures en anneau (conforme, partiel, insuffisant) ; Niveau de risque en grille vraisemblance × gravité de la méthode
  d'appréciation paramétrée (taille de sa matrice, ses niveaux), avec le nombre de risques de chaque case, et critiques, à
  apprécier, revues échues ; Incidents en courbe sur douze mois ; Audits et constats en histogramme par nature ; Plan
  d'action en une case par action (état, retard et priorité ; au-delà de 45, les plus urgentes et « + N ») ;
  Indicateurs et maturité en triangle des référentiels. Chaque élément montre son intitulé dans une bulle au survol et au
  focus clavier (Échap la ferme) et mène à sa fiche : case d'action vers l'action, case de risques vers le risque ou, à
  plusieurs, vers le choix de l'un d'eux, point de la courbe vers l'incident du mois ou le choix parmi eux, barre vers les
  constats de cette nature, arcs, segments et sommets vers la déclaration d'applicabilité du référentiel ou
  l'applicabilité. La synthèse `GET /api/mur/synthese` porte deux champs facultatifs, calculés pour une personne connectée
  seulement, dans son périmètre de lecture : `detailRisques` et `planActions`. Le registre des constats gagne le filtre
  d'adresse `nature`. Les styles « Sauge » et « Clair bleuté » restent inchangés. (session « Projet audit_suivi Coeur »)

### Modifié

- **Anciennes adresses de l'Administration redirigées vers les cartes** (critique « Verre » du 11/12/2026, constat F86 ;
  décision du RSSI du 12/12/2026). `/admin/<onglet>` et `/parametres/<section>` n'affichent plus les écrans historiques :
  ils ouvrent la carte correspondante de « Plateforme » ou « Configuration système » (par exemple `/admin/audit` ouvre
  « Journal d'audit », `/parametres/securite` « Sécurité », `/admin/versions` « Sauvegardes et restauration »), recherche
  et fragment compris ; `/admin` ouvre « Utilisateurs », `/parametres` la page « Plateforme ». Restent des pages :
  `/parametres/configuration-grc` (cible de la carte « Échelles et matrices ») et `/admin/system`, dont la synthèse
  d'exploitation n'a pas encore de carte. Aucun droit nouveau : `/admin` garde sa garde d'administration et la page à
  cartes n'ouvre qu'une carte lisible par la personne. Les liens internes (journal d'audit du tableau de bord, alertes de
  sécurité, import) visent directement la carte. Dans une fenêtre, un tableau dans son cadre défilant ne coupe plus ses
  mots à n'importe quelle lettre : sur un téléphone, « Rôles et droits » gardait une colonne « Rôle » d'une lettre de
  large ; le tableau défile désormais dans son cadre, comme sur les pages. Sans changement d'API ni migration.
  (session « Projet audit_suivi Coeur »)
- **Verre, lot S : cohérence du système visuel** (critique de la refonte « Verre » du 11/12/2026, constats F28 étendu,
  F39, F40, F41, F43, F44 et F75 ; nouvelle feuille `verre-systeme.css`, clair et sombre). Couleurs : en sombre, les
  pastilles, boutons et alertes légers gardent leur teinte dans toute l'application (nuance 3, comme le module
  Vulnérabilités) ; le violet est réservé à l'interaction : une puce d'état « succès » (réalisé, clos, validé) est verte,
  une puce « information » (planifié, prévu, en cours) bleue, une pastille sans couleur propre grise, les pastilles du
  calendrier des plans prennent la teinte de leur état et le compteur « en cours » des risques est bleu. Colonnes
  « État » en puces d'état (liste du Pilotage, configuration GRC, clés de sécurité, flux vers l'extérieur, comptes,
  imports, kit IA) ; la liste du Pilotage garde son texte hors du style « Verre ». Compteurs : une seule forme, le
  libellé suivi d'une pastille numérique (onglets « Éléments », « Versions », « Dépendances », puces de filtre, bouton
  « Filtres »). Boutons des pages : l'action principale est le seul bouton plein violet (bouton plein de l'en-tête,
  premier bouton d'ajout de la boîte d'outils, « Nouveau registre »), les autres commandes en gélule ; les fenêtres ne
  changent pas. Tableaux : un seul modèle (marges et hauteur de ligne de la densité choisie, en-têtes alignés, filets et
  survol du verre en clair comme en sombre), grilles et listes dessinées exceptées. Contrastes d'au moins 4,5:1 :
  surtitre de l'alerte critique, accents rouge et orange en clair, priorité P1 en sombre, étapes du parcours ISO et des
  fiches longues, textes indicatifs des champs, fond opaque des pastilles ; couleurs vérifiées par le test de contraste.
  Les autres styles ne changent pas, hors la forme des compteurs d'onglet et les puces d'état des écrans cités. Sans
  changement d'API ni migration. (session « Projet audit_suivi Coeur »)
- **Dates, nombres et vocabulaire des textes, lot D de la critique « Verre »** (critique du 11/12/2026, constats F7, F34,
  F36, F38, F67 et F101). Champs « date et heure » saisis et affichés à l'heure de Paris, enregistrés en UTC (éditeur des
  actions, correction de la qualification d'un incident, borne « état au … » de la carte des risques ; fonctions communes
  `champDateHeureParis`, `instantDepuisChampParis`, `jourDuChamp` et `finDuJourParis` de `@suivi/shared`) ; le format du
  sélecteur natif reste celui du navigateur (`@mantine/dates` n'est pas installé). Dates du jour en jj/mm/aaaa sans heure
  par défaut ni secondes (`jourFr`, `fmtDate`) : échéances du Kanban et de Vulnérabilités, dates de publication, aide,
  accueil. Un seul format de pourcentage, « 60 % » avec une espace fine insécable (`pourcentage`), dont l'anneau de la DdA
  et la carte des périmètres. Pluriels accordés par une fonction commune `pluriel` (plus de « (s) » ni de « 1 incidents »),
  unités de périodicité accordées à l'intervalle. Apostrophes typographiques dans les libellés partagés. Vocabulaire en
  français : « Frise » au lieu de « Timeline », résultats « Réalisée », « Non réalisée », « Non applicable » au lieu de
  « OK », « KO », « NA » (valeurs enregistrées inchangées), « circuit de validation », « liste de contrôle »,
  « débogage », « application d'authentification » au lieu de « TOTP », « Bienvenue » à la connexion.
  (session « Projet audit_suivi Coeur »)
- **Fenêtres et formulaires de création, lot F de la critique « Verre »** (critique du 07/12/2026, constats F45, F47 à
  F51, F63, F64, F79, F85, F103 et F107). Fenêtres de création et d'édition : titre « Ajouter … » identique au bouton qui
  les ouvre (« Ajouter un risque », « Ajouter un contrôle », « Créer un compte ») et pied commun [Annuler]
  [Enregistrer], le bouton principal plein, l'archivage d'une fiche à gauche du pied (confirmation dans le pied) ; un
  bouton d'ajout ou d'enregistrement désactivé donne sa raison en info-bulle, lue aussi par les lecteurs d'écran. Fiche
  longue : un seul niveau de parties, parcourues par « Précédent » et « Suivant » ; les onglets de la fiche du Pilotage
  deviennent des sections (Liens et justificatifs, Historique) ; la fenêtre « Import et export » garde son défilement et
  ses seules étapes. Création de risque : méthode préremplie (celle du périmètre, sinon la seule publiée), domaine
  choisi dans les domaines de risques de la politique, justification d'acceptation montrée pour la stratégie
  « accepter ». Création d'action : grille régulière des champs, « Justification de clôture » montrée pour un état
  terminal. Fiche de constat : « Audit à l'origine » devient « Type d'audit ». « Plus de filtres » des actions et de la
  carte des risques : invites « Tous les responsables », « Toutes les méthodes »… « Périmètre affiché » suit la
  pyramide des périmètres, avec un retrait par niveau. Style « Verre » : un seul rayon de champ (listes à choix
  multiple et mots de passe en gélule) et deux tailles de fenêtre (compacte et large). Planning d'audit : la note du
  plan a son bouton « Enregistrer la note » (ou Entrée) ; quitter le champ l'enregistre toujours, pour ne pas perdre
  une saisie. Sans changement d'API ni migration. (session « Projet audit_suivi Coeur »)
- **Verre, lot R1 : pages Risques, Pilotage et Actions** (critique de la refonte « Verre » du 11/12/2026, constats F52,
  F55, F57, F58, F59, F61, F62, F65, F68, F69, F71, F97, F98 et F104). Synthèse du Pilotage : une seule carte « Objectifs
  et indicateurs » (les objectifs sous l'anneau), comptes de l'anneau non répétés en lignes, cinq chiffres de « Risques
  et continuité » sur une rangée de cinq. Planning de l'audit : liste des mesures sans créneau repliée derrière un
  bouton, première heure sur l'axe (« 9 h »), intitulés des créneaux sur plusieurs lignes coupées proprement. Registre
  des risques : la ligne ouvre la fiche, « Évaluer » et « Décider » restent écrits, ouvrir, plan d'action et liens et
  preuves passent dans « Autres actions » ; pastilles et barres de répartition sur la même rampe graduée que la
  légende et la matrice ; onglets sans pictogramme. Cartographie : vues écrites (« Matrices », « Liens »,
  « Scénarios »), plus de ligne surlignée au survol de la matrice. Accueil : « Mes tableaux », « Créer », « Rechercher »
  et « Exports » écrits. Registres du Pilotage : ligne cliquable et un seul menu « Autres actions », la décision usuelle
  en tête ; plus d'en-tête de tableau sous « Aucune fiche ». Plan d'actions : une ligne [Vues] [Recherche] [Filtres]
  [Ajouter], l'état et les actions closes dans « Filtres », un seul bouton « Ajouter » ; Kanban sans état répété sur
  les cartes, colonnes vides écrites, puces d'état communes. Tâches récurrentes : en-têtes sans abréviation, « · » plus
  contrasté, séries en lignes de tableau. Configuration du pilotage : boutons à la largeur de leur libellé. Indicateurs :
  légende des états en pied de tableau. Mes rappels : lignes de tableau, message en texte secondaire. Aide « Rechercher
  et filtrer une liste » complétée.
  (session « Projet audit_suivi Coeur »)

- **Menu, coquille et navigation** (critique de la refonte « Verre », lot M : constats F22, F23, F24, F56, F70, F76, F78,
  F80, F81, F89, F94, F95, F99). Un seul contrôle du thème, dans l'en-tête, avec les trois choix de Mon compte (Clair,
  Sombre, Système) ; la bascule du pied du menu, qui suivait un autre cycle, est retirée. Style « Verre » : la rangée
  « Compte et administration » montre un libellé court sous chaque bouton rond (Plateforme, Système, Compte, Aide…). La
  recherche du menu trouve aussi les rubriques (onglets) des destinations, les cartes de Plateforme et de Configuration
  système (Utilisateurs, Sauvegardes…) et les mots « Paramètres » et « Administration » ; la page ouverte, le curseur va
  sur son titre. Titres alignés sur le menu : « Registres et droits », « Cartographie du SMSI » (la vue passe dans la
  description), « Objectifs et indicateurs » pour ses quatre vues. Style « Verre » : aide « ? » dans l'en-tête des pages du
  Pilotage qui n'en avaient pas (plan d'actions, registre des risques, plan de contrôle…), qui renvoie à l'article du guide.
  Sur ordinateur, la zone des familles du menu défile seule : « Compte et administration » et le pied restent visibles.
  `/login` avec une session déjà ouverte mène à la page demandée (ou à l'accueil), sans la dernière étape de
  l'installation. Style « Verre » : une famille dépliée n'a plus le relief de l'entrée active ; les destinations aux longs
  noms vont à la ligne. Lien d'évitement « Aller au contenu » ; les familles qui se déplient sont des boutons (état déplié
  annoncé), plus des liens. Mon compte : réglage « Onglets de page (essai) » retiré (il nommait une teinte bleu nuit
  disparue ; la préférence enregistrée reste appliquée). Guide d'utilisation : sommaire fixe, ancres par article. Suivi de
  l'assistant RSSI : le tableau de bord du menu s'allume, et la page ne renvoie plus au panneau quand l'assistant est
  désactivé. Non traité : F86 (redirection des anciennes adresses /parametres et /admin), à décider. Sans changement d'API
  ni migration. (session « Projet audit_suivi Coeur »)
- **Refonte « Verre », critique du 11/12/2026, lot R2 : gouvernance, registres, documents, veille et plateforme**
  (constats F33, F35, F37, F42, F53, F54, F60, F66, F73, F74, F82, F87, F93, F100, F102, F105, F106). Journal d'audit en
  français (« Administration : journal d’audit exporté »), cibles nommées sans UUID ni `legacy:…`, adresses sans `/32` ;
  le code brut reste en info-bulle (F33). Noms lisibles et code en info-bulle sur la carte des risques, la bibliothèque,
  les indicateurs et la veille (F35). « Non renseigné », « Non renseignée », « Non mesurée » au lieu de tirets et de
  « ? », colonnes entièrement vides masquées dans les listes GRC (F37). Liens des registres à la charte (F42).
  Déclaration d'applicabilité en tableau à plat, choix lus comme du texte (F53). Longs textes de tête des registres, de
  la bibliothèque, de la DdA et de la veille repliés dans l'aide « ? » (F54). Pastilles de classification des périmètres
  teintées en sombre (F60). Parcours ISO : arbre clair en mode clair, libellés au-dessus des traits, vue « Liste » par
  défaut (F66). Plateforme en quatre sections titrées, icônes distinctes (F73). État du second facteur dit de la même
  façon dans Mon compte et dans l'Administration (F74). Une seule forme de badge dans la veille (F82). Configuration
  GRC : texte redondant retiré, champ « Rechercher… » (F87). Flux externes : « Ouverture décidée », « Fermé par
  défaut », « Aucun retour de l’exécutant » (F93). Bibliothèque : un seul fil d'Ariane, cartes homogènes, sans triangle
  natif (F100). Zéros en teinte neutre dans les documents et la veille (F102). Fournisseurs : « En retard de 2 mois »
  (F105). Exports : mode Classique ou Pro choisi une fois dans le bandeau, un bouton « Exporter » par carte (F106).
  Sections, icônes, vue par défaut et aides repliées propres au style « Verre » ; libellés communs à tous les styles.
  Sans changement d'API ni migration. (session « Projet audit_suivi Coeur »)
- **Module Vulnérabilités sous « Verre » : critique Verre, lot V** (constats F19, F20, F26 à F32, F46, F83, F84, F88,
  F90 à F92, F96 et F108 du 11/12/2026). Onglets : libellé court identique que la rubrique soit active ou non (F19) ;
  quatorze rubriques en trois groupes nommés, « Suivi », « Veille et détection » et « Réglages », dans une seule rangée,
  sans changer aucune adresse (F26) ; la loupe garde sa place et le champ ouvert passe en surimpression (F20). L'adresse de
  « Failles détectées », « Machines » et « Alertes » suit les filtres et la fiche ouverte ; le retour arrière referme la
  fiche (F27). Puces d'état du module en couleur en sombre, fiche d'une faille comprise (F28). Liste des failles dense,
  source en une seule pastille (nom de l'instance en info-bulle et pour les lecteurs d'écran) (F29) ; bouton « Machines »
  retiré de l'en-tête (F96). Jauge « Niveau d'alerte » sans orbites, libellé sous l'arc (F30) ; plus de carré devant
  « Situation » (F83). Légende des marques repliable, nombres des tuiles précédés de l'initiale de leur gravité (F31).
  Tendances : un seul état vide tant que la période n'a pas deux instantanés (F32), graphiques à largeur commune et
  graduations sous le dessin (F84). Lien « ouvrir » de la recherche en lien d'action (F46). Identifiant CVE insécable
  sur l'accueil (F88). « Aucune correction » au lieu de « Sans délai » quand rien n'a été corrigé (F90). Colonne
  « Niveau » des alertes masquée quand toutes les alertes listées ont le même niveau, dit au-dessus de la liste (F91).
  Surface externe : nom de la source non répété, espaces fines insécables dans les guillemets (F92). Textes repris des
  sources annoncés en anglais seulement s'ils ne portent aucune marque du français (F108). Aucune migration, aucune
  route modifiée. (session « Projet audit_suivi Coeur »)
- **Alerte critique des vulnérabilités : fenêtre pour le RSSI seul, rouge du menu réservé aux alertes critiques** (décisions
  du RSSI du 10/12/2026, critique de la refonte « Verre », constats F77 et F21 ; amendement de l'ADR 0100). La fenêtre
  d'alerte critique ne s'ouvre plus que pour la personne qui tient le rôle RSSI de la plateforme (« Pris en compte »,
  « Plus tard », « Ouvrir la fiche », inchangés) ; les autres lecteurs du module n'ont plus de fenêtre ni de bouton
  « Fermer pour cette session ». Ils voient une pastille rouge sur l'entrée « Vulnérabilités » du menu tant qu'une alerte
  critique est ouverte et non prise en compte (nom accessible « 2 alertes critiques », sans nom de machine ni de
  périmètre), en plus du bandeau de la vue d'ensemble. Tous les autres compteurs du menu (indicateurs non atteints,
  échéances dépassées, risques sans décision) passent en gris, dans tous les styles, point du rail du menu épuré compris.
  L'entrée de la fenêtre n'anime plus que son opacité : les boutons ne bougent plus pendant l'animation. Sans changement
  d'API ni migration. (session « Projet audit_suivi Coeur »)
- **En-tête commun à toutes les pages** (décision du RSSI du 08/12/2026, « Surtitre partout ») : chaque page a le même
  en-tête, surtitre de famille, titre principal (un seul h1), puis à droite le contexte, l'aide « ? » et l'action de la
  page. Les pages hors menu reçoivent un surtitre sans changer le menu : « Espace de travail » (accueil, assistant),
  « Compte et administration » (Mon compte, Administration, Paramètres et configuration GRC, Plateforme, Configuration
  système, Guide d'utilisation, flux vers l'extérieur, Mes rappels, configuration du pilotage), « Résilience » (Mes
  contributions RETEX), en teinte secondaire neutre pour les deux premiers, en clair comme en sombre. Le rapport de
  pilotage des vulnérabilités et la cartographie posent leur en-tête directement dans la page (surtitre au-dessus, onglets
  sous le titre ; plein écran de la carte et impression du rapport inchangés) ; le titre du document du rapport devient
  un h2 au même dessin. Veille réglementaire en style « Verre » : la dernière collecte passe sous le titre, un seul
  surtitre. Administration, Mon compte, flux vers l'extérieur, Documents (autres styles) et Mes contributions RETEX
  prennent l'en-tête commun ; l'accueil n'affiche plus le sourcil « Vue d'ensemble » en style « Verre ». Les autres styles
  gardent leur apparence, hors structure des titres. (session « Projet audit_suivi Coeur »)
- **Au bout de la barre : boutons d'ajout des listes** (décision du RSSI du 08/12/2026, tous styles) : le bouton d'ajout
  d'une liste est le dernier élément de la ligne de sa barre d'outils, après la recherche, et reste à droite quand il passe
  à la ligne ; en style « Verre », la recherche cède d'abord de sa largeur pour le garder sur la ligne. La barre de
  filtres range à part les commandes annexes (nombre de résultats, filtre à segments, export, repli) ; la case d'ajout ne
  porte que l'ajout. Déplacés au bout d'une barre : « Ajouter un incident », les ajouts des objectifs et indicateurs, des
  contacts et scénarios de crise, des évaluations par le clausier, des comptes et groupes (« Créer un compte », « Créer un
  groupe »), des groupes de machines (« Créer un groupe de machines »), de l'organisation d'audit, du planning annuel
  des plans et du registre historique. Libellés verbe et objet : table partagée par type de fiche (« Ajouter une analyse
  SWOT », « Ajouter une fiche d'audit », « Ajouter une fiche d'exercice »…) à la place des libellés générés (« Ajouter
  audit », « Ajouter : Valeur métier ») ; plans : « Planifier un audit », « Planifier un exercice », « Planifier une
  formation », « Planifier une action de sensibilisation » au lieu de « Ajouter » ; « Ajouter une évaluation », « Ajouter
  le mot ». Harmonisation (décision du RSSI du 09/12/2026) : « Ajouter un incident », « Ajouter un processus » (sans le
  « + ») et « Ajouter une analyse SWOT » remplacent « Nouvel incident », « + Nouveau processus » et « Nouvelle analyse
  SWOT » ; les fenêtres gardent leur titre (« Nouvel incident », « Nouveau processus »). Une barre sans recherche ni titre,
  réduite à « Plus de filtres » et à ses ajouts (objectifs et indicateurs, planning annuel des plans, critères des
  fournisseurs), place ses ajouts après « Plus de filtres ». (session « Projet audit_suivi Coeur »)
- **Tuile chiffrée commune : libellé, chiffre, précision** (décision du RSSI du 08/12/2026) : la charte fournit
  `TuileChiffre` (tuile pleine, lien ou bouton de filtre à `aria-pressed`, titre h2 ou h3, teinte d'état facultative :
  alerte, danger, seuil, avance, succès ; icône à droite) et `RangeeChiffres` (rangée compacte, libellé au-dessus de chaque
  valeur). Partout, on lit le libellé, puis le chiffre (« / total »), puis la précision, dans l'ordre du balisage et quel
  que soit le style : Risques, Documents et Liens, tâches récurrentes et plan d'actions, Fournisseurs, Veille
  réglementaire, contexte en bref, tuiles des Vulnérabilités (la tuile P1/P2 garde ses deux liens), synthèse du Pilotage
  (l'écran mural garde son ordre, autre lot), cartes de chiffres des incidents, de la crise, des évaluations, des plans
  annuels, des parties intéressées et des fournisseurs du périmètre, simulation d'un import. Style « Verre » : une seule
  tuile (verre liquide, chiffre à 28 px), le correctif CSS « libellé puis chiffre » des cartes et les règles propres aux
  anciennes tuiles sont retirés ; les autres styles gardent leur présentation (session « Projet audit_suivi Coeur »).
- **Incidents : création, échéances, priorité et suppression** (critique du 06/12/2026, constats F1, F3, F8, F9 et F39,
  décisions du RSSI du 06/12/2026) : « Nouvel incident » ouvre une fenêtre (intitulé obligatoire, « Détecté le » prérempli
  à l'heure de Paris, « Signalé par ») et n'écrit rien avant « Enregistrer l'incident » ; « Annuler », la croix et Échap
  ferment sans rien écrire, la fiche s'ouvre après l'enregistrement. En tête de la fiche, un résumé en lecture (priorité,
  statut, responsable, détection) et un bandeau des échéances réglementaires datées : notification CNIL sous 72 heures
  (incident de sécurité touchant des données personnelles), alerte précoce NIS 2 sous 24 heures et notification sous
  72 heures (déclarations NIS 2 non écartées), signalement santé sans délai ; chacune avec sa date et son heure limites,
  « reste … », « dépassée de … » dans la couleur du retard des actions, ou « faite le … ». Les délais partent de la
  qualification horodatée, comme le bloc « Déclarations » ([ADR 0105](docs/adr/0105-declaration-reglementaire-des-incidents.md),
  décision 2). Sur le registre, la ligne d'un incident ouvert signale une échéance dépassée, due sans délai ou à moins de
  24 heures. P1 et P2 d'un incident non clos en pastille pleine de la couleur d'action, libellé conservé ; P3 à P5 neutres.
  « Supprimer » quitte la tête de fiche pour « Autres actions », libellé « Supprimer l'incident », avec une confirmation qui
  dit ce qui est retiré, que l'action est irréversible et que le journal d'audit ne garde que la trace de la suppression.
  Aucun champ de la fiche retiré, aucune modification de l'API. (session « Projet audit_suivi Coeur »)
- **Contacts de crise en lecture d'abord** (critique du 06/12/2026, constat F11) : le tableau des contacts saisis se lit
  (nom et marque « clé », rôle et organisation, téléphones en liens d'appel, courriel, disponibilité) et ne déborde plus à
  1440 ni à 1920 pixels de large ; « Modifier » ouvre la saisie complète dans une fenêtre (Enregistrer, Annuler, Échap),
  « Ajouter un contact » ouvre la même fenêtre vide et n'écrit rien avant « Enregistrer », « Supprimer le contact » passe
  dans la fenêtre. En tête de page, « N contacts clés sans téléphone » avec leurs noms (comptes de la plateforme compris),
  en couleur d'alerte seulement s'il y en a. Sans droit de modification, ni « Modifier » ni « Ajouter ». Les largeurs
  `contact-champ-*` de la charte, devenues sans usage, sont retirées. (session « Projet audit_suivi Coeur »)
- **États de lecture des écrans** (décision du RSSI du 06/12/2026, constats F2, F30 et F31, tous styles) : pendant la
  lecture, un indicateur « Chargement des… » au lieu d'un écran vide ou d'un compteur à zéro ; après un échec, une seule
  alerte par écran, formulée pour la personne (« Les constats n'ont pas pu être lus. »), le détail technique en second et
  un bouton « Réessayer » qui relance les lectures en échec. Ni compteur (« 0 constats », « 0 fiches ») ni liste vide tant
  que la liste n'est pas lue. Registres du Pilotage (Amélioration continue avec ses indicateurs, Plan de contrôle,
  Exercices et RETEX avec le plan d'exercices, et les autres registres), Bibliothèque de référentiels (plus de
  « Chargement… » à côté du titre après un échec ; le kit d'intégration IA rejoint l'alerte de la page et ne dit plus
  « Aucun kit importé » sans l'avoir lu), déclaration d'applicabilité, Carte du prochain audit, Veille
  réglementaire (une alerte au lieu de trois), Documents et liens, et registre des incidents (« Aucun élément. » une fois
  le registre lu). Affichage inchangé une fois les données lues, zéro compris. Aucune migration.
  (session « Projet audit_suivi Coeur »)
- **Bibliothèque de référentiels et déclaration d'applicabilité, phrase de passage entre les deux échelles** (décision du
  RSSI du 06/12/2026, constat F14, tous styles) : les deux échelles restent. La couverture de la Bibliothèque précise
  qu'elle évalue l'exigence (applicabilité, mise en œuvre, test d'efficacité, validation métier) et qu'une exigence sans
  évaluation reprend la décision de la DdA de même identifiant, avec un lien vers la DdA ; la DdA précise qu'elle porte la
  mise en œuvre déclarée (Total, Partiel, Insuffisant), sans test ni validation, avec un lien vers la Bibliothèque. Lien
  proposé seulement avec le droit de lire l'écran visé. Aucune donnée ni aucun calcul ne change.
  (session « Projet audit_suivi Coeur »)
- **Style « Verre » : fractures visibles** (critique Impeccable du 08/12/2026, priorité P1 décidée par le RSSI, clair
  et sombre) : calendrier des plans en table fixe, colonne « Plan » de 9 rem et douze mois égaux qui tiennent dans le
  cadre à 1440 pixels (novembre et décembre n'en sortent plus), pastilles sur deux lignes au plus avec césure française
  et « … », intitulé entier en info-bulle ; graphe des périmètres : cases du résumé sans mot coupé (chiffre, puis
  « ouvertes » ou « ouverts » accordé, puis « N en retard »), carte repliée de 312 px ; cartographie : nom d'un objet
  sur une à trois lignes coupées entre les mots dans la hauteur libre de sa case (couloirs, cadres, notes et périmètre
  gardent leur titre d'une ligne), aperçu replié par défaut et ouvert par un bouton de la colonne de zoom, panneau de
  gauche limité à la hauteur de la carte (plus de 500 px de vide sous la carte) ; listes à hauteur limitée : bas du
  cadre estompé tant que la liste continue ; registre des incidents : référence, qualification et RETEX sur une ligne ;
  veille réglementaire : sélecteur de fréquence à la largeur de son plus long libellé, état de la source sur une ligne ;
  surtitre de famille coloré pour les sept familles en clair comme en sombre (6:1 au moins en clair, 10:1 en sombre, sur
  le fond de page). Règles dans `verre-typo.css`. Tous styles : une liste qui ne dépasse son cadre que de moins de
  120 pixels n'est plus limitée en hauteur (la dernière ligne n'est plus cachée) ; la fiche d'un registre affiche le
  statut des éléments en français dans une étiquette d'état (« À faire », « En cours », « Ouvert », « Clos »…, libellés
  de la politique métier du périmètre pour les actions) au lieu des valeurs `todo`, `progress`, `open` ; la carte
  « Référentiels activés » de la synthèse lit aussi les référentiels rattachés depuis la Bibliothèque, appliqués et
  actifs (ADR 0082 : nom de la copie du périmètre, édition rattachée, nombre d'exigences de la copie) : elle restait
  vide alors que des référentiels étaient rattachés ; sans ligne, elle dit « Aucun référentiel activé. » avec un lien
  vers la Bibliothèque de référentiels. Test d'API `tableau-de-bord-referentiels`. Test `carte-libelles` adapté (accord
  du RSSI) : un nom trop long s'écrit sur trois lignes au plus, coupées entre les mots. Aucune migration. (session
  « Projet audit_suivi Coeur »)
- **Style « Verre » : habillage des incidents, des contacts de crise et des états de lecture** (report des lots 1 à 4 de
  la critique du 06/12/2026 dans la refonte « Verre », teinte actuelle, clair et sombre) : une échéance réglementaire
  dépassée et le signalement santé en attente (bandeau de la fiche, mention du registre) prennent l'orange du retard ;
  la pastille P1 ou P2 garde la couleur d'action et tient sur une ligne ; « Supprimer l'incident » du menu « Autres
  actions » passe au rouge de la teinte (4,5:1 en clair) ; l'alerte « N contacts clés sans téléphone » prend le rouge
  des autres alertes au lieu de l'orange, neutre à zéro ; les téléphones et le courriel des contacts offrent une cible
  de 24 px de haut. Bibliothèque : phrase de passage vers la DdA, note et titre de la couverture à 13 px au moins.
  Veille réglementaire : plus de panneau vide à droite tant que la liste n'est pas lue, plus de « dernière collecte :
  jamais » avant la lecture de la synthèse ; Documents et liens et Veille en « Verre » : une seule alerte de lecture
  avec « Réessayer » et l'indicateur de chargement, comme les autres styles. Règles dans `verre-lisibilite.css` ; styles
  « Sauge » et « Clair bleuté » inchangés hors changement fonctionnel des lots. Aucune migration. (session « Projet
  audit_suivi Coeur »)
- **Style « Verre » : typographie et menus** (audit typographique du style « Verre », lot décidé par le RSSI le
  06/12/2026) : une seule échelle, en jetons (`--verre-titre-page`, `--verre-titre-section`, `--verre-titre-carte`,
  `--verre-texte-corps`, `--verre-texte-libelle`, `--verre-menu-*`, `--verre-chiffre-s|m|l`) : Plex Sans partout ; titre
  de page à 28 px en 700 sur toutes les pages, sous le surtitre de sa famille (désormais pour les sept familles, en casse
  de phrase) ; sections à 20 px, cartes, sous-sections et fenêtres à 16 px ; corps, cellules et champs à 14 px ; libellés,
  aides, pastilles et légendes à 13 px au moins, y compris les textes des graphiques à l'affichage (synthèse, objectifs,
  DdA, sources des vulnérabilités) ; chiffres clés à 20, 28 ou 40 px, chiffres tabulaires ; graisses 500 à 700, aucune
  capitale forcée, aucun espacement des lettres. Chasse fixe réservée au code et aux commandes (JetBrains Mono, servie avec
  l'application) ; identifiants, dates, adresses et journaux en Plex Sans. Second titre de la DdA masqué (lu par les lecteurs d'écran), son aide « ? » dans l'en-tête de la page. Menu latéral : 14 px, libellés sur une ligne (menu complet élargi à 16,5 rem), seule la pastille
  d'alerte, toujours rouge ; info-bulles du rail décollées du rail ; rubriques soulignées comme les sous-pages avec le menu
  épuré ; onglets des Vulnérabilités avec pictogramme et nom pour chaque rubrique, sur deux rangées (décision du RSSI du 07/12/2026). Identifiants CVE de la liste des failles d'un seul tenant (coupure après la virgule, jamais au tiret). Kanban du plan d'actions : le titre de chaque carte s'affiche en entier (16 px, trois lignes au plus) au lieu d'une gélule d'une ligne coupée au milieu d'un mot. Tous styles : sur ces cartes, l'échéance s'affiche à la minute (« 14/01/2027 à 09:00 ») et la priorité en français (« Priorité normale »). Plaque du pied de fenêtre réservée aux
  vrais pieds (plus sur les groupes de boutons de Plateforme et Système). Intitulés du plan d'actions et de « À traiter »
  sur deux lignes ; mur du parc des machines sans texte vertical. Tous styles : la liste de la recherche du menu se replie
  au clic dehors et se vide au changement de page, par-dessus le menu au lieu de le pousser ; `aria-current="page"` sur
  l'entrée active du menu. Feuille `verre-typo.css`, chargée en dernier ; styles « Sauge » et « Clair bleuté » identiques
  au pixel hors recherche du menu. Aucune migration. (session « Projet audit_suivi Coeur »)
- **Style « Verre » : raccords des fractures visibles** (critique Impeccable de la refonte « Verre », priorité P1 décidée
  par le RSSI le 08/12/2026, constats F1 à F5 et F25) : tous styles, le rappel « N alertes critiques en cours » de
  l'en-tête du module Vulnérabilités dit « failles en P1 présentes chez nous », comme la fenêtre d'alerte, la fiche et la
  vue d'ensemble (même phrase, une seule fonction), au lieu de « faille exploitée présente chez nous » qui contredisait
  « Exploitation : non avérée » ; la description de l'onglet « Alertes » et son aide disent la même règle (faille en P1
  présente : exploitation avérée, ou montée en P1). Tous styles, plus de notes de chantier à l'écran : « (à confirmer par
  le RSSI) » retiré des Tendances (durée de conservation), du Rapport, des Seuils de priorité, des Délais et exceptions et
  des articles d'aide correspondants ; la carte « Plan d'action (états) » de l'accueil dit « Les actions en retard sont
  comptées parmi les ouvertes ». En « Verre », clair et sombre : tuiles « Version installée » et « Version disponible »
  des mises à jour sur la surface du verre, texte lisible (1,04:1 en clair auparavant) ; module Vulnérabilités sans bleu
  nuit (dalles, variation sur sept jours, parc et zones de rôle sur les surfaces et bords du verre, sans coins lumineux,
  liens d'action en gélules) ; tableaux à colonne figée d'une seule surface opaque par ligne, cellule figée comprise, survol
  violet léger ; zébrure et survol des tableaux Mantine (Journal d'audit) aux jetons du verre en sombre. Règles en
  fin de `verre-lisibilite.css`, surtout des variables redéfinies ; styles « Sauge » et « Clair bleuté » inchangés hors
  textes. Aucune migration. (session « Projet audit_suivi Coeur »)
- **Style « Verre » : accessibilité et couleurs** (critique Impeccable, lots 1 et 2 décidés par le RSSI le 06/12/2026) :
  dans les fenêtres de création et les fiches, le focus clavier d'un champ se voit (bord de focus et anneau ; rien ne
  changeait auparavant). Contour des champs, de la recherche des listes, des cases à cocher et du mot de passe de
  connexion à 3:1 au moins sur leur fond (jeton `--verre-champ-bord`, Verre et Nuit, clair et sombre) ; texte indicatif de
  la connexion à 4,5:1. Puces « À faire » et « En cours » des listes et cinq libellés (graphe des périmètres,
  bibliothèque, mur du parc) à 13 px. Titres des branches du parcours ISO écrits en casse de phrase, affichés en
  capitales hors « Verre » par la classe commune `.texte-capitales`. Tableau de bord : un décompte nul s'écrit en couleur
  neutre. L'orange est réservé au retard : origine des actions de la frise en texte atténué, puce et liseré « À faire »
  neutres, sans halo. Légende des frises : « trait vertical : aujourd'hui » (le trait est sarcelle en Nuit). Règles dans
  `verre-lisibilite.css` ; styles « Sauge » et « Clair bleuté » identiques au pixel. Aucune migration. (session « Projet
  audit_suivi Coeur »)
- **Style « Verre » : finition des parcours clés** (passe « polish » du 06/12/2026, refonte « Verre » décidée par le RSSI) :
  fiches et fenêtres de création, une commande indisponible (« Ajouter » d'une tâche vide, « Ajouter le commentaire ») reste
  écrite en teinte secondaire lisible à 4,5:1 au lieu d'être à demi transparente ; les boutons « moins » et « plus » des
  champs numériques passent côte à côte, 24 px de large sur toute la hauteur du champ ; le bouton d'aide d'un champ offre
  une zone de 24 px. Champ « Rechercher une page du menu » : anneau de focus de 2 px comme les entrées du menu. Carte des
  risques : surtitres « Matrice 4 × 4 », « Répartition » et « Légende » en casse de phrase, en-tête d'angle des matrices
  sur deux lignes sans point suspendu ; frise du plan d'actions : « Action · origine · responsable » en casse de phrase.
  Plan d'actions et tâches récurrentes : tant que les fiches ne sont pas lues, ou si leur lecture échoue, les tuiles
  montrent « — » (plus de zéros) et ni la frise ni la liste n'annoncent « aucune action » (cette dernière règle vaut pour
  tous les styles). Périmètre et contexte, tous styles : quand la lecture des fiches échoue, l'alerte d'erreur reste seule,
  sans « Le contexte de ce périmètre n'est pas encore décrit » ni « Décrire le contexte », qui menait à une fiche en
  double. Carte des risques, tous styles : la vue des matrices sans risque apprécié dit « Aucun risque apprécié selon une
  méthode à matrice. » (« Aucun risque ne correspond. » avec une recherche ou un filtre) au lieu de rester vide. Jeton
  `--verre-cible-min` (24 px) dans `verre.css`, règles dans `verre-lisibilite.css`. Styles « Sauge » et « Clair bleuté »
  inchangés à l'écran hors états vides, d'erreur et de chargement. Aucune migration. (session « Projet audit_suivi Coeur »)
- **Style « Verre » : casse de phrase sur toute la plateforme** (décision du RSSI du 06/12/2026) : les sourcils de page
  (« Organisation », « Pilotage », « Risques », « Documents ») et les surtitres, libellés et coins encore en capitales
  espacées (libellés de « Le contexte en bref », SWOT et PESTEL, objectifs et indicateurs, revues de direction, déclaration
  d'applicabilité, bibliothèque, frises des tâches, retours d'expérience, documents et imports, veille réglementaire,
  étiquettes des Vulnérabilités restées en capitales, cloche des rappels, assistant) passent en casse de phrase, sans
  espacement des lettres. Les sigles et références (P1, CVE, PR2, SC-01…), le menu latéral et les bascules de style ne
  changent pas. Règle dans `verre-lisibilite.css`, limitée à `html[data-style='verre']` ; styles « Sauge » et « Clair
  bleuté » inchangés. Aucune migration. (session « Projet audit_suivi Coeur »)

- **Style « Verre » : lisibilité et sobriété** (critique de la refonte du 05/12/2026, lot décidé par le RSSI : fiabilité des
  chiffres, ton sobre comme la vue « Scénarios », accessibilité). Accueil : la carte décorative « ISO 27001 / HDS » laisse
  sa place à une dalle « À traiter » (alertes critiques de vulnérabilités, actions, constats et tâches récurrentes en
  retard, revues de risque échues, trois prochaines échéances, chacun avec un lien vers sa liste ; rouge seulement pour un
  nombre non nul) et une dalle « Vulnérabilités » rejoint le catalogue (niveau d'alerte, alertes critiques en cours, cible
  prioritaire, P1, P2 et failles exploitées). Lectures existantes seulement, avec les droits de la personne : sans le droit
  de lire les vulnérabilités, la ligne des alertes et la dalle disparaissent. La dalle « Vulnérabilités » prend la deuxième
  place de la disposition standard ; une disposition déjà enregistrée la reçoit en fin de grille. Niveaux de risque : une
  rampe graduée commune aux cases des matrices, à la dalle « Niveau de risque » et aux pastilles de la vue « Scénarios »
  (teinte de la méthode gardée, clarté imposée par le rang : deux niveaux voisins à 1,5:1 au moins, le plus haut à 3:1
  au moins sur le fond, texte à 4,5:1 au moins, clair et sombre). Dalle « Niveau de risque » : gravité en ordonnée,
  vraisemblance en abscisse, comme les matrices de la cartographie, dont l'en-tête dit « Vraisemblance ». Vue d'ensemble
  des Vulnérabilités : sans balayage du radar, sans index « 01 » à « 06 » ni zéro de tête, en casse de phrase, titre
  « Situation » ; quand un secteur porte plus de 80 % des failles, une liste classée par priorité remplace le radar (trois
  failles par priorité, chacune ouvre sa fiche, le reste renvoie au tableau « Cibles par priorité ») ; secteurs vides non
  nommés. Textes de 13 px au moins à 1440 et 1920 px (radar, tuiles, journal, graphiques du tableau de bord, cartes de
  l'accueil). Points du radar et colonnes des incidents : zones cliquables de 24 px au moins (mois consécutifs regroupés).
  Pastilles du menu : en « Verre », « Plan d'actions » compte les actions en retard et « Amélioration continue » les
  constats en retard, avec un nom accessible explicite dans tous les styles. Feuille `packages/ui/src/verre-lisibilite.css`,
  chargée en dernier ; styles « Sauge » et « Clair bleuté » inchangés. (session « Projet audit_suivi Coeur »)

- **Style « Verre » : noms lisibles sur la cartographie du SMSI (prototype)** (refonte Verre, décisions du RSSI du
  03/12/2026, variante « nom court agrandi ») : la carte reste entière et sa disposition inchangée. Quand le nom d'une case
  ferait moins de 13 px à l'écran (zoom d'ajustement), il est écrit sur une ligne à 13 px à l'écran, graisse 600, coupé par
  « … » s'il ne tient pas dans la case, jamais au-delà ; titres des couloirs et du périmètre de même. Sous-titres, codes et
  texte des pastilles sont masqués sous leur seuil de 13 px (la forme et la couleur des pastilles restent). Le nom complet
  s'affiche au survol ou au focus clavier quand le nom écrit est coupé ou masqué. Au-delà du seuil, rendu normal. Page
  Cartographie seulement : exports, carte des risques et styles « Sauge » et « Clair bleuté » inchangés. (session « Projet
  audit_suivi Coeur »)
- **Style « Verre » : onglets de second niveau en segment en Nuit technique sombre** (refonte Verre, décision du RSSI du
  03/12/2026) : avec le menu épuré, sur ordinateur, la rangée des rubriques de la page passe en segment discret en Nuit
  technique sombre comme en clair (rail creux, rubrique active en relief, plus de soulignement) ; la barre de sous-pages
  reste soulignée. Styles « Sauge » et « Clair bleuté » inchangés. (session « Projet audit_suivi Coeur »)
- **Finitions du style « Verre »** (refonte Verre, décision du RSSI du 02/12/2026 : « une plateforme claire, épurée et
  professionnelle, de la qualité plutôt que de la quantité ») : titres du mini-menu des fiches entiers quand ils tiennent,
  coupés par des points de suspension seulement faute de place, titre complet en info-bulle ; nom du compte sur une ligne
  dans le tableau des utilisateurs ; barre de recherche et de filtres des listes sur une ligne quand elle tient (« Plus de
  filtres » et « Tout effacer » à côté de la recherche) ; aide « ? » dans l'en-tête de la page, ou à droite du titre de sa
  section, au lieu d'occuper seule une ligne (DDA, incidents, plans, périmètres, fournisseurs, objectifs et indicateurs,
  publication, imports, parcours, veille réglementaire, exports) ; explications restantes en aide « ? » (priorité d'une
  faille, failles déclarées, liste des fournisseurs, synthèse des périmètres) ; page de connexion claire en mode clair
  (dernier mode de ce navigateur, sinon préférence du système) ; plus aucun contenu visible sous le pied collant des
  fenêtres, pied opaque en Nuit technique sombre ; menu épuré : rangée des rubriques en segment discret en Nuit technique
  claire, espace régulier (24 px au lieu de 40) sous la barre de sous-pages. Aucune information ni action retirée ; styles
  « Sauge » et « Clair bleuté » inchangés. (session « Projet audit_suivi Coeur »)
- **Essai « Menu épuré » : rail fixe et sous-pages en onglets** (refonte Verre, décision du RSSI du 02/12/2026, qui rejette
  la variante B : « le menu qui vient dessus » est gênant) : même bouton d'essai. Sur ordinateur, un rail fin d'icônes de
  76 px toujours visible, le nom de chaque entrée en info-bulle au survol ou au focus clavier ; plus rien ne s'ouvre
  par-dessus la page. Un clic sur une famille mène à la dernière destination visitée de cette famille (mémorisée dans le
  navigateur), sinon à la première ; ses destinations deviennent des onglets soulignés sous l'en-tête (navigation nommée,
  onglet de la page en `aria-current`, pastilles d'alerte), affichés seulement quand la personne en lit plus d'une ; les
  rubriques gardent leur rangée d'onglets plus bas. La loupe (ou Ctrl K) ouvre la recherche existante à côté du rail. Verre
  et Nuit technique, clair et sombre ; tablette, téléphone et essai désactivé inchangés. (session « Projet audit_suivi
  Coeur »)
- **Essai « Menu épuré » : variante B** (refonte Verre, demande du RSSI du 02/12/2026, « il a beau être épuré, il reste
  ouvert en grand » ; planches MenuEpureB du 30/11/2026) : remplace la variante A. Au repos, le menu devient un rail fin
  de 76 px (pictogramme de la marque, loupe, icônes centrées, famille de la page marquée, alerte en point sur l'icône,
  boutons de « Compte et administration » empilés, bascule du thème ; zones cliquables de 40 px) et la page s'élargit
  d'autant ; le survol du rail ou le focus clavier dedans ouvre le menu complet par-dessus la page, sans la déplacer
  (ouverture après 120 ms, fermeture après 250 ms, en fondu ; sans délai ni fondu si le mouvement est réduit ; menu complet
  habituel sur un navigateur sans `:has()`). L'essai vaut désormais en mode clair comme en mode sombre, avec ou sans le
  style « Nuit technique », qui habille le rail et le menu ouvert. Ordinateur seulement ; tablette, téléphone et essai
  désactivé inchangés. (session « Projet audit_suivi Coeur »)
- **Mode clair sobre du style « Verre »** (refonte Verre, demande du RSSI du 02/12/2026 : « la clarté avant tout, pas de
  texte gras inutile ») : en mode clair, pour le Verre actuel comme pour l'essai « Nuit technique », texte courant en 500,
  libellés, commandes, onglets, puces et menu en 500, titres, en-têtes de colonnes, surtitres et nom de chaque ligne en 600,
  700 pour les seuls grands chiffres ; en-têtes de colonnes sans capitales espacées, surtitres peu espacés en teinte
  secondaire ; texte foncé non noir, texte secondaire ardoise contrasté (5:1 au moins sur son fond), verre blanc presque
  opaque à bord fin, ombres douces, ni reflet ni lueur, halos discrets ; dalle phare du tableau de bord en verre à peine
  teinté de vert au lieu de l'acrylique lumineux ; bouton principal violet plein (sarcelle pour Nuit technique) ; petits
  textes de 9 à 12 px relevés à 13 px (indicateurs, parties intéressées, compteurs, en-têtes de colonnes, jauge
  d'alerte) ; pastille des rappels, astérisque des champs requis, marque de Nuit technique et processus choisi du SWOT à
  4,5:1 au moins. Feuille `packages/ui/src/verre-clair.css`, limitée à
  `html[data-style='verre'][data-mantine-color-scheme='light']` et chargée en dernier, et jetons clairs de `verre.css` et
  `verre-nuit.css`. Mode sombre, styles « Sauge » et « Clair bleuté » inchangés. (session « Projet audit_suivi Coeur »)
- **Typographie sobre du style « Verre » étendue au mode sombre** (refonte Verre, demande du RSSI du 02/12/2026 : « de la
  clarté, une plateforme épurée et professionnelle, de la qualité plutôt que de la quantité ») : la même échelle vaut
  désormais dans les deux modes, avec ou sans l'essai « Nuit technique » (texte, libellés, commandes, puces et menu en
  500 ; titres, en-têtes, surtitres, nom de chaque ligne et élément actif en 600 ; 700 pour les seuls grands chiffres ;
  surtitres peu espacés, en-têtes de colonnes sans capitales) ; le sombre garde ses couleurs, son verre, la dalle
  acrylique et ses lueurs. Les graisses intermédiaires des feuilles communes (400, 450, 520 à 680, 750, 800) sont ramenées
  à l'échelle ; les petits textes des vues denses (processus, DDA, filtres des indicateurs, objectifs, SWOT, parties
  intéressées) passent à 13 px, colonnes des barres du DDA élargies ; contrastes AA en sombre (pastille des rappels,
  astérisque des champs requis, initiales et puces des fournisseurs). Les 261 props Mantine `fw` de l'interface deviennent
  des classes de la charte (`texte-moyen`, `texte-fort`, `texte-titre`, `texte-appuye`) de même graisse hors du style
  « Verre », ramenées à 500 ou 600 sous ce style (nom de l'utilisateur, libellés des tuiles, codes et liens en 500).
  Nouvelle feuille `packages/ui/src/verre-sobre.css` (typographie, deux modes) ; `verre-clair.css` ne garde que les
  couleurs du mode clair. Moins de texte et moins de vide (décision du RSSI du 02/12/2026, « couper franchement ») : sous
  le style « Verre », les blocs « À propos de cette page » et les explications des écrans revus deviennent une aide « ? »
  nommée, dont le texte s'ouvre au clic dans une bulle (Vulnérabilités, suivi de l'assistant, objectifs et indicateurs,
  délais de l'amélioration continue) ; l'état d'un connecteur (Tenable, imports Nessus, AlgoLightHouse) tient sur une
  ligne, « Tenable · synchronisé le … », détail et lien de configuration au clic ; pied des fenêtres opaque (le titre qui
  défilait dessous ne se lit plus à travers), alertes du mode sombre sans aplat saturé, champ de recherche de la
  cartographie non tronqué. Aucune information ni action retirée. Styles « Sauge » et « Clair bleuté » inchangés.
  (session « Projet audit_suivi Coeur »)
- **PESTEL des enjeux externes allégé et aligné sur le SWOT compact dans le style « Verre »** (décisions du RSSI du
  29/11/2026 : écrans moins chargés ; les styles « Sauge » et « Clair bleuté » gardent leur disposition). Même grille et
  mêmes marges que le SWOT par processus (colonne de droite un peu plus large), et la page tient dans la hauteur de
  l'écran, en 1920 × 1080 comme en 1440 × 900 : à gauche, le rail des facteurs (pictogramme, nom, nombre d'enjeux ; facteur
  choisi surligné), qui remplace la barre P É S T E L ; au centre, la constellation d'origine en grand (cœur avec le nombre
  d'enjeux externes, facteurs avec pictogramme et nombre, liaisons), cliquable et synchronisée avec le rail ; à droite, les
  enjeux du facteur choisi, épurés (intitulé, origine, processus), sans liste « Classement » : un clic ouvre la ligne de
  l'enjeu dans le registre, où se fait le classement ; dessous, les accès « Enjeux internes · N » et « Comprendre cette
  lecture » (fenêtres) et « Registre des enjeux · N fiches · plus bas ». La bande des quatre tuiles et l'encadré « À
  compléter · Enjeux externes à classer » disparaissent : en haut à droite de la constellation, un triangle ambre qui
  clignote doucement (fixe avec le mouvement réduit), avec le nombre, signale les enjeux à classer et ouvre le registre
  filtré sur eux ; le registre reçoit un filtre « Classement » en puces (« Non classé », puis les facteurs). Textes en
  double retirés. Mêmes données, mêmes droits, sans requête de plus ; feuille `packages/ui/src/verre-pestel.css`, limitée
  à `html[data-style='verre']`. Aucune route d'API ni migration. (session « Projet audit_suivi Coeur »)
- **Pictogramme du facteur PESTEL « Économique » redessiné dans tous les styles** (validé par le RSSI le 29/11/2026) :
  symbole € net à petite taille, à la place de l'ancien tracé. (session « Projet audit_suivi Coeur »)
- **SWOT par processus compacté dans le style « Verre »** (décision du RSSI du 28/11/2026, disposition de la planche
  « SwotVerre » ; les styles « Sauge » et « Clair bleuté » restent inchangés). La matrice garde son visuel (quadrants,
  lettre en filigrane, cercle du processus, axes, couleurs) et la page tient dans la hauteur de l'écran, en 1920 × 1080
  comme en 1440 × 900 : à gauche, un rail des processus du périmètre (repère, nom, type), le processus affiché surligné,
  avec quatre pastilles S, W, O, T allumées si le quadrant de l'analyse affichée a un élément, « aucune » sans analyse, ou
  le nombre d'analyses quand la fiche n'est pas déjà chargée ; il remplace la carte « Processus rattaché » et la liste
  « Choisir un processus » (entrée « Analyses du registre » gardée). Au centre, la matrice occupe la hauteur restante, avec
  son en-tête sur une ligne (repère et type, nom, pilote, analyse affichée, « Ouvrir la fiche ») et son pied en une ligne
  fine ; la liste d'un quadrant défile dans le quadrant, « Lire » l'agrandit. À droite, les analyses du processus (date,
  auteur, l'affichée surlignée), « Décisions et réalisations » et « Registre des analyses · N fiches », qui descend au
  registre complet, conservé dessous. « Nouvelle analyse » passe dans l'en-tête de la page (bouton principal violet), à côté
  de « Périmètre affiché ». Petits textes de la matrice portés à 13 px. Mêmes données et mêmes droits, sans requête de
  plus ; feuille `packages/ui/src/verre-swot.css`, limitée à `html[data-style='verre']`. Aucune route d'API ni migration.
  (session « Projet audit_suivi Coeur »)
- **Rôles et responsabilités dans le style « Verre »** (décisions du RSSI du 28/11/2026, dessin « FicheRole » ; les styles
  « Sauge » et « Clair bleuté » restent inchangés). La fenêtre d'un rôle prend le dessin validé : en-tête à pastille
  violette, nom du rôle, puces « Titulaire désigné » et « Suppléant désigné » (seulement si renseignés) et onglets
  habituels ; à gauche, bloc « Le rôle » : les champs du registre en creux sur deux colonnes (rôle et responsabilités sur
  toute la largeur ; intitulé, description et responsable gardés) ; à droite, bloc « Matrice RACI » : les lettres de ce rôle
  dans la matrice « Qui décide quoi » du périmètre, en lecture (décision et lettre en puce : R violet, A ambre, C et I
  gris), lien « Voir la matrice complète » qui ferme la fenêtre et descend à la matrice de la page, texte court quand
  aucune décision n'est saisie. Pied : « Rôles et responsabilités — périmètre · modifié par … le … », chaque partie
  seulement si la fiche la porte, puis « Archiver la fiche », « Fermer » et « Enregistrer » (bouton principal violet). Mêmes champs, même
  enregistrement (`If-Match`), même archivage et mêmes droits. La matrice « Qui décide quoi » de la page passe en panneau de
  verre, lettres en puces colorées, colonne « Contrôle » en vert (conforme) ou ambre (à revoir) ; mêmes opérations, même
  règle. Le résumé « Contrôle de la matrice » de cette matrice et de la matrice RACI des fournisseurs devient une alerte
  de verre translucide, ambre à revoir et verte conforme, au lieu de l'aplat orange. Feuille `packages/ui/src/verre-roles.css`, limitée à `html[data-style='verre']`. Aucune route d'API ni migration.
  (session « Projet audit_suivi Coeur »)
- **Périmètre et contexte en dossier : commandes de l'en-tête** (décisions du RSSI du 28/11/2026, dans tous les styles) :
  « Historique de la fiche » ouvre la fiche sur son onglet Historique ; avec une seule fiche, « Ajouter une fiche de
  contexte » est rangé dans le menu rond « ⋯ » (« Autres actions pour … ») ; sans fiche, « Décrire le contexte » reste
  visible ; avec plusieurs, le bouton reste à côté du choix de la fiche ; en consultation seule, le bouton principal devient
  « Afficher la fiche », qui ouvre la fiche sans édition. Règles réunies dans une fonction testée ; comportement inchangé
  depuis le dossier du 27/11/2026. (session « Projet audit_suivi Coeur »)
- **Documents et liens, Import et rapports, Exports Excel aux dessins validés, dans le style « Verre »** (décisions du
  RSSI du 28/11/2026 ; les styles « Sauge » et « Clair bleuté » restent inchangés). Documents : quatre tuiles (documents,
  rattachés, à revoir = non modifiés depuis plus d'un an, confidentiels), liste en lignes de verre (type de fichier,
  catégorie, version, taille, rattachements, classification, date), filtres par classification, panneau du document
  choisi (rattachements, étiquettes, frise des versions, télécharger, nouvelle version, fiche) et zone de dépôt. Import et rapports : import en trois étapes (choisir, simuler, appliquer), « Appliquer » actif
  seulement quand la simulation l'autorise, motifs d'un refus ligne à ligne ; export d'un référentiel, rapport de pilotage
  et modèles fictifs en cartes. Exports Excel : une carte par rubrique (nombre de feuilles, Classique, Pro), export
  complet mis en avant. Mêmes appels d'API qu'avant ; aucune route ni migration. (session « Projet audit_suivi Coeur »)
- **Onglet Liens de Documents et liens au dessin validé, dans le style « Verre »** (dessin DocLiens validé par le RSSI le
  28/11/2026 ; les styles « Sauge » et « Clair bleuté » restent inchangés). Quatre tuiles (liens et genres présents,
  rattachés sur le total, partages réseau, sites web), genre déduit de l'adresse (site web `http(s)://`, partage
  `\\serveur\…` ou `smb://`, fichier `file://`, autre adresse neutre), liste en lignes de verre (icône du genre, titre,
  adresse en police fixe, deux rattachements puis « +N », catégorie, date), puces de filtre par genre avec leur nombre,
  recherche à partir de 8 liens, tri inchangé ; panneau du lien choisi (adresse complète à copier, description,
  rattachements, étiquettes, « Ouvrir le lien » comme avant : l'adresse enregistrée dans un nouvel onglet, modification
  par la même fenêtre, suppression avec le même droit) ; « Ajouter un lien » dans l'en-tête de l'onglet ; le lien choisi
  suit l'adresse de la page (`/documents?lien=…`). Mêmes appels d'API ; aucune route ni migration. (session « Projet
  audit_suivi Coeur »)
- **Tableau de bord du style « Verre » : plusieurs méthodes de risque, points sensibles, état des actions** (décisions du
  RSSI du 28/11/2026 ; les styles « Sauge » et « Clair bleuté » restent inchangés). Niveau de risque : une grille par
  méthode d'appréciation à matrice utilisée par les risques lisibles, de la plus utilisée à la moins utilisée ; à partir
  de deux méthodes, un rail sous le titre (« EBIOS RM 20 », « Matrice 4 ») choisit la grille, le chiffre clé (risques
  placés et méthode) et les critiques ; « hors grille » ne compte plus que les risques de la méthode hors de sa matrice.
  Audits et constats : les points sensibles ont leur barre (violette), entre les mineures et les observations (les
  observations ne regroupent plus que les remarques) ; le filtre d'adresse `?nature=point_sensible` du registre des
  constats les montre ; légende sur trois lignes de deux colonnes. Plan d'action : quatre états (à faire en bleu, en cours
  en violet, planifiée en gris à bord pointillé pour un statut initial dont le début est postérieur au jour, terminée en
  vert) et deux marquages (en retard : case entièrement rouge ; action non terminée de priorité haute ou urgente :
  contour or qui scintille, fixe quand les animations sont réduites) ; ordre : en retard, prioritaires, à faire ou en cours par échéance, planifiées,
  terminées ; chiffre clé « N actions » ; légende À faire, En cours, Planifiées, Terminées, En retard, Prioritaires. Les
  quatre dalles de la deuxième rangée gardent une rangée du bas de même hauteur. La synthèse `GET /api/mur/synthese`
  ajoute `detailRisques.grilles` (`grille` et `critiques` restent ceux de la première) ; `planActions` passe aux
  décomptes `aFaire`, `enCours`, `planifiees`, `terminees`, `enRetard`, `prioritaires` et ses actions portent `etat`
  (`a_faire`, `en_cours`, `planifiee`, `terminee`), `retard` et `prioritaire` (champs ajoutés le 27/11/2026, non publiés).
  Aucune migration. (session « Projet audit_suivi Coeur »)
- **Veille réglementaire, tâches récurrentes et plan d'actions aux dessins validés, dans le style « Verre »** (décisions
  du RSSI du 27/11/2026 ; les styles « Sauge » et « Clair bleuté » restent inchangés). Veille réglementaire : surtitre
  « Conformité · dernière collecte », sources en rail dans l'en-tête, quatre tuiles par statut (à qualifier, à suivre, sans
  objet, impactant) qui filtrent la liste, liste compacte des publications à gauche et publication choisie à droite
  (résumé, qualification en un clic pour le rôle du domaine, lien vers la source) ; activation, sources et mots-clés
  inchangés dessous ; la présentation passe dans « À propos ». Les blocs « Ce que ça change pour nous » et les boutons de
  création du dessin ne sont pas affichés : les suites d'une publication ne sont pas servies par l'API. Tâches récurrentes
  et plan d'actions : ouverture sur la Timeline (l'adresse « tvue » reste prioritaire), quatre tuiles calculées sur les
  fiches chargées (séries actives dont mensuelles, résultat attendu, en retard avec la série la plus en retard, tenue des
  échéances OK / (OK + KO) sur l'année affichée ; actions ouvertes, en retard, à échéance ce mois, terminées dans l'année
  d'après la dernière mise à jour de la fiche). Planning des séries : repères en carrés arrondis (OK coche verte, KO croix
  rose, NA tiret gris, résultat attendu en anneau orange, retard rose lumineux « ! », à venir en pointillés), ligne d'une
  série en retard teintée de rose, mois courant en gélule, trait violet d'aujourd'hui, pied « Total » avec le
  récapitulatif de l'année, ligne discrète « Résultats du mois · OK · KO » (filet vert et rose, nombres en petit), lien
  « Séries proposées par la norme » qui déplie le bloc des séries proposées. Plan d'actions : une ligne par action triée par
  échéance (point d'état aux couleurs de la politique, registre de l'action, responsable), barre fine du début (à défaut,
  création de la fiche) à l'échéance, partie écoulée pleine, rond d'échéance rose et pointillé jusqu'à aujourd'hui en
  retard, flèche pour une priorité haute, actions sans échéance en fin de liste, actions terminées repliées, échelle
  Semaines / Mois / Trimestres, pied « Total » des échéances et des retards ; aucun carré. Aucune route d'API ni
  migration. (session « Projet audit_suivi Coeur »)
- **Fournisseurs et fenêtre d'un indicateur aux dessins validés, dans le style « Verre »** (décisions du RSSI du
  27/11/2026 ; les styles « Sauge » et « Clair bleuté » restent inchangés). Liste des fournisseurs compacte qui se déplie :
  colonnes Fournisseur (pastille aux initiales, nom, type et rattachement), Accès au format « SSO ✓ · MFA ✕ » (coche
  verte, croix rose, tiret sans objet ; valeur dite en toutes lettres aux lecteurs d'écran), Criticité et HDS, Évaluation
  courante (résumé des réponses oui / non / non évalué, sans note), Prochain contrôle ; un clic sur la ligne ou sur son
  chevron (`aria-expanded`) la déplie vers le bas, une seule ligne à la fois : accès et rattachement, certificats et
  échéance (alerte à 90 jours, même seuil que le serveur), contrôles périodiques, dernière évaluation (critères satisfaits,
  conclusion, date, périmètres), puis « Ouvrir la fiche », « Nouvelle évaluation », « Qui décide quoi », historique et
  périmètres ; l'édition directe de SSO, MFA, criticité et HDS y reste. Tuiles en « oui / services SaaS ». Fiche du
  fournisseur : pastille aux initiales, puces (critique, hébergeur HDS, certificat à traiter), onglets « Fiche »,
  « Contrats et certificats », « Évaluations » (critères rattachés, nouvelle évaluation, historique) et « Machines et
  responsabilités » (groupes de machines en cartes, matrice RACI), pied avec l'auteur et la date de la dernière
  modification de la matrice RACI. Fenêtre d'un indicateur : en-tête (code, état, origine de la valeur), onglets
  « Suivi », « Définition », « Historique » ; Suivi : valeur courante, cible, variation entre les deux dernières mesures,
  graphique sur 6 mois, 12 mois ou toute la série (zone où la cible est respectée), définition résumée, « Saisir une
  mesure » avec une alerte si la valeur saisie manque la cible, « Dernières mesures » ; lien vers les données d'un
  indicateur calculé. Mêmes champs, droits et écritures ; aucune route d'API ni migration. (session « Projet audit_suivi
  Coeur »)
- **Gestion des risques aux dessins validés** (Registre des risques, Études EBIOS RM, Cartographie des risques ; décisions
  du RSSI du 27/11/2026), dans tous les styles, en verre dans le style « Verre » (surtitre « Risques », titre, description,
  onglets). Toute échelle affichée (niveaux, couleurs, libellés, plages de score, seuil d'acceptation) vient de la méthode
  d'appréciation du périmètre (version choisie, à défaut la seule méthode publiée), jamais d'une échelle codée en dur.
  Registre : quatre tuiles sur le registre complet (risques et répartition des résiduels, sans appréciation validée,
  revues échues, résiduels inacceptables avec le nombre de bruts inacceptables) ; ligne en deux niveaux (intitulé, puis
  code, démarche et étude), niveaux brut et résiduel en gélules à la couleur du niveau, propriétaire, traitement (option et
  état d'acceptation), revue échue avec son retard en jours ; légende de l'échelle sous la liste ; mêmes filtres, commandes
  et fenêtres. Études : compteurs (études, en cours dont au cadrage, terminées, risques reportés), une carte par étude
  (objet, dates, avancement, cinq ateliers reliés, événements redoutés, couples SR / OV, scénarios stratégiques et
  opérationnels, dernière validation) avec « Reprendre l'atelier » (l'étude s'ouvre sur son premier atelier non validé)
  et un menu « Autres actions » (fiche, suivi, chemins). Une étude terminée (cinq ateliers validés) disparaît de la liste ;
  la case « Afficher les études terminées », décochée par défaut, permet de la revoir. Cartographie : niveau brut ou
  résiduel en bascule visible, représentation (matrice ou liens) en pictogrammes ; à côté de chaque matrice, répartition
  du brut au résiduel, risques non placés et légende ; score de la case quand la matrice en porte un, cases d'un niveau
  inacceptable cerclées. Dans le style « Verre », la matrice est la représentation par défaut ; les autres styles gardent
  la carte des liens. Aucune route d'API ni migration. (session « Projet audit_suivi Coeur »)
- **Périmètre et contexte en dossier** (dessin « Périmètre et contexte, en dossier », décision du RSSI du 27/11/2026) : un
  périmètre n'ayant en pratique qu'une fiche de contexte, le tableau d'une ligne laisse place à un dossier, dans tous les
  styles (panneau de verre dans le style « Verre »), toujours accompagné de l'encadré « Le contexte en bref ». En tête :
  anneau de complétude (rubriques renseignées sur 5, lu « 4 rubriques renseignées sur 5 »), nom de la fiche, pastilles du
  registre (« Existant »…), responsable ou « Non attribué », date de mise à jour ; bouton rond « Historique de la fiche »
  (fenêtre de la fiche ouverte sur son onglet Historique), bouton rond « Autres actions » (menu de la ligne du registre,
  inchangé) et « Modifier la fiche » (fenêtre de la fiche habituelle). Dessous, une case par rubrique de la fiche
  (organisation, activités et services, interfaces et dépendances, enjeux, exclusions), avec son texte (lignes
  conservées ; au-delà de six lignes ou de 420 caractères, aperçu et « Lire la suite ») et son état « Renseigné » ou « À
  compléter » ; un texte fait seulement de blancs compte comme vide. Une rubrique vide a un liseré ambré, une phrase d'aide
  et un bouton « Compléter » qui ouvre le formulaire, curseur dans ce champ. Sans fiche : les cinq rubriques à décrire et
  « Décrire le contexte » ; plusieurs fiches : une gélule par fiche pour choisir celle affichée et « Ajouter une fiche de
  contexte » (avec une seule fiche, l'ajout est dans « Autres actions »). Ni recherche ni puces (moins de huit fiches).
  Droits inchangés : en consultation seule, ni « Modifier », ni « Compléter », ni ajout (« Afficher la fiche » reste).
  Mêmes données et mêmes fenêtres que le registre ; aucune migration, aucun changement d'API. (session « Projet
  audit_suivi Coeur »)
- **Recherche et filtres des listes, au dessin validé « Recherche et filtres, style Verre »** (décision du RSSI du
  27/11/2026, pour toute la plateforme) : la boîte d'outils de la refonte Neon (loupe ronde, entonnoir des filtres avancés)
  et les entonnoirs posés sur le titre des colonnes sont retirés. À partir de 8 éléments (nombre total, avant filtrage),
  le champ de recherche apparaît dans l'en-tête de la liste, à droite du titre : loupe, texte saisi, « N sur M » quand un
  critère est actif, bouton « Effacer la recherche » ; en dessous de 8, ni recherche ni puces, sauf critère déjà actif
  (adresse). La recherche porte sur l'intitulé et le texte des fiches, sans casse ni accents, et surligne ce qu'elle
  trouve. Les filtres deviennent des puces tirées des valeurs présentes, avec leur nombre (« Externes 9 », « À revoir 2 ») ;
  une puce qui ne trierait rien n'est pas affichée ; puces d'un même critère exclusives, critères combinés ; « Tout
  effacer » dès qu'un critère est actif. Les critères qui ne s'y prêtent pas (dates, texte libre, plus de huit valeurs)
  passent dans « Plus de filtres », petit panneau qui garde les champs existants ; aucun filtre n'est retiré, le tri au
  clic sur un titre de colonne reste, le raccourci « / » aussi, Ctrl K ne change pas. Registres du Pilotage et de
  l'Organisation (parties intéressées, SWOT, PESTEL, constats, audits…) : recherche étendue à la description, au
  responsable et à l'état, la recherche du serveur par intitulé complétant les pages non chargées. Fournisseurs :
  recherche étendue à l'identifiant, au rattachement, au contact et aux notes. Incidents : nouvelle recherche (référence,
  intitulé, description, responsable…) et RETEX en puces. Plan d'actions : vues en pictogrammes (le choix « Vue
  synchronisée » du panneau, qui les doublait, est retiré), mois et actions closes toujours visibles ; un état terminal
  choisi montre ses actions. Aspect « Verre » dans `verre.css` (gélule creuse à lueur violette, puces translucides, puce
  active en relief, surlignage violet) ; présentation sobre dans les autres styles. Aucune migration, aucun changement
  d'API. (session « Projet audit_suivi Coeur »)
- **Scénarios EBIOS RM, données et saisie** (lots 1 et 2, décisions du RSSI du 03/12/2026,
  [ADR 0118](docs/adr/0118-scenarios-ebios-dans-la-carte-des-risques.md)) : la fiche d'un scénario opérationnel reçoit un
  groupe « Mode opératoire structuré » après la séquence d'attaque (texte libre conservé) : pour chaque étape « 1 ·
  Connaître », « 2 · Rentrer », « 3 · Trouver », « 4 · Exploiter », un libellé d'une ligne (200 caractères au plus) et les
  mesures qui coupent l'étape, puis les « Mesures de protection (après l'événement) ». Seules des mesures de sécurité se
  rattachent (une DdA, une exigence ou une fiche historique est refusée), 50 au plus par liste, sans doublon, et une étape
  doit être décrite avant d'y rattacher des mesures (422 avec un message clair) ; il faut le droit de modifier le pilotage
  et celui de lire les mesures. La fiche d'une mesure reçoit « État » (En place, En cours, Prévue), « Échéance » et un
  « Porteur » personne, groupe ou fonction (droit de modifier le module Audit) : simple affichage, la désignation n'ouvre
  l'accès à la mesure à personne. La fiche d'une étude reçoit « Évaluée le » et « Prochaine revue » (la revue ne précède
  pas l'évaluation). L'atelier 4 liste les étapes saisies et le nombre de mesures de chacune ; l'en-tête de l'étude
  affiche ses dates. Les rattachements apparaissent dans les liens des mesures et dans le graphe et l'export JSON de la
  carte des risques ; l'assistant ne transmet pas l'identité d'un porteur. Fonction partagée de l'échéance affichée d'une
  mesure (la sienne, sinon celle de l'action ouverte liée la plus proche) prête pour la vue « Scénarios » à venir. Format
  historique inchangé. (session « Projet audit_suivi Coeur »)
- **« Qui décide quoi »** dans Pilotage > Rôles et responsabilités (décision du RSSI du 27/11/2026,
  [ADR 0115](docs/adr/0115-matrice-qui-decide-quoi.md)) : sous la liste des fiches du registre, une matrice RACI des
  décisions de l'organisation par périmètre (sélecteur « Périmètre affiché »). Lignes : décisions saisies librement, aucune
  au départ ; colonnes : les rôles du registre du périmètre (au périmètre commun, aussi ceux de l'outil de suivi), libellés
  de leur nom à chaque lecture. Une lettre R, A, C ou I par case (légende « R réalise · A approuve · C consulté · I
  informé »), règle « exactement un A et au moins un R » signalée sans bloquer (colonne « Contrôle », résumé `role=status`),
  comme la matrice RACI des fournisseurs dont la grille, la règle et les opérations de saisie sont reprises et généralisées
  (comportement de la matrice des fournisseurs inchangé). Un rôle retiré du registre garde ses lettres dans une colonne
  « Rôle retiré », hors du contrôle, effaçables. API `GET` et `PUT /api/grc/{smsi}/pilotage/responsabilites/raci` (lecture
  du pilotage et accès au périmètre ; écriture avec le droit de modifier le pilotage et un accès en écriture, `If-Match`),
  journal `grc.responsabilites.raci.*` réduit au périmètre et aux comptes, contrôle des relations, remise à vide. Textes de
  14 px au moins, graisse 500 à 700. (session « Projet audit_suivi Coeur »)

### Modifié

- **Dépendances, avis de sécurité du 03/12/2026** : `react-router` 8.5.3 (deux avis graves, déni de service et pollution de
  prototype), ESLint 10.15.0 et `typescript-eslint` 8.74.0, qui passent `minimatch` en 11.0.9 (avis modéré). L'exception
  de l'audit sur `minimatch` est retirée. Exception temporaire pour `cross-spawn` (injection sous Windows, tiré par ESLint
  seul), jusqu'au 05/12/2026 où la 7.1.x devient adoptable ([ADR 0063](docs/adr/0063-chaine-de-publication-durcie.md),
  décision du RSSI du 03/12/2026 ; second avis GHSA-m6qr-m48x-3xhh sur le même paquet ajouté à la même exception, décision
  du RSSI du 04/12/2026 ; troisième avis GHSA-w3gc-668g-rf8f, corrigé en 7.1.1, ajouté à la même exception, décision du
  RSSI du 05/12/2026). Le 05/12/2026 au soir, `cross-spawn` passe en 7.1.1 et les trois avis sont retirés de l'exception,
  désormais vide. (session « Projet audit_suivi Coeur »)
- **CI, recherche de secrets (gitleaks)** : l'analyse porte sur tout l'historique de la branche testée (pour une PR : la base
  et la PR), et non plus sur toutes les branches du dépôt. Une branche tierce non fusionnée, ici un faux positif sur des
  empreintes de commits Alpine, ne bloque plus les autres PR ; elle est analysée quand elle fait l'objet d'une PR.
  Décision du RSSI du 30/11/2026. Aucun effet sur l'application. (session « Projet audit_suivi Coeur »)

### Corrigé

- **Finitions de la critique Verre relevées par les tests de bout en bout** (12/12/2026, tous les styles sauf mention) :
  - Menu sur ordinateur : tant qu'aucune famille n'est dépliée, toutes les familles restent visibles et c'est le menu
    entier qui défile. À 1440 × 900, Documents et Résilience passaient sous le pli.
  - Filtres réglés dans l'adresse (Vulnérabilités, filtres du Pilotage) : appliqués tout de suite. Une case cochée
    revenait brièvement à son ancien état. Le routeur est fourni par `react-router/dom`, qui applique `flushSync`.
  - Onglets du module Vulnérabilités : chaque onglet écrit son libellé, aucun pictogramme seul. Au téléphone, le titre du
    groupe prend sa ligne ; ailleurs, un onglet replié s'aligne sous le premier du groupe ; en Verre, le fond est un
    panneau arrondi.
  - Pluriels accordés : « 1 exigence au catalogue », « 1 étape de travaux validée », « 1 risque enregistré ».
  - L'aide sous « Justification de clôture » reste affichée.

  (session « Projet audit_suivi Coeur »)
- **Écran mural, style de l'instance** (critique de la refonte Verre, constat F72) : le mur (`/mur`) et sa page
  d'activation ne passent pas par la coquille qui pose le style de l'instance ; ils restaient dans le style par défaut
  (police Lexend, graisse 400, axes des graphiques en 10 px, surtitres en capitales). Ils lisent désormais le style dans
  `/api/me`, comme la page de connexion, y compris sur un écran activé sans session : en style « Verre », police, graisses
  de 500 à 700, textes de 13 px au moins et casse de phrase. Tous les styles. (session « Projet audit_suivi Coeur »)
- **Vulnérabilités, fenêtre d'alerte critique** : la ligne « Exploitation » disait « Avérée » pour toute alerte, même
  montée en P1 par une machine en fin de support ou par une machine interne vulnérable, sans aucune source d'exploitation.
  Elle suit désormais les faits de l'alerte, comme le bandeau de la vue d'ensemble : « Avérée » et ses sources si une
  source l'atteste, sinon « Non avérée » et le motif de la P1. Titre et présence inchangés (déjà conformes aux faits).
  Aide mise à jour. Tous les styles. (session « Projet audit_suivi Coeur »)
- **États de chargement, d'erreur et de liste vide** (décision du RSSI du 06/12/2026, tous styles) : plan d'actions et tâches
  récurrentes, la synthèse affiche « — » au lieu de zéros tant que les fiches de la vue ne sont pas lues ou si leur
  lecture échoue (occupée pendant le chargement), et « Aucune action dans cette période et ces filtres » n'apparaît
  qu'une fois les fiches lues ; registres du Pilotage, dont Périmètre et contexte, une lecture en échec laisse l'alerte
  d'erreur seule, sans l'invitation « Aucune fiche pour le moment » qui menait à une fiche en double ; carte des risques,
  la vue « Matrices et niveaux par méthode » sans risque apprécié dit « Aucun risque apprécié selon une méthode à
  matrice. » (« Aucun risque ne correspond. » avec une recherche ou un filtre) au lieu de rester vide. Aucune migration.
  (session « Projet audit_suivi Coeur »)
- **Vulnérabilités, bandeau d’alerte critique de la vue d’ensemble** : il disait « exploitée » pour des alertes critiques dues à une
  machine en fin de support, alors que la tuile « Exploitées et présentes » comptait 0. Le bandeau donne le nombre
  d'alertes critiques en cours, le nombre de failles exploitées et présentes (même source que la tuile) et le motif réel de
  la plus récente (exploitation avérée, machine en fin de support, machine interne vulnérable). Tous les styles.
  (session « Projet audit_suivi Coeur »)
- **Style « Verre », dalle « Plan d'action » de l'accueil** : son total (toutes les actions des périmètres que la personne
  lit) différait de la page « Plan d'actions » (périmètre affiché) sans le dire ; la dalle l'indique désormais.
  (session « Projet audit_suivi Coeur »)
- **Teinte « Nuit technique » sur la page de connexion** : la teinte mémorisée n'était posée qu'une fois la session
  ouverte ; elle est posée au démarrage, avant le premier rendu. Nombres des puces de filtre en Nuit technique clair
  portés à 4,5:1 au moins. (session « Projet audit_suivi Coeur »)

- **Tâches d'une action** ([ADR 0111](docs/adr/0111-taches-d-une-action-et-avancement.md)) : la désignation d'une tâche (personne,
  groupe ou fonction) était recontrôlée à chaque enregistrement, car la comparaison avec la valeur enregistrée dépendait de
  l'ordre des clés, que PostgreSQL ne conserve pas. Une tâche confiée à un groupe vidé depuis ou à une fonction archivée
  bloquait la mise à jour de toute l'action (422). Seule une désignation nouvelle ou changée est désormais contrôlée,
  comme le prévoit l'ADR. L'assistant ne reçoit plus l'identifiant des responsables de tâches (« responsable désigné
  (identité non transmise) »), comme pour le responsable de la fiche. (session « Projet audit_suivi Coeur »)
- **Cartographie, filtres de référentiels** (CARTO-06) : un interrupteur basculé (ISO 27001, HDS) pouvait revenir seul à son
  ancien état, à l'écran et dans les préférences enregistrées. Après un recadrage (« Ajuster à l'écran », zoom, recherche),
  l'enregistrement différé de la vue, 1,5 s plus tard, reprenait une copie des réglages de la carte prise au moment du
  recadrage. Les réglages de la carte sont désormais fusionnés avec les préférences les plus récentes. Au niveau commun des
  préférences du compte (colonnes, thème, ordre du menu, parcours ISO, machines…), les écritures partent dans l'ordre où
  elles sont faites, et une relecture de la session qui croise une écriture ne ramène plus l'état précédent. Instabilité du
  test de bout en bout CARTO-06 de la recette de la cartographie. Décision du RSSI du 30/11/2026.
  (session « Projet audit_suivi Coeur »)
- **Cartographie, menu « Actions sur la carte »** (CARTO-16) : pendant la navigation au clavier, le focus revenait sur la
  première entrée à chaque nouveau rendu de la page (par exemple l'enregistrement différé de la vue). Le focus n'est plus
  placé qu'à l'ouverture du menu. (session « Projet audit_suivi Coeur »)
- **Panneau des filtres, listes de choix** : dans « Délais et exceptions » (Vulnérabilités), la liste « Statut de
  l'exception » ouverte en bas de l'écran était rognée par le panneau des filtres, et un clic sur une option tombait sur les
  pastilles « Exceptions par statut » voisines, ce qui refermait la liste. Les listes de choix et menus ouverts depuis le
  panneau des filtres d'une barre d'outils (toutes les pages) sortent désormais du panneau qui défile : ils s'affichent
  entiers, au-dessus du panneau et de la page, et s'ouvrent vers le haut quand la place manque en bas de l'écran.
  Instabilité du test de bout en bout des délais et exceptions. Défaut retenu par le RSSI le 03/12/2026.
  (session « Projet audit_suivi Coeur »)

### Retiré

- **Refonte Verre : teinte « Nuit technique » et fond « bleu nuit »** (décision du RSSI du 06/12/2026 : seule la teinte
  « Verre violet » est gardée, en mode clair comme en mode sombre). Les deux boutons d'essai de l'en-tête (étincelle « Style
  Nuit technique » et goutte « Essayer le fond bleu nuit ») disparaissent, avec leurs modules (`teinte-verre.ts`,
  `fond-verre.ts`), la feuille `verre-nuit.css` et son export par la charte, la police propre à la teinte (Barlow Semi
  Condensed et sa licence) et les graisses 600 et 700 de JetBrains Mono (la graisse 500 reste pour le code) et toutes les règles `[data-teinte='nuit']` et `[data-fond='bleu']` des
  autres feuilles du verre. Un navigateur qui avait gardé l'un de ces choix l'oublie au démarrage (clés locales
  `suivi.verre.teinte` et `suivi.verre.fond` effacées avant le premier rendu, sans script en ligne) et revient à Verre
  violet. Rendu de Verre violet, des styles « Sauge » et « Clair bleuté » inchangé (captures comparées au pixel) ; les
  essais non décidés « Fenêtres et icônes en verre » et « Menu épuré » restent. Les tests qui vérifiaient les deux essais
  vérifient désormais leur absence. (session « Projet audit_suivi Coeur »)

## [7.8.0] — 2026-11-26

### Notes de mise à jour

- Connexion unique SAML ([ADR 0114](docs/adr/0114-connexion-unique-saml.md)) : migration `107` additive (trois tables vides,
  colonnes ajoutées aux comptes et aux sessions avec leur valeur par défaut : tout compte existant reste en connexion
  locale), appliquée au démarrage, quelques secondes. Nouvelle dépendance de l'API `@node-saml/node-saml` 5.2.0. Au
  démarrage, le service `init` génère la clé et le certificat du service de connexion unique (`saml_sp_key`, `saml_sp_cert`,
  dossier des secrets), sauvegardés avec les autres secrets. **Nouveau flux vers l'extérieur `sso-saml`, fermé par défaut**
  (lecture des métadonnées des fournisseurs, vers `login.microsoftonline.com` pour Entra ID ou l'hôte réglé pour Keycloak) :
  il ne s'ouvre que lorsqu'un administrateur enregistre une adresse de métadonnées et valide sa destination ; à autoriser
  ensuite sur le pare-feu. Aucune action si la connexion unique n'est pas utilisée. (session « Projet audit_suivi Coeur »)
- Aucune migration, aucune commande sur le serveur. Nouvel en-tête `Content-Security-Policy-Report-Only` (Trusted Types en
  observation) servi par Caddy pour l'interface et la page de mise à jour ; la CSP appliquée est inchangée. La configuration
  et la page du frontal changent : à la fin de la mise à jour depuis l'interface, le frontal du site est redémarré une fois
  ([ADR 0103](docs/adr/0103-frontal-mis-a-jour-a-la-demande.md)), coupure de quelques secondes annoncée par la page de
  suivi, qui reprend seule. Aucun flux nouveau vers l'extérieur : les violations se lisent dans la console du navigateur,
  sans point de collecte des rapports. (session « Projet audit_suivi Coeur »)
- Aucune migration, aucune commande sur le serveur, aucun flux nouveau vers l'extérieur. Aucune action. Les incidents déjà
  enregistrés ne sont pas repris (décision du RSSI du 24/11/2026).

### Ajouté

- **Connexion unique SAML 2.0** pour Microsoft Entra ID et Keycloak (décisions du RSSI du 25/11/2026,
  [ADR 0114](docs/adr/0114-connexion-unique-saml.md)) : bouton « Se connecter avec … » par fournisseur actif sur la page de
  connexion, au-dessus du formulaire local ; connexion à l'initiative du service seulement (demande HTTP-Redirect signée,
  enregistrée en base, à usage unique et valable cinq minutes ; réponse HTTP-POST sur une adresse de retour propre à chaque
  fournisseur, seule route exemptée du contrôle d'origine ; IdP-initiated refusé). La demande est liée au navigateur qui l'a
  lancée par un témoin dédié à usage unique (`Secure`, `HttpOnly`, `SameSite=None`, limité à `/api/auth/sso/`, cinq minutes) :
  une réponse postée depuis un autre navigateur est refusée et signalée (décision du RSSI du 25/11/2026). Analyse XML durcie (ni DTD ni entité,
  taille bornée), assertion signée obligatoire (réponse ou assertion, SHA-256 ou plus), contrôles `Audience`, `Destination`,
  `Recipient`, `NotBefore`/`NotOnOrAfter` (deux minutes de tolérance), `InResponseTo` obligatoire et anti-rejeu. La
  connexion n'est acceptée que si l'assertion prouve une double authentification faite chez le fournisseur (claim
  `authnmethodsreferences` d'Entra ID, classe du contexte de Keycloak, réglable par fournisseur). Comptes créés d'avance en
  « connexion unique » avec l'identifiant attendu, aucune création à la volée, droits attribués dans l'application seulement ;
  un compte « sso » n'a ni mot de passe ni TOTP ni clé (refus uniforme à la connexion par mot de passe), se ré-authentifie
  par le fournisseur (`ForceAuthn`), se déconnecte localement ; le dernier administrateur local actif ne peut pas passer en
  connexion unique. Carte « Connexion unique (SAML) » dans Configuration système > Sécurité : identifiant du service,
  adresses de retour et certificat à déclarer chez le fournisseur, fournisseurs, état du flux et des métadonnées (relues
  toutes les six heures par l'exécutant d'exploitation, ou importées à la main), expiration du certificat de signature.
  Alertes de sécurité : certificat du fournisseur qui expire dans moins de 30 jours, relecture en échec, certificat changé,
  refus pour double authentification absente, signature invalide ou réponse venue d'un autre navigateur. Journal `auth.sso_*`. Le principe « l'API ne lit aucun
  XML » devient « aucun XML hors SAML ». La feuille de route prévoyait OIDC : SAML retenu. (session « Projet audit_suivi Coeur »)

### Modifié

- Accessibilité, **focus après une action refusée** (guide « accessible-error-announcement », décision du RSSI du
  24/11/2026) : dans une fenêtre, un panneau ou un formulaire, quand une action lancée par un bouton fait apparaître une
  erreur alors que le focus est resté sur ce bouton, le focus rejoint le premier champ invalide (`aria-invalid`), sinon le
  message d'erreur (`ErrorAlert`, devenu focalisable) ; une saisie en cours n'est jamais interrompue. Dans une fiche
  découpée en parties, la partie de l'élément focalisé s'affiche. Mécanisme commun `packages/ui/src/focus-erreur.ts`,
  installé une fois au démarrage, sans modifier les formulaires. (session « Projet audit_suivi Coeur »)
- Accessibilité, **texte agrandi par le système** (guide « respect-os-text-scale ») : `<meta name="text-scale"
  content="scale">` dans l'interface et la page de mise à jour (navigateurs qui le reconnaissent, Chrome et Edge 146) ; le
  titre de la présentation du contexte suit le texte agrandi (part en `rem` ajoutée à sa taille fluide, rendu inchangé en
  taille d'affichage 100 % aux largeurs des captures de référence). (session « Projet audit_suivi Coeur »)
- Charte, **feuilles de style modernisées** (décision du RSSI du 24/11/2026, lot « charte CSS », en CSS statique et dans le
  thème, sans script ni style en ligne) : la page ne défile plus sous une fenêtre ou un panneau ouvert (voile et conteneur
  qui retiennent le geste, `overscroll-behavior` ; le verrou de Mantine reste coupé par la CSP, la fenêtre défile toujours ;
  Chrome et Edge 144, Firefox 150) ; barres de défilement aux couleurs du thème clair ou sombre, contraste d'au moins 3:1
  vérifié sur chaque fond, teintes propres au menu bleu nuit et couleurs nettement contrastées sous « contraste renforcé »
  (`prefers-contrast: more`) ; titres équilibrés sur leurs lignes (`text-wrap: balance`) et textes d'aide sans mot isolé
  en dernière ligne (`pretty`) ; police de repli locale aux dimensions de Lexend et de chaque police à l'essai
  (`size-adjust`, `ascent-override`, `descent-override`), affichée pendant leur chargement, pour que les lignes et les
  fiches ne changent plus de taille à l'arrivée de la police (session « Projet audit_suivi Coeur »).

### Corrigé

- Fiches en parties : une fenêtre dont le découpage allait et venait (découpée, puis au défilement habituel, puis de nouveau
  découpée) sans que son contenu change occupait le navigateur en continu tant qu'elle restait ouverte, chaque calcul
  relançant l'autre par l'observateur de taille (fenêtre « Sauvegardes et restauration » avec une longue liste
  d'instantanés : plusieurs dizaines de secondes, au point de faire dépasser son délai au test de bout en bout de
  l'Administration). Après deux bascules, la fenêtre garde son défilement habituel jusqu'au prochain changement du
  contenu, de l'écran ou des préférences d'affichage. (session « Projet audit_suivi Coeur »)
- Administration, **« Sauvegardes et restauration » en fenêtre de consultation** : elle garde son défilement vertical,
  comme « Mises à jour et versions », au lieu d'être découpée en parties. La liste des instantanés de l'état de suivi
  qu'elle porte depuis le 19/11/2026 s'allonge à chaque enregistrement ; découpée, la fenêtre coûtait plusieurs secondes
  de mise en page par calcul. (session « Projet audit_suivi Coeur »)
- **Jour et heure civils de Paris** au lieu de l'UTC (décision du RSSI du 24/11/2026) : nouveau module partagé
  `heure-paris` (`jourParis`, `maintenantLocalParis`, fondés sur `Intl.DateTimeFormat` et le fuseau `Europe/Paris`, sans
  dépendance). Incidents : l'heure de détection et l'heure de résolution posées par défaut sont l'heure de Paris au format
  du champ (`AAAA-MM-JJThh:mm`, sans fuseau, comme la saisie), et non plus l'heure UTC, en retard d'une heure en hiver et de
  deux en été ; l'année du numéro `INC-AAAA-nnn` suit aussi Paris ; les heures par défaut du RETEX suivent Paris quel que
  soit le fuseau du navigateur. Veille des vulnérabilités : une échéance KEV n'est plus jugée dépassée ou à venir selon le
  jour UTC (faux entre minuit et 1 h ou 2 h). Même correction pour « aujourd'hui » dans les comparaisons d'échéances et de
  revues (tableau de bord, risques, cartes de synthèse, boîtes du Pilotage, revue de direction, plans, évaluations de
  fournisseurs, import Tenacy, assistant), pour les dates proposées par défaut dans les formulaires (récurrences, mesures
  d'indicateur, évaluation de fournisseur, mois des tâches) et pour la date des noms de fichiers d'export. Un test de
  l'interface refuse le retour de `new Date().toISOString().slice(…)` (session « Projet audit_suivi Coeur »).
- Système > **Mises à jour et versions** (retour du RSSI du 24/11/2026) : sur un écran peu haut, la fenêtre était découpée
  en parties et ne défilait plus ; l'encadré de l'installation était coupé et le bouton « Installer la version » n'était
  atteignable qu'au clavier, après le code de double authentification. La fenêtre garde désormais son défilement vertical
  habituel. Au téléphone, la flèche entre les deux cartes de versions est verticale et ne les traverse plus (session
  « Projet audit_suivi Coeur »).

### Sécurité

- **Trusted Types en observation** (décision du RSSI du 24/11/2026, [ADR 0006](docs/adr/0006-front-react-mantine-csp-stricte.md),
  addendum du 24/11/2026) : les frontaux (`docker/Caddyfile`, `Caddyfile.internal`, `Caddyfile.gateway`) servent
  `Content-Security-Policy-Report-Only: require-trusted-types-for 'script'; trusted-types suivi-xml` pour l'interface et
  `… trusted-types 'none'` pour la page de mise à jour, sans `report-uri` ni `report-to`. Les deux analyses XML du
  navigateur (rapport Nessus, classeur `.xlsx`) passent par la politique nommée `suivi-xml`
  (`apps/web/src/trusted-types.ts`, détection de l'API et repli sans elle, refus des déclarations DOCTYPE et ENTITY).
  Zod n'essaie plus de compiler à la volée dans le navigateur (`packages/shared/src/zod-navigateur.ts`, réglage `jitless`
  quand un document existe ; l'API n'est pas concernée) : sa sonde `new Function`, refusée par la CSP, produisait à chaque
  page une violation de la CSP appliquée, invisible dans la console, et une violation Trusted Types. Contrôles HTTP de la CI et test `trusted-types.test.ts` (en-têtes, liste des politiques, aucun point d'injection écrit
  dans les sources) ; les tests de bout en bout relèvent aussi les violations Trusted Types de la console. Passage en
  application stricte après une campagne de bout en bout propre, sur décision ultérieure du RSSI. (session « Projet
  audit_suivi Coeur »)

## [7.7.0] — 2026-11-24

### Notes de mise à jour

- Migration automatique additive `105` (deux tables du module Vulnérabilités pour les groupes de machines, vides au
  départ), sans reprise de données ni commande sur le serveur. Aucune action.
- Migration automatique additive `106` (table `fournisseurs_raci`, vide au départ), sans reprise de données ni commande sur le
  serveur. Aucun flux nouveau vers l'extérieur.

### Ajouté

- Vulnérabilités, **groupes de machines** (décision du RSSI du 23/11/2026, maquettes validées le même jour ; addendum
  « lot GRP-MACHINES » de l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : un groupe réunit des machines choisies à
  la main (nom unique, description facultative, une machine peut être dans plusieurs groupes) et se rattache à un
  fournisseur au plus (référence `legacy:suppliers:<id>`, contrôlée à l'écriture ; un fournisseur supprimé ensuite laisse
  le groupe, marqué « fournisseur supprimé »). Écran « Machines » : bouton « Groupes de machines… » (création, nom,
  description, fournisseur, machines lues à cocher avec recherche par nom ou adresse IP, « Tout cocher (n trouvées) »,
  mention « aussi dans « X » », suppression avec confirmation) et menu « Groupe » des filtres (chaque groupe avec son
  nombre de machines lues, « Sans groupe »), valable pour la liste et le parc, avec « maintenu par <fournisseur> » (lien vers sa fiche).
  Lecture avec `vulnerabilites:lire` et le cloisonnement des machines par périmètre (machines lues seulement, drapeau
  « d'autres machines hors de votre lecture » sans nombre) ; écritures avec `vulnerabilites:modifier` (suppression d'un groupe avec
  `vulnerabilites:supprimer`), If-Match et journal (`vulnerabilites.groupe.*`, sans nom ni adresse de machine) ; rattacher ou changer le fournisseur demande aussi
  `fournisseurs:lire`. Route `GET /api/vulnerabilites/fournisseurs/:id/groupes` pour la fiche d'un fournisseur (groupes
  rattachés, machines lues, failles critiques ouvertes des seules machines lues, aucun détail de machine ;
  `vulnerabilites:lire` et `fournisseurs:lire`). Rien des groupes ne part chez l'assistant. (session « Module surveillance
  vulnérabilités SMSI »)
- Fournisseurs, **matrice RACI** (décision du RSSI du 23/11/2026, [ADR 0113](docs/adr/0113-matrice-raci-des-fournisseurs.md)) :
  dans la fiche d'un fournisseur, onglet « Machines et responsabilités », une matrice activités × acteurs créée à partir d'un
  modèle (sept activités ; le fournisseur, RSSI, DSI et Référent métier), puis modifiable (activités et acteurs ajoutés,
  renommés, retirés, activités réordonnées ; la colonne du fournisseur reste). Une lettre par case (R, A, C, I ou « — »),
  colonne « Contrôle » et résumé des activités à revoir selon la règle « exactement un A et au moins un R », sans bloquer
  l'enregistrement. API `GET`, `PUT` et `DELETE /api/suppliers/{id}/raci` (`If-Match` ; suppression au droit « supprimer »),
  journal sans autre donnée que le fournisseur et les nombres de lignes et de colonnes ; matrice d'un fournisseur retiré
  signalée par le contrôle des relations ; deux matrices fictives dans le jeu de démonstration (session « Projet audit_suivi
  Coeur »).
- Fournisseurs, **adresse directe de la fiche** : `/pilotage/fournisseurs?fiche=<identifiant>` ouvre la fiche du fournisseur,
  `&onglet=machines` l'onglet « Machines et responsabilités » (lien « maintenu par » des groupes de machines) (session
  « Projet audit_suivi Coeur »).
- Fournisseurs, fiche, onglet « Machines et responsabilités » : section **« Groupes de machines maintenus »** au-dessus de
  la matrice RACI (maquette validée par le RSSI le 23/11/2026) : groupes rattachés au fournisseur, machines lues, mention des
  machines hors de la lecture, failles critiques ouvertes de ces seules machines, lien « Voir le parc » filtré sur le groupe ;
  affichée avec les droits de lire le module Vulnérabilités et les fournisseurs (session « Projet audit_suivi Coeur »).

### Modifié

- Vulnérabilités, écran « Machines » : la présentation **« Parc »** s'ouvre par défaut quand la personne n'a pas encore
  choisi ; un choix « Liste » mémorisé reste respecté (décision du RSSI du 23/11/2026). (session « Module surveillance
  vulnérabilités SMSI »)

## [7.6.1] — 2026-11-23

### Notes de mise à jour

- Migration automatique additive `103` (six tables du module Vulnérabilités pour la CVE inconnue de la veille et les
  sources facultatives, vides au départ), sans reprise de données ni commande sur le serveur. **Trois nouveaux hôtes en
  sortie** sous le flux
  « veille-vulnerabilites » : `cveawg.mitre.org` (cve.org, joint seulement sur le clic d'une personne qui consulte une CVE
  inconnue de la veille), `radar.cloudflare.com` et `tldrcve.com` (sources facultatives, **désactivées au départ**). Pour
  s'en servir, autoriser la sortie TCP 443 du serveur vers ces hôtes au pare-feu, ou au mandataire de l'établissement
  ([guide d'installation](docs/INSTALLATION.md)) ; sinon, rien ne change. Seul l'identifiant de la CVE consultée sort ; les
  deux flux facultatifs sont lus sans aucun paramètre.
- Veille réglementaire, lot VR-2 : migration automatique additive `104` (listes fermées des sources, des liens et des
  mots-clés recréées pour admettre les actualités du CERT Santé et le Journal officiel ; aucune donnée touchée), sans
  reprise de données ni commande sur le serveur. **Les deux sources nouvelles sont désactivées au départ** : rien n'est lu
  tant qu'une personne qui administre la veille réglementaire ne les active pas (et que le flux « veille-reglementaire »
  est ouvert). **Hôtes nouveaux en sortie**, seulement si ces sources sont activées : `echanges.dila.gouv.fr` (Journal
  officiel, données ouvertes de la DILA) et `cyberveille.esante.gouv.fr` (déjà autorisé si la veille des vulnérabilités
  l'est), TCP 443, par l'exécutant d'exploitation ou par le mandataire de l'établissement (guide d'installation, étapes 0
  et 11.14) ; hôtes autorisés par la décision du RSSI du 22/11/2026. L'API Légifrance (plateforme PISTE) n'est pas
  livrée (lot à part, plus tard : décision du RSSI du 23/11/2026) : **aucun compte PISTE ni aucune clé à créer ou à
  saisir** pour cette version.
- Interface (retours du RSSI du 23/11/2026) : changements d'affichage seulement, ni migration ni commande sur le serveur.
  Une nouvelle adresse, `/pilotage/boites` (vue « Boîtes de pilotage » des objectifs et indicateurs), avec le droit de
  lecture du Pilotage. La configuration de la veille des vulnérabilités se trouve désormais dans la page Plateforme.

### Ajouté

- Administration, remise à vide de la base : choix « Les données de travail, puis recharger la démonstration »
  (décision du RSSI du 23/11/2026, addendum de l'ADR 0065). Efface les données de travail puis recharge le jeu de
  démonstration fictif (machines et constats Tenable fictifs compris, aucun appel vers Tenable), avec les garde-fous de la
  remise à vide : interrupteur désactivé par défaut, phrase propre `RÉGÉNÉRER LA DÉMONSTRATION`, code de double
  authentification, sauvegarde de moins de 30 minutes. Journal : `remise_a_vide.demonstration_chargee` ou
  `remise_a_vide.demonstration_echec`.
- Plateforme > Apparence, **police à l'essai** (demande du RSSI du 23/11/2026,
  [ADR 0093, addendum du 23/11/2026](docs/adr/0093-refonte-neon-charte-menu-et-accueil.md)) : Lexend (par défaut), Plex
  Sans, Figtree ou Public Sans, pour tous les comptes de l'instance, avec aperçu immédiat avant l'enregistrement. Polices
  hébergées avec l'application (licence SIL OFL à côté de chacune), téléchargées seulement si elles sont choisies. Aucune
  migration ; à réduire à une seule police une fois le choix fait.
- Vulnérabilités, **CVE inconnue de la veille** (lot CVE-INC, décisions du RSSI des 19, 20 et 22/11/2026,
  [ADR 0100](docs/adr/0100-module-vulnerabilites.md), migration `103`). Une CVE que ni la veille ni aucune détection ne
  cite s'ouvre désormais dans une fiche depuis la barre de recherche (bouton du panneau, ou Entrée). Sur clic, « Consulter
  cve.org et NVD » demande, par l'exécutant du serveur, l'enregistrement de cve.org (titre, description, dates, autorité de
  numérotation, références en texte, produits déclarés, évaluation SSVC de la CISA en français et mention du catalogue KEV)
  et la même CVE chez NVD, rangée comme une collecte de la veille (la CVE devient connue) ; une même CVE n'est pas
  redemandée avant 24 heures, vingt consultations par heure et par personne. La demande part en quelques secondes grâce à
  la veille active du service de mise à jour (même passage court que la recherche CPE). Lien « Voir chez Tenable » (lien
  seulement). Si une intégration Tenable Security Center est active et son flux ouvert, les contrôles Tenable qui citent la
  CVE sont cherchés à l'ouverture de la fiche, sans clic, en lecture seule (`GET /rest/plugin`, ajouté à la liste fermée du
  connecteur) : « Tenable a N contrôle(s) pour cette CVE », avec numéro, nom, famille et exploit disponible, jamais de
  détail de machine ; l'écran n'attend cette recherche que si elle est réellement demandée, et dit quand la limite horaire
  est atteinte ou quand une demande n'a pas été prise en charge à temps (« indisponible », redemandable) ; la remise des
  clés de l'instance à l'exécutant est journalisée, sans les clés. Une CVE citée seulement par une alerte close ou par une
  technologie qui n'est plus détectée est traitée comme inconnue (même règle que sa fiche) ; si cve.org ne répond pas, la
  réponse de NVD est tout de même obtenue. Les consultations et les recherches de versions CPE sont servies tour à tour
  quand les deux attendent (décision du RSSI du 23/11/2026), toujours une seule par passage, pour qu'aucune ne bloque
  l'autre (session « Module surveillance vulnérabilités SMSI »).
- Vulnérabilités, **sources facultatives de la veille** (lot CVE-INC, décisions du RSSI du 22/11/2026, migration `103`),
  désactivées au départ et réglables par qui administre le module : « Préavis des CVE (Cloudflare Radar) », lu toutes les
  15 minutes par défaut (avertissement en dessous d'une heure), qui ne garde que les CVE critiques et celles dont le titre
  ou le résumé cite un produit surveillé (correspondance de mots faite sur le serveur, « à confirmer », jamais une
  détection) : marque « Annonce précoce », lien vers Cloudflare, remplacée dès que la CVE est connue par NVD, cve.org ou un
  CERT, sans notification ni alerte ; « Résumés des CVE (tldrcve) », lu une ou deux fois par jour, présenté en cartes de la
  plateforme en trois blocs (« Est-ce grave ? » : verdict de tldrcve cité et faits de la plateforme ; « Êtes-vous
  concerné ? » : présence sur le parc, exposition, produit surveillé ; « Que faire ? » : résumé du flux cité et lien vers
  tldrcve), sans effet sur la priorité. La fiche d'une CVE porte les marques de ces sources ; la gravité annoncée est
  affichée en français, un élément au nombre ou à la date hors bornes est écarté sans faire échouer la collecte, et la page
  des préavis reste rapide quel que soit le nombre d'avis des CERT. Décisions du RSSI du 23/11/2026 : une seule ligne au
  journal d'audit par collecte de ces sources, à sa fin, avec son résultat (au lieu de trois) ; la remise à vide du travail
  garde leur activation et leur fréquence, comme les fréquences de la veille ; pour toutes les sources de la veille (veille
  des vulnérabilités, veille réglementaire, sources facultatives, CVE inconnue, dictionnaire CPE), l'erreur affichée quand
  le mandataire sortant est injoignable ne donne plus son nom ni son port, gardés au seul journal d'audit de la collecte
  (session « Module surveillance vulnérabilités SMSI »).
- Veille réglementaire, **actualités du CERT Santé et Journal officiel** (lot VR-2, décision du RSSI du 22/11/2026,
  [ADR 0110](docs/adr/0110-veille-reglementaire.md)) : deux sources de plus, désactivées au départ, réglables en fréquence
  comme les autres. Actualités du CERT Santé (`cyberveille.esante.gouv.fr/actualites/rss.xml`) : titre, date et lien
  seulement, jamais de résumé, domaine sécurité. Journal officiel (source « Légifrance », jusqu'ici « non disponible ») :
  fichier quotidien des données ouvertes de la DILA (`echanges.dila.gouv.fr/OPENDATA/JORF/`, sans compte), archives
  publiées depuis la veille de la dernière collecte réussie (sept jours la première fois, dix au plus), lues en mémoire et
  bornées (32 Mio par archive, refusée au-delà sans être lue ; 512 Mio décompressée ; 200 000 fichiers ; en-tête de chaque
  texte seulement, en UTF-8, sans déclaration de type de document ni d'entité) ; seuls les textes dont le titre contient
  un mot de la carte « Filtre du Journal officiel » (liste propre, en français, même réglage que le filtre d'EUR-Lex) sont
  gardés, domaine déduit du mot ; titre (abrégé par « … » au-delà de 300 caractères), date de publication et lien vers la
  page du texte sur Légifrance (`https://www.legifrance.gouv.fr/jorf/id/JORFTEXT…`, forme exacte contrôlée par le script,
  l'API, la base et l'interface), jamais le texte intégral. La forme réelle des archives n'est pas encore relevée : une
  forme inattendue fait échouer la collecte avec une explication. Mandataire injoignable : erreur sans nom ni port, comme
  pour les autres sources. L'API Légifrance (PISTE) fera l'objet d'un lot à part, plus tard (décision du RSSI du
  23/11/2026) ; l'ANS reste « non disponible » (session « Module surveillance vulnérabilités SMSI »).

### Modifié

- Vulnérabilités, **connecteur AlgoLightHouse derrière le mandataire sortant** (lot ALH-MANDATAIRE, décision du RSSI du
  23/11/2026, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : quand l'échec d'un test ou d'une synchronisation vient
  du mandataire de l'établissement (injoignable, tunnel refusé, authentification), l'erreur affichée dans l'état de la
  surface externe et dans les intégrations ne donne plus son nom ni son port ; ils sont gardés au seul journal d'audit de
  l'exécution, lu par l'administration, comme pour la veille. Tenable, joint directement, n'est pas concerné. Le temps
  d'une mise à jour, un échec de ce type peut n'être clos qu'au bout de quelques minutes (« Exécutant interrompu »)
  (session « Module surveillance vulnérabilités SMSI »).
- Retours du RSSI du 23/11/2026 sur la 7.6.0, rendus validés le même jour (session « Refonte Neon ») :
  - **Tailles** : la densité « normale » reprend l'échelle de la 7.5 (champs et boutons de 2,25 rem, titres de page
    1,625 rem, libellés des champs plus grands) ; les tailles de la 7.6.0 deviennent la densité « compacte ».
  - **SWOT et PESTEL** plus compacts (matrice, cercle central et grandes lettres du SWOT ; constellation et panneau du
    facteur du PESTEL ; un libellé de facteur ne se coupe plus au milieu d'un mot).
  - **Recherche réduite à une loupe** dans les boîtes d'outils et sous les onglets du module Vulnérabilités : elle
    s'ouvre au clic, au toucher ou au clavier et reste ouverte tant qu'elle porte un texte. Dans le module, la loupe se
    place au bout de la rangée des onglets. Le bouton qui lance une recherche porte une flèche au lieu d'une seconde
    loupe ; noms des champs et des boutons inchangés.
  - **Cloche des rappels** dans l'en-tête, à gauche du compte : nombre de rappels non lus, les cinq derniers au clic et
    « Voir tous mes rappels ». « Mes rappels » quitte le menu du Pilotage ; l'adresse `/pilotage/rappels` et les liens
    des notifications et des courriels ne changent pas.
  - **Objectifs et indicateurs** : une seule rangée d'onglets (Vue compacte, ouverte par défaut, Par processus, Par
    objectif, Boîtes de pilotage) au lieu de deux.
  - Registres du Pilotage : les deux exports deviennent deux petits boutons alignés à droite.
- Vulnérabilités, **carte de la surface externe** (vue EASM, demande du RSSI du 22/11/2026 : lisible avec beaucoup
  d'adresses et de noms de domaine, sans changer le style).
  - La carte n'a plus de cadre : elle se pose dans la page, qui défile, sans paraître dans une fenêtre.
  - Internet rejoint les branches par un seul tronc : chaque branche s'y raccorde par un court trait, au lieu d'une
    courbe chacune, qui formait une colonne illisible au-delà de quelques dizaines de branches. Le tronc est rouge
    jusqu'à la dernière branche qui porte un chemin d'entrée critique.
  - Noms rangés dans l'ordre naturel des nombres (« exemple-2 » avant « exemple-10 »).
  - Deux regroupements de plus, une ligne par adresse avec les noms qui y résolvent : **Bloc d'adresses** (/24 en IPv4,
    /64 en IPv6) et **Hébergeur** (fournisseur, numéro de système autonome, pays, CDN). Une adresse sans hébergeur connu
    va dans « Hébergeur inconnu ». La route de la carte rend pour cela le réseau de chaque hôte d'AlgoLightHouse, déjà
    en base (aucune requête de plus, rien de nouveau vers l'assistant) (session « Ergonomie et refonte Neon »).
- Vulnérabilités, **surface externe** (retour du RSSI du 23/11/2026, « trop de menu tue le menu », maquette validée le
  même jour) :
  - un seul champ « Filtrer la carte », dans la barre collante, au lieu de deux barres : il retient une ligne si le
    texte figure dans un nom, l'adresse, une CVE d'une alerte retenue ou un port ou service ; quand il correspond à une
    partie d'un nom (et non au début de l'adresse), seuls les noms qui correspondent restent sur la ligne, les autres
    sont comptés. Annonce du nombre de noms et d'adresses retenus et bouton « Effacer le filtre » ; les autres filtres
    restent dans le panneau de la barre ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum SI2) ;
  - les cartes des sources AlgoLightHouse et Silène se lisent comme des lignes d'état, plus compactes (contenu inchangé).
- Vulnérabilités, **configuration de la veille dans la page Plateforme** (lot VEILLE-PLATEFORME, décision du RSSI du
  23/11/2026, « comme pour les intégrations », [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : nouvelle carte
  **« Veille des vulnérabilités »** de la page Plateforme, visible seulement de qui administre le module Vulnérabilités
  (droit qui protégeait déjà ces réglages) ; elle reprend toute la configuration de l'écran « Veille » : activation de la
  veille et validation de son flux, sources et fréquences (avertissements de NVD et d'EPSS), « Collecter maintenant »,
  dictionnaire des produits (CPE : activation, chargement, copie complète et sa suppression), sources facultatives
  (Cloudflare Radar, tldrcve : activation, fréquence). L'écran « Veille » du module ne garde que le contenu (failles
  exploitées, alertes et avis, annonces des sources facultatives, recherche) et une ligne d'état par source, en lecture
  seule (état, dernière collecte réussie, retard, erreur abrégée), avec un lien « Configurer » vers la carte, visible
  seulement avec ce même droit ; moins de texte d'explication. Le registre des flux et l'aide renvoient vers la carte. Aucune
  route d'API, aucun droit ni aucun journal d'audit ne change ; la liste des produits surveillés reste dans le module
  (session « Module surveillance vulnérabilités SMSI »).

- Vulnérabilités, page **Veille** (maquette validée par le RSSI le 23/11/2026, « moins de texte ») : l'état des sources
  tient en une ligne, une pastille par source (pictogramme, nom, état, dernière collecte réussie, erreur abrégée), avec
  l'état de la veille et le lien « Configurer » pour qui administre le module, au lieu d'un tableau (session « Refonte
  Neon »).

### Corrigé

- Tests du module Vulnérabilités qui échouaient parfois sans défaut (lot ROBUSTESSE-TESTS, décision du RSSI du
  23/11/2026), sans effet sur l'application, sans contrôle retiré ni exigence relevée. Temps de réponse
  (`performance-vulnerabilites`) : chaque requête mesurée est précédée d'une passe d'étalonnage fixe (base et processus) ;
  le seuil devient seuil × facteur de la machine (médiane des passes rapportée à 100 ms), jamais moins que 800 ms et
  1 500 ms, au plus × 2,5 ; facteur et seuil effectif sont écrits dans la sortie et dans les mesures de la CI. Parcours
  « tendances » : le début de l'historique est comparé au jour de création de la pile et au jour lu dans la même réponse,
  et non plus au jour courant (échec quand le passage franchissait minuit, heure de Paris). Analyses d'accessibilité
  après l'ouverture d'une fenêtre : elles attendent la fin de son fondu (opacité à 1, aucune animation en cours) au lieu
  de mesurer un contraste mêlé au fond (session « Module surveillance vulnérabilités SMSI »).
- **Revue de direction** : la préparation n'affichait que 4 entrées sur 10. Elle rangeait les entrées par les
  identifiants de l'ISO 9001 alors que l'API rend ceux de l'ISO/IEC 27001:2022 (9.3.2 a à g, d1 à d4) ; les points c,
  d1 à d4 et g, dont tout le temps « Performance de sécurité », n'apparaissaient pas. Chaque entrée se range désormais
  par la lettre de son point, une entrée inconnue reste visible, et les trois temps sont présentés côte à côte (test
  `preparation-revue.test.ts`).

## [7.6.0] — 2026-11-22

### Notes de mise à jour

**En bref.** Trois migrations automatiques additives (`100`, `101`, `102`), sans reprise de données : aucune commande
sur le serveur, aucune action dans l'application ; sauvegarde habituelle avant la mise à jour. Aucun flux nouveau vers
l'extérieur n'est ouvert par la mise à jour : la recherche dans le dictionnaire CPE reste désactivée tant que vous ne
l'activez pas, et les correctifs regroupés de Tenable sont lus par le même appel que les failles. Ce que vous verrez :
des fenêtres à l'habillage sobre, plus larges sur un écran de bureau et sans défilement vertical ; l'aide d'un champ
derrière un bouton ; dans le module Vulnérabilités, la criticité et l'exposition des machines selon Tenable, la saisie
assistée d'un produit surveillé, les correctifs regroupés de Tenable et un nouvel aspect graphique ; un jeu de
démonstration qui remplit ce module ; des pages plus rapides pour qui n'est pas administrateur.

**Apparence.** Refonte « Neon compacte » et fiches sobres (validées par le RSSI le 22/11/2026) : aucune dépendance
nouvelle, aucun changement du contrat de l'API. À la mise à jour, l'interface est reconstruite avec l'image. À la mise à jour, l'interface est reconstruite avec l'image.
Les préférences explicites de taille et le mode mural sont conservés. L'essai « boîte d'outils claire ou bleu nuit » de
« Mon compte » disparaît : la boîte est bleu nuit dans les deux thèmes.
Dossiers : [fiches sobres et harmonisation du 22/11/2026](docs/refonte-neon/integration-fiches-sobres-2026-11-22/README.md),
[intégration et recette sur pile réelle du 22/11/2026](docs/refonte-neon/integration-2026-11-22/README.md),
[dossier préparé par la session « Codex »](docs/refonte-neon/implementation-interface-2026-11-21/README.md).

Autres changements de cette version :

- Aspect graphique du module Vulnérabilités et de la veille réglementaire (style de la page de maintenance) : sans
  migration.
- Correctif de l'interface du module Vulnérabilités (page « Machines ») : sans migration.
- Migration automatique additive `100` (colonne `aes` des machines du module Vulnérabilités, vide au départ), sans reprise
  de données : aucune commande sur le serveur, aucune action dans l'application. L'exposition des machines selon Tenable
  (AES) apparaît après la prochaine synchronisation de Tenable Security Center ; la criticité (ACR), déjà lue, s'affiche
  dès la mise à jour.
- Service de mise à jour préparé pour la recherche CPE du module Vulnérabilités : sans effet tant que cette recherche
  n'est pas livrée.
- Correctifs de performance du socle (liste des registres, synthèse du mur) : sans migration.
- Migration automatique additive `101` (cinq tables du dictionnaire CPE de la NVD, vides au départ, aucune extension de
  PostgreSQL), sans reprise de données ni commande sur le serveur. **Rien n'est chargé ni demandé à la NVD tant que la
  source « Dictionnaire des produits (CPE) » n'est pas activée** (écran « Veille », droit d'administrer le module), ni tant
  que la veille (flux « veille-vulnerabilites ») est fermée. Place une fois activée : liste des produits seule, environ 40 Mo
  dans la base et 3 Mo par sauvegarde compressée ; premier chargement : environ une heure (environ 190 pages de 10 000
  entrées, une par passage de l'exécutant, sans attente) ; copie complète facultative en plus : environ 270 Mo dans la
  base et 17 Mo de plus par sauvegarde, sur les mêmes pages (aucune page de plus si elle est demandée dès l'activation,
  environ une heure de plus si la liste est déjà chargée) (tailles mesurées par le RSSI sur le vrai dictionnaire,
  22/11/2026 ; durées calculées, non mesurées). La demande des versions s'appuie sur la
  veille active du service de mise à jour (passages courts toutes les 3 secondes pendant une saisie) ; délais réels à
  mesurer.
- Jeu de démonstration enrichi pour le module Vulnérabilités : sans migration ; sans effet sur une instance déjà en
  service (le jeu ne se charge que sur une instance vide).
- Migration automatique additive `102` (deux tables des correctifs regroupés de Tenable et une colonne de l'état de la
  synchronisation, vides au départ), sans reprise de données : aucune commande sur le serveur, aucune action dans
  l'application. Les correctifs regroupés sont lus à la prochaine synchronisation de Tenable Security Center (une ou
  quelques pages de plus de la même analyse, en lecture seule) ; rien ne change pour l'import d'un fichier `.nessus`.

### Ajouté

- **Démonstration du module Vulnérabilités** (demande du RSSI du 22/11/2026) : le jeu de démonstration, chargé à
  l'installation sur demande ou par `suivi jeu-de-test`, remplit désormais les écrans « Vue d'ensemble », « Failles »,
  « Machines » et « Périmètres » du module. Il ajoute une intégration « Tenable Security Center (démonstration) »,
  inactive et sans clé, et le résultat de deux synchronisations fictives : une quarantaine de machines de
  l'établissement fictif (serveurs du dossier patient, annuaire, messagerie, sauvegarde, postes d'accueil et de soins,
  équipements biomédicaux, pare-feu, imprimantes) avec leur criticité (ACR) et leur exposition (AES), une trentaine de
  failles de gravité critique à faible, environ cent cinquante détections étalées sur six mois, dont quelques-unes
  corrigées entre les deux synchronisations (« corrigé selon Tenable, à confirmer »). Les machines sont rattachées à
  l'organisation et à ses deux sites fictifs. Aucun appel ne part vers Tenable : l'intégration reste inactive, le flux
  reste fermé, rien n'est planifié. Si le module Vulnérabilités ou Intégrations est désactivé, cette partie est
  simplement sautée (session « Projet audit_suivi Coeur »).
- Vulnérabilités, **correctifs regroupés de Tenable dans « Quoi faire »** (lot QF-TEN, demande du RSSI du 22/11/2026,
  [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : la synchronisation de Tenable Security Center lit aussi la vue
  `sumremediation` de l'analyse (même appel `POST /rest/analysis`, mêmes filtres que les failles), en liste blanche stricte
  (identifiant `SC-…`, texte de la solution, contrôles corrigés, nombres de CVE, de machines et de détections, scores ; jamais
  `remediationList`), bornée (5 000 correctifs, 25 pages, 1 000 contrôles par correctif, 2 000 caractères de texte) et
  revalidée par l'API ; une lecture incomplète ou refusée ne rapporte rien et ne fait pas échouer la synchronisation des
  failles. La fiche d'une faille détectée ou d'une CVE a une rubrique « Correctif recommandé par Tenable » (texte, identifiant,
  machines que vous lisez, CVE et contrôles corrigés, source nommée), absente sans correctif ; l'outil `evaluer_cve` de
  l'assistant les reprend dans `quoiFaire.tenable` (identifiant, texte, contrôles lisibles, CVE corrigées, source), sans nom de
  machine, adresse, périmètre ni nombre de machines. Ni priorité ni alerte ne changent. La vue « Correctifs » garde son
  regroupement par texte : elle n'utilise pas encore ces correctifs (session « Module surveillance vulnérabilités SMSI »)

- Vulnérabilités, **criticité (ACR) et exposition (AES) des machines selon Tenable** (lot TEN-SCORES, décision du RSSI du
  22/11/2026, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : quand une intégration Tenable Security Center est
  configurée, la liste de l'écran « Machines » a deux colonnes, « Criticité (ACR, Tenable) » et « Exposition (AES,
  Tenable) », et la fiche d'une machine une rubrique « Selon Tenable », avec les catégories officielles de Tenable
  (« Tenable Exposure Management Metrics ») : ACR Critique 9–10, Élevée 7–8, Moyenne 4–6, Faible 1–3 ; AES Élevée
  650–1000, Moyenne 350–649, Faible 0–349 ; « — » quand Tenable ne fournit pas la valeur. Deux filtres, par catégorie
  minimale (ACR : Critique, Élevée ou plus, Moyenne ou plus ; AES : Élevée, Moyenne ou plus), s'appliquent à la liste et
  au parc ; une machine sans valeur n'y répond pas. L'AES est lu dans le champ `assetExposureScore` de l'analyse, seul
  champ de Tenable ajouté à la liste blanche du connecteur (migration `100`). Sans intégration Tenable, colonnes, rubrique
  et filtres n'apparaissent pas ; un import Nessus ne porte ni l'une ni l'autre valeur. Ces valeurs sont affichées
  seulement : ni la priorité, ni le rang, ni les alertes ne changent
  (session « Module surveillance vulnérabilités SMSI »).
- **Service de mise à jour : veille active pour la recherche CPE** (décision du RSSI du 22/11/2026,
  [ADR 0097, addendum](docs/adr/0097-flux-sortants-pilotes-par-les-modules.md)). Quand une saisie de produit est en cours
  dans le module Vulnérabilités, le service intercale entre ses passages habituels (toutes les 15 secondes) des passages
  courts toutes les 3 secondes, limités à la demande de versions CPE et bornés à 30 secondes. Aucun appel de plus hors de
  ces moments, rien pendant une maintenance, une intervention ou une mise à jour, rien si le flux « veille-vulnerabilites »
  est fermé. L'application ne lance toujours pas l'exécutant et n'écrit rien sur le serveur. Sans effet avant la livraison
  de la recherche CPE par le module Vulnérabilités.
- Vulnérabilités, **saisie assistée d'un produit surveillé par le dictionnaire CPE de la NVD** (lot CPE-1, décisions du
  RSSI du 22/11/2026, [ADR 0100](docs/adr/0100-module-vulnerabilites.md), migration `101`). Nouvelle source « Dictionnaire
  des produits (CPE) » dans l'écran « Veille », désactivée au départ, sous le flux de la veille (même hôte que NVD, aucune
  destination nouvelle) : la liste des produits distincts du dictionnaire (obsolètes exclus) est chargée par lots, à chaque
  passage de l'exécutant (une page de 10 000 entrées par passage, sans attente), puis tenue à jour par les nouveautés une fois par jour
  (ou par semaine) ; l'état affiche le chargement en cours (entrées lues sur le total), la dernière mise à jour et
  l'erreur éventuelle. Dans le formulaire d'un produit surveillé, la recherche propose les produits de la liste pendant la
  frappe (deux caractères au moins, sans casse ni accent, 20 propositions, le produit exact d'abord), sans aucun appel
  extérieur ; choisir un produit remplit l'éditeur, le nom et l'identifiant CPE 2.3, et ses versions connues sont
  demandées à la NVD par une file dédiée (une demande par produit, trente par heure et par personne, réponse gardée un
  jour) puis proposées dans le champ de la version, qui reste libre pendant l'attente ; les versions déjà vues dans les
  CVE de la veille sont proposées aussitôt, à part, et « * » vaut toutes versions. Un CPE 2.3 collé remplit l'éditeur, le
  produit et la version, sans appel. « Copier le dictionnaire complet » range aussi toutes les versions sur le serveur
  (plus aucune demande à la NVD) ; « Supprimer la copie complète » libère la place. Réglages, copie demandée et supprimée
  sont journalisés. La demande des versions d'un produit choisi fait connaître ce produit à la NVD (texte du flux mis à
  jour) ; la copie complète l'évite (session « Module surveillance vulnérabilités SMSI »).

### Changé

- Vulnérabilités, **aspect graphique** (demande du RSSI du 22/11/2026 : un module « moins fin, moins lien hypertexte »,
  dans le style de la page de maintenance).
  - Le poste de commandement et les tableaux prennent la grande dalle de la page de maintenance (biseau, bord teinté de
    violet, traits lumineux), les en-têtes de tableau passent en capitales espacées, et le bleu nuit du menu remplace le
    cyan, plus foncé en mode sombre.
  - Plus aucun lien souligné : les noms de failles et de machines deviennent des titres en gras avec une flèche, les liens
    d'action (« Configurer l'intégration », « Voir les alertes », « Tendances »…) deviennent des boutons, et les
    pastilles sont pleines.
  - Vue d'ensemble : le **niveau d'alerte** s'affiche dans un réacteur animé (anneaux, graduations, orbites, crans du
    niveau allumés) et la règle des niveaux se replie sous « Règle des niveaux ». Les **chiffres clés** deviennent six
    cases sur deux colonnes, avec une icône, un numéro, et un trait lumineux quand une action est attendue.
  - **Failles détectées** : chaque ligne tient en trois lignes (nom ; numéro, famille et source ; faits sans doublon :
    exploitation avérée, rançongiciels, exploitable, fin de support, non maintenu). La priorité donne sa raison courte et
    le délai tient sur une ligne. Le détail des sources et la règle du délai restent dans la fiche de la faille.
  - Animations décoratives coupées par la préférence « réduire les animations » et à l'impression. Libellés, liens et
    noms accessibles inchangés (session « Ergonomie et refonte Neon »).
- Veille réglementaire, **aspect plus sobre et plus juridique** (même demande, style de la page de maintenance) : le
  sommaire passe en quatre cases (à qualifier, à suivre, impactant, sans objet), et chaque publication devient une
  carte d'acte. La carte donne la source et son autorité, le statut marqué d'un point de couleur, le titre, le résumé en
  citation, la date de publication, le domaine, la qualification, puis les boutons de qualification et le lien vers la
  source. Libellés et noms accessibles inchangés.

- **Fiches sobres** (direction validée par le RSSI le 22/11/2026, habillage de la session « Codex », intégration et
  recette sur pile réelle par la session Coeur — [détails](docs/refonte-neon/integration-fiches-sobres-2026-11-22/README.md)) :
  fenêtres à fond blanc opaque, champs rectangulaires compacts, séparateurs discrets, validation en contour bleu pétrole,
  « Annuler » et « Fermer » neutres dans toutes les fenêtres, suppressions en rouge ; même composition en sombre.
  L'explication d'un champ se replie derrière un bouton « Aide sur ce champ » (Échap la referme, le lecteur d'écran la
  lit toujours) ; un avertissement, un effet irréversible ou un format de saisie restent affichés, comme les erreurs.
- **Fiches longues sur écran de bureau** : une fenêtre de formulaire trop haute s'élargit d'abord et range ses champs
  sur plusieurs colonnes (un code, une date ou un état n'occupent que leur place) ; elle n'est découpée en parties que
  si cela ne suffit pas. En 1920 × 1080, la création d'un risque tient en une seule vue (quatre parties en 1280 × 720
  avant, deux maintenant). Une partie sans titre porte le libellé de son premier champ (« Échéance… ») au lieu de
  « Informations (suite 2) ». La fenêtre « Sécurité » se découpe au lieu de défiler. Un journal ou un long tableau garde
  son défilement dans sa fenêtre, pour conserver ses en-têtes de colonnes.
- **Fiches longues en parties** : une fiche trop haute pour l'écran se lit en parties nommées, sans défilement
  vertical de la fenêtre, avec ses boutons toujours visibles en bas ; les champs restent montés dans leur formulaire
  (valeurs, contraintes et enregistrement inchangés). La fenêtre prend la hauteur de son contenu et les parties sont
  équilibrées ; les intitulés viennent des sections de la fiche (« Informations », « Analyse », « Liens et preuves »
  pour un risque), jamais « Suite 2 ». Un champ d'une autre partie atteint au clavier ou par son libellé affiche sa
  partie. Une fenêtre dont le contenu ne peut pas être découpé sans risque (document intégré, bloc plus haut qu'une
  partie) garde son défilement habituel. Prototype de la session « Codex », moteur repris et recetté sur pile réelle
  par la session Coeur ([détails](docs/refonte-neon/integration-2026-11-22/README.md)).
- **Commandes en contour** : boutons transparents à contour bleu/cyan, « Annuler » discret, couleurs métier (rouge de
  suppression, états) conservées. _(session « Codex » (`01a193c1-316c-7677-831f-2f31592aa052`))_
- **Proportions des formulaires** : codes, dates, états et responsables reçoivent des largeurs adaptées. Les aides passent
  sous les saisies pour aligner les champs voisins ; les listes longues se replient dans un menu borné. Les fiches lg/xl
  deviennent moins larges, avec des colonnes adaptées à leur espace réel. Les grands graphiques et tableaux gardent leur
  place utile. [Détails et recette](docs/refonte-neon/proportions-fenetres-2026-11-21/README.md) ; aucune migration,
  dépendance ou modification du contrat API.
  _(session « Codex » (`01a193c1-316c-7677-831f-2f31592aa052`))_
- **Harmonisation des outils et fenêtres** : vues en icônes, recherche et filtres réunis dans la même boîte de verre
  bleu nuit sur les deux thèmes. Les écrans existants conservent leurs champs, callbacks et soumissions ; les filtres
  fermés restent dans leur formulaire. Fenêtres centrées et moins volumineuses, champs courts en colonnes, aides et
  historique repliés, actions maintenues en bas et pictogrammes centrés. Détails, captures fictives et contrôles dans le
  [dossier de reprise](docs/refonte-neon/harmonisation-plateforme-2026-11-21/README.md). Aucune migration ou dépendance ;
  recette Docker/API réelle et validation des images à effectuer.
  _(session « Codex » (`01a193c1-316c-7677-831f-2f31592aa052`))_
- **Densité de travail** : le normal devient plus resserré que l’ancien compact, et le compact resserre encore le cadre,
  les commandes et les listes. Les profils partagent une source de jetons et du CSS statique compatible avec la CSP.
  L’agrandissement automatique des grands écrans est réservé au mode mural ; les tailles choisies manuellement restent
  disponibles. Le planning adapte sa largeur sans étirer textes et lignes, les explications des pages Vulnérabilités se
  replient dans une aide contextuelle, et les raccourcis en pictogrammes gardent leurs noms accessibles et leurs droits.
  Lot fondé sur la version 7.5.0 après analyse d’une vidéo privée, absente du dépôt et des preuves publiques.
  _(session « Codex » (`01a193c1-316c-7677-831f-2f31592aa052`))_
- **En-tête et apparence** : signature d’organisation et pastille « En direct » retirées, bascule de thème en icônes
  dans l’en-tête et le pied de menu, onglets et actions principales d’ajout en verre transparent. Les couleurs métier
  restent conservées. Le flux temps réel continue de fonctionner ; s'il est coupé plus de huit secondes, l'en-tête
  affiche « Hors ligne » (ajout de la session Coeur : la coupure n'était plus visible).
  _(session « Codex » (`01a193c1-316c-7677-831f-2f31592aa052`))_

### Corrigé

- **Barres d'outils** : une barre qui ne contient qu'une recherche ne porte plus le même nom accessible que son champ
  (dix écrans : guide, fournisseurs, registres, cartographie…). Les lecteurs d'écran n'annoncent plus deux éléments
  du même nom.
- **Pages plus rapides pour une personne qui n'est pas administrateur** (défauts PERF-06, PERF-11 et PERF-15 du banc de
  performance du 21/11/2026). La liste des registres, appelée par toutes les pages, vérifiait les droits et décrivait
  chaque registre l'un après l'autre : environ 2 000 lectures de la base et 2 secondes d'attente par page pour un RSSI ou
  un pilote. Les droits de toute la liste sont désormais lus ensemble, en une dizaine de lectures quel que soit le nombre
  de registres ; « Ce que je dois alimenter » fait de même pour ses éléments. Sur le jeu d'essai (50 registres), la liste
  passe de 1 463 lectures et près d'une seconde à 9 lectures et moins de 10 ms. Les droits ne changent pas : un test
  compare, pour des comptes de profils différents, la nouvelle liste à l'ancienne. Pour ses prochaines échéances, la synthèse du mur
  ne relit plus que deux fois les données de chaque action, au lieu de six, ce qui comptait depuis que les actions portent
  leurs tâches ; les échéances affichées sont les mêmes (session « Projet audit_suivi Coeur »).
- Vulnérabilités et Veille réglementaire, **accessibilité** : les boutons de pagination (flèches, page active) des écrans
  Machines, Alertes, Surface externe, Silène, Veille et Veille réglementaire n'avaient pas de nom pour les lecteurs d'écran
  (règle « button-name », niveau A) ; ils sont nommés comme ceux de « Failles détectées ». Un test vérifie chaque
  pagination de ces deux modules (session « Module surveillance vulnérabilités SMSI »).
- Vulnérabilités, **page « Machines » en erreur** en venant de l'onglet « Périmètres » (par exemple depuis la carte
  « Sans périmètre ») : « Une erreur est survenue » avec le message technique « (perimetres.data ?? []).map is not a
  function ». Les deux écrans rangeaient deux réponses différentes sous la même clé du cache de l'interface ; la liste des
  périmètres a désormais sa propre clé. Un test vérifie qu'aucune clé du cache ne sert à deux adresses d'API différentes
  (session « Module surveillance vulnérabilités SMSI »).

## [7.5.1] — 2026-11-21

### Notes de mise à jour

**En bref.** Correctif de performance du module Vulnérabilités (défaut PERF-13 du banc du 21/11/2026) : aucune migration,
aucune commande sur le serveur, aucune action dans l'application. Les écrans des failles, des machines, du parc, la vue
d'ensemble, les correctifs et le rapport mensuel redeviennent rapides une fois la veille remplie.

### Corrigé

- Vulnérabilités, **lenteur avec la veille chargée** (défaut PERF-13 du banc du 21/11/2026 sur la version 7.5.0,
  [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : la lecture des avis du CERT-FR et du CERT Santé qui citent les CVE
  du parc comparait chaque CVE de chaque avis à toute la liste demandée, soit 3 à 4 secondes à chaque calcul de priorité
  (listes des failles et des machines, parc, vue d'ensemble, correctifs, rapport mensuel, et le passage périodique de
  l'application). Elle joint désormais les avis à la liste, lue une fois ; le résultat est le même. Le test de performance
  du module porte maintenant une veille chargée (10 000 avis) : sur ce jeu, la lecture passe de 2,7 s à 0,13 s, la liste
  des failles de 3,0 s à 0,4 s et la vue d'ensemble de 3,2 s à 0,4 s (poste de développement)
  (session « Module surveillance vulnérabilités SMSI »).

## [7.5.0] — 2026-11-21

### Notes de mise à jour

**En bref.** Migrations automatiques additives `090` et `092` à `099` (fréquences de synchronisation, contacts de crise issus
des comptes, imports Nessus, Silène et Active Directory, tableaux de bord multiples, règles de priorité des vulnérabilités,
veille réglementaire), sans reprise de données ; aucune commande sur le serveur pour mettre à jour. Pendant la mise à jour,
la base redémarre une fois (cache de 256 Mo, JIT coupé) et le frontal du site une fois (fichiers de la page de maintenance) :
la page de suivi annonce ces coupures de quelques secondes et reprend seule. **Changements visibles dès la mise à jour** :

- **nouvelles alertes critiques possibles** : des failles de machines en fin de support passent de P2 à P1, et une alerte
  P1 close parce que la faille était sous exception se rouvre, marquée « Risque accepté » (détail sous la migration `097`) ;
- **veille plus fréquente** : CERT-FR, CERT Santé, catalogue KEV et NVD sont collectés toutes les deux heures au lieu d'une
  fois par jour, et chaque connecteur prêt demande sa première synchronisation dans la minute (détail sous la migration
  `090`) ;
- **accueil** : chacun démarre sur le tableau de bord « Global » ; l'ancien tableau affiché et la bascule « Vue analytique
  Neon / Tableau personnalisable » ne sont plus lus (détail sous la migration `096`) ;
- **police Lexend**, fenêtres à coins arrondis, boîte d'outils en clair et frises refaites : interface seulement.

**Après la mise à jour, à faire dans l'application** :

1. Relire qui détient le droit de lecture du module Vulnérabilités : il ouvre aussi les noms des objets de l'annuaire
   importé (migration `099`).
2. Désigner les contacts de crise parmi les comptes : aucun ne l'est après la mise à jour (migration `092`).
3. Pour la veille réglementaire : faire autoriser les quatre nouveaux sites en sortie, ouvrir le flux, activer les sources
   une à une, et cocher le droit DPO dans un rôle personnalisé pour qui qualifie les données personnelles (migration `098`).
4. Si la nouvelle cadence de la veille ne convient pas, régler les fréquences (écran « Veille » et carte « Intégrations »).

Le détail de chaque migration suit.

**Migration automatique `098`** (lot VR-1 : veille réglementaire, [ADR 0110](docs/adr/0110-veille-reglementaire.md)) :
**additive** (trois tables `veille_reglementaire_*`, dont la liste des mots-clés d'EUR-Lex ; contrainte des modules recréée
pour admettre `veille_reglementaire`), durée négligeable, sans reprise de données ; **aucun compte ni aucun rôle existant
n'est touché**. Aucune action sur le serveur à la mise à jour.
- **Rien n'est collecté** tant que le flux « Veille réglementaire » n'est pas ouvert (un administrateur, Conformité et audits,
  Veille réglementaire, « Activer la veille réglementaire ») **et** que les sources ne sont pas activées une à une dans le
  tableau des sources (toutes désactivées au départ). Relire la liste de mots-clés du filtre d'EUR-Lex (liste par défaut
  fournie) avant d'activer cette source.
- **Nouveaux sites en sortie**, une fois le flux ouvert : `www.cnil.fr`, `www.edpb.europa.eu`, `eur-lex.europa.eu` et
  `cyber.gouv.fr`, en TCP 443, par l'exécutant d'exploitation (`updater`) ; à faire autoriser par l'équipe infrastructure, ou
  par le mandataire de l'établissement s'il est réglé (la sortie va alors au mandataire, sur son port).
- **Droit DPO** (`veille_reglementaire:dpo`) : il se coche dans un rôle personnalisé (Administration, Rôles, table « Droits
  réservés ») et n'est donné d'office à personne, ni à l'administrateur ni au RSSI ; **avant le lot 3, un RSSI qui doit
  qualifier les données personnelles le reçoit par un rôle personnalisé** (addendum du 20/11/2026 de
  l'[ADR 0092](docs/adr/0092-refonte-des-droits-pyramide-des-perimetres.md), point 5). Il ouvre à lui seul la lecture de la
  veille réglementaire.
(session « Module surveillance vulnérabilités SMSI »)


**Migration automatique `097`** (lot PRIO-1 du module Vulnérabilités : règles de priorité, libellés, fréquences, cartes
d'avis, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (colonne `kits_exploitation` des constats, liste vide
par défaut, et sa contrainte), durée négligeable, sans reprise de données. Aucune action sur le serveur, aucun flux nouveau.
**Des priorités et des alertes changent dès la mise à jour**, sans action de votre part, à la première évaluation (fin de la
prochaine synchronisation de Tenable, collecte de la veille ou décision) :
- **les autres failles présentes sur une machine en fin de support montent d'un cran** (P4 → P3, P3 → P2, P2 → P1 ;
  P1 reste P1) : seules celles qui étaient en P2 (critiques, ou à fort score EPSS, ou élevées et exploitables) passent en
  **P1** et **ouvrent une alerte critique** (notification et fenêtre rouge), avec le délai de correction de P1 (48 heures
  par défaut). Le contrôle de Tenable qui signale lui-même le système ou le produit non maintenu **ne monte pas** : pas
  d'alerte critique du seul fait de la fin de support ; il reste listé dans la section « fin de support » du rapport. Ce
  cran ne se cumule pas avec celui d'un actif exposé relié à une machine interne vulnérable. Les compteurs « à traiter », le
  niveau d'alerte de la vue d'ensemble, les tendances et le rapport suivent ;
- **une faille P1 sous exception** (risque accepté en vigueur) **garde son alerte critique**, marquée « Risque accepté » ;
  une alerte close pour ce motif avant la mise à jour se rouvre (nouvelle alerte critique, notifiée une fois) ; une alerte
  encore ouverte reçoit seulement la marque, sans notification ;
- le fait « Utilisée par des rançongiciels (catalogue KEV) » s'ajoute à l'explication de la priorité, sans changer le
  niveau ; à priorité égale, ces failles passent devant dans les listes et dans « Cibles par priorité » : l'ordre des listes
  change. Les alertes concernées sont mises à jour (faits et version) sans notification ; une prise en compte préparée juste
  avant est à refaire.
Les kits d'exploitation de Tenable ne sont lus qu'à la prochaine synchronisation de Security Center ou au prochain import
d'un fichier `.nessus`. Une source de la veille passe « En retard » après trois périodes de sa fréquence sans collecte réussie
(six heures pour une source lue toutes les deux heures, trois jours pour EPSS) au lieu de 36 heures. « Collecter maintenant »
refuse NVD moins de deux heures après la précédente collecte NVD demandée. Au premier passage du planificateur, les lignes
du journal des collectes de la veille et des exécutions des connecteurs de plus de 90 jours sont effacées (la dernière de
chaque source, de chaque instance et de chaque opération, les files en cours et les imports de fichiers sont gardés) ; le
journal d'audit n'est pas touché. Une remise à vide du travail garde désormais les fréquences choisies pour la veille.
(session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `099`** (lot AD-1 : rapport de l'Active Directory, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) :
additive (trois tables `vulnerabilites_ad_*`), durée négligeable, sans reprise de données. Aucune action sur le serveur, aucune
règle de pare-feu : l'import ne fait aucun appel réseau. Aucun droit nouveau : toute personne qui lit le module
Vulnérabilités (`vulnerabilites:lire`) peut afficher, point par point, les noms des objets de l'annuaire, et chaque
consultation est inscrite au journal d'audit ; relire avant la mise à jour qui détient ce droit. Les noms des objets de
l'annuaire (deux derniers imports) sont en clair dans la base et donc dans ses sauvegardes. (session « Module surveillance vulnérabilités
SMSI »)

**Lot PERF-04 du module Vulnérabilités** (ordre du calcul global, décision du RSSI du 20/11/2026,
[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : sans migration, aucune action sur le serveur. À la mise à jour, le
détail affiché de quelques failles peut changer à priorité égale ; aucune priorité, aucune alerte, aucun compteur ne change.
Quand plusieurs contrôles de Tenable de même priorité portent une même faille, ses faits (vue d'ensemble, alertes) sont ceux
du contrôle détecté le plus récemment. À la première évaluation des alertes qui suit, une alerte concernée est seulement mise
à jour (faits et version) : aucune notification, ni réouverte ni close, prise en compte conservée ; une prise en compte
préparée juste avant est à refaire après rechargement. Dans le rapport de pilotage, les failles critiques sont listées dans
l'ordre des CVE et les dépassements de même échéance dans l'ordre de leur identifiant : au-delà de 200 lignes, les lignes
listées peuvent changer, pas les totaux. (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `095`** (lot SI1 : import du rapport Silène, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) :
additive (dix tables `vulnerabilites_silene_*`, index), durée négligeable, sans reprise de données. Aucune action sur le
serveur, aucune règle de pare-feu : l'import ne fait aucun appel réseau. Le rapport JSON se dépose dans Plateforme, carte
« Intégrations », instance « Silène, import de fichier » ; relier ensuite l'instance à un périmètre (Surface externe,
onglet « Périmètres ») pour que ses lecteurs la voient. (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `094`** (lot N2 : contrôle exploité par un logiciel malveillant, suppression d'un connecteur d'import,
[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (colonne `exploite_malware` des constats, fausse par défaut),
durée négligeable, sans reprise de données. Aucune action sur le serveur. Les failles déjà importées ne sont pas relues :
réimporter un scan pour que le marquage « exploitée par un logiciel malveillant » soit pris en compte ; une faille qui le
porte passe en P1 et peut ouvrir une alerte critique. La limite des imports passe à trente fichiers commencés par heure et
par personne. (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `093`** (lot N1 : import de scans Nessus, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) :
additive (contrainte de la source des machines recréée pour admettre `nessus-fichier`, table `vulnerabilites_imports`, un
index), durée négligeable, sans reprise de données. Aucune action sur le serveur, aucune règle de pare-feu : l'import ne fait
aucun appel réseau. Le fichier `.nessus` se dépose dans Plateforme, carte « Intégrations », instance « Nessus, import de
fichier » ; prévoir environ 500 Mo de mémoire libre dans le navigateur pour un fichier de 100 Mo. Les machines importées sont
sans périmètre (aucun dépôt) : elles ne sont visibles qu'avec le droit d'administrer le module tant qu'un périmètre ne leur
est pas indiqué. (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `090`** (lot F1 : fréquence de synchronisation réglable,
[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (colonnes `frequence_heures`, `planifiee_le` et `version` de
`vulnerabilites_veille_sources`, `frequence_heures` de `integrations`, `planifiee_le` des états de Tenable et
d'AlgoLightHouse, contraintes des listes de fréquences), durée négligeable, sans reprise de données. Aucune action sur le
serveur. **Changement de cadence voulu dès la mise à jour** : une installation existante passe d'une collecte de veille par
jour à **une toutes les deux heures** pour le CERT-FR, le CERT Santé, le catalogue KEV et NVD (EPSS reste une fois par jour ;
Tenable et AlgoLightHouse restent une fois par jour). La première collecte de chaque source part dans la minute qui suit le
démarrage (l'ancien créneau quotidien n'est plus lu), puis une par période ; de même, chaque connecteur actif et prêt
(Tenable, AlgoLightHouse : clé saisie, flux ouvert) demande sa première synchronisation automatique dans la minute, puis une
par période. La fréquence se règle par source dans l'écran « Veille » (droit d'administrer le module) et par connecteur dans
la fenêtre « Configurer » de la carte « Intégrations ».
Le journal des collectes et le journal d'audit grossissent d'autant (environ cinquante collectes et cent cinquante entrées
par jour avec les valeurs par défaut). (session « Module surveillance vulnérabilités SMSI »)

**Lot R1 du module Vulnérabilités** (barre de recherche globale) : sans migration, aucune action. La recherche ne fait aucun
appel sortant et n'écrit rien au journal. (session « Module surveillance vulnérabilités SMSI »)

**Lot I1 (intégrations dans la page Plateforme)** : sans migration, aucune action sur le serveur. L'adresse de l'écran des
intégrations change : il devient la carte « Intégrations » de la page Plateforme (`/plateforme/integrations`) ; l'ancienne
adresse `/integrations` et les signets y redirigent. La rubrique « Intégrations » du menu Pilotage disparaît : une
personne qui l'avait déplacée dans son ordre de menu ne la retrouve plus là. (session « Module surveillance vulnérabilités
SMSI »)

**Lot SI2 du module Vulnérabilités et imports de fichiers** : sans migration, aucune action sur le serveur. La carte de la
surface externe devient la page elle-même : plus de cadre, de zoom ni de déplacement à la souris, la page défile et la barre
de regroupement reste visible. Ce qu'importe une instance d'import (Nessus, Silène) n'est visible que des personnes qui
administrent le module Vulnérabilités tant que ce n'est pas rattaché à un périmètre : pour Nessus, chaque machine (écran
« Machines ») ; pour Silène, l'instance (Surface externe, onglet « Périmètres »). (session « Module surveillance
vulnérabilités SMSI »)

**Barre de téléchargement de la page de maintenance** ([ADR 0104](docs/adr/0104-progression-reelle-du-telechargement.md),
addendum du 19/11/2026) : sans migration, aucune action. La barre pleine pendant la vérification des signatures n'apparaît
qu'aux mises à jour lancées depuis une version qui contient ce correctif (exécutant de la version installée, page du frontal
en service). Les fichiers de la page changent : à la fin de la mise à jour vers cette version depuis l'interface, le frontal
du site est redémarré une fois ([ADR 0103](docs/adr/0103-frontal-mis-a-jour-a-la-demande.md)), coupure de quelques secondes
annoncée par la page de suivi, qui reprend seule. (session « Projet audit_suivi Coeur »)

**Aucune action sur le serveur.** **Migration automatique `092`** (contacts de crise issus des comptes,
[ADR 0107](docs/adr/0107-contacts-de-crise-issus-des-comptes.md)) : additive (une table `contacts_crise_comptes` et son
déclencheur temps réel ; aucune table existante modifiée), durée négligeable, sans reprise de données : aucun compte n'est
contact de crise après la mise à jour. Les contacts de crise saisis à la main sont inchangés. (session « Refonte Neon
suivi-audits »)

**Onglets aux couleurs du menu, à l'essai** : changement d'interface seulement, sans migration, aucune action sur le serveur.
Chaque personne choisit la forme dans Mon compte > Affichage, « Onglets de page (essai) » (barre bleu nuit par défaut).

**Base de données, réglages de mémoire et JIT** (décision du RSSI du 20/11/2026, banc de performance du 19/11/2026) :
aucune action sur le serveur. La configuration du service `db` change : la base redémarre une fois pendant la mise à jour
(dans la fenêtre de maintenance déjà annoncée), avec un cache partagé de 256 Mo, 16 Mo par tri et la compilation à la volée
(JIT) coupée, dans la même limite mémoire de 1 Gio. (session « Projet audit_suivi Coeur »)

**Police Lexend, liens et sélecteurs redessinés** : changement d'interface seulement, sans migration, aucune action sur le serveur. La
page de maintenance des mises à jour prend aussi Lexend.

**Tableau de bord unique, puis tableaux multiples de l'accueil** ([ADR 0108](docs/adr/0108-tableau-de-bord-unique.md),
[ADR 0109](docs/adr/0109-tableaux-de-bord-multiples-et-mode-public.md)) : **migration automatique `096`**, de schéma
seulement (plusieurs tableaux par compte, favoris ordonnés, destinataires par rôle, publication), durée négligeable,
aucune action sur le serveur. **Sans reprise de données** (règle du 14/11/2026) : les tableaux personnels déjà
enregistrés restent ceux de leur auteur, mais le « tableau affiché », la disposition par défaut de l'organisation et la
bascule « Vue analytique Neon / Tableau personnalisable » ne sont plus lus ; chacun démarre avec le favori « Global ». Un
rôle personnalisé qui portait déjà l'action « Administrer » du module « Tableau de bord » gagne la publication pour tous
(« Publier pour tous »).

### Ajouté

- **Tâches d'une action et avancement** (décisions du RSSI du 20/11/2026,
  [ADR 0111](docs/adr/0111-taches-d-une-action-et-avancement.md)). Une action du plan d'actions peut contenir jusqu'à 50
  tâches : intitulé, case « faite », responsable et échéance. La fiche de l'action les liste avec « n faites sur N » et
  une jauge d'avancement. Dans la frise, la part faite du tube est plus foncée, avec « n/N · p % » au bout, et un petit
  losange marque sous le tube l'échéance de chaque tâche (à faire, faite, en retard). Le responsable d'une tâche est un
  simple affichage : il n'ouvre l'action à personne, et seul qui peut modifier l'action gère ses tâches. Cocher toutes les
  tâches ne termine pas l'action. Champ facultatif des données d'une action, sans migration.
  _(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_
- **Veille réglementaire** (lot VR-1, [ADR 0110](docs/adr/0110-veille-reglementaire.md)) : nouveau module
  `veille_reglementaire` et page Conformité et audits > Veille réglementaire. Publications de la CNIL, du CEPD, d'EUR-Lex et
  de l'ANSSI lues par l'exécutant d'exploitation avec le script isolé de la veille des vulnérabilités (liste fermée, HTTPS
  vérifié, aucune redirection, RSS sans déclaration de type ni entité, 200 éléments et 2 Mio au plus) ; titre, date, lien et
  résumé du flux tels quels, jamais de résumé pour l'ANSSI, lien gardé seulement en https sur l'hôte de la source. EUR-Lex
  (tous les actes du Journal officiel de l'Union) : seuls les actes dont le titre contient un mot-clé d'une liste réglable
  (français et anglais, casse et accents ignorés, 60 mots au plus) sont gardés, leur domaine est celui du mot trouvé
  (données personnelles si les deux domaines le sont) ; réglage avec `If-Match` et journal. ANS (aucun flux public connu) et
  Légifrance prévues, sans collecteur. Flux « Veille réglementaire » au registre des flux, sources activables une à une, fréquence réglable (4, 12, 24 ou
  168 heures). Qualification en un clic (« sans objet », « à suivre », « impactant ») par le rôle RSSI pour la sécurité et
  par le nouveau droit spécial cumulable « DPO » (`veille_reglementaire:dpo`, droit réservé coché dans un rôle
  personnalisé, qui ouvre aussi la lecture du module ; aucun rôle ne l'a d'office, administrateur et RSSI compris) pour les
  données personnelles ; `route()` admet une liste de permissions d'un même module dont l'une suffit, `If-Match`, journal d'audit. API de lecture pour le
  tableau de bord : synthèse, publications filtrées, état des sources. Suites données à une publication « impactant » hors
  de ce lot. (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, **kit d'exploitation disponible selon Tenable** (lot PRIO-1, [ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  migration `097`) : Metasploit, Core Impact et CANVAS (« Exploitable with »), lus dans la chaîne `exploitFrameworks` de
  Security Center et dans `exploit_framework_metasploit`, `exploit_framework_core` et `exploit_framework_canvas` d'un fichier
  `.nessus` ; rangés avec « exploitable » (règle des alertes P2 exposées sur Internet), jamais comme exploitation avérée ;
  marque « Kit d'exploitation : … (Tenable) » dans les listes, libellé complet dans la fiche (session « Module surveillance
  vulnérabilités SMSI »).
- Vulnérabilités, **rançongiciels** (lot PRIO-1) : la mention du catalogue KEV « utilisée par des rançongiciels »
  (`knownRansomwareCampaignUse`) devient un fait visible dans la liste, la fiche et l'explication de la priorité, sans changer
  le niveau (session « Module surveillance vulnérabilités SMSI »).
- Vulnérabilités, **cartes d'avis de la veille** (lot PRIO-1) : marques « Présente sur le parc » et « Exposée sur Internet »
  quand une CVE citée concerne la plateforme, et liste des CVE concernées dans la fiche de l'avis ; la réponse de la liste des
  avis porte ces faits, lus en une fois pour la page, les mêmes pour tous, sans nom ni nombre (session « Module surveillance
  vulnérabilités SMSI »).
- Vulnérabilités, **purge des journaux** (lot PRIO-1) : journal des collectes de la veille et des exécutions des connecteurs
  purgé au-delà de 90 jours, au tic de l'API, au plus une fois par heure ; journal d'audit `vulnerabilites.journaux.purges`
  (nombres seulement) (session « Module surveillance vulnérabilités SMSI »).
- Vulnérabilités, **rapport de l'Active Directory (service ADS de l'ANSSI, à partir d'une collecte ORADAD)** (lot AD-1,
  [ADR 0100](docs/adr/0100-module-vulnerabilites.md), migration `099`) : nouvelle page « Active Directory » du module. Le
  rapport JSON est lu dans le navigateur ; seuls partent la note globale (1 à 5), la progression par niveau, les points de
  contrôle non conformes (type gardé en numéro avec son libellé : 1 information, 2 avertissement, 3 vulnérabilité ; niveau ;
  référence ; titre) et, par point, le nombre d'objets concernés et au plus 200 noms courts (64 caractères) avec leur nature,
  le surplus compté ; jamais un mot de passe, une empreinte, un attribut de compte, un SID, un chemin LDAP complet, le nom de
  domaine ni le nom du fichier. L'API revalide la liste blanche (champ en trop : tout est refusé) ; un rapport de forme non
  reconnue est refusé en entier, sans import partiel. La page montre à tout lecteur du module la note et son évolution, la
  progression, les points ouverts par niveau et par type, le nombre d'objets et sa variation par point, les points corrigés ;
  les noms, avec « apparus depuis » et « corrigés depuis », se demandent point par point par une route à part (décision du
  RSSI : ils font partie du droit « Analyste », branché sur `vulnerabilites:lire` en attendant le lot 3 de l'ADR 0092 ; pas
  de droit à part), et chaque consultation est tracée au journal d'audit sans les noms. Seuls les deux derniers imports gardent leurs noms (purge à chaque import) ; un import se supprime (If-Match).
  Les noms ne vont ni à l'assistant, ni aux courriels, notifications, rapports, journaux ou à la recherche du module. Import
  et suppression avec le droit d'administrer le module, limite horaire commune aux imports de fichiers. Forme du rapport
  supposée, jamais vérifiée sur un rapport réel. (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, **carte « Lignes d'approche » à deux sources, regroupement par adresse IP, filtre par nom de domaine, carte
  en page entière** (lot SI2, [ADR 0100](docs/adr/0100-module-vulnerabilites.md), sans migration) : la route de la carte
  réunit AlgoLightHouse et Silène (un actif vu par les deux est un seul nœud, pastilles ALH et SIL ; un actif vu par Silène
  seul est rendu ; ports ouverts de Silène et services d'AlgoLightHouse réunis sans doublon, source de chacun ; constats
  Silène marqués « n SIL » sur l'adresse et sur le port, liste et fiche du constat, sans priorité), mêmes droits que la liste
  des actifs, bornes communes. Les noms d'une branche qui résolvent vers une même adresse rejoignent un seul nœud ; une
  adresse déjà tracée ailleurs devient un renvoi qui y mène. « Regrouper par » : nom de domaine, adresse IP publique (la
  branche est l'adresse, dépliée sur ses noms, ses services, la limite du SI et les machines) ou périmètre. Filtre « Nom de
  domaine ou adresse IP » (partie du nom, casse ignorée, ou début d'adresse ; nombre annoncé ; effacement). Décision du
  RSSI : la carte est la page elle-même (plus de cadre, de zoom, de déplacement à la souris ni de vue d'ensemble ; défilement
  de la page, barre de regroupement et titres des colonnes collants ; présentation empilée sur écran étroit) ; tout déplié
  jusqu'à 30 lignes, au-delà branches en alerte seules dépliées (douze au plus) ; vue gardée en changeant d'onglet.
  (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, **import du rapport Silène de l'ANSSI** (lot SI1, [ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  migration `095`) : connecteur « Silène, import de fichier » de la carte « Intégrations » (ni adresse, ni clé, ni flux),
  « Importer un rapport » : export JSON lu dans le navigateur (50 Mo au plus), extrait en liste blanche (jamais de
  certificat, d'en-tête HTTP, de sortie de sonde, de géolocalisation ni de passage précédent), revalidé par l'API, envoyé
  par lots ; chaque import complet fait foi, la note est gardée d'un import à l'autre. Écran « Surface externe » : note Silène
  à côté de l'état d'AlgoLightHouse (pastille SIL), liste des actifs commune aux deux sources (un actif par adresse IP ou nom
  de domaine, ports ouverts de Silène et services d'AlgoLightHouse réunis, source de chaque information visible), onglet
  « Constats Silène », liaison de chaque instance à un périmètre ; recherche du module étendue sans changer son contrat ;
  suppression du connecteur et de ce qu'il a importé. Aucune priorité ni alerte tirée de Silène. (session « Module
  surveillance vulnérabilités SMSI »)
- Vulnérabilités, **contrôle exploité par un logiciel malveillant** (lot N2, [ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  décision du RSSI du 19/11/2026) : le champ `exploited_by_malware` d'un scan Nessus est lu (liste blanche, revalidé par
  l'API) et compte comme une **exploitation avérée**, au même titre que le catalogue KEV, une alerte du CERT-FR ou la fiche
  du CERT Santé : priorité (P1 si la faille est présente), alertes, filtre « Exploitation avérée », compteurs et rang des
  machines, marques zero-day, vue d'ensemble et tendances. Source « Exploitée par un logiciel malveillant (selon Tenable) »,
  pastille de Tenable, marque sur la faille. Une faille sans ce champ garde exactement sa priorité. Security Center inchangé
  (aucun champ équivalent attesté dans ce qu'il rend). Migration `094`. (session « Module surveillance vulnérabilités SMSI »)
- Intégrations, **« Supprimer ce connecteur et tout ce qu'il a importé »** pour une instance « Nessus, import de fichier »
  seulement (lot N2, décision du RSSI du 19/11/2026) : droit d'administrer les intégrations, fenêtre de confirmation (nombres
  de machines, failles, détections et imports qui disparaîtront, action irréversible, mot SUPPRIMER à saisir), If-Match ;
  machines, détections, failles, suivis, liaisons, imports et exécutions effacés ; alertes réévaluées (celles dont la seule
  présence venait de l'import se closent) ; journal `integration.supprimee` (qui, type, nombres). Tout autre type est refusé.
  Routes `GET /api/integrations/instances/:id/suppression` et `DELETE /api/integrations/instances/:id`. (session « Module
  surveillance vulnérabilités SMSI »)
- Vulnérabilités et intégrations, **import de scans Nessus** (lot N1, [ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  décision du RSSI du 19/11/2026) : connecteur « Nessus, import de fichier » dans la carte « Intégrations », sans adresse, sans
  clé, sans flux ni exécutant, avec « Importer un scan ». Le fichier `.nessus` est lu dans le navigateur ; seul un extrait en
  liste blanche part vers l'API, en JSON, par lots de machines entières, revalidé champ par champ ; rangement dans les tables
  de Tenable Security Center. Pour chaque machine du fichier, une faille absente est disparue ; les machines absentes du
  fichier ne changent pas. Machines et failles marquées de leur source dans le module ; imports dans « Exécutions ». Migration
  `093` ; routes `POST /api/integrations/instances/:id/imports`, `…/imports/:execution/lots`, `…/imports/:execution/fin`,
  `GET /api/vulnerabilites/imports/etat`. Format écrit sans export réel, non vérifié. (session « Module surveillance
  vulnérabilités SMSI »)
- **Contacts de crise issus des comptes de la plateforme** (décisions du RSSI du 18/11/2026,
  [ADR 0107](docs/adr/0107-contacts-de-crise-issus-des-comptes.md)). Dans Plateforme > Utilisateurs, la fiche d'un compte
  reçoit une section « Contact de crise » : l'administrateur y désigne le compte, son rôle de crise, ses téléphones, sa
  disponibilité, la case « Contact clé » (priorité dans la cellule de crise) et ses périmètres (tous par défaut, ou une liste
  choisie). Dans Mon compte, une personne contact de crise met à jour ses téléphones et sa disponibilité et voit son rôle et
  ses périmètres sans pouvoir les modifier. La page Contacts de crise montre en tête un bloc en lecture seule « Comptes de la
  plateforme » (téléphones et courriel cliquables, mention « Modifiable dans Plateforme > Utilisateurs ») ; les contacts
  saisis à la main restent en dessous, inchangés, et la cellule de crise reprend aussi les comptes, contacts clés en
  premier. Seuls les comptes actifs apparaissent, et seulement pour qui lit les incidents du périmètre. Le journal d'audit
  garde qui a modifié quels champs, sans les numéros (`admin.user_crisis_contact`, `account.crisis_contact_update`). L'export
  Excel des contacts de crise ne reprend pas encore les comptes. _(Session « Refonte Neon suivi-audits »
  (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

- Vulnérabilités et intégrations, **fréquence de synchronisation réglable** par source de veille et par connecteur (lot F1,
  [ADR 0100](docs/adr/0100-module-vulnerabilites.md), décision du RSSI du 19/11/2026) : catalogue KEV, CERT-FR et CERT Santé
  de toutes les heures à une fois par jour, NVD jamais plus d'une fois toutes les deux heures (plancher garanti en base et par
  l'API), EPSS une fois par jour (fixe), deux heures par défaut ; Tenable Security Center toutes les 6 ou 12 heures, une fois
  par jour (par défaut) ou une fois par semaine ; AlgoLightHouse toutes les 12 heures, une fois par jour (par défaut) ou une
  fois par semaine. Écran « Veille » : colonne « Fréquence » (liste pour qui administre le module, avertissements de NVD et
  d'EPSS, prochaine collecte prévue) ; fenêtre « Configurer » de la carte « Intégrations » : fréquence de l'instance, avec un
  avertissement en dessous de 24 heures affiché avant d'enregistrer (sans blocage) ; « Failles détectées » et « Surface
  externe » : fréquence et prochaine synchronisation en lecture seule. Une demande automatique en échec n'est pas redemandée
  avant la période suivante ; « Collecter maintenant » et « Synchroniser maintenant » restent possibles. Les alertes, dont les
  règles ne changent pas, sont évaluées à la fin de chaque collecte reçue : une CVE critique qui touche un produit surveillé
  ouvre son alerte dès la collecte qui l'apporte. Migration `090` ; route `PUT /api/vulnerabilites/veille/sources/:source/frequence`.
  (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, lisibilité des alertes de la veille et pastilles de source (lot L1,
  [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : chaque source a sa pastille dessinée pour la charte (sigle, forme et
  teinte propres ; aucun logo officiel) avec son nom complet au survol et pour les lecteurs d'écran : catalogue KEV de la CISA,
  NVD (NIST), EPSS (FIRST), CERT-FR (ANSSI), CERT Santé, Tenable, AlgoLightHouse ; posée dans l'écran « Veille » (sources,
  alertes et avis, failles connues), les marques d'exploitation, l'en-tête et les recommandations de la fiche illustrée,
  l'écran « Alertes », la fenêtre d'alerte critique et la barre de recherche. Les alertes et avis du CERT-FR et du CERT Santé
  passent d'un tableau dense à des cartes : source, nature (une alerte du CERT-FR se détache d'un avis), identifiant, date,
  titre, résumé sur trois lignes, marques publiées par la source, CVE citées en boutons qui ouvrent leur fiche, lien vers
  l'original. « Ouvrir la fiche » montre l'alerte ou l'avis en entier, le résumé découpé en paragraphes et listes quand le
  texte en porte (texte simple, aucun balisage interprété). Les failles connues de la recherche donnent un fait par ligne
  (gravité, exploitation, EPSS, produit touché). Aucune migration, aucun changement d'API.
  (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, barre de recherche globale (lot R1, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : en tête de toutes
  les pages du module, une barre trouve une CVE même non détectée sur le parc (veille locale : identifiant, éditeur, produit,
  description ; détections de Tenable et d'AlgoLightHouse), avec son état (« détectée sur N machines », « exposée sur N actifs
  exposés », présente hors des périmètres lus, ou « Non détectée sur le parc ») ; une machine interne par nom, adresse IP ou
  système ; un actif exposé par nom de domaine ou adresse IP ; une application (produit surveillé, technologie
  d'AlgoLightHouse, contrôle de Tenable) avec les machines ou actifs qui la portent. Huit résultats au plus par groupe avec
  leur nombre total, « tout voir » vers la liste filtrée, chaque résultat ouvre la page existante ; un identifiant CVE inconnu
  de la veille locale est signalé, sans consultation extérieure. Mêmes droits que les listes ; clavier et lecteurs d'écran.
  (session « Module surveillance vulnérabilités SMSI »)

### Modifié

- **Frises (vue Timeline) du plan d'actions et des tâches récurrentes refaites** (décisions du RSSI du 20/11/2026, sur
  maquettes). Colonnes à gauche (action ou série, responsable, échéance, état ou rythme, prochaine, dernier résultat),
  frise à droite avec la ligne « Aujourd'hui », et pied qui compte les échéances ou occurrences de chaque période.
  Plan d'actions : groupes repliables (« Regrouper par » priorité, responsable, état ou aucun), échelles Semaines, Mois,
  Trimestres ou Année, actions en tubes de la teinte de leur état ; une action sans date de début part de sa date de
  création ; terminées et annulées masquées par défaut, avec leurs interrupteurs. Tâches récurrentes : occurrences en
  icônes de verre (carré vert OK, losange rouge KO, carré gris NA, carré orange « résultat attendu », carré pointillé « à
  venir », triangle rouge dont la lueur pulse pour le retard, fixe si les animations sont réduites) ; actions hors série
  repliées. Infobulle au survol (intitulé, dates, état), ligne survolée teintée de bleu nuit, jours de fond dans la
  légende. Aucune occurrence n'est inventée, et les dates incohérentes restent listées.
- **Boîte d'outils et en-tête des pages de tâches en verre « maintenance », bleu nuit à l'essai en clair** (choix du RSSI du
  20/11/2026). En mode clair, la boîte d'outils (vues, recherche, filtres) n'est plus fondue dans le fond blanc : elle
  devient un bloc clair, au contour fin teinté de violet, avec un léger fondu à gauche et une ombre douce. Un réglage à
  l'essai, « Boîte d'outils en mode clair », dans Mon compte > Affichage, garde au choix ce bloc clair (par défaut) ou
  le bloc bleu nuit du mode sombre. Le réglage sera retiré une fois la forme choisie. Puis, sur choix du RSSI du même jour,
  l'en-tête des pages de tâches (Plan d'actions, Tâches récurrentes) prend le verre de la page de maintenance, sans changer
  les formes : cartes de synthèse avec un liseré épais de leur teinte à gauche, des bords teintés de violet, un dégradé en
  biais et un trait lumineux. La boîte d'outils prend un liseré à gauche (violet en clair, bleu du menu en sombre) et les
  boutons d'ajout un liseré intérieur et une ombre portée. Aucune migration.
  _(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_
- Vulnérabilités, **règles de priorité** (lot PRIO-1, décisions du RSSI des 19 et 20/11/2026,
  [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : une faille présente sur une machine en fin de support gagne un cran
  (P1 reste P1), fait cité dans l'explication, sauf le contrôle de fin de support lui-même, et sans cumul avec la majoration
  par une machine interne vulnérable (un cran au plus) ; à priorité égale, les failles utilisées par des rançongiciels
  passent devant dans les listes et les cibles de la vue d'ensemble ; une faille P1 sous exception garde son alerte critique, marquée « Risque
  accepté », sans nouvelle notification (session « Module surveillance vulnérabilités SMSI »).
- Vulnérabilités, **libellés** (lot PRIO-1) : le mot « zero-day » est réservé à une faille exploitée sans correctif connu ; une
  faille exploitée qui a un correctif (ou dont le correctif n'est pas renseigné) est dite « exploitation avérée » ;
  « Logiciel malveillant (Tenable) » dans les listes, terme officiel de Tenable « Exploited by malware » dans la fiche ; la
  tuile « Exploitées et présentes » de la vue d'ensemble compte les failles exploitées (et non plus toutes les P1) (session
  « Module surveillance vulnérabilités SMSI »).
- Vulnérabilités, **fréquences** (lot PRIO-1) : « Collecter maintenant » respecte aussi le plancher de deux heures de NVD ;
  une source passe « En retard » après trois périodes sans collecte réussie ; une remise à vide du travail garde les
  fréquences choisies de la veille (session « Module surveillance vulnérabilités SMSI »).
- Vulnérabilités, **rapport de pilotage** (décision du RSSI du 20/11/2026
, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) :
  les failles critiques sont listées présentes depuis le plus longtemps d'abord, et les dépassements de même échéance dans
  le même ordre ; au-delà de 200 lignes, ce sont les plus anciennes qui restent affichées. Les totaux ne changent pas
  (session « Module surveillance vulnérabilités SMSI »).
- Base de données : cache partagé porté de 128 à 256 Mo, mémoire de tri de 4 à 16 Mo, estimation du cache disponible ramenée
  à la taille du conteneur (768 Mo) et compilation à la volée (JIT) coupée, paramètres du service `db` dans
  `docker-compose.yml` (décision du RSSI du 20/11/2026). Le banc du 19/11 mesurait jusqu'à 1,6 s de compilation par requête
  sur les vulnérabilités et 4 Go de fichiers temporaires de tri. (session « Projet audit_suivi Coeur »)
- Audit des dépendances : l'exception sur `picomatch` (GHSA-fc5q-39xc-vjpf, [ADR 0063](docs/adr/0063-chaine-de-publication-durcie.md))
  est retirée, l'avis n'étant plus signalé pour la version en place ; il ne reste que l'exception sur `minimatch`.
  (session « Module surveillance vulnérabilités SMSI »)
- **Fenêtres : coins arrondis, taille automatique, style à l'essai ; fenêtre « Mises à jour et versions » revue**
  (décisions du RSSI du 19/11/2026, addendum à l'[ADR 0093](docs/adr/0093-refonte-neon-charte-menu-et-accueil.md)). Le
  cadre « Biseau » (coins coupés) des fenêtres et panneaux latéraux, présentation « Périmètre et contexte » comprise, est
  remplacé par des coins arrondis, un trait gris discret et une fine barre d'accent dégradée violet → cyan en haut (style
  « Barre d'accent », par défaut) ; le style « Liseré dégradé » (liseré sur tout le contour) est à l'essai, choisi pour toute
  l'instance dans Plateforme > Apparence, « Fenêtres (essai) » (réglage d'apparence `fenetres`, sans migration, même droit
  que l'apparence, journal d'audit et If-Match), avant d'en garder un seul. Taille automatique : la taille demandée sert de
  largeur de base, une fenêtre qui contient un tableau s'élargit jusqu'à la largeur de son contenu, jamais plus de 92 % de
  la largeur ni 90 % de la hauteur de l'écran, pleine largeur sur téléphone ; seul le corps défile, verticalement, titre,
  fermeture et boutons restant visibles. « Mises à jour et versions » reprend la composition de la page de maintenance dans
  le thème de l'application (versions installée et disponible, pastille d'état) et ne montre plus que les trois derniers
  reçus d'installation ; l'historique de l'ancienne interface devient « Instantanés de l'état de suivi », dans la carte
  « Sauvegardes et restauration » (Télécharger et Restaurer inchangés). Aucune action sur le serveur. (session « Projet
  audit_suivi Coeur »)
- Vulnérabilités, imports de fichiers (Nessus, Silène) : les statistiques des tables réécrites sont recalculées à la fin d'un
  import, comme après une synchronisation reçue de Security Center ou d'AlgoLightHouse, sans jamais faire échouer l'import.
  (session « Module surveillance vulnérabilités SMSI »)
- Intégrations, **limite des imports de scans Nessus** (lot N2, décision du RSSI du 19/11/2026) : trente fichiers commencés par
  heure et par personne au lieu de dix ; le refus le dit (« Trop d'imports de fichiers commencés (30 par heure). Réessayez
  dans une heure. ») dans une alerte « Import refusé » de la fenêtre d'import, qui reste ouverte. (session « Module
  surveillance vulnérabilités SMSI »)
- **Onglets aux couleurs du menu, une seule forme sur toute la plateforme, à l'essai** (décisions du RSSI du 19/11/2026,
  sur maquettes ; [docs/refonte-neon/ONGLETS-BLEU-MENU.md](docs/refonte-neon/ONGLETS-BLEU-MENU.md)). Deux formes sont à
  l'essai : une barre bleu nuit avec l'onglet actif en bleu du menu (par défaut), ou des pastilles avec l'onglet actif en bleu
  nuit. Chaque personne choisit dans Mon compte > Affichage, « Onglets de page (essai) » (préférence d'affichage
  `onglets`, facultative, enregistrée sur le serveur). La forme s'applique à tous les onglets horizontaux : rubriques sous le
  titre des pages, onglets des pages et des fenêtres, sélecteur de vues des objectifs, présentations du contexte, RETEX et
  Assistant RSSI. Les onglets verticaux ne changent pas. La forme écartée, la préférence et son réglage seront retirés une
  fois le choix fait. Aucune migration. _(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

- **Police Lexend, liens et sélecteurs redessinés sur toute la plateforme** (décisions du RSSI du 19/11/2026, sur maquettes ;
  [docs/refonte-neon/TYPOGRAPHIE-LEXEND.md](docs/refonte-neon/TYPOGRAPHIE-LEXEND.md)). Lexend remplace Inter, hébergée par
  la plateforme (SIL OFL), y compris dans l'Assistant RSSI et la page de maintenance des mises à jour. Texte courant sans
  resserrement, titres moins gras (600) et graisse intermédiaire à 500. Les liens prennent le bleu du menu, avec un
  soulignement fin et pâle qui fonce au survol ou au focus, au lieu du bleu souligné du navigateur ou des pastilles des
  fenêtres. Les sélecteurs segmentés (« Par faille / Par machine », densité, thème…) perdent leur fond gris : un simple
  contour, et le choix actif en bleu nuit du menu avec un reflet bleu transparent et un liseré, sans lumière animée.
  Aucune migration, aucune API. _(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

- **Tableau de bord unique de l'accueil, au style de la vue analytique** (décisions du RSSI du 19/11/2026, sur maquettes ;
  [ADR 0108](docs/adr/0108-tableau-de-bord-unique.md), [docs/refonte-neon/TABLEAU-DE-BORD-UNIQUE.md](docs/refonte-neon/TABLEAU-DE-BORD-UNIQUE.md)).
  La vue analytique et le tableau personnalisable ne font plus qu'un : par défaut la disposition de la vue analytique,
  modifiable par « Modifier la disposition ». Toutes les dalles prennent le cadre et les chiffres des cartes Neon, avec la
  flèche de détail. En modification : « + Ajouter une dalle » ouvre le catalogue de toutes les dalles par famille (Pilotage,
  Conformité, Écarts et actions, Risques et incidents), une dalle déjà affichée s'ajoute encore en copie ; le bord droit
  règle la largeur, le bord bas la hauteur, le coin les deux, aimantés avec une étiquette de taille ; listes et flèches du
  clavier en alternative ; l'aimant comble aussi les creux laissés par une dalle haute. La hauteur est un minimum : le
  contenu reste toujours visible. Aucune migration (champs facultatifs `cle` et `hauteur` dans la disposition).
  _(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

- **Tableaux de bord multiples de l'accueil et publication pour tous** (décisions du RSSI du 20/11/2026, sur maquettes ;
  [ADR 0109](docs/adr/0109-tableaux-de-bord-multiples-et-mode-public.md)). Chacun crée ses tableaux nommés (20 au plus),
  et garde à gauche de l'en-tête un encart de 5 favoris au plus (« Global » d'office), réordonnés en les glissant comme
  les rubriques du menu ; le premier s'ouvre à l'arrivée. L'encart prend la place du filtre des référentiels « Global /
  ISO / HDS », retiré. Un bouton déroulant ⌄ liste tous ses tableaux (les siens, proposés d'office, partagés, publics),
  avec « + » et « − » pour les favoris ; un tableau ouvert hors favoris affiche son nom et son descriptif en haut ; un
  tableau d'un autre reste celui de son auteur, en lecture seule. Un petit « + » crée un tableau (vide, disposition
  standard, ou copie d'un de ses tableaux ou d'un tableau public). La recherche des dalles devient une loupe, les exports
  une icône. Tableaux
  proposés d'office : Global, Suivi SMSI, et bientôt Vulnérabilités (RSSI) et Suivi réglementaire. Partage avec des
  personnes, des groupes ou des rôles. Le droit « Publier pour tous » (action « Administrer » du module « Tableau de
  bord », rôles RSSI et Administrateur d'office) publie un tableau pour tous et ouvre aux destinataires les chiffres et
  graphiques de son auteur, registres restreints compris, en liste blanche côté serveur ; les listes nommées, le journal
  d'audit et les registres restent selon les droits de chacun. Publication, retrait et suspension journalisés.
  _(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

- **Intégrations : configuration dans la page Plateforme, et nulle part ailleurs** (décision du RSSI du 19/11/2026,
  addendum de l'[ADR 0076](docs/adr/0076-module-integrations.md) ; lot I1 de l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)).
  L'écran des intégrations (connecteurs, clés, test de connexion, « Synchroniser maintenant » de Tenable et d'AlgoLightHouse,
  exécutions) devient la carte « Intégrations » de la page Plateforme, avec le même droit (lecture du module Intégrations) ;
  la rubrique du menu Pilotage disparaît et `/integrations` redirige vers la carte. « Failles détectées », « Surface
  externe » et « Vue d'ensemble » ne montrent plus que l'état du connecteur en lecture seule (dernière synchronisation,
  erreur éventuelle) et un lien « Configurer l'intégration », visible seulement de qui peut administrer les intégrations
  (décision du RSSI du 19/11/2026, livrée avec le lot F1 : lire sans administrer montre l'état, pas le lien). Après « Collecter
  maintenant », l'écran « Veille » précise que seules les sources de la veille sont concernées. Échap dans une fenêtre
  ouverte depuis une carte de la Plateforme ou de la Configuration système ne ferme plus que cette fenêtre. Aucune
  migration, aucune route d'API. (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, écran « Machines » : la recherche ignore la casse et trouve aussi une machine par le début de son adresse IP
  (ou l'adresse exacte) et par son système, comme la barre de recherche du module ; les pages « Veille », « Machines »,
  « Surface externe », « Produits surveillés » et « Failles détectées » s'ouvrent sur une recherche ou une fiche donnée par
  leur adresse. (session « Module surveillance vulnérabilités SMSI »)

### Corrigé

- Vulnérabilités, **lectures rapides sur un grand parc** (défauts PERF-01 à PERF-04 du banc de performance du 19/11/2026,
  addendum « lot PERF » de l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : les périmètres visibles sont lus une fois
  par requête au lieu d'une fois par détection ; la liste des failles détectées ne lit le résumé complet que pour la page
  rendue ; la liste et la fiche des machines n'ont plus de sous-requête par machine ; la recherche range les CVE en une
  lecture. Sur un jeu fictif de 1 000 machines et 114 000 détections (poste de développement) : liste des failles 3,9 s →
  0,5 s (RSSI), machines 4,9 s → 0,4 s, fiche d'une machine 5,0 s → 0,2 s, recherche 4,5 s → 0,2 s, vue d'ensemble 1,6 s →
  1,3 s (95e centile). Mêmes réponses, mêmes droits ; aucune migration. Nouveau test de non-régression
  `performance-vulnerabilites`. (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, **ordre du calcul global fixé et calcul réécrit** (PERF-04, décision du RSSI du 20/11/2026, addendum
  « lot PERF-04 » de l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : à priorité égale, les faits affichés d'une
  faille venaient du premier contrôle lu dans l'ordre physique de la base, qui pouvait changer seul ; ils viennent désormais
  du contrôle détecté le plus récemment, puis du plus petit identifiant (règle `comparerControlesGlobal` du paquet partagé).
  Le calcul lit les constats présents en un agrégat (plus de compilation JIT) : sur le jeu fictif du banc, vue d'ensemble
  1,6 s → 0,8 s et évaluation des alertes 1,3 s → 0,6 s (95e centile), même nombre de requêtes. Priorités, niveaux
  d'alerte, compteurs et droits inchangés. Budget de CI de la vue d'ensemble ramené de 2,4 s à 1,5 s. (session « Module
  surveillance vulnérabilités SMSI »)
- Vulnérabilités, **outils de l'assistant RSSI** (lot ASSISTANT-V1, décisions du RSSI du 20/11/2026, addendum de
  l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : « failles prioritaires » ne lisait que les constats de Tenable et
  les failles déclarées, dans un ordre à lui ; il rend désormais les failles du tableau « Cibles par priorité » de la vue
  d'ensemble, dans le même ordre, avec les mêmes droits de lecture, et signale les produits à confirmer. « Machines
  prioritaires » rend aussi les actifs exposés sur Internet, sous des repères `E-001…`, après les machines. Dans
  « Évaluer une CVE », la rubrique « Quoi faire » ne renvoie plus à d'autres parties du résultat : elle donne le contenu
  publié par chaque source (catalogue KEV, CERT Santé, Tenable, éditeur de la surface externe), avec la source nommée,
  omet une source sans contenu et dit « aucun correctif publié par les sources lues » quand aucune n'en publie. Le nombre
  d'éléments journalisé suit ce que chaque outil rend. Toujours aucun nom de machine, adresse, domaine, rôle ni périmètre
  vers le modèle ; aucune migration. (session « Module surveillance vulnérabilités SMSI »)
- Page de maintenance, **barre de téléchargement gardée pleine pendant la vérification des signatures** (décision du RSSI du
  19/11/2026, addendum de l'[ADR 0104](docs/adr/0104-progression-reelle-du-telechargement.md)) : une fois les images reçues,
  l'étape « Préparation » continue (signatures cosign, attestations SBOM, révision des sources), mais l'exécutant retirait la
  mesure et la page repassait à l'animation décorative sans chiffre, comme si le téléchargement reprenait ; la dernière valeur
  pouvait aussi être retenue par la limite d'une publication par seconde. L'exécutant publie désormais aussitôt la valeur
  finale et la garde jusqu'à la sortie de l'étape de préparation (retirée à la sauvegarde, à la reprise, à la clôture, sur
  échec ou repli sur `docker pull`). La page garde la barre pleine « 100 % · X / X Mo » avec la mention « Téléchargement
  terminé — vérification des signatures », lue aussi par les technologies d'assistance, et un petit sceau qui pulse (immobile
  en mouvement réduit), sans pourcentage, débit ni durée de la vérification. (session « Projet audit_suivi Coeur »)
- **Cellule de crise : erreur interne pour un compte sans périmètre** : la lecture des cellules, contacts et scénarios de
  crise répondait « Erreur interne » à une personne qui lit les incidents sans être rattachée à aucun périmètre ; elle
  reçoit désormais des listes vides (ADR 0095). _(Session « Refonte Neon suivi-audits ».)_
- **Statistiques de PostgreSQL recalculées après une restauration et après une synchronisation de vulnérabilités**
  (décision du RSSI du 19/11/2026) : `pg_restore` ne restaure pas les statistiques du planificateur, et une synchronisation
  de Tenable Security Center ou d'AlgoLightHouse réécrit chaque ligne de ses tables ; jusqu'au passage de l'autovacuum,
  PostgreSQL pouvait choisir de mauvais plans (pages lentes dans les premières minutes). `scripts/restore.sh` et la migration
  du moteur PostgreSQL 17 vers 18 lancent un `ANALYZE` de la base après la restauration réussie, avant la remise en service
  (quelques secondes de plus) ; la fin reçue d'une synchronisation qui a rangé au moins un élément lance, après la validation,
  un `ANALYZE` des seules tables réécrites par ses lots, par le rôle applicatif propriétaire des tables. Un `ANALYZE` en échec
  n'est qu'un avertissement (journal technique, sans donnée) : la restauration ou la synchronisation reste réussie. Les
  actifs exposés d'une CVE (repères « E-… » de l'assistant) sont aussi rangés dans un ordre stable, qui dépendait du plan
  choisi par PostgreSQL. Sans migration, aucune action. (session « Projet audit_suivi Coeur »)

### Retiré

- Scripts PowerShell d'essai de `scripts/dev` (exemples Tenable et AlgoLightHouse, résumé ADS, anonymisation, contrôles
  par CVE, ports AlgoLightHouse) : retirés du dépôt à la demande du RSSI, qui les conserve hors du dépôt. Aucun effet sur
  l'application. (session « Projet audit_suivi Coeur »)


## [7.4.0] — 2026-11-19

### Notes de mise à jour

**En bref.** Migrations automatiques additives `087`, `088`, `089` et `091` (délais et tendances du module Vulnérabilités,
déclaration réglementaire des incidents, conservation des sauvegardes), sans reprise de données ; aucune commande sur le
serveur pour mettre à jour. **Avant la mise à jour, externaliser les sauvegardes à garder** : au plus 30 sauvegardes
régulières restent ensuite sur le serveur (détail sous la migration `091`). À la fin de la mise à jour depuis l'interface, le
frontal du site est redémarré une fois (son empreinte couvre désormais l'image de base, [ADR 0103](docs/adr/0103-frontal-mis-a-jour-a-la-demande.md)) :
la page de suivi annonce la coupure de quelques secondes et reprend seule. Les correctifs de la sauvegarde de sécurité (zone
de travail hors du `/tmp` de 256 Mo) et du contrôle d'espace ne s'appliquent qu'aux mises à jour lancées depuis cette
version : si la mise à jour vers la 7.4.0 depuis l'interface échoue pendant la sauvegarde, la relancer en ligne de commande
(`sudo ./scripts/mettre-a-jour.sh`, [guide d'installation](docs/INSTALLATION.md)).

**Après la mise à jour, à faire dans l'application** :

1. Vérifier le nombre maximal de sauvegardes et celui des sauvegardes d'avant mise à jour (Configuration système, Sauvegardes
   et restauration, carte « Planification et conservation »).
2. Pour les déclarations des incidents : remplir l'identité de l'établissement (Plateforme), faire confirmer les rubriques
   contre les formulaires réels des portails, donner le rôle « RSSI » à la personne qui déclare (détail sous la migration
   `089`).
3. Vérifier les délais de correction du module Vulnérabilités (détail sous la migration `087`).

La veille, les connecteurs et l'envoi du courriel en mode intégré, en échec jusqu'ici (« L'exécutant n'a pas pu abandonner ses
privilèges »), reprennent seuls après la mise à jour. Le détail de chaque migration suit.

**Migration automatique `087`** (module Vulnérabilités, lot S1 : délais de correction et exceptions à échéance,
[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (colonnes facultatives sur `vulnerabilites_suivis` et
`vulnerabilites_suivi_historique`, contrainte des événements de l'historique recréée avec « expiration », table
`vulnerabilites_depassements`, contrainte de portée de `grc_notifications` recréée avec deux types de plus, quatre index),
durée négligeable, sans reprise de données. Aucune action sur le serveur. Dans l'application : seul le rôle « RSSI » accorde,
prolonge ou lève une exception (risque accepté) ; le compte d'installation n'a que le rôle « Administrateur » : attribuer le
rôle « RSSI » à la personne qui décide. Les délais par défaut (P1 48 heures, P2 15 jours, P3 90 jours, P4 aucun délai) sont à
confirmer dans Risques > Vulnérabilités > Seuils de priorité. Une exception déjà enregistrée sans échéance reste valide et
est signalée « sans échéance, à compléter » ; une exception déjà enregistrée avec une date de revue passée expire à la
première évaluation (la faille revient à traiter). (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `088`** (module Vulnérabilités, lot S2 : tendances et rapport de pilotage,
[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (tables `vulnerabilites_instantanes` et
`vulnerabilites_instantanes_mesures`, deux index), durée négligeable, sans reprise de données. Aucune action sur le serveur.
L'historique des tendances commence à la mise à jour : aucun passé n'est reconstruit ; le premier instantané est pris dans la
minute qui suit le démarrage, puis un par jour. Les instantanés sont gardés trois ans (à confirmer par le RSSI). Le rapport de
pilotage s'enregistre en PDF par l'impression du navigateur (aucun PDF produit par le serveur). (session « Module surveillance
vulnérabilités SMSI »)

**Lot S3 du module Vulnérabilités** (regroupement par correctif, fin de support, état du correctif) : sans migration, aucune
action. La fin de support et l'état du correctif n'ont aucun effet sur la priorité ni sur les alertes. (session « Module
surveillance vulnérabilités SMSI »)

**Migration automatique `089`** (déclaration réglementaire des incidents,
[ADR 0105](docs/adr/0105-declaration-reglementaire-des-incidents.md)) : additive (table `incidents_declarations` et son
déclencheur d'immutabilité, colonne `qualified_at` de `suivi_incidents`, contrainte de portée des notifications recréée à
l'identique de la `087` plus le type `incident_declaration`, un index unique), durée négligeable, sans reprise de données : les incidents
existants n'ont pas de date de qualification et ne reçoivent aucune proposition de déclaration ; le RSSI peut en ouvrir une à
la main après avoir renseigné la date de qualification. **Aucune action sur le serveur.**

**Après la mise à jour, à faire dans l'application** (pour utiliser les déclarations) :

1. Remplir l'identité de l'établissement (Plateforme, carte « Identité de l'établissement ») : raison sociale, FINESS
   juridique et géographique, ARS de rattachement, contact de signalement, secteur d'activité au sens de NIS 2 ; elle est vide
   au départ. Vérifier la catégorie d'entité NIS 2 (carte « Référentiels »).
2. Faire confirmer par le RSSI les rubriques des fiches de préparation contre les formulaires réels des portails (signalement
   santé, ANSSI) avant la première déclaration.
3. Donner le rôle prédéfini « RSSI » à la personne qui confirme, écarte et marque envoyées les déclarations : sans compte qui
   le tienne, aucune déclaration ne peut être confirmée ni marquée envoyée. (session « Projet audit_suivi Coeur »)

**Migration automatique `091`** (conservation des sauvegardes, [ADR 0106](docs/adr/0106-conservation-des-sauvegardes-et-espace-disque.md)) :
additive (deux colonnes bornées de `backup_policy`, avec valeur par défaut), durée négligeable, sans reprise de données.
**Externaliser les sauvegardes AVANT la mise à jour** : avec les nouveaux réglages par défaut, au plus **30 sauvegardes
régulières** restent dans le dossier des sauvegardes (en plus de la durée de conservation, 90 jours par défaut) ; les plus
anciennes au-delà de 30 sont supprimées, avec leur fichier `.sha256`, **à la première sauvegarde qui suit la mise à jour**
(planifiée, demandée dans l'interface ou lancée par cron). Copier d'abord hors du serveur celles à garder, ou relever le nombre
maximal (jusqu'à 365) dans Configuration système, Sauvegardes et restauration, carte « Planification et conservation » ; pour
un cron qui appelle `scripts/backup.sh` directement, `BACKUP_GARDER_MAX` dans `.env`. Les **sauvegardes d'avant mise à jour**
passent de 5 à **3 gardées** (réglables de 1 à 10, ou `UPDATE_SAUVEGARDES_GARDEES` dans `.env` en ligne de commande) : ce
nombre ne s'applique qu'aux mises à jour lancées depuis une version qui le contient (c'est le script de la version installée
qui fait la rotation) ; la mise à jour vers cette version garde encore les 5 dernières. Les sauvegardes de sécurité des
restaurations (`.restauration-securite/`) et les archives d'anciennes versions (`.tar.enc`, `.tar`) ne sont jamais
supprimées. Une sauvegarde ou une mise à jour qui manquerait de place est désormais refusée avant de commencer (message avec
la place libre, la place nécessaire et ce qui l'occupe) : voir « Libérer de la place » dans le guide d'installation. Après une
mise à jour réussie ou une tentative échouée, seules restent les images de l'application de la version en service, de la
précédente et du frontal en service, y compris les images sans étiquette ; les autres images du serveur ne sont plus
touchées (plus de `docker image prune`). (session « Projet audit_suivi Coeur »)

**Frontal** ([ADR 0103](docs/adr/0103-frontal-mis-a-jour-a-la-demande.md), addendum du 19/11/2026) : son empreinte couvre
désormais l'image de base Caddy et le magasin des autorités racines ; à la première mise à jour depuis l'interface vers une
version qui contient ce changement, l'empreinte diffère et le frontal est recréé une fois (coupure de quelques secondes
annoncée sur la page de maintenance, même certificat). Aucune action. (session « Projet audit_suivi Coeur »)

**Ergonomie, lot 2** : changements d'interface seulement, aucune action sur le serveur.

**Écran de connexion aux couleurs du menu** : changement d'interface seulement, aucune action sur le serveur.

### Ajouté

- Sauvegardes, conservation ([ADR 0106](docs/adr/0106-conservation-des-sauvegardes-et-espace-disque.md)) : nombre maximal de
  sauvegardes régulières (de 7 à 365, 30 par défaut) en plus de la durée de conservation, et nombre de sauvegardes d'avant
  mise à jour gardées (de 1 à 10, 3 par défaut), réglés dans Configuration système, Sauvegardes et restauration (carte
  « Planification et conservation », droit d'administrer, If-Match, journal d'audit) et transmis à l'exécutant comme la durée ;
  `BACKUP_GARDER_MAX` et `UPDATE_SAUVEGARDES_GARDEES` dans `.env` pour les scripts lancés directement, mêmes bornes, une valeur
  hors bornes fait échouer l'opération sans rien supprimer. Migration `091`. (session « Projet audit_suivi Coeur »)
- Espace disque, contrôle avant opération (ADR 0106) : avant une sauvegarde (`scripts/backup.sh`, donc toutes les voies) et
  avant une mise à jour (exécutant de mise à jour, avant tout téléchargement ; `scripts/mettre-a-jour.sh`, avant la
  sauvegarde), la place nécessaire est estimée (dernière sauvegarde ou taille de la base, images à télécharger d'après les
  manifestes ou 2 Gio forfaitaires, marge de 1 Gio ou 10 %, zone de travail de la sauvegarde) ; un manque de place refuse
  l'opération avant de commencer, avec la place libre, la place nécessaire et l'occupation par les sauvegardes et par les
  images de l'application, sans retour arrière. (session « Projet audit_suivi Coeur »)
- Espace disque, alerte (ADR 0106) : l'exécutant d'exploitation publie le relevé du disque des données (libre, total,
  occupation des sauvegardes et des images de l'application, sans chemin) ; sous 15 % d'espace libre, chaque administrateur
  actif reçoit une alerte dans l'application (bandeau menant aux sauvegardes), une seule fois par franchissement (réarmée à
  20 %), tracée au journal d'audit ; relevé affiché dans la carte « Planification et conservation ». (session « Projet audit_suivi Coeur »)
- Images de l'application : `scripts/images-application.py` (taille occupée et ménage). (session « Projet audit_suivi Coeur »)

- Vulnérabilités, regroupement par correctif (lot S3, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : vue « Par
  correctif » de « Failles détectées », en tête « n mises à jour à faire pour m failles » ; une ligne par correctif (texte de
  la solution de Tenable, en anglais, tel quel) avec les failles et CVE qu'il corrige (les mêmes nombres pour tout le monde),
  les machines lues, la priorité la plus haute, les marques, le délai le plus défavorable et l'état du correctif ; tri par
  gain ; groupe « Sans correctif indiqué par la source » ; fenêtre du correctif (failles, machines lues). Lecture seule, sans
  appel réseau ni migration. (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, état du correctif et fin de support (lot S3) : état « correctif disponible », « aucun correctif connu » ou
  « non renseigné » d'après Tenable (date de publication du correctif) et le CERT Santé (« Un correctif existe »), avec la
  source qui parle, dans la fiche illustrée, la vue par correctif et le rapport ; précision « exploitée, sans correctif
  connu » à côté de la marque zero-day, sans la renommer ; « Fin de support » (date de fin de support de Tenable passée,
  version en fin de vie d'un service exposé selon AlgoLightHouse) sur les failles, les machines (liste, parc, fiche) et les
  services exposés, filtres, tuile de la vue d'ensemble et section du rapport de pilotage. Sans effet sur la priorité ni sur
  les alertes. (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, tendances (lot S2, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : instantané quotidien de la
  situation pris par la plateforme (niveau d'alerte, failles présentes par priorité, exploitées, en dépassement, sous
  exception, corrigées, machines et actifs exposés touchés ; pour toute la plateforme et par périmètre, sans nom) ; onglet
  « Tendances » avec courbes jour par jour ou semaine après semaine, chacune avec sa légende et son tableau, choix du
  périmètre lu, indicateur « s'améliore / se dégrade / stable » (règle à confirmer) ; variation sur sept jours dans la vue
  d'ensemble. (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, rapport de pilotage (lot S2) : rapport d'un mois ou d'une période libre, pour toute la plateforme ou un
  périmètre lu, pour la direction et l'audit (niveau d'alerte et son évolution, failles critiques, délais de correction,
  dépassements, exceptions, tendances, alertes critiques, état des sources et des connecteurs) ; page imprimable en A4,
  enregistrée en PDF par le navigateur, et export CSV des tableaux ; aucun nom de machine, de domaine ni d'adresse (textes
  passés au masque des machines) ; chaque production tracée au journal d'audit. (session « Module surveillance
  vulnérabilités SMSI »)

- Vulnérabilités, délais de correction (lot S1, [ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : délai cible par
  priorité réglé avec les seuils de priorité (administration du module, If-Match, journal), âge, échéance calculée et état
  du délai (en dépassement, échéance proche, dans les délais, sans délai) dans les listes de failles (colonne « Délai »,
  filtre, tri par échéance), dans la fiche illustrée et dans la tuile « En dépassement » de la vue d'ensemble ; résumé
  notifié des failles entrées en dépassement, sans nom ; onglet « Délais et exceptions » avec la mesure des corrections
  (délai moyen et médian par priorité, part dans les délais). (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, exceptions à échéance (lot S1) : un risque accepté exige une justification, une mesure compensatoire et une
  échéance de douze mois au plus ; seul le rôle « RSSI » l'accorde, le prolonge ou le lève ; rappel quatorze jours avant
  l'échéance ; à l'échéance, l'exception expire d'elle-même, la faille revient à l'état d'avant (ou « à traiter ») et son
  délai repart ; tout est historisé et tracé au journal, sans nom de machine. (session « Module surveillance vulnérabilités
  SMSI »)
- Déclaration réglementaire des incidents, santé (CERT Santé, ARS) et NIS 2 (ANSSI)
  ([ADR 0105](docs/adr/0105-declaration-reglementaire-des-incidents.md)) : qualification horodatée au premier passage à
  « Incident de sécurité », corrigeable par le RSSI (correction tracée, échéances non envoyées recalculées) ; déclarations
  proposées selon la qualification guidée et la catégorie d'entité NIS 2 ; bloc « Déclarations » dans l'onglet Fiche de
  l'incident (régime, étape, statut, compte à rebours) ; fiche de préparation rubrique par rubrique, pré-remplie depuis la
  fiche, la chronologie et l'identité de l'établissement, avec un bouton « Copier » par rubrique et un téléchargement Word ;
  confirmer, écarter « non requise » (motif obligatoire), marquer « envoyée » (référence obligatoire, texte figé), ouvrir une
  déclaration ou un complément réservés au rôle « RSSI » ; déclaration envoyée ou écartée figée en base, incident déclaré non
  supprimable ; rappels « Déclaration réglementaire d'un incident » (application et courriel) au responsable de l'incident et
  aux comptes RSSI, à la qualification, puis à mi-délai, deux heures avant et au dépassement (NIS 2) ou toutes les quatre
  heures (santé), indépendants du module des écarts ; rubrique « Identité de l'établissement » de la Configuration. La liste
  « Obligations à vérifier » reste identique ; ses lignes santé et NIS 2 renvoient au bloc. (session « Projet audit_suivi
  Coeur »)

### Modifié

- **Ergonomie, lot 2 : suite du relevé sur grand écran** (décisions du RSSI du 18/11/2026, sur maquettes ;
  [docs/refonte-neon/ERGONOMIE-LOT2.md](docs/refonte-neon/ERGONOMIE-LOT2.md)). Processus : le bandeau « Périmètre affiché »,
  qui répétait la liste de l'en-tête, est retiré, les chiffres du périmètre tiennent sur une ligne et les cartes se
  resserrent pour montrer davantage de processus. Éléments par périmètre : la liste « Périmètre » est visible à côté de la
  boîte d'outils. Documents : les étiquettes se filtrent sur le titre de leur colonne, avec des cases à cocher, et la
  catégorie par un entonnoir à côté de son tri. Trois largeurs de fenêtre seulement : dialogues courts, fiches (1 024 px) et
  présentations (1 152 px). La tuile de l'Assistant RSSI se réduit à son avatar et un espace lui est réservé en bas de page.
  Champs de tableau lisibles : contacts de crise (les textes longs passent à la ligne, le tableau tient dans l'écran), étapes
  des scénarios, participants et note du plan d'audit. Les fenêtres des cartes de Plateforme et de Configuration système
  n'affichent plus leur titre en double. La Cartographie du SMSI remplit sa zone dès l'ouverture. Aucune migration, aucune
  API. _(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

- **Écran de connexion aux couleurs du menu** (décisions du RSSI du 19/11/2026, sur maquettes ;
  [docs/refonte-neon/CONNEXION-BLEU-MENU.md](docs/refonte-neon/CONNEXION-BLEU-MENU.md)). Le violet laisse la place au bleu
  du menu. Le panneau reste blanc. Les cartes Identifiant et Mot de passe prennent le bleu nuit du menu, comme le bouton
  « Se connecter », qui reçoit l'effet verre de la recherche du menu avec sa lueur bleue qui fait le tour (arrêtée par le
  mouvement réduit). La ligne du fond et ses ronds passent en bleu, et les ronds portent des référentiels de cybersécurité
  lisibles : ISO 27001, HDS, ISO 27005, NIS 2, CRA, ISO 27035, EBIOS RM et ISO 27002 (RGPD et ISO 9001 retirés). Le reste
  de l'application garde ses couleurs. Aucune migration, aucune API. _(Session « Refonte Neon suivi-audits »
  (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

- Vulnérabilités : la date de revue d'un risque accepté devient l'échéance de l'exception (elle expire au lieu d'être
  seulement signalée) ; le réglage « Seuils de priorité » porte aussi les délais (une saisie peut ne porter que le seuil ou
  que les délais). (session « Module surveillance vulnérabilités SMSI »)
- Vulnérabilités, « Failles détectées » : les boutons de pagination (flèches et numéros) portent un nom accessible, comme
  ceux de la vue d'ensemble. (session « Module surveillance vulnérabilités SMSI »)
- Sauvegardes : la carte « Planification et rétention » devient « Planification et conservation » et passe de « Certificats et
  opérations » à « Sauvegardes et restauration » (aussi dans l'écran Système) ; rotation de `scripts/backup.sh` par durée OU
  nombre ; sauvegardes d'avant mise à jour gardées au nombre réglé (3 par défaut, 5 auparavant). Le motif d'un refus de
  `backup.sh` (espace insuffisant) est repris dans le message de la demande de sauvegarde. (session « Projet audit_suivi Coeur »)
- Frontal ([ADR 0103](docs/adr/0103-frontal-mis-a-jour-a-la-demande.md), addendum du 19/11/2026) : l'empreinte couvre aussi
  l'identité épinglée de l'image de base Caddy (`CADDY_IMAGE`) et le magasin des autorités racines
  (`/etc/ssl/certs/ca-certificates.crt`) ; une nouvelle image de base (correctif de sécurité) met le frontal à jour à la mise à
  jour suivante. (session « Projet audit_suivi Coeur »)

### Corrigé

- **Sécurité, frontal et exécutant** : Caddy (image `web`) et cosign (image `updater`) sont recompilés avec Go 1.26.11
  (image `golang:1.26.11-alpine` épinglée par empreinte) : la bibliothèque standard Go 1.26.10 était touchée par la
  CVE-2026-97054 (HIGH, `MaxBytesReader` des serveurs HTTP/1), relevée par Trivy. Le binaire du frontal change : son
  redémarrage unique à la fin de la mise à jour depuis l'interface est celui déjà annoncé plus haut. (session « Projet
  audit_suivi Coeur », signalé par la session « Module surveillance vulnérabilités SMSI »)
- Mise à jour : le ménage des images oubliait les images téléchargées ou épinglées par leur empreinte (sans étiquette), qui
  s'accumulaient à chaque version, et ne s'appliquait pas après une tentative échouée ; il se fait maintenant par dépôt et par
  empreinte, en gardant la version en service, la précédente et le frontal en service (`GATEWAY_VERSION`) seulement, sans
  toucher les autres images du serveur (le `docker image prune` global est retiré). (session « Projet audit_suivi Coeur »)
- Mise à jour depuis l'interface : la sauvegarde de sécurité travaillait dans le `/tmp` du conteneur `updater` (tmpfs de
  256 Mo), ce qui faisait échouer la mise à jour au-delà d'environ 115 Mo de sauvegarde ; elle travaille désormais dans
  `DATA_DIR/reprise-updates/tmp` (root, 0700, vidé au début et à la fin de l'opération), sur le disque des données, dont la
  place est contrôlée avant de commencer. Effet seulement pour les mises à jour lancées depuis une version qui contient le
  correctif (c'est l'exécutant de la version installée qui lance le script). (session « Projet audit_suivi Coeur »)

- **Veille, connecteurs et envoi du courriel en mode intégré** : l'exécutant d'exploitation lance ces tâches sous le compte
  sans privilège `nobody`, mais son conteneur (`updater`) n'avait pas le droit de changer d'identité ; elles échouaient
  (« L'exécutant n'a pas pu abandonner ses privilèges »), jamais collectées ni envoyées. Le conteneur reçoit les seules
  capacités `SETUID` et `SETGID` (abandon des privilèges ; il tient déjà le socket Docker), et le compte sans privilège ne
  garde aucun groupe supplémentaire. Le mode hôte (cron root) n'était pas touché. Aucune action sur le serveur : la mise à
  jour recrée le conteneur avec ses nouvelles capacités. _(Session « Projet audit_suivi Coeur », signalé par la session
  « Module surveillance vulnérabilités SMSI ».)_
- **Cartographie du SMSI : « [object Object] » à la place des enjeux tirés des SWOT** enregistrés au format actuel
  (`{ text }`) ; la carte affiche leur texte. _(Session « Refonte Neon suivi-audits ».)_

## [7.3.0] — 2026-11-18

### Notes de mise à jour

**En bref.** Migrations automatiques additives `072` à `086` (module Vulnérabilités et socle des intégrations), sans
reprise de données ; aucune commande sur le serveur pour mettre à jour. À la fin de la mise à jour depuis l'interface, le
frontal du site est redémarré une fois (sa page de maintenance change, [ADR 0103](docs/adr/0103-frontal-mis-a-jour-a-la-demande.md)) :
la page de suivi annonce la coupure de quelques secondes et reprend seule.

**Après la mise à jour, à faire dans l'application** (seulement pour utiliser le module Vulnérabilités, actif par défaut) :

1. Attribuer le rôle « RSSI » à la personne qui prend en compte les alertes critiques (le compte d'installation n'a que le
   rôle « Administrateur »).
2. Saisir les clés de Tenable Security Center et d'AlgoLightHouse, puis ouvrir leurs flux (validation explicite) ; faire
   autoriser par l'équipe infrastructure les sorties TCP 443 correspondantes, ou la sortie vers le mandataire de l'établissement
   s'il est réglé ([guide d'installation, étapes 11.10 à 11.12](docs/INSTALLATION.md)).
3. Ouvrir la veille (« Activer la veille ») si elle est voulue, après lecture des conditions d'usage des sources.
4. Relier les dépôts Tenable et les périmètres AlgoLightHouse aux périmètres de l'application.
5. Remplir la liste « Mots à ne pas masquer » (DPI, PACS, etc.), vide au départ.

Les droits du module Vulnérabilités ne vont plus d'office qu'à l'administrateur et au RSSI (détail sous la migration `075`).
Le détail de chaque migration suit.

**Aucune action sur le serveur.** **Migration automatique `072`** (module Vulnérabilités, lot V1,
[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (une table `vulnerabilites_produits`, deux index, contrainte des
modules recréée pour admettre `vulnerabilites`), durée négligeable, sans reprise de données : le registre des produits
surveillés démarre vide. Le module est actif après la mise à jour ; il se désactive dans Administration > Modules.
(session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `073`** (module Intégrations, socle des connecteurs réseau,
[ADR 0076](docs/adr/0076-module-integrations.md)) : additive (tables `integrations` et `integration_executions`, trois index,
contrainte des modules recréée pour admettre `integrations`), durée négligeable, sans reprise de données : aucun connecteur
n'est configuré. Le flux « Tenable Security Center » est **fermé** ; il ne s'ouvre qu'à l'activation d'un connecteur, après
validation explicite par un administrateur. Rien à faire sur le serveur tant qu'aucun connecteur n'est activé ; ensuite, faire
autoriser par l'équipe infrastructure la sortie TCP 443 du serveur vers l'adresse de Tenable Security Center
([guide d'installation, étape 11.10](docs/INSTALLATION.md)). (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `074`** (module Vulnérabilités, veille sur les sources publiques, lots V2 et V3 de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (tables `vulnerabilites_veille_sources`,
`vulnerabilites_veille_cve`, `vulnerabilites_veille_avis` et `vulnerabilites_veille_collectes`, sept index ; aucune table
existante modifiée), durée négligeable, sans reprise de données : la veille démarre vide. Le flux « Veille sur les
vulnérabilités » est **fermé** ; rien ne sort tant qu'un administrateur ne l'a pas ouvert par « Activer la veille »
(Risques > Vulnérabilités > Veille, ou dernière étape de l'installation), avec validation explicite. Ensuite, faire autoriser par
l'équipe infrastructure la sortie TCP 443 du serveur vers `www.cisa.gov`, `services.nvd.nist.gov`, `api.first.org`,
`cert.cyber.gouv.fr` et `cyberveille.esante.gouv.fr` ([guide d'installation, étape 11.11](docs/INSTALLATION.md)). Les conditions
d'usage des cinq sources n'ont pas été lues à ce jour : à lire avant la mise en service. (session « Module surveillance
vulnérabilités SMSI »)

**Migration automatique `075`** (module Vulnérabilités, failles et machines de Tenable Security Center, lot V5 de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (tables `vulnerabilites_machines`, `vulnerabilites_constats`,
`vulnerabilites_constat_cves`, `vulnerabilites_detections`, `vulnerabilites_tenable_etat` et
`vulnerabilites_synchronisations`, quatre index ; aucune table existante modifiée), durée négligeable, sans reprise de données :
l'inventaire démarre vide et se remplit à la première synchronisation. Rien à faire sur le serveur : la synchronisation
quotidienne est inscrite par l'application et passe par l'exécutant d'exploitation et le flux « Tenable Security Center » déjà
déclarés. **Droits par défaut modifiés** : le module Vulnérabilités n'est plus un module métier ; ses droits ne vont plus
d'office qu'à l'administrateur et au RSSI (le contributeur, le lecteur et l'auditeur externe prédéfinis les perdent). Pour les
rendre à d'autres personnes, créer un rôle personnalisé (Administration > Rôles) qui les accorde. **Port de Tenable** : l'adresse
d'un connecteur Tenable peut désormais porter un port (`https://serveur:port`) ; s'il change, faire évoluer la règle de pare-feu
de sortie ([guide d'installation, étape 11.10](docs/INSTALLATION.md)). (session « Module surveillance vulnérabilités SMSI »)

**Mandataire sortant de l'établissement** ([ADR 0101](docs/adr/0101-mandataire-sortant.md), lot P1) : **aucune migration**
(réglage rangé dans la table `settings` existante), inactif par défaut : sans réglage, rien ne change. Si le serveur ne sort
vers Internet que par le mandataire de l'établissement, le régler dans Configuration système > Mandataire sortant ; la veille
des vulnérabilités passe alors par lui, et l'équipe infrastructure autorise la sortie du serveur vers le mandataire, sur le
port réglé, au lieu de la sortie TCP 443 vers les cinq sources ([guide d'installation, étape 11.12](docs/INSTALLATION.md)).
(session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `076`** (module Vulnérabilités, rapprochement par version, lot V4a de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (une contrainte `NOT VALID` de version obligatoire sur
`vulnerabilites_produits`, une colonne `produits_tronques` sur `vulnerabilites_veille_cve`, tables
`vulnerabilites_veille_cve_produits`, `vulnerabilites_produits_machines` et `vulnerabilites_rapprochements`, cinq index), durée
négligeable, sans reprise de données. Rien à faire sur le serveur. **La version d'un produit surveillé devient obligatoire** :
une fiche enregistrée sans version reste lisible, mais sa prochaine modification demande la version. Les produits touchés et
leurs plages de versions ne sont rangés qu'à partir des collectes NVD suivant la mise à jour (fenêtre de sept jours au plus) :
les CVE plus anciennes ne sont pas rapprochées tant que NVD ne les republie pas. Le seuil EPSS de la grille de priorité vaut
50 % par défaut (Risques > Vulnérabilités > Seuils de priorité). (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `077`** (module Vulnérabilités, suivi d'une faille, lot V4b de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (tables `vulnerabilites_suivis`,
`vulnerabilites_suivi_historique`, en ajout seul et protégée par déclencheurs, et `vulnerabilites_suivi_actions`, quatre index),
durée négligeable, sans reprise de données. Rien à faire sur le serveur. Toutes les failles existantes sont « nouvelles ».
**Les listes de « Failles détectées » ne montrent plus par défaut que les failles encore à traiter** (nouvelles, à traiter, en
cours) : le filtre « Suivi » montre les autres états et les failles « à clore ». À la première synchronisation complète de
Tenable qui suit la mise à jour, les constats qui ne sont plus présents nulle part, y compris ceux disparus avant elle, sont
proposés « corrigés selon Tenable, à confirmer ». (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `078`** (module Vulnérabilités, plusieurs sources et annulation d'une décision, lot V4c de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (colonnes du produit cité et des mentions de la fiche sur
`vulnerabilites_veille_avis`, réservées au CERT Santé ; colonnes de l'annulation sur `vulnerabilites_rapprochements` ; liste des
motifs de proposition recréée avec `avis_seulement` ; un index), durée négligeable, sans reprise de données. Rien à faire sur le
serveur : **le pare-feu ne change pas** (même hôte `cyberveille.esante.gouv.fr`, port 443), mais la veille du CERT Santé lit
désormais aussi la page de ses publications nouvelles ou modifiées, 30 au plus par collecte
([guide d'installation, étape 11.11](docs/INSTALLATION.md)) ; derrière le mandataire de l'établissement, ces lectures passent par
lui comme les autres. Les mentions du CERT Santé ne sont connues qu'à partir des collectes suivant la mise à jour. La priorité
de certaines failles peut monter : l'exploitation avérée vaut désormais aussi par la fiche du CERT Santé, et la gravité retenue
est la plus sévère des sources. (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `079`** (assistant RSSI et module Vulnérabilités, décisions V14, V25, V28, V29 et V30 de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (tables `vulnerabilites_assistant_reperes` et
`vulnerabilites_assistant_propositions`, deux index ; aucune table existante modifiée), durée négligeable, sans reprise de
données. Rien à faire sur le serveur. **Les actions créées depuis une faille nomment désormais les machines touchées** que la
personne peut lire (20 au plus) et les applications touchées (V30) : les personnes qui lisent les actions du périmètre choisi
liront ces noms. **Masque des machines** : dès que l'inventaire du module contient des machines, tout nom, adresse ou
identifiant de machine part chez le fournisseur du modèle sous la forme d'un repère ou de « [machine] », y compris dans les
documents, les actions et le contexte de l'organisation relus par l'assistant, en conversation comme en ronde. (session
« Module surveillance vulnérabilités SMSI »)

**Migration automatique `080`** (module Vulnérabilités, surface externe lue dans AlgoLightHouse, lot ALH1 de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (tables `vulnerabilites_alh_perimetres`,
`vulnerabilites_alh_actifs`, `vulnerabilites_alh_alertes`, `vulnerabilites_alh_alerte_cves`, `vulnerabilites_alh_technologies`,
`vulnerabilites_alh_technologie_actifs`, `vulnerabilites_alh_technologie_cves`, `vulnerabilites_alh_etat` et
`vulnerabilites_alh_synchronisations`, six index ; aucune table existante modifiée), durée négligeable, sans reprise de données.
Rien à faire sur le serveur tant qu'aucun connecteur AlgoLightHouse n'est activé : son flux « AlgoLightHouse » est **fermé**.
Ensuite, faire autoriser par l'équipe infrastructure la sortie TCP 443 du serveur vers l'espace `<espace>.algolighthouse.fr`, ou,
si le mandataire de l'établissement est réglé, la sortie vers le mandataire, qui doit autoriser cet hôte en `CONNECT`
([guide d'installation, étapes 11.10 et 11.12](docs/INSTALLATION.md)). (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `081`** (module Vulnérabilités, surface externe : recommandations, priorité et assistant, lot ALH2 de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (colonne `defauts` de `vulnerabilites_alh_alertes`, vide par
défaut ; table `vulnerabilites_assistant_reperes_externes` et un index), durée négligeable, sans reprise de données : les
recommandations de l'éditeur arrivent à la synchronisation suivante. Aucun appel réseau nouveau, aucune action sur le serveur.
(session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `082`** (module Vulnérabilités, périmètre des machines Tenable relié par dépôt, lot V4d de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (table `vulnerabilites_tenable_depots` et un index, colonne
nullable `depot_id` de `vulnerabilites_machines` et un index), durée négligeable, sans reprise de données : les dépôts
apparaissent à la synchronisation suivante, non reliés ; les machines déjà rattachées à la main gardent leur périmètre. Aucun
appel réseau nouveau, aucune action sur le serveur. (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `083`** (module Vulnérabilités, actifs exposés reliés aux machines internes, lot ALH3 de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (table `vulnerabilites_alh_liaisons_machines` et deux index,
colonne `liaisons_version` de `vulnerabilites_alh_actifs`, valeur par défaut 1), durée négligeable, sans reprise de données :
les propositions apparaissent à la synchronisation suivante d'AlgoLightHouse ou de Tenable ; rien n'est relié sans une
personne. Aucun appel réseau nouveau, aucune action sur le serveur. (session « Module surveillance vulnérabilités SMSI »)

**Migration automatique `084`** (module Vulnérabilités, liaison en masse des actifs exposés aux machines internes, lot ALH5
de l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (la contrainte des origines de
`vulnerabilites_alh_liaisons_machines` est recréée pour admettre la valeur `masse` ; aucune donnée modifiée), durée
négligeable, sans reprise de données. Aucun appel réseau nouveau, aucune action sur le serveur. (session « Module surveillance
vulnérabilités SMSI »)

**Migration automatique `085`** (module Vulnérabilités, services exposés de la surface externe, lot ALH6 de
l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) : additive (tables `vulnerabilites_alh_services` et
`vulnerabilites_alh_service_alertes`, deux index ; aucune table existante modifiée), durée négligeable, sans reprise de données :
les services se remplissent à la synchronisation d'AlgoLightHouse qui suit la mise à jour, pour les alertes dont le détail est
relu. Aucun appel réseau nouveau (liste fermée inchangée), aucune action sur le serveur. (session « Module surveillance
vulnérabilités SMSI »)

**Migration automatique `086`** (module Vulnérabilités, alertes, lot V6 de l'[ADR 0100](docs/adr/0100-module-vulnerabilites.md)) :
additive (table `vulnerabilites_alertes`, trois index et son déclencheur de temps réel ; contrainte de portée de
`grc_notifications` recréée pour admettre les deux types de notification du module, et un index unique partiel ; aucune donnée
modifiée), durée négligeable, sans reprise de données : les alertes s'ouvrent à la collecte de la veille ou à la synchronisation
qui suit la mise à jour, si une faille présente est en P1 ou en P2. Aucun appel réseau nouveau, aucune action sur le serveur.
(session « Module surveillance vulnérabilités SMSI »)

**Alertes du module Vulnérabilités, lot V6b** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum « lot V6b ») : aucune
migration. **Action manuelle** : seul le rôle prédéfini « RSSI » peut prendre une alerte en compte ; le compte créé à
l'installation n'a que le rôle « Administrateur ». Attribuer le rôle « RSSI » à la personne concernée (Administration, comptes
ou groupes) ; sans compte qui le tienne, aucune alerte ne peut être prise en compte. Les alertes simples ouvertes qui ne
satisfont plus la nouvelle règle se closent d'elles-mêmes à la première évaluation qui suit la mise à jour (motif « sous le
seuil »). (session « Module surveillance vulnérabilités SMSI »)

La correction de la frise de la page de maintenance vient de l'exécutant de la version **installée** et de la page du
frontal en service : elle s'applique aux mises à jour lancées depuis une version qui la contient. (session « Projet
audit_suivi Coeur »)

De même, la progression réelle du téléchargement ([ADR 0104](docs/adr/0104-progression-reelle-du-telechargement.md))
n'apparaît qu'à partir des mises à jour lancées depuis une version qui la contient ; la mise à jour qui l'introduit garde la
barre animée sans chiffre. Un registre privé (`UPDATER_DOCKER_CONFIG` dans `.env`) garde le téléchargement par
`docker pull`, sans progression. (session « Projet audit_suivi Coeur »)

### Ajouté

- **Progression réelle du téléchargement sur la page de maintenance**
  ([ADR 0104](docs/adr/0104-progression-reelle-du-telechargement.md), modifie l'ADR 0020) : l'exécutant tire les trois images
  par l'API du moteur Docker (socket déjà monté) et publie dans l'état public les octets reçus sur un total fixé avant le début
  d'après les manifestes du registre (`telechargement: {recu, total}`, au plus une fois par seconde, retiré à la fin, en échec
  et au redémarrage). La barre de l'illustration se remplit d'autant, avec le pourcentage et les tailles (« 62 % · 180 / 290
  Mo »), exposés comme barre de progression aux technologies d'assistance ; sans donnée valide, animation décorative et aucun
  chiffre. Les couches déjà présentes comptent comme reçues dès leur annonce (la barre peut partir au-dessus de zéro). Repli
  sur `docker pull` sans progression avec des identifiants de registre ou si l'API ne répond pas ; une erreur du flux arrête
  le téléchargement sans nouvel essai. Vérifications d'empreinte, de signature, de SBOM et de révision inchangées, après le
  téléchargement des trois images. _(Session « Projet audit_suivi Coeur ».)_

- **Module « Vulnérabilités », lot V1 : produits surveillés** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  [cadrage](docs/unification/CADRAGE-MODULE-VULNERABILITES.md)). Nouveau module de droits `vulnerabilites`, désactivable, rangé
  parmi les modules métier : l'administrateur et le RSSI ont tous les droits, le contributeur lit et modifie, le lecteur lit,
  l'auditeur externe peut recevoir la lecture. Registre des produits surveillés **au niveau de l'organisation** (sans
  périmètre, comme les fournisseurs) : éditeur, produit, version, identifiant CPE 2.3 facultatif, famille (systèmes, réseau,
  messagerie, applications métier, postes de travail, web), criticité (faible, moyenne, élevée), responsable facultatif
  (personne, groupe ou fonction), fournisseur facultatif du registre de l'organisation (vérifié avec les droits de la personne),
  origine (`saisie` seule produite à ce stade). API `/api/vulnerabilites/produits` (lister avec filtre par famille, lire,
  créer, modifier et supprimer avec `If-Match`) ; doublon éditeur, produit et version refusé sans tenir compte de la casse ;
  journal `vulnerabilites.produit.cree`, `.modifie`, `.supprime`. Écran Risques > Vulnérabilités > « Produits surveillés »
  (liste, filtre par famille, ajout, modification, suppression), visible avec la lecture du module. Ni veille, ni connecteur,
  ni faille à ce stade (lots V2 et suivants). (session « Module surveillance vulnérabilités SMSI »)
- **Module « Intégrations », socle des connecteurs réseau et connecteur Tenable Security Center (test de connexion)**
  ([ADR 0076](docs/adr/0076-module-integrations.md), sous-ensemble des lots I1 et I4 ;
  [ADR 0100](docs/adr/0100-module-vulnerabilites.md), points 4 et 6). Nouveau module de droits `integrations`, non métier comme
  l'import et l'export, désactivable : `lire` (connecteurs, exécutions), `modifier` (lancer), `administrer` (créer, configurer,
  secrets) ; l'administrateur et le RSSI les reçoivent, les autres rôles prédéfinis non. Catalogue en code
  (`packages/shared/src/integrations.ts`) : par type, portée (`organisation` ou `smsi`), schéma de configuration, champs secrets,
  flux et **liste fermée des points d'accès de lecture**. Un seul type livré, `tenable` (portée organisation) : adresse
  `https://serveur` (port 443, adresses privées admises ; `http`, identifiants, chemins, paramètres et fragments refusés),
  autorité de certification interne facultative, délai ; clés d'accès et secrète. Secrets **en écriture seule**, scellés par le
  coffre (`secret:integration:<id>`), jamais renvoyés ni journalisés, supprimés si l'adresse ou l'autorité change ; noms masqués
  dans les journaux techniques. Activer un connecteur ouvre le flux « Tenable Security Center » (registre de l'ADR 0097) avec la
  validation explicite d'un administrateur ; désactiver le dernier connecteur du type, ou le module, le referme. **« Tester la
  connexion »** : l'API met la demande en file ; l'exécutant d'exploitation la réclame (`suivi integrations-claim`) et lance
  `scripts/integration-http.py` (bibliothèque standard, `python -I`, compte sans privilège, entrée standard seule, HTTPS avec
  certificat toujours vérifié et TLS 1.2 au minimum, aucune redirection suivie, réponse bornée), qui appelle `GET /rest/system`
  et ne rend **que la version** (`suivi integrations-finish`). Flux fermé ou module désactivé : rien n'est réclamé. Rubrique
  Pilotage > « Intégrations » : tuiles avec pictogramme neutre, configuration, secrets « défini / non défini », validation du
  flux, test, dernières exécutions, message si l'exécutant n'est pas vu. Journal `integration.*` sans secret. Ni lecture des
  failles ou des machines, ni planification, ni autre connecteur à ce stade. (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lots V2 et V3 : veille sur les sources publiques**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), points 3 à 5 et 12 ;
  [cadrage](docs/unification/CADRAGE-MODULE-VULNERABILITES.md)). Cinq sources en **liste fermée écrite dans le code**
  (`packages/shared/src/veille-vulnerabilites.ts`), jamais réglable dans l'interface : catalogue KEV de la CISA (fichier JSON),
  NVD (API CVE 2.0, **par fenêtre de dates de modification**, jamais par produit ni par mot-clé), EPSS du FIRST (score des seules
  failles déjà connues de la veille, jamais d'une liste tirée du parc), alertes et avis du CERT-FR (flux RSS de
  `cert.cyber.gouv.fr`, puis export JSON documenté de chaque avis nouveau pour ses identifiants CVE) et du CERT Santé (flux RSS).
  L'API ne joint aucune source : elle inscrit une collecte, l'exécutant d'exploitation la réclame (`suivi veille-claim`), lance
  `scripts/veille-vulnerabilites.py` (bibliothèque standard, `python -I`, compte sans privilège, GET seulement, HTTPS avec
  certificat toujours vérifié et TLS 1.2 au minimum, aucune redirection suivie, hôtes et chemins de la liste fermée comparés au
  registre par un test, réponses et éléments bornés) et rapporte des **champs structurés** par lots de 500 au plus
  (`suivi veille-lot`, 40 lots par collecte), validés un à un par zod, puis le bilan (`suivi veille-finish`). Les avis sont des
  données, pas des consignes : identifiants contrôlés (CVE, `CERTFR-AAAA-ALE|AVI-NNN`, numéro du CERT Santé) et écartés sinon,
  titres et résumés débarrassés de tout balisage et des caractères de contrôle ou invisibles, bornés ; adresse gardée seulement
  en https sur l'hôte de la source ; RSS refusé s'il déclare un type de document ou une entité, profondeur et nombre d'éléments
  bornés. Rangement sans doublon (une collecte rejouée met à jour). Flux « Veille sur les vulnérabilités » au registre de
  l'ADR 0097 (cinq destinations TCP 443, porteur exécutant, ce qui sort : l'adresse IP du serveur et des demandes de lecture),
  fermé par défaut, ouvert par « Activer la veille » avec validation explicite d'un administrateur, refermé par la désactivation
  du module ; la route commune refuse désormais d'ouvrir le flux d'un module désactivé. Planification par le tic de l'API : une
  collecte par source et par jour (Europe/Paris) au plus, créneau consommé avant l'inscription (aucun rejeu après une panne),
  EPSS après les quatre autres ; « Collecter maintenant » (`vulnerabilites:administrer`, quatre demandes par heure, une source
  demandée depuis moins de quinze minutes n'est pas redemandée). API `/api/vulnerabilites/veille/etat`, `/avis` et `/failles`
  (`vulnerabilites:lire`, paginés, recherche par CVE, éditeur, produit, nom ou titre), `/collectes` ; journal
  `vulnerabilites.veille.collecte.*` sans contenu de source. Écran Risques > Vulnérabilités > « Veille » : état des sources
  (dernière collecte réussie, erreur, retard au-delà de 36 heures), activation avec destinations et ce qui sort, failles
  exploitées récentes (action exigée, échéance), alertes et avis récents, recherche ; textes des sources tels quels, en texte
  simple ; lien d'avis dans un nouvel onglet sans référent. Ni rapprochement avec les produits surveillés, ni priorité, ni
  alerte à ce stade (lots V4 et suivants). (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot V5 : failles et machines de Tenable Security Center**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), points 6, 14 et 15, décisions V13, V15, V18 et V19 ;
  [cadrage, §5 bis](docs/unification/CADRAGE-MODULE-VULNERABILITES.md)). Opération **« Synchroniser »** du connecteur Tenable :
  une par jour et par instance active (tic de l'API, créneau consommé avant l'inscription, rien si le module Intégrations, le
  module Vulnérabilités ou le flux est fermé), plus « Synchroniser maintenant » (`integrations:modifier`, six demandes par heure,
  pas deux fois en quinze minutes). Le script isolé lit `POST /rest/analysis` (vue `vulndetails`, source cumulative, filtre de
  gravité réglé sur l'instance, critiques et élevées par défaut) par pages de 200, borné à 100 pages, 20 000 détections et huit
  minutes, puis l'**inventaire** `GET /rest/hosts` (paramètres `limit` et `offset` seulement ; accès annoncé expérimental : son
  échec n'empêche pas la synchronisation des failles et s'affiche). Seuls des champs listés sortent du script, jamais
  `pluginText` ; score EPSS de Tenable (pourcentage) ramené entre 0 et 1 ; textes nettoyés et bornés, lien « voir aussi » en
  https seulement. L'exécutant rapporte par lots de 500 (`suivi integrations-lot`, 200 lots au plus), validés un à un par zod.
  Migration `075` : machines (identifiant dans Tenable ou couple adresse et nom, rôle front, back ou base de données, périmètre
  facultatif, indice d'exposition, criticité de l'actif), constats par contrôle (gravité, CVSS v3, VPR, EPSS, exploit, dates,
  fin de support, correctif), CVE, détections (port, protocole, atténuée, risque accepté ou requalifié). Rien n'est supprimé :
  une détection qui n'est plus vue n'est plus comptée qu'après une synchronisation complète ; une synchronisation interrompue,
  incomplète ou au bilan incohérent ne fait rien disparaître. Constat sans CVE signalé « non maintenu » (V18) ; « exploitée »
  par jointure avec le catalogue KEV de la veille, « exploitable » d'après Tenable ; aucun calcul de priorité. **Lecture par
  périmètre** : une machine se lit à travers les droits de son périmètre (pyramide des ADR 0092 et 0095), sans périmètre avec
  `vulnerabilites:administrer` seulement ; un constat ne compte que les machines lisibles et n'apparaît pas sans elles. Rôle et
  périmètre : une machine (`If-Match`) ou en masse (200 au plus, version de chaque machine, tout ou rien), avec
  `vulnerabilites:modifier`, l'écriture sur le périmètre actuel et visé ; retirer le périmètre demande
  `vulnerabilites:administrer`. API `/api/vulnerabilites/constats`, `/constats/:id`, `/machines`, `/machines/:id`,
  `/machines/affectation`, `/perimetres`, `/synchronisation` ; `/api/integrations/instances/:id/synchroniser`. Journal
  `vulnerabilites.synchronisation.terminee`, `vulnerabilites.machine.modifiee`, `vulnerabilites.machines.affectees` : identifiants
  et nombres seulement, jamais un nom ni une adresse de machine. Écrans Risques > Vulnérabilités > « Failles détectées » (par
  faille ou par machine, recherche par CVE, numéro ou nom du contrôle, filtres, fiche avec CVE, vecteur CVSS et correctif en
  anglais tels quels, machines par rôle) et « Machines » (recherche, filtres par rôle et périmètre, constats par gravité,
  bandeau des machines sans rôle, affectation en masse) ; tuile Tenable : gravités, « Synchroniser maintenant », dernier
  résultat. Ces données ne partent nulle part ailleurs (ni assistant, ni notification, ni export). **Port de Tenable réglable**
  (décision du RSSI du 16/11/2026) : adresse `https://serveur:port` admise (1 à 65535, 443 par défaut), le flux et sa
  validation suivent le port réglé, le changer efface les clés. **Droits par défaut resserrés** (réglage prudent, à confirmer
  par le RSSI) : `vulnerabilites` sort des modules métier ; administrateur et RSSI seulement, un rôle personnalisé peut
  l'accorder ; il n'ouvre ni l'accueil, ni les écrans muraux, ni les routes communes « métier ». (session « Module surveillance
  vulnérabilités SMSI »)
- **Mandataire sortant (proxy) de l'établissement, lot P1 : réglage et veille des vulnérabilités**
  ([ADR 0101](docs/adr/0101-mandataire-sortant.md), décisions M1 à M4). Réglage unique de la configuration système, réservé à
  `administration:administrer`, inactif par défaut : adresse `http://hôte:port` (nom ou adresse IP, IPv6 entre crochets,
  adresses privées admises, port obligatoire de 1 à 65535 ; identifiant dans l'adresse, chemin, paramètre, fragment et
  `https://` refusés), identifiant facultatif, mot de passe facultatif, autorité de certification de l'établissement facultative
  (PEM). Schéma partagé (`packages/shared/src/mandataire.ts`). API `/api/admin/mandataire` (lecture, enregistrement avec
  `If-Match`) et `/api/admin/mandataire/mot-de-passe` (définir, retirer). Rangé dans la table `settings` (`systeme:mandataire`) ;
  **mot de passe en écriture seule**, scellé par le coffre (`secret:mandataire`), jamais renvoyé ni journalisé, seulement
  « défini » ou « non défini » ; **changer l'adresse ou l'identifiant l'efface** (`systeme.mandataire.mot_de_passe_efface`).
  Journal `systeme.mandataire.*` sans secret ni certificat entier ; `motDePasse` et `Proxy-Authorization` masqués dans les
  journaux techniques. Les paramètres ne sont remis à l'exécutant qu'avec la réclamation d'une collecte de la veille, et
  seulement si le mandataire est actif (réglage illisible : collecte close, jamais faite en direct) ; l'exécutant les passe au
  script par l'entrée standard seule. `scripts/veille-vulnerabilites.py` ouvre alors un **tunnel `CONNECT`** vers l'hôte de la
  liste fermée, envoie `Proxy-Authorization: Basic` **au mandataire seulement**, puis négocie TLS jusqu'à la source, certificat
  et nom toujours vérifiés ; l'autorité fournie est ajoutée au magasin du système pour ces seules connexions (mandataire qui
  inspecte le trafic). Erreurs expliquées sur une ligne : mandataire injoignable, tunnel refusé, authentification refusée
  (407, authentification simple seulement : ni NTLM ni Kerberos), certificat refusé (avec l'indication de fournir l'autorité).
  Sans mandataire, comportement inchangé ; liste fermée, GET seul, aucune redirection et bornes inchangés. **Le connecteur
  interne (Tenable) n'emprunte jamais le mandataire**, par construction : aucun paramètre ne lui est remis, son script n'en lit
  aucun. Mandataire actif : la validation du flux de la veille, l'écran « Veille » et le résumé des flux disent que les demandes
  passent par le mandataire (destinations inchangées) et le pare-feu à autoriser devient la sortie vers le mandataire, sur le
  port réglé. Carte Configuration système > « Mandataire sortant » : flux qui l'utilisent (veille), en accès direct par
  construction (Tenable, courriel), pas encore pris en charge (assistant, mises à jour, antivirus, ACME) ; avertissement sur
  l'inspection du trafic ; article d'aide. (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot V4a : rapprochement par version, produits reliés aux machines, priorité et rang**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), points 8, 9 et 16, décisions V20 et V21). **Version obligatoire**
  d'un produit surveillé (schéma partagé, API, écran ; contrainte de base `NOT VALID`). **Veille NVD étendue** : le script garde,
  par CVE, les produits touchés tirés du seul champ `configurations` (partie, éditeur et produit du CPE, version exacte, bornes
  `versionStart…`/`versionEnd…`, drapeau « vulnérable »), vingt au plus, les vulnérables d'abord, avec un drapeau
  « produits tronqués » ; une borne illisible ou une mise à jour précisée retire la plage (jamais d'exclusion à tort) ; lot de
  l'exécutant porté à 16 Mo. **Comparaison de versions sûre** (`packages/shared`) : segments numériques séparés par des points,
  préfixe « v » toléré ; toute autre forme rend « incertain ». **Rapprochement** recalculé après chaque collecte NVD réussie et
  à chaque création ou modification d'un produit, déterministe : par identifiant CPE (éditeur et produit exacts), **rattachée
  d'office** si la version déclarée est dans une plage publiée, **écartée** si elle est hors de toutes ; **proposée** sinon (nom
  seulement, aucune plage publiée, version non comparable, liste des produits touchés incomplète), avec la position de la
  version. Décision « confirmer » ou « rejeter » avec note (`vulnerabilites:modifier`, `If-Match`) ; un rejet n'est pas reproposé
  tant que ni le produit ni les données de la CVE n'ont changé ; une confirmation tient jusqu'au changement de version.
  **Suggestions d'identifiant CPE** tirées des couples éditeur et produit déjà rangés par la veille (aucun appel réseau).
  **Produit relié à la main aux machines** (V20) : `vulnerabilites:modifier` et machine lisible par son périmètre (une machine
  non lisible répond comme inconnue), `If-Match` sur la fiche du produit, depuis la fiche du produit ou de la machine ; une CVE
  rattachée apparaît sur chaque machine reliée avec la mention **« déclaré »**, compte dans ses compteurs et son rang, et n'est
  comptée qu'une fois, comme détectée, si Tenable la détecte aussi. **Priorité P1 à P4** calculée par une fonction pure
  (exploitation avérée par le catalogue KEV ou une alerte du CERT-FR, présence détectée, déclarée ou à confirmer, gravité, score
  EPSS, exploit disponible), avec les faits qui la fondent, appliquée aux constats de Tenable et aux failles déclarées ; seuil
  EPSS réglable (`vulnerabilites:administrer`, `If-Match`, réglage `vulnerabilites:priorite` de la table `settings`).
  **Rang d'une machine** (exploitation avérée, puis rôle, puis critiques, puis élevées) calculé sur les seules machines lisibles,
  avec ses faits ; liste des machines rangée par défaut de la plus critique à la moins critique. API `/produits/:id/fiche`,
  `/produits/:id/machines`, `/machines/:id/produits`, `/identites-cpe`, `/rapprochements/:id/decision`, `/declarees`,
  `/priorite/reglage` ; filtre `priorite` sur `/constats`. Journal `vulnerabilites.rapprochement.recalcule`, `.confirme`,
  `.rejete`, `vulnerabilites.produit.machine_reliee`, `.machine_deliee`, `vulnerabilites.priorite.reglage_modifie`, sans nom ni
  adresse de machine. Écrans : fiche du produit (machines reliées, CVE rattachées, écartées, propositions à décider), colonne et
  filtre de priorité et failles déclarées dans « Failles détectées », rang et fiche de machine dans « Machines », écran « Seuils
  de priorité ». Rien ne part vers l'assistant, aucune notification, aucun export. (session « Module surveillance
  vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot V4b : suivi d'une faille, lien avec une action, proposition « corrigée »**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), point 10). **États de suivi** d'un constat de Tenable et d'une faille
  déclarée : nouvelle (état initial), à traiter, en cours, corrigée, risque accepté, non concernée. Changement d'état par une
  personne (`vulnerabilites:modifier`, `If-Match` sur la version du suivi) qui **lit toutes les machines touchées** par la faille
  (sinon refus explicite : la décision vaut pour toute l'organisation) ; **note obligatoire** pour « risque accepté » et « non
  concernée », **date de revue** facultative d'un risque accepté (jamais passée). **Historique** de chaque changement (ancien et
  nouvel état, auteur, date, note), en ajout seul, protégé par déclencheurs comme les autres décisions immuables, écrit dans la
  même transaction que l'état courant. **Lien avec une action du registre existant** : « Créer une action » ouvre un formulaire
  prérempli (nom du contrôle, ou CVE et produit ; correctif de Tenable ou action exigée du catalogue KEV en anglais, tels quels ;
  aucun nom de machine), la personne choisit un périmètre où elle écrit ; l'action est créée par le service du registre, **sous
  son identité et avec ses droits** (droit de modifier les actions, module actif, écriture sur le périmètre ; sinon rien n'est
  créé), avec la justification « Créée depuis le module Vulnérabilités (…) », sans nom ni adresse de machine. « Relier une
  action » existante que la personne peut lire, « Délier » ; plusieurs actions possibles ; la fiche n'affiche l'état que des
  actions lisibles. Créer ou relier une action fait passer une faille « nouvelle » à « à traiter » ; **la clôture d'une action
  ne change jamais l'état de la faille**. **Proposition « corrigée »** : après une synchronisation **complète** seulement, un
  constat qui n'est plus présent sur aucune machine est marqué « corrigé selon Tenable, à confirmer » (filtre « À clore ») ;
  une faille déclarée qui n'est plus rattachée (version du produit changée) aussi. Une personne confirme (« corrigée ») ou
  refuse avec une note (l'état reste). Une faille corrigée qui réapparaît repasse « à traiter », avec une entrée « réapparue »
  du système ; rien n'est jamais passé à « corrigée » sans une personne. **Listes** : colonne et filtre « Suivi » dans « Failles
  détectées » et dans les failles déclarées (par défaut les failles encore à traiter ; un état ; « à clore » ; « tous ») ; une
  date de revue dépassée est signalée sans changement d'état ; les failles corrigées, au risque accepté ou non concernées sortent
  des compteurs et du rang des machines, leur priorité reste calculée sur les faits. Fiche d'une faille déclarée (description
  de NVD, action exigée du catalogue KEV, machines reliées lisibles). API `/declarees/:id`, `/suivis/:nature/:id`,
  `…/etat`, `…/refus`, `…/actions`, `…/liens`, `…/liens/:actionId` ; filtre `etat` sur `/constats` et `/declarees`. Journal
  `vulnerabilites.suivi.etat_modifie`, `.proposition_refusee`, `.action_creee`, `.action_reliee`, `.action_deliee`,
  `.synchronisation`, `.rapprochement` : identifiants et états, sans note, sans nom ni adresse de machine. Rien ne part vers
  l'assistant, aucune notification, aucun export. (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot V4c : plusieurs sources, la source en avance prime ; mentions du CERT Santé ; valeur la plus
  sévère ; annulation d'une décision de rapprochement** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), décisions V23,
  V24, V26 et V27). **Fiches du CERT Santé** : après son flux RSS, le script de veille lit, sur le même hôte et à un chemin à
  motif strict (`/alertes/<adresse>`, ajouté à la liste fermée du script et du registre partagé), la page de chaque publication
  nouvelle ou dont le titre a changé (« | modifié le … »), ou lue il y a plus de sept jours, qui cite une CVE : 30 pages au plus
  par collecte, une seconde entre deux lectures, 512 Kio par page, durée bornée ; `GET` seul, aucune redirection suivie,
  mandataire de l'établissement emprunté comme pour les autres lectures. La page est analysée par `html.parser` de la
  bibliothèque standard, sans rien exécuter ni suivre ; seules des mentions structurées en sont tirées (texte exact d'un nœud
  suivi de sa valeur dans le même bloc, hors commentaires, attributs et scripts ; **aucune recherche de mot-clé**) : faille
  activement exploitée, correctif, contournement (oui, non), preuve de concept (disponible, indisponible), score CVSS v3.1 ;
  absente, d'une forme imprévue ou contradictoire, une mention vaut « non renseignée », jamais « non ». Produit cité tiré du
  titre (« Produit - CVE-… »). **Une faille est suivie dès qu'une source la publie (V26)** : chaque fait reste rangé avec sa
  source et sa date ; NVD complète sans rien effacer ; la veille montre les sources qui ont publié une CVE, la première d'abord.
  **Exploitation avérée** dès qu'une source le dit : catalogue KEV, alerte du CERT-FR, ou « activement exploitée : Oui » du CERT
  Santé (V23) ; **« exploitable »** selon Tenable ou une preuve de concept disponible selon le CERT Santé ; la priorité, le rang
  des machines et les filtres « exploitation avérée » et « exploitables » les prennent toutes ; les écrans citent les sources
  avec la date de la première. **Valeur la plus sévère (V27)** : gravité, score CVSS (NVD, Tenable, CERT Santé) et score EPSS
  (veille, Tenable) gardés par source ; la priorité retient la plus sévère ; la fiche montre les valeurs par source. **CVE
  publiée par le CERT Santé avant NVD** : rapprochée par le nom (produit cité, normalisé, comparé au nom du produit surveillé ou
  à « éditeur nom »), toujours **proposée** avec le motif « Publiée par le CERT Santé, pas encore par NVD » ; quand NVD publie les
  produits touchés, la règle par version s'applique, sans écraser une décision à données égales. **Annuler une décision (V24)** :
  une confirmation ou un rejet s'annule (`vulnerabilites:modifier`, `If-Match`, note facultative) ; le rapprochement redevient à
  décider ou prend le statut que la règle lui donne ; l'annulation est affichée (auteur, date, note) ; le suivi réagit comme à
  tout changement de rattachement (une confirmation rétablie retire aussi la proposition « corrigée »). API
  `POST /api/vulnerabilites/rapprochements/:id/annulation` ; état de la lecture des fiches dans `/veille/etat`. Journal
  `vulnerabilites.rapprochement.annule` (décision annulée et son auteur, statut obtenu, note). Écrans : « Ce que disent les
  sources » dans les fiches, marques dans les listes, bouton « Annuler la décision », mentions du CERT Santé telles quelles et
  état des fiches dans « Veille ». (session « Module surveillance vulnérabilités SMSI »)
- **Assistant RSSI branché sur le module Vulnérabilités : évaluer une CVE, actifs à traiter d'abord, plan d'action, avec
  repères anonymes ; contenu des actions (V30)** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), décisions V5, V14, V25,
  V28, V29 et V30 ; [ADR 0086](docs/adr/0086-assistant-rssi-integre.md)). **Service de lecture du module pour l'assistant**
  (`apps/api/src/vulnerabilites/assistant.ts`), appelé avec les droits de la personne, résultats bornés et déjà anonymisés.
  **Quatre outils**, offerts **en conversation seulement** (pas en ronde autonome dans ce lot), au profil « Mise en œuvre »
  seulement (constante de code), quand le module est actif et que la personne a `vulnerabilites:lire` ; sinon ils sont absents
  de la déclaration faite au modèle : `evaluer_cve` (identifiant contrôlé ; connue ou non de la veille ; faits par source avec
  leurs dates : publication, exploitation avérée, exploitable, gravités, scores CVSS et EPSS, valeurs retenues ; avis et alertes
  qui la citent, titre borné ; action exigée du catalogue KEV, mentions « correctif » et « contournement » du CERT Santé ;
  présence : constats de Tenable lisibles qui la portent avec numéro et nom du contrôle, correctif publié par Tenable, nombre de
  machines et repères des machines lisibles, produits surveillés rattachés, à décider ou écartés avec éditeur, produit, version
  et motif ; priorité calculée et ses faits ; état de suivi et nombre d'actions liées ; une CVE inconnue de la veille et absente
  de Tenable rend « inconnue de la plateforme »), `machines_prioritaires` (30 au plus, pour toute la portée lisible, une CVE ou
  un constat : repère, rang, faits du rang **sans le rôle**, compteurs par gravité, exploitées, exploitables, déclarées),
  `failles_prioritaires` (25 au plus, par priorité : faits, nombre de machines, état de suivi) et
  `proposer_action_vulnerabilite`. **Consigne** : réponse en quatre parties courtes (« Sommes-nous touchés », « Quoi faire »,
  « Actifs à traiter d'abord », « Plan d'action proposé »), en texte simple, sans rien calculer ni inventer, repères recopiés
  tels quels, aucun accès au web. **Repères** : chaque machine est remise au modèle sous la forme `M-001`, `M-002`…, attribuée
  par la plateforme pour la conversation, stable d'un tour à l'autre, jamais réattribuée, seulement à une machine que la
  personne lit (une machine non lisible n'a pas de repère et ne compte pas) ; la table de correspondance reste sur le serveur et
  disparaît avec la conversation. **Le texte du modèle est gardé avec ses repères** (l'historique repart chez le fournisseur à
  chaque tour) ; la route d'une conversation les remplace par les noms **à la lecture**, pour la personne qui regarde et selon
  ses droits ; un repère inconnu (inventé) n'est jamais remplacé et s'affiche « repère non reconnu ». **Masque de sortie** :
  avant chaque envoi au modèle, toute la demande (consigne, questions, réponses précédentes, résultats et arguments d'outils) est
  relue ; un nom complet ou un premier libellé de nom de machine, une adresse ou un identifiant de Tenable y devient le repère
  de la machine (machine lisible, en conversation) ou « [machine] ». **Propositions d'action** : l'assistant dépose une
  proposition sur une faille (constat ou faille déclarée), avec les repères des machines concernées, tous connus de la
  conversation (sinon refus) ; rien n'est écrit dans un registre ; 10 par conversation, 5 en attente par conversation, 30 en
  attente par personne ; une nouvelle proposition sur la même faille remplace celle en attente ; un rejet n'est pas redéposé
  à l'identique. Décision par la personne de la conversation (`assistant:modifier`, plus `vulnerabilites:modifier`, la lecture
  de toutes les machines touchées par la faille, le droit de modifier les actions et l'écriture sur le périmètre choisi) : elle
  choisit le périmètre, corrige au besoin l'intitulé, la description et l'échéance, puis confirme ou rejette. **À la
  confirmation, sur le serveur, les repères sont remplacés par les noms** (V29 ; jamais l'adresse), l'action est créée par le
  service du registre sous l'identité de la personne et liée à la faille (suivi du lot V4b) ; rien ne repart vers le modèle.
  **Contenu d'une action (V30)**, depuis la fiche d'une faille comme depuis une proposition : la description porte, après le
  texte de la personne, les **actifs touchés** : noms des machines touchées que la personne peut lire, rangées par rang (les 20
  premières, puis « et N autres » avec le renvoi à la faille ; une machine sans nom est comptée), et applications touchées
  (produit surveillé avec sa version, sinon nom du contrôle) ; le formulaire « Créer une action » montre ce bloc. Remplace le
  choix du lot V4b (action sans nom de machine). API `GET /api/assistant/vulnerabilites/propositions`,
  `POST /api/assistant/vulnerabilites/propositions/:id/decision` ; champ `actifsAction` du suivi, `segments` des messages.
  Journal `assistant.vulnerabilites.proposition_deposee`, `.proposition_decidee`, origine « assistant » dans
  `vulnerabilites.suivi.action_creee` ; outils et nombres dans `assistant.message` ; jamais un nom, une adresse ni un repère.
  Écrans : machines soulignées en pointillés avec leur repère en info-bulle dans le panneau de l'assistant, propositions dans
  « Pour vous » avec leur décision, bloc des actifs touchés dans le formulaire de la fiche ; aide « Vulnérabilités : demander à
  l'assistant RSSI ». Non vérifié : aucun modèle réel (faux transport seulement). (session « Module surveillance
  vulnérabilités SMSI »)
- **Mots à ne pas masquer par le masque des machines de l'assistant** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  décision V31). Le masque strict reste la règle : avant tout envoi au fournisseur du modèle, tout nom de machine de
  l'inventaire, toute adresse et tout identifiant de Tenable devient un repère ou « [machine] ». Quand une machine porte le
  nom d'une application (« dpi », « pacs », « web »), ce mot était masqué partout ; une **liste de mots à ne pas masquer**,
  tenue avec le droit `vulnerabilites:administrer`, lève ce contresens mot par mot : un mot de la liste qui apparaît **seul**
  (mot entier, ni « \\ » devant, ni « $ » derrière, ni point, tiret, tiret bas ou deux-points qui le relie à un autre mot)
  n'est plus masqué, quelle que soit la casse et quelle que soit la forme du nom qui en faisait une désignation (premier
  libellé, partie après « \\ », nom sans « $ », nom entier égal au mot). Le nom complet d'une machine
  (`dpi.exemple.invalid`), tout jeton plus long qui commence par le mot (`dpi:8443`), l'adresse et les identifiants restent
  toujours masqués. Un mot fait de 2 à 60 caractères, lettres et chiffres de toute écriture et tirets seulement (ni point, ni
  espace, ni « \\ », ni « : ») ; la forme d'un identifiant de Tenable et celle d'un repère sont refusées ; 200 mots au plus,
  doublons refusés sans tenir compte de la casse ; le masque ignore en plus tout mot qui serait l'adresse ou l'identifiant
  d'une machine. Réglage rangé dans `settings` (clé `vulnerabilites:masque`, version pour `If-Match`), **sans migration**,
  vide par défaut ; **un réglage illisible vaut liste vide** (masque strict). API `GET` et `PUT
  /api/vulnerabilites/masque/reglage` et `GET /api/vulnerabilites/masque/effet?mot=…`, toutes avec
  `vulnerabilites:administrer` : pour chaque mot, et pour un mot en cours de saisie, nombre de machines de l'inventaire dont
  il est le nom court ou le nom entier, avec le nom des seules machines que la personne peut lire (20 au plus ; les autres sont
  comptées). Journal `vulnerabilites.masque.reglage_modifie` (mots ajoutés et retirés, nombre de mots, version). La liste vaut
  pour les conversations et pour les rondes. Écran Risques > Vulnérabilités > « Mots à ne pas masquer » (visible avec le droit
  d'administrer le module) : avertissement, exemple, ajout et retrait, effet de chaque mot en clair ; aide « Vulnérabilités :
  mots à ne pas masquer par l'assistant ». (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot ALH1 : surface externe lue dans AlgoLightHouse**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum du 17/11/2026). Nouveau type de connecteur `algolighthouse` du
  module Intégrations (éditeur AlgoSecure, portée organisation), **en lecture seule** : adresse de l'espace
  `https://<espace>.algolighthouse.fr` seulement (domaine de l'éditeur écrit dans le code, port 443, pas d'autorité propre),
  délai, clé d'API en écriture seule (en-tête `X-API-Key`, scellée, masquée dans les journaux). Liste fermée de huit `GET` de la
  version 1 de l'API (`health`, `version`, `alerts`, `alerts/{uuid}`, `perimeters`, `targets/hosts`, `targets/domains`,
  `technologies`), sans paramètre de requête ; jamais `POST` ni `PUT` (commentaires, statut), jamais les adresses sans `/v1`,
  ni `/api/contacts` ni `/api/search` (prouvé par des tests sur un faux service). Flux propre au registre des flux,
  « AlgoLightHouse », fermé par défaut, ouvert à l'activation du connecteur après validation explicite, sans reprise de l'existant
  (`FLUX_SANS_REPRISE`) ; **sortie par le mandataire de l'établissement quand il est actif** (tunnel `CONNECT`, certificat de
  l'éditeur toujours vérifié, autorité de l'établissement ajoutée pour ces seules connexions), contrairement à Tenable, toujours
  direct : l'API ne joint le mandataire qu'aux types dont le flux l'utilise, l'exécutant ne le passe qu'à eux, et le script le
  refuse pour tout autre type. Le socle range désormais chaque opération par lots dans le récepteur de **son type**.
  « Tester la connexion » lit `health` puis `version` et ne garde que la version. « Synchroniser » (une par jour et par instance
  active, plus « Synchroniser maintenant ») lit périmètres, hôtes, domaines, alertes (les cinq types : service vulnérable,
  service exposé, défaut de configuration, fuite de données, typosquatting ; détail des 300 alertes les plus récemment modifiées
  pour le type, la criticité, la cible et les CVE) et technologies (versions, actifs, CVE avec score, EPSS, preuve de concept,
  exploitation) ; **liste blanche de champs** : description HTML, champ déprécié `data`, défauts, pièces jointes, commentaires
  et données sensibles des constats ne sont jamais lus. Aucune pagination documentée par l'éditeur : chaque liste est lue en une
  réponse bornée (16 Mio, 5 000 alertes, 10 000 hôtes, 10 000 domaines, 2 000 technologies, profondeur JSON), huit minutes au
  plus ; au-delà, synchronisation incomplète qui ne fait rien disparaître. Textes de l'éditeur gardés tels quels, nettoyés et
  bornés. Migration `080`. **Droits** : chaque élément hérite du périmètre de la plateforme relié à son périmètre AlgoLightHouse ;
  un périmètre non relié n'est visible qu'avec `vulnerabilites:administrer` ; une technologie se lit par ses actifs. Liaison
  des périmètres avec `vulnerabilites:administrer`, `If-Match` et l'écriture sur le périmètre actuel et le périmètre visé ;
  journal `vulnerabilites.surface.*` sans adresse ni domaine. API `/api/vulnerabilites/surface/{etat,alertes,actifs,technologies,perimetres}`.
  Écran Risques > Vulnérabilités > « Surface externe » (onglets Alertes, Actifs, Technologies et, pour l'administration du
  module, Périmètres) ; tuile du connecteur à pictogramme neutre ; aide. Ni priorité, ni rapprochement avec les produits
  surveillés, ni assistant, ni alerte à ce stade. (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot ALH2 : recommandations, priorité et assistant pour la surface externe**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum « lot ALH2 » ; décisions A à C du RSSI du 17/11/2026).
  **Recommandations de l'éditeur** : les défauts et résolutions d'une alerte (`defects` du détail déjà lu, aucun appel nouveau)
  sont lus en liste blanche (nom, description ; résolutions avec nom, description, facilité et gain), balises retirées et
  bornés, puis affichés dans la nouvelle **fiche d'une alerte** (`GET /api/vulnerabilites/surface/alertes/{id}`, ouverte par
  le titre), toujours comme texte, jamais comme HTML. **Priorité** : une CVE portée par un actif exposé est une faille présente
  chez nous (présence « Exposée sur Internet ») ; AlgoLightHouse devient une source de plus pour la grille commune
  (`is_exploited` = exploitation avérée, `has_poc` = exploitable, CVSS et EPSS : la valeur la plus sévère), pour ce que la
  personne peut lire, partout où la règle du « ou » s'applique (constats de Tenable, failles déclarées, veille, assistant,
  filtres et compteurs). Alertes et technologies affichent leur priorité et se trient par priorité (`?tri=priorite`) ; chaque
  CVE d'une technologie porte la sienne. **Veille** : « Vue sur la surface externe : n actifs exposés », avec un lien vers
  l'écran. **Produits surveillés** : chaque technologie est rapprochée des produits par la règle des failles (CPE, sinon nom),
  version comparée ; affiché sur la technologie et dans la fiche du produit (indication, sans décision). **Assistant** :
  `evaluer_cve` dit si la CVE est exposée sur Internet, sur combien d'actifs, avec quelles technologies, alertes et
  recommandations, et en tient compte dans la priorité ; chaque actif exposé n'est qu'un repère « E-001 » (remplacé par le
  domaine ou l'adresse à l'affichage, selon les droits) ; le masque de sortie couvre désormais les domaines (et leurs
  sous-domaines), adresses, FAI et numéros d'AS d'AlgoLightHouse, en conversation comme en ronde. Migration `081`. Aide mise
  à jour. (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot V4d : périmètre des machines Tenable relié par dépôt**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum « lot V4d » ; décision du RSSI du 17/11/2026 : par groupe
  entier, comme les périmètres AlgoLightHouse). Le groupe est le **dépôt de Tenable** (choix à confirmer par le RSSI), lu dans
  les résultats de l'analyse déjà reçus (identifiant et nom seulement, aucun appel nouveau). Onglet « Dépôts Tenable » de
  l'écran « Machines » (administration du module) pour relier chaque dépôt à un périmètre
  (`GET /api/vulnerabilites/depots`, `PUT /api/vulnerabilites/depots/{id}` : If-Match, écriture sur le périmètre actuel et
  visé, journal sans nom). Une machine prend le périmètre de son dépôt relié ; un périmètre indiqué à la main prime, et
  « Hérité du dépôt » (qui remplace « Retirer le périmètre ») le retire. Les droits de lecture, compteurs, priorité, fiches,
  assistant et masque suivent le périmètre effectif ; la liste dit « hérité du dépôt » ou « indiqué à la main ». Rôle
  inchangé, par machine. Migration `082`. Aide mise à jour. (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot ALH3 : actif exposé relié aux machines internes**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum « lot ALH3 » ; décision du RSSI du 17/11/2026). Premier maillon
  de la chaîne domaine → sous-domaine → hôte → service → machine interne : AlgoLightHouse ne rangeant pas les services à part,
  c'est **l'actif** (hôte ou domaine) qui est relié, à une ou plusieurs machines de Tenable (vingt au plus). Deux voies : relier
  à la main (et délier), ou confirmer une **proposition de la plateforme**, calculée à la fin de chaque synchronisation
  d'AlgoLightHouse ou de Tenable (même adresse IP, nom complet égal, ou nom court de la machine égal à la première étiquette du
  domaine) ; rien n'est relié sans une personne, un rejet n'est pas reproposé à données égales (cycle de vie du rapprochement
  des failles). Une liaison ne se voit qu'en lisant l'actif et la machine ; une machine illisible n'est ni nommée ni comptée
  (liaison signalée sans nom, proposition invisible) ; écrire exige `vulnerabilites:modifier`, l'écriture sur le périmètre de
  l'actif et sur le périmètre effectif de la machine, et If-Match ; journal sans nom, domaine, adresse ni note. Écran
  « Surface externe » : colonne et filtre « Machine interne », fiche d'un actif (confirmer, rejeter, relier avec recherche,
  délier) ; écran « Machines » : « Exposée sur Internet par … » dans la fiche. Sans effet sur la priorité ; l'assistant n'en
  reçoit rien. Migration `083`. Aide mise à jour. (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot ALH4 : carte « Lignes d'approche » de la surface externe**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum « lot ALH4 » ; carte retenue par le RSSI le 17/11/2026).
  Nouvel onglet « Carte », affiché en premier dans « Surface externe » : de l'Internet aux branches (par domaine parent ou par
  périmètre, défaut à confirmer), aux domaines, aux hôtes exposés, aux alertes ouvertes, puis, derrière le rempart, aux
  machines internes reliées. Route `GET /api/vulnerabilites/surface/carte` (lecture, déjà filtrée par les droits du lot ALH3,
  bornée, troncature signalée) ; mise en page par fonctions pures côté web. Branches sans alerte repliées en faisceaux chiffrés,
  « Tout replier », « Tout déplier » borné à 250 lignes ; filtres texte, criticité, « Branches en alerte seulement »,
  périmètre et type d'alerte ; chemin d'entrée critique (alerte ouverte en P1) en rouge pointillé animé jusqu'aux machines,
  typosquatting et fuites côté Internet, « à relier » pour qui peut modifier, machine illisible jamais nommée ; glisser,
  Ctrl + molette, boutons et clavier pour se déplacer et zoomer, vue d'ensemble ; clic sur un nœud : fiche existante de
  l'alerte, de l'actif ou de la machine. Dessin SVG sans style en ligne, animations coupées par le mouvement réduit. Pas de
  colonne « services » : AlgoLightHouse ne les range pas à part, l'alerte la plus haute de la ligne en tient lieu. Sans
  migration ni dépendance. Aide mise à jour. (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot ALH5 : une faille exposée qui mène à une machine interne vulnérable monte en priorité**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum « lot ALH5 » ; décision B du RSSI du 17/11/2026). Une alerte
  ouverte ou une technologie exposée (et ses CVE sur la surface externe) dont l'actif est relié, par une liaison **confirmée**,
  à une machine interne qui porte une faille présente en P1 ou P2 monte d'un cran (P4 → P3, P3 → P2, P2 → P1 ; P1 reste P1),
  avec le fait « Mène à une machine interne vulnérable », sans nom de machine. Jamais sur une proposition ; une faille close
  sur la machine ne compte pas. Règle dans la grille partagée ; la carte trace en chemin critique une alerte en P1 après
  majoration. Les failles des machines et la priorité d'une CVE dans la veille ou chez l'assistant ne sont pas majorées.
  (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot ALH5 : « Relier en masse » des actifs exposés aux machines internes**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum « lot ALH5 » ; décision C du RSSI du 17/11/2026, interprétation
  à confirmer). Onglet « Actifs » de « Surface externe », droit de modifier : motif des actifs (domaine ou adresse) et, en mode
  « un pour un », motif des machines, avec le seul joker `*` (sans distinction de casse, aucun autre métacaractère ni
  expression régulière) ; mode « tous vers une machine ». **Aperçu obligatoire** (paires, sans correspondance, correspondances
  multiples écartées, déjà reliées, au plafond, hors droits d'écriture ; 200 paires au plus, sinon refus avec le nombre) ;
  l'application ne relie que les paires de l'aperçu validé (empreinte), chacune revérifiée (droits de lecture et d'écriture sur
  les deux périmètres, version des liaisons de l'actif, vingt machines par actif) ; liaisons confirmées d'origine « en masse » ;
  une entrée de journal par opération (motifs, mode, nombres). Routes `POST /api/vulnerabilites/surface/liaisons/masse/apercu`
  et `POST /api/vulnerabilites/surface/liaisons/masse`. Migration `084`. Aide mise à jour.
  (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot ALH6 : colonne « Service » de la carte et services exposés des actifs**
  ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum « lot ALH6 » ; décision du RSSI du 17/11/2026). AlgoLightHouse
  ne publie pas la liste des ports ouverts d'un hôte : **seuls les services portés par une alerte sont connus**, lus dans
  `json_data` des fragments du détail déjà lu (types `port`, `vulnerable_component` et `subdomain`), en liste blanche (port,
  protocole, nom du service, produit, version, éditeur, CPE, ports d'un composant, cycle de vie de la version) ; jamais la
  bannière, l'état brut, le nom d'un sous-domaine, ni les autres types de fragment. Aucun appel réseau nouveau. Protocole non
  communiqué par l'éditeur : non renseigné, jamais « tcp » par défaut. Rangés par instance, actif, port et protocole et reliés
  aux alertes qui les portent ; un service n'est montré que tant qu'une alerte ouverte et présente le porte (seule une
  synchronisation complète le fait disparaître), sous les droits de lecture de l'actif ; aucun effet sur la priorité. Carte :
  colonne « Service » entre « IP publique » et « Alerte ouverte » (« 443/tcp · HTTPS » puis « nginx 1.18 » ; « port non
  communiqué » pour un actif en alerte sans port connu ; nombre de services connus dans les faisceaux) ; le filtre cherche aussi
  le port (« 443 », « 443/tcp ») et le produit. Onglet « Actifs » (colonne « Services connus »), fiche d'un actif (services et
  alertes lisibles qui les portent) et fiche d'une alerte. Migration `085`. Aide mise à jour.
  (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot V6 : alertes et fenêtre d'alerte critique** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  point 21 et addendum « lot V6 » ; décision du RSSI du 17/11/2026). Les alertes sont **décidées par la plateforme**, par règle
  (paquet partagé, fonctions pures), jamais par l'assistant ; aucun appel au modèle ni appel réseau. **Alerte critique** : une
  faille présente chez nous (détectée par Tenable, déclarée par un produit surveillé, exposée sur Internet) passe en **P1**
  (exploitation avérée et présence), majoration du lot ALH5 comprise ; **alerte simple** : une faille présente passe en **P2**
  (seuil à confirmer par le RSSI) ; rien pour P3 et P4. Évaluées à la fin de chaque collecte reçue de la veille, de chaque
  synchronisation de Tenable ou d'AlgoLightHouse (dans sa transaction, sous un point de sauvegarde : un échec est journalisé et
  ne fait pas échouer la synchronisation) et après les décisions qui changent les faits (produit, rapprochement, état de suivi,
  liaison d'un actif, seuil de priorité). Une alerte par faille (CVE, ou constat sans CVE) tant qu'elle n'est pas close : mise à
  jour sans rejeu, montée d'une alerte simple en critique notifiée une fois, **clôture automatique** avec son motif (plus
  présente, traitée, sous le seuil). **Fenêtre d'alerte critique** sur toutes les pages pour qui lit le module, tant que
  l'alerte n'est pas prise en compte : grande fenêtre rouge (maquette 07), bandes diagonales animées et onde du pictogramme,
  coupées par le mouvement réduit ; `role="alertdialog"`, focus piégé et rendu, Échap sans effet ; plusieurs alertes dans une
  seule fenêtre, la plus récente en tête. **Prise en compte par alerte**, pour tout le monde, avec `vulnerabilites:modifier`,
  `If-Match` et journal (`vulnerabilites.alerte.prise_en_compte`) ; « Plus tard », ou « Fermer pour cette session » en lecture
  seule (la fenêtre réapparaît à la connexion suivante). Onglet « Alertes » (liste, filtres par état et niveau, fiche, prise en
  compte) et rappel discret en tête des écrans du module. Priorité et existence de l'alerte pour tous ; nombres limités à ce que
  la personne lit (drapeau sans nombre pour le reste) ; **aucun nom** de machine, domaine, adresse ni périmètre dans l'API des
  alertes, la notification ou le courriel. **Notifications** par le module existant : types « Vulnérabilités : alerte
  critique » et « Vulnérabilités : alerte » (réglages par groupe, rôle et personne ; courriel si choisi et configuré : niveau,
  CVE, produit et lien seulement), aux personnes qui lisent le module ; vingt alertes simples notifiées au plus par évaluation ;
  listées dans « Mes rappels » avec un lien vers l'alerte. Temps réel : entité `vulnerabilites_alertes`. Module désactivé : rien
  n'est évalué, affiché ni notifié. Routes `GET /api/vulnerabilites/alertes`, `GET …/alertes/fenetre`, `GET …/alertes/{id}`,
  `POST …/alertes/{id}/prise-en-compte`. Migration `086`. Aide en ligne : article « Vulnérabilités : alertes et fenêtre
  d'alerte critique ». (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot PC1 : « Vue d'ensemble », poste de commandement** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  addendum « lot PC1 » ; demande du RSSI du 15/11/2026, chantier décidé le 18/11/2026, maquette `01-vue`). Nouvel écran
  d'accueil du module (Risques > Vulnérabilités, premier onglet, adresse `/vulnerabilites/vue` ; `/vulnerabilites` y mène
  désormais), dans le style de la page de mise à jour, en clair et en sombre : **niveau d'alerte de 1 (Veille) à 4 (Maximale)**
  calculé par la plateforme, le même pour tout le monde, avec sa phrase d'explication (règle proposée, à confirmer par le
  RSSI) ; **tuiles** menant chacune à la liste filtrée (exploitées et présentes, à traiter en P1 et P2, produits à confirmer,
  corrigées ce mois) ; **radar « Situation tactique »** en SVG dont chaque point est une faille suivie réelle (distance : la
  priorité ; secteur : la famille du produit surveillé rapproché, sinon « Non classé » ; taille : machines et actifs que la
  personne lit ; halo : exploitation avérée ; cercle vide : produit à confirmer), placement fixe, failles en trop d'une case
  regroupées en pastille chiffrée, étiquettes pour les seuls points les plus prioritaires, balayage tournant, clavier (flèches,
  Entrée) ; **cible prioritaire**, **journal** des traces existantes (collectes, synchronisations, alertes), tableau **« Cibles
  par priorité »** (équivalent accessible du radar, filtres « Toutes / Exploitées / Détectées / À confirmer »), **capteurs**
  (sources de veille et connecteurs, en deux listes) et **bandeau** quand une alerte critique est en cours. Animations coupées
  par le mouvement réduit et à l'impression. Route de lecture `GET /api/vulnerabilites/vue-ensemble` (`vulnerabilites:lire`),
  bornée (40 failles par case, totaux toujours rendus), sans écriture ni journal, sans migration ; aucun nom de machine, de
  domaine, d'adresse ni de périmètre. « Failles détectées » reprend les filtres de l'adresse (`?priorite=`, `?etat=`,
  `?exploite=oui`) et la veille la recherche (`?q=`). Aide en ligne : article « Vulnérabilités : vue d'ensemble ». (session
  « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot PC2 : écran « Machines », présentation « Parc »** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  addendum « lot PC2 » ; demandes du RSSI des 15 et 16/11/2026, maquettes `04-machines` et `04b-machines-grand-ecran`). À côté
  de la liste existante, une présentation **« Parc »** (bascule « Liste » ou « Parc » mémorisée dans les préférences de la
  personne) : une **tuile par machine** avec une icône d'ordinateur selon le rôle (poste web, serveur, base de données, point
  d'interrogation), son nom, son **rang** calculé par la plateforme, ses failles présentes **critiques, élevées, moyennes et
  faibles** et sa **priorité la plus haute** en couleur et en toutes lettres (P1 à P4) ; quatre **zones** « Front »,
  « Back applicatif », « Base de données » et « Rôle non indiqué », chacune dans l'ordre du rang, séparées par des **murs à
  bandes diagonales animées** (rouge entre le front et le back, violet entre le back et les bases ; animation coupée par le
  mouvement réduit et à l'impression). **Marques** sur les tuiles, dans la liste (nouvelle colonne « Priorité et marques ») et
  dans la légende : avertissement **« Zero-day : exploitation avérée »** (faille présente dont l'exploitation est avérée,
  définition du lot V6) et éclair **« Exploitable »** (code d'exploitation disponible, sans exploitation avérée). Échelle
  **« Réduit »** (les 5 plus prioritaires par zone, 8 sans rôle, tuile « et n autres » qui déplie la zone) ou **« Grand
  écran »** (tout le parc en tuiles denses). Filtres conservés ; clic ou Entrée sur une tuile : fiche de la machine ; nom
  accessible complet par tuile. Route de lecture `GET /api/vulnerabilites/machines/parc` (`vulnerabilites:lire`) : machines
  lisibles seulement, 250 au plus par zone (totaux rendus), nombre de requêtes fixe (12 au plus), sans écriture ni journal ;
  `GET /api/vulnerabilites/machines` rend aussi les marques de chaque machine. Sans migration. Aide en ligne : article
  « Vulnérabilités : failles détectées et machines ». (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot PC3 : onglet « Périmètres »** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum
  « lot PC3 » ; demande du RSSI du 15/11/2026, maquette `05-perimetre`). Nouvel onglet après « Machines » : une **carte par
  périmètre** que la personne lit (machines lues, priorité la plus haute en couleur et en toutes lettres, failles présentes
  critiques, élevées, moyennes et faibles comptées une fois par périmètre, nombre de machines « zero-day » et « exploitables »,
  actifs exposés sur Internet rattachés par les périmètres AlgoLightHouse reliés), du plus critique au moins critique, plus une
  carte **« Sans périmètre »** pour qui administre le module. Clic ou Entrée sur une carte : **détail** à une adresse
  partageable (`?perimetre=`), avec chiffres clés, bandeau quand une machine de première ligne porte une faille à exploitation
  avérée, et les machines **« Par ligne »** (front, back applicatif, base de données, rôle non indiqué, séparés par les murs du
  parc) ou en **« Vue globale »** (toutes ensemble dans l'ordre du rang) : mêmes tuiles, mêmes marques et même fiche que
  l'écran « Machines ». Une machine reliée par une **liaison confirmée** à un actif exposé lisible porte la mention « Exposée
  sur Internet », avec la liste des actifs ; rien d'un actif illisible. Aucun trait entre machines (le lien front → back →
  base n'existe pas en données). Dans la liste des machines, le nom du périmètre ouvre son détail. Routes de lecture
  `GET /api/vulnerabilites/machines/perimetres` et `…/perimetres/{id}` (`vulnerabilites:lire`) : nombre de requêtes fixe
  (16 et 17 au plus), 250 machines au plus par ligne, périmètre illisible traité comme inconnu (404), sans écriture ni journal.
  Sans migration ; rien de nouveau chez l'assistant. Aide en ligne : article « Vulnérabilités : vue par périmètre ». (session
  « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot PC4 : fiche de faille illustrée** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  addendum « lot PC4 » ; demande du RSSI du 15/11/2026, maquette `02-fiche`). Une seule présentation, placée en tête des fiches
  existantes (faille détectée par Tenable, faille déclarée, CVE de la veille, ouverte désormais depuis la veille, alerte
  d'AlgoLightHouse) : **en-tête** (priorité et faits, les mêmes pour tous, marques « Zero-day : exploitation avérée » et
  « Exploitable », lien vers l'alerte ouverte, machines et actifs exposés que la personne lit, drapeau sans nombre pour le
  reste) ; **« Vecteur d'attaque, en clair »** : vecteur CVSS v3.0, v3.1 ou v4.0 traduit par une table fixe, une icône et deux
  libellés par métrique (terme exact, par exemple « Vecteur d'accès : réseau », et traduction), effets sur la confidentialité,
  l'intégrité et la disponibilité (et sur les systèmes en aval en v4.0), phrase en clair, vecteur brut et sa version ; quand NVD
  et Tenable diffèrent, le vecteur au score le plus sévère parle (règle des sources), les autres sont montrés ; **schéma SVG**
  composé à partir du vecteur et de la présence lue, nommé en une phrase, avec son équivalent texte ; vecteur absent ou mal
  formé : « vecteur non communiqué », sans traduction ni schéma ; **« Recommandations des sources »**, chaque source à part et
  en texte tel quel (action exigée du catalogue KEV, correctif de Tenable en anglais, versions touchées selon NVD, mentions du
  CERT Santé, avis du CERT-FR et du CERT Santé, recommandations de l'éditeur d'AlgoLightHouse pour les alertes lisibles) ; rien
  n'est rédigé par l'assistant. Route de lecture `GET /api/vulnerabilites/fiches/{nature}/{id}` (`vulnerabilites:lire`, sans
  écriture ni journal ; constat, faille déclarée et alerte illisibles traités comme inconnus). Vecteurs déjà rangés par la
  veille et Tenable : **sans migration**, sans appel réseau ni champ nouveau. Aide en ligne : article « Vulnérabilités :
  failles détectées et machines ». (session « Module surveillance vulnérabilités SMSI »)

### Modifié

- **Assistant RSSI : activation simplifiée** ([ADR 0086](docs/adr/0086-assistant-rssi-integre.md)) : l'écran de réglages tient en quatre gestes (activer, choisir le
  fournisseur, saisir la clé, choisir le niveau d'habilitation) et un seul bouton « Enregistrer », qui scelle aussi la clé. Trois
  fournisseurs sont préenregistrés (Mistral AI, OpenAI, Anthropic) avec leur adresse et leurs modèles ; « Personnalisé » garde la
  saisie libre d'une API compatible. Le niveau d'habilitation s'applique aux deux profils. Budget, profils, périmètres, rondes
  et autonomie gardent leurs valeurs par défaut sous « Réglages avancés ». La validation de l'ouverture du flux (ADR 0097) est conservée à la première activation. L'appel est adapté aux écarts connus d'OpenAI et
  d'Anthropic (température, plafond de sortie) ; **seul Mistral a été essayé avec un modèle réel**.
  _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_

- **Ergonomie sur grand écran : en-tête compact et boîte d'outils commune** (demande du RSSI pour la 7.3.0, modèle validé le
  16/11/2026 ; relevé : [docs/refonte-neon/RELEVE-ECRAN-1920.md](docs/refonte-neon/RELEVE-ECRAN-1920.md)). Les données
  arrivent plus haut à l'écran : titre de page compact, d'une seule taille partout, avec la petite liste « Périmètre affiché »
  sur la même ligne ; la phrase générique de description est retirée et les explications longues sont repliées sous « À
  propos de cette page » ; marge haute réduite sous la barre du haut. Toutes les listes partagent une même boîte d'outils bleu
  nuit : vues, recherche (raccourci « / », parcourue par une lueur violette qui fait le tour du champ) et entonnoir « Filtres
  avancés » ; l'ajout est au bout de la ligne. La bande de champs de filtre pleine largeur disparaît : État, Responsable,
  Échéance et les autres critères qui ont leur colonne se filtrent en cliquant sur le titre de la colonne, les autres sont
  dans les filtres avancés, et les pastilles des critères actifs restent sous la barre. Écrans concernés : plan d'actions et
  tâches récurrentes, registre commun du Pilotage, registres, fournisseurs, critères fournisseurs, processus, parties
  intéressées, bibliothèque, objectifs, risques, cartographie des risques, couverture et organisation de l'audit, documents et
  liens, parcours ISO. La lueur n'anime que la rotation, s'arrête avec le mouvement réduit, l'impression, les couleurs
  forcées et l'onglet masqué (ADR 0099). En mode clair, le fond de page est blanc (il était gris) et la boîte d'outils se fond dans le fond, sans fond ni cadre, le champ de recherche gardant son contour violet et sa lueur. Un champ « Rechercher une page du menu » s'ajoute sous le logo, dans le menu : il trouve une page par son nom ou sa famille (accents ignorés), Ctrl K (ou Cmd K) y place le curseur, les flèches parcourent les pages trouvées et Entrée ouvre la page. Aucune migration, aucune
  API ; noms accessibles des champs conservés.
  _(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

- **Module « Vulnérabilités », lot V6b : réglages des alertes** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md), addendum
  « lot V6b » ; décisions du RSSI du 18/11/2026, qui remplacent les choix provisoires du lot V6). **Seuil** : l'alerte critique
  reste celle d'une faille présente en P1 ; l'**alerte simple** ne s'ouvre plus que pour une faille en **P2 exploitable**
  (une source dit qu'un code d'exploitation ou une preuve de concept existe : Tenable, CERT Santé, AlgoLightHouse) **et
  exposée directement sur Internet** (présence « exposée » : actif vu par AlgoLightHouse) ; une faille P2 présente seulement
  sur des machines internes, même reliées à un actif exposé, n'en ouvre plus ; une alerte simple ouverte qui ne satisfait plus
  la règle se clôt d'elle-même, motif « sous le seuil » (libellé précisé) ; rien pour P3 et P4. **Prise en compte** réservée
  au **rôle « RSSI »** de la plateforme (directement ou par un groupe) : le serveur répond 403 à tout autre compte, y compris
  avec le droit de modifier ou d'administrer le module et y compris le rôle Administrateur ; la fenêtre et l'onglet
  « Alertes » n'offrent « Pris en compte » qu'au RSSI et disent « Seul le RSSI peut prendre en compte une alerte » ; les
  autres personnes ferment la fenêtre pour leur session. **Notifications** : chaque alerte critique garde la sienne ; les
  alertes simples ouvertes par une même évaluation donnent **une seule notification de résumé** (« n nouvelles alertes »,
  type « Vulnérabilités : alerte », lien vers l'onglet « Alertes » filtré sur les alertes simples ouvertes), aucune quand il
  n'y en a pas ; le plafond de vingt notifications par évaluation disparaît. Toujours aucun nom de machine, de domaine,
  d'adresse ni de périmètre. L'onglet « Alertes » reprend les filtres de l'adresse (`?niveau=`, `?etat=`). Aide en ligne mise
  à jour. (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot ALH5 : la priorité est la même pour tout le monde** ([ADR 0100](docs/adr/0100-module-vulnerabilites.md),
  addendum « lot ALH5 » ; décision A du RSSI du 17/11/2026, qui remplace le choix n° 1 du lot ALH2). La priorité d'une CVE,
  d'une faille, d'une alerte, d'une technologie, le rang d'une machine et les filtres et compteurs « exploitée » et
  « exploitable » se calculent sur tous les faits connus de la plateforme (AlgoLightHouse compris), sans tenir compte des droits
  de lecture. Les noms et le détail (domaines, adresses, machines, périmètres, versions détaillées, nombre d'actifs touchés,
  liens) restent limités à ce que la personne lit : elle peut voir « P1 : exploitée et exposée sur Internet » sans voir sur
  quel actif ; la veille et l'assistant disent une exposition hors de ses droits sans nom ni nombre. Carte : le regroupement
  par domaine parent est confirmé (mention « à confirmer » retirée). (session « Module surveillance vulnérabilités SMSI »)
- **Module « Vulnérabilités », lot ALH6 : carte « Lignes d'approche » plus lisible.** Les libellés du typosquatting et des
  fuites de données, côté Internet, ne sont plus croisés par les traits (ceux-ci descendent vers les branches à droite de la
  colonne) ni tronqués (trois lignes au plus, coupées après un point, un tiret ou une espace) ; les traits d'une branche vers
  ses lignes passent sous les noms de domaine ; une adresse IPv6 longue tient sur deux lignes ; en-têtes de colonnes et
  libellés des alertes ne se chevauchent plus. (session « Module surveillance vulnérabilités SMSI »)

- **Exception d'audit des dépendances** ([ADR 0063](docs/adr/0063-chaine-de-publication-durcie.md), décision du RSSI du
  17/11/2026) : l'avis GHSA-fc5q-39xc-vjpf (déni de service dans `picomatch` ≤ 4.0.7, gravité élevée, sans version corrigée
  publiée) est ignoré par `pnpm audit`. Le paquet n'est tiré que par des outils de développement et de construction
  (`typescript-eslint`, Vite, Vitest), absents des dépendances d'exécution. Réexamen au plus tard le 25/11/2026.
  (session « Module surveillance vulnérabilités SMSI »)

### Corrigé

- **Frise de la page de maintenance** : l'étape « Retour à l'application » apparaissait terminée avant la vérification finale
  (fin du script notée « complete », puis « Vérification » de nouveau en cours). La fin du script reste dans « Vérification » ;
  « Retour à l'application » n'est franchi qu'à la réussite publiée, et la page ne l'affiche jamais terminée ni horodatée
  avant. _(Session « Projet audit_suivi Coeur ».)_

## [7.2.3] — 2026-11-17

### Notes de mise à jour

**Aucune action sur le serveur, aucune migration.**

- **Mise à jour depuis l'interface** : à la fin de l'opération, le frontal du site (`gateway`) est mis à jour seulement si son
  contenu change ([ADR 0103](docs/adr/0103-frontal-mis-a-jour-a-la-demande.md)). Un frontal installé avant cette règle n'a
  pas d'empreinte : il est mis à jour une fois, à la première mise à jour web, avec une coupure de quelques secondes de la page
  de suivi. Si elle ne revient pas après une minute, recharger la page.
- L'encadré qui annonce ce redémarrage est servi par le frontal en service : il n'apparaît qu'à partir des mises à jour lancées
  depuis une version qui le contient. La mise à jour qui l'introduit montre seulement le texte de l'étape.
- **Mise à jour par le script du serveur** (`scripts/mettre-a-jour.sh`) : inchangée, elle recrée toute la pile, frontal compris.

_(Session « Projet audit_suivi Coeur ».)_

### Ajouté

- **Empreinte du frontal dans l'image `web`** ([ADR 0103](docs/adr/0103-frontal-mis-a-jour-a-la-demande.md)) : calculée à la
  construction (`/etc/suivi-frontal.sha256`, lecture seule), sur le contenu seul de tout ce que le frontal exécute ou sert :
  Caddy, `Caddyfile.gateway` et `Caddyfile.internal`, `demarrer-gateway`, la page de maintenance entière (thème et polices),
  busybox et son chargeur. Chemins triés, sans date : deux constructions des mêmes fichiers donnent la même empreinte.
  _(Session « Projet audit_suivi Coeur ».)_
- **Frontal à la demande rejoué sur une pile réelle en CI** (`scripts/ci/update-integree.py`) : les images locales de la recette
  sont désignées par leur empreinte de dépôt, comme par l'exécutant ; l'exécutant de la cible (code de l'image `updater`, sans
  contournement) laisse le frontal intact quand les empreintes sont identiques, et le recrée réellement (validation, même
  certificat, coupure annoncée puis retirée, fichier ajouté servi) vers une image `web` dont le frontal diffère. Calcul de
  l'empreinte déplacé dans `docker/empreinte-frontal.sh`, partagé par l'image `web` et la recette (même valeur qu'avant).
  _(Session « Projet audit_suivi Coeur ».)_
- **Coupure du frontal annoncée sur la page de maintenance** : l'état publié porte un indicateur `coupure` pendant la
  recréation du frontal ; la page affiche alors un encadré (redémarrage du frontal, interruption de quelques secondes, reprise
  automatique, recharger si la page ne revient pas après une minute), repris par l'avis de connexion si la connexion se perd.
  _(Session « Projet audit_suivi Coeur ».)_

### Modifié

- **Frontal mis à jour à la demande** ([ADR 0103](docs/adr/0103-frontal-mis-a-jour-a-la-demande.md), modifie l'ADR 0061) : à
  la fin d'une mise à jour web réussie, l'exécutant de la cible compare l'empreinte du frontal en service à celle de l'image
  `web` vérifiée de la cible (lue dans l'image épinglée par son empreinte de dépôt, sans réseau). Identiques : rien n'est
  touché, aucune coupure. Différentes, ou frontal sans empreinte : procédure de la 7.2.2 inchangée (configuration validée dans
  un conteneur éphémère, même certificat exigé, ancien frontal rétabli sinon). Empreinte de la cible illisible : frontal non
  touché, avertissement « Frontal non mis à jour ». _(Session « Projet audit_suivi Coeur ».)_

### Retiré

- **Exception ponctuelle de la 7.2.2** : constante `FRONTAL_AVEC_LA_VERSION` et test garde-fou qui obligeait à la retirer,
  remplacés par la règle générale de l'ADR 0103. _(Session « Projet audit_suivi Coeur ».)_

## [7.2.2] — 2026-11-17

Version corrective, numérotée par le RSSI : aucune migration, aucune nouvelle dépendance. Décision du RSSI du 17/11/2026 : la
mise à jour **depuis l'interface** vers la 7.2.2, et elle seule, met aussi à jour le frontal du site (`gateway`), habituellement
figé pendant une mise à jour web ([ADR 0061](docs/adr/0061-mise-a-jour-web-renforcee.md), addendum du 17/11/2026), pour que la
nouvelle page de maintenance Neon (7.2.0) soit enfin servie. Exception ponctuelle, retirée à la version suivante : ensuite, le
frontal redevient figé comme avant. Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

**Aucune action sur le serveur, aucune migration.**

- **Mise à jour depuis l'interface** (Configuration système → Mises à jour et versions) : à la fin de l'opération, une fois la
  7.2.2 démarrée et ses contrôles de santé et de données réussis, le frontal est mis à jour à son tour (nouvelle page de
  maintenance). Sa configuration est d'abord validée avec la nouvelle image ; il garde son mode de certificat (ACME, fourni ou
  autorité interne) et doit servir exactement le même certificat qu'avant.
- **Coupure de quelques secondes à la fin : elle est normale.** La page de mise à jour signale une connexion interrompue
  pendant la recréation du frontal, puis reprend toute seule et ramène à l'application. Si elle reste interrompue plus d'une minute,
  recharger la page.
- **Si le frontal ne peut pas être mis à jour**, l'ancien est rétabli et l'application est mise à jour quand même : le message
  de fin et le reçu de l'opération l'indiquent (« Frontal non mis à jour… ») ; la page de maintenance reste alors l'ancienne. Si
  le message demande de relancer le frontal : `sudo docker compose up -d gateway` dans le dossier de l'application.
- **Mise à jour par le script du serveur** (`sudo ./scripts/mettre-a-jour.sh 7.2.2`, section 12.1) : inchangée, elle met déjà
  le frontal à jour.

_(Session « Projet audit_suivi Coeur ».)_

### Ajouté

- **Étiquette de version par un workflow approuvé** ([ADR 0102](docs/adr/0102-etiquette-de-version-par-workflow-approuve.md)) :
  `poser-etiquette.yml`, lancé à la main (ou par l'agent par l'API) avec la version, vérifie avant toute approbation le
  manifeste de publication, la section du CHANGELOG, la CI et CodeQL du commit exact de `main` et l'absence de l'étiquette ;
  il attend ensuite l'approbation du RSSI (environnement `etiquette-version`) et pousse l'étiquette avec un jeton dédié, ce
  qui déclenche la publication habituelle. Réglages GitHub à faire une fois par le RSSI (environnement, jeton). _(Session
  « Projet audit_suivi Coeur ».)_

### Modifié

- **Frontal mis à jour une fois, à la fin de la mise à jour web vers 7.2.2** (décision du RSSI du 17/11/2026, addendum de
  l'[ADR 0061](docs/adr/0061-mise-a-jour-web-renforcee.md)). Le nouvel exécutant (`updater` de la cible), après la santé et le
  contrôle des données, vérifie que l'image `web` locale est bien l'image signée et épinglée, valide la configuration du frontal
  dans un conteneur éphémère (`demarrer-gateway --valider`, mêmes réglages et volumes), relève le certificat servi, inscrit
  `GATEWAY_VERSION=7.2.2`, recrée le frontal et exige qu'il réponde (relais interne et `/healthz` en HTTPS) avec le même
  certificat. Tout échec rétablit l'ancienne `GATEWAY_VERSION` et l'ancien frontal ; l'application reste mise à jour, avec
  l'avertissement « Frontal non mis à jour » dans le message de fin, le reçu et le journal privé. Un exécutant relancé pendant
  la recréation rétablit l'ancien frontal avant tout contrôle. Constante unique `FRONTAL_AVEC_LA_VERSION` dans
  `scripts/update-worker.py` : le script de mise à jour qui s'exécute pendant une mise à jour web est celui de la version
  installée, seul l'exécutant de la cible agit en fin d'opération. **À retirer à la version suivante** : un test échoue tant
  qu'elle désigne une version antérieure à celle du dépôt. Toute autre version cible garde le frontal figé. _(Session « Projet
  audit_suivi Coeur ».)_

### Corrigé

- **Connexion : plus de formulaire vide après le code de double authentification.** Une fois le code validé, la page
  attendait le choix de la destination (étape des flux de l'installation) en réaffichant une seconde le formulaire de
  connexion vide ; un panneau « Ouverture de votre espace… » le remplace. _(Session « Projet audit_suivi Coeur ».)_
- **Reçu de mise à jour sans heure de début** : l'exécutant écrit le reçu avec une durée inconnue au lieu d'échouer à la
  clôture de l'opération. _(Session « Projet audit_suivi Coeur ».)_

### Retiré

- **Restes de l'ancienne page de maintenance** (antérieure à la page Neon, #284) : identifiants `animation` et `versions` de
  `docker/maintenance/index.html`, qu'aucun script, style ni test ne lit plus, et jeton CSS `--m-wash` jamais employé ; en-tête
  de `docker/maintenance/client.js` actualisé (l'outil historique est retiré). Aucun changement d'affichage. _(Session « Projet
  audit_suivi Coeur ».)_

## [7.2.1] — 2026-11-16

Version corrective, numérotée par le RSSI : aucune migration, aucune nouvelle dépendance. Elle applique la règle du RSSI du
16/11/2026 « une mise à jour de l'interface ne peut pas enlever le flux ouvert »
([ADR 0097](docs/adr/0097-flux-sortants-pilotes-par-les-modules.md), précision du 16/11/2026), avertit avant de quitter un
certificat ACME (HSTS), annonce l'échec de la vérification des mises à jour et replie proprement les textes du résumé « Flux vers
l'extérieur » et de sa fenêtre de validation. Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

**Aucune action sur le serveur, aucune migration.** Au premier passage de l'exécutant après la mise à jour, et avant toute
fermeture, chaque module **jamais décidé** et **réellement en service** est enregistré ouvert par l'acteur système
`reprise-mise-a-jour` et inscrit au journal d'audit (`flux.externe.repris`, avec le motif) : passerelle en ACME, relais de
l'assistant ou antivirus présents sur le serveur ou réglés dans `.env` (`ASSISTANT_RELAIS_URL`, `CLAMAV_HOST`), mise à jour déjà
installée ; le courriel, quand l'envoi est actif avec un serveur SMTP renseigné, est constaté au démarrage de l'application.

- **Serveur en 7.1.x qui passe directement en 7.2.1** : ses flux en service le restent. La passerelle garde son certificat ACME,
  aucun conteneur n'est arrêté, les mises à jour depuis l'interface restent possibles.
- **Serveur déjà en 7.2.0** : les modules jamais décidés et encore en service sont rouverts (par exemple, `ASSISTANT_RELAIS_URL` ou
  `CLAMAV_HOST` encore présents dans `.env` : le relais ou l'antivirus redémarre). Une passerelle que la 7.2.0 a déjà ramenée à
  l'autorité interne n'est plus en ACME : elle n'est pas reprise ; rouvrir ACME depuis Configuration système > Certificats et
  opérations si besoin. Si le flux « Mises à jour » de la 7.2.0 est fermé, l'installation depuis l'interface demande de
  l'activer d'abord (page Mises à jour et versions) ; à défaut, `sudo ./scripts/mettre-a-jour.sh 7.2.1` sur le serveur.
- **Dans tous les cas**, un module déjà décidé, ouvert ou fermé par un administrateur, n'est jamais touché : une fermeture
  décidée reste une fermeture. Rien d'autre à faire. Contrôle : Configuration système > Flux vers l'extérieur (« Décidé … par
  reprise-mise-a-jour »).

_(Session « Projet audit_suivi Coeur ».)_

### Corrigé

- **Une mise à jour ne referme plus un flux en service** ([ADR 0097](docs/adr/0097-flux-sortants-pilotes-par-les-modules.md),
  précision du RSSI du 16/11/2026). Incident du 15-16/11/2026 : un serveur en 7.1.1 doté d'un certificat public ACME, mis à jour
  en 7.2.0 depuis l'interface, a vu tous ses flux fermés par la migration `071` ; l'exécutant a alors ramené la passerelle à
  l'autorité interne et, le site envoyant HSTS, son nom de domaine est devenu inaccessible dans les navigateurs (rétabli par
  l'adresse IP du serveur). Désormais, l'exécutant déclare d'abord les modules en service (`suivi flux-reprise`, entrée validée
  strictement : module inconnu, motif étranger au module ou courriel refusés) : un module jamais décidé est enregistré ouvert,
  un module décidé n'est jamais touché ; ce n'est qu'ensuite qu'il applique l'état voulu. L'exécutant ne ramène plus jamais la
  passerelle à l'autorité interne ni n'arrête un conteneur pour un module jamais décidé et en service. Courriel repris au
  démarrage de l'application. _(Session « Projet audit_suivi Coeur ».)_
- **Garde-fou HSTS** : fermer le flux « Certificat public ACME » depuis le résumé, ou quitter le mode ACME depuis la page
  Certificats (autorité interne, certificat fourni, réglage de départ), affiche dans la confirmation que le site repassera sur le
  certificat interne et risque de devenir inaccessible par son nom de domaine (HSTS, un an), et qu'il reste joignable par
  l'adresse IP du serveur. Information claire, sans blocage. _(Session « Projet audit_suivi Coeur ».)_
- **Vérification des mises à jour** : un échec est annoncé dès qu'il est connu, au lieu de « Vérification en cours » pendant
  90 secondes puis « prend plus de temps que prévu » (R6-03 : l'exécutant laissait la phase « checking » publiée après l'échec,
  et la page prenait un échec ancien pour le résultat). Le message dit que le serveur n'a pas pu joindre GitHub et renvoie au
  pare-feu de l'hôte et du réseau (flux à autoriser : Configuration système > Flux vers l'extérieur), au lieu de « GitHub est
  temporairement indisponible ». _(Session « Projet audit_suivi Coeur ».)_
- **Résumé « Flux vers l'extérieur » et fenêtre de validation lisibles à toutes les largeurs** : le tableau à huit colonnes,
  serré dans la fenêtre, coupait les mots lettre par lettre (« Ou-ve-rt », dates coupées) ; il passe à quatre colonnes (module
  et sens, destinations, état voulu et appliqué avec erreur et dates, action) qui se replient aux mots, puis en lignes
  empilées avec leurs intitulés dans un cadre étroit (téléphone, tablette). Destinations, ports, données qui sortent, pare-feu
  et erreurs s'affichent en entier, sans ellipse ; la fenêtre ne dépasse jamais l'écran et ses boutons s'empilent sur
  téléphone. CSP inchangée (classes de `packages/ui`, aucun style en ligne). _(Session « Projet audit_suivi Coeur ».)_

## [7.2.0] — 2026-11-15

Version mineure, numérotée par le RSSI. Elle ferme par défaut les **flux vers l'extérieur** et les fait ouvrir par l'activation du
module, après validation explicite, sans commande sur le serveur ([ADR 0097](docs/adr/0097-flux-sortants-pilotes-par-les-modules.md),
lots 1 à 3), rattache les **critères d'évaluation aux fournisseurs** ([ADR 0098](docs/adr/0098-criteres-rattaches-aux-fournisseurs.md)),
retire les boutons de pause des **animations** ([ADR 0099](docs/adr/0099-animations-en-continu-sans-bouton-de-pause.md))
et habille la **page de mise à jour** aux couleurs Neon.
Migrations additives `070` et `071`. **Action après la mise à jour : réactiver les modules qui servent** (voir ci-dessous).
Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

**Aucune action sur le serveur.** **Migration automatique `070`** (critères rattachés aux fournisseurs,
[ADR 0098](docs/adr/0098-criteres-rattaches-aux-fournisseurs.md)) : additive (une table, un index), durée négligeable, sans reprise
de données. _(Session « Projet audit_suivi Coeur ».)_

**Migration automatique `071`** (flux vers l'extérieur, [ADR 0097](docs/adr/0097-flux-sortants-pilotes-par-les-modules.md), lot 1) :
additive (une table), durée négligeable, sans reprise de données. **Après la mise à jour, tous les flux vers l'extérieur sont
fermés**, y compris sur un serveur où l'assistant, l'antivirus, le courriel, le certificat ACME ou les mises à jour depuis
l'interface fonctionnaient : un administrateur réactive les modules qui servent, depuis leur page (assistant, envoi des
courriels, mode ACME, analyse antivirus dans Sécurité, mises à jour depuis l'interface) ; la validation explicite qui s'affiche
alors rouvre le flux et s'inscrit au journal d'audit. Les lignes `ASSISTANT_RELAIS_URL` et `CLAMAV_HOST` de `.env` deviennent
inutiles (valeurs par défaut identiques). _(Session « Projet audit_suivi Coeur ».)_

**Plus aucune commande pour l'assistant et l'antivirus** (ADR 0097, lot 2) : l'exécutant d'exploitation démarre et arrête
lui-même les profils Compose `assistant` et `antivirus` selon leur flux. Un relais ou un antivirus démarré à la main avec
`--profile` est **arrêté et retiré** au premier passage tant que son module n'a pas été réactivé dans l'application ; le
contrôle automatique des versions toutes les six heures cesse tant que le flux « Mises à jour » est fermé, et une passerelle
en ACME revient à l'autorité interne si le flux ACME est fermé. Réactiver les modules qui servent juste après la mise à jour.
_(Session « Projet audit_suivi Coeur ».)_

**Page de mise à jour (habillage Neon)** : aucune action obligatoire. La nouvelle page de mise à jour s'affiche une fois le
frontal mis à jour par la procédure serveur (`GATEWAY_VERSION`, fenêtre d'entretien distincte). D'ici là, le frontal continue de servir l'ancienne page.
_(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

### Ajouté

- **Flux vers l'extérieur pilotés par les modules, lot 1** ([ADR 0097](docs/adr/0097-flux-sortants-pilotes-par-les-modules.md)) :
  registre partagé des modules qui sortent du serveur ou exposent un port (assistant RSSI, courriel, certificat public ACME,
  antivirus, mises à jour), avec destinations, ports, porteur, données qui sortent et flux à autoriser sur le pare-feu. **Tout est
  fermé par défaut.** Activer un module ouvre son flux, sans étape séparée (précision du RSSI du 15/11/2026) : l'interrupteur de
  l'assistant, l'envoi des courriels, le choix du mode ACME, la nouvelle « analyse antivirus » (Configuration système >
  Sécurité) et les mises à jour depuis l'interface affichent une fois une fenêtre qui détaille destinations, ports et données
  qui sortent, avec une case de validation obligatoire ; l'activation et l'ouverture partent en une seule opération, réservée à
  `administration:administrer` (journal `flux.externe.ouvert` / `flux.externe.ferme`, avec les destinations et l'origine du
  geste). Désactiver le module referme le flux, y compris en désactivant le module « assistant » dans Administration >
  Modules ; le réactiver ne rouvre rien (il faut repasser par l'interrupteur et la validation). Nouvelle carte Configuration système > « Flux vers l'extérieur », en résumé :
  état voulu, état appliqué, erreur, date, flux à autoriser sur le pare-feu, bouton Fermer. Tant qu'un flux est
  fermé, l'API ne fait rien sortir : l'assistant ne joint pas le relais (message qui renvoie au geste d'activation), l'antivirus n'est pas
  appelé (dépôt accepté « non analysé »), aucun courriel n'est remis à l'exécutant, vérification et installation des mises à
  jour sont refusées, une demande de certificat ACME aussi ; chaque page le dit. L'état est relu à chaque usage, sans
  redémarrer l'API. Commandes de l'exécutant `suivi flux-souhaites` et `suivi flux-appliques` (rapport validé strictement), qui
  serviront au lot 2. Test d'architecture : un service du compose qui sort ou publie un port sans être inscrit au registre fait
  échouer la CI. _(Session « Projet audit_suivi Coeur ».)_
- **Flux vers l'extérieur pilotés par les modules, lot 2 : l'exécutant applique l'état**
  ([ADR 0097](docs/adr/0097-flux-sortants-pilotes-par-les-modules.md)). À chaque passage, l'exécutant d'exploitation lit l'état
  voulu et l'applique, sans commande à taper ni SSH : activer l'assistant ou l'analyse antivirus démarre leurs conteneurs
  (`assistant-relais` ; `freshclam` puis `clamav` une fois les signatures téléchargées), les désactiver les arrête et les
  retire ; flux fermé, ni courriel réclamé, ni contrôle automatique des versions, ni `git fetch`, téléchargement d'image ou
  vérification Sigstore, ni demande ACME appliquée, et une passerelle restée en ACME revient d'elle-même à l'autorité
  interne (un certificat fourni n'est jamais touché). État voulu illisible (application arrêtée ou en redémarrage) :
  l'exécutant n'émet rien lui-même et laisse les conteneurs dans leur état, sans les arrêter sur une indisponibilité
  passagère. L'état réellement appliqué (ouvert, fermé ou erreur courte, sans sortie de commande) remonte dans Configuration
  système > Flux vers l'extérieur, au changement et toutes les 30 minutes. L'assistant ne joint son relais que lorsque son
  flux est ouvert et appliqué, et le dit sinon. Profils, services et modules viennent de listes fermées dont un test
  d'architecture vérifie la concordance avec le registre. Guides mis à jour (installation, assistant Mistral, recette
  Windows) : plus de `docker compose --profile … up -d`. Docker Hub (image ClamAV, téléchargée à la première activation)
  figure parmi les destinations de l'antivirus dans la fenêtre de validation et les flux à autoriser sur le pare-feu.
  _(Session « Projet audit_suivi Coeur ».)_
- **Flux vers l'extérieur pilotés par les modules, lot 3 : questions dès l'installation**
  ([ADR 0097](docs/adr/0097-flux-sortants-pilotes-par-les-modules.md), point 5). Dernière étape de l'assistant d'installation,
  « Flux vers l'extérieur » : à la première connexion complète du compte administrateur créé par l'installation (double
  authentification activée, droit `administration:administrer`), chaque module du registre propose « Activer » ou « Plus
  tard », et « Passer l'étape : tout plus tard » les laisse tous fermés. « Activer » affiche la même validation que les gestes
  du lot 1 (destinations, ports, données qui sortent, case obligatoire) et passe par les mêmes routes, droit et journal :
  l'antivirus et les mises à jour s'ouvrent par la route commune ; l'assistant par ses réglages, avec l'adresse du service de
  modèle et le nom du modèle (sa clé et ses profils se règlent ensuite dans sa page : sans clé, rien ne sort) ; le courriel et
  le certificat ACME, qui n'ont de sens qu'avec leurs réglages (serveur SMTP ; nom public et ports joignables), renvoient à
  leur page, où leur geste demande la validation. « Plus tard » ne fait aucun appel. L'étape n'est proposée qu'une fois, au
  seul compte créé par l'installation (pas à un administrateur de secours) : la demande est mémorisée à la création du compte,
  comme les données de démonstration, et consommée quand l'étape est terminée ou passée (journal
  `setup.flux_questions_vues`, avec les flux ouverts et fermés). Deux routes : `GET /api/installation/flux-externes` et
  `POST /api/installation/flux-externes/vues` (`administration:administrer`), qui n'ouvrent aucun flux. Sans migration.
  _(Session « Projet audit_suivi Coeur ».)_
- **Fournisseurs : critères rattachés** ([ADR 0098](docs/adr/0098-criteres-rattaches-aux-fournisseurs.md)) : le registre des
  critères reste commun, et chaque fournisseur reçoit les critères qui le concernent. Dans « Critères d'évaluation des
  fournisseurs », « Fournisseurs concernés » coche ou décoche plusieurs fournisseurs à la fois (recherche, « Tout sélectionner »
  sur la liste filtrée) et enregistre en une seule opération ; la fiche d'un fournisseur permet aussi de rattacher ou détacher
  un critère (droit `fournisseurs:modifier` depuis la fiche, `fournisseurs:administrer` pour la sélection en masse, journal `supplier.criterion.attached` / `detached`). La fiche montre chaque
  critère rattaché avec sa dernière réponse (Oui, Non ou Non évalué) et sa date ; la ligne du registre en donne le résumé
  (« 3/5 critères remplis · 1 non »), détail au survol. « Évaluer » coche d'office les critères rattachés. Un critère retiré
  reste rattaché mais n'est plus proposé. Jeu de démonstration complété. _(Session « Projet audit_suivi Coeur ».)_

### Modifié

- **Page de mise à jour : habillage Neon** (lot 1 « Maintenance Neon », proposition validée par le RSSI le 15/11/2026) : la
  page autonome `/update/` reprend la composition validée (grande dalle, noyau vectoriel, décor réseau, frise des étapes) en
  thème sombre seul, avec les couleurs du thème. L'illustration centrale suit l'étape réellement publiée (préparation,
  sauvegarde, installation, vérification, retour arrière, résultat) sans mesurer l'avancement ; une illustration d'alerte
  remplace l'indicateur en échec ou en intervention. Les animations tournent en continu, sans bouton de pause ni de thème
  (décisions du RSSI, comme dans l'application : [ADR 0099](docs/adr/0099-animations-en-continu-sans-bouton-de-pause.md)) ;
  le mouvement réduit du poste donne un rendu statique. Suivi et gardes de retour inchangés (bon job, santé `ok`, adresse
  de retour validée, aucun retour en intervention) ; pendant l'attente de prise en charge, la version cible et l'avis de
  lenteur de l'opération précédente ne sont plus affichés. Le journal technique n'est pas affiché sur la page (option C
  retenue par le RSSI) : sa zone l'indique, sans ligne simulée ; le diagnostic reste dans le reçu et les journaux du
  serveur. La page étant servie par le frontal, elle suit l'image `GATEWAY_VERSION`. _(Session
  « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

- **Animations en continu, sans bouton de pause** ([ADR 0099](docs/adr/0099-animations-en-continu-sans-bouton-de-pause.md),
  décision du RSSI du 15/11/2026) : les boutons de pause et de reprise des animations sont retirés du menu latéral, du Plan
  d'actions et des tâches récurrentes, des chemins EBIOS RM, du panneau de l'assistant, de Processus, des Parties intéressées,
  du PESTEL, du SWOT, des Objectifs et indicateurs et du graphe des Périmètres, avec les préférences de pause gardées dans le
  navigateur (menu, tâches). Les animations, décoratives, tournent en continu ; la préférence système « réduire les
  animations », l'onglet masqué, l'impression et le réglage « Animées / Automatiques / Arrêtées » du parcours ISO et des
  chemins EBIOS les arrêtent toujours. Aucune migration, aucune API. _(Session « Projet audit_suivi Coeur ».)_

## [7.1.1] — 2026-11-14

Version corrective : aucune migration, aucune nouvelle dépendance. Elle termine la **refonte graphique Neon** (lots 3 à 8,
[ADR 0093](docs/adr/0093-refonte-neon-charte-menu-et-accueil.md)) et sert un **logo par défaut** quand l'organisation n'en a pas.
Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

Aucune action.

### Modifié

- **Refonte Neon, lots 3 à 8** ([ADR 0093](docs/adr/0093-refonte-neon-charte-menu-et-accueil.md)) : présentations validées portées
  sur les écrans existants, sans changement de l'API ni des données. Lecture distincte des fiches Contexte, Parties intéressées
  et Processus ; panorama des Parties intéressées et cartes des Processus ; Périmètres en graphe compact centré ; Objectifs et
  indicateurs en vue compacte ; DdA en synthèse et mesures en lignes ; Bibliothèque de référentiels ; Fournisseurs en registre
  compact ; SWOT en matrice reliée aux processus ; PESTEL en constellation ; Timeline des actions avec petite fenêtre de
  validation sur les repères et Timeline adaptative des tâches récurrentes ; avatar HD et habillage final de l'Assistant RSSI ; barre d'outils discrète des registres (loupe, raccourci « / », pastilles
  des critères actifs supprimables).
  Fonctions, droits, filtres et sélecteurs existants conservés ; captures de référence régénérées et relues par le RSSI.
  _(Session « Refonte Neon suivi-audits » (`session_01EnWdzg9gxV5Kzkp9Y5WBcd`).)_

### Corrigé

- **Logo par défaut** : sans logo de l'organisation, `GET` et `HEAD /api/settings/logo` servent la marque de
  l'application (SVG, en-tête `X-Logo: defaut`) au lieu d'une réponse 404, que le navigateur inscrivait en erreur à chaque
  page depuis la refonte Neon ; l'en-tête garde la pastille, sans changement visuel. Constat R7-01 du rejeu de la version
  7.0.0. _(Session « Campagne multi-agent RSSI virtuel », à la demande du RSSI.)_

## [7.1.0] — 2026-11-14

Version mineure : dix migrations SQL additives (`055` à `057`, `063` à `069`) et une nouvelle dépendance de l'API (`pdfjs-dist`, acceptée par le RSSI).
Elle apporte l'**Assistant RSSI intégré** ([ADR 0086](docs/adr/0086-assistant-rssi-integre.md)), **inactif** tant qu'il n'est pas activé et réglé.
Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

**Aucune action sur le serveur.** **Migrations automatiques `055` à `057` et `063` à `069`** (assistant RSSI, [ADR 0086](docs/adr/0086-assistant-rssi-integre.md)) :
additives, durée négligeable. L'assistant reste **inactif** après la mise à jour. Pour l'utiliser : démarrer le service facultatif
`assistant-relais` (`docker compose --profile assistant up -d`), renseigner `ASSISTANT_RELAIS_URL` dans `.env`, puis le régler dans
Plateforme, « Assistant RSSI » ([guide](docs/INSTALLATION.md)). Une fois activé, la question posée et les extraits lus pour y répondre
**partent chez le fournisseur du modèle** : ouvrir le flux sortant vers son hôte et n'ouvrir à l'assistant que les périmètres dont
le contenu peut être confié à ce fournisseur. Les rôles personnalisés ne reçoivent pas le nouveau
droit `assistant` d'office. _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_

### Ajouté

- **Assistant RSSI : liens enregistrés** : la recherche de l'assistant trouve aussi les liens de « Documents et liens » par leur
  titre, leur description et leur adresse, et indique où se trouve une ressource. Il n'ouvre jamais la page visée.
  _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : lecture des PDF** : le texte des PDF déposés est lu comme celui des autres documents (500 pages au plus).
  Les PDF numérisés, protégés par mot de passe ou illisibles sont signalés « non lus ». Nouvelle dépendance de l'API,
  `pdfjs-dist` (Mozilla, Apache-2.0), exécutée seulement dans le processus d'extraction isolé ; choix accepté par le RSSI le 12/11/2026.
  _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : vue d'ensemble de la gouvernance** : l'assistant lit en un appel l'état de tous les périmètres (retards,
  risques à revoir, couverture) et les échéances d'audit. Il lit aussi, avec les droits de la personne, le plan d'audit, les
  incidents, les évaluations des fournisseurs et les applications à intégrer. Ces rubriques d'organisation ne sont ouvertes
  qu'à un profil qui lit tous les périmètres. _(Session « Assistant RSSI intégré plateforme »
  (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : accès par défaut et réglages** : par défaut, les deux profils lisent tous les périmètres (y compris ceux
  créés plus tard) et tous les documents, toujours dans la limite des droits de la personne ; un profil se restreint par une
  liste de périmètres ou un niveau de classification. Chaque option de l'écran de réglages porte une explication.
  **Corrigé** : après « Enregistrer », l'écran réaffichait les anciennes valeurs comme des modifications en attente ; il
  montre maintenant ce qui est enregistré, et l'erreur éventuelle s'affiche à côté du bouton.
  _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : présence dans toute la plateforme** : un bouton flottant en bas à droite ouvre un panneau de discussion
  commun à toutes les rubriques, avec l'historique et une boîte personnelle « Pour vous » (questions reçues, rappels,
  propositions). La discussion et les brouillons sont conservés en changeant de page. L'entrée de menu « Assistant RSSI »
  disparaît ; la page `/assistant` devient le suivi des rondes, des propositions et des questions, et un lien direct vers
  une conversation l'ouvre dans le panneau. Aucun changement du service. _(Session « Assistant RSSI intégré plateforme »
  (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Chargement d'un jeu de données externe** (instance de test vide) : `sudo ./scripts/dev/charger-jeu.sh <archive.zip>` charge un
  jeu fourni par la personne (périmètre, processus, objectifs, fournisseurs, risques, actions, écarts, documents, liens,
  contexte de l'assistant) par l'API publique, avec des dates relatives au jour du chargement. Nouvelle commande
  `suivi charger-jeu`. Le dépôt ne contient aucun jeu. _(Session « Assistant RSSI intégré plateforme »
  (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Recette locale en une commande** (`sudo ./scripts/dev/recette-locale.sh`, poste de test seulement) : construit la branche,
  démarre la pile sur `https://localhost` avec le relais de l'assistant et crée le compte administrateur sans assistant
  d'installation. Nouvelle commande `suivi recette-locale`, refusée hors de `localhost` et dès qu'un administrateur existe ;
  elle passe par la route d'installation normale. _(Session « Assistant RSSI intégré plateforme »
  (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : constats d'audit proposés** : le profil « Audit interne » propose des constats (observation,
  non-conformité, opportunité) ; confirmé, le constat est créé en brouillon au nom de la personne qui décide. Ce profil ne
  propose jamais d'action corrective. Un constat qui vise un élément issu d'une proposition de l'assistant est signalé.
  Nouvel outil de lecture de l'applicabilité HDS. Jeu d'évaluation sur organisation fictive, résultats publiés
  ([évaluation](docs/05_RECETTE/EVALUATION_ASSISTANT.md)). _(Session « Assistant RSSI intégré plateforme »
  (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : lecture des documents** (inactive par défaut) : un profil autorisé cherche et lit le texte des documents
  déposés (texte brut, docx, xlsx, pptx, odt, ods, odp), jusqu'au niveau de classification réglé (« interne » par défaut). Le
  texte est extrait par un processus séparé et sans droits, puis gardé **en clair dans la base** pour la recherche ; il est
  effacé avec la version, et entièrement dès qu'aucun profil n'est plus autorisé. PDF, anciens formats et images ne sont pas
  lus. _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : synthèse hebdomadaire et ronde sur événement** (inactives par défaut) : un bilan de la semaine le jour
  choisi ; une ronde ciblée quand une action vient de dépasser son échéance ou qu'un écart est créé, au plus toutes les quatre
  heures par profil. _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : propositions d'action** : quand il estime qu'une action manque, l'assistant la propose au lieu de la créer.
  Une personne autorisée (droit `assistant:modifier`) la corrige, la confirme ou la rejette ; l'action confirmée est créée à
  son nom, avec ses droits. Une proposition rejetée n'est pas redéposée tant que l'élément concerné n'a pas changé.
  _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : questions et relances** : pendant une ronde, l'assistant peut poser une question au responsable d'un
  élément. La personne répond depuis Pilotage > Rappels, sans droit particulier ; la réponse est remise à l'assistant à la ronde
  suivante. Sans réponse après le délai réglé (3 jours par défaut), la plateforme relance une fois, puis signale la question au
  référent. Rappels et questions vont aussi aux membres du groupe ou de la fonction responsable. Nouveau type de notification
  « Question de l'assistant RSSI ». _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : constat par la plateforme** : sous chaque rapport de ronde, la plateforme affiche elle-même les rappels
  réellement envoyés ou refusés, les notes et les fiches écrites. Un premier essai avec un modèle réel a montré qu'un modèle
  peut annoncer un rappel qu'il n'a pas envoyé. L'identifiant du responsable d'un élément n'est plus transmis au modèle.
  _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : amélioration avec l'usage** (ADR 0086, second addendum du 12/11/2026) : fiches de méthode que l'assistant
  propose et qu'il ne suit qu'après validation par le RSSI, contexte de l'organisation relu à chaque ronde et à chaque
  conversation, avis « utile ou pas utile » sur chaque ronde et sur chaque rappel, tableau de mesure sur six mois. Aucun
  entraînement de modèle : ces textes sont seulement relus. _(Session « Assistant RSSI intégré plateforme »
  (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI : rondes autonomes** (ADR 0086, addendum du 12/11/2026) : l'assistant peut travailler sans être interrogé.
  Chaque jour à l'heure réglée, ou à la demande, il relève les retards et les manques de ses périmètres, envoie un rappel au
  responsable nommé d'un élément, tient une mémoire et rend un rapport. Il n'écrit dans aucun registre. Une ronde lit avec les
  droits du **référent** désigné pour le profil ; son rapport lui est réservé, ainsi qu'aux administrateurs de l'assistant.
  Réglages : pause, heure de la ronde, plafond de rappels, missions, mémoire. Nouveau type de notification « Rappel de
  l'assistant RSSI », réglable par personne. Aucune ronde ne part tant qu'un référent n'est pas désigné et la ronde
  quotidienne activée. Non vérifié avec un modèle réel. _(Session « Assistant RSSI intégré plateforme »
  (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_
- **Assistant RSSI intégré, premier lot** ([ADR 0086](docs/adr/0086-assistant-rssi-integre.md), acceptée ;
  [cadrage](docs/unification/CADRAGE-ASSISTANT-RSSI.md)) : page « Assistant RSSI » où l'on dialogue avec un profil (« Mise en
  œuvre » ou « Audit interne »). L'assistant lit la plateforme **avec les droits de la personne**, dans les seuls périmètres ouverts
  au profil, par sept outils de lecture (périmètres, synthèse, listes, fiche, historique, actions en retard, couverture des
  référentiels) ; il **n'écrit rien**. Chaque réponse montre les lectures faites et les éléments lus. Droit dédié `assistant`
  (utiliser : `lire` ; régler : `administrer`), porté par les seuls rôles Administrateur et RSSI. Réglages dans Plateforme,
  « Assistant RSSI » : adresse HTTPS d'un service de modèle compatible OpenAI, modèle, clé scellée en écriture seule, profils et
  périmètres, budget quotidien de jetons, test de connexion. L'API garde zéro accès sortant : un service facultatif
  `assistant-relais`, sans base ni secret, est seul à joindre le fournisseur. Journal d'audit `assistant.*` sans contenu.
  Limites de ce lot : pas de propositions, de rappels ni de rondes autonomes (lots A2 et A3) ; contenu des documents non lu
  (lot A4) ; réponse affichée en une fois ; **aucun appel à un fournisseur réel n'a été essayé** ; captures de référence de
  l'écran des rôles à régénérer (nouveau module dans la matrice). (session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`))

### Modifié

- **Assistant RSSI : rappels et questions dans un périmètre enfant** : l'assistant joint aussi la personne qui tient son accès d'un
  périmètre parent (pyramide des périmètres, [ADR 0092](docs/adr/0092-refonte-des-droits-pyramide-des-perimetres.md)), comme les rappels
  d'échéance. _(Session « Assistant RSSI intégré plateforme » (`session_01EnWdzfTjPHLznQbaTS7Ugc`).)_

## [7.0.0] — 2026-11-14

Version majeure : cinq migrations SQL (`058` et `059` destructives, `060`, `061` et `062` additives), aucune nouvelle dépendance. Elle refond les
**droits par la pyramide des périmètres** ([ADR 0092](docs/adr/0092-refonte-des-droits-pyramide-des-perimetres.md)), apporte la **refonte graphique Neon**
(lots 1 et 2, [ADR 0093](docs/adr/0093-refonte-neon-charte-menu-et-accueil.md)), les **correctifs de la campagne de recette** (BUG-038 à BUG-077, ADR 0094 à 0096),
simplifie les menus **Conformité**, **Gestion des risques** et **Résilience** (ADR 0089 à 0091, avec le retrait du GAP, des applications de la cartographie, des
correspondances entre référentiels, des rapprochements et des fiches « opportunité ») et enrichit la **démonstration** chargée à l'installation. **Installation neuve
recommandée** : l'application n'étant pas encore en production, aucune reprise de données n'est prévue. Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

**Aucune action sur le serveur.** **Migrations automatiques `061` (table `dda_perimetres`) et `062` (fonction `grc_smsi_visible`, ADR 0095), non destructives : un compte sans rattachement ne voit plus aucun périmètre, et un compte rattaché à un enfant seulement ne voit plus le périmètre commun (aucune reprise de données, consigne du RSSI du 14/11/2026).** **Migrations automatiques `058` et `059`, destructives.** La `058` (retrait du module « Applications à intégrer » et des
applications de la cartographie, [ADR 0089](docs/adr/0089-simplification-du-menu-conformite.md), lot 2) **supprime définitivement** la table `suivi_app_gaps` et retire
les nœuds « application » des cartes enregistrées et de leurs versions. La `059` (retrait des correspondances entre référentiels et des rapprochements, ADR 0089,
lot 3) **supprime définitivement** les tables `lib_mappings`, `lib_mapping_history` et `grc_rapprochements`, ainsi que les rappels et réglages « Rapprochements à
valider ». La sauvegarde de la mise à jour précède les migrations, c'est le seul retour arrière ; pour garder une trace, exporter avant la rubrique Excel
« GAP — Applications » de la version précédente et relever les correspondances utiles.

**Migration automatique `060`, additive** (pyramide des périmètres, [ADR 0092](docs/adr/0092-refonte-des-droits-pyramide-des-perimetres.md)) : aucune donnée modifiée.
**À relire avant la mise à jour d'un serveur déjà peuplé** : un compte désigné sur un périmètre parent reçoit l'accès, au même niveau, à tous les périmètres descendants. De même, les
personnes, groupes et fonctions déjà désignés comme responsables d'une action, d'une tâche récurrente ou d'un plan d'actions peuvent désormais lire et renseigner ces
éléments (lot 2).

### Ajouté

- **Sous-agents de développement** (outillage, sans effet sur l'application) : `codeur` (Opus) réalise un changement cadré sans commiter, rejoue
  les contrôles et rend un rapport ; `conseiller` (Fable, lecture seule) donne un avis argumenté sur un point difficile. Usage décrit dans
  `CLAUDE.md`. _(Session « Projet audit_suivi Coeur ».)_

- **Recette métier du RSSI virtuel du 12/11/2026** (sans effet sur l'application) : étapes 1 à 17 du scénario déroulées à
  l'écran ; 18 constats (BUG-020 à BUG-036, dont deux bloquants sur les chiffres de la revue de direction), trois nouveaux
  tests `test.fail`, pilote complété (dépôt de fichier, libellés répétés). Rapport :
  `docs/05_RECETTE/rssi-virtuel/RAPPORT-2026-11-12.md`. _(Session « Agent RSSI virtuel ».)_
- **Campagne de recette à plusieurs agents** (sans effet sur l'application) : matrice de couverture générée depuis le
  code (`tests/e2e/rssi-virtuel/matrice.mjs` : 107 écrans, 1 712 cases), `lancer.sh --pile N` pour une pile vierge par
  agent, dossier de reprise `docs/05_RECETTE/rssi-virtuel/CAMPAGNE-MULTI-AGENT.md`. Non exécuté à ce jour (Docker
  inaccessible dans la session). _(Session « Agent RSSI virtuel ».)_
- **Campagne de recette à plusieurs agents des 12 et 13/11/2026** (sans effet sur l'application) : première exécution, sur
  six piles Docker de `lancer.sh` (PostgreSQL 18, Node 26) ; 1 712 cases de la matrice couvertes (1 005 ok, 534 en défaut,
  173 sans objet), 165 constats, bloquants et majeurs rejoués par des agents indépendants ; 40 défauts inscrits (BUG-038 à
  BUG-077 : 14 bloquants dont BUG-051 arbitré par le RSSI le 13/11, 26 majeurs) et 47 tests `test.fail` (dont RSSI-09 et RSSI-18 pour BUG-024 et BUG-031, arbitrés le 13/11) ; tri sur le code
  actuel après les ADR 0089 à 0091 : BUG-064 sans objet, 39 défauts à corriger (`specs/41` à `43`). BUG-016 à BUG-037
  reconfirmés sur la cible. Outillage corrigé : `lancer.sh` (`.env` et projet Compose de la pile pour `app` et
  `updater`, option `--images-locales`), invariant INV-08 (écarts appariés par `legacyId`). Rapport :
  `docs/05_RECETTE/rssi-virtuel/RAPPORT-CAMPAGNE-2026-11-13.md` ; demande de correctifs :
  `DEMANDE-CORRECTIFS-2026-11-13.md`. _(Session « Campagne multi-agent RSSI virtuel ».)_

### Modifié

- **Refonte Neon, lot 2 : fenêtres « Biseau » et lignes ouvrables** ([ADR 0093](docs/adr/0093-refonte-neon-charte-menu-et-accueil.md),
  [rapport du lot](docs/refonte-neon/LOT-2-FENETRES-LIGNES.md)) : habillage commun des fenêtres et panneaux (cadre à angles coupés,
  formulaires harmonisés) à **hauteur naturelle** : une fiche longue fait défiler le voile extérieur, sans ascenseur dans la fiche ; les
  fenêtres RETEX, plein écran et le menu mobile gardent leur présentation. La **ligne entière d'une fiche** s'ouvre au clic, à Entrée ou à
  Espace, avec la même ouverture et les mêmes droits que la commande existante (boutons « Ouvrir » conservés) ; les commandes de la ligne
  et la sélection de texte gardent leur action, et le focus revient à la ligne à la fermeture. Les longues listes de fiches défilent dans
  leur zone, en-têtes visibles. La liste « Ajouter depuis la plateforme » de la cartographie n'a plus de second ascenseur. Aucun
  changement de droits, de données ni d'API. _(Session « Refonte Neon suivi-audits ».)_

- **Refonte Neon, lot 1 : menu bleu nuit et vue analytique de l'accueil** ([ADR 0093](docs/adr/0093-refonte-neon-charte-menu-et-accueil.md),
  [audit](docs/refonte-neon/AUDIT-CIBLE.md), [rapport du lot](docs/refonte-neon/LOT-1-MENU-DASHBOARD.md)) : palette Neon de la charte (jetons
  `tokens.ts`, rayons inchangés) ; menu latéral **bleu nuit opaque, identique dans les deux thèmes**, une teinte par identité d'entrée,
  pictogrammes animés (transform et opacity seulement) avec bouton de pause et respect du mouvement réduit, nombre réel de destinations
  lisibles ; **logo de l'organisation** (Plateforme > Général) en tête du menu et dans l'en-tête, pastille de l'application à défaut. L'accueil
  propose une seconde présentation, la **vue analytique Neon** (onze cartes ; la carte du module CRRC retiré n'est pas reprise), à côté du
  tableau personnalisable, qui reste la présentation par défaut ; le choix de chacun est **enregistré dans son compte** (préférence facultative
  `accueil`, sans migration ni route nouvelle). Navigation, droits, ordre personnel, alertes, disposition et partage du tableau de bord
  inchangés. _(Session « Refonte Neon suivi-audits ».)_

- **Droits : pyramide des périmètres** ([ADR 0092](docs/adr/0092-refonte-des-droits-pyramide-des-perimetres.md), lot 1 de la refonte des droits) : l'accès donné
  sur un périmètre (lecture, ou lecture et écriture) vaut désormais pour **tous ses périmètres enfants**, sans désignation un par un ; il ne remonte pas vers le parent
  et ne passe pas aux périmètres voisins. Le niveau le plus élevé de la chaîne l'emporte. L'écran **Membres** d'un périmètre liste les comptes dont l'accès vient d'un
  parent (« accès hérité d'un périmètre parent »), sans bouton de révocation. `GET /api/grc/:smsi/members` renvoie `herite` pour chaque ligne. Les droits de module,
  le périmètre commun, les droits par registre et l'héritage des référentiels sont inchangés.
  _(Session « Refonte des droits d'accès ».)_
- **Droits : le contributeur par « Attribuer à »** (ADR 0092, lot 2, côté serveur) : la personne désignée sur une action, une tâche récurrente ou un registre, en
  personne, par son groupe ou par sa fonction, **lit l'élément et le renseigne** sans rôle global ni accès au périmètre, et ne voit rien d'autre. Un registre attribué
  (champ ouvert à toutes les familles de registres) lui permet d'**y créer** ; elle **gère ce qu'elle a créé** et renseigne sans le modifier ce qu'un pilote a créé.
  Retirer l'attribution retire l'accès aussitôt. Tout compte actif peut être désigné sur une action, une tâche ou un registre, et reçoit ses rappels d'échéance.
  API : `GET /api/registres/mes-elements` (ce qui m'est attribué), `peutCreer` sur un registre ; créer, modifier et archiver une fiche demandent une session complète,
  le service restant seul juge. L'écran du contributeur n'est pas encore livré. Aucune migration.
  _(Session « Refonte des droits d'accès ».)_
- **Menu Résilience simplifié : RETEX et qualification dans la fiche de l'incident** ([ADR 0091](docs/adr/0091-simplification-du-menu-resilience-incidents.md)) : les pages
  « Qualifier un signalement » et « RETEX et chronologie » disparaissent du menu. La fiche d'un incident, ouverte depuis le **Registre des incidents**, a trois
  onglets : **Fiche**, **Qualification guidée** (les six questions, modifiables à tout moment, qualification proposée et obligations à vérifier) et **Chronologie et RETEX**
  (chronologie, contributeurs, file à valider, récupération d'éléments, chronologie générée, ouverture d'un RETEX). « Nouvel incident » crée une fiche vide et l'ouvre ; le
  registre affiche l'état du RETEX de chaque incident et se filtre dessus. Les anciennes adresses sont redirigées. Seul changement d'API : `PATCH /api/incidents/:id`
  accepte `answers` (réponses du questionnaire). Aucune migration ; la page « Mes contributions RETEX » et la cellule de crise sont inchangées.
  _(Session « Projet audit_suivi Coeur ».)_

- **Menu Conformité simplifié, lot 1 : interface** ([ADR 0089](docs/adr/0089-simplification-du-menu-conformite.md)) : la destination « Référentiels et exigences » ne garde
  que la **Bibliothèque de référentiels**, qui affiche une carte par référentiel avec la **couverture du périmètre** (barre des états, clauses
  obligatoires, mesures reliées, « Voir la couverture » pour le détail exigence par exigence). Les pages « Référentiels et exigences », « Correspondances entre
  exigences », « Rapprochements à valider », « Couverture par référentiel » (fusionnée), « Analyser un service », « Applications à intégrer » et « Correspondances de la
  bibliothèque » disparaissent de l'interface, avec le bandeau et la pastille de menu des rapprochements. Aucun changement de serveur ni de données dans ce lot.
  _(Session « Projet audit_suivi Coeur ».)_

- **Menu Gestion des risques simplifié, lot 1 : interface** ([ADR 0090](docs/adr/0090-simplification-du-menu-gestion-des-risques.md)) : les pages
  « Opportunités », « Traitements », « Scénarios et actifs » et « Configuration des analyses » disparaissent du menu (la configuration reste dans Paramètres →
  Configuration GRC). Chaque risque du **Registre** a un **Plan d'action** : mesures en place, actions rattachées, génération d'une action depuis un traitement.
  Les trois renvois du parcours ISO vers des rubriques retirées sont corrigés. Aucun changement de serveur ni de données dans ce lot.
  _(Session « Projet audit_suivi Coeur ».)_

- **Menu Gestion des risques simplifié, lot 2 : fiches « opportunité » retirées du serveur** ([ADR 0090](docs/adr/0090-simplification-du-menu-gestion-des-risques.md)) : l'API ne crée plus de fiche
  « opportunité » ; la revue de direction et le jeu de démonstration n'en parlent plus. Les traitements et les éléments EBIOS RM sont conservés. Aucune migration : les
  fiches déjà saisies restent inertes.
  _(Session « Projet audit_suivi Coeur ».)_

- **Démonstration complète** : les données de démonstration (case de l'installation initiale et `suivi jeu-de-test`) alimentent aussi les rubriques jusqu'ici
  vides : plans du SMSI (formation, sensibilisation, exercices PRA et de crise, avec leurs résultats), dates du cycle d'audit et organisation de l'audit (trois
  jours, neuf créneaux, cinq participants), deux évaluations par le clausier, deux sites fictifs rattachés au périmètre de l'organisation (avec leurs fournisseurs
  et une action), fournisseurs du périmètre, cartographie (vues contexte et processus), chronologie du RETEX d'un incident, plans de continuité et exercice,
  plan de contrôle, registre des preuves, une seconde tâche récurrente et le plan d'action d'un risque du registre (traitement relié par « Traite » et son
  action). Tout passe par l'API publique ; données entièrement fictives, dates relatives au jour du chargement. Aucune migration, aucune action sur le serveur.
  _(Session « Projet audit_suivi Coeur ».)_

### Retiré

- **Correspondances entre référentiels et rapprochements**, sur décision du RSSI du 12/11/2026
  ([ADR 0089](docs/adr/0089-simplification-du-menu-conformite.md), lot 3) : services, routes `/api/library/mappings*`, `/api/grc/:smsi/rapprochements*` et
  `/api/grc/:smsi/mappings/:id/validate`, tables `lib_mappings`, `lib_mapping_history` et `grc_rapprochements` (migration `059`), type de fiche « mapping »,
  champ `mappings` du format d'import d'un référentiel (JSON et feuille Excel « Correspondances »), section « correspondances » du rapport de comité, colonne
  « correspondances revues » de la synthèse, notification « Rapprochements à valider » (rappels et réglages supprimés par la migration), schémas partagés et
  tests. Le **kit IA** importe toujours ses contrôles et ses annexes de veille, mais plus ses correspondances vers l'ISO/IEC 27001 et l'HDS (un fichier de
  correspondances est ignoré). Sont conservés : les référentiels, les liens « met en œuvre » faits à la main d'une mesure vers une exigence et la couverture par
  exigence de la Bibliothèque, déplacée dans son propre module ; dans sa réponse (`GET /api/grc/:smsi/couverture`), `toValidate` et l'état `to_validate`
  disparaissent (une exigence est couverte ou non couverte). La Configuration GRC (tables de correspondance des méthodes de risque) est inchangée. Les fiches
  « mapping » déjà importées restent inertes dans l'historique immuable. _(Session « Projet audit_suivi Coeur ».)_

- **Module « Applications à intégrer » (analyse d'écart GAP) et applications de la cartographie**, sur décision du RSSI du 12/11/2026
  ([ADR 0089](docs/adr/0089-simplification-du-menu-conformite.md), lot 2) : service, routes `/api/gap*`, table `suivi_app_gaps` (migration `058`), schéma partagé,
  rubrique d'export Excel « GAP — Applications » (groupe `apps`), démonstration, jeu de test et tests. Les **nœuds « application »** disparaissent de la
  cartographie (type d'objet, génération, palette « Construire », fiche, légende), de même que le lien application → fournisseur ; les cartes déjà enregistrées
  sont nettoyées par la migration. La clé `appGaps` d'un fichier de l'outil historique est écartée sans rien dire à l'import. Les fournisseurs, sites et
  infrastructures de la cartographie sont inchangés. _(Session « Projet audit_suivi Coeur ».)_

### Corrigé

- **Droits (campagne de recette du 12 et 13/11/2026, lot 1)** :
  - **BUG-051, un périmètre n'est visible que par rattachement** ([ADR 0095](docs/adr/0095-sans-rattachement-rien-ne-est-visible.md), qui amende l'[ADR 0092](docs/adr/0092-refonte-des-droits-pyramide-des-perimetres.md), décision du RSSI du 14/11/2026) :
    le périmètre commun suit la pyramide comme les autres. Un compte sans rattachement ne voit rien ; rattaché à un enfant, il ne voit que ce périmètre et ses descendants (le parent et le périmètre commun
    lui répondent 404, en lecture comme en écriture) ; rattaché au parent, il voit le parent et ses enfants ; rattaché à la racine, il garde tout. Règle unique en base (`grc_smsi_visible`, migration `062`, fonction
    de lecture seule), reprise par l'accès, la liste des périmètres, les responsables proposables et les rappels d'échéance.
  - **BUG-041, sources sous un sous-périmètre** (rejeu de la recette du 14/11/2026) : la recherche de références propose les mesures communes et les processus, objectifs et indicateurs du périmètre.
    _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_
  - **BUG-049, archivage des registres** : seul le gestionnaire du registre (ou un administrateur) l'archive, et le désarchive par la nouvelle commande
    `POST /api/registres/:id/desarchivage` (bouton « Désarchiver le registre » sur la fiche). Un contributeur reçoit 403, un compte sans accès 404.
  - **BUG-050, chronologie RETEX** : retirer un événement exige le droit de suppression des incidents ; l'événement retiré est conservé au journal d'audit.
  - **BUG-075, revue de direction validée** : elle ne se modifie plus que par un administrateur du pilotage (qui la rouvre) ; un contributeur reçoit 403.
  - **BUG-044, incidents et cellules de crise par périmètre** : un incident (et ses événements RETEX) et une cellule de crise relèvent d'un périmètre (`smsi`, périmètre commun
    pour les entrées existantes) ; le registre n'affiche et n'ouvre que les périmètres du lecteur, l'écran crée dans le périmètre affiché (`GET /api/incidents?smsi=`,
    `GET /api/crise?smsi=`). Les contacts (désignés par leur rang, conservé même quand la vue n'en montre qu'une partie) et les scénarios de crise suivent le même périmètre (`POST /api/crise/contacts` et `/scenarios` acceptent `smsi`). _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_

- **Données et chiffres faux (campagne de recette, lot 2)** :
  - **BUG-040, applicabilité** : enregistrer la fiche d'une mesure jamais examinée ne la déclare plus « applicable » ; la fiche porte une coche « Applicabilité examinée »
    (l'applicabilité n'est écrite que si elle est décidée) ; **BUG-065** : un niveau de mise en œuvre est refusé (422) tant que l'applicabilité n'est pas décidée
    (clauses ISO exceptées), à la DdA comme dans la fiche.
  - **BUG-041, écart et DdA** : un écart rattaché à l'exigence d'un référentiel appliqué (`requirement:…`) est repris par la DdA, comme un rattachement historique
    (mesure en écart, indicateur « Total avec écart ouvert »).
  - **BUG-039, acceptation d'un risque** : refusée (422) tant que le risque n'a pas de niveau apprécié ; **BUG-024** (arbitrage du RSSI du 13/11/2026) : la matrice est
    obligatoire pour apprécier un risque : tous les modèles de méthode en fournissent une, une méthode sans matrice est refusée à l'aperçu, à la publication et au
    choix, et un nouveau risque ne se rattache pas à une telle méthode. Les versions déjà publiées restent lisibles.
  - **BUG-043, compteur « Continuité »** : tous les plans (PCA, PRA, PCRA, plans d'activité) sont comptés au tableau de bord, sur les cartes des périmètres et au mur
    (le champ `continuite.pcra` de l'API devient `continuite.plans`).
  - **BUG-045, RETEX** : la gravité maximale reste « Non renseignée » tant qu'aucune gravité n'est saisie sur la chronologie.
  - **BUG-047 et BUG-048, réglages des référentiels** : le référentiel complémentaire actif est désigné par son identifiant (la liste l'affiche, l'enregistrer ne le
    désactive plus) ; la catégorie d'entité NIS 2 se remet à « Non renseignée » (la valeur vide est enregistrée). _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_
- **Exports (campagne de recette, lot 3)** : **BUG-038** : « Contexte du SMSI » reprend les fiches saisies à l'écran (contexte, parties intéressées, SWOT, rôles) du
  périmètre demandé (`GET /api/suivi/export?perimetre=`, sélecteur « Périmètre exporté » de la page Exports) ; **BUG-046** : le type d'écart exporté est celui de
  l'écran (« Piste de progrès » n'est plus libellé « Point sensible ») ; **BUG-058** : nouveaux groupes « Gestion des risques » (registre, plan de
  traitement, études EBIOS RM) et « Continuité et revues » (plans, exercices, revues de direction), repris par l'export complet ; les groupes « Incidents et crise » et « Preuves et documents » reprennent aussi le RETEX des incidents, les scénarios de crise et le registre documentaire (fiches, sans le contenu des fichiers). _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_
- **Lots 4 à 6 de la campagne de recette (première partie)** :
  - **BUG-031 et BUG-042, revue de direction** : les entrées sont celles de l'ISO/IEC 27001:2022, 9.3.2 (l'ISO 9001 n'est plus suivie pour le moment, ADR 0036 amendée) ;
    chaque périmètre prépare sa propre revue, et un périmètre enfant qui hérite des référentiels du parent remonte dans la revue du parent. **BUG-070** : les incidents
    entrent dans la revue (entrée d 2), au tableau de bord et à la synthèse du mur (`incidents`).
  - **BUG-062** : les rubriques communes à toute l'organisation (plans d'audit et annuels, clausier, fournisseurs) le disent sous un autre périmètre
    au lieu de laisser croire que le sélecteur les filtre. **BUG-071** : la revue des accès indique les accès aux périmètres de chaque compte.
  - **BUG-056** : « Créer les actions pour les écarts » du clausier crée une action par point (responsable : la personne qui crée ; échéance : 30 jours) au plan d'actions, et ne se
    rejoue pas (409). **BUG-077** : un identifiant d'écart archivé n'est jamais réattribué (plus d'erreur 500).
  - **BUG-054** : plus de plantage au troisième clic sur un critère d'évaluation fournisseur. **BUG-067** : le responsable d'une action de scénario de crise n'est plus perdu à
    l'enregistrement du texte. **BUG-069** : bandeau rouge « Crise réelle en cours » sur toutes les pages tant qu'une cellule réelle est ouverte. **BUG-052** : « Archiver la
    fiche » dans les fiches du Pilotage. **BUG-074** : les listes des tableaux restent lisibles au téléphone. **BUG-076** : les plans de continuité et leurs exercices relèvent
    du module « Incidents et PCA/PRA ». **BUG-072** : une date de test de restauration dans le futur est refusée.
  - **BUG-073** : une version de l'état contient les modules repris dans des tables (elle se télécharge et se restaure). **BUG-060** : les mesures proposées pour un traitement portent
    leur référence (A.8.13, HDS 12…), sans doublon d'exigence. **BUG-061** : un scénario EBIOS RM dont les niveaux viennent d'échelles publiées de quatre niveaux se place dans
    la matrice. **BUG-059** : acceptabilité, option de traitement et état de l'appréciation en français (carte, étude, rapport). **BUG-057** : messages de validation en français,
    avec le libellé du champ. _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_
- **Une seule source par objet (campagne de recette, lot 5)** :
  - **BUG-053** : le PESTEL reprend les menaces et opportunités des SWOT et les enjeux des fiches de contexte saisis à l'écran, pour tout périmètre (classement par périmètre) ;
    la carte du contexte reprend ces enjeux et les parties intéressées saisies ; un SWOT saisi à l'écran se rattache à un processus par un lien.
  - **BUG-063** : la couverture d'un référentiel reprend, pour une exigence non évaluée, l'applicabilité et le niveau de la déclaration d'applicabilité portant le même
    identifiant (une évaluation enregistrée l'emporte) ; la page « Applicabilité et justifications » et la DdA écrivent déjà la même source.
  - **BUG-066** (partiel) : les exercices de continuité saisis à l'écran sont proposés à l'ouverture d'une
    cellule de crise (`plan: object:<id>`) ; ils ne sont pas marqués « Réalisé » à la clôture ; ils sont comptés dans « Plans du SMSI », et la clôture d'une cellule marque la fiche de l'exercice « Réalisé » (date de clôture, synthèse de la main courante en observations) ; le résultat reste à saisir par une personne (rien n'est inventé). Le plan de l'outil de suivi est déjà marqué « Réalisé » à la clôture.
    _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_
- **BUG-055, objectifs, indicateurs et processus : un seul modèle** ([ADR 0094](docs/adr/0094-objectifs-indicateurs-processus-par-perimetre.md), décision du RSSI) : le modèle de l'outil de
  suivi (mesures, calcul, liens, cartes de processus, champs ISO 9001) est disponible dans tous les périmètres ; chaque fiche porte son périmètre (`smsi`, sans migration), les liens
  restent dans le périmètre, les opérations hors périmètre répondent 404. Les rubriques Processus, Objectifs, Indicateurs, Cartes de processus et Boîtes de pilotage fonctionnent sous tout
  périmètre ; la revue de direction (d4) compte les fiches du périmètre et de ses enfants héritiers ; la Synthèse d'un périmètre affiche sa carte « Objectifs et indicateurs ». L'état du suivi, la Synthèse
  et l'export ne servent que les fiches (processus, objectifs, indicateurs, plans, incidents) des périmètres lisibles. Les fiches natives `process`, `objective`, `indicator` ne sont plus proposées à la saisie.
  _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_
- **BUG-062, plans d'audit et annuels par périmètre** (décision du RSSI) : chaque action de plan (audit, exercice, formation, sensibilisation, calendrier) porte un périmètre (`smsi`, périmètre
  commun par défaut) ; `GET /api/plans` et `POST /api/plans` acceptent `smsi`, les opérations par identifiant refusent (404) un périmètre non lisible, et la Synthèse ne compte que les
  actions des périmètres lisibles. Les pages concernées ne sont plus signalées « communes ». Clausier et fournisseurs restent communs. _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_
- **BUG-062, déclaration d'applicabilité par périmètre** ([ADR 0096](docs/adr/0096-declaration-d-applicabilite-par-perimetre.md), décision du RSSI) : le périmètre commun garde la DdA de l'outil
  de suivi, chaque autre périmètre a la sienne (migration `061`, table `dda_perimetres`, additive) ; une mesure sans décision y reste « non examinée ». `GET /api/dda` et
  `PATCH /api/dda/:id` acceptent `smsi` ; la couverture d'un référentiel reprend la DdA du périmètre. Aucune reprise de la DdA du parent. _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_
- **Compléments (BUG-070, BUG-059)** : le rapport de pilotage contient une section « Incidents » du périmètre ; le mode de calcul d'une méthode s'affiche en français dans l'éditeur ;
  la phrase annonçant une diapositive « Revue des incidents » inexistante est remplacée. _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_
- **Listes de choix (BUG-068, BUG-057, BUG-022)** : 54 listes qui se désélectionnaient par un second clic (périmètre affiché, accès au périmètre, stratégie du
  traitement, import…) gardent leur valeur ; un test interdit désormais toute liste sans `allowDeselect={false}` ou `clearable`. _(Session « Correctifs de la campagne de recette (BUG-038 à BUG-077) ».)_

- **Documentation alignée sur le code** : versions de la pile du DAT (Node 26, TypeScript 6.0.3, Mantine 9.7.3, React Router 8.5.0, Vite 8.3.4, Vitest 5.0.5,
  PostgreSQL 18, etc.), « Node 26 » dans CONTRIBUTING, ARCHITECTURE, le guide d'installation et HANDOVER ; l'état du 11/10 de PROJECT_STATUS précise que
  PostgreSQL 17 précède le passage à 18 (ADR 0035). Aucun changement de code.

## [6.3.0] — 2026-11-12

Version mineure : trois migrations SQL (`052` additive, `053` et `054` destructives), aucune nouvelle dépendance. Elle apporte la **porte de lecture
autorisée entre modules** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md)) et le durcissement des droits, des registres, de
l'authentification et de l'exploitation issus d'un audit externe, les **référentiels de périmètre en copie** ([ADR 0082](docs/adr/0082-referentiels-du-perimetre-copie-et-application.md)),
le support de **Rocky Linux 10** comme serveur ([ADR 0085](docs/adr/0085-support-de-rocky-linux-10.md)), et retire les modules **CRRC**, **Investissements**
(Budget) et **Revues des accès** ainsi que le **BIA**. Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

**Mise à jour depuis la 6.2.1** (depuis l'interface web ou `scripts/mettre-a-jour.sh`) : **aucune action sur le serveur**, mais **trois migrations
automatiques**, appliquées au démarrage de `app` : `052` (additive) et **`053` et `054`, destructives**. La sauvegarde automatique d'avant mise à
jour précède la mise à jour et reste le seul retour arrière.

- **`052` : référentiels des périmètres** (additive, durée négligeable). Chaque référentiel déjà rattaché à un périmètre devient la **copie** de ce
  périmètre, nommée « <référentiel> (PRIVE - <périmètre>) », au statut « appliqué » (il reste suivi en conformité comme avant) ; un « Désactiver ici »
  d'un référentiel hérité reste une surcharge qui suit la copie du parent. Aucune évaluation, aucun lien, aucun rapprochement n'est réécrit. Les
  intégrations qui rattachent un référentiel par l'API puis l'évaluent doivent désormais l'appliquer (`statut: "applique"`). _(Session « Référentiel
  library management ».)_
- **`053` : retrait des modules CRRC et Investissements** ([ADR 0084](docs/adr/0084-retrait-des-modules-crrc-et-investissements.md)) : les
  établissements, ressources, sauvegardes, restaurations, alertes et offres CRRC et le plan d'investissement (Budget) sont **supprimés
  définitivement**. Exporter avant (Exports Excel de la version précédente) si ces données doivent être conservées. Les droits `crrc` et
  `investissements` disparaissent des rôles et des attributions.
- **`054` : retrait du module « Revues des accès »** des applications ([ADR 0087](docs/adr/0087-retrait-du-module-revues-des-acces.md)) : la table des
  revues est **supprimée définitivement** ; les revues d'accès se suivent par une tâche récurrente du Pilotage, et l'export de la revue des accès des
  comptes (Administration) est inchangé.
- **Retrait du BIA** ([ADR 0088](docs/adr/0088-retrait-du-bia.md)) : le type d'objet « analyse d'impact sur l'activité » disparaît du Pilotage.
  **Pas de migration** : une instance de test qui contient des fiches BIA doit être **réinstallée** ; les plans de continuité et les exercices sont
  conservés.

_(Session « Projet audit_suivi Coeur ».)_

### Sécurité

- **Authentification** : une clé de sécurité suspendue reste un facteur enregistré ; elle n'abaisse plus l'assurance exigée
  à la connexion ni à la ré-authentification (seul un compte sans aucun facteur enregistré reste connectable par mot de
  passe). Le cookie de session et celui de l'écran mural ne sont lus que sous le nom que le serveur émettrait pour la
  requête : sur HTTPS, uniquement le nom préfixé `__Host-`. Aucune action sur le serveur. _(Session « Projet audit_suivi
  Coeur ».)_

- **Registres restreints et périmètres** (ADR 0043) : la carte des risques, son graphe et le rapport de comité, les
  aperçus de déplacement et de périmètres, l'import Tenacy, l'historique et l'export des décisions de pilotage, ainsi que
  le registre des usages de la configuration GRC ne renvoient plus que ce que la personne peut lire (ce qui ne se lit pas
  est compté, jamais nommé). Une action issue d'une décision sur une fiche de registre restreint se range dans un plan
  d'accueil choisi par l'auteur (champ facultatif `registreId` de la décision ; l'écran de décision propose le choix).
  Une ligne d'import Tenacy visant un écart que la personne ne gère pas est « refusée (droits) ». Aucune action sur le
  Déplacer un élément vers un registre ne donne pas à un contributeur de module une autorité d'attribution qu'il n'avait pas et ne
  le rend pas restreint : le rôle donné automatiquement au créateur d'un registre ne suffit pas (ADR 0067 §1 et §3).
  serveur. _(Session « Projet audit_suivi Coeur ».)_
- **Droits par module** (ADR 0010) : les vues des modules repris ne renvoient plus les clés d'un module que la personne ne
  peut pas lire (écarts, échéance de clôture, déclaration d'applicabilité) ; écrire la déclaration d'applicabilité exige
  aussi `pilotage:modifier`. La simulation d'import, le rapport enregistré et le téléchargement du fichier brut se limitent
  aux modules lisibles ou exportables (un fichier illisible n'est plus servi). Les noms d'objets copiés dans les cartes ne
  sortent que pour qui lit le module source. L'annuaire des responsables est réservé à qui peut désigner un responsable
  dans le périmètre (modification d'un module métier ou rôle de registre). Aucune action sur le serveur. _(Session
  « Projet audit_suivi Coeur ».)_

- **Porte de lecture autorisée entre modules** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md),
  acceptée le 11/11/2026) : nouvelle portée de lecture (`apps/api/src/acces/portee.ts`) qui applique, avec les droits du lecteur, le droit
  de module, le périmètre, le registre restreint et le rôle attribué, et sur laquelle les lectures transverses seront
  branchées une à une. Fondation seule : aucun branchement, aucun changement de comportement, aucune migration. Aucune
  action sur le serveur. _(Session « Projet audit_suivi Coeur ».)_
- **Exploitation et chaîne de mise à jour** : le mot de passe SMTP est lié à son relais (changer serveur, port, chiffrement,
  compte ou autorité le supprime : il faut le ressaisir) ; une restauration lancée depuis l'interface exige un code de
  double authentification ; après une restauration, la clé de secours et l'adresse du site en service sur le serveur font foi
  (réalignement unique, journalisé) ; une sauvegarde déclarée vérifiée passe le contrôle de la restauration et refuse les liens
  dans `caddy/data` ; le service `init` attribue les dossiers du frontal par descripteurs et `restore.sh` arrête aussi le
  frontal (sauf pendant une mise à jour web, où il reste en service pour la page de maintenance) ; le canal de publication est lié à la révision signée (stable seul, `UPDATE_CHANNEL=development` pour accepter les
  préversions, repli sur les étiquettes réservé aux déploiements déclarés privés) ; `mettre-a-jour.sh` vérifie et épingle
  l'empreinte tirée et non l'étiquette. Le guide décrit la vérification facultative d'une installation neuve et les réglages
  GitHub à contrôler. **Action sur le serveur : aucune** ; option facultative `UPDATE_CHANNEL` dans `.env`.
  _(Session « Projet audit_suivi Coeur ».)_
- **Lecture de l'état historique par la porte** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md),
  sous-chantier 2a) : les vues natives des modules repris (audit, DdA, GAP, incidents, plans, CRRC, investissements, crise,
  évaluations des fournisseurs, revues d'accès) lisent l'état historique rédigé par la porte de lecture, après le contrôle du
  droit du module. Comportement inchangé (mêmes clés masquées, mêmes refus). Aucune action sur le serveur.
  _(Session « Projet audit_suivi Coeur ».)_
- **Carte des risques et rapport de comité par la porte** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md),
  sous-chantier 2b) : la carte des risques (projection, graphe, traversée des références liées) et le rapport de comité
  appliquent le droit du module et le masque des registres restreints par la porte de lecture, au lieu de règles écrites sur
  place. Comportement inchangé pour les droits existants ; un objet d'un module désactivé n'apparaît plus dans le graphe,
  comme dans les listes. Aucune action sur le serveur. _(Session « Projet audit_suivi Coeur ».)_
- **Pilotage par la porte de lecture** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md), sous-chantier
  2c) : l'historique des décisions, l'export du registre, les indicateurs d'amélioration, la revue de direction, les boîtes et
  les cartes de processus obtiennent l'état historique rédigé, les registres restreints masqués et la lisibilité des
  références citées par la porte, au lieu de règles écrites sur place. Comportement inchangé pour les droits existants ; une
  référence dont la résolution est refusée pour une autre raison qu'un droit (module désactivé, par exemple) est masquée au
  lieu de faire échouer la lecture. Aucune action sur le serveur. _(Session « Projet audit_suivi Coeur ».)_
- **Catalogue de configuration par la porte de lecture** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md),
  sous-chantier 2e) : la liste, les compteurs, les usages et l'étude d'impact du catalogue de configuration GRC ne retiennent
  que les consommateurs et variantes d'un périmètre lisible, par la porte de lecture (cache par périmètre), au lieu de trois
  caches écrits sur place. Comportement inchangé pour les droits existants. Les chemins d'écriture sous transaction (déplacement,
  import Tenacy) restent sur les primitives GRC, ce que l'ADR consigne. Aucune action sur le serveur.
  _(Session « Projet audit_suivi Coeur ».)_
- **Tableau de bord par la porte de lecture** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md),
  sous-chantier 2g) : la portée des agrégats du tableau de bord (périmètres lisibles, registres restreints masqués) vient de la
  porte de lecture, comme les listes. Comportement inchangé pour les droits existants. Les opérations système (garde de purge
  des documents, conservation, contrôle des relations) lisent tout par construction et l'annuaire des responsables est interne
  au module GRC : ils ne passent pas par la porte. Aucune action sur le serveur. _(Session « Projet audit_suivi Coeur ».)_
- **Export Excel et simulation d'import par la porte de lecture** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md),
  sous-chantier 2f) : l'export Excel du suivi et la simulation d'import lisent l'état historique rédigé par la porte de lecture ;
  la simulation compare le fichier à cet état, en plus de la rédaction du rapport. Comportement inchangé pour les droits
  existants. L'export complet au format historique et l'application d'un import gardent l'état brut (droit d'exporter exigé
  sur chaque clé, écriture sous verrou). Aucune action sur le serveur. _(Session « Projet audit_suivi Coeur ».)_
- **Garde-fous d'architecture des accès** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md), chantier 4) :
  un test d'architecture refuse toute nouvelle lecture directe des tables GRC partagées ou de l'état historique brut hors d'une
  liste blanche justifiée (entrées périmées refusées, dette plafonnée) ; le test des droits vérifie que chaque route dont le
  service décide de l'accès est appelée par un test qui contrôle un refus. Deux routes sans test de refus en ont reçu un
  (ordre des actions d'un plan, synthèse des périmètres). Aucune modification de comportement. Aucune action sur le serveur.
  _(Session « Projet audit_suivi Coeur ».)_

### Ajouté

- **Rocky Linux 10 comme serveur d'installation** ([ADR 0085](docs/adr/0085-support-de-rocky-linux-10.md), acceptée) : le guide
  d'installation donne les variantes `dnf`, `firewalld` et Docker CE pour Rocky Linux 10 (SELinux reste en mode `enforcing`), les
  messages des scripts indiquent l'installation d'`age` sur les deux familles, et la CI rejoue le guide dans une machine virtuelle
  Rocky Linux 10 et dans une machine virtuelle Debian 12 (jusque-là non rejouée). Aucune action sur un serveur existant. _(Session « Projet audit_suivi Coeur ».)_

- **RSSI virtuel** (recette, sans effet sur l'application) : sous-agent Claude Code `rssi-virtuel` (persona de RSSI d'un groupement de santé
  certifié ISO/IEC 27001:2022 et HDS, scénario en 17 étapes aligné sur le parcours ISO 27001 / HDS, jeu de données fictif,
  pilote de navigateur sans dépendance ajoutée) et harnais de non-régression sur pile Docker éphémère
  (`tests/e2e/rssi-virtuel/lancer.sh` : installation, déclaration d'applicabilité, écarts, huit invariants du SMSI, journal
  d'audit), lancé à la main ou chaque semaine par le workflow « RSSI virtuel », hors des contrôles exigés pour fusionner.
  Premier passage : quatre constats ouverts (BUG-016 à BUG-019), suivis par des tests `test.fail`. Guide :
  `docs/05_RECETTE/RSSI_VIRTUEL.md`. _(Session « Agent RSSI virtuel ».)_

### Modifié

- **Bibliothèque figée, référentiels du périmètre en copie, puis appliqués** ([ADR 0082](docs/adr/0082-referentiels-du-perimetre-copie-et-application.md)) :
  la bibliothèque ne se personnalise plus (« Créer une copie » et « Ajouter une exigence » retirés ; chaque édition est
  immuable, une nouvelle édition reste importable). Attribuer un référentiel à un périmètre (Périmètres → « Référentiels »)
  en crée une **copie propre au périmètre**, nommée « <référentiel> (PRIVE - <périmètre>) », en préparation, que l'on
  modifie librement : ajout, modification ou retrait
  d'exigences, nouveau domaine, renommage, historique des versions. **Appliquer** la copie en fait un référentiel suivi en
  conformité (couverture, évaluations, rapprochements, plan d'écarts) ; elle reste modifiable et peut repasser en
  préparation sans perte. Les sous-périmètres qui héritent suivent la copie du parent (désactivable chez eux) ; attribuer chez
  l'enfant lui donne sa propre copie. « Reprendre l'édition N » remplace la copie par une nouvelle édition de la
  bibliothèque. Renommer un périmètre propose de renommer aussi ses copies « (PRIVE - <ancien nom>) » avec le nouveau nom
  (option `renommerCopies` de `PATCH /api/grc/smsis/:id`). L'assistant « Analyser un service » applique les référentiels cochés. Nouvelles routes
  `PUT /api/grc/:smsi/framework-attachments/:id/statut`, `GET|PUT /api/grc/:smsi/framework-copies/:id`,
  `POST /api/grc/:smsi/framework-copies/:id/requirements`, `DELETE …/requirements/:requirementId` ; routes
  `POST /api/library/frameworks/:id/copy` et `…/requirements` retirées. Migration `052`. _(Session « Référentiel library management ».)_
- **Routes GRC découpées par sous-domaine** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md), chantier 5) :
  `routes/grc.ts` (106 routes) est réparti dans `routes/grc/` (périmètres, objets et tâches, référentiels et bibliothèque,
  fournisseurs, risques et méthodes), sans changement d'URL, de schéma ni de niveau d'accès : le document OpenAPI est identique
  (377 chemins, mêmes opérations). Aucune action sur le serveur. _(Session « Projet audit_suivi Coeur ».)_
- **Routes des modules repris découpées par module** ([ADR 0083](docs/adr/0083-porte-de-lecture-autorisee-entre-modules.md),
  chantier 5) : `routes/historique.ts` (109 routes) est réparti dans `routes/historique/` (incidents et RETEX, cellule de crise,
  CRRC, audit et déclaration d'applicabilité, autres modules annexes), sans changement d'URL, de schéma ni de niveau d'accès :
  le document OpenAPI est identique (377 chemins, mêmes opérations). Aucune action sur le serveur.
  _(Session « Projet audit_suivi Coeur ».)_

### Retiré

- **Analyse d'impact sur l'activité (BIA)** ([ADR 0088](docs/adr/0088-retrait-du-bia.md)) : type d'objet, formulaire, règles de validation, liens, export, rubrique « Impacts sur l'activité — BIA » du menu Continuité d'activité et compteurs (cartes de périmètre, synthèse, tableau de bord : seuls les PCRA sont comptés). Les plans de continuité et les exercices restent. _(Session « Projet audit_suivi Coeur ».)_
- **Module « Revues des accès »** des applications (page Pilotage → Organisation, routes `/api/revues-acces*`, table, rubrique d'export Excel,
  données de démonstration), sur décision du RSSI ([ADR 0087](docs/adr/0087-retrait-du-module-revues-des-acces.md)) : ces revues se suivent par une
  tâche récurrente du Pilotage. La clé `accessReviews` d'un fichier de l'outil historique est écartée sans rien dire à l'import. La revue des accès des
  **comptes** (Administration) est inchangée. _(Session « Projet audit_suivi Coeur ».)_
- **Modules CRRC (sauvegardes des établissements partenaires) et Investissements (rubrique Budget, « Plan d'investissement »)**,
  ancien et nouveau code, sur décision du RSSI ([ADR 0084](docs/adr/0084-retrait-des-modules-crrc-et-investissements.md)) :
  pages et menus, routes `/api/crrc/*` et `/api/investissements/*`, tables (migration `053`), modules de droits, rubriques
  d'export Excel et données de démonstration. Un fichier de l'outil historique qui contient les clés `crrc` ou `invest` reste
  importable : ces clés sont écartées sans rien dire, et l'export ne les produit plus (schéma 15 inchangé). _(Session « Projet
  audit_suivi Coeur ».)_

## [6.2.1] — 2026-11-11

Version de publication : **aucun changement de fonction par rapport à la 6.2.0**. La publication de l'étiquette `v6.2.0` a échoué au scan Trivy (voir « Corrigé ») et une étiquette ne peut ni être déplacée ni supprimée ; la 6.2.1 est la première version 6.2 publiée. Le contenu fonctionnel est celui de la section [6.2.0] ci-dessous. Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

**Mise à jour depuis la 6.1.0 : aucune action sur le serveur** (depuis l'interface web ou `scripts/mettre-a-jour.sh`), comme indiqué pour la 6.2.0 ci-dessous (migration automatique `051`). La 6.2.0 n'a jamais été publiée : n'installer que la 6.2.1.

### Corrigé

- **Images web et exécutant** : `golang.org/x/net` passe de 0.60.0 à 0.62.0 dans le frontal Caddy et l'exécutant de mises à jour (CVE-2026-78661, déni de service dans l'analyseur HTML, gravité haute, correctif publié en 0.62.0). C'est ce que le scan Trivy de la publication de `v6.2.0` a refusé. _(Session « Projet audit_suivi Coeur ».)_

## [6.2.0] — 2026-11-04

Version mineure : une migration SQL additive (`051`), aucune nouvelle dépendance. Elle apporte les étiquettes des documents et des liens, les modèles d'échelles et de matrices EBIOS RM et MÉHARI, la séparation « Mes rappels » / « Configuration du pilotage » du menu, et une recette automatisée plus stable.

### Notes de mise à jour

**Mise à jour depuis la 6.1.0 : aucune action sur le serveur** (depuis l'interface web ou `scripts/mettre-a-jour.sh`). La migration ci-dessous est automatique et additive.

**Migration automatique `051`** (type des périmètres) : appliquée au démarrage de `app`, durée négligeable ; aucune action sur le serveur. Les périmètres marqués « Entité » ou « Périmètre » deviennent « Organisation » ; aucune donnée supprimée, parents et héritages inchangés. Elle ajoute la colonne facultative de la fiche fournisseur reliée et la règle « sous un fournisseur, seulement des fournisseurs », que les données existantes respectent toutes (elles ne contiennent encore aucun fournisseur). _(Session « Révision gestion des périmètres ».)_

### Ajouté

- **Modèles d'échelles et de matrices EBIOS RM et MÉHARI** (Configuration GRC, onglet « Modèles ») : deux lots proposés à l'adoption, repris sans ajout de documents publics vérifiés le 02/11/2026. **EBIOS Risk Manager** (guide de l'ANSSI 1.5, septembre 2024, Licence Ouverte) : gravité G1 à G4, vraisemblance V1 à V4, niveaux de risque faible, moyen et élevé avec leur acceptabilité, et la matrice 4 × 4 de la cartographie du risque du guide. **MÉHARI 2010** (CLUSIF, « Principes fondamentaux et spécifications fonctionnelles ») : impact et potentialité à quatre niveaux, gravité du risque (toléré, inadmissible, insupportable), grille d'acceptabilité impact × potentialité et critères de classification D, I, C. Les deux lots conviennent aussi à la famille ISO/IEC 27005, qui ne prescrit pas d'échelle ; les exemples de son annexe, payants et non consultés, ne sont pas reconstruits. Chaque carte de modèle affiche sa source, sa licence et sa date de vérification. Le catalogue reste vide à l'installation, rien n'est adopté d'office ; aucune migration, aucune dépendance. _(Session « Configuration ».)_
- **Étiquettes des documents et des liens** (session « Projet audit_suivi Coeur ») : les « mots-clés » deviennent des **étiquettes** que l'on peut filtrer, trier et réutiliser. Dans Documents et liens, un filtre « Étiquettes » (avec le nombre d'emplois de chacune ; masqué sur petit écran pour ne pas allonger l'en-tête de la liste, la recherche trouve aussi les étiquettes) ne garde que ce qui porte **toutes** les étiquettes choisies ; un clic sur une étiquette de la liste l'ajoute au filtre ; une colonne « Étiquettes » s'affiche (tablette et grands écrans, au choix dans « Colonnes »). Les en-têtes Titre, Classification, Catégorie, Taille et Modifié trient la liste (second clic : ordre inverse), les liens se trient par titre, catégorie ou date. La **casse est ignorée** : « RGPD » et « rgpd » sont la même étiquette pour le filtre et pour le comptage (les graphies déjà présentes dans les données sont regroupées sous la plus employée), et une étiquette qui ne diffère d'une étiquette existante que par la casse est **refusée** à la saisie, à l'API (422) comme dans l'interface. La saisie propose les étiquettes déjà utilisées, ce qui évite les doublons, et un dépôt fait pendant un filtrage reprend les étiquettes filtrées. La fiche d'un lien permet enfin de saisir ses étiquettes (l'API les acceptait déjà). Nouvelle route `GET /api/documents/tags` ; paramètres `tags`, `tri` et `ordre` sur `GET /api/documents` et `GET /api/links`. Aucune migration, aucune action sur le serveur ; les mots-clés existants deviennent des étiquettes telles quelles.

### Modifié

- **Menu : « Mes rappels » seul dans le Pilotage, « Configuration du pilotage » dans la Plateforme** ([ADR 0081](docs/adr/0081-configuration-du-pilotage-dans-la-plateforme.md)) : la destination « Rappels et configuration » du menu Pilotage est scindée. « Mes rappels » reste dans le Pilotage ; la page « Configuration du pilotage » (méthodes d'appréciation, politique métier, accès aux périmètres) devient une carte de la page Plateforme, à côté des échelles et matrices. Aucune adresse ni aucun droit ne change : `/pilotage/configuration` et `/pilotage/rappels` restent valables (anciens signets et liens compris), la carte n'apparaît qu'aux personnes qui lisent le Pilotage, comme l'ancienne rubrique. Aucune migration. _(Session « Projet audit_suivi Coeur ».)_
- **Périmètres : une organisation ou un fournisseur** ([ADR 0039 amendée](docs/adr/0039-hierarchie-des-perimetres.md)) : le champ « Niveau » (organisation, entité, périmètre) devient « Type », à deux choix, Organisation ou Fournisseur. Le rattachement ne change pas : une organisation A peut avoir pour enfants les organisations B et C et un fournisseur. La liste indique « Fournisseur · rattaché à A », le graphe dessine la carte d'un fournisseur en tirets. L'API refuse les anciennes valeurs `entite` et `perimetre`. Un fournisseur n'a pour enfants que des fournisseurs (ses sous-traitants) ; il peut être relié à sa fiche du registre des fournisseurs, qui n'apparaît alors plus comme « Fournisseur extérieur » dans le graphe. _(Session « Révision gestion des périmètres ».)_
- **Édition magnétique du tableau de bord de l'accueil** ([ADR 0078](docs/adr/0078-disposition-et-partage-du-tableau-de-bord.md), lot 2d) : en « Modifier la disposition », une dalle se saisit par sa surface (ou sa poignée) et suit le pointeur ; une ombre bleue presque transparente montre sa place d'arrivée pendant que les autres se poussent. Son bord droit se tire pour changer sa largeur, aimantée sur ¼, ⅓, ½, ⅔ ou toute la largeur (flèches gauche et droite au clavier). Placement magnétique, activé par défaut : au lâcher, une fin de rangée restée libre est comblée par la dalle suivante qui y tient. Au doigt, le glissé reste sur la poignée. Format enregistré inchangé, aucune migration. _(Session « poivre et suites ».)_
- **Chronologie générée du RETEX ajustée à la fenêtre** : l'écran (bandeau, scène, frise des étapes, commandes) tient dans la hauteur restante de la fenêtre, ou du plein écran, sans défilement vertical ; la scène se réduit en gardant ses proportions, et une fenêtre basse resserre le bandeau, la frise et les commandes. Aucune donnée ni route modifiée. _(Session « poivre et suites ».)_
- **Périmètres : le graphe s'affiche par défaut** : la page Périmètres s'ouvre sur le graphe (organisations, fournisseurs et leurs compteurs) ; la liste reste accessible d'un clic. _(Session « Révision gestion des périmètres ».)_
- **Fournisseur critique** : case à cocher dans la fiche du fournisseur (même donnée que la colonne « Critique » du registre). Le périmètre fournisseur relié l'affiche. _(Session « Révision gestion des périmètres ».)_
- **Boîtes de pilotage** (Pilotage, Objectifs et indicateurs, onglet « Boîtes de pilotage ») : cartes plus lisibles. Le nom complet de chaque indicateur s'affiche sur sa propre ligne (il était tronqué), avec en dessous la valeur, la tendance, la cible et l'état (la valeur et la cible étaient coupées caractère par caractère) ; le titre du processus et le pilote passent en tête, l'état le plus défavorable à droite ; les chiffres du registre (actions ouvertes et en retard, risques liés, séries récurrentes, prochaine échéance) sont regroupés dans un encadré à deux colonnes ; colonnes plus larges (trois cartes par ligne sur un écran de bureau, une sur téléphone) ; toutes les boîtes ont la même taille (hauteur de la plus haute) et leur encadré de chiffres aligné en bas. Affichage seulement : calculs, données et droits inchangés. Aucune migration.

### Retiré

- **Nature d'un périmètre** (SMSI, SMQ, SMI…) : n'est plus proposée ni affichée sur la page Périmètres et le graphe ; un système de management est l'ensemble de ses éléments, pas une étiquette. La valeur déjà enregistrée reste en base, inchangée. _(Session « Révision gestion des périmètres ».)_

### Corrigé

- **Tests de bout en bout** (session « Projet audit_suivi Coeur », chantier Playwright) : la capture « liste-fiche » à 390 px échouait à la première tentative puis passait au rejeu. Cause trouvée grâce à la liste des présences jointe aux captures : les fichiers de test précédents laissent des pages ouvertes (par exemple celle de la Rédactrice), qui continuent d'envoyer leur présence toutes les 20 s ; un échec redémarre le worker, les ferme, et le rejeu voit alors une pile propre. `tous-ecrans.spec.ts` ferme maintenant ces pages avant ses captures et attend l'expiration de leur présence (45 s au plus). Aucune capture de référence modifiée.
- **Documents de pilotage** : le backlog, le registre (`REGISTRES.json`) et l'ADR 0077 citaient la v6.0.0, jamais publiée ; ils désignent maintenant la 6.0.1, première version 6 publiée (addendum à l'ADR 0077). Aucun changement de code. _(Session « Projet audit_suivi Coeur ».)_
- **Tests de bout en bout : connexions de la recette** (session « Projet audit_suivi Coeur », BUG-015) : une cascade de refus « Trop de tentatives » pouvait faire échouer des dizaines de tests dès qu'un test instable était rejoué, parce que la suite approchait la limite de connexion de l'API. Un relevé des connexions par tranche de 5 minutes est maintenant écrit dans le journal de la CI, et les tests réutilisent des sessions enregistrées : 6 connexions complètes sur toute la suite, contre 19. Les limites de l'application ne changent pas.

## [6.1.0] — 2026-10-31

Version mineure : trois migrations SQL additives (`047`, `049`, `050`), aucune nouvelle dépendance. Elle apporte le tableau de bord de l'accueil personnalisable, la collecte du RETEX d'incident, l'ordre du menu personnalisable et le regroupement des parcours guidés, et retire les restes des anciens formats de sauvegarde. Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

**Mise à jour depuis la 6.0.1 : aucune action sur le serveur** (depuis l'interface web ou `scripts/mettre-a-jour.sh`). Les trois migrations ci-dessous sont automatiques et additives. Un seul point à surveiller : un compte à **rôle personnalisé** perd la modification de sa disposition d'accueil tant que le droit `tableau_de_bord:modifier` n'est pas ajouté à son rôle (détail plus bas).

**Migration automatique `047`** (disposition du tableau de bord) : additive, appliquée au démarrage de `app`, durée négligeable ; aucune action sur le serveur. Sans disposition enregistrée, l'accueil garde la disposition actuelle.

**Migration automatique `050`** (partage du tableau de bord et droit dédié) : additive, appliquée au démarrage de `app`, durée négligeable ; aucune action sur le serveur. **Droit nouveau** `tableau_de_bord:modifier` : les rôles prédéfinis Administrateur, RSSI et Contributeur l'ont ; un compte qui n'a qu'un **rôle personnalisé** ne peut plus modifier sa disposition tant qu'un administrateur n'ajoute pas « Tableau de bord de l'accueil : Créer et modifier » à ce rôle (Administration, Rôles). _(Session « Dashboard maquette personnalisable ».)_

Aucune action sur le serveur : la migration additive `049_retex_contributions.sql` (notifications de RETEX sans SMSI ni objet) est appliquée au démarrage ; aucune donnée existante n'est modifiée. (session « Intégration module RETEX incidents »)

### Ajouté

- **Disposition du tableau de bord de l'accueil** ([ADR 0078](docs/adr/0078-disposition-et-partage-du-tableau-de-bord.md), lot 2a) : bouton « Modifier la disposition » ; chaque personne déplace ses dalles au glisser (souris ou doigt) ou au clavier, choisit leur largeur, les masque et les réaffiche, puis enregistre. Sa disposition la suit sur tous ses appareils ; « Revenir à la disposition par défaut » la supprime. Un administrateur peut proposer une disposition à tous, sans remplacer celles déjà enregistrées (journalisé). Seuls l'ordre, les largeurs et les dalles masquées sont enregistrés : les valeurs restent filtrées selon les droits de chacun. _(Session « Dashboard maquette personnalisable ».)_
- **Réglages des dalles du tableau de bord** ([ADR 0078](docs/adr/0078-disposition-et-partage-du-tableau-de-bord.md), lot 2c) : en mode « Modifier la disposition », « Réglages » sur une dalle permet de choisir ses seuils de couleur (orange et vert à partir de…), une cible (trait sur la jauge ou les barres) et sa visualisation (anneau, barres ou histogramme pour les répartitions ; barres ou tableau pour les taux par référentiel ; jauge ou chiffre clé pour les indicateurs ; seuils du compte à rebours de l'audit sur la carte phare), avec aperçu immédiat. Les réglages sont enregistrés, copiés et partagés avec la disposition ; sans réglage, l'accueil ne change pas. Choix d'affichage seulement : l'écran mural et le Pilotage gardent leurs seuils. Aucune migration. _(Session « Dashboard maquette personnalisable ».)_
- **Partage du tableau de bord de l'accueil** ([ADR 0078](docs/adr/0078-disposition-et-partage-du-tableau-de-bord.md), lot 2b) : « Partager » envoie sa disposition, en lecture, à des personnes ou à des groupes choisis dans une liste avec recherche ; la personne qui la reçoit choisit le « Tableau affiché » (le sien, celui de l'organisation ou « Tableau de bord de <auteur> ») et peut le « Copier comme mon tableau ». Seule la disposition est partagée : chacun voit les chiffres avec ses propres droits. Ajout et retrait de destinataires journalisés (`tableau_de_bord.partage_modifie`), sans notification. Nouveau droit **`tableau_de_bord:modifier`** (module « Tableau de bord de l'accueil ») pour modifier, partager et consulter la liste des personnes et des groupes ; sans lui, on affiche le tableau par défaut ou un tableau reçu, et « Revenir à la disposition par défaut » reste possible. _(Session « Dashboard maquette personnalisable ».)_
- **RETEX et chronologie d’incident** (Résilience > Incidents et crise) : saisie de la chronologie événement par événement (date et heure, type d’étape, intitulé, description, acteur, gravité ressentie), triée automatiquement, avec la cause et les enseignements de l’incident ; génération d’une chronologie animée et cliquable (scène en profondeur, courbe de gravité lissée tracée point par point, bulle d’information reliée au point qui s’ouvre par étapes, frise des étapes, navigation au clic, au clavier ou en lecture automatique, plein écran). Indicateurs : durée totale, délais de confinement et de rétablissement depuis la détection. Données dans l’incident (champ `timeline` de l’état historique, identifiants `EV-nnn` jamais réattribués) ; routes `POST /api/incidents/:id/retex`, `PATCH` et `DELETE /api/incidents/:id/retex/:eid` (droit de modification des incidents, journalisées). Aucune dépendance nouvelle.
- **Collecte du RETEX** : le pilote (droit de modification des incidents) ouvre un RETEX sur un incident, le remplit seul ou invite des comptes existants d’autres pôles (notification « Contribution à un RETEX », dans l’application et par courriel selon les réglages, avec relance). Chaque contributeur n’a de droit que sur ce RETEX (page « Mes contributions RETEX », bandeau d’invitation) : il propose ses propres éléments, sans voir ni modifier le reste. File à valider du pilote (accepter, corriger puis accepter, déjà connu, rejeter avec motif) ; récupération d’éléments datés depuis la fiche de l’incident et la main courante de crise, sans doublon ; clôture, puis diffusion de la chronologie en lecture seule aux contributeurs. Données dans l’incident (champ `retexCollecte`, le champ historique `retex` reste le texte des enseignements) ; écritures des contributeurs vérifiées sous verrou et journalisées. Migration `049` (notifications de RETEX sans SMSI ni objet).
- **Habillage des écrans RETEX** aligné sur la chronologie générée, dans les couleurs de la charte (thème clair ou sombre) : en-têtes à surtitre et titres affirmés, sections numérotées en panneaux à contour franc, onglets et boutons en pilule lumineux, indicateurs façon téléscripteur, pastilles d’état ; champs, listes déroulantes, tableaux et fenêtres repris dans le même style (jetons du thème, aucun style en ligne).
- **Habilitation déléguée sur un objet** ([ADR 0080](docs/adr/0080-habilitation-deleguee-contribution-retex.md)) : un contributeur de RETEX n'a aucun droit de module ; ses routes `/api/retex/...` exigent une session complète, ses écritures sont vérifiées sous verrou (`RegistreHistorique.modifierDelegue`), ses lectures filtrées (`lireDelegue`), et un compte non invité reçoit la même réponse 404 qu'un incident absent. (session « Intégration module RETEX incidents »)
- Guide d'utilisation : articles « RETEX d'un incident et chronologie » et « Contribuer au RETEX d'un incident » ; tests de bout en bout des parcours du pilote et du contributeur (données fictives). (session « Intégration module RETEX incidents »)
- **Ordre du menu personnalisable** : chaque personne glisse à la souris une famille du menu, ou une rubrique dans sa famille, à la place voulue ; au clavier, Alt + flèche haut ou bas sur l'élément. Échap pendant le glisser annule. L'ordre est enregistré dans ses préférences (champ facultatif `menu`, aucune migration) et la suit sur tous ses appareils ; « Rétablir l'ordre par défaut » dans Mon compte, rubrique Affichage. Affichage seulement : adresses et droits inchangés. Article « Ordre du menu » ajouté au guide. (session « Menu »)

### Modifié

- **Menu latéral** : la famille Organisation est placée en tête, au-dessus du Pilotage. Les Périmètres quittent la destination « Synthèse et périmètres » du Pilotage (renommée « Synthèse et parcours ») et deviennent une destination « Périmètres » de l'Organisation, après le contexte. Adresses (`/pilotage/perimetres`) et droits inchangés. (session « Menu »)
- **Menu Pilotage** : « Parcours guidé » devient une destination de la famille Pilotage, qui regroupe les parcours disponibles en onglets : « Parcours ISO 27001 / HDS », ouvert par défaut, et « Parcours par démarche » (nouveau nom de l'ancienne rubrique « Parcours guidé » : démarche qualité, sécurité, HDS ou intégrée ; article d'aide renommé de même). Le bouton de la Synthèse devient « Ouvrir les parcours guidés ». Les deux rubriques quittent « Synthèse et parcours », qui redevient la destination « Synthèse ». Adresses (`/pilotage/parcours`, `/pilotage/parcours-iso`) et droits inchangés. _(Session « Pilotages ».)_
- **Revue de direction plus lisible** (Pilotage > Plans et revues > Revues de direction) : les douze entrées de 9.3.2, auparavant repliées dans des accordéons, s'affichent d'emblée en dalles regroupées en trois temps numérotés (« Suites et contexte », « Performance et efficacité », « Ressources, risques et amélioration »). Dalles en verre du tableau de bord sur le même fond de page, en thème clair comme sombre ; codes graphiques de la chronologie RETEX (bandeau téléscripteur avec la date de la dernière revue, le nombre d'entrées et ce qui reste à apprécier, surtitres, voyant, teinte par temps). Boutons et pastilles de la page en capsules de verre d'après les maquettes (verre translucide et flouté, liseré blanc net, lueur laiteuse sur les bords intérieurs, sans dégradé brillant ni halo coloré), bouton principal en verre bleu ; en thème sombre, dalles en verre fumé neutre et fond ardoise plutôt que vert ; les boutons du registre et des exports de cette page prennent la même capsule. Dates et nombres des faits mis en évidence, entrée à apprécier (ressources) signalée en orange. Contenu, calculs et API inchangés ; aucune dépendance nouvelle, aucun style en ligne. _(Session « Revue de direction ».)_

### Retiré

- **Phrase secrète des sauvegardes 5.x** ([ADR 0077](docs/adr/0077-installation-sans-ligne-de-commande.md), installation neuve uniquement) : `scripts/mettre-a-jour.sh` ne lit plus `BACKUP_PASSPHRASE_FILE` (`/root/.suivi-backup-pass`) et n'accepte plus qu'une sauvegarde `.tar.age` avant mise à jour ; une version installée antérieure à la 6.0.0 est refusée avant toute modification, avec un message explicite. La rotation de `scripts/backup.sh` ne touche plus aux archives `.tar.enc` d'une version 5.x (illisibles par cette version : leur suppression revient à l'exploitant). Le job CI « Montée de version » part de la dernière version publiée, 6.0.0 ou ultérieure, et échoue si elle est antérieure ; il ne crée ni ne monte plus la phrase secrète. Aucune action sur un serveur en 6.0.x.
- **Restes des anciens formats de sauvegarde** : les rotations de `scripts/backup.sh` et des sauvegardes « avant mise à jour » ne portent plus que sur les archives `.tar.age` ; les `.tar` en clair d'anciennes versions, comme les `.tar.enc` de la 5.x, sont laissés à l'exploitant. La recette du serveur (`recette-serveur.sh`, R17) contrôle les droits de `DATA_DIR/cles-sauvegarde` au lieu de l'ancien dossier `update-secrets`, que la 6.x ne crée plus ; même correction dans `EXPLOITATION_MAINTENANCE.md`. Aucune action sur un serveur en 6.0.x.

### Corrigé
- **Menu latéral** : plus de barre de défilement affichée dans le menu. Il reste borné à la hauteur de la fenêtre et défilable à la molette, au clavier et au toucher. (session « Menu »)
- **Installateur** (session « Projet audit_suivi Coeur ») : `sudo ./installer.sh` signale un fichier `.env` conservé dont `APP_VERSION` n'est pas celle du dépôt téléchargé (cas relevé à l'installation d'essai de la 6.0.1 : un `.env` d'une tentative précédente demandait les images 6.0.0, jamais publiées, d'où « manifest unknown »). L'avertissement donne la commande de correction ; le fichier n'est jamais modifié. L'échec du téléchargement des images rappelle la version demandée. Ligne de dépannage ajoutée au guide d'installation.
- **Tests de bout en bout** (session « Projet audit_suivi Coeur », chantier Playwright) : le test 27 de la recette cartographie (le cadre emporte son contenu) attend la stabilisation du rendu avant de mesurer l'écart entre le cadre et ses objets (mêmes seuils : 15 px de déplacement, 1,5 px d'écart) ; les captures d'écran joignent la liste des présences vues par le serveur, pour identifier ce qui rend certaines captures instables. Aucune capture de référence modifiée.

- **Main courante de crise** : chaque entrée reçoit son identifiant `CL-nnn` du schéma 15, comme dans l'outil historique ; les entrées écrites sans identifiant sont numérotées à la prochaine écriture de la crise, avec la numérotation de l'export. L'import « Remplacer un module » d'un état contenant une main courante n'est plus refusé (BUG-013). (session « Intégration module RETEX incidents »)

### Sécurité

- **Exception d'audit des dépendances** ([ADR 0063](docs/adr/0063-chaine-de-publication-durcie.md), addendum du 31/10/2026, décision du RSSI) : l'avis GHSA-g3hv-75wg-m249 (déni de service dans `minimatch` < 11.0.1, modéré) est ignoré par `pnpm audit` (`pnpm-workspace.yaml`, `auditConfig.ignoreGhsas`). `minimatch` n'est tiré que par ESLint, outil de développement absent des images ; seule la 11.0.1 est corrigée, une majeure qu'ESLint n'accepte pas encore. Réexamen au plus tard le 30/11/2026. Aucune action sur le serveur.

## [6.0.1] — 2026-10-30

Version de publication : **aucun changement de code ni de fonction par rapport à la 6.0.0**. La publication de l'étiquette `v6.0.0` a échoué au scan Trivy (voir « Corrigé ») et une étiquette ne peut ni être déplacée ni supprimée ; la 6.0.1 est la première version 6 publiée. Le contenu fonctionnel est celui de la section [6.0.0] ci-dessous. Section rédigée par la session « Projet audit_suivi Coeur ».

### Notes de mise à jour

**Installation neuve uniquement**, comme la 6.0.0. Sur un serveur neuf : installer Docker et git, `sudo git clone https://github.com/yousername-ha/suivi-audits.git /opt/suivi-audits`, `sudo git checkout v6.0.1`, puis `sudo ./installer.sh` ([guide d'installation](docs/INSTALLATION.md)). Pas de mise à jour depuis la 5.x. La 6.0.0 n'a jamais été publiée : n'installer que la 6.0.1.

### Corrigé

- **Publication** : le scan Trivy de `release.yml` ignorait `.trivyignore.yaml`, alors que la CI l'applique. La publication de `v6.0.0` s'est arrêtée sur l'exception go-jose v3 de Caddy (CVE-2026-116587, sans correctif publié), pourtant acceptée par le RSSI le 28/10/2026 jusqu'au 27/11/2026 ([ADR 0063](docs/adr/0063-chaine-de-publication-durcie.md), addendum). Le scan de publication lit désormais le même fichier d'exceptions : même règle, même date d'expiration, aucune autre exception.

## [6.0.0] — 2026-10-29

Version majeure : **installation neuve uniquement**, sans aucune ligne de commande au-delà de l'installation de Docker et de git ([ADR 0077](docs/adr/0077-installation-sans-ligne-de-commande.md)). Aucune mise à jour depuis une version 5.x n'est prévue (décision du RSSI du 29/10/2026). Elle regroupe les correctifs de sécurité des revues du 27 et du 28/10/2026 et le contenu de la 5.1.0, qui n'a pas été étiquetée. Deux migrations SQL (`046`, alertes de sécurité ; `048`, clés de sécurité FIDO2), appliquées au premier démarrage ; deux dépendances nouvelles, `@simplewebauthn/server` et `@simplewebauthn/browser` ([ADR 0079](docs/adr/0079-authentification-fido2-webauthn.md)).

### Notes de mise à jour

**Installation neuve uniquement.** Sur un serveur neuf : installer Docker et git, `sudo git clone https://github.com/yousername-ha/suivi-audits.git /opt/suivi-audits`, `sudo git checkout v6.0.0`, puis `sudo ./installer.sh`. La commande vérifie le serveur (Docker, heure, ports 80 et 443), crée `.env` et le dossier des données, démarre l'application, puis affiche l'adresse à ouvrir et le jeton d'installation. Tout le reste se fait dans l'assistant du navigateur : adresse du site, poivre des mots de passe, clé de secours des sauvegardes, compte administrateur et double authentification ([guide d'installation](docs/INSTALLATION.md)). Plus d'`age`, de `cosign`, d'éditeur de texte ni de commande de jeton à lancer.

**Pas de mise à jour depuis la 5.x.** Une installation 5.x n'est pas mise à jour vers la 6.0.0 : installer un serveur neuf. Les mises à jour suivantes (6.x) se feront depuis l'application, comme avant.

**Deux secrets à ranger au coffre-fort pendant l'assistant** : le **poivre des mots de passe** ([ADR 0072](docs/adr/0072-poivre-des-mots-de-passe.md)) et la **clé de secours des sauvegardes**, générée par le navigateur ([ADR 0071](docs/adr/0071-sauvegardes-chiffrees-avec-age.md), ADR 0077). Seule la partie publique de la clé de secours est envoyée au serveur ; sans elle, aucune sauvegarde n'est faite et un bandeau rouge le signale. La clé du serveur est créée automatiquement dans `DATA_DIR/cles-sauvegarde`.

**Ce qui change pour qui connaît la 5.x** :
- sauvegardes chiffrées avec age (`.tar.age`, deux destinataires) et planifiées dans l'application (Administration, Certificats et opérations) : aucune tâche cron à créer ; les sauvegardes les plus récentes sont toujours conservées par la rotation (7 par défaut, `BACKUP_GARDER_MIN`) et les demandes de l'interface appliquent une durée d'au moins 30 jours (`RETENTION_MIN_DAYS`) ;
- les Contributeurs ne suppriment plus les plans d'actions, éléments du plan d'audit, GAP, lignes d'investissement, éléments du CRRC, incidents, éléments de la cellule de crise, évaluations du clausier, processus, objectifs, indicateurs et mesures (droit `supprimer` exigé, [ADR 0068](docs/adr/0068-suppressions-reservees-au-droit-supprimer.md)) : pour garder cette capacité à un profil, lui attribuer un rôle personnalisé qui porte `supprimer` ;
- la connexion répond toujours 401 en cas d'échec (plus de 423) ; les alertes de verrouillage de compte partent vers le contact technique et les administrateurs une fois le courriel configuré (Administration, Configuration système, Courriel), et s'affichent aussi dans l'application ;
- la règle de composition des mots de passe est plus stricte (répétitions, suites, noms de l'application et de l'organisation) ;
- `TRUST_PROXY` désigne un nombre de relais de confiance (la pile Docker fournie garde `1`) ; une installation hors Docker qui le renseigne doit relire la section « Adresse du client » du guide d'installation ;
- antivirus facultatif : `docker compose --profile antivirus up -d` démarre aussi `freshclam`, qui télécharge les signatures ; `CLAMAV_HOST=clamav` dans `.env` ;
- la case de démonstration de l'assistant (décochée par défaut) et `suivi jeu-de-test` chargent la même démonstration (ISO 27001, HDS, EBIOS RM).
- clés de sécurité FIDO2 (YubiKey, passkeys) en second facteur, à côté du TOTP toujours obligatoire : proposées quand l'adresse du site est un nom de domaine en HTTPS (`RP_ID` et `RP_ORIGINS` déduits de `SITE_ADDRESS`), absentes avec une adresse IP ; une valeur `RP_ID` ou `RP_ORIGINS` incohérente dans `.env` arrête le démarrage de l'API (session Claude « FIDO2/WebAuthn support for suivi-audits »).

### Ajouté
- **Données de démonstration à l'installation** ([ADR 0073](docs/adr/0073-donnees-de-demonstration-a-l-installation.md)) : une case facultative, décochée par défaut, charge un établissement de santé entièrement fictif avec les référentiels ISO/IEC 27001:2022 et HDS (couverture par exigence, déclaration d'applicabilité) et une étude EBIOS RM complète (ateliers 1 à 5, risques, traitements, actions). Le chargement a lieu à la fin de la configuration de la double authentification ; un échec ne bloque pas l'installation. Aucun compte supplémentaire n'est créé. La démonstration alimente aussi les modules incidents, investissements, revues des accès, cellule de crise, CRRC (établissements partenaires fictifs) et GAP (le registre des usages de l'IA n'est pas alimenté).

- **Installation en une commande** ([ADR 0077](docs/adr/0077-installation-sans-ligne-de-commande.md), étape 2) : `sudo ./installer.sh`, à la racine du dépôt, vérifie le serveur (Docker, heure synchronisée, ports 80 et 443), crée `.env` (droits 0600) et le dossier des données, démarre la pile, puis affiche les adresses à ouvrir et le jeton d'installation. Relancée, elle ne modifie pas une installation existante et donne un nouveau jeton tant qu'aucun administrateur n'existe.
- **Adresse du site dans l'assistant** (ADR 0077, étape 2) : l'assistant propose l'adresse utilisée par le navigateur ; une adresse différente est appliquée par l'exécutant d'exploitation (`.env`, puis frontal recréé). Elle reste modifiable dans Administration, Certificats (code de double authentification). Avec le certificat interne, le site répond aussi aux autres noms et adresses IPv4 du serveur (`SITE_ADDRESS_EXTRA`, hors réseaux internes de Docker), y compris par adresse IP.
- **Guide d'installation réécrit** (ADR 0077, étape 3) : Docker, git, `sudo ./installer.sh`, puis l'assistant du navigateur ; sauvegardes demandées, planifiées et restaurées depuis l'application (les commandes du serveur ne servent plus qu'à restaurer sur un autre serveur avec la clé de secours) ; cosign n'est plus à installer que pour la procédure serveur de mise à jour (étape 12.1). `installer.sh --construire` construit les images d'une branche non publiée ; le job CI du guide rejoue ce parcours.
- **Mot de passe de l'administrateur à l'installation** ([ADR 0075](docs/adr/0075-composition-des-mots-de-passe.md)) : le nom d'organisation saisi dans l'assistant est refusé dans le mot de passe, comme le nom déjà enregistré (serveur et critères affichés en direct).
- **Clés de sécurité FIDO2 / WebAuthn** ([ADR 0079](docs/adr/0079-authentification-fido2-webauthn.md)) : après le mot de passe,
  « Utiliser ma clé de sécurité » (YubiKey, clé FIDO2, passkey), à côté du code TOTP, qui reste obligatoire. Mon compte : ajouter
  (code PIN exigé), renommer et révoquer ses clés, deux clés recommandées ; ajout proposé, facultatif, dès l'installation.
  Codes de récupération (dix, usage unique, affichés une fois). Confirmation d'identité de moins de 5 minutes (mot de passe puis
  code ou clé) pour ajouter ou révoquer une clé ; le dernier facteur fort ne peut pas être retiré. (session Claude « FIDO2/WebAuthn support for suivi-audits »)
- **Politique des clés** (Administration, Configuration système, Sécurité) : clé obligatoire pour les comptes qui administrent,
  avec période de grâce (14 jours par défaut) et alerte à chaque connexion de secours par TOTP ou code ; option « clés
  matérielles uniquement » (attestation vérifiée jusqu'aux racines FIDO de Yubico ou à des racines ajoutées, liste d'AAGUID). (session Claude « FIDO2/WebAuthn support for suivi-audits »)
- **Facteurs d'un compte** (Droits, Utilisateurs, « Facteurs ») : révoquer une clé, réactiver une clé suspendue, réinitialiser
  les clés (ré-enrôlement imposé), chaque fois avec un motif consigné au journal. (session Claude « FIDO2/WebAuthn support for suivi-audits »)
### Modifié
- **Écran de connexion refondu** (maquette validée) : un panneau unique centré, au fond de la navigation vert profond (36rem au plus, téléphone compris), remplace la colonne éditoriale et la carte séparée. Bandeau « Gouvernance · Risques · Conformité », accroche « Une vision claire. / Un pilotage serein. », titre « Connexion » masqué visuellement ; le nom de l'application, la phrase d'accroche et la légende sont retirés. Le formulaire prend la place des trois cartes empilées : identifiant, mot de passe (bouton afficher/masquer, avertissement « Majuscules verrouillées ») et bouton « Se connecter ». Le champ identifiant n'affiche aucun exemple de format, qui aiderait à deviner les identifiants (texte indicatif « Identifiant »). Les étapes code TOTP, enrôlement et changement de mot de passe s'affichent dans le même panneau. Sceau décoratif (texte circulaire qui tourne en 40 s, écu tricolore assombri). Onde décorative en fond du panneau (nouveau composant `OndeMenu` : grille en perspective qui ondule et avance, onde sonore lumineuse, particules qui montent), absente si moins de mouvement est demandé. Sur l'écran de connexion (option `connexion` d'`OndeMenu`), la ligne centrale est placée à mi-chemin entre le titre et la première carte (3rem d'écart), d'après la mise en page ; l'onde y est signée (au-dessus et en dessous de la ligne), en dégradé conformité / risques, avec une amplitude bornée pour ne jamais toucher le texte. Fond animé décoratif derrière le panneau (grille, barres larges de 48 px au pas de 125 px, halos, courbe montante et libellés de référentiels), image fixe si moins de mouvement est demandé. Les deux animations tournent à 30 images/s au plus et sont absentes à l'impression et sous automate de test. Nouveaux jetons `SCEAU` (`--suivi-sceau-bleu`, `--suivi-sceau-blanc`, `--suivi-sceau-rouge`) et fonction `transparence` dans `packages/ui`. Aucune nouvelle dépendance.
- **Clés de sauvegarde sans commande** ([ADR 0077](docs/adr/0077-installation-sans-ligne-de-commande.md), étape 1) : la clé du serveur est créée par l'exécutant des sauvegardes dans `DATA_DIR/cles-sauvegarde` ; la clé de secours est générée par le navigateur dans l'assistant d'installation (téléchargée et rangée au coffre-fort, seule la clé publique est envoyée), puis remplaçable dans Administration, Sauvegardes (code de double authentification). Sans clé de secours, les sauvegardes restent bloquées et un bandeau le signale. Les montages `/root/.suivi-backup-key` et `/root/.suivi-backup-recipients` disparaissent du compose.
- **Références à une organisation réelle** : le nom d'organisation par défaut est neutre (« Mon organisation », `ORG_NAME`) et l'assistant du premier lancement le demande ; les questionnaires (GAP, guide d'audit, incidents NIS 2) parlent de « l'organisation » et ne citent plus de prestataire nommé. L'activité du CRRC se regroupe par département (deux premiers chiffres du FINESS) au lieu d'une carte des départements normands.
- Les boutons de suppression de ces écrans n'apparaissent que pour qui a le droit `supprimer` du module.
- La construction des images `web` et `updater` réessaie jusqu'à quatre fois les téléchargements et compilations Go en cas d'échec réseau passager (proxy ou base de sommes de Go) ; la vérification des modules reste active. Aucune action sur le serveur.
- **Tableau de bord de l'accueil « verre et relief »** ([ADR 0069](docs/adr/0069-tableau-de-bord-verre-et-relief.md), étape 1) : dalles en verre épais (reflets des bords, ombre portée, survol), chiffres clés colorés selon des seuils (taux de conformité global, écarts ouverts, actions en retard, jours avant l'audit, tâches récurrentes en retard), conformité par référentiel en barres fines, jauges en arc fin (indicateurs atteints, actions des écarts réalisées), niveau de mise en œuvre empilé, anneau des écarts par type, prochaines échéances avec état, risques et continuité, plans, mesures, plan d'audit et répartitions des écarts. Clair et sombre. Mêmes données et mêmes droits qu'avant. Le **taux de conformité global** est la moyenne simple des taux par référentiel (décision du RSSI du 28/10/2026), nommé « Moyenne des référentiels » et tracé en trait violet sur les taux par référentiel ; ce n'est pas un taux certifié. L'écran mural et la synthèse du Pilotage ne changent pas. Aucune migration, aucune dépendance nouvelle.
- **Haut du tableau de bord de l'accueil** (ADR 0069, demande du RSSI du 28/10/2026) : une carte phare vert profond, au style de l'ancienne carte « Prochain audit », réunit la date du prochain audit (avec son compte à rebours) et, dessous, le taux de conformité global ; à sa droite, la carte « Écarts » reprend sa grille 2 × 2 (ouverts, en retard, à échéance proche, au total) au style verre et relief.

### Retiré
- **Restauration des archives `.tar.enc` de la 5.x** (`restore.sh --ancien-format`, déchiffrement openssl en mode CBC) : retirée, comme l'annonçait l'[ADR 0071](docs/adr/0071-sauvegardes-chiffrees-avec-age.md) ; une telle archive est refusée avec un message explicite (décision du RSSI du 29/10/2026, installation neuve uniquement).
- **Définition du poivre sur une installation existante** (`POST /api/admin/poivre/definir`, mode « Définir » de la carte et bandeau « poivre non défini ») : retirée, inatteignable en 6.0.0 puisque l'assistant exige le poivre ([ADR 0072](docs/adr/0072-poivre-des-mots-de-passe.md)) ; le changement de poivre est inchangé (décision du RSSI du 29/10/2026).
- `MotsDePasse.definir()` (pose d'un poivre sur une base sans poivre, sans route depuis la 6.0.0) et le chemin de vérification non poivré. Les tests de l'API créent désormais des comptes poivrés, comme une installation réelle.
- **Ancien outil de suivi** : `app/public/index.html` (non servi depuis le retrait de `/legacy`), ses bibliothèques, `scripts/update-ui.sh` et `archives/` (copie de la version 2) sont retirés du dépôt public ; l'outil autonome reste sur la branche `archive/outil-legacy-autonome` et la version 2 dans l'historique Git. Les tests de parité (audit, cartographie, tableau de bord, schéma 15) s'appuient désormais sur un extrait figé des fonctions de référence (`packages/shared/test/reference`). L'étape « état initial vide » de la CI ne contrôle plus que le jeu de départ de l'API.

### Corrigé
- **Filtres conservés dans l'adresse** (vue, mois, bascules des jours de fond des actions, filtres des registres) : deux filtres changés coup sur coup, avant que l'écran ait fini de se redessiner, ne s'écrasent plus. Le second partait des paramètres du dernier rendu et effaçait le premier (le calendrier revenait au mois en cours). Cause aussi d'un test de bout en bout instable (« Jours fériés en fond »). (session « Refonte écran de connexion »)
- **Tests de bout en bout** (BUG-011) : la page d'administration en cartes est vérifiée sans transitions, comme les autres contrôles d'accessibilité (un contrôle axe-core pouvait échouer en plein fondu puis réussir au rejeu). L'annotation « Test instable » de la CI indique désormais la ligne de l'assertion qui a échoué.

### Sécurité
- Clé dont le compteur de signature ne progresse pas (clonage possible) : connexion refusée, clé suspendue, alerte aux
  administrateurs. Challenges côté serveur, liés à la session, à usage unique, valables 5 minutes ; origine, domaine et
  vérification de l'utilisateur contrôlés. Évènements au journal d'audit et en JSON pour le SIEM, sans challenge ni secret.
  `Permissions-Policy` limite les clés de sécurité à l'origine de l'application. (session Claude « FIDO2/WebAuthn support for suivi-audits »)
- **Sauvegardes** ([ADR 0071](docs/adr/0071-sauvegardes-chiffrees-avec-age.md)) : chiffrement authentifié avec age (X25519 + ChaCha20-Poly1305) pour deux destinataires, la clé du serveur et une clé de secours conservée hors du serveur ; plus aucune sauvegarde en clair, ni sans clé valide ; une archive modifiée, tronquée, destinée à d'autres clés ou renommée est refusée avant toute restauration (l'INFO interne est liée au nom du fichier, à l'horodatage et à la demande). Nouveau script `scripts/generer-cles-sauvegarde.sh` ; l'image `updater` embarque `age` ; `init` ne génère plus `update-secrets/backup-pass`.
- **Composition des mots de passe** ([ADR 0075](docs/adr/0075-composition-des-mots-de-passe.md), ASVS 2.1.9) : en plus de la longueur, des trois types de caractères et de l'identifiant, un nouveau mot de passe ne peut plus contenir plus de 3 caractères identiques à la suite, une suite de plus de 4 caractères consécutifs (abcde, 12345, azerty) ni le nom de l'application ou de l'organisation. Les critères s'affichent en direct dans l'interface. Le refus des mots de passe compromis (2.1.7) est documenté, non développé.
- **Robustesse** (dimensionné pour une organisation, une quinzaine d'utilisateurs simultanés, une seule instance d'API) : une transaction annulée par deadlock ou échec de sérialisation est rejouée entière, au plus deux fois (50 à 200 ms d'attente, relance journalisée) ; une transaction restée inactive est coupée par PostgreSQL après une minute ; l'analyse ClamAV est limitée à 15 secondes (60 auparavant) avec un refus explicite si elle est obligatoire et au plus une alerte par heure au contact technique ; sondes de santé Docker pour `app` (prête = base et migrations), `web` et `gateway`, avec `gateway` qui attend `web`.
- **Mots de passe** ([ADR 0072](docs/adr/0072-poivre-des-mots-de-passe.md), ASVS 2.4.5) : l'empreinte scrypt de chaque compte est chiffrée en AES-256-GCM par une clé dérivée d'un poivre que l'organisation conserve au coffre-fort et que la base ne contient pas ; l'empreinte est liée au compte (une copie vers un autre compte est refusée). Poivre généré ou saisi sous contraintes (32 caractères au moins, 128 bits d'entropie, pas de suite ni de répétition), engagement de sauvegarde à l'installation, changement avec l'ancien poivre et un code de double authentification (5 tentatives par heure), rechiffrement atomique, alerte par courriel, audit sans le poivre. Commandes `suivi poivre-restaurer` (clé maîtresse perdue) et `suivi poivre-reinitialiser --confirmer` (poivre perdu).
- **Empreintes non poivrées refusées** ([ADR 0072](docs/adr/0072-poivre-des-mots-de-passe.md), point 2) : une empreinte `scrypt$` sans poivre n'ouvre plus de session, même avec le bon mot de passe ; elle n'est plus convertie à la connexion. Une telle empreinte ne pouvant venir que d'une écriture directe dans la base, l'accepter permettait de choisir le mot de passe d'un compte sans le poivre. Le refus est journalisé (`securite.poivre_integrite`). Une base sans poivre se reprend par `suivi poivre-reinitialiser --confirmer`.
- **Connexion** ([ADR 0070](docs/adr/0070-reponse-de-connexion-uniforme-et-alerte-de-verrouillage.md)) : tout échec de connexion répond 401 avec un message unique (« Identifiant ou mot de passe incorrect, ou compte temporairement verrouillé après plusieurs échecs. ») ; un compte verrouillé ne se distingue plus d'un compte inconnu. Le motif exact reste au journal d'audit.
- **Alerte de verrouillage dans l'application** ([ADR 0074](docs/adr/0074-alerte-de-securite-dans-l-application.md)) : en plus du courriel, chaque administrateur actif reçoit une notification (bandeau en haut de l'application, jusqu'à ce qu'elle soit marquée comme lue), même quand le courriel n'est pas configuré. Elle ne contient ni adresse IP ni code, ne se désactive pas par les réglages de notifications et suit le même plafond horaire que le courriel.
- **Alerte de verrouillage** (ADR 0070) : au passage d'un compte à l'état verrouillé, un courriel sans donnée métier ni adresse IP part vers le contact technique et vers les administrateurs actifs (rôle `administrateur`, direct ou par un groupe). Une alerte par verrou, non désactivable par les réglages personnels, plafonnée à 10 par heure puis une synthèse horaire ; chaque verrou reste inscrit au journal (`auth.account_locked`).
- **Suppressions** ([ADR 0068](docs/adr/0068-suppressions-reservees-au-droit-supprimer.md)) : toute suppression d'un enregistrement des modules de suivi exige le droit `supprimer`, comme le prévoit l'ADR 0010.
- **Images du frontal et de l'exécutant de mise à jour** : go-jose v4 est fixé à 4.1.6 dans `docker/web.Dockerfile` et `docker/updater.Dockerfile`. Le scan des images accepte, jusqu'au 27/11/2026, l'alerte sur go-jose v3 sans correctif publié (`.trivyignore.yaml`, bornée et datée). Un workflow quotidien (`veille-caddy.yml`) ouvre une demande quand une version de Caddy n'exige plus go-jose v3 ou que l'exception approche de son terme.
- **Authentification** : les essais du second facteur sont limités par compte et comptés dans le verrouillage progressif existant ; les sessions à l'étape du second facteur sont plafonnées à trois par compte ; le compteur d'échecs est incrémenté de façon atomique ; les vérifications du mot de passe actuel (changement de mot de passe, enrôlement et désactivation du second facteur) sont limitées par compte, comptées dans le verrouillage et journalisées.
- **Chaîne d'approvisionnement** ([ADR 0063](docs/adr/0063-chaine-de-publication-durcie.md), complément du 27/10/2026) : Dependabot suit aussi les dépendances npm (correctifs et mineures regroupés, majeures isolées) ; toutes ses propositions attendent 7 jours après la publication d'une version. pnpm refuse de même une version publiée depuis moins de 7 jours, une version dont la preuve de provenance régresse et une dépendance transitive hors registre.
- **CI** : les jobs ne conservent plus le jeton GitHub dans la copie de travail (`persist-credentials: false`) ; plus aucune expression GitHub n'est interpolée dans un script du job « montée de version ».
- **Exécutant d'exploitation** : la liste publique des opérations n'est relue qu'à partir de fichiers réguliers nommés par identifiant, sans suivre de lien symbolique ni ouvrir de tube.
- **Chiffrement** : le déchiffrement AES-256-GCM exige explicitement une étiquette d'authentification de 16 octets (déjà imposé par Node 26) ; tests du coffre ajoutés.
- **Conservation des sauvegardes** : la rotation de `scripts/backup.sh` garde toujours les `BACKUP_GARDER_MIN` archives les plus récentes (7 par défaut, de 1 à 365) et ne supprime les suivantes, avec leur fichier `.sha256`, qu'au-delà de `RETENTION_DAYS` ; l'exécutant des demandes web relève la durée de la politique à `RETENTION_MIN_DAYS` (30 par défaut, de 1 à 36500, lue dans `.env`). Tests Python ajoutés (rotation, bornes, plancher). Le guide d'installation précise aussi les identifiants (UID 70, 100, 1000, 1001) réservés aux conteneurs.
- **Antivirus facultatif isolé** : `clamav` (analyse) n'est plus relié qu'au réseau interne `antivirus`, partagé avec l'API, sans accès à la base ni à Internet ; le téléchargement des signatures passe par un service `freshclam` distinct. Les deux s'exécutent sans privilège, en lecture seule, sans capacité Linux et avec une limite de processus.
- **Images épinglées par empreinte** : les images tierces des Dockerfiles et du compose de production (`node`, `caddy`, `golang`, `alpine`, `postgres`, `clamav`) portent leur empreinte `@sha256` ; Dependabot suit aussi le compose. Contrôle `scripts/tests/conteneurs.test.mjs` ajouté à la CI.
- **Adresse du client** : `TRUST_PROXY` accepte un nombre de relais de confiance (1 à 10), une liste d'adresses ou de CIDR, ou `true`/`false` (compatibilité). L'adresse retenue est celle vue par le dernier relais de confiance, et non la première de l'en-tête `X-Forwarded-For`. Valeur mal formée : l'API refuse de démarrer.
- **Décision des rapprochements** : une erreur inattendue renvoie « Erreur interne lors de la décision. » au lieu du texte de l'erreur technique, qui est journalisée.
- **Droits par ressource** ([ADR 0067](docs/adr/0067-attribution-des-droits-par-ressource-reservee.md)) : l'attribution des droits par ressource et le passage d'un registre en restreint exigent le droit d'administrer le module, ou le rôle de gestionnaire de la ressource ; on ne modifie plus ses propres droits ; créer ou retirer une relation exige le droit de gérer l'élément source. Les droits déjà attribués sont conservés.

## [5.1.0] — 2026-10-27

Version mineure : aucune migration SQL, aucune nouvelle dépendance.

### Notes de mise à jour

Aucune action sur le serveur : la mise à jour ne touche pas au schéma de la base. Deux comportements nouveaux à connaître :
les **alertes d'exploitation par courriel** sont **activées par défaut** (elles ne partent que si l'envoi de courriel est activé et le contact technique renseigné ; interrupteur dans Administration, Courriel) ; la **remise à vide de la base** est **désactivée par défaut** et ne peut être autorisée que par un administrateur avec un code de double authentification.

### Ajouté
- **Remise à vide de la base, pour la recette** ([ADR 0065](docs/adr/0065-remise-a-vide-de-la-base.md), demande du RSSI du 27/10/2026) : Administration, Sauvegardes et restauration, bouton rouge « Remettre la base à vide… ». **Désactivée par défaut** : un administrateur l'autorise d'abord par un interrupteur (code de double authentification). Deux portées au choix à chaque fois : les données de travail seulement (comptes, rôles et réglages conservés) ou tout, comptes compris (retour à l'écran d'installation avec un nouveau jeton). Exige la phrase à recopier propre à la portée, un code de double authentification, une sauvegarde réussie de moins de 30 minutes et aucune opération d'exploitation en cours. Efface aussi les données normalement immuables (décisions, versions publiées) : les triggers sont suspendus puis rétablis dans une seule transaction, annulée au moindre échec. Le journal d'audit n'est jamais effacé. Aucune migration.
- **Alertes d'exploitation par courriel** (012-09, addendum à l'[ADR 0049](docs/adr/0049-courriel-et-sortie-reseau-optionnelle.md)) : le contact technique reçoit automatiquement un courriel en texte brut, sans donnée métier, quand une sauvegarde échoue, qu'une mise à jour échoue, est annulée ou demande une intervention, ou qu'une opération d'exploitation (vérification, restauration, certificat) échoue. Envoi par la file existante avec ses relances ; interrupteur « Envoyer les alertes d'exploitation au contact technique » dans Courriel, activé par défaut. Rien n'est mis en file si l'envoi est désactivé ou incomplet. Aucune migration.
- **Aperçu de conservation : motifs d'exclusion** (012-07) : chaque catégorie indique ce qui n'est pas candidat à la purge et pourquoi (preuves citées, éléments trop récents, rappels non lus), avec les effectifs.
- **Informations système** (012-03) : version de ClamAV lue sur le démon et répartition de l'espace de la base (pièces, journaux, autres données) ; « Non disponible » quand le serveur ne la fournit pas.

### Corrigé
- **Bandeau « Mise à jour disponible » sur l'écran de connexion** (demande du RSSI du 27/10/2026) : le suivi indépendant injecté dans toutes les pages (`docker/maintenance/client.js`) l'affichait à un visiteur non connecté. Il n'apparaît plus qu'avec une session complète ; la redirection vers la page de maintenance pendant une mise à jour reste active sur tous les écrans.

## [5.0.0] — 2026-10-27

**Version majeure** : deux migrations suppriment définitivement des données (catalogue « Environnement », page « Conformité IA ») et l'exécutant de mise à jour ne monte plus `/root/.ssh` ni `/root/.docker` par défaut. Lire les notes de mise à jour ci-dessous avant de lancer la mise à jour.

### Notes de mise à jour

L'exécutant de mise à jour ne monte plus `/root/.ssh` ni `/root/.docker` par défaut ([ADR 0061](docs/adr/0061-mise-a-jour-web-renforcee.md)). Une installation qui se connecte encore au registre `ghcr.io` ou lit le dépôt par clé de déploiement les conserve automatiquement (`UPDATER_DOCKER_CONFIG`, `UPDATER_SSH_DIR` ajoutés à `.env` par la mise à jour, qui l'annonce) ; les retirer ensuite si le dépôt et les images sont publics. La fenêtre de maintenance est désactivée par défaut. Aucune migration SQL pour ces changements.
La migration `037_retrait_environnement.sql` **supprime définitivement** les tables du catalogue « Environnement » (`environment_versions`, `environment_configuration`) et des évaluations IA versionnées (`risk_assessments`), sur décision du 25/10/2026 ([ADR 0046](docs/adr/0046-retrait-du-catalogue-environnement.md)). La sauvegarde automatique de `scripts/mettre-a-jour.sh` la précède ; aucune autre donnée n'est touchée (registre IA et évaluations de l'outil de suivi, journal d'audit, Configuration GRC).
La migration `043_retrait_conformite_ia.sql` **supprime définitivement** les données de la page « Conformité IA » (registre des usages, scénarios évalués, plan d'action, politiques) et retire le module de droits « ia » des rôles personnalisés, sur décision du 26/10/2026 ([ADR 0057](docs/adr/0057-retrait-de-la-conformite-ia.md)). La sauvegarde automatique de `scripts/mettre-a-jour.sh` la précède : exporter le registre IA avant la mise à jour pour en garder une trace.
Aucune action sur le serveur : la mise à jour applique les migrations additives `038_parcours_associations.sql`, `039_calendriers_plateforme.sql`, `040_courriel_jobs.sql`, `041_tls_modes.sql`, `042_kit_ia.sql`, `044_notifications_metier.sql` et `045_courriel_relances.sql`, la migration `043_retrait_conformite_ia.sql` (suppression des données de la conformité IA, voir ci-dessus) et la migration `036_contributions_elements.sql` (journal des commentaires et preuves d'une action) au démarrage, après la sauvegarde automatique de `scripts/mettre-a-jour.sh`.

### Ajouté
- **Accès aux données typé avec Kysely** ([ADR 0062](docs/adr/0062-acces-aux-donnees-kysely.md), décision du RSSI du 26/10/2026) : les migrations SQL restent la seule source du schéma ; les types des tables sont générés depuis la base migrée (`pnpm --filter @suivi/api db:types`) et la CI échoue s'ils divergent. Le nouveau code d'accès aux données s'écrit en Kysely (valeurs toujours liées ; `sql.raw` interdit par ESLint) ; le SQL existant se convertit module par module. Drizzle est retiré (liens convertis, `db/schema.ts` supprimé). Aucune migration, aucun changement de comportement.
- **Chaîne de publication durcie** ([ADR 0063](docs/adr/0063-chaine-de-publication-durcie.md), décisions du RSSI du 26/10/2026) : toutes les actions GitHub sont épinglées par empreinte de commit (contrôle CI bloquant, mises à jour proposées par Dependabot) ; Trivy et gitleaks viennent de leurs publications officielles à empreinte vérifiée ; Trivy analyse des archives d'images, sans jeton ni socket Docker ; la signature se fait dans un job séparé, seul détenteur de l'identité, après succès de l'analyse. L'installation exige désormais l'**attestation SBOM signée** de chaque image ; le SBOM vérifié est conservé et téléchargeable depuis les reçus de mise à jour.
- **Mise à jour depuis l'interface renforcée** ([ADR 0061](docs/adr/0061-mise-a-jour-web-renforcee.md), décisions du RSSI du 26/10/2026) : l'installation exige, en plus de « METTRE À JOUR », un **code de double authentification** saisi à ce moment (anti-rejeu, cinq essais par quart d'heure, refus journalisés). Une **fenêtre de maintenance** facultative (Paramètres, Sécurité : jours et créneau en heure de Paris) fait refuser l'installation hors créneau, à la demande et à la prise en charge. L'écran d'avancement **horodate chaque étape** et affiche la durée ; un **reçu structuré** de chaque installation (versions, étapes, images et signature vérifiées, sauvegarde et empreinte, contrôles des données) se télécharge dans Configuration système, Mises à jour et versions. Pas de double validation par un second administrateur (écartée par décision).
- **GAP IA ISO 27001 / HDS** ([ADR 0064](docs/adr/0064-gap-ia-iso-27001-hds.md), demande du 26/10/2026) : Pilotage, Applications à intégrer, « Nouveau GAP IA ». Questionnaire sur des faits constatables pour trois situations réelles (outils d'IA grand public utilisés par les agents, IA intégrée à un logiciel métier ou à un SaaS, code généré par IA) : les questions d'un cas n'apparaissent que s'il est choisi, les points ISO 27001 / HDS ne sont pré-évalués que si la réponse tranche (« Inconnu » laisse « À évaluer »), et le plan d'action est créé. Aucun socle d'intégration d'application ; aucune migration.
- **Couverture agrégée des cartes de périmètres** ([ADR 0060](docs/adr/0060-couverture-agregee-des-cartes-de-perimetres.md), L10, dossier 010-04) : le total d'un périmètre avec ses sous-périmètres affiche désormais sa couverture (somme de chaque périmètre lisible, détail par référentiel et version, nombre de périmètres comptés, périmètres non lisibles signalés) ; sur une carte seule, chaque référentiel indique s'il est rattaché ici ou hérité d'un parent (nom donné seulement s'il est accessible). Aucun taux de conformité.
- **Relance automatique des courriels** ([ADR 0059](docs/adr/0059-relance-automatique-des-courriels.md), décision du 26/10/2026) : une notification dont l'envoi échoue de façon passagère est renvoyée avec un délai doublé à chaque échec ; nombre d'essais (5 par défaut) et délai (10 minutes) réglables dans Administration, Configuration système, Courriel. Un refus définitif du destinataire et le message de test ne sont pas relancés. Migration `045_courriel_relances.sql`.
- **Contrôle de secrets dans la CI** : septième contrôle, `Secrets (gitleaks, historique complet)`, qui analyse tout l'historique du dépôt public à chaque pull request (valeurs masquées dans le journal). Seules les fixtures de tests, aux valeurs fictives, sont exclues (`.gitleaks.toml`).
- **Notifications métier par groupe, rôle et utilisateur** ([ADR 0058](docs/adr/0058-notifications-metier.md), décision 012-10 du 26/10/2026) : Administration, Plateforme, « Destinataires des notifications », fiche d'un compte (« Notifications ») et Mon compte. Pour les trois types réellement émis (échéance d'une action, réévaluation d'un risque, rapprochements à valider) et pour les canaux « dans l'application » et « par courriel », chaque groupe, rôle et compte a un réglage à trois états (activé, désactivé, non défini). **Le réglage personnel l'emporte toujours** : si A, B et C sont dans un groupe dont le courriel est coché et que A l'a retiré dans son profil, seuls B et C reçoivent le courriel. Sans réglage : application activée, courriel désactivé (comportement inchangé). Un aperçu « qui recevrait quoi » liste les destinataires avec leur origine et les exclusions personnelles. Le courriel part seulement si le courriel est configuré (sinon l'interface dit « rien n'est envoyé » et rien n'est mis en file) ; il est envoyé par l'exécutant d'exploitation (au plus 20 par passage), sans doublon, sans donnée métier (type, titre court et lien vers « Rappels »), et un échec n'empêche jamais la notification dans l'application. Écritures versionnées (If-Match) et journalisées sans adresse courriel. Limites : pas de type « retard » ni « affectation » (non émis aujourd'hui), pas de nouvelle tentative automatique, rien n'est testé contre un serveur SMTP réel. Migration additive `044_notifications_metier.sql`.
- **Jours fériés en fond derrière les tâches** ([ADR 0047](docs/adr/0047-calendriers-de-plateforme.md), addendum, dossier 018-09) : dans la page des tâches, les vues Calendrier et Timeline proposent deux bascules séparées, « Jours fériés en fond » et « Autres calendriers en fond », alimentées par les calendriers de plateforme. Les jours sont écrits en toutes lettres (jamais la couleur seule). Les afficher ou les masquer ne change aucune échéance ni aucune occurrence. Aucune migration.
- **Analyser un service et plan d'action des écarts** ([ADR 0056](docs/adr/0056-analyser-un-service-et-plan-des-ecarts.md), décision 8 du 25/10/2026) : l'assistant « Analyser un service » crée un périmètre enfant qualifié (données de santé, IA), propose les référentiels à rattacher (ISO/IEC 27001, HDS, contrôles IA) sans rien rattacher à l'insu de la personne, puis mène à la Couverture. Dans la Couverture, « Créer le plan d'action des écarts » crée une action liée par exigence **applicable** non implémentée ou partielle, après un aperçu en lecture seule et une confirmation ; rejouer ne crée aucun doublon. Les évaluations ne sont pas modifiées. Limites : responsable à préciser action par action, qualification écrite dans le texte du périmètre. Aucune migration.
- **Kit d'intégration IA** ([ADR 0055](docs/adr/0055-kit-integration-ia.md), réponses du 25/10/2026) : Pilotage, Bibliothèque, « Importer le kit IA ». Les fichiers JSON du kit se choisissent dans l'interface (aucun contenu dans le dépôt) ; un aperçu dit ce qui serait créé avant toute écriture, puis l'import (motif et confirmation) publie un référentiel « Contrôles IA internes » avec des champs dédiés (question d'audit, preuve attendue, périmètres éligibles, priorité, fonction, fréquence). Les correspondances vers l'ISO/IEC 27001 et l'HDS sont importées **proposées**, jamais validées ; ce qui n'est pas reconnu est listé. Rejouer le kit n'écrit rien. Les deltas HDS 2.1 et les sources restent en veille, « à revérifier », jamais des exigences. La page « Conformité IA » renvoie vers le référentiel sans rien supprimer. Limites : résolution des indications au mieux, points IA du questionnaire conservés comme repli. Migration additive `042_kit_ia.sql`.
- **Bibliothèque partagée des sources de risque** ([ADR 0054](docs/adr/0054-bibliotheque-sources-de-risque.md), décision 10 du 25/10/2026) : une source de risque sans étude est réutilisable par toutes les études du périmètre. Une étude la choisit par référence (« Choisir une source dans la bibliothèque »), garde ses propres cotations, et signale « Source modifiée depuis le choix » quand la source évolue. La liste des études montre la bibliothèque et son usage. Limite : propre à un périmètre. Aucune migration.
- **Clôture d'un écart avec des liens ouverts** ([ADR 0053](docs/adr/0053-cloture-avec-liens-ouverts.md), décision 7 du 25/10/2026) : la clôture reste refusée tant qu'une action liée n'est pas terminée ou qu'une tâche de la fiche reste à faire, avec le détail de ce qui est ouvert ; un **motif écrit** (15 caractères au moins) permet de clôturer quand même. Le motif est conservé avec la décision (actions encore ouvertes comprises), sur la fiche et au journal d'audit ; les actions restent ouvertes et suivies, la réouverture efface le motif de la fiche. Aucune migration.
- **Registre des risques : l'écart avec la matrice courante est signalé** ([ADR 0052](docs/adr/0052-registre-fait-foi-matrice-bareme.md), décision 6 du 25/10/2026) : le niveau enregistré fait foi ; si une version plus récente de la méthode donnerait un autre niveau, le registre l'écrit (niveaux et versions) ou dit que les cotations ne sont plus comparables, avec un filtre « Écart avec la matrice ». Rien n'est recalculé. La carte et la matrice retiennent désormais la même appréciation que le registre (approuvée en priorité, sinon la plus récente). Aucune migration.
- **Couche visuelle EBIOS RM** ([ADR 0051](docs/adr/0051-couche-visuelle-ebios.md), décision 5 du 25/10/2026) : deux nouveaux onglets dans une étude. **Chemins** : source → parties prenantes → événements redoutés, avec flèches, chemin choisi mis en évidence par un contour épais et un flux animé (pause, réglage Animées/Automatiques/Arrêtées, mouvement réduit respecté), alternatives à comparer ; un scénario incomplet n'est pas dessiné et ce qui manque est écrit. **Suivi, matrice et cercle** : liste, matrice et cercle avec sélection et filtres communs ; la position dans le cercle ne traduit aucun score. Pictogrammes indicatifs des sources (sept dessins propres au projet), toujours avec leur libellé, sans reclasser la source. Aucune migration ni API : tout vient des liens déjà saisis. L'ancien onglet « Matrice » devient « Suivi, matrice et cercle ».
- **Certificats TLS choisis dans l'interface** ([ADR 0050](docs/adr/0050-certificats-depuis-l-interface.md), décision 3 du 25/10/2026) : Administration, Système, Certificats TLS. Trois modes en plus du certificat fourni : **autorité interne du serveur** (autosigné, avec téléchargement du certificat racine à installer sur les postes) et **ACME** (Let's Encrypt ou un autre serveur ACME publiquement fiable, renouvelé seul). Aucun fichier à modifier : la gestion depuis l'application est désormais **active par défaut** (`TLS_WEB_MANAGEMENT=0` l'interdit), et un serveur existant garde son réglage `.env` tant qu'aucun mode n'est choisi. Le serveur contrôle le certificat réellement servi (chaîne publiquement fiable exigée en ACME) et rétablit la configuration précédente en cas d'échec. Limites : l'émission ACME n'a pas été constatée contre un serveur réel ; un serveur ACME privé n'est pas pris en charge. Migration additive `041_tls_modes.sql`.
- **Courriel SMTP/SMTPS** ([ADR 0049](docs/adr/0049-courriel-et-sortie-reseau-optionnelle.md), décision 1 du 25/10/2026) : Administration, Configuration système, Courriel. Hôte, port, chiffrement (STARTTLS ou TLS implicite, jamais en clair), compte, mot de passe scellé et jamais relu, adresse d'expédition, **contact technique** et autorité de certification privée éventuelle : tout se règle dans l'interface, sans fichier à modifier. Un message de test réel part vers le contact technique ; il est envoyé par l'exécutant d'exploitation du serveur (l'API n'a toujours aucun accès à Internet) et sa trace dit étape par étape ce qui marche ou pourquoi il échoue. Aucun courriel n'est envoyé automatiquement pour l'instant. Migration additive `040_courriel_jobs.sql`.
- **Conservation** ([ADR 0048](docs/adr/0048-conservation-sans-purge-automatique.md), décision 2 du 25/10/2026) : Administration, Plateforme, Conservation. Une durée en jours (ou la conservation sans limite, par défaut) se règle pour les documents de la corbeille, les rappels lus et les éléments archivés. **Rien n'est supprimé automatiquement** : un aperçu en lecture seule dit combien d'éléments seraient candidats à une purge, combien sont protégés (document cité comme preuve) et la date du plus ancien. Aucune migration SQL.
- **Calendriers de plateforme** ([ADR 0047](docs/adr/0047-calendriers-de-plateforme.md), décision 4 du 25/10/2026) : Administration, Plateforme, Calendriers. L'administrateur génère les onze jours fériés légaux français d'une année (calcul d'après la loi, sans réseau) ou importe un calendrier iCalendar (aperçu, tout ou rien, rejeu sans doublon). Les années à couvrir sont signalées (mise à jour annuelle à sa charge), chaque mise à jour est consignée avec sa provenance dans un journal immuable. Une série de tâches peut reprendre les jours d'un calendrier de plateforme dans ses jours exclus (copie à la date de l'opération). Zones scolaires non gérées ; couche d'affichage des fériés non faite. Migration additive `039_calendriers_plateforme.sql`.
- **Parcours ISO 27001 / HDS : associations et applicabilité HDS** ([ADR 0045](docs/adr/0045-parcours-guide-iso-hds.md), décisions 13 et 14 du 25/10/2026) : une fiche existante ou une version de document peut être associée à une sous-action du parcours, avec une note ; le retrait exige un motif. Journal immuable, commandes idempotentes, droit de modification du Pilotage exigé, cible lisible exigée ; une association ne modifie pas sa cible et ne vaut ni revue, ni conformité. Pour les étapes HDS, le parcours affiche, en lecture seule, l'applicabilité (applicable, exclue, à déterminer, non évaluée) des exigences du référentiel HDS rattaché au périmètre ; sans référentiel HDS rattaché, rien n'est déduit. Migration additive `038_parcours_associations.sql`.
- **Analyse d'écart d'un service qui embarque de l'IA** (décision du 25/10/2026) : le questionnaire guidé de « Applications à intégrer » pose deux questions de plus (données qui peuvent être saisies dans l'IA, réutilisation des données par le fournisseur pour entraîner ses modèles) et ajoute, quand le service embarque de l'IA, des points rattachés à l'ISO/IEC 27001 et à l'HDS : inventaire et classification, règle d'usage et sensibilisation, risques propres à l'IA, contrat (pas d'entraînement, conservation, sous-traitants, réversibilité), journalisation, exigences légales (règlement européen sur l'IA, RGPD), et, si des données de santé peuvent être saisies, hébergement HDS et stockage dans l'EEE. Ces points sont des mesures propres à l'organisation, pas un référentiel officiel ; rien n'est estimé sans réponse. Le plan d'action se crée comme pour toute application.
- **Collaborateur** (dossier 022-03) : une personne qui a le rôle de contributeur sur une action peut la commenter et y joindre une preuve qu'elle a le droit de lire (version de document ou fiche de preuve), sans pouvoir modifier l'action. Un droit attribué sur une seule action ne donne accès qu'à cette action ; un droit de registre (en direct ou par un groupe) couvre tout le registre. Journal immuable, commandes idempotentes, auteur et heure fixés par le serveur. Le détail est dans l'addendum de l'[ADR 0043](docs/adr/0043-registres-perimetres-herites-et-droits-par-ressource.md). La suite `collaborateur.test.ts` vérifie aussi les refus : création, modification, suppression, droits et périmètres.

- **Parcours guidé ISO 27001 / HDS** (dossier 024, [ADR 0045](docs/adr/0045-parcours-guide-iso-hds.md)) : nouvelle rubrique Pilotage > Parcours ISO 27001 / HDS. Un arbre (11 raccourcis, 16 étapes, 26 sous-actions) et une liste de mêmes identifiants présentent, pour le périmètre choisi, ce qu'un SMSI ISO/IEC 27001:2022 rassemble et, en option, les compléments HDS. Chaque étape ouvre une fiche (attendu, livrable proposé, sources, limites) et renvoie vers le module existant, avec le périmètre et le retour au parcours. Les travaux déjà présents (actions, risques, audits, etc.) sont retrouvés selon les droits de la personne ; l'absence ou le refus sont dits, jamais un zéro trompeur. Le parcours n'écrit aucune donnée, ne calcule aucun avancement ni aucune conformité et ne verrouille aucune étape. Animations réglables (« Animées », « Automatiques », « Arrêtées »), mouvement réduit respecté, clavier, mobile. Réglages (vue, compléments HDS, mouvement) enregistrés par personne dans les préférences. Aucune migration. Limites : pas d'association explicite d'une fiche ou d'une preuve à une sous-action, applicabilité HDS réelle non lue, pas de compteur pour les modules sans type de fiche.

- **Échelles des scénarios EBIOS RM** (dossier 003-05 et 003-11, addendum de l'[ADR 0038](docs/adr/0038-socle-de-configuration-grc-transversal.md)) : une étude peut épingler, à une version précise, une échelle de gravité des scénarios stratégiques et une échelle de vraisemblance des scénarios opérationnels. Le niveau retenu se choisit sur cette échelle publiée, le serveur refuse un niveau qui n'en fait pas partie, la synthèse de l'atelier affiche le libellé publié, et la migration d'étude mesure les niveaux retirés ou renommés sans réécrire aucun scénario. Une étude sans épinglage garde l'échelle d'origine à quatre niveaux. Aucune migration SQL.

- **Liens vers une exigence** : la relation affiche l'applicabilité de l'exigence dans le périmètre (applicable, exclue, à déterminer, non évaluée) quand la personne peut lire la conformité ; le lien ne change ni l'applicabilité ni la couverture (002-02, 021-05).
- **Timeline des actions** : guide pointillé par ligne et carrés d'occurrence (jaune en attente de validation, puis vert OK, rouge KO, gris NA), avec légende (018-02).

### Retiré
- **Page « Conformité IA »** (usages, évaluation des scénarios, plan d'action, politiques), ses routes `/api/ia*`, ses exports et le module de droits « ia » ; **points IA du questionnaire « Applications à intégrer »** (IA embarquée, données saisies, réutilisation par le fournisseur) et inscription automatique d'un usage au registre IA ([ADR 0057](docs/adr/0057-retrait-de-la-conformite-ia.md)). Le suivi des contrôles IA passe par le kit d'intégration IA et l'assistant « Analyser un service ». Données supprimées définitivement par la migration `043_retrait_conformite_ia.sql`.
- **Catalogue « Environnement » et évaluations IA versionnées** : écrans (Configuration système → Environnement, Pilotage → Intelligence artificielle → Évaluations IA), routes `/api/admin/environment*` et `/api/ia/evaluations*` (sauf la modification des scénarios de l'outil de suivi), aide et tests. Les échelles et matrices se publient uniquement dans la Configuration GRC ; l'analyse d'écart d'un service ou d'un usage de l'IA se fait dans « Applications à intégrer ».

### Modifié
- **Administration** : la carte « Environnement » devient « Environnement (usages de l'IA) » et la page dit que ce catalogue est distinct de la Configuration GRC (rien n'est partagé, chaque évaluation garde sa version).
- **Tuile « Continuité »** (cartes de périmètres et synthèse) : seuls les plans de type PCRA sont comptés, sous le libellé « PCRA » ; un PCA ou un PRA seul n'en est pas un.
- La fenêtre de fiche d'un élément a un bouton de fermeture nommé (« Fermer la fiche de l’élément »).

### Corrigé
- **Restauration : contrôle de santé de l'application** : `attendre_sante` (`scripts/lib-commun.sh`) interroge toujours l'application au moins une fois avant de renoncer. Avec un délai très court, un changement de seconde pouvait faire échouer la restauration alors que l'application était saine (échec intermittent du test `restore-scripts` en CI).

### Sécurité
- **Publication soumise à approbation** ([ADR 0063](docs/adr/0063-chaine-de-publication-durcie.md)) : la signature des images attend l'approbation du RSSI dans l'environnement GitHub `publication`, accessible aux seules étiquettes `v*`. Sans cette approbation, aucune image n'est signée, donc aucune version n'est installable.
- Dépendance `fast-uri` (via Fastify) passée en 3.1.9 et 4.2.3 : correctif de huit avis récents (confusion d'hôte, usurpation de schéma ; GHSA-w74x-v6f9-j3xg, GHSA-wjr9-j795-jxcr) que `pnpm audit` signalait. Aucun changement de code.

### Modifié
- **Mises à jour** (Configuration système > Mises à jour) : « Vérifier les mises à jour » affiche une vérification en cours (indicateur et bouton occupé), suit l'état du service seconde après seconde et annonce le résultat (nouvelle version, aucune nouvelle version, ou GitHub indisponible). Après la confirmation « METTRE À JOUR », l'écran de mise à jour s'ouvre immédiatement et attend la prise en charge de la demande par le service, au lieu de laisser la page muette jusqu'au début de la maintenance.

## [4.2.0] — 2026-10-22

**Processus en cartes et types de processus définis dans la Plateforme** ([ADR 0044](docs/adr/0044-processus-en-cartes-et-types-de-processus.md)).

### Notes de mise à jour
- Aucune action sur le serveur : la mise à jour applique la migration additive `035_types_processus.sql` (table des types de processus, trois types de départ) au démarrage, après la sauvegarde automatique de `scripts/mettre-a-jour.sh`. Les processus existants gardent leur classement : « Pilotage », « Réalisation » et « Support » sont les types de départ.

### Ajouté
- **Processus en cartes** (Organisation > Processus) : une carte par processus, classée par type, avec ses sous-processus, recherche et filtre par type. Une carte ouvre une fiche (type, pilote, finalité) et les rattachements : objectifs, indicateurs, SWOT, risques et fournisseurs, un même élément pouvant dépendre de plusieurs processus. L'ancien onglet devient « Objectifs par processus ».
- **Types de processus** (Plateforme > Types de processus) : libellé, description, teinte, ordre, archivage ; un type utilisé se range aux archives au lieu d'être supprimé.
- **Source unique avec la cartographie** : un processus créé dans l'une apparaît dans l'autre ; les bandes de la vue processus, leurs préréglages et leurs teintes suivent les types de la Plateforme (les cartes déjà enregistrées gardent leurs bandes).

### Corrigé
- Le bouton de fermeture des notifications a un nom accessible (« Fermer la notification »).

## [4.1.0] — 2026-10-21

> Cette version n'a pas reçu d'étiquette : elle est publiée avec la [4.2.0](#420--2026-10-22). Le passage de la 3.6.1 à la 4.2.0 applique donc les migrations `034` et `035` à la suite, et reprend les notes de mise à jour des deux sections.

**Administration en deux pages à cartes, journaux techniques, couverture ISO/IEC 27001 clause par clause et corrections du prompt maître ASTRA du 21/10/2026.** Les entrées de menu « Paramètres » et « Administration » deviennent « Plateforme » et « Configuration système » (les adresses `/parametres/…` et `/admin/…` restent valables).

### Notes de mise à jour
- Aucune action sur le serveur : la mise à jour applique la migration additive `034_journal_technique.sql` (table du niveau de journalisation) au démarrage, après la sauvegarde automatique de `scripts/mettre-a-jour.sh`.
- Les personnes habituées aux menus « Paramètres » et « Administration » les retrouvent sous « Plateforme » (organisation, comptes, référentiels, échelles, apparence, import et export) et « Configuration système » (sauvegardes, mises à jour, sécurité, sessions, journaux).

### Corrigé
Relevé d'existant ASTRA du 21/10/2026 ([audit](docs/unification/AUDIT-ASTRA-2026-10-21.md)) : corrections de confidentialité et d'intégrité, chacune avec un test.
- **Registres restreints.** L'export du registre (`pilotage/export`), le sélecteur de références, les boîtes de pilotage, la revue de direction et les indicateurs d'amélioration ne laissent plus rien filtrer d'un registre que la personne ne peut pas lire.
- **Responsable d'une série.** Les occurrences générées reprennent le responsable de leur série, y compris un groupe ou une fonction (elles étaient comptées « sans responsable » et ne déclenchaient pas les rappels de ce groupe).
- **Historique d'un écart déplacé.** Les décisions d'un écart restent lisibles (fiche et export) après son déplacement vers un registre dont le périmètre de référence est autre.
- **Niveaux d'une étude EBIOS RM.** Le serveur refuse un niveau (ressources, motivation, pertinence, gravité, impacts) qui n'existe pas dans les échelles épinglées par l'étude ; seuls les niveaux modifiés sont contrôlés, les évaluations passées ne sont jamais réécrites.
- **Occurrences validées.** Les listes de tâches portent la validation (OK, KO, NA) de chaque occurrence ; une occurrence validée n'est plus comptée « en retard » (tableau de bord, cartes de périmètres, tableau des tâches) ni rappelée, et une réouverture la remet en jeu. Son statut d'action n'est pas modifié.
- **Documents.** La suppression définitive d'un document cité comme preuve (fiche, lien, décision, validation d'occurrence) est refusée (409) : il reste dans la corbeille.
- **Droits par ressource.** Le journal d'audit d'un droit accordé garde l'ancien rôle et un motif facultatif.
- **Menu.** Les familles portent `aria-expanded`.
- **Cartographie protégée.** Les mots-clés `export` retirés de quatre fichiers du module par l'épuration du 3.6.0 sont rétablis.
- **Journal d'audit des droits.** Les créations, modifications et suppressions de comptes, groupes et rôles écrivent leur trace dans la même transaction que la modification : sans trace possible, la modification est annulée.
- **Parent d'un périmètre.** Un parent inaccessible reçoit la même réponse qu'un parent inconnu (plus aucune fuite d'existence).
- **Graphe des périmètres.** Le rouge d'alerte est assez contrasté et les listes de définition sont valides (contrôle axe-core), en clair comme en sombre.

### Ajouté
- **Couverture et ISO/IEC 27001.** Les clauses 4 à 10 sont obligatoires : le serveur refuse de les exclure (422), l'écran retire l'option « Exclue » (une copie personnalisée d'un référentiel ISO 27001 garde la règle). Une exclusion enregistrée avant la règle est ignorée dans le calcul et signalée. Les exigences dont l'applicabilité n'est pas tranchée sont comptées à part (« à déterminer ») et signalées « à revoir » sur l'écran Couverture et sur la carte du périmètre.
- **Journaux techniques.** Nouvelle carte de la Configuration système : niveau de journalisation du serveur réglable à chaud (avertissement ou info en permanence ; debug toujours temporaire, 24 heures au plus), niveau réellement appliqué affiché, erreurs toujours collectées, journal d'audit indépendant. Les dernières entrées (5 000 en mémoire, secrets masqués) se filtrent par niveau et par texte ; le téléchargement NDJSON exige le droit d'exportation et est tracé. Chaque changement de niveau est audité.
- **Administration en deux pages à cartes.** Le menu propose « Plateforme » (organisation, comptes, référentiels, échelles, apparence, notifications, écrans muraux, import et export) et « Configuration système » (sauvegardes, mises à jour, certificats, sécurité, sessions, journal d'audit, modules, environnement, détails techniques). Chaque carte (icône, nom, résumé) ouvre son détail dans une fenêtre centrée à bordure visible ; elle n'apparaît qu'avec le droit de lecture correspondant. Les adresses `/parametres/…` et `/admin/…` restent valables.
- **Clauses 4 à 10 conformes ou pas encore.** Chaque clause obligatoire est signalée « conforme » (mise en œuvre complète et test d'efficacité conforme) ou « pas encore conforme » ; une alerte rouge compte celles qui ne le sont pas encore, sur l'écran Couverture et sur la carte du périmètre. Évaluation interne, pas une attestation.

### Ajouté
Lots L2 et L3 du [prompt maître ASTRA](docs/unification/AUDIT-ASTRA-2026-10-21.md) (navigation, périmètres, droits) :
- **Style Clair** appliqué en direct aux sessions déjà ouvertes quand l'administrateur le change ; contrastes du style Clair vérifiés (avec la feuille de styles).
- **Menu fixe** : sa hauteur est bornée en tablette comme sur ordinateur, il défile seul ; inventaire de référence des rubriques, adresses et droits du menu (test).
- **Graphe des périmètres** : bouton « Modifier » (même formulaire que la liste), état de chargement, fenêtres centrées, rechargement de la version après un conflit (412), liaisons orientées avec pointe de flèche, flux animé qu'on met en pause (arrêté d'emblée en mouvement réduit), colonne des fournisseurs extérieurs rattachés (lien vers leur fiche).
- **Vue des accès** (Registres) : pour une personne ou un groupe, le rôle par registre, son origine (direct ou groupe) et les droits réels calculés par le serveur ; recherche et pagination ; réservée aux droits d'administration.
- **Attribution d'un droit** : fenêtre d'aperçu (rôle avant et après, personnes concernées, rôles qui subsistent, motif facultatif) avant confirmation.
- **Délai de l'étape Playwright de la CI** porté à 30 minutes (la suite dure 26 minutes).
Lots L4 à L8 (registres partagés, écarts, Timeline, récurrences) :
- **Registres partagés** : les éléments d'un registre rattaché à plusieurs périmètres sont listés (actions, écarts, séries, tâches, tableau de bord) sous chacun de ces périmètres et s'ouvrent avec leur propre périmètre de référence ; sélecteur de registre à la création (rattachement hérité affiché avant l'enregistrement).
- **Liens entrants** d'un élément : une action liée par audit d'origine ou par récidive affiche aussi l'écart qui la référence.
- **Timeline** : intitulés fixes pendant le défilement horizontal, zone verticale bornée pour cent actions, état et retard dits en toutes lettres, légende.
- **Classification d'un écart** : rouge, orange foncé ou violet avec légende, en liste comme en fiche (couleur jamais seule).
- **Périodicité d'une série** : sept préréglages (journalier à annuel, « tous les deux mois ») ou personnalisée, avec l'aperçu des cinq prochaines échéances calculées par le moteur (fins de mois, fuseau, jours exclus).
- **Validation d'occurrence** visible dans les listes de tâches ; le bouton de validation explique pourquoi il est inactif hors de la fenêtre de validation.
Lot L9 (dossiers 002 risques et 003 EBIOS RM) :
- **Mesure d'un traitement = exigence d'un cadre publié** (ex. mesure de l'Annexe A) : acceptée par le serveur, proposée dans le sélecteur, lisible depuis l'exigence (lien dans l'autre sens) ; le lien ne modifie pas la couverture du cadre. Les relations proposées dans la fiche respectent celles que le serveur accepte pour la paire.
- **Action de traitement** : fenêtre de saisie (nom, échéance, plan d'actions d'accueil) ; le plan choisi est contrôlé (gestion exigée, même famille, même périmètre de référence).
- **Pertinence d'un couple SR/OV** : un choix différent de la proposition de la matrice exige une justification ; un couple dont le niveau écarte ne peut pas être « retenu » (règles serveur).
- **Atelier 1** : socle de sécurité saisi dans la fiche de l'étude et restitué dans l'atelier ; gravité de l'échelle publiée affichée avec son libellé.
- **Validation d'atelier** : un élément modifié après la validation la rend caduque (« modifié depuis la validation ») au lieu de laisser un faux état validé.
- **Registre des risques** : filtre et colonne « Étude » ; tests des gardes d'approbation (résiduel inacceptable, étape non validée) et du drapeau de revue dépassée.
Lot L8 (suite) :
- **Preuve d'une validation** : version d'un document ou fiche de preuve choisie dans une liste (plus de saisie libre) ; le serveur refuse tout autre objet ; le journal affiche l'intitulé de la preuve selon les droits de la personne.
- **Occurrence suivante** : elle se cherche dans la liste courante de la personne (filtres compris), toutes séries confondues ; aucune validation automatique.
- **Kanban** : autant de colonnes que d'états de la politique, zone bornée à défilement propre, titres de colonnes fixes.
- **Écran des tâches** : filtre « Registre » (plans d'actions et tâches récurrentes lisibles) ; vue, mois, recherche, responsable, état, registre et option « clos » sont conservés dans l'adresse (retour depuis une fiche, rechargement, lien partagé).
- **Timeline** : le résultat de validation d'une occurrence (OK, KO, NA) est dit dans l'intitulé et dans la description lue par les lecteurs d'écran.
Lot L10 (dossiers 010 cartes de périmètres et 012 exploitation) :
- **Cartes de périmètres** : la couverture reprend le calcul de l'écran Couverture (référentiels rattachés ou hérités, états d'exigence communs) et s'appelle « Couverture » : ce n'est pas un taux de conformité (un enfant qui hérite d'un référentiel n'affiche plus « indisponible »). Les écarts ouverts sont ventilés en majeurs, mineurs et sensibles (classification de la fiche ou de l'outil historique) ; chaque compteur est un lien vers la liste du même périmètre (`?perimetre=`), les classes filtrent la liste des écarts (`?classif=`). Le retard d'un écart se compare à la date locale du périmètre.
- **Journal d'audit** : filtres par période et par compte, pagination, export JSON réservé au droit d'exportation (comme le CSV), export tracé avec ses filtres, troncature signalée (en-tête `X-Journal-Tronque`, mention à l'écran).
- **Détails techniques** : volume des pièces, date du relevé, « Non disponible » quand le serveur ne mesure pas une valeur ; test de `/api/admin/info`.
- **Certificat TLS** : « Contrôler le certificat » avant installation (aperçu en lecture seule : format, validité, chaîne, hôte, clé, empreinte et noms), sans rien conserver ; l'installation reste confirmée et contrôlée par le serveur.

## [3.6.1] — 2026-10-20

**Correctif de publication de la 3.6.0.** L'étiquette `v3.6.0` a été poussée, mais sa publication a échoué : le contrôle de sécurité (Trivy) a refusé l'image de l'exécutant de mise à jour, dont l'outil de vérification des signatures (cosign) embarquait `klauspost/compress` 1.18.6 (CVE-2026-63209, gravité élevée, corrigée en 1.18.7). La 3.6.0 n'a donc jamais été publiée : aucune installation ne doit l'utiliser, et la mise à jour d'une installation passe directement à la 3.6.1, qui contient tout ce qui suit.

**Intégration complète des interfaces ASTRA : déplacement entre registres, responsables personne, groupe ou fonction, plans d'actions conteneurs, écart depuis un audit et récidive, récurrences (fenêtres, jours exclus, calendriers iCalendar, enchaînement), graphe des périmètres et compteurs, registres restreints respectés partout, contexte de retour.** Les dix-huit scénarios de la [recette R01 à R18](docs/unification/RECETTE-INTEGRATION-ASTRA.md) sont réalisés. Cette version porte aussi la 3.5.0, préparée mais jamais publiée : elle contient les migrations SQL `022` à `032` à la suite de la 3.4.0 (la montée de version les applique dans l'ordre, après la sauvegarde automatique).

### Notes de mise à jour
- **Cette version remplace la 3.6.0, non publiée** : voir ci-dessus ; elle ne change que l'image de l'exécutant, aucune migration de plus.
- **Migration SQL `033_retrait_constats_historiques.sql` — suppression définitive des constats historiques** (décision du RSSI) : les anciens constats du périmètre commun (outil de suivi d'origine), leurs tâches, les liens qui y renvoient, les vues `v_findings` et `v_items` (qui ne lisaient plus que l'ancien JSON) et la révision des écarts sont **effacés**. Les écarts vivent désormais uniquement dans les registres. Le module Audit, le tableau de bord, les exports et la revue de direction relisent les **écarts natifs du périmètre commun** (vue en lecture seule) ; rien n'est repris automatiquement des anciens constats. La mise à jour sauvegarde la base avant d'appliquer la migration (`scripts/mettre-a-jour.sh`) : c'est le seul retour arrière possible.
- **Migration SQL additive `031_fonctions_responsables.sql`** : deux tables, `fonctions` (nom unique parmi les fonctions actives, archivage) et `fonction_membres` (titulaires). Aucune donnée existante n'est modifiée ; aucune action sur le serveur.

- **Migration SQL additive `032_plans_actions_conteneurs.sql`** : un plan d'actions (registre de la famille « plan d'actions ») gagne une période (début, fin), un statut (prévu, en cours, terminé, abandonné) et un responsable ; la fiche d'une action gagne un rang d'ordre. Les plans existants restent « prévus », sans date ni responsable ; leurs actions gardent leur ordre d'affichage actuel (les actions ordonnées passent en premier). Aucune action sur le serveur.

### Corrigé
- Image de l'exécutant de mise à jour : `klauspost/compress` passe en 1.18.7 dans cosign (compilé depuis ses sources avec les dépendances épinglées), ce qui rétablit la publication.

### Modifié
- **Écarts : une seule source.** Plus de « constats existants » dans la liste des écarts : tout écart est une fiche de registre (déplaçable, classée, avec ses droits). L'audit d'origine (certification ou interne) devient un champ de la fiche (« Audit à l'origine ») et les mesures concernées se relient par les références de la fiche. Les créations d'écart faites depuis l'analyse d'écart (GAP), un incident, un exercice ou une évaluation de fournisseur créent un écart de registre dans le périmètre commun ; les tâches de ces anciens constats sont remplacées par la liste des points dans la description. L'import d'un fichier de l'ancien outil ignore ses constats et le signale dans le rapport. Le jeu de test charge de vrais écarts.

- **Tableau de bord reconstruit sur les fiches de registre.** Même présentation que l'ancien tableau (cartes, graphiques SVG, échéances, alertes du menu), mais chaque chiffre est calculé sur les écarts, actions, tâches récurrentes, risques et plans de continuité des registres : périmètres lisibles par la personne, un élément n'étant compté qu'une fois même s'il apparaît dans plusieurs périmètres, registres restreints illisibles exclus (l'écran mural ne compte que le périmètre commun et les registres non restreints). Nouveaux blocs « Actions et tâches récurrentes » et « Risques et continuité » ; « Écarts par classification » et « Écarts par audit à l'origine » ; les échéances (douze au plus, écarts et actions ouverts) indiquent le type, le périmètre et le pilote. Chaque bloc exige la lecture de son module et reste vide sans ce droit. La conformité par référentiel, les mesures, les indicateurs, le prochain audit et les plans de l'année sont inchangés. Aucune migration.

### Retiré
- Constats historiques (tables `suivi_ecarts` et `suivi_ecarts_taches`), route `POST …/pilotage/findings`, actions issues des tâches d'un constat historique, règles métier des constats de l'ancien outil (`packages/shared/src/audit/ecarts.ts`) et schémas associés.

### Ajouté
- **Import Tenacy refait sur les écarts natifs** (Administration → Import, sous l'import des données de l'ancien outil). Le format de l'export Excel Tenacy n'a pas changé : l'onglet « Gaps » (Id, Name FR, Description FR, Recommandation FR, Status, Resolution status, Deadline, Manager, Group, Criticality, Measure, Requirements) est lu dans le navigateur (classeur .xlsx sans macro ni formule, 20 Mo décompressés au plus, 5 000 écarts), puis envoyé au serveur qui **simule** (aucune écriture, empreinte des lignes) et **applique** exactement ce qui a été simulé, dans une transaction, avec journal d'audit. Chaque ligne devient un écart du périmètre choisi : groupe NCMaj / NCMin / PS → classification, PP → opportunité, statut Tenacy → ouvert / en cours / clos (un statut inconnu est signalé et traité comme ouvert), échéance, pilote rattaché au compte actif du même nom, identifiant ou courriel (sinon le nom reste sur la fiche), audit d'origine « AFNOR » quand l'identifiant suit le motif `AA-DHA-…`, codes de mesures `ISO-01-22 x.y`, `HDS-2.0 EXIn`, `DDA-… x.y` reconnus (rattachés aux mesures de l'outil de suivi dans le périmètre commun, conservés sur la fiche ailleurs). Les étapes de la recommandation deviennent des actions liées à l'écart (relation « Traite »), sans doublon. Un écart déjà importé est retrouvé par son identifiant Tenacy et mis à jour champ par champ ; un écart clos ou en vérification dans l'outil est conservé tel quel ; rejouer le même fichier ne change rien. Droits : import/export en modification et écarts en modification dans le périmètre. Aucune migration. Limite : pas d'annulation en un clic (les écarts importés s'archivent depuis leur registre) ni d'export vers Tenacy.
- **Registres restreints : compteurs, calendrier et temps réel.** Les actions d'un registre restreint que la personne ne peut pas lire ne figurent plus dans le tableau de bord des tâches (`…/tasks/dashboard`), ni dans le calendrier (`…/tasks/window`), ni dans les compteurs de l'écran partagé ; le flux temps réel (SSE) n'envoie plus l'identifiant ni la version d'un élément (ou d'un registre) restreint à qui n'a pas le droit de le lire. Un droit attribué sur le registre (lecteur au moins) rétablit tout cela pour la personne.
- **Contexte de retour.** « Voir l'audit d'origine » et « Voir le constat précédent » (menu « Autres actions » d'un constat) ouvrent la fiche liée dans sa rubrique (`?ouvrir=`) et affichent « Retour à la page précédente » (`?retour=`, chemins internes seulement) ; le périmètre affiché est conservé.
- **Timeline : erreurs de dates explicites.** La période affichée est annoncée ; une action dont le début est postérieur à l'échéance ou dont une date est illisible n'est plus dessinée à l'envers : elle est signalée avec la raison et un lien « Corriger les dates » ; quand la période est bornée à deux ans, les actions hors période sont listées.
- **Graphe des périmètres et compteurs de synthèse.** La page Périmètres propose une présentation « Graphe » à côté de la liste : un arbre parent → enfants de cartes, chacune avec ses compteurs (actions ouvertes et en retard, séries actives et occurrences, écarts ouverts, BIA et plans de continuité, exigences couvertes). Les compteurs viennent du serveur (`GET /api/grc/perimetres/synthese`) et suivent des règles explicites : une occurrence de tâche récurrente n'est comptée que dans les tâches récurrentes (jamais aussi dans les actions) ; les éléments terminés ou archivés ne sont pas ouverts ; une carte compte les éléments de son périmètre et ceux des registres qui le portent, les cartes ne s'additionnent donc pas, d'où, sur la carte d'un périmètre parent, un total avec ses sous-périmètres qui compte chaque élément une seule fois (jamais la somme des cartes enfants), et un total général sous les cartes ; les éléments d'un registre restreint que la personne ne peut pas lire ne sont comptés nulle part ; un compteur dont la personne n'a pas le droit de lecture, ou qui n'est pas mesurable (conformité sans référentiel activé), s'affiche « indisponible » et non zéro. « Ajouter un enfant » sur une carte ouvre le formulaire de la liste avec le parent prérempli (même route, même identifiant). Aucune migration.
- **Récurrences : fenêtres de réalisation, jours exclus, calendriers iCalendar et enchaînement.** Une série peut limiter la période pendant laquelle chaque occurrence se réalise (ouverte N jours avant l'échéance, fermée M jours après) : le serveur refuse de valider une occurrence hors fenêtre, avec un message qui dit quand elle ouvre ou comment l'élargir, et la liste des occurrences (`GET …/series/:id/occurrences`) porte l'état de chaque fenêtre et de chaque validation. Des **jours exclus** (dates précises, jours de la semaine) reportent une échéance au prochain jour disponible ; deux échéances reportées sur le même jour n'en font qu'une. Un **calendrier iCalendar** (fichier ou texte collé, jamais une adresse distante) alimente les jours exclus : aperçu des jours nouveaux et déjà exclus, erreurs signalées avec leur ligne, import tout ou rien sous `If-Match`, rejouer le même fichier n'ajoute aucun doublon (`POST …/series/:id/calendrier`). Après une validation, « Occurrence suivante » ouvre la plus ancienne occurrence non validée dont la fenêtre est ouverte (`GET …/series/:id/prochaine`) ; une validation KO reste une validation réalisée, et le résultat précédent reste figé au journal. Écran : composant « Planning de la série » dans la fiche d'une tâche récurrente. Aucune migration : ces réglages vivent dans la récurrence de la série ; les séries existantes, sans fenêtre ni jour exclu, se comportent comme avant. Les événements à répétition d'un calendrier (RRULE quotidienne, hebdomadaire avec jours, mensuelle par jour du mois — dernier jour compris — ou par jour de rang comme le premier lundi ou le dernier vendredi, annuelle avec mois ; intervalle, nombre, date de fin, exceptions EXDATE) sont développés de un an en arrière à cinq ans en avant ; une règle plus rare est signalée avec sa raison et laissée de côté. Limite : l'heure et le fuseau d'un événement sont ignorés (jour calendaire tel qu'écrit).
- **Plan d'actions conteneur.** Un plan porte une période, un statut, un responsable (personne, groupe ou fonction) et ses actions **ordonnées** : écran Registres → fiche du plan (résumé « période, responsable, avancement » et boutons Monter / Descendre sur chaque action), paramètres du plan réservés aux gestionnaires. Le serveur refuse une période inversée, un responsable inconnu ou sans titulaire actif, et ces champs sur un registre d'écarts ou de tâches récurrentes ; l'ordre se règle par `PUT /api/registres/:id/ordre` (droit de gestion, `If-Match`, inscrit au journal) et se réinitialise quand une action change de registre.
- **Écart créé depuis un audit, récidive en un clic.** Sur la liste des audits, « Constater un écart pour cet audit » ouvre un constat dont l'audit d'origine est prérempli (contrôlé par le serveur) ; sur un constat clos, « Déclarer une récidive » ouvre un nouveau constat prérempli (intitulé, classification, audit d'origine) lié au précédent, dont la clôture reste intacte.
- **Responsable : personne, groupe ou fonction.** Une action ou une série récurrente peut désormais être confiée à une personne (comme avant), à un **groupe** ou à une **fonction** de l'organisation (par exemple « Responsable qualité »). Nouvel onglet **Administration → Fonctions** (création, titulaires, archivage ; archiver une fonction laisse lisibles les fiches qui la désignent) et route `GET /api/grc/:smsi/responsables` (personnes autorisées dans le périmètre, groupes et fonctions). Le serveur refuse une double désignation et une cible inconnue ou sans titulaire actif ; les rappels d'échéance vont à tous les titulaires actifs ; une tâche confiée à un groupe ou à une fonction n'est plus comptée « sans responsable ». Le champ `ownerId` reste celui des personnes, rien n'est migré.
- **Déplacer un élément entre registres.** Une action, un écart ou une série (avec ses occurrences) se déplace vers un autre registre de la même famille : commande atomique `POST /api/grc/:smsi/objects/:id/deplacement` avec **aperçu d'impact** (périmètres avant et après, changement du périmètre de référence, liens conservés, liens qui ne peuvent pas suivre, obstacles comme un état inconnu du workflow cible ou un responsable non autorisé), motif obligatoire, `If-Match` et droit de gestion sur les deux registres. L'élément garde son identifiant ; ses anciennes versions restent rattachées à leur ancien périmètre ; les liens incompatibles ne sont retirés qu'avec confirmation explicite ; le déplacement est inscrit au journal d'audit. Panneau « Déplacer vers un autre registre » sur la fiche.
- **Éléments par périmètre et registres choisis.** Nouvel onglet de l'écran Registres et route `GET /api/registres/elements` : on choisit un périmètre puis un ou plusieurs registres qui le portent ; la liste réunit leurs éléments sans doublon, limitée aux registres que la personne peut lire.

## [3.6.0] — 2026-10-20 (étiquette poussée mais publication en échec, jamais publiée : incluse dans la 3.6.1)

### Notes de mise à jour
Version non publiée : ne pas l'installer. Ses notes sont celles de la 3.6.1 ci-dessus.

## [3.5.0] — 2026-10-20 (préparée, jamais publiée : incluse dans la 3.6.1)

**Registres, droits par ressource, menu à sept familles, validation des occurrences et reprise des écarts** (intégration partielle des interfaces ASTRA : voir [la recette R01 à R18](docs/unification/RECETTE-INTEGRATION-ASTRA.md)), avec les migrations SQL `022` à `030`, les montées de version majeures de la pile (TypeScript 6, Vite 8, Vitest 5, React Router 8, Mantine 9) et la normalisation en tables des modules.

### Notes de mise à jour
- **Migration SQL additive `030_validations_occurrences.sql`** : journal de validation des occurrences de tâches récurrentes (`occurrence_validations`), **immuable** (déclencheurs contre la modification, la suppression et la troncature). Une occurrence se valide **OK, KO ou NA** avec compte rendu (obligatoire pour KO et NA) et référence de preuve facultative, que le serveur résout (et que la personne doit pouvoir lire) avant d'accepter la validation ; l'auteur vient de la session et l'heure du serveur. Chaque commande porte un identifiant de requête : la rejouer renvoie l'enregistrement d'origine sans en créer un second. Une occurrence validée ne change plus ; la reprendre passe par une **réouverture motivée** (rôle de gestionnaire), inscrite au même journal. Routes `GET` et `POST /api/grc/:smsi/objects/:id/validations` et `POST …/validations/reouverture` ; panneau « Validation de l'occurrence » sur la fiche. La validation n'écrit pas le statut de l'action. Aucune donnée existante n'est modifiée ; aucune action sur le serveur.
- **L'écran `/legacy` n'existe plus** : un signet ou un lien vers `/legacy/` mène à la page d'erreur ; utiliser le menu Pilotage et « Exports Excel ». Aucune migration SQL ni action sur le serveur pour ce retrait ; les données ne sont pas touchées. Le fichier `app/public/index.html` n'est plus copié dans l'image de l'API (il reste dans le dépôt comme référence).
- **Registres, périmètres hérités et droits par ressource** ([ADR 0043](docs/adr/0043-registres-perimetres-herites-et-droits-par-ressource.md), migration SQL additive `029_registres_droits_ressources.sql`) : un registre (plan d'actions, écarts ou tâches récurrentes) porte un ou plusieurs périmètres que ses éléments héritent sans copie ; changement de périmètres par commande atomique avec aperçu d'impact et motif. Les droits s'attribuent finement à un utilisateur ou à un groupe sur un registre ou un élément : **lecteur**, **contributeur** (renseigne l'avancement d'une action sans modifier sa définition) et **gestionnaire** ; un registre peut être restreint. Reprise : les éléments existants sont rattachés à un registre par défaut de leur périmètre (« Pilotage commun » pour le périmètre commun), sans rien supprimer. API : `/api/registres`, `/api/droits/:type/:id` (et `/titulaires` : annuaire servi aux seuls gestionnaires de la ressource), `POST /api/grc/:smsi/objects/:id/contribution`. Écran **Actions → Registres et droits** (`/registres`) : liste des registres accessibles avec le rôle de la personne, fiche (éléments, périmètres avec aperçu de l'impact et motif, droits par utilisateur ou groupe, paramètres, archivage) ; l'entrée du menu est ouverte à toute personne connectée, l'API décidant de l'accès à chaque registre. Pas encore d'écran pour contribuer à une action ni pour les droits par élément. Aucune action sur le serveur.
- **Migration SQL additive `028_sous_listes_en_tables.sql`** : les tâches d'un écart et les valeurs d'un indicateur quittent les colonnes JSON de leur ligne et passent dans deux tables liées (`suivi_ecarts_taches`, `suivi_indicateurs_valeurs`, clé étrangère et suppression en cascade). Copie automatique au démarrage ; ordre, champs inconnus et entrées atypiques conservés, listes vides et valeurs d'un autre type laissées dans la colonne d'origine. La migration ne modifie pas les colonnes existantes (retour arrière : restaurer la sauvegarde automatique faite avant la mise à jour). Aucun changement visible : les écrans, les exports et les droits sont inchangés. Aucune action sur le serveur.
- **Migration SQL additive `027_evaluations_exigences.sql`** : table des évaluations d'exigences par périmètre (versions immuables). Aucune donnée existante n'est modifiée ; sans évaluation, une exigence est « non implémentée ».
- **Migration SQL additive `026_coeur_suivi_tables.sql`** : le cœur de l'outil de suivi (mesures, écarts, processus, objectifs, indicateurs, fournisseurs, revues, parties intéressées, SWOT, rôles, preuves, référentiels complémentaires) et ses réglages (années, dates d'audit, plan d'audit, périmètre) passent d'`app_state` à des tables. Même précautions. `app_state` ne contient plus aucune donnée métier ; `/legacy` est désormais en lecture seule.
- **Migration SQL additive `025_cles_multi_listes_tables.sql`** : CRRC, cellule de crise, conformité IA et DdA passent en tables.
- **Migration SQL additive `024_collections_suivi_tables.sql`** : les incidents, les plans, les revues des accès, les analyses GAP et les évaluations par le clausier passent d'`app_state` à des tables (copie automatique au démarrage, entrées atypiques conservées). Même précautions que ci-dessous ; l'export et `/legacy` (lecture seule) lisent la même donnée.
- **Migration SQL additive `023_investissements_tables.sql`** : le plan d'investissement passe d'`app_state` à deux tables (copie automatique au démarrage, rien n'est supprimé avant le prochain enregistrement). Sauvegarde automatique avant la mise à jour, comme d'habitude ; `/legacy` affiche les investissements en lecture seule.
- **Migration SQL additive `022_hierarchie_perimetres.sql`**, appliquée au démarrage : trois colonnes et un déclencheur anti-boucle sur les périmètres. Aucune donnée n'est modifiée ; les périmètres existants restent à plat et n'héritent de rien. Aucune action sur le serveur.

### Modifié
- **Écarts : classification, audit d'origine, récidive et réouverture motivée.** Un constat porte une classification (non-conformité majeure, mineure ou point sensible), l'audit dont il est issu et, pour une récidive, le constat précédent : les trois champs sont validés par le serveur (un audit d'origine est un audit, une récidive pointe un constat, jamais le constat lui-même) et affichés dans la liste ; pour les constats de l'outil de suivi existant, la classification historique (« NC maj », « NC min », « PS ») est reprise telle quelle. Un constat clos peut être **rouvert** par une décision motivée (10 caractères au moins, menu « Autres actions ») : le motif est inscrit au journal immuable des décisions, la clôture d'origine reste lisible, l'efficacité repasse « à vérifier » et une nouvelle vérification est exigée avant de clore à nouveau. La modification ordinaire d'un constat clos reste refusée. Aucune migration (les nouveaux champs vivent dans les données de la fiche) ; aucune action sur le serveur.
- **Actions : contribution, droits par élément et vue Timeline.** Une personne qui a le rôle de contributeur (sur l'action ou son registre) voit sur la fiche un panneau « Contribuer à l'avancement » : statut selon le workflow du périmètre et compte rendu, sans pouvoir modifier la définition de l'action. Un gestionnaire attribue des droits à une personne ou à un groupe directement sur l'action, et un droit de gestion suffit à modifier une fiche sans droit de module. Nouvelle route `GET /api/registres/elements/:id/acces` (accès effectif de la personne à un élément). Nouvelle vue **Timeline** des actions : une barre par action, du début à l'échéance, sur une période qui défile jusqu'à deux ans (le Gantt mensuel reste disponible) ; les actions sans date sont listées à part. La valeur `timeline` est acceptée comme vue par défaut d'une politique métier. Aucune migration ; aucune action sur le serveur.
- **Menu à sept familles** (ordre validé le 19/10/2026) : Pilotage, Organisation, Risques, Conformité et audits, Actions, Résilience, Documents ; « Compte et administration » (Paramètres, Administration, Mon compte, Guide, Écran mural) reste séparé en bas. Chaque famille se déplie (une seule à la fois), porte une icône teintée (jetons `--suivi-famille-*` de `packages/ui`) et la pastille d'alerte de ses destinations ; une destination regroupe des rubriques voisines, affichées en onglets de navigation au-dessus de la page (ils remplacent la liste déroulante des écrans étroits). Aucune adresse ni aucun droit ne change : les 72 rubriques du Pilotage et les pages Documents, Cartographie, Évaluations IA et Exports gardent leur adresse et leur droit de lecture, et le test `navigation.test.ts` vérifie qu'aucune n'est perdue ni doublée. Le menu est décrit dans `apps/web/src/navigation.ts`.
- **Mantine 9.7.3** (version majeure : `@mantine/core`, `@mantine/hooks`, `@mantine/notifications`) : une seule modification de code, `useFullscreen` (supprimé) remplacé par `useFullscreenDocument` sur l'écran mural, même comportement. Les listes déroulantes (`Select`, `MultiSelect`, `TagsInput`, `Autocomplete`) portent désormais le rôle d'accessibilité `combobox` au lieu de `textbox` (plus exact pour les lecteurs d'écran) : les parcours Playwright qui les ciblent par rôle ont été adaptés (63 repérages dans 15 fichiers). Quatre captures de référence de l'écran « Documents et liens » sont régénérées (rendu Mantine 9, menu à jour) ; toutes les autres restent dans la tolérance de 1 %. La charte vient toujours de `packages/ui` et la CSP stricte est inchangée (aucun script ni style en ligne). Contrôlé : 176 parcours Playwright réussis sur la pile complète (2 ignorés).
- **React Router 8.5.0** (version majeure) : l'interface n'utilise que le routeur de navigateur (`createBrowserRouter`, `Link`, `useNavigate`, `useBlocker`…) importé depuis `react-router`, sans drapeau `future` ni `react-router-dom`, donc aucune des suppressions de la version 8 ne la concerne. Aucune modification de code ; le parcours réel (navigation, blocage de sortie d'un formulaire modifié) est exercé par la suite Playwright en CI.
- **Vitest 5.0.5** (version majeure, dans les quatre projets) : les 1 218 tests existants passent sans modification (shared 492, ui 166, web 27, API 533, sur PostgreSQL 18).
- **Vite 8.3.4 et @vitejs/plugin-react 6.1.2** (versions majeures, nouveau compilateur Rolldown) : construction de l'interface sans modification de code ; la page d'accueil produite garde son seul script externe et aucun script en ligne (la CSP reste stricte). Le code est découpé en trois fichiers JavaScript au lieu de deux : le noyau d'exécution de Rolldown est isolé dans son propre fichier.
- **TypeScript 6.0.3** (version majeure) : compilation sans erreur sur tous les projets, aucune modification de code. TypeScript 7 (compilateur natif) n'est pas retenu : `typescript-eslint` n'accepte que les versions inférieures à 6.1.
- **ESLint 10** (avec @eslint/js 10, globals 17 et le plugin React hooks 7) : mêmes contrôles qu'avant (règles des hooks et dépendances des effets). Sept constats mineurs des nouvelles règles du noyau corrigés sans changer le comportement (affectations inutiles, cause de l'erreur conservée). Les règles « React Compiler » ajoutées par le plugin 7 ne sont pas activées : elles remontent 36 points de conception à examiner séparément.
- **qrcode-generator 2.0.4** (version majeure) pour le QR code de la double authentification : même interface, et un QR code identique à la version précédente pour une même URI (contrôlé module par module).
- **Dépendances directes en correctifs** : React et React DOM 19.3.1, Fastify 5.12.7, Zod 4.6.7, TanStack Query 5.104.4, drizzle-orm 0.45.4, Prettier 3.9.10, typescript-eslint 8.71.2 (versions exactes, `package.json` et fichier de verrouillage ensemble). Une première mise à jour du fichier de verrouillage seul, publiée juste avant, n'avait changé que des dépendances indirectes : les versions exactes des dépendances directes n'avaient pas bougé. @axe-core/playwright reste en 4.13.0 : la 4.14.0 applique la règle « label-content-name-mismatch » (le nom accessible doit contenir le texte visible) et remonte une cinquantaine de constats sur des composants Mantine, sur plusieurs écrans, à corriger avant de la relever. Versions majeures (Mantine 9, Vite 8, Vitest 5, React Router 8, TypeScript 7, ESLint 10) à traiter une par une.
- **Documentation consolidée** : jeu court à lire d'abord ([PRODUCT](docs/PRODUCT.md), [REFERENTIALS](docs/REFERENTIALS.md), [DECISIONS](docs/DECISIONS.md), [ROADMAP](docs/ROADMAP.md) et [PROJECT_STATUS](PROJECT_STATUS.md) remis à jour) ; diagnostics, documents de la refonte GRC, backlogs de reprise et spécifications d'exploitation déplacés dans [docs/archive](docs/archive/README.md) sans suppression, liens corrigés. Aucun changement de code.
- **Retrait de l'écran `/legacy`** ([ADR 0042](docs/adr/0042-retrait-de-lecran-legacy.md)) : l'ancien outil n'est plus servi (écran, adaptateur, politique de sécurité à scripts en ligne, chemins Caddy et copie dans l'image Docker retirés) ; son archive testable reste sur la branche `archive/outil-legacy-autonome`. La nouvelle interface lit l'état par `GET /api/suivi/etat` et `GET /api/suivi/modules` ; `PUT /api/legacy/state` et les anciennes routes `/api/legacy/*` disparaissent. L'import et l'export au format historique, les versions de l'état et `app/public/index.html` (référence de parité) sont conservés. Menu, accueil, aide, cartographie et évaluations IA ne renvoient plus vers `/legacy`.
- **Investissements en tables** ([ADR 0040](docs/adr/0040-sortie-du-json-plat-modules-en-tables.md)) : première étape de la sortie de l'état JSON plat. Les lignes budgétaires et l'année de référence sont stockées dans des tables (champs inconnus conservés) ; les écrans natifs, l'export et `/legacy` (lecture seule) lisent la même donnée. Incidents, plans, revues des accès, analyses GAP et évaluations clausier suivent dans la foulée (modèle générique sans perte) ; CRRC, crise, IA, DdA et les clés du cœur (écarts, mesures, processus…) viendront ensuite.

### Ajouté
- **Exports Excel par rubrique dans la nouvelle interface** (page « Exports Excel », droit d'export des imports/exports) : treize groupes repris de l'outil historique (audit, objectifs et indicateurs, conformité, écarts et actions, fournisseurs, contexte, incidents et crise, CRRC, investissements, preuves, plans, IA), en Excel classique (données brutes, filtres) ou Excel pro (sommaire cliquable, en-têtes colorés, lignes alternées, impression paysage), plus l'export complet. Sont inclus le pronostic de l'audit (probabilité par exigence, raisons, préparation, créneau), les évaluations sécurité des fournisseurs par le clausier (note indicative, état de chaque point) et le GAP applications (synthèse et points de contrôle), calculés par les mêmes fonctions que l'interface. Les rubriques non lisibles par la personne sont exportées vides, et chaque export est tracé au journal. Les états calculés (retards, niveaux, indicateurs) viennent des mêmes fonctions que l'interface. Le référentiel ReCyF n'a pas d'export dédié : la page Couverture et les référentiels natifs le remplacent.
- **Exports natifs d'une revue de direction** : compte rendu Word, support PowerPoint et classeur Excel générés par le serveur à partir de la fiche de revue (menu « Autres actions », droit d'export du pilotage, export tracé au journal). Les archives sont écrites sans dépendance, avec les garde-fous contre les fichiers « à réparer » d'Office : `[Content_Types].xml` en premier, aucune partie orpheline, une seule maquette, identifiants de formes uniques, corps Word terminé par un paragraphe. Les rubriques vides sont signalées « À renseigner ».
- **Évaluation des exigences et états de couverture** ([ADR 0041](docs/adr/0041-evaluation-des-exigences-et-couverture.md)) : pour chaque exigence d'un référentiel actif du périmètre, applicabilité (à déterminer, applicable, exclue avec justification), mise en œuvre (aucune, partielle, complète), test d'efficacité (date, résultat, référence) et validation métier (décision réservée à l'administration du Pilotage). L'état — non implémenté, partiellement implémenté, implémenté, testé, validé métier, ou non applicable — se déduit de ces dimensions et ne se saisit pas. Chaque enregistrement est une version immuable avec motif, l'historique est consultable, et aucune évaluation ne se propage d'un périmètre ou d'un référentiel à l'autre. Page Pilotage → Conformité → Couverture par référentiel.
- **Hiérarchie des périmètres** ([ADR 0039](docs/adr/0039-hierarchie-des-perimetres.md)) : un périmètre peut être rattaché à un parent (organisation → entité → périmètre), sans boucle (contrôle applicatif et garde-fou en base) et avec une profondeur bornée. La page « Périmètres » affiche l'arbre et permet de choisir le niveau, le parent et l'héritage.
- **Héritage explicite des référentiels** : si le périmètre l'a décidé, il reçoit les référentiels rattachés à son parent (exigences proposées comme cibles de lien, couverture, rapprochements) ; un rattachement local, même désactivé, l'emporte. Seuls les référentiels se propagent : objets, preuves, évaluations et droits restent propres à chaque périmètre.

## [3.4.0] — 2026-10-15

### Notes de mise à jour
- **Aucune migration SQL, aucune action sur le serveur** : toutes les pages reprises de l'outil de suivi lisent et modifient l'état historique sous verrou, sans copie ; `/legacy` affiche les mêmes données. Les données de départ restent vides.
- **Évaluation par le clausier (facultative)** : le clausier du Club RSSI Santé est sous licence **CC BY-NC-SA 4.0, usage non commercial** ([mention](docs/licences/CLAUSIER-CLUB-RSSI-SANTE.md)). Une organisation à usage commercial retire le fichier `apps/api/src/historique/clausier-club-rssi-sante-2026.ts` et l'évaluation par le clausier ; le reste de l'application n'en dépend pas.
- **Toujours sous `/legacy`** : la page « ReCyF et autres référentiels », les exports Excel par rubrique et les supports PowerPoint et Word des comités.

### Ajouté
- **Déclaration d'applicabilité reprise dans la nouvelle interface** (pages « Clauses ISO 27001 », « Annexe A (DdA) » et « HDS (DdA) » de l'outil de suivi) : Pilotage → Conformité. Applicabilité et niveau de mise en œuvre par mesure, indicateurs (mise en œuvre totale, partielles, insuffisantes, exclues), barre de répartition, mesures « Total » avec écart ouvert, filtres, documents associés (lien ouvrable), écarts ouverts rattachés et fiche de mesure ; une clause ISO est obligatoire ; le texte de référence est saisi par l'utilisateur (aucun texte normatif fourni). L'import Excel de l'outil historique n'est pas repris. API : `/api/dda`.
- **Évaluation des fournisseurs par le clausier** (page « Évaluations sécurité » de l'outil de suivi), **facultative**, en plus des évaluations natives de l'organisation : Pilotage → Fournisseurs → Évaluations par le clausier. Grille du **Clausier Conformité Numérique 2026 du Club RSSI Santé** (150 exigences, licence **CC BY-NC-SA 4.0, usage non commercial** : mention de la source et de la licence dans la page et dans [docs/licences](docs/licences/CLAUSIER-CLUB-RSSI-SANTE.md) ; le fichier de données reste sous cette licence et peut être retiré sans effet sur le reste de l'application), chapitres applicables selon les cas cochés, état et réponse par point, **note A à E indicative** (non officielle), action du registre des écarts (FOU-nn, droit des écarts requis). API : `/api/evaluations-clausier`.
- **Incidents repris dans la nouvelle interface** (pages « Incidents » de l'outil de suivi) : Pilotage → Incidents et crise. **Registre** (filtres, chiffres, fiche : qualification, catégorie, statut, impact × urgence → priorité ITIL P1 à P5, cause, actions, retour d'expérience, résolution horodatée), **qualification d'un signalement** (six questions, résultat et obligations à vérifier : réponse, RGPD, santé et HDS, NIS 2 selon la catégorie d'entité), obligations marquées « traité », **action du registre des écarts** (INC-AC-nn, droit des écarts requis en plus) et fiche ouverte **depuis une alerte de sauvegarde** CRRC. API : `/api/incidents`.
- **Cellule de crise reprise dans la nouvelle interface** : Pilotage → Incidents et crise. Ouverture en exercice ou en crise réelle (confirmation), **main courante horodatée** (T+), temps écoulé et échéances en direct (raccourcis NIS 2 24 h et 72 h, CNIL 72 h), **check-list du scénario** par phase (chaque case cochée s'inscrit dans la main courante), bascule exercice ↔ crise réelle, clôture (un exercice planifié lié est marqué « Réalisé », droit du pilotage requis), **contacts de crise** (dont l'ajout des fournisseurs critiques et hébergeurs) et **scénarios**. L'export Excel de la main courante et l'import des scénarios depuis Excel ne sont pas repris. API : `/api/crise`.
- **Plan d'investissement repris dans la nouvelle interface** (page « Investissements » de l'outil de suivi) : Pilotage → Budget. Tableau de bord (budget de l'année N et total sur trois ans, projets prévisionnels, renouvellements à 120 jours, barres par année et statut, répartition par périmètre), lignes budgétaires triées par priorité puis coût, renouvellements (échu, à anticiper selon le préavis, à venir) et comparaison des options de même type (« moins cher »). L'import et l'export Excel de l'outil historique ne sont pas repris. API : `/api/investissements`.
- **Gestion CRRC reprise dans la nouvelle interface** (page « Gestion CRRC » de l'outil de suivi) : Pilotage → Gestion CRRC. Vue d'ensemble, établissements et contrats (filtres, fiche, périmètres souscrits), catalogue des offres, **tableau de bord des sauvegardes** (taux de succès et variation, évolution du volume protégé par technologie, répartition, carte schématique par département, dernières alertes), ressources (historique, configuration), **restauration guidée en quatre étapes**, alertes et rapports mensuels. Volume protégé, statuts et taux calculés comme dans l'outil historique ; aucun établissement, ressource ni sauvegarde n'est fourni. L'import de rapports Excel, l'export Excel et la création d'un incident depuis une alerte ne sont pas repris. API : `/api/crrc`.
- **Gestion de l'audit reprise dans la nouvelle interface** (pages « Pronostic », « Déroulé », « Planning », « Participants » et « Couverture du cycle » de l'outil de suivi) : Pilotage → Gestion de l'audit. **Carte du prochain audit** et mesures à préparer (pronostic calculé comme dans l'outil historique, avancement de la préparation, guide de préparation : preuves types et questions probables), **couverture du cycle** (vide, prévue, auditée, par année, AFNOR et interne), **cycle d'audit** (prochain audit, dates, années et libellés ; une année se commence mais ne se retire pas) et **organisation de l'audit** : jours, créneaux (mesures abordées, participants, preuves, questions), personnes, planning en SVG. Données lues et écrites sous verrou dans l'état historique, sans copie ; aucun plan, jour ni personne n'est créé par défaut. API : `/api/audit-suivi`.
- **Revues des accès reprises dans la nouvelle interface** (page « Revues des accès » de l'outil de suivi) : Pilotage → Fournisseurs → Revues des accès. Application, fournisseur du registre, mois de la dernière revue, prochaine échéance et état (jamais réalisée, en retard, à planifier sous deux mois, à jour) calculés comme dans l'outil historique ; commentaire. Données lues et écrites sous verrou dans l'état historique, sans copie. API : `/api/revues-acces`.
- **Applications à intégrer (GAP) reprises dans la nouvelle interface** : Pilotage → Conformité → Applications à intégrer. Liste de contrôle ISO 27001 / HDS (les exigences HDS ne s'affichent que si l'application traite des données de santé), états et avancement comme dans l'outil historique, points ajoutés, action du registre des écarts, **questionnaire guidé** (16 questions : liste pré-évaluée, plan d'action, fournisseur et usage du registre IA facultatifs). La préparation d'une évaluation de sécurité du fournisseur n'est pas reprise. API : `/api/gap`.
- **Conformité IA reprise dans la nouvelle interface** : Pilotage → Conformité → Conformité IA. Registre des usages (ajout, qualification, suppression), évaluation des scénarios (indice et niveau calculés comme dans l'outil historique), plan d'action avec alertes, politiques, synthèse. Aucun usage, scénario, étape ni politique n'est fourni. API : `/api/ia`.
- **Plans du SMSI repris dans la nouvelle interface** (formation, sensibilisation, programme d'audit interne, exercices PRA et crise ; pages « Calendrier », « Planning », « Formation » et « Sensibilisation » de l'outil de suivi) : Pilotage → Plans et revues → Calendrier des plans, Planning annuel des plans (barres déplaçables à la souris ou aux flèches du clavier), Plan de formation, Plan de sensibilisation, et listes modifiables dans Audits internes et Exercices et RETEX. Actions croisées : couverture du cycle (audit réalisé), enregistrement du taux dans l'indicateur (sensibilisation réalisée, jamais sur un indicateur calculé), action du registre des écarts (exercice). Les champs inconnus des actions sont conservés et /legacy lit les mêmes données. API : `/api/plans`.

## [3.3.0] — 2026-10-14

### Notes de mise à jour
- **Migration SQL 021** (catalogue de configuration, additive, appliquée automatiquement au démarrage après la sauvegarde habituelle) ; aucune donnée existante n’est modifiée et le catalogue est vide à l’installation.
- **Tout est facultatif** : les méthodes, études et évaluations existantes ne changent pas. Une méthode qui épingle des éléments du catalogue (`bindings`) ne peut pas être relue par une version antérieure de l’application : avant de publier une telle méthode, ne pas prévoir de retour à la 3.2.0.
- **Aucune autre action sur le serveur.**

### Ajouté
- **Catalogue de configuration GRC transversal** ([ADR 0038](docs/adr/0038-socle-de-configuration-grc-transversal.md), analyse dans [docs/refonte-grc](docs/archive/refonte-grc/README.md)) : échelles, matrices, correspondances, critères et taxonomies **versionnés** (versions immuables, aperçu avec étude d'impact, publication confirmée avec motif, usages enregistrés, variantes dérivées, archivage), API `/api/config-grc/*`, droits existants réutilisés, **vide à l'installation** ; le lot « pertinence EBIOS RM » (ressources × motivation) peut être adopté à la demande, à valider. **Migration SQL 021** (additive). Les écrans d'administration arrivent dans un lot suivant.
- **Méthodes de risque épinglées au catalogue** : une méthode peut épingler des échelles et une matrice (`bindings`) ; la version publiée embarque la copie résolue, les méthodes existantes ne changent pas. Une méthode épinglée n'est pas relisible par une version antérieure de l'application.
- **Sélecteurs partagés** de responsable et de périmètre (une seule requête et un seul composant pour quatre écrans).
- **Écrans de configuration GRC** : Paramètres → Configuration GRC et Gestion des risques → Configuration des analyses (mêmes données) : liste filtrée, création guidée, éditeurs sans JSON (niveaux décrits, grille de matrice, correspondances, critères, catégories), simulation avec étude d'impact, publication confirmée avec motif, versions, dépendances, variantes, archivage, adoption d'un modèle.
- **Atelier 2 EBIOS RM sur le catalogue** : l'étude épingle une matrice de pertinence (version précise, usage « analyse » enregistré) ; le couple source de risque / objectif visé choisit ses niveaux sur les échelles de la matrice et reçoit la pertinence **proposée**, que l'analyste retient ou corrige en la justifiant. Une étude sans matrice garde l'échelle d'origine.
- **Atelier 1 EBIOS RM sur le catalogue** : l'étude épingle une correspondance impact → gravité ; l'événement redouté relève ses impacts (catégorie et niveau) et reçoit la gravité **proposée** par agrégation (maximum, minimum ou unique selon la correspondance), que l'analyste retient ou corrige.
- **Atelier 3** : une partie prenante de l'écosystème peut être liée à un fournisseur du registre (une seule fiche, pas de ressaisie).
- **Éditeur de méthodes** : panneau « Éléments du catalogue » (échelles des dimensions, vraisemblance, niveaux de risque, matrice de calcul) pour les méthodes ISO/IEC 27005, MÉHARI, EBIOS RM et personnalisées ; la version publiée embarque une copie figée. Les méthodes déclarent aussi, facultativement, leurs **types d'objets** et leurs **livrables attendus** par étape.
- **Migration explicite d'une étude** : quand une version plus récente d'une matrice ou d'une correspondance épinglée existe, la fiche d'étude affiche l'impact (résultats modifiés, niveaux déjà choisis qui n'existent plus, fiches concernées) ; la migration exige un motif et la confirmation « MIGRER », est journalisée et ne réécrit aucune évaluation. Une étude reste sur ses versions tant qu'on ne migre pas.

## [3.2.0] — 2026-10-14

### Notes de mise à jour
- **PostgreSQL 17 → 18 : migration automatique de la base** ([ADR 0035](docs/adr/0035-postgresql-18-migration-automatique.md)). Pendant la mise à jour (script ou menu Système), après la sauvegarde chiffrée obligatoire, l'application est arrêtée, la base est exportée avec le moteur 17, recréée en PostgreSQL 18 dans `DATA_DIR/postgres18`, restaurée, puis contrôlée (nombres de lignes identiques table par table). Durée : quelques minutes, proportionnelle à la taille de la base. Espace libre nécessaire : deux fois la base plus 512 Mo. **L'ancienne base n'est jamais modifiée** : en cas d'échec, la version précédente redémarre dessus. Après avoir vérifié l'application, libérer la place : `sudo ./scripts/nettoyer-ancienne-base-postgresql.sh`. Ne pas lancer `docker compose up` directement avant la mise à jour : le démarrage est refusé tant que la base n'est pas migrée.
- **Node 24 → 26** dans les images : aucune action sur le serveur.
- Aucune migration SQL.
- **Aucune action sur le serveur** pour les nouveautés ci-dessous ; la commande `suivi jeu-de-test` n'est jamais lancée par une mise à jour.

### Corrigé
- **Cartographie des risques : plus d'écran gris.** La zone de la carte n'avait pas de repère de positionnement et recouvrait toute la fenêtre ; elle reste dans son cadre (test de non-régression).
- Parties intéressées : le champ « exigences » est relu et écrit sous le bon nom de l'outil de suivi (`req`).

### Modifié
- **Menu** : une seule section dépliée à la fois (groupes du Pilotage, « Outil de suivi (ancienne interface) » et ses groupes) ; **pastilles collées aux libellés**, rouges quand un indicateur est mauvais (indicateur non atteint, échéance dépassée), neutres pour un simple volume à traiter (rapprochements, risques sans décision) ; lignes alignées à gauche.
- **Police globale réduite d'environ 6 %** (14 à 16 px selon la largeur, au lieu de 15 à 17) ; le choix de taille d'affichage de chaque personne s'applique par-dessus.
- **Objectifs et indicateurs : interface de l'ancienne version reprise** ([ADR 0036](docs/adr/0036-objectifs-boites-contexte-et-revue-de-direction.md)) : vues « Par processus », « Par objectif » et « Vue compacte », ajout de processus, d'objectifs et d'indicateurs, fiches, mesures (taux en %, Oui/Non), tendance, source de la valeur, légende et filtre d'état.
- **Fournisseurs** : colonnes Type, SSO, MFA, Critique, Hébergeur HDS, Certificats, Contrôles et Prochain, indicateurs MFA/SSO des services SaaS, bouton **Filtres** (sans MFA, contrôles à faire, certificats à traiter, critiques, type), modification en ligne et **fiche** (certificats, contrôles périodiques, contrôles types) ; les états sont ceux de l'outil de suivi.
- Listes du Pilotage (registres) : bouton **Filtres** (état, responsable, échéance, origine).
- Bibliothèque de référentiels : les **standards** de l'outil de suivi sont disponibles d'emblée (un geste, sans motif ni alerte rouge, y compris depuis le rattachement d'un périmètre) en **version source verrouillée** ; pour personnaliser un standard (par exemple l'ISO 27001) et ajouter des exigences ou des mesures, on **crée une copie** ([ADR 0037](docs/adr/0037-standards-verrouilles-jeu-de-test-et-relations.md)). « Nouvelle version » devient « Nouvelle édition » (import explicite).

### Ajouté
- **Lots M5 à M8 du module qualité** ([ADR 0036](docs/adr/0036-objectifs-boites-contexte-et-revue-de-direction.md)) : fiche processus (ISO 9001:2015, 4.4.1 a à h), champs de surveillance et de mesure des indicateurs (9.1.1) et catégorie « satisfaction du client » (9.1.2), planification des objectifs (6.2.2), tous facultatifs et vides par défaut ; **boîtes de pilotage** par processus ; **calque « santé des indicateurs »** sur la cartographie et filtre ISO 9001 quand un référentiel 9001 est rattaché ; **PESTEL** des enjeux externes ; objet **Opportunité** (6.1) ; **séries récurrentes proposées** sans fréquence ; **entrées de la revue de direction** (9.3.2) préparées à partir des données, sorties (9.3.3) ; **audit combiné** (référentiels audités).
- **Jeu de données de test** fictif et cohérent : `docker compose exec app suivi jeu-de-test <administrateur> --confirmer` (instance de test vide uniquement, par l'API publique).
- **Contrôle des relations** : `suivi controle-relations` (et clé `relations` de `controle-donnees`) vérifie les références logiques (état historique, liens, méthodes, référentiels, critères) ; la mise à jour signale les anomalies apparues pendant son déroulement. La migration PostgreSQL 17 → 18 compare aussi les contraintes (clés étrangères, uniques, contrôles) avant et après.
- Archive visuelle de l'ancienne interface : [docs/archive/ancienne-interface](docs/archive/ancienne-interface/README.md) (inventaire, correspondance avec le nouveau, captures).

## [3.1.1] — 2026-10-13

### Notes de mise à jour
- **Quatre migrations additives**, appliquées automatiquement au démarrage après la sauvegarde habituelle, sans action sur le serveur : `017_perimetres_nature.sql` (colonne `nature` des périmètres, vide par défaut), `018_bibliotheque_referentiels.sql` (tables de la bibliothèque de référentiels), `019_correspondances_rapprochements.sql` (correspondances entre exigences, leur historique immuable et les propositions de rapprochement) et `020_fournisseurs_organisation.sql` (critères, évaluations immuables et rattachements des fournisseurs ; aucune table existante n'est modifiée). Les périmètres et les référentiels existants sont inchangés.
- Aucune autre migration. **Apparence** : l'identité « Référence 08 » est appliquée à l'application principale ([ADR 0034](docs/adr/0034-apparence-reference-08.md)) ; le style global (sauge par défaut, clair bleuté) se règle dans Paramètres > Apparence et s'applique à tous les comptes, sans migration. Les contrastes de couleur sont renforcés (badges et boutons pleins, textes des variantes légères, onglet actif en mode sombre, liens toujours soulignés) : les sept écarts visuels connus du test d'accessibilité sont résolus. Pour la signature de l'organisation dans l'en-tête, renseigner le nom (et le site en https) dans Paramètres > Général. Durée de la mise à jour : quelques minutes.

### Modifié
- Sécurité des dépendances : Vitest 3.2.7 → 4.1.11 (outil de test, développement seulement : failles « tinypool » critiques et « @vitest/mocker » modérée) et fflate 0.8.2 → 0.8.3 (lecture et écriture des classeurs dans l'interface : boucle infinie possible sur une archive ZIP64 malformée). `pnpm audit` ne signale plus aucune faille.
- Accessibilité (WCAG 2.1 AA), défauts relevés par le contrôle automatique axe-core : contraste du texte sur les fonds d'état (rouge, orange, jaune, vert, sarcelle, bleu) et sur l'onglet actif en mode sombre ; liens toujours soulignés (distinction autrement que par la couleur) ; lien d'accueil nommé sur téléphone ; tableaux à défilement horizontal atteignables au clavier et annoncés comme régions.

### Ajouté
- **Bibliothèque de référentiels de l'organisation** ([ADR 0031](docs/adr/0031-bibliotheque-de-referentiels.md), lot M2) : un référentiel s'importe **une fois**, hors périmètre, par versions immuables (simulation, motif, publication), puis se **rattache** à une version précise dans chaque périmètre (activation, changement de version explicite, détachement refusé tant que le périmètre en référence les exigences). Les références `requirement:` d'un référentiel rattaché se résolvent comme celles d'un référentiel de périmètre et sont proposées à la recherche de liens. **Promotion** explicite, simulée avant application, d'un référentiel publié dans un périmètre (copie ; l'original et les liens aux mesures restent dans le périmètre). Les référentiels déjà publiés dans un périmètre continuent de fonctionner sans changement. API : `/api/library/frameworks`, `/api/grc/{smsi}/framework-attachments`, `/api/grc/{smsi}/frameworks/{id}/promotion`.
- **Fournisseurs de l'organisation** ([ADR 0032](docs/adr/0032-fournisseurs-de-l-organisation.md), lot M4) : rubrique « Fournisseurs » du Pilotage. Registre = celui de l'outil de suivi (sans copie, ajout possible) ; **critères d'évaluation définis par l'organisme** (aucun fourni, ni note ni seuil ; usages de l'ISO 9001:2015 8.4.1 ; exigences visées de la bibliothèque ; versions et historique immuable) ; **évaluations immuables indépendantes des périmètres** (répond / ne répond pas / non évalué, libellé et version du critère figés, réévaluation facultative) ; **rattachement à plusieurs périmètres** sans copie de l'évaluation ; lecture par périmètre (rattachés, évalués, non évalués, à réévaluer). API : `/api/suppliers`, `/api/suppliers/criteria`, `/api/suppliers/{id}/evaluations`, `/api/grc/{smsi}/suppliers`. **Suite donnée à une évaluation** : « Donner suite » dans l'historique crée une action ou une série de réévaluation dans le périmètre choisi, liée au fournisseur (`POST /api/suppliers/{id}/evaluations/{evaluationId}/follow-up`) ; aucune fréquence par défaut. La référence `legacy:suppliers:<id>` est liable depuis tout périmètre.
- **Référentiels de l'outil de suivi dans la bibliothèque** ([ADR 0033](docs/adr/0033-import-referentiels-outil-de-suivi.md)) : « Importer depuis l'outil de suivi » (Bibliothèque, droit `conformite:modifier`) simule puis importe, un par un et après confirmation `IMPORTER`, ISO/IEC 27001:2022 (33 clauses + 93 mesures de l'Annexe A), HDS (31 exigences) et le ReCyF (152 exigences, 20 objectifs) déjà présents dans l'état de l'outil. Intitulés ou textes saisis seulement ; source `unverified`, jamais normative ; intitulés HDS tronqués signalés ; correspondances et auto-évaluations non reprises. API : `GET` et `POST /api/library/tracker-import`. Aucune migration, aucune donnée de départ ajoutée.
- **Apparence « Référence 08 »** ([ADR 0034](docs/adr/0034-apparence-reference-08.md)) : style global de l'instance (Paramètres > Apparence : « Référence 08 — Sauge » par défaut ou « Clair bleuté », pour tous les comptes, indépendant du thème clair/sombre personnel ; aperçu local puis enregistrement) ; signature de l'organisation dans l'en-tête et lien « Site » (https seulement) sur le tableau de bord ; icône et filet turquoise de l'entrée de menu active ; filets turquoise sous les titres de cartes. **Matrice des risques** : cases pleines de la couleur exacte du niveau de la méthode publiée, nombre et références cliquables, sélection et panneau « Risques sélectionnés · N », impact décroissant et probabilité croissante, texte au contraste vérifié. Aucune migration (`apparence.style` vaut `sage` s'il est absent) ; `GET /api/auth/me` expose `appearance.style` et `orgSite`.
- **Déclarer une fois, être évalué sur plusieurs référentiels** ([ADR 0031](docs/adr/0031-bibliotheque-de-referentiels.md), lot M3) : **correspondances** entre exigences de la bibliothèque (proposées, validées une fois pour l'organisation par une décision humaine tracée, historique immuable) ; **rapprochements proposés** dans un périmètre à partir des mesures déjà reliées à une exigence (jamais appliqués seuls, correspondance partielle jamais comptée comme couverture complète) ; **file « Rapprochements à valider »** avec pastille du menu, bandeau de la synthèse et rappel dans « Mes rappels » ; confirmation (crée un lien « met en œuvre » à nom du pilote) ou rejet motivé, unitaire ou en lot ; vue **Couverture par référentiel** (couvertes, à valider, non couvertes). API : `/api/library/mappings`, `/api/grc/{smsi}/rapprochements`, `/api/grc/{smsi}/couverture`.
- **Page « Périmètres »** du Pilotage ([ADR 0030](docs/adr/0030-perimetre-agnostique-qualite-fournisseurs.md), lot M1) : créer et modifier un périmètre de management, lui donner une **nature libre** (SMSI, SMQ, SMI… : une étiquette sans règle de comportement), afficher un périmètre dans le Pilotage et gérer les accès des périmètres restreints. Création et modification réservées au droit `pilotage:administrer` (RSSI, administrateur). API : `PATCH /api/grc/smsis/{smsi}` (version attendue en `If-Match`, journal d'audit), `nature` ajoutée à la création et à la liste.
- CI : étape « Audit des dépendances » (`pnpm audit --audit-level=moderate`) dans le job Qualité, bloquante : une faille connue de gravité modérée ou plus empêche la fusion.
- Recette automatisée ([ADR 0029](docs/adr/0029-recette-automatisee.md), [mode d'emploi](docs/05_RECETTE/RECETTE_AUTOMATISEE.md)) : `scripts/recette-serveur.sh` (contrôles du serveur après installation ou mise à jour, rapport sans secret), test de performance sur 10 000 risques fictifs, test d'accessibilité automatique sur 14 écrans (sept écarts visuels connus, reportés). Nouvelle dépendance de test : `@axe-core/playwright` 4.13.0 (développement seulement).

## [3.1.0] — 2026-10-11

### Notes de mise à jour
- **Version stable unique**, publiée depuis `main` (qui reprend la branche de travail `claude-suivi-smsi`) : mise à jour par **Administration → Système → Mise à jour de l’application** (guide, section 12.0). Sauvegarde chiffrée automatique avant mise à jour ; retour à 3.0.2 décrit dans `docs/unification/PLAN-EVOLUTION.md`.
- Branches du dépôt : `main`, `claude-suivi-smsi` et `legacy` (outil historique autonome) ; les autres sont conservées sous les étiquettes `archive/*`. Les préversions éventuelles viennent de `claude-suivi-smsi`.
- Liens transverses (lot U4) : aucune migration ; les liens existants sont conservés tels quels. Une création de lien hors catalogue par l'API reçoit désormais une erreur 422 (« Lié à » reste possible).
- Pilotage SMSI (lot U2) : aucune migration ni action sur le serveur ; la DdA, les objectifs, les indicateurs et les plans restent enregistrés dans l'outil de suivi (`app_state`).
- Gestion des risques (lot U3) : migration additive `016_risques_acceptation.sql` appliquée automatiquement au démarrage (colonne `terms` des décisions, index) ; aucune action sur le serveur. Les risques et objets EBIOS existants restent valides, sans recalcul.
- Branche `claude-suivi-smsi` (unification, [plan](docs/unification/PLAN-EVOLUTION.md)) : aucune migration ni nouveau service pour l'édition libre de la carte et le socle Audit. Les notes et cadres libres sont enregistrés dans la disposition des cartes (`maps`, `map_versions`) ; les objets créés depuis la carte le sont dans leur module de l'outil historique (`app_state`), sous verrou, au nom de la personne et journalisés (`carto.object_create`, `carto.object_rename`).

### Modifié
- Dépôt : retrait d’un ancien prompt de chantier terminé et d’un rapport ponctuel inutilisé ; consignes Claude consolidées, renvois cartographiques corrigés et exclusions de lint/format d’un dossier absent supprimées. Code applicatif, archives, migrations et références visuelles conservés.
- CI : un seul scan Trivy bloquant HIGH/CRITICAL par image API, web et updater ; suppression du second scan identique destiné à réafficher le tableau. Les SBOM et le scan des dépendances du dépôt sont conservés.
- CI : la pile de recette Playwright relève la limite de débit (`RATE_LIMIT_PER_MINUTE=6000`) pour sa seule pile de test, toute la recette partant d'une même adresse IP ; la valeur par défaut des serveurs (1 200) est inchangée. Le lien direct vers l'outil historique n'accepte plus que les noms de vue connus de l'outil (alerte CodeQL `js/remote-property-injection`).
- CodeQL : une nouvelle analyse de la même référence Git annule l'exécution précédente encore en cours, comme le fait déjà la CI.

### Ajouté

- Cartographie, construire une carte de zéro (`CARTO-15` à `CARTO-19`, ADR 0026) : créer depuis la carte une partie intéressée, un fournisseur, une application, un enjeu, un site, un système ou un processus, enregistré dans son module avec la permission de ce module ; menu contextuel (clic droit, appui long, Maj+F10) ; palette en glisser-déposer ; renommage depuis la carte ; sélection multiple, alignement et répartition ; notes et cadres libres ; carte vierge. Aucune suppression d'un objet de la plateforme depuis la carte. La carte des risques réutilise le canevas sans menu contextuel.
- Audit, socle partagé (`AUD-05`, `AUD-09`, `AUD-10`, ADR 0025) : `@suivi/shared/audit` (modèle et libellés, pronostic en parité avec l'outil historique, règles des écarts et du plan d'actions, schémas zod). Aucun écran ni route à ce stade.
- Liens transverses (lot U4, ADR 0028) : catalogue des relations autorisées entre types d'objets, contrôlé par le serveur (« Traite », « Démontre », « Supporte »… seulement dans leur sens métier ; « Lié à » pour toute paire) ; panneau « Liens et preuves » lisible des deux côtés (« Traite » / « Est traité par ») et accessible depuis le registre des risques ; objets archivés signalés et fermés aux nouveaux liens ; données de l'outil de suivi reliables seulement dans le périmètre de l'organisation ; responsables proposés limités aux comptes qui peuvent consulter le pilotage.
- Pilotage SMSI complété (lot U2, `FCT-019`, `FCT-028`, `FCT-030`, `FCT-038`) : « Applicabilité » affiche et modifie la déclaration d'applicabilité de l'outil de suivi (clauses ISO 27001, Annexe A, HDS) sans copie — seule l'entrée de l'exigence est réécrite, sous verrou, avec contrôle de version et journal ; « Objectifs » présente les vues « Par processus » et « Vue compacte » de l'outil historique (états des indicateurs calculés à l'identique, tests de parité) ; « Audits internes » et « Exercices » affichent en lecture seule le programme d'audit et le plan d'exercices historiques (retards signalés), avec lien direct vers leur planification ; la synthèse du Pilotage reprend les graphiques indicateurs, écarts par type, conformité par référentiel et plans par état.
- Gestion des risques refondue (`RISK-01` à `RISK-10`, ADR 0027) : études EBIOS RM organisées en cinq ateliers d'objets typés (valeurs métier, biens supports, événements redoutés gradués, couples source de risque / objectif visé, parties prenantes avec indice de menace, scénarios stratégiques et opérationnels, matrice gravité × vraisemblance), validation de chaque atelier par décision tracée, création d'un risque du registre depuis un scénario opérationnel ; fiche de risque enrichie selon un processus inspiré de l'ISO/IEC 27005 (actifs, menace, vulnérabilité, conséquences) ; acceptation formelle immuable avec échéance ; registre filtrable (niveaux, option, acceptation, revue) ; références typées contrôlées par le serveur et sélecteur filtré par type. Aucune conformité revendiquée.
- Tableau de bord unifié (`UI-02`, lot U1) : l'accueil et l'écran mural retrouvent les graphiques du tableau de bord historique — conformité par référentiel (DdA, histogramme empilé), écarts ouverts par type (anneau) et actions réalisées (jauge), objectifs et indicateurs (anneau), plans de l'année (histogramme) — calculés côté serveur à l'identique de l'outil historique (tests de parité), plus les compteurs du Pilotage (constats ouverts, risques sans appréciation validée, actions en retard) ; la synthèse du Pilotage présente ses compteurs en anneaux. Composants SVG `Anneau`, `Histogramme`, `Jauge` dans `packages/ui`, sans dépendance, contrastes vérifiés en clair et en sombre.
- Menu : « Évaluations IA » accessible ; « Outil de suivi (ancienne interface) » ouvre directement les pages encore historiques (audit, DdA, fournisseurs, plans, GAP, CRRC, investissements, incidents, rapports), selon les droits ; « Cartographie du SMSI » distinguée de la carte des risques.
- Unification : [audit L1 et correspondance ancien / nouveau](docs/unification/L1-AUDIT-ET-CORRESPONDANCE.md) et [plan d'évolution](docs/unification/PLAN-EVOLUTION.md) ; spécifications Audit et carte libre validées par le RSSI, ADR renumérotées 0025 et 0026.
- Dossier documentaire de reprise IA : inventaire et comparaison v2, DAT actuel, guides, registres de qualité, backlog et recette avec preuves datées. Aucun changement applicatif.

## [3.0.2] — 2026-10-10 — Préversion de développement

### Notes de mise à jour
- Reprise de la publication interrompue de `3.0.1` : cache pnpm automatique désactivé dans le job des notes qui utilise uniquement Node. Le tag initial reste immuable ; aucune image installable `3.0.1` n’a été publiée.
- Recette de montée de version compatible avec les tags annotés et les trois images API/web/updater ; erreurs des contrôles de mise à jour visibles dans le journal, sans changer les chemins des verrous ni assouplir les refus.
- Le script serveur partage les verrous de l'exécutant automatique pendant toute la mise à jour, sauvegarde et retour arrière compris ; une opération active est attendue avant tout remplacement. Le chemin web réutilise ses verrous hérités.
- L'image updater fournit GNU find, nécessaire à la rotation des archives dans le script serveur. Un ancien updater sans cet outil doit être reconstruit/redéployé une première fois selon INSTALLATION 12.0 ; il ne peut pas se remplacer lui-même si son ancien script échoue avant installation.
- Recette navigateur synchronisée sur la fin effective de l'import Excel ; capture du plan de contrôle à une position de défilement et de pointeur explicite, sans changer la référence visuelle ni le code applicatif.
- Correctifs de recette : le clic du menu Pilotage ouvre réellement sa synthèse, puis ses rubriques, sur ordinateur et téléphone. L'exécutant Compose lance automatiquement les sauvegardes/exploitation : plus de cron à ajouter pour activer le bouton. Destination privée persistante `DATA_DIR/sauvegardes`, clé existante générée `DATA_DIR/update-secrets/backup-pass` ; les chemins explicites `BACKUP_DEST`/`BACKUP_PASSPHRASE_FILE` restent prioritaires. Garder les clés originales des anciens catalogues et la clé générée dans le coffre-fort. `EXPLOITATION_AUTO=0` conserve un poller hôte choisi explicitement. Aucune nouvelle migration applicative n'est nécessaire pour ces correctifs.
- Version **de test**, étiquetée exclusivement depuis `feature/gpt6-evolution-smsi-grc`, sans fusion ni modification de `main`. GitHub la marque comme préversion ; les images signées portent uniquement `3.0.2`, sans remplacer les alias stables `3.0` ou `latest`. Le numéro sans suffixe assure la compatibilité avec le menu de mise à jour déjà installé.
- Sur le dépôt **privé**, l'exécutant existant réutilise la clé Git et les accès GHCR pour détecter l'étiquette et les trois images disponibles. Tous les serveurs autorisés sur ce dépôt privé peuvent voir cette version ; l'installation reste une décision explicite de l'administrateur. Pas de canal de test isolé dans l'ancien menu. Si le dépôt devient public, ce chemin de préversion n'est pas proposé par `/releases/latest`.
- Pré-requis : installation v3 avec `gateway` et `updater`, accès privés Git/GHCR déjà fonctionnels, `APP_VERSION` numérique inférieur à `3.0.2` (par exemple `3.0.0`). Les installations locales marquées `test`, `local` ou `ci` doivent d'abord utiliser un numéro de version ; voir INSTALLATION 12.0. La première mise à niveau d'une v2 reste la procédure serveur 12.4.
- Cette première publication de développement regroupe le socle ZIP Sauge, A/B/C, G/H/K et le début E. Les migrations additives `006` à `015` s'appliquent automatiquement selon la version installée ; prévoir quelques minutes, plus la sauvegarde selon le volume. E reste partiel ; D/J/I/F exclus. Sauvegarde chiffrée obligatoire, signatures et commit contrôlés, maintenance persistante, contrôle des données et retour arrière conservés. Les mentions historiques « aucune publication » ci-dessous décrivent les lots avant cette livraison de test.

### Détails de préparation des lots
- Pilotage G/H/K et début E : migration additive `015_pilotage_decisions.sql`, automatique, sans dépendance/service supplémentaire. Navigation et formulaires métier français ; parcours commun sans création de SMSI ; périmètres privés et données historiques conservés. Preuves versionnées, contrôles/récurrences, constats/actions/efficacité/clôtures gardées, parcours qualité/sécurité/intégré reprenable ; premières BIA, plans et exercices avec rapports imprimables. E reste partiel (kits/grilles officiels indisponibles) ; D/J/I/F hors périmètre. Voir `docs/PILOTAGE.md`. Aucune fusion, publication ou installation sur un serveur utilisateur.
- B2b : migration additive `011_evaluations_versionnees.sql`, initialisation automatique. Écran Sauge `/ia/evaluations`, accessible depuis le guide et le menu utilisateur historique. Simulation et décisions confirmées liées aux scénarios IA existants, instantanés source/configuration immuables, résultat serveur, audit atomique, concurrence et réessais idempotents, historique et export JSON contrôlés. Aucun recalcul du passé ni modification du registre v2 ; les autres familles et sous-lots B2 restent à livrer.
- B2a : migration additive `010_configuration_environnement.sql`, initialisation automatique sans modification des méthodes ni évaluations v2. Administration → Système → Configuration de l’environnement ajoute des échelles et matrices organisationnelles versionnées, validation/simulation, confirmation, motif et audit transactionnel. Les publications sont immuables ; une reprise crée une nouvelle version. Aucun nouveau paquet ni service. Les autres raccordements métier, nomenclatures, workflows et autres sous-lots B2 restent à livrer.
- Mise à jour intégrée : migration additive `009_mises_a_jour.sql` ; services `gateway` et `updater` installés par Compose. L’API reste sans accès Internet ni socket Docker. Les accès Git/registre déjà installés sont réutilisés. Clé de sauvegarde spécifique générée sans remplacement, à conserver dans le coffre-fort. Bandeau pour tous les utilisateurs, commandes réservées au rôle Administrateur, maintenance indépendante pendant redémarrage, signatures/empreintes et contrôle du commit, sauvegarde chiffrée, reprise durable et retour arrière. L’exécutant se met lui-même à jour ; le frontal stable est entretenu séparément (`GATEWAY_VERSION`, INSTALLATION 12). Aucun tag, déploiement ou fusion automatique de cette branche.
- Lot A complet : migration additive `007_exploitation.sql`, poller hôte Python 3 standard selon INSTALLATION 11.6–11.7. Remplacer le poller A1a par le poller commun ; la planification web est désactivée par défaut et ne modifie aucun cron existant. Destination et clé restent côté serveur. `TLS_WEB_MANAGEMENT=0` par défaut ; `TLS_TERMINATION=external` interdit les changements. Aucun paquet applicatif ajouté. Une restauration ferme les sessions ; le journal/reprise hors PostgreSQL survit et le retour arrière de sécurité est contrôlé.
- A1b1 : installer `python3` sur l’hôte (bibliothèque standard uniquement), selon INSTALLATION 2 et 11.4. Aucun nouveau service ni migration. `restore.sh --verifier` contrôle une archive sans restauration ; les restaurations confirmées ferment les sessions anciennes et exigent une reconnexion. Archives GNU/USTAR uniquement, limites et formats interdits documentés.
- A1a : migration additive `006_sauvegardes.sql` au démarrage, sans nouvelle dépendance. Configurer l’exécutant hôte selon l’étape 11.5 du guide pour activer les demandes manuelles chiffrées. Sans exécutant, l’action est désactivée. Le lot A complet ci-dessus les ajoute.
- Lot de fiabilisation A3/A4/A5/A6 : aucune nouvelle migration ni dépendance. Les modules historiques restent accessibles sous `/legacy` jusqu'à validation de leur reprise Sauge. Le lot A ajoute ensuite le pilotage TLS ; les lots B–L restent à développer.
- Intégration de la base ZIP Sauge sur `feature/gpt6-evolution-smsi-grc` uniquement : la v2 complète est conservée dans `archives/v2-source.zip`, avec manifeste SHA-256. Aucune migration des données de l’environnement existant ni publication d’image n’est réalisée par ce lot. Voir `docs/diagnostics/2026-10-09-integration-sauge.md`.
- **Les données quittent les volumes Docker pour le dossier du serveur `DATA_DIR`** (par défaut `/srv/suivi-audits/donnees`, EXPL-01). La mise à jour par `scripts/mettre-a-jour.sh` fait la copie toute seule, contrôle les données et **conserve les anciens volumes** jusqu'à `sudo ./scripts/migrer-donnees-vers-dossier.sh --supprimer-anciens-volumes`. Prévoir l'espace disque : deux fois la taille de la base.
- Première mise à jour avec le script (il n'existe pas encore dans la version en service) : `sudo git fetch --tags && sudo git show v<version>:scripts/mettre-a-jour.sh | sudo bash -s -- <version>` (`docs/INSTALLATION.md`, étape 12.1).
- Serveur v2 : suivre l'étape 12.4 du guide (copie des volumes par `scripts/migrer-donnees-vers-dossier.sh`).
- Faire inclure `DATA_DIR` **et** le dossier des sauvegardes dans la sauvegarde externalisée du serveur ; planifier `scripts/verifier-version.sh` (étape 11.3).
- `docker compose down -v` ne supprime plus aucune donnée. Pour tout effacer : section 14 du guide.
- Migrations de la base : `003_droits.sql`, `004_affichage_et_ecrans_muraux.sql`, `005_cartographie.sql` (au démarrage, sans action). Durée estimée : 5 minutes, plus la copie des données.
- Cartographie : nouveau module de droits « Cartographie du SMSI » (75 permissions au lieu de 70). Les rôles prédéfinis le reçoivent automatiquement ; les **rôles personnalisés ne l'ont pas** : cochez ses cases dans leur matrice si besoin. Les cartes dessinées avec le module bêta de l'ancien outil sont reprises automatiquement par la migration ; l'ancien outil les affiche ensuite en lecture seule.

### Corrigé
- A1b1 / EXPL-08 : contrôler les contenus tar imbriqués avant remplacement, vérifier l’empreinte de l’archive sélectionnée, exclure les opérations concurrentes et borner l’attente PostgreSQL/application ; aucun succès avant contrôle de santé.
- A1a : préserver la rétention de 36500 jours utilisée par la sauvegarde avant mise à jour ; test de compatibilité avec la procédure existante.
- A4 : déconnexion fiable, purge des caches privés et propagation aux onglets ; erreur explicite si le serveur est injoignable ou refuse la fermeture. MFA, cookie et contrôles serveur conservés.
- Écran mural : préserver la requête observée lors du démarrage anonyme ; réinitialiser ses données et recontrôler son autorisation indépendante à la déconnexion.
- A3 : connexion sans bandeau numéroté d'étapes, avec le formulaire et la charte Sauge conservés.
- A6 / CARTO-10 : fiche de sélection rétractable sur grand écran ; sa fermeture rend la largeur au canevas.
- Sécurité CI : aucun mot de passe temporaire inutilisé ni corps de réponse sensible dans le journal du guide ; document de test transmis en mémoire plutôt que par un fichier temporaire prévisible.

### Ajouté
- A1 : politique versionnée de planification hebdomadaire UTC/rétention, catalogue d’archives avec contrôle SHA-256, vérification depuis le navigateur, restauration guidée confirmée, sauvegarde de sécurité et retour arrière, journal durable hors base, neutralisation des anciennes demandes après restauration et notifications.
- A2 : métadonnées et alertes d’expiration TLS, remplacement certificat/chaîne et clé masquée/scellée, contrôle de cohérence/hôte/validité, validation Caddy et certificat servi, retour arrière et retour à `.env`. Terminaison externe en observation seule ; renouvellement interne/ACME conservé chez Caddy. Clés et marqueur sauvegardés avec les secrets.
- A1a / EXPL-08 : demandes manuelles de sauvegarde chiffrée dans Administration > Système, confirmation, suivi des 50 dernières demandes, annulation versionnée avant prise en charge, réessais idempotents et audit transactionnel. Exécutant hôte à commandes fixes, verrou partagé avec les sauvegardes existantes, contrôle SHA-256 et échecs explicites ; aucun accès Docker ou secret offert à l’API.
- A5 : guide d'utilisation embarqué, versionné, recherchable et filtré par permissions, couvrant les modules Sauge et toutes les familles métier encore dans l'ancienne interface.
- Références Playwright alignées sur la charte Sauge déjà fournie dans le ZIP, avec navigateur officiel et seuils de comparaison inchangés.
- Cadrage A–L, architecture minimale et inventaire de reprise intégrale du socle v2 (`docs/REPRISE-SOCLE-LEGACY.md`). Les migrations des modules historiques restent à livrer progressivement.
- Cartographie du SMSI (ADR 0013, `CARTO-01` à `CARTO-14`) :
  - `CARTO-01` module de droits `cartographie` ; Contributeur et Lecteur exportent les cartes ; lecture seule réelle ; objets d'un module non lisible jamais envoyés (« Objet non accessible ») ;
  - `CARTO-02` objets lus par adaptateur (état legacy recomposé, filtré selon les droits), relations métier dérivées ;
  - `CARTO-03` tables `maps` et `map_versions` (migration `005_cartographie.sql`), disposition validée (`MapLayoutSchema`) ;
  - `CARTO-04` API `/api/carto/*` avec `If-Match` et 412, temps réel et présence, journal d'audit ;
  - `CARTO-05` assistant de génération (vue contexte, vue processus, propositions de flux), confirmation au-delà de 80 objets, refus au-delà de 400 ; dispositions et génération en fonctions pures, testées en parité avec la bêta ;
  - `CARTO-06` canevas SVG sans dépendance (zoom, pincement, panoramique, aperçu, recherche, préréglages, filtres ISO 27001 et HDS, légende, chiffres clés, plein écran), jetons « carte » clair et sombre ;
  - `CARTO-07` mode édition (déplacer, cadres qui emportent leur contenu, redimensionner, flèches, relier, masquer, valider, retirer, annuler et rétablir sur 60 niveaux), conflit « Recharger / Écraser » ;
  - `CARTO-08` synchronisation (nouveaux objets, objets indisponibles), jamais d'ajout automatique ; `CARTO-09` ajout depuis la plateforme sans chevauchement ;
  - `CARTO-10` fiche détaillée (feuille basse au téléphone, colonne permanente au-delà de 2560 px) ; `CARTO-11` versions (20 au plus) ; `CARTO-12` nature des enjeux corrigeable ;
  - `CARTO-13` exports PNG, SVG, PDF A3 et JSON produits dans le navigateur, journalisés ;
  - `CARTO-14` reprise du module legacy `maps` (import, export et annulation à l'identique ; `/legacy` en lecture seule pour la cartographie).
- Données sur le serveur et mises à jour (chantier 9 quinquies, ADR 0014) :
  - `EXPL-01` toutes les données dans `DATA_DIR` (montages bind avec propriétaires et droits, plus aucun volume nommé) ; le service `init` refuse un dossier non préparé, dans le dossier de l'application, dans un dossier système ou sur un système de fichiers non persistant ; `scripts/preparer-donnees.sh` ;
  - `EXPL-02` `scripts/migrer-donnees-vers-dossier.sh` : sauvegarde chiffrée des volumes, copie, contrôles (fichiers, tailles, enregistrements), démarrage ; idempotent ; anciens volumes conservés jusqu'à confirmation ;
  - `EXPL-03` `scripts/mettre-a-jour.sh` : contrôles, notes de mise à jour, sauvegarde chiffrée obligatoire, signature des images (cosign), migrations sous verrou, santé, retour arrière automatique avec restauration si la base a été migrée, rapport et journal d'audit ; mode `--verifier` ;
  - `EXPL-04` `GET /api/version`, `GET /api/health/ready` (appels locaux), commandes `suivi migrations`, `suivi controle-donnees`, `suivi consigner-mise-a-jour` ; test CI de montée de version avec retour arrière et restauration simulés ;
  - `EXPL-05` Administration > Système : version, historique des mises à jour, dernière sauvegarde (alerte au-delà de 48 h), emplacement des données et espace disque, nouvelle version disponible (`scripts/verifier-version.sh`, tâche planifiée ; rien n'est installé automatiquement) ;
  - `EXPL-07` page de chaque version publiée reprenant sa section du CHANGELOG, paragraphe « Notes de mise à jour » obligatoire (vérifié par la CI) ;
  - `EXPL-08` `backup.sh` et `restore.sh` sur `DATA_DIR` (autorité de certification interne comprise), rapports dans `DATA_DIR/etat/`.
- Gestion des droits (RBAC, chantier 9 bis, ADR 0010) :
  - permissions module × action, déclarées dans `packages/shared` ;
  - rôles prédéfinis (Administrateur, RSSI, Contributeur, Lecteur, Auditeur externe) et rôles personnalisés créés par duplication, avec une matrice éditable ;
  - groupes ; droits effectifs affichés avec leur origine ; expiration des comptes ;
  - export de la revue des accès en CSV et Excel (ISO 27001 A.5.18) ;
  - écrans Utilisateurs, Groupes et Rôles.
- Garde-fous :
  - au moins un administrateur permanent ;
  - interdiction de modifier ses propres droits ;
  - journal avant/après ;
  - coupure des sessions concernées ;
  - désactivation automatique des comptes expirés.
- Charte graphique unique (`packages/ui`, chantier 9 ter, ADR 0011) :
  - identité de l'outil historique ;
  - mode clair et mode sombre ;
  - contrastes WCAG AA vérifiés ;
  - composants communs ;
  - aucune valeur codée en dur dans l'interface (test).
- Page Paramètres pleine largeur :
  - huit sections (Général, Cycle d'audit, Référentiels, Apparence, Notifications, Import et export, Sauvegardes, Sécurité), chacune avec son enregistrement, son contrôle de version et son journal ;
  - politique de sécurité réglable dans des bornes non négociables ;
  - logo de l'organisation.
- Captures de référence Playwright (Paramètres et Administration, 3 largeurs, clair et sombre), produites dans le conteneur Playwright officiel.
- Adaptation à tous les écrans, du téléphone au 55 pouces 4K (chantier 9 quater, ADR 0012) :
  - menu en tiroir au téléphone, en icônes sur tablette, déplié sur ordinateur ; typographie fluide ;
  - tableau de bord en grille de cartes (synthèse des écarts, échéances, plan d'audit, mesures), qui ajoute des colonnes sur les grands écrans ;
  - documents : liste et fiche côte à côte à partir de 1440 px, troisième panneau (versions, rattachements) à partir de 2560 px ;
  - tableaux : colonnes secondaires selon la largeur, sélecteur de colonnes mémorisé ; formulaires longs sur 2 ou 3 colonnes ;
  - préférences « Taille d'affichage », « Densité » et thème, enregistrées sur le serveur (Mon compte > Affichage).
- Écran mural (`/mur`) : tableau de bord plein écran en temps réel, rotation entre vues, lecture seule ; appareils activés par un lien à usage unique (Administration > Écrans muraux), révocables.
- Captures de référence de 390 à 3840 px ; tests de largeur utilisée (2560 et 3840 px) et d'absence de défilement horizontal (390 px).
- Documentation : `docs/BACKLOG-FONCTIONNEL.md`, et feuille de route complétée (exigences `CRRC-01` à `CRRC-04`, `INV-01`, `INV-02`, `INC-01` à `INC-03`).

### Sécurité
- Limite de débit globale par adresse IP sur toutes les routes (`RATE_LIMIT_PER_MINUTE`, 1200 par défaut), appliquée avant toute lecture en base.

### Modifié
- Refonte visuelle Sauge (ADR 0015) : palette, Inter locale, navigation, tableau de bord, connexion, cartographie et styles historiques harmonisés ; animations discrètes et mode sombre. Aucun changement de logique métier. Détail et recette : `LIRE-MOI-REFONTE.md`.
- `EXPL-06` : l'outil historique fait partie de l'image ; `scripts/update-ui.sh` est réservé au poste de développement.
- `docker-compose.dev.yml` : données de développement dans `./.donnees-dev` au lieu de volumes nommés.
- Migration `004_affichage_et_ecrans_muraux.sql` : préférences d'affichage par personne (`users.preferences`) et table `wall_screens`.
- Le choix de thème du bouton du menu est enregistré sur le serveur (et non plus dans le navigateur).
- Migration `003_droits.sql` : `admin` devient Administrateur, `rw` devient Contributeur, `ro` devient Lecteur. Un ancien compte « lecture et écriture » ne peut plus supprimer de document ni de lien : lui attribuer le rôle RSSI si nécessaire.
- L'outil historique filtre les modules selon les droits : les modules non lisibles sont masqués, et les modifications non autorisées sont refusées.

## [3.0.0] — Phase 0 : fondations

Nouvelle architecture. La mise à jour depuis la v2 conserve la base, les secrets et les certificats.

### Notes de mise à jour
- B2b : migration additive `011_evaluations_versionnees.sql`, initialisation automatique. Écran Sauge `/ia/evaluations`, accessible depuis le guide et le menu utilisateur historique. Simulation et décisions confirmées liées aux scénarios IA existants, instantanés source/configuration immuables, résultat serveur, audit atomique, concurrence et réessais idempotents, historique et export JSON contrôlés. Aucun recalcul du passé ni modification du registre v2 ; les autres familles et sous-lots B2 restent à livrer.
- Depuis la v2 : `docs/INSTALLATION.md`, étape 12.4 (ajouter `APP_VERSION` dans `.env`, images publiées au lieu d'une construction sur le serveur, retrait du service `proxy`).

### Ajouté
- Monorepo TypeScript strict (pnpm) : API Fastify (`apps/api`), interface React + Vite + Mantine (`apps/web`), schémas zod partagés (`packages/shared`).
- Description OpenAPI 3.1 générée depuis les déclarations de routes (`/api/openapi.json`).
- Concurrence par enregistrement : colonne `version`, `ETag`, `If-Match` obligatoire (428), 412 seulement si l'enregistrement a changé.
- Temps réel : `/api/events` (SSE) alimenté par LISTEN/NOTIFY, filtré par rôle, avec reconnexion automatique ; indicateur de présence.
- Nouvelle interface : installation, connexion et double authentification, mon compte, administration (comptes, sessions, journal, versions, import, système), documents et liens.
- Import et export legacy : simulation sans écriture avec rapport téléchargeable, modes Initialiser, Fusionner et Remplacer un module, sauvegarde préalable, annulation, export au schéma 15. Contrat `LEGACY-FORMAT.md` couvert à 100 %, `MAPPING-LEGACY.md`.
- Outil historique : schéma 15 (identifiants stables sur 9 listes) et bouton « Exporter pour la nouvelle version ». Il est servi sous `/legacy`, avec l'état recomposé et le refus des écritures sur les modules repris.
- Images `suivi-audits-api` et `suivi-audits-web` publiées sur GHCR à chaque étiquette, signées avec cosign, avec un SBOM CycloneDX attesté.
- CI : ESLint, Prettier, typage, Vitest (PostgreSQL 17), Playwright, Trivy, SBOM, CodeQL. Le job « guide » rejoue le guide d'installation sur un runner vierge.
- Guide d'installation pour débutant (`docs/INSTALLATION.md`), architecture, feuille de route, ADR.
- `docker-compose.dev.yml` (rechargement à chaud) et `docker-compose.build.yml` (construction locale des images).

### Modifié
- Le frontal (`web`, ex-`proxy`) tourne sans privilège (uid 1001, ports internes 8080 et 8443) et sert l'interface. Le service `init` lui remet la propriété des volumes de certificats.
- Les commandes d'exploitation deviennent `docker compose exec app suivi <commande>` (au lieu de `node src/cli.js`). `docker compose exec app setup-token` est inchangé.
- Déploiement par images versionnées (`APP_VERSION` dans `.env`, `docker compose pull`) au lieu d'une construction sur le serveur.

### Sécurité
- Toutes les protections de la v2 sont conservées : TOTP obligatoire avec anti-rejeu, cookie `__Host-` SameSite=Strict, CSRF et contrôle d'origine, verrouillage, audit en ajout seul, AES-256-GCM, conteneurs en lecture seule avec `cap_drop: ALL`.
- La CSP de la nouvelle interface interdit tout script et tout style en ligne (vérifié par les tests de bout en bout).

## [2.0.0]

### Notes de mise à jour
- B2b : migration additive `011_evaluations_versionnees.sql`, initialisation automatique. Écran Sauge `/ia/evaluations`, accessible depuis le guide et le menu utilisateur historique. Simulation et décisions confirmées liées aux scénarios IA existants, instantanés source/configuration immuables, résultat serveur, audit atomique, concurrence et réessais idempotents, historique et export JSON contrôlés. Aucun recalcul du passé ni modification du registre v2 ; les autres familles et sous-lots B2 restent à livrer.
- Première version Docker : aucune action.

- Déploiement Docker (Caddy, Node 24, PostgreSQL 17) de l'outil historique : authentification avec TOTP, jeton d'installation, documents chiffrés, journal d'audit, sauvegardes.
