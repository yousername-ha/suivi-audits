/* Cartographie, style « Verre » (décisions du RSSI du 03/12/2026, prototype, variante « nom court agrandi ») : la carte
   reste entière ; quand le nom d'une case ferait moins de 13 px à l'écran, il est écrit sur une ligne à 13 px à l'écran
   (13 / zoom unités, graisse 600), coupé par « … » s'il ne tient pas dans la case, masqué si la case est trop petite ; les
   autres libellés sont masqués sous leur seuil ; le nom complet s'affiche au survol ou au focus clavier quand le nom écrit
   est coupé ou masqué. Au-delà du seuil, rendu normal. Hors du style « Verre » et dans les exports, rien ne change.
   Objets fictifs, rendu statique sans réseau (mesure des textes : estimation prudente). */
import { texteRendu } from './rendu-statique';
import type { CartoObject, FrameObject, MapNode } from '@suivi/shared/carto';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ETIQUETTE, EtiquetteNoeud, nomNoeud, placerEtiquette } from '../src/carto/Etiquette';
import {
  LIBELLE_MIN_ECRAN,
  Noeud,
  ZoomLibelles,
  couperLigne,
  estimerLargeur,
  libelleLisible,
  mesureur,
  nomAgrandi,
  NOM_LIGNES_MAX,
  type EtatNoeud,
} from '../src/carto/rendu';

const svg = (n: ReactNode, k?: number | null) =>
  renderToStaticMarkup(
    createElement(
      'svg',
      null,
      k === undefined
        ? n
        : createElement(ZoomLibelles.Provider, { value: k === null ? null : { k, mesurer: estimerLargeur } }, n),
    ),
  ).replace(/&#x27;/g, '’');
const textes = (h: string) => [...h.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map((m) => texteRendu(m[1]!));
/** Attributs de chaque texte : taille et graisse. */
const tailles = (h: string) =>
  [...h.matchAll(/<text([^>]*)>/g)].map((m): [number, string] => [
    Number(/font-size="([^"]+)"/.exec(m[1]!)?.[1]),
    /font-weight="([^"]+)"/.exec(m[1]!)?.[1] ?? '',
  ]);

const etat: EtatNoeud = {
  sel: false,
  dim: false,
  hit: false,
  edit: false,
  src: false,
  view: 'context',
  std: ['ISO 27001'],
  cont: false,
  inaccessible: false,
};
const processus: CartoObject = {
  ref: 'process:fictif-1',
  type: 'process',
  name: 'Achats',
  code: 'PR9',
  family: 'Support',
  scope: 'in',
  std: ['ISO 27001'],
};
const LONG = 'Gestion fictive des achats et des prestataires';
const petit: MapNode = { x: 100, y: 200, w: 160, h: 80, label: 'Achats' };
const carte: MapNode = { x: 100, y: 200, w: 240, h: 100, label: 'Achats' };
const noeud = (k?: number | null, o: CartoObject = processus, n: MapNode = carte) =>
  svg(createElement(Noeud, { ref_: o.ref, n, o, st: etat }), k);
const DEFAUT_1440 = 0.5331;

describe('libellés de la carte : seuil de 13 px à l’écran', () => {
  it('seuil : taille du dessin × zoom', () => {
    expect(LIBELLE_MIN_ECRAN).toBe(13);
    expect(libelleLisible(12.5, 1.04)).toBe(true);
    expect(libelleLisible(12.5, 1)).toBe(false);
    expect(libelleLisible(19, 0.7)).toBe(true);
    expect(libelleLisible(19, 0.68)).toBe(false);
    expect(libelleLisible(10.5, 1.25)).toBe(true);
    expect(libelleLisible(10.5, 1.2)).toBe(false);
  });

  it('sans contexte (exports, autres styles) : tout est dessiné comme avant, sans marque de coupe', () => {
    expect(libelleLisible(10.5, null)).toBe(true);
    const h = noeud();
    expect(textes(h)).toEqual(['PR9', 'Achats', 'Processus de support', 'Dans le périmètre']);
    expect(noeud(null)).toBe(h);
    expect(h).not.toContain('data-nom-coupe');
    expect(noeud(undefined, { ...processus, name: LONG })).not.toContain('data-nom-coupe');
  });
});

