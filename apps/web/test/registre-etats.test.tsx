/* Registres du Pilotage (Périmètre et contexte compris) : lecture des fiches en échec (finition du 06/12/2026). L'alerte
   d'erreur reste seule : pas de message de liste vide (« Aucune revue enregistrée pour ce périmètre. » pour les revues),
   qui inviterait à créer une fiche en double ; une fois les fiches lues, la liste vide le dit toujours. Rendu
   statique, données fictives, sans réseau (cache prérempli).
   Branche de la refonte : le registre « Périmètre et contexte » s'y lit en dossier (ContexteDossier, sans cette
   invitation) ; le test porte donc sur un registre en liste, celui des revues de direction. */
import { MantineProvider } from '@mantine/core';
import type { MeOut } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../src/api';
import { BusinessRegistry } from '../src/pilotage/Registry';
import { ME_KEY, SessionProvider } from '../src/session';

const SMSI = '00000000-0000-4000-8000-0000000000cc';
const CLE = ['grc', SMSI, 'business-register', 'management_review', ''];
const INVITATION = 'Aucune revue enregistrée pour ce périmètre.';
const decode = (h: string) => h.replace(/&#x27;/g, '’').replace(/&amp;/g, '&');

function rendu(etat: 'chargement' | 'erreur' | 'vide') {
  const qc = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, retryOnMount: false } },
  });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: ['pilotage:lire', 'pilotage:modifier'],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style: 'verre', fenetres: 'sobres' },
  } as unknown as MeOut);
  if (etat === 'vide') qc.setQueryData(CLE, { pages: [{ items: [], total: 0, nextOffset: null }], pageParams: [0] });
  if (etat === 'erreur')
    qc.getQueryCache()
      .build(qc, { queryKey: CLE })
      .setState({ status: 'error', error: new ApiError(500, 'Erreur interne du serveur.', null), fetchStatus: 'idle' });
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
            { initialEntries: ['/pilotage/contexte'] },
            createElement(SessionProvider, {
              fallback: 'Session absente',
              children: createElement(BusinessRegistry, {
                smsi: SMSI,
                kind: 'management_review',
                onOpen: () => undefined,
                onCreate: () => undefined,
                onDecision: () => undefined,
              }),
            }),
          ),
        ),
      ),
    ),
  );
}

describe('registre du Pilotage : pas d’invitation à créer quand la lecture échoue', () => {
  it('lecture en échec : l’alerte d’erreur, sans message de liste vide', () => {
    const h = rendu('erreur');
    expect(h).toContain('Erreur interne du serveur.');
    expect(h).not.toContain(INVITATION);
  });

  it('chargement : ni invitation ni erreur', () => {
    const h = rendu('chargement');
    expect(h).not.toContain(INVITATION);
    expect(h).not.toContain('Erreur interne du serveur.');
  });

  it('fiches lues et aucune fiche : l’invitation reste', () => {
    const h = rendu('vide');
    expect(h).toContain(INVITATION);
    expect(h).not.toContain('Erreur interne du serveur.');
  });
});
