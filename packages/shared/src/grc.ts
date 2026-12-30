import { z } from 'zod';
import { TYPES_PERIMETRE } from './hierarchie-perimetres.js';
import type { Module } from './permissions.js';
import { ResponsableRef } from './responsables.js';
export const GRC_KINDS = [
  'framework',
  'requirement',
  'measure',
  'risk',
  'risk_source',
  'feared_event',
  'business_asset',
  'process',
  'support_asset',
  'strategic_scenario',
  'operational_scenario',
  'treatment',
  'action',
  'task_series',
  'control',
  'evidence',
  'audit',
  'incident',
  'nonconformity',
  'objective',
  'indicator',
  'soa',
  'context',
  'stakeholder',
  'swot',
  'governance',
  'management_review',
  'journey',
  'continuity_plan',
  'continuity_exercise',
  'risk_study',
  'sr_ov',
  'ecosystem_party',
] as const;
export type GrcKind = (typeof GRC_KINDS)[number];
export const GRC_MODULES: Record<GrcKind, Module> = {
  framework: 'conformite',
  requirement: 'audit',
  measure: 'audit',
  risk: 'pilotage',
  risk_source: 'pilotage',
  feared_event: 'pilotage',
  business_asset: 'pilotage',
  process: 'pilotage',
  support_asset: 'pilotage',
  strategic_scenario: 'pilotage',
  operational_scenario: 'pilotage',
  treatment: 'pilotage',
  action: 'ecarts',
  task_series: 'ecarts',
  control: 'pilotage',
  evidence: 'documents',
  audit: 'plan_audit',
  incident: 'incidents',
  nonconformity: 'ecarts',
  objective: 'pilotage',
  indicator: 'pilotage',
  soa: 'pilotage',
  context: 'pilotage',
  stakeholder: 'pilotage',
  swot: 'pilotage',
  governance: 'pilotage',
  management_review: 'pilotage',
  journey: 'pilotage',
  continuity_plan: 'incidents',
  continuity_exercise: 'incidents',
  risk_study: 'pilotage',
  sr_ov: 'pilotage',
  ecosystem_party: 'pilotage',
};
export const GRC_LABELS: Record<GrcKind, string> = {
  framework: 'Référentiel',
  requirement: 'Exigence',
  measure: 'Mesure',
  risk: 'Risque',
  risk_source: 'Source de risque',
  feared_event: 'Événement redouté',
  business_asset: 'Valeur métier',
  process: 'Processus',
  support_asset: 'Bien support',
  strategic_scenario: 'Scénario stratégique',
  operational_scenario: 'Scénario opérationnel',
  treatment: 'Traitement',
  action: 'Action',
  task_series: 'Tâche récurrente',
  control: 'Contrôle',
  evidence: 'Preuve',
  audit: 'Audit',
  incident: 'Incident',
  nonconformity: 'Non-conformité',
  objective: 'Objectif',
  indicator: 'Indicateur',
  soa: 'Déclaration d’applicabilité',
  context: 'Périmètre et contexte',
  stakeholder: 'Partie intéressée',
  swot: 'Analyse SWOT',
  governance: 'Responsabilité',
  management_review: 'Revue de direction',
  journey: 'Parcours guidé',
  continuity_plan: 'Plan de continuité ou de reprise',
  continuity_exercise: 'Exercice et retour d’expérience',
  risk_study: 'Étude EBIOS RM',
  sr_ov: 'Couple source de risque / objectif visé',
  ecosystem_party: 'Partie prenante de l’écosystème',
};
/** Libellé du bouton d'ajout d'une fiche, par type (décision du RSSI du 08/12/2026, « Au bout de la barre ») : verbe et
    objet, avec l'article accordé au genre du nom ; jamais « Ajouter » seul ni le libellé du type en minuscules collé au
    verbe (« Ajouter audit »). Les sigles gardent leurs capitales (SWOT, EBIOS RM). Le registre des audits dit « fiche
    d'audit » et celui des exercices « fiche d'exercice », pour se distinguer de la planification des mêmes pages. */
