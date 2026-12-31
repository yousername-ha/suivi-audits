/* Scénarios EBIOS RM dans la carte des risques (ADR 0118, lots 1 et 2) : mode opératoire structuré d'un scénario
   opérationnel (étapes, mesures qui les coupent, mesures de protection), état, échéance et porteur d'une mesure, dates
   d'une étude, échéance affichée d'une mesure. Champs facultatifs et rétrocompatibles. Données fictives. */
import { describe, expect, it } from 'vitest';
import {
  CHAMP_MESURES_PROTECTION,
  CHAMPS_REF_RISQUES,
  cibleAutorisee,
  echeanceMesure,
  ETAT_MISE_EN_OEUVRE_LABELS,
  ETATS_MISE_EN_OEUVRE_MESURE,
  etapesModeOperatoire,
  grcReferences,
  MeasureData,
  PHASES_MODE_OPERATOIRE,
  PILOTAGE_FIELDS,
  PILOTAGE_SCHEMAS,
  referencesTypees,
  RISK_REF_KINDS,
} from '../src/index.js';

const U = '11111111-1111-4111-8111-111111111111';
const V = '22222222-2222-4222-8222-222222222222';
const W = '33333333-3333-4333-8333-333333333333';
const scenario = PILOTAGE_SCHEMAS.operational_scenario;
const CHAMPS_MESURES = [...PHASES_MODE_OPERATOIRE.map((p) => p.mesures), CHAMP_MESURES_PROTECTION];
const messages = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  (r.error?.issues ?? []).map((i) => `${i.path.map(String).join('.')} : ${i.message}`);

describe('phases du mode opératoire', () => {
  it('quatre phases dans l’ordre Connaître, Rentrer, Trouver, Exploiter, chacune avec ses deux champs', () => {
    expect(PHASES_MODE_OPERATOIRE.map((p) => [p.numero, p.label, p.etape, p.mesures])).toEqual([
      [1, 'Connaître', 'knowStep', 'knowMeasureRefs'],
      [2, 'Rentrer', 'enterStep', 'enterMeasureRefs'],
      [3, 'Trouver', 'findStep', 'findMeasureRefs'],
      [4, 'Exploiter', 'exploitStep', 'exploitMeasureRefs'],
    ]);
    expect(CHAMP_MESURES_PROTECTION).toBe('protectionMeasureRefs');
  });
});

