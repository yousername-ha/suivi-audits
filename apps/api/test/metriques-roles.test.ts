/* Métriques des tâches récurrentes et rôles (ADR 0123, point 4 ; rôles rappelés par le RSSI le 31/12/2026) : le pilote du périmètre
   choisit les métriques ; le contributeur, ajouté (en personne ou par un groupe) sur une seule tâche récurrente ou sur son
   registre, les remplit en validant, sans pouvoir en changer la liste. Données fictives. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Agent, createTestApp, login, makeUser, type TestApp, type TestUser } from './helpers.js';

let t: TestApp, admin: Agent, pilote: Agent, piloteAilleurs: Agent;
let seul: TestUser, membre: TestUser, duRegistre: TestUser, tiers: TestUser;
let P: string, Q: string, groupe: string, metrique: string, autre: string;
const donnees = (extra: Record<string, unknown>) => ({
  description: '',
  ownerId: null,
  category: 'action',
  priority: 'normal',
  refs: [],
  recurrence: {
    start: '2026-10-01',
    time: '09:00',
    timezone: 'Europe/Paris',
    unit: 'month',
    interval: 1,
    until: null,
    count: 1,
    reminderDays: 7,
    active: true,
  },
  ...extra,
});
const creerSerie = (a: Agent, name: string, extra: Record<string, unknown>, registreId?: string) =>
  a.post(`/api/grc/${P}/objects`, {
    kind: 'task_series',
    name,
    data: donnees({ indicateurs: [metrique], ...extra }),
    ...(registreId ? { registreId } : {}),
  });
/** Série créée par le pilote, avec son occurrence d'octobre. */
const serieEtOccurrence = async (name: string, extra: Record<string, unknown>, registreId?: string) => {
  const s = await creerSerie(pilote, name, extra, registreId);
  expect(s.statusCode, s.body).toBe(200);
  await t.svc.grc.tasks.tick(new Date('2026-12-15T00:00:00Z'));
  const o = await t.svc.db.one<{ id: string }>("SELECT id FROM grc_objects WHERE data->>'seriesId'=$1", [s.json().id]);
  return { serie: s.json().id as string, occ: o!.id };
};
const url = (id: string) => `/api/grc/${P}/objects/${id}/validations`;
const valider = (a: Agent, id: string, value: string) =>
  a.post(url(id), { requestId: crypto.randomUUID(), result: 'ok', mesures: [{ id: metrique, value }] });
const changerMetriques = async (a: Agent, serie: string, ids: string[]) => {
  const lu = (await admin.get(`/api/grc/${P}/objects/${serie}`)).json();
  return a.put(
    `/api/grc/${P}/objects/${serie}`,
    { kind: 'task_series', name: lu.name, data: { ...lu.data, indicateurs: ids } },
    { 'if-match': `"${lu.version}"` },
  );
};

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'mr_admin', 'admin'));
  const smsi = async (name: string) =>
    (await admin.post('/api/grc/smsis', { name, scope: name, timezone: 'Europe/Paris' })).json().id as string;
  P = await smsi('Périmètre P');
  Q = await smsi('Périmètre Q');
  const p = await makeUser(t, 'mr_pilote', 'rssi');
  const q = await makeUser(t, 'mr_pilote_q', 'rssi');
  for (const [s, u] of [
    [P, p],
    [Q, q],
  ] as const)
    expect((await admin.put(`/api/grc/${s}/members`, { userId: u.id, write: true })).statusCode).toBeLessThan(300);
  pilote = await login(t, p);
  piloteAilleurs = await login(t, q);
  // Contributeurs : aucun rôle global, aucun accès au périmètre.
  seul = await makeUser(t, 'mr_seul', null);
  membre = await makeUser(t, 'mr_membre', null);
  duRegistre = await makeUser(t, 'mr_registre', null);
  tiers = await makeUser(t, 'mr_tiers', null);
  groupe = (await t.svc.db.one<{ id: string }>("INSERT INTO groups(name) VALUES ('Équipe fictive') RETURNING id"))!.id;
  await t.svc.db.q('INSERT INTO user_groups(user_id, group_id) VALUES ($1,$2)', [membre.id, groupe]);
  const creer = async (cle: string, corps: Record<string, unknown>) => {
    const r = await pilote.post(`/api/grc/${P}/pilotage/objectifs/${cle}`, corps);
    expect(r.statusCode, r.body).toBeLessThan(300);
    return r.json().id as string;
  };
  const obj = await creer('objectives', { name: 'Réduire les vulnérabilités' });
  metrique = await creer('indicators', { name: 'Vulnérabilités critiques', obj, dir: '≤', target: 10 });
  autre = await creer('indicators', { name: 'Vulnérabilités exploitables', obj, dir: '≤', target: 10 });
});
afterAll(() => t.close());

describe('métriques : le pilote choisit, le contributeur remplit', () => {
  const cas: [string, () => TestUser, () => Promise<{ serie: string; occ: string }>][] = [
    ['une seule tâche, en personne', () => seul, () => serieEtOccurrence('Defender A', { ownerId: seul.id })],
    [
      'une seule tâche, par un groupe',
      () => membre,
      () => serieEtOccurrence('Defender B', { responsable: { type: 'groupe', id: groupe } }),
    ],
    [
      'le registre de tâches récurrentes',
      () => duRegistre,
      async () => {
        const r = await admin.post('/api/registres', {
          kind: 'recurrences',
          name: 'Registre attribué',
          referenceId: P,
          responsable: { type: 'utilisateur', id: duRegistre.id },
        });
        expect(r.statusCode, r.body).toBe(201);
        return serieEtOccurrence('Defender C', {}, r.json().id);
      },
    ],
  ];
  it.each(cas)('contributeur ajouté sur %s', async (_nom, qui, preparer) => {
    const { serie, occ } = await preparer();
    const a = await login(t, qui());
    expect((await a.get(url(occ))).json().metriques).toMatchObject([{ id: metrique }]);
    const ok = await valider(a, occ, '3');
    expect(ok.statusCode, ok.body).toBe(201);
    expect((await changerMetriques(a, serie, [metrique, autre])).statusCode).toBe(403);
    // Une personne qui n'est pas ajoutée ne voit rien.
    expect((await (await login(t, tiers)).get(url(occ))).statusCode).toBe(404);
  });

  it('un contributeur du registre crée une tâche, sans pouvoir y associer de métrique', async () => {
    const r = await t.svc.db.one<{ id: string }>("SELECT id FROM registres WHERE name='Registre attribué'");
    const a = await login(t, duRegistre);
    expect((await creerSerie(a, 'Avec métrique', {}, r!.id)).statusCode).toBe(403);
    expect((await creerSerie(a, 'Sans métrique', { indicateurs: [] }, r!.id)).statusCode).toBe(200);
  });

  it('le pilote d’un autre périmètre ne choisit pas les métriques', async () => {
    const { serie } = await serieEtOccurrence('Defender D', {});
    expect((await changerMetriques(piloteAilleurs, serie, [metrique, autre])).statusCode).toBeGreaterThanOrEqual(403);
    expect((await changerMetriques(pilote, serie, [metrique, autre])).statusCode).toBe(200);
  });
});
