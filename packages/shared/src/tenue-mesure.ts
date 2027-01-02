/* « Fiche d'une mesure » (ADR 0129) : une mesure « tient » quand ses contrôles sont réalisés à temps. Règles pures, partagées
   par l'API et l'écran. La tenue n'est jamais saisie : elle suit le travail fait depuis douze mois. Elle ne dit rien de
   l'efficacité technique de la mesure, ni de la conformité d'une exigence. */
import type { EtatPreuve } from './conformite-prouvee.js';
import type { EtatIndicateur } from './tableau-de-bord.js';
import type { EtatMiseEnOeuvreMesure } from './pilotage.js';

/** Issue d'un contrôle attendu : occurrence d'une tâche récurrente, ou réalisation d'un contrôle. */
export const ISSUES_CONTROLE = ['a_temps', 'en_retard', 'non_concluant', 'manquant'] as const;
export type IssueControle = (typeof ISSUES_CONTROLE)[number];
export const LIBELLES_ISSUE_CONTROLE: Record<IssueControle, string> = {
  a_temps: 'Réalisés à temps',
  en_retard: 'Réalisés en retard',
  non_concluant: 'Non réalisés ou non concluants',
  manquant: 'Sans réponse, délai dépassé',
};
export interface ControleCompte {
  /** Jour où le contrôle était attendu (AAAA-MM-JJ). */
  jour: string;
  issue: IssueControle;
}

