/* Graisses des textes posées par classe (demande du RSSI du 02/12/2026 : « de la clarté, une plateforme épurée ») : la prop
   Mantine `fw` écrivait un style en ligne que le style « Verre » ne pouvait pas ramener à son échelle. Les composants
   posent désormais une classe de la charte : texte-moyen, texte-fort, texte-titre ou texte-appuye. Hors du style « Verre »,
   chaque classe garde la graisse de la prop qu'elle remplace (rendu identique au pixel des styles « Sauge » et « Clair
   bleuté ») ; sous le style « Verre », verre-sobre.css la ramène à l'échelle 500 / 600. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(ICI, '../src');
const UI = path.resolve(ICI, '../../../packages/ui/src');
const fichiers = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) return f === 'generated' ? [] : fichiers(p);
    return /\.tsx?$/.test(f) ? [p] : [];
  });
const sansCommentaires = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');

/** Graisse de chaque classe hors du style « Verre » (celle de la prop remplacée) et sous le style « Verre ». */
const CLASSES = {
  'texte-moyen': { base: 500, verre: 500 },
  'texte-fort': { base: 600, verre: 500 },
  'texte-titre': { base: 600, verre: 600 },
  'texte-appuye': { base: 700, verre: 600 },
} as const;

describe('graisses des textes : classes de la charte, sans prop fw', () => {
  const sources = fichiers(SRC);

  it('aucune prop fw (style en ligne) dans les composants de l’application', () => {
    const fautifs = sources.flatMap((f) =>
      readFileSync(f, 'utf8')
        .split('\n')
        .map((l, i) => [l, i] as const)
        .filter(([l]) => /\bfw=/.test(l))
        .map(([l, i]) => `${path.relative(SRC, f)}:${i + 1} ${l.trim()}`),
    );
    expect(fautifs).toEqual([]);
  });

  it('les quatre classes servent, et aucune autre classe texte-* de graisse n’est inventée', () => {
    const texte = sources.map((f) => readFileSync(f, 'utf8')).join('\n');
    for (const c of Object.keys(CLASSES)) expect(texte, c).toMatch(new RegExp(`['" ]${c}['" ]`));
    const inconnues = [...texte.matchAll(/['" ](texte-(?:moyen|fort|titre|appuye|gras|chiffre)[\w-]*)['" ]/g)]
      .map((m) => m[1]!)
      .filter((c) => !(c in CLASSES));
    expect(inconnues).toEqual([]);
  });

  it('hors du style « Verre » : la graisse de la prop remplacée, avec la priorité qu’avait le style en ligne', () => {
    const styles = sansCommentaires(readFileSync(path.join(UI, 'styles.css'), 'utf8'));
    for (const [c, { base }] of Object.entries(CLASSES)) {
      // :not(#_) donne au sélecteur le poids d'un identifiant : aucune règle de classe ne l'emporte, comme sur un style
      // en ligne, et sans !important.
      const regle = [...styles.matchAll(/([^{}]+)\{([^}]*)\}/g)].find((m) =>
        m[1]!.split(',').some((s) => s.trim() === `.${c}:not(#_)`),
      );
      expect(regle, c).toBeDefined();
      expect(regle![2], c).toMatch(new RegExp(`font-weight:\\s*${base};`));
      expect(regle![2], c).not.toContain('!important');
    }
  });

  it('sous le style « Verre » (clair et sombre) : échelle 500 / 600', () => {
    const sobre = sansCommentaires(readFileSync(path.join(UI, 'verre-sobre.css'), 'utf8'));
    for (const [c, { verre }] of Object.entries(CLASSES)) {
      const regle = [...sobre.matchAll(/([^{}]+)\{([^}]*)\}/g)].find((m) =>
        m[1]!.split(',').some((s) => s.trim() === `html[data-style='verre'][data-mantine-color-scheme] .${c}:not(#_)`),
      );
      expect(regle, c).toBeDefined();
      expect(regle![2], c).toMatch(new RegExp(`font-weight:\\s*${verre};`));
    }
  });
});
