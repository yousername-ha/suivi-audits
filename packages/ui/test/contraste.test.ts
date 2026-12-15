import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, COUPLES_CONTRASTE, RAYONS, SCEAU, transparence } from '../src/tokens.ts';

describe('charte : contrastes WCAG AA', () => {
  it.each(COUPLES_CONTRASTE)('$nom ≥ $seuil', ({ texte, fond, seuil }) => {
    expect(contrast(texte, fond)).toBeGreaterThanOrEqual(seuil);
  });

  it('calcul de contraste conforme aux valeurs de référence', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });

  it('styles « Sauge » et « Clair bleuté » retirés (ADR 0121) : plus aucune règle pour eux dans la feuille de styles', () => {
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
    expect(css).not.toContain("data-style='clair'");
    expect(css).not.toContain("data-style='sage'");
  });

  it('rayons de 6 à 12 px', () => {
    for (const r of Object.values(RAYONS)) {
      const px = parseInt(r, 10);
      expect(px).toBeGreaterThanOrEqual(6);
      expect(px).toBeLessThanOrEqual(12);
    }
  });
});

describe('charte : transparence et sceau de connexion', () => {
  it('applique une opacité bornée à une couleur hexadécimale', () => {
    expect(transparence('#2cc4cb', 0.5)).toBe('rgb(44 196 203 / 0.5)');
    expect(transparence(' #fff ', 2)).toBe('rgb(255 255 255 / 1)');
    expect(transparence('#000', -1)).toBe('rgb(0 0 0 / 0)');
    expect(transparence('var(--x)', 0.3)).toBe('var(--x)');
  });
  it('les trois teintes du sceau sont exposées en variables du thème', () => {
    expect(Object.values(SCEAU)).toEqual(['#00005E', '#B9C4BD', '#9C0A14']);
  });
});
