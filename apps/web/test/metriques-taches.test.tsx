/* Métriques des tâches récurrentes (ADR 0123) : formulaire de validation, choix proposés, essai d'une formule. Données
   fictives, rendu statique. */
import { MantineProvider } from '@mantine/core';
import type { MetriqueAttendue, MetriqueDto } from '@suivi/shared';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { lireNouvelle, proposer } from '../src/grc/MetriquesSerie';
import { essayerFormule } from '../src/pilotage/FormuleIndicateur';
import { nomDeCopie } from '../src/pilotage/Metriques';
import { apercuIndicateurs } from '../src/registres/IndicateursAlimentes';
import { erreurMetrique, TuilesMetriques } from '../src/registres/TuilesMetriques';

const rendu = (metriques: MetriqueAttendue[], valeurs: Record<string, string> = {}) =>
  renderToStaticMarkup(
    createElement(
      MantineProvider,
      null,
      createElement(TuilesMetriques, {
        smsi: 's',
        metriques,
        dueAt: '2026-12-01T08:00:00Z',
        valeurs,
        onChange: () => undefined,
      }),
    ),
  );
const dto = (id: string, nom: string, unite: string, dernier: MetriqueDto['dernier']): MetriqueDto => ({
  id,
  nom,
  unite,
  dernier,
  releves: dernier ? 1 : 0,
  taches: [],
  indicateurs: [],
  cible: null,
});

describe('métriques des tâches récurrentes', () => {
  const taux: MetriqueAttendue = {
    id: 'a',
    nom: 'Taux',
    unite: '%',
    precedents: [
      { valeur: 94, date: '2026-10-01' },
      { valeur: 97.5, date: '2026-11-01' },
    ],
    cible: { dir: '≥', target: 95, ciblesPassees: [] },
  };
  it('une tuile par métrique : dernière valeur, cible, puis écart avec la saisie', () => {
    const h = rendu([taux, { id: 'b', nom: 'Exploitables', unite: '', precedents: [], cible: null }]);
    expect(h.match(/<input/g)).toHaveLength(2);
    expect(h).toContain('aria-label="Taux (%)"');
    expect(h).toContain('97,5\u00a0% le 01/11/2026');
    expect(h).toContain('Cible : au moins 95\u00a0%');
    expect(h).toContain('Premier relevé');
    expect(h).toContain('0 sur 2');
    expect(h.match(/<svg/g)).toHaveLength(1);
    const saisi = rendu([taux], { a: '92' });
    expect(saisi).toContain('▼ −5,5');
    expect(saisi).toContain('1er décembre 2026 : 92\u00a0% (hors cible)');
    expect(rendu([taux], { a: 'douze' })).toMatch(/role="alert">Un nombre est attendu/);
    expect(rendu([])).not.toContain('<input');
    expect(erreurMetrique({ unite: '%' }, '97 %')).toBeUndefined();
    expect(erreurMetrique({ unite: '' }, 'douze')).toMatch(/nombre/);
  });

  it('étiquettes : propose les métriques non associées, ou crée la métrique avec son unité', () => {
    const l = [
      { id: 'a', nom: 'Taux de réussite', unite: '%' },
      { id: 'b', nom: 'Critiques', unite: '' },
    ];
    expect(proposer(l, ['b'], '').choix.map((m) => m.id)).toEqual(['a']);
    expect(proposer(l, [], 'REUSSITE')).toEqual({ choix: [l[0]], creation: { nom: 'REUSSITE', unite: '' } });
    // Déjà connue, avec ou sans son unité : pas de doublon.
    for (const s of ['critiques', 'Taux de réussite (%)', '  ']) expect(proposer(l, [], s).creation, s).toBeNull();
    expect(lireNouvelle('Postes à jour (%)')).toEqual({ nom: 'Postes à jour', unite: '%' });
    expect(lireNouvelle('Postes (site 2)')).toEqual({ nom: 'Postes (site 2)', unite: '' });
    expect(nomDeCopie('Critiques', l)).toBe('Critiques (copie)');
    expect(nomDeCopie('Critiques', [...l, { id: 'c', nom: 'critiques (copie)', unite: '' }])).toBe(
      'Critiques (copie 2)',
    );
  });

  it('aperçu des indicateurs alimentés : la valeur suit la saisie, une donnée manquante garde l’ancienne', () => {
    const ind = {
      id: 'IND1',
      name: 'Part',
      formule: '{a} / {b} * 100',
      unite: '%',
      dir: '≤',
      target: 8,
      values: [
        { date: '2026-11-01', v: 9 },
        { date: '2026-12-01', v: 1 },
      ],
    };
    const lire = (v: [string, number][]) =>
      apercuIndicateurs([ind, { id: 'IND2' }], [{ id: 'a' }], new Map(v), '2026-12-01');
    expect(lire([['a', 4]])).toEqual([
      { id: 'IND1', nom: 'Part', cible: 'au plus 8\u00a0%', avant: '9\u00a0%', apres: null, etat: 'ko' },
    ]);
    expect(
      lire([
        ['a', 4],
        ['b', 100],
      ])[0],
    ).toMatchObject({ apres: '4\u00a0%', etat: 'ok' });
    expect(apercuIndicateurs([ind], [{ id: 'z' }], new Map(), '2026-12-01')).toEqual([]);
  });

  it('essaie une formule sur les derniers relevés d’une même échéance', () => {
    const m = [
      dto('a', 'Exploitables', '', { valeur: 40, date: '2026-11-01' }),
      dto('b', 'Total', '', { valeur: 500, date: '2026-11-01' }),
      dto('c', 'Délai', 'jours', { valeur: 3, date: '2026-10-01' }),
    ];
    expect(essayerFormule('[Exploitables] / [Total] * 100', m)).toEqual({
      formule: '{a} / {b} * 100',
      erreur: '',
      unite: '%',
      alertes: [],
      resultat: { valeur: 8, date: '2026-11-01' },
    });
    const mixte = essayerFormule('[Total] + [Délai]', m);
    expect(mixte.resultat).toBeNull();
    expect(mixte.alertes).toHaveLength(1);
    expect(essayerFormule('[Inconnue]', m).erreur).toMatch(/Inconnue/);
    expect(essayerFormule('  ', m)).toMatchObject({ formule: '', erreur: '' });
  });
});