describe('sous le seuil : nom court agrandi sur une ligne, autres libellés masqués', () => {
  it('zoom par défaut à 1440 (0,53) : le nom seul, à 13 px à l’écran, graisse 600 ; icône et pastilles restent', () => {
    const h = noeud(DEFAUT_1440);
    expect(textes(h)).toEqual(['Achats']);
    const [[fs, graisse]] = tailles(h) as [[number, string]];
    expect(fs * DEFAUT_1440).toBeCloseTo(13, 6);
    expect(graisse).toBe('600');
    expect(h).not.toContain('data-nom-coupe');
    expect(h).toContain('aria-label="Processus — Achats"');
    expect(h).toContain('class="ic c-accent-s"');
    // La pastille « Dans le périmètre » garde sa forme et sa coche ; seul son texte (10,5) est masqué.
    expect(h).toContain('<rect x="156" y="275" width="126" height="18" rx="9" class="c-doux">');
    expect(h).toContain('class="c-coche"');
  });

  it('nom trop long : sur trois lignes au plus, coupé entre les mots, « … » en fin s’il ne tient pas, jamais plus large que la case, marqué coupé (étiquette au survol)', () => {
    const h = noeud(DEFAUT_1440, { ...processus, name: LONG });
    // Un seul texte, une ligne par tspan (critique « Verre » du 08/12/2026, F10).
    expect(textes(h)).toHaveLength(1);
    const lignes = [...h.matchAll(/<tspan[^>]*>([\s\S]*?)<\/tspan>/g)].map((m) => m[1]!.trim());
    expect(lignes.length).toBeGreaterThanOrEqual(1);
    expect(lignes.length).toBeLessThanOrEqual(NOM_LIGNES_MAX);
    const x = Number(/<text x="([^"]+)"/.exec(h)?.[1]);
    expect(x).toBe(100 + 12 + 42);
    for (const l of lignes) expect(x + estimerLargeur(l, 13 / DEFAUT_1440)).toBeLessThanOrEqual(carte.x + carte.w - 8);
    // Coupé entre les mots : chaque ligne sauf la dernière est faite de mots entiers du nom, dans l'ordre.
    const ecrit = lignes.join(' ');
    const complet = ecrit === LONG;
    if (!complet) {
      expect(ecrit.endsWith('…')).toBe(true);
      expect(LONG.startsWith(ecrit.slice(0, -1).trimEnd())).toBe(true);
      expect(h).toContain('data-nom-coupe=""');
    }
    for (const l of lignes.slice(0, -1)) expect(LONG.split(' ')).toEqual(expect.arrayContaining(l.split(' ')));
    expect(ecrit.replace(/…$/, '').length).toBeGreaterThan(12);
  });

  it('cases du jeu fictif à 1440 : processus 200 × 96 et partie intéressée 212 × 66 gardent 7 lettres au moins, même à l’estimation prudente', () => {
    const z = { k: DEFAUT_1440, mesurer: estimerLargeur };
    for (const [w, h] of [
      [200, 96],
      [212, 66],
    ] as const) {
      const r = nomAgrandi(LONG, z, { y: 0, h }, { x0: 54, x1: w - 8, cy: 31 });
      expect(r?.texte.length, `${w} × ${h}`).toBeGreaterThanOrEqual(8);
    }
  });

  it('case trop petite pour la hauteur du nom : rien d’écrit, marquée coupée', () => {
    const h = noeud(0.2, processus, { ...carte, h: 66 });
    expect(textes(h)).toEqual([]);
    expect(h).toContain('data-nom-coupe=""');
  });

  it('juste sous le seuil (1) : toujours agrandi à 13 ; au seuil (1,04) le nom normal (12,5, gras) ; puis chaque libellé à son seuil', () => {
    expect(tailles(noeud(1))).toEqual([[13, '600']]);
    expect(textes(noeud(1.04))).toEqual(['Achats']);
    expect(tailles(noeud(1.04))).toEqual([[12.5, '700']]);
    expect(textes(noeud(1.19))).toEqual(['Achats', 'Processus de support']);
    expect(textes(noeud(1.24))).toEqual(['PR9', 'Achats', 'Processus de support', 'Dans le périmètre']);
    expect(noeud(1.24)).not.toContain('data-nom-coupe');
  });

  it('au-delà du seuil, un nom raccourci par le rendu normal est marqué coupé (étiquette au survol)', () => {
    const h = noeud(1.3, { ...processus, name: LONG }, petit);
    expect(textes(h).some((l) => l.endsWith('…'))).toBe(true);
    expect(h).toContain('data-nom-coupe=""');
  });

  it('couloir et périmètre : titre agrandi sur une ligne sous leur seuil (19 : 0,68 ; 17 : 0,76), normal au-delà', () => {
    const couloir: FrameObject = {
      ref: 'lane:fictif',
      type: 'lane',
      name: 'Pilotage',
      sub: 'Diriger, piloter et améliorer le système de management',
      fam: 'pil',
      mapOnly: true,
    };
    const n: MapNode = { x: 0, y: 0, w: 800, h: 300, label: 'Pilotage' };
    const h = (k: number) =>
      svg(createElement(Noeud, { ref_: couloir.ref, n, o: couloir, st: { ...etat, cont: true } }), k);
    expect(textes(h(0.6))).toEqual(['Pilotage']);
    expect(tailles(h(0.6))[0]![0] * 0.6).toBeCloseTo(13, 6);
    expect(textes(h(0.69))).toEqual(['Pilotage']);
    expect(tailles(h(0.69))).toEqual([[19, '700']]);
    expect(textes(h(1))).toEqual(['Pilotage', 'Diriger, piloter et améliorer le système de management']);
    const perimetre: CartoObject = { ref: 'scope', type: 'scope', name: 'Périmètre fictif', std: [] };
    const p = svg(
      createElement(Noeud, {
        ref_: 'scope',
        n: { x: 0, y: 0, w: 1128, h: 498, label: '' },
        o: perimetre,
        st: { ...etat, cont: true },
      }),
      DEFAUT_1440,
    );
    expect(textes(p)).toEqual(['Périmètre SMSI']);
  });
});

