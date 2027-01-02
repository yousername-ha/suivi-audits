/* « Fiche d'une mesure » (ADR 0129) : tenue sur douze mois, ce que la mesure protège, effet de son arrêt et droits de lecture.
   Données fictives. */
import crypto from 'node:crypto';
import { jourParis, type FicheMesure, type FrameworkDefinition } from '@suivi/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, login, makeUser, type Agent, type TestApp } from './helpers.js';

const jour = (n: number) => jourParis(new Date(Date.now() + n * 86400000));
const def: FrameworkDefinition = {
  name: 'Référentiel de mesure fictif',
  identifier: 'MESURE-FICTIF',
  source: {
    organisation: 'Organisation fictive',
    document: 'Document de recette',
    url: 'https://example.invalid/recette',
    version: '1',
    date: '2026-10-18',
    license: 'Données fictives de test',
    verifiedAt: '',
    normative: false,
    status: 'organisation',
  },
  domains: [{ id: 'd', label: 'Domaine' }],
  requirements: ['R1', 'R2'].map((id) => ({
    id,
    domain: 'd',
    title: `${id.slice(1)} — Exigence fictive ${id}`,
    description: 'Fictif',
    applicability: '',
    measureRefs: [],
  })),
};
let t: TestApp, admin: Agent, S: string, fw: string, mesure: string, documentRef: string;
const fiche = async (agent = admin, id = mesure): Promise<FicheMesure> => {
  const r = await agent.get(`/api/grc/${S}/mesures/${id}/fiche`);
  expect(r.statusCode, r.body).toBe(200);
  return r.json();
};
const creer = async (kind: string, name: string, data: Record<string, unknown> = {}) => {
  const r = await admin.post(`/api/grc/${S}/objects`, { kind, name, data });
  expect(r.statusCode, r.body).toBe(200);
  return r.json().id as string;
};
const lier = async (source: string, target: string, type: string) => {
  const r = await admin.post(`/api/grc/${S}/links`, { source, target, type, note: '' });
  expect(r.statusCode, r.body).toBeLessThan(300);
};
const serie = (refs: string[], start: string, extra: Record<string, unknown> = {}) => ({
  description: '',
  ownerId: null,
  category: 'action',
  priority: 'normal',
  refs,
  recurrence: {
    active: true,
    unit: 'day',
    interval: 1,
    start,
    time: '09:00',
    timezone: 'Europe/Paris',
    until: null,
    count: 4,
    reminderDays: 0,
    ...extra,
  },
});

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'fm_admin', 'admin'));
  const p = await admin.post('/api/library/frameworks/preview', { id: null, definition: def });
  const r = await admin.post(
    '/api/library/frameworks/publish',
    { id: null, definition: def, previewId: p.json().previewId, reason: 'Publication fictive', confirm: 'PUBLIER' },
    { 'if-match': '"0"' },
  );
  expect(r.statusCode, r.body).toBe(200);
  fw = r.json().id;
  S = (await admin.post('/api/grc/smsis', { name: 'Site fictif', scope: 'x', timezone: 'Europe/Paris' })).json().id;
  const att = await admin.put(`/api/grc/${S}/framework-attachments/${fw}`, {
    version: 1,
    statut: 'applique',
    confirm: 'RATTACHER',
  });
  expect(att.statusCode, att.body).toBe(200);
  const doc = await admin.req('POST', '/api/documents', {
    body: Buffer.from('Justificatif fictif'),
    headers: {
      'x-file-name': 'preuve.txt',
      'x-meta': encodeURIComponent(JSON.stringify({ title: 'Justificatif fictif' })),
    },
  });
  documentRef = `document:${doc.json().id}:1`;
  mesure = await creer('measure', 'Revue des comptes fictive', { implementationState: 'in_place' });
});
afterAll(() => t.close());

