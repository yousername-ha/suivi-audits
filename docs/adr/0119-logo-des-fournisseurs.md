# ADR 0119 — Logo des fournisseurs

- Statut : proposée (demande du RSSI du 12/12/2026 ; règles reprises à l'identique du logo de l'organisation, à confirmer
  par le RSSI)
- Date : 2026-12-12
- Numéro : 0119 ; migration `109`. Le numéro 0117 est laissé libre (absent du dépôt, peut-être réservé ailleurs).
- **Complète** l'[ADR 0032](0032-fournisseurs-de-l-organisation.md) (fournisseurs de l'organisation) sur le modèle de
  l'[ADR 0113](0113-matrice-raci-des-fournisseurs.md) (matrice RACI des fournisseurs : table à part rattachée par
  l'identifiant) ; droits de suppression selon l'[ADR 0068](0068-suppressions-reservees-au-droit-supprimer.md) ; écran
  conforme à l'[ADR 0006](0006-front-react-mantine-csp-stricte.md) (CSP stricte).

## Contexte

Demande du RSSI du 12/12/2026 : « Possibilité de mettre un logo dans les fiches fournisseurs. » Le registre des fournisseurs
est celui de l'état historique (`app_state`, objets `suppliers[]`, référence `legacy:suppliers:<id>`), au contrat figé : le
logo ne peut pas y être ajouté. L'application sait déjà recevoir un logo, celui de l'organisation
(`PUT /api/settings/logo`).

## Décision

1. **Règles du logo de l'organisation, à l'identique.** Un logo au plus par fournisseur ; PNG ou JPEG reconnus par leur
   signature binaire (jamais par l'extension ni par le type annoncé), 256 Ko au plus ; pas de SVG. Le contrôle est commun
   aux deux logos : `typeLogo`, `LOGO_OCTETS_MAX` et les messages de refus sont dans
   `packages/shared/src/logos-fournisseurs.ts`, utilisés par `PUT /api/settings/logo` (comportement inchangé), par les
   routes des fournisseurs et par l'écran (contrôle avant l'envoi, le serveur restant seul juge).
2. **Stockage.** Table nouvelle `fournisseurs_logos` (migration additive `109`) : `fournisseur_id` (clé primaire, identifiant
   du registre, sans clé étrangère possible), `type_mime` (`image/png` ou `image/jpeg`), `contenu` (`bytea`, de 1 octet à
   256 Ko, commençant par la signature du type déclaré : contraintes de la base), `version`, `mise_a_jour_le`,
   `mise_a_jour_par`.
3. **API.**
   - `GET /api/suppliers/logos` (`fournisseurs:lire`) : identifiant, type, taille, version et date de chaque logo des
     fournisseurs présents au registre, sans contenu. C'est le moyen retenu pour que la liste et les fiches sachent quels
     fournisseurs ont un logo **en une seule requête**, sans requête d'image ratée (404) pour ceux qui n'en ont pas : plus
     simple qu'un `HEAD` par fournisseur, et sans toucher au contrat de `GET /api/suppliers`.
   - `GET /api/suppliers/:id/logo` (`fournisseurs:lire`) : l'image, 404 sans logo ; en-têtes `Content-Type` du logo,
     `Cache-Control: no-cache`, `Content-Security-Policy: default-src 'none'; sandbox` (`X-Content-Type-Options: nosniff`
     est déjà posé sur toutes les réponses). L'écran l'appelle avec `?v=<version>-<date>`, qui change à chaque dépôt.
     Le registre n'est pas relu à chaque image (une image par carte de la liste) : seule la liste ci-dessus écarte un logo
     dont le fournisseur a quitté le registre.
   - `PUT /api/suppliers/:id/logo` (`fournisseurs:modifier`) : corps brut (`application/octet-stream`), 256 Ko au plus
     (413 au-delà), 422 si ce n'est ni un PNG ni un JPEG, 404 si le fournisseur n'est pas au registre ; dépose ou remplace
     (version + 1) et rend le logo sans contenu. Comme pour le logo de l'organisation, pas d'`If-Match` : le dernier dépôt
     l'emporte.
   - `DELETE /api/suppliers/:id/logo` : droit `fournisseurs:supprimer` (convention de la matrice RACI, ADR 0068 ; le
     Contributeur prédéfini ne retire donc pas un logo), 404 sans logo. Pas d'`If-Match`, comme ci-dessus.
   Aucun cloisonnement par périmètre (ADR 0032).
4. **Journal.** `supplier.logo.created`, `supplier.logo.replaced`, `supplier.logo.deleted`,
   `supplier.logo.orphan_deleted` ; cible `legacy:suppliers:<id>`, détails limités au type et à la taille
   (`{ type, taille }`), jamais le contenu. Temps réel : événement `grc` du module `fournisseurs`.
5. **Fournisseur retiré du registre.** Même traitement que la matrice RACI : le logo est écarté de la liste, signalé par le
   contrôle des relations (« logo : fournisseur absent du registre »), retirable (`DELETE`, droit « supprimer ») et effacé
   dans la transaction de création si l'identifiant est réattribué à un nouveau fournisseur. La remise à vide l'efface
   avec les données de travail ; il est compris dans la sauvegarde de la base (aucune liste de tables à tenir).
6. **Écran : style « Verre » seulement** (les styles sage et clair ne changent pas). Le logo prend la place de la pastille
   aux initiales, près du nom : titre de la fiche (grand) et carte de la liste (petit), sur fond blanc, décoratif
   (`alt` vide, le nom suit). Dans la fiche, au-dessus des onglets : « Déposer un logo » ou « Remplacer le logo »
   (sélecteur PNG/JPEG) avec le droit de modifier, « Retirer le logo » (confirmé) avec le droit de supprimer ; message
   d'erreur sous les boutons en cas de refus. Sans ces droits, rien de plus qu'avant. Classes `fsv-logo`,
   `fsv-logo--grand` et `fsv-logo-commandes` de `packages/ui/src/verre.css`, aucun style en ligne.

## Conséquences

- Migration additive `109`, aucune donnée reprise, aucune commande ; le contrat de l'état historique est inchangé.
- Le contrôle du logo de l'organisation passe par le code commun, sans changement de comportement (un corps qui n'est pas
  un fichier binaire est désormais refusé en 422 au lieu d'une erreur interne).
- Ni l'export Excel ni le décompte de `controle-donnees` ne reprennent les logos (à décider si le besoin apparaît).
- Aucun jeu de démonstration (aucune image de marque dans le dépôt).
- Tests : signatures, taille, contrat et adresse (`packages/shared/test/logos-fournisseurs.test.ts`) ; droits, CSRF,
  formats, taille, en-têtes, contraintes de la base, journal, fournisseur retiré, remise à vide
  (`apps/api/test/fournisseurs-logos.test.ts`) ; contrôle avant envoi, logo à la place des initiales, commandes selon les
  droits, style sage inchangé (`apps/web/test/logo-fournisseur.test.tsx`). Aucun parcours de bout en bout.
