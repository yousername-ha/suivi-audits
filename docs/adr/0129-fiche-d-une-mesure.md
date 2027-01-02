# ADR 0129 — « Fiche d'une mesure » : est-ce qu'elle tient, et que protège-t-elle ?

- Statut : proposée. Le RSSI a vu la maquette le 31/12/2026 et a demandé d'avancer sans s'arrêter le 02/01/2027. Les règles
  marquées « à confirmer » sont des choix faits en la codant.
- Date : 2027-01-02
- Numéro : 0129 ; aucune migration.
- **Complète** les ADR 0118 (état d'une mesure) et 0128 (conformité prouvée), sans changer leurs états.

## Contexte

Une mesure « en place » l'est parce que quelqu'un l'a écrit. Rien ne dit si elle est encore vérifiée, ni ce qui se passerait
si elle s'arrêtait. Les tâches récurrentes, les contrôles, les indicateurs, les exigences et les risques existent déjà, reliés
à la mesure, mais dans des pages séparées.

## Décision

1. **Une page de lecture, `/pilotage/mesures/<périmètre>/<mesure>`**, droit `audit:lire`. À gauche ce qui fait vivre la
   mesure, au centre sa tenue, à droite ce qu'elle protège. Le registre des mesures ouvre cette page ; « Modifier la mesure »
   ouvre la saisie, comme avant. « Conformité prouvée » y mène par le nom de la mesure.
2. **Tenue** (à confirmer) : part des contrôles **réalisés à temps** parmi ceux attendus pendant le mois en cours et les onze
   précédents. Elle n'est jamais saisie. 100 % seulement si tous l'ont été.
3. **Ce qui compte** (à confirmer) :
   - chaque échéance d'une tâche récurrente reliée à la mesure. À temps : réponse « Réalisée » avant la fin du jour prévu, plus
     les jours laissés par la fenêtre de la série. Une réponse plus tardive est « en retard ». « Non réalisée » compte contre la
     mesure, « Non applicable » ne compte pas. Sans réponse, l'échéance manque seulement une fois son délai passé ;
   - chaque réalisation d'un contrôle, comparée à l'échéance que la fiche portait alors. Seul un résultat « Réussi » compte
     comme tenu. Une échéance dépassée sans réalisation manque ;
   - une simple relation (« Lié à ») ne compte pas, comme pour « Conformité prouvée ».
4. **Repères** (à confirmer) : à partir de 80 % la mesure tient, à partir de 50 % elle est fragile, en dessous elle ne tient pas.
   Ils sont dans `TENUE_SEUILS` (`packages/shared/src/tenue-mesure.ts`).
5. **Les indicateurs sont montrés, pas mélangés à la tenue.** La maquette faisait la moyenne des tâches et des indicateurs : un
   bon chiffre aurait caché des contrôles oubliés.
6. **« Et si cette mesure s'arrêtait ? »** refait le calcul de « Conformité prouvée » sans la mesure ni ce qui ne passe que par
   elle. Les risques sont seulement dits « à réapprécier » : l'application ne sait pas de combien une mesure réduit un
   risque, et la page ne l'invente pas. Rien n'est enregistré.
7. **Un seul périmètre.** Une mesure appartient à un périmètre et aucun état ne passe à un autre (ADR 0041, point 6) : la liste
   des sites bénéficiaires de la maquette n'est pas reprise.
8. **Droits** : les tâches et contrôles illisibles ne sont pas comptés et la page le dit (ADR 0083) ; sans droit sur la
   conformité, l'état des exigences est vide.

## Limites

- La date retenue est celle de la réponse dans l'application, pas celle du travail : répondre en retard compte en retard, même
  si le travail était fait. Une réponse rouverte puis redonnée prend la nouvelle date.
- Calcul fait à chaque lecture, sans historique de la tenue.
- La tenue ne dit rien de l'efficacité technique de la mesure. Ce n'est ni un taux de conformité ni une attestation.

## Preuves

`packages/shared/test/tenue-mesure.test.ts`, `apps/api/test/fiche-mesure.test.ts`, `apps/web/test/fiche-mesure.test.tsx` et le
parcours Playwright `conformite-prouvee`, prolongé jusqu'à la fiche.
