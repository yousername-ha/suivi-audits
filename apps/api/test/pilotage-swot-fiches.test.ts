/* SWOT d'un processus construit depuis les fiches du registre (ADR 0116) : forces (indicateurs et objectifs atteints),
   faiblesses (constats ouverts classés, indicateurs non atteints), opportunités (pistes de progrès ouvertes), menaces
   (risques, niveau résiduel le plus élevé d'abord), puis lignes saisies des analyses. Droits : pilotage en lecture, module
   de chaque fiche, périmètre, registres restreints. Données fictives. */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SwotFiches, type ElementSwot } from '@suivi/shared';
import { DEFAULT_SMSI } from '../src/grc/core.js';
import { Agent, createTestApp, login, makeUser, seedState, type TestApp } from './helpers.js';

let t: TestApp, admin: Agent, lecteur: Agent, pilotageSeul: Agent, sansDroit: Agent;
let autre: string, processusNatif: string;
const ids: Record<string, string> = {};
const racine = `/api/grc/${DEFAULT_SMSI}`;
const url = (ref: string, smsi = DEFAULT_SMSI) =>
  `/api/grc/${smsi}/pilotage/swot/fiches?processus=${encodeURIComponent(ref)}`;
const lire = async (a: Agent, ref = 'legacy:processes:PR1', smsi = DEFAULT_SMSI) => {
  const r = await a.get(url(ref, smsi));
  expect(r.statusCode, r.body).toBe(200);
  return SwotFiches.parse(r.json());
};
const resume = (elements: ElementSwot[]) => elements.map((e) => `${e.quadrant} ${e.source} ${e.intitule}`);

