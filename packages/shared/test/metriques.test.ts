/* Métriques et formules (ADR 0123) : lecture des valeurs, formules, unités, séries. Données fictives. */
import { describe, expect, it } from 'vitest';
import {
  coderFormule,
  evaluerFormule,
  formatValeurIndicateur,
  formuleLisible,
  etatIndicateur,
  lireFormule,
  lireReleve,
  metriquesDe,
  serieFormule,
  uniteFormule,
  type Expression,
} from '../src/index.js';

const lire = (f: string): Expression => {
  const r = lireFormule(f);
  if ('erreur' in r) throw new Error(r.erreur);
  return r.expression;
};
const V = new Map([
  ['a', 40],
  ['b', 500],
  ['z', 0],
]);

describe('valeur saisie', () => {
  it('accepte virgule, séparateur de milliers, signe et unité', () => {
    for (const s of ['1250', '1 250', '1\u202f250', '1\u00a0250']) expect(lireReleve(s)).toEqual({ valeur: 1250 });
    expect(lireReleve('1 250 000')).toEqual({ valeur: 1250000 });
    expect(lireReleve('97,5 %', '%')).toEqual({ valeur: 97.5 });
    expect(lireReleve('12 JOURS', 'jours')).toEqual({ valeur: 12 });
    expect(lireReleve('\u22123')).toEqual({ valeur: -3 });
  });
  it('refuse le reste au lieu de le tronquer', () => {
    for (const s of ['', '12 failles', '1 25', 'aucune', '95 %', '1.2.3', '1e5', 'Infinity'])
      expect(lireReleve(s), s).toHaveProperty('erreur');
  });
});

describe('formule', () => {
  it('respecte les priorités, les parenthèses et le signe moins', () => {
    expect(evaluerFormule(lire('{a} / {b} * 100'), V)).toBe(8);
    expect(evaluerFormule(lire('({b} - {a}) / 2 + 1,5'), V)).toBe(231.5);
    expect(evaluerFormule(lire('{b} - {a} - 10'), V)).toBe(450);
    expect(evaluerFormule(lire('{b} - -{a}'), V)).toBe(540);
    expect(evaluerFormule(lire('0.1 + 0.2 + {z}'), V)).toBe(0.3);
    expect(metriquesDe(lire('{a} / ({a} + {b})'))).toEqual(['a', 'b']);
  });
  it('ne rend rien sur une division par zéro ou une valeur absente', () => {
    expect(evaluerFormule(lire('{a} / {z}'), V)).toBeNull();
    expect(evaluerFormule(lire('{a} + {inconnue}'), V)).toBeNull();
  });
  it('explique l’erreur', () => {
    const erreur = (f: string) => (lireFormule(f) as { erreur: string }).erreur;
    expect(erreur('{a} +')).toMatch(/incomplète/);
    expect(erreur('({a} + 1')).toMatch(/parenthèse fermante/);
    expect(erreur('{a})')).toMatch(/en trop/);
    expect(erreur('{a} {b}')).toMatch(/opérateur/);
    expect(erreur('* {a}')).toMatch(/mal placé/);
    expect(erreur('total / 2')).toMatch(/pas reconnu/);
    expect(erreur('1 + 2')).toMatch(/au moins une métrique/);
    expect(erreur('')).toMatch(/incomplète/);
    expect(erreur('('.repeat(2000))).toMatch(/trop longue/);
    expect(erreur('('.repeat(1000))).toMatch(/incomplète/);
  });
  it('se lit et s’écrit avec le nom des métriques', () => {
    const m = [
      { id: 'a', nom: 'Exploitables', unite: '' },
      { id: 'b', nom: 'Total', unite: '' },
    ];
    expect(formuleLisible('{a} / {b} * 100', m)).toBe('[Exploitables] / [Total] * 100');
    expect(formuleLisible('{c}', m)).toBe('[métrique supprimée]');
    expect(coderFormule(' [exploitables] / [Total] * 100', m)).toEqual({ formule: '{a} / {b} * 100' });
    expect(coderFormule('[Autre] + 1', m)).toHaveProperty('erreur');
    // Un crochet jamais fermé reste tel quel, et une longue suite de crochets ne ralentit pas la lecture.
    expect(coderFormule('[Total', m)).toEqual({ formule: '[Total' });
    const debut = performance.now();
    coderFormule('['.repeat(200_000), m);
    expect(performance.now() - debut).toBeLessThan(1000);
  });
});

describe('unité du résultat', () => {
  const U: Record<string, string> = { a: '', b: '', p: '%', j: 'jours' };
  const unite = (f: string) => uniteFormule(lire(f), (id) => U[id] ?? '');
  it('se déduit de la formule', () => {
    expect(unite('{p}').unite).toBe('%');
    expect(unite('{j} / 2').unite).toBe('jours');
    for (const f of ['{a} / {b} * 100', '100 * ({a} / {b})', '100 * {a} / {b}']) expect(unite(f).unite, f).toBe('%');
    expect(unite('{a} / {b}').unite).toBe('');
    expect(unite('{a} * 100').unite).toBe('');
    expect(unite('{j} / {j}').unite).toBe('');
  });
  it('signale un mélange d’unités sans le bloquer', () => {
    expect(unite('{j} + {p}').alertes[0]).toMatch(/additionnez « jours » et « % »/);
    expect(unite('{a} - {j}').alertes[0]).toMatch(/sans unité/);
    expect(unite('{j} + 3').alertes).toEqual([]);
    expect(unite('{j} * {p}').alertes).toHaveLength(1);
  });
});

it('un point par date où toutes les métriques ont un relevé', () => {
  const releves = [
    { metriqueId: 'a', date: '2026-11-01', valeur: 41 },
    { metriqueId: 'b', date: '2026-11-01', valeur: 410 },
    { metriqueId: 'a', date: '2026-10-01', valeur: 99 },
    { metriqueId: 'a', date: '2026-10-01', valeur: 48 },
    { metriqueId: 'b', date: '2026-10-01', valeur: 480 },
    { metriqueId: 'a', date: '2026-12-01', valeur: 37 },
  ];
  expect(serieFormule(lire('{a} / {b} * 100'), releves)).toEqual([
    { date: '2026-10-01', valeur: 10 },
    { date: '2026-11-01', valeur: 10 },
  ]);
});

it('la valeur d’un indicateur à formule porte son unité ; une cible de 1 y vaut 1', () => {
  const ind = { formule: '{a}', unite: '%', dir: '≤', target: 1, values: [{ date: '2026-10-01', v: 7.1149 }] };
  expect(formatValeurIndicateur(ind, 7.1149)).toBe('7,11\u00a0%');
  expect(formatValeurIndicateur(ind, 1)).toBe('1\u00a0%');
  expect(etatIndicateur(ind, {})).toBe('ko');
});
