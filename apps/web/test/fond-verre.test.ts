/* Fond « bleu nuit » retiré (décision du RSSI du 06/12/2026 : seule la teinte « Verre violet » est gardée) : plus de goutte
   dans l'en-tête, plus d'attribut data-fond posé sur <html> ni de règle [data-fond='bleu']. L'attribut data-fond des jours
   de la frise (fériés, fermetures) n'a rien à voir avec l'essai et reste. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Feuilles livrées : charte (packages/ui/src) et interface (apps/web/src), sans commentaires. */
const UI = new URL('../../../packages/ui/src/', import.meta.url);
const WEB = new URL('../src/', import.meta.url);
const feuilles = () =>
  [UI, WEB].flatMap((d) =>
    readdirSync(d)
      .filter((f) => f.endsWith('.css'))
      .map((f) => [f, readFileSync(new URL(f, d), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')] as const),
  );

describe('fond « bleu nuit » retiré (refonte Verre)', () => {
  it('plus de goutte « fond bleu nuit » dans l’en-tête ni de module fond-verre.ts', () => {
    expect(existsSync(new URL('../src/fond-verre.ts', import.meta.url))).toBe(false);
    const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
    expect(layout).not.toMatch(/useFondVerre|fond-verre|essaiFond|basculerFond/);
    expect(layout).not.toContain('fond-bascule');
    expect(layout).not.toContain('fond bleu nuit');
  });
  it("aucune feuille livrée ne lit plus [data-fond='bleu'] ni la goutte", () => {
    for (const [nom, css] of feuilles()) {
      expect(css, nom).not.toMatch(/\[data-fond=['"]?bleu/);
      expect(css, nom).not.toContain('.fond-bascule');
      expect(css, nom).not.toMatch(/html(\[[^\]]*\])*\[data-fond/);
    }
  });
});
