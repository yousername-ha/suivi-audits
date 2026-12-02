/* Mode clair sobre du style « Verre » (demande du RSSI du 02/12/2026 : « la clarté avant tout, pas de texte gras inutile »).
   La feuille verre-clair.css ne touche jamais le mode sombre ni les autres styles : chaque règle est limitée à
   html[data-style='verre'][data-mantine-color-scheme='light']. Graisses de 500 à 700 (700 pour les seuls grands chiffres),
   13 px au moins ; jetons clairs de verre.css et verre-nuit.css contrastés (AA) et sans reflet ni lueur. Sur le modèle de
   verre-css.test.ts et verre-nuit-css.test.ts. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/tokens.ts';

const lire = (f: string) =>
  readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = lire('verre-clair.css');
const PORTEE = "html[data-style='verre'][data-mantine-color-scheme='light']";
const NUIT = `${PORTEE}[data-teinte='nuit']`;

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
    expect(liste.length).toBeGreaterThan(30);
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

  it('les règles propres à l’essai « Nuit technique » portent sa teinte après la portée du mode clair', () => {
    const nuit = liste.flatMap((r) => selecteurs(r.prelude)).filter((s) => s.includes("[data-teinte='nuit']"));
    expect(nuit.length).toBeGreaterThan(3);
    for (const s of nuit) expect(s.startsWith(NUIT), s).toBe(true);
  });

  it('exportée par la charte', () => {
    const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    expect(pkg).toContain('"./verre-clair.css": "./src/verre-clair.css"');
  });
});

describe('verre-clair.css : graisses sobres', () => {
  it('graisses de 500 à 700, et 700 pour les seuls grands chiffres', () => {
    const graisses = [...css.matchAll(/font-weight:\s*(\d+);/g)].map((m) => Number(m[1]));
    expect(graisses.length).toBeGreaterThan(20);
    for (const g of graisses) expect([500, 600, 700]).toContain(g);
    const lourdes = toutes(css).filter((r) => /font-weight:\s*700;/.test(r.corps));
    expect(lourdes).toHaveLength(1);
    expect(lourdes[0]!.prelude).toContain('.na-stats dd');
    expect(lourdes[0]!.prelude).toContain('.pc-niveau__libelle');
  });

  it('texte courant en 500 : corps de page, texte Mantine ; mots en relief en 600', () => {
    const racine = toutes(css).find((r) => r.prelude === PORTEE)?.corps ?? '';
    expect(racine).toMatch(/--mantine-font-weight-regular:\s*500;/);
    expect(racine).toMatch(/--mantine-font-weight-bold:\s*600;/);
    expect(corpsAvec(`${PORTEE} body`)).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec(`${PORTEE} :is(strong, b)`)).toMatch(/font-weight:\s*600;/);
  });

  it('titres de page et de dalle en 600', () => {
    expect(corpsAvec('.mantine-Modal-title, .mantine-Drawer-title, .mantine-Alert-title')).toMatch(
      /font-weight:\s*600;/,
    );
    expect(corpsAvec('.tdb .tdb-dalle-titre')).toMatch(/font-weight:\s*600;/);
    expect(corpsAvec('.liste-outils__titre')).toMatch(/font-weight:\s*600;/);
  });

  it('commandes, libellés de champs, puces et menu en 500 ; élément actif en 600', () => {
    expect(corpsAvec(':is( .mantine-Button-root,')).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec(':is( .mantine-InputWrapper-label,')).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec(':is( .mantine-Badge-root,')).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec('.nav-neon .mantine-NavLink-label,')).toMatch(/font-weight:\s*500;/);
    expect(corpsAvec(".mantine-Button-root[data-variant='filled']")).toMatch(/font-weight:\s*600;/);
    expect(corpsAvec('.nav-neon .nav-destination[data-active] .mantine-NavLink-label')).toMatch(/font-weight:\s*600;/);
  });

  it('en-têtes de colonnes : 600, teinte secondaire, sans capitales espacées', () => {
    const th = corpsAvec('.data-table :is(thead th, thead th:first-child, .mantine-Table-th)');
    expect(th).toMatch(/font-weight:\s*600;/);
    expect(th).toMatch(/color:\s*var\(--verre-secondaire-2\);/);
    expect(th).toMatch(/text-transform:\s*none;/);
    expect(th).toMatch(/letter-spacing:\s*normal;/);
  });

  it('surtitres en capitales : 600, peu espacés (0,06 em au plus)', () => {
    const espacements = [...css.matchAll(/letter-spacing:\s*([\d.]+)em;/g)].map((m) => Number(m[1]));
    expect(espacements.length).toBeGreaterThan(0);
    for (const e of espacements) expect(e).toBeLessThanOrEqual(0.08);
    expect(corpsAvec('.pc-etiquette')).toMatch(/font-weight:\s*600;/);
  });
});

describe('verre-clair.css : tailles, couleurs, aplats', () => {
  it('aucune taille de texte sous 13 px', () => {
    const tailles = [...css.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1]!.trim());
    expect(tailles.length).toBeGreaterThan(0);
    for (const t of tailles) expect(t).toMatch(/^var\(--(verre-texte-min|mantine-font-size-sm)\)$/);
  });

  it('pastille des rappels lisible : 13 px, rouge foncé à 4,5:1 au moins sous le texte blanc', () => {
    const cloche = corpsAvec(`${PORTEE} .cloche-rappels__nombre`);
    expect(cloche).toMatch(/font-size:\s*var\(--verre-texte-min\);/);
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
  const nuit =
    regles(lire('verre-nuit.css')).find((r) =>
      r.prelude.startsWith("html[data-style='verre'][data-teinte='nuit'][data-mantine-color-scheme='light'],"),
    )?.corps ?? '';
  const fondPage = (bloc: string) => jeton(bloc, 'verre-fond-page');

  it.each([
    ['Verre', () => verre],
    ['Nuit technique', () => nuit],
  ])('%s : textes contrastés sur le blanc et sur le fond de page', (_nom, bloc) => {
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

  it.each([
    ['Verre', () => verre],
    ['Nuit technique', () => nuit],
  ])('%s : aucun reflet, ombres courtes, bouton principal sans lueur', (_nom, bloc) => {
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

  it('Nuit technique : verre clair sans liseré lumineux ni lueur dans la surface', () => {
    const surface = /--verre-surface:\s*([^;]+);/.exec(nuit)?.[1] ?? '';
    expect(surface).toMatch(/^linear-gradient\(/);
    expect(surface).not.toContain('nuit-lisere');
    expect(surface).not.toContain('radial-gradient');
  });
});