describe('tenue', () => {
  it('une mesure sans contrôle n’est pas mesurable', async () => {
    const f = await fiche();
    expect(f).toMatchObject({
      nom: 'Revue des comptes fictive',
      perimetre: { id: S, nom: 'Site fictif' },
      miseEnOeuvre: 'in_place',
      porteur: '',
      tenue: { part: null, etat: 'inconnue' },
      taches: [],
      exigences: [],
      partiel: false,
      peut: { modifier: true, planifier: true },
    });
  });

  it('les occurrences de ses tâches comptent : à temps, non réalisée, sans réponse ; celle du jour attend encore', async () => {
    const s = await creer('task_series', 'Contrôler les comptes', serie(['object:' + mesure], jour(-3)));
    await creer('task_series', 'Sans rapport', serie([], jour(-3)));
    await t.svc.grc.tasks.tick();
    const occ = (
      await t.svc.db.q<{ id: string; due: string }>(
        `SELECT id, data->>'dueAt' AS due FROM grc_objects WHERE data->>'seriesId'=$1 ORDER BY data->>'dueAt'`,
        [s],
      )
    ).rows;
    expect(occ.map((o) => jourParis(new Date(o.due)))).toEqual([jour(-3), jour(-2), jour(-1), jour(0)]);
    let f = await fiche();
    expect(f.tenue).toMatchObject({ part: 0, attendus: 3, issues: { manquant: 3 } });
    expect(f.taches).toEqual([
      {
        id: s,
        nom: 'Contrôler les comptes',
        frequence: 'Journalier',
        active: true,
        prochaine: { id: occ[0]!.id, le: jour(-3), enRetard: true },
      },
    ]);
    const valider = async (i: number, result: string) => {
      const r = await admin.post(`/api/grc/${S}/objects/${occ[i]!.id}/validations`, {
        requestId: crypto.randomUUID(),
        result,
        comment: 'Compte rendu fictif de recette',
      });
      expect(r.statusCode, r.body).toBe(201);
    };
    for (const [i, r] of ['ok', 'ko', 'na', 'ok'].entries()) await valider(i, r);
    f = await fiche();
    // Validée aujourd'hui pour il y a trois jours : en retard. « Non applicable » sort du compte.
    expect(f.tenue).toMatchObject({
      part: 33,
      etat: 'ne_tient_pas',
      attendus: 3,
      issues: { a_temps: 1, en_retard: 1, non_concluant: 1, manquant: 0 },
    });
    expect(f.taches[0]!.prochaine).toBeNull();
  });

  it('un contrôle compte à chaque réalisation, puis manque une fois son échéance dépassée', async () => {
    const m = await creer('measure', 'Mesure contrôlée fictive');
    const c = await creer('control', 'Contrôle fictif', {
      objective: 'Objectif fictif',
      method: 'Méthode fictive',
      criteria: 'Critères fictifs',
      dueAt: jour(-5),
      refs: ['object:' + m],
    });
    expect((await fiche(admin, m)).controles).toEqual([
      { id: c, nom: 'Contrôle fictif', echeance: jour(-5), enRetard: true, resultat: '' },
    ]);
    const v = (await admin.get(`/api/grc/${S}/objects/${c}`)).json().version;
    const r = await admin.post(
      `/api/grc/${S}/pilotage/decisions`,
      {
        ref: 'object:' + c,
        decision: {
          operation: 'control_execution',
          result: 'pass',
          date: jour(-6),
          note: 'Justification détaillée de la recette',
          refs: [documentRef],
          requestId: crypto.randomUUID(),
          step: '',
          createFinding: false,
          createAction: false,
          confirm: 'ENREGISTRER',
        },
      },
      { 'if-match': `"${v}"` },
    );
    expect(r.statusCode, r.body).toBeLessThan(300);
    const f = await fiche(admin, m);
    expect(f.tenue).toMatchObject({ part: 100, attendus: 1 });
    expect(f.controles[0]).toMatchObject({ enRetard: false, resultat: 'pass' });
  });
});

describe('indicateurs', () => {
  it('ceux que ses tâches alimentent, avec valeur, cible et état', async () => {
    const poster = async (url: string, corps: unknown) => {
      const r = await admin.post(url, corps);
      expect(r.statusCode, r.body).toBeLessThan(300);
      return r.json().id as string;
    };
    const m = await creer('measure', 'Mesure chiffrée fictive');
    const metrique = await poster(`/api/grc/${S}/pilotage/metriques`, { nom: 'Comptes fictifs revus', unite: '' });
    const objectif = await poster(`/api/grc/${S}/pilotage/objectifs/objectives`, { name: 'Objectif fictif' });
    const indicateur = await poster(`/api/grc/${S}/pilotage/objectifs/indicators`, {
      name: 'Comptes revus',
      obj: objectif,
      dir: '≥',
      target: 10,
      unite: '',
      formule: `{${metrique}}`,
    });
    const s = await creer('task_series', 'Compter les comptes', {
      ...serie(['object:' + m], jour(0), { count: 1 }),
      metriques: [metrique],
    });
    expect((await fiche(admin, m)).indicateurs).toEqual([
      { id: indicateur, nom: 'Comptes revus', valeur: '–', cible: '≥ 10', etat: 'na' },
    ]);
    await t.svc.grc.tasks.tick();
    const occ = await t.svc.db.q<{ id: string }>(`SELECT id FROM grc_objects WHERE data->>'seriesId'=$1`, [s]);
    const r = await admin.post(`/api/grc/${S}/objects/${occ.rows[0]!.id}/validations`, {
      requestId: crypto.randomUUID(),
      result: 'ok',
      mesures: [{ id: metrique, value: '12' }],
    });
    expect(r.statusCode, r.body).toBe(201);
    const f = await fiche(admin, m);
    expect(f.indicateurs).toEqual([expect.objectContaining({ valeur: '12', etat: 'ok' })]);
    expect(f.tenue.part).toBe(100);
  });
});

