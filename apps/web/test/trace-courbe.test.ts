/* Courbes des métriques et des indicateurs (ADR 0123) : échelle, limite de couleur au seuil, cibles successives, bulle.
   Données fictives. */
import type { CibleChiffree } from '@suivi/shared';
import { describe, expect, it } from 'vitest';
import { dateLongue, detailsPoint, echelle, tracer } from '../src/components/trace-courbe';

const cadre = { largeur: 500, hauteur: 120, marge: { gauche: 0, droite: 0, haut: 10, bas: 10 }, ecartDates: 40 };
const serie = (...v: number[]) => v.map((x, k) => ({ date: `2026-0${k + 1}-01`, v: x }));
const auPlus = (target: number) => (): CibleChiffree => ({ dir: '≤', target });

describe('échelle', () => {
  it('part de zéro, même si la cible est proche des valeurs', () => {
    expect(echelle([520, 498, 471, 440, 412], '', [400])).toEqual({
      bas: 0,
      haut: 600,
      graduations: [0, 200, 400, 600],
    });
    expect(echelle([0, 0], '')).toMatchObject({ bas: 0 });
    expect(echelle([-4, 6], '').bas).toBeLessThanOrEqual(-4);
  });
  it('resserre des pourcentages proches, sans dépasser 100', () => {
    const e = echelle([93, 96, 94, 98, 97], '%', [95]);
    expect(e.bas).toBeGreaterThan(80);
    expect(e.haut).toBeLessThanOrEqual(100);
    expect(echelle([3, 40], '%').bas).toBe(0);
  });
  it('sort un pic isolé, garde une hausse durable', () => {
    expect(echelle([520, 498, 5500, 440, 412], '', [400]).haut).toBe(600);
    expect(echelle([520, 5400, 5500, 5450], '', [400]).haut).toBeGreaterThanOrEqual(5500);
    expect(echelle([7], '').haut).toBeGreaterThanOrEqual(7);
  });
});

describe('tracé', () => {
  it('coupe le rouge exactement où la courbe franchit le seuil', () => {
    const t = tracer(serie(0, 10), '', auPlus(5), cadre);
    expect(t.tranches.map((b) => b.hors)).toEqual([false, true]);
    // La cible est à mi-hauteur : la courbe symétrique la franchit au milieu.
    expect(t.tranches[1]!.x).toBeCloseTo(250, 0);
    const bas = tracer(serie(0, 10), '', () => ({ dir: '≥', target: 5 }), cadre);
    expect(bas.tranches.map((b) => b.hors)).toEqual([true, false]);
    // Deux mesures dans la cible ou une série sans cible : une seule couleur.
    expect(tracer(serie(1, 2, 3), '', auPlus(5), cadre).tranches).toHaveLength(1);
    expect(tracer(serie(9, 9), '', () => null, cadre).tranches.map((b) => b.hors)).toEqual([false]);
  });
  it('chaque mesure garde la cible de sa date', () => {
    const cibleDe = (d: string): CibleChiffree => ({ dir: '≤', target: d < '2026-03-01' ? 12 : 5 });
    const t = tracer(serie(10, 9, 8), '', cibleDe, cadre);
    expect(t.points.map((p) => p.hors)).toEqual([false, false, true]);
    expect(t.seuils.map((s) => s.target)).toEqual([12, 5]);
    expect(t.seuils[0]!.x2).toBe(t.seuils[1]!.x1);
    expect(t.tranches[1]!.x).toBeCloseTo(t.seuils[1]!.x1, 0);
  });
  it('marque le pic en haut du cadre ; dates par mois, ou par jour dans un même mois', () => {
    const t = tracer(serie(500, 5500, 450), '', auPlus(400), cadre);
    expect(t.points.map((p) => p.pic)).toEqual([false, true, false]);
    expect(t.points[1]!.y).toBe(10);
    expect(t.dates.map((d) => d.texte)).toEqual(['01/26', '02/26', '03/26']);
    const semaine = ['2026-01-05', '2026-01-12'].map((date) => ({ date, v: 1 }));
    expect(tracer(semaine, '', () => null, cadre).dates.map((d) => d.texte)).toEqual(['05/01', '12/01']);
    expect(tracer([], '', () => null, cadre).points).toEqual([]);
    expect(tracer(serie(4), '', () => null, cadre).points[0]!.x).toBe(250);
  });
  it('la bulle dit si la cible est atteinte et l’écart avec la mesure précédente', () => {
    const { points } = tracer(serie(500, 5500, 390), '', auPlus(400), cadre);
    expect(detailsPoint(points, 0, '')).toEqual(['Cible non atteinte (au plus 400)']);
    expect(detailsPoint(points, 1, '')).toEqual([
      'Cible non atteinte (au plus 400)',
      '▲ +5\u202f000 depuis le 1er janvier 2026',
      'Pic isolé, au-dessus de l’échelle',
    ]);
    expect(detailsPoint(points, 2, '')[0]).toBe('Cible atteinte (au plus 400)');
    expect(dateLongue('2026-01-11')).toBe('11 janvier 2026');
  });
});
