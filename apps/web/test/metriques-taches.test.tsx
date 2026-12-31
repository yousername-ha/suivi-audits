/* Métriques des tâches récurrentes (ADR 0123) : formulaire de validation, choix proposés, essai d'une formule. Données
   fictives, rendu statique. */
import { MantineProvider } from '@mantine/core';
import type { MetriqueAttendue, MetriqueDto } from '@suivi/shared';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { choixMetriques } from '../src/grc/MetriquesSerie';
import { essayerFormule } from '../src/pilotage/FormuleIndicateur';
import { erreurMetrique, MetriquesValidation } from '../src/registres/Validation';

const rendu = (metriques: MetriqueAttendue[]) =>
  renderToStaticMarkup(
    createElement(
      MantineProvider,
      null,
      createElement(MetriquesValidation, { metriques, valeurs: {}, onChange: () => undefined }),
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
});

describe('métriques des tâches récurrentes', () => {
  it('un champ par métrique, avec son unité et la dernière valeur, sans cible', () => {
    const h = rendu([
      { id: 'a', nom: 'Taux', unite: '%', precedents: [{ valeur: 97.5, date: '2026-11-30' }] },
      { id: 'b', nom: 'Exploitables', unite: '', precedents: [] },
    ]);
    expect(h.match(/<input/g)).toHaveLength(2);
    expect(h).toContain('Taux (%)');
    expect(h).toContain('Dernière valeur : 97,5\u00a0% le 30/11/2026');
    expect(h).toContain('Premier relevé');
    expect(h).not.toMatch(/cible/i);
    expect(rendu([])).not.toContain('<input');
    expect(erreurMetrique({ unite: '%' }, '97 %')).toBeUndefined();
    expect(erreurMetrique({ unite: '' }, 'douze')).toMatch(/nombre/);
  });

  it('propose les métriques du périmètre et garde visible une métrique supprimée', () => {
    expect(choixMetriques([{ id: 'a', nom: 'Taux', unite: '%' }], ['a', 'z'])).toEqual([
      { value: 'a', label: 'Taux (%)' },
      { value: 'z', label: 'Métrique supprimée' },
    ]);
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
