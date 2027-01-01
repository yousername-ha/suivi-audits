/* « Mon travail » (ADR 0125) : qui voit quoi, ce qui en sort après une réponse, « Je m'en charge » et l'origine d'un élément.
   Données fictives. */
import crypto from 'node:crypto';
import { methodTemplate, type MonTravail } from '@suivi/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Agent, createTestApp, login, makeUser, type TestApp, type TestUser } from './helpers.js';

const J = 86400000;
const dans = (jours: number) => new Date(Date.now() + jours * J).toISOString();
const jour = (jours: number) => dans(jours).slice(0, 10);
const donnees = (extra: Record<string, unknown> = {}) => ({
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
  ...extra,
});

let t: TestApp, admin: Agent;
let aliceU: TestUser, alice: Agent, bobU: TestUser, bob: Agent, carlU: TestUser, carl: Agent, tiers: Agent;
let P: string, plan: string, series: string, groupe: string;
const objets: Record<string, string> = {};
const lire = async (a: Agent): Promise<MonTravail> => {
  const r = await a.get('/api/mon-travail');
  expect(r.statusCode, r.body).toBe(200);
  return r.json();
};
const noms = (m: MonTravail) => m.items.map((i) => i.nom);
const creer = async (kind: string, name: string, data: Record<string, unknown>, registreId?: string) => {
  const r = await admin.post(`/api/grc/${P}/objects`, { kind, name, data, ...(registreId ? { registreId } : {}) });
  expect(r.statusCode, r.body).toBe(200);
  return (objets[name] = r.json().id as string);
};
const droit = async (type: string, id: string, subjectType: string, subjectId: string, role = 'contributeur') => {
  const r = await admin.put(`/api/droits/${type}/${id}`, { subjectType, subjectId, role });
  expect(r.statusCode, r.body).toBeLessThan(300);
};
const occurrence = async (serie: string) =>
  (await t.svc.db.one<{ id: string }>(
    `SELECT id FROM grc_objects WHERE kind='action' AND data->>'seriesId'=$1 ORDER BY data->>'dueAt' LIMIT 1`,
    [serie],
  ))!.id;

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'mt_admin', 'admin'));
  aliceU = await makeUser(t, 'mt_alice', null);
  bobU = await makeUser(t, 'mt_bob', null);
  carlU = await makeUser(t, 'mt_carl', null);
  P = (await admin.post('/api/grc/smsis', { name: 'Site fictif', scope: 'A', timezone: 'Europe/Paris' })).json().id;
  groupe = (await t.svc.db.one<{ id: string }>("INSERT INTO groups(name) VALUES ('Équipe fictive') RETURNING id"))!.id;
  for (const u of [aliceU, bobU])
    await t.svc.db.q('INSERT INTO user_groups(user_id, group_id) VALUES ($1,$2)', [u.id, groupe]);
  const reg = async (kind: string, name: string) => {
    const r = await admin.post('/api/registres', { kind, name, referenceId: P });
    expect(r.statusCode, r.body).toBe(201);
    return r.json().id as string;
  };
  plan = await reg('plan_actions', 'Plan fictif');
  series = await reg('recurrences', 'Tâches fictives');
  await creer('action', 'Action d’Alice', donnees({ ownerId: aliceU.id, dueAt: dans(-3) }), plan);
  await creer(
    'action',
    'Action du groupe',
    donnees({ responsable: { type: 'groupe', id: groupe }, dueAt: dans(3) }),
    plan,
  );
  await creer('action', 'Action libre', donnees({ dueAt: dans(20) }), plan);
  await creer('action', 'Action sans échéance de Bob', donnees({ ownerId: bobU.id }), plan);
  await creer(
    'task_series',
    'Tâche d’Alice',
    {
      description: '',
      ownerId: aliceU.id,
      category: 'action',
      priority: 'normal',
      refs: [],
      recurrence: {
        active: true,
        unit: 'month',
        interval: 1,
        start: jour(-5),
        time: '09:00',
        timezone: 'Europe/Paris',
        until: null,
        count: 1,
        reminderDays: 7,
      },
    },
    series,
  );
  await t.svc.grc.tasks.tick();
  alice = await login(t, aliceU);
  bob = await login(t, bobU);
  carl = await login(t, carlU);
  tiers = await login(t, await makeUser(t, 'mt_tiers', null));
});
afterAll(() => t.close());

