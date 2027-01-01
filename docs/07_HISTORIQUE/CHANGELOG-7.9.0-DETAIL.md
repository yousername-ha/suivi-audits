# Version 7.9.0 : journal détaillé

Texte intégral des entrées tenues pendant la refonte Verre, du 26/11/2026 au 31/12/2026, repris tel quel de la section « Non
publié » du [CHANGELOG](../../CHANGELOG.md). Il est trop long pour la page d'une version GitHub (125 000 caractères au plus) :
le CHANGELOG en garde la synthèse. Certaines entrées décrivent des essais retirés depuis (« Nuit technique », « bleu nuit »,
« Menu épuré », « Fenêtres et icônes en verre ») ou une étape dépassée : la synthèse fait foi pour l'état livré.

- Tâches récurrentes : changer le responsable d'une tâche (« Attribuer à ») vaut aussi pour ses occurrences déjà créées et pas encore validées ; l'ancien responsable n'y accède plus, les occurrences validées ne changent pas. Un rôle attribué sur une tâche vaut de même pour ses occurrences. Auparavant, un contributeur ajouté sur une tâche ne pouvait pas valider l'échéance en cours (demande du RSSI, [ADR 0123](../adr/0123-metriques-des-taches-recurrentes.md)). (session « Associer des métriques aux tâches récurrentes »)

- Fiche d'une tâche récurrente refaite (demande du RSSI, constat RSSI-15) : quatre onglets, « Tâche », « Planification », « Jours exclus » et « Liens ». Les réglages aux noms techniques (« start », « time », « count »…) deviennent « Première échéance », « Heure », « Fin de la série » (sans fin, à une date, après un nombre d'échéances), « Rappel » et « Série active ». (session « Associer des métriques aux tâches récurrentes »)

- Tâches récurrentes : une ou plusieurs métriques s'associent à une tâche (demande du RSSI, [ADR 0123](../adr/0123-metriques-des-taches-recurrentes.md)). Une métrique est un chiffre brut, avec un nom et une unité. Déclarer une occurrence « Réalisée » demande la valeur de chacune. L'indicateur porte désormais une formule sur ces métriques (`+ - * /` et parenthèses), l'unité du résultat et la cible : ses valeurs se calculent à chaque validation et alimentent les objectifs, la synthèse et les tableaux de bord. Rouvrir puis revalider corrige la valeur au lieu d'en ajouter une. Les indicateurs sans formule se saisissent à la main, comme avant. Migration additive `112`. (session « Associer des métriques aux tâches récurrentes »)

- Métriques, affichage validé par le RSSI (31/12/2026) : tuiles de saisie avec écart, cible et courbe, aperçu des indicateurs alimentés, page « Métriques » (évolution, modifier, dupliquer, créer un indicateur, supprimer), association par étiquettes. Les courbes des indicateurs passent au rouge exactement au seuil et une bulle détaille chaque mesure. Quand la cible change, les mesures passées gardent la leur (décision du RSSI, [ADR 0123](../adr/0123-metriques-des-taches-recurrentes.md)). (session « Associer des métriques aux tâches récurrentes »)

- Images techniques mises à jour (contrôle de sécurité du 31/12/2026, demande du RSSI) : PostgreSQL 18.7 (18.6 auparavant) et 17.12 pour la migration depuis la version 17, ClamAV 1.5.5, Node 26.15.1 (26.12.1 auparavant) et Caddy 2.11.9 (2.11.7 auparavant). Ces versions corrigent des failles publiées en novembre et décembre 2026. La CI relève désormais aussi, sans bloquer, les failles des paquets des images PostgreSQL et ClamAV ([ADR 0063](../adr/0063-chaine-de-publication-durcie.md)). Le frontal change : il sera mis à jour avec l'application, avec une courte coupure. (session « Contrôler la sécurité des briques techniques »)

