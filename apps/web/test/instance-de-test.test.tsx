/* Instance de test (ADR 0065, addendum du 15/12/2026) : le panneau « Instance de test » n'apparaît qu'en recette locale
   (état lu sur le serveur) et pour le droit d'administrer la plateforme ; il propose les deux boutons. La confirmation de
   « Tout effacer » exige la phrase recopiée (ConfirmDialog). Rendu statique sans réseau. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Action, InstanceDeTestEtat, Module } from '@suivi/shared';
import {
  CLE_INSTANCE_DE_TEST,
  InstanceDeTestPanel,
  panneauInstanceDeTestVisible,
} from '../src/components/InstanceDeTest';

const permissions = new Set<string>();
vi.mock('../src/session', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useCan: () => (m: Module, a: Action) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => {
  permissions.clear();
  permissions.add('administration:administrer');
});

const etat = (active: boolean): InstanceDeTestEtat => ({ active, compte: 'recette', phrase: 'TOUT EFFACER' });
const html = (e: InstanceDeTestEtat | undefined) => {
  const client = new QueryClient();
  if (e) client.setQueryData(CLE_INSTANCE_DE_TEST, e);
  const n: ReactNode = <InstanceDeTestPanel />;
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(MantineProvider, null, createElement(MemoryRouter, null, n)),
    ),
  );
};

describe('panneau « Instance de test »', () => {
  it('visible seulement en recette locale et pour qui administre la plateforme', () => {
    expect(panneauInstanceDeTestVisible(etat(true), true)).toBe(true);
    expect(panneauInstanceDeTestVisible(etat(false), true)).toBe(false);
    expect(panneauInstanceDeTestVisible(etat(true), false)).toBe(false);
    expect(panneauInstanceDeTestVisible(undefined, true)).toBe(false);
  });
  it('recette locale : titre, compte de recette et les deux boutons', () => {
    const h = html(etat(true));
    expect(h).toContain('Instance de test');
    expect(h).toContain('Charger les données de test');
    expect(h).toContain('Tout effacer…');
    expect(h).toContain('« recette »');
  });
  it('hors recette locale, sans état lu ou sans droit : rien n’est affiché', () => {
    const vide = (h: string) => {
      expect(h).not.toContain('Instance de test');
      expect(h).not.toContain('Charger les données de test');
      expect(h).not.toContain('Tout effacer');
    };
    vide(html(etat(false)));
    vide(html(undefined));
    permissions.clear();
    vide(html(etat(true)));
  });
  it('placé en tête de la Configuration système ; aucun style en ligne', () => {
    const admin = readFileSync(new URL('../src/pages/Administration.tsx', import.meta.url), 'utf8');
    expect(admin).toContain("{cote === 'systeme' && <InstanceDeTestPanel />}");
    const source = readFileSync(new URL('../src/components/InstanceDeTest.tsx', import.meta.url), 'utf8');
    expect(source).not.toMatch(/style=\{/);
    // « Tout effacer » passe par la fenêtre de confirmation avec phrase à recopier.
    expect(source).toMatch(/<ConfirmDialog[\s\S]*phrase=\{etat\.phrase\}/);
    // La fenêtre de confirmation de la charte n'active son bouton qu'une fois la phrase recopiée exactement.
    const charte = readFileSync(new URL('../../../packages/ui/src/components.tsx', import.meta.url), 'utf8');
    expect(charte).toContain('disabled={phrase !== undefined && saisie !== phrase}');
  });
});
