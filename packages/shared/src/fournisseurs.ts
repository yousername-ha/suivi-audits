/* Fournisseurs de l'organisation (ADR 0032, lot M4) : critères définis par l'organisme, évaluations immuables sans
   périmètre, rattachement à des périmètres. Aucune grille, aucun seuil, aucun critère n'est fourni. */
import { z } from 'zod';

/** Usages d'un critère, repris de l'ISO 9001:2015, 8.4.1 : sélection, évaluation, surveillance des performances, réévaluation. */
export const USAGES_CRITERE = ['selection', 'evaluation', 'surveillance', 'reevaluation'] as const;
export type UsageCritere = (typeof USAGES_CRITERE)[number];
export const USAGES_CRITERE_LIBELLES: Record<UsageCritere, string> = {
  selection: 'Sélection',
  evaluation: 'Évaluation',
  surveillance: 'Surveillance des performances',
  reevaluation: 'Réévaluation',
};
const EXIGENCE_BIBLIOTHEQUE = z
  .string()
  .regex(/^requirement:[0-9a-f-]{36}:[1-9][0-9]{0,8}:[^\p{Cc}]{1,120}$/u, 'Exigence de la bibliothèque attendue.');

const OUI_NON = z.enum(['', 'Oui', 'Non', 'N/A']);
const OUI_NON_COURS = z.enum(['', 'Oui', 'En cours', 'Non', 'N/A']);

export const SupplierBody = z
  .object({ name: z.string().trim().min(2).max(200), bastion: OUI_NON_COURS.optional() })
  .strict();
export type SupplierBody = z.infer<typeof SupplierBody>;

const jourFacultatif = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Date AAAA-MM-JJ attendue.');
/** Certificat d'un fournisseur (ISO 27001, HDS…), tel que l'outil de suivi le conserve. */
export const SupplierCertificate = z
  .object({
    type: z.string().trim().min(1).max(60),
    validUntil: jourFacultatif.default(''),
    received: jourFacultatif.default(''),
    scope: z.string().trim().max(500).default(''),
    location: z.string().trim().max(500).default(''),
  })
  .strict();
/** Contrôle périodique d'un fournisseur : fréquence en mois, dernier contrôle, résultat. */
export const SupplierControl = z
  .object({
    id: z.string().trim().min(1).max(60).optional(),
    t: z.string().trim().min(1).max(300),
    ref: z.string().trim().max(300).default(''),
    freq: z.number().int().min(1).max(120).default(12),
    last: jourFacultatif.default(''),
    result: z.enum(['', 'Conforme', 'Non conforme']).default(''),
    comment: z.string().trim().max(1000).default(''),
  })
  .strict();
/** Modification d'un fournisseur (champs de « Fournisseurs et applications »). Seuls les champs présents sont écrits. */
export const SupplierUpdateBody = z
  .object({
    name: z.string().trim().min(2).max(200),
    saas: z.boolean(),
    rattachement: z.string().trim().max(300),
    contact: z.string().trim().max(300),
    notes: z.string().trim().max(5000),
    sso: OUI_NON_COURS,
    mfa: OUI_NON_COURS,
    bastion: OUI_NON_COURS,
    critical: OUI_NON,
    hds: OUI_NON,
    certs: z.array(SupplierCertificate).max(50),
    controls: z.array(SupplierControl).max(100),
  })
  .partial()
  .strict()
  .refine((b) => Object.keys(b).length > 0, 'Aucune modification.');
export type SupplierUpdateBody = z.infer<typeof SupplierUpdateBody>;

export const SupplierCriterionBody = z
  .object({
    label: z.string().trim().min(3).max(200),
    description: z.string().trim().max(5000).default(''),
    purposes: z
      .array(z.enum(USAGES_CRITERE))
      .max(USAGES_CRITERE.length)
      .refine((v) => new Set(v).size === v.length, 'Usages en double.')
      .default([]),
    requirementRefs: z
      .array(EXIGENCE_BIBLIOTHEQUE)
      .max(50)
      .refine((v) => new Set(v).size === v.length, 'Exigences en double.')
      .default([]),
    reason: z.string().trim().min(5).max(2000),
  })
  .strict();
export type SupplierCriterionBody = z.infer<typeof SupplierCriterionBody>;

