/* Style « Verre », SWOT par processus en vue compacte (décision du RSSI du 28/11/2026) : la feuille verre-swot.css suit les
   règles de verre.css (verre-css.test.ts). Chaque sélecteur commence par html[data-style='verre'] ; seules les règles
   @media et @container sont permises ; aucun flou ; aucune couleur codée en dur (jetons --verre-* et --swot-*) ; textes de
   13 px au moins, graisse 500 à 700. La vue prend la hauteur restante de l'écran et la matrice l'occupe entièrement. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const brut = readFileSync(new URL('../src/verre-swot.css', import.meta.url), 'utf8');
const css = brut.replace(/\/\*[\s\S]*?\*\//g, '');
const plat = css.replace(/\s+/g, ' ');
const PORTEE = "html[data-style='verre']";

interface Regle {
  prelude: string;
  corps: string;
}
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
const toutes = (texte: string): Regle[] =>
  regles(texte).flatMap((r) => (r.prelude.startsWith('@') ? toutes(r.corps) : [r]));

describe('verre-swot.css : limitée au style « Verre »', () => {
  const liste = toutes(css);

  it('la feuille contient la disposition, le rail, la colonne et la matrice compactée (lecture réussie)', () => {
    expect(liste.length).toBeGreaterThan(40);
    for (const prefixe of ['.swotc-grille', '.swotc-rail', '.swotc-pastilles', '.swotc-colonne', '.swotc .swot-sector'])
      expect(css).toContain(prefixe);
  });

  it("chaque sélecteur commence par html[data-style='verre']", () => {
    const hors = liste.flatMap((r) => selecteurs(r.prelude).filter((s) => !s.startsWith(PORTEE)));
    expect(hors).toEqual([]);
  });

  it('seules les règles @media et @container sont permises', () => {
    for (const r of regles(css).filter((x) => x.prelude.startsWith('@')))
      expect(['@media', '@container']).toContain(r.prelude.split(/[\s(]/)[0]);
    expect(css).not.toMatch(/@(import|font-face|keyframes|layer|property|supports)\b/);
    expect(css).not.toMatch(/:root\b/);
  });

  it('aucun flou et aucune couleur écrite en dur', () => {
    expect(css).not.toMatch(/backdrop-filter/);
    expect([...css.matchAll(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g)].map((m) => m[0])).toEqual([]);
  });

  it('lisibilité : aucune taille de texte sous 13 px (0,8125 rem), graisse 500 à 700', () => {
    const tailles = [...css.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1]!.trim());
    expect(tailles.length).toBeGreaterThan(10);
    for (const t of tailles) {
      if (t === 'var(--verre-texte-min)') continue;
      const rem = /^([\d.]+)rem$/.exec(t);
      expect(rem, t).not.toBeNull();
      expect(Number(rem![1]), t).toBeGreaterThanOrEqual(0.8125);
    }
    const graisses = [...css.matchAll(/font-weight:\s*(\d+);/g)].map((m) => Number(m[1]));
    expect(graisses.length).toBeGreaterThan(5);
    for (const g of graisses) {
      expect(g).toBeGreaterThanOrEqual(500);
      expect(g).toBeLessThanOrEqual(700);
    }
    // Petits textes de la matrice (11 et 12 px dans neon-swot.css) portés à 13 px et à la graisse 500 en Verre.
    for (const petit of ['.swot-axis,', '.swot-sector-title small,', '.swot-hub-core small,', '.swot-sector-read,'])
      expect(plat).toContain(petit);
  });

  it('hauteur de l’écran : variable écrite par la vue, minimum lisible ; rail et colonne défilent seuls', () => {
    expect(plat).toContain('height: max(32rem, var(--swotc-hauteur, 40rem));');
    expect(plat).toMatch(/\.swotc-rail-liste \{[^}]*overflow-y: auto;/);
    expect(plat).toMatch(/\.swotc-analyses-liste \{[^}]*overflow-y: auto;/);
  });

  it('matrice étirée : rangées des quadrants à la hauteur restante, liste qui défile dans le quadrant', () => {
    expect(plat).toContain('grid-template-rows: auto minmax(0, 1fr) var(--swot-ecart) minmax(0, 1fr);');
    expect(plat).toMatch(/@container swot \(min-width: 38\.0625rem\)/);
    expect(plat).toMatch(/\.swotc \.swot-sector ul \{[^}]*overflow-y: auto;/);
    // Les quadrants supérieurs gardent leur réserve sous le cercle (neon-swot.css) : seuls O et T sont resserrés.
    expect(plat).toContain(".swotc .swot-sector:is([data-key='O'], [data-key='T']) > :is(ul, .swot-sector-empty)");
    expect(plat).not.toMatch(/\[data-key='S'\][^{]*> :is\(ul/);
  });

  it('pastilles aux couleurs des quadrants ; éteinte = contour seul', () => {
    for (const [cle, ton] of [
      ['S', 'green'],
      ['W', 'amber'],
      ['O', 'blue'],
      ['T', 'red'],
    ])
      expect(plat).toContain(`.swotc-pastilles > [data-key='${cle}'] { --swotc-ton: var(--swot-${ton}); }`);
    expect(plat).toMatch(/\[data-allumee='non'\] \{ background: transparent;/);
  });

  it('place réduite : rail, matrice et colonne empilés, sans hauteur imposée', () => {
    const empile = regles(css).find((r) => r.prelude === '@container swotc (max-width: 60rem)');
    expect(empile).toBeDefined();
    expect(empile!.corps.replace(/\s+/g, ' ')).toContain('grid-template-columns: minmax(0, 1fr); height: auto;');
  });

  it('exportée par la charte', () => {
    const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    expect(pkg).toContain('"./verre-swot.css": "./src/verre-swot.css"');
  });
});
