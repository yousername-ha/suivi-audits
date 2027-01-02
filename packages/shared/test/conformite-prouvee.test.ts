/* « Conformité prouvée » (ADR 0128) : état d'une exigence, durée de validité d'une preuve et synthèse. */
import { describe, expect, it } from 'vitest';
import { codeEtNom, etatPreuve, plusUnAn, Recurrence, synthesePreuves, validiteOccurrence } from '../src/index.js';

const auj = '2027-01-02';
const base = {
  applicability: 'applicable',
  implementation: 'complete',
  couverte: true,
  preuveJusquau: '2027-06-30',
} as const;

describe('état d’une exigence', () => {
  it('prouvée tant que la preuve est valable, dernier jour compris, puis périmée', () => {
    expect(etatPreuve(base, auj)).toBe('prouvee');
    expect(etatPreuve({ ...base, preuveJusquau: auj }, auj)).toBe('prouvee');
    expect(etatPreuve({ ...base, preuveJusquau: '2027-01-01' }, auj)).toBe('perimee');
  });
  it('une preuve ne démontre pas une mise en œuvre partielle ou non déclarée', () => {
    expect(etatPreuve({ ...base, implementation: 'partielle' }, auj)).toBe('couverte');
    expect(etatPreuve({ ...base, implementation: 'partielle', couverte: false }, auj)).toBe('declaree');
    expect(etatPreuve({ ...base, implementation: 'aucune', couverte: false }, auj)).toBe('rien');
  });
  it('sans preuve : couverte, déclarée ou rien ; une exigence exclue sort du calcul', () => {
    expect(etatPreuve({ ...base, preuveJusquau: null }, auj)).toBe('couverte');
    expect(etatPreuve({ ...base, preuveJusquau: null, couverte: false }, auj)).toBe('declaree');
    expect(etatPreuve({ ...base, applicability: 'exclue' }, auj)).toBe('exclue');
  });
});

describe('validité', () => {
  const r = (x: Record<string, unknown>) =>
    Recurrence.parse({
      active: true,
      unit: 'month',
      interval: 1,
      start: '2026-10-05',
      time: '09:00',
      timezone: 'Europe/Paris',
      until: null,
      count: null,
      reminderDays: 7,
      ...x,
    });
  it('un an après la date, y compris un 29 février', () => {
    expect(plusUnAn('2026-07-15')).toBe('2027-07-15');
    expect(plusUnAn('2028-02-29')).toBe('2029-02-28');
  });
  it('une tâche réalisée vaut jusqu’à l’échéance suivante, plus sa fenêtre de réalisation', () => {
    expect(validiteOccurrence(r({}), '2026-11-05')).toBe('2026-12-05');
    expect(validiteOccurrence(r({ window: { openDays: 5, closeDays: 10 } }), '2026-11-05')).toBe('2026-12-15');
  });
  it('sans échéance suivante, elle vaut un an', () => {
    expect(validiteOccurrence(r({ count: 2 }), '2026-11-05')).toBe('2027-11-05');
  });
});

it('la synthèse ne compte ni les exigences exclues ni les absentes, et chaque niveau inclut les suivants', () => {
  expect(synthesePreuves(['rien', 'declaree', 'couverte', 'perimee', 'prouvee', 'exclue', null])).toEqual({
    applicables: 5,
    declarees: 4,
    couvertes: 3,
    prouvees: 1,
  });
});

it('sépare le code et l’intitulé', () => {
  expect(codeEtNom('A-5.18', '5.18 — Droits d’accès')).toEqual({ code: 'A.5.18', nom: 'Droits d’accès' });
  expect(codeEtNom('ISO-4.1', '4.1 — Contexte')).toEqual({ code: '4.1', nom: 'Contexte' });
  expect(codeEtNom('R2', '4.1 —')).toEqual({ code: 'R2', nom: '4.1 —' });
  expect(codeEtNom('R3', '0 - ' + ' '.repeat(200000))).toMatchObject({ code: 'R3' });
  expect(codeEtNom('R1', 'Exigence libre')).toEqual({ code: 'R1', nom: 'Exigence libre' });
});
