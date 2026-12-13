# ADR 0100 — Module Vulnérabilités : veille sur listes fiables, lecture de Tenable Security Center et d'Ekialis, priorité calculée par la plateforme, alerte par l'assistant

- Statut : **acceptée** par le RSSI le 15/11/2026, dans la session (« t'as mon accord »). Numéro 0100 annoncé au RSSI et retenu
  par lui le même jour (libre sur toutes les branches du dépôt à cette date). Les lots démarrent ; les points ouverts gardent
  leur réponse proposée tant que le RSSI n'en décide pas autrement (lecture de la session, à confirmer par lui).
- Date : 2026-11-15
- Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`)
- Contexte : le RSSI demande, le 15/11/2026, un **module de surveillance des vulnérabilités** : suivre les failles publiées à
  partir du nom du fournisseur et du produit, récupérer par API les éléments de **Tenable Security Center** (interne) et
  d'**Ekialis**, surveiller les publications, et faire **prioriser et alerter l'assistant RSSI** quand une faille est exploitée
  (exemple donné : une faille de PHP). Cadrage détaillé et lots :
  [CADRAGE-MODULE-VULNERABILITES](../unification/CADRAGE-MODULE-VULNERABILITES.md).
- S'appuie sur : [ADR 0014](0014-donnees-sur-le-serveur-et-mises-a-jour.md) (API sans accès sortant),
  [ADR 0019](0019-activation-modules.md) (modules), [ADR 0032](0032-fournisseurs-de-l-organisation.md) (fournisseurs),
  [ADR 0058](0058-notifications-metier.md) (notifications), [ADR 0076](0076-module-integrations.md) (connecteurs en lecture
  seule, appels réseau par l'exécutant), [ADR 0086](0086-assistant-rssi-integre.md) (assistant),
  [ADR 0097](0097-flux-sortants-pilotes-par-les-modules.md) (flux pilotés par les modules).

## Décisions du RSSI (15/11/2026)

| N°  | Question                  | Décision                                                                                                                                         |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| V1  | Place dans l'application  | **Nouveau module « Vulnérabilités »**, avec ses droits et son activation. Il s'appuie sur le socle des connecteurs de l'ADR 0076                  |
| V2  | Sources de veille         | **CERT-FR, CERT Santé, catalogue CISA des failles exploitées (KEV), EPSS, NVD**. Des **listes fiables** seulement, pour limiter l'injection       |
| V3  | Tenable Security Center   | Lu **par API**. La plateforme est **hébergée en interne** et peut le joindre                                                                     |
| V4  | Ekialis                   | Lu **par API**                                                                                                                                   |
| V5  | Ce que reçoit le modèle   | **Des agrégats seulement**, par faille et par produit (gravité, exploitation, nombre de machines). Ni nom de machine ni adresse IP ne sort (précisé par V14) |
| V6  | Rôle de l'assistant       | Il **priorise et alerte** en cas d'exploitation                                                                                                  |
| V7  | Démarrage                 | Cadrage et ADR d'abord, **sans code**                                                                                                            |
| V8 | Style des écrans | Celui de la **page de mise à jour** (Neon), dans l'esprit d'un **poste de commandement** : supervision de type militaire |
| V9 | Radar | Chaque point du radar est **une faille réellement remontée**, placée par la plateforme |
| V10 | Fiche d'une faille | Elle porte la **recommandation**, le **vecteur d'attaque traduit en clair avec des icônes** et un **schéma** qui le représente |
| V11 | Recherche et vues | **Barre de recherche** (CVE, produit, éditeur) ; vue **par faille** avec les machines touchées ; vue **par machine** avec le nombre de failles par gravité |
| V12 | Rôles et périmètres | Le RSSI indique les serveurs **front, back applicatif et base de données**. Par périmètre, une vue montre les machines **ensemble**, ou le front relié au back, séparés |
| V13 | Machines | Elles sont **récupérées d'Ekialis et de Tenable** et rangées dans la plateforme. Remplace la proposition initiale (détail laissé dans Tenable) |
| V14 | Assistant et machines | L'assistant **classe les machines par criticité**. Il **n'envoie ni nom, ni adresse IP, ni rôle** au modèle : c'est **la plateforme, en local**, qui replace le résultat sur les machines au retour du modèle |
| V15 | Accès expérimentaux de Tenable | L'accès « solutions » (correctifs) et l'**inventaire des machines** de Tenable sont retenus **bien qu'expérimentaux**. Essai du 16/11/2026 : « solutions » est refusé au compte de consultation ; les correctifs sont lus par l'analyse, accès stable, sans élargir le rôle du compte |
| V16 | Marques | Un **avertissement** sur la machine qui porte une faille zero-day ; une **icône propre** aux failles exploitables |
| V17 | Alerte critique | Une **grande fenêtre rouge** quand une faille critique de type zero-day touche le parc |
| V18 | Systèmes qui ne sont plus maintenus | Les constats de Tenable **sans CVE** (système ou logiciel obsolète) entrent dans le module et comptent dans le rang de la machine (16/11/2026) |
| V19 | Textes de Tenable | Affichés **en anglais, tels quels** : pas de traduction par le modèle (16/11/2026) |
| V20 | Produit déclaré non détecté | Quand un produit surveillé (par exemple GLPI) n'est pas détecté automatiquement, le RSSI **relie lui-même le produit aux machines** qui le portent (16/11/2026) |
| V21 | Version du produit déclaré | Un produit se déclare **avec sa version** (par exemple GLPI 10.1.2) ; c'est elle qui sert au rapprochement avec les failles publiées (16/11/2026) |
| V22 | Produit déclaré sans machine reliée | Une faille rattachée à un produit déclaré **compte comme présente**, même sans machine reliée (16/11/2026) |
| V23 | CERT Santé et exploitation | Une publication du CERT Santé compte comme exploitation **quand elle l'écrit** : faille exploitée, ou exploitable (16/11/2026) |
| V24 | Décision de rapprochement | Une confirmation ou un rejet **peut être annulé** (16/11/2026) |
| V25 | Assistant et CVE | Quand le RSSI donne une CVE à l'assistant, celui-ci dit **si l'organisation est touchée, quoi faire, quels actifs traiter d'abord**, et propose un **plan d'action** ; à voir avec la session « Assistant RSSI intégré plateforme » (16/11/2026) |
| V26 | Plusieurs sources | **« Ou » logique entre les sources** : la surveillance est multi-source, et **la source en avance prime** (première à publier une CVE, première à signaler une exploitation). Aucune source n'est attendue pour agir (16/11/2026) |
| V27 | Valeurs différentes selon les sources | La **plus sévère** sert à la priorité ; chaque valeur est gardée avec sa source (16/11/2026) |
| V28 | Branchement de l'assistant | Réalisé par la session du module Vulnérabilités, la session « Assistant RSSI intégré plateforme » en étant informée (16/11/2026) |
| V29 | Noms des machines dans une action de l'assistant | Une action proposée par l'assistant puis confirmée **peut nommer les machines** ; rien d'identifiant ne part pour autant chez le fournisseur du modèle (16/11/2026) |
| V30 | Contenu d'une action | Toute action créée depuis le module, par une personne ou sur proposition de l'assistant, porte **le ou les noms des machines touchées et/ou le ou les noms des applications touchées**, selon ce qui est connu (16/11/2026). Remplace le choix du lot V4b (action sans nom de machine) |
| V31 | Masque et noms d'applications | Le **masque strict reste la règle** ; une **liste de mots à ne pas masquer**, tenue par le RSSI, lève le contresens quand une machine porte le nom d'une application (« dpi », « pacs », « web ») (17/11/2026) |

## Faits relevés le 15/11/2026

- **Existant** : l'ADR 0076 est acceptée, mais le module Intégrations n'est pas réalisé (DEV-006, « À FAIRE ») : ni table
  `integrations`, ni commandes `integrations-claim` et `integrations-finish`, ni socle HTTP de l'exécutant. L'assistant
  (ADR 0086) et le registre des flux (ADR 0097, `packages/shared/src/flux-externes.ts`) existent. Le registre des fournisseurs
  existe, sans notion de produit ; la cartographie applicative a été retirée (ADR 0089).
- **Sources essayées depuis le conteneur de la session** (une requête de lecture chacune, réponse 200) :
  - CISA KEV : `www.cisa.gov`, fichier JSON unique (1 781 failles, champs `cveID`, `vendorProject`, `product`, dates) ;
  - EPSS : `api.first.org/data/v1/epss`, JSON (score et centile par faille) ;
  - NVD : `services.nvd.nist.gov/rest/json/cves/2.0`, JSON ;
  - CERT-FR : flux RSS des alertes et des avis ; l'adresse historique `www.cert.ssi.gouv.fr` renvoie vers `cert.cyber.gouv.fr` ;
  - CERT Santé : flux RSS `cyberveille.esante.gouv.fr/alertes-et-vulnerabilites/rss.xml` (titre « produit - identifiant CVE »).
- **Hébergement** : le RSSI indique que la plateforme est hébergée en interne. L'ADR 0086 décrivait un VPS ; ce point ne
  change rien à l'assistant, dont le modèle reste distant.
- **Tenable Security Center 6.9** (version indiquée par le RSSI) : la documentation publique donne l'authentification par clés
  d'API (`x-apikey`), l'API de session étant dépréciée en 6.9 ; les failles par `POST /analysis` avec des vues agrégées et
  le détail par machine ; les machines par `GET /hosts` ; le correctif par `/solutions`, annoncé expérimental. Relevé complet
  au [cadrage, §5 bis](../unification/CADRAGE-MODULE-VULNERABILITES.md).
- **Non vérifié** : l'API de Tenable Security Center telle que l'instance du RSSI l'expose (la documentation publique décrit
  une interrogation `POST /rest/analysis` de type `vuln` ; l'authentification par clé d'API et les vues agrégées restent à lire
  sur l'instance) ; **l'existence, le contenu et les conditions d'une API Ekialis** (rien trouvé sur le site public) ; les
  conditions d'usage et les limites de débit de chaque source ; un téléchargement en masse des scores EPSS ; l'accès par API à la liste des machines touchées et au correctif indiqué par
  Tenable ; ce qu'Ekialis sait des machines, de leur rôle et de leur périmètre ; la consigne détaillée du CERT-FR, absente du
  flux RSS (seul un résumé y figure).

## Décision

1. **Nouveau module `vulnerabilites`**, ajouté à `MODULES`, désactivable (ADR 0019), avec des dépendances facultatives vers
   `fournisseurs`, `ecarts` et `assistant`. Actions :
   - `vulnerabilites:lire` : failles suivies, produits surveillés, état des sources ;
   - `vulnerabilites:modifier` : qualifier une faille, confirmer un rapprochement, tenir les produits surveillés ;
   - `vulnerabilites:administrer` : sources de veille, connecteurs, secrets, seuils de priorité.

   Créer une action à partir d'une faille exige **en plus** le droit du registre des actions et l'écriture sur le périmètre.
   Migration additive qui recrée la contrainte des modules, sans réécrire une migration publiée.

2. **Registre des produits surveillés.** Une fiche par produit : fournisseur (lien vers `SUP-nnn` quand il existe), nom du
   produit, version, identifiant normalisé facultatif (CPE), criticité, responsable, origine (saisie, Ekialis, Tenable). C'est
   la base de la veille « par fournisseur et par produit ». Le registre est proposé **au niveau de l'organisation**, comme les
   fournisseurs (ADR 0032) : point à confirmer par le RSSI (voir « Points ouverts »).

3. **Veille par l'exécutant d'exploitation, jamais par l'API ni par le modèle.** L'API garde zéro accès sortant (ADR 0014).
   Un script isolé de l'exécutant, sur le modèle de `courriel-envoi.py` (`python -I`, uid 65534, environnement minimal, durée
   bornée, bibliothèque standard seule), télécharge les sources retenues :
   - **liste fermée d'hôtes, écrite dans le code** : aucune adresse de source n'est réglable dans l'interface ;
   - lectures seules, HTTPS, certificat vérifié, taille et nombre d'éléments bornés, redirections suivies seulement vers un
     hôte de la liste ;
   - téléchargement **en masse ou par fenêtre de dates**, jamais par produit : les requêtes ne révèlent pas le parc ;
   - cadence par source, inscrite par le tic de l'API ; le résultat revient par la CLI, comme pour le courriel.

4. **Un flux déclaré par besoin** dans le registre de l'ADR 0097, fermé par défaut, ouvert par l'activation et sa validation
   explicite, refermé par la désactivation du module :
   - `veille-vulnerabilites` : sortie TCP 443 vers les cinq sources ; ce qui sort : l'adresse IP du serveur et des demandes de
     lecture, aucune donnée métier ;
   - `tenable` et `ekialis` : sortie vers l'adresse réglée de chaque outil ; ce qui sort : la clé d'API et des requêtes de
     lecture. Le flux vers Tenable ne quitte pas le réseau interne ; il est déclaré quand même, puisqu'il quitte le serveur.

5. **Les avis sont des données, pas des consignes.** De chaque source, la plateforme ne retient que des **champs
   structurés** : identifiant de la faille (CVE), identifiant de l'avis, fournisseur et produit, gravité, exploitation avérée,
   score EPSS, dates, adresse de l'avis. Le texte libre (titre, résumé) est débarrassé de son balisage, borné en longueur et
   rangé comme texte venu de l'extérieur. Un identifiant qui ne respecte pas son format est écarté. Les flux RSS sont lus avec
   la bibliothèque standard, taille bornée, toute déclaration de type de document refusée. **Aucun lien n'est jamais ouvert**
   par l'assistant.

6. **Tenable Security Center : connecteur en lecture seule**, sur le socle de l'ADR 0076 (instance, secret scellé en écriture
   seule, exécution en file, exécutant, rapport sans secret). L'interrogation de Tenable est une lecture émise par `POST` :
   le socle, qui refuse les méthodes d'écriture, admet pour ce connecteur une **liste fermée de points d'accès de lecture**. Le
   connecteur demande des résultats **déjà filtrés et agrégés par faille** : gravité, exploit disponible, nombre de machines
   touchées, première et dernière détection. Il lit aussi **les machines touchées** par chaque faille (V13) : nom, adresse, identifiant dans Tenable, dates
   de détection. Les points d'accès et les champs sont lus sur l'instance, pas supposés ici.

7. **Ekialis : connecteur en lecture seule** qui alimente le registre des produits surveillés et l'inventaire des machines
   (point 14) par **propositions** soumises à
   décision (`pending | confirmed | rejected | withdrawn`), comme les fournisseurs GLPI de l'ADR 0076. Tant que son API n'est
   pas lue sur sa documentation, aucun champ n'est supposé ; à défaut d'API utilisable, un import de fichier la remplace.

8. **Rapprochement entre une faille publiée et l'organisation**, par ordre de fiabilité :
   - **détectée** : Tenable rapporte la faille sur au moins une machine ;
   - **produit concerné, à confirmer** : la faille vise un produit surveillé, par identifiant normalisé s'il est renseigné,
     sinon par nom normalisé du fournisseur et du produit. Un rapprochement par nom est toujours **confirmé ou rejeté par une
     personne** ; un rejet n'est pas reproposé à données égales ;
   - **sans rapport connu** : la faille n'est pas suivie.

   Un produit surveillé peut être **relié à la main à une ou plusieurs machines** (V20). Une faille publiée pour ce produit
   est alors rattachée à ces machines avec la mention « déclaré », distincte de « détecté par Tenable » : elle compte pour la
   machine, sans prétendre à une détection.

   **Rapprochement par version (V21).** La version d'un produit surveillé est obligatoire. Une faille publiée est rattachée
   d'office au produit quand la source donne une **plage de versions touchées** et que la version déclarée s'y trouve ; elle
   est écartée quand la version déclarée est hors de la plage. Quand la source ne donne aucune plage (avis sans version,
   CVE sans configuration publiée) ou que les versions ne se comparent pas sûrement, le rattachement est **proposé** et une
   personne le confirme ou le rejette. La version déclarée se tient à jour à la main, ou par Ekialis s'il la fournit : une
   version périmée fausse le résultat, et l'écran affiche la date de dernière mise à jour de la fiche.

9. **Priorité calculée par la plateforme, pas par le modèle.** Des règles déterministes classent chaque faille suivie selon
   quatre faits : exploitation avérée (présence au catalogue KEV, alerte du CERT-FR ou du CERT Santé), présence dans
   l'organisation (détectée, à confirmer), gravité, score EPSS. Les seuils se règlent avec `vulnerabilites:administrer`. Le
   plus haut niveau est : **exploitée et détectée**. Aucun taux n'est inventé ; chaque niveau cite les faits qui le fondent.

10. **Suivi d'une faille.** Chaque faille suivie porte un état décidé par une personne : nouvelle, à traiter, en cours,
    corrigée, risque accepté, non concernée. Le traitement passe par une **action du registre existant**, liée à la faille :
    pas de second registre d'actions. Quand Tenable ne rapporte plus la faille, la plateforme **propose** de la passer
    « corrigée » ; la personne décide.

11. **Assistant RSSI** (ADR 0086), en plus et non à la place :
    - un outil de lecture rend les failles suivies **en agrégats** (V5), avec leur priorité calculée et leurs faits ;
    - une faille qui atteint le plus haut niveau déclenche une **ronde sur événement** ; l'assistant rédige l'alerte, rappelle
      le responsable du produit et peut **proposer une action**, décidée par une personne ;
    - **classement des machines** (V14) : la plateforme calcule le rang de chaque machine (point 16) et remet au modèle une
      liste où chaque machine n'est qu'un **repère** (« M-01 ») avec ses compteurs. Le modèle explique le classement et
      propose les actions en citant ces repères ; **la plateforme, en local, remplace chaque repère par la machine** avant
      d'afficher ou de notifier. La table de correspondance ne quitte jamais le serveur ;
    - **ne partent jamais chez le fournisseur du modèle** : nom de machine, adresse IP, rôle, identifiant dans Tenable ou dans
      Ekialis. Un test le prouve sur la requête émise. Un repère inconnu dans la réponse du modèle est écarté ;
    - le modèle hiérarchise et rédige ; il ne calcule ni priorité ni nombre, n'ouvre aucune page, n'écrit dans aucun registre.

    **Sans assistant, le module alerte quand même** : une notification métier (ADR 0058) part vers les personnes désignées
    quand une faille atteint le plus haut niveau. La surveillance de base ne dépend pas du modèle.

12. **Traçabilité.** Chaque collecte, chaque synchronisation et chaque décision écrit un audit `vulnerabilites.*`, sans secret.
    Chaque source affiche la date de sa dernière collecte réussie ; une source en panne est signalée.

13. **Aucune dépendance nouvelle**, ni côté API ni côté exécutant.

14. **Inventaire des machines** (V12, V13). Une fiche par machine : nom, adresse, origine (Tenable, Ekialis), identifiant
    dans la source, **rôle** (front, back applicatif, base de données, ou non renseigné), **périmètre**. Tenable et Ekialis
    apportent les machines ; le rôle et le périmètre viennent d'Ekialis s'il les fournit, sinon ils sont indiqués par une
    personne, une machine à la fois ou en masse (`vulnerabilites:modifier`). Une machine se lit à travers les droits de son
    périmètre (ADR 0092 et 0095) ; une machine sans périmètre n'est visible qu'avec `vulnerabilites:administrer`.

15. **Recherche et vues** (V11). Une barre de recherche commune au module cherche dans l'identifiant de la faille, le nom du
    produit, l'éditeur et le nom de la machine, dans la limite de ce que la personne peut lire. Deux vues rangent les mêmes
    résultats : **par faille**, chaque faille se dépliant sur ses machines regroupées par rôle ; **par machine**, avec le
    nombre de failles critiques, élevées, moyennes et faibles.

16. **Rang d'une machine, calculé par la plateforme.** Ordre : faille dont l'exploitation est avérée, puis rôle (front avant
    back avant base de données), puis nombre de failles critiques. Le rang affiche les faits qui le fondent. Le rôle entre
    dans ce calcul local et ne sort pas du serveur (V14). La vue par machine montre des icônes de machines rangées par ligne,
    avec une **frontière visible** entre le front et le back, puis entre le back et les bases ; ces frontières séparent les
    rôles indiqués et ne prouvent pas un cloisonnement du réseau. Deux modes : **réduit**, qui ne garde que les machines les
    plus prioritaires de chaque ligne, et **grand écran**, qui montre tout le parc. Deux marques s'affichent sur une machine et sur une faille : un **avertissement** pour une
    faille **zero-day** (exploitation en cours) et une **icône d'éclair** pour une faille **exploitable** (un code
    d'exploitation existe, d'après le champ `exploitAvailable` de Tenable, sans exploitation observée). La définition exacte
    du zero-day reste à arrêter (point ouvert).

17. **Vue par périmètre** (V12). Pour un périmètre, deux présentations : **globale**, toutes les machines ensemble ; **par
    ligne**, le front en première ligne, relié au back applicatif, lui-même relié aux bases de données. Les liens sont
    tracés **entre lignes**, pas de machine à machine : aucune source connue ne fournit ces liens (point ouvert).

18. **Radar et niveau d'alerte** (V8, V9). Chaque point du radar est une faille suivie, placée par un calcul fixe :
    distance au centre selon la priorité (puis le score EPSS), secteur selon la **famille du produit**, taille selon le
    nombre de machines touchées, couleur selon la priorité, cercle vide pour un produit à confirmer, halo pour une
    exploitation avérée. Seul le faisceau tournant est décoratif. Un **niveau d'alerte** à quatre crans (veille, vigilance,
    alerte, maximale) est calculé par la plateforme ; le dernier cran correspond à une faille exploitée et détectée. La
    famille du produit est un champ du registre des produits surveillés.

19. **Vecteur d'attaque et recommandations** (V10). Le vecteur publié avec la faille (CVSS) est traduit par une **table fixe**
    de la plateforme : chaque valeur a son libellé et son icône, un schéma va de l'attaquant à la cible puis à l'effet, et
    une phrase en clair est composée à partir des mêmes valeurs. Le modèle n'intervient pas. Sans vecteur publié, la fiche
    l'indique. Les **recommandations** sont celles des sources, bornées et présentées par source : action exigée et
    échéance du catalogue KEV, correctif indiqué par Tenable, renvoi vers l'avis du CERT-FR ou du CERT Santé. Le correctif de Tenable est lu par la vue des correctifs de
    l'analyse (`sumremediation`), accès stable, qui a répondu le 16/11/2026 avec un compte de rôle Auditor ; l'accès
    expérimental `/solutions`, refusé à ce rôle, n'est pas utilisé. Si la lecture échoue, la fiche affiche les autres
    recommandations et signale que celle de Tenable est indisponible, sans bloquer la synchronisation.

20. **Charte** (V8). Les écrans reprennent le langage visuel de la page de mise à jour (`docker/maintenance`), porté dans
    `packages/ui` et l'interface native, sous la CSP stricte (ADR 0006). Maquettes de référence, données fictives :
    [maquettes-vulnerabilites](../unification/maquettes-vulnerabilites/).

21. **Fenêtre d'alerte critique** (demande du RSSI du 15/11/2026). Quand une faille atteint le plus haut niveau (exploitée et
    détectée), une **grande fenêtre rouge** s'affiche par-dessus l'écran, pour les personnes qui ont le droit de lire le
    module et la faille : produit, identifiant, nombre de machines, sources de l'exploitation, heure. Elle reste affichée
    tant que la personne ne l'a pas **prise en compte** ; la prise en compte est tracée dans le journal d'audit. Une seule
    fenêtre par faille et par personne tant que la faille ne change pas. Elle s'ajoute à la notification du point 11 et ne
    dépend pas de l'assistant. Les animations s'arrêtent avec le réglage « mouvement réduit » du système (ADR 0099).

## Avancement

- **Lot V1** (15/11/2026) : module `vulnerabilites`, migration `072`, registre des produits surveillés.
- **Socle des connecteurs** (16/11/2026) : module `integrations`, migration `073`, connecteur Tenable Security Center limité
  au test de connexion, flux `tenable` ; voir l'addendum de l'[ADR 0076](0076-module-integrations.md). Les points d'accès
  portent le préfixe `/rest`, observé sur l'instance du RSSI.
- **Veille, lots V2 et V3** (16/11/2026) : migration `074`, collecte des cinq sources par l'exécutant
  (`scripts/veille-vulnerabilites.py`), flux `veille-vulnerabilites`, écran « Veille » avec recherche. Précisions par rapport
  aux points 3 et 5, à confirmer par le RSSI :
  - **aucune redirection n'est suivie**, même vers un hôte de la liste (plus strict que le point 3) ;
  - CERT-FR : hôte `cert.cyber.gouv.fr` ; son flux RSS ne cite aucune CVE, elles sont lues dans l'export JSON de chaque
    alerte et de chaque avis nouveau, sur le même hôte (80 lectures au plus par collecte) ;
  - une collecte par source et par jour, plus « Collecter maintenant » ; NVD par fenêtre de dates de modification (7 jours
    de rattrapage au plus) ; EPSS demandé seulement pour des CVE déjà publiées par les autres sources, 2 000 au plus par jour ;
  - une source est signalée en retard après 36 heures sans collecte réussie ;
  - le retour de l'exécutant se fait par lots bornés (500 éléments, 40 lots par collecte) ;
  - les scripts de l'exécutant joignent les sources **directement** : un serveur qui ne sort que par un mandataire (proxy)
    n'est pas pris en charge à ce jour.
  Non vérifié : aucune collecte réelle par l'exécutant (tests sur un faux service local), conditions d'usage des cinq sources,
  limites de débit de NVD et d'EPSS.
- **Lot V5, lecture des failles et des machines de Tenable** (16/11/2026) : migration `075`, opération « synchroniser » du
  connecteur, écrans « Failles détectées » et « Machines ». À confirmer par le RSSI :
  - **droits resserrés** : le module est réservé par défaut à l'administrateur et au RSSI (point ouvert 13, réglage prudent
    appliqué) ; il ne peut plus être ouvert à l'auditeur externe ;
  - seuls les champs listés d'un résultat sont gardés ; le texte détaillé du contrôle (`pluginText`) ne sort jamais du script ;
  - une synchronisation par jour et par instance, critiques et élevées par défaut, 20 000 détections au plus ; au-delà, la
    synchronisation est incomplète et ne fait rien disparaître ;
  - une détection absente d'une synchronisation complète n'est plus comptée, sans être effacée ; la proposition « corrigée »
    reste à faire ;
  - les adresses IP sont affichées, derrière les droits du périmètre (point ouvert 8) ;
  - retirer le périmètre d'une machine demande `vulnerabilites:administrer` ; l'affectation en masse est tout ou rien ;
  - pendant une synchronisation (une dizaine de minutes au plus), l'exécutant ne traite pas ses autres demandes ;
  - port de Tenable réglable (443 par défaut).
  Non vérifié sur l'instance : la correspondance entre les machines de l'analyse et celles de l'inventaire (`uuid` ou
  `tenableUUID`), la pagination de l'inventaire, toute synchronisation réelle.
- **Lot V4a, rapprochement, priorité et rang** (16/11/2026) : migration `076`. Version d'un produit obligatoire ; la veille
  NVD garde les plages de versions touchées ; rapprochement d'office, écarté ou proposé ; produit relié à la main à ses
  machines avec la mention « déclaré » ; priorité P1 à P4 et rang des machines, avec leurs faits. À confirmer par le RSSI :
  - le rattachement d'office exige que le produit porte son identifiant normalisé (CPE), que l'écran propose parmi ceux
    connus de la veille ; sans lui, le rapprochement se fait par nom et reste à décider ;
  - une plage à une seule borne compte comme une plage ; une version non numérique, un produit touché sans plage ou une
    liste de produits tronquée (20 par CVE) donnent une proposition, jamais un écart ;
  - **une CVE rattachée à un produit compte comme présente même si aucune machine n'est reliée au produit** : elle peut
    donc être en P1 ;
  - l'exploitation avérée vient du catalogue KEV ou d'une alerte du CERT-FR ; **les alertes du CERT Santé ne comptent pas**,
    contrairement au point 9 ;
  - seul le seuil EPSS se règle (0,5 par défaut) ; les gravités de la grille sont fixes ;
  - une décision (confirmation, rejet) ne peut pas être annulée ; un rejet est reproposé si le produit ou les plages
    publiées changent ;
  - une faille exploitée que NVD n'a pas republiée dans la fenêtre de collecte n'est pas rapprochée d'un produit déclaré.
  Non réalisé : états de suivi d'une faille, lien avec une action, proposition « corrigée ».
- **Lot V4b, suivi d'une faille** (16/11/2026) : migration `077`. États de suivi historisés (historique en ajout seul),
  lien avec les actions du registre existant (création sous l'identité de la personne, ou action existante reliée),
  proposition « corrigée » après une synchronisation complète. À confirmer par le RSSI :
  - pour **décider** (état, action, refus), il faut lire **toutes** les machines touchées ; pour lire, une seule suffit ;
  - la clôture d'une action ne change jamais l'état de la faille ; créer ou relier une action fait passer « nouvelle » à
    « à traiter » ;
  - la proposition « corrigée » vise aussi les failles en « risque accepté » et « non concernée » ; refusée, elle n'est
    refaite que si la faille a été de nouveau rapportée entre-temps ;
  - une faille marquée « corrigée » par une personne alors que Tenable la voit encore reste corrigée et est signalée ; elle
    ne repasse « à traiter » que si elle avait été vue absente puis revient ;
  - un constat qui n'est plus rapporté a une présence « absente » : sa priorité baisse ;
  - la note d'une décision est gardée dans l'historique, pas dans le journal d'audit ;
  - une action créée depuis le module ne nommait aucune machine : **remplacé par V30**, à réaliser (machines et application
    touchées nommées dans l'action, dans la limite de ce que la personne peut lire, liste bornée).
  Non réalisé : notification, lien de la fiche vers l'action dans Pilotage.
- **Lot V4c, règle des sources** (16/11/2026) : migration `078`. Une faille est suivie dès qu'une source la publie, avec
  la provenance et la date de chaque fait ; exploitation avérée par le catalogue KEV, une alerte du CERT-FR ou la mention
  « La faille est activement exploitée : Oui » du CERT Santé ; « exploitable » par Tenable ou par la mention de preuve de
  concept du CERT Santé ; valeur la plus sévère pour la priorité ; décision de rapprochement annulable. Trois points du lot
  V4a sont dépassés : le CERT Santé compte, une décision s'annule, une faille citée par le CERT Santé est rapprochée sans
  attendre NVD. Constaté sur 15 fiches réelles du CERT Santé : les trois mentions oui/non et la phrase de preuve de concept
  ont une forme unique ; toute autre forme vaut « non renseigné ». À confirmer par le RSSI :
  - **« exploitable » ne vaut pas exploitation avérée** : une preuve de concept disponible pèse en P2 et ne donne jamais P1,
    alors que la décision V23 dit « exploitée, ou exploitable » (écart avec la lettre de V23) ;
  - une fiche du CERT Santé est lue par publication nouvelle ou modifiée : 30 au plus par collecte, relecture après 7 jours ;
  - le rapprochement par le nom exige que la source cite le produit ; un titre qui ne cite que l'éditeur ne rapproche rien,
    et les alertes du CERT-FR, qui ne citent aucun produit structuré, ne sont pas rapprochées par le nom ;
  - annuler une confirmation alors que la règle d'office tranche désormais donne « rattaché d'office » ;
  - à valeur égale entre sources, l'ordre d'affichage est NVD, Tenable, CERT Santé, FIRST.
  Non vérifié : conditions d'usage du site du CERT Santé pour la lecture de ses pages, toute collecte réelle.
- **Lot « Assistant », évaluer une CVE** (16/11/2026) : migration `079`. Outils `evaluer_cve`, `machines_prioritaires`,
  `failles_prioritaires` et `proposer_action_vulnerabilite`, offerts **en conversation seulement** (pas en ronde autonome),
  au profil « Mise en œuvre », à une personne qui a `vulnerabilites:lire`. À confirmer par le RSSI :
  - les machines ne sont remises au modèle que sous forme de **repères stables par conversation** (point ouvert 10 tranché :
    stables) ; ni rôle ni nom de périmètre ne sont transmis (point ouvert 9) ;
  - le texte est gardé avec les repères ; les noms sont remis à l'affichage, pour la personne qui regarde et selon ses
    droits ; un repère inconnu est affiché « non reconnu » (et non écarté, écart avec le point 11) ;
  - **masque de sortie** : avant tout envoi au fournisseur du modèle, en conversation comme en ronde, tout nom de machine
    de l'inventaire, toute adresse et tout identifiant de Tenable est remplacé par le repère de la machine, ou par
    « [machine] ». Il couvre ce que la personne tape, les actions qui nomment des machines depuis V30, les documents et le
    contexte de l'organisation. Limites : un nom de machine qui est aussi un mot courant est masqué partout ; un nom absent
    de l'inventaire n'est pas reconnu ;
  - une proposition d'action de l'assistant est gardée avec ses repères ; à la confirmation, sur le serveur, les noms sont
    remis et l'action est créée sous l'identité de la personne (V29), sans retour vers le modèle ; seule la personne qui a
    mené la conversation décide ;
  - **contenu d'une action (V30)** : les noms des machines et des applications touchées sont ajoutés par le serveur à la
    description (20 machines au plus, puis « et N autres ») ; aucune adresse ; une machine sans nom est comptée « sans nom » ;
    le journal d'audit reste sans nom de machine.
  **Relecture par la session « Assistant RSSI intégré plateforme » (16/11/2026, commit `9739bb73`)**, en lecture seule, avec
  des essais du masque. Défaut bloquant trouvé et corrigé : un nom de machine qui contient un espace, une lettre accentuée,
  « $ », ou de la forme « DOMAINE\\MACHINE », n'était pas reconnu et serait parti chez le fournisseur du modèle. Le masque
  cherche désormais ces noms tels quels, entre deux frontières de mot, et reconnaît aussi « MACHINE » seul et le nom sans
  « $ » final. Les trois risques relus (historique, points de sortie, déclaration des outils) sont jugés conformes ; un test
  échoue désormais si le masque n'est plus branché par les services. Restent, à trancher par le RSSI ou à connaître :
  - **sur-masquage** : quand une machine porte le nom d'une application (« dpi », « web », « pacs »), ce mot est masqué
    partout ; en conversation, la personne peut lire le nom d'un serveur là où elle avait écrit le nom de l'application ;
  - toute ronde de l'assistant dépend désormais de l'inventaire des machines, même quand le module Vulnérabilités ne sert
    pas : une lecture en échec fait échouer la ronde, ce qui est le sens prudent de la panne ;
  - l'identifiant interne d'une machine n'est pas masqué ; il ne désigne rien hors de la base ;
  - un petit modèle peut écrire qu'il a déposé une proposition sans l'avoir fait : la consigne l'interdit, mais seule une
    mention posée par la plateforme le garantirait.
  Non vérifié : aucun modèle réel n'a répondu (faux transport) ; la qualité des réponses n'est pas mesurée.
- **Liste de mots à ne pas masquer (V31)** (17/11/2026) : réglage du module, rangé avec les réglages existants, sans
  migration, lu et écrit avec `vulnerabilites:administrer`, vide par défaut ; il vaut pour les conversations et pour les
  rondes. À confirmer par le RSSI :
  - un mot de la liste n'est laissé que **seul** : collé à une lettre ou un chiffre, précédé de « \\ », suivi de « $ », ou
    relié par un point, un tiret, un tiret bas ou deux-points, il reste masqué ; le nom complet d'une machine, son adresse
    et ses identifiants restent toujours masqués ;
  - **limite** : la barre oblique ne relie pas ; `https://dpi/chemin` laisse sortir « dpi » ;
  - forme d'un mot : lettres, chiffres et tirets, de 2 à 60 caractères ; une adresse, un identifiant ou un repère sont
    refusés, et le masque les ignore même s'ils lui étaient remis ;
  - l'écran indique combien de machines chaque mot désigne ; le nom de ces machines n'est montré qu'à qui peut les lire,
    le nombre l'est à tout administrateur du module ;
  - un réglage illisible vaut liste vide : le masque strict s'applique.
- **Lot ALH1, surface externe lue dans AlgoLightHouse** (17/11/2026) : migration `080`, connecteur `algolighthouse` en lecture
  seule, écran « Surface externe ». Décisions et choix de réalisation : voir l'addendum du 17/11/2026 ci-dessous.
- **Lot ALH2, recommandations, priorité et assistant pour la surface externe** (17/11/2026) : migration `081`, défauts et
  résolutions de l'éditeur dans la fiche d'une alerte, AlgoLightHouse source de plus pour la priorité (présence « exposée »),
  tri par priorité, vue dans la veille, rapprochement avec les produits surveillés, exposition d'une CVE pour l'assistant avec
  repères « E-… » et masque étendu. Voir l'addendum « lot ALH2 » ci-dessous.
- **Lot ALH3, actif exposé relié aux machines internes** (17/11/2026) : migration `083`, liaison d'un actif d'AlgoLightHouse
  à une ou plusieurs machines de Tenable, à la main ou par proposition confirmée. Voir l'addendum « lot ALH3 » ci-dessous.
- **Lot ALH4, carte « Lignes d'approche »** (17/11/2026) : sans migration, onglet « Carte » de « Surface externe » (de
  l'Internet aux machines internes reliées, branches repliables, filtres, chemin d'entrée critique). Voir l'addendum « lot
  ALH4 » ci-dessous.
- **Lot V6, alertes et fenêtre d'alerte critique** (17/11/2026) : migration `086`, alertes décidées par la plateforme (critique
  en P1, simple en P2), fenêtre rouge sur toutes les pages, prise en compte par alerte, onglet « Alertes », notifications par le
  module existant. Voir l'addendum « lot V6 » ci-dessous.
- **Lot PC1, vue d'ensemble du poste de commandement** (18/11/2026) : sans migration, premier onglet et adresse d'accueil du
  module, niveau d'alerte de 1 à 4 (règle à confirmer), radar dont chaque point est une faille suivie réelle. Voir l'addendum
  « lot PC1 » ci-dessous.
- **Lot PC2, écran « Machines », présentation « Parc »** (18/11/2026) : sans migration, tuiles par machine dans les zones de
  rôle, murs animés, marques zero-day et exploitable, échelle réduite ou grand écran. Voir l'addendum « lot PC2 » ci-dessous.
- **Lot PC3, onglet « Périmètres »** (18/11/2026) : sans migration, cartes des périmètres lus, détail par ligne ou au global,
  mention « Exposée sur Internet » des machines reliées par une liaison confirmée. Voir l'addendum « lot PC3 » ci-dessous.
- **Lot PC4, fiche de faille illustrée** (18/11/2026) : sans migration, présentation commune en tête des fiches existantes,
  vecteur CVSS traduit avec une icône par métrique, schéma, recommandations par source. Voir l'addendum « lot PC4 » ci-dessous.
- **Lot S1, délais de correction et exceptions à échéance** (18/11/2026) : migration `087`, délai cible par priorité réglé
  avec les seuils, âge, échéance et état du délai, tuile « En dépassement », exceptions (risque accepté) réservées au rôle
  RSSI avec justification, mesure compensatoire et échéance, expiration et rappel, onglet « Délais et exceptions ». Voir
  l'addendum « lot S1 » ci-dessous.
- **Lot S2, tendances et rapport de pilotage** (18/11/2026) : migration `088`, instantané quotidien de la situation (niveau
  d'alerte, nombres de failles, globaux et par périmètre, sans nom), onglet « Tendances », variation sur sept jours de la vue
  d'ensemble, rapport mensuel imprimable (PDF par le navigateur) et CSV. Voir l'addendum « lot S2 » ci-dessous.
- **Lot S3, regroupement par correctif, fin de support, état du correctif** (18/11/2026) : sans migration, vue « Par
  correctif » de « Failles détectées » (« n mises à jour à faire pour m failles »), état du correctif à trois valeurs avec sa
  source, précision « sans correctif connu » à côté de la marque zero-day, fin de support signalée et filtrée. Voir
  l'addendum « lot S3 » ci-dessous.
- **Lot R1, barre de recherche globale** (19/11/2026) : sans migration, une barre en tête de toutes les pages du module, une
  route ; CVE même non détectées sur le parc, machines, actifs exposés, applications. Voir l'addendum « lot R1 » ci-dessous.
- **Lot N1, import de scans Nessus** (19/11/2026) : migration `093`, connecteur « Nessus, import de fichier » sans adresse,
  sans clé, sans flux ni exécutant ; fichier `.nessus` lu dans le navigateur, extrait en liste blanche envoyé par lots de
  machines entières et rangé par le chemin d'écriture de Tenable ; disparition par machine scannée. Voir l'addendum « lot N1 »
  ci-dessous.
- **Lot N2, exploitation par un logiciel malveillant, limite des imports, suppression d'un connecteur d'import**
  (19/11/2026) : migration `094` ; `exploited_by_malware` vaut exploitation avérée selon Tenable ; trente imports par heure ;
  « Supprimer ce connecteur et tout ce qu'il a importé » pour une instance d'import seulement. Voir l'addendum « lot N2 »
  ci-dessous.
- **Règle des sources (V26), à appliquer partout** : un fait est retenu dès qu'**une** source le publie, avec sa provenance
  et sa date ; les sources suivantes complètent sans retarder. Conséquences à réaliser : une CVE publiée par le CERT-FR ou
  le CERT Santé avant NVD est suivie tout de suite, avec ce que la source en dit (produit, gravité, exploitation), et entre
  dans le rapprochement avec les produits déclarés, par le nom, comme proposition à décider ; l'exploitation est avérée dès
  qu'une source le dit (catalogue KEV, alerte du CERT-FR, mention du CERT Santé). Quand deux sources donnent une valeur
  différente pour un même fait (score de gravité), chacune est gardée avec sa source et la **plus sévère** sert à la
  priorité (V27).
- **À réaliser après les décisions V23 et V24** : la fiche de chaque publication du CERT Santé porte des mentions
  structurées, relevées le 16/11/2026 sur une alerte (« La faille est activement exploitée : Oui / Non », « Un correctif
  existe », « Une mesure de contournement existe », rubrique « Preuve de concept »). Le flux RSS ne les porte pas : la veille
  devra lire la page de chaque publication nouvelle, sur le même hôte, et n'en retenir que ces mentions. Un simple mot-clé ne
  convient pas : le mot « exploitée » figure dans toutes les fiches (« La vulnérabilité exploitée est du type… »).
- **Assistant (V25, V28), à réaliser** : outils de lecture offerts seulement à une personne qui a `vulnerabilites:lire`
  (capacité facultative du contexte, comme pour les documents) ; service de lecture fourni par le module, appelé avec les
  droits de la personne ou du référent ; machines remises au modèle sous forme de repères. **Le texte est gardé avec les
  repères** : l'historique d'une conversation repart chez le fournisseur à chaque tour, les noms ne sont donc remis qu'à
  l'affichage, par une table de correspondance qui vit aussi longtemps que la conversation ; ni la mémoire ni les fiches de
  méthode ne gardent de repère ou de nom. Réglages retenus à défaut de décision contraire du RSSI : outils ouverts au
  profil « Mise en œuvre » seulement ; une action proposée à partir d'un plan **peut nommer les machines** (V29) : la proposition est gardée avec les
  repères, et ils sont remplacés par les noms **à la confirmation**, sur le serveur, sans retour vers le modèle ; les noms
  sont alors lisibles par les personnes qui lisent les actions du périmètre.

## Conséquences

- La plateforme gagne trois flux réseau de plus, tous fermés par défaut et portés par l'exécutant. La surface de l'API ne
  change pas.
- **Dépendance au module Intégrations** : le socle des connecteurs (lots I1 et I4 de l'ADR 0076) doit être réalisé avant les
  connecteurs Tenable et Ekialis. La veille sur les sources publiques n'en dépend pas.
- Les failles et leur présence dans l'organisation sont des informations sensibles : elles sont lues à travers les droits du
  module, et seuls des agrégats partent chez le fournisseur du modèle.
- **La plateforme détient désormais un inventaire de machines** (noms, adresses, rôles, failles par machine) : c'est une
  cible de choix. Il reste dans la base, derrière les droits des périmètres, hors de tout envoi au modèle.
- Le rôle et le périmètre de chaque machine sont à tenir à jour : sans eux, ni classement complet ni vue par ligne.
- **L'injection par le contenu reste un risque résiduel** : même venu d'une source officielle, un résumé est un texte
  extérieur. Parades : champs structurés, texte borné, aucun lien ouvert, aucune écriture sans décision humaine.
- **Limites assumées** :
  - la plateforme ne balaie aucun réseau : ce qui n'est ni scanné par Tenable ni inscrit au registre des produits n'est pas vu ;
  - le rapprochement par nom produit des faux positifs et des oublis, d'où la confirmation humaine ;
  - pas de lecture de réseaux sociaux ni de sites non listés ;
  - les sources publient avec retard ; le score EPSS est une probabilité, pas un constat ;
  - aucune écriture dans Tenable ni dans Ekialis.
- **Alternatives écartées** : veille par le modèle avec navigation web (contraire aux parades de l'ADR 0086) ; sortie réseau
  donnée à l'API (ADR 0014) ; tout porter dans le module Intégrations (droits non distincts, écarté par V1) ; transmettre le
  détail des machines au modèle (écarté par V5 et V14) ; adresses de sources réglables dans l'interface (ouvre la veille à une source
  non fiable).

## Points ouverts, à trancher par le RSSI

1. Registre des produits surveillés : au niveau de l'organisation (proposé), ou rattaché aux périmètres ?
2. Qui reçoit l'alerte du plus haut niveau quand le produit n'a pas de responsable ?
3. Seuils de départ de la priorité (gravité, score EPSS).
4. Ordre des travaux par rapport à DEV-006 (socle des connecteurs).
5. Liens de la vue par périmètre : entre lignes (proposé), ou de machine à machine, saisis à la main ?
6. Familles de produits du radar : Systèmes, Réseau, Messagerie, Applications métier, Postes de travail, Web (proposé) ?
7. Thème : sombre seul comme la page de mise à jour, ou clair et sombre comme le reste de l'application ?
8. Adresses IP : affichées dans les vues, ou seulement rangées ?
9. Nom du périmètre d'une machine : transmis au modèle avec son repère, ou gardé en local comme le rôle (proposé) ?
10. Durée de vie des repères : renouvelés à chaque échange avec le modèle (proposé), ou stables d'un échange à l'autre ?
11. Zero-day : toute faille dont l'exploitation est avérée (proposé), ou seulement celles sans correctif publié ?
12. Fenêtre d'alerte critique : au niveau 4 seulement (proposé), ou dès le niveau 3 (exploitée, produit à confirmer) ?
13. Droits par défaut : comme les autres modules métier (retenu au lot V1 : le contributeur lit et modifie, le lecteur lit), ou
    réservés à l'administrateur et au RSSI comme l'assistant ? À trancher avant l'arrivée des failles et des machines.
14. Unité affichée : Tenable raisonne par contrôle (un correctif, plusieurs CVE), la veille par CVE. Les listes et le radar
    montrent-ils les contrôles de Tenable regroupés (proposé), ou chaque CVE ?
15. Radar : le parc compte plusieurs milliers de constats ; le radar montre-t-il les plus prioritaires seulement (proposé) ?
16. Sortie du serveur vers Internet : le RSSI indique le 16/11/2026 qu'elle passe par un **mandataire (proxy) de
    l'établissement** ; Tenable, lui, est joint directement. La plateforme n'a aujourd'hui aucun réglage de mandataire, pour
    aucun de ses flux : à cadrer (adresse, authentification éventuelle, autorité de certification si le mandataire inspecte
    le trafic chiffré) avant la mise en service de la veille.
17. Rapprochement du lot V4 : utiliser aussi le champ « affected » de NVD (éditeur et produit hors CPE) ?

## Addendum du 17/11/2026 — connecteur AlgoLightHouse (lot ALH1)

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). AlgoLightHouse (ALH),
de l'éditeur AlgoSecure, surveille la surface d'attaque exposée sur Internet (EASM) : alertes de ses analystes, hôtes, domaines,
technologies détectées. Forme des réponses lue sur le descriptif OpenAPI 3 de l'éditeur (version 1.14.0, non versé au dépôt) ;
**aucune réponse réelle n'a été vue**.

### Décisions du RSSI (17/11/2026)

| N°   | Question                     | Décision                                                                                                         |
| ---- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| ALH1 | Place                        | Un type de connecteur de plus du module Intégrations, rattaché au module Vulnérabilités comme Tenable ; clé saisie dans la plateforme, jamais réaffichée |
| ALH2 | Appels                       | Lecture seule, liste fermée : `GET /api/v1/health`, `/version`, `/alerts` (filtres), `/alerts/{id}`, `/perimeters`, `/targets/hosts`, `/targets/domains`, `/technologies`. Jamais `POST` ni `PUT` (commentaires, statut), jamais les adresses sans `/v1`, ni `/api/contacts` ni `/api/search`. En-tête `X-API-Key`. Preuve par test qu'aucune écriture n'est émise |
| ALH3 | Flux                         | Service sur Internet : flux propre, fermé par défaut ; sortie par le mandataire de l'établissement quand il est actif (Tenable reste direct) ; certificat toujours vérifié |
| ALH4 | Droits                       | L'administrateur du module relie chaque périmètre ALH à un périmètre de la plateforme ; ce qui en vient hérite de ce périmètre ; un périmètre ALH non relié n'est visible que de qui administre le module |
| ALH5 | Types d'alerte               | Tous repris : `vulnerable_service`, `exposed_service`, `config_defect`, `data_leak`, `typosquatting`              |
| ALH6 | Textes et données            | Textes de l'éditeur gardés tels quels ; aucune donnée réelle dans le dépôt                                       |
| ALH7 | Assistant et masque          | Ce lot ne branche pas l'assistant ; rien n'est exposé qui contournerait le masque ; `sensitive_data`, `has_sensitive_data`, `uploads`, `note`, `comments` ne sont pas stockés (liste blanche de champs) |

### Réalisation

- **Catalogue** (`packages/shared/src/integrations.ts`) : type `algolighthouse`, portée organisation, opérations « Tester la
  connexion » (`health` puis `version`, seule la version sort) et « Synchroniser » ; flux `algolighthouse` au registre
  (`FLUX_SANS_REPRISE`, `USAGE_MANDATAIRE` « utilise ») ; liste fermée recopiée dans `scripts/integration-http.py` et comparée par
  `apps/api/test/integrations-architecture.test.ts`.
- **Socle** : chaque opération par lots est rangée par le récepteur de **son type** (`enLots['<type>:<opération>']`) ; le
  mandataire est joint à la réclamation pour les seuls types dont le flux l'utilise ; l'exécutant ne le passe qu'à eux
  (`INTEGRATIONS_MANDATAIRE`) ; le script le refuse pour tout autre type et reprend le tunnel `CONNECT` de la veille.
- **Données** (migration `080`) : périmètres ALH et leur liaison, actifs (hôtes, domaines), alertes et leurs CVE, technologies,
  leurs actifs et leurs CVE, état et journal des synchronisations ; même règle de présence que Tenable.
- **Lecture** (`apps/api/src/vulnerabilites/surface-externe.ts`) : alertes, actifs, technologies à travers le périmètre relié
  (`grc_smsi_visible`) ; liste et liaison des périmètres avec `vulnerabilites:administrer`. Écran Risques > Vulnérabilités >
  « Surface externe ».

### Choix de réalisation, à confirmer par le RSSI

- **Adresse** : `https://<espace>.algolighthouse.fr` seulement (domaine de l'éditeur écrit dans le code, recontrôlé par le
  script), port 443, sans autorité de certification propre ; la clé d'API ne peut partir vers aucun autre hôte.
- **Forme de la clé** non documentée par l'éditeur : 16 à 256 caractères parmi lettres, chiffres et `._~+/=-`.
- **Aucun paramètre de requête n'est émis** (filtres admis par ALH2 mais inutiles ici) et l'en-tête `X-Perimeters-Filter`
  n'est pas envoyé : chaque liste est lue en entier, dans la limite des droits de la clé.
- **Pas de pagination documentée** : chaque liste est lue en une réponse, bornée à 16 Mio et en nombre (500 périmètres,
  5 000 alertes, 10 000 hôtes, 10 000 domaines, 2 000 technologies ; par technologie, 50 versions, 200 actifs et 200 CVE par
  version ; 20 000 liens et 20 000 CVE de technologies), profondeur JSON bornée (`trop_imbrique`), huit minutes de lecture.
  Au-delà, la synchronisation est incomplète et ne fait rien disparaître.
- **Détail des alertes** : lu pour les 300 alertes les plus récemment modifiées à chaque synchronisation (la liste ne donne
  que des identifiants de type et de criticité) ; le type et la criticité des autres sont déduits des identifiants vus dans ces
  détails, sinon « non renseignés » ; leur cible et leurs CVE gardent la dernière valeur lue. Un détail introuvable (404) est
  écarté et rend la synchronisation incomplète ; toute autre erreur l'arrête.
- **CVE d'une alerte** (forme non décrite par l'éditeur) : seules les valeurs texte du premier niveau des objets `cves` et
  `fragments[].alert_cves[].cve` qui sont exactement un identifiant CVE sont retenues ; rien n'est lu plus loin.
- **Défauts et résolutions** (`defects`) : ni lus ni rangés (hors de la liste de champs du lot) ; les recommandations de
  l'éditeur ne sont donc pas affichées.
- **EPSS** des technologies : gardé seulement entre 0 et 1 ; une autre valeur est écartée, jamais convertie.
- **Liaison d'un périmètre** : en plus de `vulnerabilites:administrer`, l'écriture sur le périmètre actuel et sur le périmètre
  visé (même règle que le périmètre d'une machine de Tenable) ; un périmètre visé illisible est « introuvable » (422). Le
  nombre de périmètres non reliés n'est donné qu'à l'administration du module.
- **Technologie** : lue par ses actifs ; une version qui ne tourne que sur des actifs illisibles, et ses CVE, ne sont ni
  listées ni comptées ; un actif inconnu de la cartographie n'est lisible qu'avec `vulnerabilites:administrer`.
- **Liste des alertes** : par défaut, celles encore ouvertes chez l'éditeur (non traitée, en cours, à retester, à retraiter,
  en attente).
- **Réglage du mandataire illisible** : la demande est close sans appel, jamais faite en direct (même règle que la veille).
- Le client HTTP commun explique désormais un code 429 (limite de débit), aussi pour Tenable.

### Non vérifié

Aucun appel vers un vrai espace AlgoLightHouse (tests sur un faux service HTTPS local et un faux mandataire) ; forme réelle des
objets CVE d'une alerte ; volumes réels (nombre d'alertes, taille des réponses) ; limites de débit et conditions d'usage de
l'API ; passage par le mandataire réel de l'établissement ; Docker et Node 26. Le parcours Playwright du connecteur a été
joué en local seulement, sur une pile sans Docker.

### Formes constatées sur un espace réel (17/11/2026)

Le RSSI a relevé des réponses anonymisées avec `scripts/dev/exemples-alh.ps1` (aucune n'est dans le dépôt ; le script en a été retiré le 20/11/2026). Elles confirment
que les listes sont des tableaux directs, sans pagination, et que les volumes tiennent très en dessous des bornes. Trois
formes ont demandé une adaptation, couverte par un test : la liste des alertes peut rendre une date de création vide (an 1),
le détail porte la vraie ; « * » tient lieu de valeur absente pour le produit et le nom affiché d'une technologie, dont la
version peut être vide ; le numéro d'AS peut être préfixé par « AS ». Les deux détails relevés n'avaient aucune CVE : la
forme réelle des objets CVE d'une alerte reste non vérifiée.

### Points ouverts (hors lot)

1. **Priorité et règle du « ou » entre sources** (V26, V27) : faire entrer les CVE d'ALH (exploitation selon l'éditeur, preuve
   de concept, score) dans les faits de la priorité, avec leur provenance.
2. **Rapprochement** des technologies d'ALH avec les produits surveillés (éditeur, produit, version).
3. **Assistant** : aucun outil ne lit la surface externe. Avant de l'y brancher, le masque devra couvrir les adresses et les
   domaines d'ALH, qui ne sont pas dans l'inventaire des machines.
4. **Alertes** : notification ou fenêtre d'alerte sur une alerte critique d'ALH.
5. Affichage des **défauts et résolutions** de l'éditeur (texte HTML à nettoyer).
6. Lecture **incrémentale** des détails (toutes les alertes finissent par être détaillées) ; pagination si l'éditeur la
   documente ; usage de `X-Perimeters-Filter`.

## Addendum du 17/11/2026 — lot ALH2 : recommandations, priorité et assistant pour la surface externe

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration `081`
(additive : colonne `defauts` de `vulnerabilites_alh_alertes`, table `vulnerabilites_assistant_reperes_externes`). Lève les
points ouverts 1, 2, 3 et 5 de l'addendum du lot ALH1 ; les points 4 (alerte ou fenêtre sur une alerte critique) et 6
(lecture incrémentale, pagination, `X-Perimeters-Filter`) restent ouverts.

### Décisions du RSSI (17/11/2026)

| N° | Question | Décision |
| --- | --- | --- |
| A | Recommandations de l'éditeur | Affichées dans la fiche d'une alerte : `defects` du détail déjà lu, en **liste blanche** (nom, description, résolutions), bornés ; texte de l'éditeur tel quel mais **toujours rendu en texte**, jamais de HTML interprété. `note`, `uploads`, `comments`, `sensitive_data` restent non lus |
| B | Priorité | Les CVE vues par ALH (technologies, alertes) entrent dans la priorité selon la règle du « ou » : ALH est une **source de plus** (`is_exploited` = exploitation avérée, `has_poc` = exploitable, CVSS et EPSS : la valeur la plus sévère). Une CVE portée par un actif exposé est une **faille présente chez nous** : elle apparaît avec sa priorité dans « Surface externe » (alertes et technologies triables par priorité) et, si le modèle le permet, dans la veille (« vue sur la surface externe : n actifs »). Rapprochement des technologies avec les produits surveillés par le mécanisme existant |
| C | Assistant | Il répond sur l'exposition externe d'une CVE (touchés ou non, combien d'actifs, quoi faire, priorité). **Rien d'identifiant ne part** : ni domaine, ni adresse, ni nom de périmètre, ni FAI ou AS ; seulement des repères locaux (« E-001 ») et des compteurs, remplacés en local. Le masque couvre les domaines et adresses d'ALH avant que tout outil les expose ; les recommandations passent par le masque ou ne sont pas envoyées |

### Réalisation

- **Recommandations (A)** : le script de l'exécutant lit `defects` dans le détail déjà demandé (aucun appel nouveau, liste
  fermée inchangée) avec deux listes blanches (`CHAMPS_DEFAUT_ALH` : `name`, `description`, `resolutions` ;
  `CHAMPS_RESOLUTION_ALH` : `name`, `description`, `ease_of_execution`, `security_gain`, dont seule la valeur est lue), balises
  retirées et entités décodées comme pour les titres (texte sur une ligne), 20 défauts par alerte, 10 résolutions par défaut,
  300 caractères pour un nom, 4 000 pour une description, 60 pour la facilité et le gain. L'API valide chaque défaut (schéma
  strict, texte externe nettoyé) ; rangés avec l'alerte (colonne `defauts`), remplacés quand le détail est relu, gardés sinon.
  Fiche d'une alerte : `GET /api/vulnerabilites/surface/alertes/{id}` (mêmes droits que la liste) ; à l'écran, fenêtre ouverte
  par le titre, textes rendus comme texte (échappés par React).
- **Priorité (B)** : nouvelle présence « exposée sur Internet » (`exposee`), qui vaut présence avérée pour la grille (P1 avec
  une exploitation avérée). Nouvelle source `alh` pour l'exploitation, « exploitable » et les valeurs (CVSS, EPSS, gravité
  déduite du score comme pour le CERT Santé). Alerte : priorité la plus haute de ses CVE, présence « exposée » tant qu'elle est
  ouverte chez l'éditeur ; technologie : priorité la plus haute des CVE de ses versions encore détectées ; tri `?tri=priorite`.
  La règle du « ou » vaut **partout** : constats de Tenable, failles déclarées, fiche d'un produit, veille et assistant prennent
  aussi ce que dit ALH, et les filtres et compteurs « exploitation avérée » et « exploitable » en SQL aussi.
- **Veille** : chaque faille connue porte `surfaceExterne` (actifs exposés lisibles qui la portent, alertes ouvertes lisibles
  qui la citent), affichée « Vue sur la surface externe : n actifs exposés » avec un lien vers l'écran.
- **Rapprochement** : une technologie est rapprochée d'un produit surveillé par l'identifiant CPE du produit (éditeur et
  produit exacts) s'il en porte un, sinon par les noms normalisés de l'éditeur et du produit ; la version déclarée est comparée
  aux versions détectées (même version, différente, non comparable). Affiché sur la technologie et dans la fiche du produit
  (« Vu sur la surface externe »).
- **Assistant (C)** : `evaluer_cve` rend en plus une section `surfaceExterne` (exposée ou non, nombre d'actifs exposés,
  repères « E-… » des 20 premiers, technologies avec nom, éditeur, versions et faits de l'éditeur, 5 alertes ouvertes avec
  criticité, type, statut, titre et 3 défauts de 3 résolutions au plus, bornés à 600 caractères) et la présence
  `exposeeSurInternet` ; la priorité de la CVE tient compte de la présence « exposée ». Repères « E-001 » à « E-999 » par
  conversation (table `vulnerabilites_assistant_reperes_externes`, même règle que « M-… »), remplacés à l'affichage par le
  domaine ou l'adresse pour une personne qui lit l'actif. Le **masque de sortie** reçoit tous les domaines, adresses, adresses
  de résolution, libellés d'actifs des technologies et cibles d'alertes (domaine ou hôte) d'ALH, toujours protégés (jamais
  démasqués par la liste V31), plus les sous-domaines d'un domaine connu, et les FAI et numéros d'AS des hôtes ; remplacement :
  le repère « E-… » pour un actif lisible en conversation, sinon « [actif externe] » (« [réseau externe] » pour un FAI ou un AS).
  Un test échoue si le masque n'est plus branché sur ces valeurs.

### Choix de réalisation, à confirmer par le RSSI

- **Ce que dit ALH ne compte que pour ce que la personne lit** : un fait d'ALH (exploitée, preuve, score) n'entre dans une
  priorité, une liste de la veille ou une fiche que si la version touchée tourne sur un actif qu'elle peut lire. Sans cela, il
  révélerait qu'une CVE est exposée dans un périmètre qu'elle ne lit pas. Conséquence : deux personnes peuvent voir deux
  priorités différentes pour la même faille.
- **ALH ne date pas ses faits** : ses signalements sont « date inconnue », rangés après les sources datées (V26).
- **Gravité ALH** déduite de son score CVSS (échelle de FIRST), comme pour le CERT Santé ; le champ `severity` n'est pas lu
  pour la priorité.
- **Ordre des sources** à valeur égale : NVD, Tenable, CERT Santé, FIRST, puis AlgoLightHouse.
- **Alerte sans CVE** : pas de priorité calculée (« Sans CVE »), seule la criticité de l'éditeur ; triée après les alertes
  qui en ont une. **Alerte terminée** : présence « absente ».
- **Tri par priorité** : toutes les alertes (5 000 au plus) ou technologies (2 000 au plus) lisibles sont évaluées à chaque
  page ; à priorité égale, l'ordre par défaut est gardé. L'ordre par défaut reste celui du lot ALH1.
- **Rapprochement technologie ↔ produit** : indication calculée à la lecture, **sans décision ni table** (pas de
  confirmation, pas de rejet), sans effet sur la priorité ni sur les failles déclarées ; une technologie sans éditeur ou sans
  produit connu n'est pas rapprochée. Le mécanisme existant fait confirmer un rapprochement par nom : ce n'est pas repris ici.
- **Défauts** : texte rendu sur une ligne (paragraphes et listes de l'éditeur aplatis), bornes ci-dessus ; un défaut ou une
  résolution sans nom est écarté ; un défaut rangé illisible n'est pas affiché.
- **Masque** : les noms de périmètres d'ALH ne sont pas masqués (des mots courants seraient masqués partout) ; les outils ne
  les envoient jamais. Un FAI ou un numéro d'AS est masqué partout où il apparaît, y compris un nombre identique sans rapport.
  Un domaine sans point (« intranet ») est masqué partout. Les sous-domaines d'un domaine connu sont masqués, pas ses parents.
- **Propositions d'action** : elles ne visent que des machines (« M-… ») ; un repère « E-… » cité dans une proposition reste tel
  quel dans l'action confirmée (ni domaine ni adresse n'y est écrit).
- **Veille** : « actifs » compte les actifs distincts (par identifiant chez l'éditeur) qui portent la CVE par une version
  encore détectée ou comme cible d'une alerte ouverte ; une alerte qui vise un service ou un mot-clé ne compte qu'en alerte.

### Non vérifié

Aucun appel vers un vrai espace AlgoLightHouse ; **forme réelle des `defects`**, lue sur le descriptif de l'éditeur seulement
(champs `name`, `description` en HTML, `resolutions`) ; forme réelle des objets CVE d'une alerte ; qualité des réponses de l'assistant avec un modèle
réel (faux transport seulement) ; volumes réels pour le tri par priorité ; Docker et Node 26. Le parcours Playwright adapté n'a
pas été joué (CI seulement).

### Points ouverts (hors lot)

1. **Alertes** : notification ou fenêtre d'alerte sur une alerte critique d'ALH, ou sur une CVE exposée en P1.
2. Lecture **incrémentale** des détails ; pagination si l'éditeur la documente ; usage de `X-Perimeters-Filter`.
3. Rapprochement technologie ↔ produit **décidé** (confirmer, rejeter) et effet sur les failles déclarées, si le RSSI le veut.
4. Masquer aussi les noms de périmètres d'ALH (risque de sur-masquage) ?
5. Propositions d'action de l'assistant sur une alerte d'ALH (aujourd'hui : constats de Tenable et failles déclarées seulement).

## Addendum du 17/11/2026 — lot V4d : périmètre des machines Tenable relié par dépôt

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration `082`
(additive : table `vulnerabilites_tenable_depots`, colonne nullable `depot_id` de `vulnerabilites_machines`). Amende le
point 14 (lecture d'une machine par son périmètre) sans en changer la règle : le périmètre lu est désormais le périmètre
**effectif** de la machine.

### Décision du RSSI (17/11/2026)

Pour Tenable, le périmètre se relie **par groupe entier**, et non machine par machine, comme les périmètres AlgoLightHouse se
relient aux périmètres de la plateforme (lot ALH1, onglet « Périmètres » de « Surface externe »). Le rattachement d'une
machine à la main (une machine ou une sélection, lot V5) reste possible.

### Réalisation

- **Groupe = dépôt de Tenable** (`repository`, choix à confirmer ci-dessous). Le script de l'exécutant le lit dans chaque
  résultat de l'analyse `vulndetails` **déjà reçu** : aucun appel nouveau, liste fermée inchangée (`POST /rest/analysis`,
  `GET /rest/hosts`, `GET /rest/hosts/{uuid}`, `GET /rest/system`). Liste blanche `CHAMPS_DEPOT` : `id` (entier positif, motif
  `DEPOT_TENABLE` recopié du paquet partagé et comparé par le test d'architecture) et `name` (texte nettoyé, 200 caractères) ;
  `description`, `dataFormat` et tout autre champ ne sortent pas du script. L'élément « machine » porte `depot` (facultatif,
  nul si inconnu).
- **Rangement** : un dépôt par instance et par identifiant Tenable, nom mis à jour à chaque synchronisation, **liaison jamais
  touchée** par une synchronisation ; le dépôt d'une machine suit Tenable, une machine rapportée sans dépôt garde le sien.
- **Règle** : périmètre effectif = celui **indiqué à la main** sur la machine, qui **prime**, sinon celui de son **dépôt relié**,
  sinon aucun (machine lisible avec `vulnerabilites:administrer` seulement, comme avant). Un seul fragment SQL
  (`perimetreMachine`, `apps/api/src/vulnerabilites/sql.ts`) porte cette règle ; le contrôle de lecture `lisible` s'appuie
  dessus, donc **tous** ses usages suivent : listes et fiches des machines, fiche et compteurs d'un constat, failles déclarées
  et leur fiche, fiche d'un produit, suivi des failles (lecture de toutes les machines touchées), rang et priorité, outils de
  l'assistant (machines rangées, repères et leur résolution), masque de sortie et décompte des mots à ne pas masquer. Le nom
  de périmètre affiché (fiches, listes) est aussi le périmètre effectif ; le filtre « Périmètre » de la liste aussi.
- **Retour à l'hérité** : retirer le périmètre indiqué à la main (`perimetreId: null`, unitaire ou en masse) fait revenir la
  machine au périmètre de son dépôt. Garde-fous : écriture sur le périmètre effectif actuel ; écriture sur le périmètre du dépôt
  s'il diffère ; sans dépôt relié, la machine n'aurait plus de périmètre : `vulnerabilites:administrer`, comme avant.
- **API** : `GET /api/vulnerabilites/depots` (dépôts, périmètre relié, présence, machines et exceptions) et
  `PUT /api/vulnerabilites/depots/{id}` (relier ou délier), avec `vulnerabilites:administrer`, If-Match, écriture sur le
  périmètre actuel et sur le périmètre visé (périmètre visé inaccessible : 422, comme un inconnu), journal
  `vulnerabilites.depot.relie` / `.delie` (identifiants, nombre de machines qui héritent ; ni nom de machine ni nom de dépôt).
  `MachineDto` porte `perimetreOrigine` (`machine`, `depot` ou nul) et `depot` (identifiant, nom, et périmètre du dépôt
  **seulement s'il est visible** de la personne).
- **Écran « Machines »** : onglet « Dépôts Tenable » (administrateurs du module) pour relier chaque dépôt ; la colonne
  « Périmètre » dit « Hérité du dépôt « … » », « Indiqué à la main » ou « Dépôt « … » non relié » ; le choix « Hérité du dépôt
  (retirer le périmètre indiqué à la main) » remplace « Retirer le périmètre » et est proposé à toute personne qui peut
  modifier (le serveur juge).
- **Rôle** : inchangé, toujours par machine.
- Sans reprise de données : les machines déjà rattachées à la main gardent leur périmètre (elles deviennent des exceptions).

### Choix de réalisation, à confirmer par le RSSI

- **Le groupe est le dépôt de Tenable** (choix de la session principale), parce qu'il est déjà dans les réponses lues et ne
  demande ni appel ni droit nouveau. Les autres groupes de Tenable (listes d'actifs `/rest/asset`, dépôts lus par
  `/rest/repository`) demanderaient un appel hors de la liste fermée, peut-être refusé au rôle « Auditor ».
- **Machine vue dans plusieurs dépôts** : le script retient le plus petit identifiant (choix stable d'une synchronisation à
  l'autre). La forme exacte de `repository` (objet `{id, name, description, dataFormat}`) est celle des exemples anonymisés
  du 16/11/2026 ; une autre forme donne « dépôt inconnu », sans écarter le résultat.
- **« Retirer le périmètre » devient « revenir au dépôt »** : il n'y a pas d'exception « aucun périmètre malgré le dépôt ».
  Pour soustraire une machine au périmètre de son dépôt, il faut l'indiquer à la main dans un autre périmètre.
- **Garde-fou du retour à l'hérité** : écriture exigée sur le périmètre du dépôt (c'est un changement de périmètre) ; sans
  dépôt relié, `administrer`.
- **Périmètre du dépôt montré dans la liste des machines** seulement à qui le lit (sinon nul) : son nom ne fuit pas par une
  machine lue par un autre périmètre. Le nom du dépôt, lui, est montré à qui lit la machine.
- **Journal des affectations** : `avant` et `apres` gardent le périmètre **indiqué à la main** (`perimetreId`), pas le
  périmètre effectif.
- Une liaison qui change pendant l'affectation d'une machine n'est pas verrouillée : le contrôle lit la liaison du moment.

### Non vérifié

Aucun appel vers une vraie instance Tenable ; **forme réelle de `repository`** sur l'instance (relevée sur des exemples
anonymisés seulement), nombre de dépôts et cas d'une même machine dans plusieurs dépôts ; Docker et Node 26 ; le parcours
Playwright adapté n'a pas été joué (CI seulement).

### Points ouverts (hors lot)

1. Confirmer le dépôt comme groupe, ou désigner un autre groupe de Tenable (liste d'actifs, étiquette), au prix d'un appel
   nouveau à valider.
2. Exception « sans périmètre malgré le dépôt » (machine réservée à l'administration du module), si le RSSI la veut.
3. Choix du dépôt d'une machine vue dans plusieurs dépôts (plus petit identifiant aujourd'hui).

## Addendum du 17/11/2026 — lot ALH3 : actif exposé relié aux machines internes

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration `083`
(additive : table `vulnerabilites_alh_liaisons_machines` et deux index, colonne `liaisons_version` de
`vulnerabilites_alh_actifs`). Aucun appel réseau nouveau ; liste fermée des appels et liste blanche des champs inchangées.

### Décision du RSSI (17/11/2026)

Relier chaque actif exposé sur Internet (vu par AlgoLightHouse) à la machine interne vers laquelle va la connexion (machine
lue dans Tenable), pour montrer la chaîne domaine → sous-domaine → hôte → service → machine interne. Deux voies, toutes deux
retenues :

1. **À la main** : sur un actif exposé, choisir la machine interne ; délier.
2. **Proposé par la plateforme, confirmé par une personne** : proposition quand l'adresse de l'hôte (ou l'adresse de
   résolution d'un domaine) est une adresse de la machine, ou quand le nom de la machine correspond au sous-domaine (nom
   complet égal, ou première étiquette du domaine égale au nom court de la machine, après normalisation). La personne
   confirme ou rejette ; un rejet n'est pas reproposé à données égales ; rien n'est relié sans confirmation.

Seul le premier maillon est demandé (actif exposé → machine interne).

### Réalisation

- **Granularité : l'actif.** La migration `080` ne range que des hôtes et des domaines ; un service n'est connu que comme
  cible d'une alerte (`cible_type = 'service'`, texte libre) et une technologie comme un lien vers un actif. Sans appel nouveau
  ni champ nouveau, le niveau le plus fin rangé est l'actif : **un actif → une ou plusieurs machines internes** (répartiteur),
  **vingt au plus** (`LIAISONS_MACHINES_PAR_ACTIF_MAX`).
- **Mécanisme repris du rapprochement des failles** (migration `076`, `transitionRapprochement` du paquet partagé) :
  statuts « proposée, confirmée, rejetée, retirée » (sans « rattachée d'office » ni « écartée »), empreintes des données de
  l'actif (nature, valeur, adresse) et de la machine (nom, adresse), schéma de décision `DecisionRapprochement`. Une liaison
  confirmée tient quelles que soient les données ; une rejetée reste tant que les empreintes sont les mêmes, puis est
  reproposée si un critère tient encore, retirée sinon. Règles pures : `packages/shared/src/liaisons-surface.ts`.
- **Critères** (du plus sûr au moins sûr, un seul gardé par paire) : même adresse (IPv4 sans zéro de tête, IPv6 développée,
  IPv4 portée par une IPv6 ramenée à l'IPv4) ; nom complet égal (minuscules, point final retiré, joker jamais comparé) ; nom
  court de la machine (première étiquette de son nom) égal à la première étiquette du domaine. Le nom ne vaut que pour un
  domaine. Seuls les actifs et les machines vus par la dernière synchronisation complète de leur instance sont proposés ;
  vingt propositions au plus par actif (`PROPOSITIONS_MACHINES_PAR_ACTIF_MAX`).
- **Calcul** : à la fin de chaque synchronisation **reçue** d'AlgoLightHouse ou de Tenable, dans sa transaction, sous un verrou
  consultatif partagé avec les décisions ; jamais à la lecture (une lecture n'écrit rien) ; journal
  `vulnerabilites.surface.liaisons.recalculees` (nombres seulement).
- **Lecture** (`vulnerabilites:lire`) : une liaison ou une proposition n'est rendue que si la personne lit l'actif (périmètre
  ALH relié visible, sinon administrer) **et** la machine (périmètre effectif, `lisible`). Sinon la machine n'est ni nommée ni
  comptée ; une liaison **confirmée** vers une machine illisible est seulement signalée (« reliée aussi à une machine que vous
  ne pouvez pas lire », drapeau sans nombre) ; une **proposition** vers une machine illisible ne laisse aucune trace (ni
  ligne, ni compteur, ni filtre). Symétriquement, la fiche d'une machine ne nomme que les actifs lisibles et signale les
  autres sans nombre.
- **Écriture** (`vulnerabilites:modifier`) : confirmer, rejeter, relier, délier exigent de lire l'actif et la machine (sinon
  404, même réponse qu'un élément inconnu), l'écriture sur le périmètre de l'actif et sur le périmètre effectif de la machine
  (un élément sans périmètre n'est lisible qu'avec administrer : sa lecture vaut le contrôle, comme l'affectation d'une
  machine), et `If-Match` sur `liaisons_version` de l'actif. Journal `vulnerabilites.surface.liaison.confirmee`, `.rejetee`,
  `.reliee`, `.deliee` : identifiants internes, critère, origine, version ; ni nom de machine, ni domaine, ni adresse, ni note.
- **API** : `GET /api/vulnerabilites/surface/actifs/{id}/machines` (fiche, ETag), `POST` même adresse (relier à la main),
  `GET /api/vulnerabilites/surface/liaisons?statut=` (propositions par défaut), `POST …/liaisons/{id}/decision`,
  `POST …/liaisons/{id}/deliaison`, `GET /api/vulnerabilites/machines/{id}/surface` ; la liste des actifs porte
  `machinesInternes` (trois machines reliées lisibles au plus, nombres, drapeau) et `versionLiaisons`, et se filtre par
  `liaison=reliee|proposee|a_relier`.
- **Écrans** : « Surface externe », onglet « Actifs » : colonne et filtre « Machine interne » (« Reliée », « Proposée, à
  décider », « À relier »), fiche d'un actif ouverte par sa valeur (confirmer, rejeter, relier à la main par un sélecteur avec
  recherche, délier, note facultative) ; « Machines » : rubrique « Exposition sur Internet » de la fiche d'une machine
  (« Exposée sur Internet par … »). Pas de carte graphique dans ce lot.
- **Assistant** : rien de nouveau ; aucun outil ne lit les liaisons, `MachineDto` est inchangé ; les repères « M-… » et
  « E-… » et le masque restent tels quels.

### Choix de réalisation, à confirmer par le RSSI

- **Calcul à la fin des synchronisations**, plutôt qu'à la lecture : une lecture n'écrit rien et un rejet doit être gardé ;
  conséquence : une proposition n'apparaît qu'après la synchronisation suivante d'AlgoLightHouse ou de Tenable.
- **Délier = rejeter** : une liaison déliée devient « rejetée » et n'est pas reproposée tant que les données ne changent pas.
  Une confirmation ou un rejet s'annule en reliant à la main (ou en déliant), sans route d'annulation propre.
- **Relier à la main une machine proposée** vaut confirmation de la proposition (origine « proposition »).
- **Liaison confirmée vers une machine illisible** : signalée par un drapeau sans nom ni nombre (le maximum permis par la
  consigne), dans la liste, la fiche de l'actif et, symétriquement, la fiche d'une machine. Le refus « nombre maximal
  atteint » compte aussi les liaisons vers des machines illisibles.
- **Nom court** : la règle est appliquée telle quelle ; une première étiquette courante (« www », « mail ») peut proposer une
  machine nommée ainsi, d'où la confirmation humaine. Le nom ne vaut que pour un domaine ; un hôte ne se rapproche que par
  l'adresse.
- **Concurrence** : `If-Match` porte sur l'ensemble des liaisons de l'actif (`liaisons_version`), pas sur chaque liaison ; un
  recalcul ne change pas cette version (une décision vérifie de toute façon que la proposition est encore à décider).
- **Vingt** machines au plus par actif et vingt propositions au plus par actif (choix de la session).
- **Note** d'une décision gardée sur la liaison, jamais au journal (elle pourrait nommer une machine).

### Non vérifié

Aucune synchronisation réelle (tests sur données fictives rangées par le service) ; pertinence des propositions sur un parc
réel (adresses traduites par un équipement de filtrage, répartiteurs, noms DNS internes différents des noms publics : une
adresse publique d'AlgoLightHouse rencontre rarement l'adresse interne vue par Tenable, d'où l'intérêt du nom et de la
liaison à la main) ; volumes réels pour le recalcul (tous les actifs et toutes les machines à chaque fin de
synchronisation) ; Docker et Node 26. Le parcours Playwright adapté n'a pas été joué (CI seulement), et il ne couvre ni la
fiche d'un actif ni la liaison (aucune donnée sur une pile vierge).

### Points ouverts (hors lot)

1. **Priorité** : une machine interne reliée à un actif exposé doit-elle peser dans la priorité d'une faille ou dans le rang
   de la machine ? Le RSSI n'a pas tranché ; ce lot n'a **aucun effet sur la priorité**.
2. **Chaînage front → back → base de données** (machine interne vers machine interne) : non réalisé dans ce lot.
3. **Carte graphique** de la chaîne domaine → sous-domaine → hôte → machine interne : à venir.
4. Liaison au niveau du **service** (port) si AlgoLightHouse le documente comme objet, ou à partir des détections de Tenable
   (port et protocole), au prix d'un champ ou d'un appel nouveau à valider.
5. Faut-il signaler une liaison vers une machine illisible (choix actuel : drapeau sans nom), ou ne rien en montrer ?

## Addendum du 17/11/2026 — lot ALH4 : carte « Lignes d'approche » de la surface externe

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucun stockage nouveau, aucun appel réseau nouveau ; liste fermée des appels et liste blanche des champs inchangées ; aucune
dépendance nouvelle (dessin SVG fait à la main). Lève le point ouvert 3 (« carte graphique ») de l'addendum « lot ALH3 ».

### Décision du RSSI (17/11/2026)

Carte « Lignes d'approche » retenue, d'après les maquettes `08d` (grande échelle : environ 150 domaines, plus de 100 hôtes,
branches repliables, filtres, déplacement) et `08e` (prolongement jusqu'aux machines internes) de
`docs/unification/maquettes-vulnerabilites`. Nouvel onglet « Carte » de l'écran « Surface externe », affiché en premier ; les
onglets « Alertes », « Actifs », « Technologies » et « Périmètres » restent et en sont l'équivalent en tableau.

### Réalisation

- **Route de lecture** `GET /api/vulnerabilites/surface/carte` (`vulnerabilites:lire`) : graphe déjà filtré par les droits —
  actifs lisibles et présents (périmètre ALH relié visible, sinon `administrer`), domaine parent (`parent_alh` de la migration
  080) rendu seulement s'il est lui aussi rendu, alertes **ouvertes** lisibles et présentes avec leur priorité (la plus haute
  de leurs CVE, présence « exposée », règle du lot ALH2), actif visé seulement s'il est rendu, machines internes des liaisons
  **confirmées** lisibles (périmètre effectif), propositions lisibles comptées, liaison vers une machine illisible réduite à un
  drapeau (règles de lecture du lot ALH3, fonction `liaisonsCarte`). Bornée (`CARTE_SURFACE_BORNES` : 3 000 actifs, ceux qui
  portent une alerte ouverte d'abord ; 3 000 alertes, les plus graves d'abord ; 20 CVE par alerte), troncature signalée avec
  les totaux. Rien n'est écrit, aucune entrée de journal.
- **Mise en page côté web**, fonctions pures (`apps/web/src/vulnerabilites/carte-surface.ts`) : branches, filtres, repli, mise
  en page en colonnes et caméra. Colonnes : Internet → branches → domaines → hôtes exposés → alertes ouvertes → rempart →
  machines internes. Un domaine est suivi de l'hôte vers lequel il résout (même adresse) ; un hôte sans domaine forme sa
  propre ligne (branche « Hôtes sans domaine »).
- **Regroupement** par domaine parent (racine de la chaîne `parent`) ou par périmètre (« Regrouper par »).
- **Échelle** : par défaut, seules les branches qui portent une alerte retenue sont dépliées ; leurs lignes sans alerte et les
  autres branches sont repliées en **faisceaux chiffrés** (lignes, hôtes, alertes dont critiques, machines), d'épaisseur
  croissante avec le nombre de lignes (bornée). Clic ou Entrée sur une branche ou un faisceau : déplier ou replier ; une
  branche sans alerte se déplie directement sur ses lignes. « Tout replier », « Tout déplier » **borné à 250 lignes affichées**
  (`LIGNES_MAX`) : au-delà, les branches suivantes restent en faisceau et l'écran le dit.
- **Filtres** (côté web, sur le graphe reçu) : texte (domaine, adresse, CVE), criticité (cases), « Branches en alerte
  seulement », périmètre, type d'alerte.
- **Chemin d'entrée critique** : une ligne dont une alerte ouverte est en **P1** (CVE d'exploitation avérée portée par un actif
  exposé) est tracée en rouge pointillé animé de l'Internet jusqu'aux machines reliées, avec un halo sur l'alerte et un
  bandeau qui ouvre la fiche. Typosquatting et fuites de données sont tracés **côté Internet**, hors des branches. Balayage
  animé décoratif. Toutes les animations sont coupées sous `prefers-reduced-motion: reduce` et à l'impression (le pointillé
  reste, immobile).
- **Déplacement et zoom** par la seule `viewBox` : glisser, Ctrl (ou ⌘) + molette (la molette seule fait défiler la page),
  boutons « Rapprocher », « Éloigner », « Recadrer », flèches, + / − / 0 au clavier ; vue d'ensemble miniature avec le cadre de
  la zone affichée (clic pour y centrer la vue).
- **Clic sur un nœud** : fiche existante de l'alerte (défauts et recommandations), de l'actif (machines internes, décisions) ou
  de la machine (`GET /api/vulnerabilites/machines/{id}`, fiche de l'écran « Machines ») ; aucun écran nouveau.
- **Accessibilité** : SVG nommé (`role="group"`, résumé et mode d'emploi en `aria-describedby`), nœuds atteignables au
  clavier (`role="button"`, nom lisible), formes distinctes (losange : domaine, carré : hôte, rond : alerte, écran : machine,
  « ? » : à relier, losange pointillé : typosquatting, triangle : fuite) et libellés en plus de la couleur, légende, boutons
  nommés. Couleurs des jetons de la cartographie (`--carte-*`), contrastes vérifiés en clair et en sombre. Sur petit écran, la
  carte garde une largeur lisible et défile dans son cadre.
- **CSP** : aucun attribut `style` ; positions par attributs SVG, couleurs, traits et animations par les classes de
  `packages/ui/src/neon-surface.css` (sans px ni rem).

### Écarts à la maquette

- **Pas de colonne « services »** : la migration 080 ne range que des hôtes et des domaines ; un service (port) n'est connu que
  comme cible d'une alerte (`cible_type = 'service'`, texte libre) ou par une technologie. La carte montre à la place, sur la
  ligne de l'actif, l'**alerte ouverte la plus haute** (criticité de l'éditeur, P1 signalé) et le nombre d'alertes. Pour avoir
  la colonne de la maquette, il faudrait ranger les services comme objets (port, protocole, produit) : un champ ou un appel
  nouveau d'AlgoLightHouse (`/targets/services` si l'éditeur le documente) ou les détections de Tenable, à valider par le RSSI
  (point ouvert 4 du lot ALH3).
- **Pas de colonne « derrière »** (machine interne vers machine interne, 08e) : le chaînage front → back → base n'est pas
  rangé (point ouvert 2 du lot ALH3).
- **Pas de panneaux** « exposition prioritaire », « journal de la surface externe », « technologies », « capteurs » ni de
  chiffres clés en tête : hors du lot (carte seulement) ; les onglets existants donnent ces informations.
- **Le sous-domaine racine** est une ligne de sa branche, comme les autres ; la maquette ne le montre pas.
- **Plusieurs machines** sur une ligne : trois dessinées, les autres comptées (« et n autres »).
- **Une alerte par ligne** est dessinée (la plus haute) ; un clic ouvre sa fiche, les autres sont dans l'onglet « Alertes ».

### Choix de réalisation, à confirmer par le RSSI

- **Regroupement par défaut : domaine parent** (le RSSI n'a pas tranché ; le sélecteur dit « Choix par défaut à confirmer »).
- **« À relier »** : affiché sur une ligne sans machine lisible reliée **et** sans liaison vers une machine illisible, pour qui a
  `vulnerabilites:modifier` (le serveur juge l'écriture) ; une proposition en attente donne « à relier (proposée) ». Une
  liaison confirmée vers une machine illisible s'affiche « machine non lisible », sans nom (choix du lot ALH3).
- **Chemin critique = alerte ouverte en P1**, priorité calculée pour ce que la personne lit (lot ALH2).
- **Bornes** : 3 000 actifs, 3 000 alertes, 250 lignes affichées, six alertes tracées côté Internet (les autres comptées).
- **Filtres côté web** sur le graphe reçu (une seule lecture, pas de paramètre de requête) ; la criticité et le type ne font
  que choisir les alertes retenues, « Branches en alerte seulement » masque les lignes sans alerte retenue.
- **Molette** : zoom seulement avec Ctrl ou ⌘, pour ne pas piéger le défilement de la page.
- **Alertes sans actif de la carte** (cible non rangée ou illisible) : comptées sous la colonne Internet (« n hors carte »).

### Non vérifié

Aucune donnée réelle (tests et rendu sur données fictives) ; volumes réels au-delà de la fixture de test (150 domaines,
120 hôtes) et de la borne ; lisibilité sur un parc réel (noms longs, branches très inégales). Rendu vu par une capture locale
(Chromium, banc de rendu temporaire hors base, clair et sombre, 1440 et 390 px, axe `wcag2a`/`wcag2aa` sans violation), pas
dans la pile complète ; Docker et Node 26 ; le parcours Playwright adapté n'a pas été joué (CI seulement) et ne voit qu'une
carte vide (aucune donnée sur une pile vierge).

### Points ouverts (hors lot)

1. Ranger les **services** (port, protocole) pour la colonne de la maquette, et relier au niveau du service (point 4 du lot
   ALH3).
2. **Chaînage** machine interne → machine interne (« derrière ») pour prolonger le chemin critique.
3. Confirmer le **regroupement par défaut** et les bornes d'affichage.
4. Panneaux de la maquette autour de la carte (exposition prioritaire, journal, capteurs), si le RSSI les veut.

## Addendum du 17/11/2026 — lot ALH5 : priorité commune, majoration par la machine interne, liaison en masse

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration `084`
(additive : la contrainte des origines de `vulnerabilites_alh_liaisons_machines` est recréée pour admettre `masse` ; aucune
donnée modifiée). Aucun appel réseau nouveau, aucune dépendance nouvelle ; liste fermée des appels et liste blanche des champs
inchangées. Remplace le choix n° 1 de l'addendum « lot ALH2 » ; lève le point ouvert 1 de l'addendum « lot ALH3 » et le
point ouvert 3 (regroupement par défaut) de l'addendum « lot ALH4 ».

### Décisions du RSSI (17/11/2026)

| N° | Question | Décision |
| --- | --- | --- |
| A | Priorité selon les droits | « Une priorité est la même pour tout le monde, sinon ça n'a pas de logique. » La priorité d'une CVE, d'une faille, d'une alerte, d'une technologie, le rang d'une machine et tout filtre ou compteur fondé sur la priorité se calculent sur **tous les faits connus** de la plateforme, sans tenir compte des droits de lecture. Restent soumis aux droits : les **noms et le détail** (domaines, adresses, machines, périmètres, nombre d'actifs touchés hors de ce que la personne lit, liens vers les fiches) |
| B | Faille exposée qui mène à une machine vulnérable | Une alerte ouverte ou une technologie exposée dont l'actif a une liaison **confirmée** (lot ALH3) vers au moins une machine interne portant elle-même au moins une faille présente en P1 ou P2 monte d'**un cran** (P4 → P3, P3 → P2, P2 → P1 ; P1 reste P1), avec le fait « mène à une machine interne vulnérable ». Jamais sur une proposition non confirmée. Même résultat pour tout le monde ; la machine n'est nommée qu'à qui la lit |
| C | Liaison en masse | « Si la machine a le même préfixe, type pre ou preprod, la possibilité de faire un rapprochement massif via filtre avec wildcard. » Interprétation de la session principale, **à confirmer** : voir « Réalisation » |
| — | Regroupement par défaut de la carte (lot ALH4) | **Domaine parent**, confirmé ; la mention « Choix par défaut à confirmer » est retirée de l'écran |
| — | Groupe de Tenable (lot V4d) | Le groupe est bien le **dépôt** de Tenable : confirmé (choix n° 1 et point ouvert 1 de l'addendum « lot V4d » levés) |
| — | Preuve de concept du CERT Santé | Elle reste « **exploitable** » (P2 avec une gravité élevée et une présence avérée), pas « exploitée » : règle V23 inchangée |

### Réalisation

- **A — priorité commune.** Le fragment SQL des faits d'AlgoLightHouse devient `cvesAlh` (`apps/api/src/vulnerabilites/sql.ts`) :
  CVE des versions encore détectées des technologies présentes, sur **tout** actif. `lireFaitsCve`, `exploiteeCve` et
  `preuveCertSante` (`sources.ts`) perdent leur paramètre « personne » ; tous leurs appelants suivent : constats de Tenable
  (liste, fiche, filtres « exploitée » et « exploitable »), machines (compteurs et rang), failles déclarées, fiche d'un
  produit, veille, surface externe (alertes, fiche, technologies, carte) et assistant. `lisible(user)` et `lisibleAlh(user)`
  filtrent toujours les **lignes** rendues.
  - Technologie : sa priorité porte sur **toutes** ses versions encore détectées, y compris sur des actifs que la personne ne
    lit pas ; les versions détaillées (avec leurs actifs et leurs CVE), les compteurs de CVE (`nombreCves`, `exploitees`,
    `preuves`, `cvssMax`), la recherche par CVE et le filtre « exploitée selon l'éditeur » restent ceux des versions lisibles
    (détail). L'écran dit « Priorité tenue de versions détectées sur des actifs que vous ne pouvez pas lire » quand aucune CVE
    détaillée n'atteint le niveau de la technologie.
  - Veille : les sources (AlgoLightHouse compris) sont les mêmes pour tous ; `surfaceExterne` compte les actifs et alertes
    lisibles et porte `horsLecture` (exposée aussi ailleurs, sans nom ni nombre).
  - Assistant (`evaluer_cve`, addendum à l'ADR 0086) : présence (détectée, déclarée, exposée) et priorité sur tous les faits ;
    constats, machines, repères « M-… » et « E-… », technologies et alertes limités aux droits ; `aussiHorsDeVosDroits` signale
    une exposition ailleurs, sans repère, nom ni nombre.
  - Une personne peut donc voir « P1 : exploitée et exposée sur Internet » sans voir sur quel actif. Aucun nom ni identifiant
    d'un actif ou d'une machine illisible ne sort : ni en API (listes, fiches, carte, veille), ni dans les faits (le fait de la
    majoration est sans nom), ni au journal (une lecture n'écrit rien), ni chez l'assistant. Tests : « deux personnes, même
    priorité » et non-fuite (`apps/api/test/vulnerabilites-priorite-commune.test.ts`), tests du lot ALH2 adaptés.
- **B — majoration.** Règle dans la grille partagée (`majorerPriorite`, `machineVulnerable`, `NIVEAUX_MACHINE_VULNERABLE`,
  fait `machine_interne_vulnerable`, `packages/shared/src/priorite-vulnerabilites.ts`), testée par des cas en table ; pas de
  seconde grille. `apps/api/src/vulnerabilites/majoration.ts` dit quels actifs mènent, par une liaison confirmée, à une machine
  vulnérable : au moins une faille **présente** en P1 ou P2 (constat de Tenable présent sur la machine, présence « détectée » ;
  ou faille déclarée par un produit relié à la machine et non détectée sur elle, présence « déclarée »), calculée sur tous les
  faits. **Majorés** : la priorité d'une alerte ouverte (et de ses CVE dans sa fiche) dont l'actif visé mène à une machine
  vulnérable ; la priorité d'une CVE de technologie pour une version encore détectée sur un tel actif, et celle de la
  technologie (la plus haute de ses CVE) ; la carte (chemin critique = alerte ouverte en P1 **après** majoration) et les tris par
  priorité qui en découlent. **Non majorés** : les failles des machines elles-mêmes (constats, failles déclarées, rang), la
  priorité d'une CVE dans la veille ou chez l'assistant (CVE « globale ») — la majorer ferait dépendre la priorité d'une faille
  de machine de celle d'une autre machine par la surface externe (cycle possible) et rendrait ambiguë la priorité d'une CVE
  portée à la fois par des actifs qui mènent à une machine vulnérable et par d'autres ; une alerte terminée (présence
  « absente ») ; une alerte sans CVE (pas de priorité à majorer).
- **C — liaison en masse.** Onglet « Actifs » de « Surface externe », bouton « Relier en masse » (droit de modifier) :
  - Motif des actifs (valeur : domaine ou adresse) et, en mode « **un pour un** », motif des machines (nom), avec le seul joker
    `*` (zéro caractère ou plus), sans distinction de casse ; caractères admis : lettres, chiffres, `.`, `-`, `_`, `:` et `*`,
    au moins un caractère qui n'est pas un joker. Comparaison **littérale** par découpage sur `*` (`correspondanceJoker`,
    `packages/shared/src/liaisons-surface.ts`), en temps linéaire : ni `LIKE`, ni expression régulière construite. Un pour un :
    même nombre de jokers dans les deux motifs (au moins un) ; un actif est relié à la machine dont les parties couvertes par
    les jokers sont identiques aux siennes (`pre-*.exemple.example` et `srv-pre-*` relient `pre-web01.exemple.example` à
    `srv-pre-web01`) ; plusieurs machines : écarté. Mode « **tous vers une machine** » : tous les actifs du motif vers la
    machine choisie.
  - **Aperçu obligatoire** (`POST /api/vulnerabilites/surface/liaisons/masse/apercu`, rien n'est écrit) : paires proposées,
    actifs sans correspondance, correspondances multiples écartées (200 lignes au plus par liste, nombres exacts), déjà
    reliées, actifs au plafond de vingt machines, paires hors des droits d'écriture ; au-delà de **200 paires**, refus (422)
    avec le nombre. Seuls les actifs lisibles et présents et les machines lisibles y paraissent ou y sont comptés.
  - **Application** (`POST /api/vulnerabilites/surface/liaisons/masse`) sur l'aperçu validé : l'interface renvoie les paires
    (identifiants et version des liaisons de l'actif) et l'**empreinte** de l'aperçu (SHA-256 de la personne, de la demande et
    des paires) ; une empreinte qui ne correspond pas est refusée (422). Sous le verrou consultatif des liaisons, les actifs
    sont verrouillés, puis chaque paire est **revérifiée** : elle doit figurer encore parmi les paires que la demande donne à la
    personne (lecture et écriture sur le périmètre de l'actif et sur le périmètre effectif de la machine, plafond, pas déjà
    reliée) avec la même version ; sinon elle est **écartée et comptée**. Jamais une paire calculée de nouveau n'est reliée.
  - Liaisons créées : **confirmées**, origine `masse` (« Reliée en masse par motif »), auteur et date de la décision, sans note ;
    une proposition ou un rejet existant pour la paire devient cette liaison. La version des liaisons de chaque actif touché
    avance. **Une entrée de journal** par opération, `vulnerabilites.surface.liaisons.reliees_en_masse` : mode, motifs saisis,
    machine choisie (identifiant interne) en mode « tous vers une machine », nombres demandés, reliés et écartés ; ni nom
    d'actif ni nom de machine au-delà des motifs saisis.
  - Pas de nouvelle table : la table du lot ALH3 suffit (migration `084` pour la valeur d'origine) ; le recalcul des
    propositions garde l'origine d'une liaison confirmée.

### Choix de réalisation, à confirmer par le RSSI

- **Interprétation de la décision C** (session principale) : les deux modes, l'aperçu obligatoire, la borne de 200 paires et
  l'application sur l'aperçu validé ci-dessus.
- **Machine vulnérable** : les failles **closes** (corrigée, risque accepté, non concernée) ne comptent pas, comme pour le rang
  des machines ; une faille déclarée compte comme un constat présent.
- **Fait de la majoration sur un P1** : ajouté aussi quand le niveau ne change pas (P1 reste P1), pour dire que l'actif mène à
  une machine vulnérable.
- **Technologie** : priorité sur toutes les versions, détail (versions, CVE, compteurs, recherche, filtre « exploitée selon
  l'éditeur ») sur les versions lisibles seulement.
- **Veille et assistant** : exposition hors des droits signalée par un drapeau sans nombre (`horsLecture`,
  `aussiHorsDeVosDroits`) ; l'assistant ne dit plus « CVE inconnue » quand seul un constat illisible la porte.
- **Liaison en masse** : actifs **présents** seulement (vus par la dernière synchronisation complète), machines lisibles de tout
  état de présence (comme la liaison à la main) ; une machine sans nom n'est jamais retenue par un motif ; un actif ne figure
  qu'une fois par opération ; une paire hors des droits d'écriture est comptée dans l'aperçu (elle est lisible) et non reliée ;
  la machine choisie en mode « tous vers une machine » devenue illisible fait échouer l'opération (404).

### Non vérifié

Aucune donnée réelle (tests sur données fictives) ; volumes réels pour le calcul des machines vulnérables (toutes les machines
liées par une liaison confirmée, à chaque lecture d'une liste de la surface externe) et pour l'aperçu en masse (tous les actifs
lisibles et toutes les machines lisibles parcourus en mémoire) ; Docker et Node 26. Le parcours Playwright adapté (fenêtre
« Relier en masse », aperçu vide, motif refusé) n'a pas été joué (CI seulement) : sur une pile vierge, il ne relie rien.

### Points ouverts (hors lot)

1. Confirmer l'interprétation de la décision C (modes, borne, aperçu).
2. Majorer aussi la priorité d'une CVE « globale » (veille, assistant) ou d'une faille de machine, si le RSSI le veut, en
   tranchant le cas d'une CVE portée par plusieurs actifs.
3. Chaînage machine interne → machine interne : une machine « derrière » une machine vulnérable n'est pas prise en compte.
4. Annuler une liaison en masse d'un coup (aujourd'hui : délier liaison par liaison).

## Addendum du 17/11/2026 — lot ALH6 : services exposés et colonne « Service » de la carte

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration `085`
(additive : tables `vulnerabilites_alh_services` et `vulnerabilites_alh_service_alertes`, deux index). Aucun appel réseau
nouveau (liste fermée inchangée), aucune dépendance nouvelle. Lève le point ouvert 1 (« ranger les services ») de l'addendum
« lot ALH4 » et l'écart « pas de colonne services » de cet addendum ; la liaison au niveau du service (point 4 du lot ALH3)
reste ouverte.

### Décision du RSSI (17/11/2026)

Lire les services (ports) chez AlgoLightHouse pour afficher la colonne « Service » de la carte « Lignes d'approche », avec des
termes techniques exacts : « 443/tcp · HTTPS » puis le produit (« nginx 1.18 »). Chaque colonne porte un terme précis (domaine
parent, nom de domaine, IP publique, service port/protocole, machine interne).

### Faits relevés sur le descriptif de l'éditeur

Le descriptif (OpenAPI, version 1.14.0) ne documente **aucune liste des services d'un hôte**. Les ports n'apparaissent que
dans le détail d'une alerte, dans `fragments[].json_data`, objet discriminé par `fragment_type` : `PortFragmentData` (`port`,
`protocol` tcp ou udp, `state`, `service_name`, `product`, `version`, `vendor`, `banner`, `cpe`, `is_cdn`),
`VulnerableComponentFragmentData` (`ports` : entiers, `vendor`, `product`, `version`, `cpe`, `latest_version`,
`version_status` eol ou outdated), `SubdomainFragmentData` (`subdomain`, `port`) ; les autres types (fuite, mention git, S3,
chemin, WordPress, certificat TLS, faiblesse) ne portent pas de service. Sur les exemples réels anonymisés relevés par le RSSI,
`json_data` valait `null` dans les deux détails vus ; la liste des alertes portait un objet `data` (déclaré obsolète) avec un
port et un produit, qui n'est pas lu.

### Réalisation

- **Exécutant** (`scripts/integration-http.py`) : dans le détail déjà lu, un fragment est réduit à `alert_cves` et `json_data`
  (`CHAMPS_FRAGMENT_ALH`), puis `json_data`, pour les seuls types `port`, `vulnerable_component` et `subdomain`
  (`TYPES_FRAGMENT_SERVICE_ALH`), à `fragment_type`, `port`, `protocol`, `service_name`, `product`, `version`, `vendor`,
  `cpe`, `ports`, `version_status` (`CHAMPS_SERVICE_ALH`). Jamais `banner`, `state`, `subdomain` (un nom de domaine),
  `latest_version`, `description` ni `note` de fragment, `sensitive_data`, ni aucun champ des autres types. Port entier de 1 à
  65535 (un texte est écarté), protocole `tcp` ou `udp` sinon **non renseigné** (jamais « tcp » par défaut), textes nettoyés et
  bornés comme les autres (nom du service 100, produit, version, éditeur 100, CPE 300 commençant par `cpe:`), « * » et vide
  tiennent lieu d'absence. Un composant vulnérable donne un service par port (20 ports au plus), sans protocole ; un
  sous-domaine, le port seul. Dans une alerte, un même port et protocole n'apparaît qu'une fois (les champs connus se
  complètent) et un port sans protocole rejoint le seul service de même port dont le protocole est connu ; 50 services au plus
  par alerte. Forme absente, nulle ou inattendue : rien n'est retenu, la synchronisation continue. Les listes et les bornes
  sont recopiées du paquet partagé et comparées par `apps/api/test/integrations-architecture.test.ts`.
- **Stockage** (migration `085`, `apps/api/src/vulnerabilites/services-surface.ts`) : un service par instance, actif, port et
  protocole (`UNIQUE NULLS NOT DISTINCT`, protocole nul admis), avec nom, produit, version, éditeur, CPE et cycle de vie ;
  liens vers les alertes qui le portent. À chaque lecture du détail d'une alerte, ses liens sont remplacés et ses services
  rangés sur l'actif qu'elle vise (hôte, sinon domaine) ; une valeur lue remplace la valeur rangée, une valeur absente ne
  l'efface pas ; un service qu'aucune alerte ne porte plus est supprimé. Une alerte dont le détail n'est pas relu garde ses
  liens (comme ses CVE). Remise à vide : avec le travail.
- **Présence** : un service n'est rendu que si son actif est présent et qu'au moins une alerte **ouverte et présente** le porte
  (vue par la dernière synchronisation complète) : seule une synchronisation complète le fait disparaître, comme le reste de
  la surface externe.
- **API** : la carte (`services`, `nombreServices` de chaque actif), la liste des actifs (même champs), la fiche d'un actif
  (`GET …/surface/actifs/{id}/machines`, `services` avec les alertes ouvertes lisibles qui les portent) et la fiche d'une
  alerte (`services` qu'elle porte) les rendent **sous les droits de lecture de l'actif** ; vingt services au plus par actif
  dans la carte et la liste (`SERVICES_PAR_ACTIF_MAX`), tous dans la fiche. Priorité inchangée (règles des lots ALH2 et ALH5).
- **Écrans** : colonne « Service » de la carte entre « IP publique » et « Alerte ouverte » : « port/protocole · service » (nom
  du service en capitales, « (+n) » s'il y en a d'autres), produit et version en dessous ; « port non communiqué » pour un
  actif en alerte sans port connu ; nombre de services connus dans les faisceaux ; le filtre cherche aussi le port (« 443 »,
  « 443/tcp ») et le nom du service, le produit, sa version ou son éditeur. Onglet « Actifs » : colonne « Services connus » ;
  fiche d'un actif : « Services exposés » ; fiche d'une alerte : « Services portés par l'alerte ». La légende, l'aide de la
  carte, l'onglet « Actifs », la fiche d'un actif et l'aide en ligne disent que seuls les services portés par une alerte sont
  connus.
- **Défaut corrigé côté Internet** : les traits d'Internet vers les branches filent à droite de la colonne « Internet » avant de
  descendre ; les libellés du typosquatting et des fuites tiennent sur trois lignes de 24 caractères au plus, coupées après un
  point, un tiret ou une espace. Au passage : les traits d'une branche vers ses lignes passent sous les noms de domaine, une
  IPv6 longue tient sur deux lignes, les en-têtes de colonnes ne chevauchent plus les libellés de la première ligne.
- **Assistant** : rien de nouveau ; aucun outil ne lit les services, le masque et les outils sont inchangés. Les champs
  nouveaux (port, protocole, nom du service, produit, version, éditeur, CPE) ne désignent ni domaine ni adresse.

### Choix de réalisation, à confirmer par le RSSI

- **Colonne séparée** plutôt que fusionnée avec l'alerte : à 1440 px, la scène passe de 1 176 à 1 460 unités (texte un peu plus
  petit, environ 11,5 px à l'écran) ; aucun chevauchement de texte mesuré (banc de rendu, noms de domaine de 30 caractères et plus).
- **Un service par ligne affiché** (le plus petit port), les autres comptés « (+n ») et listés dans la fiche de l'actif.
- **Nom du service en capitales** (« HTTPS » pour `https` du scanner), comme l'exemple du RSSI.
- **Fusion d'un port sans protocole** dans le seul service de même port dont le protocole est connu (sinon il reste à part,
  affiché « 8443 » seul) ; au rangement, la fusion n'a lieu que dans une même alerte, à l'affichage sur tout l'actif.
- **Services d'un actif portés par une alerte illisible** : rendus (droits de l'actif), sans nommer l'alerte. **Fiche d'une
  alerte lisible dont l'actif ne l'est pas** : aucun service.
- **Alerte dont l'actif n'est pas rangé** : ses services ne sont pas rangés (l'éditeur range l'actif dans la même
  synchronisation, avant l'alerte).
- **Alerte terminée** : ses services ne sont plus rendus dans la carte ni la liste ; sa fiche les montre encore.
- **Champ `resolved` d'un fragment** : non lu (hors de la liste) ; un port d'un constat résolu peut donc être montré tant que
  l'alerte est ouverte.

### Non vérifié

**Forme réelle de `json_data`** : lue sur le descriptif seulement ; sur les deux détails réels relevés, elle valait `null`. Le
lecteur est tolérant (rien n'est rangé si la forme diffère) : la colonne peut rester vide (« port non communiqué ») sur un
espace réel. Volumes réels (nombre de fragments, de services par actif) ; Docker et Node 26. Le parcours Playwright adapté n'a
pas été joué (CI seulement) ; sur une pile vierge, la carte est vide. Rendu vu sur un banc local (Chromium, clair et sombre,
1440 et 390 px, axe `wcag2a`/`wcag2aa` sans violation), pas dans la pile complète.

### Points ouverts (hors lot)

1. Vérifier sur un espace réel la forme de `json_data` (et si `data` de la liste, obsolète, porte des ports que les détails
   n'ont pas) ; demander à l'éditeur une liste des services d'un hôte.
2. Liaison au niveau du **service** (actif + port vers une machine interne), au lieu de l'actif.
3. Lire `resolved` d'un fragment pour écarter un port résolu, si le RSSI le veut.
4. Services lus aussi dans les détections de Tenable (port et protocole des constats) pour la machine interne.

## Addendum du 17/11/2026 — lot V6 : alertes décidées par la plateforme, fenêtre d'alerte critique

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration `086` (additive :
table `vulnerabilites_alertes`, trois index et son déclencheur de temps réel ; contrainte de portée de `grc_notifications`
recréée pour admettre deux types de plus, index unique partiel). Aucun appel réseau, aucun appel au modèle, aucune dépendance
nouvelle. Réalise le point 21 et la notification « sans assistant » du point 11 ; lève le point ouvert 4 de l'addendum « lot
ALH1 » et le point ouvert 1 de l'addendum « lot ALH2 » pour les CVE exposées (pas pour une alerte de l'éditeur sans CVE).

### Décision du RSSI (17/11/2026)

« Les alertes ensuite » : être alerté quand une faille devient prioritaire ; « en cas d'alerte critique zero-day, comme PHP, une
fenêtre alerte rouge en gros comme notification », avec des bandes diagonales animées (maquette validée
`docs/unification/maquettes-vulnerabilites/07-alerte-critique.png`). La plateforme décide d'une alerte, par règle ; jamais
l'assistant.

### Réalisation

- **Règles** (`packages/shared/src/alertes-vulnerabilites.ts`, fonctions pures testées en table) : niveau d'alerte d'une faille
  présente (`niveauAlerte` : P1 critique, P2 simple, rien pour P3 et P4), décision (`deciderAlerte` : créer, mettre à jour sans
  rejeu, monter, descendre, clore), motif de clôture (`motifCloture` : plus présente, traitée, sous le seuil), empreinte des
  faits, clé d'une faille (`cleAlerte` : la CVE, ou « constat:<identifiant> » pour un constat sans CVE), titre de notification
  (niveau, CVE, produit). La priorité reste celle de la grille (`calculerPriorite`, `majorerPriorite`).
- **Faits** (`apps/api/src/vulnerabilites/alertes.ts`) sur **tous** les faits connus (lot ALH5, décision A) : une faille est
  présente par un constat de Tenable présent et non traité (présence « détectée », avec les valeurs de Tenable pour ce constat),
  par une faille déclarée rattachée et non traitée (« déclarée »), ou par une exposition sur Internet (« exposée », version
  encore détectée d'une technologie ou alerte ouverte et présente de l'éditeur ; majorée si l'actif mène, par liaison
  confirmée, à une machine interne vulnérable). Sa priorité est la plus haute de ses présences. Rangés avec l'alerte : priorité
  et faits, présences, sources de l'exploitation avec leur date, nombres globaux, titre et produit ; aucun nom.
- **Déclenchement** : à la fin de chaque synchronisation reçue de Tenable ou d'AlgoLightHouse, dans sa transaction, sous un point
  de sauvegarde (un échec est journalisé et annulé seul, la synchronisation reste reçue ; l'évaluation suivante rattrape) ; après
  chaque collecte reçue de la veille, quelle que soit la source (après le recalcul des rapprochements) ; après une décision qui
  change les faits, dans une transaction propre qui suit la sienne (produit surveillé créé, modifié ou supprimé, rapprochement
  décidé ou annulé, état de suivi, liaison d'un actif à la main, décidée, déliée ou en masse, seuil de priorité). Verrou
  consultatif propre. Module désactivé : rien n'est évalué ni créé.
- **Une alerte par faille** tant qu'elle n'est pas close (index unique partiel) ; une faille revenue après clôture ouvre une
  nouvelle alerte. Journal : `vulnerabilites.alerte.ouverte`, `.niveau`, `.close`, `.prise_en_compte`,
  `vulnerabilites.alertes.evaluees` (identifiants, CVE, niveaux, motifs, nombres, déclencheur ; jamais de nom).
- **Prise en compte** : `POST /api/vulnerabilites/alertes/{id}/prise-en-compte`, `vulnerabilites:modifier`, `If-Match` sur la
  version de l'alerte ; 409 sur une alerte close ou déjà prise en compte. Lecture : `GET /api/vulnerabilites/alertes` (filtres
  état et niveau), `GET …/alertes/fenetre`, `GET …/alertes/{id}` (ETag), avec `vulnerabilites:lire`.
- **Fenêtre d'alerte critique** (`apps/web/src/vulnerabilites/FenetreAlerteCritique.tsx`), montée une fois dans la mise en page,
  pour qui lit le module, tant qu'une alerte critique est ouverte et non prise en compte : grande fenêtre rouge centrée d'après la
  maquette 07, bandes diagonales qui défilent et onde du pictogramme (classes `ac-*` de `packages/ui/src/neon-surface.css`, sans
  style en ligne ni longueur en px ou rem), toutes coupées sous `prefers-reduced-motion: reduce` et à l'impression ; pas de
  texte clignotant (contrairement à la maquette). `role="alertdialog"`, `aria-modal`, nom et description accessibles, focus
  piégé (`FocusTrap`) puis rendu (`useFocusReturn`), Échap sans effet. Au-dessus de la page sans la démonter. Contenu : niveau et
  priorité, titre, CVE et produit, présence en nombres lisibles, sources de l'exploitation, heure ; plusieurs alertes dans la
  même fenêtre, la plus récente en tête, cinq listées au plus et le reste compté. Boutons : « Pris en compte », « Plus tard » et
  « Ouvrir la fiche » avec le droit de modifier ; « Fermer pour cette session » et « Ouvrir la fiche » en lecture seule.
- **Onglet « Alertes »** (Risques > Vulnérabilités) : liste (niveau, faille, priorité et faits, présence, état, par qui et quand),
  filtres par état et par niveau, fiche ouverte par le titre ou par `?alerte=` (lien des notifications), prise en compte ; rappel
  discret en tête des écrans du module tant qu'une alerte critique est en cours. Temps réel : entité `vulnerabilites_alertes`.
- **Notifications** par le module existant (ADR 0058) : types `vulnerabilites_alerte_critique` et `vulnerabilites_alerte`
  (réglables par groupe, rôle et personne ; application par défaut, courriel si choisi et si le courriel est configuré), sans
  SMSI ni objet ; une par personne, alerte et niveau ; titre et courriel : niveau, CVE, produit et lien seulement. Listées dans
  « Mes rappels » avec un lien vers l'alerte, à qui lit encore le module.

### Choix de réalisation, à confirmer par le RSSI

- **Seuil de l'alerte simple : P2** (le RSSI ne l'a pas fixé ; option prudente). Rien pour P3 et P4.
- **Prise en compte par alerte, pour tout le monde**, réservée à `vulnerabilites:modifier` (option la plus prudente du cadrage).
  **Écart avec le point 21**, qui parle d'une prise en compte et d'une fenêtre « par faille et par personne ».
- **Destinataires** : tous les comptes actifs qui lisent le module, selon leurs réglages de notification (point ouvert 2 : pas de
  ciblage du responsable du produit). Les réglages personnels s'appliquent aussi aux alertes critiques (contrairement aux
  alertes de sécurité de l'ADR 0074) ; la fenêtre, elle, ne dépend d'aucun réglage.
- **Plafond** : vingt alertes simples notifiées par évaluation (les critiques le sont toutes) ; au-delà, elles sont ouvertes et
  listées sans notification (« notifiée : non »), pour ne pas inonder les personnes au premier passage sur un grand parc.
- **Montée et descente** : une alerte simple qui devient critique est notifiée une fois de plus et sa prise en compte éventuelle
  est annulée (la fenêtre doit paraître) ; une alerte critique qui redescend en P2 reste ouverte en alerte simple, sans
  notification, avec sa prise en compte.
- **« Plus tard », « Fermer pour cette session » et « Ouvrir la fiche »** masquent la fenêtre dans l'onglet jusqu'à la fin de la
  session (mémoire de l'onglet, effacée à la déconnexion) ou jusqu'à une nouvelle montée en critique ; un autre onglet la
  remontre.
- **Nombres** : machines et actifs exposés que la personne lit, et un drapeau sans nombre pour les autres (comme le lot ALH5) ;
  jamais de total global, même si la mention « dont n que vous pouvez lire » du cadrage pouvait le laisser entendre.
- **Faille** : la CVE ; un constat de Tenable avec plusieurs CVE donne une alerte par CVE (priorité de la CVE avec les valeurs de
  Tenable pour ce constat) ; un constat sans CVE a sa propre alerte (P2 au plus). Une alerte d'AlgoLightHouse sans CVE n'en
  donne aucune (pas de priorité).
- **Titre** : nom du catalogue KEV, sinon nom du contrôle de Tenable, sinon éditeur et produit déclaré ; **produit** : celui du
  catalogue KEV, sinon de NVD, sinon le nom du produit surveillé (sans sa version).
- **Évaluation globale** à chaque déclencheur (toutes les failles présentes) ; relier un produit à une machine ou changer un
  périmètre ne la déclenche pas (seuls des nombres changeraient ; ceux qu'on lit sont recalculés à chaque lecture).
- **« Mes rappels »** : la route des rappels est réservée à qui lit un module métier ; une personne qui ne lit que le module
  Vulnérabilités reçoit la notification (et le courriel si elle l'a choisi) mais ne la voit pas dans « Mes rappels » ; elle a la
  fenêtre et l'onglet « Alertes ». Limite du module de notifications, laissée telle quelle (pas de contournement).

### Contradictions relevées avec le cadrage antérieur (non tranchées)

- Point 21 : fenêtre « pour les personnes qui ont le droit de lire le module **et la faille** » et prise en compte « par
  personne » ; le lot suit le cadrage du 17/11/2026 (existence et priorité communes, lot ALH5 ; prise en compte par alerte).
- Point 11 et V6 : « l'assistant priorise et alerte », « ronde sur événement » : non réalisé ici (la plateforme alerte sans
  l'assistant) ; la ronde sur événement reste à faire.
- Point ouvert 12 : la fenêtre ne s'ouvre qu'au plus haut niveau (P1 : exploitée et présente) ; « exploitée, produit à
  confirmer » (P2 de la grille) n'ouvre **aucune** alerte, puisque la faille n'est pas présente.
- Point ouvert 11 (zero-day) : l'alerte critique vaut pour toute faille dont l'exploitation est avérée et présente (réponse
  proposée), sans distinguer les failles sans correctif publié.

### Non vérifié

Aucune donnée réelle (tests sur données fictives) ; durée de l'évaluation globale sur un parc réel (tous les constats présents,
toutes les failles déclarées et toutes les expositions à chaque déclencheur, dans la transaction d'une synchronisation) ; envoi
réel d'un courriel ; plusieurs onglets ouverts ; Docker et Node 26. Rendu vu sur un banc local (Chromium, clair et sombre, 1440
et 390 px, mouvement normal et réduit, axe `wcag2a`/`wcag2aa` sans violation, CSP stricte, focus piégé et rendu, Échap sans
effet), pas dans la pile complète. Le parcours Playwright (onglet « Alertes » sur une pile vierge, aucune fenêtre) n'a pas été
joué (CI seulement) : une pile de test n'a aucune faille présente, la fenêtre n'y est jamais affichée.

### Points ouverts (hors lot)

1. **Niveau d'alerte 1 à 4 et radar** (point 18, maquettes du poste de commandement) : non réalisés ; la fenêtre dit « priorité
   P1 » et non « niveau 4 sur 4 ».
2. Confirmer le seuil P2, la prise en compte par alerte, le plafond de notifications et les destinataires (responsable du
   produit, point ouvert 2).
3. **Ronde de l'assistant sur événement** quand une alerte critique s'ouvre (point 11).
4. Alerte sur une alerte **critique d'AlgoLightHouse sans CVE** (criticité de l'éditeur), si le RSSI le veut.
5. Synthèse périodique des alertes simples (au lieu du plafond), si le volume réel l'exige.
6. Visibilité dans « Mes rappels » pour une personne qui ne lit que le module Vulnérabilités (route des rappels).

## Addendum du 18/11/2026 — lot V6b : réglages des alertes

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Aucune migration (le motif
de clôture `sous_le_seuil` existant est réutilisé, la clé du résumé tient dans `due_key`), aucun appel réseau, aucune dépendance
nouvelle, aucun rôle ni droit nouveau. Remplace, dans l'addendum « lot V6 », les choix « seuil de l'alerte simple : P2 »,
« prise en compte réservée à `vulnerabilites:modifier` » et « plafond de vingt alertes simples notifiées », et lève les points
ouverts 2 (seuil, prise en compte, plafond) et 5 (synthèse des alertes simples) de cet addendum ; les destinataires restent
inchangés (point ouvert 2, responsable du produit, toujours ouvert).

### Décisions du RSSI (18/11/2026)

| N° | Question | Décision |
| --- | --- | --- |
| A | Seuil des alertes | « P1 et P2 exploitable sur les asset qui sont exposé directement sur internet ». Alerte **critique** inchangée (faille présente en P1, fenêtre rouge). Alerte **simple** : seulement une faille en P2 à la fois **exploitable** au sens de la grille et présente sur un actif **exposé directement sur Internet** (présence « exposée » du lot ALH2). Une faille P2 présente seulement sur des machines internes n'ouvre plus d'alerte simple ; les alertes simples ouvertes qui ne satisfont plus la règle se closent d'elles-mêmes, sans migration de données. Rien pour P3 et P4 |
| B | Qui prend une alerte en compte | La prise en compte reste « une fois pour tous », tracée, mais réservée au **seul rôle « RSSI »** de la plateforme. Toute autre personne, même avec `vulnerabilites:modifier`, ne peut que masquer la fenêtre pour sa session |
| C | Notifications | Chaque alerte critique garde sa notification individuelle. Les alertes simples ouvertes au cours d'une même évaluation donnent **une seule** notification de résumé (« n nouvelles alertes », lien vers l'onglet « Alertes » filtré) ; le plafond de vingt disparaît ; aucune quand n vaut 0. Aucun nom de machine, de domaine, d'adresse ni de périmètre. Réglages par personne respectés ; le type « Vulnérabilités : alerte » devient celui du résumé |
| D | Points du lot ALH5 et suite | Liaison en masse : les deux modes (un pour un, tous vers une machine) sont **confirmés** (point ouvert 1 de l'addendum « lot ALH5 », interprétation de la décision C, levé pour les modes). Majoration de priorité : reste **limitée à la surface externe**, confirmé (point ouvert 2 de l'addendum « lot ALH5 » : pas de majoration de la CVE « globale » ni des failles de machine). Exception d'audit `picomatch` : réexamen le 25/11/2026 (consigné à l'ADR 0063, au CHANGELOG et dans `pnpm-workspace.yaml`). Prochain chantier décidé : **écrans du poste de commandement**. Le RSSI indique que l'interface web de l'éditeur AlgoLightHouse montre les ports ouverts : la limite « seuls les services portés par une alerte sont connus » (lot ALH6) tient au descriptif de l'API ; un nouveau relevé est attendu (point ouvert) |

### Réalisation

- **A — seuil** (`packages/shared/src/alertes-vulnerabilites.ts`) : `niveauAlerte` reçoit la priorité de la faille, un booléen
  `exploitable` et un booléen `exposee` : critique en P1 ; simple en P2 si exploitable **et** exposée ; sinon rien. La notion
  d'« exploitable » est celle de la grille (`SOURCES_EXPLOITABLE` de `priorite-vulnerabilites.ts` : `exploitAvailable` de
  Tenable, preuve de concept selon le CERT Santé, `has_poc` d'AlgoLightHouse), sans nouvelle notion. L'évaluation
  (`apps/api/src/vulnerabilites/alertes.ts`) tient, par faille, si au moins une de ses présences **non traitées** porte une
  source exploitable, et si elle a la présence « exposée » (version encore détectée d'une technologie ou alerte ouverte et
  présente de l'éditeur, comme au lot V6). Une alerte simple (ou critique redescendue en P2) qui ne satisfait plus la règle
  est **close** avec le motif existant `sous_le_seuil`, dont le libellé devient « Sous le seuil d'alerte : ni P1, ni P2
  exploitable sur un actif exposé directement sur Internet (priorité redescendue, ou faille non exploitable ou non
  exposée) ». Une clôture ne notifie personne. Un constat de Tenable sans CVE n'est jamais exposé : il n'ouvre plus d'alerte.
- **B — prise en compte** : rôle prédéfini `rssi` (`SYSTEM_ROLES`, nom « RSSI », `ROLE_PRISE_EN_COMPTE_ALERTE`), tenu
  directement ou par un groupe (`loadGrants`, lu à chaque appel), sans portée par modules qui écarterait `vulnerabilites`. La
  route `POST /api/vulnerabilites/alertes/{id}/prise-en-compte` garde `vulnerabilites:lire` comme garde de route (module actif,
  session, CSRF) ; le service répond **403** « Seul le RSSI peut prendre en compte une alerte. » à tout autre compte, avant
  toute lecture de l'alerte, y compris avec `vulnerabilites:modifier`, `vulnerabilites:administrer` ou le rôle
  **Administrateur**. `peutPrendreEnCompte` de la fenêtre et, nouveau, de la liste des alertes est calculé de même par le
  serveur ; la fenêtre et la fiche de l'onglet « Alertes » n'offrent « Pris en compte » qu'au RSSI ; toute autre personne a
  « Fermer pour cette session » et « Ouvrir la fiche ». La fenêtre, la fiche, l'en-tête de l'onglet et l'aide disent « Seul le
  RSSI peut prendre en compte une alerte ».
- **C — notifications** : une notification par alerte critique (création ou montée), clé `<alerte>:critique`, inchangée. Les
  alertes simples **créées** par l'évaluation donnent un seul résumé par personne, type `vulnerabilites_alerte`, clé
  `resume:<identifiant aléatoire de l'évaluation>`, titre « Vulnérabilités : n nouvelles alertes » (« 1 nouvelle alerte »),
  message sans CVE ni nom ; aucun résumé quand n vaut 0 ; plus aucune notification individuelle d'alerte simple. Chaque
  alerte du résumé est marquée notifiée. Lien du résumé, dans « Mes rappels » et dans le courriel :
  `/vulnerabilites/alertes?niveau=simple&etat=ouverte` ; l'onglet « Alertes » reprend ces filtres de l'adresse. Les
  réglages par groupe, rôle et personne s'appliquent par la diffusion existante. La mention « plafond atteint » de la fiche est
  retirée.

### Choix de réalisation, à confirmer par le RSSI

- **« Directement »** : seule la présence « exposée » (actif vu par AlgoLightHouse) compte ; une machine interne reliée à un
  actif exposé (lot ALH3) ne rend pas la faille exposée.
- **P2 et exploitable jugés sur la faille** (CVE), et non présence par présence : la faille est en P2 (la plus haute de ses
  présences, majoration du lot ALH5 comprise), elle est exposée, et une source dit qu'elle est exploitable sur l'une de ses
  présences non traitées. Exemple : un `exploitAvailable` de Tenable sur une machine interne rend exploitable la même CVE
  exposée sur Internet (le code d'exploitation vise la faille, pas la machine).
- **Motif de clôture** : `sous_le_seuil` réutilisé (libellé précisé) plutôt qu'un motif nouveau, pour éviter une migration.
- **Prise en compte des alertes simples** : réservée au RSSI aussi (même règle que les critiques).
- **Rôle tenu par un groupe** : vaut comme le rôle direct.
- **Montée d'une alerte simple en critique** : toujours notifiée individuellement (alerte critique) ; une alerte critique
  redescendue en P2 exploitable exposée reste ouverte en alerte simple, sans notification ni résumé.

### Point à trancher

- **Aucun compte RSSI** : le compte créé à l'installation n'a que le rôle « Administrateur », qui ne permet pas la prise en
  compte. Sur une plateforme sans compte qui tienne le rôle « RSSI », **aucune alerte ne peut être prise en compte** et la
  fenêtre rouge réapparaît à chaque connexion pour tous. Rien ne le contourne ; un administrateur attribue le rôle dans
  l'administration des accès (note de mise à jour du CHANGELOG).

### Non vérifié

Aucune donnée réelle (tests sur données fictives) ; volume réel des alertes simples et des résumés ; envoi réel d'un courriel ;
Docker et Node 26. Le parcours Playwright adapté (administrateur sans prise en compte, filtres repris du lien du résumé) n'a
pas été joué (CI seulement) ; sur une pile vierge, aucune alerte n'existe.

### Points ouverts (hors lot)

1. Nouveau relevé de l'API d'AlgoLightHouse : l'interface web de l'éditeur montre les ports ouverts ; l'API n'en documente pas
   la liste (lot ALH6). À relever pour lever la limite « seuls les services portés par une alerte sont connus ».
2. Écrans du poste de commandement (niveau d'alerte 1 à 4, radar) : prochain chantier.
3. Destinataires des notifications (responsable du produit, point ouvert 2 de l'addendum « lot V6 ») : inchangés.

## Addendum du 18/11/2026 — lot PC1 : « Vue d'ensemble », poste de commandement

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucun stockage nouveau, aucun appel réseau nouveau, aucune dépendance nouvelle. Réalise une partie du point 18 (radar et
niveau d'alerte) et de V8 et V9 ; lève le point ouvert 1 de l'addendum « lot V6 » et le point ouvert 2 de l'addendum
« lot V6b » pour l'écran d'accueil.

### Demande du RSSI

« Pour le design du module, je veux qu'il soit dans le même style que la page de maintenance / mise à jour. » ; « Le radar doit
avoir de vrais points basés sur les vulnérabilités remontées. Ça doit être l'idée d'un centre de commandement de l'armée. Une
supervision militaire. » (15/11/2026). Chantier décidé le 18/11/2026 (décision D de l'addendum « lot V6b ») ; maquette validée
`docs/unification/maquettes-vulnerabilites/01-vue.png`.

### Réalisation

- **Écran** `apps/web/src/vulnerabilites/VueEnsemble.tsx`, premier onglet du module (`/vulnerabilites/vue`) ; `/vulnerabilites`
  et le lien du menu y mènent désormais. Les autres onglets sont inchangés. Langage visuel de la page de mise à jour
  (`docker/maintenance` : étiquettes en capitales espacées, chiffres à chasse fixe, liseré de couleur, angles dissymétriques,
  écran cerné de crochets) porté sur les jetons de la charte dans `packages/ui/src/neon-commandement.css`, en clair et en
  sombre, sans style en ligne ni longueur en px ou rem (ADR 0006).
- **Niveau d'alerte** (`niveauAlerteGlobal`, `packages/shared/src/vue-ensemble-vulnerabilites.ts`, testé en table) : 4
  (Maximale), 3 (Alerte), 2 (Vigilance), 1 (Veille), avec une phrase d'explication et la règle écrite sous le niveau.
- **Tuiles** : exploitées et présentes (vers les alertes critiques), à traiter en P1 et en P2 (vers « Failles détectées »
  filtrée par priorité), produits à confirmer (vers le registre des produits), corrigées ce mois (vers « Failles détectées »
  filtrée sur « Corrigée »). « Failles détectées » reprend désormais ses filtres de l'adresse.
- **Radar « Situation tactique »** (SVG ; mise en page pure `apps/web/src/vulnerabilites/radar.ts`, testée) : chaque point est
  une faille suivie ; anneau = priorité (P1 au centre, anneaux nommés) ; secteur = famille du produit surveillé rapproché
  (rattaché, confirmé ou proposé), sinon « Non classé » (sept secteurs égaux, aucune nomenclature nouvelle) ; taille = machines
  et actifs exposés que la personne lit ; halo = exploitation avérée ; cercle vide = produit à confirmer. Emplacements fixes
  par case (secteur × anneau), séparés de deux rayons maximaux ; une faille prend l'emplacement désigné par une empreinte de sa
  clé (sonde linéaire), de la plus prioritaire à la moins prioritaire : même faille, même place tant que sa case ne change pas.
  Au-delà de la capacité d'une case (5 en P1, 14 en P2, 24 en P3, 20 en P4 par secteur), les plus prioritaires restent des
  points et les autres forment une **pastille chiffrée** (qui compte aussi les failles non rendues par la route) ; un clic
  filtre le tableau sur la case. Six étiquettes au plus, en marge du disque, reliées au point, sans chevauchement entre elles
  ni avec les noms des secteurs. Balayage tournant décoratif. Clavier : un seul arrêt de tabulation, flèches, Début, Fin,
  Entrée ; chaque point a un nom lisible (priorité, CVE, titre, secteur, faits, nombres lisibles, EPSS).
- **Clic sur un point ou une ligne** : fiche existante du constat de Tenable ou de la faille déclarée si la personne lit au moins
  une machine touchée ; sinon la veille, cherchée sur la CVE (`?q=`) ; un constat sans CVE illisible montre un court résumé.
- **Cible prioritaire** (la première faille dans l'ordre commun), **journal** (dernières collectes de la veille,
  synchronisations de Tenable et d'AlgoLightHouse, alertes ouvertes et closes, sans texte d'erreur), tableau **« Cibles par
  priorité »** (mêmes failles que le radar, filtres « Toutes / Exploitées / Détectées / À confirmer », responsable du produit
  lu dans le registre, « Tout voir »), **capteurs** (sources de veille et connecteurs en deux listes, état et dernière collecte
  réussie, lus par les routes existantes) et **bandeau** quand une alerte critique est en cours (liste des alertes du lot V6 ;
  le rappel discret du lot V6 n'est plus affiché sur cet écran).
- **Route** `GET /api/vulnerabilites/vue-ensemble` (`vulnerabilites:lire`, `apps/api/src/vulnerabilites/vue-ensemble.ts`) :
  lecture seule, aucune entrée de journal. Elle réutilise le calcul de l'évaluation des alertes
  (`AlertesVulnerabilites.situationGlobale`, faits sur tous les faits connus, majoration du lot ALH5 comprise), complété par
  les rapprochements proposés, sans effet sur les alertes. **Nombre de requêtes fixe**, aucune par faille : 18 au plus
  (propositions 1 ; réglage 1, constats 1, failles déclarées 1, expositions 2, majoration 4 au plus, faits des sources 3,
  titres 1 ; corrigées 1 ; machines lisibles 1 ; actifs lisibles 2 ; journal 1). **Bornes** : 40 failles rendues par case
  secteur × priorité (1 120 au plus), totaux de chaque case toujours rendus ; 12 entrées de journal.
- **Mesure** (PostgreSQL de test local, données fictives : 150 machines, 2 000 constats, 10 000 CVE, 16 000 détections) :
  environ 1,1 s par lecture, 80 à 90 Kio de réponse, pour un administrateur comme pour un lecteur ; l'écran se relit toutes les
  minutes.

### Règle du niveau d'alerte, à confirmer par le RSSI

4 (Maximale) : au moins une faille au seuil d'alerte critique, c'est-à-dire présente en P1 ; 3 (Alerte) : sinon, au moins une
faille au seuil d'alerte simple (P2 exploitable sur un actif exposé directement sur Internet, V6b) ; 2 (Vigilance) : sinon, au
moins une faille présente en P2, ou une faille à exploitation avérée dont le produit reste à confirmer ; 1 (Veille) : sinon.

### Choix de réalisation, à confirmer par le RSSI

- **Niveau calculé sur les faits du moment**, par les mêmes règles que les alertes (`niveauAlerte`), et non sur les alertes
  rangées : il ne dépend ni d'une évaluation en retard ni d'une prise en compte. Une alerte prise en compte laisse donc le
  niveau à 4 tant que la faille est présente en P1.
- **Faille suivie** : une CVE (ou un constat de Tenable sans CVE) qui a au moins une présence non traitée, ou un rapprochement
  proposé ; une faille dont tous les objets suivis sont corrigés, en risque accepté ou non concernés n'apparaît plus.
- **Ordre commun** des failles (`comparerCibles`) : priorité, exploitation avérée, présence avant « à confirmer », exploitable,
  gravité, score EPSS, clé ; aucun nombre lié aux droits n'y entre.
- **Nombres globaux de failles** (niveau, tuiles, secteurs, cases, « corrigées ce mois ») : les mêmes pour tout le monde,
  comme la priorité (lot ALH5) ; seuls les nombres de machines et d'actifs sont limités à ce que la personne lit, avec un
  drapeau sans nombre pour le reste. Les titres des failles suivent la règle des alertes (catalogue KEV, sinon nom du contrôle
  de Tenable, sinon produit déclaré).
- **« À traiter (P1 et P2) »** compte les failles présentes et celles à confirmer ; **« Produits à confirmer »** compte les failles
  dont un rapprochement est proposé, avec le nombre de produits ; **« Corrigées ce mois »** compte les objets suivis passés à
  « Corrigée » depuis le premier jour du mois (Europe/Paris) et encore dans cet état.
- **État** d'une faille dans le tableau : le moins avancé de ses objets suivis encore ouverts.
- **Responsable** : celui du produit surveillé rapproché (le premier par identifiant s'il y en a plusieurs).
- **Ordre clavier du radar** : par priorité, puis par secteur ; un seul arrêt de tabulation (navigation par flèches).

### Écarts à la maquette

- **Deux colonnes au lieu de trois** sur grand écran : niveau, tuiles et cible prioritaire à gauche ; radar, journal et
  secteurs à droite. Dans la mise en page de l'application (menu latéral), la colonne centrale de la maquette laissait au radar
  moins de 500 px : textes illisibles. Une colonne en dessous de 1 200 px environ ; sur téléphone, le radar garde une largeur
  lisible et défile dans son cadre.
- **Sept secteurs** au lieu de six : « Non classé » s'ajoute aux six familles. Sur un parc lu surtout par Tenable, la plupart
  des failles n'ont pas de produit rapproché et tombent dans ce secteur, regroupées en pastilles.
- **Étiquettes en marge** du disque, reliées par un trait, au lieu d'être posées près du point : près du centre, elles
  couvraient les autres points ; elles disent « n lisibles · EPSS x » (nombres lisibles seulement).
- **Pastilles chiffrées** de regroupement : absentes de la maquette (23 failles), nécessaires à 10 000.
- **Graduations sans chiffres de cap** (030, 060…), décoratives et sans sens ; pas d'heure de la maquette mais « calculée le ».
- Titre de page « Vue d'ensemble » (onglet) au lieu de « Surveillance des vulnérabilités » ; pas de barre de recherche commune
  (point 15, non réalisé) ; pas de cran clignotant (la maquette fait clignoter le dernier cran : ici, seul le cran atteint
  pulse doucement, sans texte clignotant, coupé par le mouvement réduit).
- Capteurs : sources de veille et connecteurs en **deux listes** (décision du RSSI), libellés des sources ceux de l'écran
  « Veille ».
- Journal : pas de prévision « nouvel essai à 07:06 », pas de comptage « 1 ajout » par source (non rangés tels quels).

### Non vérifié

Aucune donnée réelle. Rendu vu sur un **banc local** (Vite, données fictives : 320 failles sur les quatre priorités, 45 % sans
produit rapproché ; Chromium, clair et sombre, 1440, 1024 et 390 px ; axe `wcag2a`/`wcag2aa` sans violation ; aucun
chevauchement de texte dans le radar ; aucun débordement de page ; clavier et pastille essayés), pas dans la pile complète ;
la CSP n'a pas été vérifiée sur le banc (serveur de développement), seulement par les tests de l'interface (aucun attribut
`style` sur le balisage propre à l'écran) ; le parcours Playwright n'a pas été joué (CI seulement) et ne voit qu'un radar vide
(aucune faille sur une pile vierge). Durée sur un parc réel et sous l'agent de charge du RSSI ; Docker et Node 26.

### Points ouverts (hors lot)

1. **Confirmer la règle du niveau d'alerte** et les choix ci-dessus.
2. **Vue « par machine »** avec icônes de PC et frontières de rôles (point 16, maquettes 04 et 04b).
3. **Vue par périmètre** front / back / base (point 17, maquette 05).
4. **Fiche de faille illustrée** : vecteur d'attaque traduit avec icônes et schéma (point 19, maquette 02).
5. **Marques zero-day** sur les machines et les failles (point 16, V16 ; définition du zero-day, point ouvert 11).
6. Barre de recherche commune au module (point 15).
7. Durée de la lecture sur un très grand parc : le calcul global est refait à chaque lecture (environ 1 s pour 10 000 CVE) ;
   le garder en mémoire entre deux évaluations si l'agent de charge le montre nécessaire.

## Addendum du 18/11/2026 — lot PC2 : écran « Machines », présentation « Parc »

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucun appel réseau nouveau, aucune dépendance nouvelle, rien de nouveau chez l'assistant. Réalise la vue « par machine » du
point 16 et de V11, la part « front, back, base » de V12 pour l'écran « Machines » et les marques de V16 ; lève les points
ouverts 2 et 5 de l'addendum « lot PC1 » (sous réserve de la définition du zero-day ci-dessous).

### Demandes du RSSI (15 et 16/11/2026)

« Une vue par machine pour voir le nombre de failles (critique etc). L'assistant classe par machine plus critique. Une vue où
j'indique les serveurs front, bdd, back applicative. » ; « Pour la vue machine, j'imagine plus des vraies icônes de pc plutôt
que des lignes et séparation. » ; « Il faut prévoir en grand écran pour en voir plus. En réduit, si trop de machines, pour
afficher les plus critiques/prioritaires. Il manque aussi cette séparation front du back. » ; « Les barres en diagonale des
barres de séparation rouge et violet doivent être animées. » ; « Faille zero day : un petit warning sur la machine. Une icône
spéciale sur les vulnérabilités exploitables aussi. » Maquettes validées `04-machines.png` et `04b-machines-grand-ecran.png`.

### Réalisation

- **Écran « Machines »** (`apps/web/src/vulnerabilites/Machines.tsx`) : bascule « Liste » (l'existant) ou « Parc »
  (`ParcMachines.tsx`), mémorisée dans les **préférences de la personne** (`Preferences.vulnerabilitesMachines`, déjà rangées
  en base avec le compte, aucune colonne nouvelle), ainsi que l'échelle du parc. Filtres conservés (nom, rôle, périmètre) ;
  l'affectation du rôle et du périmètre reste dans la liste (cases à cocher).
- **Tuile** : bouton, une par machine lisible ; icône d'ordinateur selon le **rôle** (poste avec un globe pour le front,
  serveur en baie pour le back applicatif, cylindre pour la base de données, poste avec un point d'interrogation sans rôle :
  seule la donnée de rôle permet de choisir l'icône, Tenable ne dit pas « serveur » ou « poste ») ; nom ; **rang** (numéro) ;
  failles présentes **critiques, élevées, moyennes, faibles** (compteurs existants) ; **priorité la plus haute** en couleur et
  en texte (P1 à P4, « Aucune » sans faille présente). Nom accessible complet, par exemple « srv-web-03 : rang 3 sur 150, front,
  2 critiques, priorité P1, zero-day, exploitation avérée » ; clic ou Entrée : fiche existante de la machine.
- **Zones** « Front », « Back applicatif », « Base de données » côte à côte, puis « Rôle non indiqué » en dessous ; dans chaque
  zone, l'ordre du rang (la plus critique d'abord). **Murs** entre les zones, d'après la maquette : rouge entre le front et le
  back, violet entre le back et les bases ; bandes diagonales qui défilent (une période par seconde, 1,6 s pour le violet),
  coupées par `prefers-reduced-motion: reduce` et à l'impression ; nom de la frontière lisible. Parc étroit (requête de
  conteneur) : zones empilées, murs horizontaux.
- **Marques** (tuiles, colonne « Priorité et marques » de la liste, légende) : triangle **« Zero-day : exploitation avérée »**
  quand la machine porte une faille **présente** (constat de Tenable présent ou faille déclarée, non traités) **dont
  l'exploitation est avérée** (catalogue KEV, alerte du CERT-FR, fiche du CERT Santé, AlgoLightHouse) : c'est la définition
  du lot V6, c'est-à-dire une faille P1 de la grille ; éclair **« Exploitable »** quand elle porte une faille présente pour
  laquelle une source dit qu'un code d'exploitation existe (`SOURCES_EXPLOITABLE` de la grille : Tenable, preuve de concept du
  CERT Santé, AlgoLightHouse) **sans exploitation avérée**. La marque zero-day concorde avec le compteur existant
  `exploitationAveree` (test d'API).
- **Échelle** : « Réduit » par défaut (les 5 plus prioritaires de chaque zone, 8 pour « Rôle non indiqué », puis une tuile « et
  n autres : tout montrer » qui déplie la zone et devient « Replier ») ; « Grand écran » : toutes les machines reçues, tuiles
  denses, zones de rôle élargies selon leur nombre de tuiles (classe de poids 1 à 4, sans style en ligne). Au-delà de la borne
  de la route, une tuile « et n autres : voir la liste » ouvre la liste filtrée sur ce rôle.
- **Route** `GET /api/vulnerabilites/machines/parc` (`vulnerabilites:lire`, filtres `q`, `role`, `perimetre`), lecture seule,
  aucune entrée de journal : quatre zones toujours rendues, chacune avec son total, son nombre de machines « zero-day » et au
  plus **250 machines** (les plus prioritaires) ; `tronquee` signale une zone bornée. **Nombre de requêtes fixe**, aucune par
  machine : machines lisibles et leurs compteurs 2, réglage 1, failles présentes des machines 9 (constats 1, failles déclarées
  1, CVE des constats 1, faits des sources 3 + 3) ; **12 au plus**, quel que soit le parc. Le calcul des failles présentes par
  machine (`faillesDesMachines`, `apps/api/src/vulnerabilites/failles.ts`) est celui qui servait déjà à la majoration du lot
  ALH5 (`machinesVulnerables` l'appelle désormais, mêmes requêtes). `GET /api/vulnerabilites/machines` rend aussi les marques
  des machines de la page (mêmes 9 requêtes, sur 25 machines).
- **Droits** : seules les machines que la personne lit sont listées ou comptées (périmètre effectif du lot V4d) ; aucun total,
  nom ni adresse d'une machine illisible, pas même un drapeau ; priorité et marques calculées sur tous les faits connus, les
  mêmes pour tout le monde (lot ALH5), sans majoration par la surface externe ; rang inchangé (parmi les machines lisibles,
  comme la liste).
- **Assistant** : rien de branché. Le rang affiché est celui de la plateforme (point 16), déjà remis à l'assistant par
  `machines_prioritaires` sous forme de repères.
- Fonctions pures `repartirParc`, `visiblesZone`, `marquesMachine` (`packages/shared/src/parc-machines.ts`) et `urlParc`,
  `nomAccessibleMachine`, `poidsZones` (`apps/web/src/vulnerabilites/parc.ts`), testées ; feuille
  `packages/ui/src/neon-parc.css` (jetons de la charte, clair et sombre, aucune longueur en px ni en rem).

### Définition du marqueur zero-day, à confirmer par le RSSI

Le marqueur dit « exploitation avérée » d'une faille **présente** sur la machine, comme l'alerte critique du lot V6 (point
ouvert 11, réponse proposée appliquée). Il ne distingue pas les failles **sans correctif publié** : si le RSSI réserve
« zero-day » à celles-là, il faudra une source qui le dise (mention « Un correctif existe : Non » du CERT Santé, date de
correctif de Tenable), à trancher.

### Choix de réalisation, à confirmer par le RSSI

- **Présentation par défaut : « Liste »** (l'existant), « Parc » sur choix de la personne, mémorisé ; échelle « Réduit » par
  défaut.
- **Nombres du mode réduit** : 5 par zone de rôle, 8 pour « Rôle non indiqué » (comme la maquette) ; **borne de la route** :
  250 par zone.
- **Exploitable** : seulement pour une faille sans exploitation avérée (point 16 : « sans exploitation observée ») ; une
  machine peut porter les deux marques si deux failles différentes les justifient.
- **Priorité de la machine** : la plus haute de ses failles présentes non traitées (constats et failles déclarées), sans la
  majoration par la surface externe (lot ALH5 : jamais appliquée aux failles des machines).
- **Affectation** : seulement en présentation « Liste » ; la tuile ouvre la fiche, sans case à cocher.
- **Zone « Rôle non indiqué »** : nom demandé par la consigne, au lieu de « Machines sans rôle » de la maquette.

### Écarts à la maquette

- **Murs** : la maquette en compte deux (rouge front · back, violet back · bases) ; ils sont repris tels quels. La consigne
  du lot parlait d'un mur rouge « entre Internet et le front » et d'un mur violet « entre le front et le back » : la maquette a
  été suivie, à trancher si un mur de plus est voulu devant le front.
- **Pas de bandeau de l'assistant** (« Lecture de l'assistant · classement des machines », « Proposer les actions ») : rien
  n'est branché chez l'assistant dans ce lot.
- **Pas de bascule « Par faille / Par machine »** dans l'écran (elle reste dans « Failles détectées ») ni de puces « Exploitées
  seulement », « Avec critique » : les filtres existants (nom, rôle, périmètre) sont conservés tels quels.
- **Pas de nom d'application** sous le nom de la machine (« Portail patient ») : la donnée n'existe pas ; pas de choix
  « Front / Back / BDD » sur les tuiles sans rôle (l'affectation se fait dans la liste).
- **Quatre chiffres de gravité** sur chaque tuile (la maquette n'en montre que deux), le zéro grisé, et un libellé de priorité
  P1 à P4 (absent de la maquette, exigé : jamais la couleur seule).
- **Marque zero-day sans clignotement** : une lueur douce, coupée par le mouvement réduit (la maquette fait clignoter le
  triangle).
- **« Grand écran »** : tout le parc en tuiles denses sur toute la largeur de la zone de contenu, menu latéral compris ; pas de
  plein écran du navigateur (la fiche d'une machine, fenêtre posée sur la page, n'y serait plus visible). À 1 440 px avec le
  menu, trois à quatre tuiles par ligne et par zone, contre neuf dans la maquette `04b` (relevée à 2 560 px sans menu).
- Titre de zone « 1re ligne · exposée », « 2e ligne », « 3e ligne », « À classer » repris ; en-tête de zone : nombre de
  machines lisibles et nombre « avec une exploitation avérée » (au lieu de « n critiques »).

### Non vérifié

Aucune donnée réelle. Rendu vu sur un **banc local** (Vite, composants de l'écran avec 150 machines fictives : 38 front, 66
back, 34 bases, 12 sans rôle ; Chromium, clair et sombre, 1 440 et 390 px, plus 768, 1 024 et 2 560 px ; réduit, grand écran
et liste ; axe `wcag2a`/`wcag2aa` sans violation ; aucun chevauchement de texte ni débordement de page ; clavier, fiche,
« et n autres » et animation des murs essayés, animation coupée sous mouvement réduit), pas dans la pile complète ; la CSP n'a
pas été vérifiée sur le banc, seulement par les tests de l'interface (aucun attribut `style` sur le balisage propre à
l'écran). Le parcours Playwright adapté n'a pas été joué (CI seulement) et ne voit qu'un parc vide. Durée de la route sur un
parc réel (12 requêtes, toutes les machines lisibles et leurs failles présentes en mémoire) ; Docker et Node 26.

### Points ouverts (hors lot)

1. **Définition du zero-day** (ci-dessus) et mur supplémentaire devant le front.
2. **Vue par périmètre** front / back / base (point 17, maquette 05).
3. **Fiche de faille illustrée** : vecteur d'attaque traduit avec icônes et schéma (point 19, maquette 02).
4. **Liens front → back → base entre machines** : aucune source ne les fournit (point ouvert 5).
5. Bandeau de l'assistant sur l'écran (classement commenté et « Proposer les actions »), si le RSSI le veut.
6. Marques zero-day et exploitable sur les **failles** elles-mêmes (listes « Failles détectées », radar) : seules les machines
   les portent dans ce lot.

## Addendum du 18/11/2026 — lot PC3 : onglet « Périmètres »

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucun stockage nouveau, aucun appel réseau nouveau, aucune dépendance nouvelle, rien de nouveau chez l'assistant. Réalise le
point 17 et la part « par périmètre » de V12 ; lève le point ouvert 3 de l'addendum « lot PC1 » et le point ouvert 2 de
l'addendum « lot PC2 ».

### Demande du RSSI (15/11/2026)

« Et par périmètre une vue où sur un périmètre on voit les machines au global ou […] en front reliées, séparées à celles en
back. » Maquette validée `05-perimetre.png`.

### Réalisation

- **Onglet** « Périmètres » du module, après « Machines » (`/vulnerabilites/perimetres`, `apps/web/src/vulnerabilites/Perimetres.tsx`).
- **Liste** : une carte par périmètre que la personne lit (bouton, nom accessible complet) : nom, machines lues, priorité la plus
  haute de leurs failles présentes (couleur et texte P1 à P4, « Aucune »), failles présentes critiques, élevées, moyennes et
  faibles, machines marquées « zero-day » et « exploitable » (marques du lot PC2, avec leur nombre), actifs exposés sur Internet
  rattachés (actifs présents dont le périmètre AlgoLightHouse est relié au périmètre). Tri du plus critique au moins critique
  (`comparerPerimetres`, paquet partagé) : priorité, machines zero-day, failles critiques, machines exploitables, failles
  élevées, moyennes, faibles, actifs exposés, machines, puis nom. Carte **« Sans périmètre »** pour qui a
  `vulnerabilites:administrer` seulement (machines sans périmètre effectif, actifs d'un périmètre AlgoLightHouse non relié).
- **Détail** (clic ou Entrée, adresse partageable `?perimetre=<id>|aucun`, `&presentation=global`) : chiffres clés (machines,
  failles critiques, machines avec exploitation avérée, machines sans rôle, actifs exposés rattachés), bandeau quand des machines
  de première ligne portent une faille à exploitation avérée, puis **« Par ligne »** (composant `ParcMachines` du lot PC2 : zones
  front, back applicatif, base de données, rôle non indiqué, murs animés, mode réduit et « et n autres ») ou **« Vue globale »**
  (toutes les machines ensemble dans l'ordre du rang, 24 d'abord puis « et n autres »). Mêmes tuiles, marques, fiche au clic.
- **Exposition** (lot ALH3) : une machine reliée par une liaison **confirmée** à un actif exposé que la personne lit porte la
  mention « Exposée sur Internet » (texte et globe, détail dans le nom accessible) ; la liste sous le parc donne les actifs (trois
  au plus par machine, puis le nombre des autres actifs **lisibles**). Rien d'un actif illisible : ni nom, ni nombre, ni drapeau ;
  une proposition non confirmée n'apparaît pas.
- **Aucun trait entre machines** : le lien front → back → base de machine à machine n'existe pas en données (point ouvert 5) ;
  l'écran et l'aide le disent. Les murs séparent les rôles indiqués, comme au lot PC2.
- **Routes** (`vulnerabilites:lire`, `apps/api/src/vulnerabilites/perimetres.ts`), lecture seule, aucune entrée de journal :
  `GET /api/vulnerabilites/machines/perimetres` (cartes) et `GET /api/vulnerabilites/machines/perimetres/{id|aucun}` (carte, parc
  du lot PC2 restreint au périmètre, expositions). `/api/vulnerabilites/perimetres` étant déjà pris (périmètres où l'on peut
  écrire), les routes sont sœurs de celle du parc. **Nombre de requêtes fixe**, aucune par périmètre ni par machine : liste 16 au
  plus (périmètres 1, machines lisibles et compteurs 2, réglage 1, marques 9, failles par périmètre 2, actifs 1), détail 17 au
  plus (périmètre 1, mêmes calculs restreints, liaisons 1) ; mesuré sur PostgreSQL de test : 13 pour la liste, 10 à 14 pour un
  détail (test d'API qui compte les requêtes). **Bornes** : 250 machines par ligne dans le détail (`PARC_PAR_ZONE`, totaux exacts,
  « et n autres : voir la liste » vers l'écran « Machines » filtré par l'adresse) ; trois actifs nommés par machine ; liste des
  périmètres non bornée (taille du référentiel lu).
- **Droits** : périmètres visibles de la pyramide (`grc_smsi_visible`) ; machines par leur périmètre effectif (lot V4d) ; actifs
  par leur périmètre AlgoLightHouse relié. Un périmètre illisible est absent de la liste et répond comme un inconnu (404, même
  message) ; « aucun » sans `administrer` aussi. Qui lit un périmètre lit toutes ses machines : deux personnes qui le lisent en
  voient la même carte ; priorité et marques sur tous les faits connus (lot ALH5). Aucun total de ce qui est illisible.
- **Liens croisés** : dans la liste de l'écran « Machines », le nom du périmètre ouvre son détail ; en présentation « Parc »
  filtrée sur un périmètre, un lien mène à son détail ; l'écran « Machines » lit ses filtres `perimetre` et `role` dans l'adresse.
  La vue d'ensemble (lot PC1) n'affiche aucun nom de périmètre : rien n'y est ajouté.
- **Assistant** : rien de branché ; aucun nom de périmètre ne lui est remis.

### Choix de réalisation, à confirmer par le RSSI

- **Failles d'un périmètre** : chaque constat de Tenable compté une fois par périmètre (gravité de Tenable), chaque CVE déclarée
  une fois (gravité la plus sévère entre NVD et le CERT Santé), mêmes règles de présence et de traitement que les compteurs d'une
  machine ; une CVE déclarée sur une machine et détectée par un constat sur une autre machine du même périmètre compte deux fois.
- **Périmètres listés** : ceux de l'organisation que la personne lit, même vides (« 0 machine lue »), et tout autre périmètre lu
  (entité fournisseur) seulement s'il porte une machine ou un actif exposé. Machines rangées par leur périmètre effectif exact,
  sans cumul dans un périmètre parent.
- **Présentation par défaut « Par ligne »** (comme la maquette), non mémorisée dans les préférences : elle est dans l'adresse.
- **Rang** affiché : celui de la plateforme parmi toutes les machines que la personne lit (comme la liste et le parc), pas un
  rang propre au périmètre.
- **Exposition** : aucune trace d'une liaison vers un actif illisible (plus strict que la fiche d'une machine du lot ALH3, qui
  la signale par un drapeau sans nombre).

### Écarts à la maquette

- **Liste de cartes** en plus de la maquette (qui montre seulement le détail, avec des puces de choix du périmètre en tête) :
  pas de puces ; un lien « Tous les périmètres » ramène à la liste.
- **Pas de bloc « Extérieur »** ni de **flèches entre les lignes** : les murs du lot PC2 séparent les lignes ; le mur
  « Internet → front » reste hors lot.
- **Bandeau** : « n machines de première ligne portent une faille dont l'exploitation est avérée », sans « reliées à deux
  serveurs applicatifs » (aucune donnée) ni « Ouvrir la faille » (plusieurs failles possibles ; la fiche de chaque machine les
  donne).
- **Tuiles** du parc (icône, rang, quatre gravités, priorité en texte) au lieu des lignes de la maquette ; pas de « PHP exploitée »
  sous le nom (nom de faille non porté par la tuile).
- **Cinq chiffres clés** au lieu de quatre (« Actifs exposés rattachés » ajouté) ; zone « Rôle non indiqué » toujours affichée.
- Pas de barre de recherche commune (point 15, non réalisé).

### Non vérifié

Aucune donnée réelle. Rendu vu sur un **banc local** (application réelle sous Vite, API simulée par Playwright, données
fictives : 8 périmètres, 150 machines, 10 sans périmètre, actifs exposés reliés à deux machines ; Chromium, clair et sombre,
1 440 et 390 px ; liste, détail par ligne, vue globale, « Sans périmètre » ; axe `wcag2a`/`wcag2aa` sans violation, aucun
chevauchement de texte, aucun débordement de page ; Entrée sur une carte et clic sur une tuile essayés), pas dans la pile
complète ; la CSP n'a pas été vérifiée sur le banc (serveur de développement), seulement par les tests de l'interface (aucun
attribut `style` sur le balisage propre à l'écran). Le parcours Playwright ajouté n'a pas été joué (CI seulement) et ne voit que
la carte « Sans périmètre » vide d'une pile vierge. Durée des routes sur un parc réel ; Docker et Node 26.

### Points ouverts (hors lot)

1. **Liens entre machines** (front → back → base) : aucune source ne les fournit ; saisie à la main ou autre source, à trancher
   (point ouvert 5).
2. **Mur « Internet → front »** devant la première ligne (addendum « lot PC2 », point ouvert 1).
3. **Fiche de faille illustrée** (point 19, maquette 02).
4. Confirmer les choix ci-dessus (décompte des failles d'un périmètre, périmètres vides listés, présentation par défaut).
5. Puces de choix du périmètre dans le détail, si le RSSI les veut.

## Addendum du 18/11/2026 — lot PC4 : fiche de faille illustrée

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucun stockage nouveau, aucun appel réseau nouveau, aucune liste blanche élargie, aucune dépendance nouvelle, aucun appel au
modèle. Réalise V10 et le point 19 ; lève le point ouvert 4 de l'addendum « lot PC1 », le point ouvert 3 de l'addendum « lot
PC2 » (fiche illustrée) et le point ouvert 3 de l'addendum « lot PC3 ».

### Demande du RSSI (15/11/2026)

« Possible d'ajouter la recommandation, la traduction du vecteur d'attaque avec des icônes, un schéma qui le représente. »
Maquette validée `docs/unification/maquettes-vulnerabilites/02-fiche.png`.

### Source du vecteur

Le vecteur CVSS est **déjà rangé** : NVD, v3.1 et v4.0 par CVE (`cvss31_vecteur`, `cvss40_vecteur` de
`vulnerabilites_veille_cve`, lot V2), et Tenable, vecteur v3 du contrôle (`cvss3_vecteur` de `vulnerabilites_constats`, lot V5,
souvent sans préfixe « CVSS:3.x/ »). AlgoLightHouse ne range aucun vecteur (score seulement) : il n'en apporte pas ; aucun champ
n'a été ajouté. Le CERT Santé ne range qu'un score. **Règle des sources** (V27, lot V4c) appliquée au vecteur : parmi les
vecteurs lisibles, celui dont le score publié est le plus sévère parle ; à score égal (ou sans score), NVD avant Tenable et, chez
NVD, la v4.0 avant la v3.1. La fiche dit laquelle parle (« Vecteur retenu : NVD (CVE-…), CVSS v3.1, score 9,8 : le plus sévère
des vecteurs publiés ») et montre les autres en petit.

### Réalisation

- **Paquet partagé** (`packages/shared/src/fiche-faille-vulnerabilites.ts`, testé en table) : `decoderVecteurCvss` (v3.0, v3.1,
  v3 sans préfixe, v4.0 ; toute métrique inconnue, en double, de valeur inconnue, ou métrique de base absente : `null`, jamais
  une traduction devinée ; métriques temporelles, de menace, environnementales et supplémentaires admises mais non traduites),
  `conditionsTraduites` et `impactsTraduits` (terme exact en français, traduction, icône et force pour l'attaquant par
  métrique), `phraseVecteur`, `vecteurRetenu`, `libelleSourceVecteur`, `schemaVecteur` (étapes et nom accessible),
  `marquesFaille`, `libellePresence`, `libelleVersionsNvd`, DTO `FicheFailleDto` et paramètres de route.
- **Route** `GET /api/vulnerabilites/fiches/{nature}/{id}` (`vulnerabilites:lire`, `apps/api/src/vulnerabilites/fiches.ts`),
  natures `constat`, `declaree`, `cve`, `alerte-alh` : lecture seule, aucune entrée de journal, nombre de lectures fixe. Le
  constat, la faille déclarée et l'alerte se lisent par leur fiche existante (404, même message, pour l'illisible et l'inconnu) ;
  une CVE de la veille avec `lire` (404 si la plateforme ne la connaît pas). Rend : CVE (cinq) et leur nombre, composant
  (produit du catalogue KEV, sinon de NVD, sinon nom du contrôle de Tenable ou du produit déclaré, ou produit du service de
  l'alerte), priorité et faits, marques, alerte ouverte de la plateforme (la plus haute), présence lue, vecteurs publiés (six
  au plus), recommandations par source.
- **Recommandations**, chaque source à part, telles quelles et bornées : correctif du contrôle de Tenable (anglais, V19) ;
  action exigée et échéance du catalogue KEV (cinq) ; versions touchées selon NVD (bornes publiées, huit) ; mentions « un
  correctif existe » et « une mesure de contournement existe » du CERT Santé ; alertes et avis du CERT-FR et du CERT Santé qui
  citent la faille, avec le lien vers la source (six) ; défauts et résolutions de l'éditeur d'AlgoLightHouse (ceux de l'alerte
  ouverte, ou ceux des trois alertes ouvertes, présentes et **lisibles** qui citent la faille). Rien de connu : « Aucune
  recommandation connue […]. La plateforme n'en invente aucune. »
- **Présence** : machines lisibles touchées (constat : ses machines ; faille déclarée : machines reliées ; CVE : détections
  présentes et machines reliées à un produit rattaché) et actifs exposés lisibles qui portent la CVE ; drapeau sans nombre
  `horsLecture` pour le reste (lot ALH5). Alerte d'AlgoLightHouse : l'actif visé, sans machine.
- **Interface** (`apps/web/src/vulnerabilites/FicheFaille.tsx`, `fiche-faille.ts`) : composant unique `FicheFaille`, placé en tête
  des fenêtres existantes (« Failles détectées » et « Vue d'ensemble » : constat et faille déclarée ; « Surface externe » :
  alerte, onglets « Alertes » et « Carte ») et d'une fenêtre nouvelle de l'écran « Veille », ouverte par la CVE (recherche et
  catalogue KEV). Les blocs que la fiche illustrée reprend sont retirés des fiches existantes pour ne pas les dire deux fois :
  priorité (constat, faille déclarée), correctif de Tenable, action exigée du catalogue KEV, recommandations de l'éditeur
  d'AlgoLightHouse ; le vecteur brut reste dans les scores de Tenable. Schéma SVG en deux mises en page (quatre colonnes en
  large, empilé sous 46 em de conteneur), `role="img"` et nom accessible en une phrase, équivalent texte en liste numérotée
  dessous ; libellé texte sur chaque étape et chaque rangée, teinte en double. Feuille `packages/ui/src/neon-fiche.css`
  (jetons de la charte, clair et sombre, ni px ni rem, aucun style en ligne).

### Écarts à la maquette

- **Pas de radar « Position de la cible »** dans la fiche (il est dans la vue d'ensemble, lot PC1), ni de colonne « État,
  secteur, produit surveillé, responsable, action liée » : l'état de suivi et les actions restent dans la rubrique de suivi
  existante, sous la fiche.
- **Pas de bloc « Proposition de l'assistant »** ni de **« parcours de la faille »** horodaté (publiée, exploitation avérée,
  détectée, action décidée, corrigée) : hors lot (plan d'action de l'assistant) ou données dispersées entre sources et suivi.
- **Pas de tuiles « Machines touchées » et « Jours depuis l'alerte »** : la présence lue est une phrase de l'en-tête et du
  schéma ; aucun total global.
- **« Ce qu'il lui faut »** : les métriques du vecteur seulement (AV, AC, AT en v4.0, PR, UI, S en v3) ; l'exploitation observée
  et l'EPSS, que la maquette y mettait, sont dans les faits de la priorité de l'en-tête (ils ne sont pas dans le vecteur).
- **Schéma SVG distinct** des cartes de métriques (la maquette n'a qu'un chemin en HTML) : la consigne demande un schéma
  composé, nommé et doublé d'un texte ; il porte aussi la présence lue.
- **Effets sur les systèmes en aval** (v4.0) ajoutés ; termes exacts sous chaque traduction ; vecteur brut et version en tête.
- Recommandations en grille de largeur libre (une à trois par ligne selon la place) ; titre « Recommandations des sources »
  et mention « rien n'est rédigé par la plateforme ni par l'assistant ».

### Choix de réalisation, à confirmer par le RSSI

- **Vecteur de Tenable sans préfixe** lu comme un vecteur CVSS v3, « version mineure non précisée par la source » (les métriques
  de base de la v3.0 et de la v3.1 sont les mêmes) ; un vecteur v2 est illisible.
- **Règle du vecteur retenu** ci-dessus (score le plus sévère, puis NVD, puis v4.0) ; pour un constat à plusieurs CVE, les
  vecteurs de NVD des CVE au score le plus haut, deux cents CVE lues au plus.
- **Marques** de la fiche : celles du lot PC2 appliquées à la faille : « zero-day » si elle est présente et que son exploitation
  est avérée, « exploitable » si elle est présente, exploitable et non exploitée ; une CVE de la veille seulement connue n'en a
  aucune. Présence d'une CVE de la veille sans tenir compte des états de suivi (comme l'assistant).
- **Versions touchées selon NVD** données comme recommandation (« versions touchées avant 8.3.29 (8.3.29 n'est plus citée
  comme touchée) ») : c'est une borne publiée, jamais présentée comme « version corrigée ».
- **Blocs retirés des fiches existantes** (priorité, correctif de Tenable, action du catalogue KEV, recommandations de
  l'éditeur) au profit de la fiche illustrée placée au-dessus ; les tests de l'interface ont été adaptés en conséquence (mêmes
  assertions, rendues sur la fiche illustrée).
- **Composant touché** : produit du catalogue KEV, sinon premier éditeur et produit des CPE de NVD, sinon nom du contrôle.

### Non vérifié

Aucune donnée réelle (tests et rendu sur données fictives). Rendu vu sur un **banc local** (Vite, composant réel dans une
fenêtre Mantine de taille « xl », quatre failles fictives : réseau sans privilège, local avec privilèges élevés, CVSS v4.0,
vecteur illisible ; Chromium, clair et sombre, 1 440 et 390 px ; axe `wcag2a`/`wcag2aa` sans violation, aucun chevauchement de
texte ni texte hors de sa boîte dans le schéma, aucun débordement de page), pas dans la pile complète ; la CSP n'a pas été
vérifiée sur le banc (serveur de développement), seulement par les tests de l'interface. Le parcours Playwright ajouté
(`zzz…-vulnerabilites-fiche.spec.ts`, réponses de lecture remplacées par des données fictives) n'a pas été joué (CI
seulement). Docker et Node 26.

### Points ouverts (hors lot)

1. **Plan d'action rédigé par l'assistant** dans la fiche (bloc « Proposition de l'assistant » de la maquette, V25).
2. **Liens entre machines** (front → back → base) : aucune source ne les fournit (point ouvert 5).
3. Parcours horodaté de la faille (publiée, exploitée, détectée, action, corrigée), si le RSSI le veut.
4. Vecteur d'AlgoLightHouse : à ranger seulement si l'éditeur le publie (champ à ajouter à la liste blanche, à valider).

## Addendum du 18/11/2026 — lot S1 : délais de correction et exceptions à échéance

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration `087`
(additive : colonnes facultatives sur `vulnerabilites_suivis` et `vulnerabilites_suivi_historique`, contrainte des
événements de l'historique recréée avec « expiration », table `vulnerabilites_depassements`, contrainte de portée de
`grc_notifications` recréée avec deux types, quatre index ; aucune donnée reprise ni modifiée ; numéro libre sur toutes les
branches distantes le 18/11/2026). Aucun appel réseau, aucun appel au modèle, aucune dépendance nouvelle, aucun rôle ni droit
nouveau ; l'assistant n'est pas touché (il lit l'état de suivi des failles, inchangé). Remplace, dans
l'addendum « lot V4b », le choix « date de revue facultative, signal calculé quand elle est passée, sans changement d'état ».

### Décision du RSSI (18/11/2026)

Transformer l'outil de surveillance en outil de pilotage, dans cet ordre : (1) le suivi de la correction dans le temps,
(3) les exceptions formalisées ; puis un rapport et le regroupement par correctif (lots suivants). Ses mots : « un délai
cible par priorité (par exemple P1 sous 48 h, P2 sous 15 jours), l'âge de chaque faille, et les dépassements signalés » ;
« quand une faille ne peut pas être corrigée (équipement biomédical, application d'éditeur), pouvoir enregistrer une
acceptation du risque avec une justification, une mesure compensatoire et une date d'échéance. L'état "risque accepté"
existe, mais sans échéance ni rappel ». Contexte : certification ISO/IEC 27001:2022 et HDS, éléments attendus en audit.

### Réalisation

- **Délai cible par priorité** (`packages/shared/src/delais-vulnerabilites.ts`, fonctions pures testées en table) : rangé
  avec les seuils de priorité (clé `vulnerabilites:priorite` de `settings`, champ `delais`), réglé dans « Seuils de
  priorité » avec `vulnerabilites:administrer`, If-Match et le journal `vulnerabilites.priorite.reglage_modifie` ; une
  saisie peut ne porter que le seuil ou que les délais (`SaisieReglagePriorite`), le reste est gardé ; un réglage rangé avant
  le lot prend les délais par défaut du code. Durée entière d'une heure à un an, en heures ou en jours, ou « aucun délai ».
- **Âge et point de départ** : dates déjà rangées, aucune inventée. Constat : la première détection de Tenable sur une de
  ses machines (`min(premiere_detection)` des détections), sinon l'entrée du constat dans la plateforme (`cree_le`) ;
  faille déclarée : la date du rapprochement (`cree_le`, plus ancienne que sa confirmation éventuelle). L'âge court depuis
  cette première présence ; le délai, depuis elle ou depuis sa **reprise** (`delai_repart_le`) si elle est plus récente :
  fin d'une exception (expiration ou levée) et réapparition d'une faille corrigée.
- **Priorité qui fixe le délai** : la priorité courante, sur tous les faits connus (lot ALH5), celle des listes. Le passage
  d'une priorité à une autre **n'est pas historisé** (la priorité est recalculée à chaque lecture ; seules les alertes P1 et
  P2 exposées gardent un niveau) : après une montée P2 → P1, le délai P1 court donc depuis la première présence. Échéance
  calculée, jamais saisie ; un jour vaut 24 heures.
- **États** (`calculerDelai`) : « En dépassement » (échéance passée), « Échéance proche » (moins d'un quart du délai
  restant), « Dans les délais », « Sans délai » (P4 par défaut) ; jamais en dépassement : « Close » (corrigée, non
  concernée), « Sous exception » (risque accepté), « Plus rapportée par la source » (proposition « corrigée » à confirmer).
- **Écrans** : colonne « Délai » (état en clair, âge, échéance, délai de la priorité) des listes de « Failles détectées »
  (constats et failles déclarées), filtre « Délai » et « Trier par : Échéance de correction », repris de l'adresse ; mention
  dans la fiche illustrée (PC4) ; tuile « En dépassement » de la vue d'ensemble (PC1), vers la liste filtrée et triée ;
  onglet « Délais et exceptions » (`/vulnerabilites/delais`) : délais cibles, mesure des corrections sur 30 jours, 90 jours
  ou 12 mois, exceptions.
- **Dépassements signalés** : évaluation au tic de l'API, au plus une fois par quart d'heure, dans une transaction sous
  verrou consultatif (`apps/api/src/vulnerabilites/delais.ts`) ; elle reprend le calcul global des alertes
  (`situationGlobale`, objets suivis présents). Les failles entrées en dépassement depuis l'évaluation précédente (table
  `vulnerabilites_depassements`, une ligne par faille signalée, recalculée) donnent **un** résumé « n failles en
  dépassement de délai » (type `vulnerabilites_delais`, lien vers la liste filtrée), aux comptes qui lisent le module, selon
  leurs réglages ; aucun quand il n'y en a pas ; ni CVE ni nom. Une faille dont l'échéance change (délai reparti) est
  signalée de nouveau. Journal `vulnerabilites.delais.evalues` (nombres seulement). Module désactivé : rien.
- **Mesure** (`mesurerCorrections`) : au passage à « corrigée », l'historique relève la priorité, le point de départ, la
  fin et l'échéance du délai ; la fin est la date de la proposition « corrigée » quand la décision la confirme, sinon la
  date de la décision. Par priorité et en tout : nombre, délai moyen et médian, corrections avec délai et faites au plus
  tard à l'échéance, part dans les délais. Les mêmes nombres pour tout le monde, sans nom. Les corrections décidées avant le
  lot sont comptées à part (« non mesurées »). Fonctions réutilisables pour le rapport d'un lot suivant.
- **Exceptions** : un risque accepté exige une justification (la note), une mesure compensatoire et une échéance (la date de
  revue du lot V4b, champ `revueLe`), ni passée ni au-delà de **douze mois**. Accorder, prolonger (même état, nouvelle
  échéance) ou lever (tout autre état) une exception est réservé au **rôle « RSSI »** de la plateforme (`rssi.ts`, même
  mécanisme que la prise en compte d'une alerte du lot V6b, direct ou par un groupe), en plus de `vulnerabilites:modifier` et
  de la lecture de toutes les machines touchées : **403** « Seul le RSSI peut accorder, prolonger ou lever une exception
  (risque accepté). » sinon, administrateur compris. Rangés sur le suivi : justification, mesure, auteur et date, état d'avant
  l'exception, date du rappel ; à l'historique : la note, la mesure et l'échéance. Le lien existant avec une action du
  registre (lot V4b) reste disponible, sans être obligatoire.
- **Expiration et rappel** (même évaluation) : une exception dont l'échéance est passée (fuseau de l'organisation) expire
  d'elle-même : la faille revient à l'état d'avant l'exception s'il était « à traiter » ou « en cours », sinon « à
  traiter » ; son délai repart de l'expiration ; l'événement « expiration » (auteur « système », avec l'échéance) entre à
  l'historique ; journal `vulnerabilites.exceptions.echues` (identifiants internes) ; puis les alertes sont réévaluées. Un
  rappel part quatorze jours avant l'échéance, une fois par exception et par échéance (journal
  `vulnerabilites.exceptions.rappel`). Un seul résumé « n exceptions échues, m à échéance sous 14 jours » par évaluation
  (type `vulnerabilites_exceptions`, lien vers l'onglet). Exceptions listées dans l'onglet : en cours, bientôt échues, échues
  depuis 90 jours, sans échéance, des seules failles que la personne lit (au moins une machine touchée lisible, comme les
  listes), avec qui et quand, justification, mesure compensatoire et échéance ; filtre « Risque accepté » des listes
  inchangé ; mention dans la fiche illustrée et marque « Exception … » dans la colonne « Suivi ».
- **Requêtes ajoutées aux routes existantes** : listes des constats et des failles déclarées 0 (colonnes ajoutées aux
  requêtes existantes, calcul en mémoire) ; vue d'ensemble 0 (objets du calcul global déjà fait) ; fiche illustrée 0 ;
  fiche du suivi 1 (rôle RSSI) ; changement d'état 1 à 2 (rôle RSSI) et, au passage à « corrigée », 7 environ (délai de
  l'objet : réglage, objet, CVE et faits des sources, date de la proposition) ; réglage 0. Route nouvelle `GET
  /api/vulnerabilites/delais` : 4. Évaluation au tic : nombre fixe (verrou, expiration 2 à 4, rappel 1, calcul global des
  alertes, dépassements 1 à 3), plus la lecture des destinataires (une par compte actif, comme les alertes) quand il y a
  quelque chose à notifier ; aucune par faille.

### Choix de réalisation, à confirmer par le RSSI

- **Valeurs par défaut** : P1 48 heures, P2 15 jours, P3 90 jours, P4 aucun délai ; un jour vaut 24 heures (ni jours
  ouvrés ni jours fériés).
- **Échéance proche** : moins d'un quart du délai restant (fixe) : P1 12 heures, P2 3 jours et 18 heures, P3 22 jours et
  12 heures.
- **Montée de priorité** : délai de la nouvelle priorité compté depuis la première présence (le passage n'est pas historisé).
- **Reprise du délai** : à la fin d'une exception (expiration ou levée, délai complet de la priorité courante) et à la
  réapparition d'une faille corrigée ; pas à la réouverture manuelle d'une faille corrigée.
- **Faille déclarée** : première présence = date du rapprochement, même s'il a été confirmé plus tard.
- **Faille que la source ne rapporte plus** (proposition « corrigée » à confirmer) : jamais en dépassement ; la mesure prend
  la date de la proposition comme fin quand la décision la confirme.
- **Date de revue devenue échéance** : la colonne `revue_le` du lot V4b porte l'échéance, sans colonne nouvelle. Une
  exception enregistrée avant le lot **avec** une date de revue passée expire à la première évaluation ; **sans** date, elle
  reste valide, signalée « sans échéance, à compléter » (aucune migration de données).
- **Durée maximale** : douze mois, même jour du mois (fin du mois s'il n'existe pas).
- **Qui décide** : seul le rôle « RSSI » accorde, prolonge ou lève, y compris pour passer une faille sous exception à
  « corrigée » ; les autres personnes ne peuvent que **lire** l'exception : un état « proposée » ne s'insère pas proprement
  dans le cycle existant (il faudrait un second jeu de champs proposés et une décision d'acceptation ou de refus à côté de la
  proposition « corrigée ») ; à trancher si le RSSI le veut. **Conséquence déjà connue** : le compte créé à l'installation n'a
  que le rôle « Administrateur » ; sans compte qui tienne le rôle « RSSI », aucune exception ne peut être accordée (note de
  mise à jour du CHANGELOG).
- **Rappel** : quatorze jours avant l'échéance (fixe), aussi seuil de « bientôt échue » ; un résumé par évaluation, aux
  lecteurs du module (pas seulement au RSSI).
- **Évaluation** : au tic de l'API, au plus une fois par quart d'heure (expiration dans le quart d'heure qui suit le
  changement de jour), plutôt qu'à la fin des synchronisations, puisqu'un dépassement et une échéance arrivent avec le
  temps ; l'intervalle est gardé en mémoire (un redémarrage évalue au premier tic, sans double notification).
- **Mesure** : une correction par faille et par période (la dernière) ; priorité et échéance relevées à la décision.

### Point à trancher : faille P1 sous exception et alertes critiques

Le code ne change pas la règle des alertes (aucune décision prise). Aujourd'hui, un constat ou une faille déclarée en
« risque accepté » est **traité** au sens des alertes (`close` de `suivi.ts`, comme « corrigée » et « non concernée ») : sa
présence détectée ou déclarée ne compte plus. Une faille P1 dont **tous** les objets suivis sont sous exception n'ouvre donc
plus d'alerte critique, et l'alerte ouverte se clôt avec le motif « traitée » ; **sauf** si la même CVE est aussi exposée
sur Internet (présence « exposée », que le suivi ne couvre pas) : l'alerte critique reste ouverte et la fenêtre rouge
s'affiche. À l'expiration de l'exception, la faille compte de nouveau et une nouvelle alerte critique s'ouvre. Le RSSI
veut-il qu'une faille P1 sous exception garde son alerte critique (ou une alerte d'un autre niveau) ?

### Non vérifié

Aucune donnée réelle (tests sur données fictives). Rendu vu sur un **banc local** (application réelle sous Vite, API
simulée par Playwright, données fictives ; Chromium, clair et sombre, 1 440 et 390 px ; onglet « Délais et exceptions »,
« Failles détectées » filtrée et triée, « Seuils de priorité », vue d'ensemble, fiche d'un constat avec le formulaire
d'exception ; axe `wcag2a`/`wcag2aa` sans violation, aucun débordement de page), pas dans la pile complète ; la CSP n'a pas été
vérifiée sur le banc (serveur de développement), seulement par les tests de l'interface (aucune prop `style` dans les sources
du lot). Le parcours Playwright ajouté (`zzz…-vulnerabilites-delais.spec.ts`, pile sans faille) et le parcours adapté
(`zzz…-vulnerabilites-failles.spec.ts`) n'ont pas été joués (CI seulement). Durée de l'évaluation au tic sur un parc réel
(150 machines, 10 000 vulnérabilités annoncées : même calcul global que les alertes, environ une seconde mesurée au lot
PC1) ; envoi réel d'un courriel ; Docker et Node 26.

### Points ouverts (hors lot)

1. **Rapport** (PDF) des délais et des exceptions pour l'audit : lot suivant ; les fonctions de mesure sont prêtes.
2. **Regroupement par correctif** (un correctif, plusieurs failles) : lot suivant.
3. **Criticité métier des machines** (délai plus court sur une machine critique) : non réalisée.
4. Nombre de failles en dépassement sur les **cartes de périmètre** (PC3) : non réalisé (une faille touche plusieurs
   périmètres ; décompte à définir).
5. **Proposition d'exception** par une personne qui n'est pas RSSI : à trancher (voir ci-dessus).
6. **Faille P1 sous exception et alertes critiques** : à trancher (voir ci-dessus).
7. Historiser le **passage de priorité** pour faire courir le délai depuis la montée, si le RSSI le veut.
8. Confirmer les valeurs par défaut, l'échéance proche, la durée maximale et le rappel.

## Addendum du 18/11/2026 — lot S2 : tendances et rapport de pilotage

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration `088`
(additive : tables `vulnerabilites_instantanes` et `vulnerabilites_instantanes_mesures`, deux index, sans clé étrangère vers
`grc_smsis` comme les autres tables du module ; aucune donnée reprise ni reconstruite ; numéro libre sur toutes les branches
distantes le 18/11/2026). Aucun appel réseau, aucun appel au modèle, aucune dépendance nouvelle, aucun rôle ni droit
nouveau. Lève le point ouvert 1 (« Rapport ») de l'addendum « lot S1 ».

### Décision du RSSI (18/11/2026)

« Tendances. Une courbe des failles ouvertes et corrigées semaine après semaine, par périmètre. Sans historique, le radar ne
dit pas si la situation s'améliore. » ; « Rapport pour la direction et l'audit. Un export PDF mensuel : niveau d'alerte,
failles critiques, délais de correction, exceptions en cours. Vous en aurez besoin pour la revue de direction. » Contexte :
groupement de santé certifié ISO/IEC 27001:2022 et HDS.

### Réalisation

- **Instantané quotidien** (`apps/api/src/vulnerabilites/tendances.ts`, composition pure `composerInstantane` de
  `packages/shared/src/tendances-vulnerabilites.ts`, testée en table) : au tic de l'API, au plus un par jour (fuseau
  Europe/Paris), après l'évaluation des délais. Le créneau du jour est consommé **avant** le calcul (ligne « en_cours », sa
  propre transaction) ; un calcul en échec laisse « echec » et n'est pas refait le même jour ; un jour sans tic reste sans
  instantané, rien n'est rattrapé. Module désactivé : rien, et le créneau n'est pas consommé. Le calcul reprend le calcul
  global des alertes (`situationGlobale`, tous les faits connus, lot ALH5) et les objets suivis du lot S1. Nombres rangés,
  pour toute la plateforme (« global »), par périmètre (périmètre effectif des machines, périmètre AlgoLightHouse relié des
  actifs) et « sans périmètre » (« aucun ») : failles présentes par priorité (P1 à P4), failles présentes dont l'exploitation
  est avérée, objets suivis présents en dépassement de délai et sous exception, objets passés à « Corrigée » au cours du jour
  civil précédent, machines et actifs exposés touchés ; niveau d'alerte de la plateforme (règle du lot PC1). Une faille compte
  une fois dans chaque périmètre où elle a une machine ou un actif ; une faille déclarée sans machine reliée ne compte que pour
  toute la plateforme. Aucun nom de machine, de domaine, d'adresse ni de compte. Journal `vulnerabilites.instantane.pris`
  (jour, niveau, nombre de périmètres, instantanés purgés). **L'historique commence à l'installation du lot** ; l'écran dit
  « historique depuis le … ».
- **Rétention** : trois ans (`RETENTION_INSTANTANES_ANS`), purge au même tic que l'instantané.
- **Onglet « Tendances »** (`/vulnerabilites/tendances`, `apps/web/src/vulnerabilites/Tendances.tsx`) : période (30 jours
  jour par jour ; 13, 26 ou 52 semaines semaine après semaine), portée (toute la plateforme, un périmètre lu, « Sans
  périmètre » avec `administrer`). Courbes : failles présentes par priorité ; exploitées, en dépassement, sous exception et
  corrigées ; niveau d'alerte ; machines et actifs touchés (par périmètre seulement). Dessin par le composant existant
  `NeonCourbes` (`packages/ui/src/neon-graphiques.tsx`), étendu sans changer son rendu d'origine : valeurs absentes qui
  coupent la courbe (aucun zéro inventé), marques de points (une forme par série), trait propre à chaque série, graduations
  entières, nom accessible. Chaque courbe a sa légende (teinte, trait, forme, libellé) et son tableau aux mêmes valeurs ; « — »
  : aucun instantané. Semaine après semaine : nombres du dernier instantané de la semaine, niveau le plus haut, somme des
  corrections connues (les corrections d'un jour sont lues dans l'instantané du lendemain). Indicateur de tendance (règle
  ci-dessous). Route `GET /api/vulnerabilites/tendances` (`vulnerabilites:lire`), lecture seule, sans journal.
- **Vue d'ensemble** (lot PC1) : bloc « Sur 7 jours » sous les tuiles (failles présentes en P1 et P2, exploitées, en
  dépassement, sous exception, niveau), écarts en texte (« +2 (en hausse) »), par rapport au plus récent instantané pris
  entre J-14 et J-7 ; sans lui, l'écran le dit. Les nombres du moment sont composés par la même fonction que l'instantané,
  à partir du calcul global déjà fait.
- **Rapport de pilotage** (`/vulnerabilites/rapport`, `apps/api/src/vulnerabilites/rapport.ts`, tableaux composés par
  `tableauxRapport` du paquet partagé, les mêmes à l'écran et dans le CSV) : mois choisi ou période libre (366 jours au plus,
  fin ramenée à aujourd'hui), toute la plateforme ou un périmètre lu. Sections : niveau d'alerte (au moment du rapport, premier
  et dernier instantané, plus haut, jours par niveau) ; situation du moment ; failles critiques (P1) présentes listées par CVE
  et produit, avec leur présence, leur première présence et le dépassement, et le nombre de P2 ; délais de correction (mesure du
  lot S1 sur la période : moyen, médian, part dans les délais, par priorité) ; dépassements du moment ; exceptions en cours,
  bientôt échues, sans échéance et échues pendant la période (justification, mesure compensatoire, échéance, qui l'a accordée
  et quand) ; tendances semaine après semaine ; alertes critiques de la période (ouvertes, prises en compte, closes, encore
  en cours, délai de prise en compte moyen, médian et le plus long) ; état des sources de veille et des connecteurs. Listes
  bornées à 200 lignes, total toujours dit. Route `GET /api/vulnerabilites/rapport` (`vulnerabilites:lire`, `format=json` ou
  `csv`).
- **Confidentialité** : aucun nom de machine, de domaine ni d'adresse ; les textes (titres, produits, justification et mesure
  compensatoire d'une exception) passent par le masque des machines de l'assistant en mode strict (« [machine] ») ; les
  connecteurs sont désignés par leur type et un numéro (ni nom d'instance ni adresse) ; état des sources sans texte d'erreur.
  Le nom de la personne qui a accordé une exception figure (demande du RSSI). Journal `vulnerabilites.rapport.produit` (qui,
  quand, période, portée, format, `detail: false`), sans contenu.
- **Droits** : les nombres de failles, le niveau d'alerte et les alertes sont communs à tous (lot ALH5) ; un périmètre illisible
  répond 404 (même message qu'un inconnu), « sans périmètre » exige `administrer` ; toute la plateforme ne rend aucun total de
  machines ni d'actifs (comme la vue d'ensemble) ; les exceptions listées sont celles des failles dont la personne lit une
  machine.
- **Requêtes** (mesurées par un test d'API qui compte les requêtes, données fictives, une instance de Tenable) : tendances 3 ;
  rapport 37 (nombre fixe, plus trois environ par instance de connecteur) ; instantané 21 (transaction comprise) ; vue
  d'ensemble 1 de plus (instantané de référence). Aucune requête par faille.

### Format du rapport, et pourquoi

La plateforme **ne produit aucun PDF côté serveur** : elle produit des documents Office sans dépendance (revue de direction :
Word, PowerPoint, Excel, `apps/api/src/export/office.ts`) et des rapports HTML autonomes (Pilotage, comité SMSI) ; `pdfjs-dist`
ne sert qu'à lire des PDF. Un vrai PDF côté serveur demanderait une dépendance nouvelle (moteur de rendu ou bibliothèque PDF),
donc une ADR : **question posée au RSSI**. Le lot livre une **page imprimable** dans l'application (feuille d'impression de
`packages/ui/src/neon-tendances.css` : page nommée A4, numéro de page en marge, ni menu, ni en-tête, ni bouton, ni fenêtre,
noir sur blanc, en-têtes de tableau répétés, lignes non coupées), que le navigateur enregistre en PDF (« Imprimer ou enregistrer
en PDF »), et l'**export CSV** des mêmes tableaux (règles de l'export CSV existant : « ; », BOM, formules neutralisées).

### Règle de la tendance, à confirmer par le RSSI

On compare le premier et le dernier instantané de la période : d'abord le nombre de failles présentes en P1 ; à égalité,
celui des failles en P2 ; à égalité encore, celui des failles en dépassement de délai. Moins : la situation s'améliore ;
plus : elle se dégrade ; tout égal : stable. Moins de deux instantanés : indéterminée.

### Choix de réalisation, à confirmer par le RSSI

- **Rétention** de trois ans.
- **Corrigées** : objets suivis passés à « Corrigée » au cours du jour civil précédent, rangés avec l'instantané du jour et
  replacés sur leur jour dans les courbes ; un jour sans instantané au lendemain reste sans nombre.
- **Exploitées et présentes** : failles présentes dont l'exploitation est avérée par une source (au lieu de « présentes en
  P1 » de la tuile, presque toujours égal) ; **dépassements et exceptions** comptés en objets suivis (comme la tuile du lot S1),
  les priorités en failles.
- **Variation sur sept jours** : instantané de J-7, ou le plus récent jusqu'à J-14 ; P2 compté en failles présentes (la tuile
  « À traiter » compte aussi les produits à confirmer).
- **Qui produit le rapport** : toute personne qui lit le module, pour ce qu'elle lit (option prudente).
- **Alertes et niveau dans un rapport de périmètre** : ceux de la plateforme, communs à tous (une alerte n'est rattachée à aucun
  périmètre).
- **Pas d'option « avec le détail des machines »** (point ouvert ci-dessous) ; le texte d'une exception est masqué même pour
  qui lit la machine.

### Non vérifié

Aucune donnée réelle. Rendu vu sur un **banc local** (API réelle sur une base temporaire du PostgreSQL de test, servie par
Vite ; historique fictif de 120 jours, 14 machines, 40 constats ; Chromium, clair et sombre, 1440 et 390 px : onglet
« Tendances » au global et par périmètre sur 13 semaines, vue d'ensemble, rapport ; axe `wcag2a`/`wcag2aa` sans violation,
aucun chevauchement, aucun débordement, aucune violation de CSP ni erreur dans la console) ; PDF d'essai produit par
`page.pdf()` en A4 : quatre pages, ni menu ni bouton, aucun nom de machine ni d'adresse. Le parcours Playwright ajouté
(`zzz…-vulnerabilites-tendances.spec.ts`) n'a pas été joué (CI seulement). Impression par un navigateur autre que Chromium (rendu des marges de page nommée, donc du numéro de page, non vérifié); durée sur un parc réel ; Docker et Node 26.

### Points ouverts (hors lot)

1. **PDF produit par le serveur** : dépendance nouvelle à décider (ADR) ; sinon l'impression du navigateur reste la voie.
2. **Option « avec le détail des machines »** dans le rapport, réservée à qui les lit : non réalisée.
3. **Envoi automatique du rapport** par courriel chaque mois : non réalisé.
4. **Lien avec la revue de direction** (module Pilotage) : la revue prépare ses entrées (ISO/IEC 27001:2022, 9.3.2) à partir
   des données de la plateforme (`apps/api/src/pilotage/revue.ts`) et s'exporte en Word, PowerPoint ou Excel ; elle ne lit rien
   du module Vulnérabilités. Il faudrait une entrée « vulnérabilités » (niveau d'alerte, P1, délais, exceptions) tirée des
   mêmes fonctions que le rapport, selon les droits de la personne qui prépare la revue.
5. **Regroupement par correctif**, **fin de support**, **vrai zero-day** (sans correctif publié), **criticité métier des
   machines** : non réalisés (lots suivants).
6. Confirmer la rétention, la règle de la tendance, les définitions ci-dessus et les droits du rapport.

## Addendum du 18/11/2026 — lot S3 : regroupement par correctif, fin de support, faille sans correctif

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucun appel réseau nouveau (liste fermée de Tenable inchangée : `POST /rest/analysis`, `GET /rest/hosts`,
`GET /rest/hosts/{uuid}`, `GET /rest/system`), **aucune liste blanche élargie**, aucun script de l'exécutant modifié, aucune
dépendance nouvelle, aucun rôle ni droit nouveau, rien de nouveau chez l'assistant. Lève le point ouvert 2 de l'addendum
« lot S1 » et, en partie, le point ouvert 5 de l'addendum « lot S2 » ; répond au point ouvert 14 (unité affichée) pour la
vue par correctif.

### Décision du RSSI (18/11/2026)

Propositions acceptées (« tout m'intéresse ») : **regroupement par correctif** (« 12 mises à jour à faire plutôt que 400
failles ») ; **fin de support** (signaler les systèmes et produits qui ne reçoivent plus de correctifs ; Tenable et
AlgoLightHouse le disent déjà) ; **disponibilité d'un correctif** (distinguer « exploitée et corrigible » de « exploitée sans
correctif », le vrai zero-day). Parc annoncé : 150 machines, 10 000 vulnérabilités ; termes techniques exacts exigés.

### Inventaire des données déjà lues et rangées (règle d'or : rien d'inventé)

| Sujet | Source | Champ lu par l'exécutant | Rangé | Utilisé par ce lot |
| --- | --- | --- | --- | --- |
| Correctif | Tenable (`vulndetails`) | `solution` | `vulnerabilites_constats.correctif` (anglais, nettoyé, 2 000 caractères) | **Oui** : clé du regroupement |
| Correctif | Tenable (`vulndetails`) | `patchPubDate` | `correctif_publie_le` | **Oui** : « correctif disponible » à cette date |
| Correctif | Tenable (`sumremediation`) | `solutionID`, `solution`, `pluginID`, `hostTotal`, `cveTotal`, `total`, `vprScore`, `cvssV3BaseScore`, `epssScore` (lot QF-TEN) | **Oui** depuis le lot QF-TEN (migration `102`, `vulnerabilites_tenable_correctifs`) ; avant : non lue | Non dans ce lot ; fiche et assistant depuis le lot QF-TEN, vue « Correctifs » pas encore (voir l'addendum « lot QF-TEN ») |
| Correctif | CERT Santé (fiche) | mention « Un correctif existe : Oui / Non » | `vulnerabilites_veille_avis.fiche_correctif` (lot V4c) | **Oui** : « disponible » ou « aucun correctif connu » |
| Correctif | CISA KEV | `requiredAction` | `kev_action` | Non pour l'état : une consigne (« appliquer les mesures de l'éditeur ou cesser l'usage »), pas la preuve d'un correctif ; reste affichée dans la fiche |
| Correctif | NVD | bornes `versionEndExcluding` / `versionEndIncluding` | `vulnerabilites_veille_cve_produits` | Non pour l'état : une borne haute publiée suggère une version corrigée sans la prouver ; reste affichée dans la fiche (« n'est plus citée comme touchée ») |
| Correctif | AlgoLightHouse | `latest_version` (fragment `vulnerable_component`) | **Non** : exclu de la liste blanche au lot ALH6 | Non |
| Fin de support | Tenable (`vulndetails`) | `seolDate` (« -1 » quand elle ne s'applique pas) | `fin_support_le` | **Oui** : critère unique, date passée |
| Fin de support | Tenable | famille du contrôle (`family`) | `famille` | Non : aucune famille propre aux systèmes non maintenus dans le relevé du RSSI ; aucune liste de noms codée en dur |
| Fin de support | Tenable | constat sans CVE (V18) | calculé | Non : reste la marque distincte « Non maintenu » |
| Fin de support | AlgoLightHouse | `version_status` = `eol` / `outdated` (fragment `vulnerable_component`) | `vulnerabilites_alh_services.statut_version` (lot ALH6) | **Oui** : `eol` seulement ; `outdated` reste « version dépassée » |
| Fin de support | AlgoLightHouse | `version_status` des technologies | **Non** : `/technologies` ne le porte pas dans la liste blanche | Non : la marque porte sur le **service exposé** (produit et version au port), pas sur la technologie |

### Réalisation

- **Paquet partagé** (`packages/shared/src/correctifs-vulnerabilites.ts`, testé en table) : `etatCorrectif` (trois valeurs et
  les sources qui parlent), `situationExploitation`, `etatFinSupport`, `serviceEnFinDeSupport`, `texteCorrectif`,
  `regrouperParCorrectif`, `comparerCorrectifs`, `enteteCorrectifs`, DTO et paramètres des routes.
- **État du correctif** : « correctif disponible » dès qu'une source le dit (date de publication de Tenable, « Oui » du CERT
  Santé) ; « aucun correctif connu » quand le CERT Santé écrit « Non » et qu'aucune source ne dit le contraire ; « non
  renseigné » sinon, **jamais lu comme « aucun correctif »**. Règle des sources (V26) : une source suffit ; un correctif publié
  ne disparaît pas, donc « disponible » l'emporte ; les sources sont rendues de la première à la dernière. Pour une CVE (fiche
  d'une CVE, d'une faille déclarée, d'une alerte, vue d'ensemble, rapport), Tenable parle s'il cite la CVE dans un contrôle qui
  porte une date de correctif ; pour un constat, sa propre date.
- **Précision du zero-day** (la marque n'est pas renommée, ni les alertes ni la priorité ne changent) : « exploitée, correctif
  disponible », « exploitée, sans correctif connu », « exploitée, correctif non renseigné » : fiche illustrée, détail d'un
  correctif, tuile « Exploitées et présentes » (« dont n sans correctif connu, m correctif non renseigné »), tuile du parc et
  liste des machines (`exploiteeSansCorrectif` de `MarquesMachineDto`).
- **Fin de support** : constat dont `seolDate` est passée (`finDeSupport`, marque et filtre `finSupport=oui` de la liste) ;
  date à venir : « fin de support annoncée », sans marque. Machine : au moins un constat **présent** en fin de support, quel que
  soit son état de suivi (un fait, pas une décision) : `finDeSupport` et les cinq premiers contrôles en cause
  (`finsDeSupport`) de `MachineDto`, colonnes ajoutées à la requête existante ; mention sur la tuile du parc (donc aussi dans
  « Périmètres »), dans la liste, rubrique de la fiche, filtre des machines et du parc. Service exposé `eol` : mention dans
  l'onglet « Actifs » et les fiches de la surface externe. Vue d'ensemble : tuile « Fin de support » (contrôles, communs à
  tous ; machines et services exposés lus, drapeau sans nombre pour le reste). Rapport : section « Contrôles de Tenable en fin
  de support » (nom masqué, date, machines de la portée, aucun total pour toute la plateforme). Fiche illustrée : source et
  date.
- **Vue « Par correctif »** (`GET /api/vulnerabilites/correctifs`, `GET …/correctifs/{cle}`, `vulnerabilites:lire`, lecture
  seule, sans journal ; `apps/api/src/vulnerabilites/correctifs.ts`, `apps/web/src/vulnerabilites/Correctifs.tsx`) : constats
  de Tenable présents et encore à traiter (comme la liste par défaut), regroupés par texte de solution (empreinte SHA-256
  tronquée comme clé) ; par groupe : failles, CVE distinctes, machines lues (drapeau pour les autres), priorité la plus haute,
  exploitées (dont sans correctif connu), exploitables, fin de support, état de délai le plus défavorable, échéance la plus
  proche, nombre en dépassement, répartition par état du correctif et sources. Tri par gain, le même pour tout le monde :
  priorité, failles corrigées, exploitées, CVE, texte. Recherche dans le texte, filtre de priorité. Détail : toutes les
  failles du groupe (bornées à 500) avec leur état du correctif ; la fiche existante ne s'ouvre que si la personne lit une de
  leurs machines (sinon, le seul contrôle, comme la vue d'ensemble) ; les machines lues (250 au plus), leur fiche au clic.
  **Requêtes** : liste 7 au plus (réglage 1, constats 1, machines lues 1, CVE 1, faits des sources 3), détail 8 ; aucune par
  faille ni par correctif (test d'API qui compte). Vue d'ensemble : 2 de plus (machines lues et services en fin de support) ;
  listes, parc, rapport : 0.

### Choix de réalisation, à confirmer par le RSSI

- **Regroupement par le texte de la solution**, pas par `sumremediation` : la vue n'est pas lue par le connecteur ; elle
  fusionnerait les libellés (`solutionID`, `remediationList`). Limite dite à l'écran : deux libellés différents pour la même
  mise à jour ne sont pas fusionnés.
- **Unité « faille »** de la vue : le constat de Tenable (contrôle), comme « Failles détectées » ; les CVE distinctes sont
  données à côté.
- **Failles déclarées et CVE de la surface externe absentes** de la vue : aucune source rangée ne leur donne de correctif ;
  l'écran le dit.
- **Nombres de failles communs, noms de contrôles montrés à tous** dans le détail (comme la vue d'ensemble, lot PC1) ; seules
  les machines suivent les droits.
- **Fin de support d'une machine** indépendante de l'état de suivi (même un risque accepté la laisse marquée).
- **Texte de la solution de Tenable non lu comme preuve** d'un correctif ; seule la date de publication compte.
- **Mention « Fin de support »** distincte de « Non maintenu » (constat sans CVE, inchangé) et de « version dépassée ».

### Questions au RSSI

1. **Mot « zero-day »** (proposition, non appliquée) : le réserver à une faille exploitée **sans correctif connu**, et
   afficher « exploitation avérée » pour une faille exploitée dont un correctif est disponible ? Tant qu'il n'a pas tranché, la
   marque reste « Zero-day : exploitation avérée » et la précision est ajoutée à côté ; alertes et priorité inchangées.
2. **Priorité d'une machine en fin de support** : doit-elle monter d'un cran (ou la faille qu'elle porte) ? Aucun effet dans ce
   lot.
3. **Réalisé par le lot QF-TEN (22/11/2026)**, sans `remediationList`, pour la fiche et l'assistant ; la vue « Correctifs » ne l'utilise pas encore. Question d'origine : **Lire `sumremediation`** dans la synchronisation (même appel `POST /rest/analysis`, champs `solutionID`, `solution`,
   `remediationList`, `pluginID`, en liste blanche) pour fusionner les libellés d'un même correctif ? Demanderait une page
   d'analyse de plus par synchronisation et une migration (table des correctifs).
4. **Lire `latest_version`** d'AlgoLightHouse (exclu au lot ALH6) pour faire entrer les CVE exposées dans la vue par correctif
   (« passer à la version x ») ? Élargissement de liste blanche et migration additive ; ce n'est pas la preuve qu'elle corrige
   chaque CVE.
5. **Base de dates de fin de vie** (par exemple endoflife.date) : ce serait une nouvelle source de veille, sur Internet, à
   décider (flux, liste fermée, conditions d'usage).

### Non vérifié

Aucune donnée réelle : forme réelle de `seolDate` et de `patchPubDate` sur les contrôles de systèmes non supportés de
l'instance (le relevé du 16/11/2026 nomme les champs, `seolDate` valant « -1 » quand elle ne s'applique pas) ; part des
contrôles dont la solution est identique d'une machine à l'autre ; forme réelle de `json_data` d'AlgoLightHouse (toujours
nulle sur les exemples, lot ALH6) : la mention « Fin de support » des services peut ne jamais paraître. Rendu vu sur un **banc
local** (API réelle sur une base temporaire du PostgreSQL de test, servie par Vite ; 150 machines, 421 failles en 15
correctifs et un groupe sans correctif, six machines en fin de support, une faille exploitée sans correctif connu ; Chromium,
clair et sombre, 1 440 et 390 px : vue par correctif et ses deux fenêtres, fiche d'une faille, failles filtrées, machines en
liste filtrée, fiche, parc, vue d'ensemble, rapport ; axe `wcag2a`/`wcag2aa` sans violation, aucun débordement de page), pas
dans la pile complète ; la CSP n'a pas été vérifiée sur le banc (serveur de développement), seulement par les tests de
l'interface. À 390 px, les tables du détail d'un correctif sont serrées (colonnes étroites). Le parcours Playwright ajouté
(`zzz…-vulnerabilites-correctifs.spec.ts`) et le parcours adapté (`zzz…-vulnerabilites-fiche.spec.ts`) n'ont pas été joués
(CI seulement). Docker et Node 26.

### Points ouverts (hors lot)

1. Les cinq questions ci-dessus.
2. Criticité métier des machines (point ouvert 3 de l'addendum « lot S1 ») : non réalisée.
3. Fin de support au niveau de la **technologie** d'AlgoLightHouse : la liste `/technologies` ne porte pas `version_status`
   dans ce qui est lu.

## Addendum du 19/11/2026 — lot R1 : barre de recherche globale

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucun stockage nouveau, **aucun appel sortant**, aucune dépendance ni extension PostgreSQL nouvelle, rien de nouveau chez
l'assistant (ni outil, ni texte envoyé au modèle). Réalise la barre de recherche du point 15 et de V11 ; lève le point ouvert
6 de l'addendum « lot PC1 ».

### Demande du RSSI (19/11/2026)

« La possibilité depuis une barre de recherche de trouver une CVE même si non détectée sur le parc. La barre de recherche
peut trouver n'importe quel asset, par IP, nom, nom d'application. »

### Réalisation

- **Paquet partagé** (`packages/shared/src/recherche-vulnerabilites.ts`, testé en table) : schéma de la demande (`q` rogné, 2 à
  200 caractères, aucun autre paramètre) et de la réponse (six groupes bornés à 8 éléments, nombre total, `cveInconnue`),
  `estIdentifiantCve`, `ressembleACve`, `motifLitteral` (`\`, `%` et `_` échappés), `machineCorrespond` (règle commune à la
  barre et à la liste « Machines »), `etatCveRecherche` (état d'une CVE en clair).
- **Route** `GET /api/vulnerabilites/recherche?q=` (`vulnerabilites:lire`, `apps/api/src/vulnerabilites/recherche.ts`) : lecture
  seule, aucune entrée de journal (comme les listes, le texte cherché n'est pas tracé). Six lectures en parallèle :
  - **CVE** : par début d'identifiant dans la veille (`vulnerabilites_veille_cve`) et dans ce qui est détecté
    (`vulnerabilites_constat_cves`, `vulnerabilites_alh_alerte_cves`, `vulnerabilites_alh_technologie_cves`) ; sinon par texte
    dans la veille (éditeurs et produits de NVD, le tiret bas lu aussi comme une espace ; description ; éditeur, produit et
    nom du catalogue KEV). Ordre : identifiant exact, puis CVE détectée sur une machine que la personne lit, puis la plus
    récente ; aucun nombre lié à ce qu'elle ne lit pas n'entre dans l'ordre. Pour chaque CVE rendue : machines lisibles où
    Tenable la détecte, machines lisibles reliées à un produit rattaché (« déclarée »), actifs exposés lisibles
    (`surfaceDesCves`), drapeau sans nombre `horsLecture` pour le reste (lot ALH5), gravité et score de NVD, catalogue KEV,
    `veille` (connue de la veille locale) et `fiche` (la fiche d'une CVE du lot PC4 s'ouvre : connue de la veille, d'un
    contrôle ou exposée) ;
  - **identifiant CVE bien formé** que ni la veille ni aucune détection ne cite : `cveInconnue: { cve }`, sans aucun appel
    sortant. L'objet est prévu pour qu'un lot suivant y ajoute une action (consultation de NVD à la demande, décision du RSSI
    en attente) ;
  - **machines internes** : `FaillesDetectees.machinesRangees` (droits du périmètre effectif, liste « Machines »), filtrées par
    `machineCorrespond` (nom ou système partiels, casse ignorée ; adresse IP par préfixe, l'adresse exacte comprise),
    correspondance exacte d'abord puis l'ordre du rang ;
  - **actifs exposés** : `SurfaceExterneAlh.actifs` (liste « Actifs », mêmes droits, même filtre sur le nom de domaine ou
    l'adresse IP) ;
  - **applications** : produits surveillés (registre de l'organisation, lu avec `lire` comme sa liste ; éditeur, nom, version
    ou CPE) et leurs machines reliées lisibles (trois nommées, les autres comptées) ; technologies d'AlgoLightHouse
    (`SurfaceExterneAlh.technologies` : versions encore détectées sur des actifs lisibles) et leurs actifs ; contrôles de
    Tenable par leur nom ou leur numéro (`FaillesDetectees.constats`, filtre par défaut de « Failles détectées » : présents sur
    une machine lisible, encore à traiter). Un début d'identifiant CVE ne cherche pas d'application.
  Les groupes des machines, actifs, technologies et contrôles appellent les services des listes avec la saisie telle quelle :
  leur nombre total est celui de la liste ouverte par « tout voir ».
- **Interface** (`apps/web/src/vulnerabilites/RechercheVulnerabilites.tsx`, `recherche.ts`) : barre placée dans la mise en
  page commune (`Layout.tsx`), sous les onglets du module, sur **toutes** ses pages, pour qui a `lire`. Champ `combobox` nommé
  « Rechercher une CVE, une machine, une adresse IP ou une application » ; délai de frappe de 300 ms, appel précédent annulé
  (signal passé au client d'API) ; panneau de résultats groupés (`listbox`, `group`, `option`, option active désignée par
  `aria-activedescendant`), zone de statut qui annonce les nombres ; flèches haut et bas, Entrée, Échap (ferme, puis efface).
  État de chaque CVE dit en texte, la teinte du liseré le double. Feuille `packages/ui/src/neon-recherche.css` (jetons de la
  charte, clair et sombre, ni px ni rem, aucun style en ligne).
- **Pages ouvertes** (paramètres d'adresse relus à chaque navigation, la page déjà affichée comprise) : CVE → « Veille »
  (`?q=&cve=`, fiche illustrée de la CVE) ; CVE sans fiche ouvrable → « Surface externe », onglet « Technologies » cherché sur
  la CVE ; machine → « Machines » (`?machine=`, fiche lue par la route existante, 404 pour l'illisible) ; actif → « Surface
  externe », onglet « Actifs » filtré sur sa valeur, fiche ouverte (`?onglet=actifs&q=&actif=`) ; produit → « Produits
  surveillés » (`?produit=`) ; technologie → onglet « Technologies » cherché sur son nom ; contrôle → « Failles détectées »
  (`?constat=`). « Tout voir » : « Veille », « Machines », onglets « Actifs » et « Technologies », « Failles détectées »
  (`?q=`) ; aucun pour les produits surveillés (le registre ne se cherche pas) ni pour une saisie de plus de 100 caractères
  (borne des listes).
- **Mesure** (PostgreSQL de test local, données fictives : 10 000 CVE de la veille, 150 machines, 2 000 contrôles, 10 000 CVE
  de contrôles, 16 000 détections ; administrateur et lecteur d'un périmètre) : 160 à 300 ms par recherche, quelle que soit la
  saisie (début d'identifiant, texte qui trouve les 10 000 CVE, adresse IP, nom de machine, nom de contrôle, rien) ; réponse
  de 0,3 à 2,5 Kio. `EXPLAIN ANALYZE` de la recherche par texte dans la veille : balayage séquentiel, 7,5 ms sur 10 000 CVE.
  Le coût fixe vient des lectures des listes réutilisées (rang des machines, contrôles). **Aucun index ajouté.**

### Choix de réalisation, à confirmer par le RSSI

- **Emplacement** : une seule barre dans la mise en page commune, sur toutes les pages du module (y compris la vue
  d'ensemble), sous les onglets ; la recherche de pages du menu (Ctrl K) reste distincte.
- **« Nom d'application »** couvre trois sources : produits surveillés, technologies d'AlgoLightHouse et **noms des contrôles
  de Tenable** (« Serveur applicatif 9.0.x < 9.0.99 … »), qui sont souvent le seul endroit où le nom d'une application
  installée apparaît. Les services exposés d'AlgoLightHouse ne sont pas cherchés à part (ils sont portés par les actifs).
- **CVE non détectée** : elle s'ouvre dans la fiche illustrée d'une CVE (lot PC4), dans l'écran « Veille ». Une CVE présente
  seulement chez d'autres (illisible) est trouvée et dite « présente hors des périmètres que vous lisez », sans nombre ni nom,
  comme la fiche et la veille (lot ALH5).
- **Machines** : « présente » compte les détections de Tenable et, à part, les machines reliées à un produit rattaché ; une
  CVE déclarée n'est pas dite « détectée ».
- **Liste « Machines »** : sa recherche suit désormais la même règle (casse ignorée, adresse IP, système) ; elle ne cherchait
  que dans le nom, en tenant compte de la casse.
- **Identifiant bien formé et inconnu** : signalé même quand d'autres CVE commencent par lui (« CVE-2026-1234 » inconnue,
  « CVE-2026-12345 » connue).

### Non vérifié

Aucune donnée réelle. Rendu vu sur une pile locale sans Docker (API et Vite, Chromium, clair et sombre, 1 440 et 390 px) avec
une réponse remplacée par des données fictives ; parcours Playwright ajouté
(`zzz…-vulnerabilites-recherche.spec.ts`) joué sur cette pile (axe `wcag2a`/`wcag2aa` sans violation, aucune violation de CSP
relevée par la console), à rejouer en CI ; la CSP stricte du serveur de production n'a pas été vérifiée hors CI. Durée sur un
parc réel ; Docker et Node 26.

### Points ouverts (hors lot)

1. **Consultation de NVD à la demande** pour une CVE inconnue de la veille locale (décision du RSSI en attente) : ce serait un
   appel sortant porté par l'exécutant, sur le flux `veille-vulnerabilites`, déclenché par une personne.
2. Les choix ci-dessus.
3. Recherche dans les **avis du CERT-FR et du CERT Santé** (identifiant d'avis, titre) depuis la barre : non faite (l'écran
   « Veille » la fait déjà).

## Addendum du 19/11/2026 — lot L1 : lisibilité des alertes de la veille et pastilles de source

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucun changement d'API ni de schéma, aucun appel sortant, aucune dépendance nouvelle, aucune image téléchargée, rien chez
l'assistant.

### Demande du RSSI (19/11/2026)

« Il faudrait un petit logo sur l'alerte pour savoir si ça vient du NVD ou du CERT etc., et mettre en forme l'alerte car à
lire c'est compliqué, un visuel de l'alerte sauf si tu l'as déjà fait. »

### Réalisation

- **Pastilles de source** (`apps/web/src/vulnerabilites/pictos-sources.ts`, `PictoSource.tsx`) : un composant unique pour les
  cinq sources de la veille et les deux connecteurs. Aucun logo officiel ni image de marque : chaque pastille est dessinée en
  SVG pour la charte, avec un sigle, une forme et une teinte qui lui sont propres, de sorte que la couleur n'est jamais seule
  à distinguer.

  | Source | Sigle | Forme | Teinte | Nom accessible |
  |---|---|---|---|---|
  | `cisa-kev` | KEV | bouclier | rouge | Source : catalogue KEV de la CISA |
  | `nvd` | NVD | rectangle | marine | Source : NVD (NIST) |
  | `epss` | EPSS | pilule | orange | Source : EPSS (FIRST) |
  | `cert-fr` | FR | fanion | bleu | Source : CERT-FR (ANSSI) |
  | `cert-sante` | CS | octogone | vert | Source : CERT Santé |
  | `tenable` | TEN | parallélogramme | violet | Source : Tenable |
  | `algolighthouse` | ALH | hexagone | gris | Source : AlgoLightHouse |

  Sigle dans la teinte « accent » sur le fond « doux » de la même teinte (jetons `--carte-*`, contraste AA en clair et en
  sombre). Nom complet en info-bulle ; nom accessible `role="img"` « Source : … » là où aucun texte voisin ne nomme la source
  (cartes des alertes et avis, liste des sources d'une CVE, en-tête de la fiche illustrée, tableau des sources), pastille
  décorative (`aria-hidden`) là où le texte la nomme déjà (marques d'exploitation, recommandations de la fiche, écran
  « Alertes », fenêtre d'alerte critique, barre de recherche : sans info-bulle dans la liste de choix).
- **Alertes et avis** (`AvisVeille.tsx`) : le tableau dense devient une liste de cartes, une par publication : pastille et nom
  court de la source, nature (« Alerte » ou « Avis », pictogramme et mot), identifiant, date, titre en titre de niveau 3,
  résumé limité à trois lignes, produit cité et mentions du CERT Santé (liste de définitions), marques, CVE citées en boutons
  (six, puis « et N autres ») qui ouvrent la fiche illustrée de la CVE (lot PC4), « Ouvrir la fiche » et lien vers l'original
  (nouvel onglet, `rel="noopener noreferrer"`, `referrerPolicy="no-referrer"`). Recherche, pagination et textes d'état vide
  inchangés.
- **Fiche d'une alerte ou d'un avis** : aucune n'existait (la fiche illustrée ne connaît que constat, faille déclarée, CVE et
  alerte d'AlgoLightHouse) ; une fenêtre de l'écran « Veille » la rend à partir de l'élément déjà lu par la liste, sans appel
  nouveau : tout le résumé, découpé en paragraphes et listes, mentions, toutes les CVE citées (chacune ouvre sa fiche), lien
  vers l'original. Le résumé reste du **texte simple** : la veille le range sur une ligne (`texteExterneValide` refuse les
  caractères de contrôle), la découpe (`blocsTexte`) ne fait que reconnaître les puces intégrées (« - », « – », « • », « * »
  entre espaces après une ponctuation de fin, deux au moins) et, si un jour il y en a, les retours à la ligne ; React échappe
  tout, aucun `dangerouslySetInnerHTML`.
- **Failles connues** (`ListeFailles`, écran « Veille », après une recherche) : une carte par CVE, pastilles des sources qui
  l'ont publiée (avec EPSS quand un score existe, AlgoLightHouse quand elle est exposée), puis un fait par ligne : gravité CVSS
  et vecteur, exploitation (marques et première source), EPSS (FIRST), produit touché, exposition. Mêmes données qu'avant.
- **Fiche illustrée** : ligne « Sources » dans l'en-tête (sources dont la fiche reprend quelque chose : origine, faits de la
  priorité, vecteurs, correctif, recommandations), pastille sur chaque recommandation ; `referrerPolicy="no-referrer"` ajouté
  au lien d'un avis cité.
- Feuille `packages/ui/src/neon-veille.css` (jetons de la charte, clair et sombre, ni px ni rem, aucun style en ligne),
  exportée par `packages/ui` ; aide de l'écran « Veille » complétée.

### Choix de réalisation, à confirmer par le RSSI

- **Alerte qui se détache** : liseré, fond et pastille « Alerte » rouges pour une **alerte du CERT-FR** seulement (règle déjà
  retenue par les recommandations de la fiche, lot PC4). Le CERT Santé range toutes ses publications comme « alerte » : elles
  gardent le mot « Alerte », au trait orange, sans le fond rouge, pour qu'une alerte du CERT-FR reste rare et visible.
- **Marques d'une alerte ou d'un avis**, tirées de ce que la veille range déjà : « Exploitation avérée (alerte du CERT-FR) »
  pour une alerte du CERT-FR qui cite au moins une CVE (règle V26 de la plateforme), « Exploitée selon le CERT Santé » et
  « Preuve de concept disponible (CERT Santé) » d'après la fiche lue. « Présente sur le parc » et « exposée sur Internet » ne
  sont **pas** affichées dans la liste : la réponse de la liste des avis ne les porte pas, et l'API n'a pas été élargie ; elles
  se lisent dans la fiche de chaque CVE.
- **Sigles** courts propres à la plateforme (« FR » pour le CERT-FR, « CS » pour le CERT Santé, « TEN », « ALH ») ; le nom
  complet est toujours donné à côté, au survol ou aux lecteurs d'écran.

### Non vérifié

Aucune donnée réelle. Rendu vu sur une pile locale sans Docker (API et Vite, Chromium, clair et sombre, 1 366 et 390 px)
avec des réponses remplacées par des données fictives ; parcours Playwright ajouté à
`zzz…-vulnerabilites-veille.spec.ts` (clair 1 366 px, sombre 390 px : cartes, pastilles nommées, lien sans référent, aucun
débordement horizontal, fiche ouverte au clavier, CVE citée vers sa fiche, axe `wcag2a`/`wcag2aa` sans violation) joué sur
cette pile, à rejouer en CI ; CSP stricte du serveur de production vérifiée en CI seulement. Forme réelle des résumés du
CERT-FR et du CERT Santé (présence de puces) non vérifiée sur des données réelles. Docker et Node 26.

### Points ouverts (hors lot)

1. « Présente sur le parc » et « exposée sur Internet » dans la liste des alertes et avis : à ajouter à la réponse de la liste
   (lecture par CVE citée, mêmes règles de lecture que la recherche, lot ALH5) si le RSSI le veut.
2. Recherche des alertes et avis depuis la barre du module (point ouvert 3 du lot R1).
3. Les choix ci-dessus.


## Addendum du 19/11/2026 — lot I1 : intégrations configurées dans la page Plateforme, état en lecture seule dans les outils

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucune route d'API ajoutée, retirée ni modifiée, aucun droit changé, aucune dépendance, aucun appel sortant nouveau, rien chez
l'assistant. Réalise l'addendum du 19/11/2026 de l'[ADR 0076](0076-module-integrations.md).

### Décision du RSSI (19/11/2026)

Les intégrations se configurent dans la configuration de la plateforme, et nulle part ailleurs. Les outils qui exploitent une
intégration n'affichent qu'un lien « Configurer l'intégration » (visible de qui a le droit de la voir) et l'état en lecture
seule (date de la dernière synchronisation, erreur éventuelle). La veille (sources publiques sans clé) n'est pas un connecteur
du module Intégrations : elle reste dans l'écran « Veille », avec « Collecter maintenant » et son activation.

### Réalisation

- **Carte « Intégrations » de la page Plateforme** (`apps/web/src/pages/Administration.tsx`, `administration-droits.ts`) : le
  panneau `IntegrationsPanel` (ancien écran : connecteurs, catalogue, configuration, clés, activation du flux, « Tester la
  connexion », « Synchroniser maintenant » pour Tenable **et** AlgoLightHouse, exécutions) s'ouvre dans la fenêtre de carte
  commune (largeur « fiche », titre non répété). Visible si et seulement si la personne a `integrations:lire`, droit de
  l'ancienne rubrique. Rangée après « Assistant RSSI », avant « Import et export ».
- **Menu et adresses** : la destination « Intégrations » du menu Pilotage est retirée (et donc de la recherche de pages
  Ctrl K, qui reprend le menu) ; `/integrations` redirige vers `/plateforme/integrations` (lien profond qui ouvre la carte) ;
  le registre des flux (`packages/shared/src/flux-externes.ts`, champ `reglage` des flux `tenable` et `algolighthouse`) et
  l'aide pointent vers la carte (« Plateforme > Intégrations »).
- **Composant commun** `apps/web/src/integrations/EtatIntegration.tsx` (règle pure dans `etat-integration.ts`) : par instance,
  pastille d'état, date de la dernière synchronisation, dernière complète, **erreur** de la dernière synchronisation en lecture
  (message déjà rendu par l'API, inchangé), complément facultatif (bilan, périmètres non reliés), puis le lien
  `LienConfigurerIntegration` si l'appelant a calculé `integrations:lire` (depuis le 19/11/2026, lot F1 :
  `integrations:administrer`, voir ci-dessous). Aucun bouton. Utilisé par « Failles détectées »
  (Tenable) et « Surface externe » (AlgoLightHouse, avec son état « À jour / incomplète / en échec » d'avant) ; la « Vue
  d'ensemble » garde ses capteurs (même règle d'état, erreur ajoutée en lecture) et reçoit le lien.
- **Veille** : après « Collecter maintenant », le message dit « N collectes de veille demandées : l'exécutant les traite à son
  prochain passage. Les connecteurs (Tenable, AlgoLightHouse) ne sont pas concernés. » ; l'aide et le guide d'installation le
  précisent.
- **Correctif de la fenêtre de carte** : Mantine ferme toutes les fenêtres ouvertes sur Échap ; une fenêtre ouverte depuis le
  panneau d'une carte (configuration d'une instance, exécutions, validation du flux, et de même pour les autres cartes)
  fermait aussi la carte. La fenêtre de carte ignore désormais sa fermeture tant qu'une autre fenêtre est ouverte au-dessus
  (`fenetreAuDessus`) ; sans fenêtre au-dessus, Échap la ferme comme avant.

### Frontière des réglages, à valider par le RSSI

| Réglage | Où il est | Motif |
|---|---|---|
| Adresse, port, autorité de certification, délai d'une requête (Tenable, AlgoLightHouse) | **Carte « Intégrations »** (déjà là) | Configuration du connecteur |
| Clés d'API (écriture seule) | **Carte « Intégrations »** (déjà là) | Secret du connecteur |
| Gravités lues par la synchronisation de Tenable | **Carte « Intégrations »** (déjà là) | Filtre de la lecture du connecteur |
| Activer / désactiver un connecteur (ouverture du flux) | **Carte « Intégrations »** (déjà là) | Configuration du connecteur |
| « Tester la connexion », « Synchroniser maintenant » (Tenable et AlgoLightHouse), exécutions | **Carte « Intégrations »** (déjà là) | Actions du connecteur |
| Dépôts Tenable ↔ périmètres (« Machines », onglet « Dépôts Tenable ») | Laissé dans le module | Réglage métier (lecture par périmètre) |
| Périmètres AlgoLightHouse ↔ périmètres (« Surface externe », onglet « Périmètres ») | Laissé dans le module | Réglage métier |
| Liaisons actif exposé ↔ machine, « Relier en masse » (« Surface externe », onglet « Actifs ») | Laissé dans le module | Réglage métier |
| Produits surveillés reliés aux machines, rapprochements | Laissé dans le module | Réglage métier |
| Rôles des machines (front, back, base) | Laissé dans le module | Réglage métier |
| Seuils de priorité et délais de correction | Laissé dans le module | Réglage métier |
| Exceptions (risque accepté) | Laissé dans le module | Décision métier |
| Mots à ne pas masquer | Laissé dans le module | Réglage métier de l'assistant |
| Activation de la veille, « Collecter maintenant » | Laissé dans le module (« Veille ») | Pas un connecteur (décision du RSSI) |

**Supprimé des écrans du module** : seulement les renvois textuels « Pilotage > Intégrations » (« Failles détectées »,
« Surface externe », « Vue d'ensemble », listes vides des dépôts Tenable et des périmètres AlgoLightHouse), remplacés par le
lien ou par « ils apparaissent après une synchronisation du connecteur ». Constat du relevé : **aucun** bouton de test, de
synchronisation, de connexion, de saisie d'adresse ou de clé, ni aucun appel en écriture à `/api/integrations/...`, n'existait
dans `apps/web/src/vulnerabilites/` ; « Synchroniser maintenant » d'AlgoLightHouse était déjà dans l'écran des intégrations.
Un test de l'interface garde cette absence (aucune mention de `/api/integrations`, « Synchroniser maintenant », « Tester la
connexion » ni `PasswordInput` dans les fichiers du module).

**Routes d'API devenues sans appelant** : aucune. Les routes du module Intégrations sont appelées par la carte, celles de
l'état (`/api/vulnerabilites/synchronisation`, `/api/vulnerabilites/surface/etat`) par les écrans du module.

### Choix de réalisation, à confirmer par le RSSI

- **Place de la carte** : après « Assistant RSSI », avant « Import et export » ; pictogramme « réseau », teinte bleue.
- **Lien même sans instance** : avec le droit, « Configurer l'intégration » apparaît aussi quand aucune instance n'est
  configurée (pour en ajouter une) ; sans le droit, le texte dit qu'un administrateur des intégrations l'ajoute dans la page
  Plateforme.
- **Droit du lien** : `integrations:lire` (celui de la carte), même si seul `integrations:administrer` permet de modifier.
  **Tranché par le RSSI le 19/11/2026** (réalisé avec le lot F1) : le lien n'est visible que de qui peut **administrer** les
  intégrations (`integrations:administrer`) ; un compte qui lit sans administrer voit l'état, pas le lien. La carte de la
  Plateforme garde son droit (`integrations:lire`). Règle unique `peutConfigurerIntegration`
  (`apps/web/src/integrations/etat-integration.ts`), appelée par les trois écrans.
- **Recherche Ctrl K** : elle ne liste que les pages du menu ; « Intégrations » n'y figure plus (la page « Plateforme » oui).
  Indexer les cartes de la Plateforme serait un ajout à décider.
- **Échap dans les fenêtres imbriquées** : correctif appliqué à toutes les cartes de la Plateforme et de la Configuration
  système (même fenêtre commune).

### Non vérifié

Aucune donnée réelle. Parcours Playwright joués sur une pile locale sans Docker (API et Vite, Chromium) : carte, redirection,
lien et son droit (compte fictif à `vulnerabilites:lire` seul), absence de réglage dans les trois écrans, Échap, axe
`wcag2a`/`wcag2aa` sans violation sur la carte ; à rejouer en CI. CSP stricte du serveur de production vérifiée en CI
seulement. Docker et Node 26.

### Points ouverts (hors lot)

1. Les choix ci-dessus.
2. Indexer les cartes de la Plateforme dans la recherche de pages (Ctrl K).


## Addendum du 19/11/2026 — lot F1 : fréquence de synchronisation réglable par connecteur et par source de veille

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive
`090`, une route d'API ajoutée, un champ ajouté à la création et à la modification d'une instance de connecteur, aucune
dépendance, aucun flux sortant nouveau (seule la cadence change), rien chez l'assistant, `scripts/exploitation-worker.py` et
`docker-compose.yml` inchangés.

### Décision du RSSI (19/11/2026)

« Pour la synchro des connecteurs je propose de définir dans chaque connecteur l'occurrence, avec un avertissement si c'est
trop. Les paquets installés sur une machine changent peu alors qu'une CVE sort très souvent ; donc Tenable une fois par jour
mais la veille plusieurs fois, et si la veille correspond à un composant alors il y a une alerte si c'est critique. » Un
réglage par source de veille, selon le tableau validé :

| Source | Choix | Par défaut | Avertissement affiché |
|---|---|---|---|
| Veille : CERT-FR, CERT Santé, catalogue KEV (CISA) | 1 h, 2 h, 4 h, 12 h, 24 h | 2 h | aucun |
| Veille : NVD | 2 h, 4 h, 12 h, 24 h | 2 h | NVD demande de ne pas être lu automatiquement plus d'une fois toutes les deux heures (plancher non contournable, y compris par l'API) |
| Veille : EPSS | 24 h, fixe (affiché, non modifiable) | 24 h | les scores ne sont publiés qu'une fois par jour |
| Tenable Security Center | 6 h, 12 h, 24 h, 7 jours | 24 h | en dessous de 24 h : charge sur Security Center pour un inventaire qui change peu |
| AlgoLightHouse | 12 h, 24 h, 7 jours | 24 h | en dessous de 24 h : limite d'appels de l'éditeur inconnue |

Ajout du même jour : le lien « Configurer l'intégration » des outils n'est visible que de qui peut **administrer** les
intégrations (voir l'addendum « lot I1 », point « Droit du lien »).

### Réalisation

- **Modèle** (`packages/shared/src/frequences-synchronisation.ts`) : listes fermées par source et par type, valeurs par défaut,
  schéma du corps (`FrequenceVeilleBody`, nombre entier d'heures), fonctions pures `prochaineEcheance`, `echeanceAtteinte`,
  `referenceApresDemande`, `prochaineAffichee`, `avertissementVeille`, `avertissementConnecteur`, `libelleFrequence`.
- **Migration `090_frequences_synchronisation.sql`** (additive) : `vulnerabilites_veille_sources.frequence_heures`,
  `.planifiee_le`, `.version` ; `integrations.frequence_heures` ; `vulnerabilites_tenable_etat.planifiee_le` et
  `vulnerabilites_alh_etat.planifiee_le`. Contraintes CHECK recopiant les listes (NVD 2 h au moins et EPSS 24 h garantis en
  base) ; NULL = valeur par défaut du code. L'ancien créneau quotidien (`creneau`) n'est plus lu ; il reste en place.
- **Planification** (tic de l'API, `veille.ts`, `tenable.ts`, `surface-externe.ts`) : « au plus une par jour » devient « au
  plus une par période réglée », comptée depuis la dernière demande **automatique** (`planifiee_le`).
- **API** : `GET /api/vulnerabilites/veille/etat` rend par source `frequenceHeures`, `prochaineCollecte` et `version` ;
  `PUT /api/vulnerabilites/veille/sources/:source/frequence` (`vulnerabilites:administrer`, If-Match sur la version de la
  source, 422 hors liste, 422 pour EPSS, journal `vulnerabilites.veille.frequence` : source, ancienne et nouvelle fréquence) ;
  instance de connecteur : champ `frequenceHeures` de `POST /api/integrations/instances` et `PATCH
  /api/integrations/instances/:id` (`integrations:administrer`, If-Match sur la version de l'instance comme le reste de sa
  configuration, 422 hors liste du type, journal `integration.frequence` en plus de `integration.modifiee`) ;
  `IntegrationDto.frequenceHeures` ; `GET /api/vulnerabilites/synchronisation` et `/surface/etat` rendent `frequenceHeures`
  et `prochaineSynchronisation` (null si l'instance n'est pas prête : inactive, clé manquante ou flux fermé).
- **Interface** : composant `ChampFrequence` (liste native, avertissement « Attention : … » en description du champ, relié par
  `aria-describedby`, liseré et teinte de la charte en doublure du mot) ; écran « Veille », colonne « Fréquence » du tableau
  des sources (liste pour qui administre le module, texte sinon, EPSS « Une fois par jour (fixe) », avertissements de NVD et
  d'EPSS, prochaine collecte prévue) ; fenêtre « Configurer » / « Ajouter » de la carte « Intégrations » (fréquence de
  l'instance, avertissement affiché avant l'enregistrement, sans blocage) ; tuiles : « Synchronisation automatique : … » au
  lieu de « Synchronisation quotidienne » ; `EtatIntegration` (Failles détectées, Surface externe) : fréquence et prochaine
  synchronisation en lecture seule.
- **Alertes** : règles inchangées. L'évaluation tourne à la fin de chaque collecte reçue (`apresReception`, après le
  rapprochement d'une collecte NVD ou CERT Santé) ; un test le prouve désormais pour une collecte **planifiée** : une CVE
  exploitée (KEV) et critique qui touche un produit surveillé relié à une machine ouvre son alerte critique à la collecte NVD
  qui l'apporte (déclencheur `collecte-nvd`).

### Rangement, et pourquoi

- **Veille** : dans `vulnerabilites_veille_sources` (ligne par source, qui portait déjà le créneau), comme demandé.
- **Connecteur** : la fréquence est une colonne de `integrations`, pas des tables d'état du module (`vulnerabilites_tenable_etat`,
  `vulnerabilites_alh_etat`). C'est un réglage de l'instance : il se modifie par la même route, le même droit et la même
  version (If-Match) que sa configuration, il est journalisé avec elle, il survit à la remise à vide du travail comme
  l'instance (les tables d'état sont créées à la volée par le planificateur, sans version, et effacées avec le travail), et
  une colonne permet la contrainte CHECK par type, que le JSON de configuration n'aurait pas eue simplement. La **référence
  de planification** (`planifiee_le`), elle, est un état : elle va dans les tables d'état de chaque connecteur.

### Planification, échec et bornes

- **Référence consommée avant l'inscription**, dans la même transaction (comme l'ancien créneau) : une collecte ou une
  synchronisation perdue, expirée ou en **échec** n'est pas redemandée avant la période suivante ; rien ne repart à chaque tic.
  « Collecter maintenant » et « Synchroniser maintenant » restent le moyen de relancer tout de suite, avec leurs garde-fous
  (droit, une demande en file ou en cours à la fois, quinze minutes entre deux demandes manuelles, débit par personne).
- **Aucune dérive** : tant que le retard est inférieur à une période, la référence rangée est l'échéance théorique, pas
  l'instant du tic (le tic d'une minute n'accumule pas de décalage) ; au-delà (panne, fréquence raccourcie), elle repart de
  maintenant : **une seule** demande, jamais de rattrapage en rafale. Une collecte de la source déjà en file ou en cours tient
  lieu de la demande automatique (pas de double demande). EPSS ne passe que quand la file de la veille est vide.
- **Fenêtre NVD** : inchangée ; elle part de la fin de la dernière collecte réussie et remonte au plus **sept jours** (borne du
  code, sous la limite de 120 jours de l'API NVD), un jour pour la première. Toutes les deux heures, la fenêtre ne couvre que
  deux heures de modifications : moins de pages par collecte qu'avant. Le plancher de deux heures vaut pour les demandes
  automatiques ; « Collecter maintenant » garde ses garde-fous (point à confirmer ci-dessous).
- **Exécutant** (`scripts/exploitation-worker.py`, passage chaque minute, `VEILLE_MAX_PAR_PASSAGE = 2`,
  `VEILLE_BUDGET_SECONDES = 120`, expiration d'une collecte non réclamée à trente minutes) : au pire quatre collectes dues au
  même tic (sources à une heure), plus EPSS une fois par jour, sont réclamées en deux ou trois passages ; aucun changement
  nécessaire ni fait.

### Choix de réalisation, à confirmer par le RSSI

- Avertissement de NVD et d'EPSS affiché **en permanence** sous leur réglage (il explique la liste) ; ceux des connecteurs
  seulement sous 24 h.
- La fréquence d'une source part dès le choix dans la liste (pas de bouton « Enregistrer » dans le tableau) ; celle d'un
  connecteur avec « Enregistrer la configuration ».
- Remise à vide du travail : les sources de la veille sont effacées avec lui (règle existante), leur fréquence revient donc à
  la valeur par défaut ; celle des connecteurs suit l'instance.
- « En retard » d'une source (`VEILLE_RETARD_HEURES`, 36 h sans réussite) inchangé quelle que soit la fréquence.
- Journal : chaque collecte demandée, réclamée et terminée garde ses trois entrées ; avec quatre sources toutes les deux heures,
  environ 150 entrées par jour au lieu d'une quinzaine, et une cinquantaine de lignes par jour dans le journal des collectes,
  sans purge (aucune n'existait).

### Non vérifié

Aucune donnée réelle, aucune source ni aucun connecteur joint. Planification prouvée par des tests sur PostgreSQL avec horloge
injectée ; tenue réelle de l'exécutant à cette cadence non mesurée (pile Docker non rejouée ici). Parcours Playwright
`zzz…-vulnerabilites-frequences.spec.ts` joué sur une pile locale sans Docker (API et Vite, Chromium), à rejouer en CI ; CSP
stricte du serveur de production vérifiée en CI seulement. Docker et Node 26.

### Points ouverts (hors lot)

1. « Collecter maintenant » pour NVD reste possible quinze minutes après la précédente demande manuelle : faut-il lui appliquer
   aussi le plancher de deux heures ?
2. Purge du journal des collectes de la veille et des exécutions des connecteurs (volume multiplié par la cadence).
3. Les choix ci-dessus.


## Addendum du 19/11/2026 — lot N1 : import de scans Nessus (fichier .nessus)

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive
`093`, trois routes d'écriture et une route de lecture ajoutées, aucune dépendance, **aucun flux sortant**, rien chez
l'assistant, `scripts/exploitation-worker.py`, `scripts/integration-http.py` et `docker-compose.yml` inchangés.

### Décisions du RSSI (19/11/2026)

1. **Connecteur à part**, « Nessus, import de fichier », dans le catalogue de la carte « Intégrations » : sans adresse, sans
   clé, sans flux sortant, sans exécutant, avec un bouton « Importer un scan » sur l'instance (aucune action de connecteur dans
   les écrans du module). Machines et failles apparaissent dans le module, marquées de leur source ; une machine aussi vue par
   Security Center apparaît deux fois (pas de fusion).
2. **Disparition par machine scannée** : pour chaque machine du fichier, une faille qui n'y figure plus est disparue (même
   traitement qu'après une synchronisation complète) ; les machines absentes du fichier ne changent pas.
3. **Lecture dans le navigateur** (`DOMParser`, aucune dépendance) ; seul un extrait en liste blanche part, en JSON, revalidé
   champ par champ par l'API, qui ne lit aucun XML.
4. **Gravités comme Security Center** : critiques et élevées par défaut, réglables par instance ; jamais les contrôles
   informatifs ; filtre appliqué dans le navigateur et revérifié par l'API.

### Réalisation

- **Catalogue** (`packages/shared/src/integrations.ts`) : type `nessus-fichier`, portée `organisation`, champ `gravites` seul
  (`ConfigurationNessusFichier`), `secrets: []`, `pointsAcces: []`, `flux: null`, opération `importer`. `TYPES_INTEGRATION_RESEAU`
  (types avec flux) sert au script, à l'exécutant, à l'état des flux et à la réclamation : le type n'y figure pas (test
  d'architecture). Fréquence : liste vide (`FREQUENCES_CONNECTEUR`), `IntegrationDto.frequenceHeures` nul, 422 si une
  fréquence est envoyée ; la contrainte de la migration `090` n'admet que NULL pour ce type, inchangée.
- **Extraction** (`apps/web/src/integrations/nessus.ts`, fonctions pures testées hors navigateur sur une représentation
  minimale d'un nœud XML) : taille de 100 Mo au plus (message avant lecture) ; texte refusé s'il contient `<!DOCTYPE` ou
  `<!ENTITY` (casse ignorée), contrôle fait **avant** le `DOMParser` ; erreur d'analyse (`parsererror`) = refus ; racine
  `NessusClientData_v2` exigée ; au plus 10 000 machines. Seuls `Report` > `ReportHost` sont parcourus (jamais `Policy`).
  Règles de nettoyage recopiées du script de Tenable : textes sur une ligne, balises retirées et entités décodées jusqu'au
  point fixe, bornes de la migration `075`, nom de machine en minuscules (« DOMAINE\NOM » réduit au nom), adresse IP,
  identifiant `uuid:` ou `ip:<adresse>|<nom>` (même fonction `cleMachine`), lien https seul.
- **Champs gardés** — machine : `host-ip` (sinon le nom du `ReportHost` s'il est une adresse), `host-fqdn`, sinon
  `netbios-name`, sinon le nom du `ReportHost` s'il n'est pas une adresse ; `operating-system` (200 caractères) ;
  `HOST_START_TIMESTAMP`/`HOST_END_TIMESTAMP`, sinon `HOST_START`/`HOST_END` (lus à l'heure du poste, sans fuseau) ;
  `host-uuid` s'il a la forme d'un UUID. Contrôle : `pluginID`, `pluginName`, `pluginFamily`, `severity` (1 à 4), `port`,
  `protocol` (en majuscules), `cve` (toutes, 500 au plus), `cvss3_vector`, `cvss3_base_score`, `vpr_score`,
  `exploit_available`, `exploitability_ease` (libellé de l'exploit, comme `exploitEase` de Security Center), `synopsis`,
  `solution`, `see_also` (premier lien https), `vuln_publication_date`, `patch_publication_date`.
- **Champs écartés** (jamais lus ni envoyés) : `plugin_output`, `description`, `Policy` et ses préférences (comptes de
  scan), le nom du scan, `mac-address` et les autres étiquettes d'hôte, `risk_factor`, CVSS v2. **Écartés faute de colonne
  dans le modèle de Security Center** (choix de réalisation, à confirmer) : `svc_name`, CVSS v4 (`cvss4_*`),
  `exploited_by_malware`, `exploited_by_nessus`, `exploit_framework_*`, `in_the_news`, `plugin_publication_date`, et
  `epss_score` (unité, probabilité ou pourcentage, non vérifiée sur un export réel ; la veille lit EPSS chez FIRST par CVE).
- **Éléments hors norme écartés et comptés** (`ECARTS_IMPORT`) : machines sans adresse ni identifiant, machines au-delà de
  5 000 détections, contrôles illisibles, contrôles informatifs, contrôles hors des gravités retenues, CVE mal formées, liens
  refusés, valeurs hors norme (score, vecteur, date, nom, adresse), textes raccourcis à leur borne (marqués « … », comptés).
- **Envoi** : `POST /api/integrations/instances/:id/imports` (début : machines et détections annoncées, éléments écartés ;
  l'API fixe les gravités d'après la configuration de l'instance pour tout l'import), `…/imports/:execution/lots` (machines
  entières et les contrôles qu'elles portent, chacun une fois, aucun orphelin ; 200 machines, 10 000 détections, 5 000
  contrôles et 8 Mio au plus ; le navigateur vise 3 Mio), `…/imports/:execution/fin`. Droit `integrations:administrer`, module
  Vulnérabilités actif, CSRF, limites de débit (10 imports commencés par heure et par personne, 600 lots par dix minutes). Un
  import à la fois par instance ; seule la personne qui l'a commencé le poursuit ; resté sans lot trente minutes, il est clos
  « en échec » au début d'un autre import ou au tic de l'API. Lot qui porte une gravité hors réglage, un champ en trop, une
  forme inattendue : 422, rien n'est rangé. En cas d'arrêt, la fenêtre dit quelles machines sont importées et lesquelles ne
  le sont pas, et clôt l'import (en échec, les machines importées le restent).
- **Rangement** (`apps/api/src/vulnerabilites/import-nessus.ts`) : chaque lot, dans une transaction, est un **passage
  complet pour ses machines** : numéro de passage suivant de l'instance (`vulnerabilites_tenable_etat`), machines (source
  `nessus-fichier`), constats, CVE et détections par `SynchronisationTenable.rangerPassage` (chemin d'écriture de Tenable ; la
  première détection d'un import n'est jamais avancée) ; les détections présentes des autres machines de l'instance, et ces
  machines, sont **reportées** au nouveau numéro ; puis la référence de présence avance. Le fragment `present` des lectures
  est inchangé. Puis, dans la même transaction : suivi (propositions « corrigée, à confirmer »), liaisons avec la surface
  externe, **évaluation des alertes** (déclencheur `import-nessus`).
- **Journal** : `integration.import.debute`, `vulnerabilites.import.lot`, `integration.import.termine` (instance, exécution,
  nombres, gravités ; ni nom de machine, ni adresse, ni nom de fichier, que l'API ne reçoit pas). Historique : exécution
  `importer` de l'instance (« Exécutions » : date, auteur, état, bilan chiffré ou erreur) et table `vulnerabilites_imports`
  (migration `093`, qui élargit aussi la contrainte de `vulnerabilites_machines.source`).
- **Écrans du module** : `GET /api/vulnerabilites/imports/etat` (`vulnerabilites:lire`) ; « Failles détectées » montre
  « Dernier import : date, N machines » et le bilan (composant `EtatIntegration`, nature « import ») ; « Vue d'ensemble »
  compte l'instance parmi ses capteurs ; chaque constat et chaque machine portent « Source : <instance> (<type>) » avec la
  pastille Tenable (`ConstatResumeDto.integration`, `MachineDto.source`). Textes « Tenable Security Center » corrigés là où la
  source peut être Nessus ; « contrôle de Tenable » et « détecté par Tenable » restent exacts.

### Mesures (fichiers fictifs générés, Chromium de la pile locale)

| Fichier | Machines | Lecture dans le navigateur | Mémoire des processus de rendu (avant → pic) | Envoi (lots) |
|---|---|---|---|---|
| 30 Mo | 315 (7 538 détections retenues) | 1,5 s | 545 → 730 Mo | 2,5 s (2) |
| 99 Mo | 1 037 (24 890 détections retenues) | 4,6 s | 553 → 1 037 Mo | 7,5 s (6) |

Le gros du fichier est fait des sorties brutes, analysées par le `DOMParser` mais jamais lues ; la borne de 100 Mo est gardée.
Mesure sur un seul poste, sans réseau entre le navigateur et l'API.

### Périmètres

Security Center rattache ses machines par **dépôt** (lot V4d) ; un fichier `.nessus` n'a pas de dépôt. Les machines importées
sont donc **sans périmètre** : lisibles seulement avec `vulnerabilites:administrer` (règle du point 14), rattachables par les
outils existants (écran « Machines », une machine ou en masse) ; aucun mécanisme de droits nouveau.

### Choix de réalisation, à confirmer par le RSSI

- **Champs écartés faute de colonne** (liste ci-dessus) : ajouter CVSS v4, `exploited_by_malware` (exploitation avérée ?) ou le
  service demanderait d'étendre le modèle des deux sources et la règle de priorité.
- **Pastille** : celle de Tenable (« TEN »), un contrôle Nessus étant un contrôle de Tenable, avec la source en clair à côté ;
  aucune pastille propre, aucun logo.
- **Activation exigée** pour importer ; elle n'ouvre aucun flux.
- **Chaque lot fait foi pour ses machines** et déclenche suivi et alertes ; un import interrompu garde ses lots rangés.
- **Report** de la présence des autres machines à chaque lot (coût proportionnel aux détections présentes de l'instance).
- **Une machine sans contrôle retenu** (aucune faille aux gravités choisies) est importée : ses failles passées disparaissent.
- **Identité d'une machine** : `host-uuid` s'il existe, sinon adresse et nom ; une machine dont le nom ou l'adresse change
  d'un scan à l'autre devient une nouvelle machine, l'ancienne restant présente (elle n'est plus dans les fichiers).
- **Limite** de dix imports commencés par heure et par personne.

### Non vérifié

**Le format a été écrit d'après la connaissance de `NessusClientData_v2` et n'a pas été vérifié sur un export réel**
(noms des étiquettes `host-uuid` et `*_TIMESTAMP`, unité d'`epss_score`, forme des dates, libellé du menu d'export). Fichiers
d'exemple fictifs écrits à la main (`tests/fixtures/nessus/`). Parcours Playwright joués sur une pile locale sans Docker (API et
Vite, Chromium), à rejouer en CI ; CSP stricte du serveur de production vérifiée en CI seulement. Docker et Node 26.

### Points ouverts (hors lot)

1. Les choix ci-dessus.
2. Fusion d'une machine vue par Security Center et par un import (exclue de ce lot).
3. Retrait d'une instance d'import et de ses machines (aucune route de retrait d'instance n'existe).

## Addendum du 19/11/2026 — lot N2 : exploitation par un logiciel malveillant, limite des imports, suppression d'un connecteur d'import

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive
`094` (la migration du lot N1 est renumérotée `093` avant toute publication, `092` étant prise sur la branche de référence),
deux routes ajoutées, aucune dépendance, **aucun flux sortant**, `scripts/integration-http.py` et `apps/api/src/assistant/*`
inchangés.

### Décisions du RSSI (19/11/2026)

1. **« Exploitée par un logiciel malveillant » est une exploitation avérée**, au même titre que le catalogue KEV, l'alerte du
   CERT-FR et la fiche du CERT Santé. Libellé de la source : « Exploitée par un logiciel malveillant (selon Tenable) » ;
   pastille de Tenable.
2. **Limite des imports** : trente fichiers commencés par heure et par personne (au lieu de dix), refus explicite.
3. **Suppression d'un connecteur d'import** : « Supprimer ce connecteur et tout ce qu'il a importé », pour une instance
   « Nessus, import de fichier » seulement ; droit d'administrer les intégrations ; confirmation explicite ; If-Match ; journal
   sans nom de machine ni adresse ; refus net pour tout autre type.

### Règle de priorité : sources d'exploitation avérée

Une seule source suffit (V26) : catalogue KEV, alerte du CERT-FR qui cite la CVE, fiche du CERT Santé (« activement
exploitée : Oui »), AlgoLightHouse (`is_exploited`), et désormais **Tenable : contrôle marqué `exploited_by_malware`**
(`SOURCES_EXPLOITATION` = `kev`, `cert-fr`, `cert-sante`, `alh`, `tenable`). Le fait est **propre au contrôle** (constat),
pas à ses CVE : il reste dans la colonne de sa source (`vulnerabilites_constats.exploite_malware`), sans date (rangé après
les sources datées). La grille ne change pas : P1 si présente, P2 si produit à confirmer, P4 avec le fait si absente. Une
faille sans ce fait garde exactement sa priorité (test de non-régression du paquet partagé sur toutes les combinaisons de la
grille, et test d'API sur un contrôle voisin).

Endroits où l'exploitation avérée est calculée, et ce qui change :

| Endroit | Changement |
|---|---|
| `packages/shared/src/priorite-vulnerabilites.ts` (`SOURCES_EXPLOITATION`, libellés, `calculerPriorite`, `libelleFaitPriorite`) | source `tenable` ajoutée en dernier, libellé exact ; fonctions inchangées |
| `apps/api/src/vulnerabilites/sources.ts` (`sourcesDe`, `FaitsTenable`) | `malware` exigé dans les faits de Tenable, signalement `tenable` sans date |
| `apps/api/src/vulnerabilites/failles.ts` (`exploiteeAvere` SQL : filtre « Exploitation avérée », compteur et rang des machines ; `sourcesDesConstats` : priorité, liste, fiche, marques `faillesDesMachines`) | `c.exploite_malware OR …` ; colonne lue avec les faits de Tenable |
| `apps/api/src/vulnerabilites/alertes.ts` (calcul global : priorités par CVE, faits d'une alerte) | faits de Tenable avec `malware` ; `exploitationDeCumul` ajoute Tenable aux sources de la CVE quand un contrôle présent et non traité le porte |
| `apps/api/src/vulnerabilites/vue-ensemble.ts` (`exploiteeSelonSources`, repris par les tendances, les instantanés et le rapport) | passe par `exploitationDeCumul` |
| `apps/api/src/vulnerabilites/correctifs.ts`, `delais.ts` | colonne lue avec les faits de Tenable (priorité du regroupement par correctif, délai) |
| Périmètres, majoration par la machine interne, carte de la surface | inchangés : ils passent par `faillesDesMachines` |
| Interface (`marquesConstat`, `PICTO_EXPLOITATION`, `SeuilsPriorite`, aide) | marque sur la faille, pastille de Tenable, textes |

Inchangés, et pourquoi : la fiche d'une **CVE de la veille** et la **surface externe** ne lisent que les faits par CVE (comme
pour « exploitable » de Tenable, déjà absent de ces fiches) ; la marque « Exploitée (KEV) » reste celle du seul catalogue ;
l'assistant n'est pas touché (le libellé de la source peut lui parvenir par les sources d'un constat, sans nom ni adresse).

### Import et Security Center

- **Import** : `exploited_by_malware` ajouté à la liste blanche (`apps/web/src/integrations/nessus.ts`) : « true » (casse et
  espaces ignorés) = oui ; absent, vide, « false » = non ; autre valeur = non, comptée « valeur hors norme ». Seul le booléen
  `exploiteMalware` part ; il est **exigé** par le schéma partagé (`ConstatImportNessus`), toute autre forme fait refuser le
  lot (422). Un import suivant sans le champ remet le constat à faux.
- **Security Center** : aucune preuve dans le dépôt d'un champ équivalent dans la réponse de `/rest/analysis` (`vulndetails`).
  La forme relevée sur l'instance 6.9.1 (fixture de `scripts/tests/test_integration_http.py`) porte `exploitAvailable`,
  `exploitEase` et `exploitFrameworks`, aucun champ « malware » ; le cadrage (§ 5 bis) n'en cite pas. Le script et ses comptes
  figés sont inchangés ; les constats de Security Center gardent `exploite_malware` à faux.

### Limite des imports

`NESSUS_BORNES.importsParHeure` = 30 (nombre de fichiers commencés, pas de machines), message partagé
`MESSAGE_LIMITE_IMPORTS` : « Trop d'imports de fichiers commencés (30 par heure). Réessayez dans une heure. ». La fenêtre
d'import affiche un refus avant tout envoi dans une alerte « Import refusé » dont le texte décrit le bouton « Importer »
(`aria-describedby`) ; la fenêtre reste ouverte et le fichier reste choisi.

### Suppression d'un connecteur d'import

`GET /api/integrations/instances/:id/suppression` (aperçu chiffré) et `DELETE /api/integrations/instances/:id` (If-Match),
`integrations:administrer`, module Vulnérabilités actif, refus (422) pour tout autre type, refus (409) pendant un import en
cours (un import abandonné depuis trente minutes est d'abord clos). Dans une transaction : signalements de dépassement des
constats effacés, suppression de l'instance, liaisons recalculées, alertes réévaluées (déclencheur
`suppression-import-nessus`), journal `integration.supprimee` (cible : identifiant de l'instance ; détails : type et nombres
de machines, failles, détections, imports ; ni nom de l'instance, ni nom de machine, ni adresse). Interface : bouton sur la
tuile, fenêtre « Supprimer : <instance> » (nombres, « Action irréversible », mot SUPPRIMER à saisir, bouton relié à
l'avertissement, `closeButtonProps` nommé, `lockScroll={false}`).

Ce que devient chaque donnée :

| Donnée | Sort | Pourquoi |
|---|---|---|
| Instance, exécutions, journal des imports, état des passages | effacés | clés étrangères `ON DELETE CASCADE` (migrations 073, 075, 093) |
| Machines, détections | effacées | cascade depuis l'instance, puis depuis la machine |
| Constats (failles), leurs CVE | effacés | un constat appartient à une seule instance (`UNIQUE (integration_id, plugin_id)`) : aucun constat partagé |
| Suivis des constats, propositions de l'assistant | effacés | cascade depuis le constat (migrations 077, 079) |
| Liaisons actif exposé ↔ machine, produits reliés aux machines | liaisons effacées, actifs et produits gardés | cascade depuis la machine (migrations 076, 083) |
| Signalements de dépassement de délai | effacés par la suppression | sans clé étrangère (migration 087) |
| Repères de l'assistant | gardés, machine remise à vide | `ON DELETE SET NULL` (migration 079) : le texte garde un repère sans nom |
| Historique du suivi | **gardé** | table immuable (déclencheur), jamais contourné ; identifiants d'objets disparus |
| Instantanés des tendances | **gardés** | historiques, jamais réécrits |
| Alertes | gardées, réévaluées | une alerte dont la seule présence venait de l'import se clôt (motif « plus présente ») ; l'alerte close reste |
| Notifications déjà envoyées | **gardées** | historique des personnes |
| Journal d'audit | **gardé** | immuable |

### Spec e2e

La spec de l'import supprime son instance par l'interface en fin de parcours, et dans `finally` si le parcours s'est arrêté
avant. Elle **garde son préfixe** (passe en dernier) : l'alerte critique ouverte par le contrôle exploité est close par la
suppression, mais l'alerte close et les notifications restent, et des parcours précédents vérifient des listes d'alertes
vides sur une pile vierge. La fenêtre d'alerte critique est écartée pour la session (« Plus tard ») par un gestionnaire de
Playwright ; le refus 429 est simulé par une réponse interceptée (aucun import de plus).

### Choix de réalisation, à confirmer par le RSSI

- Clé de la source : `tenable` (même clé que « exploitable » selon Tenable) ; libellé exact demandé, d'où « Exploitation
  avérée (…, Exploitée par un logiciel malveillant (selon Tenable)) » avec des parenthèses imbriquées dans les faits.
- Le fait du contrôle s'étend à **toutes ses CVE** dans le calcul global par CVE (alertes, vue d'ensemble), comme
  « exploitable » de Tenable.
- Valeur hors norme d'`exploited_by_malware` dans le fichier : lue comme « non » et comptée, sans refuser le fichier.
- Suppression : module Vulnérabilités actif exigé (comme l'import) ; refus pendant un import en cours ; mot SUPPRIMER (convention
  des confirmations à fortes conséquences) ; l'instance peut être active ou non.
- Le numéro du contrôle reste dans le journal des lots ; le journal de suppression ne donne que l'identifiant de l'instance.

### Non vérifié

`exploited_by_malware` n'a pas été vu sur un export réel (forme « true » supposée). Parcours Playwright joués sur une pile
locale sans Docker (API et Vite, Chromium, PostgreSQL 16 local), à rejouer en CI ; CSP stricte du serveur de production vérifiée
en CI seulement.

### Points ouverts (hors lot)

1. Les choix ci-dessus.
2. Security Center : si un champ équivalent est attesté (export réel, documentation de l'éditeur), l'ajouter au script et à
   ses comptes figés.
3. Suppression des connecteurs Security Center et AlgoLightHouse (non créée).
4. Fusion d'une machine vue par Security Center et par un import (toujours exclue).

## Addendum du 19/11/2026 — lot SI1 : import du rapport Silène (ANSSI), lu à côté d'AlgoLightHouse

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive
`095`, routes ajoutées (trois d'import, quatre de lecture, deux de liaison), deux routes de suppression étendues au nouveau
type, aucune dépendance, **aucun flux sortant** ; `apps/api/src/assistant/*`, `apps/web/src/assistant/ReglagesAssistant.tsx`,
`scripts/exploitation-worker.py`, `scripts/integration-http.py`, `docker-compose.yml`, `docker/*` et la carte « Lignes
d'approche » (`CarteSurface.tsx`) inchangés.

### Décisions du RSSI (19/11/2026)

1. Silène (service de l'ANSSI qui scanne la surface exposée d'un bénéficiaire) s'importe **par fichier** (export JSON) et se
   lit **fusionné avec la surface externe d'AlgoLightHouse** : une seule surface externe, deux sources. Silène apporte en
   particulier les **ports ouverts par hôte**, qu'AlgoLightHouse ne publie pas.
2. Même principe que Nessus : **connecteur à part** « Silène, import de fichier » dans la carte « Intégrations », sans
   adresse, clé, flux ni exécutant ; bouton « Importer un rapport » ; fichier lu dans le navigateur, seul un extrait en liste
   blanche part, revalidé par l'API ; suppression du connecteur et de ce qu'il a importé (comme N2) ; limite d'imports
   alignée sur N2.
3. **Jamais gardés ni envoyés** : certificats et clés (`ssl-cert`, `pem`, `pubkey`, empreintes), en-têtes HTTP, sorties
   brutes des sondes (`scripts[].output`), titres de pages, géolocalisation et système autonome (`infos`), `db_name`,
   `filter`, le passage précédent (`_prev`), le nom du fichier.
4. Rien de plus ne part vers l'assistant ; priorité et alertes inchangées (correspondance classe → priorité en attente).

### Réalisation

- **Catalogue** (`packages/shared/src/integrations.ts`) : type `silene-fichier`, portée `organisation`, aucun champ
  (`ConfigurationSileneFichier` vide et stricte), `secrets: []`, `pointsAcces: []`, `flux: null`, opération `importer`
  (libellé propre au type : « Importer un rapport », `LIBELLES_IMPORT`) ; fréquence : liste vide (contrainte de la migration
  `090` inchangée, NULL seul).
- **Extraction** (`apps/web/src/integrations/silene.ts`, fonctions pures) : JSON seulement (`JSON.parse`), 50 Mo au plus
  (message avant lecture) ; structure exigée : objet avec `summary`, `modules`, `results` et `hosts` objets, sinon refus
  « Structure inconnue ». Seuls sont lus les champs de la liste blanche (`CHAMPS_RACINE`, `CHAMPS_HOTE`, `CHAMPS_PORT`,
  `CHAMPS_CONSTAT`, `CHAMPS_LIGNE`) ; textes sur une ligne, sans caractère de contrôle, bornés à 100 caractères (« … »
  compté) ; adresses IP et noms de domaine en minuscules contrôlés comme ceux d'AlgoLightHouse ; tout élément hors norme
  écarté et compté (`ECARTS_SILENE`, quinze compteurs).
- **Envoi** : `POST /api/integrations/instances/:id/silene/imports` (début : synthèse, périmètre déclaré, hôtes et constats
  annoncés, écarts ; corps de 2 Mio au plus), `…/:execution/lots` (hôtes puis constats, 500 hôtes ou 200 constats et 8 Mio au
  plus ; le navigateur vise 3 Mio), `…/:execution/fin`. Droit `integrations:administrer`, module Vulnérabilités actif, CSRF ;
  limites de l'import Nessus **partagées** (trente fichiers commencés par heure et par personne, tous imports confondus ;
  six cents lots par dix minutes). Un import à la fois par instance, poursuivi par la personne qui l'a commencé, clos « en
  échec » après trente minutes sans lot (au début d'un autre import ou au tic de l'API). Lot à champ en trop ou hors norme :
  422, rien n'est rangé.
- **Rangement** (`apps/api/src/vulnerabilites/import-silene.ts`) : chaque import reçoit un **numéro** (état
  `vulnerabilites_silene_etat`) ; hôtes et constats rangés sans doublon (instance et adresse ; instance et identifiant),
  leurs noms, ports, produits, hôtes concernés et lignes **remplacés** ; à la fin d'un import **complet** (tous les hôtes et
  constats annoncés reçus), le numéro de référence avance : ce qui n'est plus dans le rapport n'est plus présent (rien n'est
  supprimé) et les disparus sont comptés. Import incomplet : en échec, la référence ne bouge pas (le rapport précédent fait
  foi), les éléments rangés restent. La synthèse du rapport et le périmètre déclaré sont gardés avec chaque import
  (`vulnerabilites_silene_imports`) : la note des imports complets fait la tendance.
- **Journal** : `integration.import.debute`, `vulnerabilites.silene.lot`, `integration.import.termine`,
  `integration.supprimee`, `vulnerabilites.silene.perimetre.relie|delie` : instance, exécution, numéro et nombres ; ni
  adresse, ni nom de domaine, ni nom de contrôle, ni nom de fichier (test d'API).
- **Lecture** (`apps/api/src/vulnerabilites/surface-silene.ts`, `vulnerabilites:lire`) :
  `GET /api/vulnerabilites/surface/silene` (note de chaque instance lisible : dernier import complet, précédent, historique
  de vingt-quatre notes, présents, périmètre déclaré en nombres, dernier import), `…/silene/constats` (par contrôle, 25 par
  page, recherche par contrôle, identifiant ou adresse), `…/silene/constats/:id` (détail par hôte),
  `…/silene/actif?type=&valeur=` (fiche Silène d'un actif). Administration du module : `GET …/silene/perimetres`,
  `PUT …/silene/perimetres/:id` (If-Match, 0 tant que l'instance n'a jamais été reliée).
- **Liste commune des actifs** (`SurfaceExterneAlh.actifs`, route inchangée `GET /api/vulnerabilites/surface/actifs`) : un
  actif est identifié par son **adresse IP** (hôte) ou son **nom de domaine** (pour Silène, nom de **résolution directe**,
  type `A`, d'un hôte : `TYPES_NOM_ACTIF`). Chaque actif lisible d'AlgoLightHouse garde sa ligne et ses champs comme avant et
  reçoit ce que Silène dit de la même valeur (`silene`, `sources`, `alhId` de `ActifSurfaceDto`) ; un actif vu par Silène
  seul (aucun actif d'AlgoLightHouse de même type et de même valeur parmi ceux que la personne lit et que les filtres
  retiennent) s'ajoute une fois, ordonné avec les autres (alertes ouvertes, type, valeur). Le filtre « Machine interne » ne
  retient que des actifs d'AlgoLightHouse (seuls à se relier). `SurfaceSilene.clesActifs` et `SurfaceSilene.actifs` (clé
  `type|valeur`) sont faits pour que la carte s'en serve au lot SI2 sans autre lecture.
- **Recherche du module** (lot R1) : elle appelle la liste « Actifs » ; un actif vu par Silène seul est donc trouvé, avec
  pour identifiant celui de l'hôte (ou du nom) chez Silène. **Contrat inchangé** (groupes, bornes, droits, schéma
  `ResultatActif` : identifiant UUID, alertes ouvertes 0).
- **Interface** : en tête de « Surface externe », l'état d'AlgoLightHouse et la **note Silène** côte à côte, chacun dans son
  cadre avec sa pastille (`NoteSilene` : note, sous-note réseau, nombres par famille tels que le rapport les nomme, date du
  rapport, évolution depuis l'import précédent, présents, dernier import) ; onglet « Actifs » : pastilles des sources, colonne
  « Services connus » réunissant ports ouverts de Silène et services d'AlgoLightHouse (`fusionnerPortsActif` : sans doublon
  port/protocole, un service sans protocole rejoint le seul port de même numéro), chaque information suivie de sa source
  (« Silène : … », « AlgoLightHouse : … ») ; fiche d'un actif : machines internes (AlgoLightHouse) et « Vu par Silène » (ports,
  noms, produits, constats) ; onglet « **Constats Silène** » (contrôle, classe, hôtes concernés, points, fiche par hôte) ;
  onglet « Périmètres » : section Silène. Pastille **SIL** (trapèze, teinte « sarcelle » tirée des jetons `teal` de la charte
  Mantine, contraste AA en clair et en sombre), sans logo. Carte « Intégrations » : « Importer un rapport », fenêtre d'import
  (`ImportSilene`), suppression (fenêtre de N2, nombres d'hôtes, de constats et d'imports).

### Tables (migration `095`)

| Table | Contenu | Remise à vide |
|---|---|---|
| `vulnerabilites_silene_etat` | numéros d'import par instance (dernier, dernier complet) | avec les instances |
| `vulnerabilites_silene_imports` | journal des imports, synthèse du rapport (note, sous-note, familles, dates sans fuseau), périmètre déclaré, nombres, écarts | avec les instances |
| `vulnerabilites_silene_perimetres` | périmètre de la plateforme relié à une instance, `version` | avec le travail |
| `vulnerabilites_silene_hotes` | adresse, ports ouverts annoncés, contrôles, présence | avec le travail |
| `vulnerabilites_silene_noms`, `…_ports`, `…_produits` | noms et types, ports ouverts, produits (CPE) d'un hôte | avec le travail |
| `vulnerabilites_silene_constats`, `…_constat_hotes`, `…_lignes` | constat (contrôle, classe, points, note), hôtes concernés, lignes de détail | avec le travail |

Bornes et CHECK alignés sur AlgoLightHouse (migrations `080`, `085`) : adresse `^[0-9a-f:.]+$` (45 caractères), noms en
minuscules (`^[a-z0-9_*:.-]+$`, 253), textes sans caractère de contrôle (100), port de 1 à 65535, protocole `tcp` ou `udp`,
classe entière de −1000 à 1000, notes et points bornés à un million en valeur absolue (quatre décimales).

### Champs gardés et écartés

- **Gardés** — synthèse : `summary.computation_date.v` (sinon `computation_date.v`), `summary.starttime`, `summary.endtime`,
  `summary.grade`, `summary.grades.network`, `summary.vulnreco_count`, `warning_count`, `info_count`, `ok_count` ;
  périmètre déclaré : `perimeter.domains`, `perimeter.ip` ; contrôle d'un constat : nom du module de `$.modules` dont
  `results` cite l'identifiant ; hôte : `addr` (sinon la clé), `hostnames[].name` et `.type`, `ports[]` ouverts (`port`,
  `protocol`, `service_name`, `service_product`, `service_tunnel`), `openports.tcp.ports` et `.udp.ports` (port sans service),
  `openports.count`, `cpes[]` (`type`, `vendor`, `product`, `version`), `categories` ; constat : `id`, `result_class`,
  `max_points.network`, `grades.network`, `applicable_hosts`, `listing` (par hôte : `addr` sinon la clé, `hostname`,
  `port`, `protocol`, `service`, `product`, `type`, `expires`).
- **Écartés, jamais lus** : `db_name`, `filter`, `networks`, `_prev`, `modules.*` hors `results`, `results.*._type`,
  `listing.*.domain`, `.version`, `.san`, `.subject`, `hosts.*.net`, `source`, `schema_version`, `state`, `state_reason`,
  `starttime`, `endtime`, `hostnames[].domains`, `cpes[].origins`, `ports[].state_reason`, `state_reason_ttl`,
  `service_method`, `scripts` (dont certificats, clés, empreintes, en-têtes, titres, sorties), `infos` (géolocalisation,
  système autonome), et tout champ inconnu. Les fichiers d'exemple fictifs (`tests/fixtures/silene/`) portent ces champs
  avec des marqueurs « INTERDIT » ; un test de l'interface vérifie qu'aucun n'est dans ce qui part.

### Mesures (fichiers fictifs générés, Chromium de la pile locale)

| Fichier | Hôtes, ports, constats | Lecture dans le navigateur | Tas JavaScript (avant → après la lecture) | Envoi (lots) |
|---|---|---|---|---|
| 20 Mo | 850, 5 100, 850 | 0,14 s | 57 → 65 Mo | 1,6 s (7) |
| 49 Mo | 2 080, 12 480, 2 080 | 0,53 s | 101 → 111 Mo | 2,2 s (16) |

Le gros du fichier est fait des sorties de sondes, analysées par `JSON.parse` mais jamais lues ; la borne de 50 Mo est
gardée. Tas mesuré par le protocole de débogage de Chromium avant et après la lecture (le pic pendant `JSON.parse` n'est pas
mesuré). Un seul poste, sans réseau entre le navigateur et l'API.

### Périmètres

Même logique qu'AlgoLightHouse, même fragment SQL (`lisibleAlh`, alias `sp`) : tout ce qu'une instance Silène a importé
hérite du périmètre de la plateforme relié à l'instance ; non reliée, lisible avec `vulnerabilites:administrer` seulement.
La liaison se fait dans l'onglet « Périmètres » (droit d'administrer le module, écriture sur le périmètre actuel et sur le
périmètre visé, If-Match, journal). Aucun mécanisme de droits nouveau.

### Choix de réalisation, à confirmer par le RSSI

- **Actif de type nom de domaine** : seuls les noms de résolution directe (`A`) d'un hôte deviennent des actifs de la liste ;
  les noms `PTR`, `cert-san-dns` et `cert-subject-cn` restent dans la fiche de l'hôte.
- **Fusion** : chaque actif d'AlgoLightHouse garde sa ligne (deux instances d'AlgoLightHouse qui voient la même valeur font
  deux lignes, comme avant) ; Silène s'y rattache par la valeur. Les ports d'un nom de domaine vu par Silène sont ceux de
  l'hôte, montrés sur la ligne de l'hôte (la ligne du nom dit seulement par quelles adresses il est porté).
- **Identité d'un constat** : son identifiant (`id`) ; s'il change d'un rapport à l'autre, l'ancien n'est plus présent et le
  nouveau apparaît. Un constat qu'aucun module ne cite est écarté et compté (aucun contrôle à lui donner).
- **Hôte au-delà de 1 000 ports** : les 1 000 premiers (par numéro) sont gardés, les autres comptés ; le nombre annoncé par
  Silène reste affiché.
- **Limites** partagées avec Nessus (mêmes compteurs) ; activation exigée pour importer.
- **Dates du rapport** gardées sans fuseau, telles quelles (« AAAA-MM-JJTHH:MM:SS »).
- **Libellés des familles** : « Vulnérabilités ou recommandations (vulnreco) », « Avertissements (warning) », « Informations
  (info) », « Conformes (ok) », le nom du champ restant visible.

### Non vérifié

Forme du rapport écrite d'après un relevé des seuls noms de champs, types et nombres d'un export réel : **aucune valeur réelle
n'est connue**. Non vérifiés : valeurs de `result_class` et leur sens (table `CLASSES_SILENE` vide, « classe N » affichée),
valeurs de `_type`, format exact des dates de 19 caractères (deux formes admises), échelle de `grade` (bornée seulement),
sens de `networks` (non lu), forme des clés de `$.results` et de `$.hosts` (adresse supposée pour `$.hosts`, sinon `addr`),
valeurs de `type` d'une ligne de détail, stabilité de l'identifiant d'un constat d'un rapport à l'autre. Parcours Playwright
joués sur une pile locale sans Docker (API et Vite, Chromium, PostgreSQL 16), à rejouer en CI ; CSP stricte du serveur de
production vérifiée en CI seulement. Docker et Node 26.

### Points ouverts (hors lot)

1. Les choix ci-dessus ; correspondance **classe → famille** (à inscrire dans `CLASSES_SILENE`) et **classe → priorité**
   (décision du RSSI).
2. Rapprochement des produits vus par Silène (CPE : type, éditeur, produit, version) avec les CVE : il faudrait former un
   identifiant CPE 2.3 à partir de ces parties, le rapprocher des CPE de NVD de la veille (règle du rapprochement des
   produits surveillés, `rapprochement-vulnerabilites.ts`) et décider si une CVE ainsi trouvée vaut présence « exposée »
   (comme une technologie d'AlgoLightHouse) ou seulement une indication à confirmer, avec son effet sur la priorité.
3. Carte « Lignes d'approche » : regroupement par adresse IP, filtre par nom de domaine et fusion des deux sources (lot SI2).
4. Masque de l'assistant : les adresses et noms vus par Silène seul ne sont pas dans la liste des actifs à masquer (rien de
   Silène ne part vers l'assistant à ce jour).

## Addendum du 19/11/2026 — lot SI2 : carte à deux sources, regroupement par adresse IP, filtre par nom de domaine, carte en page entière

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucune route nouvelle (la route de la carte rend plus), aucune dépendance, **aucun flux sortant** ;
`apps/api/src/assistant/*`, `apps/web/src/assistant/ReglagesAssistant.tsx`, `scripts/exploitation-worker.py`,
`docker-compose.yml` et `docker/*` inchangés. Lève le point ouvert 3 de l'addendum « lot SI1 ». Remplace, pour la carte, le
déplacement et le zoom par la `viewBox`, la vue d'ensemble et le cadre décrits dans l'addendum « lot ALH4 ».

### Demandes et décision du RSSI (19/11/2026)

1. « Silène : fusionner avec ALH. »
2. « Pour l'EASM il faut essayer de réunir par IP aussi pour déployer la branche et filtrer aussi par nom de domaine. »
3. Décision en cours de lot : **la carte de la surface externe est la page elle-même**, pas un cadre dans lequel on se
   déplace : toute la largeur utile, sa hauteur naturelle, le défilement normal de la page ; les repères utiles (titres des
   colonnes, barre de regroupement et de filtre) restent visibles pendant le défilement ; avec 150 noms de domaine, ce sont
   le repli par défaut, le regroupement et le filtre qui gardent la page lisible ; pas de débordement horizontal à 390 px.

Restent vraies : environ 150 domaines ; chaîne « domaine parent → nom de domaine → adresse IP publique → service → limite
du SI → machine interne » ; termes techniques précis ; priorité et alertes inchangées ; constats Silène sans priorité.

### Réalisation

- **Route** `GET /api/vulnerabilites/surface/carte` (`SurfaceExterneAlh.carte`, droits inchangés : `vulnerabilites:lire`) :
  chaque actif d'AlgoLightHouse rendu reçoit ce que Silène dit de la même clé `type|valeur` (lot SI1 :
  `SurfaceSilene.actifs`) ; les actifs lisibles vus par **Silène seul** (`SurfaceSilene.actifsSeuls` : aucun actif lisible et
  présent d'AlgoLightHouse de même type et de même valeur) s'ajoutent dans la borne restante, hôtes d'abord. Nouveaux champs
  de `ActifCarteDto` : `sources`, `alhId` (null : Silène seul, aucune liaison possible), `silene` (`SileneCarteDto` : adresses
  qui portent le nom ; pour un hôte seulement, ports ouverts — `SERVICES_PAR_ACTIF_MAX` au plus —, nombre annoncé, constats
  présents qui le concernent et ports que leurs lignes de détail citent). `CarteSurfaceDto.constatsSilene` : contrôle,
  identifiant et classe des constats cités. Lecture seule, aucune entrée de journal ; mêmes règles de lecture que la liste des
  actifs (périmètre relié à l'instance, sinon `administrer`).
- **Bornes** (`CARTE_SURFACE_BORNES`) : 3 000 actifs **toutes sources confondues** (AlgoLightHouse d'abord, actifs en alerte
  en tête comme avant, puis Silène seul) ; `totaux.actifs` les compte tous ; nouvelle borne `constatsParActif` (20,
  `nombreConstats` donne le total). Pas de borne propre aux constats de la carte : ils sont au plus 20 par hôte rendu, et un
  import en compte 5 000 au plus.
- **Modèle** (`apps/web/src/vulnerabilites/carte-surface.ts`, fonctions pures) : une **ligne est une adresse IP publique**.
  Dans une branche, les noms qui résolvent vers une même adresse sont empilés et convergent vers **un seul nœud
  d'adresse** ; services, alertes de l'hôte, constats et machines n'y sont qu'une fois. Une adresse déjà tracée dans une
  autre branche (ordre d'affichage) devient un **renvoi** : la ligne garde ses noms et ce qu'ils portent eux-mêmes, le nœud
  d'adresse est en pointillé, « ↑ voir … », et un clic (ou Entrée) déplie la branche qui porte l'adresse et y met le focus.
  Services d'une ligne : `fusionnerPortsActif` (ports de Silène de l'hôte et services d'AlgoLightHouse des actifs de la
  ligne), sans doublon port/protocole, trois empilés au plus (« et n autres services »), chacun avec la pastille de sa ou ses
  sources et, si un constat le cite, une marque. Noms : huit au plus par ligne (« et n autres noms »).
- **Regroupement** : « Nom de domaine » (branche : domaine parent ; par défaut, inchangé), « **Adresse IP publique** » (la branche est
  l'adresse ; une seule ligne, dépliée sur ses noms — un nom de Silène porté par plusieurs hôtes paraît sous chacun —, ses
  services, la limite du SI et les machines ; noms sans adresse connue dans une branche à part), « Périmètre ». Le titre de
  la colonne de branche suit le regroupement. **Domaine parent d'un nom dont le parent n'est pas rendu** (Silène ne le
  donne pas ; chez AlgoLightHouse, absent ou illisible) : déduit du nom (`parentDeduit` : le plus proche nom de la carte dont
  il est un sous-domaine, sinon les deux derniers niveaux).
- **Filtre par nom** (`filtreNom`), champ « Nom de domaine ou adresse IP » de la barre collante : partie d'un nom, casse
  ignorée, ou début d'adresse ; comparaison **littérale** (`includes`, `startsWith`), aucune expression régulière construite
  depuis la saisie. Seuls les noms qui correspondent restent sur la ligne (les autres comptés), sauf si c'est l'adresse qui
  correspond. S'ajoute aux autres filtres, dans les trois regroupements ; nombre de noms et d'adresses retenus annoncé
  (`role="status"`, `aria-live="polite"`) ; bouton « Effacer le filtre par nom ». Pas dans l'adresse de la page : les autres
  filtres de la carte n'y sont pas.
- **Mise à jour du 23/11/2026 : un seul filtre** (décision du RSSI, « trop de menu tue le menu ») : le champ « Nom de domaine
  ou adresse IP » et la barre « Filtrer la carte » placée au-dessus de la carte sont réunis en **un seul champ « Filtrer la
  carte »** (indication « Nom, adresse, CVE, port… »), dans la barre collante. `filtreTexte` remplace `filtreNom`
  (`FiltresCarte.nom` retiré) : le texte retient une ligne entière s'il paraît dans un de ses noms, son adresse, une CVE
  d'une alerte retenue ou un service (« 443 », « 443/tcp », nom du service, produit) ; sur une ligne retenue, s'il est une
  partie d'un nom et pas le début de l'adresse, seuls les noms qui le contiennent restent (les autres comptés) ; le début de
  l'adresse, une CVE ou un service gardent tous les noms. Comparaison littérale, casse ignorée, inchangées. Annonce
  (`annonceFiltre`) gardée ; bouton « Effacer le filtre ». Regroupement, périmètre, type d'alerte, criticité et « Branches
  en alerte seulement » passent dans le panneau de filtres de cette barre : la dernière phrase du point « Collants »
  ci-dessous ne vaut plus. Le texte reste dans la vue de la carte (`VueCarte`), gardée en changeant d'onglet. Aucun
  changement d'API.
- **Repli par défaut** (`replisParDefaut`, `SEUIL_DEPLIE`) : jusqu'à 30 lignes, tout est déplié ; au-delà, seules les
  branches qui portent une alerte retenue (douze au plus, les plus graves d'abord), leurs lignes sans alerte en faisceau.
  « Tout déplier » reste borné à 250 lignes (`LIGNES_MAX`). La vue (regroupement, filtres, replis par regroupement) est tenue
  par l'écran : elle survit au changement d'onglet.
- **Page entière** (décision 3) : le SVG a pour `viewBox` la scène entière, `inline-size: 100%`, hauteur selon le rapport ;
  la page défile. **Retirés** : caméra (`viewBox` mobile), glisser à la souris, Ctrl + molette, boutons « Rapprocher »,
  « Éloigner », « Recadrer », flèches et + / − / 0 au clavier, vue d'ensemble miniature, cadre à défilement propre. Les
  nœuds restent atteignables par Tab (le navigateur fait défiler jusqu'au nœud qui reçoit le focus). **Collants**
  (`.sc-collant`, `position: sticky` sous l'en-tête de l'application) : regroupement, filtre par nom et son annonce, « Tout
  replier », « Tout déplier », et les titres des colonnes, dessinés dans un second SVG de même largeur de scène. Les autres
  filtres (texte, périmètre, type, criticité, « Branches en alerte seulement ») restent au-dessus, non collants.
- **Écran étroit** (moins de 62 em) : la chaîne à huit colonnes réduite à la largeur d'un téléphone donnerait un texte de
  quelques pixels ; la même scène (mêmes branches, mêmes replis, mêmes noms accessibles) est **présentée empilée** : une
  branche par bloc (bouton `aria-expanded`), chaque ligne en étapes « Nom de domaine », « IP publique », « Service »,
  « Alerte ouverte », « Machine interne (derrière la limite du SI) ». Sous 48 em, la barre n'est plus collante (elle
  occuperait l'écran). Aucun débordement horizontal mesuré à 390 px.
- **Constats Silène** : marque sarcelle « n SIL » (jetons `teal` de la charte, comme la pastille SIL), jamais un rond
  d'alerte, sur l'adresse (tous les constats de l'hôte) et sur le service dont le port est cité ; un clic ouvre la liste
  (contrôle, classe, identifiant) puis la fiche du constat (`FicheConstatSilene`). Ni priorité, ni alerte, ni chemin
  critique.
- **Accessibilité** : chaque nœud a un nom complet (« IP publique 192.0.2.10, vu par AlgoLightHouse et Silène (ANSSI),
  2 services connus : ouvrir sa fiche » ; « Service 443/tcp · HTTPS, …, 1 constat Silène sur ce port » ; « Adresse IP …,
  déjà tracée sous la branche … : y aller ») ; pastilles décoratives dans le dessin (le nom les dit) ; légende complétée
  (pastilles, marque des constats, renvoi). Aucun style en ligne : positions par attributs SVG, pastilles par `transform`
  (attribut), couleurs par classes.
- **Fiches** : un nœud d'AlgoLightHouse ouvre la fiche existante (machines internes) et ce qu'en dit Silène ; un nœud de
  Silène seul ouvre la fiche Silène de l'actif.

### Mesures (jeu fictif généré, pile locale)

Jeu fictif généré pour l'essai (non commité ; la fabrique `grandeEchelle` du test de l'interface en est l'équivalent) :
8 domaines parents, 150 noms de domaine, 60 adresses (40 vues par AlgoLightHouse, 40 par Silène, 20 par les deux),
150 ports ouverts de Silène et 40 services d'AlgoLightHouse portés par 30 alertes ouvertes (environ 190 services
distincts), 14 constats Silène. Chromium de la pile locale (API et Vite de développement, sans Docker), facteur d'échelle 2,
mouvement réduit.

| Mesure | 1 366 px | 390 px |
|---|---|---|
| Ouverture de l'écran jusqu'à la carte dessinée (navigation et lectures comprises) | 1,9 s | 1,7 à 2,0 s |
| « Tout déplier » sur les 150 noms (clic et 200 ms d'attente compris) | 0,75 à 0,82 s | 0,65 à 0,73 s |
| Passage au regroupement par adresse IP (choix dans la liste et 200 ms compris) | 0,63 à 0,69 s | 0,6 à 0,7 s |
| Défilement continu de la page (120 images) : médiane, 95e centile | 16,7 ms, 17,4 ms au plus | 16,7 ms, 16,9 ms |
| Débordement horizontal de la page | 0 | 0 |

Calcul pur (modèle, filtre, repli, mise en page) sur la fabrique de test : moins de 500 ms exigés par le test, dans les deux
regroupements. Repli par défaut : par nom de domaine, les 8 branches (toutes en alerte) dépliées, leurs lignes sans alerte
en faisceaux ; par adresse IP, douze des trente branches en alerte dépliées (les plus graves d'abord), les autres repliées. Filtre « portail-01 » : 10 noms et
4 adresses annoncés. Ces durées sont celles d'un poste de développement et de Vite en mode développement, pas de l'image de
production.

### Choix de réalisation, à confirmer par le RSSI

- **Domaine parent déduit** d'un nom sans parent rendu (deux derniers niveaux à défaut de mieux : faux pour un suffixe
  public à deux niveaux comme `gouv.fr`) ; le périmètre déclaré du rapport Silène (`perimeter.domains`) pourrait servir de
  liste des domaines parents.
- **Libellés du regroupement** : « Nom de domaine » (branche : domaine parent), « Adresse IP publique », « Périmètre » (gardé).
- **Renvoi** plutôt que nœud d'adresse dupliqué entre deux branches ; la ligne qui porte l'adresse est la première dans
  l'ordre d'affichage (branches critiques et en alerte d'abord).
- **Seuils** : tout déplié jusqu'à 30 lignes, douze branches en alerte au plus au-delà ; trois services, huit noms et trois
  machines dessinés par ligne.
- **Filtre « Branches en alerte seulement »** : une ligne de renvoi vers une adresse en alerte reste affichée.
- **Écran étroit** : présentation empilée sous 62 em (et non la chaîne à huit colonnes), barre non collante sous 48 em.
- **Retraits de la page entière** (zoom, déplacement à la souris, vue d'ensemble, raccourcis + / − / 0 et flèches) : à
  valider sur les captures.

### Non vérifié

Aucune donnée réelle. Parcours Playwright joués sur une pile locale sans Docker (API et Vite, Chromium, PostgreSQL 16), à
rejouer en CI ; sur une pile vierge, AlgoLightHouse n'a aucune donnée : le nœud à deux sources n'est vu qu'en tests de
l'API et de l'interface et sur les captures (jeu fictif inséré en base locale). CSP stricte du serveur de production
vérifiée en CI seulement. Docker et Node 26. Les maquettes `docs/unification/maquettes-vulnerabilites/08*.png` ne montrent
ni cadre fixe ni regroupement par adresse : elles ne correspondent plus au dessin (non régénérées).

### Points ouverts (hors lot)

1. Les choix ci-dessus ; filtre et regroupement dans l'adresse de la page (avec les autres filtres de la carte), si voulu.
2. Correspondance classe → priorité des constats Silène (toujours en attente) ; rapprochement des produits vus par Silène
   avec les CVE (point 2 du lot SI1).
3. Liaison d'un actif vu par Silène seul à une machine interne (aujourd'hui : seuls les actifs d'AlgoLightHouse se
   relient).

## Addendum du 20/11/2026 — lot PERF : lectures des failles, des machines, de la recherche et de la vue d'ensemble (PERF-01 à PERF-04)

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Corrige les défauts
PERF-01 à PERF-04 du banc de performance du 19/11/2026. **Aucune migration**, aucune route nouvelle, aucun champ changé,
aucune dépendance, aucun flux sortant ; droits, priorité, alertes, majoration, délais, bornes de synchronisation
(`TENABLE_BORNES`, PERF-09 : décision du RSSI) et contrat de la recherche inchangés. Réglage du JIT de PostgreSQL non touché
(socle et RSSI) : les requêtes réécrites ont un coût estimé sous `jit_above_cost`.

### Ce qui a changé dans les requêtes

- **Lisibilité d'une machine** (`sql.ts`, fragment `lisible`) : les périmètres que la personne voit (`grc_smsi_visible`,
  pyramide) sont lus **une fois par requête** (sous-requête sans corrélation, `perimetresVisibles`), puis le périmètre
  effectif de la machine est cherché dans ce tableau. Avant : un appel de `grc_smsi_visible` par ligne lue (114 718 pour la
  liste des constats du banc, chacun parcourant la pyramide pour un non-administrateur). Même règle : un périmètre effectif
  existe toujours dans `grc_smsis` (clés étrangères `ON DELETE SET NULL`). Toutes les lectures qui utilisent ce fragment en
  profitent (73 emplois).
- **Liste des constats** (PERF-01, `FaillesDetectees.requeteConstats` et `constats`) : lisibilité calculée une fois par
  machine (CTE matérialisée), puis deux agrégats (par constat et machine, puis par constat) au lieu d'un tri distinct de
  toutes les détections ; première présence prise dans le même agrégat. La liste lit d'abord les **seules colonnes de la
  priorité, du délai et de l'ordre** pour tous les constats filtrés, calcule la priorité (fonction partagée, en TypeScript),
  trie et découpe en mémoire, puis lit le **résumé complet des 25 constats de la page** (seconde requête, mêmes règles). Choix :
  l'ordre dépend de la priorité, calculée en TypeScript sur les faits des sources ; la copier en SQL aurait dédoublé la
  règle. Le délai n'est calculé pour tous que s'il sert au filtre ou à l'ordre « par échéance ».
- **Machines, fiche d'une machine, parc** (PERF-02, `machinesRangees`) : machines lisibles calculées une fois ; faits de chaque
  constat ouvert (KEV, exploitation avérée) calculés une fois par constat sous forme d'ensembles (`cvesExploitees` de
  `sources.ts`, même règle qu'`exploiteeCve`) ; un seul agrégat par machine au lieu d'une sous-requête latérale par machine ;
  fins de support lues en une fois (cinq au plus par machine, même ordre). La fiche garde le calcul de toutes les machines
  lisibles : son rang (position et total) en dépend. L'index partiel sur `fin_support_le` proposé par le banc n'est plus
  utile (les fins de support ne sont plus cherchées machine par machine) : pas de migration.
- **Recherche** (PERF-03, `RechercheVulnerabilites.cves`) : elle profite des deux réécritures ci-dessus (machines,
  contrôles) ; l'ordre « présente sur une machine lisible » des CVE candidates est calculé une fois (ensemble) au lieu d'une
  sous-requête par candidate. Mêmes groupes, mêmes bornes, mêmes champs.
- **Vue d'ensemble** (PERF-04) : elle profite de la lisibilité calculée une fois (machines et fiches lisibles). Le calcul
  global des failles (`AlertesVulnerabilites.situationGlobale`) n'est pas réécrit : voir « Ce qui reste ».

### Mesures (banc local, avant / après)

Jeu fictif déterministe inséré en base puis `ANALYZE` (script hors dépôt) : 1 020 machines (1 000 de Tenable sur 7 dépôts
dont 6 reliés à 6 périmètres, 84 à périmètre propre, 40 sans dépôt ; 20 importées de Nessus), 10 050 constats, 120 200
détections dont 113 800 présentes (80 % sur 20 % des machines), 20 000 CVE de veille dont 1 000 au catalogue KEV, 12 produits
surveillés reliés, suivis et propositions. Comptes : administrateur ; RSSI non administrateur membre de 3 périmètres dont un
parent (pyramide) ; lecteur d'un périmètre ; lecteur sans périmètre. Médiane / 95e centile en ms, 15 appels après un
échauffement, API dans le processus (injection Fastify), PostgreSQL 16 local (`work_mem` 4 Mo, JIT actif par défaut),
poste de développement de 4 cœurs : **pas l'image de production ni le serveur réel**. Requêtes : nombre d'instructions SQL
d'un appel, session comprise.

| Route | Compte | Avant | Après | Requêtes avant / après | Lignes rendues (total) |
| --- | --- | --- | --- | --- | --- |
| `constats` (page 1) | administrateur | 2 030 / 2 631 | 387 / 479 | 8 / 9 | 9 539 |
| `constats` (page 1) | RSSI | 3 477 / 3 921 | 366 / 473 | 8 / 9 | 9 538 |
| `constats?q=CVE-2099-1000` | administrateur | 810 / 893 | 137 / 207 | 8 / 9 | 6 |
| `constats?q=CVE-2099-1000` | RSSI | 2 314 / 2 367 | 137 / 180 | 9 / 9 | 6 |
| `machines` (page 1) | administrateur | 4 663 / 4 927 | 380 / 414 | 14 / 14 | 1 020 |
| `machines` (page 1) | RSSI | 3 685 / 3 862 | 320 / 400 | 14 / 14 | 576 |
| `machines/:id` | administrateur | 4 523 / 5 003 | 178 / 202 | 4 / 4 | 1 |
| `machines/:id` | RSSI | 3 327 / 3 528 | 110 / 164 | 4 / 4 | 1 |
| `vue-ensemble` | administrateur | 1 434 / 1 502 | 1 193 / 1 345 | 17 / 17 | 16 399 failles suivies |
| `vue-ensemble` | RSSI | 1 488 / 1 568 | 1 225 / 1 266 | 17 / 17 | 16 399 failles suivies |
| `recherche?q=CVE-2099-1000` | administrateur | 4 321 / 4 493 | 172 / 236 | 11 / 11 | — |
| `recherche?q=CVE-2099-1000` | RSSI | 3 397 / 3 693 | 129 / 147 | 11 / 11 | — |

Plans (`EXPLAIN (ANALYZE, BUFFERS)` de la requête la plus lente de chaque appel) : liste des constats du RSSI 2 803 ms →
229 ms (coût estimé 344 215 → 13 442) ; requête des machines 4 520 ms dont **1 779 ms de compilation JIT** → 191 ms sans
JIT déclenché (coût estimé 1 320 067 → 16 978) ; la même requête servait la fiche et la recherche. **Égalité des réponses** :
les réponses complètes de 14 appels (listes, pages 2 et 3, filtres « tous » et « par échéance », recherche par CVE, par
texte et par nom, parc, deux fiches, vue d'ensemble, recherche) sont identiques octet pour octet avant et après, pour les
quatre comptes (56 comparaisons), y compris les 404 de la fiche pour qui ne lit pas la machine.

Test de non-régression `apps/api/test/performance-vulnerabilites.test.ts` (1 000 machines, 5 000 constats, 50 000 détections
présentes ; budgets de CI au 95e centile : 800 ms pour les listes et la fiche, 1,5 s pour la recherche, 2,4 s pour la vue
d'ensemble ; totaux comparés à une requête de référence indépendante des fragments du module) : environ 47 s, trois passages stables (95e centile de 63 à 266 ms pour les listes, la fiche et la
recherche, 761 à 797 ms pour la vue d'ensemble) ; il échoue sur le code d'avant (95e centile de 1 108 à 2 638 ms).
Le budget de la vue d'ensemble a été fixé à 2,4 s le 20/11/2026, après un premier passage en CI à 1 692 ms au 95e centile
pour le RSSI non administrateur (exécuteur partagé, plus lent que le poste de mesure) : c'est la marge déjà prise pour les
listes (800 ms pour un objectif de 500 ms, soit × 1,6), appliquée à l'objectif de 1,5 s. L'objectif du serveur réel ne change
pas, et ce budget est à resserrer quand le calcul global sera réécrit.

### Ce qui reste au-dessus de l'objectif, et pourquoi

- **Vue d'ensemble** : 1,2 à 1,3 s ici (objectif 1,5 s ; le banc mesurait sur un poste environ deux fois plus lent). Le calcul
  global des failles lit tous les constats présents (coût estimé 1,9 million) : **324 ms de JIT** sur 628 ms pour sa requête
  (294 ms sans JIT dans la même session) ; le reste est le calcul en TypeScript des cumuls de toutes les failles, le même pour
  tout le monde. Une réécriture de cette requête en un agrégat a été essayée puis retirée : elle change l'ordre des constats
  rendus, et le calcul global en dépend (à priorité égale, la première faille rencontrée fixe les faits affichés d'une
  cible). Cet ordre n'est aujourd'hui fixé que par l'ordre physique de la table : point ouvert ci-dessous.
- **Parc des machines** (`machines/parc`, hors banc) : 1,3 s pour l'administrateur, à cause des marques de toutes les
  machines filtrées (`faillesDesMachines` sur 1 020 machines), inchangées.
- **Liste des constats** : environ 180 ms de SQL et 200 ms de calcul et de lecture des faits des sources pour 9 500
  constats ; elle croît avec le nombre de constats lisibles. Les estimations de lignes de l'agrégat par constat et machine
  restent basses (`work_mem` de 4 Mo : un débordement sur disque d'environ 8 Mo).

### Points ouverts (hors lot)

1. **JIT** : `jit = off` pour le rôle applicatif ou le serveur ôterait encore environ 0,3 s à la vue d'ensemble (décision du
   socle et du RSSI, non prise ici).
2. **Ordre du calcul global** (vue d'ensemble, alertes, instantanés) : **tranché le 20/11/2026 par le RSSI** : à priorité
   égale, le contrôle détecté le plus récemment. Réalisé par le lot PERF-04 (addendum ci-dessous).
3. **PERF-09** (bornes de synchronisation) : **tranché le 20/11/2026 par le RSSI** : la synchronisation de Tenable Security
   Center reste bornée à 20 000 détections (`TENABLE_BORNES`) pour la version 7.5.0, sans relèvement ni découpage par dépôt.
   Conséquence connue et acceptée : au-delà de la borne, la synchronisation est rendue « incomplète », ce que l'écran
   affiche, et plus rien n'est marqué comme disparu tant qu'une synchronisation complète n'a pas eu lieu. À réexaminer
   quand le nombre réel de détections du parc sera connu.

## Addendum du 20/11/2026 — lot PERF-04 : ordre du calcul global fixé, calcul ensembliste

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Réalise la décision du
RSSI du 20/11/2026 sur le point ouvert 2 de l'addendum « lot PERF » et la réécriture du calcul global retirée de ce lot.
**Aucune migration** (097 et 098 restent réservées ; 099 non utilisée), aucune route nouvelle, aucun champ d'échange changé,
aucune dépendance, aucun flux sortant ; règles de priorité, d'alerte, de majoration, délais, droits et bornes de
synchronisation (PERF-09) inchangés ; `apps/api/src/assistant/*` non touché.

### Décision et règle écrite

Quand plusieurs contrôles de Tenable (constats) présents et non traités portent la même faille du calcul global (une CVE, ou
un constat sans CVE) et donnent la même priorité, l'un d'eux fournit les faits affichés de la priorité (la liste des faits :
présence, gravité, score EPSS, sources de l'exploitation…). C'était le premier lu dans l'ordre physique de la table, qui
n'était écrit nulle part et changeait seul (CLUSTER, VACUUM FULL, restauration). **Décision du RSSI** : à priorité égale, le
contrôle détecté le plus récemment. Règle écrite (`comparerControlesGlobal`, `packages/shared/src/priorite-vulnerabilites.ts`) :

1. la dernière détection **présente** la plus récente du constat (maximum de `derniere_detection` de ses détections
   présentes au sens de la dernière synchronisation complète de leur instance, toutes machines confondues : le calcul global
   est le même pour tout le monde, lot ALH5, décision A) ; un constat traité (corrigé, risque accepté, non concerné) ne
   donne aucune priorité et n'entre pas en compte ; une détection absente non plus ;
2. un constat dont aucune détection présente n'est datée vient après tous les constats datés ;
3. à égalité parfaite, le plus petit identifiant du constat.

L'ordre est total : deux calculs rendent le même résultat quel que soit l'ordre des lignes (vérifié par un test qui force un
`CLUSTER` et réécrit des lignes, et sur le banc par un `CLUSTER` de la table des constats). Les failles déclarées et
l'exposition sur Internet viennent, comme avant, après les contrôles (une faille déclarée d'une CVE donne toujours la même
priorité ; l'exposition est unique par CVE). `prioriteLaPlusHaute` est inchangée (la première à niveau égal).

**Ni la priorité, ni le niveau d'une alerte, ni aucun nombre ne changent** : seuls, à priorité égale, les faits montrés.

### Autres ordres fixés (choix de réalisation, à confirmer par le RSSI)

L'ordre physique décidait aussi de deux listes du rapport de pilotage, bornées à 200 lignes : les failles critiques (P1),
dans l'ordre de rencontre des failles, et les dépassements de même échéance. Pour que le rapport ne dépende plus de l'ordre
des lignes, le calcul global rend les failles **dans l'ordre de leur clé** (CVE, puis « constat:<identifiant> ») et les
objets suivis **dans l'ordre de leur identifiant** (constats, puis failles déclarées). Les totaux du rapport ne changent pas ;
quand une liste dépasse 200 lignes, les lignes listées peuvent changer à la mise à jour. Les fins de support et les autres
lectures (vue d'ensemble, tendances, alertes, délais) avaient déjà un ordre propre.

**Décision du RSSI du 20/11/2026** : dans le rapport, les failles critiques sont listées **présentes depuis le plus
longtemps d'abord** (sans date en dernier, puis par clé), et les dépassements de même échéance dans le même ordre (puis par
identifiant). La borne de 200 lignes garde ainsi les plus anciennes. Les totaux ne changent pas. Test :
`apps/api/test/vulnerabilites-correctifs.test.ts`.

### Alertes existantes à la mise à jour

L'empreinte d'une alerte contient les faits de la priorité. À la première évaluation après la mise à jour (fin d'une
synchronisation, d'une collecte, ou décision qui change les faits), une alerte dont le contrôle retenu change est **mise à
jour** (`deciderAlerte` : même niveau, empreinte différente) : faits, empreinte, date de mise à jour et version avancent ;
**aucune notification** (la mise à jour ne se rejoue pas), **ni réouverte ni close**, niveau et priorité inchangés, prise en
compte conservée, pas d'entrée `vulnerabilites.alerte.niveau` (seule l'entrée de synthèse
`vulnerabilites.alertes.evaluees` compte la mise à jour). Une prise en compte préparée sur l'ancienne version reçoit un
conflit de version (409) et se refait après rechargement. Aucune migration n'est nécessaire.

### Réécriture du calcul global

- **Constats présents** (`AlertesVulnerabilites.calculer`) : un agrégat des détections par constat (machines présentes,
  dernière détection présente, première détection) et un agrégat des CVE, au lieu de sous-requêtes par constat ; état de
  suivi par jointure (un suivi au plus par constat). Mêmes règles qu'avant. Listes de machines et de CVE rendues en texte
  séparé par des virgules (lecture d'un tableau PostgreSQL trop coûteuse pour 100 000 identifiants). Coût estimé sous le
  seuil du JIT : la requête n'est plus compilée (`EXPLAIN ANALYZE` sur le jeu du banc : 794 ms dont 418 ms de JIT → 160 à
  210 ms).
- **Une passe par constat** : la priorité de son délai et celle de sa faille sont calculées une fois quand il n'a qu'une CVE ;
  les sources d'une faille ne sont calculées que pour un constat non traité.
- **Vue d'ensemble** : le calcul global ne lit ni les titres de toutes les failles (seulement ceux des failles rendues) ni
  leurs machines (inutiles à la vue : ses nombres de machines lisibles ont leur propre requête ; les machines en fin de
  support sont relues à partir des constats, même requête qu'avant, même nombre) ; les mesures de la variation sur sept jours
  sont composées sans machines (la vue ne montre pas leur total) ; clés de l'ordre des cibles calculées une fois. Les
  dépassements de délai (`DelaisVulnerabilites`) lisent aussi le calcul sans titres ni machines.
- Fonctions de service sans changement de résultat : `parSource` (`sources.ts`) et `valeursRetenues` (paquet partagé)
  trouvent la valeur retenue en un passage au lieu d'un tri.
- Nombre de requêtes inchangé : vue d'ensemble 17, évaluation des alertes 14, rapport 44.

### Mesures (banc local, avant / après)

Même jeu et même poste que l'addendum « lot PERF » (1 020 machines, 10 050 constats, 113 800 détections présentes, 20 000
CVE ; API dans le processus, sources TypeScript chargées par `tsx`, PostgreSQL 16 local, 4 cœurs ; **pas l'image de
production ni le serveur réel**). Médiane / 95e centile en ms ; 15 appels après échauffement (3 pour les deux lecteurs).

| Mesure | Compte | Avant | Après | Requêtes |
| --- | --- | --- | --- | --- |
| `vue-ensemble` | administrateur | 1 386 / 1 606 | 575 / 725 | 17 / 17 |
| `vue-ensemble` | RSSI non administrateur | 1 332 / 1 580 | 557 / 836 | 17 / 17 |
| `vue-ensemble` | lecteur d'un périmètre | 1 365 / 1 390 | 598 / 610 | 17 / 17 |
| `vue-ensemble` | lecteur sans périmètre | 1 288 / 1 487 | 543 / 570 | 17 / 17 |
| évaluation des alertes (fin de synchronisation) | — | 1 236 / 1 303 | 613 / 641 | 14 / 14 |
| `rapport` (mois) | administrateur | 1 206 / 1 453 | 824 / 935 | 44 / 44 |
| `rapport` (mois) | RSSI non administrateur | 1 222 / 1 416 | 844 / 1 009 | 44 / 44 |

Requête la plus lente d'un appel de la vue d'ensemble : 629 à 817 ms → 72 à 108 ms. Sur le code compilé (`tsc`, comme
l'image), vue d'ensemble de 560 à 590 ms en médiane et 690 à 770 ms au 95e centile. Le banc du 19/11/2026 mesurait sur un
serveur environ 1,6 à 2 fois plus lent : la vue d'ensemble y est attendue entre 0,9 et 1,5 s au 95e centile, à confirmer
par un nouveau passage du banc. Alertes, tendances : inchangées (15 à 25 ms et 5 à 9 ms).

Test de non-régression `performance-vulnerabilites` (5 000 constats) : vue d'ensemble 305 à 439 ms au 95e centile sur trois
passages (761 à 797 ms avant). Le budget de CI de la vue d'ensemble revient de 2,4 s à **1,5 s** (`SEUIL_SYNTHESE_MS`, celui
de la recherche) : il laisse plus de trois fois la mesure locale, et le premier passage en CI était 2,1 fois plus lent que le
poste (1 692 ms pour 797 ms).

### Réponses comparées avant / après (quatre comptes)

Réponses complètes de la vue d'ensemble, des alertes (deux pages et fenêtre), des tendances (plateforme et périmètre) et du
rapport (JSON et CSV, plateforme et périmètre), pour l'administrateur, le RSSI non administrateur, un lecteur d'un périmètre
et un lecteur sans périmètre, plus le calcul global complet et les objets suivis :

- **calcul global** : 16 554 failles ; **647** dont les faits de la priorité changent, toutes à priorité égale ; aucun autre
  écart (priorité, présences, nombres de machines et d'objets, traités, « exploitable », gravité et EPSS retenus, correctif,
  constats, états) ;
- **vue d'ensemble** : 14 des 208 cibles rendues changent de faits (même niveau, même ordre, mêmes cases) ; tuiles, totaux,
  niveau, cases, nombres lisibles, journal identiques, pour les quatre comptes ;
- **alertes** : 1 alerte sur 923 change de faits (même niveau, même priorité) ; listes rendues identiques ; à la première
  évaluation après la mise à jour (alertes de l'ancien code rechargées) : 1 mise à jour, 0 création, 0 clôture, 0
  notification, aucun changement d'état (l'alerte prise en compte le reste) ;
- **tendances** : identiques ;
- **rapport** : totaux identiques (failles critiques 923 et P2 11 156 pour la plateforme ; 854 et 10 217 pour le
  périmètre) ; failles critiques listées dans l'ordre des CVE (131 des 200 lignes communes, contenu identique pour celles-ci)
  ; dépassements : même total (7 611), 200 lignes listées différentes parmi les échéances égales ; fins de support
  identiques ; le CSV suit ;
- **droits** : codes de réponse identiques (404 du périmètre illisible pour le RSSI et le lecteur sans périmètre) ; nombres
  lisibles identiques.

Avec l'ancien code, un `CLUSTER` de la table des constats changeait à lui seul la vue d'ensemble et le rapport ; avec le
nouveau, les réponses sont identiques (hors heure de production).

### Points ouverts (hors lot)

1. Les choix ci-dessus (ordre des failles critiques et des dépassements du rapport).
2. JIT (point ouvert 1 de l'addendum « lot PERF ») : n'est plus déclenché par le calcul global ; décision du socle.
3. Nouveau passage du banc de performance sur le serveur de mesure, pour confirmer la vue d'ensemble sous 1,5 s.

## Addendum du 20/11/2026 — lot ASSISTANT-V1 : outils de l'assistant alignés sur la vue d'ensemble, actifs exposés, « Quoi faire »

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**,
aucune route nouvelle, aucune dépendance, aucun flux sortant ; `apps/api/src/assistant/*`, `apps/web/src/assistant/*`,
`docker-compose.yml`, `docker/*` et `scripts/exploitation-worker.py` non touchés (descriptions des outils et consigne
inchangées). Fichier central : `apps/api/src/vulnerabilites/assistant.ts`.

### Décisions du RSSI (20/11/2026)

1. `failles_prioritaires` lit la **même source que le tableau « Cibles par priorité »** de la vue d'ensemble, avec les mêmes
   droits de lecture, et signale les produits « à confirmer » : pour une même personne, l'outil et l'écran donnent les mêmes
   failles dans le même ordre.
2. `machines_prioritaires` rend aussi les **actifs exposés** (surface externe), sous des repères `E-001…`, à côté des
   machines `M-001…`.
3. `evaluer_cve` : la rubrique « Quoi faire » ne contient plus de renvoi interne (« voir chaque constat », « voir
   surfaceExterne.alertes ») ; elle porte le contenu réel, avec sa source nommée ; une rubrique vide est omise ; sans
   correctif, la mention explicite « aucun correctif publié par les sources lues ».
4. `sources: []` gardé tel quel ; `elements` reflète ce que chaque outil rend.

Rien d'identifiant ne part vers l'assistant : ni nom de machine, ni adresse, ni domaine, ni rôle, ni nom de périmètre ;
seulement des repères et des compteurs, remplacés en local à l'affichage (mécanisme du lot « Assistant » et du lot ALH2,
inchangé, masque compris).

### Réalisation

- **`failles_prioritaires`** : `VueEnsembleVulnerabilites.cibles(user)` rend les cibles telles que la route de la vue
  d'ensemble les rend à la personne. `lire` et `cibles` partagent le même code (failles suivies du calcul global, ordre
  `comparerCibles`, bornes par case, puis titres, machines lisibles par `lisible(user)` — donc `perimetresVisibles(user)` —,
  actifs lisibles et fiche lisible) : aucune seconde règle à tenir. L'outil rend les premières cibles (25 au plus), dans
  l'ordre : rang, CVE, titre et produit (ceux de l'écran), priorité et faits, présences (libellés), `produitAConfirmer`
  (un produit surveillé est seulement proposé), `seulementAConfirmer` (c'est la seule présence), exploitée, exploitable,
  gravité, EPSS, état de suivi, nombres de machines et d'actifs que la personne lit (drapeau sans nombre pour le reste), et
  `nature` et `id` de la fiche qu'elle peut ouvrir (repris par `proposer_action_vulnerabilite`), absents sinon. Total :
  `faillesSuiviesAuTotal` (celui de l'écran). Les failles et leur ordre sont les mêmes pour tout le monde (lot ALH5) ; une
  personne à périmètre restreint voit donc aussi les failles qu'elle ne lit pas, comme sur l'écran, sans nombre ni fiche.
- **`machines_prioritaires`** : `actifsExposes` (repères `E-…`, rang, `rangSur`, `faillesExposees`, et sans CVE demandée
  `faillesParPriorite`), `actifsExposesDansLaPortee`, `actifsExposesSansRepere` (actif lisible inconnu de la cartographie).
  Sans filtre : les actifs lisibles qui portent une faille suivie exposée sur Internet (calcul global de la vue
  d'ensemble), rangés par la faille la plus prioritaire qu'ils portent (ordre des cibles), puis par nombre de failles
  exposées, puis par identifiant. Avec une CVE : les actifs lisibles qui la portent (mêmes porteurs et mêmes repères que la
  surface externe d'`evaluer_cve`). Avec un constat de Tenable : machines seulement. Même borne que les machines (`nombre`,
  30 au plus). Lecture par `SurfaceExterneAlh.actifsDesCves` (une requête, mêmes porteurs et même lisibilité que
  `exposition`). Les actifs vus par Silène seul n'ont pas de repère (la table des repères externes ne vise que les actifs
  d'AlgoLightHouse) et ne sont pas rendus.
- **`evaluer_cve`, « Quoi faire »** (`quoiFaire`, remplace `recommandations`) : rubriques `catalogueKev` (action exigée et
  échéance, « Catalogue KEV de la CISA »), `certSante` (mentions « un correctif existe », « un contournement existe »),
  `tenable` (un correctif par texte publié, avec les numéros des contrôles lisibles qui le portent et la date de publication
  la plus ancienne), `algoLightHouse` (défauts et résolutions de l'éditeur des alertes ouvertes lisibles, bornés comme
  avant) ; chacune nomme sa source et n'apparaît que si elle a un contenu. `correctif` : la mention « aucun correctif publié
  par les sources lues » quand aucune source ne publie de correctif (ni correctif de Tenable, ni action du catalogue KEV, ni
  « un correctif existe : oui » du CERT Santé, ni résolution de l'éditeur). Le texte du correctif quitte chaque constat
  (`correctifPublieParTenable` ; la date `correctifPublieLe` reste) et les recommandations quittent `surfaceExterne.alertes`
  (`recommandationsDeLEditeur`) : plus de copie en double. Les textes de l'éditeur repassent par le masque avant l'envoi,
  comme avant.
- **`elements`** : `evaluer_cve`, 1 (la CVE) + avis rendus + constats rendus + produits surveillés rendus + rubriques de
  « Quoi faire » qui portent un contenu (la mention n'en est pas une) + 1 si la section de la surface externe est rendue ;
  0 pour une CVE inconnue. `machines_prioritaires` : machines rendues + actifs exposés rendus. `failles_prioritaires` :
  failles rendues.

### Choix de réalisation, à confirmer par le RSSI

1. Ordre des actifs exposés sans filtre (faille la plus prioritaire qu'ils portent, puis nombre de failles exposées).
2. Avec un constat de Tenable, aucun actif exposé n'est rendu (le constat porte sur des machines internes).
3. Ce qui compte comme « correctif » pour la mention (liste ci-dessus) : une fiche du CERT Santé qui ne dit qu'« un
   contournement existe » laisse la mention, à côté de la rubrique du CERT Santé.
4. Les avis du CERT-FR et du CERT Santé restent listés à part (`avis` : source, identifiant, date et titre) : ils ne sont pas une
   rubrique de « Quoi faire ».
5. Les descriptions des outils et la consigne de l'assistant (`apps/api/src/assistant/outils.ts`, hors du périmètre du lot)
   ne sont pas changées : la description de `machines_prioritaires` ne cite que les repères `M-…`, celle de
   `failles_prioritaires` parle encore des « constats de Tenable et failles déclarées ». La consigne cite déjà les repères
   `E-…` dans « Actifs à traiter d'abord » ; le champ `note` de chaque résultat explique les nouveaux champs. À reprendre
   avec la session de l'assistant si le RSSI le souhaite.

### Tests

`apps/api/test/assistant-vulnerabilites-outils.test.ts` (nouveau) : serveur sans connecteur Tenable (les trois outils
répondent) ; égalité outil / écran pour l'administrateur et deux personnes à périmètre restreint, avant et après l'arrivée
des machines de Tenable ; produit à confirmer signalé ; actifs exposés rangés, selon les droits, mêmes repères
qu'`evaluer_cve` ; les trois formes de « Quoi faire » (contenu avec source pour le catalogue KEV, le CERT Santé, Tenable et
l'éditeur de la surface externe ; rubriques vides omises ; mention « aucun correctif… ») ; `elements` ; aucune sortie des
trois outils (résultat du service pour trois personnes, puis requêtes réellement remises à un faux modèle) ne contient nom de
machine, adresse, domaine, fournisseur d'accès, numéro d'AS, rôle ou nom de périmètre. Tests adaptés :
`assistant-vulnerabilites.test.ts` (« Quoi faire », première faille prioritaire et sa fiche), `assistant-surface-externe.test.ts`
(recommandations de l'éditeur dans « Quoi faire »).

### Non vérifié

Qualité des réponses avec un modèle réel ; Node 26 ; pile Docker.

## Addendum du 20/11/2026 — lot PRIO-1 : règles de priorité, libellés, fréquences, cartes d'avis

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive
`097` (colonne `vulnerabilites_constats.kits_exploitation`, liste vide par défaut, contrainte de liste fermée ; aucune donnée
reprise). Aucune dépendance, **aucun flux sortant nouveau** (un champ de plus gardé dans la réponse déjà lue de
`/rest/analysis`), aucune route nouvelle (la liste des avis est élargie), aucun rôle ni droit nouveau.
`apps/api/src/assistant/*`, `apps/web/src/assistant/*`, `docker-compose.yml`, `docker/*` et `scripts/exploitation-worker.py`
non touchés. Lève la question 1 (mot « zero-day ») et la question 2 (fin de support) de l'addendum « lot S3 », le point à
trancher et le point ouvert 6 de l'addendum « lot S1 », le point ouvert 1 de l'addendum « lot L1 », les points ouverts 1 et
2 et deux choix de l'addendum « lot F1 », et les points 8 à 12 et 14 de la reprise du 20/11/2026 (§ 3).

### Décisions du RSSI (19 et 20/11/2026)

1. **Fin de support : un cran de plus.** Une faille sur une machine dont le système ou le produit n'est plus maintenu par
   l'éditeur gagne un cran (P3 → P2, P2 → P1, P4 → P3 ; P1 reste P1), visible dans l'explication de la priorité.
2. **P1 sous exception : alerte gardée**, marquée « risque accepté », au lieu d'être close ; pas de nouvelle notification du
   seul fait de la marque.
3. **Kit d'exploitation disponible (Tenable)** (« Exploit available », « Exploitable with » : Metasploit, Core Impact,
   CANVAS), rangé avec « exploitable » : il compte pour la règle des alertes P2 exposées sur Internet, pas comme exploitation
   avérée.
4. **Rançongiciels (KEV)** : `knownRansomwareCampaignUse` devient un fait visible (liste, fiche, explication).
5. **« Zero-day » réservé** à une faille à exploitation avérée sans correctif connu ; sinon « exploitation avérée ».
6. **« Logiciel malveillant (Tenable) »** dans les listes ; dans la fiche, le terme officiel « Exploited by malware ».
7. **Fréquences** : plancher de deux heures de NVD aussi pour « Collecter maintenant » ; purge du journal des collectes et des
   exécutions au-delà de 90 jours ; « En retard » après trois périodes sans collecte réussie ; fréquences gardées à la remise
   à vide du travail.
8. **Cartes d'avis** : « présente sur le parc » et « exposée sur Internet » quand une CVE citée concerne la plateforme, en une
   lecture d'ensemble.

### Réalisation

- **Grille** (`packages/shared/src/priorite-vulnerabilites.ts`) : `calculerPriorite` applique la grille de départ, puis
  (a) le fait `rancongiciel`, placé après celui de l'exploitation, sans effet sur le niveau ; (b) si `finDeSupport` et que la
  présence est avérée (détectée, déclarée ou exposée), un cran de plus (`monterDUnCran`, partagé avec la majoration du lot
  ALH5) et le fait `fin_de_support` à la fin, même en P1. Une faille absente ou « produit à confirmer » ne monte jamais. Sans
  ces deux faits, le résultat est exactement celui d'avant (test en table). Libellés : « Machine en fin de support (système
  ou produit plus maintenu par l'éditeur) : un cran de plus », « Utilisée par des rançongiciels (catalogue KEV) ».
- **Machine en fin de support** (`apps/api/src/vulnerabilites/sql.ts`, `machinesFinSupport`) : même règle que la fiche
  d'une machine du lot S3 (au moins un contrôle présent dont la `seolDate` de Tenable est passée, quel que soit son état de
  suivi), toutes machines confondues (un fait commun, comme les priorités du lot ALH5), en sous-requête sans corrélation
  évaluée une fois. Une faille détectée a le fait si elle est présente sur au moins une telle machine ; une faille déclarée,
  si le produit surveillé est relié à au moins une telle machine. Appliqué partout où la priorité est calculée : liste et
  fiche des constats, failles déclarées, marques des machines (et donc la majoration de la surface externe, le parc et les
  périmètres), calcul global (alertes, vue d'ensemble, délais, tendances, rapport), vue par correctif, délai d'une décision
  « corrigée », rapprochements, fiche d'une CVE et outil `evaluer_cve` de l'assistant (repères inchangés, aucun nom). Colonnes
  ajoutées aux requêtes existantes ; une requête de plus seulement pour l'outil `evaluer_cve` (une faille).
- **Kit d'exploitation** : `scripts/integration-http.py` garde `exploitFrameworks` dans sa liste blanche et en tire les seuls
  noms connus (`kits_exploitation`, chaîne, casse ignorée ; une liste, un nombre ou tout autre texte ne donnent rien) ;
  l'import `.nessus` lit `exploit_framework_metasploit`, `_core`, `_canvas` (« true » seulement, autre valeur comptée « hors
  norme »). Champ `kitsExploitation` facultatif de l'élément reçu (`KitsExploitation`, liste fermée sans doublon), rangé dans
  la colonne de la migration `097` et remis à vide par un passage suivant sans kit. Source `tenable-kit` de
  `SOURCES_EXPLOITABLE` (rangée en dernier, sans date) : filtre « Exploitable », compteur des machines, P2 d'une faille
  élevée, condition « exploitable » de l'alerte simple ; jamais dans `SOURCES_EXPLOITATION`. Marque « Kit d'exploitation :
  Metasploit (Tenable) » en liste, « Kit d'exploitation disponible selon Tenable (« Exploitable with ») : … » en fiche.
- **Rançongiciels** : `kev_rancongiciel` (déjà rangé depuis le lot V2) est lu par `lireFaitsCve` ; `SourcesFailleDto` porte
  `rancongiciel` (absent : non) ; marque « Rançongiciels (KEV) », phrase de la fiche « Utilisée par des rançongiciels selon
  le catalogue KEV de la CISA (« Known Ransomware Campaign Use ») ».
- **P1 sous exception** (`apps/api/src/vulnerabilites/alertes.ts`) : un objet suivi (constat ou faille déclarée) en
  « risque accepté » reste traité pour tout le reste (listes, compteurs, délais, vue d'ensemble, rapport) ; s'il est en P1,
  sa priorité est gardée à part avec la faille (`exceptionsP1`). Quand rien d'autre ne rend la faille critique, l'alerte est
  critique et ses faits portent `risqueAccepte` ; l'empreinte change (mise à jour sans rejeu : aucune notification), la
  fenêtre, la liste et la fiche affichent « Risque accepté » et les machines de l'exception sont comptées. Une faille P2 sous
  exception n'est pas gardée. À l'échéance (expiration par l'évaluation des délais), l'objet n'est plus sous exception : la
  marque tombe, l'alerte reste critique, sans notification.
- **« Zero-day »** (`correctifs-vulnerabilites.ts` : `REGLE_ZERO_DAY`, `estZeroDay`, `libelleMarqueExploitation`) : seule
  la situation « exploitée, sans correctif connu » (CERT Santé « Un correctif existe : Non », aucune source contraire) est
  dite « Zero-day : exploitée, sans correctif connu » ; « correctif disponible » et « correctif non renseigné » donnent
  « Exploitation avérée ». Le triangle des tuiles, des listes, des cartes de périmètre et de la vue par correctif dit
  « Exploitation avérée » ; son infobulle dit « Zero-day » seulement dans ce cas. Les champs d'API (`zeroDay`,
  `exploitationAveree`) ne sont pas renommés.
- **Libellés de Tenable** : `SOURCE_EXPLOITATION_LIBELLES.tenable` = « Logiciel malveillant (Tenable) » (listes, faits,
  notifications) ; `SOURCE_EXPLOITATION_LIBELLES_COMPLETS` et `libelleFaitPrioriteComplet` pour la fiche : « Exploitée par
  un logiciel malveillant selon Tenable (« Exploited by malware ») ».
- **Fréquences** : « Collecter maintenant » refuse NVD (409, message propre) quand une collecte NVD non expirée a été
  demandée depuis moins de deux heures (`PLANCHER_NVD_HEURES`) ; `sourceEnRetard` (trois périodes de la fréquence réglée,
  `PERIODES_AVANT_RETARD`) remplace `VEILLE_RETARD_HEURES` ; purge (`apps/api/src/vulnerabilites/purge-journaux.ts`) au tic de
  l'API, au plus une fois par heure ; la remise à vide « travail » relit les fréquences choisies avant d'effacer et les
  réinscrit seules.
- **Cartes d'avis** : `AvisVeilleDto.parc` (`presentes`, `exposees`) : CVE citées détectées (détection présente) ou déclarées
  (rapprochement rattaché), quel que soit l'état de suivi, et CVE portées par la surface externe (`cvesExposees`, porteurs
  sans droits) ; deux lectures pour toute la page. Marques « Présente sur le parc » et « Exposée sur Internet » (avec « n CVE
  citées sur m » quand toutes ne le sont pas) ; rubrique « Sur la plateforme » de la fiche de l'avis.
- **Vue d'ensemble** : la tuile « Exploitées et présentes » compte désormais les failles à exploitation avérée (une P1 peut
  venir de la fin de support) ; l'explication du niveau 4 dit « présente chez nous en P1 (exploitation avérée, ou machine en
  fin de support) ». La fenêtre d'alerte critique titre « Faille P1 présente chez nous » quand l'alerte n'a aucune source
  d'exploitation.

### Décisions complémentaires du RSSI (20/11/2026, après relecture)

- **a. Le contrôle de fin de support lui-même ne monte pas.** Seules les AUTRES failles présentes sur la machine montent
  d'un cran ; pas de vague d'alertes critiques sur les contrôles « système / produit non maintenu ». Le fait reste visible au
  rapport (section « fin de support » existante) et la marque « Fin de support » reste sur le contrôle. Réalisation : partout
  où le fait est calculé (liste et fiche des constats, marques des machines, calcul global, vue par correctif, délai d'une
  décision, fiche d'une CVE), un constat dont la `seolDate` est passée est exclu de la montée ; `surMachineFinSupport` y est
  faux. Une faille déclarée n'est jamais ce contrôle.
- **b. Rançongiciels : aucun changement de niveau ; à priorité égale, ces failles passent devant**, critère placé juste
  après le niveau, avant les critères existants : liste des failles détectées, liste des failles déclarées (tris en
  mémoire, après la lecture SQL, qui n'en dépend pas) et ordre des cibles (`comparerCibles`, qui lit le fait `rancongiciel`
  de la priorité ; le radar de l'interface et l'outil `failles_prioritaires` de l'assistant, qui reprennent cet ordre,
  restent identiques à l'écran). La question posée plus haut est ainsi tranchée.
- **c. Un seul cran au plus** : la fin de support et la majoration par une machine interne vulnérable (lot ALH5) ne se
  cumulent pas ; `majorerPriorite` n'ajoute plus de cran à une priorité qui porte déjà le fait `fin_de_support`, les deux
  faits restent affichés. Aujourd'hui, la fin de support ne s'applique qu'aux présences détectées et déclarées et la
  majoration qu'à la présence exposée : la règle est gardée dans la fonction partagée (testée), sans cas en base. Une
  faille d'une machine en fin de support qui en devient « vulnérable » peut toujours faire monter, d'un cran, une autre
  faille portée par un actif exposé relié : ce sont deux failles distinctes.

### Choix de réalisation, à confirmer par le RSSI
- **Fin de support d'AlgoLightHouse non comptée** : un service exposé en fin de vie (`version_status = eol`) ne fait pas
  monter les CVE exposées ; aucun lien sûr n'existe entre ce service et les CVE de la technologie.
- **Fiche d'une CVE de la veille** : elle ne lit que les faits par CVE (choix du lot N2) ; une CVE inconnue de NVD y est en P4
  et y monte en P3, alors que le constat de Tenable qui la porte est en P1.
- **Exception en vigueur** : l'état « risque accepté » ; une exception dont l'échéance vient de passer compte encore jusqu'à
  l'évaluation des délais qui l'expire (au plus un quart d'heure).
- **Plancher NVD** : vaut pour « Collecter maintenant » seulement ; la planification garde sa règle (une collecte manuelle en
  file tient lieu de la collecte automatique, puis une par période depuis la référence) : une collecte automatique peut donc
  suivre une collecte manuelle terminée de moins de deux heures.
- **Purge** : les exécutions qui portent le journal d'un import de fichier (Nessus, Silène) ne sont jamais purgées ; la
  dernière exécution de chaque instance et opération, et la dernière collecte de chaque source, sont gardées.
- **Remise à vide « tout »** : les fréquences de la veille sont effacées avec la configuration.
- **Kit d'exploitation** : facultatif dans l'élément reçu (un script plus ancien reste accepté) ; « Core » seul n'est pas
  lu comme Core Impact dans `exploitFrameworks`.
- **Présence sur le parc des cartes d'avis** : un fait commun, sans tenir compte des droits de lecture (comme l'existence
  d'une priorité, lot ALH5) ; la fiche de chaque CVE dit ce que la personne lit.

### Question au RSSI

- **Rançongiciels et priorité** : tranchée le 20/11/2026 (décision b ci-dessus : ordre à priorité égale, niveau inchangé).

### Non vérifié

Forme réelle d'`exploitFrameworks` sur une instance (la fixture relevée sur 6.9.1 la donne vide) et des champs
`exploit_framework_*` d'un export `.nessus` réel ; nombre réel de machines en fin de support et d'alertes critiques qui en
découlent ; e2e Playwright non joués (CI seulement) ; Node 26 ; pile Docker ; CSP du serveur de production.

### Points ouverts (hors lot)

1. Ordre des autres listes (alertes, correctifs, parc) à priorité égale : inchangé par la décision b.
2. Fin de support au niveau de la technologie d'AlgoLightHouse et des services exposés (point ouvert 3 de l'addendum « lot
   S3 »).
3. Historiser la montée de priorité due à la fin de support (le délai court depuis la première présence, règle du lot S1).
## Addendum du 20/11/2026 — lot AD-1 : rapport de l'Active Directory (service ADS de l'ANSSI, à partir d'une collecte ORADAD)

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive
`099`, quatre routes nouvelles, aucun droit nouveau, aucune dépendance, **aucun flux sortant** ;
`apps/api/src/assistant/*`, `apps/web/src/assistant/*`, `docker-compose.yml`, `docker/*`, `scripts/exploitation-worker.py`
et `apps/api/src/vulnerabilites/recherche.ts` inchangés.

### Décisions du RSSI (20/11/2026)

1. Le rapport d'analyse de l'Active Directory remis par le service ADS de l'ANSSI (à partir d'une collecte ORADAD) s'importe
   **par fichier JSON lu dans le navigateur**, sur le modèle des imports Nessus et Silène : liste blanche revalidée par
   l'API, limite d'imports par heure, suppression d'un import, statistiques des tables recalculées après l'import.
2. Le **type** d'un point est gardé en numéro, avec son libellé : 1 information, 2 avertissement, 3 vulnérabilité.
3. L'import garde le **nombre et les noms** des objets concernés par point, avec ces protections :
   1. **voir les noms fait partie du droit « Analyste »** : pas de droit à part ; en attendant le lot 3 de
      l'[ADR 0092](0092-refonte-des-droits-pyramide-des-perimetres.md), il se branche sur l'existant, l'accès au module
      Vulnérabilités (`vulnerabilites:lire`). Cette décision du 20/11/2026, confirmée en direct, remplace celle du même jour
      qui demandait un droit de lecture réservé (réalisé un temps puis retiré, sans avoir été publié) ;
   2. les noms ne sortent jamais de la plateforme : ni assistant, ni courriels, ni notifications, ni rapports, ni journal
      d'audit, ni journaux applicatifs ; ces canaux ne reçoivent que des nombres ;
   3. chaque consultation des noms est **tracée au journal d'audit** (qui, quand, quel point de contrôle), sans les noms ;
   4. **conservation limitée** : les noms des deux derniers imports seulement ; les plus anciens ne gardent que les nombres
      (purge à chaque import) ;
   5. jamais conservés : mots de passe, empreintes, attributs détaillés des comptes, SID complets, chemins LDAP complets si un
      nom court suffit ; seulement le nom affichable et la nature de l'objet, bornés en longueur et en nombre par point, avec
      compteur du surplus ;
   6. **bouton de suppression** d'un import (noms et nombres).
4. **Écran** : une page du module (pas une fenêtre) : note globale et son évolution, points ouverts par niveau et par type,
   pour chaque point le nombre d'objets et la variation, et les noms, « corrigés depuis » et « apparus depuis ».

### Réalisation

- **Droits** : aucun droit nouveau ; `packages/shared/src/permissions.ts` et l'écran des rôles sont inchangés. Les nombres
  et les noms se lisent avec `vulnerabilites:lire` ; les noms seulement par une route à part, point par point, chaque
  consultation tracée ; import et suppression avec `vulnerabilites:administrer`.
- **Lecture du rapport** (`apps/web/src/vulnerabilites/ads.ts`, une fonction, `lireRapportAds`) : JSON seulement, 50 Mo au
  plus. Toutes les clés supposées sont dans `CLES_RAPPORT_ADS` ; pour chaque information, la première clé présente dont la
  valeur a la forme attendue l'emporte ; une enveloppe (`report`, `data`…) est descendue d'un niveau. Note globale,
  progression et liste des points exigées ; chaque point exige un type (sinon lu dans l'identifiant public supposé), un
  niveau (idem), une référence, un titre et des objets ou un nombre. Toute absence ou forme illisible fait **refuser tout le
  rapport** (« Forme non reconnue : … (clés cherchées : …). Rien n'a été importé. »), jamais un import partiel silencieux.
  Seuls les objets sans nom lisible, désignés par leur seul SID, au-delà de la borne ou en double sont écartés, et comptés.
- **Noms courts** : chemin LDAP réduit à la valeur de son premier élément (`CN=compte,OU=…` → `compte`), `DOMAINE\nom` et
  `nom@domaine` réduits au nom, SID jamais gardé, texte nettoyé (caractères de contrôle et invisibles), 64 caractères au plus
  (« … » et compté). Nature lue de la classe ou du type de l'objet (ou du groupe qui le range : `users`, `computers`…), du
  plus précis au plus général : contrôleur de domaine, compte de service, ordinateur, GPO, groupe, relation d'approbation,
  compte d'utilisateur, sinon « autre » (« ordinateur » pour un nom terminé par `$`).
- **Envoi** : `POST /api/vulnerabilites/annuaire/imports` (droit `vulnerabilites:administrer`, CSRF, corps de 8 Mio au plus,
  limite des imports de fichiers commencés **partagée** avec Nessus et Silène : trente par heure et par personne). Corps
  `ImportAds` (zod strict à chaque niveau) : synthèse (date sans heure, note entière 1 à 5, progression de cinq niveaux au
  plus, total des conformes), 300 points au plus, éléments écartés. Les nombres d'aperçu restent sur le poste. Les formes
  admises par le schéma sont au moins aussi strictes que les contraintes de la base : une contrainte violée (dont le message
  de PostgreSQL recopierait la ligne refusée) ne peut pas venir d'un corps accepté.
- **Rangement** (`apps/api/src/vulnerabilites/annuaire-ad.ts`) : un numéro par import (table verrouillée le temps de
  l'attribution) ; dans la même transaction, les noms des imports plus anciens que les deux derniers sont effacés et leur
  marque `noms_conserves` passe à faux. Après la validation, `ANALYZE` des points et des objets.
- **Lecture** : `GET /api/vulnerabilites/annuaire` (`vulnerabilites:lire`) rend des **nombres seulement**, quel que soit le
  droit de la personne : historique de vingt-quatre imports (note, date, nombres, noms gardés ou non), dernier et précédent,
  points ouverts du dernier import (objets, objets du précédent, « apparu »), points corrigés (présents au précédent, absents
  du dernier). `GET /api/vulnerabilites/annuaire/points/:identifiant/noms` (`vulnerabilites:lire`, route à part ; sans
  accès au module, 403) : noms du dernier import, objets comptés sans nom, apparus et corrigés depuis le
  précédent (si ses noms sont gardés ; comparaison marquée partielle si l'un des deux n'a pas gardé tous les noms du point).
  Chaque appel écrit `vulnerabilites.annuaire.noms.consultes` (compte, horodatage, import, identifiant du point, nombres de
  noms, d'apparus et de corrigés) dans la même transaction que la lecture.
- **Suppression** : `DELETE /api/vulnerabilites/annuaire/imports/:id` (`vulnerabilites:administrer`, If-Match sur la version
  de l'import) : points et noms en cascade ; journal `vulnerabilites.annuaire.import.supprime` en nombres.
- **Journal** : `vulnerabilites.annuaire.importe` (numéro, note, nombres de points, d'objets, de noms, d'imports purgés,
  écartés) ; aucun nom d'objet ni titre (test d'API).
- **Interface** (`apps/web/src/vulnerabilites/AnnuaireAd.tsx`, Risques > Vulnérabilités > « Active Directory ») : note
  globale et son évolution, notes successives, progression par niveau, tableau des points ouverts par niveau et par type,
  liste des points (titre, identifiant, référence, type en numéro et libellé, niveau, objets, variation), « Voir les noms »
  par point, sur clic, avec la mention que la consultation est tracée (une requête par ouverture, ni relance ni cache gardé), points corrigés, imports
  (supprimer : saisie de SUPPRIMER), section d'import. Aucune fenêtre ; composants de la charte, CSP stricte. Aide de la page
  (`vulnerabilites-annuaire`).

### Tables (migration `099`)

| Table | Contenu | Remise à vide |
|---|---|---|
| `vulnerabilites_ad_imports` | numéro, date du rapport, note, progression, total des conformes, nombres, écartés, `noms_conserves`, version, auteur | avec le travail |
| `vulnerabilites_ad_points` | point non conforme d'un import : identifiant, référence, type (1 à 3), niveau (1 à 5), titre, objets | avec le travail |
| `vulnerabilites_ad_objets` | nom court (1 à 64 caractères, ni SID, ni chemin LDAP, ni `\`) et nature d'un objet d'un point, rang | avec le travail |

### Bornes choisies

300 points non conformes par import ; 200 noms par point (au-delà, comptés « sans nom conservé ») ; 64 caractères par nom ;
200 caractères par titre (« … » et compté) ; 64 par référence ; 96 par identifiant ; 10 000 000 objets annoncés par point ;
50 Mo de fichier ; 8 Mio de corps (le pire corps admis, vérifié par un test, tient sous cette borne) ; deux imports gardent
leurs noms ; vingt-quatre imports dans l'historique.

### Clés supposées du rapport (`CLES_RAPPORT_ADS`, aucune vérifiée)

Enveloppe : `report`, `rapport`, `data`, `result`, `results`. Note : `score`, `note`, `level`, `niveau`, `global_level`,
`globalLevel`, `maturity_level`, `maturity`. Date : `date`, `generated`, `generated_at`, `generatedAt`, `generation_date`,
`collect_date`, `collection_date`, `timestamp`. Progression : `levels`, `niveaux`, `progression`, `progress`,
`level_progress`, `levelProgress` (tableau, ou objet indexé `1` à `5` ou `level1`…) ; dans un niveau : `level`, `niveau`,
`id` ; conformes `passed`, `ok`, `conformes`, `compliant`, `success`, `validated` ; total `total`, `count`, `nombre`,
`checks` ; pourcentage `percent`, `percentage`, `pourcentage`, `progress`, `ratio` (lu de 0 à 100), ou un nombre seul.
Totaux : `totals`, `summary`, `stats`, `statistics`, `synthese` ; conformes `passed`, `ok`, `conformes`, `compliant`,
`success`. Points : `rules`, `checks`, `points`, `findings`, `controles`, `vulnerabilities`, `anomalies` (tableau, ou objet
indexé par identifiant). Point : identifiant `id`, `identifier`, `identifiant`, `code`, `rule_id`, `ruleId` ; type `type`,
`severity`, `kind` ; niveau `level`, `niveau` ; référence `reference`, `ref`, `module`, `rule`, `check` ; titre `title`,
`titre`, `name`, `nom`, `label`, `description` ; objets `objects`, `objets`, `members`, `items`, `affected`, `details`,
`entries`, `accounts` (tableau de textes ou d'objets, ou objet de tableaux rangés par nature) ; nombre `count`, `nombre`,
`total`, `objects_count`, `objectsCount`. Objet : nom `samaccountname`, `sAMAccountName`, `name`, `nom`, `displayName`,
`displayname`, `cn`, `dnshostname`, `dNSHostName`, `distinguishedName`, `dn` ; nature `type`, `objectClass`, `objectclass`,
`class`, `category`, `nature`, `kind`. Identifiant public supposé d'un point : `{vuln|warn|info}{niveau}_{référence}` (sert
à lire le type et le niveau quand ils manquent, et à former l'identifiant quand le rapport n'en donne pas).

### Choix de réalisation, à confirmer par le RSSI

- **Données de l'organisation, sans périmètre** : tout lecteur du module voit les nombres (comme les produits surveillés) ;
  aucun rattachement d'un rapport à un périmètre de la plateforme.
- **Une seule série d'imports** pour l'organisation : deux domaines ou deux forêts importés l'un après l'autre seraient
  comparés entre eux (« corrigés », « apparus ») ; le nom de domaine n'est pas lu.
- **Import et suppression** avec le droit d'administrer le module (la réponse de l'import ne contient que des nombres).
- **Suppression du dernier import** : l'import d'avant redevient le dernier ; celui qui le précède a pu perdre ses noms à un
  import antérieur : la comparaison des noms n'est alors plus possible (« pas d'import précédent dont les noms sont
  gardés »).
- **Note globale entière** de 1 à 5 ; un rapport à note décimale est refusé (« forme non reconnue »).
- **Réduction des noms** : `nom@domaine` réduit à `nom` et un chemin LDAP à son premier élément (deux objets homonymes de deux
  unités d'organisation différentes ne font alors qu'un nom, compté « en double »).
- **Identité d'un point** d'un import à l'autre : son identifiant ; un identifiant qui change fait un point « corrigé » et un
  point « apparu ».

### Limites

- **Noms en clair dans la base et dans ses sauvegardes** : les noms des deux derniers imports sont rangés sans chiffrement ;
  une sauvegarde faite avant une purge ou une suppression les garde jusqu'à sa rotation.
- Les nombres (note, points, objets) et les noms sont vus de tout lecteur du module ; seuls les nombres figurent au journal
  d'audit. Le droit « Analyste » du lot 3 de l'ADR 0092 restreindra les noms à ses titulaires.
- Les journaux applicatifs ne reçoivent aucun nom de ce lot (ni le corps des requêtes, ni les messages de validation, qui ne
  reprennent jamais une valeur refusée) ; ce point est garanti par la construction, non par un test qui lirait les journaux.

### Tests

`packages/shared/test/import-ads.test.ts` (schémas, liste blanche stricte, noms admis, bornes, pire corps sous 8 Mio,
libellés) ; `apps/api/test/vulnerabilites-annuaire-ad.test.ts` (migration et contraintes, aucun droit nouveau, nombres
seulement sur la page, 403 sans accès au module, 409 module désactivé, noms, apparus et corrigés pour un lecteur du module, consultation tracée sans nom, purge au troisième
import, suppression avec If-Match, droit d'import, limite horaire, liste blanche, aucun nom dans le journal ni dans la
recherche) ; `apps/web/test/vulnerabilites-annuaire-ad.test.ts` (lecture du rapport fictif `tests/fixtures/ads/`, champs
marqués « INTERDIT » jamais envoyés, formes tolérées, « forme non reconnue », noms courts et nature, page (noms sur clic, consultation
annoncée comme tracée ; import et suppression pour l'administration), aide).

### Non vérifié

**Aucun rapport réel n'a été lu** : forme et noms de clés supposés (liste ci-dessus), identifiant public
`{vuln|warn|info}{niveau}_{référence}`, échelle de la progression (pourcentage de 0 à 100 ou nombres), forme des objets
(textes ou objets, attributs de nom et de classe), présence d'un nombre d'objets distinct de la liste. Aucun parcours
Playwright n'a été écrit ni joué ; Node 26, pile Docker et CSP du serveur de production non vérifiés localement.

### Points ouverts (hors lot)

1. Les choix ci-dessus ; le sens du champ « type » reste celui de la décision (numéro et libellé).
2. Corriger `CLES_RAPPORT_ADS` et le fichier fictif `tests/fixtures/ads/rapport-ads-fictif.json` sur la forme d'un rapport
   réel, relevée sans aucune valeur (comme pour Silène).
3. Plusieurs domaines ou forêts : une série d'imports par annuaire (libellé saisi à l'import) si le besoin existe.
4. Chiffrement des noms au repos (coffre de la plateforme), si la limite « noms en clair dans les sauvegardes » n'est pas
   acceptée.

## Addendum du 21/11/2026 — correctif PERF-13 : lecture des faits des avis avec la veille chargée

**Constat** (banc de performance du 21/11/2026 sur la version 7.5.0, veille remplie : 14 150 avis, 12 898 CVE demandées) :
`lireFaitsCve` (`apps/api/src/vulnerabilites/sources.ts`) filtrait les avis par `a.cves && liste AND c.cve = ANY(liste)`.
Avec une longue liste, l'opérateur de recouvrement compare chaque CVE de chaque avis à toute la liste : 3,3 à 4,2 s à chaque
appel, soit l'essentiel du temps de six routes (constats, machines, parc, vue d'ensemble, correctifs, rapport) et du passage
périodique de l'application. Le défaut était invisible sans avis, donc dans le test de performance du lot PERF.

**Décision du RSSI du 21/11/2026** : correctif immédiat, publié seul.

**Réalisation** : au-delà de 50 CVE demandées, les avis sont joints par hachage à la liste dédoublonnée (`JOIN (SELECT
DISTINCT … FROM unnest(liste))`) ; en dessous (fiche d'une CVE, délai d'une décision), le filtre par l'index des CVE citées
est gardé, plus court pour une liste brève. Les lignes rendues sont les mêmes dans les deux cas. Aucune migration, aucun
changement de priorité, de droit ni de contrat.

**Test** : `apps/api/test/performance-vulnerabilites.test.ts` porte désormais une veille chargée (10 000 avis, 1 à 6 CVE
citées, la moitié présentes sur le parc) et vérifie la lecture seule (médiane sous 300 ms, résultat comparé à une requête
de référence indépendante, cas d'une seule CVE compris). Sur le code d'avant, ce test échoue : 2,7 s pour la lecture, 3,0 à
3,7 s pour les constats, les machines et la vue d'ensemble ; après : 0,13 s, puis 0,25 à 0,45 s (poste de développement).

**Non traité ici** : les autres défauts du banc (PERF-01, 02, 04, 05, 16), à remesurer après ce correctif ; la lecture des
CVE d'AlgoLightHouse de la même fonction (`c.cve = ANY(liste)`, sans recouvrement de tableaux), non mesurée lente.

## Addendum du 22/11/2026 — lot TEN-SCORES : criticité (ACR) et exposition (AES) des machines selon Tenable

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive
`100`, aucune route nouvelle, aucune dépendance, aucun flux nouveau, rien chez l'assistant ; `scripts/exploitation-worker.py`
et `docker-compose.yml` inchangés.

### Décision du RSSI (22/11/2026)

1. **Afficher l'ACR** (Asset Criticality Rating), déjà lue (`acrScore`, lot V5), rangée (`vulnerabilites_machines.acr`) et
   rendue (`MachineDto.acr`) mais affichée nulle part : colonne de la liste des machines et fiche d'une machine.
2. **Lire et afficher l'AES** (Asset Exposure Score, 0 à 1000) : champ `assetExposureScore` du résultat `vulndetails`.
3. **Filtres** de la liste des machines par catégorie minimale d'ACR et d'AES ; une machine sans valeur ne répond à aucun
   filtre actif.
4. Colonnes, valeurs de la fiche et filtres **seulement si une intégration Tenable Security Center existe** (pas un import
   Nessus seul).
5. **Informations affichées seulement** (décision antérieure du RSSI, rappelée) : ni la priorité, ni le rang, ni les alertes
   ne dépendent de l'ACR ou de l'AES.

### Catégories officielles

Source : documentation de l'éditeur, docs.tenable.com, page « Tenable Exposure Management Metrics » (relevé transmis par la
session principale le 22/11/2026, non relu dans cette session) :

| Mesure | Critique | Élevée | Moyenne | Faible |
| --- | --- | --- | --- | --- |
| ACR (0 à 10) | 9 à 10 | 7 à 8 | 4 à 6 | 1 à 3 |
| AES (0 à 1000) | — | 650 à 1000 | 350 à 649 | 0 à 349 |

Les catégories se lisent comme des seuils (`SEUILS_ACR`, `SEUILS_AES` de `packages/shared/src/scores-tenable.ts`) : une
valeur au moins égale au bas d'une catégorie y entre. Filtres : ACR « Critique » (9 ou plus), « Élevée ou plus » (7 ou
plus), « Moyenne ou plus » (4 ou plus) ; AES « Élevée » (650 ou plus), « Moyenne ou plus » (350 ou plus).

### Réalisation

- **Script** (`scripts/integration-http.py`) : `assetExposureScore` ajouté à `CHAMPS_ANALYSE`, seul champ de plus ; lu par
  `score_exposition` comme entier de 0 à 1000 (nombre entier ou chiffres) ; vide (Tenable ne le calcule pas, par exemple un
  actif non licencié), absent, hors bornes, décimal ou non numérique : `null`, sans écarter le résultat. Une machine vue
  plusieurs fois dans une synchronisation garde l'ACR et l'AES de son **premier** résultat, la règle déjà suivie par l'ACR.
- **Schéma** (`ElementMachineTenable`) : `aes` entier de 0 à 1000, nul permis, **facultatif** (un script plus ancien reste
  accepté) ; l'élément reste strict (tout autre champ refusé, le lot entier avec lui).
- **Rangement** (migration `100`) : colonne `vulnerabilites_machines.aes smallint`, contrainte 0 à 1000, NULL permis. Même
  règle que l'ACR à la synchronisation suivante : une valeur non fournie garde la valeur rangée (`coalesce`), une valeur
  nouvelle la remplace. Import `.nessus` : ni ACR ni AES (`null`), son schéma inchangé (un champ `aes` y est refusé).
- **Rendu** : `MachineDto.aes: number | null`, partout où `MachineDto` est rendu (liste, parc, fiche, périmètres).
- **Filtres** : `acr` (`critique`, `elevee`, `moyenne`) et `aes` (`elevee`, `moyenne`) dans `RechercheMachines` **et**
  `RechercheParc` (le parc garde « les mêmes filtres que la liste »). Filtre en SQL (`selonScores` de
  `apps/api/src/vulnerabilites/failles.ts`) : une requête sur les machines lisibles (fragment `lisible` inchangé) dont la
  valeur atteint le seuil ; ses identifiants filtrent la liste avant la pagination. Le rang reste calculé sur toutes les
  machines lisibles, avant les filtres. Une requête de plus, seulement quand un de ces filtres est demandé. L'API accepte
  ces filtres même sans instance Tenable (résultat vide).
- **Présence d'une intégration Tenable** (point 4) : l'interface lit la route existante `GET
  /api/vulnerabilites/synchronisation` (droit `vulnerabilites:lire`, déjà lue par « Failles détectées » et « Vue
  d'ensemble », même clé du cache), qui rend un état par instance de type `tenable`, active ou non, et rien pour un
  connecteur d'import Nessus. Au moins un état : colonnes, rubrique « Selon Tenable » de la fiche et filtres affichés ;
  aucun (ou réponse absente) : rien, et les filtres d'ACR et d'AES ne sont pas envoyés. Aucun champ ni droit ajouté.
- **Interface** : colonnes « Criticité (ACR, Tenable) » et « Exposition (AES, Tenable) » de la liste de l'écran « Machines »
  (« 9 · Critique », « 700 · Élevée ») ; rubrique « Selon Tenable » de la fiche d'une machine, quel que soit l'écran qui
  l'ouvre ; deux listes de choix dans les filtres de l'écran, liste et parc. Valeur absente : « — », lu « Non fournie par
  Tenable » par un lecteur d'écran ; jamais 0.

### Ce qui n'entre pas dans la priorité

L'ACR et l'AES ne changent ni la priorité d'une faille (grille P1 à P4), ni le rang d'une machine, ni les marques, ni les
alertes, ni ce que reçoit l'assistant (ses outils choisissent leurs champs : aucun des deux n'y figure). Ce sont des valeurs
calculées par Tenable, affichées telles quelles.

### Choix de réalisation, à confirmer par le RSSI

- **« Intégration configurée »** : une instance de type `tenable` existe, active ou non, clés enregistrées ou non (sinon des
  valeurs déjà rangées disparaîtraient de l'écran le temps d'une désactivation).
- **Filtres aussi sur le parc**, pour garder les mêmes filtres dans les deux présentations ; aucune valeur sur les tuiles.
- **Filtres non repris de l'adresse** : l'écran « Machines » ne reprend de son adresse que le rôle et le périmètre (liens
  de l'onglet « Périmètres ») ; un filtre caché par l'absence d'intégration Tenable ne peut ainsi pas rester actif.
- **Valeur entre deux catégories** (ACR décimale ou inférieure à 1, que Tenable ne publie pas en principe) : la catégorie
  inférieure.
- **Écran « Failles détectées », vue « Par machine »** : inchangé (sans colonnes ACR ni AES).

### Non vérifié

Le champ `assetExposureScore` n'a été vu que dans des exemples anonymisés transmis par le RSSI ; sa forme (texte de chiffres,
vide quand Tenable ne le calcule pas) n'a pas été relevée sur une instance dans cette session, et aucune synchronisation
réelle n'a été faite. Les parcours Playwright adaptés n'ont pas été exécutés (CI seulement).


## Addendum du 22/11/2026 — lot CPE-1 : saisie assistée d'un produit surveillé par le dictionnaire CPE de la NVD

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive
`101`, huit routes nouvelles, cinq commandes de la CLI de l'exécutant, aucune dépendance, aucune extension de PostgreSQL,
aucune destination nouvelle (même hôte que la veille NVD, sous le flux « veille-vulnerabilites »), rien chez l'assistant.
`scripts/exploitation-worker.py` modifié avec l'accord de la session Coeur (mode court et file dédiée, sur le modèle de
`VEILLE_FILES`, ADR 0110) ; `scripts/update-worker.py`, `docker-compose.yml` et `docker/*` inchangés par ce lot (la partie
du poller est dans la PR #360 de la session Coeur, [ADR 0097, addendum du 22/11/2026](0097-flux-sortants-pilotes-par-les-modules.md)).

### Décisions du RSSI (22/11/2026)

1. **Liste des produits en local** : seulement les produits distincts du dictionnaire CPE 2.3 de la NVD (partie a/o/h,
   éditeur, produit, intitulé anglais sans la version si possible), entrées obsolètes exclues. Mesure du RSSI sur le vrai
   dictionnaire : 1 880 953 entrées, 151 497 produits distincts, 39 Mo en base avec un index trigramme, environ 2,7 Mo par
   sauvegarde compressée, recherche « glpi » en 4 ms. Source : `GET /rest/json/cpes/2.0?resultsPerPage=10000&startIndex=N`
   (champs `cpe.cpeName`, `cpe.deprecated`, `cpe.titles[lang=en]`, `totalResults`) ; nouveautés par `lastModStartDate` et
   `lastModEndDate` (120 jours au plus). Chargement **par lots** sur plusieurs passages de l'exécutant (condition de la session
   Coeur), curseur rangé côté API, une page toutes les 6,5 s au plus (débit sans clé : 5 demandes par 30 s) ; seul le
   dédoublonné est rangé. Source activable comme les autres (désactivée au départ), fréquence quotidienne par défaut, état
   (chargement n / N, dernière mise à jour, erreur), réglage par le droit d'administrer le module.
2. **Autocomplétion** dans le formulaire d'un produit surveillé : deux caractères au moins, temporisation d'environ 250 ms,
   produits de la liste locale (éditeur, produit, intitulé), sans casse ni accent, 20 résultats, correspondance exacte du
   produit d'abord puis longueur ; aucun appel extérieur pendant la frappe ; sans liste chargée, le formulaire est inchangé
   (« Chercher un identifiant dans la veille » reste).
3. **Versions du produit choisi** : demande rangée dans une file dédiée, interrogée par l'interface ; champ de la version
   libre pendant l'attente, versions connues proposées à l'arrivée (menu), avec « toutes versions » (*). Réponse :
   `cpeMatchString=cpe:2.3:<partie>:<éditeur>:<produit>`, 2 000 versions au plus, obsolètes exclues, de la plus récente à la
   plus ancienne. Cache durable par produit (actualisé au plus une fois par jour, à la demande) ; une même demande en cours
   n'est pas dupliquée ; limite par personne (30 par heure) ; demandes purgées après 7 jours. Versions déjà vues dans les CVE
   de la veille proposées aussitôt, marquées.
4. **CPE 2.3 construit** à partir de la partie, de l'éditeur, du produit et de la version (échappements corrects, `*` pour
   une version non précisée) et **lu dans l'autre sens** (un CPE collé remplit éditeur, produit et version, sans appel).
5. **Copie complète facultative** (« Copier le dictionnaire complet », droit d'administrer le module), avec le texte du
   RSSI (environ 1,9 million d'entrées, 270 Mo dans la base, 17 Mo de plus par sauvegarde, une à deux heures la première
   fois ; durée recalculée ensuite, voir « Choix de réalisation ») ; « Supprimer la copie complète » libère la place ; avec la copie, les versions viennent de la base locale.

**Exception assumée au point 3 de la décision initiale** (« jamais par produit : les requêtes ne révèlent pas le parc ») :
la demande des versions d'un produit choisi, décidée par le RSSI, fait connaître à la NVD l'éditeur et le produit que la
personne saisit. Le texte « Ce qui sort » du flux « veille-vulnerabilites » le dit désormais ; la copie complète l'évite.
Rien d'autre ne part : ni machine, ni version déclarée, ni personne.

### Réalisation

- **Fonctions pures** (`packages/shared/src/dictionnaire-cpe.ts`) : `construireCpe23`, `analyserCpe23`,
  `echapperComposanteCpe` (chaîne formatée du CPE 2.3, NISTIR 7695 § 6.2 : lettres, chiffres, `_`, `-` et `.` tels quels,
  tout autre caractère précédé de `\`, dont `\:`, `\\`, `\*`), `comparerVersionsCpe` et `trierVersionsCpe`,
  `normaliserRechercheCpe`, `intituleSansVersion` ; schémas des routes et de la CLI (`IdentiteProduitCpe`,
  `RechercheProduitsCpe`, `ReglageDictionnaireCpe`, `LotDictionnaireCpe`, `RapportDictionnaireCpe`, `RapportVersionsCpe`) ;
  `SOURCE_DICTIONNAIRE_CPE` et `CPE_BORNES`, recopiés dans le script et l'exécutant et comparés par
  `apps/api/test/veille-architecture.test.ts`.
- **Tri des versions** (« tri raisonnable, documenté ») : la version est découpée en suites de chiffres et suites de
  lettres, les autres caractères séparent ; comparaison morceau par morceau, nombres comme des nombres (« 10 » après « 9 »),
  lettres dans l'ordre alphabétique, un nombre l'emporte sur des lettres ; un morceau de plus en chiffres rend la version
  plus récente (« 1.0.1 » après « 1.0 »), en lettres plus ancienne (« 1.0 » après « 1.0-rc1 ») ; à égalité, ordre des
  textes. Même règle dans le script (`comparer_versions`).
- **Script isolé** (`scripts/veille-vulnerabilites.py`, source `nvd-cpe`, liste fermée `SOURCES_CPE`) : opération
  « dictionnaire » (une page à partir de l'indice reçu, sans attente, ou les entrées modifiées pendant la fenêtre
  reçue ; produits distincts avec le premier intitulé, versions distinctes si la copie complète est demandée,
  obsolètes écartées et comptées ; page vide avant la fin annoncée : erreur) et opération « versions » (une page de
  10 000 entrées pour l'éditeur et le produit reçus, entrées de ce seul produit, obsolètes écartées, triées, 2 000 au plus,
  « tronqué » signalé). Le script ne reçoit que ces paramètres ; l'intitulé est nettoyé (`texte()`), borné à 300
  caractères et privé de la version en mot entier. Encodage d'URL écrit à la main (le script n'importe toujours aucun
  module de requêtes de haut niveau).
- **API** (`apps/api/src/vulnerabilites/dictionnaire-cpe.ts`) :
  - `POST /api/vulnerabilites/cpe/saisie` (`modifier`) : note la saisie en cours, rend `{ listeChargee, versionsDistantes,
    copieComplete }` ;
  - `GET /api/vulnerabilites/cpe/produits?q=` (`modifier`, 2 à 100 caractères) : `cle LIKE '%terme%'` sur la forme
    normalisée, tri `cle_produit = terme`, puis `cle_produit LIKE 'terme%'`, puis longueur du produit, 20 au plus ;
  - `POST /api/vulnerabilites/cpe/versions` (`modifier`) : copie complète faite, sinon cache frais (moins d'un jour), sinon
    demande en file (une par produit, index unique partiel ; 30 nouvelles demandes par heure et par personne, 429 au-delà) ;
    `GET` du même chemin : état seulement (interrogation de l'interface). Produit absent de la liste locale : 404. Source
    désactivée ou flux fermé : « indisponible », rien n'est inscrit ;
  - `GET /api/vulnerabilites/cpe/dictionnaire` (`lire`, ETag), `PATCH` du même chemin (`administrer`, If-Match ; `activee`,
    `frequenceHeures` 24 ou 168 ; journal `vulnerabilites.cpe.reglage`), `POST` et `DELETE
    /api/vulnerabilites/cpe/dictionnaire/copie` (`administrer`, If-Match ; journal `vulnerabilites.cpe.copie.demandee` et
    `.supprimee`) ; fin et échec d'un chargement : `vulnerabilites.cpe.chargement.termine` et `.echec`.
- **Chargement par tranches** : une tranche (identifiant, indice, nombre de pages, versions ou non, fenêtre) est remise à
  la fois ; reprise après dix minutes si elle n'est pas close, nouvel essai quinze minutes après un échec. Ordre : copie
  complète demandée et pas chargée (rechargement complet avec les versions), chargement en cours, premier chargement, puis
  nouveautés à la fréquence réglée (référence consommée comme au lot F1 ; plus de 120 jours depuis la dernière mise à jour :
  rechargement complet). Fin d'un chargement complet : `complet_le`, liste à jour à la date du début du chargement ; fin des
  nouveautés : à jour à la fin de la fenêtre.
- **Exécutant** (`scripts/exploitation-worker.py`) : `MODES_COURTS = ("cpe-versions",)` ; passage court
  (`EXPLOITATION_SEULEMENT=cpe-versions`, branché dans `main()` après les contrôles et le verrou `backup-worker.lock`) : flux
  voulu ouvert **et** appliqué (dernier rapport de `flux.json`), sinon rien n'est réclamé et le témoin est retiré ; débit
  de la NVD attendu avant la réclamation ; au plus une demande (`cpe-versions-claim`, script isolé sous le compte 65534,
  10 s au plus, `cpe-versions-finish`) ; budget de 27 s (chaque commande de la CLI et le script en restent dans ce budget, et
  rien n'est réclamé s'il ne reste pas le temps du script et de la clôture) ; toute erreur avalée. Passage complet, **sans
  aucune attente** : une demande de versions au plus, et seulement si le débit est écoulé (sinon elle attend le passage
  suivant), témoin mis à jour, puis une tranche d'**une page** du chargement (script borné à 60 s ; un échec ne bloque
  rien, la tranche reprend au curseur au passage suivant ; lots de 5 000 produits et 5 000 versions). Le débit de 6,5 s
  ne s'applique qu'aux demandes de versions, compté depuis la dernière demande à la NVD (page du dictionnaire comprise) ;
  le passage complet ne dort jamais à cause du dictionnaire (ajustement demandé par la session Coeur le 22/11/2026).

### Contrat avec le poller (session Coeur)

- **Saisie en cours** : notée en base par l'API (`vulnerabilites_cpe_dictionnaire.saisie_le`, une seule ligne, aucune
  personne désignée) à l'ouverture du formulaire, pendant la frappe (au plus une fois par minute) et à chaque demande de
  versions (POST et GET) ; valable deux minutes.
- **`suivi cpe-versions-claim`** rend toujours un objet JSON `{ "actif": true|false, "demande": null | { "id", "partie",
  "editeur", "produit", "mandataire"? } }` ; `actif` vaut vrai si la saisie a moins de deux minutes ou si une demande reste
  en file ; faux si le module est désactivé, le flux fermé, la source désactivée ou le mandataire illisible (les demandes en
  file sont alors closes). **`suivi cpe-versions-finish <id>`** reçoit `{ ok, erreur, versions, tronque }`.
- **Chargement** : `suivi cpe-dictionnaire-claim` (rien, ou `{ id, parametres: { operation: "dictionnaire", debut, pages,
  versions, depuis?, jusqua? }, mandataire? }`), `suivi cpe-dictionnaire-lot <id>` (`{ produits, versions }`), `suivi
  cpe-dictionnaire-finish <id>` (`{ ok, erreur, bilan: { total, suivant, entrees, obsoletes, ecartes } }`).
- **Témoin** `DATA_DIR/reprise-exploitation/cpe-chaud` : fichier vide, 0600, posé par remplacement atomique (un lien posé à
  sa place est remplacé, jamais suivi) quand `actif` est vrai, retiré sinon, par le passage court et par le passage complet
  (retiré aussi quand le flux est fermé). Mémoire du débit : `reprise-exploitation/cpe-debit.json` (`{ "le": horodatage }`).
- **Délais de la veille active : à mesurer** par la session Coeur sur une pile, après la fusion (ouverture du formulaire
  jusqu'au témoin vu par le poller ; choix d'un produit jusqu'aux versions affichées).

### Tables (migration `101`)

`vulnerabilites_cpe_produits` (clé partie, éditeur, produit ; intitulé ; `cle` et `cle_produit` normalisées par l'API ;
index `text_pattern_ops` sur `cle_produit`), `vulnerabilites_cpe_dictionnaire` (une ligne : activation, fréquence, curseur,
tranche, mode, fenêtre, dates, erreur, copie, saisie, version), `vulnerabilites_cpe_demandes` (file, index unique partiel
par produit en file ou en cours), `vulnerabilites_cpe_versions` (cache, 2 000 versions au plus), `vulnerabilites_cpe_copie`
(une ligne par version distincte). Toutes rangées « avec le travail » dans la remise à vide (décision de la session Coeur :
effacées, à recharger ; la source revient désactivée).

### Choix de réalisation, à confirmer par le RSSI

- **Pas d'index trigramme** : l'extension `pg_trgm` n'a pas été ajoutée (la restauration d'une sauvegarde se fait sous le
  rôle applicatif avec `--exit-on-error`, chemin qui n'a pas pu être vérifié avec une extension). La recherche lit la forme
  normalisée (`LIKE '%terme%'`, sans index) : 24 ms environ sur 151 497 produits fictifs (PostgreSQL 16 du poste de
  développement), au lieu de 4 ms mesurées par le RSSI avec l'index ; 62 Mo pour ces lignes fictives aux textes plus longs
  que les vrais. À remesurer sur le vrai dictionnaire.
- **Produit tenu à la liste locale** : une demande de versions n'est acceptée que pour un produit de la liste (404 sinon) ;
  un CPE collé ne déclenche aucune demande.
- **Versions demandées seulement si la source est activée** (et le flux ouvert) : activer la source vaut accord pour ces
  demandes ; sinon le formulaire propose les seules versions de la veille.
- **Éditeur et nom remplis avec les valeurs du CPE** (« glpi-project », « glpi »), modifiables ensuite ; la version saisie
  est reprise dans le CPE construit.
- **Fréquences** 24 h (par défaut) ou 168 h ; **une page par passage complet** (1 880 953 entrées, soit environ
  190 pages de 10 000 : environ une heure au rythme d'un passage toutes les 15 à 20 s, davantage si les passages sont plus
  espacés). La liste des produits et la copie complète lisent **les mêmes pages** : la copie ne coûte aucune page de plus
  si elle est demandée dès l'activation ; demandée après, elle relance un chargement complet (environ une heure de plus).
  Le texte du RSSI sur la copie (« une à deux heures ») est remplacé par ce calcul ; versions bornées à une page de 10 000 entrées par produit (au-delà : « tronqué ») ; demande
  non réclamée expirée après dix minutes, demande en cours sans fin close après deux minutes.
- **Mise à jour sans suppression** : un produit n'est jamais retiré de la liste par les nouveautés ; une version devenue
  obsolète après la copie complète reste proposée jusqu'au rechargement complet suivant.
- **Interface** : interrogation toutes les 2 s, une minute au plus, puis message « saisissez la version vous-même » ;
  menu des versions par groupes (toutes versions, NVD ou copie, veille) dans le champ de la version (Autocomplete), qui
  reste libre.

### Non vérifié

Aucun appel réel à la NVD : le script est vérifié sur des réponses fictives écrites à la main ; la forme réelle de
`cpeMatchString` (correspondance du début du nom, filtrée de nouveau par le script) et la stabilité de la pagination par
`startIndex` pendant un chargement d'une heure ne sont pas vérifiées. Tailles et durées : celles du RSSI, non remesurées
ici. Pile Docker, Node 26, CSP du serveur de production et parcours de bout en bout : non vérifiés (aucune spec Playwright
écrite). Délais du déclenchement rapide : dépendent de la PR #360, à mesurer.

### Ce qui n'est pas fait

Spec Playwright du formulaire et de la source ; suppression des produits disparus du dictionnaire ; obsolescence des
versions de la copie complète au fil des nouveautés ; clé d'API de la NVD (débit plus élevé) ; proposition d'un produit du
dictionnaire à partir d'une technologie de la surface externe ou d'un produit vu par Tenable.

## Addendum du 22/11/2026 — lot QF-TEN : correctifs regroupés de Tenable dans « Quoi faire »

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive
`102`. Aucune dépendance, **aucun point d'accès nouveau** (liste fermée de Tenable inchangée : la vue est demandée par
`POST /rest/analysis`, déjà permis), aucune route nouvelle, aucun rôle ni droit nouveau ; `scripts/exploitation-worker.py`,
`scripts/update-worker.py`, `docker*` et `apps/*/src/assistant/*` non touchés. Réalise la question 3 de l'addendum « lot S3 »
pour la fiche et l'assistant.

### Demande du RSSI (22/11/2026)

Lire la vue `sumremediation` (qui répond chez lui : 1 191 correctifs, identifiants de forme « SC-33850 ») et la mettre dans
« Quoi faire » : rubrique « Correctif recommandé par Tenable » dans la fiche d'une faille, vue « Correctifs », outil
`evaluer_cve` de l'assistant. Ni priorité ni alerte ne changent ; l'import `.nessus` n'a pas cette vue.

### Réalisation

- **Script du connecteur** (`scripts/integration-http.py`, `lire_correctifs`) : après les failles, même appel et même corps
  que `vulndetails` (`sourceType` `cumulative`, filtre `severity` de l'instance), `tool: "sumremediation"`, paginé par
  `pageAnalyse` (200). Liste blanche `CHAMPS_CORRECTIF` : `solutionID`, `solution`, `pluginID`, `hostTotal`, `cveTotal`,
  `total`, `vprScore`, `cvssV3BaseScore`, `epssScore`. **Écartés dès la lecture** : `remediationList` (contenu non documenté,
  qui peut nommer des machines ou des adresses : dans le doute, non lu), `cpe`, `score`, `scorePctg`, `totalPctg`,
  `msbulletinTotal`, `cvssV4BaseScore` et tout autre champ. `pluginID` accepté en chaîne séparée par des virgules (forme
  probable), en liste ou en nombre ; numéros valides seulement, sans doublon. Texte nettoyé comme un constat (2 000
  caractères), EPSS converti du pourcentage (forme supposée, comme `vulndetails`). Bornes (`TENABLE_BORNES`, recopiées dans
  `BORNES_SYNCHRO`) : 5 000 correctifs, 25 pages, 1 000 contrôles par correctif, identifiant de 64 caractères. **Une lecture
  incomplète (borne, durée) ou refusée ne rapporte aucun correctif** ; elle ne fait pas échouer la synchronisation des failles
  et n'entre pas dans son bilan (un résultat écarté est compté à part, `resultat.correctifs`, que l'exécutant, non modifié, ne
  transmet pas). Les correctifs sont rapportés en dernier, après l'inventaire.
- **API** : élément `correctif` (`ElementCorrectifTenable`, strict) revalidé par zod ; rangé par (instance, identifiant)
  dans `vulnerabilites_tenable_correctifs` ; contrôles rattachés aux constats **déjà rangés** de la même instance
  (`vulnerabilites_tenable_correctif_constats` ; un numéro inconnu n'est pas gardé), remplacés à chaque synchronisation qui
  rapporte le correctif. À la fin acceptée (bilan cohérent), `vulnerabilites_tenable_etat.correctifs_numero` désigne la
  synchronisation dont les correctifs sont montrés ; une synchronisation sans correctif garde les précédents. **Rien n'est
  supprimé** : un correctif non rapporté reste rangé, mais n'est plus montré. Les deux tables sont vidées par la remise à vide
  du travail, comme les autres tables de Tenable.
- **Fiche d'une faille** (constat ou CVE) : `recommandations.tenableRegroupes`, une lecture de plus (fixe) : correctifs de la
  dernière synchronisation reçue en entier qui couvrent le constat, ou un constat qui cite la CVE, du plus large au plus
  étroit (5 au plus) : identifiant, texte, nombre de contrôles et de CVE corrigées (`cveTotal`), **machines que la personne
  lit** qui portent un de ces contrôles (détection présente), drapeau sans nombre pour les autres. Le nombre de machines de
  Tenable (`hostTotal`, sur tout le parc analysé) est rangé mais **n'est pas rendu**. Rubrique « Correctif recommandé par
  Tenable » avec la source nommée, **absente** sans correctif ; aucune pour une faille déclarée ou une alerte.
- **Assistant** (`evaluer_cve`, `quoiFaire.tenable.correctifsRegroupes`) : source nommée, puis par correctif l'identifiant,
  le texte (600 caractères), les numéros des contrôles **lisibles** qui portent la CVE et les CVE corrigées ; aucun nom de
  machine, adresse, périmètre ni nombre de machines. Un correctif regroupé compte comme correctif pour la mention « aucun
  correctif publié par les sources lues ». `elements` inchangé (la rubrique `tenable` reste une rubrique).

### Choix de réalisation, à confirmer par le RSSI

1. **`remediationList` non lue** (contenu inconnu ; peut-être des machines). À lire seulement si un exemple anonymisé montre
   qu'il ne contient ni nom ni adresse.
2. **Nombre de machines selon les droits**, pas celui de Tenable (`hostTotal`), pour ne pas révéler le parc hors des
   périmètres d'une personne ; l'assistant n'en reçoit aucun.
3. **Lecture tout ou rien** : une lecture partielle ne remplace pas la précédente.
4. **Texte et identifiant montrés à quiconque lit la fiche** (comme les noms de contrôles, lot PC1).
5. **Vue « Correctifs » non modifiée dans ce lot** (gel de la version du 22/11/2026) : elle garde le regroupement par texte ;
   brancher les correctifs regroupés (avec la source de chaque regroupement à l'écran) reste à faire.

### Non vérifié

Forme réelle de la réponse de `sumremediation` (seuls les noms de champs sont connus) : forme de `pluginID`, unité de
`epssScore`, pagination de cette vue par `startOffset`/`endOffset`, temps de réponse. Spec Playwright : aucune ajoutée ni
jouée. Node 26 (essais sous Node 24).

### Points ouverts (hors lot)

1. Vue « Correctifs » alimentée par les correctifs regroupés, regroupement par texte gardé pour le reste et pour les imports
   `.nessus`, source dite à l'écran.
2. Les choix ci-dessus.

## Addendum du 22/11/2026 — lot CVE-INC : CVE inconnue de la veille, préavis de Cloudflare Radar, résumés de tldrcve

Rédaction : session « Module surveillance vulnérabilités SMSI » (`session_01EnWdzdnc8fBi6Yrc154Jy6`), par le sous-agent
développeur. Migration additive `103` (six tables), six routes nouvelles, sept commandes de la CLI de l'exécutant, aucune
dépendance, aucune extension de PostgreSQL. **Trois hôtes nouveaux en sortie**, sous le flux « veille-vulnerabilites » :
`cveawg.mitre.org`, `radar.cloudflare.com`, `tldrcve.com`. Lève le point ouvert 1 de l'addendum « lot R1 » et réalise le point
5 de la file des décisions de la [reprise du 20/11/2026](../01_REPRISE_IA/REPRISE-2026-11-20.md).
`scripts/exploitation-worker.py` modifié sur le modèle existant (à relire par la session Coeur) ; `scripts/update-worker.py`,
`docker*` et `apps/*/src/assistant/*` inchangés.

### Hôtes nouveaux autorisés par le RSSI

| Hôte | Décision | Ce qui sort |
| --- | --- | --- |
| `cveawg.mitre.org` (cve.org) | 19/11/2026 : consultation de cve.org et de NVD sur clic pour une CVE inconnue de la veille ([reprise du 20/11/2026](../01_REPRISE_IA/REPRISE-2026-11-20.md), § 3, point 5) ; évaluation SSVC de la CISA ajoutée le 20/11/2026 ; lot retenu pour réalisation le 22/11/2026 | l'identifiant de la CVE consultée, sur clic |
| `radar.cloudflare.com` (Cloudflare Radar) | 20/11/2026 : préavis lu toutes les 15 minutes, filtre « produits surveillés + critiques », remplacé à l'arrivée de la CVE ; briefings Zero Wire exclus le 22/11/2026 ; lot retenu le 22/11/2026 | aucun paramètre (lecture du flux JSON) |
| `tldrcve.com` (tldrcve) | 20/11/2026 : source facultative, cartes construites par la plateforme dans le thème du module à partir du contenu du flux ; « tldrcve seul » confirmé le 22/11/2026 ; lot retenu le 22/11/2026 | aucun paramètre (lecture du flux RSS) |

Les trois sont sous le flux « veille-vulnerabilites » (fermé par défaut, ADR 0097) ; les deux dernières sources sont en plus
désactivées au départ. Dates relevées dans les échanges de la session avec le RSSI.

### Décisions du RSSI (19, 20 et 22/11/2026)

A. **CVE inconnue de la veille** (recherche d'une CVE absente des données locales), sur clic, jamais automatiquement :
   1. **cve.org** : `GET https://cveawg.mitre.org/api/cve/<CVE-ID>` (enregistrement CVE JSON 5) : titre, description
      (anglais), dates, CNA, références, produits touchés déclarés, et le conteneur ADP de la CISA : évaluation **SSVC**
      (Exploitation : none, poc, active ; Automatable ; Technical Impact) et mention KEV si présente ; SSVC affiché en
      français ;
   2. **NVD** : `GET https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=<CVE-ID>`, même rangement que la veille NVD (la
      CVE devient connue) ;
   3. **lien « Voir chez Tenable »** : `https://www.tenable.com/cve/<CVE-ID>`, lien seulement ;
   4. **Security Center sans clic** (intégration Tenable configurée et son flux ouvert) : contrôles qui citent la CVE, `GET
      /rest/plugin?filterField=xrefs&op=like&value=<CVE-ID>&fields=…&startOffset=0&endOffset=50` (forme vérifiée chez le RSSI
      le 20/11/2026 : enveloppe `type, response, error_code, error_msg, warnings, timestamp` ; `family` objet ;
      `exploitFrameworks` chaîne), lecture seule, liste blanche des champs, revalidation ; « Tenable a N contrôle(s) pour cette
      CVE » (numéro, nom, famille, exploit disponible), jamais de détail machine ; déclenché à l'ouverture de la fiche d'une CVE
      inconnue, sans bouton, jamais en tâche de fond.
B. **Préavis de Cloudflare Radar** : source facultative, désactivée au départ, toutes les 15 minutes par défaut (fréquence
   réglable, avertissement des fréquences élevées) ; seules les CVE critiques et celles dont le titre ou le résumé cite un
   produit surveillé (correspondance de mots « à confirmer », jamais une détection) ; marque « Annonce précoce », lien vers
   Cloudflare, remplacée dès que la CVE est connue par NVD, cve.org ou un CERT ; aucune notification ni alerte ; les
   « briefings » ne sont pas lus.
C. **tldrcve** : source facultative, désactivée au départ, une ou deux fois par jour ; éléments du flux présentés dans des
   cartes de la plateforme en trois blocs (« Est-ce grave ? », « Êtes-vous concerné ? », « Que faire ? ») ; marque sur la
   fiche d'une CVE couverte ; aucun recopiage au-delà de ce que le flux publie ; aucun effet sur la priorité.

### Réalisation

- **Paquet partagé** : `packages/shared/src/cve-inconnue.ts` (`SOURCE_CVE_ORG`, `CVE_INCONNUE_BORNES`, `FicheCveOrg`,
  `RapportCveInconnue`, `ControleTenableCve`, `RapportCveTenable`, `SSVC_LIBELLES`, liens `lienTenableCve` et `lienCveOrg`,
  DTO des compléments d'une fiche) ; `packages/shared/src/annonces-veille.ts` (`SOURCES_ANNONCES_DEFINITIONS`, fréquences en
  minutes, `AVERTISSEMENT_ANNONCES_FREQUENTES`, `ElementPreavis`, `ElementTldrcve`, `produitCite`, `retenirPreavis`) ; registre
  des flux : `HOTES_VEILLE_COMPLEMENTAIRES` ajoutés aux destinations et au pare-feu du flux « veille-vulnerabilites », texte
  « Ce qui sort » complété (l'identifiant de la CVE consultée ; les flux facultatifs sans aucun paramètre) ; catalogue des
  connecteurs : `GET /rest/plugin` ajouté à la liste fermée de Tenable, texte du flux « tenable » complété.
- **Script de la veille** (`scripts/veille-vulnerabilites.py`) : source « cve-inconnue » (une CVE reçue, forme contrôlée :
  cve.org au chemin `/api/cve/{cve}`, puis NVD par `cveId`) ; chaque partie a son état (`trouvee`, `absente` — code 404 de
  cve.org ou aucun résultat de NVD —, `echec`) ; échec global si les deux échouent ; l'identifiant de l'enregistrement doit
  être celui demandé. Sources « cloudflare-radar » (JSON Feed, requête fixe `format=json`, clés inconnues ignorées) et
  « tldrcve » (RSS par l'analyseur existant, `lire_rss`). Textes simples bornés, liens gardés seulement en https sur l'hôte de
  la source, références de cve.org gardées en https sans caractère interdit, aucune redirection suivie.
- **Connecteur** (`scripts/integration-http.py`) : opération « controles-cve » (`OPERATIONS_CVE`, hors de la file des
  connecteurs) ; requête fixe écrite dans le script (`REQUETE_CONTROLES_CVE`, contrôlée par `REQUETE_CONTROLES_CVE_FORME`
  avant l'appel) ; numéro, nom, nom de la famille, exploit disponible et facteur de risque seulement ; `xrefs` sert à vérifier
  que la CVE est citée exactement (« like » trouve aussi `CVE-2026-12345` pour `CVE-2026-1234`) et ne sort pas ; jamais par le
  mandataire.
- **Exécutant** (`scripts/exploitation-worker.py`) :
  - troisième file de la veille : `("veille-annonces", VEILLE_FLUX, VEILLE_ANNONCES_SOURCES)` dans `VEILLE_FILES`, même
    routine que la veille (aucun code nouveau) ;
  - file des CVE inconnues (`cve-inconnue-claim | -finish`, réponse toujours `{ actif, demande }`) : **même passage court**
    que la file des versions CPE (le poller ne connaît que le mode `cpe-versions` : `MODES_COURTS` inchangé), une
    consultation au plus, un seul script par passage pour les deux files (débit de la NVD partagé, `CPE_DEBIT`), script
    borné à `CVE_DELAI_COURT` (12 s) ; au passage complet, une au plus, jamais d'attente du débit (`CVE_DELAI`, 40 s) ;
    **les deux files sont servies en alternance** (décision du RSSI du 23/11/2026, ci-dessous, qui remplace la priorité
    CPE de la première réalisation) : chaque passage, court ou complet, essaie d'abord la file qui n'a pas été servie la
    dernière fois, puis l'autre si la première n'avait rien à traiter ou est en panne avant toute réclamation (commande en
    échec, réponse illisible) ;
  - témoin `cpe-chaud` commun : posé si l'une des deux files dit `actif`, retiré si les deux ont répondu sans `actif`,
    inchangé si l'une n'a pas été réclamée (il expire alors seul, sa validité étant de deux minutes) ;
  - recherches Security Center (`cve-tenable-claim | -finish`) : passage complet seulement, flux « tenable » exigé, trois au
    plus par passage et aucune nouvelle passé `CVE_TENABLE_BUDGET_SECONDES` (60 s, même règle que les exécutions des
    connecteurs), script du connecteur sous le compte 65534, sans mandataire ; erreurs avalées comme ailleurs.
- **API** : `apps/api/src/vulnerabilites/cve-inconnue.ts` (`CveInconnues`) et `apps/api/src/vulnerabilites/annonces.ts`
  (`AnnoncesVeille`, sur le modèle de la veille réglementaire) ; routes `GET /api/vulnerabilites/cves/:cve/complements`,
  `POST /api/vulnerabilites/cves/:cve/ouverture`, `POST /api/vulnerabilites/cves/:cve/consultation` (`lire`),
  `GET /api/vulnerabilites/veille/annonces/sources` et `GET /api/vulnerabilites/veille/annonces?source=&page=` (`lire`),
  `PATCH /api/vulnerabilites/veille/annonces/sources/:source` (`administrer`, If-Match). Journal :
  `vulnerabilites.cve_inconnue.consultation` (la CVE seulement), `vulnerabilites.annonces.reglage`,
  `vulnerabilites.annonces.collecte.terminee` (une ligne par collecte, décision du RSSI du 23/11/2026). La réponse de NVD est rangée par la routine de la veille (`rangerNvdConsultee`), puis
  rapprochement et évaluation des alertes, comme à la fin d'une collecte NVD. Le préavis est « remplacé » dès que la CVE a
  une réponse de NVD (`nvd_le`), une fiche de cve.org ou un avis d'un CERT qui la cite. Les secrets de l'instance Tenable sont
  remis à l'exécutant par la seule CLI (`Integrations.pourExecutant`, même chemin que `integrations-claim`).
- **Interface** : la fiche d'une CVE de l'écran « Veille » passe par `FicheCve.tsx` : fiche habituelle si elle s'ouvre (même
  clé et même adresse que `FicheFaille`), précédée des marques des sources facultatives ; sinon (404) la fiche d'une CVE
  inconnue (bouton « Consulter cve.org et NVD », état, enregistrement de cve.org, SSVC en français, contrôles Tenable, liens
  « Voir chez Tenable » et « Fiche sur cve.org »), interrogée toutes les 2 s pendant une demande, deux minutes au plus.
  Barre de recherche : bouton « Ouvrir sa fiche » dans le message d'une CVE inconnue (et Entrée). Écran « Veille » : section
  « Sources facultatives » (`AnnoncesVeille.tsx` : tableau, préavis, cartes de tldrcve en trois blocs, pagination nommée).
  Feuilles `neon-veille.css` et `neon-recherche.css` (jetons de la charte, aucun style en ligne).

### Tables (migration `103`)

`vulnerabilites_cve_consultations` (file et résultat par CVE : état, jeton de la demande, fiche de cve.org en jsonb borné à
`CVE_INCONNUE_BORNES.ficheOctets`, 262 144 octets, états des deux parties), `vulnerabilites_cve_ouverture` (une ligne : dernière ouverture de la fiche d'une CVE inconnue),
`vulnerabilites_cve_tenable` (file et résultat par instance et par CVE, 50 contrôles au plus),
`vulnerabilites_veille_annonces_sources` (activation, fréquence en minutes en liste fermée par source, état),
`vulnerabilites_veille_annonces_collectes` (file des collectes), `vulnerabilites_veille_annonces` (annonces gardées, lien
contrôlé par source, un seul CVE par préavis, verdict de tldrcve en liste fermée). Toutes rangées « avec le travail » dans la
remise à vide ; l'activation et la fréquence des sources facultatives y sont remises après l'effacement (décision du RSSI du
23/11/2026).

### Ce qui sort

Vers `cveawg.mitre.org` et `services.nvd.nist.gov` : l'identifiant de la CVE consultée, sur le clic d'une personne. Vers
`radar.cloudflare.com` et `tldrcve.com` : la lecture d'un flux, sans aucun paramètre (le filtre par produit surveillé est fait
par l'API, en local). Vers Security Center : l'identifiant de la CVE (et les clés d'API, comme toute lecture du connecteur).
Rien d'identifiant : ni machine, ni adresse IP, ni domaine, ni périmètre, ni personne.

### Choix de réalisation, à confirmer par le RSSI

- **Droit** : consultation de cve.org et NVD, et ouverture qui déclenche la recherche Security Center, avec le droit de
  **lire** le module (la fiche d'une CVE se lit avec ce droit) ; vingt consultations et soixante recherches Security Center par
  heure et par personne.
- **Mécanique rapide** : la file des CVE inconnues **partage le passage court `cpe-versions`** du poller et le témoin
  `cpe-chaud` (aucun mode nouveau, `scripts/update-worker.py` inchangé) ; l'ouverture de la fiche d'une CVE inconnue arme la
  veille active pendant deux minutes. **Security Center reste au passage normal** (toutes les 15 s environ) : le poller ne
  lance de passage court que si le flux de la veille est ouvert, et la recherche suit le flux de l'intégration.
- **Délais** : une CVE n'est pas redemandée moins de 24 heures après une réponse, 15 minutes après un échec ; résultats
  purgés après 90 jours ; demande non réclamée close après 10 minutes, en cours sans fin après 3 minutes (lue
  « indisponible » dès ces délais passés, même sans réclamation de l'exécutant, et redemandable).
- **Références de cve.org** affichées en texte, jamais en lien (hôtes hors de la liste fermée) ; seuls les liens vers
  Tenable, cve.org, Cloudflare et tldrcve sont cliquables, contrôlés côté interface.
- **Une réponse partielle** (cve.org ou NVD en échec, l'autre lue) est un succès : chaque partie a son état ; un échec de
  cve.org garde la fiche obtenue avant. L'exécutant donne au script le délai après lequel il l'interrompt ; cve.org en a
  40 % au plus, NVD le reste, pour qu'un cve.org muet laisse lire NVD dans les deux passages.
- **Préavis** : tous les éléments lisibles remontent au serveur, qui ne garde que les critiques et ceux qui citent le nom d'un
  produit surveillé (mots entiers, sans casse ni accent, nom de trois caractères au moins, dix noms au plus par préavis) ; la
  correspondance est faite à la réception (un produit ajouté ensuite ne rattrape pas un préavis déjà écarté). Les CVE des
  annonces n'entrent pas dans la veille (ni EPSS, ni rapprochement, ni alerte).
- **Fréquences** : Cloudflare 15, 30, 60, 120, 360 minutes ou une fois par jour (15 par défaut, avertissement en dessous d'une
  heure) ; tldrcve deux fois ou une fois par jour (une fois par défaut).
- **Affichage** : les listes des annonces ne sont montrées que pour une source activée ; les marques de la fiche d'une CVE
  ne sont montrées que dans l'écran « Veille » (la fiche des autres écrans est inchangée).
- **Assistant** : l'outil `evaluer_cve` n'a pas été touché (l'évaluation SSVC ne lui est pas transmise).

### Relecture de la PR #369 (session Coeur, 22/11/2026) : ce qui a changé

Corrections demandées par la session Coeur, réalisées par le sous-agent développeur ; décisions en attente du RSSI non
touchées (nom et port du mandataire dans l'erreur, priorité CPE, volume du journal des collectes d'annonces, remise à vide des
réglages des sources facultatives ; tranchées le 23/11/2026, voir la section suivante).

1. **Une seule définition de « connue »** : `cveAUneFiche` (`apps/api/src/vulnerabilites/fiches.ts`), celle de la fiche d'une
   faille (veille, contrôle de Tenable, rapprochement proposé, rattaché ou confirmé, exposition sur Internet), employée par la
   fiche (404 sinon) et par `CveInconnues.connue` (compléments, ouverture, consultation). Une CVE citée seulement par une
   alerte d'AlgoLightHouse close ou par une technologie qui n'est plus détectée est inconnue des deux côtés : l'écran
   montre la CVE inconnue et le clic part (avant : « connue » d'un côté, 404 de l'autre, 409 au clic).
2. **Index servis** : les CVE citées sont cherchées par `cves @> ARRAY[…]` (annonces, avis des CERT), jamais
   `= ANY (cves)`. La page des préavis de l'écran « Veille » emploie `nonRemplacee` (trois `NOT EXISTS` joints par ET,
   changés en anti-jointures ; les avis par leur index GIN, une recherche par préavis) ; la fiche d'une CVE, `remplacee`
   (calculée une fois, compte des avis par l'index). Vérifié par EXPLAIN dans
   `apps/api/test/vulnerabilites-cve-inconnue.test.ts` (5 000 avis, 500 préavis, aucun réglage du planificateur) et relevé à la
   main (100 000 avis de vingt CVE, 3 000 préavis, après VACUUM ANALYZE) : 117,8 s pour la page avec l'ancienne écriture
   (`NOT (… OR …)`, parcours complet des avis pour chaque préavis), 11,5 ms avec la nouvelle ; 0,07 ms pour les annonces
   d'une CVE.
3. **Remise des clés Tenable journalisée** : `vulnerabilites.cve_tenable.reclamee` (cible : la demande ; détails : instance,
   opération `controles-cve`, CVE ; jamais un secret ni la configuration), sur le modèle de `integration.execution.reclamee`.
   Le commentaire de `Integrations.reclamer` nomme les deux chemins par lesquels un secret quitte l'API (tous deux par la CLI
   de l'exécutant, journalisés).
4. **« En attente » seulement pour une demande inscrite** : nouveaux états de la recherche Security Center `non_demandee`
   (instance active, rien d'inscrit) et `indisponible` (demande périmée) ; l'ouverture rend `tenable` (`inscrite`, `inutile`,
   `limite`, `sans_integration`) ; l'interface dit la limite horaire atteinte ou l'ouverture en échec et n'interroge l'API que
   pour une demande réellement inscrite.
5. **Délai par source** (`scripts/veille-vulnerabilites.py`) : la demande porte `delai` (secondes entières de 1 à 120, 40
   s'il est absent), le délai d'interruption de l'exécutant ; budget = délai − 1,5 s, cve.org 40 % au plus, NVD le reste ;
   chaque opération réseau (connexion, envoi, chaque réception) est bornée par le temps qui reste à sa lecture.
   Passage court (12 s) : 4,2 s pour cve.org, au moins 6,3 s pour NVD ; passage complet (40 s) : 15,4 s et 23,1 s.
6. **Borne de profondeur JSON linéaire** (`trop_imbrique`, veille et connecteurs) : une recherche qui avance toujours, une
   chaîne non fermée arrête le balayage ; même refus qu'avant ; moins d'une seconde pour 1 Mio hostile (test de durée dans
   les deux fichiers de tests).

Mineurs : identifiants CVE en chiffres ASCII seulement (`[0-9]`, les trois scripts) ; nombre ou date hors bornes d'un
préavis (`OverflowError`) : élément écarté et compté, la collecte continue (une date RSS hors bornes est illisible) ; lecture
du script de la veille dans le `try` (demande close en échec, jamais laissée « en cours ») ; budget des recherches Security
Center par passage ; `GET /rest/plugin` admis seulement avec la requête fixe, dont la forme est construite à partir des champs
admis ; fiche de cve.org : borne de la base portée à 262 144 octets (migration 103, non publiée ; une fiche valide en fait
environ 140 000 au plus, 138 307 relevés en base ; l'API refuse avant l'écriture une fiche plus grosse en gardant la
partie NVD) ; expiration lue à la lecture (« indisponible ») ; gravité des préavis en français ; clés React uniques ; bouton
« Ouvrir sa fiche » atteint à la tabulation (le panneau reste ouvert tant que le focus reste dans la recherche).

**Mesure d'un passage court complet côté exécutant** (test
`test_cve_short_pass_measured_end_to_end_with_a_mute_cve_org_gives_a_partial_answer_within_budget`, faux service HTTPS local
où cve.org ne répond pas et où NVD répond, vrai script de la veille, CLI fictive) : 5,7 s avec 0,25 s par commande de la
CLI, 10,9 s avec 1,5 s par commande (mesure à la main, valeur proche d'un `docker compose exec`), réponse partielle obtenue
(NVD trouvée, cve.org en échec), sous le budget du passage court (`CPE_BUDGET_COURT`, 27 s). Décomposition : quatre
commandes de la CLI, 4,2 s d'attente de cve.org, la lecture de NVD. Quand le débit de la NVD impose une attente (jusqu'à
6,5 s) avant la réclamation des versions, le temps restant peut ne plus suffire à la consultation (`restant` < 19 s) : elle
part alors au passage court suivant. Non mesuré sur une pile avec le poller.

### Décisions du RSSI du 23/11/2026

Quatre décisions sur les points laissés en attente par la relecture de la PR #369, réalisées par le sous-agent développeur
(session « Module surveillance vulnérabilités SMSI », `session_01EnWdzdnc8fBi6Yrc154Jy6`) ; aucune migration, aucune
dépendance ; `scripts/update-worker.py`, `MODES_COURTS`, `docker*` et `apps/*/src/assistant/*` inchangés.

1. **Mandataire masqué dans l'erreur lue par les lecteurs.** Le script de la veille (`scripts/veille-vulnerabilites.py`,
   `MandataireInjoignable`, `ouvrir_tunnel`) dit « Mandataire sortant injoignable » avec la cause (nom introuvable,
   connexion refusée, délai dépassé, erreur du réseau), sans nom ni port ; l'hôte et le port sortent à part, dans le champ
   `detail` de sa sortie. Même chemin de code pour toutes les sources qui passent par le mandataire : veille des
   vulnérabilités, veille réglementaire, sources facultatives, dictionnaire CPE et CVE inconnue. Aucun journal technique
   de l'API ne reçoit les erreurs du script (le journal technique est celui du processus de l'API, en mémoire ; la CLI de
   l'exécutant est un autre processus) : le détail reste là où l'exécutant journalise déjà ces erreurs, le **journal
   d'audit** (lu avec `administration:lire`). L'exécutant le remet avec le rapport d'échec (`veille_echec`, champ `detail`,
   une ligne bornée) des trois files de la veille ; `RapportCollecte` l'admet avec un échec seulement ; l'API l'ajoute à
   l'entrée `*.collecte.terminee` (veille, veille réglementaire, sources facultatives) et ne le range ni avec la collecte
   ni avec l'état de la source. Pour le dictionnaire CPE et la CVE inconnue, dont la fin n'écrit aujourd'hui aucune
   erreur au journal d'audit, le détail n'est pas transmis : l'erreur rendue est masquée, l'hôte et le port ne sont
   écrits nulle part. Le connecteur AlgoLightHouse (`scripts/integration-http.py`, autre script) n'est pas touché.
   Pendant une mise à jour, un exécutant déjà à jour face à une application encore ancienne voit le champ `detail` refusé
   (code 2) ; la collecte en cours est alors close « interrompue » au bout de 10 minutes et la suivante passe : fenêtre
   jugée acceptable par la session Coeur le 23/11/2026, sans mécanisme en plus.
2. **Alternance des files dans le passage court.** `Worker.files_courtes` (`scripts/exploitation-worker.py`), employé par
   `cpe_court` et par `cpe` (passage complet, même règle) : la file qui n'a pas été servie la dernière fois est essayée
   d'abord, l'autre ensuite si la première n'a rien réclamé ; mémoire de la dernière file servie dans le dossier privé,
   `cpe-alternance.json` (`{"dernier": "cpe" | "cve"}`, écrit par `atomic`, 0600, un lien posé à sa place n'est jamais
   suivi ; absente ou illisible : la file des versions d'abord). Toujours un seul script par passage : une demande
   réclamée compte comme servie même si sa clôture échoue ensuite. Budget de 27 s, délais, témoin `cpe-chaud` et débit de
   la NVD inchangés.
3. **Une ligne par collecte d'annonces.** Les trois lignes venaient du journal d'audit : `vulnerabilites.annonces.collecte.
   demandee` (planification), `.reclamee` (exécutant) et `.terminee`. Seule reste `vulnerabilites.annonces.collecte.terminee`,
   écrite à la fin de chaque collecte avec son résultat (source, état `recu`, `echec` ou `expire`, éléments reçus et gardés,
   erreur, et le détail du point 1) ; elle est désormais écrite aussi pour une collecte close sans être transmise (flux
   fermé, mandataire illisible), expirée ou interrompue, qui n'avait jusqu'ici que sa ligne « demandée ». Le journal des
   collectes (`vulnerabilites_veille_annonces_collectes`, une ligne par collecte) reste purgé à 90 jours ; le journal
   d'audit, en ajout seul, n'est jamais purgé (une ligne par collecte au lieu de trois, soit 96 par jour à 15 minutes).
   La veille des vulnérabilités et la veille réglementaire gardent leurs trois entrées.
4. **Remise à vide : réglages des sources facultatives gardés.** `apps/api/src/remise-a-vide.ts` : comme les fréquences de
   la veille, la portée « travail » relit l'activation et la fréquence de chaque source facultative réglée (activée ou
   fréquence choisie) avant l'effacement et les remet ensuite ; l'état (dernière collecte, dernier essai, erreur,
   référence de planification, version) repart de zéro, les annonces et le journal des collectes sont effacés. La portée
   « tout » efface aussi ces réglages, comme les fréquences de la veille. La veille réglementaire, autre module, efface
   toujours activation et fréquence de ses sources à la remise à vide du travail (non touchée).

Tests : Python (`test_veille_vulnerabilites.py` : aucune source, aucune cause ne nomme le mandataire dans l'erreur ;
`test_exploitation.py` : détail remis à part dans les trois files, deux files chargées servies tour à tour, une seule servie
à chaque passage, même règle au passage complet, jamais un second script, mémoire illisible ou lien) ; API sur PostgreSQL
(`vulnerabilites-cve-inconnue.test.ts` : ni nom ni port dans l'état de la veille, de la veille réglementaire et des sources
facultatives, détail au seul journal d'audit, refusé avec un succès par la vraie CLI ; une collecte d'annonces, une ligne ;
`remise-a-vide.test.ts` : réglages conservés, données effacées).

### Non vérifié

Aucun appel réel : cve.org, NVD (`cveId`), Cloudflare Radar, tldrcve et `GET /rest/plugin` sont vérifiés sur des réponses
fictives écrites à la main. Non relevés sur les services réels : la forme exacte du conteneur ADP de la CISA (noms des
options SSVC, `kev`), la forme de `kev_added` chez Cloudflare (booléen ou date, les deux sont admis), la phrase « Verdict: »
de tldrcve (reconnue seulement sous les quatre formes décrites), la forme de `response` de `GET /rest/plugin` (une liste est
attendue) et de `xrefs` (chaîne ou liste admises). Délais de la veille active pour une consultation : à mesurer sur une pile
avec le poller. Pile Docker, Node 26, CSP du serveur de production : non vérifiés ; parcours e2e de la recherche adapté, non
exécuté localement. Relecture de la PR #369 : le même parcours ouvre désormais la fiche au clavier (tabulation depuis le
champ, puis Entrée), non exécuté localement ; la mesure du passage court est faite avec une CLI fictive, sans le poller ni
Docker.

### Ce qui n'est pas fait

« Collecter maintenant » pour les sources facultatives ; marques des sources facultatives dans la fiche d'une CVE ouverte
depuis un autre écran que la veille ; évaluation SSVC transmise à l'assistant ; pastilles dessinées pour les trois nouvelles
sources.

## Addendum du 23/11/2026 — lot ALH-MANDATAIRE : mandataire masqué dans l'erreur du connecteur AlgoLightHouse

Rédaction : sous-agent développeur pour la session « Module surveillance vulnérabilités SMSI »
(`session_01EnWdzdnc8fBi6Yrc154Jy6`). Aucune migration, aucune dépendance ; `scripts/update-worker.py`, `docker*` et
`apps/*/src/assistant/*` inchangés.

**Constat.** Le connecteur AlgoLightHouse (`scripts/integration-http.py`, `ouvrir_tunnel`), que le point 1 des décisions du
RSSI du 23/11/2026 (addendum « lot CVE-INC ») laissait de côté, mettait le nom et le port du mandataire sortant dans l'erreur
de l'exécution. Cette erreur est rendue par `GET /api/vulnerabilites/surface/etat` (`vulnerabilites:lire`, état de la surface
externe) et par les routes des instances et des exécutions d'intégration (`integrations:lire`).

**Décision du RSSI (23/11/2026)** : même règle que la veille. L'erreur visible dit « Mandataire sortant injoignable » avec la
cause (nom introuvable, connexion refusée, délai dépassé, erreur du réseau), sans nom ni port ; l'hôte et le port ne sont
écrits qu'au journal d'audit, lu par l'administration.

**Réalisation.**

- Script : `ErreurMandataire` porte le message affiché et, à part, le détail (« Mandataire hôte:port : cause »), rendu dans le
  champ `detail` de la sortie (une ligne, 300 caractères au plus), jamais dans `erreur`. Il couvre les quatre causes de la
  connexion au mandataire et les réponses du mandataire à la demande de tunnel (tunnel refusé, authentification demandée
  ou refusée, connexion fermée ou interrompue, délai) ; ces derniers messages, qui ne nommaient déjà pas le mandataire,
  sont inchangés. Les autres échecs (certificat refusé à travers le mandataire, échecs du service) n'ont pas de détail.
- Exécutant (`scripts/exploitation-worker.py`) : `integration_echec(texte, detail)`, sur le modèle de `veille_echec`, sert
  aux deux rapports (`integration_rapport`, `integration_synchro`) ; le détail du script n'est transmis qu'avec un échec
  rapporté par le script, nettoyé et borné comme l'erreur ; jamais avec un succès ni avec un échec propre à l'exécutant.
- API : `RapportExecution` (`packages/shared/src/integrations.ts`) admet `detail` (une ligne, 300 caractères) avec un échec
  seulement ; `Integrations.terminer` l'ajoute à l'entrée `integration.execution.terminee` (par `detailMandataire`) et ne le
  range pas dans `integration_executions` : aucune route ne le rend.
- Tenable (interne) ne passe jamais par le mandataire (ADR 0101) : le script refuse un mandataire pour lui avant tout appel,
  l'exécutant ne le lui transmet pas, la recherche des contrôles d'une CVE se fait sans mandataire ; aucun chemin de Tenable
  ne produit ce message ni ce détail.

**Fenêtre de mise à jour.** Comme pour la veille : un exécutant neuf face à une application ancienne voit son rapport refusé
quand il porte `detail` (`RapportExecution` refuse les clés inconnues ; `suivi integrations-finish` sort en code 2). Seuls les
échecs dus au mandataire sont touchés : l'exécution reste « en cours » jusqu'au ménage de la file, qui la clôt en échec
(« Exécutant interrompu : aucun résultat reçu. ») cinq minutes après son début pour un test, trente pour une
synchronisation, au journal d'audit sans erreur ni détail ; les autres exécutions du même passage attendent le passage
suivant. Un exécutant ancien face à une application neuve n'envoie pas de détail : rien ne change.

**Choix de réalisation, à confirmer par le RSSI** : le détail est donné aussi pour les réponses à la demande de tunnel (la
veille ne le donne que pour les quatre causes de connexion) ; le message « Tunnel refusé par le mandataire vers <hôte> »
garde le nom de l'espace AlgoLightHouse (la destination, pas le mandataire), comme avant et comme la veille pour ses sources.

Tests : Python (`test_integration_http.py` : aucune cause, tunnel compris, ne nomme le mandataire dans l'erreur, pour
« tester » et « synchroniser », détail à part ; `test_exploitation.py` : détail remis à part avec un échec seulement, pour les
deux opérations) ; shared (`RapportExecution` : détail avec un échec seulement, une ligne, borné) ; API sur PostgreSQL
(`vulnerabilites-surface-externe.test.ts` : ni nom ni port dans l'exécution, dans l'état de la surface externe ni dans les
routes des instances et des exécutions, détail dans la seule entrée d'audit de fin, refusé avec un succès par la vraie CLI ;
`integrations.test.ts` : détail avec un succès ou sur plusieurs lignes refusé par la CLI). Non vérifié : face au mandataire
réel de l'établissement (faux mandataire local seulement).

## Addendum du 23/11/2026 — lot VEILLE-PLATEFORME : configuration de la veille dans la page Plateforme

Rédaction : sous-agent développeur pour la session « Module surveillance vulnérabilités SMSI »
(`session_01EnWdzdnc8fBi6Yrc154Jy6`). **Aucune migration**, aucune route d'API ajoutée, retirée ni modifiée, aucun droit
changé, aucun journal d'audit changé, aucune dépendance, aucun appel sortant nouveau, rien chez l'assistant ni chez
l'exécutant. Seul l'endroit d'affichage change.

### Décision du RSSI (23/11/2026)

« La page veille c'est trop infobésité, la configuration doit aller dans la configuration de la plateforme. Moins de
texte. » Décision confirmée le même jour : **comme pour les intégrations** (addendum « lot I1 » ci-dessus, et addendum du
19/11/2026 de l'[ADR 0076](0076-module-integrations.md)). Elle remplace la dernière ligne du tableau « Frontière des
réglages » du lot I1 (« Activation de la veille, Collecter maintenant : laissé dans le module ») : ces réglages quittent le
module ; la liste des produits surveillés y reste.

### Ce qui a bougé

| Réglage | Avant | Après |
|---|---|---|
| Activation de la veille (flux « veille-vulnerabilites »), destinations, ce qui sort, mandataire, validation explicite | Écran « Veille » | Carte « Veille des vulnérabilités » de la Plateforme |
| Sources et leurs fréquences (`ChampFrequence`, avertissements de NVD et d'EPSS, prochaine collecte), format et langue, hôtes, erreur entière | Écran « Veille » (tableau des sources) | Carte (tableau « Sources de la veille ») |
| « Collecter maintenant » | Écran « Veille » (en-tête) | Carte (à côté du titre des sources, veille active) |
| Dictionnaire des produits (CPE) : activation, fréquence des nouveautés, état du chargement, copie complète et sa suppression, explication de la place | Écran « Veille » | Carte (`DictionnaireCpeSection`, inchangée) |
| Sources facultatives (Cloudflare Radar, tldrcve) : activation, fréquence, avertissement des fréquences élevées | Écran « Veille » (tableau et texte d'introduction) | Carte (`SourcesFacultatives`, déplacée de `AnnoncesVeille.tsx`) |

- **Carte** (`apps/web/src/pages/Administration.tsx`, panneau `ConfigurationVeillePanel` de
  `apps/web/src/vulnerabilites/ConfigurationVeille.tsx`) : rangée après « Intégrations », pictogramme bouclier, teinte rouge,
  adresse `/plateforme/veille-vulnerabilites` (lien profond qui ouvre la carte), fenêtre à défilement (`consultation`,
  plusieurs tableaux : jamais découpée en parties). Les composants `ActivationVeille`, `SourcesTable`, `FrequenceSource` et
  `SourcesFacultatives` y sont déplacés sans changement de rendu ; les appels sont ceux d'avant (`PUT
  /api/admin/flux-externes/veille-vulnerabilites`, `POST /api/vulnerabilites/veille/collectes`, `PUT
  /api/vulnerabilites/veille/sources/:source/frequence`, `PATCH /api/vulnerabilites/cpe/dictionnaire`, `POST` et `DELETE
  /api/vulnerabilites/cpe/dictionnaire/copie`, `PATCH /api/vulnerabilites/veille/annonces/sources/:source`), mêmes If-Match,
  mêmes journaux d'audit.
- **Droit de la carte** : celui qui protégeait déjà ces réglages dans l'écran « Veille », `vulnerabilites:administrer`, avec
  `vulnerabilites:lire` (sans lequel l'état ne se lit pas : la page « Veille » l'exigeait déjà). Règle unique
  `peutConfigurerVeille` (`apps/web/src/vulnerabilites/veille.ts`), recopiée dans `administration-droits.ts` (fichier léger
  du menu) et comparée par un test. Dans la carte, « Activer la veille » reste réservé à `administration:administrer`
  (droit de la route commune des flux), comme avant.
- **Registre des flux** (`packages/shared/src/flux-externes.ts`) : `reglage` du flux « veille-vulnerabilites » devient
  « Plateforme > Veille des vulnérabilités » (`/plateforme/veille-vulnerabilites`) ; ce libellé est repris par les messages
  « flux fermé » de l'API (texte seulement), par le résumé des flux et par l'assistant d'installation.

### Ce qui reste dans le module

- **Écran « Veille »** : le contenu (failles exploitées récentes, alertes et avis, recherche, failles connues, annonces des
  sources facultatives activées : préavis de Cloudflare Radar et cartes de tldrcve, fiche d'une CVE) et l'état de la lecture
  des fiches du CERT Santé ; en tête, **une ligne d'état par source**, en lecture seule (`EtatSourcesVeille`, règle pure
  `lignesEtatVeille`) : les cinq sources publiques, le dictionnaire CPE et les deux sources facultatives, chacune avec son
  état (veille inactive, désactivée, collecte en cours, à jour, en retard, en erreur, jamais collectée), sa dernière
  collecte réussie et son erreur abrégée à 140 caractères (le texte entier se lit dans la carte) ; une pastille « Veille
  active / inactive » et « Exécutant non vu ». Puis le lien **« Configurer »** vers la carte, visible seulement de qui a le
  droit de la carte (même mécanique que « Configurer l'intégration »). Aucun bouton, aucune liste, aucun interrupteur.
- **Moins de texte** : l'encadré « Aucune source n'est lue », les destinations, « ce qui sort », le texte du mandataire, les
  explications du dictionnaire et l'introduction des sources facultatives ne sont plus que dans la carte ; la description
  de l'écran est raccourcie.
- **Produits surveillés** : la liste et la saisie assistée par le dictionnaire CPE restent dans le module (non déplacées).
- **Aide** : article « Vulnérabilités : configuration de la veille (Plateforme) » (droit `vulnerabilites:administrer`)
  pour les réglages ; l'article de la veille ne décrit plus que le contenu et les lignes d'état.

### Choix de réalisation, à confirmer par le RSSI

- **Lecture exigée avec l'administration** pour voir la carte et le lien (`vulnerabilites:lire` et
  `vulnerabilites:administrer`) ; un compte à `administration:administrer` sans droit d'administrer le module ne voit pas
  la carte (il voyait le bouton « Activer la veille » de l'écran « Veille » s'il lisait le module) ; il peut toujours
  refermer le flux dans « Flux vers l'extérieur ».
- **Lignes d'état** : tableau sobre de trois colonnes (source, état, dernière collecte réussie), composants de la charte,
  sans style nouveau ; la présentation est laissée à la session Neon.
- **Annonces** : placées après les alertes et avis, sous le titre « Annonces des sources facultatives », seulement si une
  source facultative est activée.
- **Lien « Configurer »** : texte visible « Configurer », nom accessible « Configurer la veille des vulnérabilités ».

### Tests

Web : `apps/web/test/veille-plateforme.test.ts` (carte visible si et seulement si le droit est réuni, même règle que le
lien ; panneau dans la fenêtre de carte ; routes inchangées appelées par le panneau ; écran « Veille » et section des
annonces sans aucun réglage ni écriture ; lignes d'état des huit sources, erreur abrégée, aucun champ, lien seulement avec
le droit ; registre des flux et aide), tests existants adaptés (imports déplacés, liste CSP, intitulé du dictionnaire).
Shared : lien du registre des flux. E2e adaptés : `…-vulnerabilites-veille.spec.ts` (lignes d'état, lien vers la carte,
hôtes, validation du flux annulée depuis la carte, accessibilité de la carte ; compte fictif à `vulnerabilites:lire` seul :
ni lien, ni carte, ni réglage) et `…-vulnerabilites-frequences.spec.ts` (fréquences réglées et relues dans la carte, après
rechargement de son adresse).

### Non vérifié

Parcours Playwright non exécutés localement (CI seulement). Docker, Node 26 et CSP du serveur de production : non vérifiés
ici.

## Addendum du 23/11/2026 — lot GRP-MACHINES : groupes de machines, présentation « Parc » par défaut

Rédaction : sous-agent développeur pour la session « Module surveillance vulnérabilités SMSI »
(`session_01EnWdzdnc8fBi6Yrc154Jy6`). Migration additive `105`, routes ajoutées (aucune retirée ni modifiée dans sa forme ;
la liste et le parc des machines gagnent un paramètre facultatif), aucun droit nouveau, aucune dépendance, aucun appel
sortant, rien chez l'assistant ni chez l'exécutant.

### Décisions du RSSI (23/11/2026, maquettes validées le même jour)

1. **Vue « Parc » par défaut** sur la page « Machines » quand la personne n'a pas encore de préférence ; un choix mémorisé
   reste respecté.
2. **Groupes de machines, « simples et souples »** : un nom (obligatoire, borné), une description (facultative, bornée), des
   machines choisies à la main ; une machine peut être dans plusieurs groupes. **Un fournisseur au plus**, par sa référence
   `legacy:suppliers:<id>`, contrôlée à l'écriture (refusée si le fournisseur n'existe pas) ; s'il disparaît ensuite, le
   groupe reste valide et l'interface affiche « fournisseur supprimé ». Le nom du fournisseur est donné même à qui n'a pas
   `fournisseurs:lire` (précision de la session Coeur, même jour) ; rattacher ou changer le fournisseur exige en plus
   `fournisseurs:lire` (403 sinon), le reste du groupe restant modifiable sans ce droit.
3. **Filtre par groupe** dans la liste et dans le parc : tous, un groupe, « Sans groupe ».
4. **Droits** : lecture avec `vulnerabilites:lire` et le cloisonnement par périmètre habituel des machines (machines lues
   seulement, nombre lu, drapeau « d'autres machines hors de votre lecture » sans nombre) ; création, modification,
   et membres avec le droit qui modifie déjà les machines du module, `vulnerabilites:modifier` ; suppression d'un groupe
   avec `vulnerabilites:supprimer` (règle du socle, ADR 0068, tranchée par la session Coeur le 23/11/2026) ; journal
   d'audit de chaque écriture ; If-Match et version.
5. **Route pour la fiche du fournisseur** : groupes rattachés au fournisseur, sans détail de machine, avec le nombre de
   machines lues, le drapeau hors lecture et le nombre de failles critiques ouvertes comptées sur les seules machines lues.
6. L'assistant ne reçoit rien de nouveau.

### Réalisation

- **Migration `105`** : `vulnerabilites_groupes` (nom de 1 à 120 caractères sans espace autour ni caractère de contrôle,
  unique à la casse près ; description de 1 000 caractères au plus ; `fournisseur_ref` nul ou de forme
  `legacy:suppliers:<id>` ; version, auteur et dates) et `vulnerabilites_groupe_machines` (clé primaire groupe et machine,
  clés étrangères `ON DELETE CASCADE` vers le groupe et vers la machine : une machine supprimée sort de ses groupes, le
  groupe reste ; index sur la machine). Pas de clé étrangère vers le fournisseur : le registre vit dans l'état historique.
  Types de la base régénérés ; cinq listes figées des migrations à jour.
- **Remise à vide** : les deux tables sont des données de travail (effacées par les deux portées), comme les produits
  surveillés et leurs liens aux machines. Les groupes sont des réglages faits à la main, mais ils ne valent que par les
  machines et le fournisseur auxquels ils renvoient, tous deux effacés avec le travail : garder des groupes vides rattachés
  à un fournisseur disparu n'aurait pas de sens.
- **Service** `apps/api/src/vulnerabilites/groupes.ts` (`svc.vulnerabilites.groupes`) ; schémas et DTO zod dans
  `packages/shared/src/groupes-machines.ts`. Nom du fournisseur lu dans le registre à chaque lecture (lecture du seul
  registre des fournisseurs par `LegacyStore.mapper('suppliers')`, une par requête, jamais une par groupe ; aucune copie).
- **Filtre** `groupe` (identifiant d'un groupe, ou `aucun`) de `GET /api/vulnerabilites/machines` et `GET
  /api/vulnerabilites/machines/parc`, calculé dans la requête des filtres d'ACR et d'AES (lot TEN-SCORES) : une requête de
  plus au plus, quel que soit le nombre de ces filtres ; le rang reste calculé sur toutes les machines lues. Un groupe
  inconnu rend une liste vide.
- **Interface** (`apps/web/src/vulnerabilites/GroupesMachines.tsx`, fonctions pures dans `groupes.ts`) : bouton « Groupes
  de machines… » à droite du titre (droit de modifier) ; fenêtre « Groupes de machines » (liste, « Nouveau groupe »,
  « Modifier ») ; fenêtre d'un groupe (nom, description, menu du fournisseur par `GET /api/suppliers`, masqué sans
  `fournisseurs:lire` mais nom affiché ; machines lues à cocher, recherche par nom ou adresse IP, « Toutes / Dans le groupe
  / Hors du groupe », « Tout cocher (n trouvées) », « aussi dans « X » », pagination nommée ; enregistrement en PATCH puis en
  lots de 500, chacun avec la version rendue par le précédent ; suppression par `ConfirmButton`). Menu « Groupe » des filtres
  (« Tous les groupes », chaque groupe avec son nombre de machines lues, « Sans groupe »), et sous les filtres, pour un
  groupe filtré, « maintenu par <fournisseur> » (lien vers `/pilotage/fournisseurs` pour qui lit les fournisseurs, nom seul
  sinon ; « fournisseur supprimé », sans lien). Présentation par défaut : `VUE_MACHINES_DEFAUT = 'parc'` du paquet partagé.

### Routes, paramètres et réponses

Toutes par `route()` (session, double authentification, module « vulnerabilites » actif, CSRF et origine sur les
écritures). DTO : `packages/shared/src/groupes-machines.ts`.

| Route | Droit | Entrée | Réponse |
|---|---|---|---|
| `GET /api/vulnerabilites/groupes` | `vulnerabilites:lire` | — | `GroupeMachines[]`, par nom |
| `GET /api/vulnerabilites/groupes/:id` | `vulnerabilites:lire` | `id` uuid | `GroupeMachines`, ETag version ; 404 inconnu |
| `GET /api/vulnerabilites/groupes/:id/machines` | `vulnerabilites:lire` | `RechercheMachinesGroupe` : `q` (100 car., nom partiel ou début de l'adresse IP), `membres` (`oui` \| `non`), `page` | `PageMachinesGroupe`, ETag version |
| `POST /api/vulnerabilites/groupes` | `vulnerabilites:modifier` (+ `fournisseurs:lire` si fournisseur) | `GroupeMachinesBody` : `nom`, `description` (défaut `''`), `fournisseurRef` (défaut `null`), `machineIds` (500 au plus, défaut `[]`) | 201, `GroupeMachines` |
| `PATCH /api/vulnerabilites/groupes/:id` | `vulnerabilites:modifier` (+ `fournisseurs:lire` si le fournisseur change) | If-Match ; `GroupeMachinesPatch` : `nom`, `description`, `fournisseurRef` (`null` : retiré), un au moins | `GroupeMachines` (inchangé, même version, si rien ne change) |
| `DELETE /api/vulnerabilites/groupes/:id` | `vulnerabilites:supprimer` | If-Match | 204 |
| `POST /api/vulnerabilites/groupes/:id/machines` | `vulnerabilites:modifier` | If-Match ; `MembresGroupeBody` : `ajouter`, `retirer` (uuid, 500 au plus en tout, sans doublon ni recouvrement) | `BilanMembresGroupe` : `ajoutees`, `retirees`, `groupe` ; ETag |
| `GET /api/vulnerabilites/fournisseurs/:id/groupes` | `vulnerabilites:lire` **et** `fournisseurs:lire` | `id` : identifiant du fournisseur (`SUP-001`, 1 à 60 caractères sans espace) | `GroupesDuFournisseur` |

- `GroupeMachines` : `id`, `nom`, `description`, `fournisseur` (`null` ou `{ id, ref, nom, etat }`, `etat` `present` ou
  `supprime`, `nom` nul si supprimé), `machinesLues`, `horsLecture`, `version`, `createdBy`, `createdAt`, `updatedBy`,
  `updatedAt`.
- `PageMachinesGroupe` : `groupe`, `total` (machines lues trouvées), `page`, `parPage` (25), `elements` (`MachineGroupe` :
  `id`, `nom`, `adresse`, `systeme`, `role`, `perimetreNom`, `membre`, `autresGroupes` `[{ id, nom }]`), `identifiants`
  (toutes les machines trouvées, dans l'ordre, 500 au plus, pour « Tout cocher »), `identifiantsTronques`.
- **Route de la fiche du fournisseur** : `GET /api/vulnerabilites/fournisseurs/:id/groupes`, paramètre de chemin `id`
  (identifiant du fournisseur, `ParamsGroupesFournisseur`), aucun paramètre de requête ; réponse `GroupesDuFournisseur` =
  `{ fournisseurId: string, groupes: GroupeDuFournisseur[] }`, `GroupeDuFournisseur` = `{ id, nom, description,
  machinesLues, horsLecture, faillesCritiquesOuvertes }`, par nom ; aucun nom ni adresse de machine. Refus : 403 sans
  `vulnerabilites:lire` ou sans `fournisseurs:lire` (option prudente : les deux), 409 module « vulnerabilites » désactivé,
  404 fournisseur absent du registre, 422 identifiant mal formé.
- `faillesCritiquesOuvertes` : constats (Tenable, Nessus) de gravité `critique`, présents (détection vue par la dernière
  synchronisation complète de son instance, fragment `present`) sur au moins une machine du groupe que la personne lit, et
  encore à traiter (ni corrigés, ni au risque accepté, ni non concernés : fragment `close('constat')`) ; ce sont les mêmes
  fragments que le compteur « critique » des machines (`machinesRangees`). Les failles déclarées (produit surveillé relié)
  n'y entrent pas.
- **Messages d'erreur** : 404 « Groupe de machines introuvable. » ; 404 « Machine introuvable ou non accessible. » (machine
  inconnue ou non lue, tout le lot refusé) ; 409 « Un groupe de machines porte déjà ce nom (sans tenir compte de la
  casse). » ; 409 « Ce groupe compte des machines hors de votre lecture : … » (suppression) ; 403 « Rattacher, changer ou
  retirer le fournisseur d'un groupe demande aussi le droit de lire les fournisseurs, module actif. » ; 422 « Fournisseur
  absent du registre de l'organisation. » ; 412 (version périmée, `current` rendu) ; 428 (If-Match absent) ; 422 données
  invalides (zod).
- **Journal** : `vulnerabilites.groupe.cree` (`nom`, `description`, `fournisseurRef`, `machines` : identifiants,
  `version`), `vulnerabilites.groupe.modifie` (`champs`, `avant`, `apres`, `version`), `vulnerabilites.groupe.machines`
  (`ajoutees`, `retirees` : identifiants, `version` ; rien n'est écrit si rien ne change), `vulnerabilites.groupe.supprime`
  (`nom`, `description`, `fournisseurRef`, `machines` : nombre lu, `version`). Jamais un nom ni une adresse de machine.

### Choix de réalisation, à confirmer par le RSSI

- **Suppression d'un groupe qui compte des machines hors de la lecture de la personne : refusée (409)**. Elle effacerait des
  rattachements qu'elle ne voit pas ; une personne qui lit toutes les machines du groupe (l'administration, par exemple)
  peut le supprimer. Gardé par la session Coeur le 23/11/2026.
- **Suppression avec `vulnerabilites:supprimer`** (tranché par la session Coeur le 23/11/2026 : l'ADR 0068 réserve ce droit
  à toute suppression d'enregistrement, comme pour un produit surveillé ou la matrice RACI ; le choix « simple et souple »
  du RSSI ne portait pas sur les droits de suppression). Le bouton « Supprimer le groupe » n'apparaît qu'avec ce droit ;
  ajouter ou retirer des machines reste à `vulnerabilites:modifier`.
- **Retirer le fournisseur** d'un groupe exige aussi `fournisseurs:lire` (c'est un changement du fournisseur).
- **Nom unique** à la casse près (menu « Groupe » et mention « aussi dans « X » » sans ambiguïté).
- **Ajouter ou retirer une machine** exige de la lire (comme relier un produit surveillé à une machine), sans exiger
  l'écriture sur son périmètre.
- **Groupes visibles de toute personne qui lit le module** (nom, description, fournisseur) ; seules les machines sont
  cloisonnées.
- **Lien « maintenu par »** : vers la fiche du fournisseur, `/pilotage/fournisseurs?fiche=<id>` (`lienFicheFournisseur`
  de `apps/web/src/vulnerabilites/groupes.ts`), adresse directe ajoutée par la session Coeur ; tant qu'elle n'est pas en
  place, le paramètre est ignoré et le lien mène à la page des fournisseurs.
- **Fenêtre** : la création demande d'abord le nom (puis la fenêtre du groupe s'ouvre pour cocher les machines), la route
  des machines d'un groupe ayant besoin d'un groupe existant.
- **Remise à vide** : données de travail (voir ci-dessus).
- **Nom du fournisseur hors porte de lecture** (ADR 0083) : comme décidé, il est donné à toute personne qui lit le module ;
  il est lu par le mappeur du registre des fournisseurs (`LegacyStore.mapper('suppliers').read`), sans la rédaction par
  droits de la porte, et seuls l'identifiant et le nom en sortent. Inscrit à la liste blanche du garde-fou
  `architecture-acces.test.ts` (catégorie « agrégat ») à la demande de la session Coeur (23/11/2026) : les fournisseurs
  appartiennent à l'organisation, pas à un périmètre (ADR 0032), comme pour `GET /api/suppliers`. Le garde-fou repère
  désormais aussi la lecture d'une clé de l'état historique par son mappeur (`.mapper(`) : `routes/import.ts`, déjà inscrit,
  est le seul autre fichier concerné.

### Tests

API : `apps/api/test/vulnerabilites-groupes.test.ts` (migration et contraintes, machine supprimée retirée du groupe,
droits 403, CSRF, module désactivé, création et doublon, machine non lue refusée, fournisseur : droit, inexistant,
inchangé, retiré, module « fournisseurs » coupé, fournisseur supprimé ensuite, If-Match 428 et 412, membres en lot,
cloisonnement dans le groupe, la fenêtre et la route du fournisseur, failles critiques ouvertes et confidentialité,
« aussi dans », filtre de la liste et du parc, nombre de requêtes, journal sans nom ni adresse). Shared :
`packages/shared/test/groupes-machines.test.ts`. Web : `apps/web/test/vulnerabilites-groupes.test.ts`. E2e :
`…-vulnerabilites-groupes.spec.ts` (nouveau) ; `…-vulnerabilites-failles.spec.ts` et `…-vulnerabilites-import-nessus.spec.ts`
adaptés à la présentation « Parc » par défaut (le premier vérifie le parc à l'ouverture puis passe à la liste ; le second
mémorise « Liste » le temps du parcours et rend les préférences).

### Non vérifié

Parcours Playwright non exécutés localement (CI seulement). Node 26 absent de l'environnement de la session (contrôles
rejoués avec Node 24). Docker et CSP du serveur de production : non vérifiés ici.

## Amendement du 10/12/2026 (décision du RSSI)

Critique de la refonte « Verre », constats F77 et F21. Cet amendement remplace, pour la fenêtre d'alerte critique, la règle
des personnes qui ne tiennent pas le rôle RSSI posée par la décision B du 18/11/2026 (lot V6b) : « toute autre personne a
« Fermer pour cette session » et « Ouvrir la fiche » ». Le reste de la décision B (prise en compte réservée au rôle RSSI,
403 pour tout autre compte, `If-Match`, journal) est inchangé.

### F77 — « RSSI seul »

- La fenêtre d'alerte critique ne s'ouvre plus que pour la personne qui tient le rôle RSSI de la plateforme, celle qui peut
  « Prendre en compte » (`peutPrendreEnCompte`, calculé par le serveur comme pour la prise en compte). Son comportement est
  inchangé : « Pris en compte », « Plus tard », « Ouvrir la fiche ».
- Les autres lecteurs du module, même avec le droit de modifier ou d'administrer le module, ou le rôle Administrateur, ne
  voient plus la fenêtre ; le bouton « Fermer pour cette session » disparaît avec elle. Ils gardent le bandeau rouge de la
  vue d'ensemble, le rappel de l'en-tête du module et la pastille rouge du menu (F21).
- Réalisation : filtrage côté interface (`alertesDeLaFenetre` de `FenetreAlerteCritique.tsx`), d'après `peutPrendreEnCompte`
  renvoyé par `GET /api/vulnerabilites/alertes/fenetre`. Cette route n'est pas propre à la fenêtre : son nombre d'alertes
  critiques ouvertes (`total`) nourrit la pastille du menu et son nombre en cours (`enCours`) le tableau de bord et le
  rappel de l'en-tête, pour tout lecteur du module. Sa réponse est inchangée (pas de changement d'API, pas de migration) ;
  la liste qu'elle porte est la même que celle de l'onglet « Alertes », lisible de tous les lecteurs du module.
- L'entrée de la fenêtre n'anime plus que son opacité (`@keyframes ac-entree`, `neon-surface.css`) : l'ancien agrandissement
  (`scale(0.86)` vers 1) déplaçait les boutons pendant l'animation et un clic pouvait tomber à côté. Le mouvement réduit coupe
  toujours toute animation de la fenêtre.

### F21 — « Rouge = critique seul »

- Dans le menu, une pastille rouge sur l'entrée « Vulnérabilités » tant qu'au moins une alerte critique (faille présente chez
  nous en P1, non prise en compte, la même notion que la fenêtre) est ouverte, pour toute personne qui lit le module. Nom
  accessible « n alerte(s) critique(s) », sans nom de machine ni de périmètre. Même requête que la fenêtre (`CLE_FENETRE`,
  relue toutes les 60 s et à chaque prise en compte), aucune route nouvelle.
- Tous les autres compteurs du menu (indicateurs non atteints, échéances dépassées, risques sans décision) passent en
  neutre, gris, dans tous les styles (`styles.css` et `verre-typo.css`, jetons `--nav-pastille-neutre-*` sur les gris de la
  charte ; point du rail du menu épuré compris). La famille qui contient « Vulnérabilités » reprend la pastille rouge,
  et son nombre ne compte alors que les alertes critiques : un nombre rouge ne mêle jamais alertes critiques et compteurs
  ordinaires (sans alerte critique, la famille garde la somme de ses compteurs, en gris). Contrastes : blanc sur #c92a2a
  (5,9:1), gray.9 sur gray.3 en clair et gray.0 sur gray.7 en sombre, vérifiés par `COUPLES_CONTRASTE` (`tokens.ts`).

### Tests

Interface : `apps/web/test/vulnerabilites-alertes.test.ts` (fenêtre pour le RSSI, aucune pour un autre lecteur, entrée sans
déplacement, aide), `apps/web/test/alertes-menu.test.ts` (pastille rouge des seules alertes critiques, aucun autre compteur
rouge, nom accessible, feuilles de style) ; `packages/ui/test/verre-typo-css.test.ts` et `contraste.test.ts`. E2e (non
exécutés localement) : `…-vulnerabilites-alertes.spec.ts` (aucune pastille rouge sans alerte), `…-vulnerabilites-import-nessus.spec.ts`
(pastille rouge et aucune fenêtre pour le compte d'installation après l'import), `zzzzzz-jeu-de-test.spec.ts` (pastilles
neutres).
