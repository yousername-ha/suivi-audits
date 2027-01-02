/* « Trajectoire d'un risque » (ADR 0130) : le chemin d'un risque, d'appréciation en appréciation. Règles pures, partagées par
   l'API et l'écran. Le niveau ne change que par une nouvelle appréciation (ADR 0023) : une action terminée ou une mesure mise
   en place ne déplace jamais le risque, elle signale seulement qu'il est temps de le réapprécier. */
import type { MethodRating, RiskMethod } from './risk-methods.js';
import type { EtatAcceptation } from './risques.js';
import type { EtatMiseEnOeuvreMesure } from './pilotage.js';
import type { Tenue } from './tenue-mesure.js';

/** Case d'une matrice : identifiants de la gravité et de la vraisemblance. */
export interface CaseRisque {
  impact: string;
  vraisemblance: string;
}
export interface PositionRisque {
  /** Niveau enregistré avec l'appréciation : il fait foi (ADR 0052). */
  niveau: string;
  acceptabilite: string;
  /** Gravité et vraisemblance en clair, dans la méthode de l'époque ; vides si la méthode n'a pas de matrice. */
  gravite: string;
  vraisemblance: string;
  /** Nulle quand la position ne se lit pas sur la matrice affichée (pas de matrice, ou échelle différente). */
  case: CaseRisque | null;
}
export interface AppreciationRisque {
  id: string;
  revision: number;
  /** Instant de l'enregistrement (ISO). */
  le: string;
  par: string;
  validee: boolean;
  motif: string;
  brut: PositionRisque;
  residuel: PositionRisque;
}

/** Position d'une cotation sur la matrice affichée : seulement si la case existe et donne le niveau enregistré. */
export function caseDeMatrice(
  affichee: RiskMethod | null,
  cotation: Pick<MethodRating, 'dimensions' | 'likelihood'>,
  niveau: string,
): CaseRisque | null {
  const calcul = affichee?.calculation;
  if (calcul?.kind !== 'matrix') return null;
  const impact = cotation.dimensions[calcul.dimension];
  const c = calcul.cells.find((x) => x.impact === impact && x.likelihood === cotation.likelihood);
  if (!c || affichee!.levels.find((l) => l.id === c.level)?.label !== niveau) return null;
  return { impact: c.impact, vraisemblance: c.likelihood };
}

export interface ParcoursRisque {
  /** Première appréciation connue : son niveau brut est le point de départ. */
  depart: AppreciationRisque | null;
  /** Appréciations validées avant celle qui est retenue, de la plus ancienne à la plus récente. */
  passages: AppreciationRisque[];
  /** La dernière validée ; à défaut, la dernière enregistrée (règle du registre des risques). */
  retenue: AppreciationRisque | null;
  /** Appréciation plus récente que la retenue, qui attend d'être validée. */
  proposee: AppreciationRisque | null;
}
export function parcoursRisque(appreciations: readonly AppreciationRisque[]): ParcoursRisque {
  const l = [...appreciations].sort((a, b) => a.revision - b.revision);
  const derniere = l.at(-1) ?? null;
  const validees = l.filter((a) => a.validee);
  const retenue = validees.at(-1) ?? derniere;
  return {
    depart: l[0] ?? null,
    passages: validees.slice(0, -1),
    retenue,
    proposee: derniere && derniere !== retenue ? derniere : null,
  };
}

/** Le risque a-t-il été réapprécié plus haut depuis son acceptation ? Comparé dans l'échelle affichée ; un niveau inconnu de
    cette échelle ne se compare pas. */
export function remonteDepuisAcceptation(
  appreciations: readonly AppreciationRisque[],
  decideeLe: string,
  niveaux: readonly string[],
): boolean {
  const avant = parcoursRisque(appreciations.filter((a) => a.le <= decideeLe)).retenue;
  const { retenue } = parcoursRisque(appreciations);
  if (!avant || !retenue) return false;
  const [x, y] = [niveaux.indexOf(avant.residuel.niveau), niveaux.indexOf(retenue.residuel.niveau)];
  return x >= 0 && y > x;
}

/** Fait constaté après la dernière appréciation, qui peut avoir changé le risque. */
export interface ChangementRisque {
  nature: 'action' | 'mesure';
  id: string;
  nom: string;
  /** Jour du changement (AAAA-MM-JJ). */
  le: string;
  quoi: 'action_close' | 'action_rouverte' | 'mesure_en_place' | 'mesure_retiree';
}
/** Une étape datée d'une fiche, du plus ancien au plus récent : `oui` si l'action est close, ou la mesure en place. */
export interface EtapeFiche {
  le: string;
  oui: boolean;
}
/** Instant du dernier changement d'état survenu depuis `depuis` ; nul si l'état est le même qu'alors. */
export function basculeDepuis(etapes: readonly EtapeFiche[], depuis: string): string | null {
  const actuel = etapes.at(-1);
  if (!actuel) return null;
  const avant = etapes.filter((e) => e.le <= depuis).at(-1);
  if ((avant?.oui ?? false) === actuel.oui) return null;
  let i = etapes.length - 1;
  while (i > 0 && etapes[i - 1]!.oui === actuel.oui) i--;
  return etapes[i]!.le;
}

export interface TrajectoireRisque {
  id: string;
  code: string;
  nom: string;
  perimetre: { id: string; nom: string };
  /** Nom du propriétaire ; vide s'il n'est pas choisi. */
  proprietaire: string;
  strategie: string;
  revue: { le: string; enRetard: boolean } | null;
  /** Méthode de l'appréciation retenue, sinon celle de la fiche. Nulle si elle n'est plus lisible. */
  methode: { nom: string; version: number; definition: RiskMethod } | null;
  /** De la plus récente à la plus ancienne. */
  appreciations: AppreciationRisque[];
  changements: ChangementRisque[];
  traitements: { id: string; nom: string; effet: string }[];
  mesures: {
    id: string;
    nom: string;
    miseEnOeuvre: EtatMiseEnOeuvreMesure | '';
    tenue: Pick<Tenue, 'part' | 'etat'>;
  }[];
  actions: { id: string; nom: string; echeance: string; etat: string; close: boolean; enRetard: boolean }[];
  acceptation: {
    etat: EtatAcceptation;
    le: string;
    par: string;
    jusquau: string;
    /** Le niveau est remonté depuis l'acceptation : la décision est à reprendre. */
    remonte: boolean;
  };
  /** La liste des relations a été coupée : le plan affiché peut être incomplet. */
  tronque: boolean;
  peut: { apprecier: boolean; valider: boolean; decider: boolean; traiter: boolean };
}
