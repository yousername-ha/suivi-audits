/* Style « Verre », PESTEL des enjeux externes en vue compacte (décision du RSSI du 29/11/2026) : la feuille verre-pestel.css
   suit les règles de verre.css (verre-css.test.ts). Chaque sélecteur commence par html[data-style='verre'] ; seules les
   règles @media et @container sont permises, plus l'unique @keyframes du clignotement de l'alerte (demandé par le RSSI le
   29/11/2026, arrêté par le mouvement réduit) ; aucun flou ; aucune couleur codée en dur (jetons --verre-*, --pestel-* et
   --tone) ; textes de 13 px au moins, graisse 500 à 700. La grille et sa hauteur sont celles du SWOT compact
   (verre-swot.css), en variante PESTEL (colonne de droite plus large) sans toucher aux classes partagées ; la constellation
   occupe le centre ; la liste des enjeux du facteur choisi défile seule. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const brut = readFileSync(new URL('../src/verre-pestel.css', import.meta.url), 'utf8');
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
  regles(texte).flatMap((r) =>
    r.prelude.startsWith('@keyframes') ? [] : r.prelude.startsWith('@') ? toutes(r.corps) : [r],
  );

describe('verre-pestel.css : limitée au style « Verre »', () => {
  const liste = toutes(css);

  it('la feuille contient le rail, la scène, la colonne, l’alerte et les fenêtres (lecture réussie)', () => {
    expect(liste.length).toBeGreaterThan(40);
    for (const prefixe of [
      '.pestelc .swotc-processus[data-tone] .swotc-processus-code',
      '.pestelc .pestelc-scene',
      '.pestelc-scene-entete',
      '.pestelc .pestel-factor-focus',
      '.pestelc .pestel-focus-list',
      '.pestelc-enjeu',
      '.pestelc-alerte',
      '.pestelc-colonne',
      '.pestelc .pestelc-acces',
      '.pestelc-fenetre',
    ])
      expect(css).toContain(prefixe);
    expect(css).not.toContain('pestelc-ensemble');
  });

  it('grille : variante PESTEL du SWOT compact, seule la colonne de droite s’élargit ; classes du SWOT intactes', () => {
    const grilles = liste.filter((r) => r.corps.includes('grid-template-columns'));
    expect(grilles.map((r) => r.prelude)).toEqual([
      "html[data-style='verre'] .pestelc .swotc-grille",
      "html[data-style='verre'] .pestelc .swotc-grille",
    ]);
    expect(plat).toContain(
      'grid-template-columns: clamp(14.5rem, 15%, 17.5rem) minmax(0, 1fr) clamp(20rem, 25%, 26rem);',
    );
    // Toute règle qui vise une classe du SWOT passe par .pestelc : rien ne change pour la page SWOT.
    const swot = liste.flatMap((r) => selecteurs(r.prelude)).filter((x) => /\.swotc-/.test(x));
    expect(swot.length).toBeGreaterThan(3);
    for (const x of swot) expect(x, x).toMatch(/\.pestelc[ -]/);
    const etroit = regles(css).find((r) => r.prelude === '@container swotc (max-width: 60rem)');
    expect(etroit!.corps.replace(/\s+/g, ' ')).toContain(
      '.pestelc .swotc-grille { grid-template-columns: minmax(0, 1fr); }',
    );
  });

  it('centre : la constellation d’origine en grand, à la hauteur disponible', () => {
    expect(plat).toContain('width: min(100%, 44rem, max(18rem, calc((var(--swotc-hauteur, 40rem) - 6rem) * 1.08)));');
    expect(plat).toContain('.pestelc-scene .pestel-constellation:not(.pestel-constellation-dense) {');
    // Noms des facteurs et légende du cœur à 13 px au moins.
    for (const petit of ['.pestel-context-hub small,', '.pestel-factor-node strong,']) expect(plat).toContain(petit);
  });

  it("chaque sélecteur commence par html[data-style='verre']", () => {
    const hors = liste.flatMap((r) => selecteurs(r.prelude).filter((s) => !s.startsWith(PORTEE)));
    expect(hors).toEqual([]);
  });

  it('seules les règles @media et @container sont permises, plus le @keyframes de l’alerte', () => {
    for (const r of regles(css).filter((x) => x.prelude.startsWith('@')))
      expect(['@media', '@container', '@keyframes']).toContain(r.prelude.split(/[\s(]/)[0]);
    expect([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1])).toEqual(['pestelc-alerte-clignote']);
    expect(css).not.toMatch(/@(import|font-face|layer|property|supports)\b/);
    expect(css).not.toMatch(/:root\b/);
  });

  it('aucun flou et aucune couleur écrite en dur', () => {
    expect(css).not.toMatch(/backdrop-filter/);
    expect([...css.matchAll(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g)].map((m) => m[0])).toEqual([]);
  });

  it('lisibilité : aucune taille de texte sous 13 px (0,8125 rem), graisse 500 à 700, secondaire de la charte', () => {
    const tailles = [...css.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1]!.trim());
    expect(tailles.length).toBeGreaterThan(5);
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
    // Petits textes de neon-pestel.css (11 et 12 px) encore affichés en Verre, portés à 13 px.
    for (const petit of [
      '.pestel-eyebrow,',
      '.pestel-focus-count,',
      '.pestel-process-tag b,',
      '.pestel-registry h2 span',
    ])
      expect(plat).toContain(petit);
    expect(plat).toContain('--pestel-muted: var(--verre-secondaire-2);');
  });

  it('alerte des enjeux à classer : ambre, clignotement doux par l’opacité, fixe sous le mouvement réduit', () => {
    expect(plat).toMatch(/\.pestelc-alerte \{[^}]*color: var\(--verre-ambre\);/);
    expect(plat).toContain('@keyframes pestelc-alerte-clignote { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }');
    const libre = regles(css).find((r) => r.prelude === '@media (prefers-reduced-motion: no-preference)');
    const reduit = regles(css).find((r) => r.prelude === '@media (prefers-reduced-motion: reduce)');
    expect(libre!.corps).toContain('animation: pestelc-alerte-clignote 1.6s ease-in-out infinite;');
    expect(reduit!.corps.replace(/\s+/g, ' ')).toContain('.pestelc-alerte .pestel-icon { animation: none; }');
    // L'animation n'est déclarée que dans le bloc sans préférence de mouvement réduit.
    expect(plat.match(/animation: pestelc-/g)).toHaveLength(1);
  });

  it('centre : la liste du facteur défile dans le panneau ; un clic sur la ligne ouvre l’enjeu (bouton étendu)', () => {
    expect(plat).toMatch(/\.pestelc \.pestel-focus-list \{[^}]*overflow-y: auto;/);
    expect(plat).toMatch(/\.pestelc-enjeu-ouvrir::after \{[^}]*position: absolute; inset: 0;/);
    expect(plat).toMatch(/\.pestelc-enjeu-ouvrir:focus-visible::after \{[^}]*outline: 2px solid var\(--verre-focus\);/);
  });

  it('place réduite et impression : la liste s’allonge, le clignotement s’arrête à l’impression', () => {
    const empile = regles(css).find((r) => r.prelude === '@container swotc (max-width: 60rem)');
    expect(empile!.corps.replace(/\s+/g, ' ')).toContain('.pestelc .pestel-focus-list { overflow: visible; }');
    const impression = regles(css).find((r) => r.prelude === '@media print');
    expect(impression!.corps).toContain('animation: none;');
  });

  it('exportée par la charte', () => {
    const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    expect(pkg).toContain('"./verre-pestel.css": "./src/verre-pestel.css"');
  });
});
