/* Graphe compact des périmètres (refonte Neon, lot 3) : disposition sur les dimensions réelles des cartes (dépliées en
   largeur, hauteurs mesurées), rangées d'arbres indépendants, hiérarchie verticale, colonne des fournisseurs extérieurs,
   cadrage centré et valeurs résumées (jamais un zéro fictif). Données fictives. */
import { describe, expect, it } from 'vitest';
import type { CartePerimetre } from '@suivi/shared';
import {
  cablerFournisseurs,
  cadrer,
  cheminLien,
  decalageFournisseurs,
  disposer,
  ECART_X,
  ECART_Y,
  HAUTEUR_FOURNISSEUR,
  LARGEUR_CARTE,
  LARGEUR_CARTE_DEPLIEE,
  LARGEUR_FOURNISSEUR,
  MARGE_GRAPHE,
  PAS_VOIE,
  partEnRetard,
  placerFournisseurs,
  pourcentageCouverture,
  type Place,
} from '../src/pilotage/disposition-perimetres';

const vide = { actions: null, recurrentes: null, ecarts: null, continuite: null, couverture: null };
const carte = (id: string, parentId: string | null): CartePerimetre => ({
  id,
  name: id,
  parentId,
  nature: '',
  entityKind: 'organisation',
  supplierId: null,
  compteurs: vide,
  total: vide,
  sousPerimetres: 0,
});
const place = (places: Place[], id: string) => places.find((p) => p.carte.id === id)!;
/** Aucune carte d'une même rangée horizontale ne recouvre sa voisine, écart compris. */
function sansChevauchement(places: Place[]) {
  for (const a of places)
    for (const b of places) {
      if (a === b) continue;
      const memeBande = a.y < b.y + b.hauteur && b.y < a.y + a.hauteur;
      const memeColonne = a.x < b.x + b.largeur + ECART_X && b.x < a.x + a.largeur + ECART_X;
      expect(memeBande && memeColonne, `${a.carte.id} recouvre ${b.carte.id}`).toBe(false);
    }
}

describe('disposer : dimensions réelles', () => {
  it('une carte dépliée en largeur écarte ses voisines, sans chevauchement', () => {
    const cartes = [carte('p', null), carte('a', 'p'), carte('b', 'p'), carte('c', 'p')];
    const { places } = disposer(cartes, {}, { largeurs: { b: LARGEUR_CARTE_DEPLIEE } });
    expect(place(places, 'b').largeur).toBe(LARGEUR_CARTE_DEPLIEE);
    expect(place(places, 'c').x).toBe(place(places, 'b').x + LARGEUR_CARTE_DEPLIEE + ECART_X);
    sansChevauchement(places);
  });

  it('plusieurs cartes dépliées d’un même niveau ne se recouvrent pas', () => {
    const cartes = [carte('r', null)];
    for (let i = 0; i < 5; i++) cartes.push(carte(`e${i}`, 'r'));
    for (let i = 0; i < 5; i++) cartes.push(carte(`e${i}-a`, `e${i}`), carte(`e${i}-b`, `e${i}`));
    const largeurs = { e1: LARGEUR_CARTE_DEPLIEE, e3: LARGEUR_CARTE_DEPLIEE, 'e4-b': LARGEUR_CARTE_DEPLIEE };
    sansChevauchement(disposer(cartes, {}, { largeurs }).places);
  });

  it('un parent plus large que son enfant reste centré sur lui', () => {
    const { places } = disposer([carte('p', null), carte('a', 'p')], {}, { largeurs: { p: LARGEUR_CARTE_DEPLIEE } });
    const centre = (p: Place) => p.x + p.largeur / 2;
    expect(centre(place(places, 'p'))).toBe(centre(place(places, 'a')));
  });

  it('chaque niveau commence sous la carte la plus haute du niveau précédent', () => {
    const { places, hauteur } = disposer([carte('p', null), carte('a', 'p'), carte('b', 'p')], {
      p: 410,
      a: 200,
      b: 300,
    });
    expect(place(places, 'a').y).toBe(410 + ECART_Y);
    expect(place(places, 'b').y).toBe(410 + ECART_Y);
    expect(hauteur).toBe(410 + ECART_Y + 300);
  });
});

