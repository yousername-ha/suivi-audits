/* Graphiques Neon de la charte (packages/ui/src/neon-graphiques.tsx) en style « Verre » (critique du 05/12/2026, constat
   F20) : graduations et détail écrits sous le dessin, en texte de la page, pour rester à 13 px au moins quelle que soit
   l'échelle du SVG ; sans ces options (autres styles), dessin d'origine. Rendu statique, données fictives. */
import { NeonAnneau, NeonCourbes } from '@suivi/ui';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

describe('graphiques Neon : textes hors du dessin', () => {
  const series = [{ libelle: 'Série fictive', valeurs: [1, 4, 2] }];
  it('NeonCourbes : début, fin et échelle sous le dessin avec axesHors, dans le SVG sinon', () => {
    const avec = renderToStaticMarkup(createElement(NeonCourbes, { series, debut: 'D', fin: 'F', axesHors: true }));
    expect(avec).not.toContain('class="neon-axe"');
    expect(avec).toMatch(
      /<figcaption class="neon-hors neon-hors--axes" aria-hidden="true"><span>D<\/span><span>Échelle 0 à 4<\/span><span>F<\/span><\/figcaption>/,
    );
    const sans = renderToStaticMarkup(createElement(NeonCourbes, { series, debut: 'D', fin: 'F' }));
    expect(sans.match(/class="neon-axe"/g)!.length).toBeGreaterThanOrEqual(3);
    expect(sans).not.toContain('neon-hors');
  });
  it('NeonAnneau : détail sous le dessin avec detailHors, dans le SVG sinon', () => {
    const p = { titre: 'Anneau fictif', valeur: 2, total: 4, detail: 'objectifs atteints' };
    const avec = renderToStaticMarkup(createElement(NeonAnneau, { ...p, detailHors: true }));
    expect(avec).not.toContain('class="neon-axe"');
    expect(avec).toContain('<figcaption class="neon-hors" aria-hidden="true">objectifs atteints</figcaption>');
    const sans = renderToStaticMarkup(createElement(NeonAnneau, p));
    expect(sans).toContain('class="neon-axe">objectifs atteints</text>');
    expect(sans).not.toContain('neon-hors');
  });
});
