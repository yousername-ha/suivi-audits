/* Fond « bleu nuit » retiré (décision du RSSI du 06/12/2026 : seule la teinte « Verre violet » est gardée). Le module
   fond-verre.ts n'existe plus ; ces tests, qui vérifiaient l'essai, vérifient désormais son absence : plus de goutte dans
   l'en-tête, plus d'attribut data-fond posé sur <html> ni de règle [data-fond='bleu'], ancienne clé suivi.verre.fond
   effacée au démarrage et ignorée (essais-verre-retires.ts). L'attribut data-fond des jours de la frise (fériés,
   fermetures) n'a rien à voir avec l'essai et reste. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLES_ESSAIS_RETIRES, oublierEssaisRetires } from '../src/essais-verre-retires';

const memoire = (depart: Record<string, string> = {}) => {
  const m = new Map<string, string>(Object.entries(depart));
  return { removeItem: (k: string) => void m.delete(k), brut: (k: string) => m.get(k) };
};
const racine = (dataset: Record<string, string>) => {
  const d = { ...dataset } as DOMStringMap;
  const enCamel = (nom: string) => nom.replace(/^data-/, '').replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  return { dataset: d, removeAttribute: (nom: string) => void delete d[enCamel(nom)] };
};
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
  it('la clé suivi.verre.fond est effacée au démarrage, qu’elle vaille « bleu » ou autre chose', () => {
    for (const v of ['bleu', 'actuel', '']) {
      const s = memoire({ 'suivi.verre.fond': v, 'suivi.verre.fenetres': 'verre2' });
      oublierEssaisRetires(racine({}), s);
      expect(s.brut('suivi.verre.fond'), v).toBeUndefined();
      expect(s.brut('suivi.verre.fenetres')).toBe('verre2');
    }
    expect(CLES_ESSAIS_RETIRES).toContain('suivi.verre.fond');
  });
  it('stockage bloqué : aucune erreur, l’attribut data-fond est quand même retiré', () => {
    const bloque = {
      removeItem: () => {
        throw new Error('bloqué');
      },
    };
    const html = racine({ fond: 'bleu' });
    expect(() => oublierEssaisRetires(html, bloque)).not.toThrow();
    expect(html.dataset.fond).toBeUndefined();
  });
  it('plus de goutte « fond bleu nuit » dans l’en-tête ni de module fond-verre.ts', () => {
    expect(existsSync(new URL('../src/fond-verre.ts', import.meta.url))).toBe(false);
    const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
    expect(layout).not.toMatch(/useFondVerre|fond-verre|essaiFond|basculerFond/);
    expect(layout).not.toContain('fond-bascule');
    expect(layout).not.toContain('fond bleu nuit');
  });
  it("retire l’attribut data-fond de <html> ; aucune feuille livrée ne lit plus [data-fond='bleu'] ni la goutte", () => {
    const html = racine({ fond: 'bleu', style: 'verre' });
    oublierEssaisRetires(html, memoire());
    expect(html.dataset).toEqual({ style: 'verre' });
    for (const [nom, css] of feuilles()) {
      expect(css, nom).not.toMatch(/\[data-fond=['"]?bleu/);
      expect(css, nom).not.toContain('.fond-bascule');
      expect(css, nom).not.toMatch(/html(\[[^\]]*\])*\[data-fond/);
    }
  });
});