describe('disposer : rangées et hiérarchie verticale', () => {
  it('les arbres indépendants passent à la rangée suivante au-delà de la largeur disponible', () => {
    const cartes = ['a', 'b', 'c', 'd'].map((id) => carte(id, null));
    const largeurMax = LARGEUR_CARTE * 2 + ECART_X;
    const { places, largeur } = disposer(cartes, { a: 250, b: 320, c: 200, d: 200 }, { largeurMax });
    expect(place(places, 'a').y).toBe(0);
    expect(place(places, 'b').y).toBe(0);
    // Deuxième rangée : sous la plus haute carte de la première.
    expect(place(places, 'c').y).toBe(320 + ECART_Y);
    expect(place(places, 'c').x).toBe(0);
    expect(largeur).toBeLessThanOrEqual(largeurMax);
    sansChevauchement(places);
  });

  it('chaque rangée est centrée sur la plus large', () => {
    const cartes = [carte('a', null), carte('a1', 'a'), carte('a2', 'a'), carte('b', null)];
    const largeurMax = LARGEUR_CARTE * 2 + ECART_X;
    const { places } = disposer(cartes, {}, { largeurMax });
    expect(place(places, 'a1').x).toBe(0);
    expect(place(places, 'b').x).toBe((largeurMax - LARGEUR_CARTE) / 2);
    expect(place(places, 'b').y).toBeGreaterThan(place(places, 'a1').y);
  });

  it('sans largeur maximale, une seule rangée', () => {
    const { places } = disposer(['a', 'b', 'c'].map((id) => carte(id, null)));
    expect(new Set(places.map((p) => p.y))).toEqual(new Set([0]));
  });

  it('écran étroit : une carte sous l’autre, retrait limité à deux niveaux', () => {
    const cartes = [carte('r', null), carte('e', 'r'), carte('s', 'e'), carte('t', 's')];
    const { places, hauteur } = disposer(
      cartes,
      { r: 100, e: 120, s: 80, t: 90 },
      { vertical: true, largeurCarte: 240 },
    );
    expect(places.map((p) => p.carte.id)).toEqual(['r', 'e', 's', 't']);
    expect(places.map((p) => p.x)).toEqual([0, 16, 32, 32]);
    expect(place(places, 'e').y).toBe(100 + 24);
    expect(hauteur).toBe(100 + 120 + 80 + 90 + 3 * 24);
    expect(places.every((p) => p.largeur === 240)).toBe(true);
  });

  it('liaison : du bas du parent au haut de l’enfant, en arbre ; vers le flanc de l’enfant, en vertical', () => {
    const { places } = disposer([carte('p', null), carte('a', 'p')], { p: 100, a: 100 });
    const d = cheminLien(place(places, 'p'), place(places, 'a'), false);
    expect(d.startsWith(`M${LARGEUR_CARTE / 2} 100`)).toBe(true);
    expect(d.endsWith(`V${100 + ECART_Y}`)).toBe(true);
    const v = disposer([carte('p', null), carte('a', 'p')], { p: 100, a: 100 }, { vertical: true }).places;
    expect(cheminLien(place(v, 'p'), place(v, 'a'), true).endsWith('H16')).toBe(true);
  });
});