/** Méthode fictive : trois niveaux de risque, du plus faible au plus élevé. */
const methode = {
  name: 'Méthode fictive',
  family: 'custom',
  levels: [
    { id: 'bas', label: 'Faible', color: '#718975', acceptability: 'acceptable' },
    { id: 'moyen', label: 'Modéré', color: '#9A8B64', acceptability: 'conditional' },
    { id: 'haut', label: 'Élevé', color: '#A36F65', acceptability: 'unacceptable' },
  ],
};

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'swf_admin', 'admin'));
  lecteur = await login(t, await makeUser(t, 'swf_lecteur', 'ro'));
  pilotageSeul = await login(t, await makeUser(t, 'swf_pilotage', 'ro', { modules: ['pilotage'] }));
  sansDroit = await login(t, await makeUser(t, 'swf_incidents', 'ro', { modules: ['incidents'] }));
  const mesure = (v: number) => [{ date: '2026-10-01', v }];
  await seedState(t, {
    processes: [
      { id: 'PR1', name: 'Accueil fictif', owner: 'Pilote fictif', family: 'Réalisation' },
      { id: 'PR2', name: 'Achats fictifs', owner: '', family: 'Support' },
    ],
    objectives: [
      { id: 'OBJ1', name: 'Objectif fictif partiel', processes: ['PR1'] },
      { id: 'OBJ2', name: 'Objectif fictif atteint', processes: ['PR1'] },
      { id: 'OBJ3', name: 'Objectif fictif sans indicateur', processes: ['PR1'] },
      { id: 'OBJ4', name: 'Objectif fictif d’un autre processus', processes: ['PR2'] },
    ],
    indicators: [
      { id: 'IND1', name: 'Taux fictif atteint', obj: 'OBJ1', dir: '≥', target: 90, values: mesure(95) },
      { id: 'IND2', name: 'Taux fictif non atteint', obj: 'OBJ1', dir: '≥', target: 90, values: mesure(80) },
      // Relié au processus par un lien transverse, sans objectif.
      { id: 'IND3', name: 'Délai fictif relié', obj: '', dir: '≤', target: 5, values: mesure(2) },
      { id: 'IND4', name: 'Taux fictif de l’objectif atteint', obj: 'OBJ2', dir: '≥', target: 50, values: mesure(60) },
      // Non mesuré et cible à définir : ni force ni faiblesse.
      { id: 'IND5', name: 'Indicateur fictif non mesuré', obj: 'OBJ1', dir: '≥', target: 1, values: [] },
      { id: 'IND6', name: 'Indicateur fictif sans cible', obj: 'OBJ1', dir: '', target: '', values: mesure(1) },
      {
        id: 'IND7',
        name: 'Indicateur fictif d’un autre processus',
        obj: 'OBJ4',
        dir: '≥',
        target: 1,
        values: mesure(2),
      },
    ],
    swots: [
      {
        id: 'SW1',
        name: 'SWOT fictif saisi',
        process: 'PR1',
        date: '2026-09-01',
        S: ['Force saisie fictive'],
        W: [],
        O: [],
        T: ['Menace saisie fictive'],
      },
    ],
  });
  // Indicateur relié par un lien transverse.
  const lien = await admin.post(`${racine}/links`, {
    source: 'legacy:indicators:IND3',
    target: 'legacy:processes:PR1',
    type: 'demonstrates',
    note: '',
  });
  expect(lien.statusCode, lien.body).toBe(200);

  // Constats : ouverts classés, fermé, observation, piste ouverte et close, sans rattachement.
  const constat = async (nom: string, data: Record<string, unknown>) => {
    const r = await admin.post(`${racine}/objects`, {
      kind: 'nonconformity',
      name: nom,
      data: { findingType: 'nonconformity', refs: ['legacy:processes:PR1'], ...data },
    });
    expect(r.statusCode, r.body).toBe(200);
    ids[nom] = r.json().id;
    return r.json().id as string;
  };
  await constat('Écart fictif mineur', { classification: 'mineure' });
  await constat('Écart fictif majeur', { classification: 'majeure' });
  await constat('Point sensible fictif', { classification: 'point_sensible' });
  await constat('Observation fictive', { findingType: 'observation' });
  await constat('Piste fictive ouverte', { findingType: 'opportunity' });
  await constat('Écart fictif sans rattachement', { classification: 'majeure', refs: [] });
  const ferme = await constat('Écart fictif clos', { classification: 'majeure' });
  const piste = await constat('Piste fictive close', { findingType: 'opportunity' });
  await t.svc.db.q(`UPDATE grc_objects SET data = jsonb_set(data, '{status}', '"closed"') WHERE id = ANY($1::uuid[])`, [
    [ferme, piste],
  ]);
  // Constat d'un registre restreint du périmètre commun : masqué au lecteur sans attribution.
  const registre = (await t.svc.db.one<{ id: string }>(
    `INSERT INTO registres(kind, name, reference_smsi_id, restricted, created_by, updated_by)
     VALUES ('ecarts', 'Registre fictif restreint', $1, true, 'test', 'test') RETURNING id`,
    [DEFAULT_SMSI],
  ))!.id;
  await t.svc.db.q('INSERT INTO registre_perimetres(registre_id, smsi_id) VALUES ($1,$2)', [registre, DEFAULT_SMSI]);
  const restreint = await constat('Écart fictif du registre restreint', { classification: 'mineure' });
  await t.svc.db.q('UPDATE grc_objects SET registre_id=$2 WHERE id=$1', [restreint, registre]);

  // Risques : rattachés par champ de liaison ou par lien, appréciés selon la méthode ; un archivé, un non rattaché.
  const version = (await t.svc.db.one<{ id: string }>(
    `INSERT INTO grc_method_versions(method_id, smsi_id, version, definition, reason, created_by)
     VALUES ($1, $2, 1, $3, 'test', 'test') RETURNING id`,
    [randomUUID(), DEFAULT_SMSI, JSON.stringify(methode)],
  ))!.id;
  const risque = async (nom: string, data: Record<string, unknown>, archive = false, smsi = DEFAULT_SMSI) => {
    const r = await t.svc.db.one<{ id: string }>(
      `INSERT INTO grc_objects(smsi_id, kind, module, name, data, archived, created_by, updated_by)
       VALUES ($1, 'risk', 'pilotage', $2, $3, $4, 'test', 'test') RETURNING id`,
      [smsi, nom, JSON.stringify(data), archive],
    );
    ids[nom] = r!.id;
    return r!.id;
  };
  let revision = 0;
  const apprecier = (id: string, niveau: string | null, decision = 'approved') =>
    t.svc.db.q(
      `INSERT INTO grc_risk_evaluations(risk_id, smsi_id, method_version_id, revision, risk_snapshot, ratings, result,
         rationale, decision, request_id, user_id, created_by)
       VALUES ($1, $2, $3, $4, '{}', '{}', $5, '', $6, $7, $8, 'test')`,
      [
        id,
        DEFAULT_SMSI,
        version,
        ++revision,
        JSON.stringify(
          niveau
            ? { residual: { level: niveau, label: methode.levels.find((l) => l.id === niveau)!.label, score: null } }
            : {},
        ),
        decision,
        randomUUID(),
        randomUUID(),
      ],
    );
  const modere = await risque('Risque fictif modéré', { assetRefs: ['legacy:processes:PR1'] });
  const eleve = await risque('Risque fictif élevé', { refs: ['legacy:processes:PR1'] });
  await risque('Risque fictif non apprécié', { assetRefs: ['legacy:processes:PR1'] });
  const relie = await risque('Risque fictif relié', {});
  await risque('Risque fictif archivé', { assetRefs: ['legacy:processes:PR1'] }, true);
  await risque('Risque fictif d’un autre processus', { assetRefs: ['legacy:processes:PR2'] });
  await apprecier(modere, 'moyen');
  await apprecier(eleve, 'haut');
  // Le niveau validé l'emporte sur une révision plus récente non validée (règle du registre des risques).
  await apprecier(eleve, 'bas', 'draft');
  await apprecier(relie, 'bas');
  const lienRisque = await admin.post(`${racine}/links`, {
    source: `object:${relie}`,
    target: 'legacy:processes:PR1',
    type: 'impacts',
    note: '',
  });
  expect(lienRisque.statusCode, lienRisque.body).toBe(200);

  // Analyse saisie à l'écran, reliée au processus par un lien.
  const swot = await admin.post(`${racine}/objects`, {
    kind: 'swot',
    name: 'SWOT fictif relié',
    data: { opportunities: 'Opportunité saisie fictive' },
  });
  expect(swot.statusCode, swot.body).toBe(200);
  ids.swot = swot.json().id;
  const lienSwot = await admin.post(`${racine}/links`, {
    source: `object:${ids.swot}`,
    target: 'legacy:processes:PR1',
    type: 'impacts',
    note: '',
  });
  expect(lienSwot.statusCode, lienSwot.body).toBe(200);

  // Autre périmètre : le lecteur n'y est pas rattaché ; un processus du Pilotage y porte un risque.
  autre = (
    await admin.post('/api/grc/smsis', { name: 'Périmètre fictif SWOT', scope: 'x', timezone: 'Europe/Paris' })
  ).json().id as string;
  const p = await admin.post(`/api/grc/${autre}/objects`, {
    kind: 'process',
    name: 'Processus fictif natif',
    data: {},
  });
  expect(p.statusCode, p.body).toBe(200);
  processusNatif = p.json().id;
  await risque('Risque fictif du processus natif', { assetRefs: [`object:${processusNatif}`] }, false, autre);
});
afterAll(() => t.close());