export const GRC_LIBELLES_AJOUT: Record<GrcKind, string> = {
  framework: 'Ajouter un référentiel',
  requirement: 'Ajouter une exigence',
  measure: 'Ajouter une mesure',
  risk: 'Ajouter un risque',
  risk_source: 'Ajouter une source de risque',
  feared_event: 'Ajouter un événement redouté',
  business_asset: 'Ajouter une valeur métier',
  process: 'Ajouter un processus',
  support_asset: 'Ajouter un bien support',
  strategic_scenario: 'Ajouter un scénario stratégique',
  operational_scenario: 'Ajouter un scénario opérationnel',
  treatment: 'Ajouter un traitement',
  action: 'Ajouter une action',
  task_series: 'Ajouter une tâche récurrente',
  control: 'Ajouter un contrôle',
  evidence: 'Ajouter une preuve',
  audit: 'Ajouter une fiche d’audit',
  incident: 'Ajouter un incident',
  nonconformity: 'Ajouter un constat',
  objective: 'Ajouter un objectif',
  indicator: 'Ajouter un indicateur',
  soa: 'Ajouter une déclaration d’applicabilité',
  context: 'Ajouter une fiche de contexte',
  stakeholder: 'Ajouter une partie intéressée',
  swot: 'Ajouter une analyse SWOT',
  governance: 'Ajouter une responsabilité',
  management_review: 'Ajouter une revue de direction',
  journey: 'Démarrer mon parcours',
  continuity_plan: 'Ajouter un plan de continuité ou de reprise',
  continuity_exercise: 'Ajouter une fiche d’exercice',
  risk_study: 'Ajouter une étude EBIOS RM',
  sr_ov: 'Ajouter un couple source de risque / objectif visé',
  ecosystem_party: 'Ajouter une partie prenante de l’écosystème',
};
export const GrcKey = z
  .string()
  .regex(/^[a-z][a-z0-9_]{0,63}$/)
  .refine((k) => !['constructor', 'prototype', '__proto__'].includes(k));
const label = z.string().trim().min(1).max(200);
export const GrcRef = z
  .string()
  .max(300)
  .regex(
    /^(object:[0-9a-f-]{36}|legacy:[a-z_]+:[^\p{Cc}]{1,200}|document:[0-9a-f-]{36}:[1-9][0-9]{0,8}|requirement:[0-9a-f-]{36}:[1-9][0-9]{0,8}:[^\p{Cc}]{1,120})$/u,
  )
  .superRefine((ref, c) => {
    if (['object', 'document', 'requirement'].includes(ref.split(':')[0]!)) {
      if (!z.uuid().safeParse(ref.split(':')[1]).success)
        c.addIssue({ code: 'custom', message: 'UUID de référence invalide.' });
    }
  });
export const GrcObjectBody = z
  .object({
    kind: z.enum(GRC_KINDS),
    name: label,
    data: z.record(z.string().max(100), z.unknown()).default({}),
    /** Registre d'accueil (actions, écarts, séries) ; à défaut, le registre par défaut du périmètre. */
    registreId: z.uuid().optional(),
  })
  .strict();
export type GrcObjectBody = z.infer<typeof GrcObjectBody>;
export interface GrcObject {
  id: string;
  smsiId: string;
  kind: GrcKind;
  name: string;
  data: Record<string, unknown>;
  version: number;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  legacyKey: string | null;
  legacyId: string | null;
  archived: boolean;
  /** Registre qui contient l'élément (actions, écarts, séries) ; null pour les autres types d'objets. */
  registreId?: string | null;
  /** Repère enregistré d'un scénario EBIOS RM dans son étude (ADR 0122) : attribué par le serveur, jamais réutilisé ni
      modifiable par le client ; null pour les autres types d'objets ou un scénario jamais rattaché à une étude. */
  repere?: number | null;
}
/** Types d'objets qui reçoivent un repère enregistré dans leur étude (ADR 0122), chacun avec sa propre suite. */
export const TYPES_REPERE = ['strategic_scenario', 'operational_scenario'] as const satisfies readonly GrcKind[];
export type TypeRepere = (typeof TYPES_REPERE)[number];
export const estTypeRepere = (kind: string): kind is TypeRepere => (TYPES_REPERE as readonly string[]).includes(kind);
/** Natures proposées à la création d'un périmètre : de simples suggestions, la nature reste un libellé libre. */
export const NATURES_PERIMETRE = ['SMSI', 'SMQ', 'SMI'] as const;
const natureLibelle = z.string().trim().max(60);
/** Identifiant d'une fiche du registre des fournisseurs (identifiant historique, par exemple SUP-001). */
const ficheFournisseur = z.string().trim().min(1).max(200);
const fuseau = z
  .string()
  .max(100)
  .refine((v) => {
    try {
      new Intl.DateTimeFormat('fr', { timeZone: v });
      return true;
    } catch {
      return false;
    }
  }, 'Fuseau inconnu.');
