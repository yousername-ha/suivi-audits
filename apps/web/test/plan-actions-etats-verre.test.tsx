/* Plan d'actions, style « Verre » : états de chargement et d'erreur (finition du 06/12/2026). Tant que les fiches ne sont
   pas lues, ou si leur lecture échoue, les tuiles montrent « — » et ni la frise ni l'alerte « Aucune action dans cette
   période et ces filtres » n'annoncent une absence d'actions ; une fois les fiches lues, la liste vide le dit. Rendu
   statique, données fictives, sans réseau (cache de requêtes prérempli). */
import { MantineProvider } from '@mantine/core';
import { businessDefaults, type MeOut } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../src/api';
import { Tasks } from '../src/grc/Tasks';
import { ME_KEY, SessionProvider } from '../src/session';

const SMSI = '00000000-0000-4000-8000-0000000000aa';
const CLE_FICHES = ['grc', SMSI, 'tasks-all', '', null, null];
const decode = (h: string) => h.replace(/&#x27;/g, '’').replace(/&amp;/g, '&');

function rendu(style: 'verre' | 'sage', etat: 'chargement' | 'erreur' | 'vide') {
  // retryOnMount coupé : une requête déjà en erreur dans le cache reste en erreur au rendu (sinon elle repart en chargement).
  const qc = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, retryOnMount: false } },
  });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: ['pilotage:lire', 'pilotage:modifier'],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style, fenetres: 'sobres' },
  } as unknown as MeOut);
  if (etat === 'vide')
    qc.setQueryData(CLE_FICHES, { pages: [{ items: [], total: 0, nextOffset: null }], pageParams: [0] });
  if (etat === 'erreur')
    qc.getQueryCache()
      .build(qc, { queryKey: CLE_FICHES })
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
            { initialEntries: ['/pilotage/actions?tvue=timeline'] },
            createElement(SessionProvider, {
              fallback: 'Session absente',
              children: createElement(Tasks, { smsi: SMSI, policy: businessDefaults(), onOpen: () => undefined }),
            }),
          ),
        ),
      ),
    ),
  );
}

const valeurs = (h: string) => [...h.matchAll(/<span class="taches-tuile__valeur">([^<]*)<\/span>/g)].map((m) => m[1]);

describe('plan d’actions (Verre) : ni zéro ni « aucune action » avant la lecture des fiches', () => {
  it('chargement : tuiles « — », frise remplacée par « Chargement des actions… », pas d’alerte « aucune action »', () => {
    const h = rendu('verre', 'chargement');
    expect(valeurs(h).length).toBeGreaterThan(0);
    for (const v of valeurs(h)) expect(v).toBe('—');
    expect(h).toContain('Chargement des actions…');
    expect(h).not.toContain('Aucune action dans cette période et ces filtres.');
    expect(h).not.toContain('Aucune action ouverte dans ces filtres.');
  });

  it('erreur : tuiles « — », l’alerte d’erreur dit le problème, ni frise vide ni « aucune action »', () => {
    const h = rendu('verre', 'erreur');
    for (const v of valeurs(h)) expect(v).toBe('—');
    expect(h).toContain('Erreur interne du serveur.');
    expect(h).not.toContain('Chargement des actions…');
    expect(h).not.toContain('Aucune action dans cette période et ces filtres.');
    expect(h).not.toContain('Aucune action ouverte dans ces filtres.');
  });

  it('fiches lues et aucune action : les tuiles comptent zéro et la liste vide le dit', () => {
    const h = rendu('verre', 'vide');
    expect(valeurs(h)).toContain('0');
    expect(h).not.toContain('—</span>');
    expect(h).toContain('Aucune action dans cette période et ces filtres.');
  });

  it('autre style, fiches pas encore lues : pas d’alerte « aucune action » non plus', () => {
    expect(rendu('sage', 'chargement')).not.toContain('Aucune action dans cette période et ces filtres.');
    expect(rendu('sage', 'vide')).toContain('Aucune action dans cette période et ces filtres.');
  });
});
