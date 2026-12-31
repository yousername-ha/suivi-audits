/* Teinte « Nuit technique » retirée (décision du RSSI du 06/12/2026 : seule la teinte « Verre violet » est gardée, en
   clair et en sombre) : plus de module, plus de bouton dans l'en-tête, plus d'attribut data-teinte posé sur <html>. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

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
  it('le module teinte-verre.ts n’existe plus et plus rien ne lit, n’écrit ni ne pose la teinte', () => {
    expect(existsSync(new URL('../src/teinte-verre.ts', import.meta.url))).toBe(false);
    for (const f of sources()) {
      const texte = readFileSync(f, 'utf8');
      expect(texte, f).not.toMatch(/teinte-verre|useTeinteVerre|appliquerTeinte|lireTeinte|ecrireTeinte/);
      expect(texte, f).not.toMatch(/dataset\.teinte\b/);
      expect(texte, f).not.toContain('suivi.verre.teinte');
    }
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
});
