/* Logo des fournisseurs en style « Verre » (ADR 0119 ; demande du RSSI du 12/12/2026) : contrôle avant envoi (PNG ou JPEG,
   256 Ko au plus, mêmes messages que le serveur), logo à la place des initiales sur les cartes et dans le titre de la
   fiche (une seule requête de liste, aucune image demandée sans logo), commandes selon les droits (modifier : déposer ou
   remplacer ; supprimer : retirer), styles sage et clair inchangés. Données fictives, rendu statique sans réseau. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LOGO_OCTETS_MAX,
  LOGO_REFUS_FORMAT,
  LOGO_REFUS_TAILLE,
  type Action,
  type LogosFournisseursReponse,
  type Module,
} from '@suivi/shared';
import { TitreFicheVerre } from '../src/pilotage/FicheFournisseurVerre';
import { FournisseursStudio, type FournisseursStudioProps } from '../src/pilotage/FournisseursStudio';
import { ListeFournisseursVerre } from '../src/pilotage/FournisseursVerre';
import { CLE_LOGOS_FOURNISSEURS, LogoFicheVerre, PastilleFournisseur } from '../src/pilotage/LogoFournisseur';
import type { Fournisseur } from '../src/pilotage/fournisseurs-types';
import { libelleDepotLogo, refusLogo } from '../src/pilotage/fournisseurs-verre';

const permissions = new Set<string>();
vi.mock('../src/session', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useCan: () => (m: Module, a: Action) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => {
  permissions.clear();
  permissions.add('fournisseurs:lire');
});

const LOGOS: LogosFournisseursReponse = [
  { fournisseurId: 'SUP-001', type: 'image/png', taille: 70, version: 2, misAJourLe: '2026-12-12T09:00:00.000Z' },
];
/** Rendu avec la liste des logos déjà en cache (aucune requête). */
const html = (n: ReactNode, logos: LogosFournisseursReponse = LOGOS) => {
  const client = new QueryClient();
  client.setQueryData(CLE_LOGOS_FOURNISSEURS, logos);
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false, children: n }),
    ),
  );
};
const URL_LOGO = `/api/suppliers/SUP-001/logo?v=2-${Date.parse('2026-12-12T09:00:00.000Z')}`;

const fournisseur = (p: Partial<Fournisseur> = {}): Fournisseur => ({
  id: 'SUP-001',
  name: 'Éditeur fictif',
  saas: true,
  rattachement: '',
  contact: '',
  notes: '',
  sso: 'Oui',
  mfa: 'Oui',
  bastion: '',
  critical: '',
  hds: '',
  certs: [],
  controls: [],
  certificateState: ['', ''] as unknown as Fournisseur['certificateState'],
  controlSummary: { enRetard: 0, aRealiser: 0, nonConformes: 0, total: 0, prochain: null },
  current: null,
  toReview: false,
  scopes: [],
  criteria: [],
  ...p,
});
const a = fournisseur();
const b = fournisseur({ id: 'SUP-002', name: 'Hébergeur fictif' });

describe('contrôle avant envoi', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  it('accepte PNG et JPEG jusqu’à 256 Ko', () => {
    expect(refusLogo(png.length, png)).toBeNull();
    expect(refusLogo(LOGO_OCTETS_MAX, jpeg)).toBeNull();
  });
  it('refuse un fichier trop lourd, puis tout autre format (SVG, GIF, vide), avec les messages du serveur', () => {
    expect(refusLogo(LOGO_OCTETS_MAX + 1, png)).toBe(LOGO_REFUS_TAILLE);
    expect(LOGO_REFUS_TAILLE).toBe('Logo refusé : 256 Ko au plus.');
    for (const debut of [
      new TextEncoder().encode('<svg xmlns="x"/>'),
      new TextEncoder().encode('GIF89a'),
      new Uint8Array(),
    ])
      expect(refusLogo(debut.length, debut)).toBe(LOGO_REFUS_FORMAT);
    expect(LOGO_REFUS_FORMAT).toBe('Logo refusé : seules les images PNG et JPEG sont acceptées.');
  });
  it('info-bulle du carré : « Déposer un logo », ou « Remplacer le logo » s’il en existe un', () => {
    expect(libelleDepotLogo(false)).toBe('Déposer un logo');
    expect(libelleDepotLogo(true)).toBe('Remplacer le logo');
  });
});