describe('coupe d’une ligne et place du nom agrandi', () => {
  const m = estimerLargeur;
  it('texte entier s’il tient ; sinon le plus long début suivi de « … », sans ponctuation pendante ; null si rien ne tient', () => {
    expect(couperLigne('Achats', 1000, 10, m)).toEqual({ texte: 'Achats', coupe: false });
    expect(couperLigne('Achats  et\nprestataires', 1000, 10, m)).toEqual({
      texte: 'Achats et prestataires',
      coupe: false,
    });
    expect(couperLigne('Achats, prestataires', 6.2 * 9, 10, m)).toEqual({ texte: 'Achats…', coupe: true });
    expect(couperLigne('Achats', 6.2 * 1.5, 10, m)).toBeNull();
    expect(couperLigne('', 1000, 10, m)).toBeNull();
  });

  it('jamais plus large que la place donnée, quelle que soit la largeur', () => {
    for (let l = 10; l < 400; l += 7) {
      const r = couperLigne(LONG, l, 12, m);
      if (r) expect(m(r.texte, 12)).toBeLessThanOrEqual(l);
    }
  });

  it('nom agrandi : 13 / zoom unités, centré sur la ligne demandée mais toujours dans la hauteur de la case', () => {
    const z = { k: 0.5, mesurer: m };
    const r = nomAgrandi('Achats', z, { y: 100, h: 80 }, { x0: 10, x1: 400, cy: 130 });
    expect(r).toMatchObject({ texte: 'Achats', coupe: false, x: 10, fs: 26 });
    expect(r!.y).toBeCloseTo(130 + 0.35 * 26, 6);
    const bas = nomAgrandi('Achats', z, { y: 100, h: 80 }, { x0: 10, x1: 400, cy: 175 });
    expect(bas!.y).toBeCloseTo(100 + 80 - 2 - 13 + 0.35 * 26, 6);
    const milieu = nomAgrandi('Achats', z, { y: 100, h: 80 }, { x0: 10, x1: 400, haut: 110, milieu: true });
    expect(milieu!.x).toBe(205);
    expect(nomAgrandi('Achats', z, { y: 100, h: 29 }, { x0: 10, x1: 400 })).toBeNull();
  });

  it('mesure : estimation prudente sans navigateur (aucun canevas en test)', () => {
    expect(mesureur('Inter, sans-serif')).toBe(estimerLargeur);
    expect(mesureur('')).toBe(estimerLargeur);
  });

  it('nom affiché dans l’étiquette : celui de l’objet, sinon le libellé conservé, sinon la référence', () => {
    expect(nomNoeud('process:fictif-1', petit, processus)).toBe('Achats');
    expect(nomNoeud('process:disparu', { ...petit, label: 'Ancien nom fictif' }, undefined)).toBe('Ancien nom fictif');
    expect(nomNoeud('process:disparu', { ...petit, label: '' }, undefined)).toBe('process:disparu');
  });
});

