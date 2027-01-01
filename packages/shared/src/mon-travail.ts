/* « Mon travail » (ADR 0125) : tout ce qui attend une réponse de la personne connectée, tous périmètres confondus. Lecture
   seule : chaque réponse passe par les commandes existantes (validation, contribution, décision de pilotage). */

export const NATURES_TRAVAIL = ['tache', 'action', 'decision'] as const;
export type NatureTravail = (typeof NATURES_TRAVAIL)[number];

export interface ElementTravail {
  id: string;
  nature: NatureTravail;
  smsiId: string;
  nom: string;
  /** Nom du périmètre s'il est lisible par la personne, sinon celui du registre. */
  lieu: string;
  /** Instant (tâche, action) ou jour (décision) ; null : aucune échéance. */
  echeance: string | null;
  /** État courant d'une action, selon la politique du périmètre. */
  etat: string | null;
  /** Élément confié à un groupe ou à une fonction : qui s'en charge, le cas échéant. */
  equipe: { nom: string; prisPar: { nom: string; moi: boolean } | null } | null;
  /** Fenêtre de réalisation fermée depuis cette date : la validation n'est plus possible. */
  fermeeLe: string | null;
  peutGerer: boolean;
}
export interface ElementTraite extends ElementTravail {
  /** Résultat de la tâche, état final de l'action ou décision. */
  reponse: string;
  le: string;
}
export interface MonTravail {
  items: ElementTravail[];
  /** Réponses données par la personne pendant les derniers jours (TRAVAIL_JOURS_TRAITES). */
  traites: ElementTraite[];
  /** La personne peut décider de l'acceptation d'un risque : le filtre « Décisions » la concerne. */
  decide: boolean;
  /** Plus d'éléments que la limite : seuls les plus urgents sont rendus. */
  tronque: boolean;
}
export const TRAVAIL_JOURS_TRAITES = 7;
export const TRAVAIL_LIMITE = 200;

export interface EtatProposable {
  id: string;
  label: string;
  terminal: boolean;
  /** La transition est permise par la politique du périmètre (ou c'est l'état courant). */
  permis: boolean;
}
export interface DetailTravail {
  id: string;
  version: number;
  /** Action : état enregistré. */
  etat: string | null;
  description: string;
  /** Pourquoi l'élément existe : exigence, risque ou constat, mesure… lisibles par la personne, du plus général au plus proche. */
  origine: { type: string; nom: string }[];
  /** Action : états possibles et dernier compte rendu. */
  etats: EtatProposable[];
  dernier: { texte: string; par: string; le: string } | null;
  /** Décision : niveau résiduel apprécié. */
  niveauResiduel: string | null;
}

/** Classement par urgence, au jour de Paris : en retard, dans les 7 jours, plus tard (ou sans échéance). */
export type UrgenceTravail = 'retard' | 'semaine' | 'plus_tard';
export function joursRestants(echeance: string, aujourdhui: string): number {
  return Math.round((Date.parse(echeance + 'T00:00:00Z') - Date.parse(aujourdhui + 'T00:00:00Z')) / 86400000);
}
export function urgenceTravail(jour: string | null, aujourdhui: string): UrgenceTravail {
  if (!jour) return 'plus_tard';
  const j = joursRestants(jour, aujourdhui);
  return j < 0 ? 'retard' : j <= 7 ? 'semaine' : 'plus_tard';
}
