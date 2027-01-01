-- « Je m'en charge » (ADR 0125) : un élément confié à un groupe ou à une fonction est pris par l'un de ses membres. Migration
-- additive : aucune donnée existante n'est modifiée.
--   sujet : groupe ou fonction au moment de la prise en charge (« type:identifiant »). Si l'élément est confié à quelqu'un
--           d'autre ensuite, la ligne ne compte plus. Elle ne donne aucun droit : elle dit seulement qui s'en occupe.
CREATE TABLE prises_en_charge (
  objet_id   uuid PRIMARY KEY REFERENCES grc_objects(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sujet      text NOT NULL CHECK (sujet ~ '^(groupe|fonction):[0-9a-f-]{36}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX prises_en_charge_personne ON prises_en_charge (user_id);