describe('ce qui attend la personne', () => {
  it('éléments attribués en personne ou par un groupe, du plus urgent au moins urgent', async () => {
    const a = await lire(alice);
    expect(noms(a)).toEqual(['Tâche d’Alice', 'Action d’Alice', 'Action du groupe']);
    expect(a.items.map((i) => i.nature)).toEqual(['tache', 'action', 'action']);
    expect(a).toMatchObject({ decide: false, tronque: false, traites: [] });
    // Sans accès au périmètre, son nom n'est pas montré : celui du registre le remplace.
    expect(a.items[1]).toMatchObject({ lieu: 'Plan fictif', etat: 'À faire', equipe: null, peutGerer: false });
    expect(noms(await lire(bob))).toEqual(['Action du groupe', 'Action sans échéance de Bob']);
  });

  it('une personne sans attribution ne voit rien ; un administrateur n’est pas noyé sous le travail des autres', async () => {
    expect(await lire(tiers)).toEqual({ items: [], traites: [], decide: false, tronque: false });
    expect(noms(await lire(admin))).toEqual([]);
  });

  it('contributeur d’un registre : seulement ce qui n’est attribué à personne ; d’un élément : cet élément', async () => {
    await droit('registre', plan, 'utilisateur', carlU.id);
    expect(noms(await lire(carl))).toEqual(['Action libre']);
    await droit('objet', objets['Action d’Alice']!, 'utilisateur', carlU.id);
    await droit('objet', objets['Tâche d’Alice']!, 'utilisateur', carlU.id);
    expect(noms(await lire(carl))).toEqual(['Tâche d’Alice', 'Action d’Alice', 'Action libre']);
  });
});

describe('réponses', () => {
  it('une tâche validée passe dans les éléments traités, et revient si elle est rouverte', async () => {
    const id = await occurrence(objets['Tâche d’Alice']!);
    const url = `/api/grc/${P}/objects/${id}/validations`;
    const r = await alice.post(url, { requestId: crypto.randomUUID(), result: 'ok' });
    expect(r.statusCode, r.body).toBe(201);
    let m = await lire(alice);
    expect(noms(m)).not.toContain('Tâche d’Alice');
    expect(m.traites).toMatchObject([{ id, nature: 'tache', reponse: 'ok' }]);
    // La réponse d'Alice n'est pas comptée comme celle de Carl, mais la tâche ne l'attend plus non plus.
    expect(noms(await lire(carl))).not.toContain('Tâche d’Alice');
    expect((await lire(carl)).traites).toEqual([]);
    const o = await admin.post(`${url}/reouverture`, {
      requestId: crypto.randomUUID(),
      reason: 'Relevé à refaire entièrement',
    });
    expect(o.statusCode, o.body).toBe(201);
    m = await lire(alice);
    expect(noms(m)).toContain('Tâche d’Alice');
    expect(m.traites).toEqual([]);
  });

  it('une action en cours reste dans la liste ; terminée, elle en sort', async () => {
    const id = objets['Action d’Alice']!;
    const detail = async () => (await alice.get(`/api/mon-travail/${P}/${id}`)).json();
    let d = await detail();
    expect(d.etats.filter((e: { permis: boolean }) => e.permis).map((e: { id: string }) => e.id)).toEqual([
      'todo',
      'progress',
      'cancelled',
    ]);
    const passer = async (body: Record<string, unknown>) => {
      const r = await alice.req('POST', `/api/grc/${P}/objects/${id}/contribution`, {
        json: body,
        headers: { 'if-match': `"${d.version}"` },
      });
      expect(r.statusCode, r.body).toBe(200);
      d = await detail();
    };
    await alice.post(`/api/grc/${P}/objects/${id}/contributions/commentaire`, {
      requestId: crypto.randomUUID(),
      comment: 'Première moitié faite',
    });
    await passer({ status: 'progress' });
    expect(d.dernier).toMatchObject({ texte: 'Première moitié faite', par: 'mt_alice' });
    expect((await lire(alice)).items.find((i) => i.id === id)).toMatchObject({ etat: 'En cours' });
    await passer({ status: 'done', justification: 'Tout est fait et vérifié' });
    const m = await lire(alice);
    expect(m.items.some((i) => i.id === id)).toBe(false);
    expect(m.traites).toMatchObject([{ id, reponse: 'Terminée' }]);
  });
});

