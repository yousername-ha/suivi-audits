/* Mode clair sobre du style « Verre » (demande du RSSI du 02/12/2026 : « la clarté avant tout, pas de texte gras inutile »).
   La feuille verre-clair.css ne touche jamais le mode sombre ni les autres styles : chaque règle est limitée à
   html[data-style='verre'][data-mantine-color-scheme='light']. Elle ne porte que des couleurs et des aplats : la typographie
   (graisses de 500 à 700, 13 px au moins) vaut pour les deux modes et se trouve dans verre-sobre.css
   (verre-sobre-css.test.ts). Jetons clairs de verre.css contrastés (AA) et sans reflet ni lueur. Sur le modèle de
   verre-css.test.ts. La teinte « Nuit technique » et sa feuille verre-nuit.css sont retirées (décision du RSSI du
   06/12/2026) : les tests qui la vérifiaient vérifient désormais son absence. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/tokens.ts';

const lire = (f: string) =>
  readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = lire('verre-clair.css');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme='light']";

interface Regle {
  prelude: string;
  corps: string;
}
/** Règles de premier niveau d'une feuille (accolades équilibrées). */
function regles(texte: string): Regle[] {
  const out: Regle[] = [];
  let i = 0;
  while (i < texte.length) {
    const ouvre = texte.indexOf('{', i);
    if (ouvre < 0) {
      expect(texte.slice(i).trim(), 'texte hors règle').toBe('');
      break;
    }
    let profondeur = 0,
      j = ouvre;
    for (; j < texte.length; j++) {
      if (texte[j] === '{') profondeur++;
      else if (texte[j] === '}' && --profondeur === 0) break;
    }
    out.push({ prelude: texte.slice(i, ouvre).trim(), corps: texte.slice(ouvre + 1, j) });
    i = j + 1;
  }
  return out;
}
/** Sélecteurs d'une liste, séparés aux virgules de premier niveau (hors parenthèses de :is(), :not(), :has()). */
function selecteurs(prelude: string): string[] {
  const out: string[] = [];
  let profondeur = 0,
    debut = 0;
  for (let k = 0; k < prelude.length; k++) {
    if (prelude[k] === '(') profondeur++;
    else if (prelude[k] === ')') profondeur--;
    else if (prelude[k] === ',' && profondeur === 0) {
      out.push(prelude.slice(debut, k).trim());
      debut = k + 1;
    }
  }
  out.push(prelude.slice(debut).trim());
  return out.map((s) => s.replace(/\s+/g, ' '));
}
/** Toutes les règles de style, y compris celles des blocs @media et @supports. */
function toutes(texte: string): Regle[] {
  return regles(texte).flatMap((r) => (r.prelude.startsWith('@') ? toutes(r.corps) : [r]));
}
/** Corps de la règle dont la liste de sélecteurs (blancs normalisés) contient `morceau`. */
const corpsAvec = (morceau: string) =>
  toutes(css)
    .filter((r) => r.prelude.replace(/\s+/g, ' ').includes(morceau))
    .map((r) => r.corps)
    .join('\n');
/** Valeur d'un jeton dans un bloc. */
const jeton = (bloc: string, nom: string) => new RegExp(`--${nom}:\\s*(#[0-9a-f]{6});`).exec(bloc)?.[1] ?? '';