const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date au format AAAA-MM-JJ.');
export const SupplierEvaluationBody = z
  .object({
    evaluatedAt: DATE,
    conclusion: z.string().trim().max(5000).default(''),
    nextReviewAt: DATE.nullable().default(null),
    items: z
      .array(
        z
          .object({
            criterionId: z.uuid(),
            /** Oui, non ou non évalué (null) : ce n'est pas une échelle. */
            meets: z.boolean().nullable(),
            result: z.string().trim().max(2000).default(''),
          })
          .strict(),
      )
      .min(1)
      .max(100)
      .refine((v) => new Set(v.map((i) => i.criterionId)).size === v.length, 'Critère en double.'),
    confirm: z.literal('ENREGISTRER'),
  })
  .strict();
export type SupplierEvaluationBody = z.infer<typeof SupplierEvaluationBody>;

/** Suite donnée à une évaluation, dans un périmètre choisi (D11) : une action, ou une série de réévaluation. Aucune
    fréquence n'est proposée par défaut : la personne la choisit. */
export const SupplierFollowUpBody = z
  .object({
    smsi: z.uuid(),
    kind: z.enum(['action', 'task_series']),
    name: z.string().trim().min(3).max(200),
    note: z.string().trim().max(2000).default(''),
    dueAt: DATE.nullable().default(null),
    start: DATE.nullable().default(null),
    time: z
      .string()
      .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
      .default('09:00'),
    interval: z.number().int().min(1).max(365).nullable().default(null),
    unit: z.enum(['day', 'week', 'month', 'year']).nullable().default(null),
  })
  .strict()
  .superRefine((v, c) => {
    if (v.kind === 'task_series' && (!v.start || !v.interval || !v.unit))
      c.addIssue({
        code: 'custom',
        message: 'Une série exige une date de début, un intervalle et une unité.',
        path: ['interval'],
      });
  });
export type SupplierFollowUpBody = z.infer<typeof SupplierFollowUpBody>;

/** Identifiant d'un fournisseur du registre historique (le même que celui des évaluations). */
const ID_FOURNISSEUR = z.string().trim().min(1).max(200);
/** Rattachement en masse depuis un critère (ADR 0098) : fournisseurs à rattacher et à détacher, en une seule opération.
    Le client envoie l'écart avec ce qu'il a lu ; un rattachement déjà présent ou un détachement déjà fait est ignoré,
    ce qui évite d'écraser le travail d'une autre personne. */
export const SupplierCriterionLinksBody = z
  .object({
    attach: z
      .array(ID_FOURNISSEUR)
      .max(2000)
      .refine((v) => new Set(v).size === v.length, 'Fournisseur en double.')
      .default([]),
    detach: z
      .array(ID_FOURNISSEUR)
      .max(2000)
      .refine((v) => new Set(v).size === v.length, 'Fournisseur en double.')
      .default([]),
  })
  .strict()
  .superRefine((v, c) => {
    if (!v.attach.length && !v.detach.length)
      c.addIssue({ code: 'custom', message: 'Aucune modification.', path: ['attach'] });
    const retires = new Set(v.detach);
    if (v.attach.some((id) => retires.has(id)))
      c.addIssue({
        code: 'custom',
        message: 'Un fournisseur ne peut être rattaché et détaché à la fois.',
        path: ['detach'],
      });
  });
export type SupplierCriterionLinksBody = z.infer<typeof SupplierCriterionLinksBody>;

/** Réponse retenue pour un critère rattaché : celle de la plus récente évaluation du fournisseur qui l'a porté (oui, non,
    non évalué) ; `null` si le critère n'a jamais été évalué pour ce fournisseur. */
export interface ReponseCritereRattache {
  meets: boolean | null;
  evaluatedAt: string;
  evaluationId: string;
}
export interface CritereRattache {
  id: string;
  label: string;
  archived: boolean;
  answer: ReponseCritereRattache | null;
}
/** Décompte des critères rattachés : remplis (oui), non remplis (non), non évalués (jamais évalués ou « non évalué »).
    Ce n'est ni une note ni un seuil. */
export function resumeCriteresRattaches(criteres: readonly Pick<CritereRattache, 'answer'>[]) {
  const remplis = criteres.filter((k) => k.answer?.meets === true).length,
    non = criteres.filter((k) => k.answer?.meets === false).length;
  return { total: criteres.length, remplis, non, nonEvalues: criteres.length - remplis - non };
}