export const SmsiCreate = z
  .object({
    name: label,
    scope: z.string().max(5000),
    nature: natureLibelle.default(''),
    parentId: z.uuid().nullable().default(null),
    /** Organisation ou fournisseur (amendement de l'ADR 0039). */
    entityKind: z.enum(TYPES_PERIMETRE).default('organisation'),
    /** Fiche du registre des fournisseurs reliée (type fournisseur seulement). */
    supplierId: ficheFournisseur.nullable().default(null),
    inheritFrameworks: z.boolean().default(false),
    visibility: z.literal('restricted').default('restricted'),
    timezone: fuseau,
  })
  .strict();
/** Modification d'un périmètre : nom, texte du périmètre, fuseau, place dans l'arbre, type et fiche fournisseur reliée
    (version attendue en If-Match). */
export const SmsiUpdate = z
  .object({
    name: label,
    scope: z.string().max(5000),
    /** Absente : inchangée. L'écran ne la propose plus (01/11/2026) ; la valeur enregistrée est conservée. */
    nature: natureLibelle.optional(),
    timezone: fuseau,
    /** Absents : inchangés. `parentId: null` détache le périmètre de son parent. */
    parentId: z.uuid().nullable().optional(),
    entityKind: z.enum(TYPES_PERIMETRE).optional(),
    /** Absente : inchangée (retirée si le périmètre devient une organisation). `null` délie la fiche. */
    supplierId: ficheFournisseur.nullable().optional(),
    inheritFrameworks: z.boolean().optional(),
    /** Nom changé : renommer aussi les copies de référentiels du périmètre qui portent « (PRIVE - <ancien nom>) »
        (ADR 0082, décision du RSSI du 05/11/2026). Absent ou faux : leurs noms restent inchangés. */
    renommerCopies: z.boolean().optional(),
    confirm: z.literal('ENREGISTRER'),
  })
  .strict();
export type SmsiUpdate = z.infer<typeof SmsiUpdate>;
export const SmsiMember = z.object({ userId: z.uuid(), write: z.boolean() }).strict();
export const OfficialSource = z
  .object({
    organisation: z.string().min(1).max(120),
    document: z.string().min(1).max(300),
    url: z.url().refine((x) => new URL(x).protocol === 'https:'),
    version: z.string().min(1).max(100),
    date: z.string().max(30),
    license: z.string().min(1).max(1000),
    verifiedAt: z.string().max(30),
    normative: z.boolean(),
    status: z.enum(['official_verified', 'licensed_import', 'organisation', 'unverified']),
  })
  .strict();
