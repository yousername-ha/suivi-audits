/* « Moins de texte, moins de vide » (décision du RSSI du 02/12/2026, « couper franchement », style « Verre ») : les
   explications d'écran deviennent une aide « ? » (APropos, data-aide) et l'état d'un connecteur tient sur une ligne, détail
   au clic. Hors du style « Verre », le rendu ne change pas. Rien n'est retiré : le texte et le lien restent dans la page. */
import { readFileSync } from 'node:fs';
import { MantineProvider } from '@mantine/core';
import type { MeOut } from '@suivi/shared';
import { APropos } from '@suivi/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Explication, TitreExplique } from '../src/components/Explication';
import { EtatIntegration } from '../src/integrations/EtatIntegration';
import { ME_KEY, SessionProvider } from '../src/session';

function client(style: 'verre' | 'sage') {
  const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  qc.setQueryData(ME_KEY, {
    stage: 'ok',
    permissions: [],
    preferences: null,
    appearance: { theme: 'sombre', densite: 'normale', style, fenetres: 'sobres' },
  } as unknown as MeOut);
  return qc;
}
const rendu = (e: ReactElement, style: 'verre' | 'sage') =>
  renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: client(style) },
      createElement(
        MantineProvider,
        null,
        createElement(MemoryRouter, null, createElement(SessionProvider, { fallback: 'Session absente', children: e })),
      ),
    ),
  );
const connecteur = {
  integrationId: '00000000-0000-4000-8000-000000000001',
  nom: 'Tenable fictif',
  actif: true,
  derniere: {
    id: '00000000-0000-4000-8000-0000000000e1',
    etat: 'recu',
    origine: 'planifie',
    demandeLe: '2026-12-02T13:22:00.000Z',
    termineLe: '2026-12-02T13:23:00.000Z',
    bilan: null,
    erreur: null,
  },
  frequenceHeures: 24,
  prochaineSynchronisation: null,
};
const etat = () =>
  createElement(EtatIntegration, {
    type: 'Outil fictif',
    connecteurs: [connecteur] as never,
    peutConfigurer: true,
    qualifier: () => ({ libelle: 'Actif', etat: 'succes' as const }),
  });

describe('aide discrète du style « Verre »', () => {
  it('APropos : aide par défaut (data-aide), contenu replié de fiche avec `section`', () => {
    expect(renderToStaticMarkup(createElement(APropos, null, 'Texte fictif'))).toContain(
      '<details class="a-propos" data-aide="">',
    );
    expect(renderToStaticMarkup(createElement(APropos, { section: true, children: 'Liens' }))).toMatch(
      /^<details class="a-propos"><summary>/,
    );
  });

  it('Explication et TitreExplique : paragraphe hors du style « Verre », aide « ? » nommée sous ce style', () => {
    const para = createElement(Explication, {
      libelle: 'À propos fictif',
      size: 'sm',
      children: 'Explication fictive.',
    });
    const sage = rendu(para, 'sage');
    expect(sage).toMatch(/<p[^>]*class="[^"]*mantine-Text-root[^"]*"[^>]*>Explication fictive\.<\/p>/);
    expect(sage).not.toContain('a-propos');
    const verre = rendu(para, 'verre');
    expect(verre).toContain('<details class="a-propos" data-aide=""><summary>À propos fictif</summary>');
    expect(verre).toContain('Explication fictive.');

    const titre = createElement(TitreExplique, {
      titre: createElement('h2', null, 'Bloc fictif'),
      libelle: 'À propos du bloc',
      children: 'Détail du bloc.',
    });
    expect(rendu(titre, 'sage')).toMatch(/<h2>Bloc fictif<\/h2><p[^>]*>Détail du bloc\.<\/p>$/);
    expect(rendu(titre, 'verre')).toMatch(
      /class="[^"]*titre-explique[^"]*"><h2>Bloc fictif<\/h2><details class="a-propos"/,
    );
  });

  it('état d’un connecteur : une ligne au style « Verre », détail et lien au clic ; rendu inchangé sinon', () => {
    const sage = rendu(etat(), 'sage');
    expect(sage).not.toContain('etat-connecteur');
    expect(sage).toContain('Dernière synchronisation');
    expect(sage).toContain('Configurer l’intégration');
    const verre = rendu(etat(), 'verre');
    expect(verre).toMatch(/<details class="etat-connecteur"><summary>/);
    expect(verre).toContain('synchronisé le <span class="horodatage">');
    // Le détail et l'action restent dans la page, sous le résumé.
    expect(verre).toMatch(
      /<div class="etat-connecteur__detail">[\s\S]*Dernière synchronisation[\s\S]*Configurer l’intégration/,
    );
    expect(verre.match(/Configurer l’intégration/g)).toHaveLength(1);
  });

  it('verre.css : icône « ? » décorative (le libellé reste le nom accessible), bulle posée par-dessus la page', () => {
    const css = readFileSync(new URL('../../../packages/ui/src/verre.css', import.meta.url), 'utf8').replace(
      /\s+/g,
      ' ',
    );
    expect(css).toContain("html[data-style='verre'] .a-propos[data-aide] > summary::before { content: '?' / '';");
    expect(css).toMatch(
      /\.a-propos\[data-aide\] > summary, html\[data-style='verre'\] \.app-main \.a-propos\[data-aide\] > summary \{[^}]*font-size: 0;/,
    );
    expect(css).toMatch(/:is\(\.a-propos__texte, \.etat-connecteur__detail\)[^{]*\{[^}]*position: absolute;/);
  });
});