describe('étiquette du nom au survol ou au focus : taille fixe, au-dessus de l’objet, dans la zone', () => {
  const vp = { x: 40, y: 20, k: 0.5 };
  const zone = { w: 1000, h: 600 };

  it('centrée au-dessus de l’objet', () => {
    // Objet : centre x = 40 + (100 + 80) × 0,5 = 130 ; haut = 20 + 200 × 0,5 = 120.
    const p = placerEtiquette(petit, vp, zone);
    expect(p.dessous).toBe(false);
    expect(p.y).toBe(120 - ETIQUETTE.ecart - ETIQUETTE.hauteur);
    // Cadre de 320 centré sur 130 : il sortirait à gauche, il est donc posé sur la marge et la plaque calée à gauche.
    expect(p.x).toBe(ETIQUETTE.marge);
    expect(p.calage).toBe('gauche');
    const loin = placerEtiquette({ ...petit, x: 1000 }, vp, zone);
    expect(loin.x).toBe(40 + 1080 * 0.5 - ETIQUETTE.largeur / 2);
    expect(loin.calage).toBe('centre');
  });

  it('au-dessous quand l’objet touche le haut de la zone ; jamais hors de la zone en largeur', () => {
    const p = placerEtiquette({ ...petit, y: 0 }, vp, zone);
    expect(p.dessous).toBe(true);
    expect(p.y).toBe(20 + 80 * 0.5 + ETIQUETTE.ecart);
    const bord = placerEtiquette({ ...petit, x: 1900 }, vp, zone);
    expect(bord.x).toBe(zone.w - ETIQUETTE.largeur - ETIQUETTE.marge);
    expect(bord.calage).toBe('droite');
  });

  it('rendu : surcouche masquée aux lecteurs d’écran (le nom est déjà dans aria-label), placée par attributs, sans style en ligne', () => {
    const h = renderToStaticMarkup(
      createElement(EtiquetteNoeud, {
        nom: 'Achats fictifs',
        place: { x: 12, y: 34, dessous: true, calage: 'centre' },
      }),
    );
    expect(h).toContain('<svg class="carte-surcouche carte-etiquettes" aria-hidden="true">');
    expect(h).toContain(`<foreignObject x="12" y="34" width="${ETIQUETTE.largeur}" height="${ETIQUETTE.hauteur}">`);
    expect(h).toContain(
      '<div class="carte-etiquette carte-etiquette--dessous"><span class="carte-etiquette-nom">Achats fictifs</span></div>',
    );
    expect(h).not.toContain('style=');
    const cale = renderToStaticMarkup(
      createElement(EtiquetteNoeud, {
        nom: 'Achats fictifs',
        place: { x: 4, y: 34, dessous: false, calage: 'gauche' },
      }),
    );
    expect(cale).toContain('<div class="carte-etiquette carte-etiquette--dessus carte-etiquette--gauche">');
  });
});

