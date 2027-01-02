/* « Conformité prouvée » (ADR 0128) : ce qui est déclaré, couvert et prouvé dans chaque périmètre, ce qui compte comme preuve,
   les droits de lecture et le détail d'une exigence. Données fictives. */
import crypto from 'node:crypto';
import {
  jourParis,
  plusUnAn,
  type ConformiteProuvee,
  type DetailExigenceProuvee,
  type FrameworkDefinition,
} from '@suivi/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, login, makeUser, type Agent, type TestApp } from './helpers.js';

const J = 86400000;
const jour = (n: number) => jourParis(new Date(Date.now() + n * J));
const exigence = (id: string, domain = 'd') => ({
  id,
  domain,
  title: `${id.slice(1)} — Exigence fictive ${id}`,
  description: 'Fictif',
  applicability: '',
  measureRefs: [],
});
const def: FrameworkDefinition = {
  name: 'Référentiel prouvé fictif',
  identifier: 'PROUVE-FICTIF',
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
  domains: [
    { id: 'd', label: 'Domaine' },
    { id: 'd2', label: 'Autre domaine' },
  ],
  requirements: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8'].map((id) => exigence(id, id === 'R8' ? 'd2' : 'd')),
};

let t: TestApp, admin: Agent, A: string, B: string, fw: string, documentRef: string;
const refExigence = (id: string) => `requirement:${fw}:1:${id}`;
const lire = async (agent = admin): Promise<ConformiteProuvee> => {
  const r = await agent.get(`/api/conformite-prouvee?frameworkId=${fw}`);
  expect(r.statusCode, r.body).toBe(200);
  return r.json();
};
const etat = async (id: string, smsi = A, agent = admin) => {
  const c = await lire(agent);
  return c.exigences.find((e) => e.id === id)!.etats[c.perimetres.findIndex((p) => p.id === smsi)];
};
const detail = async (id: string, smsi = A, agent = admin): Promise<DetailExigenceProuvee> => {
  const r = await agent.get(`/api/conformite-prouvee/${smsi}/${fw}/${id}`);
  expect(r.statusCode, r.body).toBe(200);
  return r.json();
};
const creer = async (kind: string, name: string, data: Record<string, unknown> = {}, smsi = A) => {
  const r = await admin.post(`/api/grc/${smsi}/objects`, { kind, name, data });
  expect(r.statusCode, r.body).toBe(200);
  return r.json().id as string;
};
const lier = async (source: string, target: string, type = 'implements', smsi = A) => {
  const r = await admin.post(`/api/grc/${smsi}/links`, { source, target, type, note: '' });
  expect(r.statusCode, r.body).toBeLessThan(300);
};
const versions = new Map<string, number>();
const evaluer = async (id: string, corps: Record<string, unknown> = {}, smsi = A) => {
  const cle = smsi + id;
  const r = await admin.post(
    `/api/grc/${smsi}/exigences/${fw}/${id}/evaluations`,
    {
      applicability: 'applicable',
      implementation: 'complete',
      reason: 'Évaluation fictive de recette',
      confirm: 'EVALUER',
      ...corps,
    },
    { 'if-match': `"${versions.get(cle) ?? 0}"` },
  );
  expect(r.statusCode, r.body).toBe(201);
  versions.set(cle, (versions.get(cle) ?? 0) + 1);
};
const decider = async (id: string, operation: string, result: string, date: string) => {
  const v = (await admin.get(`/api/grc/${A}/objects/${id}`)).json().version;
  const r = await admin.post(
    `/api/grc/${A}/pilotage/decisions`,
    {
      ref: 'object:' + id,
      decision: {
        operation,
        result,
        date,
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
};

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'cp_admin', 'admin'));
  const p = await admin.post('/api/library/frameworks/preview', { id: null, definition: def });
  const r = await admin.post(
    '/api/library/frameworks/publish',
    { id: null, definition: def, previewId: p.json().previewId, reason: 'Publication fictive', confirm: 'PUBLIER' },
    { 'if-match': '"0"' },
  );
  expect(r.statusCode, r.body).toBe(200);
  fw = r.json().id;
  const perimetre = async (name: string) => {
    const id = (await admin.post('/api/grc/smsis', { name, scope: 'x', timezone: 'Europe/Paris' })).json().id as string;
    const att = await admin.put(`/api/grc/${id}/framework-attachments/${fw}`, {
      version: 1,
      statut: 'applique',
      confirm: 'RATTACHER',
    });
    expect(att.statusCode, att.body).toBe(200);
    return id;
  };
  A = await perimetre('Site A fictif');
  B = await perimetre('Site B fictif');
  const doc = await admin.req('POST', '/api/documents', {
    body: Buffer.from('Justificatif fictif'),
    headers: {
      'x-file-name': 'preuve.txt',
      'x-meta': encodeURIComponent(JSON.stringify({ title: 'Justificatif fictif' })),
    },
  });
  expect(doc.statusCode, doc.body).toBe(201);
  documentRef = `document:${doc.json().id}:1`;
});
afterAll(() => t.close());

