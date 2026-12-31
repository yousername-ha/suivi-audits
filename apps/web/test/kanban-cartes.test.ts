/* Cartes du Kanban des actions (décision du RSSI du 07/12/2026) : priorité en français et échéance à la minute. */
import { describe, expect, it } from 'vitest';
import { echeanceCarte, libellePriorite } from '../src/grc/Tasks';

describe('cartes du Kanban', () => {
  it('priorité en français, valeur inconnue montrée telle quelle', () => {
    expect(libellePriorite('normal')).toBe('Priorité normale');
    expect(libellePriorite('urgent')).toBe('Priorité urgente');
    expect(libellePriorite('low')).toBe('Priorité faible');
    expect(libellePriorite('high')).toBe('Priorité haute');
    expect(libellePriorite('autre')).toBe('autre');
  });
  // critique Verre, constat F38 (11/12/2026) : date seule (jj/mm/aaaa), sans heure par défaut ; avant : « jj/mm/aaaa à hh:mm ».
  it('échéance sans les secondes', () => {
    const texte = echeanceCarte('2027-01-14T08:00:00.000Z');
    expect(texte).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(texte).toBe('14/01/2027');
    expect(texte).not.toMatch(/:\d{2}:\d{2}/);
  });
});
