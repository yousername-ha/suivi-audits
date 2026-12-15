/* Matrice des risques (§ « cases pleines ») : rendu serveur, sans navigateur. Données fictives. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { MeOut, RiskMethod } from '@suivi/shared';
import { couleurRampe, ENCRE_RAMPE } from '@suivi/ui';
import { MatriceRisques } from '../src/grc/MatriceRisques';
import { ME_KEY, SessionProvider } from '../src/session';

const niveaux = [
  { id: 'faible', label: 'Faible', color: '#4dbb69', acceptability: 'acceptable' },
  { id: 'modere', label: 'Modéré', color: '#ffdf45', acceptability: 'acceptable' },
  { id: 'eleve', label: 'Élevé', color: '#ff8335', acceptability: 'conditional' },
  { id: 'critique', label: 'Critique', color: '#e5192f', acceptability: 'unacceptable' },
] as const;
const g = [
  { id: 'g1', label: 'Mineure', value: 1 },
  { id: 'g2', label: 'Majeure', value: 2 },
];
const p = [
  { id: 'p1', label: 'Rare', value: 1 },
  { id: 'p2', label: 'Fréquent', value: 2 },
];
const methode = {
  name: 'Méthode fictive',
  dimensions: [{ id: 'gravite', label: 'Gravité', levels: g }],
  likelihood: p,
  levels: niveaux,
  calculation: {
    kind: 'matrix',
    dimension: 'gravite',
    cells: [
      { impact: 'g1', likelihood: 'p1', level: 'faible', score: null },
      { impact: 'g1', likelihood: 'p2', level: 'modere', score: null },
      { impact: 'g2', likelihood: 'p1', level: 'eleve', score: null },
      { impact: 'g2', likelihood: 'p2', level: 'critique', score: null },
    ],
  },
} as unknown as RiskMethod;
const risque = (id: string, code: string, gravite: string, proba: string) =>
  ({
    id,
    name: 'Risque ' + code,
    data: { code },
    assessment: {
      method_version_id: 'pub-1',
      ratings: { residual: { dimensions: { gravite }, likelihood: proba }, gross: { dimensions: {}, likelihood: '' } },
      result: {
        residual: { label: 'Résultat', color: '#000000', level: 'x', acceptability: 'acceptable', score: null },
      },
    },
  }) as never;
const rendu = (items: unknown[]) =>
  renderToStaticMarkup(
    createElement(
      MantineProvider,
      null,
      createElement(MatriceRisques, {
        methode,
        publicationId: 'pub-1',
        items: items as never[],
        basis: 'residual',
        onOpen: () => {},
      }),
    ),
  );

describe('matrice des risques', () => {
  const html = rendu([
    risque('1', 'RISK-000001', 'g2', 'p2'),
    risque('2', 'RISK-000002', 'g2', 'p2'),
    risque('3', 'RISK-000003', 'g1', 'p1'),
  ]);
  // Rampe graduée des niveaux (constats F2 et F3) : teinte de la méthode, clarté imposée par le rang (mode clair du rendu).
  const fond = (n: (typeof niveaux)[number]) => couleurRampe(n.color, niveaux.indexOf(n), niveaux.length, 'clair').fond;
  it('colore chaque case de la couleur graduée de son niveau, sans voile', () => {
    for (const n of niveaux) expect(html).toContain(`fill="${fond(n)}"`);
    expect(html).not.toMatch(/opacity/);
  });
  it('place la gravité décroissante de haut en bas et la probabilité croissante de gauche à droite', () => {
    expect(html.indexOf('Majeure')).toBeLessThan(html.indexOf('Mineure'));
    expect(html.indexOf('Rare')).toBeLessThan(html.indexOf('Fréquent'));
  });
  it('indique niveau, nombre de risques et références, et nomme chaque case pour les lecteurs d’écran', () => {
    // critique Verre, constat F36 (11/12/2026) : pluriel accordé ; avant : « 2 risque(s) », « 0 risque(s) ».
    expect(html).toContain('Gravité Majeure, vraisemblance Fréquent, niveau Critique, 2 risques');
    expect(html).toContain('Gravité Majeure, vraisemblance Rare, niveau Élevé, 0 risque');
    expect(html).toContain('RISK-000001');
    expect(html).toContain('RISK-000003');
    expect(html).toContain('Risques de la matrice · 3');
    expect(html).toContain('aria-pressed="false"');
  });
  it('affiche un tiret et « Aucun risque » sans risque apprécié, et ignore une méthode sans matrice', () => {
    const vide = rendu([]);
    expect(vide).toContain('Risques de la matrice · 0');
    expect(vide).toContain('Aucun risque dans cette cellule.');
    const jugement = renderToStaticMarkup(
      createElement(
        MantineProvider,
        null,
        createElement(MatriceRisques, {
          methode: { ...methode, calculation: { kind: 'judgement' } } as never,
          publicationId: 'pub-1',
          items: [],
          basis: 'residual',
          onOpen: () => {},
        }),
      ),
    );
    expect(jugement).not.toContain('matrice-risques');
  });
  it('choisit un texte lisible (AA) sur chacune des couleurs graduées de niveau', () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    for (const n of niveaux) {
      // Case graduée marquée data-rampe : en mode clair, verre-lisibilite.css y pose l'encre de la rampe.
      const cellule = html.match(
        new RegExp(`data-rampe="(clair|fonce)" class="matrice-cellule[^"]*">\\s*<svg[^>]*><rect[^>]*fill="${fond(n)}"`),
      );
      expect(cellule, n.label).toBeTruthy();
      expect(ratio(ENCRE_RAMPE, fond(n)), n.label).toBeGreaterThanOrEqual(4.5);
    }
  });
});

/* Finition du 06/12/2026 : en-tête d'angle des matrices. Un axe par ligne (plus de « · » suspendu en fin de ligne), le
   séparateur restant pour les lecteurs d'écran. */
describe('matrice des risques : en-tête d’angle', () => {
  const enSession = (enfant: ReactNode) => {
    const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
    qc.setQueryData(ME_KEY, {
      stage: 'ok',
      permissions: ['pilotage:lire'],
      preferences: null,
      appearance: { theme: 'sombre', densite: 'normale', style: 'verre', fenetres: 'sobres' },
    } as unknown as MeOut);
    return renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: qc },
        createElement(
          MantineProvider,
          { forceColorScheme: 'dark' },
          createElement(SessionProvider, { fallback: 'Session absente', children: enfant }),
        ),
      ),
    );
  };
  const matrice = createElement(MatriceRisques, {
    methode,
    publicationId: 'pub-1',
    items: [],
    basis: 'residual',
    onOpen: () => {},
  });

  // Flèche ↑ en Verre (décision du RSSI du 06/12/2026) : même sens que la grille du tableau de bord.
  it('« Gravité ↑ » et « Vraisemblance → » sur deux lignes, séparateur réservé aux lecteurs d’écran', () => {
    // En session (mode sombre) comme hors session : même en-tête, plus d'en-tête d'une seule pièce ni de « Probabilité ».
    for (const h of [enSession(matrice), rendu([])]) {
      expect(h).toContain(
        '<span class="matrice-axe">Gravité ↑</span><span class="sr-only"> · </span><span class="matrice-axe">Vraisemblance →</span>',
      );
      expect(h).not.toContain('Gravité ↑ · ');
      expect(h).not.toMatch(/Gravité(<!-- -->)? ↓ · Probabilité/);
    }
  });
});