/** Période comptée : le mois en cours et les onze précédents. */
export const TENUE_MOIS = 12;
const moisDecale = (jour: string, n: number) => {
  const [a, m] = jour.split('-').map(Number);
  return new Date(Date.UTC(a!, m! - 1 + n, 1)).toISOString().slice(0, 7);
};
export const debutTenue = (aujourdhui: string): string => moisDecale(aujourdhui, 1 - TENUE_MOIS) + '-01';
const plusJours = (jour: string, n: number) =>
  new Date(Date.parse(jour + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

/** Occurrence d'une tâche récurrente. « À temps » : réponse « Réalisée » donnée au plus tard le jour de l'échéance, ou dans
    les jours que laisse la fenêtre de réalisation de la série. Nul : rien à compter (pas encore due, encore dans son délai,
    « Non applicable », hors période). */
export function issueOccurrence(
  o: {
    echeance: string;
    /** Jours laissés après l'échéance par la série. */
    delai: number;
    /** Réponse en vigueur ; nulle sans réponse, ou après une réouverture. */
    reponse: { resultat: 'ok' | 'ko' | 'na'; le: string } | null;
  },
  aujourdhui: string,
): ControleCompte | null {
  if (o.echeance > aujourdhui || o.echeance < debutTenue(aujourdhui)) return null;
  const limite = plusJours(o.echeance, o.delai);
  const compte = (issue: IssueControle) => ({ jour: o.echeance, issue });
  if (!o.reponse) return limite < aujourdhui ? compte('manquant') : null;
  if (o.reponse.resultat === 'na') return null;
  if (o.reponse.resultat === 'ko') return compte('non_concluant');
  return compte(o.reponse.le <= limite ? 'a_temps' : 'en_retard');
}

/** Contrôle (fiche) : chaque réalisation compte à sa date, comparée à l'échéance que la fiche portait alors ; s'y ajoute
    l'échéance actuelle si elle est dépassée sans réalisation depuis. Seul un résultat « Réussi » compte comme tenu. */
export function issuesControle(
  c: { echeance: string; realisations: readonly { le: string; resultat: string; echeance: string }[] },
  aujourdhui: string,
): ControleCompte[] {
  const debut = debutTenue(aujourdhui);
  const faits = c.realisations
    .filter((r) => r.le >= debut && r.le <= aujourdhui)
    .map((r): ControleCompte => {
      const retard = !!r.echeance && r.le > r.echeance;
      return { jour: r.le, issue: r.resultat !== 'pass' ? 'non_concluant' : retard ? 'en_retard' : 'a_temps' };
    });
  // Une réalisation faite sous l'échéance actuelle y répond, même en retard : elle est déjà comptée.
  const repondue = c.realisations.some((r) => r.echeance === c.echeance || r.le >= c.echeance);
  if (c.echeance && c.echeance < aujourdhui && c.echeance >= debut && !repondue)
    faits.push({ jour: c.echeance, issue: 'manquant' });
  return faits;
}

/** Repères d'affichage, faciles à changer : à partir de 80 % la mesure tient, à partir de 50 % elle est fragile. */
export const TENUE_SEUILS = { tient: 80, fragile: 50 } as const;
export const ETATS_TENUE = ['tient', 'fragile', 'ne_tient_pas', 'inconnue'] as const;
export type EtatTenue = (typeof ETATS_TENUE)[number];
export const LIBELLES_ETAT_TENUE: Record<EtatTenue, string> = {
  tient: 'Elle tient',
  fragile: 'Elle est fragile',
  ne_tient_pas: 'Elle ne tient pas',
  inconnue: 'Pas encore mesurable',
};
export interface Tenue {
  /** Part entière des contrôles réalisés à temps ; nulle sans contrôle attendu. 100 seulement si tous l'ont été. */
  part: number | null;
  etat: EtatTenue;
  attendus: number;
  issues: Record<IssueControle, number>;
  /** Un par mois, du plus ancien au mois en cours (AAAA-MM). */
  mois: { mois: string; attendus: number; aTemps: number }[];
}
export function tenueMesure(comptes: readonly ControleCompte[], aujourdhui: string): Tenue {
  const issues = { a_temps: 0, en_retard: 0, non_concluant: 0, manquant: 0 };
  const mois = Array.from({ length: TENUE_MOIS }, (_, i) => ({
    mois: moisDecale(aujourdhui, i + 1 - TENUE_MOIS),
    attendus: 0,
    aTemps: 0,
  }));
  for (const c of comptes) {
    issues[c.issue]++;
    const m = mois.find((x) => x.mois === c.jour.slice(0, 7));
    if (!m) continue;
    m.attendus++;
    if (c.issue === 'a_temps') m.aTemps++;
  }
  const attendus = comptes.length;
  const part = attendus ? Math.floor((issues.a_temps / attendus) * 100) : null;
  const etat =
    part === null
      ? 'inconnue'
      : part >= TENUE_SEUILS.tient
        ? 'tient'
        : part >= TENUE_SEUILS.fragile
          ? 'fragile'
          : 'ne_tient_pas';
  return { part, etat, attendus, issues, mois };
}

export interface FicheMesure {
  id: string;
  nom: string;
  description: string;
  perimetre: { id: string; nom: string };
  /** Nom du porteur : personne, groupe ou fonction ; vide s'il n'est pas choisi. */
  porteur: string;
  /** État saisi dans la fiche ; vide s'il n'est pas renseigné (la mesure compte alors comme en place, ADR 0118). */
  miseEnOeuvre: EtatMiseEnOeuvreMesure | '';
  tenue: Tenue;
  taches: {
    id: string;
    nom: string;
    frequence: string;
    active: boolean;
    /** Première échéance sans réponse : occurrence à ouvrir, et jours de retard éventuels. */
    prochaine: { id: string; le: string; enRetard: boolean } | null;
  }[];
  controles: { id: string; nom: string; echeance: string; enRetard: boolean; resultat: string }[];
  indicateurs: { id: string; nom: string; valeur: string; cible: string; etat: EtatIndicateur }[];
  actions: { id: string; nom: string; echeance: string; etat: string; close: boolean; enRetard: boolean }[];
  exigences: {
    ref: string;
    code: string;
    nom: string;
    referentiel: string;
    /** État dans « Conformité prouvée » ; nul sans droit sur la conformité, ou si cette version n'est plus suivie. */
    etat: EtatPreuve | null;
    /** Même état, calculé sans cette mesure ni ce qui ne passe que par elle. */
    sansElle: EtatPreuve | null;
    /** Faux : l'exigence est seulement citée par la mesure, qui ne la couvre pas. */
    couverte: boolean;
  }[];
  risques: { id: string; code: string; nom: string; niveau: string | null }[];
  constats: { id: string; nom: string; etat: string }[];
  /** Des éléments reliés que la personne ne peut pas lire n'ont pas été comptés. */
  partiel: boolean;
  peut: { modifier: boolean; planifier: boolean };
}
