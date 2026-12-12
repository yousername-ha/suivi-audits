/* Critique Verre, finitions relevées par les tests de bout en bout (11/12/2026) : réglages de filtres appliqués sans
   transition différée, familles du menu toutes visibles tant qu'aucune n'est dépliée, onglets du module Vulnérabilités
   tous écrits, groupes d'onglets lisibles au téléphone. Contrôles de source : le comportement est vérifié par les
   scénarios de bout en bout (vulnerabilites-failles, import Nessus, ordre du menu). */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const lire = (...p: string[]) => readFileSync(path.join(ICI, '..', '..', '..', ...p), 'utf8');

describe('réglages de filtres dans l’adresse', () => {
  it('appliqués avec flushSync (la case cochée le reste tout de suite)', () => {
    expect(lire('apps', 'web', 'src', 'vulnerabilites', 'adresse.ts')).toMatch(/replace: true, flushSync: true/);
    expect(lire('apps', 'web', 'src', 'components', 'filtre-url.ts')).toMatch(/replace: true, flushSync: true/);
  });

  it('RouterProvider vient de react-router/dom, seul à appliquer flushSync', () => {
    const main = lire('apps', 'web', 'src', 'main.tsx');
    expect(main).toContain("import { RouterProvider } from 'react-router/dom';");
    expect(main).not.toMatch(/import \{[^}]*\bRouterProvider\b[^}]*\} from 'react-router';/);
  });
});

describe('menu : familles visibles', () => {
  it('sans famille dépliée, la zone des familles garde sa hauteur naturelle', () => {
    const css = lire('packages', 'ui', 'src', 'styles.css');
    expect(css).toMatch(
      /\.shell-nav \.nav-familles:not\(:has\(\[aria-expanded='true'\]\)\) \{\s*flex-shrink: 0;\s*overflow-y: visible;/,
    );
  });
});

describe('onglets du module Vulnérabilités', () => {
  it('aucun onglet réduit à son pictogramme', () => {
    const source = lire('apps', 'web', 'src', 'components', 'OngletsRubriques.tsx');
    expect(source).not.toContain('sr-only');
    expect(source).toContain("'vulnerabilites-produits': { icone: IconeProduit, libelleCourt: 'Produits'");
  });

  it('au téléphone, le titre du groupe prend sa ligne ; ailleurs, un onglet replié s’aligne sous le premier', () => {
    const css = lire('packages', 'ui', 'src', 'neon-recherche.css');
    expect(css).toContain('padding-inline-start: calc(9.5 * var(--mantine-font-size-sm));');
    expect(css).toContain('margin-inline-start: calc(-9.5 * var(--mantine-font-size-sm));');
    expect(css).toMatch(/@media \(max-width: 48em\) \{\s*\.onglets-groupe \{\s*padding-inline-start: 0;/);
  });
});
