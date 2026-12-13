/* Teinte « Nuit technique » retirée (décision du RSSI du 06/12/2026 : seule la teinte « Verre violet » est gardée, en
   clair et en sombre). Le module teinte-verre.ts n'existe plus ; ces tests, qui vérifiaient l'essai, vérifient désormais
   son absence : plus de bouton dans l'en-tête, plus d'attribut data-teinte posé sur <html>, ancienne clé
   suivi.verre.teinte effacée au démarrage et ignorée (essais-verre-retires.ts). */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CLES_ESSAIS_RETIRES, oublierEssaisRetires } from '../src/essais-verre-retires';

const memoire = (depart: Record<string, string> = {}) => {
  const m = new Map<string, string>(Object.entries(depart));
  return {
    removeItem: (k: string) => void m.delete(k),
    brut: (k: string) => m.get(k),
    cles: () => [...m.keys()].sort(),
  };
};
/** <html> réduit à ses attributs : removeAttribute agit sur le dataset, comme dans le navigateur. */
const racine = (dataset: Record<string, string>) => {
  const d = { ...dataset } as DOMStringMap;
  const enCamel = (nom: string) => nom.replace(/^data-/, '').replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  return { dataset: d, removeAttribute: (nom: string) => void delete d[enCamel(nom)] };
};
const SRC = fileURLToPath(new URL('../src/', import.meta.url));
/** Tous les fichiers TypeScript de l'interface (sans les fichiers générés). */
function sources(dossier = SRC): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return nom === 'generated' ? [] : sources(chemin);
    return /\.tsx?$/.test(nom) ? [chemin] : [];
  });
}

describe('teinte « Nuit technique » retirée (refonte Verre)', () => {
  it('la clé suivi.verre.teinte est effacée au démarrage, les autres essais gardent la leur', () => {
    const s = memoire({ 'suivi.verre.teinte': 'nuit', 'suivi.verre.fenetres': 'verre2', 'suivi.verre.menu': 'epure' });
    oublierEssaisRetires(racine({}), s);
    expect(s.brut('suivi.verre.teinte')).toBeUndefined();
    expect(s.cles()).toEqual(['suivi.verre.fenetres', 'suivi.verre.menu']);
    expect(CLES_ESSAIS_RETIRES).toContain('suivi.verre.teinte');
  });
  it('quelle que soit la valeur gardée, la clé est effacée et aucune teinte n’est posée', () => {
    for (const v of ['nuit', 'actuelle', 'Nuit', '', 'true', 'verre2']) {
      const s = memoire({ 'suivi.verre.teinte': v });
      const html = racine({ style: 'verre' });
      oublierEssaisRetires(html, s);
      expect(s.brut('suivi.verre.teinte'), v).toBeUndefined();
      expect(html.dataset.teinte, v).toBeUndefined();
    }
  });
  it('stockage bloqué : aucune erreur, l’attribut data-teinte est quand même retiré', () => {
    const bloque = {
      removeItem: () => {
        throw new Error('bloqué');
      },
    };
    const html = racine({ teinte: 'nuit', style: 'verre' });
    expect(() => oublierEssaisRetires(html, bloque)).not.toThrow();
    expect(html.dataset.teinte).toBeUndefined();
    expect(() => oublierEssaisRetires(undefined, undefined)).not.toThrow();
  });
  it('le module teinte-verre.ts n’existe plus et plus rien ne lit, n’écrit ni ne pose la teinte', () => {
    expect(existsSync(new URL('../src/teinte-verre.ts', import.meta.url))).toBe(false);
    for (const f of sources()) {
      const texte = readFileSync(f, 'utf8');
      expect(texte, f).not.toMatch(/teinte-verre|useTeinteVerre|appliquerTeinte|lireTeinte|ecrireTeinte/);
      expect(texte, f).not.toMatch(/dataset\.teinte\b/);
      // Seul le module de nettoyage nomme encore l'ancienne clé, pour l'effacer.
      if (!f.endsWith('essais-verre-retires.ts')) expect(texte, f).not.toContain('suivi.verre.teinte');
    }
  });
  it('retire data-teinte de <html> sans toucher aux autres essais ni au style', () => {
    const html = racine({ teinte: 'nuit', fenetresVerre: 'verre2', menuVerre: 'epure', style: 'verre' });
    oublierEssaisRetires(html, memoire());
    expect(html.dataset.teinte).toBeUndefined();
    expect(html.dataset).toEqual({ fenetresVerre: 'verre2', menuVerre: 'epure', style: 'verre' });
  });
  it('plus de bouton « Style Nuit technique » dans l’en-tête, en mode sombre comme en mode clair', () => {
    const layout = readFileSync(new URL('../src/components/Layout.tsx', import.meta.url), 'utf8');
    expect(layout).not.toContain('useTeinteVerre');
    expect(layout).not.toMatch(/essaiTeinte|basculerTeinte/);
    expect(layout).not.toContain('teinte-bascule');
    expect(layout).not.toContain('Nuit technique');
    expect(layout).not.toMatch(/aria-pressed=\{teinte/);
    // Les essais non décidés gardent leur bouton : fenêtres (sombre) et menu épuré (sombre et clair).
    expect(layout).toContain('className="theme-bascule fenetres-bascule"');
    expect(layout).toContain('className="theme-bascule menu-bascule"');
  });
  it('au démarrage, avant le premier rendu, les essais retirés sont oubliés : la page de connexion est en Verre violet', () => {
    const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
    expect(main).not.toContain('appliquerTeinte');
    expect(main).not.toContain("from './teinte-verre'");
    expect(main).toContain("import { oublierEssaisRetires } from './essais-verre-retires';");
    const oubli = main.indexOf('oublierEssaisRetires();');
    expect(oubli).toBeGreaterThan(-1);
    expect(oubli).toBeLessThan(main.indexOf('createRoot('));
  });
});
