/* Tenue d'une mesure (ADR 0129) : ce qui compte, à temps ou non, et la part affichée. */
import { describe, expect, it } from 'vitest';
import { debutTenue, issueOccurrence, issuesControle, tenueMesure, type ControleCompte } from '../src/index.js';

const J = '2027-01-15';
const occ = (echeance: string, reponse: { resultat: 'ok' | 'ko' | 'na'; le: string } | null = null, delai = 0) =>
  issueOccurrence({ echeance, delai, reponse }, J)?.issue ?? null;

describe('occurrence d’une tâche récurrente', () => {
  it('à temps jusqu’au jour de l’échéance, ou jusqu’à la fin du délai de la série', () => {
    expect(occ('2027-01-10', { resultat: 'ok', le: '2027-01-10' })).toBe('a_temps');
    expect(occ('2027-01-10', { resultat: 'ok', le: '2026-12-28' })).toBe('a_temps');
    expect(occ('2027-01-10', { resultat: 'ok', le: '2027-01-11' })).toBe('en_retard');
    expect(occ('2027-01-10', { resultat: 'ok', le: '2027-01-12' }, 2)).toBe('a_temps');
  });
  it('sans réponse : manque seulement une fois le délai passé', () => {
    expect(occ('2027-01-14')).toBe('manquant');
    expect(occ('2027-01-15')).toBeNull();
    expect(occ('2027-01-14', null, 3)).toBeNull();
  });
  it('« Non réalisée » compte contre la mesure ; « Non applicable », à venir et hors période ne comptent pas', () => {
    expect(occ('2027-01-10', { resultat: 'ko', le: '2027-01-10' })).toBe('non_concluant');
    expect(occ('2027-01-10', { resultat: 'na', le: '2027-01-10' })).toBeNull();
    expect(occ('2027-01-20', { resultat: 'ok', le: '2027-01-12' })).toBeNull();
    expect(debutTenue(J)).toBe('2026-02-01');
    expect(occ('2026-02-01')).toBe('manquant');
    expect(occ('2026-01-31')).toBeNull();
  });
});

describe('contrôle', () => {
  const c = (echeance: string, ...realisations: [string, string, string][]) =>
    issuesControle(
      { echeance, realisations: realisations.map(([le, resultat, e]) => ({ le, resultat, echeance: e })) },
      J,
    ).map((x) => x.issue);
  it('chaque réalisation se compare à l’échéance du moment ; un échec n’est pas tenu', () => {
    expect(
      c(
        '2027-06-01',
        ['2026-06-01', 'pass', '2026-06-01'],
        ['2026-09-02', 'pass', '2026-09-01'],
        ['2026-12-01', 'fail', '2026-12-01'],
        ['2026-12-20', 'partial', ''],
        ['2026-12-21', 'pass', ''],
        ['2025-12-21', 'pass', ''],
      ),
    ).toEqual(['a_temps', 'en_retard', 'non_concluant', 'non_concluant', 'a_temps']);
  });
  it('une échéance dépassée sans réalisation manque, une échéance honorée n’est comptée qu’une fois', () => {
    expect(c('2027-01-10')).toEqual(['manquant']);
    expect(c('2027-01-15')).toEqual([]);
    expect(c('')).toEqual([]);
    expect(c('2027-01-10', ['2027-01-05', 'pass', '2027-01-10'])).toEqual(['a_temps']);
    expect(c('2027-01-10', ['2026-10-01', 'pass', '2026-10-10'])).toEqual(['a_temps', 'manquant']);
  });
});

describe('part affichée', () => {
  const n = (aTemps: number, manquants: number, jour = '2027-01-10'): ControleCompte[] => [
    ...Array.from({ length: aTemps }, () => ({ jour, issue: 'a_temps' as const })),
    ...Array.from({ length: manquants }, () => ({ jour, issue: 'manquant' as const })),
  ];
  it('100 seulement si tout est tenu ; repères à 80 et 50 ; rien à mesurer sans contrôle', () => {
    expect(tenueMesure([], J)).toMatchObject({ part: null, etat: 'inconnue', attendus: 0 });
    expect(tenueMesure(n(299, 1), J)).toMatchObject({ part: 99, etat: 'tient' });
    expect(tenueMesure(n(4, 1), J)).toMatchObject({ part: 80, etat: 'tient' });
    expect(tenueMesure(n(1, 1), J)).toMatchObject({ part: 50, etat: 'fragile' });
    expect(tenueMesure(n(0, 2), J)).toMatchObject({ part: 0, etat: 'ne_tient_pas' });
  });
  it('douze mois, du plus ancien au mois en cours', () => {
    const t = tenueMesure([...n(1, 1), ...n(1, 0, '2026-02-03')], J);
    expect(t.mois.map((m) => m.mois)).toHaveLength(12);
    expect(t.mois[0]).toEqual({ mois: '2026-02', attendus: 1, aTemps: 1 });
    expect(t.mois.at(-1)).toEqual({ mois: '2027-01', attendus: 2, aTemps: 1 });
  });
});
