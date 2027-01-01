/* « Mon travail » (ADR 0125) : règles de présentation et de saisie, sans requête ni rendu. Le serveur reste seul juge. */
import {
  joursRestants,
  jourParis,
  RESULTAT_LABELS,
  RESULTATS_VALIDATION,
  urgenceTravail,
  type DetailTravail,
  type ElementTraite,
  type ElementTravail,
  type EtatProposable,
  type NatureTravail,
  type UrgenceTravail,
} from '@suivi/shared';

export const NATURE_LABELS: Record<NatureTravail, string> = {
  tache: 'Tâche récurrente',
  action: 'Action',
  decision: 'Décision',
};
export const FILTRES = [
  { value: 'tout', label: 'Tout' },
  { value: 'tache', label: 'Tâches récurrentes' },
  { value: 'action', label: 'Actions' },
  { value: 'decision', label: 'Décisions' },
] as const;
export type Filtre = (typeof FILTRES)[number]['value'];
export const QUESTIONS: Record<NatureTravail, string> = {
  tache: 'Cette tâche a-t-elle été faite ?',
  action: 'Où en est cette action ?',
  decision: 'Quelle est votre décision ?',
};
export const GROUPES: { id: UrgenceTravail; label: string }[] = [
  { id: 'retard', label: 'En retard' },
  { id: 'semaine', label: 'Dans les 7 jours' },
  { id: 'plus_tard', label: 'Plus tard' },
];
const DECISIONS = [
  { value: 'accepted', label: 'Accepter le risque' },
  { value: 'rejected', label: 'Refuser' },
];

/** Jour (Paris) d'une échéance, qu'elle soit un instant ou une date. */
export const jourEcheance = (e: Pick<ElementTravail, 'echeance'>) =>
  e.echeance ? jourParis(new Date(e.echeance)) : null;
export const urgence = (e: Pick<ElementTravail, 'echeance'>, aujourdhui: string) =>
  urgenceTravail(jourEcheance(e), aujourdhui);
/** « 3 j de retard », « demain », « dans 5 jours ». */
export function quand(e: Pick<ElementTravail, 'echeance'>, aujourdhui: string): string {
  const jour = jourEcheance(e);
  if (!jour) return 'sans échéance';
  const j = joursRestants(jour, aujourdhui);
  return j < 0 ? `${-j} j de retard` : j === 0 ? 'aujourd’hui' : j === 1 ? 'demain' : `dans ${j} jours`;
}
export const reponseLisible = (e: ElementTraite) =>
  e.nature === 'tache'
    ? RESULTAT_LABELS[e.reponse as keyof typeof RESULTAT_LABELS]
    : e.nature === 'decision'
      ? e.reponse === 'accepted'
        ? 'Risque accepté'
        : 'Acceptation refusée'
      : e.reponse;

/** Éléments affichés, dans l'ordre de la liste : groupes d'urgence, puis ordre du serveur (échéance). */
export function visibles(items: readonly ElementTravail[], filtre: Filtre, aujourdhui: string): ElementTravail[] {
  const vus = items.filter((i) => filtre === 'tout' || i.nature === filtre);
  return GROUPES.flatMap((g) => vus.filter((i) => urgence(i, aujourdhui) === g.id));
}
/** Élément suivant de la liste ; après le dernier, le premier qui reste ; null s'il n'y en a pas d'autre. */
export function suivant(liste: readonly { id: string }[], id: string): string | null {
  const i = liste.findIndex((x) => x.id === id);
  return (liste[i + 1] ?? liste.find((x) => x.id !== id))?.id ?? null;
}

/** Réponse en cours de saisie ; gardée tant que la page est ouverte, pour passer d'un élément à l'autre sans rien perdre. */
export interface Brouillon {
  reponse: string;
  texte: string;
  preuve: string;
  jusquau: string;
  valeurs: Record<string, string>;
}
export const brouillonVide = (nature: NatureTravail): Brouillon => ({
  reponse: nature === 'tache' ? 'ok' : '',
  texte: '',
  preuve: '',
  jusquau: '',
  valeurs: {},
});
export const reponsesPossibles = (nature: NatureTravail, etats: readonly EtatProposable[]) =>
  nature === 'tache'
    ? RESULTATS_VALIDATION.map((r) => ({ value: r as string, label: RESULTAT_LABELS[r] }))
    : nature === 'decision'
      ? DECISIONS
      : etats.filter((s) => s.permis).map((s) => ({ value: s.id, label: s.label }));