- Validation de la refonte Verre (30/12/2026, demande du RSSI) : première passe complète des parcours de bout en bout sur `refonte-verre`. Défauts corrigés : sur téléphone et tablette, l'accueil garde son titre « Bonjour » pour les lecteurs d'écran (il disparaissait entièrement) et la légende des référentiels du bandeau des flux passe sous le dessin au lieu de s'écrire une lettre par ligne ; la frise du plan d'actions retrouve les bascules « Jours fériés » et « Autres calendriers » en fond (ADR 0047), éteintes par défaut ; dans la fenêtre d'un fournisseur, le bas des lettres des boutons n'est plus coupé ; dans le menu en thème clair, « Plateforme » ne se coupe plus en deux lignes sous son bouton rond. Performance : le menu fixe ne porte plus de flou d'arrière-plan, invisible à cet endroit mais recalculé à chaque image à cause des icônes animées ; sans carte graphique, une page au repos occupait un cœur de processeur. Les parcours de bout en bout sont adaptés au rendu Verre (menu en familles, fiches en fenêtre et en onglets, cartes de la Plateforme rangées par section), sans retirer de vérification. Dépendances : vite 8.3.8 et semver 6.3.2 et 7.8.6 (avis de sécurité), bibliothèque réseau Go 0.64.0 et Go 1.26.12 pour Caddy et l'exécutant (quatre avis de gravité haute dans la bibliothèque standard). L'exception Trivy sur go-jose v3, échue le 27/12/2026, est prolongée jusqu'au 27/01/2027 (décision du RSSI, ADR 0063). Outil de développement : `minimatch` 11.0.25 et `@isaacs/nonrecursive-glob-match` 1.1.13 (avis de sécurité), par exception ponctuelle au délai de 7 jours (décision du RSSI du 31/12/2026). Les captures de référence sont régénérées. CI : limites de temps relevées pour les tests (35 min) et les parcours (60 min), dépassées sur un exécuteur lent.

- Refonte Verre épurée et relue (31/12/2026, demande du RSSI). Retirés, sans changement à l’écran : environ 400 classes CSS et une trentaine de déclarations qui ne servaient plus, le décor caché de l’écran de connexion (il restait dessiné en continu derrière le panneau), l’essai de polices et ses trois polices, et les préférences d’affichage sans effet (accueil, forme des onglets, boîte d’outils) ; un réglage déjà enregistré est ignoré à la lecture. Les essais de fenêtres et de menu sont terminés, le rendu par défaut est gardé : les deux boutons d’essai de l’en-tête et le réglage « Fenêtres (essai) » de Plateforme > Apparence disparaissent. Corrigés à la relecture : choisir de nouveau le même fichier après un refus, un échec ou un retrait relance bien l’envoi (logos, documents, imports) ; dans la fiche d’un fournisseur, les évaluations par le clausier qui ne peuvent pas être lues sont annoncées comme indisponibles au lieu d’un chargement sans fin. (session « Épurer et relire la refonte Verre »)

- Verre dispose d’un générateur du ZIP Windows de recette EBIOS et d’un diagnostic local des services. Les lanceurs conservent les volumes à l’arrêt.

- Dossier Verre actualisé après vérification des repères EBIOS sur une installation Docker neuve. La consigne de reprise couvre désormais leur contrôle après renommage.

- Études EBIOS RM : les repères « S1, S2… » des scénarios sont enregistrés par le serveur ([ADR 0122](../adr/0122-reperes-enregistres-des-scenarios-ebios.md), décision du RSSI du 23/12/2026, « Numéro enregistré »). Chaque scénario stratégique et opérationnel reçoit à sa création un numéro propre à son étude, jamais réutilisé ni modifiable par le client : renommer, trier, ajouter, supprimer, recharger ou changer de navigateur ne change plus le numéro affiché ni celui des autres scénarios. La carte de l'atelier 4, la matrice et la liste de l'atelier 5 et la synthèse affichent le même « S » suivi du repère (la synthèse affichait un numéro nu), y compris dans les noms accessibles ; la couleur d'un chemin de la carte suit le repère. Après une suppression, la suite garde un trou (S1, S3). L'ordre d'affichage, alphabétique, est inchangé. Un scénario rattaché à une autre étude y reçoit le numéro suivant. Migration `111`. (session « Version de test GitHub Codex/Verre-bleu »)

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
  `grc_reperes_etudes`, [ADR 0122](../adr/0122-reperes-enregistres-des-scenarios-ebios.md)), appliquée au démarrage en
  quelques secondes. Elle numérote les scénarios des études existantes dans l'ordre alphabétique déjà affiché, donc sans
  changer les numéros visibles à la mise à jour, sans modifier la version ni la date des fiches (aucun conflit de
  modification, aucun atelier validé à revoir) ; les scénarios déjà supprimés ne sont pas numérotés. Aucune commande sur le
  serveur, aucun flux nouveau vers l'extérieur. Aucune action. (session « Version de test GitHub Codex/Verre-bleu »)