export const FrameworkDefinition = z
  .object({
    name: label,
    identifier: z.string().min(1).max(100),
    source: OfficialSource,
    /** Référentiel d'origine d'une ancienne copie de l'organisation (avant l'ADR 0082, la bibliothèque est désormais
        figée) ; la personnalisation se fait dans la copie propre à un périmètre. */
    derivedFrom: z
      .object({ identifier: z.string().min(1).max(100), name: label, version: z.number().int().positive() })
      .strict()
      .optional(),
    domains: z.array(z.object({ id: GrcKey, label }).strict()).max(1000),
    requirements: z
      .array(
        z
          .object({
            id: z.string().min(1).max(120),
            domain: GrcKey,
            title: label,
            description: z.string().max(20000),
            applicability: z.string().max(2000),
            measureRefs: z.array(GrcRef).max(100).default([]),
            /** Champs facultatifs des contrôles de l'organisation (kit IA, ADR 0055) ; absents des référentiels officiels. */
            auditQuestion: z.string().max(2000).optional(),
            expectedEvidence: z.string().max(2000).optional(),
            eligibleScopes: z
              .array(z.enum(['external', 'business']))
              .max(2)
              .optional(),
            priority: z.string().max(40).optional(),
            ownerFunction: z.string().max(200).optional(),
            reviewFrequency: z.string().max(100).optional(),
            themeIso42001: z.string().max(200).optional(),
          })
          .strict(),
      )
      .max(10000),
  })
  .strict()
  .superRefine((d, c) => {
    const domains = new Set(d.domains.map((x) => x.id));
    if (domains.size !== d.domains.length || new Set(d.requirements.map((x) => x.id)).size !== d.requirements.length)
      c.addIssue({ code: 'custom', message: 'Domaines et exigences : identifiants uniques requis.' });
    if (d.requirements.some((r) => !domains.has(r.domain)))
      c.addIssue({ code: 'custom', message: 'Domaine d’exigence inconnu.' });
    if (d.source.normative && d.source.status === 'organisation')
      c.addIssue({ code: 'custom', message: 'Un choix organisationnel ne peut être présenté comme normatif.' });
  });
export type FrameworkDefinition = z.infer<typeof FrameworkDefinition>;
/** Définition d'un référentiel de la bibliothèque (ADR 0031) : celle d'un périmètre, sans lien vers des mesures. Un lien
    entre une exigence et une mesure est une donnée de périmètre : il ne figure jamais dans la bibliothèque. */
export const LibraryFrameworkDefinition = FrameworkDefinition.superRefine((d, c) => {
  if (d.requirements.some((r) => r.measureRefs.length))
    c.addIssue({
      code: 'custom',
      message:
        'Une exigence de la bibliothèque ne porte aucun lien vers une mesure : ces liens sont propres à un périmètre.',
    });
});
export type LibraryFrameworkDefinition = z.infer<typeof LibraryFrameworkDefinition>;
/** Nom donné à la copie d'un référentiel attribuée à un périmètre (ADR 0082, décision du RSSI du 05/11/2026) :
    « <référentiel> (PRIVE - <périmètre>) ». Le nom du périmètre est limité à 100 caractères et celui du référentiel
    raccourci pour tenir dans les 200 caractères d'un libellé. La migration 052 applique la même règle en SQL. */
export function nomCopiePerimetre(nomReferentiel: string, nomPerimetre: string): string {
  const suffixe = ` (PRIVE - ${nomPerimetre.trim().slice(0, 100)})`;
  return nomReferentiel.trim().slice(0, 200 - suffixe.length) + suffixe;
}
/** Nouveau nom d'une copie quand son périmètre est renommé : seulement si elle porte encore le suffixe
    « (PRIVE - <ancien nom>) » donné à l'attribution ; `null` pour une copie renommée à la main (elle garde son nom). */
export function renommerCopiePerimetre(
  nomCopie: string,
  ancienPerimetre: string,
  nouveauPerimetre: string,
): string | null {
  const ancien = ` (PRIVE - ${ancienPerimetre.trim().slice(0, 100)})`;
  if (!nomCopie.endsWith(ancien)) return null;
  const nom = nomCopiePerimetre(nomCopie.slice(0, -ancien.length), nouveauPerimetre);
  return nom === nomCopie ? null : nom;
}
/** Ajout ou modification d'une exigence dans la copie d'un périmètre (ADR 0082) : domaine existant, ou nouveau domaine
    par son libellé ; `expectedVersion` : version courante de la copie. */
