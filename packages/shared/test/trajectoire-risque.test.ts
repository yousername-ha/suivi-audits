/* Trajectoire d'un risque (ADR 0130) : le chemin dessiné, la position sur la matrice et ce qui a changé depuis. */
import { describe, expect, it } from 'vitest';
import {
  basculeDepuis,
  caseDeMatrice,
  evaluateMethod,
  methodTemplate,
  parcoursRisque,
  remonteDepuisAcceptation,
  type AppreciationRisque,
} from '../src/index.js';

const appreciation = (revision: number, validee: boolean, niveau = 'Modéré'): AppreciationRisque => {
  const position = { niveau, acceptabilite: '', gravite: '', vraisemblance: '', case: null };
  const le = `2026-0${revision}-01T10:00:00.000Z`;
  return { id: `e${revision}`, revision, le, par: '', validee, motif: '', brut: position, residuel: position };
};
const ids = (a: AppreciationRisque[]) => parcoursRisque(a);

describe('parcours', () => {
  it('la dernière validée est retenue ; une plus récente non validée est proposée ; les brouillons dépassés ne comptent pas', () => {
    const p = ids([4, 3, 2, 1].map((r) => appreciation(r, r === 1 || r === 3)));
    expect(p.depart?.revision).toBe(1);
    expect(p.passages.map((a) => a.revision)).toEqual([1]);
    expect(p.retenue?.revision).toBe(3);
    expect(p.proposee?.revision).toBe(4);
  });
  it('sans validation, la dernière enregistrée est retenue, et rien n’est proposé', () => {
    const p = ids([appreciation(1, false), appreciation(2, false)]);
    expect(p.retenue?.revision).toBe(2);
    expect(p.passages).toEqual([]);
    expect(p.proposee).toBeNull();
    expect(ids([])).toEqual({ depart: null, passages: [], retenue: null, proposee: null });
  });
});

describe('case de la matrice', () => {
  const m = methodTemplate('custom');
  const cote = { dimensions: { severity: 'impact_4' }, likelihood: 'likelihood_4', level: null, inputs: {} };
  const niveau = evaluateMethod(m, cote).label;
  it('place la cotation si la case donne le niveau enregistré', () => {
    expect(caseDeMatrice(m, cote, niveau)).toEqual({ impact: 'impact_4', vraisemblance: 'likelihood_4' });
  });
  it('sinon, ne la place pas : autre niveau, échelle inconnue, méthode sans matrice', () => {
    expect(caseDeMatrice(m, cote, 'Autre niveau')).toBeNull();
    expect(caseDeMatrice(m, { ...cote, likelihood: 'inconnue' }, niveau)).toBeNull();
    expect(caseDeMatrice({ ...m, calculation: { kind: 'judgement' } }, cote, niveau)).toBeNull();
    expect(caseDeMatrice(null, cote, niveau)).toBeNull();
  });
});

describe('acceptation', () => {
  const echelle = ['Faible', 'Modéré', 'Élevé'];
  const le = '2026-01-15T00:00:00.000Z';
  it('est à reprendre seulement si une appréciation retenue depuis est plus haute', () => {
    const avant = appreciation(1, true);
    expect(remonteDepuisAcceptation([avant, appreciation(2, true, 'Élevé')], le, echelle)).toBe(true);
    expect(remonteDepuisAcceptation([avant, appreciation(2, false, 'Élevé')], le, echelle)).toBe(false);
    expect(remonteDepuisAcceptation([avant, appreciation(2, true, 'Faible')], le, echelle)).toBe(false);
    expect(remonteDepuisAcceptation([avant, appreciation(2, true, 'Inconnu')], le, echelle)).toBe(false);
    expect(remonteDepuisAcceptation([appreciation(2, true)], le, echelle)).toBe(false);
  });
});

describe('changement depuis la dernière appréciation', () => {
  const e = (le: string, oui: boolean) => ({ le, oui });
  it('rend l’instant du dernier changement d’état, pas celui de la dernière modification', () => {
    expect(basculeDepuis([e('1', false), e('3', true), e('5', true)], '2')).toBe('3');
    expect(basculeDepuis([e('3', true)], '2')).toBe('3');
    expect(basculeDepuis([e('1', true), e('3', false)], '2')).toBe('3');
  });
  it('rien si l’état est revenu au même, ou n’a pas bougé', () => {
    expect(basculeDepuis([e('1', false), e('3', true), e('4', false)], '2')).toBeNull();
    expect(basculeDepuis([e('1', true), e('3', true)], '2')).toBeNull();
    expect(basculeDepuis([e('3', false)], '2')).toBeNull();
    expect(basculeDepuis([], '2')).toBeNull();
  });
});
