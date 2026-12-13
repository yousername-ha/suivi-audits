import { z } from 'zod';
import { ENTREES_REVUE, SORTIES_REVUE, cleEntree } from './revue-direction.js';
import { GrcRef, validDate, type GrcKind } from './grc.js';
import { ResponsableRef } from './responsables.js';
import {
  ECHELLE_GRAVITE,
  ECHELLE_VRAISEMBLANCE,
  PHASES_MODE_OPERATOIRE,
  RISK_REF_KINDS,
  RISK_SCHEMAS,
  type CibleRef,
} from './risques.js';

/** Classification d'un écart : non-conformité majeure, mineure ou point sensible (point d'attention sans écart avéré). */
export const CLASSIFICATIONS_ECART = ['majeure', 'mineure', 'point_sensible'] as const;
export const ECART_CLASSIFICATION_LABELS: Record<(typeof CLASSIFICATIONS_ECART)[number], string> = {
  majeure: 'Non-conformité majeure',
  mineure: 'Non-conformité mineure',
  point_sensible: 'Point sensible',
};
/** Classification d'un constat : celle posée sur la fiche, sinon celle de l'outil de suivi historique (champ `type` :
    « NC maj », « NC min », « PS »). Absente (null) quand rien n'est renseigné. */
const CLASSIFICATION_HISTORIQUE: Record<string, (typeof CLASSIFICATIONS_ECART)[number]> = {
  'NC maj': 'majeure',
  'NC min': 'mineure',
  PS: 'point_sensible',
};
export function classificationEcart(data: Record<string, unknown>): (typeof CLASSIFICATIONS_ECART)[number] | null {
  const posee = CLASSIFICATIONS_ECART.find((c) => c === data.classification);
  if (posee) return posee;
  return typeof data.type === 'string' ? (CLASSIFICATION_HISTORIQUE[data.type] ?? null) : null;
}
/** Nature d'un constat au tableau de bord (style « Verre », 27/11/2026), mêmes regroupements que les types d'écarts ouverts
    de la synthèse : non-conformité majeure, mineure, point sensible (barre à part depuis le 28/11/2026), piste de progrès
    (opportunité d'amélioration), sinon observation (constat, remarque, écart non classé). */
export const NATURES_CONSTAT = ['majeure', 'mineure', 'point_sensible', 'observation', 'piste'] as const;
export type NatureConstat = (typeof NATURES_CONSTAT)[number];
export const LIBELLES_NATURE_CONSTAT: Record<NatureConstat, string> = {
  majeure: 'Non-conformités majeures',
  mineure: 'Non-conformités mineures',
  point_sensible: 'Points sensibles',
  observation: 'Observations',
  piste: 'Pistes de progrès',
};
export function natureConstat(data: Record<string, unknown>): NatureConstat {
  const c = classificationEcart(data);
  if (c) return c;
  return data.findingType === 'opportunity' || data.type === 'PP' ? 'piste' : 'observation';
}
const text = z.string().max(10000);
const date = z
  .string()
  .refine((s) => !s || validDate(s), 'Date invalide.')
  .default('');
const refs = z.array(GrcRef).max(100).default([]);
const common = z.object({ description: text.default(''), ownerId: z.uuid().nullable().default(null), refs });
export const ProofData = common
  .extend({
    category: z.string().max(64).default(''),
    source: text.default(''),
    validUntil: date,
    status: z.enum(['draft', 'review', 'validated', 'rejected']).default('draft'),
    documentRefs: z
      .array(GrcRef.refine((r) => r.startsWith('document:'), 'Version de document requise.'))
      .max(100)
      .default([]),
    justification: text.default(''),
  })
  .passthrough();
export const ControlData = common
  .extend({
    objective: text.default(''),
    scope: text.default(''),
    method: text.default(''),
    criteria: text.default(''),
    category: z.string().max(64).default(''),
    frequency: z.string().max(64).default(''),
    dueAt: date,
    status: z.enum(['draft', 'scheduled', 'active', 'paused']).default('draft'),
  })
  .passthrough();
export const ManagementReviewData = common
  .extend({
    heldAt: date,
    participants: text.default(''),
    inputs: text.default(''),
    decisions: text.default(''),
    followup: text.default(''),
    status: z.enum(['draft', 'review', 'validated']).default('draft'),
  })
  .passthrough();
