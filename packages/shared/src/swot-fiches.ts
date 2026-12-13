/* SWOT d'un processus construit depuis les fiches du registre (ADR 0116, décisions du RSSI du 29/11/2026). Lecture agrégée
   côté serveur, sans copie : chaque élément désigne sa fiche d'origine et s'y ouvre. Les lignes saisies à la main dans les
   analyses SWOT restent un complément, rendues après les éléments des fiches et marquées « saisi ».
   Forces : indicateurs atteints et objectifs atteints ; faiblesses : constats ouverts (non-conformités majeures, mineures,
   points sensibles) et indicateurs non atteints ; opportunités : pistes de progrès ouvertes, puis enjeux externes
   favorables ; menaces : risques, niveau le plus élevé d'abord, puis enjeux externes défavorables. Enjeux internes :
   favorables en forces, défavorables en faiblesses. Le sens d'un enjeu se règle dans le registre des enjeux du PESTEL
   (décisions du RSSI du 29/11/2026) ; un enjeu sans sens n'entre pas. */
import { z } from 'zod';
import { REF_ENJEU_ORIENTABLE } from './pestel.js';

/** Quadrants, dans l'ordre de la matrice : forces, faiblesses, opportunités, menaces. */
export const CLES_QUADRANT_SWOT = ['S', 'W', 'O', 'T'] as const;
export type CleQuadrantSwot = (typeof CLES_QUADRANT_SWOT)[number];
/** Champ édité de l'analyse pour chaque quadrant (les anciennes colonnes historiques portent la lettre). */
export const CHAMPS_QUADRANT_SWOT: Record<CleQuadrantSwot, 'strengths' | 'weaknesses' | 'opportunities' | 'threats'> = {
  S: 'strengths',
  W: 'weaknesses',
  O: 'opportunities',
  T: 'threats',
};

/** Origine d'un élément : une fiche du registre, ou une ligne saisie dans une analyse SWOT. */
export const SOURCES_ELEMENT_SWOT = ['indicateur', 'objectif', 'constat', 'risque', 'enjeu', 'saisi'] as const;
export type SourceElementSwot = (typeof SOURCES_ELEMENT_SWOT)[number];
export const LIBELLES_SOURCE_SWOT: Record<SourceElementSwot, string> = {
  indicateur: 'Indicateur',
  objectif: 'Objectif',
  constat: 'Constat',
  risque: 'Risque',
  enjeu: 'Enjeu',
  saisi: 'Saisi',
};

/** Processus dont on lit le SWOT : processus de l'outil de suivi ou fiche de processus du Pilotage. */
export const RefProcessusSwot = z
  .string()
  .max(80)
  .regex(/^(legacy:processes:[^\p{Cc}:]{1,60}|object:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/u);
export const SwotFichesQuery = z.object({ processus: RefProcessusSwot }).strict();

export const ElementSwot = z
  .object({
    quadrant: z.enum(CLES_QUADRANT_SWOT),
    source: z.enum(SOURCES_ELEMENT_SWOT),
    /** Référence de la fiche (`legacy:indicators:<id>`, `object:<uuid>`…) ; ligne saisie : `<analyse>:<quadrant>:<rang>`. */
    ref: z.string().max(400),
    intitule: z.string().max(10000),
    /** Détail court (état, niveau, classification) ; vide s'il n'y a rien à dire. */
    detail: z.string().max(300),
    /** Adresse de l'écran qui ouvre la fiche ; nulle pour une ligne saisie (l'analyse s'ouvre depuis la matrice). */
    lien: z.string().max(600).nullable(),
    /** Analyse SWOT d'une ligne saisie (`legacy:swots:<id>` ou `object:<uuid>`) ; nulle pour une fiche. */
    analyse: z.string().max(300).nullable(),
  })
  .strict();
export type ElementSwot = z.infer<typeof ElementSwot>;

export const SwotFiches = z
  .object({
    processus: z.object({ ref: RefProcessusSwot, nom: z.string().max(400) }).strict(),
    elements: z.array(ElementSwot),
    /** Vrai si une lecture a atteint sa borne : des fiches peuvent manquer. */
    tronque: z.boolean(),
  })
  .strict();
export type SwotFiches = z.infer<typeof SwotFiches>;

/** Synthèse du SWOT de chaque processus du périmètre, pour les repères du rail (décision du RSSI du 29/11/2026) : nombre
    d'éléments par quadrant (fiches et lignes saisies des analyses du processus), en une lecture groupée. */
export const SwotSynthese = z
  .object({
    processus: z.array(
      z
        .object({
          ref: RefProcessusSwot,
          quadrants: z
            .object({
              S: z.number().int().min(0),
              W: z.number().int().min(0),
              O: z.number().int().min(0),
              T: z.number().int().min(0),
            })
            .strict(),
        })
        .strict(),
    ),
    tronque: z.boolean(),
  })
  .strict();
export type SwotSynthese = z.infer<typeof SwotSynthese>;

/** Lignes d'un quadrant d'une analyse SWOT : une ligne par élément (texte saisi) ou les éléments d'une liste historique.
    Un champ édité vide ou effacé masque l'ancienne colonne : il ne réaffiche jamais une valeur retirée. */
export function lignesSwot(data: Record<string, unknown>, quadrant: CleQuadrantSwot): string[] {
  const champ = CHAMPS_QUADRANT_SWOT[quadrant];
  const value = data[champ] !== undefined ? data[champ] : data[quadrant];
  if (typeof value === 'string')
    return value
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
  if (!Array.isArray(value)) return [];
  return value.flatMap((x: unknown) => {
    const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
    const text = typeof x === 'string' ? x : o ? String(o.text ?? o.t ?? o.label ?? '') : '';
    return text.trim() ? [text] : [];
  });
}

/** Adresse qui ouvre la fiche d'un élément dans son écran habituel, dans le périmètre donné : indicateurs et objectifs de
    l'outil de suivi (`?fiche=<id>`), constats et risques du registre (`?ouvrir=<uuid>`), enjeu du contexte dans le registre
    des enjeux du PESTEL (`?enjeu=<référence>`). Nulle quand aucun écran ne s'ouvre sur la fiche (ligne saisie, référence
    d'un autre type). */
export function lienFicheSwot(perimetre: string, source: SourceElementSwot, ref: string): string | null {
  const q = (cle: string, id: string) => new URLSearchParams({ perimetre, [cle]: id }).toString();
  const historique = /^legacy:(indicators|objectives):([^\p{Cc}]{1,200})$/u.exec(ref);
  if (source === 'indicateur' && historique?.[1] === 'indicators')
    return `/pilotage/indicateurs?${q('fiche', historique[2]!)}`;
  if (source === 'objectif' && historique?.[1] === 'objectives')
    return `/pilotage/objectifs?${q('fiche', historique[2]!)}`;
  const objet = /^object:([0-9a-f-]{36})$/.exec(ref);
  if (objet && source === 'constat') return `/pilotage/amelioration?${q('ouvrir', objet[1]!)}`;
  if (objet && source === 'risque') return `/pilotage/risques?${q('ouvrir', objet[1]!)}`;
  if (source === 'enjeu' && REF_ENJEU_ORIENTABLE.test(ref)) return `/pilotage/pestel?${q('enjeu', ref)}`;
  return null;
}
