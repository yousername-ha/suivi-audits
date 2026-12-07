/* Recherche de pages dans le menu (demande du RSSI du 18/11/2026) : un champ sous le logo trouve une page du menu par
   son nom ou par le nom de sa famille, sans tenir compte des accents ni de la casse. */

export interface PageMenu {
  to: string;
  label: string;
  groupe: string;
}

/** Nombre maximal de pages proposées sous le champ. */
export const RESULTATS_MAX = 8;

const plier = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .trim();

/** Pages dont le libellé (en priorité) ou la famille contient la saisie ; une page n'apparaît qu'une fois. */
export function trouverPages(pages: readonly PageMenu[], saisie: string): PageMenu[] {
  const q = plier(saisie);
  if (!q) return [];
  const vues = new Set<string>();
  const parLibelle: PageMenu[] = [];
  const parGroupe: PageMenu[] = [];
  for (const p of pages) {
    if (vues.has(p.to)) continue;
    if (plier(p.label).includes(q)) {
      vues.add(p.to);
      parLibelle.push(p);
    } else if (plier(p.groupe).includes(q)) {
      vues.add(p.to);
      parGroupe.push(p);
    }
  }
  return [...parLibelle, ...parGroupe].slice(0, RESULTATS_MAX);
}

/** État du champ de recherche du menu : la saisie, la page surlignée et l'ouverture de la liste des pages trouvées. */
export interface EtatRecherche {
  saisie: string;
  actif: number;
  /** Liste dépliée : le champ a le curseur (la liste se replie quand il le perd, sans effacer la saisie). */
  deplie: boolean;
}

export type EvenementRecherche =
  | { type: 'saisie'; valeur: string }
  | { type: 'focus' }
  /** Perte du curseur : clic hors du champ et de la liste, Tab, autre fenêtre. */
  | { type: 'perte' }
  | { type: 'surligner'; index: number }
  /** Échap, ou page ouverte depuis la liste. */
  | { type: 'effacer' }
  /** La page affichée a changé (lien du menu, retour du navigateur, autre moyen) : la recherche repart de zéro. */
  | { type: 'page' };

export const RECHERCHE_VIDE: EtatRecherche = { saisie: '', actif: 0, deplie: false };

/** Transitions du champ de recherche (correctif du 06/12/2026 : la liste ne se fermait ni au clic dehors ni au
    changement de page). */
export function etatRecherche(etat: EtatRecherche, e: EvenementRecherche): EtatRecherche {
  switch (e.type) {
    case 'saisie':
      return { saisie: e.valeur, actif: 0, deplie: true };
    case 'focus':
      return etat.deplie ? etat : { ...etat, deplie: true };
    case 'perte':
      return etat.deplie ? { ...etat, deplie: false } : etat;
    case 'surligner':
      return etat.actif === e.index ? etat : { ...etat, actif: e.index };
    // La saisie est effacée ; « deplie » suit seulement le curseur, la liste reste fermée tant que rien n'est saisi.
    case 'effacer':
    case 'page':
      return etat.saisie === '' && etat.actif === 0 ? etat : { ...RECHERCHE_VIDE, deplie: etat.deplie };
  }
}

/** La liste des pages trouvées (ou le message « aucune page ») est affichée. */
export const listeOuverte = (etat: EtatRecherche) => etat.deplie && etat.saisie.trim() !== '';
