/* Métriques des tâches récurrentes (ADR 0123) : association, saisie à la validation, alimentation des indicateurs, droits,
   atomicité, réouverture et suppression. Données fictives. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { indicateursSynthese } from '@suivi/shared';
import { type Agent, createTestApp, login, makeUser, type TestApp } from './helpers.js';

const donnees = (indicateurs?: string[]) => ({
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
  ...(indicateurs ? { indicateurs } : {}),
});

describe('métriques des tâches récurrentes', () => {
  let t: TestApp;
  let admin: Agent, contributeur: Agent, lecteur: Agent, gestionnaire: Agent;
  let A: string, B: string, serie: { id: string; name: string; registreId: string }, occ: string[];
  let total: string, exploitables: string, critiques: string, objectif: string, ailleurs: string;
  type Ind = { id: string; values?: { v: unknown; date: string; occurrence?: string; note?: string }[] };
  const etat = async () => (await admin.get('/api/suivi/etat')).json() as { indicators: Ind[] };
  const valeurs = async (id: string) => (await etat()).indicators.find((i) => i.id === id)?.values ?? [];
  const url = (id: string) => `/api/grc/${A}/objects/${id}/validations`;
  const valider = (a: Agent, id: string, corps: Record<string, unknown>) =>
    a.post(url(id), { requestId: crypto.randomUUID(), result: 'ok', ...corps });
  const trois = (a: string, b: string, c: string) => [
    { id: total, value: a },
    { id: exploitables, value: b },
    { id: critiques, value: c },
  ];
  const creer = async (smsi: string, cle: string, corps: Record<string, unknown>) => {
    const r = await admin.post(`/api/grc/${smsi}/pilotage/objectifs/${cle}`, corps);
    expect(r.statusCode, r.body).toBeLessThan(300);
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
    objectif = await creer(A, 'objectives', { name: 'Réduire les vulnérabilités' });
    const ind = (name: string) => creer(A, 'indicators', { name, obj: objectif, dir: '≤', target: 10 });
    total = await ind('Vulnérabilités de l’organisation');
    exploitables = await ind('Vulnérabilités exploitables');
    critiques = await ind('Vulnérabilités critiques');
    ailleurs = await creer(B, 'indicators', { name: 'Autre', obj: await creer(B, 'objectives', { name: 'Autre' }) });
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
  });
  afterAll(async () => t.close());

  it('refuse une métrique inconnue ou d’un autre périmètre, et une métrique en double', async () => {
    for (const ids of [['IND999'], [ailleurs], [total, total]]) {
      const r = await admin.post(`/api/grc/${A}/objects`, { kind: 'task_series', name: 'X', data: donnees(ids) });
      expect(r.statusCode, r.body).toBe(422);
    }
  });

  it('présente les métriques à qui peut valider, et à lui seul', async () => {
    const r = (await contributeur.get(url(occ[0]!))).json();
    expect(r.metriques).toEqual([
      { id: total, nom: 'Vulnérabilités de l’organisation', cible: '≤ 10', nombre: true, derniere: null },
      { id: exploitables, nom: 'Vulnérabilités exploitables', cible: '≤ 10', nombre: true, derniere: null },
      { id: critiques, nom: 'Vulnérabilités critiques', cible: '≤ 10', nombre: true, derniere: null },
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
    expect(await valeurs(total)).toEqual([]);
    expect((await contributeur.get(url(occ[0]!))).json().etat).toBe('ouverte');
  });

  it('un contributeur sans droit Pilotage alimente les indicateurs, une seule fois par commande', async () => {
    const direct = await contributeur.post(`/api/grc/${A}/pilotage/objectifs/indicators/${total}/values`, {
      date: '2026-12-01',
      value: '1',
    });
    expect(direct.statusCode).toBeGreaterThanOrEqual(403);
    const corps = { requestId: crypto.randomUUID(), result: 'ok', mesures: trois('1 250', '8', '3') };
    const r = await contributeur.post(url(occ[0]!), corps);
    expect(r.statusCode, r.body).toBe(201);
    expect((await contributeur.post(url(occ[0]!), corps)).json().rejoue).toBe(true);
    expect(await valeurs(total)).toMatchObject([
      { v: 1250, occurrence: occ[0], note: 'Tâche récurrente : Vérifier les vulnérabilités Defender' },
    ]);
    expect(await valeurs(critiques)).toMatchObject([{ v: 3 }]);
    // Les chiffres de la synthèse (objectifs, tableau de bord) suivent : deux cibles atteintes, une dépassée.
    const e = await etat();
    const aMoi = e.indicators.filter((i) => [total, exploitables, critiques].includes(i.id));
    expect(indicateursSynthese({ indicators: aMoi })).toMatchObject({ atteints: 2, nonAtteints: 1, nonMesures: 0 });
    // Journal : valeurs lues par le contributeur, masquées au lecteur sans droit Pilotage.
    expect((await contributeur.get(url(occ[0]!))).json().items[0].mesures[0]).toEqual({
      id: total,
      nom: 'Vulnérabilités de l’organisation',
      valeur: '1250',
    });
    expect((await lecteur.get(url(occ[0]!))).json().items[0].mesures).toBeUndefined();
  });

  it('une occurrence rouverte corrige sa mesure au lieu d’en ajouter une ; le journal garde les deux', async () => {
    const reouvrir = await admin.post(url(occ[0]!) + '/reouverture', {
      requestId: crypto.randomUUID(),
      reason: 'Erreur de saisie sur le total.',
    });
    expect(reouvrir.statusCode, reouvrir.body).toBe(201);
    expect((await valider(contributeur, occ[0]!, { mesures: trois('125', '8', '3') })).statusCode).toBe(201);
    expect((await valeurs(total)).map((v) => v.v)).toEqual([125]);
    const items = (await admin.get(url(occ[0]!))).json().items;
    expect(items.map((i: { mesures: { valeur: string }[] }) => i.mesures[0]?.valeur)).toEqual([
      '1250',
      undefined,
      '125',
    ]);
  });

  it('une tâche non réalisée ne demande aucune métrique', async () => {
    const ko = { result: 'ko', comment: 'Console indisponible ce mois-ci.' };
    expect((await valider(contributeur, occ[1]!, { ...ko, mesures: trois('1', '2', '3') })).statusCode).toBe(422);
    expect((await valider(contributeur, occ[1]!, ko)).statusCode).toBe(201);
    expect(await valeurs(total)).toHaveLength(1);
  });

  it('un gestionnaire sans droit Pilotage garde les métriques en place mais n’en associe pas', async () => {
    const lu = async () => (await admin.get(`/api/grc/${A}/objects/${serie.id}`)).json();
    const put = async (ids: string[]) =>
      gestionnaire.put(
        `/api/grc/${A}/objects/${serie.id}`,
        { kind: 'task_series', name: serie.name, data: { ...(await lu()).data, indicateurs: ids } },
        { 'if-match': `"${(await lu()).version}"` },
      );
    const autre = await creer(A, 'indicators', { name: 'Délai', obj: objectif });
    expect((await put([total, exploitables, critiques, autre])).statusCode).toBe(403);
    const garde = await put([total, exploitables, critiques]);
    expect(garde.statusCode, garde.body).toBe(200);
  });

  it('un indicateur supprimé quitte la tâche : son identifiant réutilisé ne vise pas un autre indicateur', async () => {
    const r = await admin.del(`/api/grc/${A}/pilotage/objectifs/indicators/${critiques}?confirm=SUPPRIMER`);
    expect(r.statusCode, r.body).toBeLessThan(300);
    expect((await admin.get(`/api/grc/${A}/objects/${serie.id}`)).json().data.indicateurs).toEqual([
      total,
      exploitables,
    ]);
    const ok = await valider(contributeur, occ[2]!, { mesures: trois('90', '4', '0').slice(0, 2) });
    expect(ok.statusCode, ok.body).toBe(201);
    expect((await valeurs(total)).map((v) => v.v)).toEqual([125, 90]);
  });

  it('supprimer l’objectif retire ses métriques de la tâche', async () => {
    const r = await admin.del(`/api/grc/${A}/pilotage/objectifs/objectives/${objectif}?confirm=SUPPRIMER`);
    expect(r.statusCode, r.body).toBeLessThan(300);
    expect((await admin.get(`/api/grc/${A}/objects/${serie.id}`)).json().data.indicateurs).toEqual([]);
  });
});