describe('scénario opérationnel : mode opératoire structuré', () => {
  it('fiche antérieure sans les nouveaux champs : valide, champs vides par défaut, textes libres conservés', () => {
    const d = scenario.parse({ attackSequence: 'Hameçonnage puis chiffrement', likelihood: 'Forte' });
    expect(d).toMatchObject({
      attackSequence: 'Hameçonnage puis chiffrement',
      likelihood: 'Forte',
      knowStep: '',
      enterStep: '',
      findStep: '',
      exploitStep: '',
      knowMeasureRefs: [],
      enterMeasureRefs: [],
      findMeasureRefs: [],
      exploitMeasureRefs: [],
      protectionMeasureRefs: [],
    });
    // Champ inconnu d'une fiche antérieure : conservé.
    expect(scenario.parse({ securityDomain: 'Réseau' })).toMatchObject({ securityDomain: 'Réseau' });
  });

  it('une étape tient sur une ligne : contrôles et espaces superflus retirés', () => {
    const d = scenario.parse({ knowStep: '  Recherche\tsources \n ouvertes\u0007 ', exploitStep: '\n\t ' });
    expect(d.knowStep).toBe('Recherche sources ouvertes');
    expect(d.exploitStep).toBe('');
  });

  it('borne une étape à 200 caractères après nettoyage', () => {
    expect(scenario.parse({ findStep: 'x'.repeat(200) }).findStep).toHaveLength(200);
    expect(scenario.parse({ findStep: '  ' + 'x'.repeat(200) + '   ' }).findStep).toHaveLength(200);
    const r = scenario.safeParse({ findStep: 'x'.repeat(201) });
    expect(r.success).toBe(false);
    expect(messages(r)).toEqual(['findStep : Une étape du mode opératoire tient en 200 caractères au plus.']);
    expect(scenario.safeParse({ findStep: 12 }).success).toBe(false);
  });

  it('une liste de mesures non vide exige le libellé de son étape, avec un message clair', () => {
    for (const p of PHASES_MODE_OPERATOIRE) {
      const r = scenario.safeParse({ [p.mesures]: [`object:${U}`] });
      expect(r.success, p.id).toBe(false);
      expect(messages(r)).toEqual([`${p.etape} : Décrivez l’étape « ${p.label} » avant d’y rattacher des mesures.`]);
      // Un libellé fait d'espaces ne compte pas.
      expect(scenario.safeParse({ [p.mesures]: [`object:${U}`], [p.etape]: '   ' }).success, p.id).toBe(false);
      expect(scenario.safeParse({ [p.mesures]: [`object:${U}`], [p.etape]: 'Étape décrite' }).success, p.id).toBe(true);
    }
    // Les mesures de protection ne dépendent d'aucune étape ; une étape sans mesure reste permise.
    expect(scenario.safeParse({ protectionMeasureRefs: [`object:${U}`] }).success).toBe(true);
    expect(scenario.safeParse({ enterStep: 'Accès distant' }).success).toBe(true);
  });

  it('refuse une mesure en double dans une même liste, l’accepte dans deux listes', () => {
    for (const champ of CHAMPS_MESURES) {
      const r = scenario.safeParse({
        knowStep: 'a',
        enterStep: 'b',
        findStep: 'c',
        exploitStep: 'd',
        [champ]: [`object:${U}`, `object:${V}`, `object:${U}`],
      });
      expect(messages(r), champ).toEqual([`${champ} : Une même mesure figure deux fois dans la liste.`]);
    }
    expect(
      scenario.safeParse({
        knowStep: 'a',
        knowMeasureRefs: [`object:${U}`],
        protectionMeasureRefs: [`object:${U}`],
      }).success,
    ).toBe(true);
  });

  it('borne chaque liste à 50 mesures', () => {
    const ids = (n: number) =>
      Array.from(
        { length: n },
        (_, i) => `object:${(i + 1).toString(16).padStart(8, '0')}-1111-4111-8111-111111111111`,
      );
    for (const champ of CHAMPS_MESURES) {
      const base = { knowStep: 'a', enterStep: 'b', findStep: 'c', exploitStep: 'd' };
      expect(scenario.safeParse({ ...base, [champ]: ids(50) }).success, champ).toBe(true);
      const r = scenario.safeParse({ ...base, [champ]: ids(51) });
      expect(r.success, champ).toBe(false);
      expect(messages(r), champ).toEqual([`${champ} : Au plus 50 mesures par étape.`]);
    }
  });

  it('n’accepte que des références d’objets ; le type « mesure » est imposé par RISK_REF_KINDS', () => {
    for (const ref of ['legacy:items:A-5.1', `requirement:${U}:1:A.5.1`, `document:${U}:1`, 'texte libre']) {
      const r = scenario.safeParse({ protectionMeasureRefs: [ref] });
      expect(r.success, ref).toBe(false);
    }
    for (const champ of CHAMPS_MESURES) {
      const cibles = RISK_REF_KINDS.operational_scenario![champ]!;
      expect(cibles, champ).toEqual(['object:measure']);
      expect(cibleAutorisee(`object:${U}`, 'measure', cibles)).toBe(true);
      expect(cibleAutorisee(`object:${U}`, 'soa', cibles)).toBe(false);
      expect(cibleAutorisee(`object:${U}`, 'requirement', cibles)).toBe(false);
      expect(cibleAutorisee('legacy:soa:A-5.1', null, cibles)).toBe(false);
      expect(cibleAutorisee(`requirement:${U}:1:A.5.1`, null, cibles)).toBe(false);
    }
  });

  it('les rattachements sont des références typées : contrôlées par le serveur et reprises par le graphe des liens', () => {
    for (const champ of CHAMPS_MESURES) expect(CHAMPS_REF_RISQUES).toContain(champ);
    const data = {
      knowStep: 'a',
      knowMeasureRefs: [`object:${U}`],
      exploitStep: 'b',
      exploitMeasureRefs: [`object:${V}`],
      protectionMeasureRefs: [`object:${W}`],
    };
    expect(referencesTypees('operational_scenario', data).map((r) => r.champ)).toEqual([
      'knowMeasureRefs',
      'exploitMeasureRefs',
      'protectionMeasureRefs',
    ]);
    expect(grcReferences(data).sort()).toEqual([`object:${U}`, `object:${V}`, `object:${W}`]);
  });

  it('résume les étapes saisies dans l’ordre des phases, avec le nombre de mesures', () => {
    const r = etapesModeOperatoire({
      exploitStep: 'Chiffrement des serveurs',
      exploitMeasureRefs: [`object:${U}`, `object:${V}`],
      knowStep: 'Recherche en sources ouvertes',
      findStep: '   ',
      findMeasureRefs: [`object:${W}`],
      protectionMeasureRefs: [`object:${W}`],
    });
    expect(r.etapes.map((e) => [e.phase.label, e.libelle, e.mesures])).toEqual([
      ['Connaître', 'Recherche en sources ouvertes', 0],
      ['Exploiter', 'Chiffrement des serveurs', 2],
    ]);
    expect(r.protection).toBe(1);
    expect(etapesModeOperatoire({})).toEqual({ etapes: [], protection: 0 });
  });

  it('formulaire : groupe « Mode opératoire structuré » après la séquence d’attaque, avant la vraisemblance', () => {
    const champs = PILOTAGE_FIELDS.operational_scenario!;
    const cles = champs.map((f) => f.key);
    const debut = cles.indexOf('attackSequence');
    expect(cles.slice(debut, debut + 11)).toEqual([
      'attackSequence',
      'knowStep',
      'knowMeasureRefs',
      'enterStep',
      'enterMeasureRefs',
      'findStep',
      'findMeasureRefs',
      'exploitStep',
      'exploitMeasureRefs',
      'protectionMeasureRefs',
      'likelihood',
    ]);
    const groupe = champs.filter((f) => f.groupe === 'Mode opératoire structuré');
    expect(groupe.map((f) => f.label)).toEqual([
      '1 · Connaître',
      'Mesures qui coupent l’étape « Connaître »',
      '2 · Rentrer',
      'Mesures qui coupent l’étape « Rentrer »',
      '3 · Trouver',
      'Mesures qui coupent l’étape « Trouver »',
      '4 · Exploiter',
      'Mesures qui coupent l’étape « Exploiter »',
      'Mesures de protection (après l’événement)',
    ]);
    for (const f of groupe)
      if (f.key.endsWith('Refs')) expect(f, f.key).toMatchObject({ type: 'refs', cibles: ['object:measure'] });
      else expect(f.type, f.key).toBe('ligne');
  });
});

