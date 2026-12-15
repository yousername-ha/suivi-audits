/* « Réessayer » relance réellement la lecture en échec (décision du RSSI du 06/12/2026, constat F30) : le bouton de
   l'alerte du registre du Pilotage, une fois actionné, relit les fiches au serveur et le cache reçoit la liste. Rendu
   statique ; le gestionnaire du bouton est relevé au rendu (Button de Mantine enveloppé) puis appelé ; le serveur est
   simulé (get), données fictives. */
import { MantineProvider } from '@mantine/core';
import type { MeOut } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api';
import { BusinessRegistry } from '../src/pilotage/Registry';
import { DeclarationApplicabilite } from '../src/dda/Dda';
import { ME_KEY, SessionProvider } from '../src/session';
import type * as Api from '../src/api';
import type * as Mantine from '@mantine/core';
import type { ComponentType } from 'react';

const { boutons, get } = vi.hoisted(() => ({ boutons: [] as (() => void)[], get: vi.fn() }));
vi.mock('../src/api', async (importOriginal) => ({ ...(await importOriginal<typeof Api>()), get }));
vi.mock('@mantine/core', async (importOriginal) => {
  const m = await importOriginal<typeof Mantine>();
  const { createElement: ce } = await import('react');
  const Button = Object.assign((p: Record<string, unknown>) => {
    if (p.children === 'Réessayer') boutons.push(p.onClick as () => void);
    return ce(m.Button as unknown as ComponentType<Record<string, unknown>>, p);
  }, m.Button);
  return { ...m, Button };
});

const SMSI = '00000000-0000-4000-8000-0000000000ee';

function rendu(cle: unknown[], element: ReturnType<typeof createElement>, permissions: string[]) {
  const qc = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, retryOnMount: false } },
  });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions,
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style: 'verre', fenetres: 'sobres' },
  } as unknown as MeOut);
  qc.getQueryCache()
    .build(qc, { queryKey: cle })
    .setState({ status: 'error', error: new ApiError(500, 'Erreur interne du serveur.', null), fetchStatus: 'idle' });
  boutons.length = 0;
  const html = renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: qc },
      createElement(
        MantineProvider,
        null,
        createElement(
          MemoryRouter,
          null,
          createElement(SessionProvider, { fallback: 'Session absente', children: element }),
        ),
      ),
    ),
  );
  return { qc, html };
}

describe('« Réessayer » relance la lecture en échec', () => {
  it('registre des constats : relit les fiches, et le cache reçoit la liste', async () => {
    get.mockReset();
    get.mockResolvedValue({ items: [], total: 0, nextOffset: null });
    const cle = ['grc', SMSI, 'business-register', 'nonconformity', ''];
    const { qc, html } = rendu(
      cle,
      createElement(BusinessRegistry, {
        smsi: SMSI,
        kind: 'nonconformity',
        onOpen: () => undefined,
        onCreate: () => undefined,
        onDecision: () => undefined,
      }),
      ['ecarts:lire'],
    );
    expect(html).toContain('Les constats n’ont pas pu être lus.');
    expect(get).not.toHaveBeenCalled();
    expect(boutons).toHaveLength(1);
    boutons[0]!();
    await vi.waitFor(() => expect(qc.getQueryState(cle)?.status).toBe('success'));
    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0]![0]).toBe(`/api/grc/${SMSI}/objects?kind=nonconformity&search=&offset=0`);
  });

  it('déclaration d’applicabilité : relit la déclaration', async () => {
    get.mockReset();
    get.mockResolvedValue({ version: 1, reference: 'A', mesures: [], dda: {}, ecarts: [] });
    const cle = ['dda-A', SMSI];
    const { qc } = rendu(cle, createElement(DeclarationApplicabilite, { reference: 'A', smsi: SMSI }), ['audit:lire']);
    expect(boutons).toHaveLength(1);
    boutons[0]!();
    await vi.waitFor(() => expect(qc.getQueryState(cle)?.status).toBe('success'));
    expect(get).toHaveBeenCalledWith(`/api/dda?reference=A&smsi=${SMSI}`);
  });
});