export const ImprovementData = common
  .extend({
    origin: z.enum(['audit', 'risk', 'incident', 'measure', 'control', 'review', 'other']).default('other'),
    findingType: z.enum(['observation', 'nonconformity', 'opportunity']).default('nonconformity'),
    /** Classification d'un écart d'audit ; vide tant qu'elle n'est pas posée. */
    classification: z.enum(['', ...CLASSIFICATIONS_ECART]).default(''),
    /** Audit à l'origine du constat : certification (AFNOR) ou audit interne ; alimente le module Audit et le tableau de bord. */
    source: z.enum(['', 'AFNOR', 'Interne']).default(''),
    /** Audit dont le constat est issu et constat précédent d'une récidive (références typées, contrôlées par le serveur). */
    auditRef: GrcRef.nullable().optional(),
    recidiveRef: GrcRef.nullable().optional(),
    cause: text.default(''),
    priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
    dueAt: date,
    status: z.enum(['draft', 'open', 'progress', 'effectiveness', 'closed']).default('open'),
    effectiveness: z.enum(['pending', 'effective', 'ineffective']).default('pending'),
    effectivenessNote: text.default(''),
    closureNote: text.default(''),
    /** Motif écrit d'une clôture prononcée malgré des liens ouverts (décision 7 du 25/10/2026) ; vide sinon. */
    closureOpenLinksReason: text.default(''),
    closedAt: date,
  })
  .passthrough();
export const ContinuityData = common
  .extend({
    planType: z.enum(['pca', 'pra', 'pcra', 'activity']).default('pca'),
    scope: text.default(''),
    trigger: text.default(''),
    strategy: text.default(''),
    procedures: text.default(''),
    roles: text.default(''),
    workaround: text.default(''),
    returnToNormal: text.default(''),
    testedAt: date,
    reviewAt: date,
    status: z.enum(['draft', 'review', 'validated']).default('draft'),
    justification: text.default(''),
  })
  .passthrough();
export const ExerciseData = common
  .extend({
    plannedAt: date,
    performedAt: date,
    scenario: text.default(''),
    criteria: text.default(''),
    result: z.enum(['pending', 'success', 'partial', 'failure']).default('pending'),
    observations: text.default(''),
    lessons: text.default(''),
    improvements: text.default(''),
    status: z.enum(['planned', 'done']).default('planned'),
  })
  .passthrough();
export const JourneyData = common
  .extend({
    organisation: z.string().max(200).default(''),
    scope: text.default(''),
    goals: text.default(''),
    approach: z.enum(['quality', 'security', 'hds', 'integrated', 'custom']).default('integrated'),
    hdsActivities: text.default(''),
    hdsApplicability: text.default(''),
  })
  .passthrough();
/** État de mise en œuvre d'une mesure de sécurité (ADR 0118) ; vide tant qu'il n'est pas renseigné. */
export const ETATS_MISE_EN_OEUVRE_MESURE = ['in_place', 'in_progress', 'planned'] as const;
export type EtatMiseEnOeuvreMesure = (typeof ETATS_MISE_EN_OEUVRE_MESURE)[number];
export const ETAT_MISE_EN_OEUVRE_LABELS: Record<EtatMiseEnOeuvreMesure, string> = {
  in_place: 'En place',
  in_progress: 'En cours',
  planned: 'Prévue',
};
/** Mesure de sécurité (module Audit). Les champs déjà saisis sont conservés (`passthrough`) ; l'état de mise en œuvre,
    l'échéance et le porteur (ADR 0118) sont facultatifs. Le porteur est une personne (portée par `ownerId`), un groupe ou
    une fonction : un simple affichage, qui n'ouvre l'accès à la mesure à personne. */
export const MeasureData = common
  .extend({
    category: z.string().max(64).default(''),
    implementation: text.default(''),
    verification: text.default(''),
    implementationState: z.enum(['', ...ETATS_MISE_EN_OEUVRE_MESURE]).default(''),
    dueAt: date,
    responsable: ResponsableRef.nullable().optional(),
  })
  .passthrough();
export type MeasureData = z.infer<typeof MeasureData>;

