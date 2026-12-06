import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appliquerFenetres, ecrireFenetres, fenetresSuivantes, lireFenetres } from '../src/fenetres-verre';

const memoire = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    brut: (k: string) => m.get(k),
  };
};

describe('essai des fenêtres et icônes en verre (refonte Verre)', () => {
  it('lit « actuel » par défaut, « verre2 » une fois choisi, sous la clé suivi.verre.fenetres', () => {
    const s = memoire();
    expect(lireFenetres(s)).toBe('actuel');
    ecrireFenetres('verre2', s);
    expect(s.brut('suivi.verre.fenetres')).toBe('verre2');
    expect(lireFenetres(s)).toBe('verre2');
    ecrireFenetres('actuel', s);
    expect(lireFenetres(s)).toBe('actuel');
  });
  it('une valeur inconnue vaut le rendu actuel', () => {
    for (const v of ['bleu', 'Verre2', '', 'true']) {
      expect(lireFenetres({ getItem: () => v }), v).toBe('actuel');
    }
  });
  it('reste sur le rendu actuel si le stockage est bloqué', () => {
    const bloque = {
      getItem: () => {
        throw new Error('bloqué');
      },
      setItem: () => {
        throw new Error('bloqué');
      },
    };
    expect(lireFenetres(bloque)).toBe('actuel');
    expect(() => ecrireFenetres('verre2', bloque)).not.toThrow();
  });
  it('bascule entre les deux rendus', () => {
    expect(fenetresSuivantes('actuel')).toBe('verre2');
    expect(fenetresSuivantes('verre2')).toBe('actuel');
  });
  it('pose et retire l’attribut data-fenetres-verre de <html>, sans toucher data-fenetres (style de l’instance)', () => {
    const html = { dataset: { fenetres: 'barre' } as DOMStringMap } as HTMLElement;
    appliquerFenetres(html, 'verre2');
    expect(html.dataset.fenetresVerre).toBe('verre2');
    expect(html.dataset.fenetres).toBe('barre');
    appliquerFenetres(html, 'actuel');
    expect(html.dataset.fenetresVerre).toBeUndefined();
    expect(html.dataset.fenetres).toBe('barre');
  });
  it('bouton rond de l’en-tête, après celui du thème, réservé au style « Verre » en mode sombre', () => {
    const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
    expect(layout).toContain('const [fenetres, basculerFenetres] = useFenetresVerre();');
    // Condition propre à l'essai (la goutte du fond bleu nuit, qui la partageait, est retirée le 06/12/2026).
    expect(layout).toContain("const essaiFenetres = me.appearance.style === 'verre' && schema === 'dark';");
    expect(layout).toMatch(/\{essaiFenetres && \(\s*<Tooltip[\s\S]*?className="theme-bascule fenetres-bascule"/);
    expect(layout).toContain('aria-label="Fenêtres et icônes en verre (essai)"');
    expect(layout).toContain("aria-pressed={fenetres === 'verre2'}");
    // Après le bouton du thème ; plus de goutte du fond bleu nuit avant lui.
    expect(layout.indexOf('fenetres-bascule')).toBeGreaterThan(layout.indexOf('className="theme-bascule"'));
    expect(layout).not.toContain('fond-bascule');
  });
});