describe('« Je m’en charge »', () => {
  const url = () => `/api/mon-travail/${P}/${objets['Action du groupe']!}/prise-en-charge`;
  const equipe = async (a: Agent) => (await lire(a)).items.find((i) => i.nom === 'Action du groupe')?.equipe;
  it('un membre prend l’élément, le groupe le voit, un autre ne peut pas le lui prendre', async () => {
    expect(await equipe(alice)).toEqual({ nom: 'Équipe fictive', prisPar: null });
    expect((await alice.put(url(), { pris: true })).json()).toEqual({ pris: true });
    expect((await alice.put(url(), { pris: true })).statusCode).toBe(200);
    expect(await equipe(alice)).toMatchObject({ prisPar: { moi: true } });
    expect(await equipe(bob)).toMatchObject({ prisPar: { moi: false } });
    expect((await bob.put(url(), { pris: true })).statusCode).toBe(409);
    expect((await bob.put(url(), { pris: false })).statusCode).toBe(403);
  });
  it('un contributeur hors du groupe ne le prend pas ; un tiers ne sait pas qu’il existe', async () => {
    expect((await tiers.put(url(), { pris: true })).statusCode).toBe(404);
    expect((await alice.put(url(), { pris: false })).json()).toEqual({ pris: false });
    expect((await carl.put(url(), { pris: true })).statusCode).toBe(403);
    expect(
      (await bob.put(`/api/mon-travail/${P}/${objets['Action sans échéance de Bob']!}/prise-en-charge`, { pris: true }))
        .statusCode,
    ).toBe(422);
  });
  it('un gestionnaire peut le rendre au groupe ; confié à une autre personne, la prise en charge ne compte plus', async () => {
    await bob.put(url(), { pris: true });
    expect((await admin.put(url(), { pris: false })).json()).toEqual({ pris: false });
    await bob.put(url(), { pris: true });
    const autre = (await t.svc.db.one<{ id: string }>(
      "INSERT INTO groups(name) VALUES ('Autre équipe') RETURNING id",
    ))!;
    await t.svc.db.q('INSERT INTO user_groups(user_id, group_id) VALUES ($1,$2)', [aliceU.id, autre.id]);
    await t.svc.db.q(`UPDATE grc_objects SET data=jsonb_set(data,'{responsable,id}',to_jsonb($2::text)) WHERE id=$1`, [
      objets['Action du groupe'],
      autre.id,
    ]);
    expect(await equipe(alice)).toEqual({ nom: 'Autre équipe', prisPar: null });
    expect((await alice.put(url(), { pris: true })).statusCode).toBe(200);
  });
});

