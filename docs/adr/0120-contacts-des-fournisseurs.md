# ADR 0120 — Contacts des fournisseurs

- Statut : proposée (demande du RSSI du 12/12/2026 ; choix de détail à confirmer par le RSSI, voir « Points à valider »)
- Date : 2026-12-12
- Numéro : 0120 ; migration `110`.
- **Complète** l'[ADR 0032](0032-fournisseurs-de-l-organisation.md) (fournisseurs de l'organisation) sur le modèle de
  l'[ADR 0119](0119-logo-des-fournisseurs.md) (logo : table à part rattachée par l'identifiant) et de
  l'[ADR 0113](0113-matrice-raci-des-fournisseurs.md) ; droits de suppression selon
  l'[ADR 0068](0068-suppressions-reservees-au-droit-supprimer.md) ; écran conforme à
  l'[ADR 0006](0006-front-react-mantine-csp-stricte.md) (CSP stricte).

## Contexte

Demande du RSSI du 12/12/2026 : pouvoir enregistrer plusieurs contacts typés pour chaque fournisseur (technique,
commercial, contractuel, sécurité, facturation, autre). La fiche n'a qu'un champ texte libre « Contact ». Le registre des
fournisseurs est celui de l'état historique (`app_state`, objets `suppliers[]`), au contrat figé : les contacts ne peuvent
pas y être ajoutés. Ce sont des **données personnelles** (nom, prénom, coordonnées professionnelles).

## Décision

1. **Données limitées.** Un contact porte un type (liste fermée), un nom, un prénom, un rôle (texte court), un e-mail et
   un téléphone, rien d'autre (ni adresse postale, ni commentaire libre, ni date de naissance). Longueurs bornées (nom,
   prénom et rôle 100 caractères, e-mail 200, téléphone 40), caractères de contrôle refusés, e-mail valide s'il est
   renseigné, téléphone limité aux chiffres, espaces, `+`, points, tirets et parenthèses, au moins un nom ou un e-mail ;
   50 contacts au plus par fournisseur. Schémas zod partagés (`packages/shared/src/contacts-fournisseurs.ts`), mêmes
   contraintes dans la base.
2. **Stockage.** Table nouvelle `fournisseurs_contacts` (migration additive `110`) : `id` (uuid), `fournisseur_id`
   (identifiant du registre, sans clé étrangère possible), les champs ci-dessus, `ordre` (rang de saisie), `version`,
   `cree_le`, `mise_a_jour_le`, `mise_a_jour_par`. Le champ texte « Contact » de la fiche reste inchangé (compatibilité).
3. **API**, droits du module fournisseurs, aucun cloisonnement par périmètre (ADR 0032) :
   - `GET /api/suppliers/:id/contacts` (`fournisseurs:lire`) : contacts dans leur ordre ; 404 si le fournisseur n'est pas
     au registre ;
   - `POST /api/suppliers/:id/contacts` (`fournisseurs:modifier`) : ajout en fin de liste, 201 et `ETag` ;
   - `PATCH /api/suppliers/:id/contacts/:contactId` (`fournisseurs:modifier`) : champs envoyés seulement, contact obtenu
     revalidé en entier, `If-Match` obligatoire (428 sans, 412 si la version a changé) ;
   - `DELETE /api/suppliers/:id/contacts/:contactId` (`fournisseurs:supprimer`, le Contributeur prédéfini ne retire donc pas
     un contact), `If-Match` obligatoire.
4. **Journal.** `supplier.contact.created`, `supplier.contact.updated`, `supplier.contact.deleted`,
   `supplier.contact.orphans_deleted` ; cible `legacy:suppliers:<id>`, détails limités à l'identifiant et au type du
   contact (ou à leur nombre), **jamais les nom, e-mail ou téléphone**. Temps réel : événement `grc` du module
   `fournisseurs`.
5. **Suppression avec le fournisseur.** Il n'existe pas de suppression d'un fournisseur par l'API native ; un fournisseur
   retiré du registre (import, état historique) rend ses contacts inaccessibles (404), signalés par le contrôle des
   relations (« contacts : fournisseur absent du registre … ») et effacés dans la transaction de création si l'identifiant
   est réattribué. La remise à vide les efface avec les données de travail. Ils sont compris dans la sauvegarde de la base.
6. **Pas d'export nouveau.** Ni l'export Excel, ni l'export au format historique, ni le décompte de `controle-donnees` ne
   reprennent les contacts.
7. **Écran : style « Verre » seulement.** Onglet « Contacts » de la fiche du fournisseur : type en puce, prénom et nom,
   rôle, e-mail en lien `mailto:`, téléphone en lien `tel:` ; bouton rond « + » qui ouvre un petit formulaire dans
   l'onglet ; crayon pour modifier, croix pour retirer (confirmation). Les styles sage et clair ne changent pas.

## Conséquences

- Migration additive `110`, aucune donnée reprise, aucune commande ; le contrat de l'état historique est inchangé.
- Les contacts relèvent du registre des traitements de l'organisation qui exploite l'outil (finalité : gestion de la
  relation fournisseur) ; l'aide invite à ne saisir que des coordonnées professionnelles.
- Tests : schémas (`packages/shared/test/contacts-fournisseurs.test.ts`) ; droits, CSRF, validation, ordre, `If-Match`,
  contraintes de la base, journal sans coordonnées, fournisseur retiré, remise à vide
  (`apps/api/test/fournisseurs-contacts.test.ts`) ; onglet, liens et commandes selon les droits
  (`apps/web/test/contacts-fournisseur.test.tsx`). Aucun parcours de bout en bout.

## Points à valider

- Plafond de 50 contacts par fournisseur et bornes de longueur.
- Retrait réservé au droit « supprimer » (comme le logo et la matrice RACI).
- Journal sans coordonnées (identifiant et type seulement).
- Pas de réordonnancement manuel (ordre de saisie).
