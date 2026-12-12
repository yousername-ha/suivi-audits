-- Logo des fournisseurs (ADR 0119 ; demande du RSSI du 12/12/2026) : pour chaque fournisseur du registre de l'organisation,
-- au plus un logo, image PNG ou JPEG de 256 Ko au plus (mêmes règles que le logo de l'organisation, PUT /api/settings/logo).
-- Le registre des fournisseurs reste celui de l'état historique (app_state, contrat figé, non modifié) : le logo vit dans une
-- table à part, rattachée par l'identifiant du fournisseur (suppliers[].id), sans clé étrangère possible (modèle de la
-- matrice RACI, migration 106).
-- Contenu contrôlé par l'API (signature binaire, taille) et ici : type parmi image/png et image/jpeg, contenu de 1 octet à
-- 256 Ko commençant par la signature du type déclaré. Pas de SVG.
-- Journal : fournisseur, type et taille seulement, jamais le contenu.
-- Fournisseur retiré du registre : le logo est ignoré, signalé par le contrôle des relations et effacé si l'identifiant est
-- réattribué à un nouveau fournisseur ; la remise à vide l'efface avec les données de travail.
-- Migration additive, aucune donnée reprise (consigne du 14/11/2026) : une table nouvelle, vide.

CREATE TABLE fournisseurs_logos (
  fournisseur_id  text PRIMARY KEY
                  CHECK (char_length(fournisseur_id) BETWEEN 1 AND 200 AND fournisseur_id !~ '[[:cntrl:]]'),
  type_mime       text NOT NULL CHECK (type_mime IN ('image/png', 'image/jpeg')),
  contenu         bytea NOT NULL CHECK (octet_length(contenu) BETWEEN 1 AND 262144),
  version         integer NOT NULL DEFAULT 1 CHECK (version > 0),
  mise_a_jour_le  timestamptz NOT NULL DEFAULT now(),
  mise_a_jour_par text NOT NULL CHECK (char_length(mise_a_jour_par) BETWEEN 1 AND 200),
  CHECK (
    (type_mime = 'image/png' AND substring(contenu FROM 1 FOR 8) = '\x89504e470d0a1a0a'::bytea)
    OR (type_mime = 'image/jpeg' AND substring(contenu FROM 1 FOR 3) = '\xffd8ff'::bytea)
  )
);