describe('état de chaque exigence', () => {
  it('rien, puis déclarée, puis couverte par une mesure en place seulement', async () => {
    expect(await etat('R1')).toBe('rien');
    await evaluer('R1');
    expect(await etat('R1')).toBe('declaree');
    const m = await creer('measure', 'Mesure prévue fictive', { implementationState: 'planned' });
    await lier('object:' + m, refExigence('R1'));
    expect(await etat('R1')).toBe('declaree');
    expect((await detail('R1')).mesures).toEqual([
      { id: m, nom: 'Mesure prévue fictive', nature: 'mesure', enPlace: false },
    ]);
    const ok = await creer('measure', 'Mesure en place fictive', { implementationState: 'in_place' });
    await lier('object:' + ok, refExigence('R1'));
    expect(await etat('R1')).toBe('couverte');
  });

  it('une exigence exclue sort du calcul et rien ne passe d’un périmètre à l’autre', async () => {
    await evaluer('R2', { applicability: 'exclue', implementation: 'aucune', justification: 'Hors périmètre fictif' });
    expect(await etat('R2')).toBe('exclue');
    expect(await etat('R2', B)).toBe('rien');
    expect(await etat('R1', B)).toBe('rien');
  });

  it('un test d’efficacité conforme prouve un an ; un test non conforme plus récent annule', async () => {
    await evaluer('R3', { testedAt: jour(-30), testResult: 'conforme' });
    expect(await etat('R3')).toBe('prouvee');
    expect((await detail('R3')).preuve).toMatchObject({ nature: 'test', id: null, jusquau: plusUnAn(jour(-30)) });
    await evaluer('R3', { testedAt: jour(-400), testResult: 'conforme' });
    expect(await etat('R3')).toBe('perimee');
    await evaluer('R3', { testedAt: jour(-1), testResult: 'non_conforme' });
    const d = await detail('R3');
    expect(d).toMatchObject({ etat: 'declaree', preuve: null, testNonConforme: jour(-1) });
  });

  it('une preuve acceptée, rattachée à la mesure, compte jusqu’à sa date ; une preuve non examinée ne compte pas', async () => {
    await evaluer('R4');
    const m = await creer('measure', 'Mesure documentée fictive');
    await lier('object:' + m, refExigence('R4'));
    const p = await creer('evidence', 'Compte rendu fictif', {
      source: 'Document fictif',
      documentRefs: [documentRef],
      refs: [],
      validUntil: jour(40),
    });
    await lier('object:' + p, 'object:' + m, 'demonstrates');
    expect(await etat('R4')).toBe('couverte');
    await decider(p, 'proof_review', 'accepted', jour(-2));
    expect(await etat('R4')).toBe('prouvee');
    expect((await detail('R4')).preuve).toEqual({
      nature: 'preuve',
      id: p,
      nom: 'Compte rendu fictif',
      le: jour(-2),
      jusquau: jour(40),
    });
    await t.svc.db.q(`UPDATE grc_objects SET data=jsonb_set(data,'{validUntil}',to_jsonb($2::text)) WHERE id=$1`, [
      p,
      jour(-1),
    ]);
    expect(await etat('R4')).toBe('perimee');
  });

  it('un contrôle réussi prouve jusqu’à sa prochaine échéance, un contrôle raté ne prouve rien', async () => {
    await evaluer('R5');
    const c = await creer('control', 'Contrôle fictif', {
      objective: 'Objectif fictif',
      method: 'Méthode fictive',
      criteria: 'Critères fictifs',
      dueAt: jour(60),
      refs: [],
    });
    await lier('object:' + c, refExigence('R5'));
    expect(await etat('R5')).toBe('couverte');
    await decider(c, 'control_execution', 'pass', jour(-1));
    expect((await detail('R5')).preuve).toMatchObject({ nature: 'controle', id: c, jusquau: jour(60) });
    expect(await etat('R5')).toBe('prouvee');
    await decider(c, 'control_execution', 'fail', jour(0));
    expect(await etat('R5')).toBe('couverte');
  });

  it('une tâche récurrente réalisée ne prouve qu’avec une trace, par la mesure qu’elle contrôle', async () => {
    await evaluer('R6');
    const m = await creer('measure', 'Mesure contrôlée fictive');
    await lier('object:' + m, refExigence('R6'));
    const serie = await creer('task_series', 'Revue fictive', {
      description: '',
      ownerId: null,
      category: 'action',
      priority: 'normal',
      refs: ['object:' + m],
      recurrence: {
        active: true,
        unit: 'month',
        interval: 1,
        start: jour(-3),
        time: '09:00',
        timezone: 'Europe/Paris',
        until: null,
        count: 2,
        reminderDays: 7,
      },
    });
    await t.svc.grc.tasks.tick();
    const d0 = await detail('R6');
    expect(d0.etat).toBe('couverte');
    expect(d0.taches).toEqual([
      { id: serie, nom: 'Revue fictive', prochaine: { id: expect.any(String), le: jour(-3) } },
    ]);
    const occ = d0.taches[0]!.prochaine!.id;
    const valider = (corps: Record<string, unknown>) =>
      admin.post(`/api/grc/${A}/objects/${occ}/validations`, {
        requestId: crypto.randomUUID(),
        result: 'ok',
        ...corps,
      });
    const sans = await valider({});
    expect(sans.statusCode, sans.body).toBe(201);
    expect(await etat('R6')).toBe('couverte');
    const re = await admin.post(`/api/grc/${A}/objects/${occ}/validations/reouverture`, {
      requestId: crypto.randomUUID(),
      reason: 'La pièce manque.',
    });
    expect(re.statusCode, re.body).toBe(201);
    const avec = await valider({ proofRef: documentRef });
    expect(avec.statusCode, avec.body).toBe(201);
    const d = await detail('R6');
    expect(d.etat).toBe('prouvee');
    expect(d.preuve).toMatchObject({ nature: 'tache', id: occ, nom: 'Revue fictive', le: jour(0) });
    expect(d.preuve!.jusquau > jour(20)).toBe(true);
  });

  it('une action reliée n’est pas une mesure ; elle est proposée tant qu’elle est ouverte', async () => {
    await evaluer('R7', { implementation: 'partielle' });
    const a = await creer('action', 'Action fictive', {
      description: '',
      status: 'todo',
      ownerId: null,
      startAt: null,
      dueAt: null,
      priority: 'normal',
      category: 'action',
      justification: '',
      reminderDays: 7,
      dependencies: [],
    });
    await lier('object:' + a, refExigence('R7'));
    expect(await detail('R7')).toMatchObject({
      etat: 'declaree',
      mesures: [],
      action: { id: a, nom: 'Action fictive', close: false },
    });
  });
});

