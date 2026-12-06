/* Carte des risques, vue des matrices sans aucun risque apprécié (finition du 06/12/2026) : la page le dit au lieu de
   rester vide sous la barre d'outils. Rendu statique, cache de requêtes prérempli, données fictives, sans réseau. */
import { MantineProvider } from '@mantine/core';
import type { MeOut } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { RiskMap, type Projection } from '../src/grc/RiskMap';
import { ME_KEY, SessionProvider } from '../src/session';

const SMSI = '00000000-0000-4000-8000-0000000000bb';
const FILTRES = new URLSearchParams({ basis: 'residual', domain: '', entity: '', scope: '', search: '' }).toString();
const decode = (h: string) => h.replace(/&#x27;/g, '’').replace(/&amp;/g, '&');

function rendu(projection: Projection | null) {
  const qc = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, retryOnMount: false } },
  });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: ['pilotage:lire'],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style: 'verre', fenetres: 'sobres' },
  } as unknown as MeOut);
  qc.setQueryData(['grc', SMSI, 'methods'], []);
  if (projection) qc.setQueryData(['grc', SMSI, 'risk-map', FILTRES], projection);
  return decode(
    renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: qc },
        createElement(
          MantineProvider,
          null,
          createElement(
            MemoryRouter,
            null,
            createElement(SessionProvider, {
              fallback: 'Session absente',
              children: createElement(RiskMap, { smsi: SMSI, onOpen: () => undefined }),
            }),
          ),
        ),
      ),
    ),
  );
}

const vide: Projection = {
  items: [],
  nodes: [],
  edges: [],
  facets: {},
  total: 0,
  truncated: false,
  graphTruncated: false,
  generatedAt: '2026-12-06T09:00:00.000Z',
  basis: 'residual',
};
const VIDE = 'Aucun risque apprécié selon une méthode à matrice.';

describe('carte des risques (Verre) : matrices sans risque apprécié', () => {
  it('aucun risque lu : la page le dit, sans filtre actif', () => {
    const h = rendu(vide);
    expect(h).toContain(VIDE);
    expect(h).toMatch(/role="status"[^>]*>Aucun risque apprécié selon une méthode à matrice\.</);
    expect(h).not.toContain('Aucun risque ne correspond.');
  });

  it('risques présents mais aucun apprécié (sans méthode) : même phrase, aucune matrice', () => {
    const sansMethode = {
      ...vide,
      items: [
        { id: 'r1', kind: 'risk', name: 'Risque fictif', data: {}, method: null, assessment: null, comparison: null },
      ],
      total: 1,
    } as unknown as Projection;
    const h = rendu(sansMethode);
    expect(h).toContain(VIDE);
    expect(h).not.toContain('ris-carte__matrice');
  });

  it('pas encore lu : ni phrase d’absence ni matrice', () => {
    const h = rendu(null);
    expect(h).not.toContain(VIDE);
    expect(h).not.toContain('Aucun risque ne correspond.');
  });
});
