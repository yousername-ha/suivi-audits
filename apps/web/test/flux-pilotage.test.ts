import { describe, expect, it } from 'vitest';
import { bilanObjectifs, type Synthese, type SyntheseCartes } from '@suivi/shared';
import { fluxPilotage, referentielsActifs } from '../src/components/FluxPilotage';

const synthese = (modifs: Partial<Synthese> = {}) =>
  ({
    objectifsSuivis: { total: 3, rouges: 0, incomplets: 0 },
    actions: { total: 1, ouvertes: 1, terminees: 0, enRetard: 0 },
    recurrences: { series: 2, occurrencesOuvertes: 3, occurrencesEnRetard: 0 },
    occurrencesNonRealisees: 0,
    nonConformitesOuvertes: 0,
    ...modifs,
  }) as Synthese;

describe('Flux du tableau de bord', () => {
  it('ne compte qu’une fois deux échecs du même objectif et distingue les homonymes des autres périmètres', () => {
    const rouge = { obj: 'A', dir: '≥', target: 5, values: [{ v: 2, date: '2026-03-04' }] };
    expect(
      bilanObjectifs(
        {
          objectives: [{ id: 'A' }, { id: 'A', smsi: 'autre' }, { id: 'B' }],
          indicators: [rouge, rouge, { ...rouge, smsi: 'autre', target: 1 }],
        },
        'socle',
      ),
    ).toEqual({ total: 3, rouges: 1, incomplets: 1 });
  });
  it('ne colore pas les actions et occurrences ouvertes à venir en rouge', () => {
    expect(fluxPilotage(synthese(), 0, 0).map((l) => l.etat)).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'ok']);
  });
  it('additionne les retards et les non-réalisations et conserve des flux indépendants', () => {
    const lignes = fluxPilotage(
      synthese({
        recurrences: { series: 2, occurrencesOuvertes: 3, occurrencesEnRetard: 2 },
        occurrencesNonRealisees: 1,
        nonConformitesOuvertes: 1,
      }),
      2,
      0,
    );
    expect(lignes.map((l) => l.n)).toEqual([0, 0, 3, 1, 2, 0]);
    expect(lignes.map((l) => l.etat)).toEqual(['ok', 'ok', 'alerte', 'alerte', 'alerte', 'ok']);
  });
  it('relie les alertes critiques en cours à la liste filtrée et distingue un compteur absent', () => {
    expect(fluxPilotage(synthese(), 0, 2).at(-1)).toMatchObject({
      n: 2,
      etat: 'alerte',
      vers: '/vulnerabilites/alertes?niveau=critique',
    });
    expect(fluxPilotage(synthese(), 0).at(-1)?.etat).toBe('inconnu');
  });
  it('ne déclare pas un succès si une mesure ou un droit manque', () => {
    expect(
      fluxPilotage(
        synthese({
          objectifsSuivis: { rouges: 0, total: 1, incomplets: 1 },
          actions: null,
          recurrences: null,
          nonConformitesOuvertes: undefined,
        }),
      ).every((l) => l.etat === 'inconnu'),
    ).toBe(true);
  });
  it('réunit les référentiels hérités sans doublon', () => {
    const carte = {
      compteurs: {
        couverture: {
          parReferentiel: ['iso-27001-2022', 'hds', 'iso-9001'].map((identifiant) => ({
            identifiant,
            nom: identifiant,
          })),
        },
      },
    };
    expect(referentielsActifs([carte, carte] as SyntheseCartes['cartes'])).toEqual(['SMSI', 'HDS', 'ISO 9001']);
  });
});