/** Échéance affichée d'une mesure (ADR 0118, décision 5) : la sienne quand elle est saisie ; à défaut, la plus proche des
    actions liées encore ouvertes (la plus ancienne échéance, donc une échéance dépassée reste affichée), présentée
    « d'après l'action » ; rien n'est recopié dans la mesure. Les dates sont comparées au jour (AAAA-MM-JJ) ; une date
    illisible est ignorée. Null quand aucune échéance n'est connue. */
export function echeanceMesure(
  mesure: { dueAt?: unknown },
  actions: readonly { id: string; dueAt?: unknown; ouverte: boolean }[],
): { date: string; origine: 'mesure' } | { date: string; origine: 'action'; actionId: string } | null {
  const jour = (v: unknown) => (typeof v === 'string' && validDate(v.slice(0, 10)) ? v.slice(0, 10) : null);
  const propre = jour(mesure.dueAt);
  if (propre) return { date: propre, origine: 'mesure' };
  let retenue: { date: string; origine: 'action'; actionId: string } | null = null;
  for (const a of actions) {
    const d = a.ouverte ? jour(a.dueAt) : null;
    if (d && (!retenue || d < retenue.date || (d === retenue.date && a.id < retenue.actionId)))
      retenue = { date: d, origine: 'action', actionId: a.id };
  }
  return retenue;
}

export const PILOTAGE_SCHEMAS = {
  measure: MeasureData,
  evidence: ProofData,
  control: ControlData,
  management_review: ManagementReviewData,
  nonconformity: ImprovementData,
  continuity_plan: ContinuityData,
  continuity_exercise: ExerciseData,
  journey: JourneyData,
  ...RISK_SCHEMAS,
};
export type PilotageKind = keyof typeof PILOTAGE_SCHEMAS;
export const PilotageRecord = z
  .object({
    operation: z.enum([
      'proof_review',
      'control_execution',
      'effectiveness',
      'close',
      'reopen',
      'step_validation',
      'approval',
      'action_create',
      'risk_acceptance',
    ]),
    requestId: z.uuid(),
    note: z.string().trim().min(10).max(10000),
    date: z.string().refine(validDate, 'Date réelle requise.'),
    result: z.enum(['accepted', 'rejected', 'pass', 'partial', 'fail', 'effective', 'ineffective', 'completed']),
    refs,
    step: z.string().max(64).default(''),
    createFinding: z.boolean().default(false),
    createAction: z.boolean().default(false),
    /** Plan d'actions d'accueil de l'action générée ; exigé quand la fiche source appartient à un registre restreint. */
    registreId: z.uuid().nullable().optional(),
    /** Échéance d'une acceptation de risque (opération risk_acceptance). */
    until: z
      .string()
      .refine((s) => !s || validDate(s), 'Date invalide.')
      .default(''),
    /** Clôture (opération close) malgré des liens ouverts : motif écrit, tracé au journal. Vide : la clôture est refusée. */
    openLinksReason: z
      .string()
      .trim()
      .max(2000)
      .refine((s) => !s || s.length >= 15, 'Le motif écrit doit comporter au moins 15 caractères.')
      .default(''),
    confirm: z.literal('ENREGISTRER'),
  })
  .strict();
export type PilotageRecord = z.infer<typeof PilotageRecord>;