describe('ce qu’elle protège', () => {
  it('exigences avec et sans la mesure, risque traité, constat et action reliés', async () => {
    const ref = (id: string) => `requirement:${fw}:1:${id}`;
    await lier('object:' + mesure, ref('R1'), 'implements');
    await lier('object:' + mesure, ref('R2'), 'related_to');
    const constat = await creer('nonconformity', 'Constat fictif', { refs: ['object:' + mesure] });
    const action = await creer('action', 'Action fictive', {
      description: '',
      status: 'todo',
      ownerId: null,
      startAt: null,
      dueAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      priority: 'normal',
      category: 'action',
      justification: '',
      reminderDays: 7,
      dependencies: [],
    });
    await lier('object:' + action, 'object:' + mesure, 'implements');
    const methode = (await admin.get(`/api/grc/${S}/methods`)).json() as { id: string; version: number }[];
    const risque = await t.svc.db.q<{ id: string }>(
      `INSERT INTO grc_objects(smsi_id,kind,module,name,data,created_by,updated_by) VALUES($1,'risk','pilotage','Risque fictif',$2,'recette','recette') RETURNING id`,
      [S, JSON.stringify({ code: 'R03', methodId: methode[0]?.id ?? crypto.randomUUID(), methodVersion: 1 })],
    );
    await creer('treatment', 'Traitement fictif', {
      riskRefs: ['object:' + risque.rows[0]!.id],
      measureRefs: ['object:' + mesure],
    });
    const f = await fiche();
    expect(f.exigences).toEqual([
      {
        ref: ref('R1'),
        code: '1',
        nom: 'Exigence fictive R1',
        referentiel: 'Référentiel de mesure fictif',
        etat: 'couverte',
        sansElle: 'rien',
        couverte: true,
      },
      expect.objectContaining({ ref: ref('R2'), etat: 'rien', sansElle: 'rien', couverte: false }),
    ]);
    expect(f.risques).toEqual([{ id: risque.rows[0]!.id, code: 'R03', nom: 'Risque fictif', niveau: null }]);
    expect(f.constats).toEqual([{ id: constat, nom: 'Constat fictif', etat: 'open' }]);
    expect(f.actions).toEqual([expect.objectContaining({ id: action, close: false, enRetard: true })]);
  });
});

describe('droits', () => {
  const membre = async (nom: string, modules: string[], acces = true) => {
    const u = await makeUser(t, nom, 'ro', { modules });
    if (acces) expect((await admin.put(`/api/grc/${S}/members`, { userId: u.id, write: false })).statusCode).toBe(204);
    return login(t, u);
  };
  it('ce qui n’est pas lisible n’est ni montré ni compté, et la page le dit', async () => {
    const f = await fiche(await membre('fm_audit', ['audit']));
    expect(f).toMatchObject({
      tenue: { part: null },
      taches: [],
      risques: [],
      constats: [],
      actions: [],
      partiel: true,
      peut: { modifier: false, planifier: false },
    });
    expect(f.exigences.map((e) => e.etat)).toEqual([null, null]);
  });
  it('sans droit de lecture, hors périmètre, ou fiche d’un autre type : refus', async () => {
    const url = `/api/grc/${S}/mesures/${mesure}/fiche`;
    expect((await (await membre('fm_doc', ['documents'])).get(url)).statusCode).toBe(403);
    expect((await (await membre('fm_dehors', ['audit'], false)).get(url)).statusCode).toBeGreaterThanOrEqual(403);
    const c = (await fiche()).constats[0]!.id;
    expect((await admin.get(`/api/grc/${S}/mesures/${c}/fiche`)).statusCode).toBe(404);
  });
});
