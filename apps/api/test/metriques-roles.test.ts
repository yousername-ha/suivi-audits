/* Métriques des tâches récurrentes et rôles (ADR 0123, point 4 ; rôles rappelés par le RSSI le 31/12/2026) : le pilote du périmètre
   choisit les métriques ; le contributeur, ajouté (en personne ou par un groupe) sur une seule tâche récurrente ou sur son
   registre, les remplit en validant, sans pouvoir en changer la liste. Données fictives. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Agent, createTestApp, login, makeUser, sessionUser, type TestApp, type TestUser } from './helpers.js';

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
    data: donnees({ metriques: [metrique], ...extra }),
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
    { kind: 'task_series', name: lu.name, data: { ...lu.data, metriques: ids } },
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
  const creer = async (nom: string) => {
    const r = await pilote.post(`/api/grc/${P}/pilotage/metriques`, { nom });
    expect(r.statusCode, r.body).toBe(201);
    return r.json().id as string;
  };
  metrique = await creer('Vulnérabilités critiques');
  autre = await creer('Vulnérabilités exploitables');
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
    expect((await creerSerie(a, 'Sans métrique', { metriques: [] }, r!.id)).statusCode).toBe(200);
  });

  it('seul le pilote du périmètre crée, renomme ou supprime une métrique', async () => {
    const url = `/api/grc/${P}/pilotage/metriques`;
    for (const a of [await login(t, duRegistre), piloteAilleurs]) {
      expect((await a.get(url)).statusCode).toBeGreaterThanOrEqual(403);
      expect((await a.post(url, { nom: 'Intruse' })).statusCode).toBeGreaterThanOrEqual(403);
      expect((await a.put(`${url}/${autre}`, { nom: 'Intruse' })).statusCode).toBeGreaterThanOrEqual(403);
      expect((await a.del(`${url}/${autre}?confirm=SUPPRIMER`)).statusCode).toBeGreaterThanOrEqual(403);
    }
    // Pilote de l'autre périmètre : l'identifiant ne se devine pas depuis le sien.
    const chezLui = `/api/grc/${Q}/pilotage/metriques/${autre}`;
    expect((await piloteAilleurs.put(chezLui, { nom: 'Intruse' })).statusCode).toBe(404);
    expect((await piloteAilleurs.del(`${chezLui}?confirm=SUPPRIMER`)).statusCode).toBe(404);
  });

  it('le pilote d’un autre périmètre ne choisit pas les métriques', async () => {
    const { serie } = await serieEtOccurrence('Defender D', {});
    expect((await changerMetriques(piloteAilleurs, serie, [metrique, autre])).statusCode).toBeGreaterThanOrEqual(403);
    expect((await changerMetriques(pilote, serie, [metrique, autre])).statusCode).toBe(200);
  });

  /** Modifie la tâche récurrente en tant que pilote. */
  const attribuer = async (serie: string, extra: Record<string, unknown>) => {
    const lu = (await pilote.get(`/api/grc/${P}/objects/${serie}`)).json();
    const r = await pilote.put(
      `/api/grc/${P}/objects/${serie}`,
      { kind: 'task_series', name: lu.name, data: { ...lu.data, ownerId: null, responsable: null, ...extra } },
      { 'if-match': `"${lu.version}"` },
    );
    expect(r.statusCode, r.body).toBe(200);
  };

  it('changer le responsable de la tâche ouvre ses échéances déjà créées au nouveau et les ferme à l’ancien', async () => {
    const { serie, occ } = await serieEtOccurrence('Defender E', {});
    const a = await login(t, seul);
    const b = await login(t, membre);
    expect((await a.get(url(occ))).statusCode).toBe(404);
    await attribuer(serie, { ownerId: seul.id });
    expect((await a.get(url(occ))).json().metriques).toHaveLength(1);
    await attribuer(serie, { responsable: { type: 'groupe', id: groupe } });
    expect((await a.get(url(occ))).statusCode).toBe(404);
    expect((await valider(b, occ, '4')).statusCode).toBe(201);
    // Le reste de l'échéance n'a pas bougé.
    const o = (await admin.get(`/api/grc/${P}/objects/${occ}`)).json();
    expect(o.data).toMatchObject({ seriesId: serie, responsable: { type: 'groupe', id: groupe }, category: 'action' });
  });

  it('une échéance validée garde son responsable ; rouverte, elle suit le changement suivant', async () => {
    const { serie, occ } = await serieEtOccurrence('Defender F', { ownerId: seul.id });
    const a = await login(t, seul);
    expect((await valider(a, occ, '5')).statusCode).toBe(201);
    await attribuer(serie, { responsable: { type: 'groupe', id: groupe } });
    const lire = async () => (await admin.get(`/api/grc/${P}/objects/${occ}`)).json();
    const garde = await lire();
    expect(garde.data.ownerId).toBe(seul.id);
    const r = await pilote.post(`${url(occ)}/reouverture`, {
      requestId: crypto.randomUUID(),
      reason: 'Valeur à revoir',
    });
    expect(r.statusCode, r.body).toBeLessThan(300);
    await attribuer(serie, { ownerId: membre.id });
    expect((await lire()).data.ownerId).toBe(membre.id);
  });

  it('modifier la tâche sans changer le responsable ne touche pas ses échéances', async () => {
    const { serie, occ } = await serieEtOccurrence('Defender G', { ownerId: seul.id });
    const version = async () => (await admin.get(`/api/grc/${P}/objects/${occ}`)).json().version as number;
    const avant = await version();
    await attribuer(serie, { ownerId: seul.id, priority: 'high' });
    expect(await version()).toBe(avant);
  });

  it('un rôle ajouté sur une seule tâche vaut pour ses échéances déjà créées, et cesse quand on le retire', async () => {
    const { serie, occ } = await serieEtOccurrence('Defender H', {});
    const voisine = await serieEtOccurrence('Defender I', {});
    for (const [type, id, qui] of [
      ['utilisateur', seul.id, seul],
      ['groupe', groupe, membre],
    ] as const) {
      const a = await login(t, qui);
      const donner = (role: string) =>
        admin.put(`/api/droits/objet/${serie}`, { subjectType: type, subjectId: id, role });
      expect((await donner('lecteur')).statusCode).toBe(200);
      expect((await valider(a, occ, '6')).statusCode).toBe(403);
      expect((await donner('contributeur')).statusCode).toBe(200);
      expect((await a.get(url(occ))).json().metriques).toHaveLength(1);
      expect((await a.get(url(voisine.occ))).statusCode).toBe(404);
      const { items } = (await admin.get(`/api/droits/objet/${serie}`)).json() as {
        items: { id: string; subjectId: string }[];
      };
      const droit = items.find((d) => d.subjectId === id)!;
      expect((await admin.del(`/api/droits/objet/${serie}/${droit.id}`)).statusCode).toBeLessThan(300);
      expect((await a.get(url(occ))).statusCode).toBe(404);
    }
  });

  it('le calcul groupé des droits rend le même rôle que le calcul élément par élément', async () => {
    const { serie, occ } = await serieEtOccurrence('Defender J', {});
    await admin.put(`/api/droits/objet/${serie}`, {
      subjectType: 'utilisateur',
      subjectId: tiers.id,
      role: 'contributeur',
    });
    const r = t.svc.grc.registres;
    const o = (await t.svc.grc.raw(occ))!;
    const reg = (await r.brut(o.registreId!))!;
    const user = await sessionUser(t, tiers);
    const groupes = await r.droitsGroupes(user, [reg], [occ, serie]);
    for (const id of [occ, serie]) {
      expect(groupes.roleEffectif(reg, id)).toBe('contributeur');
      expect(await r.roleEffectif(user, reg, id)).toBe('contributeur');
    }
  });
});
