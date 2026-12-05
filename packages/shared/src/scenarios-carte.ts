/* Vue « Scénarios » de la carte des risques (ADR 0118, lot 3) : lecture assemblée d'une étude EBIOS RM, une ligne par
   scénario opérationnel (et par scénario stratégique encore sans scénario opérationnel, « mode opératoire à décrire »).
   Le serveur ne rend que ce que le lecteur peut lire (porte de lecture, ADR 0083) : une fiche illisible ou archivée est
   absente, une mesure illisible n'est ni montrée ni comptée, une action d'un registre restreint illisible ne donne pas
   son échéance. Schéma de sortie de GET /api/grc/:smsi/risk-studies/:id/scenarios (document OpenAPI). */
import { z } from 'zod';
import { ETATS_MISE_EN_OEUVRE_MESURE } from './pilotage.js';
import { TYPES_RESPONSABLE } from './responsables.js';

/** Échelon d'une cotation (gravité ou vraisemblance) : libellé de l'échelle de l'étude, rang de 1 à 4 s'il est connu. */
export const EchelonScenario = z.object({ libelle: z.string(), rang: z.number().int().nullable() });
export type EchelonScenario = z.infer<typeof EchelonScenario>;

/** Niveau de risque enregistré (méthode publiée) : libellé, couleur de la méthode, rang dans l'échelle (0 = le plus
    faible) et nombre de niveaux de l'échelle. */
export const NiveauScenario = z.object({
  libelle: z.string(),
  couleur: z.string(),
  rang: z.number().int().nullable(),
  niveaux: z.number().int(),
});
export type NiveauScenario = z.infer<typeof NiveauScenario>;

export const MesureScenario = z.object({
  ref: z.string(),
  id: z.uuid(),
  nom: z.string(),
  etat: z.enum(['', ...ETATS_MISE_EN_OEUVRE_MESURE]),
  dueAt: z.string(),
  /** Porteur désigné, libellé résolu (personne, groupe ou fonction) ; simple affichage. */
  porteur: z.object({ type: z.enum(TYPES_RESPONSABLE), libelle: z.string() }).nullable(),
  /** Actions liées lisibles par le lecteur : repli de l'échéance (« d'après l'action »). */
  actions: z.array(z.object({ id: z.uuid(), nom: z.string(), dueAt: z.string().nullable(), ouverte: z.boolean() })),
});
export type MesureScenario = z.infer<typeof MesureScenario>;

export const LigneScenario = z.object({
  /** Identifiant de la fiche affichée : scénario opérationnel, ou scénario stratégique sans scénario opérationnel. */
  id: z.uuid(),
  type: z.enum(['operationnel', 'strategique']),
  nom: z.string(),
  strategiqueId: z.uuid().nullable(),
  source: z.object({ nom: z.string(), objectif: z.string() }).nullable(),
  partiesPrenantes: z.array(z.string()),
  biensSupports: z.array(z.string()),
  evenements: z.array(
    z.object({
      nom: z.string(),
      valeurMetier: z.string().nullable(),
      gravite: EchelonScenario.nullable(),
      consequences: z.string(),
    }),
  ),
  gravite: EchelonScenario.nullable(),
  vraisemblance: EchelonScenario.nullable(),
  risques: z.array(
    z.object({
      id: z.uuid(),
      nom: z.string(),
      code: z.string(),
      brut: NiveauScenario.nullable(),
      residuel: NiveauScenario.nullable(),
    }),
  ),
  /** Les quatre phases du mode opératoire, dans l'ordre ; `libelle` vide pour une phase non décrite. `mesures` : références
      des mesures de prévention lisibles, dans l'ordre de la fiche. */
  etapes: z.array(
    z.object({
      phase: z.enum(['know', 'enter', 'find', 'exploit']),
      libelle: z.string(),
      mesures: z.array(z.string()),
    }),
  ),
  protection: z.array(z.string()),
  /** Séquence d'attaque en texte libre (scénario opérationnel). */
  sequence: z.string(),
});
export type LigneScenario = z.infer<typeof LigneScenario>;

export const ScenariosEtudeOut = z.object({
  etude: z.object({
    id: z.uuid(),
    nom: z.string(),
    assessedAt: z.string(),
    reviewAt: z.string(),
  }),
  lignes: z.array(LigneScenario),
  /** Mesures lisibles citées par les lignes, par référence (« object:<id> »). */
  mesures: z.record(z.string(), MesureScenario),
  /** Vrai quand la lecture a atteint sa borne (2 000 fiches de l'étude). */
  tronque: z.boolean(),
});
export type ScenariosEtudeOut = z.infer<typeof ScenariosEtudeOut>;
