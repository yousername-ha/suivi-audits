/* Recherche de pages dans le menu (demande du RSSI du 18/11/2026) : un champ sous le logo trouve une page du menu par
   son nom ou par le nom de sa famille, sans tenir compte des accents ni de la casse. Critique Verre, constat F24
   (11/12/2026) : elle trouve aussi les rubriques des destinations (onglets de la page), les cartes de Plateforme et de
   Configuration système (Utilisateurs, Sauvegardes…) et quelques mots usuels (« Paramètres », « Administration »). */

export interface PageMenu {
  to: string;
  label: string;
  groupe: string;
  /** Autres mots qui désignent la page (ancien nom, libellé court d'onglet) : trouvés comme le nom du groupe. */
  motsCles?: string;
}

/** Destination du menu, avec ses rubriques lisibles (onglets de la page). */
interface DestinationRecherche {
  to: string;
  label: string;
  rubriques: readonly { to: string; label: string; onglet?: string }[];
}

/** Pages proposées par la recherche, dans l'ordre du menu : accueil, destinations de chaque famille puis leurs rubriques,
    entrées de « Compte et administration », cartes de l'administration. Les entrées reçues sont déjà filtrées par les
    droits de la personne (menu et cartes visibles) : la recherche n'ouvre aucun accès. */
export function pagesDuMenu(e: {
  accueil: readonly PageMenu[];
  familles: readonly { famille: { label: string }; destinations: readonly DestinationRecherche[] }[];
  compte: readonly PageMenu[];
  cartes: readonly PageMenu[];
}): PageMenu[] {
  const destinations = e.familles.flatMap(({ famille, destinations: ds }) =>
    ds.map((d) => ({ to: d.to, label: d.label, groupe: famille.label })),
  );
  const rubriques = e.familles.flatMap(({ famille, destinations: ds }) =>
    ds.flatMap((d) =>
      d.rubriques.map((r) => ({
        to: r.to,
        label: r.label,
        groupe: r.label === d.label ? famille.label : `${famille.label} · ${d.label}`,
        ...(r.onglet ? { motsCles: r.onglet } : {}),
      })),
    ),
  );
  return [...e.accueil, ...destinations, ...rubriques, ...e.compte, ...e.cartes];
}

/** Nombre maximal de pages proposées sous le champ. */
export const RESULTATS_MAX = 8;

const plier = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .trim();

/** Pages dont le libellé (en priorité), la famille ou un autre mot de la page contient la saisie ; une adresse
    n'apparaît qu'une fois. */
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
    } else if (plier(p.groupe).includes(q) || (p.motsCles && plier(p.motsCles).includes(q))) {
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
