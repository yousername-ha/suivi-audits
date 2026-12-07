import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  etatRecherche,
  listeOuverte,
  RECHERCHE_VIDE,
  RESULTATS_MAX,
  trouverPages,
  type EtatRecherche,
  type EvenementRecherche,
  type PageMenu,
} from '../src/components/recherche-menu';

const pages: PageMenu[] = [
  { to: '/', label: 'Tableau de bord', groupe: 'Espace de travail' },
  { to: '/pilotage/controles', label: 'Preuves et contrôles', groupe: 'Conformité et audits' },
  { to: '/pilotage/fournisseurs', label: 'Fournisseurs', groupe: 'Organisation' },
  { to: '/pilotage/perimetres', label: 'Périmètres', groupe: 'Organisation' },
  { to: '/systeme', label: 'Configuration système', groupe: 'Compte et administration' },
];

describe('recherche de pages du menu', () => {
  it('ne propose rien sans saisie', () => {
    expect(trouverPages(pages, '')).toEqual([]);
    expect(trouverPages(pages, '   ')).toEqual([]);
  });

  it('ignore les accents et la casse', () => {
    expect(trouverPages(pages, 'CONTROLE').map((p) => p.to)).toEqual(['/pilotage/controles']);
    expect(trouverPages(pages, 'perimetre').map((p) => p.to)).toEqual(['/pilotage/perimetres']);
  });

  it('place les pages trouvées par leur nom avant celles trouvées par leur famille', () => {
    expect(trouverPages(pages, 'organisation').map((p) => p.to)).toEqual([
      '/pilotage/fournisseurs',
      '/pilotage/perimetres',
    ]);
    expect(trouverPages(pages, 'syst').map((p) => p.to)).toEqual(['/systeme']);
  });

  it('ne montre une page qu’une fois et limite la liste', () => {
    const doublons = [...pages, pages[2]!];
    expect(trouverPages(doublons, 'fourn')).toHaveLength(1);
    const nombreuses = Array.from({ length: 20 }, (_, i) => ({ to: `/p${i}`, label: `Page ${i}`, groupe: 'G' }));
    expect(trouverPages(nombreuses, 'page')).toHaveLength(RESULTATS_MAX);
  });
});

/** État après une suite d'événements, depuis le champ vide. */
const apres = (...evenements: EvenementRecherche[]): EtatRecherche => evenements.reduce(etatRecherche, RECHERCHE_VIDE);

describe('recherche du menu : la liste se ferme au clic dehors et au changement de page (correctif du 06/12/2026)', () => {
  it('Ctrl K (curseur) puis saisie : la liste s’ouvre, sans saisie elle reste fermée', () => {
    expect(listeOuverte(apres({ type: 'focus' }))).toBe(false);
    expect(listeOuverte(apres({ type: 'focus' }, { type: 'saisie', valeur: 'risq' }))).toBe(true);
    expect(listeOuverte(apres({ type: 'focus' }, { type: 'saisie', valeur: '   ' }))).toBe(false);
  });

  it('clic hors du champ et de la liste : la liste se replie, la saisie reste et revient avec le curseur', () => {
    const replie = apres({ type: 'focus' }, { type: 'saisie', valeur: 'crise' }, { type: 'perte' });
    expect(listeOuverte(replie)).toBe(false);
    expect(replie.saisie).toBe('crise');
    expect(listeOuverte(etatRecherche(replie, { type: 'focus' }))).toBe(true);
  });

  it('changement de page : la saisie et la page surlignée sont oubliées, la liste est fermée', () => {
    const avant = apres({ type: 'focus' }, { type: 'saisie', valeur: 'crise' }, { type: 'surligner', index: 2 });
    const apresPage = etatRecherche(avant, { type: 'page' });
    expect(apresPage).toEqual({ saisie: '', actif: 0, deplie: true });
    expect(listeOuverte(apresPage)).toBe(false);
    // Champ sans curseur : même remise à zéro.
    expect(etatRecherche(etatRecherche(avant, { type: 'perte' }), { type: 'page' })).toEqual(RECHERCHE_VIDE);
    // Rien à oublier : même état (aucun nouveau rendu).
    expect(etatRecherche(RECHERCHE_VIDE, { type: 'page' })).toBe(RECHERCHE_VIDE);
  });

  it('Échap efface la saisie ; une nouvelle saisie repart de la première page trouvée', () => {
    const efface = apres({ type: 'focus' }, { type: 'saisie', valeur: 'four' }, { type: 'effacer' });
    expect(efface.saisie).toBe('');
    expect(listeOuverte(efface)).toBe(false);
    const relance = apres({ type: 'focus' }, { type: 'saisie', valeur: 'f' }, { type: 'surligner', index: 3 });
    expect(etatRecherche(relance, { type: 'saisie', valeur: 'fo' }).actif).toBe(0);
  });

  it('le composant branche la perte du curseur, le changement de page et une liste posée par-dessus le menu', () => {
    const source = readFileSync(new URL('../src/components/RechercheMenu.tsx', import.meta.url), 'utf8');
    expect(source).toContain("onBlur={() => envoyer({ type: 'perte' })}");
    expect(source).toMatch(/useEffect\(\(\) => envoyer\(\{ type: 'page' \}\), \[pathname\]\)/);
    // Le clic sur une page trouvée ne retire pas le curseur avant d'ouvrir la page.
    expect(source).toContain('onMouseDown={(e) => e.preventDefault()}');
    const css = readFileSync(new URL('../../../packages/ui/src/neon-ergonomie.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.nav-recherche \{\s*position: relative;/);
    expect(css).toMatch(/\.nav-recherche__resultats,\s*\.nav-recherche__vide \{\s*position: absolute;/);
  });
});