describe('fournisseurs extérieurs', () => {
  it('colonne à droite de l’arbre, à hauteur du premier périmètre rattaché, sans chevauchement', () => {
    const { places, largeur, hauteur } = disposer([carte('p', null), carte('a', 'p')], { p: 200, a: 200 });
    const { placees, colonneX, bas } = placerFournisseurs(
      [
        { id: 'f1', scopes: ['a'] },
        { id: 'f2', scopes: ['a'] },
        { id: 'f3', scopes: ['inconnu'] },
      ],
      places,
      { vertical: false, largeurArbre: largeur, hauteurArbre: hauteur },
    );
    expect(placees.map((f) => f.fournisseur.id)).toEqual(['f1', 'f2']);
    expect(colonneX).toBeGreaterThan(largeur);
    expect(placees[0]!.y).toBe(place(places, 'a').y + 100 - HAUTEUR_FOURNISSEUR / 2);
    expect(placees[1]!.y).toBeGreaterThanOrEqual(placees[0]!.y + HAUTEUR_FOURNISSEUR);
    expect(bas).toBe(placees[1]!.y + HAUTEUR_FOURNISSEUR);
  });

  it('écran étroit : sous l’arbre, alignés à droite', () => {
    const { places, largeur, hauteur } = disposer([carte('p', null)], { p: 150 }, { vertical: true });
    const { placees } = placerFournisseurs([{ id: 'f', scopes: ['p'] }], places, {
      vertical: true,
      largeurArbre: largeur,
      hauteurArbre: hauteur,
    });
    expect(placees[0]!.y).toBeGreaterThan(hauteur);
    expect(placees[0]!.x + LARGEUR_FOURNISSEUR).toBeLessThanOrEqual(Math.max(largeur, LARGEUR_FOURNISSEUR));
  });
});

describe('cadrer', () => {
  it('taille réelle par défaut, sans réduction globale : un graphe trop large défile ; « Ajuster » le fait tenir', () => {
    const large = cadrer({ largeurZone: 1000, largeur: 1904, hauteur: 600, zoom: null, vertical: false });
    expect(large.echelle).toBe(1);
    expect(large.largeurCadre).toBe(1904 + MARGE_GRAPHE * 2);
    expect(large.origineX).toBe(MARGE_GRAPHE);
    expect(large.ajustee).toBe(0.5);
    const ajuste = cadrer({ largeurZone: 1000, largeur: 1904, hauteur: 600, zoom: large.ajustee, vertical: false });
    expect(ajuste.largeurCadre).toBe(1000);
    expect(ajuste.origineX).toBe(MARGE_GRAPHE);
    const petit = cadrer({ largeurZone: 1000, largeur: 264, hauteur: 200, zoom: null, vertical: false });
    expect(petit.echelle).toBe(1);
    expect(petit.origineX).toBe((1000 - 264) / 2);
    expect(petit.origineY).toBe((petit.hauteurCadre - 200) / 2);
  });

  it('un graphe à peine plus large que la zone garde la zone : seules les marges se resserrent', () => {
    const c = cadrer({ largeurZone: 1000, largeur: 990, hauteur: 300, zoom: null, vertical: false });
    expect(c.largeurCadre).toBe(1000);
    expect(c.origineX).toBe(5);
  });

  it('respecte le zoom choisi et le déplacement', () => {
    const c = cadrer({
      largeurZone: 800,
      largeur: 500,
      hauteur: 300,
      zoom: 2,
      vertical: true,
      decalage: { x: 10, y: -5 },
    });
    expect(c.echelle).toBe(2);
    expect(c.hauteurCadre).toBe(300 * 2 + MARGE_GRAPHE * 2);
    expect(c.largeurCadre).toBe(1000 + MARGE_GRAPHE * 2);
    expect(c.origineX).toBe(MARGE_GRAPHE + 10);
    expect(c.origineY).toBe(MARGE_GRAPHE - 5);
  });
});

