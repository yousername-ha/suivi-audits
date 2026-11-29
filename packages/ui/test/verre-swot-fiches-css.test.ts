/* SWOT construit depuis les fiches (ADR 0116), style « Verre » : pictogramme de la source, lien vers la fiche et mention
   « saisi » dans les quadrants ; risque ou piste de progrès dans la liste du PESTEL compact. Règles limitées au style,
   tailles relatives (em) et jetons de la charte : rien ne grossit les quadrants, la page tient toujours sur un écran. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sans = (f: string) =>
  readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ');
/** Corps des règles dont le sélecteur contient `marque`. */
const corps = (css: string, marque: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1]!.includes(marque)).map((m) => m[2]!.trim());

describe('SWOT construit depuis les fiches : feuilles du style « Verre »', () => {
  const swot = sans('verre-swot.css');
  const pestel = sans('verre-pestel.css');

  it('éléments des fiches et mention « saisi » : présents, en em et en jetons, sans px ni rem', () => {
    const regles = [...corps(swot, '.swotc-fiche'), ...corps(swot, '.swotc-saisi')];
    expect(regles.length).toBeGreaterThanOrEqual(5);
    for (const r of regles) {
      expect(r).not.toMatch(/\d(px|rem)\b/);
      expect(r).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(/);
    }
    expect(swot).toContain(
      '.swot-studio :is(.swotc-saisi, .swotc-detail) { color: var(--verre-secondaire); font-size: var(--verre-texte-min); font-weight: 500; }',
    );
    expect(swot).toContain('.swotc-fiche a:focus-visible');
  });

  it('PESTEL : lien vers la fiche d’un risque ou d’une piste, pictogramme à la teinte du facteur', () => {
    const regles = corps(pestel, 'a.pestelc-enjeu-ouvrir');
    expect(regles.length).toBe(2);
    for (const r of regles) expect(r).not.toMatch(/\d(px|rem)\b/);
    expect(regles.join(' ')).toContain('color: var(--tone);');
  });

  it('chaque nouvelle règle reste limitée au style « Verre »', () => {
    for (const css of [swot, pestel])
      for (const m of css.matchAll(/([^{}]+)\{/g))
        if (/swotc-fiche|swotc-saisi|swotc-detail|a\.pestelc-enjeu-ouvrir/.test(m[1]!))
          // Sélecteurs séparés hors parenthèses (`:is(a, span)` reste un seul sélecteur).
          for (const s of m[1]!.split(/,(?![^(]*\))/))
            expect(s.trim().startsWith("html[data-style='verre']"), s).toBe(true);
  });
});
