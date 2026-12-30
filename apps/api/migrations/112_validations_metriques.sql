-- Métriques saisies à la validation d'une occurrence de tâche récurrente (ADR 0123) : le journal immuable garde, avec le
-- résultat, l'identifiant, le nom et la valeur de chaque métrique telle qu'elle a été enregistrée à ce moment-là.
-- La mesure elle-même vit dans l'indicateur (suivi_indicateurs_valeurs), seule source des tableaux de bord et des objectifs.
-- Migration additive : les validations existantes n'ont aucune métrique.
ALTER TABLE occurrence_validations
  ADD COLUMN mesures jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD CONSTRAINT mesures_liste CHECK (jsonb_typeof(mesures) = 'array'),
  ADD CONSTRAINT mesures_validation_seule CHECK (kind = 'validation' OR mesures = '[]'::jsonb);