describe('valeurs résumées', () => {
  it('couverture : indisponible sans exigence applicable, jamais 0 % fictif', () => {
    expect(pourcentageCouverture(null)).toBeNull();
    expect(pourcentageCouverture({ testees: 0, applicables: 0 })).toBeNull();
    expect(pourcentageCouverture({ testees: 0, applicables: 12 })).toBe(0);
    expect(pourcentageCouverture({ testees: 2, applicables: 3 })).toBe(67);
    expect(pourcentageCouverture({ testees: 5, applicables: 3 })).toBe(100);
  });

  it('jauge des retards : piste vide sans élément ouvert', () => {
    expect(partEnRetard({ ouverts: 0, enRetard: 0 })).toBe(0);
    expect(partEnRetard({ ouverts: 4, enRetard: 1 })).toBe(25);
    expect(partEnRetard({ ouverts: 2, enRetard: 5 })).toBe(100);
  });
});

describe('Cadrage du bureau Verre', () => {
  it('centre les fournisseurs sur la hauteur de l’arbre', () => {
    const { places, largeur, hauteur } = disposer([carte('p', null)], { p: 500 });
    const { placees, bas } = placerFournisseurs([{ scopes: ['p'] }, { scopes: ['p'] }], places, {
      vertical: false,
      largeurArbre: largeur,
      hauteurArbre: hauteur,
      centrer: true,
    });
    expect(placees[0]!.y).toBe(hauteur - bas);
    expect(placees[1]!.y).toBeGreaterThan(placees[0]!.y + HAUTEUR_FOURNISSEUR);
  });
  it('adapte les deux axes en préservant la lisibilité et le zoom manuel', () => {
    const options = { largeurZone: 1100, hauteurZone: 548, largeur: 700, hauteur: 600, zoom: null, vertical: false };
    const vue = cadrer(options);
    expect(vue.echelle).toBeCloseTo(500 / 600);
    expect(vue.origineY).toBeCloseTo(MARGE_GRAPHE);
    expect(vue.origineX * 2 + options.largeur * vue.echelle).toBeCloseTo(options.largeurZone);
    expect(cadrer({ ...options, hauteur: 2000 }).echelle).toBe(0.8);
    expect(cadrer({ ...options, zoom: 1.25 }).echelle).toBe(1.25);
  });
});

