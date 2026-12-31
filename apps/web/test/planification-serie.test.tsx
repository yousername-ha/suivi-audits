/* Onglet « Planification » d'une tâche récurrente : champs nommés en français, une seule règle de fin. Données fictives. */
import { MantineProvider } from '@mantine/core';
import type { Recurrence } from '@suivi/shared';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { appliquerFin, finDe, PlanificationSerie } from '../src/grc/PlanificationSerie';

const r = (p: Partial<Recurrence> = {}): Recurrence => ({
  start: '2028-02-29',
  time: '09:00',
  timezone: 'Europe/Paris',
  unit: 'month',
  interval: 1,
  until: null,
  count: null,
  reminderDays: 7,
  active: true,
  ...p,
});
const rendu = (value: Recurrence) =>
  renderToStaticMarkup(
    createElement(
      MantineProvider,
      null,
      createElement(PlanificationSerie, { value, onChange: () => undefined, readonly: false }),
    ),
  );

describe('planification d’une tâche récurrente', () => {
  it('nomme les réglages en français, sans nom technique', () => {
    const h = rendu(r());
    for (const l of ['Première échéance', 'Heure', 'Fin de la série', 'Rappel avant l’échéance', 'Série active'])
      expect(h).toContain(l);
    expect(h).not.toMatch(/>(start|time|until|count|interval|timezone|reminderDays|active)</);
    expect(h).toContain('29/02/2028 à 09:00');
  });

  it('une date effacée ne casse pas l’aperçu et se signale', () => {
    const h = rendu(r({ start: '' }));
    expect(h).toContain('Indiquez une date.');
    expect(h).toContain('Aucune échéance à venir');
    expect(rendu(r({ until: '2027-01-01' }))).toContain('La fin précède la première échéance.');
  });

  it('changer la fin remplace la limite précédente', () => {
    const date = appliquerFin(r({ count: 5 }), 'date');
    expect([finDe(date), date.until, date.count]).toEqual(['date', '2029-02-28', null]);
    const nombre = appliquerFin(date, 'nombre');
    expect([finDe(nombre), nombre.until, nombre.count]).toEqual(['nombre', null, 12]);
    expect(finDe(appliquerFin(nombre, 'aucune'))).toBe('aucune');
  });
});