describe('origine et décisions', () => {
  it('l’origine ne montre que ce que la personne peut lire', async () => {
    await creer('measure', 'Mesure fictive', { description: '' });
    const id = objets['Action libre']!;
    const lien = await admin.post(`/api/grc/${P}/links`, {
      source: 'object:' + id,
      target: 'object:' + objets['Mesure fictive'],
      type: 'related_to',
      note: '',
    });
    expect(lien.statusCode, lien.body).toBeLessThan(300);
    const vu = async (a: Agent) => (await a.get(`/api/mon-travail/${P}/${id}`)).json().origine;
    expect(await vu(admin)).toEqual([{ type: 'Mesure', nom: 'Mesure fictive' }]);
    expect(await vu(carl)).toEqual([]);
    expect((await tiers.get(`/api/mon-travail/${P}/${id}`)).statusCode).toBe(404);
  });

  it('acceptation du risque : proposée à qui peut en décider, une fois le niveau apprécié, puis après échéance', async () => {
    const methodId = crypto.randomUUID();
    const methode = (await t.svc.db.one<{ id: string }>(
      `INSERT INTO grc_method_versions(method_id,smsi_id,version,definition,reason,created_by)
       VALUES ($1,$2,1,$3,'Méthode fictive','mt_admin') RETURNING id`,
      [methodId, P, methodTemplate('custom')],
    ))!.id;
    const id = await creer('risk', 'Risque fictif', {
      description: '',
      code: '',
      ownerId: null,
      methodId,
      methodVersion: 1,
      domain: '',
      entity: '',
      scope: '',
      strategy: 'accept',
      acceptanceReason: 'Poste isolé du réseau',
      reviewAt: null,
      stages: {},
    });
    expect((await lire(admin)).decide).toBe(true);
    expect(noms(await lire(admin))).not.toContain('Risque fictif');
    // Appréciation posée en base : le calcul d'un niveau est éprouvé ailleurs.
    await t.svc.db.q(
      `INSERT INTO grc_risk_evaluations(risk_id,smsi_id,method_version_id,revision,risk_snapshot,ratings,result,rationale,decision,request_id,user_id,created_by)
       SELECT $1,$2,$3,1,'{}','{}','{"residual":{"label":"Modéré"}}','Fictif','approved',gen_random_uuid(),id,username
         FROM users WHERE username='mt_admin'`,
      [id, P, methode],
    );
    const el = (await lire(admin)).items.find((i) => i.id === id);
    expect(el).toMatchObject({ nature: 'decision', lieu: 'Site fictif', echeance: null });
    expect(noms(await lire(alice))).not.toContain('Risque fictif');
    const d = (await admin.get(`/api/mon-travail/${P}/${id}`)).json();
    expect(d.niveauResiduel).toBe('Modéré');
    expect(d.origine).toEqual([{ type: 'Raison de la demande', nom: 'Poste isolé du réseau' }]);
    const r = await admin.req('POST', `/api/grc/${P}/pilotage/decisions`, {
      json: {
        ref: 'object:' + id,
        decision: {
          operation: 'risk_acceptance',
          requestId: crypto.randomUUID(),
          note: 'Accepté le temps du remplacement',
          date: jour(0),
          result: 'accepted',
          refs: [],
          until: jour(90),
          confirm: 'ENREGISTRER',
        },
      },
      headers: { 'if-match': `"${d.version}"` },
    });
    expect(r.statusCode, r.body).toBeLessThan(300);
    let m = await lire(admin);
    expect(noms(m)).not.toContain('Risque fictif');
    expect(m.traites).toMatchObject([{ id, nature: 'decision', reponse: 'accepted' }]);
    // Journal en ajout seul : une décision plus récente, dont l'échéance est passée.
    await t.svc.db.q(
      `INSERT INTO pilotage_decisions(smsi_id,source_ref,source_version,operation,result,performed_on,note,snapshot,request_id,intent_hash,created_by,terms)
       SELECT smsi_id,source_ref,source_version,operation,result,performed_on,note,snapshot,gen_random_uuid(),intent_hash,created_by,$2
         FROM pilotage_decisions WHERE source_ref=$1`,
      ['object:' + id, JSON.stringify({ until: jour(-2) })],
    );
    m = await lire(admin);
    expect(m.items.find((i) => i.id === id)).toMatchObject({ echeance: jour(-2) });
  });
});