describe('câblage des fournisseurs par voies (style « Verre »)', () => {
  // Racine « p » et deux enfants « a » (à gauche) et « b » (à droite) ; f1 et f2 sur p, f2 aussi sur b, f3 sur a.
  const cartes = [carte('p', null), carte('a', 'p'), carte('b', 'p')];
  const { places, largeur, hauteur } = disposer(cartes, { p: 200, a: 200, b: 200 });
  const fournisseurs = [
    { id: 'f1', scopes: ['p'] },
    { id: 'f2', scopes: ['p', 'b'] },
    { id: 'f3', scopes: ['a'] },
  ];
  const { placees, colonneX } = placerFournisseurs(fournisseurs, places, {
    vertical: false,
    largeurArbre: largeur,
    hauteurArbre: hauteur,
    centrer: true,
    voies: 3,
  });
  const cables = cablerFournisseurs(places, placees, colonneX);
  const verticales = (d: string) => [...d.matchAll(/Q(\d+(?:\.\d+)?) /g)].map((m) => Number(m[1]));

  it('un tracé par périmètre porteur, chacun sur sa voie, entre l’arbre et la colonne', () => {
    expect(cables.map((c) => c.id)).toEqual(['p', 'a', 'b']);
    const voies = cables.map((c) => verticales(c.d)[0]!);
    expect(new Set(voies).size).toBe(3);
    expect(voies[0]! - voies[1]!).toBe(PAS_VOIE);
    for (const x of voies) {
      expect(x).toBeGreaterThan(largeur);
      expect(x).toBeLessThan(colonneX);
    }
  });
  it('part du flanc droit de la carte et arrive sur le flanc gauche de chaque fournisseur', () => {
    const p = place(places, 'p');
    expect(cables[0]!.noeuds[0]).toEqual({ x: p.x + p.largeur, y: p.y + p.hauteur / 2 });
    expect(cables[0]!.noeuds.filter((n) => n.x === colonneX)).toHaveLength(2);
    expect(cables[0]!.d).toContain(`H${colonneX}`);
  });
  it('deux périmètres sur un même fournisseur : deux arrivées distinctes sur son flanc', () => {
    const f2 = placees.find((f) => f.fournisseur.id === 'f2')!;
    const arrivees = cables
      .flatMap((c) => c.noeuds)
      .filter((n) => n.x === colonneX && n.y > f2.y && n.y < f2.y + HAUTEUR_FOURNISSEUR);
    expect(arrivees).toHaveLength(2);
    expect(arrivees[0]!.y).not.toBe(arrivees[1]!.y);
  });
  it('une carte suivie d’une voisine sur sa rangée sort par le dessus de la rangée', () => {
    const a = place(places, 'a');
    expect(
      cables[1]!.d.startsWith(`M${a.x + a.largeur} ${a.y + a.hauteur / 2} H${a.x + a.largeur + 13} V${a.y - 22}`),
    ).toBe(true);
    const b = place(places, 'b');
    expect(cables[2]!.noeuds[0]).toEqual({ x: b.x + b.largeur, y: b.y + b.hauteur / 2 });
    expect(cables[2]!.d).not.toContain(`V${b.y - 22}`);
  });
  it('un seul fournisseur à hauteur de la carte : un trait droit', () => {
    const seule = disposer([carte('p', null)], { p: 200 });
    const pose = placerFournisseurs([{ scopes: ['p'] }], seule.places, {
      vertical: false,
      largeurArbre: seule.largeur,
      hauteurArbre: seule.hauteur,
      centrer: true,
      voies: 1,
    });
    expect(cablerFournisseurs(seule.places, pose.placees, pose.colonneX)[0]!.d).toBe(
      `M${LARGEUR_CARTE} 100 H${pose.colonneX}`,
    );
  });
  it('l’écart avec la colonne s’élargit quand les voies sont nombreuses', () => {
    expect(decalageFournisseurs(0)).toBe(decalageFournisseurs(2));
    expect(decalageFournisseurs(8)).toBeGreaterThan(decalageFournisseurs(2));
    expect(decalageFournisseurs(8) - decalageFournisseurs(7)).toBe(PAS_VOIE);
  });
  it('liaison parent → enfant : coude arrondi vers l’enfant, départ et arrivée inchangés', () => {
    const d = cheminLien(place(places, 'p'), place(places, 'a'), false, 10);
    const p = place(places, 'p');
    expect(d.startsWith(`M${p.x + p.largeur / 2} 200`)).toBe(true);
    expect(d).toContain(' Q');
    expect(d.endsWith(`V${200 + ECART_Y}`)).toBe(true);
    expect(cheminLien(place(places, 'p'), place(places, 'a'), false)).not.toContain('Q');
  });
});

describe('cadrage automatique sur grand écran (style « Verre »)', () => {
  const petit = { largeurZone: 1900, hauteurZone: 900, largeur: 900, hauteur: 500, zoom: null, vertical: false };
  it('un petit graphe grandit jusqu’à la limite donnée, sans elle il garde sa taille réelle', () => {
    expect(cadrer(petit).echelle).toBe(1);
    expect(cadrer({ ...petit, agrandir: 1.3 }).echelle).toBe(1.3);
  });
  it('il ne dépasse jamais la zone, et le zoom choisi à la main l’emporte', () => {
    const vue = cadrer({ ...petit, hauteur: 800, agrandir: 1.3 });
    expect(vue.echelle).toBeCloseTo((900 - MARGE_GRAPHE * 2) / 800);
    expect(vue.echelle * 800).toBeLessThanOrEqual(900);
    expect(cadrer({ ...petit, agrandir: 1.3, zoom: 0.5 }).echelle).toBe(0.5);
  });
});
