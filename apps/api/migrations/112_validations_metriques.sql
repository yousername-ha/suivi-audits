-- Métriques des tâches récurrentes (ADR 0123). Migration additive : aucune donnée existante n'est modifiée.
--   metriques         : chiffres bruts d'un périmètre, un nom et une unité facultative. La cible et la formule sont dans
--                       l'indicateur (champs `formule` et `unite` de suivi_indicateurs, dans `extra`).
--   metriques_releves : valeur relevée par une occurrence de tâche récurrente, à la date de son échéance ; une valeur au plus
--                       par occurrence et par métrique. Seule source des indicateurs à formule.
CREATE TABLE metriques (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  smsi_id    uuid NOT NULL REFERENCES grc_smsis(id) ON DELETE CASCADE,
  nom        text NOT NULL CHECK (char_length(nom) BETWEEN 1 AND 120 AND nom !~ '[][{}[:cntrl:]]'),
  unite      text NOT NULL DEFAULT '' CHECK (char_length(unite) <= 20 AND unite !~ '[][{}[:cntrl:]]'),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by text NOT NULL
);
CREATE UNIQUE INDEX metriques_nom ON metriques (smsi_id, lower(nom));

CREATE TABLE metriques_releves (
  metrique_id   uuid NOT NULL REFERENCES metriques(id) ON DELETE CASCADE,
  occurrence_id uuid NOT NULL REFERENCES grc_objects(id) ON DELETE CASCADE,
  date          date NOT NULL,
  valeur        double precision NOT NULL CHECK (valeur > '-infinity' AND valeur < 'infinity'),
  created_at    timestamptz NOT NULL DEFAULT now(),
  created_by    text NOT NULL,
  PRIMARY KEY (metrique_id, occurrence_id)
);
CREATE INDEX metriques_releves_occurrence ON metriques_releves (occurrence_id);
CREATE INDEX metriques_releves_date ON metriques_releves (metrique_id, date);

-- Le journal immuable des validations garde l'identifiant, le nom et la valeur de chaque métrique à ce moment-là : il reste
-- juste quand la valeur est corrigée ou la métrique renommée ou supprimée.
ALTER TABLE occurrence_validations
  ADD COLUMN mesures jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD CONSTRAINT mesures_liste CHECK (jsonb_typeof(mesures) = 'array'),
  ADD CONSTRAINT mesures_validation_seule CHECK (kind = 'validation' OR mesures = '[]'::jsonb);