describe('SWOT construit depuis les fiches', () => {
  it('range les fiches par quadrant, fiches d’abord puis lignes saisies, chacune avec son lien', async () => {
    const r = await lire(admin);
    expect(r.processus).toEqual({ ref: 'legacy:processes:PR1', nom: 'Accueil fictif' });
    expect(r.tronque).toBe(false);
    expect(resume(r.elements)).toEqual([
      'S indicateur Taux fictif atteint',
      'S indicateur Délai fictif relié',
      'S indicateur Taux fictif de l’objectif atteint',
      'S objectif Objectif fictif atteint',
      'S saisi Force saisie fictive',
      'W constat Écart fictif majeur',
      'W constat Écart fictif du registre restreint',
      'W constat Écart fictif mineur',
      'W constat Point sensible fictif',
      'W indicateur Taux fictif non atteint',
      'O constat Piste fictive ouverte',
      'O saisi Opportunité saisie fictive',
      'T risque Risque fictif élevé',
      'T risque Risque fictif modéré',
      'T risque Risque fictif relié',
      'T risque Risque fictif non apprécié',
      'T saisi Menace saisie fictive',
    ]);
    const par = (intitule: string) => r.elements.find((e) => e.intitule === intitule)!;
    expect(par('Taux fictif atteint')).toEqual({
      quadrant: 'S',
      source: 'indicateur',
      ref: 'legacy:indicators:IND1',
      intitule: 'Taux fictif atteint',
      detail: '95 · cible ≥ 90',
      lien: `/pilotage/indicateurs?perimetre=${DEFAULT_SMSI}&fiche=IND1`,
      analyse: null,
    });
    expect(par('Objectif fictif atteint').detail).toBe('1/1 indicateur atteint');
    expect(par('Objectif fictif atteint').lien).toBe(`/pilotage/objectifs?perimetre=${DEFAULT_SMSI}&fiche=OBJ2`);
    expect(par('Écart fictif majeur')).toMatchObject({
      detail: 'Non-conformité majeure',
      ref: `object:${ids['Écart fictif majeur']}`,
      lien: `/pilotage/amelioration?perimetre=${DEFAULT_SMSI}&ouvrir=${ids['Écart fictif majeur']}`,
    });
    expect(par('Piste fictive ouverte').detail).toBe('Piste de progrès');
    expect(par('Risque fictif élevé')).toMatchObject({
      detail: 'Élevé',
      lien: `/pilotage/risques?perimetre=${DEFAULT_SMSI}&ouvrir=${ids['Risque fictif élevé']}`,
    });
    expect(par('Risque fictif non apprécié').detail).toBe('Non apprécié');
    expect(par('Force saisie fictive')).toEqual({
      quadrant: 'S',
      source: 'saisi',
      ref: 'legacy:swots:SW1:S:0',
      intitule: 'Force saisie fictive',
      detail: '',
      lien: null,
      analyse: 'legacy:swots:SW1',
    });
    expect(par('Opportunité saisie fictive').analyse).toBe(`object:${ids.swot}`);
    // Ni constat clos, ni observation, ni objectif partiel ou sans indicateur, ni indicateur non mesuré ou sans cible,
    // ni fiche archivée ou d'un autre processus.
    const intitules = r.elements.map((e) => e.intitule);
    for (const absent of [
      'Écart fictif clos',
      'Piste fictive close',
      'Observation fictive',
      'Écart fictif sans rattachement',
      'Objectif fictif partiel',
      'Objectif fictif sans indicateur',
      'Indicateur fictif non mesuré',
      'Indicateur fictif sans cible',
      'Indicateur fictif d’un autre processus',
      'Risque fictif archivé',
      'Risque fictif d’un autre processus',
    ])
      expect(intitules).not.toContain(absent);
  });

  it('ne crée ni ne modifie aucune fiche', async () => {
    const compte = async () => (await t.svc.db.one<{ n: number }>('SELECT count(*)::int n FROM grc_objects'))!.n;
    const avant = await compte();
    await lire(admin);
    expect(await compte()).toBe(avant);
  });

  it('processus du Pilotage : fiches de son périmètre, sans lignes historiques', async () => {
    const r = await lire(admin, `object:${processusNatif}`, autre);
    expect(r.processus.nom).toBe('Processus fictif natif');
    expect(resume(r.elements)).toEqual(['T risque Risque fictif du processus natif']);
  });

  it('processus absent, d’un autre périmètre ou référence invalide : refusé', async () => {
    expect((await admin.get(url('legacy:processes:PR9'))).statusCode).toBe(404);
    expect((await admin.get(url('legacy:processes:PR1', autre))).statusCode).toBe(404);
    expect((await admin.get(url(`object:${processusNatif}`))).statusCode).toBe(404);
    expect((await admin.get(url(`object:${ids['Risque fictif élevé']}`))).statusCode).toBe(404);
    expect((await admin.get(url('legacy:indicators:IND1'))).statusCode).toBeGreaterThanOrEqual(400);
    expect((await admin.get(url('legacy:indicators:IND1'))).statusCode).toBeLessThan(500);
    expect((await admin.get(`${racine}/pilotage/swot/fiches`)).statusCode).toBeGreaterThanOrEqual(400);
  });
});

