# ADR 0125 — « Mon travail », la liste de ce qui attend une réponse

- Statut : proposée. Le RSSI a validé le prototype le 01/01/2027 et demandé l'écran ; les points marqués « à confirmer »
  sont des choix faits en le codant.
- Date : 2027-01-01
- Numéro : 0125 ; migration `113`.
- **Complète** les ADR 0092 (rôles de pilote et de contributeur) et 0123 (métriques des tâches récurrentes).

## Contexte

Une personne trouve aujourd'hui ses tâches et ses actions registre par registre, puis ouvre chaque fiche pour répondre.
L'API `mes-elements` rend une liste, sans écran ni réponse. Le RSSI veut une seule page : ce qui attend, du plus urgent au
moins urgent, et la réponse à côté, l'élément suivant s'ouvrant après chaque enregistrement.

## Décision

1. **Une page, `/mon-travail`, première entrée de « Actions »**, ouverte à toute personne connectée, tous périmètres
   confondus. Trois natures : occurrence d'une tâche récurrente, action, décision d'acceptation d'un risque.
2. **Ce qui attend une personne** (à confirmer) : l'élément lui est attribué (en personne, par un groupe ou une fonction) ; ou
   elle est contributrice de l'élément ou de sa tâche récurrente ; ou il n'est attribué à personne dans un registre dont
   elle est contributrice ou responsable. Un administrateur ne voit donc pas le travail des autres.
3. **Aucune règle nouvelle de saisie.** La page appelle les commandes existantes de validation, de contribution et de
   décision : droits, motifs exigés, versions et journaux sont les leurs. Seuls les états permis par la politique du périmètre
   sont proposés. L'acceptation est limitée à un an à l'écran seulement ; l'API n'a pas changé.
4. **Décisions** : risques dont la stratégie est l'acceptation, sans décision ou à l'acceptation échue, au niveau résiduel
   apprécié ; seulement pour qui peut administrer le Pilotage et écrire dans le périmètre.
5. **Ce qui sort de la liste** : une tâche validée, une action close, une décision prise. Une action « En cours » ou « Bloquée »
   y reste. Une occurrence dont la fenêtre n'est pas ouverte n'apparaît pas encore ; une fenêtre fermée est expliquée.
   « Voir les éléments traités » garde les réponses de la personne pendant 7 jours. Seul un pilote rouvre, avec un motif.
6. **« Je m'en charge »** (table `prises_en_charge`) dit aux autres membres du groupe qui s'occupe d'un élément. Cela
   n'ajoute ni ne retire aucun droit, et les rappels vont toujours à tout le groupe. Un pilote peut rendre l'élément au groupe.
   La prise en charge ne vaut que pour le groupe ou la fonction d'alors : confier l'élément à d'autres l'annule.
7. **« Pourquoi me le demande-t-on ? »** montre les exigences, risques et mesures liés, seulement ceux que la personne peut lire.

## Limites

- 200 éléments au plus, les plus urgents d'abord ; la page le dit quand il y en a davantage.
- Une réponse en cours de saisie est gardée en passant d'un élément à l'autre, pas en quittant la page.
- Une décision ne se rouvre pas d'ici : une nouvelle décision se prend depuis la fiche du risque.
- Les dérogations du premier dessin n'existent pas dans l'application ; l'acceptation du risque en tient lieu.

## Preuves

`apps/api/test/mon-travail.test.ts`, `apps/web/test/mon-travail.test.tsx` et le parcours Playwright `mon-travail`.
