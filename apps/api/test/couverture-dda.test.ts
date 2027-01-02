/* Une seule source de l'applicabilité (BUG-063) : à défaut d'évaluation enregistrée, la couverture d'un référentiel reprend la
   décision de la déclaration d'applicabilité portant le même identifiant d'exigence. Données fictives. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FrameworkDefinition } from '@suivi/shared';
import { createTestApp, login, makeUser, seedState, type Agent, type TestApp } from './helpers.js';

let t: TestApp, admin: Agent, smsi: string, fw: string;
const def: FrameworkDefinition = {
  name: 'Référentiel de couverture',
  identifier: 'COUV-FICTIF',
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
  requirements: [
    {
      id: 'R1',
      domain: 'd',
      title: 'Première exigence fictive',
      description: 'Fictif',
      applicability: '',
      measureRefs: [],
    },
    {
      id: 'R2',
      domain: 'd',
      title: 'Deuxième exigence fictive',
      description: 'Fictif',
      applicability: '',
      measureRefs: [],
    },
  ],
};

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'cdda_admin', 'admin'));
  const p = await admin.post('/api/library/frameworks/preview', { id: null, definition: def });
  const r = await admin.post(
    '/api/library/frameworks/publish',
    { id: null, definition: def, previewId: p.json().previewId, reason: 'Publication fictive', confirm: 'PUBLIER' },
    { 'if-match': '"0"' },
  );
  expect(r.statusCode, r.body).toBe(200);
  fw = r.json().id;
  smsi = (await admin.post('/api/grc/smsis', { name: 'Périmètre DdA', scope: 'x', timezone: 'Europe/Paris' })).json()
    .id;
  const att = await admin.put(`/api/grc/${smsi}/framework-attachments/${fw}`, {
    version: 1,
    statut: 'applique',
    confirm: 'RATTACHER',
  });
  expect(att.statusCode, att.body).toBe(200);
  // La déclaration est celle du périmètre (BUG-062) : les décisions se prennent sous ce périmètre.
  await seedState(t, {
    items: [
      { id: 'R1', ref: 'A', num: '1', title: 'Mesure R1', afnor: {}, interne: {} },
      { id: 'R2', ref: 'A', num: '2', title: 'Mesure R2', afnor: {}, interne: {} },
    ],
  });
  expect((await admin.patch(`/api/dda/R1?smsi=${smsi}`, { app: 'oui' })).statusCode).toBe(200);
  expect((await admin.patch(`/api/dda/R1?smsi=${smsi}`, { level: 'Total', just: 'Décision fictive' })).statusCode).toBe(
    200,
  );
  expect(
    (await admin.patch(`/api/dda/R2?smsi=${smsi}`, { app: 'non', just: 'Hors périmètre fictif' })).statusCode,
  ).toBe(200);
});
afterAll(() => t.close());

describe('couverture et déclaration d’applicabilité', () => {
  it('reprend l’applicabilité et le niveau de la DdA pour les exigences non évaluées', async () => {
    const r = await admin.get(`/api/grc/${smsi}/couverture?frameworkId=${fw}`);
    expect(r.statusCode, r.body).toBe(200);
    const detail = r.json().detail as { id: string; etat: string }[];
    expect(detail.find((d) => d.id === 'R1')!.etat).toBe('implemente');
    expect(detail.find((d) => d.id === 'R2')!.etat).toBe('non_applicable');
    expect(r.json().frameworks[0].etats).toMatchObject({ aDeterminer: 0 });
  });

  it('une clause obligatoire de l’ISO 27001 reprend son niveau sans applicabilité à décider', async () => {
    const iso: FrameworkDefinition = {
      ...def,
      identifier: 'iso-27001-fictif',
      domains: [
        { id: 'clause_4', label: 'Clause 4' },
        { id: 'annexe_a_5', label: 'Annexe A.5' },
      ],
      requirements: [
        { ...def.requirements[0]!, id: 'R1', domain: 'annexe_a_5' },
        { ...def.requirements[0]!, id: 'C4', domain: 'clause_4' },
        { ...def.requirements[0]!, id: 'R3', domain: 'annexe_a_5' },
      ],
    };
    const p = await admin.post('/api/library/frameworks/preview', { id: null, definition: iso });
    const pub = await admin.post(
      '/api/library/frameworks/publish',
      { id: null, definition: iso, previewId: p.json().previewId, reason: 'Publication fictive', confirm: 'PUBLIER' },
      { 'if-match': '"0"' },
    );
    expect(pub.statusCode, pub.body).toBe(200);
    const id = pub.json().id as string;
    const att = await admin.put(`/api/grc/${smsi}/framework-attachments/${id}`, {
      version: 1,
      statut: 'applique',
      confirm: 'RATTACHER',
    });
    expect(att.statusCode, att.body).toBe(200);
    for (const mesure of ['C4', 'R3'])
      await t.svc.db.q(
        `INSERT INTO dda_perimetres(smsi_id, mesure_id, data, updated_by) VALUES ($1,$2,'{"app":"","level":"Partiel"}'::jsonb,'recette')`,
        [smsi, mesure],
      );
    const detail = (await admin.get(`/api/grc/${smsi}/couverture?frameworkId=${id}`)).json().detail as {
      id: string;
      etat: string;
      evaluation: unknown;
    }[];
    expect(detail.find((d) => d.id === 'C4')!.etat).toBe('partiel');
    // Une mesure de l'Annexe A sans décision d'applicabilité reste à déterminer.
    expect(detail.find((d) => d.id === 'R3')!.evaluation).toBeNull();
  });
});
