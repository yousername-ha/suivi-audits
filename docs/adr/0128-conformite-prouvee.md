# ADR 0128 — « Conformité prouvée », de ce qui est déclaré à ce qui est démontré

- Statut : proposée. Le RSSI a vu la maquette le 31/12/2026 et a laissé le choix de l'écran suivant le 02/01/2027 (« Je te
  fais confiance fais sans t'arrêter »). Les règles marquées « à confirmer » sont des choix faits en le codant.
- Date : 2027-01-02
- Numéro : 0128 ; aucune migration.
- **Complète** les ADR 0031, 0041 et 0089 (couverture des exigences), sans changer leurs états.

## Contexte

La couverture dit, périmètre par périmètre, ce qui est mis en œuvre et testé. Elle ne dit pas si une preuve existe encore
aujourd'hui, ni où se trouve l'écart entre la déclaration d'applicabilité et ce qu'un auditeur pourra voir. Les preuves,
les contrôles et les tâches récurrentes existent déjà, reliés aux mesures et aux exigences.

## Décision

1. **Une page, `/conformite-prouvee`, première entrée de « Conformité et audits »**, droit `conformite:lire`. Exigences d'un
   référentiel en lignes, périmètres lisibles où il est appliqué en colonnes. Lecture seule : rien n'est enregistré.
2. **États** (à confirmer), du moins au plus établi :
   - « Rien en place » : mise en œuvre « aucune », ou exigence pas encore évaluée, et rien de relié ;
   - « Déclarée seulement » : mise en œuvre partielle ou complète, sans mesure en place reliée ;
   - « Couverte par une mesure » : une mesure en place, un contrôle ou une tâche récurrente met l'exigence en œuvre. Une mesure
     prévue ou en cours ne compte pas ; une mesure dont l'état n'est pas renseigné compte ; une action ne compte pas ;
   - « Preuve périmée » et « Prouvée » : mise en œuvre déclarée **complète**, et une preuve échue ou encore valable ;
   - « Exclue » : hors du calcul.
3. **Ce qui vaut preuve** (à confirmer), et jusqu'à quand :
   - preuve examinée et acceptée : jusqu'à sa date de validité, sinon un an après l'examen ;
   - contrôle réussi : jusqu'à sa prochaine échéance, sinon un an ;
   - tâche récurrente « Réalisée » **avec une pièce jointe ou des relevés** : jusqu'à l'échéance suivante, plus les jours de sa
     fenêtre de réalisation ;
   - test d'efficacité conforme : un an. Un test non conforme annule les preuves antérieures.
   La preuve la plus durable est retenue. Le document cité dans la déclaration d'applicabilité est affiché, sans compter.
4. **Où la preuve se cherche** : sur l'exigence, puis sur les mesures et contrôles qui la mettent en œuvre (liens « met en œuvre »
   et « démontre », et éléments cités par une tâche, un contrôle ou une preuve). Une simple relation ne compte pas. Une
   preuve partagée par une mesure vaut pour chaque exigence que cette mesure met en œuvre **et** qui est déclarée complète.
5. **Aucun état ne passe d'un périmètre à l'autre** (ADR 0041, point 6).
6. **Droits** : seuls les éléments lisibles comptent (ADR 0083) ; la page dit quand d'autres ont été écartés. Deux personnes
   peuvent donc voir des états différents.
7. **Ni taux de conformité ni attestation** : les pourcentages sont des parts d'exigences applicables, tous périmètres réunis.
   100 % ne s'affiche que si tout est établi.
8. **Une seule étape conseillée** par exigence : évaluer, créer ou ouvrir l'action, relier une mesure, créer ou réaliser la
   tâche, refaire la preuve. Les boutons appellent les commandes existantes, avec leurs droits.
9. **Déclaration d'applicabilité** : une clause obligatoire (4 à 10) n'a pas d'applicabilité à décider ; son niveau saisi est
   désormais repris, dans la couverture comme ici. Le plan d'action des écarts lit aussi la déclaration d'applicabilité à
   défaut d'évaluation, comme la couverture.

## Limites

- Calcul fait à chaque lecture, sans historique : la page dit l'état du jour, pas son évolution.
- Une preuve examinée avant la mise en service des décisions tracées (sans décision enregistrée) ne compte pas.
- Huit périmètres à la fois au plus ; les suivants s'affichent par les flèches.

## Preuves

`packages/shared/test/conformite-prouvee.test.ts`, `apps/api/test/conformite-prouvee.test.ts`,
`apps/api/test/couverture-dda.test.ts`, `apps/web/test/conformite-prouvee.test.tsx` et le parcours Playwright
`conformite-prouvee`.