export const JOURNEY_STEPS = [
  {
    id: 'context',
    label: 'Comprendre l’organisation',
    why: 'Identifier les enjeux et les personnes concernées.',
    todo: 'Décrire l’organisation, les enjeux et les attentes.',
    kinds: ['context', 'stakeholder', 'swot'],
    legacy: ['scope', 'interested', 'swots'],
    href: 'contexte',
    actors: 'Direction et responsables métier',
    document: 'Contexte et attentes',
  },
  {
    id: 'scope',
    label: 'Définir le périmètre',
    why: 'Savoir quelles activités et quels services piloter.',
    todo: 'Définir les entités, activités, services, interfaces et exclusions justifiées.',
    kinds: ['context', 'process'],
    legacy: ['scope', 'processes'],
    href: 'contexte',
    actors: 'Direction et responsables de processus',
    document: 'Périmètre justifié',
  },
  {
    id: 'governance',
    label: 'Organiser les responsabilités',
    why: 'Attribuer les décisions, ressources et objectifs.',
    todo: 'Identifier les responsables et formaliser la politique et les objectifs.',
    kinds: ['governance', 'objective'],
    legacy: ['roles', 'objectives'],
    href: 'responsabilites',
    actors: 'Direction et pilotes de processus',
    document: 'Politique, responsabilités et objectifs',
  },
  {
    id: 'risks',
    label: 'Apprécier les risques',
    why: 'Prioriser les situations qui affectent vos objectifs.',
    todo: 'Choisir une méthode, apprécier les risques et enregistrer des décisions justifiées.',
    kinds: ['risk'],
    legacy: [],
    href: 'risques',
    actors: 'Pilotes métier et responsable des risques',
    document: 'Registre et décisions de risque',
  },
  {
    id: 'treatment',
    label: 'Organiser le traitement',
    why: 'Transformer les décisions en mesures et actions.',
    todo: 'Choisir les traitements, responsables et échéances puis suivre les actions.',
    kinds: ['treatment', 'action', 'measure'],
    legacy: ['items', 'plans', 'findings'],
    href: 'actions',
    actors: 'Responsables des mesures',
    document: 'Plan de traitement et d’actions',
  },
  {
    id: 'applicability',
    label: 'Justifier l’applicabilité',
    why: 'Expliquer les exigences retenues ou écartées.',
    todo: 'Relier les exigences publiées, l’applicabilité et les décisions ; utiliser la DdA pour la démarche SSI.',
    kinds: ['soa'],
    legacy: ['dda'],
    href: 'applicabilite',
    actors: 'Responsable de la démarche',
    document: 'Applicabilité et justifications',
  },
  {
    id: 'documents',
    label: 'Rassembler les documents',
    why: 'Conserver les politiques, procédures et justificatifs utiles.',
    todo: 'Réutiliser des documents existants et examiner leurs versions exactes.',
    kinds: ['evidence'],
    legacy: ['evidences'],
    href: 'preuves',
    actors: 'Responsables documentaires',
    document: 'Politiques, procédures et preuves',
  },
  {
    id: 'monitoring',
    label: 'Mesurer et contrôler',
    why: 'Vérifier le fonctionnement réel du dispositif.',
    todo: 'Suivre objectifs, indicateurs, mesures et contrôles.',
    kinds: ['control', 'indicator', 'objective'],
    legacy: ['indicators', 'objectives'],
    href: 'controles',
    actors: 'Pilotes de processus',
    document: 'Indicateurs et résultats de contrôle',
  },
  {
    id: 'audit',
    label: 'Préparer l’audit interne',
    why: 'Évaluer la démarche et identifier des améliorations.',
    todo: 'Préparer le périmètre, les constats et les preuves de l’audit.',
    kinds: ['audit'],
    legacy: ['plan'],
    href: 'audits',
    actors: 'Responsable des audits',
    document: 'Programme et constats d’audit',
  },
  {
    id: 'review',
    label: 'Conduire la revue de direction',
    why: 'Décider avec les résultats et les moyens disponibles.',
    todo: 'Examiner les indicateurs, risques, audits et décisions puis assigner les actions.',
    kinds: ['management_review'],
    legacy: ['reviews'],
    href: 'revues',
    actors: 'Direction',
    document: 'Compte rendu de revue',
  },
  {
    id: 'improvement',
    label: 'Vérifier les améliorations',
    why: 'S’assurer que les actions corrigent effectivement les problèmes.',
    todo: 'Analyser les causes, vérifier l’efficacité et clôturer avec une justification.',
    kinds: ['nonconformity'],
    legacy: ['findings'],
    href: 'amelioration',
    actors: 'Pilotes d’actions et direction',
    document: 'Constats, actions et vérifications d’efficacité',
  },
] as const;

export interface PilotageField {
  key: string;
  label: string;
  /** ref : une référence typée ; niveau : échelle à quatre niveaux (nombre de 1 à 4) ; multi : choix multiples ; ligne :
      texte d'une seule ligne ; responsable : personne (`ownerId`), groupe ou fonction (`responsable`). */
  type?:
    'text' | 'ligne' | 'date' | 'number' | 'select' | 'boolean' | 'refs' | 'ref' | 'niveau' | 'multi' | 'responsable';
  options?: { value: string; label: string }[];
  hint?: string;
  /** Cibles autorisées d'une référence typée (vérifiées aussi par le serveur). */
  cibles?: CibleRef[];
  /** Libellés des quatre niveaux d'une échelle. */
  echelle?: readonly string[];
  /** Groupe d'affichage : les champs consécutifs d'un même groupe sont présentés ensemble sous ce titre. */
  groupe?: string;
}
const field = (
  key: string,
  label: string,
  type: PilotageField['type'] = 'text',
  options?: PilotageField['options'],
): PilotageField => ({ key, label, type, options });
const status = (values: [string, string][]) =>
  field(
    'status',
    'État',
    'select',
    values.map(([value, label]) => ({ value, label })),
  );