describe('mesure : état, échéance et porteur', () => {
  it('mesure existante (sans schéma jusqu’ici) : champs conservés, nouveaux champs facultatifs', () => {
    const avant = {
      description: 'Mesure fictive',
      ownerId: null,
      status: 'draft',
      category: 'organisationnelle',
      justification: 'Justification fictive',
      implementation: 'Déployée sur le parc fictif',
      verification: 'Revue trimestrielle',
      refs: [],
    };
    const d = PILOTAGE_SCHEMAS.measure.parse(avant);
    expect(d).toMatchObject({ ...avant, implementationState: '', dueAt: '' });
    expect(d.responsable).toBeUndefined();
    expect(PILOTAGE_SCHEMAS.measure.parse({})).toMatchObject({ category: '', implementationState: '', dueAt: '' });
  });

  it('trois états de mise en œuvre et leurs libellés ; toute autre valeur est refusée', () => {
    expect(ETATS_MISE_EN_OEUVRE_MESURE).toEqual(['in_place', 'in_progress', 'planned']);
    expect(ETAT_MISE_EN_OEUVRE_LABELS).toEqual({ in_place: 'En place', in_progress: 'En cours', planned: 'Prévue' });
    for (const e of ['', ...ETATS_MISE_EN_OEUVRE_MESURE])
      expect(MeasureData.parse({ implementationState: e }).implementationState).toBe(e);
    for (const e of ['done', 'En place', null, 1])
      expect(MeasureData.safeParse({ implementationState: e }).success).toBe(false);
  });

  it('échéance : date réelle AAAA-MM-JJ ou vide', () => {
    expect(MeasureData.parse({ dueAt: '2027-03-31' }).dueAt).toBe('2027-03-31');
    expect(MeasureData.parse({ dueAt: '' }).dueAt).toBe('');
    for (const d of ['2027-02-30', '31/03/2027', 'demain'])
      expect(MeasureData.safeParse({ dueAt: d }).success, d).toBe(false);
  });

  it('porteur : personne, groupe ou fonction, ou rien ; forme stricte', () => {
    for (const type of ['utilisateur', 'groupe', 'fonction'])
      expect(MeasureData.parse({ responsable: { type, id: U } }).responsable).toEqual({ type, id: U });
    expect(MeasureData.parse({ responsable: null }).responsable).toBeNull();
    expect(MeasureData.safeParse({ responsable: { type: 'equipe', id: U } }).success).toBe(false);
    expect(MeasureData.safeParse({ responsable: { type: 'groupe', id: 'pas-un-uuid' } }).success).toBe(false);
    expect(MeasureData.safeParse({ responsable: { type: 'groupe', id: U, nom: 'x' } }).success).toBe(false);
  });

  it('formulaire de la mesure : État, Échéance et Porteur typé', () => {
    const champs = PILOTAGE_FIELDS.measure!;
    expect(champs.map((f) => [f.key, f.label, f.type ?? 'text'])).toEqual([
      ['implementation', 'Mise en œuvre', 'text'],
      ['verification', 'Vérification attendue', 'text'],
      ['implementationState', 'État', 'select'],
      ['dueAt', 'Échéance', 'date'],
      ['responsable', 'Porteur', 'responsable'],
    ]);
    expect(champs[2]!.options).toEqual([
      { value: '', label: 'Non renseigné' },
      { value: 'in_place', label: 'En place' },
      { value: 'in_progress', label: 'En cours' },
      { value: 'planned', label: 'Prévue' },
    ]);
    expect(champs[4]!.hint).toContain('n’ouvre l’accès à la mesure à personne');
  });
});

