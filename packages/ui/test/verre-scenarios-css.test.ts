/* Style « Verre », vue « Scénarios » EBIOS RM de la carte des risques (ADR 0118, lot 3) : la feuille verre-scenarios.css
   suit les règles de verre.css (verre-css.test.ts). Chaque sélecteur commence par html[data-style='verre'] ; seules les
   règles @media et @container sont permises ; aucun flou ; aucune couleur codée en dur (jetons --verre-*, --nuit-* et
   --scen-*, mélanges color-mix de jetons) ; textes de 13 px au moins, graisse 500 à 700 ; focus clavier visible ; état
   d'une mesure lisible par la forme (pleine, hachurée, contour, contour pointillé), y compris en couleurs forcées. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const brut = readFileSync(new URL('../src/verre-scenarios.css', import.meta.url), 'utf8');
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
const corpsDe = (selecteur: string) =>
  toutes(css)
    .filter((r) => selecteurs(r.prelude).includes(selecteur))
    .map((r) => r.corps.replace(/\s+/g, ' '))
    .join(' ');

describe('verre-scenarios.css : limitée au style « Verre »', () => {
  const liste = toutes(css);

  it('la feuille contient le bandeau, le tableau, le chemin, le reste à faire et les formes (lecture réussie)', () => {
    expect(liste.length).toBeGreaterThan(60);
    for (const prefixe of [
      '.ris-scen__bandeau',
      '.ris-scen__legende',
      '.ris-scen__entete',
      '.ris-scen__resume',
      '.ris-scen__barre',
      '.ris-scen__chemin',
      '.ris-scen__colonne',
      '.ris-scen__libre',
      '.ris-scen__reste',
      '.ris-scen__forme--en-place',
      '.ris-scen__forme--en-cours',
      '.ris-scen__forme--prevue',
      '.ris-scen__forme--inconnu',
    ])
      expect(css).toContain(prefixe);
  });

  it("chaque sélecteur commence par html[data-style='verre']", () => {
    const hors = liste.flatMap((r) => selecteurs(r.prelude).filter((s) => !s.startsWith(PORTEE)));
    expect(hors).toEqual([]);
  });

  it('seules les règles @media et @container sont permises', () => {
    const arobases = regles(css).filter((x) => x.prelude.startsWith('@'));
    expect(arobases.length).toBeGreaterThan(2);
    for (const r of arobases) expect(['@media', '@container']).toContain(r.prelude.split(/[\s(]/)[0]);
    expect(css).not.toMatch(/@(import|font-face|layer|property|supports|keyframes)\b/);
    expect(css).not.toMatch(/:root\b/);
  });

  it('aucun flou, aucune couleur écrite en dur ; color-mix seulement sur des jetons de la charte', () => {
    expect(css).not.toMatch(/backdrop-filter|filter:\s*blur/);
    expect([...css.matchAll(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g)].map((m) => m[0])).toEqual([]);
    const melanges = [...plat.matchAll(/color-mix\(in srgb, ([^,]+?) [\d.]+%, ([^)]+?)\)/g)];
    // Deux mélanges en Verre violet (trait et ligne ouverte) ; les deux de la teinte Nuit technique sont retirés.
    expect(melanges).toHaveLength(2);
    for (const m of melanges) {
      expect(m[1], m[0]).toMatch(/^var\(--(verre|scen)-[\w-]+\)$/);
      expect(m[2], m[0]).toMatch(/^(transparent|var\(--(verre|scen)-[\w-]+\))$/);
    }
    // Les jetons de la vue viennent de la charte, en Verre violet seul : la teinte Nuit technique (accent menthe,
    // chasse fixe, titres en Barlow) est retirée le 06/12/2026.
    expect(plat).toContain('--scen-accent: var(--verre-sarcelle);');
    expect(plat).not.toContain("[data-teinte='nuit']");
    expect(plat).not.toMatch(/--nuit-/);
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
    expect(graisses.length).toBeGreaterThan(10);
    for (const g of graisses) {
      expect(g).toBeGreaterThanOrEqual(500);
      expect(g).toBeLessThanOrEqual(700);
    }
  });

  it('focus clavier visible sur la ligne et sur l’aide', () => {
    for (const s of [`${PORTEE} .ris-scen__resume:focus-visible`, `${PORTEE} .ris-scen__aide:focus-visible`])
      expect(corpsDe(s), s).toContain('outline: 2px solid var(--verre-focus);');
  });

  it('état des mesures par la forme : pleine, hachurée, contour, contour pointillé', () => {
    expect(corpsDe(`${PORTEE} .ris-scen__forme--en-place`)).toContain('background: var(--scen-accent);');
    expect(corpsDe(`${PORTEE} .ris-scen__forme--en-cours`)).toMatch(/repeating-linear-gradient\(/);
    // Contour commun à toutes les formes ; « prévue » n'est que ce contour, « non renseigné » un rond en pointillés.
    expect(corpsDe(`${PORTEE} .ris-scen__forme`)).toMatch(/border: [^;]*solid var\(--scen-accent\);/);
    expect(corpsDe(`${PORTEE} .ris-scen__forme--prevue`)).toContain('background: transparent;');
    const inconnu = corpsDe(`${PORTEE} .ris-scen__forme--inconnu`);
    expect(inconnu).toContain('border-style: dashed;');
    expect(inconnu).toContain('border-radius: 50%;');
    // Couleurs forcées : les formes restent distinctes (contour et remplissage système).
    const force = regles(css).find((r) => r.prelude === '@media (forced-colors: active)');
    expect(force, 'repli en couleurs forcées').toBeDefined();
    expect(force!.corps).toContain('CanvasText');
  });

  it('étape sans mesure en place : trait pointillé de la couleur d’alerte ; jamais de texte sur le trait', () => {
    expect(plat).toMatch(
      /\.ris-scen__libre\)\[data-trait='pointille'\]::before \{ border-top-style: dashed; border-top-color: var\(--scen-alerte\); \}/,
    );
    // Le trait passe à la hauteur du nœud numéroté, au-dessus des textes de la colonne.
    expect(plat).toMatch(
      /:is\(\.ris-scen__colonne, \.ris-scen__libre\)::before \{ position: absolute; top: 0\.6875rem;/,
    );
    expect(corpsDe(`${PORTEE} .ris-scen__noeud`)).toContain('margin-bottom: 0.375rem;');
  });

  it('place réduite : lignes en cartes à étiquettes visibles, chemin sans trait', () => {
    const etroit = regles(css).find((r) => r.prelude === '@container ris-scen (max-width: 64rem)');
    expect(etroit, 'repli en place réduite').toBeDefined();
    const corps = etroit!.corps.replace(/\s+/g, ' ');
    expect(corps).toContain('.ris-scen__entete { display: none; }');
    expect(corps).toMatch(/\.ris-scen__etiquette \{ position: static;/);
    expect(corps).toMatch(/:is\(\.ris-scen__colonne, \.ris-scen__libre\)::before \{ display: none; \}/);
  });

  it('replis opaques : transparence réduite, contraste renforcé et impression', () => {
    const preludes = regles(css).map((r) => r.prelude);
    expect(preludes).toContain('@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)');
    expect(preludes).toContain('@media print');
    const opaque = regles(css).find((r) => r.prelude.startsWith('@media (prefers-reduced-transparency'));
    expect(opaque!.corps).toContain('var(--verre-surface-opaque)');
  });

  it('exportée par la charte', () => {
    const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
    expect(pkg).toContain('"./verre-scenarios.css": "./src/verre-scenarios.css"');
  });
});
