/* Rampe graduée des niveaux de risque du style « Verre » (critique du 05/12/2026, constat F3) : deux niveaux voisins se
   distinguent par leur clarté (1,5:1 au moins jusqu'à six niveaux), le niveau le plus élevé se détache du fond (3:1 au
   moins), le texte posé sur une case reste lisible (4,5:1 au moins) ; la teinte de la méthode est gardée. Contrastes
   calculés (WCAG 2). */
import { describe, expect, it } from 'vitest';
import {
  aLuminance,
  BLANC_RAMPE,
  cibleRampe,
  couleurRampe,
  ENCRE_RAMPE,
  type ModeRampe,
} from '../src/rampe-niveaux.ts';
import { contrast } from '../src/tokens.ts';

/** Palette des méthodes de départ (config-grc.ts : faible, moyen, élevé) et un quatrième niveau foncé. */
const METHODE = ['#718975', '#9A8B64', '#A36F65', '#7E4A45'];
/** Fonds mesurés sous les matrices et les dalles, sombres puis clairs : Verre violet, et ceux des anciens essais (fond bleu
    nuit, teinte Nuit technique, retirés le 06/12/2026), gardés comme marge. */
const FONDS: Record<ModeRampe, string[]> = {
  sombre: ['#0b1622', '#101826', '#14192a', '#23252b'],
  clair: ['#eef4f4', '#f2f3f8', '#dfe8ea', '#ffffff'],
};
const teinte = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  if (!d) return null;
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
};

describe('rampe des niveaux (style Verre)', () => {
  for (const mode of ['sombre', 'clair'] as const)
    for (const n of [2, 3, 4, 5, 6])
      it(`${mode}, ${n} niveaux : voisins ≥ 1,5:1, le plus élevé ≥ 3:1 sur le fond, texte ≥ 4,5:1`, () => {
        const cases = Array.from({ length: n }, (_, k) => couleurRampe(METHODE[k % METHODE.length]!, k, n, mode));
        for (let k = 1; k < n; k++)
          expect(contrast(cases[k]!.fond, cases[k - 1]!.fond), `niveaux ${k - 1} et ${k}`).toBeGreaterThanOrEqual(1.5);
        for (const f of FONDS[mode]) expect(contrast(cases[n - 1]!.fond, f), f).toBeGreaterThanOrEqual(3);
        for (const c of cases)
          expect(contrast(c.fond, c.texte === 'clair' ? BLANC_RAMPE : ENCRE_RAMPE), c.fond).toBeGreaterThanOrEqual(4.5);
      });

  it('le sens de la rampe suit le mode : plus clair en montant en sombre, plus foncé en montant en clair', () => {
    expect(cibleRampe(3, 4, 'sombre')).toBeGreaterThan(cibleRampe(0, 4, 'sombre'));
    expect(cibleRampe(3, 4, 'clair')).toBeLessThan(cibleRampe(0, 4, 'clair'));
  });

  it('garde la teinte de la couleur de la méthode (donnée), seule la clarté change', () => {
    for (const c of METHODE)
      for (const mode of ['sombre', 'clair'] as const) {
        const fond = aLuminance(c, cibleRampe(1, 3, mode));
        expect(Math.abs(teinte(fond)! - teinte(c)!)).toBeLessThan(6);
      }
  });

  it('une couleur invalide ne casse pas le rendu (gris neutre)', () => {
    expect(couleurRampe('rouge', 0, 3, 'sombre').fond).toMatch(/^#[0-9a-f]{6}$/);
  });
});
