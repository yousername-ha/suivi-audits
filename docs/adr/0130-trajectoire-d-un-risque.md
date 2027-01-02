# ADR 0130 — « Trajectoire d'un risque » : le chemin parcouru, et ce qui doit le faire baisser

- Statut : proposée. Le RSSI a vu la maquette le 31/12/2026 et a demandé d'avancer sans s'arrêter le 02/01/2027. Les règles
  marquées « à confirmer » sont des choix faits en la codant.
- Date : 2027-01-02
- Numéro : 0130 ; aucune migration.
- **Complète** les ADR 0023 (une tâche réalisée ne recalcule pas le résiduel), 0052 (le niveau enregistré fait foi), 0090 et
  0129, sans changer leurs règles.

## Contexte

Chaque appréciation d'un risque est conservée, mais le registre ne montre que la dernière. Le plan de traitement est dans une
autre fenêtre, et rien ne dit qu'une action terminée devrait faire revoir le niveau. La maquette cochait des mesures et
déplaçait aussitôt le risque sur la matrice, avec une baisse chiffrée par mesure. L'application n'a pas ce chiffre, et
l'ADR 0023 interdit de changer le résiduel sans appréciation.

## Décision

1. **Une page, `/pilotage/risques/<périmètre>/<risque>`**, droit `pilotage:lire`. À gauche le chemin sur la matrice de la
   méthode, puis l'étape suivante et le plan, puis la décision et les appréciations. Le registre des risques y mène par le
   bouton « Trajectoire », la « Fiche d'une mesure » par le nom du risque. La ligne du registre ouvre toujours la fiche.
2. **Aucune baisse n'est calculée** (à confirmer). Le chemin relie le niveau brut de la première appréciation aux niveaux
   résiduels des appréciations validées. Une appréciation plus récente, pas encore validée, est en pointillé. Sans aucune
   validation, la dernière enregistrée est montrée et dite « non validé » (règle du registre).
3. **« Changé depuis la dernière appréciation »** : actions closes ou rouvertes, mesures mises en place ou retirées depuis,
   d'après l'historique des fiches. Le niveau ne bouge pas : la page conseille de réapprécier.
4. **Le plan** réunit les mesures et les actions reliées au risque, à ses traitements ou à son scénario opérationnel. La tenue
   de chaque mesure est celle de l'ADR 0129.
5. **Une seule étape conseillée** (ordre à confirmer) : apprécier, tenir compte des changements, valider, faire la revue
   dépassée, décider de l'acceptation, ouvrir l'action en retard, regarder la mesure qui ne tient plus, prévoir un traitement
   si le niveau dépasse le seuil et que rien n'est prévu.
6. **Acceptation à reprendre** : si une appréciation validée depuis la décision est plus haute que celle d'alors. L'état
   enregistré de l'acceptation ne change pas ; la page le signale.
7. **Les commandes sont celles qui existent** : appréciation, décision d'acceptation, création d'un traitement, avec leurs
   droits. Ouverte d'ici, l'appréciation part des choix précédents si la méthode n'a pas changé de version.

## Limites

- La matrice affichée est celle de l'appréciation retenue. Une appréciation faite avec une autre échelle, dont la case ne donne
  pas le niveau enregistré, n'est pas placée : la page le dit et la garde dans la liste.
- Une méthode sans matrice montre seulement les niveaux.
- Relier aujourd'hui une mesure déjà en place n'est pas vu comme un changement : seuls les changements d'état le sont.
- Les éléments que la personne ne peut pas lire ne sont pas affichés (ADR 0083).

## Preuves

`packages/shared/test/trajectoire-risque.test.ts`, `apps/api/test/trajectoire-risque.test.ts`,
`apps/web/test/trajectoire-risque.test.tsx` et le parcours Playwright `zz-grc`, prolongé jusqu'à la page.