- Style « Verre » unique ([ADR 0121](../adr/0121-verre-style-unique.md)) : aucune migration ni action. Une instance qui
  utilisait « Sauge » ou « Clair bleuté » s'affiche en « Verre » dès la mise à jour ; un thème déjà enregistré dans
  Paramètres > Apparence est gardé, sinon le thème sombre s'applique. (session « Version de test GitHub Codex/Verre-bleu »)
- Migration automatique additive `110` (table `fournisseurs_contacts`, vide au départ,
  [ADR 0120](../adr/0120-contacts-des-fournisseurs.md)), appliquée au démarrage en quelques secondes ; sans reprise de
  données ni commande sur le serveur. Aucun flux nouveau vers l'extérieur. Aucune action.
- Migration automatique additive `109` (table `fournisseurs_logos`, vide au départ,
  [ADR 0119](../adr/0119-logo-des-fournisseurs.md)), appliquée au démarrage en quelques secondes ; sans reprise de données
  ni commande sur le serveur. Aucun flux nouveau vers l'extérieur. Aucune action.
- Migration automatique additive `108` (table `responsabilites_raci`, vide au départ), appliquée au démarrage, quelques
  secondes ; sans reprise de données ni commande sur le serveur. Aucun flux nouveau vers l'extérieur. Le style par défaut
  ne change pas : le style « Verre » ne s'applique que si un administrateur le choisit dans Paramètres > Apparence. Aucune
  action.
  (session « Projet audit_suivi Coeur »)
- Scénarios EBIOS RM ([ADR 0118](../adr/0118-scenarios-ebios-dans-la-carte-des-risques.md)) : champs facultatifs des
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
  [ADR 0118](../adr/0118-scenarios-ebios-dans-la-carte-des-risques.md)) : dans le style « Verre » seulement, la carte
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
  qualification horodatée, comme le bloc « Déclarations » ([ADR 0105](../adr/0105-declaration-reglementaire-des-incidents.md),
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
  [ADR 0118](../adr/0118-scenarios-ebios-dans-la-carte-des-risques.md)) : la fiche d'un scénario opérationnel reçoit un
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
  [ADR 0115](../adr/0115-matrice-qui-decide-quoi.md)) : sous la liste des fiches du registre, une matrice RACI des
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
  seul), jusqu'au 05/12/2026 où la 7.1.x devient adoptable ([ADR 0063](../adr/0063-chaine-de-publication-durcie.md),
  décision du RSSI du 03/12/2026 ; second avis GHSA-m6qr-m48x-3xhh sur le même paquet ajouté à la même exception, décision
  du RSSI du 04/12/2026 ; troisième avis GHSA-w3gc-668g-rf8f, corrigé en 7.1.1, ajouté à la même exception, décision du
  RSSI du 05/12/2026). Le 05/12/2026 au soir, `cross-spawn` passe en 7.1.1 et les trois avis sont retirés de l'exception,
  désormais vide. (session « Projet audit_suivi Coeur »)
- **CI, recherche de secrets (gitleaks)** : l'analyse porte sur tout l'historique de la branche testée (pour une PR : la base
  et la PR), et non plus sur toutes les branches du dépôt. Une branche tierce non fusionnée, ici un faux positif sur des
  empreintes de commits Alpine, ne bloque plus les autres PR ; elle est analysée quand elle fait l'objet d'une PR.
  Décision du RSSI du 30/11/2026. Aucun effet sur l'application. (session « Projet audit_suivi Coeur »)

### Corrigé

- Installateur : un port occupé sur une autre adresse que `BIND_ADDR` ne bloque plus l'installation.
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

- **Tâches d'une action** ([ADR 0111](../adr/0111-taches-d-une-action-et-avancement.md)) : la désignation d'une tâche (personne,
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