describe('étude : date d’évaluation et prochaine revue', () => {
  const etude = PILOTAGE_SCHEMAS.risk_study;
  it('dates facultatives, réelles, et la revue ne précède pas l’évaluation', () => {
    expect(etude.parse({})).toMatchObject({ assessedAt: '', reviewAt: '' });
    expect(etude.parse({ assessedAt: '2026-12-03' })).toMatchObject({ assessedAt: '2026-12-03', reviewAt: '' });
    expect(etude.parse({ reviewAt: '2027-12-03' })).toMatchObject({ assessedAt: '', reviewAt: '2027-12-03' });
    expect(etude.safeParse({ assessedAt: '2026-12-03', reviewAt: '2026-12-03' }).success).toBe(true);
    expect(etude.safeParse({ assessedAt: '2026-12-03', reviewAt: '2027-06-03' }).success).toBe(true);
    const r = etude.safeParse({ assessedAt: '2026-12-03', reviewAt: '2026-12-02' });
    expect(messages(r)).toEqual([
      'reviewAt : La prochaine revue ne peut pas précéder la date d’évaluation de l’étude.',
    ]);
    expect(etude.safeParse({ assessedAt: '2026-02-30' }).success).toBe(false);
  });
  it('formulaire de l’étude : « Évaluée le » et « Prochaine revue »', () => {
    const champs = PILOTAGE_FIELDS.risk_study!;
    expect(champs.filter((f) => ['assessedAt', 'reviewAt'].includes(f.key))).toEqual([
      expect.objectContaining({ key: 'assessedAt', label: 'Évaluée le', type: 'date' }),
      expect.objectContaining({ key: 'reviewAt', label: 'Prochaine revue', type: 'date' }),
    ]);
  });
});