const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
describe('style « Verre » seulement, cartographie seulement', () => {
  it('le canevas ne masque et n’étiquette que sur demande (lisibilite), sinon rendu inchangé', () => {
    const c = src('carto/Canevas.tsx');
    expect(c).toContain('lisibilite?: boolean;');
    expect(c).toContain('<ZoomLibelles.Provider value={lisibilite}>{contenu}</ZoomLibelles.Provider>');
    expect(c).toContain('getComputedStyle(svg.current).fontFamily');
    expect(c).toMatch(
      /\{p\.lisibilite && <EtiquetteSurvol svg=\{svg\} scene=\{p\.scene\} vp=\{vp\} zone=\{size\} \/>\}/,
    );
  });

  it('la page Cartographie la demande en style « Verre » ; la carte des risques et les exports restent inchangés', () => {
    expect(src('pages/Cartographie.tsx')).toContain('lisibilite={verre}');
    expect(src('pages/Cartographie.tsx')).toContain("useMe().appearance.style === 'verre'");
    expect(src('grc/RiskMap.tsx')).not.toContain('lisibilite');
    expect(src('carto/exports.tsx')).not.toContain('ZoomLibelles');
  });

  it('étiquette : survol de la souris ou du stylet (pas le toucher), focus clavier seulement (pas le clic), nom coupé ou masqué', () => {
    const e = src('carto/Etiquette.tsx');
    expect(e).toContain("if (e.pointerType === 'touch') return;");
    expect(e).toContain(':focus-visible');
    expect(e).toContain("el.addEventListener('focusin', entree);");
    expect(e).toContain("el.addEventListener('pointerleave', sortie);");
    // Seulement quand le nom écrit dans la case est coupé ou masqué (marque posée par le rendu).
    expect(e).toContain("hasAttribute('data-nom-coupe')");
    expect(e).toContain('if (!ref || !trouve || !coupe) return null;');
  });
});

const verre = readFileSync(new URL('../../../packages/ui/src/verre.css', import.meta.url), 'utf8');
describe('verre.css : étiquette lisible', () => {
  const corps = (s: string) =>
    new RegExp(`${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(verre)?.[1] ?? '';
  it('13 px au moins (14 px par défaut), graisse 600, texte fort sur surface opaque du verre, trois lignes au plus', () => {
    const nom = corps("html[data-style='verre'] .carte-etiquette-nom");
    expect(nom).toMatch(/font-size: max\(var\(--verre-texte-min\), 0\.875rem\);/);
    expect(nom).toMatch(/font-weight: 600;/);
    expect(nom).toMatch(/color: var\(--verre-texte-fort\);/);
    expect(nom).toMatch(/background: var\(--verre-surface-opaque\);/);
    expect(nom).toMatch(/-webkit-line-clamp: 3;/);
  });
  it('étiquette inerte au pointeur, posée au bas du cadre au-dessus de l’objet, en haut au-dessous, calée près d’un bord', () => {
    expect(corps("html[data-style='verre'] .carte-etiquette")).toMatch(/align-items: flex-end;/);
    expect(corps("html[data-style='verre'] .carte-etiquette")).toMatch(/pointer-events: none;/);
    expect(corps("html[data-style='verre'] .carte-etiquette--dessous")).toMatch(/align-items: flex-start;/);
    expect(corps("html[data-style='verre'] .carte-etiquette--gauche")).toMatch(/justify-content: flex-start;/);
    expect(corps("html[data-style='verre'] .carte-etiquette--droite")).toMatch(/justify-content: flex-end;/);
  });
});