export const LibraryRequirementBody = z
  .object({
    expectedVersion: z.number().int().positive(),
    domain: GrcKey.optional(),
    newDomainLabel: label.optional(),
    id: z.string().trim().min(1).max(120),
    title: label,
    description: z.string().max(20000).default(''),
    applicability: z.string().max(2000).default(''),
  })
  .strict()
  .refine((b) => !!b.domain !== !!b.newDomainLabel, 'Indiquez un domaine existant ou le libellé d’un nouveau domaine.');
export type LibraryRequirementBody = z.infer<typeof LibraryRequirementBody>;

export const Recurrence = z
  .object({
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    timezone: z
      .string()
      .max(100)
      .refine((v) => {
        try {
          new Intl.DateTimeFormat('fr', { timeZone: v });
          return true;
        } catch {
          return false;
        }
      }, 'Fuseau inconnu.'),
    unit: z.enum(['day', 'week', 'month', 'year']),
    interval: z.number().int().min(1).max(365),
    until: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    count: z.number().int().min(1).max(100000).nullable(),
    reminderDays: z.number().int().min(0).max(365),
    active: z.boolean(),
    /** Fenêtre de réalisation d'une occurrence autour de son échéance : ouverte `openDays` jours avant, fermée `closeDays`
        jours après. Sans fenêtre, une occurrence reste ouverte tant qu'elle n'est pas validée. */
    window: z
      .object({ openDays: z.number().int().min(0).max(365), closeDays: z.number().int().min(0).max(365) })
      .strict()
      .nullable()
      .optional(),
    /** Jours exclus : une échéance qui tombe un jour exclu (date précise ou jour de la semaine, 0 = dimanche) est reportée
        au prochain jour disponible ; deux échéances reportées sur le même jour n'en font qu'une. */
    excludedDays: z
      .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
      .max(1000)
      .optional(),
    excludedWeekdays: z.array(z.number().int().min(0).max(6)).max(6).optional(),
  })
  .strict()
  .superRefine((r, c) => {
    if (!validDate(r.start) || (r.until && (!validDate(r.until) || r.until < r.start)))
      c.addIssue({ code: 'custom', message: 'Dates réelles et fin postérieure au début requises.' });
    if (r.excludedDays?.some((d) => !validDate(d)))
      c.addIssue({ code: 'custom', path: ['excludedDays'], message: 'Jours exclus : dates réelles requises.' });
    if (r.excludedDays && new Set(r.excludedDays).size !== r.excludedDays.length)
      c.addIssue({
        code: 'custom',
        path: ['excludedDays'],
        message: 'Jours exclus : un jour ne peut figurer deux fois.',
      });
    if (r.excludedWeekdays && new Set(r.excludedWeekdays).size !== r.excludedWeekdays.length)
      c.addIssue({ code: 'custom', path: ['excludedWeekdays'], message: 'Jours de la semaine exclus en double.' });
  });
