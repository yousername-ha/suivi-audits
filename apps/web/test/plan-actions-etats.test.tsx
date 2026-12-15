/* Plan d'actions : états de chargement et d'erreur (finition du 06/12/2026, décision du RSSI). Tant que la
   source de la vue affichée n'est pas lue, ou si sa lecture échoue, la synthèse montre « — » (jamais un zéro qui ne vient
   pas des fiches) et l'alerte « Aucune action dans cette période et ces filtres » n'apparaît pas ; une fois les fiches lues,
   la liste vide le dit et la synthèse compte zéro. Rendu statique, données fictives, sans réseau (cache prérempli). */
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
const MOIS = '2026-12';
// Fiches chargées (liste, Kanban, Timeline) et fenêtre du mois (calendrier, planning, tableau de bord).
const CLE_FICHES = ['grc', SMSI, 'tasks-all', '', null, null];
const CLE_MOIS = ['grc', SMSI, 'tasks', MOIS];
const AUCUNE = 'Aucune action dans cette période et ces filtres.';
const decode = (h: string) => h.replace(/&#x27;/g, '’').replace(/&amp;/g, '&');

type Etat = 'chargement' | 'erreur' | 'vide';

function rendu(vue: 'list' | 'timeline' | 'calendar', etat: Etat) {
  // retryOnMount coupé : une requête déjà en erreur dans le cache reste en erreur au rendu (sinon elle repart en chargement).
  const qc = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, retryOnMount: false } },
  });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: ['pilotage:lire', 'pilotage:modifier'],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style: 'verre', fenetres: 'sobres' },
  } as unknown as MeOut);
  // Les tuiles d'en-tête se calculent toujours sur les fiches chargées ; le calendrier lit en plus la fenêtre du mois.
  for (const cle of vue === 'calendar' ? [CLE_MOIS, CLE_FICHES] : [CLE_FICHES]) {
    if (etat === 'vide')
      qc.setQueryData(
        cle,
        cle === CLE_MOIS ? { items: [] } : { pages: [{ items: [], total: 0, nextOffset: null }], pageParams: [0] },
      );
    if (etat === 'erreur')
      qc.getQueryCache()
        .build(qc, { queryKey: cle })
        .setState({
          status: 'error',
          error: new ApiError(500, 'Erreur interne du serveur.', null),
          fetchStatus: 'idle',
        });
  }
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
            { initialEntries: [`/pilotage/actions?tvue=${vue}&tmois=${MOIS}`] },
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

// Tuiles d'en-tête du plan d'actions (TuilesRecurrences) : chiffre repéré par sa classe.
const valeurs = (h: string) => [...h.matchAll(/<span class="taches-tuile__valeur">([^<]*)<\/span>/g)].map((m) => m[1]);
const synthese = (h: string) => /<ul[^>]*class="taches-tuiles"[^>]*>/.exec(h)?.[0] ?? '';

describe('plan d’actions : ni zéro ni « aucune action » avant la lecture des fiches', () => {
  it('chargement : synthèse « — » et occupée, pas d’alerte « aucune action »', () => {
    for (const vue of ['list', 'timeline', 'calendar'] as const) {
      const h = rendu(vue, 'chargement');
      expect(valeurs(h).length, vue).toBe(4);
      for (const v of valeurs(h)) expect(v, vue).toBe('—');
      expect(synthese(h), vue).toContain('aria-busy="true"');
      expect(h, vue).toContain('data-indisponible="chargement"');
      expect(h, vue).not.toContain(AUCUNE);
    }
  });

  it('erreur : synthèse « — » sans occupation, l’alerte d’erreur dit le problème, pas d’alerte « aucune action »', () => {
    for (const vue of ['list', 'calendar'] as const) {
      const h = rendu(vue, 'erreur');
      expect(valeurs(h).length, vue).toBe(4);
      for (const v of valeurs(h)) expect(v, vue).toBe('—');
      expect(synthese(h), vue).not.toContain('aria-busy');
      expect(h, vue).toContain('data-indisponible="erreur"');
      expect(h, vue).toContain('Erreur interne du serveur.');
      expect(h, vue).not.toContain(AUCUNE);
    }
  });

  it('fiches lues et aucune action : la synthèse compte zéro et la liste vide le dit', () => {
    for (const vue of ['list', 'timeline', 'calendar'] as const) {
      const h = rendu(vue, 'vide');
      expect(valeurs(h), vue).toEqual(['0', '0', '0', '0']);
      expect(h, vue).not.toContain('—</span>');
      expect(h, vue).not.toContain('data-indisponible');
      expect(synthese(h), vue).not.toContain('aria-busy');
      expect(h, vue).toContain(AUCUNE);
    }
  });
});
