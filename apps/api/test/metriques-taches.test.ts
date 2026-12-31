/* Métriques des tâches récurrentes (ADR 0123) : la métrique est un nom et une unité, la tâche la relève à la validation,
   l'indicateur porte la formule et la cible. Atomicité, réouverture, recalcul, suppression. Données fictives. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { etatIndicateur, objectifsPilotage } from '@suivi/shared';
import { type Agent, createTestApp, login, makeUser, type TestApp } from './helpers.js';

const donnees = (metriques?: string[]) => ({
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
    count: 3,
    reminderDays: 7,
    active: true,
  },
  ...(metriques ? { metriques } : {}),
});

describe('métriques des tâches récurrentes', () => {
  let t: TestApp;
  let admin: Agent, contributeur: Agent, lecteur: Agent, gestionnaire: Agent;
  let A: string, B: string, serie: { id: string; name: string; registreId: string }, occ: string[];
  let total: string, exploitables: string, critiques: string, ailleurs: string, objectif: string;
  let part: string, simple: string;
  type Ind = Record<string, unknown> & { id: string; values?: { v: unknown; date: string; calculee?: boolean }[] };
  const etat = async () => (await admin.get('/api/suivi/etat')).json() as { version?: number; indicators: Ind[] };
  const ind = async (id: string) => (await etat()).indicators.find((i) => i.id === id)!;
  const points = async (id: string) => ((await ind(id)).values ?? []).map((v) => [v.date, v.v]);
  const metriques = async () =>
    ((await admin.get(`/api/grc/${A}/pilotage/metriques`)).json() as { items: Record<string, unknown>[] }).items;
  const url = (id: string) => `/api/grc/${A}/objects/${id}/validations`;
  const valider = (a: Agent, id: string, corps: Record<string, unknown>) =>
    a.post(url(id), { requestId: crypto.randomUUID(), result: 'ok', ...corps });
  const rouvrir = async (id: string) => {
    const r = await admin.post(`${url(id)}/reouverture`, {
      requestId: crypto.randomUUID(),
      reason: 'Erreur de saisie sur le total.',
    });
    expect(r.statusCode, r.body).toBe(201);
  };
  const trois = (a: string, b: string, c: string) => [
    { id: total, value: a },
    { id: exploitables, value: b },
    { id: critiques, value: c },
  ];
  const objectifs = (cle: string, corps: Record<string, unknown>, smsi = A) =>
    admin.post(`/api/grc/${smsi}/pilotage/objectifs/${cle}`, corps);
  const patch = (id: string, corps: Record<string, unknown>) =>
    admin.patch(`/api/grc/${A}/pilotage/objectifs/indicators/${id}`, corps);
  const metrique = async (smsi: string, nom: string, unite = '') => {
    const r = await admin.post(`/api/grc/${smsi}/pilotage/metriques`, { nom, unite });
    expect(r.statusCode, r.body).toBe(201);
    return r.json().id as string;
  };

  beforeAll(async () => {
    t = await createTestApp();
    admin = await login(t, await makeUser(t, 'met_admin', 'admin'));
    const c = await makeUser(t, 'met_contrib', null);
    const l = await makeUser(t, 'met_lecteur', null);
    const g = await makeUser(t, 'met_gest', null);
    contributeur = await login(t, c);
    lecteur = await login(t, l);
    gestionnaire = await login(t, g);
    const smsi = async (name: string) =>
      (await admin.post('/api/grc/smsis', { name, scope: name, timezone: 'Europe/Paris' })).json().id as string;
    A = await smsi('Périmètre M');
    B = await smsi('Périmètre N');
    total = await metrique(A, 'Vulnérabilités de l’organisation');
    exploitables = await metrique(A, 'Vulnérabilités exploitables');
    critiques = await metrique(A, 'Vulnérabilités critiques');
    ailleurs = await metrique(B, 'Vulnérabilités critiques');
    const s = await admin.post(`/api/grc/${A}/objects`, {
      kind: 'task_series',
      name: 'Vérifier les vulnérabilités Defender',
      data: donnees([total, exploitables, critiques]),
    });
    expect(s.statusCode, s.body).toBe(200);
    serie = s.json();
    await t.svc.grc.tasks.tick(new Date('2026-12-15T00:00:00Z'));
    occ = (
      await t.svc.db.q<{ id: string }>(
        "SELECT id FROM grc_objects WHERE data->>'seriesId'=$1 ORDER BY data->>'dueAt'",
        [serie.id],
      )
    ).rows.map((r) => r.id);
    expect(occ).toHaveLength(3);
    for (const [u, role] of [
      [c, 'contributeur'],
      [l, 'lecteur'],
      [g, 'gestionnaire'],
    ] as const)
      expect(
        (
          await admin.put(`/api/droits/registre/${serie.registreId}`, {
            subjectType: 'utilisateur',
            subjectId: u.id,
            role,
          })
        ).statusCode,
      ).toBe(200);
    objectif = (await objectifs('objectives', { name: 'Réduire les vulnérabilités' })).json().id;
  });
  afterAll(async () => t.close());

  it('un nom ne sert qu’une fois par périmètre, sans tenir compte de la casse', async () => {
    const post = (nom: string, unite = '') => admin.post(`/api/grc/${A}/pilotage/metriques`, { nom, unite });
    expect((await post('vulnérabilités CRITIQUES')).statusCode).toBe(409);
    for (const nom of ['', 'A [b]', 'A {b}']) expect((await post(nom)).statusCode, nom).toBeGreaterThanOrEqual(400);
    // Une métrique ne porte ni cible ni tâche.
    const r = await admin.post(`/api/grc/${A}/pilotage/metriques`, { nom: 'Avec cible', cible: 3 });
    expect(r.statusCode).toBeGreaterThanOrEqual(400);
  });

  it('refuse à la tâche une métrique inconnue ou d’un autre périmètre, ou en double', async () => {
    for (const ids of [[crypto.randomUUID()], [ailleurs], [total, total], ['IND1']]) {
      const r = await admin.post(`/api/grc/${A}/objects`, { kind: 'task_series', name: 'X', data: donnees(ids) });
      expect(r.statusCode, r.body).toBeGreaterThanOrEqual(400);
      expect(r.statusCode).toBeLessThan(500);
    }
  });

  it('l’indicateur porte la formule, l’unité et la cible ; une formule fausse est refusée', async () => {
    const creer = (corps: Record<string, unknown>) =>
      objectifs('indicators', { name: 'Part exploitable', obj: objectif, dir: '≤', target: 8, unite: '%', ...corps });
    for (const formule of [`{${exploitables}} /`, `{${ailleurs}}`, '3 + 4', `{${total}} {${critiques}}`]) {
      const r = await creer({ formule });
      expect(r.statusCode, r.body).toBe(422);
    }
    expect((await creer({ formule: `{${total}}`, target: 'beaucoup' })).statusCode).toBe(422);
    const r = await creer({ formule: `{${exploitables}} / {${total}} * 100` });
    expect(r.statusCode, r.body).toBeLessThan(300);
    part = r.json().id;
    simple = (await objectifs('indicators', { name: 'Critiques', obj: objectif, dir: '≤', target: 1 })).json().id;
    expect((await patch(simple, { formule: `{${critiques}}` })).statusCode).toBeLessThan(300);
    expect(await points(part)).toEqual([]);
  });

  it('présente les métriques à qui peut valider, et à lui seul', async () => {
    const r = (await contributeur.get(url(occ[0]!))).json();
    expect(r.metriques).toEqual([
      { id: total, nom: 'Vulnérabilités de l’organisation', unite: '', precedents: [], cible: null },
      { id: exploitables, nom: 'Vulnérabilités exploitables', unite: '', precedents: [], cible: null },
      {
        id: critiques,
        nom: 'Vulnérabilités critiques',
        unite: '',
        precedents: [],
        cible: { dir: '≤', target: 1, ciblesPassees: [] },
      },
    ]);
    expect((await lecteur.get(url(occ[0]!))).json().metriques).toEqual([]);
  });

  it('exige toutes les métriques et des nombres, sans rien enregistrer en cas de refus', async () => {
    const manque = await valider(contributeur, occ[0]!, { mesures: trois('1', '2', '3').slice(0, 2) });
    expect(manque.statusCode).toBe(422);
    expect(manque.body).toContain('Vulnérabilités critiques');
    expect((await valider(contributeur, occ[0]!, {})).statusCode).toBe(422);
    expect((await valider(contributeur, occ[0]!, { mesures: trois('1', '2', 'beaucoup') })).statusCode).toBe(422);
    const etranger = [...trois('1', '2', '3'), { id: ailleurs, value: '4' }];
    expect((await valider(contributeur, occ[0]!, { mesures: etranger })).statusCode).toBe(422);
    expect((await valider(lecteur, occ[0]!, { mesures: trois('1', '2', '3') })).statusCode).toBeGreaterThanOrEqual(403);
    expect((await metriques()).every((m) => m.releves === 0)).toBe(true);
    expect((await contributeur.get(url(occ[0]!))).json().etat).toBe('ouverte');
  });

  it('valider alimente les indicateurs par leur formule, une seule fois par commande', async () => {
    const corps = { requestId: crypto.randomUUID(), result: 'ok', mesures: trois('1 250', '50', '3') };
    const r = await contributeur.post(url(occ[0]!), corps);
    expect(r.statusCode, r.body).toBe(201);
    expect((await contributeur.post(url(occ[0]!), corps)).json().rejoue).toBe(true);
    // Date de l'échéance, pas celle de la saisie.
    expect(await points(part)).toEqual([['2026-10-01', 4]]);
    expect(await points(simple)).toEqual([['2026-10-01', 3]]);
    const e = await etat();
    expect(
      etatIndicateur(
        e.indicators.find((i) => i.id === part)!,
        e,
      ),
    ).toBe('ok');
    const o = objectifsPilotage({
      ...e,
      objectives: [{ id: objectif }],
      indicators: e.indicators.filter((i) => [part, simple].includes(i.id)),
    });
    // Une cible de 1 vaut 1, et non 100 % (BUG-028 ne touche pas les indicateurs à formule).
    expect(o[0]!.indicateurs.map((i) => [i.cible, i.valeur, i.etat])).toEqual([
      ['≤ 8\u00a0%', '4\u00a0%', 'ok'],
      ['≤ 1', '3', 'ko'],
    ]);
    // Journal : valeurs lues par le contributeur, masquées au lecteur sans droit Pilotage.
    expect((await contributeur.get(url(occ[0]!))).json().items[0].mesures[0]).toEqual({
      id: total,
      nom: 'Vulnérabilités de l’organisation',
      valeur: '1\u202f250',
    });
    expect((await lecteur.get(url(occ[0]!))).json().items[0].mesures).toBeUndefined();
    // Relevé précédent proposé à l'échéance suivante.
    expect((await contributeur.get(url(occ[1]!))).json().metriques[0].precedents).toEqual([
      { valeur: 1250, date: '2026-10-01' },
    ]);
    // La cible d'une métrique vient de l'indicateur dont la formule est cette seule métrique.
    const attendues = (await contributeur.get(url(occ[1]!))).json().metriques as { id: string; cible: unknown }[];
    expect(attendues.map((m) => m.cible)).toEqual([null, null, { dir: '≤', target: 1, ciblesPassees: [] }]);
    const releves = `/api/grc/${A}/pilotage/metriques/${total}/releves`;
    expect((await admin.get(releves)).json()).toEqual({ points: [{ date: '2026-10-01', valeur: 1250 }] });
    expect((await contributeur.get(releves)).statusCode).toBe(403);
    expect((await admin.get(`/api/grc/${A}/pilotage/metriques/${ailleurs}/releves`)).statusCode).toBe(404);
  });

  it('changer la cible garde l’ancienne pour les mesures passées', async () => {
    const id = (await objectifs('indicators', { name: 'Postes à jour', obj: objectif, dir: '≥', target: 90 })).json()
      .id;
    const mesurer = async (date: string, value: string) =>
      expect(
        (await admin.post(`/api/grc/${A}/pilotage/objectifs/indicators/${id}/values`, { date, value })).statusCode,
      ).toBeLessThan(300);
    await mesurer('2026-08-01', '91');
    await mesurer('2026-09-01', '92');
    expect((await patch(id, { target: 95 })).statusCode).toBeLessThan(300);
    expect((await ind(id)).ciblesPassees).toEqual([{ avant: '2026-09-01', dir: '≥', target: 90 }]);
    // Ce champ se déduit du changement : il ne s'envoie pas.
    expect((await patch(id, { ciblesPassees: [] })).statusCode).toBeGreaterThanOrEqual(400);
    expect((await patch(id, { name: 'Postes à jour en %' })).statusCode).toBeLessThan(300);
    expect((await ind(id)).ciblesPassees).toHaveLength(1);
    await mesurer('2026-10-01', '96');
    expect((await patch(id, { unite: 'postes' })).statusCode).toBeLessThan(300);
  });

  it('une valeur calculée ne se saisit ni ne se supprime à la main', async () => {
    const base = `/api/grc/${A}/pilotage/objectifs/indicators/${part}/values`;
    expect((await admin.post(base, { date: '2026-12-01', value: '1' })).statusCode).toBe(422);
    expect((await admin.del(`${base}/0`)).statusCode).toBe(422);
  });

  it('une occurrence rouverte corrige son relevé au lieu d’en ajouter un ; le journal garde les deux', async () => {
    await rouvrir(occ[0]!);
    expect((await valider(contributeur, occ[0]!, { mesures: trois('500', '50', '3') })).statusCode).toBe(201);
    expect(await points(part)).toEqual([['2026-10-01', 10]]);
    const items = (await admin.get(url(occ[0]!))).json().items;
    expect(items.map((i: { mesures: { valeur: string }[] }) => i.mesures[0]?.valeur)).toEqual([
      '1\u202f250',
      undefined,
      '500',
    ]);
  });

  it('une tâche non réalisée ne demande aucune métrique et retire le relevé d’une validation rouverte', async () => {
    const ko = { result: 'ko', comment: 'Console indisponible ce mois-ci.' };
    expect((await valider(contributeur, occ[1]!, { ...ko, mesures: trois('1', '2', '3') })).statusCode).toBe(422);
    expect((await valider(contributeur, occ[1]!, { mesures: trois('400', '20', '2') })).statusCode).toBe(201);
    expect(await points(part)).toEqual([
      ['2026-10-01', 10],
      ['2026-11-01', 5],
    ]);
    await rouvrir(occ[1]!);
    expect((await valider(contributeur, occ[1]!, ko)).statusCode).toBe(201);
    expect(await points(part)).toEqual([['2026-10-01', 10]]);
  });

  it('changer la formule recalcule toutes les dates ; une mesure saisie avant la formule est gardée', async () => {
    const id = (await objectifs('indicators', { name: 'Corrigées', obj: objectif, dir: '≥', target: 100 })).json().id;
    const values = `/api/grc/${A}/pilotage/objectifs/indicators/${id}/values`;
    expect((await admin.post(values, { date: '2026-09-01', value: '7' })).statusCode).toBeLessThan(300);
    expect((await patch(id, { formule: `{${total}} - {${exploitables}}` })).statusCode).toBeLessThan(300);
    expect(await points(id)).toEqual([
      ['2026-09-01', 7],
      ['2026-10-01', 450],
    ]);
    expect((await patch(id, { formule: `{${total}}` })).statusCode).toBeLessThan(300);
    expect((await points(id)).at(-1)).toEqual(['2026-10-01', 500]);
    // Une modification qui ne parle pas de la formule la garde ; la vider rend la saisie manuelle.
    expect((await patch(id, { name: 'Corrigées ce mois' })).statusCode).toBeLessThan(300);
    expect((await points(id)).length).toBe(2);
    expect((await patch(id, { formule: '' })).statusCode).toBeLessThan(300);
    expect(await points(id)).toEqual([['2026-09-01', 7]]);
    expect((await admin.post(values, { date: '2026-10-01', value: '8' })).statusCode).toBeLessThan(300);
  });

  it('un gestionnaire sans droit Pilotage garde les métriques en place mais n’en associe pas', async () => {
    const lu = async () => (await admin.get(`/api/grc/${A}/objects/${serie.id}`)).json();
    const put = async (ids: string[]) =>
      gestionnaire.put(
        `/api/grc/${A}/objects/${serie.id}`,
        { kind: 'task_series', name: serie.name, data: { ...(await lu()).data, metriques: ids } },
        { 'if-match': `"${(await lu()).version}"` },
      );
    const autre = await metrique(A, 'Délai de correction', 'jours');
    expect((await put([total, exploitables, critiques, autre])).statusCode).toBe(403);
    const garde = await put([total, exploitables, critiques]);
    expect(garde.statusCode, garde.body).toBe(200);
  });

  it('la liste dit qui relève chaque métrique, où elle sert et sa dernière valeur ; renommer ne casse rien', async () => {
    const r = await admin.put(`/api/grc/${A}/pilotage/metriques/${total}`, { nom: 'Total des vulnérabilités' });
    expect(r.statusCode, r.body).toBe(200);
    const liste = await metriques();
    expect(liste.find((m) => m.id === total)).toEqual({
      id: total,
      nom: 'Total des vulnérabilités',
      unite: '',
      releves: 1,
      dernier: { valeur: 500, date: '2026-10-01' },
      taches: [{ id: serie.id, nom: serie.name }],
      indicateurs: [{ id: part, nom: 'Part exploitable' }],
      cible: null,
    });
    expect(liste.find((m) => m.nom === 'Délai de correction')).toMatchObject({ taches: [], indicateurs: [] });
    expect((await patch(part, { dir: '≤' })).statusCode).toBeLessThan(300);
    expect((await points(part)).length).toBe(1);
  });

  it('supprimer une métrique : refusé tant qu’un indicateur l’utilise, puis retirée de la tâche', async () => {
    const del = () => admin.del(`/api/grc/${A}/pilotage/metriques/${critiques}?confirm=SUPPRIMER`);
    const refus = await del();
    expect(refus.statusCode).toBe(409);
    expect(refus.body).toContain('Critiques');
    const supprime = await admin.del(`/api/grc/${A}/pilotage/objectifs/indicators/${simple}?confirm=SUPPRIMER`);
    expect(supprime.statusCode, supprime.body).toBeLessThan(300);
    const r = await del();
    expect(r.json()).toEqual({ id: critiques, releves: 1, taches: 1 });
    expect((await admin.get(`/api/grc/${A}/objects/${serie.id}`)).json().data.metriques).toEqual([total, exploitables]);
    const ok = await valider(contributeur, occ[2]!, { mesures: trois('90', '9', '0').slice(0, 2) });
    expect(ok.statusCode, ok.body).toBe(201);
    expect((await points(part)).at(-1)).toEqual(['2026-12-01', 10]);
    // Le journal garde le nom et la valeur de la métrique supprimée.
    expect((await admin.get(url(occ[0]!))).json().items.at(-1).mesures[2]).toMatchObject({ valeur: '3' });
  });
});