describe('échéance affichée d’une mesure', () => {
  const actions = [
    { id: 'b', dueAt: '2027-05-01T09:00:00.000Z', ouverte: true },
    { id: 'a', dueAt: '2027-02-01T09:00:00.000Z', ouverte: false },
    { id: 'c', dueAt: '2027-03-15T09:00:00.000Z', ouverte: true },
    { id: 'd', dueAt: null, ouverte: true },
  ];
  it('celle de la mesure d’abord, même si une action ouverte est plus proche', () => {
    expect(echeanceMesure({ dueAt: '2027-12-31' }, actions)).toEqual({ date: '2027-12-31', origine: 'mesure' });
  });
  it('à défaut, la plus proche des actions liées encore ouvertes, « d’après l’action »', () => {
    expect(echeanceMesure({ dueAt: '' }, actions)).toEqual({ date: '2027-03-15', origine: 'action', actionId: 'c' });
    expect(echeanceMesure({}, actions)).toEqual({ date: '2027-03-15', origine: 'action', actionId: 'c' });
    // Une échéance dépassée reste la plus proche : elle n'est pas masquée.
    expect(echeanceMesure({}, [...actions, { id: 'e', dueAt: '2020-01-01', ouverte: true }])).toEqual({
      date: '2020-01-01',
      origine: 'action',
      actionId: 'e',
    });
    // À échéance égale, le choix est stable.
    expect(
      echeanceMesure({}, [
        { id: 'z', dueAt: '2027-01-01', ouverte: true },
        { id: 'y', dueAt: '2027-01-01T18:00:00.000Z', ouverte: true },
      ]),
    ).toEqual({ date: '2027-01-01', origine: 'action', actionId: 'y' });
  });
  it('rien sans échéance connue ; dates illisibles et actions terminées ignorées', () => {
    expect(echeanceMesure({}, [])).toBeNull();
    expect(echeanceMesure({ dueAt: 'bientôt' }, [{ id: 'a', dueAt: '2027-01-01', ouverte: false }])).toBeNull();
    expect(echeanceMesure({}, [{ id: 'a', dueAt: '2027-02-30', ouverte: true }])).toBeNull();
  });
  it('ne modifie ni la mesure ni les actions', () => {
    const mesure = Object.freeze({ dueAt: '' });
    const liste = Object.freeze(actions.map((a) => Object.freeze({ ...a })));
    expect(() => echeanceMesure(mesure, liste)).not.toThrow();
  });
});

it('borne les pictogrammes et réserve les références de logo aux fournisseurs', () => {
  const data = scenario.parse({ enterIcon: 'usb', enterSupplierRef: 'legacy:suppliers:demo' });
  expect(data.enterIcon).toBe('usb');
  expect(grcReferences(data)).toContain('legacy:suppliers:demo');
  expect(referencesTypees('operational_scenario', data)).toEqual([
    { champ: 'enterSupplierRef', ref: 'legacy:suppliers:demo', cibles: ['legacy:suppliers'] },
  ]);
  expect(scenario.safeParse({ knowIcon: 'https://example.invalid/icon.svg' }).success).toBe(false);
  expect(scenario.safeParse({ findSupplierRef: 'legacy:items:demo' }).success).toBe(false);
  expect(scenario.safeParse({ exploitIcon: null, exploitSupplierRef: null }).success).toBe(true);
});
