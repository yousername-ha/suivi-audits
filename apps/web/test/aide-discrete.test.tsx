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
import { AideDePage, Explication, TitreAide, TitreExplique } from '../src/components/Explication';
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
/** Rendu sans les balises <style> que Mantine ajoute au rendu serveur. */
const net = (html: string) =>
  html.slice(html.lastIndexOf('</style>') < 0 ? 0 : html.lastIndexOf('</style>') + '</style>'.length);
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

  it('TitreAide : l’aide « ? » à droite du titre sous le style « Verre », rendu inchangé sinon', () => {
    const titre = createElement(TitreAide, {
      titre: createElement('h2', null, 'Section fictive'),
      children: 'Aide fictive.',
    });
    // Autres styles : le titre, puis l'aide repliée (APropos), exactement comme avant.
    expect(net(rendu(titre, 'sage'))).toBe(
      '<h2>Section fictive</h2><details class="a-propos" data-aide=""><summary>À propos de cette page</summary><div class="a-propos__texte">Aide fictive.</div></details>',
    );
    expect(net(rendu(titre, 'verre'))).toMatch(
      /class="[^"]*titre-explique[^"]*"><h2>Section fictive<\/h2><details class="a-propos" data-aide=""><summary>À propos de cette page<\/summary>/,
    );
  });

  it('AideDePage : l’aide rejoint l’en-tête de la page sous le style « Verre » ; rendu inchangé sinon', () => {
    const aide = createElement(AideDePage, { libelle: 'À propos fictif', children: 'Texte fictif.' });
    const sage = net(rendu(aide, 'sage'));
    expect(sage).toBe(
      '<details class="a-propos" data-aide=""><summary>À propos fictif</summary><div class="a-propos__texte">Texte fictif.</div></details>',
    );
    // Avant la mise en place (rendu serveur, page sans en-tête) : l'aide reste à sa place, précédée d'un repère masqué
    // qui sert à trouver l'en-tête de la page ; rien n'est perdu.
    const verre = net(rendu(aide, 'verre'));
    expect(verre).toBe(`<span hidden=""></span>${sage}`);
    // Explication avec enTete : paragraphe hors « Verre », aide de page sous ce style.
    const para = createElement(Explication, { libelle: 'À propos fictif', enTete: true, children: 'Texte fictif.' });
    expect(net(rendu(para, 'sage'))).toMatch(/^<p[^>]*>Texte fictif\.<\/p>$/);
    expect(net(rendu(para, 'verre'))).toBe(verre);
  });

  it('inventaire : plus aucune aide de page seule sur sa ligne dans les écrans repris', () => {
    const source = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
    // Aides de page sans titre propre : dans l'en-tête de la page sous le style « Verre ».
    for (const f of [
      'pilotage/Perimetres.tsx',
      'pilotage/FournisseursPerimetre.tsx',
      'pilotage/FournisseursStudio.tsx',
      'grc/Publication.tsx',
      'grc/Imports.tsx',
      'parcours-iso/ParcoursIso.tsx',
      'veille-reglementaire/VeilleReglementaire.tsx',
      'pages/Exports.tsx',
    ]) {
      expect(source(f), f).toContain('<AideDePage');
      expect(source(f), f).not.toMatch(/<APropos\b/);
    }
    // Aides de section : à droite de leur titre.
    for (const f of ['dda/Dda.tsx', 'incidents/Incidents.tsx']) {
      expect(source(f), f).toContain('<TitreAide');
      expect(source(f), f).not.toMatch(/<APropos\b/);
    }
    expect(source('pilotage/Plans.tsx')).toMatch(/<TitreAide[\s\S]*<AideDePage/);
    expect(source('pilotage/ObjectifsProcessus.tsx')).toMatch(/<Explication [^>]*enTete>/);
    // Fiche d'une faille : la mention sur la priorité devient l'aide de la pastille (style « Verre »).
    expect(source('vulnerabilites/FicheFaille.tsx')).toMatch(
      /<TitreAide titre=\{titre\} libelle="À propos de la priorité">/,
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
