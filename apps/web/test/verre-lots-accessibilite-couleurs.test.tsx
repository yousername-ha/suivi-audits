/* Style « Verre », lots 1 et 2 du 06/12/2026 (critique Impeccable, décisions du RSSI) : titres des branches du parcours
   ISO écrits en casse de phrase et affichés en capitales par la règle de base de la classe .texte-capitales, décomptes nuls
   des dalles marqués pour être écrits en couleur neutre, légende de la frise juste dans toutes les teintes (« trait
   vertical », le trait d'aujourd'hui étant violet en Verre et sarcelle en Nuit). Données fictives, rendu statique. */
import { MantineProvider } from '@mantine/core';
import { businessDefaults, type GrcObject } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Pied } from '../src/components/tdb-verre';
import { PlanActionsVerre } from '../src/grc/PlanActionsVerre';
import { TITRES_BRANCHES } from '../src/parcours-iso/geometrie';

const html = (n: ReactNode) =>
  renderToStaticMarkup(createElement(MantineProvider, null, createElement(MemoryRouter, null, n)))
    .replace(/&#x27;/g, '’')
    .replace(/&amp;/g, '&');
const source = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

describe('parcours ISO : titres des branches en casse de phrase, capitales par la règle de base de la feuille commune', () => {
  it('casse de phrase dans le code, mêmes capitales qu’avant une fois transformées', () => {
    const noms = Object.values(TITRES_BRANCHES).map((t) => t.nom);
    expect(noms).toEqual(['Cadrer', 'Maîtriser', 'Évaluer & améliorer', 'Compléments HDS']);
    // text-transform: uppercase (classe commune .texte-capitales, hors du verre) redonne exactement les textes d'avant.
    expect(noms.map((n) => n.toLocaleUpperCase('fr'))).toEqual([
      'CADRER',
      'MAÎTRISER',
      'ÉVALUER & AMÉLIORER',
      'COMPLÉMENTS HDS',
    ]);
  });

  it('le nom de la branche porte la classe des capitales ; les lignes du sous-titre, non', () => {
    const arbre = source('parcours-iso/Arbre.tsx');
    expect(arbre).toContain('className="parcours-titre-branche__nom texte-capitales"');
    expect(arbre).not.toMatch(/parcours-titre-branche__ligne[^"]*texte-capitales/);
  });
});

describe('dalles « Verre » : un décompte nul est marqué pour la couleur neutre', () => {
  it('zéro : data-nul sur sa ligne ; nombre non nul, texte « — » ou taux : pas de marque, classes inchangées', () => {
    const h = html(
      <Pied
        chiffres={[
          { libelle: 'Critiques', valeur: 1, teinte: 'rouge' },
          { libelle: 'À apprécier', valeur: 0, teinte: 'violet' },
          { libelle: 'Revues échues', valeur: '—', teinte: 'ambre' },
          { libelle: 'HDS', valeur: '0 %', teinte: 'ambre' },
        ]}
      />,
    );
    expect(h).toContain('<div><dt>Critiques</dt><dd class="chiffres tdbv-t-rouge">1</dd></div>');
    expect(h).toContain('<div data-nul=""><dt>À apprécier</dt><dd class="chiffres tdbv-t-violet">0</dd></div>');
    expect(h).toContain('<div><dt>Revues échues</dt><dd class="chiffres tdbv-t-ambre">—</dd></div>');
    expect(h).toContain('<div><dt>HDS</dt><dd class="chiffres tdbv-t-ambre">0 %</dd></div>');
    expect(h.match(/data-nul/g)).toHaveLength(1);
  });

  it('légende du plan d’action : même marque sur les décomptes nuls', () => {
    const dalle = source('components/tdb-verre.tsx');
    expect(dalle).toContain("<div key={libelle} data-nul={valeur === 0 ? '' : undefined} data-temoin={temoin}>");
    expect(dalle).toContain("<div key={c.libelle} data-nul={c.valeur === 0 ? '' : undefined}>");
  });
});

describe('frises « Verre » : légende du trait d’aujourd’hui juste dans toutes les teintes', () => {
  const action = {
    id: 'a1',
    name: 'Action fictive',
    kind: 'action',
    createdAt: '2026-10-01T09:00:00Z',
    updatedAt: '2026-10-15T09:00:00Z',
    registreId: null,
    data: { status: 'todo', dueAt: '2026-12-26T09:00:00Z', startAt: null, priority: 'normal', ownerId: null },
  } as unknown as GrcObject;

  it('plan d’actions : « trait vertical : aujourd’hui », plus de couleur nommée', () => {
    const h = html(
      <PlanActionsVerre
        items={[action]}
        policy={businessDefaults()}
        onOpen={() => undefined}
        ownerOf={() => 'Non attribué'}
        closes={false}
        origineDe={() => null}
      />,
    );
    expect(h).toContain(' · triée par échéance · trait vertical : aujourd’hui');
    expect(h).not.toContain('trait violet');
  });

  it('tâches récurrentes : même libellé', () => {
    const occurrences = source('grc/TimelineOccurrences.tsx');
    expect(occurrences).toContain('suite=" · trait vertical : aujourd’hui"');
    expect(occurrences).not.toContain('trait violet');
  });
});
