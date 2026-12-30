/* Métriques des tâches récurrentes (ADR 0123) : formulaire de validation, lecture des nombres, choix proposés. Données
   fictives, rendu statique. */
import { MantineProvider } from '@mantine/core';
import { lireMetrique, type MetriqueAttendue } from '@suivi/shared';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { choixMetriques } from '../src/grc/MetriquesSerie';
import { erreurMetrique, MetriquesValidation } from '../src/registres/Validation';

const m = (p: Partial<MetriqueAttendue> = {}): MetriqueAttendue => ({
  id: 'IND1',
  nom: 'Vulnérabilités critiques',
  cible: '≤ 5',
  nombre: true,
  derniere: null,
  ...p,
});
const rendu = (metriques: MetriqueAttendue[]) =>
  renderToStaticMarkup(
    createElement(
      MantineProvider,
      null,
      createElement(MetriquesValidation, { metriques, valeurs: {}, onChange: () => undefined }),
    ),
  );

describe('métriques des tâches récurrentes', () => {
  it('un champ par métrique, avec la cible et la dernière valeur', () => {
    const h = rendu([
      m({ derniere: { valeur: '3', date: '2026-11-30' } }),
      m({ id: 'IND2', nom: 'Exploitables', cible: '' }),
    ]);
    expect(h.match(/<input/g)).toHaveLength(2);
    expect(h).toContain('Cible ≤ 5 · dernière valeur 3 le 30/11/2026');
    expect(h).toContain('Cible à définir · jamais mesurée');
    expect(rendu([])).not.toContain('<input');
  });

  it('lit les séparateurs de milliers et refuse un nombre suivi de texte', () => {
    const seuil = { dir: '≤', target: 10 };
    for (const s of ['1250', '1 250', '1\u202f250', '1\u00a0250'])
      expect(lireMetrique(seuil, s)).toEqual({ valeur: 1250 });
    expect(lireMetrique(seuil, '1 250 000')).toEqual({ valeur: 1250000 });
    expect(lireMetrique({ dir: '≥', target: 0.9 }, '95 %')).toEqual({ valeur: 0.95 });
    expect(lireMetrique({ dir: '=', target: 'Oui' }, 'oui')).toEqual({ valeur: 'Oui' });
    for (const s of ['12 failles', '1 25', 'aucune', '']) expect(lireMetrique(seuil, s)).toHaveProperty('erreur');
    expect(lireMetrique({}, '12 failles')).toHaveProperty('erreur');
    expect(erreurMetrique(m(), '12')).toBeUndefined();
    expect(erreurMetrique(m(), 'douze')).toMatch(/nombre/);
  });

  it('propose les indicateurs saisissables par objectif et garde une association devenue indisponible', () => {
    const etat = {
      objectives: [{ id: 'OBJ1', name: 'Réduire l’exposition' }],
      indicators: [
        { id: 'IND1', name: 'Critiques', obj: 'OBJ1' },
        { id: 'IND2', name: 'MFA', obj: 'OBJ1', calc: 'saasMfa' },
      ],
    };
    expect(choixMetriques(etat, ['IND9'])).toEqual([
      { group: 'Réduire l’exposition', items: [{ value: 'IND1', label: 'Critiques' }] },
      { group: 'Indisponibles', items: [{ value: 'IND9', label: 'Métrique indisponible (IND9)' }] },
    ]);
  });
});