describe('lecture et droits', () => {
  it('référentiel, périmètres, domaines et code de chaque exigence', async () => {
    const c = await lire();
    expect(c.referentielId).toBe(fw);
    expect(c.perimetres.map((p) => p.nom)).toEqual(['Site A fictif', 'Site B fictif']);
    expect(c.domaines).toEqual([
      { id: 'd', nom: 'Domaine' },
      { id: 'd2', nom: 'Autre domaine' },
    ]);
    expect(c.exigences.at(-1)).toMatchObject({ id: 'R8', code: '8', nom: 'Exigence fictive R8', domaine: 'd2' });
    expect(c.partiel).toBe(false);
  });

  const membre = async (nom: string, modules?: string[]) => {
    const u = await makeUser(t, nom, 'ro', { modules });
    for (const smsi of [A, B])
      expect((await admin.put(`/api/grc/${smsi}/members`, { userId: u.id, write: false })).statusCode).toBe(204);
    return login(t, u);
  };

  it('un lecteur voit l’état, sans pouvoir agir ; sans droit sur la conformité, refus', async () => {
    const lecteur = await membre('cp_lecteur');
    expect(await etat('R4', A, lecteur)).toBe('perimee');
    expect((await detail('R4', A, lecteur)).peut).toEqual({
      evaluer: false,
      agir: false,
      relier: false,
      planifier: false,
    });
    expect((await detail('R4')).peut).toEqual({ evaluer: true, agir: true, relier: true, planifier: true });
    const sans = await membre('cp_sans', ['documents']);
    expect((await sans.get('/api/conformite-prouvee')).statusCode).toBe(403);
    expect((await sans.get(`/api/conformite-prouvee/${A}/${fw}/R4`)).statusCode).toBe(403);
  });

  it('un élément que la personne ne peut pas lire n’est ni compté ni nommé, et la réponse le dit', async () => {
    const partiel = await membre('cp_partiel', ['conformite', 'audit']);
    expect(await etat('R4', A, partiel)).toBe('couverte');
    expect((await lire(partiel)).partiel).toBe(true);
    const d = await detail('R4', A, partiel);
    expect(d).toMatchObject({ preuve: null, partiel: true });
    expect(JSON.stringify(d)).not.toContain('Compte rendu fictif');
  });

  it('un périmètre non partagé avec la personne n’apparaît pas', async () => {
    const u = await makeUser(t, 'cp_site_a', 'ro');
    await admin.put(`/api/grc/${A}/members`, { userId: u.id, write: false });
    const a = await login(t, u);
    expect((await lire(a)).perimetres.map((p) => p.nom)).toEqual(['Site A fictif']);
    expect((await a.get(`/api/conformite-prouvee/${B}/${fw}/R1`)).statusCode).toBeGreaterThanOrEqual(403);
  });

  it('exigence, périmètre ou référentiel inconnus : 404', async () => {
    expect((await admin.get(`/api/conformite-prouvee/${A}/${fw}/ZZ`)).statusCode).toBe(404);
    expect((await admin.get(`/api/conformite-prouvee/${crypto.randomUUID()}/${fw}/R1`)).statusCode).toBe(404);
    expect((await admin.get(`/api/conformite-prouvee?frameworkId=${crypto.randomUUID()}`)).statusCode).toBe(404);
  });
});
