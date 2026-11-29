/* SWOT construit depuis les fiches et références du PESTEL (ADR 0116) : fonctions pures et schémas. Données fictives. */
import { describe, expect, it } from 'vitest';
import { PestelBody } from '../src/pestel.js';
import { ElementSwot, RefProcessusSwot, SwotFiches, lienFicheSwot, lignesSwot } from '../src/swot-fiches.js';
import { objectifAtteint } from '../src/tableau-de-bord.js';

const UUID = '22222222-2222-4222-8222-222222222222';
const P = '00000000-0000-4000-8000-000000000001';

describe('lignes saisies d’une analyse SWOT', () => {
  it('champ édité d’abord, sinon ancienne colonne historique ; un champ vide masque la colonne', () => {
    expect(lignesSwot({ strengths: ' Une force \n\nDeux ' }, 'S')).toEqual(['Une force', 'Deux']);
    expect(lignesSwot({ T: ['Menace', { text: 'Autre' }, { t: '' }, 3] }, 'T')).toEqual(['Menace', 'Autre']);
    expect(lignesSwot({ T: ['Menace'], threats: '' }, 'T')).toEqual([]);
    expect(lignesSwot({ O: { pas: 'une liste' } }, 'O')).toEqual([]);
    expect(lignesSwot({}, 'W')).toEqual([]);
  });
});

describe('lien vers la fiche d’un élément', () => {
  it('indicateur et objectif de l’outil de suivi, constat et risque du registre ; rien sinon', () => {
    expect(lienFicheSwot(P, 'indicateur', 'legacy:indicators:IND 1')).toBe(
      `/pilotage/indicateurs?perimetre=${P}&fiche=IND+1`,
    );
    expect(lienFicheSwot(P, 'objectif', 'legacy:objectives:OBJ1')).toBe(
      `/pilotage/objectifs?perimetre=${P}&fiche=OBJ1`,
    );
    expect(lienFicheSwot(P, 'constat', `object:${UUID}`)).toBe(`/pilotage/amelioration?perimetre=${P}&ouvrir=${UUID}`);
    expect(lienFicheSwot(P, 'risque', `object:${UUID}`)).toBe(`/pilotage/risques?perimetre=${P}&ouvrir=${UUID}`);
    expect(lienFicheSwot(P, 'saisi', `object:${UUID}`)).toBeNull();
    expect(lienFicheSwot(P, 'enjeu', 'issue:abc')).toBeNull();
    // Source et référence discordantes : aucun lien plutôt qu'un lien faux.
    expect(lienFicheSwot(P, 'indicateur', 'legacy:objectives:OBJ1')).toBeNull();
    expect(lienFicheSwot(P, 'risque', 'legacy:indicators:IND1')).toBeNull();
  });
});

describe('schémas', () => {
  it('référence du processus : processus de l’outil de suivi ou fiche du Pilotage', () => {
    expect(RefProcessusSwot.safeParse('legacy:processes:PR2.1').success).toBe(true);
    expect(RefProcessusSwot.safeParse(`object:${UUID}`).success).toBe(true);
    for (const ref of ['legacy:indicators:IND1', 'object:pas-un-uuid', 'legacy:processes:', 'legacy:processes:a\u0000'])
      expect(RefProcessusSwot.safeParse(ref).success, ref).toBe(false);
  });
  it('élément et réponse stricts', () => {
    const e = {
      quadrant: 'T',
      source: 'risque',
      ref: `object:${UUID}`,
      intitule: 'Risque fictif',
      detail: 'Élevé',
      lien: null,
      analyse: null,
    };
    expect(ElementSwot.parse(e)).toEqual(e);
    expect(ElementSwot.safeParse({ ...e, quadrant: 'X' }).success).toBe(false);
    expect(ElementSwot.safeParse({ ...e, source: 'autre' }).success).toBe(false);
    expect(ElementSwot.safeParse({ ...e, en_plus: 1 }).success).toBe(false);
    expect(
      SwotFiches.safeParse({ processus: { ref: 'legacy:processes:PR1', nom: 'P' }, elements: [e], tronque: false })
        .success,
    ).toBe(true);
  });
  it('PESTEL : références existantes inchangées, risques et pistes admis par leur identifiant', () => {
    const ok = (ref: string) => PestelBody.safeParse({ assignments: { [ref]: 'legal' } }).success;
    expect(ok('issue:abc123')).toBe(true);
    expect(ok(`swot:${UUID}:O:0`)).toBe(true);
    expect(ok(`swot:${UUID}:T:12`)).toBe(true);
    expect(ok(`context:${UUID}:3`)).toBe(true);
    expect(ok(`risk:${UUID}`)).toBe(true);
    expect(ok(`nc:${UUID}`)).toBe(true);
    for (const ref of [
      'risk:pas-un-uuid',
      `swot:${UUID}:S:0`,
      `nc:${UUID}:1`,
      'objet:x',
      'risk:AAAAAAAA-2222-4222-8222-222222222222',
    ])
      expect(ok(ref), ref).toBe(false);
    expect(PestelBody.safeParse({ assignments: {}, autre: 1 }).success).toBe(false);
  });
});

describe('objectif atteint', () => {
  it('au moins un indicateur, tous atteints', () => {
    expect(objectifAtteint({ indicateurs: [{}, {}] as never, atteints: 2 })).toBe(true);
    expect(objectifAtteint({ indicateurs: [{}, {}] as never, atteints: 1 })).toBe(false);
    expect(objectifAtteint({ indicateurs: [], atteints: 0 })).toBe(false);
  });
});
