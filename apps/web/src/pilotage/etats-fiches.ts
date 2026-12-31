/* Libellés français des états des fiches du Pilotage (écarts, contrôles, preuves, exercices, opportunités…) : une valeur
   technique (`open`, `progress`, `closed`…) ne s'affiche jamais telle quelle. Partagés par la liste du Pilotage
   (Registry.tsx) et par la fiche d'un registre (registres/statut-element.ts). Une valeur inconnue est rendue telle quelle :
   jamais de libellé inventé. */
export const ETATS_FICHES: Readonly<Record<string, string>> = {
  draft: 'À préparer',
  review: 'À valider',
  validated: 'Validé',
  rejected: 'À corriger',
  open: 'Ouvert',
  progress: 'En cours',
  effectiveness: 'À vérifier',
  closed: 'Clos',
  scheduled: 'Planifié',
  active: 'En cours',
  paused: 'Suspendu',
  planned: 'Planifié',
  done: 'Réalisé',
  pass: 'Réussi',
  partial: 'Partiellement réussi',
  fail: 'Non réussi',
  accepted: 'Accepté',
  completed: 'Réalisé',
  effective: 'Efficace',
  ineffective: 'Non efficace',
  identified: 'Identifiée',
  evaluated: 'Évaluée',
  pursued: 'Poursuivie',
  realised: 'Réalisée',
  dropped: 'Écartée',
};

/** Libellé d'un état de fiche ; « — » si l'état est absent. */
export function libelleEtatFiche(value: unknown): string {
  return ETATS_FICHES[String(value)] ?? String(value ?? '—');
}
