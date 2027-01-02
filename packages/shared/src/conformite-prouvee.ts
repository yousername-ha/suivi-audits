/* « Conformité prouvée » (ADR 0128) : pour chaque exigence d'un référentiel et chaque périmètre, ce qui est déclaré, ce qu'une
   mesure en place couvre et ce qu'une preuve encore valable démontre. Règles pures, partagées par l'API et l'écran. L'état
   décrit ce que l'application peut montrer aujourd'hui : ce n'est ni un taux de conformité ni une attestation (ADR 0041). */
import type { Applicabilite, EvaluationExigence, MiseEnOeuvre } from './couverture.js';
import { recurrenceSlot } from './recurrence.js';
import type { Recurrence } from './grc.js';

/** Du moins au plus établi ; `exclue` est à part, hors du calcul. */
export const ETATS_PREUVE = ['rien', 'declaree', 'couverte', 'perimee', 'prouvee', 'exclue'] as const;
export type EtatPreuve = (typeof ETATS_PREUVE)[number];
export const LIBELLES_ETAT_PREUVE: Record<EtatPreuve, string> = {
  rien: 'Rien en place',
  declaree: 'Déclarée seulement',
  couverte: 'Couverte par une mesure',
  perimee: 'Preuve périmée',
  prouvee: 'Prouvée',
  exclue: 'Exclue',
};

/** Une preuve sans date de fin (test d'efficacité, preuve sans date de revue, contrôle sans échéance suivante) vaut un an. */
export const PREUVE_MOIS_PAR_DEFAUT = 12;
export function plusUnAn(jour: string): string {
  const [a, m, j] = jour.split('-').map(Number);
  // 29 février : dernier jour du mois l'année suivante.
  const dernier = new Date(Date.UTC(a! + 1, m!, 0)).getUTCDate();
  return new Date(Date.UTC(a! + 1, m! - 1, Math.min(j!, dernier))).toISOString().slice(0, 10);
}
const plusJours = (jour: string, n: number) =>
  new Date(Date.parse(jour + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

/** Dernier jour où l'occurrence d'une tâche récurrente, réalisée avec sa trace, vaut preuve : l'échéance suivante de la série,
    plus les jours laissés par sa fenêtre de réalisation. Sans échéance suivante (série finie), un an. */
export function validiteOccurrence(r: Recurrence, echeance: string): string {
  for (let i = 0; i < 20000; i++) {
    const s = recurrenceSlot(r, i);
    if (!s) break;
    if (s.local > echeance) return plusJours(s.local, r.window?.closeDays ?? 0);
  }
  return plusUnAn(echeance);
}

export interface EntreeEtatPreuve {
  applicability: Applicabilite;
  implementation: MiseEnOeuvre;
  /** Une mesure en place, un contrôle ou une tâche récurrente met l'exigence en œuvre. */
  couverte: boolean;
  /** Dernier jour de validité de la meilleure preuve connue ; null : aucune. */
  preuveJusquau: string | null;
}
/** Une preuve ne compte que si la mise en œuvre est déclarée complète : elle ne peut pas démontrer ce qui reste à faire. */
export function etatPreuve(e: EntreeEtatPreuve, aujourdhui: string): EtatPreuve {
  if (e.applicability === 'exclue') return 'exclue';
  if (e.implementation === 'complete' && e.preuveJusquau !== null)
    return e.preuveJusquau >= aujourdhui ? 'prouvee' : 'perimee';
  if (e.couverte) return 'couverte';
  return e.implementation === 'aucune' ? 'rien' : 'declaree';
}

export interface SynthesePreuve {
  applicables: number;
  declarees: number;
  couvertes: number;
  prouvees: number;
}
/** Cases établies au moins à chaque niveau. Une exigence prouvée sans mesure reliée (un document la démontre) ou dont la
    preuve a expiré reste comptée « couverte » : les trois nombres ne font que décroître. */
export function synthesePreuves(etats: readonly (EtatPreuve | null)[]): SynthesePreuve {
  const s = { applicables: 0, declarees: 0, couvertes: 0, prouvees: 0 };
  for (const e of etats) {
    if (e === null || e === 'exclue') continue;
    s.applicables++;
    if (e !== 'rien') s.declarees++;
    if (e === 'couverte' || e === 'perimee' || e === 'prouvee') s.couvertes++;
    if (e === 'prouvee') s.prouvees++;
  }
  return s;
}

/** Code et intitulé d'une exigence : « 5.18 — Droits d'accès » (A-5.18) devient « A.5.18 » et « Droits d'accès ». */
export function codeEtNom(id: string, titre: string): { code: string; nom: string } {
  // Découpé aux espaces plutôt que par une seule expression : le temps reste proportionnel à la longueur du titre.
  const [numero = '', tiret = '', ...reste] = titre.split(/\s/).filter(Boolean);
  return reste.length && /^\d[\d.]*$/.test(numero) && /^[—–-]$/.test(tiret)
    ? { code: (id.startsWith('A-') ? 'A.' : '') + numero, nom: reste.join(' ') }
    : { code: id, nom: titre };
}

export interface ExigenceProuvee {
  id: string;
  code: string;
  nom: string;
  domaine: string;
  /** Un état par périmètre, dans l'ordre de `perimetres` ; null : exigence absente du référentiel de ce périmètre. */
  etats: (EtatPreuve | null)[];
}
export interface ConformiteProuvee {
  /** Référentiels suivis dans au moins un périmètre lisible. */
  referentiels: { id: string; nom: string }[];
  referentielId: string | null;
  perimetres: { id: string; nom: string }[];
  domaines: { id: string; nom: string }[];
  exigences: ExigenceProuvee[];
  /** Des éléments que la personne ne peut pas lire n'ont pas été comptés. */
  partiel: boolean;
}

export type NaturePreuve = 'test' | 'preuve' | 'controle' | 'tache';
export interface PreuveExigence {
  nature: NaturePreuve;
  /** Fiche à ouvrir ; null pour un test, enregistré avec l'évaluation. */
  id: string | null;
  nom: string;
  le: string;
  jusquau: string;
}
export interface DetailExigenceProuvee {
  id: string;
  title: string;
  etat: EtatPreuve;
  obligatoire: boolean;
  evaluation: (EvaluationExigence & { frameworkVersion?: number }) | null;
  /** Document cité par la déclaration d'applicabilité : un texte, pas une preuve examinée. */
  documentCite: string;
  /** Référence de l'exigence, pour la relier à une mesure. */
  ref: string;
  /** Ce qui met l'exigence en œuvre ; `enPlace` est faux pour une mesure prévue ou en cours. */
  mesures: { id: string; nom: string; nature: 'mesure' | 'controle' | 'tache'; enPlace: boolean }[];
  /** Tâches récurrentes qui contrôlent l'exigence ou ses mesures, et leur prochaine échéance à valider. */
  taches: { id: string; nom: string; prochaine: { id: string; le: string } | null }[];
  preuve: PreuveExigence | null;
  /** Dernier test d'efficacité non conforme : les preuves antérieures ne comptent plus. */
  testNonConforme: string | null;
  /** Action reliée à l'exigence : une action ouverte d'abord, sinon la dernière close. */
  action: { id: string; nom: string; close: boolean } | null;
  partiel: boolean;
  peut: { evaluer: boolean; agir: boolean; relier: boolean; planifier: boolean };
}