describe('SWOT construit depuis les fiches : droits', () => {
  it('sans session : 401 ; sans le droit de lire le pilotage : 403', async () => {
    expect((await new Agent(t).get(url('legacy:processes:PR1'))).statusCode).toBe(401);
    expect((await sansDroit.get(url('legacy:processes:PR1'))).statusCode).toBe(403);
  });

  it('périmètre non lisible : 404, rien ne sort', async () => {
    const r = await lecteur.get(url(`object:${processusNatif}`, autre));
    expect(r.statusCode).toBe(404);
    expect(r.body).not.toContain('Risque fictif du processus natif');
  });

  it('registre restreint : ses constats sont masqués au lecteur sans attribution', async () => {
    const r = await lire(lecteur);
    const intitules = r.elements.map((e) => e.intitule);
    expect(intitules).not.toContain('Écart fictif du registre restreint');
    expect(intitules).toContain('Écart fictif majeur');
    expect(intitules).toContain('Risque fictif élevé');
  });

  it('module des constats illisible : leurs éléments seuls sont retirés', async () => {
    const r = await lire(pilotageSeul);
    expect(r.elements.some((e) => e.source === 'constat')).toBe(false);
    expect(resume(r.elements)).toContain('T risque Risque fictif élevé');
    expect(resume(r.elements)).toContain('S indicateur Taux fictif atteint');
  });
});
