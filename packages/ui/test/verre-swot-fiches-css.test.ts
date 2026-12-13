/* SWOT construit depuis les fiches (ADR 0116), style « Verre » : pictogramme de la source, lien vers la fiche et mention
   « saisi » dans les quadrants. PESTEL (décisions du RSSI du 29/11/2026) : il ne range que des enjeux ; sous chaque enjeu,
   la mention « N risques liés » (tous styles, neon-pestel.css), au texte minimal en Verre. Tailles relatives (em) et
   jetons de la charte : rien ne grossit les quadrants ni les lignes, la page tient toujours sur un écran. */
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
  const pestelTous = sans('neon-pestel.css');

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

  it('PESTEL : plus de lien de risque ou de piste parmi les enjeux ; mention « N risques liés » en em et en jetons', () => {
    // Le PESTEL ne range que des enjeux : la règle du lien d'un risque listé comme un enjeu a disparu.
    expect(corps(pestel, 'a.pestelc-enjeu-ouvrir')).toEqual([]);
    const regles = [
      ...corps(pestelTous, '.pestel-fiches-liees'),
      ...corps(pestelTous, '.pestel-fiches-liste'),
      ...corps(pestelTous, '.pestel-fiches-fenetre'),
      ...corps(pestelTous, '.pestel-sens-statique'),
    ];
    expect(regles.length).toBeGreaterThanOrEqual(8);
    for (const r of regles) {
      expect(r).not.toMatch(/\d(px|rem)\b/);
      expect(r).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(/);
    }
    expect(corps(pestel, '.pestel-fiches-liees')).toEqual([
      'font-size: var(--verre-texte-min); font-weight: 500;',
      // Au-dessus du lien étiré de l'intitulé de la carte : la mention s'ouvre elle-même.
      'position: relative; z-index: 1;',
    ]);
  });

  it('chaque nouvelle règle reste limitée au style « Verre »', () => {
    for (const css of [swot, pestel])
      for (const m of css.matchAll(/([^{}]+)\{/g))
        if (/swotc-fiche|swotc-saisi|swotc-detail|pestel-fiches-liees/.test(m[1]!))
          // Sélecteurs séparés hors parenthèses (`:is(a, span)` reste un seul sélecteur).
          for (const s of m[1]!.split(/,(?![^(]*\))/))
            expect(s.trim().startsWith("html[data-style='verre']"), s).toBe(true);
  });
});
