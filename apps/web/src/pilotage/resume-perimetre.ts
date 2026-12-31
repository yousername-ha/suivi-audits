/* Résumé replié d'une carte du graphe des périmètres, style « Verre » (critique du 08/12/2026, F9) : accord calculé des
   cases, sans « (s) » ; « ouverte » pour les actions, « ouvert » pour les écarts (0 et 1 au singulier). */
const n = (v: number) => v.toLocaleString('fr-FR');

export const ouvertsAccordes = (ouverts: number, feminin: boolean) =>
  `${feminin ? 'ouverte' : 'ouvert'}${ouverts > 1 ? 's' : ''}`;

/** Formule complète, nom accessible du lien de la case. */
export const formuleOuverts = (c: { ouverts: number; enRetard: number }, feminin: boolean) =>
  `${n(c.ouverts)} ${ouvertsAccordes(c.ouverts, feminin)} · ${n(c.enRetard)} en retard`;
