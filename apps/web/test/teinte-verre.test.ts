import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appliquerTeinte, ecrireTeinte, lireTeinte, teinteSuivante } from '../src/teinte-verre';

const memoire = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    brut: (k: string) => m.get(k),
  };
};

describe('essai du style Nuit technique (refonte Verre)', () => {
  it('lit « actuelle » par défaut, « nuit » une fois choisie, sous la clé suivi.verre.teinte', () => {
    const s = memoire();
    expect(lireTeinte(s)).toBe('actuelle');
    ecrireTeinte('nuit', s);
    expect(s.brut('suivi.verre.teinte')).toBe('nuit');
    expect(lireTeinte(s)).toBe('nuit');
    ecrireTeinte('actuelle', s);
    expect(lireTeinte(s)).toBe('actuelle');
  });
  it('une valeur inconnue vaut le style actuel', () => {
    for (const v of ['bleu', 'Nuit', '', 'true', 'verre2']) {
      expect(lireTeinte({ getItem: () => v }), v).toBe('actuelle');
    }
  });
  it('reste sur le style actuel si le stockage est bloqué', () => {
    const bloque = {
      getItem: () => {
        throw new Error('bloqué');
      },
      setItem: () => {
        throw new Error('bloqué');
      },
    };
    expect(lireTeinte(bloque)).toBe('actuelle');
    expect(() => ecrireTeinte('nuit', bloque)).not.toThrow();
  });
  it('bascule entre les deux styles', () => {
    expect(teinteSuivante('actuelle')).toBe('nuit');
    expect(teinteSuivante('nuit')).toBe('actuelle');
  });
  it('pose et retire l’attribut data-teinte de <html>, sans toucher aux autres essais', () => {
    const html = {
      dataset: { fond: 'bleu', fenetresVerre: 'verre2', menuVerre: 'epure', style: 'verre' } as DOMStringMap,
    } as HTMLElement;
    appliquerTeinte(html, 'nuit');
    expect(html.dataset.teinte).toBe('nuit');
    appliquerTeinte(html, 'actuelle');
    expect(html.dataset.teinte).toBeUndefined();
    expect(html.dataset).toEqual({ fond: 'bleu', fenetresVerre: 'verre2', menuVerre: 'epure', style: 'verre' });
  });
  it('bouton rond de l’en-tête, à côté de la goutte et du bouton des fenêtres, en mode sombre comme en mode clair', () => {
    const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
    expect(layout).toContain('const [teinte, basculerTeinte] = useTeinteVerre();');
    // Style « Verre » seulement, sans condition de mode : le bouton reste en mode clair.
    expect(layout).toContain("const essaiTeinte = me.appearance.style === 'verre';");
    expect(layout).toMatch(/\{essaiTeinte && \(\s*<Tooltip[\s\S]*?className="theme-bascule teinte-bascule"/);
    expect(layout).toContain('aria-label="Style Nuit technique (essai)"');
    expect(layout).toContain("aria-pressed={teinte === 'nuit'}");
    expect(layout).toContain("'Style Nuit technique (essai) · revenir au style actuel'");
    expect(layout).toContain("'Essayer le style Nuit technique'");
    const bouton = layout.indexOf('teinte-bascule');
    expect(bouton).toBeGreaterThan(layout.indexOf('fond-bascule'));
    expect(bouton).toBeLessThan(layout.indexOf('fenetres-bascule'));
    // Le bouton n'est pas dans un bloc « essaiFond && » (mode sombre seulement).
    expect(layout.lastIndexOf('{essaiTeinte && (', bouton)).toBeGreaterThan(
      layout.lastIndexOf('{essaiFond && (', bouton),
    );
  });
  it('posée sur <html> au démarrage, avant le premier rendu : la page de connexion l’a aussi (constat F10)', () => {
    const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
    const pose = main.indexOf('appliquerTeinte(document.documentElement, lireTeinte());');
    expect(pose).toBeGreaterThan(-1);
    expect(pose).toBeLessThan(main.indexOf('createRoot('));
  });
});
