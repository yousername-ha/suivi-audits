/* États de lecture en style « Verre » (report des lots 2 et 3 du 06/12/2026 dans la refonte Verre) : les vues propres au
   Verre (Veille réglementaire, Documents et liens) suivent la même règle que les autres styles : une seule alerte par
   écran, avec « Réessayer », un indicateur pendant la lecture, ni « jamais » ni invitation à choisir tant que rien n'est
   lu. Rendu statique, données fictives, sans réseau (cache prérempli ; une requête en erreur y reste en erreur). */
import { MantineProvider } from '@mantine/core';
import type { MeOut } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../src/api';
import { DocumentsPage } from '../src/pages/Documents';
import { BusinessRegistry } from '../src/pilotage/Registry';
import { ME_KEY, SessionProvider } from '../src/session';
import { VeilleReglementairePage } from '../src/veille-reglementaire/VeilleReglementaire';

const SMSI = '00000000-0000-4000-8000-0000000000ee';
const PANNE = new ApiError(500, 'Erreur interne du serveur.', null);
const decode = (h: string) =>
  h
    .replace(/&#x27;/g, '’')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"');
const compter = (h: string, motif: RegExp) => (h.match(motif) ?? []).length;
const alertes = (h: string) => compter(h, /role="alert"/g);
const reessayer = (h: string) => compter(h, />Réessayer</g);

type Cache = { cle: readonly unknown[]; etat: 'erreur' | unknown }[];

function rendre(element: ReactElement, permissions: string[], cache: Cache = [], url = '/') {
  const qc = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false, retryOnMount: false } },
  });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions,
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style: 'verre', fenetres: 'sobres' },
  } as unknown as MeOut);
  for (const { cle, etat } of cache) {
    if (etat === 'erreur')
      qc.getQueryCache().build(qc, { queryKey: cle }).setState({ status: 'error', error: PANNE, fetchStatus: 'idle' });
    else qc.setQueryData(cle, etat);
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
            { initialEntries: [url] },
            createElement(SessionProvider, { fallback: 'Session absente', children: element }),
          ),
        ),
      ),
    ),
  );
}

describe('style « Verre » : états de lecture', () => {
  it('Veille réglementaire : trois lectures en échec, une seule alerte ; ni « jamais » ni invitation à choisir', () => {
    const droits = ['veille_reglementaire:lire'];
    const chargement = rendre(createElement(VeilleReglementairePage), droits);
    expect(chargement).toContain('vr-verre__liste'); // vue propre au style « Verre »
    expect(chargement).toContain('Chargement des publications…');
    expect(chargement).not.toContain('jamais');
    expect(chargement).not.toContain('Choisissez une publication');
    expect(alertes(chargement)).toBe(0);
    const erreur = rendre(createElement(VeilleReglementairePage), droits, [
      { cle: ['veille-reglementaire', 'synthese'], etat: 'erreur' },
      {
        cle: ['veille-reglementaire', 'publications', { statut: '', domaine: '', source: '', q: '' }, 1],
        etat: 'erreur',
      },
      { cle: ['veille-reglementaire', 'sources'], etat: 'erreur' },
    ]);
    expect(alertes(erreur)).toBe(1);
    expect(reessayer(erreur)).toBe(1);
    expect(erreur).toContain('Les publications de la veille réglementaire n’ont pas pu être lues.');
    expect(erreur).toContain('L’état des sources n’a pas pu être lu.');
    expect(compter(erreur, /Erreur interne du serveur\./g)).toBe(1);
    expect(erreur).not.toContain('Chargement des publications');
    expect(erreur).not.toContain('Choisissez une publication');
  });
  it('Documents : indicateur pendant la lecture, puis une alerte formulée pour la personne avec « Réessayer »', () => {
    const page = (cache: Cache) => rendre(createElement(DocumentsPage), ['documents:lire'], cache, '/documents');
    const chargement = page([]);
    expect(chargement).toContain('docv-liste'); // vue propre au style « Verre »
    expect(chargement).toContain('Chargement des documents…');
    expect(chargement).not.toContain('Choisissez un document');
    expect(alertes(chargement)).toBe(0);
    const CLE = ['documents', new URLSearchParams({ tri: 'modifie', ordre: 'desc', trash: '0' }).toString()];
    const erreur = page([{ cle: CLE, etat: 'erreur' }]);
    expect(alertes(erreur)).toBe(1);
    expect(reessayer(erreur)).toBe(1);
    expect(erreur).toContain('Les documents n’ont pas pu être lus.');
    expect(erreur).not.toContain('Chargement des documents');
    expect(erreur).not.toContain('Choisissez un document');
  });
  it('registre du Pilotage : ni compteur pendant la lecture, « 0 constat » une fois lu', () => {
    const registre = createElement(BusinessRegistry, {
      smsi: SMSI,
      kind: 'nonconformity',
      onOpen: () => undefined,
      onCreate: () => undefined,
      onDecision: () => undefined,
    });
    const droits = ['ecarts:lire', 'pilotage:lire'];
    const chargement = rendre(registre, droits);
    expect(chargement).toContain('Chargement des constats…');
    expect(chargement).not.toMatch(/\d+ constats?\b/);
    const lu = rendre(registre, droits, [
      {
        cle: ['grc', SMSI, 'business-register', 'nonconformity', ''],
        etat: { pages: [{ items: [], total: 0, nextOffset: null }], pageParams: [0] },
      },
    ]);
    expect(lu).toContain('>0 constat<');
    expect(lu).not.toContain('role="status"');
  });
});