const draftReview = status([
  ['draft', 'Brouillon'],
  ['review', 'À valider'],
]);
/** Champ de liaison typé (lot U3) : cibles tirées de RISK_REF_KINDS. */
const lien = (kind: GrcKind, key: string, label: string, hint?: string): PilotageField => ({
  key,
  label,
  type: key.endsWith('Refs') ? 'refs' : 'ref',
  cibles: RISK_REF_KINDS[kind]?.[key] ?? [],
  hint,
});
const niveauChamp = (key: string, label: string, echelle: readonly string[], hint?: string): PilotageField => ({
  key,
  label,
  type: 'niveau',
  echelle,
  hint,
});
const ECHELLE_CRITERE = ['1 — faible', '2 — moyen', '3 — fort', '4 — très fort'];
const etude = (kind: GrcKind) => lien(kind, 'studyRef', 'Étude EBIOS RM');
/** Mode opératoire structuré d'un scénario opérationnel (ADR 0118) : pour chaque phase, son libellé puis les mesures qui
    coupent le chemin à cette étape ; enfin les mesures de protection, qui jouent après l'événement redouté. */
const MODE_OPERATOIRE = 'Mode opératoire structuré';
const modeOperatoire: PilotageField[] = [
  ...PHASES_MODE_OPERATOIRE.flatMap((p): PilotageField[] => [
    { key: p.etape, label: `${p.numero} · ${p.label}`, type: 'ligne', hint: p.aide, groupe: MODE_OPERATOIRE },
    {
      ...lien('operational_scenario', p.mesures, `Mesures qui coupent l’étape « ${p.label} »`),
      groupe: MODE_OPERATOIRE,
    },
  ]),
  {
    ...lien(
      'operational_scenario',
      'protectionMeasureRefs',
      'Mesures de protection (après l’événement)',
      'Elles limitent les effets une fois l’événement redouté survenu.',
    ),
    groupe: MODE_OPERATOIRE,
  },
];
export const PILOTAGE_FIELDS: Partial<Record<GrcKind, PilotageField[]>> = {
  treatment: [
    etude('treatment'),
    field('strategy', 'Stratégie', 'select', [
      { value: 'reduce', label: 'Réduire' },
      { value: 'accept', label: 'Accepter' },
      { value: 'avoid', label: 'Éviter' },
      { value: 'transfer', label: 'Transférer' },
    ]),
    lien('treatment', 'riskRefs', 'Risques traités'),
    lien('treatment', 'measureRefs', 'Mesures de sécurité (mesures, DdA)'),
    field('expectedEffect', 'Effet attendu'),
    field('verification', 'Comment vérifier le traitement'),
    field('reviewAt', 'Prochaine revue', 'date'),
  ],
  risk_study: [
    field('objective', 'Objet de l’étude'),
    field('scope', 'Périmètre étudié'),
    lien('risk_study', 'scopeRefs', 'Processus, périmètre ou valeurs métier étudiés'),
    field('participants', 'Participants'),
    field('startAt', 'Début', 'date'),
    field('endAt', 'Fin prévue', 'date'),
    field('assessedAt', 'Évaluée le', 'date'),
    field('reviewAt', 'Prochaine revue', 'date'),
  ],
  risk_source: [
    etude('risk_source'),
    field('category', 'Catégorie (étatique, crime organisé, terroriste, activiste, interne…)'),
    field('motive', 'Motivations'),
    field('resources', 'Ressources et capacités'),
    field('targetObjective', 'Objectifs visés (description libre)'),
  ],
  sr_ov: [
    etude('sr_ov'),
    lien('sr_ov', 'sourceRef', 'Source de risque'),
    field('objective', 'Objectif visé'),
    niveauChamp('motivation', 'Motivation', ECHELLE_CRITERE),
    niveauChamp('resources', 'Ressources', ECHELLE_CRITERE),
    niveauChamp('activity', 'Activité', ECHELLE_CRITERE),
    field('retained', 'Couple retenu pour la suite de l’étude', 'boolean'),
    field('justification', 'Justification du choix'),
  ],
  ecosystem_party: [
    etude('ecosystem_party'),
    lien(
      'ecosystem_party',
      'supplierRef',
      'Fournisseur du registre',
      'Si la partie prenante est un fournisseur déjà enregistré, liez-le : une seule fiche, pas de ressaisie.',
    ),
    field('category', 'Catégorie (client, partenaire, prestataire…)'),
    niveauChamp('dependency', 'Dépendance', ECHELLE_CRITERE),
    niveauChamp('penetration', 'Pénétration', ECHELLE_CRITERE),
    niveauChamp('maturity', 'Maturité cyber', ECHELLE_CRITERE),
    niveauChamp('trust', 'Confiance', ECHELLE_CRITERE),
    field('measures', 'Mesures de sécurité sur l’écosystème'),
    lien('ecosystem_party', 'measureRefs', 'Mesures associées (références)'),
    field('dangerJustification', 'Justification de la dangerosité'),
  ],
  feared_event: [
    etude('feared_event'),
    lien('feared_event', 'businessAssetRef', 'Valeur métier'),
    field('impacts', 'Critères atteints', 'multi', [
      { value: 'D', label: 'Disponibilité' },
      { value: 'I', label: 'Intégrité' },
      { value: 'C', label: 'Confidentialité' },
      { value: 'P', label: 'Traçabilité (preuve)' },
      { value: 'autre', label: 'Autre' },
    ]),
    field('consequences', 'Conséquences (impacts sur l’organisation)'),
    niveauChamp('gravity', 'Gravité', ECHELLE_GRAVITE),
  ],
  business_asset: [
    etude('business_asset'),
    field('nature', 'Nature', 'select', [
      { value: '', label: 'Non précisée' },
      { value: 'process', label: 'Processus (activité)' },
      { value: 'information', label: 'Information' },
    ]),
    field('mission', 'Mission'),
    lien('business_asset', 'processRefs', 'Processus concernés'),
    field('entity', 'Entité'),
    field('scope', 'Périmètre'),
  ],
  support_asset: [
    etude('support_asset'),
    field('assetType', 'Type de bien support (système, réseau, personne, local…)'),
    lien('support_asset', 'businessAssetRefs', 'Valeurs métier soutenues'),
    field('location', 'Localisation'),
  ],
  strategic_scenario: [
    etude('strategic_scenario'),
    lien('strategic_scenario', 'srOvRef', 'Couple source de risque / objectif visé'),
    lien('strategic_scenario', 'fearedEventRefs', 'Événements redoutés'),
    lien('strategic_scenario', 'partyRefs', 'Parties prenantes du chemin d’attaque'),
    field('attackPath', 'Chemin d’attaque'),
    niveauChamp('gravity', 'Gravité', ECHELLE_GRAVITE, 'Proposée : la plus forte des événements redoutés liés.'),
  ],
  operational_scenario: [
    etude('operational_scenario'),
    lien('operational_scenario', 'strategicScenarioRef', 'Scénario stratégique'),
    lien('operational_scenario', 'supportAssetRefs', 'Biens supports visés'),
    field('attackSequence', 'Mode opératoire (séquence d’attaque)'),
    ...modeOperatoire,
    niveauChamp('likelihood', 'Vraisemblance', ECHELLE_VRAISEMBLANCE),
  ],
  context: [
    field('organisation', 'Organisation'),
    field('scope', 'Activités, entités et services concernés'),
    field('interfaces', 'Interfaces et dépendances'),
    field('issues', 'Enjeux internes et externes'),
    field('exclusions', 'Exclusions et justification'),
  ],
  stakeholder: [
    field('nature', 'Nature', 'select', [
      { value: 'Externe', label: 'Externe' },
      { value: 'Interne', label: 'Interne' },
    ]),
    field('category', 'Catégorie'),
    field('expectations', 'Besoins et attentes'),
    field('requirements', 'Exigences pertinentes'),
    field('addressed', 'Exigences traitées', 'select', [
      { value: '', label: 'Non renseigné' },
      { value: 'Oui', label: 'Oui' },
      { value: 'Partiel', label: 'Partiellement' },
      { value: 'Non', label: 'Non' },
    ]),
    field('treatment', 'Traitement dans le système de management'),
    field('reviewedAt', 'Dernière revue', 'date'),
    field('contact', 'Contact'),
  ],
  swot: [
    field('strengths', 'Forces'),
    field('weaknesses', 'Faiblesses'),
    field('opportunities', 'Opportunités'),
    field('threats', 'Menaces'),
  ],
  governance: [
    field('holder', 'Titulaire'),
    field('deputy', 'Suppléant'),
    field('email', 'Adresse de contact'),
    field('phone', 'Téléphone'),
    field('role', 'Rôle'),
    field('responsibilities', 'Responsabilités'),
    field('resources', 'Ressources et compétences'),
    field('commitment', 'Engagement et délégation'),
  ],
  management_review: [
    field('heldAt', 'Date de la revue', 'date'),
    field('participants', 'Participants'),
    field('inputs', 'Résultats, risques et indicateurs examinés'),
    ...ENTREES_REVUE.map((e) => field(cleEntree(e.id), `${e.titre} (${e.article})`)),
    ...SORTIES_REVUE.map((x) => field(x.cle, `${x.titre} (${x.article})`)),
    field('decisions', 'Décisions et moyens'),
    field('followup', 'Suivi des décisions'),
    draftReview,
  ],
  process: [field('mission', 'Mission'), field('entity', 'Entité'), field('scope', 'Périmètre')],
  objective: [field('target', 'Résultat attendu'), field('dueAt', 'Échéance', 'date')],
  indicator: [
    field('value', 'Valeur mesurée', 'number'),
    field('target', 'Cible', 'number'),
    field('unit', 'Unité'),
    field('measuredAt', 'Date de mesure', 'date'),
  ],
  soa: [
    field('applicable', 'Applicable', 'boolean'),
    field('examinee', 'Applicabilité examinée', 'boolean'),
    field('reason', 'Justification de l’applicabilité'),
    field('level', 'Niveau de mise en œuvre', 'select', [
      { value: '', label: 'Non renseigné' },
      { value: 'Total', label: 'Total' },
      { value: 'Partiel', label: 'Partiel' },
      { value: 'Insuffisant', label: 'Insuffisant' },
    ]),
    field('risk', 'Risques traités'),
    field('actions', 'Actions prévues'),
    field('docs', 'Documents et preuves'),
    field('comment', 'Commentaire'),
  ],
  measure: [
    field('implementation', 'Mise en œuvre'),
    field('verification', 'Vérification attendue'),
    field('implementationState', 'État', 'select', [
      { value: '', label: 'Non renseigné' },
      ...ETATS_MISE_EN_OEUVRE_MESURE.map((value) => ({ value, label: ETAT_MISE_EN_OEUVRE_LABELS[value] })),
    ]),
    field('dueAt', 'Échéance', 'date'),
    {
      key: 'responsable',
      label: 'Porteur',
      type: 'responsable',
      hint: 'Personne, groupe ou fonction. Simple affichage : la désignation n’ouvre l’accès à la mesure à personne.',
    },
  ],
  audit: [
    field('scope', 'Périmètre de l’audit'),
    field('plannedAt', 'Date prévue', 'date'),
    field('method', 'Méthode et programme'),
    field('criteria', 'Critères et référentiels'),
  ],
  evidence: [
    field('source', 'Origine et objet de la preuve'),
    field('validUntil', 'À revoir avant le', 'date'),
    field('documentRefs', 'Versions des documents à examiner', 'refs'),
    status([
      ['draft', 'À produire'],
      ['review', 'À examiner'],
    ]),
    field('justification', 'Justification'),
  ],
  control: [
    field('objective', 'Objectif du contrôle'),
    field('scope', 'Périmètre contrôlé'),
    field('method', 'Comment réaliser le contrôle'),
    field('criteria', 'Critères de réussite'),
    field('dueAt', 'Prochaine échéance', 'date'),
    status([
      ['draft', 'À préparer'],
      ['scheduled', 'Planifié'],
      ['active', 'En cours'],
      ['paused', 'Suspendu'],
    ]),
  ],
  nonconformity: [
    field('findingType', 'Nature du constat', 'select', [
      { value: 'observation', label: 'Constat' },
      { value: 'nonconformity', label: 'Écart / non-conformité' },
      { value: 'opportunity', label: 'Opportunité d’amélioration' },
    ]),
    field(
      'origin',
      'Origine',
      'select',
      ['audit', 'risk', 'incident', 'measure', 'control', 'review', 'other'].map((v, i) => ({
        value: v,
        label: ['Audit', 'Risque', 'Incident', 'Mesure', 'Contrôle', 'Revue de direction', 'Autre'][i]!,
      })),
    ),
    field('classification', 'Classification', 'select', [
      { value: '', label: 'Non classé' },
      ...CLASSIFICATIONS_ECART.map((value) => ({ value, label: ECART_CLASSIFICATION_LABELS[value] })),
    ]),
    // « Type d’audit » (critique Verre, constat F51, 11/12/2026) : l'ancien libellé « Audit à l’origine » doublait le
    // champ « Audit d’origine », juste après.
    field('source', 'Type d’audit', 'select', [
      { value: '', label: 'Non précisé' },
      { value: 'AFNOR', label: 'Audit de certification' },
      { value: 'Interne', label: 'Audit interne' },
    ]),
    lien('nonconformity', 'auditRef', 'Audit d’origine', 'Audit à l’origine du constat.'),
    lien('nonconformity', 'recidiveRef', 'Constat précédent (récidive)', 'Constat dont celui-ci est la récidive.'),
    field('cause', 'Analyse des causes'),
    field('dueAt', 'Échéance', 'date'),
    field('priority', 'Priorité', 'select', [
      { value: 'low', label: 'Faible' },
      { value: 'normal', label: 'Normale' },
      { value: 'high', label: 'Haute' },
      { value: 'urgent', label: 'Urgente' },
    ]),
    status([
      ['open', 'Ouvert'],
      ['progress', 'Actions en cours'],
      ['effectiveness', 'À vérifier'],
    ]),
  ],
  continuity_plan: [
    field('planType', 'Type de plan', 'select', [
      { value: 'pca', label: 'PCA — continuité d’activité' },
      { value: 'pra', label: 'PRA — reprise informatique' },
      { value: 'pcra', label: 'PCRA — cadre de continuité et reprise' },
      { value: 'activity', label: 'Plan propre à une activité' },
    ]),
    field('scope', 'Activités et services concernés'),
    field('trigger', 'Quand déclencher le plan'),
    field('strategy', 'Stratégie de continuité ou reprise'),
    field('procedures', 'Procédures et ordre des opérations'),
    field('roles', 'Rôles et contacts'),
    field('workaround', 'Solutions de contournement'),
    field('returnToNormal', 'Retour au fonctionnement normal'),
    field('reviewAt', 'Prochaine revue', 'date'),
    draftReview,
    field('justification', 'Justification'),
  ],
  continuity_exercise: [
    field('plannedAt', 'Date prévue', 'date'),
    field('performedAt', 'Date de réalisation', 'date'),
    field('scenario', 'Scénario testé'),
    field('criteria', 'Critères de réussite'),
    field('result', 'Résultat', 'select', [
      { value: 'pending', label: 'Non réalisé' },
      { value: 'success', label: 'Réussi' },
      { value: 'partial', label: 'Partiellement réussi' },
      { value: 'failure', label: 'Échec' },
    ]),
    field('observations', 'Observations'),
    field('lessons', 'Retour d’expérience'),
    field('improvements', 'Améliorations à suivre'),
    status([
      ['planned', 'Planifié'],
      ['done', 'Réalisé'],
    ]),
  ],
  journey: [
    field('organisation', 'Organisation'),
    field('scope', 'Périmètre de la démarche'),
    field('goals', 'Objectifs de la démarche'),
    field('approach', 'Démarche', 'select', [
      { value: 'quality', label: 'Qualité — SMQ' },
      { value: 'security', label: 'Sécurité — SMSI' },
      { value: 'hds', label: 'Hébergement de données de santé' },
      { value: 'integrated', label: 'Pilotage intégré, plusieurs référentiels' },
      { value: 'custom', label: 'Démarche personnalisée' },
    ]),
    field('hdsActivities', 'Activités HDS retenues, si concerné'),
    field('hdsApplicability', 'Justification du périmètre HDS, si concerné'),
  ],
};
