/* Carte des risques, vue « Matrices et niveaux par méthode » sans aucun risque apprécié (finition du 06/12/2026, tous
   styles) : la page le dit au lieu de rester vide sous la barre d'outils, avec « Aucun risque apprécié selon une méthode à
   matrice. », ou « Aucun risque ne correspond. » (phrase du registre des risques) quand une recherche ou un filtre est
   actif ; rien tant que la projection n'est pas lue. Rendu statique, cache de requêtes prérempli, données fictives, sans
   réseau. */
import { MantineProvider } from '@mantine/core';
import type { MeOut } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AnnonceMatricesVides, RiskMap, type Projection } from '../src/grc/RiskMap';
import { ME_KEY, SessionProvider } from '../src/session';

const SMSI = '00000000-0000-4000-8000-0000000000bb';
const FILTRES = new URLSearchParams({ basis: 'residual', domain: '', entity: '', scope: '', search: '' }).toString();
const decode = (h: string) => h.replace(/&#x27;/g, '’').replace(/&amp;/g, '&');
const VIDE = 'Aucun risque apprécié selon une méthode à matrice.';
const FILTRE = 'Aucun risque ne correspond.';

const html = (n: ReactNode) => decode(renderToStaticMarkup(createElement(MantineProvider, null, n)));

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
const sansMethode = {
  ...vide,
  items: [
    { id: 'r1', kind: 'risk', name: 'Risque fictif', data: {}, method: null, assessment: null, comparison: null },
  ],
  total: 1,
} as unknown as Projection;
const avecMethode = {
  ...vide,
  items: [
    {
      id: 'r2',
      kind: 'risk',
      name: 'Risque fictif apprécié',
      data: {},
      method: { name: 'Méthode fictive' },
      assessment: null,
      comparison: null,
    },
  ],
  total: 1,
} as unknown as Projection;

function carte(projection: Projection | null) {
  const qc = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, retryOnMount: false } },
  });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: ['pilotage:lire'],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style: 'sage', fenetres: 'sobres' },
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

describe('carte des risques (tous styles) : matrices sans risque apprécié', () => {
  it('aucun risque lu, sans filtre : la vue des matrices le dit, en statut', () => {
    const h = html(createElement(AnnonceMatricesVides, { projection: vide, filtresActifs: false }));
    expect(h).toMatch(/role="status"[^>]*>Aucun risque apprécié selon une méthode à matrice\.</);
    expect(h).not.toContain(FILTRE);
  });

  it('risques présents mais aucun apprécié (sans méthode) : même phrase', () => {
    const h = html(createElement(AnnonceMatricesVides, { projection: sansMethode, filtresActifs: false }));
    expect(h).toContain(VIDE);
  });

  it('recherche ou filtre actif : « Aucun risque ne correspond. »', () => {
    const h = html(createElement(AnnonceMatricesVides, { projection: vide, filtresActifs: true }));
    expect(h).toMatch(/role="status"[^>]*>Aucun risque ne correspond\.</);
    expect(h).not.toContain(VIDE);
  });

  it('pas encore lu, ou au moins un risque apprécié : rien', () => {
    for (const filtresActifs of [false, true]) {
      expect(html(createElement(AnnonceMatricesVides, { projection: undefined, filtresActifs }))).not.toMatch(
        /Aucun risque/,
      );
      expect(html(createElement(AnnonceMatricesVides, { projection: avecMethode, filtresActifs }))).not.toMatch(
        /Aucun risque/,
      );
    }
  });

  it('cartographie des liens (vue par défaut) : la phrase des matrices n’y apparaît pas', () => {
    const h = carte(vide);
    expect(h).toContain('Cartographie des liens');
    expect(h).not.toContain(VIDE);
    expect(h).not.toContain(FILTRE);
    expect(carte(null)).not.toContain(VIDE);
  });
});

/* Cas du style « Verre » (finition du 06/12/2026, branche de la refonte), conservés lors de la fusion. */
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

const videVerre: Projection = {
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

describe('carte des risques (Verre) : matrices sans risque apprécié', () => {
  it('aucun risque lu : la page le dit, sans filtre actif', () => {
    const h = rendu(videVerre);
    expect(h).toContain(VIDE);
    expect(h).toMatch(/role="status"[^>]*>Aucun risque apprécié selon une méthode à matrice\.</);
    expect(h).not.toContain('Aucun risque ne correspond.');
  });

  it('risques présents mais aucun apprécié (sans méthode) : même phrase, aucune matrice', () => {
    const sansMethodeVerre = {
      ...videVerre,
      items: [
        { id: 'r1', kind: 'risk', name: 'Risque fictif', data: {}, method: null, assessment: null, comparison: null },
      ],
      total: 1,
    } as unknown as Projection;
    const h = rendu(sansMethodeVerre);
    expect(h).toContain(VIDE);
    expect(h).not.toContain('ris-carte__matrice');
  });

  it('pas encore lu : ni phrase d’absence ni matrice', () => {
    const h = rendu(null);
    expect(h).not.toContain(VIDE);
    expect(h).not.toContain('Aucun risque ne correspond.');
  });
});