describe('verre-clair.css : limitée au mode clair du style « Verre »', () => {
  const liste = toutes(css);

  it('la feuille contient des règles (lecture réussie)', () => {
    // 18 règles de couleur depuis que la typographie est commune aux deux modes (verre-sobre.css, 02/12/2026).
    expect(liste.length).toBeGreaterThan(15);
  });

  it("chaque sélecteur commence par html[data-style='verre'][data-mantine-color-scheme='light']", () => {
    const hors = liste.flatMap((r) => selecteurs(r.prelude).filter((s) => !s.startsWith(PORTEE)));
    expect(hors).toEqual([]);
  });

  it('ni @font-face, ni @import, ni @keyframes, ni :root ; aucun !important', () => {
    expect(css).not.toMatch(/@(import|font-face|keyframes|layer|property)\b/);
    expect(css).not.toMatch(/:root\b/);
    expect(css).not.toContain('!important');
  });

  it('plus aucune règle propre à la teinte « Nuit technique » (retirée le 06/12/2026)', () => {
    // Trait de l'onglet actif, marque et code de processus de l'essai : règles retirées avec la teinte.
    const nuit = liste.flatMap((r) => selecteurs(r.prelude)).filter((s) => s.includes('data-teinte'));
    expect(nuit).toEqual([]);
    expect(css).not.toMatch(/--nuit-|#0f766e|#115e59/);
  });

  it('exportée par la charte', () => {
    const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    expect(pkg).toContain('"./verre-clair.css": "./src/verre-clair.css"');
  });
});

describe('verre-clair.css : couleurs et aplats seulement, la typographie est commune aux deux modes', () => {
  it('ni graisse, ni taille, ni capitales, ni espacement des lettres, ni police : tout est dans verre-sobre.css', () => {
    expect(css).not.toMatch(
      /(font-weight|font-size|font-family|letter-spacing|text-transform|--mantine-font-weight-\w+):/,
    );
  });

  it('surtitres et en-têtes de colonnes en teinte secondaire', () => {
    expect(corpsAvec('.data-table :is(thead th, thead th:first-child, .mantine-Table-th)')).toMatch(
      /color:\s*var\(--verre-secondaire-2\);/,
    );
    expect(corpsAvec('.pc-etiquette')).toMatch(/color:\s*var\(--verre-secondaire-2\);/);
  });

  it('pastille des rappels lisible : rouge foncé à 4,5:1 au moins sous le texte blanc', () => {
    const cloche = corpsAvec(`${PORTEE} .cloche-rappels__nombre`);
    const fond = /background:\s*(#[0-9a-f]{6});/.exec(cloche)?.[1] ?? '';
    expect(contrast('#ffffff', fond)).toBeGreaterThanOrEqual(4.5);
  });

  it('dalle phare du tableau de bord : ni halo, ni prisme, ombre douce du verre', () => {
    const phare = toutes(css).find((r) => r.prelude === `${PORTEE} .tdb .tdb-dalle.tdb-bandeau`)?.corps ?? '';
    expect(phare).toMatch(/border-color:/);
    expect(phare).toMatch(/box-shadow:\s*var\(--verre-ombre-douce\);/);
    expect(phare).not.toMatch(/acr-prisme|acr-halo/);
  });

  it('aucune lueur ni ombre de texte ajoutée (box-shadow : jetons du verre ou none)', () => {
    for (const m of css.matchAll(/box-shadow:\s*([^;]+);/g))
      expect(m[1]!.trim()).toMatch(/^(none|var\(--verre-(ombre-douce|primaire-ombre)\))$/);
    for (const m of css.matchAll(/text-shadow:\s*([^;]+);/g)) expect(m[1]!.trim()).toBe('none');
  });
});

describe('jetons clairs : texte foncé non noir, secondaire AA, ni reflet ni lueur', () => {
  const verre = regles(lire('verre.css')).find((r) => r.prelude === PORTEE)?.corps ?? '';
  const nuitRetiree = () => expect(existsSync(new URL('../src/verre-nuit.css', import.meta.url))).toBe(false);
  const fondPage = (bloc: string) => jeton(bloc, 'verre-fond-page');

  it.each([['Verre', () => verre]])('%s : textes contrastés sur le blanc et sur le fond de page', (_nom, bloc) => {
    const b = bloc();
    const fond = fondPage(b);
    expect(fond).toMatch(/^#[0-9a-f]{6}$/);
    for (const nom of ['verre-texte', 'verre-texte-fort']) {
      const c = jeton(b, nom);
      expect(c, nom).not.toBe('#000000');
      expect(contrast(c, '#ffffff'), nom).toBeGreaterThanOrEqual(12);
      expect(contrast(c, '#ffffff'), nom).toBeLessThan(17);
    }
    for (const nom of ['verre-secondaire', 'verre-secondaire-2', 'verre-discret']) {
      const c = jeton(b, nom);
      expect(contrast(c, '#ffffff'), nom).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c, fond), nom).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each([['Verre', () => verre]])('%s : aucun reflet, ombres courtes, bouton principal sans lueur', (_nom, bloc) => {
    const b = bloc();
    expect(b).toMatch(/--verre-reflet:\s*0 0 transparent;/);
    expect(b).toMatch(/--verre-creux-ombre:\s*0 0 transparent;/);
    for (const nom of ['verre-ombre', 'verre-ombre-douce', 'verre-primaire-ombre']) {
      const v = new RegExp(`--${nom}:\\s*([^;]+);`).exec(b)?.[1] ?? '';
      expect(v, nom).not.toBe('');
      // Flou de 20 px au plus, opacité de 0,2 au plus.
      for (const m of v.matchAll(/(\d+)px rgba\([^)]*,\s*([\d.]+)\)/g)) {
        expect(Number(m[1]), nom).toBeLessThanOrEqual(20);
        expect(Number(m[2]), nom).toBeLessThanOrEqual(0.2);
      }
    }
  });

  // Anciens cas « Nuit technique » des deux tests ci-dessus : la teinte est retirée, Verre violet est le seul jeu de jetons
  // clairs (aucune autre règle claire ne redéfinit le texte ni le fond de page).
  it('Nuit technique retirée : textes et fond de page clairs ne viennent que de Verre violet', () => {
    nuitRetiree();
    const autres = regles(lire('verre.css')).filter(
      (r) => r.prelude !== PORTEE && /--verre-(texte|fond-page):/.test(r.corps) && r.prelude.includes("='light'"),
    );
    expect(autres.map((r) => r.prelude)).toEqual([]);
    expect(css).not.toMatch(/--verre-(texte|texte-fort|secondaire|secondaire-2|discret|fond-page):/);
  });
  it('Nuit technique retirée : reflets et ombres clairs ne viennent que de Verre violet', () => {
    nuitRetiree();
    expect(css).not.toMatch(/--verre-(reflet|creux-ombre|ombre|ombre-douce|primaire-ombre):/);
  });

  it('Verre clair : verre sans liseré lumineux ni lueur dans la surface', () => {
    nuitRetiree();
    const surface = /--verre-surface:\s*([^;]+);/.exec(verre)?.[1] ?? '';
    expect(surface).toMatch(/^linear-gradient\(/);
    expect(surface).not.toContain('nuit-lisere');
    expect(surface).not.toContain('radial-gradient');
  });
});
