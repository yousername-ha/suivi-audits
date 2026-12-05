/* Pastilles du menu : rouge quand un indicateur est mauvais, neutre pour un volume à traiter, absente sans alerte. */
import { describe, expect, it } from 'vitest';
import { alerteDeFamille, alertesDepuisSynthese } from '../src/pilotage/alertes-menu';
import type { SyntheseApi } from '../src/components/Synthese';

const base = {
  ecarts: { total: 5, ouverts: 3, enRetard: 2, aEcheance: 0, parStatut: {}, parType: {} },
  indicateurs: { total: 6, atteints: 3, nonAtteints: 1, nonMesures: 2 },
  pilotage: { constatsOuverts: 1, risques: 4, risquesSansDecision: 2, actionsEnRetard: 3 },
} as unknown as SyntheseApi;

describe('alertes du menu', () => {
  it('compte en rouge les indicateurs non atteints et les échéances dépassées', () => {
    const a = alertesDepuisSynthese(base);
    expect(a['objectifs']).toMatchObject({ n: 1, rouge: true });
    expect(a['plan-actions']).toMatchObject({ n: 5, rouge: true });
    expect(a['risques']).toMatchObject({ n: 2, rouge: false });
    expect(a['referentiels']).toBeUndefined();
  });
  it('totalise une famille et reste rouge dès qu’une destination est rouge', () => {
    const a = alertesDepuisSynthese(base);
    expect(alerteDeFamille(a, [{ id: 'objectifs' }, { id: 'plan-actions' }, { id: 'revues' }])).toMatchObject({
      n: 6,
      rouge: true,
    });
    expect(alerteDeFamille(a, [{ id: 'revues' }])).toBeUndefined();
  });
  it('dit ce que compte la pastille des échéances dépassées : actions et constats (constat F23)', () => {
    expect(alertesDepuisSynthese(base)['plan-actions']?.detail).toBe('5 échéances dépassées : 3 actions, 2 constats');
    const seul = { ...base, ecarts: { ...base.ecarts!, enRetard: 0 } } as SyntheseApi;
    expect(alertesDepuisSynthese(seul)['plan-actions']).toMatchObject({
      n: 3,
      detail: '3 échéances dépassées : 3 actions',
    });
  });
  it('style Verre : chaque destination compte ses propres retards, la famille les additionne (constat F23)', () => {
    const a = alertesDepuisSynthese(base, { separerRetards: true });
    // Plan d'actions : le nombre de sa tuile « En retard » (actions seulement), rouge réservé au retard.
    expect(a['plan-actions']).toEqual({ n: 3, rouge: true, detail: '3 actions en retard (échéance dépassée)' });
    expect(a['amelioration']).toEqual({ n: 2, rouge: true, detail: '2 constats en retard (échéance dépassée)' });
    expect(a['risques']).toMatchObject({ n: 2, rouge: false });
    expect(
      alerteDeFamille(a, [{ id: 'amelioration' }, { id: 'plan-actions' }, { id: 'recurrences' }, { id: 'registres' }]),
    ).toEqual({
      n: 5,
      rouge: true,
      detail: '2 constats en retard (échéance dépassée), 3 actions en retard (échéance dépassée)',
    });
    const sansConstat = { ...base, ecarts: { ...base.ecarts!, enRetard: 0 } } as SyntheseApi;
    expect(alertesDepuisSynthese(sansConstat, { separerRetards: true })['amelioration']).toBeUndefined();
  });
  it('n’affiche aucune pastille sans donnée ni droit de lecture', () => {
    expect(alertesDepuisSynthese(undefined)).toEqual({});
    const sain = {
      ...base,
      ecarts: { ...base.ecarts, enRetard: 0 },
      indicateurs: { ...base.indicateurs!, nonAtteints: 0 },
      pilotage: { ...base.pilotage!, risquesSansDecision: 0, actionsEnRetard: 0 },
    } as SyntheseApi;
    expect(alertesDepuisSynthese(sain)).toEqual({});
  });
});
