-- Repères enregistrés des scénarios EBIOS RM (ADR 0122 ; décision du RSSI du 23/12/2026, « Numéro enregistré »).
-- Un numéro attribué une fois par le serveur, par étude et par type (scénario stratégique, scénario opérationnel), jamais
-- réutilisé : `repere` et l'étude dans laquelle il a été attribué (`repere_etude_id`), plus un compteur par étude et par
-- type qui ne décroît jamais. Attribution dans la transaction de la fiche (Grc.insert, Grc.write), verrou de ligne du
-- compteur ; l'index unique rejette tout doublon.
-- Migration additive. Reprise des études existantes (exception décidée par le RSSI) : scénarios non archivés numérotés
-- dans l'ordre alphabétique de leur nom (collation française ICU si elle existe), à égalité par identifiant, soit l'ordre
-- affiché jusqu'ici ; ni `version` ni `updated_at` ne changent (aucun faux conflit, aucun atelier « à revoir »).
-- Rejouable sans effet : seuls les scénarios encore sans repère sont numérotés, à la suite des numéros existants et du
-- compteur (jamais abaissé).

ALTER TABLE grc_objects ADD COLUMN IF NOT EXISTS repere integer;
ALTER TABLE grc_objects ADD COLUMN IF NOT EXISTS repere_etude_id uuid REFERENCES grc_objects(id);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'grc_objects_repere_complet') THEN
    ALTER TABLE grc_objects ADD CONSTRAINT grc_objects_repere_complet
      CHECK ((repere IS NULL) = (repere_etude_id IS NULL) AND (repere IS NULL OR repere > 0));
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS grc_objects_repere ON grc_objects (repere_etude_id, kind, repere)
  WHERE repere IS NOT NULL;

CREATE TABLE IF NOT EXISTS grc_reperes_etudes (
  etude_id uuid NOT NULL REFERENCES grc_objects(id),
  kind     text NOT NULL CHECK (kind IN ('strategic_scenario', 'operational_scenario')),
  dernier  integer NOT NULL CHECK (dernier > 0),
  PRIMARY KEY (etude_id, kind)
);

DO $$
DECLARE
  tri text := CASE WHEN EXISTS (SELECT 1 FROM pg_collation WHERE collname = 'fr-x-icu') THEN 'fr-x-icu' ELSE 'default' END;
BEGIN
  EXECUTE format($q$
    WITH rattaches AS (
      SELECT o.id, o.kind, o.name, e.id AS etude
        FROM grc_objects o
        JOIN grc_objects e
          ON e.id = (CASE WHEN o.data->>'studyRef' ~ '^object:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                          THEN substr(o.data->>'studyRef', 8)::uuid END)
         AND e.kind = 'risk_study' AND e.smsi_id = o.smsi_id
       WHERE o.kind IN ('strategic_scenario', 'operational_scenario') AND NOT o.archived AND o.repere IS NULL
    ),
    numerotes AS (
      SELECT r.id, r.etude,
             GREATEST(
               COALESCE((SELECT max(x.repere) FROM grc_objects x WHERE x.repere_etude_id = r.etude AND x.kind = r.kind), 0),
               COALESCE((SELECT c.dernier FROM grc_reperes_etudes c WHERE c.etude_id = r.etude AND c.kind = r.kind), 0))
             + row_number() OVER (PARTITION BY r.etude, r.kind ORDER BY r.name COLLATE %I, r.id) AS repere
        FROM rattaches r
    )
    UPDATE grc_objects o SET repere = n.repere, repere_etude_id = n.etude FROM numerotes n WHERE o.id = n.id
  $q$, tri);
END $$;

INSERT INTO grc_reperes_etudes (etude_id, kind, dernier)
  SELECT repere_etude_id, kind, max(repere) FROM grc_objects WHERE repere IS NOT NULL GROUP BY repere_etude_id, kind
ON CONFLICT (etude_id, kind) DO UPDATE SET dernier = GREATEST(grc_reperes_etudes.dernier, EXCLUDED.dernier);