/** Phrase sur les états finaux que la politique n'autorise pas encore depuis l'état courant, ou null. */
export function finsPlusTard(nature: NatureTravail, etats: readonly EtatProposable[]): string | null {
  const l = nature === 'action' ? etats.filter((s) => s.terminal && !s.permis).map((s) => `« ${s.label} »`) : [];
  if (!l.length) return null;
  const noms = l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0];
  return `${noms} ${l.length > 1 ? 'se choisissent' : 'se choisit'} à l’étape suivante.`;
}

const bloquee = (etat: EtatProposable | undefined) => !!etat && !etat.terminal && /^(blocked|bloqu)/i.test(etat.id);
export interface Regles {
  /** Le texte est exigé (10 caractères au moins). */
  texteExige: boolean;
  libelleTexte: string;
  /** L'élément reste dans la liste après l'enregistrement. */
  reste: boolean;
  /** Ce que la réponse change, dit avant de valider. */
  effet: string;
}
export function regles(
  nature: NatureTravail,
  reponse: string,
  etats: readonly EtatProposable[],
  metriques = 0,
): Regles {
  if (nature === 'tache')
    return {
      texteExige: reponse !== 'ok',
      libelleTexte: 'Compte rendu',
      reste: false,
      effet:
        reponse === 'ok'
          ? metriques
            ? 'La tâche est validée pour cette échéance, et ses relevés alimentent les indicateurs.'
            : 'La tâche est validée pour cette échéance.'
          : reponse === 'ko'
            ? 'L’échéance est marquée non réalisée. Votre explication reste dans l’historique de la tâche.'
            : 'L’échéance est mise de côté, sans relevé et sans retard.',
    };
  if (nature === 'decision')
    return {
      texteExige: true,
      libelleTexte: 'Motif de la décision',
      reste: false,
      effet:
        reponse === 'accepted'
          ? 'Le risque est accepté jusqu’à la date choisie. Une nouvelle décision vous sera demandée ensuite.'
          : reponse === 'rejected'
            ? 'Le risque reste à traiter. Votre motif reste dans son historique.'
            : 'Rien ne change tant que vous n’avez pas décidé.',
    };
  const etat = etats.find((s) => s.id === reponse);
  const bloque = bloquee(etat);
  return {
    // Une clôture garde sa justification (règle du serveur) ; un blocage s'explique.
    texteExige: !!etat?.terminal || bloque,
    libelleTexte: bloque ? 'Ce qui bloque' : 'Compte rendu',
    reste: !etat?.terminal,
    effet: etat?.terminal
      ? 'L’action est close et sort de votre liste.'
      : bloque
        ? 'L’action reste dans votre liste, avec ce qui la bloque.'
        : 'L’action reste dans votre liste, avec votre dernier compte rendu.',
  };
}
export const MINIMUM = 10;
export function aideTexte(exige: boolean, texte: string): string {
  if (!exige) return 'Facultatif.';
  const n = MINIMUM - texte.trim().length;
  return n > 0 ? `Encore ${n} caractère${n > 1 ? 's' : ''} au moins.` : '✓ Suffisant';
}
/** Un an au plus : une acceptation se revoit au moins une fois par an. */
export function jusquauMax(aujourdhui: string): string {
  const [a, m, j] = aujourdhui.split('-').map(Number);
  return new Date(Date.UTC(a! + 1, m! - 1, j!)).toISOString().slice(0, 10);
}
/** Ce qui manque avant d'enregistrer, ou null. `mesurees` : toutes les métriques demandées sont lisibles. */
export function manque(
  nature: NatureTravail,
  b: Brouillon,
  detail: Pick<DetailTravail, 'etats'>,
  etatCourant: string | null,
  mesurees: boolean,
  aujourdhui: string,
): string | null {
  if (!b.reponse)
    return nature === 'decision' ? 'Choisissez d’abord votre décision.' : 'Choisissez d’abord une réponse.';
  if (nature === 'tache' && b.reponse === 'ok' && !mesurees) return 'Renseignez chaque métrique avec un nombre.';
  if (
    nature === 'decision' &&
    b.reponse === 'accepted' &&
    !(b.jusquau > aujourdhui && b.jusquau <= jusquauMax(aujourdhui))
  )
    return 'Indiquez jusqu’à quelle date le risque est accepté, un an au plus.';
  const r = regles(nature, b.reponse, detail.etats);
  if (r.texteExige && b.texte.trim().length < MINIMUM)
    return `${r.libelleTexte} : écrivez au moins ${MINIMUM} caractères.`;
  if (nature === 'action' && b.reponse === etatCourant && !b.texte.trim() && !b.preuve)
    return 'Rien de nouveau à enregistrer : changez l’état, écrivez un compte rendu ou joignez une preuve.';
  return null;
}