describe('logo près du nom', () => {
  it('pastille : le logo s’il existe (décoratif), sinon les initiales', () => {
    const avec = html(<PastilleFournisseur id="SUP-001" nom="Éditeur fictif" />);
    expect(avec).toContain(`<img class="fsv-logo" src="${URL_LOGO.replace(/&/g, '&amp;')}" alt=""/>`);
    expect(avec).not.toContain('fsv-initiales');
    const sans = html(<PastilleFournisseur id="SUP-002" nom="Hébergeur fictif" />);
    expect(sans).not.toContain('<img');
    expect(sans).toContain('fsv-initiales');
    expect(sans).toContain('>HF<');
  });
  it('cartes de la liste : une image pour le seul fournisseur qui a un logo', () => {
    const h = html(
      <ListeFournisseursVerre
        affiches={[a, b]}
        modifier={false}
        recherche=""
        aujourdhui="2026-12-12"
        onFiche={() => undefined}
        onEvaluer={() => undefined}
        onHistorique={() => undefined}
        onPerimetres={() => undefined}
        onRaci={() => undefined}
        cellule={() => null}
      />,
    );
    expect(h.match(/<img /g)).toHaveLength(1);
    expect(h).toContain('/api/suppliers/SUP-001/logo?v=');
    expect(h).not.toContain('/api/suppliers/SUP-002/logo');
    expect(h.match(/fsv-initiales/g)).toHaveLength(1);
  });
  it('titre de la fiche : grand logo, nom lu par les lecteurs d’écran', () => {
    const h = html(<TitreFicheVerre nom="Éditeur fictif" id="SUP-001" />);
    expect(h).toContain('class="fsv-logo fsv-logo--grand"');
    expect(h).toContain('Fiche de ');
    expect(h).toContain('Éditeur fictif');
    expect(html(<TitreFicheVerre nom="Éditeur fictif" id="SUP-001" />, [])).toContain('fsv-initiales--grand');
  });
  it('hors du style « Verre », le registre ne montre aucun logo', () => {
    const props: FournisseursStudioProps = {
      tous: [a],
      affiches: [a],
      chargement: false,
      disponible: true,
      modifier: true,
      recherche: '',
      filtre: 'all',
      type: 'all',
      situations: [{ value: 'all', label: 'Tous' }],
      mfa: { oui: 1, saas: 1, pct: 100 },
      sso: { oui: 1, saas: 1, pct: 100 },
      onRecherche: () => undefined,
      onFiltre: () => undefined,
      onType: () => undefined,
      onCreer: () => undefined,
      onFiche: () => undefined,
      onEvaluer: () => undefined,
      onHistorique: () => undefined,
      onPerimetres: () => undefined,
      cellule: (x, champ) => x[champ],
    };
    const h = html(<FournisseursStudio {...props} />);
    expect(h).toContain('fs-table');
    expect(h).not.toContain('fsv-logo');
    expect(h).not.toContain('/logo');
  });
});

describe('logo cliquable en tête de la fiche (demande du RSSI du 12/12/2026)', () => {
  // Feuille de style injectée par MantineProvider retirée : seul le rendu du logo compte.
  const logo = (id = 'SUP-001') => html(<LogoFicheVerre fournisseurId={id} nom="Éditeur fictif" />);
  it('lecture seule : le carré seul, sans bouton, sans crayon ni retrait', () => {
    for (const h of [logo(), logo('SUP-002')]) {
      expect(h).not.toContain('<button');
      expect(h).not.toContain('fsv-logo-bouton');
      expect(h).not.toContain('Retirer le logo');
      expect(h).not.toContain('type="file"');
    }
    expect(logo()).toContain('class="fsv-logo fsv-logo--grand"');
    expect(logo('SUP-002')).toContain('fsv-initiales--grand');
  });
  it('droit de modifier : le carré est le bouton, avec un crayon ; pas de retrait sans « supprimer »', () => {
    permissions.add('fournisseurs:modifier');
    for (const [id, carre] of [
      ['SUP-001', 'class="fsv-logo fsv-logo--grand"'],
      ['SUP-002', 'fsv-initiales--grand'],
    ] as const) {
      const h = logo(id);
      expect(h).toContain('aria-label="Modifier le logo de Éditeur fictif"');
      expect(h).toMatch(/<button type="button" class="fsv-logo-bouton"/);
      expect(h).toContain('fsv-logo-bouton__crayon');
      expect(h).toContain(carre);
      expect(h).toContain('accept="image/png,image/jpeg"');
      expect(h).not.toContain('Retirer le logo');
      // Le carré est dans le bouton : aucun autre bouton texte « Déposer » ou « Remplacer ».
      expect(h).not.toContain('>Déposer un logo<');
      expect(h).not.toContain('>Remplacer le logo<');
    }
  });
  it('droit de supprimer : petite croix « Retirer le logo » seulement quand il y en a un', () => {
    permissions.add('fournisseurs:modifier');
    permissions.add('fournisseurs:supprimer');
    expect(logo()).toContain('aria-label="Retirer le logo de Éditeur fictif"');
    expect(logo('SUP-002')).not.toContain('Retirer le logo');
    permissions.delete('fournisseurs:modifier');
    const seul = logo();
    expect(seul).toContain('aria-label="Retirer le logo de Éditeur fictif"');
    expect(seul).not.toContain('Modifier le logo');
  });
  it('titre de la fiche : le logo modifiable précède le nom', () => {
    permissions.add('fournisseurs:modifier');
    const h = html(<TitreFicheVerre nom="Éditeur fictif" id="SUP-001" />);
    expect(h.indexOf('Modifier le logo de Éditeur fictif')).toBeLessThan(h.indexOf('Fiche de '));
  });
});