export type Recurrence = z.infer<typeof Recurrence>;
export function validDate(s: string) {
  const d = new Date(s + 'T12:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
/** Nombre maximal de tâches d'une action (ADR 0111) : au-delà, la fiche est refusée (422). */
export const TACHES_ACTION_MAX = 50;
/** Tâche d'une action (ADR 0111) : intitulé d'une ligne (caractères de contrôle et espaces superflus retirés), case
    « faite », responsable affiché (simple affichage : il n'ouvre l'action à personne), échéance AAAA-MM-JJ. */
export const TacheAction = z
  .object({
    id: z.uuid(),
    intitule: z
      .string()
      .max(2000)
      .transform((s) =>
        s
          // eslint-disable-next-line no-control-regex
          .replace(/[\u0000-\u001f\u007f]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim(),
      )
      .pipe(z.string().min(1, 'Intitulé de tâche vide.').max(200, 'Intitulé de tâche limité à 200 caractères.')),
    faite: z.boolean(),
    responsable: ResponsableRef.nullable().optional(),
    echeance: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Échéance de tâche attendue au format AAAA-MM-JJ.')
      .refine(validDate, 'Échéance de tâche : date inexistante.')
      .nullable(),
  })
  .strict();
export type TacheAction = z.infer<typeof TacheAction>;
export const TaskData = z
  .object({
    description: z.string().max(10000),
    status: GrcKey,
    ownerId: z.uuid().nullable(),
    /** Responsable typé (personne, groupe ou fonction) ; pour une personne, `ownerId` en reprend l'identifiant. */
    responsable: ResponsableRef.nullable().optional(),
    startAt: z.iso.datetime().nullable(),
    dueAt: z.iso.datetime().nullable(),
    priority: z.enum(['low', 'normal', 'high', 'urgent']),
    category: GrcKey,
    justification: z.string().max(10000),
    reminderDays: z.number().int().min(0).max(365),
    dependencies: z.array(z.uuid()).max(100),
    seriesId: z.uuid().optional(),
    occurrenceKey: z.string().max(200).optional(),
    /** Tâches de l'action (ADR 0111) ; absent : aucune tâche. Cochées toutes, elles ne terminent pas l'action. */
    taches: z
      .array(TacheAction)
      .max(TACHES_ACTION_MAX, `Une action compte au plus ${TACHES_ACTION_MAX} tâches.`)
      .optional(),
  })
  .strict()
  .superRefine((v, c) => {
    if (v.startAt && v.dueAt && v.startAt > v.dueAt)
      c.addIssue({ code: 'custom', message: 'Le début doit précéder l’échéance.' });
    if (v.taches && new Set(v.taches.map((t) => t.id)).size !== v.taches.length)
      c.addIssue({ code: 'custom', path: ['taches'], message: 'Identifiants de tâches dupliqués.' });
  });

/** Avancement d'une action selon ses tâches (ADR 0111) : nombre faites, total et pourcentage arrondi ; null sans tâche. */
export function avancementTaches(taches: readonly { faite: boolean }[] | undefined | null) {
  if (!taches?.length) return null;
  const faites = taches.filter((t) => t.faite).length;
  return { faites, total: taches.length, pourcentage: Math.round((faites / taches.length) * 100) };
}
export type TaskData = z.infer<typeof TaskData>;
/** Nombre maximal de métriques associées à une tâche récurrente (ADR 0123). */
export const METRIQUES_SERIE_MAX = 20;
export const SeriesData = z
  .object({
    description: z.string().max(10000),
    ownerId: z.uuid().nullable(),
    responsable: ResponsableRef.nullable().optional(),
    category: GrcKey,
    priority: z.enum(['low', 'normal', 'high', 'urgent']),
    recurrence: Recurrence,
    refs: z.array(GrcRef).max(100),
    /** Métriques (indicateurs du périmètre) à renseigner quand une occurrence est déclarée réalisée (ADR 0123). */
    indicateurs: z
      .array(z.string().trim().min(1).max(60))
      .max(METRIQUES_SERIE_MAX, `Une tâche récurrente compte au plus ${METRIQUES_SERIE_MAX} métriques.`)
      .refine((v) => new Set(v).size === v.length, 'Métriques dupliquées.')
      .optional(),
  })
  .strict();
export type SeriesData = z.infer<typeof SeriesData>;
export const RiskData = z
  .object({
    description: z.string().max(10000),
    code: z.string().max(100),
    ownerId: z.uuid().nullable(),
    methodId: z.uuid(),
    methodVersion: z.number().int().positive(),
    domain: z.string().max(120),
    entity: z.string().max(200),
    scope: z.string().max(2000),
    strategy: z.enum(['reduce', 'accept', 'transfer', 'avoid', 'treated']),
    acceptanceReason: z.string().max(5000),
    reviewAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    // Processus ISO/IEC 27005 et filiation EBIOS RM (lot U3) : champs facultatifs, absents des fiches antérieures.
    studyRef: GrcRef.nullable().optional(),
    scenarioRef: GrcRef.nullable().optional(),
    assetRefs: z.array(GrcRef).max(100).optional(),
    threat: z.string().max(10000).optional(),
    vulnerability: z.string().max(10000).optional(),
    consequences: z.string().max(10000).optional(),
    stages: z.record(
      GrcKey,
      z
        .object({
          status: z.enum(['draft', 'reviewed', 'validated']),
          values: z.record(
            GrcKey,
            z.union([z.string().max(10000), z.number().finite(), z.boolean(), z.array(GrcRef).max(100)]),
          ),
          comment: z.string().max(5000),
        })
        .strict(),
    ),
  })
  .strict()
  .superRefine((v, c) => {
    if (v.strategy === 'accept' && v.acceptanceReason.trim().length < 10)
      c.addIssue({ code: 'custom', message: 'Une acceptation doit être justifiée.' });
  });
export type RiskData = z.infer<typeof RiskData>;
export const LinkBody = z
  .object({
    target: GrcRef,
    type: z.enum([
      'related_to',
      'supports',
      'impacts',
      'applies_to',
      'depends_on',
      'implements',
      'demonstrates',
      'treats',
    ]),
    note: z.string().max(2000),
  })
  .strict();
export const FrameworkImport = z.object({ definition: FrameworkDefinition }).strict();

/** Champs de liaison typés des risques (lot U3) : leurs références sont résolues et contrôlées comme « refs ». */
export const CHAMPS_REF_RISQUES = [
  'studyRef',
  'scopeRefs',
  'processRefs',
  'businessAssetRefs',
  'businessAssetRef',
  'sourceRef',
  'fearedEventRefs',
  'partyRefs',
  'srOvRef',
  'strategicScenarioRef',
  'supportAssetRefs',
  'riskRefs',
  'measureRefs',
  'scenarioRef',
  'assetRefs',
  'auditRef',
  'recidiveRef',
  // Mode opératoire structuré d'un scénario opérationnel (ADR 0118).
  'knowSupplierRef',
  'enterSupplierRef',
  'findSupplierRef',
  'exploitSupplierRef',
  'knowMeasureRefs',
  'enterMeasureRefs',
  'findMeasureRefs',
  'exploitMeasureRefs',
  'protectionMeasureRefs',
];

export function grcReferences(data: Record<string, unknown>): string[] {
  const pilotage = data.pilotage && typeof data.pilotage === 'object' ? (data.pilotage as Record<string, unknown>) : {};
  const historic =
    !Array.isArray(pilotage.refs) && data.links && typeof data.links === 'object' && !Array.isArray(data.links)
      ? Object.entries(data.links).flatMap(([key, ids]) =>
          ['items', 'findings', 'plans', 'recurring', 'indicators', 'suppliers'].includes(key) && Array.isArray(ids)
            ? ids.filter((id) => typeof id === 'string').map((id) => `legacy:${key}:${id}`)
            : [],
        )
      : [];
  const stages =
    data.stages && typeof data.stages === 'object'
      ? Object.values(data.stages as Record<string, { values?: Record<string, unknown> }>)
      : [];
  // Champs de liaison typés des risques (lot U3, RISK_REF_KINDS) et socle d'une étude EBIOS RM.
  const typees = Object.entries(data).flatMap(([key, v]) =>
    CHAMPS_REF_RISQUES.includes(key) ? (typeof v === 'string' ? [v] : Array.isArray(v) ? v : []) : [],
  );
  const socle = Array.isArray(data.baseline)
    ? data.baseline.flatMap((b) =>
        b && typeof b === 'object' && Array.isArray((b as Record<string, unknown>).requirementRefs)
          ? ((b as Record<string, unknown>).requirementRefs as unknown[])
          : [],
      )
    : [];
  return [
    ...(Array.isArray(data.refs) ? data.refs : []),
    ...(Array.isArray(data.documentRefs) ? data.documentRefs : []),
    ...typees,
    ...socle,
    ...(Array.isArray(pilotage.refs) ? pilotage.refs : []),
    ...(Array.isArray(pilotage.documentRefs) ? pilotage.documentRefs : []),
    ...historic,
    ...stages.flatMap((stage) => Object.values(stage.values ?? {}).flatMap((v) => (Array.isArray(v) ? v : []))),
  ].filter((ref): ref is string => GrcRef.safeParse(ref).success);
}
