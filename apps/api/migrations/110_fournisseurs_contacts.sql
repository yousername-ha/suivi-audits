-- Contacts des fournisseurs (ADR 0120 ; demande du RSSI du 12/12/2026) : plusieurs contacts typés par fournisseur du
-- registre de l'organisation (technique, commercial, contractuel, sécurité, facturation, autre).
-- Le registre des fournisseurs reste celui de l'état historique (app_state, contrat figé, non modifié) : les contacts vivent
-- dans une table à part, rattachés par l'identifiant du fournisseur (suppliers[].id), sans clé étrangère possible (modèle
-- du logo, migration 109, et de la matrice RACI, migration 106). Le champ texte « Contact » de la fiche reste inchangé.
-- Données personnelles : champs limités (nom, prénom, rôle, e-mail, téléphone), longueurs bornées ici et par l'API
-- (packages/shared/src/contacts-fournisseurs.ts) ; au moins un nom ou un e-mail. Journal : identifiant et type du contact
-- seulement, jamais les coordonnées.
-- Fournisseur retiré du registre : contacts ignorés, signalés par le contrôle des relations et effacés si l'identifiant est
-- réattribué à un nouveau fournisseur ; la remise à vide les efface avec les données de travail.
-- Migration additive, aucune donnée reprise (consigne du 14/11/2026) : une table nouvelle, vide.

CREATE TABLE fournisseurs_contacts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fournisseur_id  text NOT NULL
                  CHECK (char_length(fournisseur_id) BETWEEN 1 AND 200 AND fournisseur_id !~ '[[:cntrl:]]'),
  type            text NOT NULL
                  CHECK (type IN ('technique', 'commercial', 'contractuel', 'securite', 'facturation', 'autre')),
  nom             text NOT NULL DEFAULT '' CHECK (char_length(nom) <= 100 AND nom !~ '[[:cntrl:]]'),
  prenom          text NOT NULL DEFAULT '' CHECK (char_length(prenom) <= 100 AND prenom !~ '[[:cntrl:]]'),
  role            text NOT NULL DEFAULT '' CHECK (char_length(role) <= 100 AND role !~ '[[:cntrl:]]'),
  email           text NOT NULL DEFAULT '' CHECK (char_length(email) <= 200 AND email !~ '[[:cntrl:][:space:]]'),
  telephone       text NOT NULL DEFAULT '' CHECK (char_length(telephone) <= 40 AND telephone ~ '^[0-9 +().-]*$'),
  ordre           integer NOT NULL DEFAULT 0 CHECK (ordre >= 0),
  version         integer NOT NULL DEFAULT 1 CHECK (version > 0),
  cree_le         timestamptz NOT NULL DEFAULT now(),
  mise_a_jour_le  timestamptz NOT NULL DEFAULT now(),
  mise_a_jour_par text NOT NULL CHECK (char_length(mise_a_jour_par) BETWEEN 1 AND 200),
  CHECK (nom <> '' OR email <> '')
);

CREATE INDEX fournisseurs_contacts_fournisseur ON fournisseurs_contacts (fournisseur_id, ordre);
