/* « Trajectoire d'un risque » (ADR 0130) : appréciations placées sur la matrice, plan relié, changements depuis la dernière
   appréciation, acceptation et droits de lecture. Données fictives. */
import crypto from 'node:crypto';
import { jourParis, methodTemplate, type TrajectoireRisque } from '@suivi/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, login, makeUser, type Agent, type TestApp } from './helpers.js';

let t: TestApp, admin: Agent, S: string, methodId: string, risque: string, mesure: string, action: string;
const racine = () => `/api/grc/${S}`;
const lire = async (agent = admin): Promise<TrajectoireRisque> => {
  const r = await agent.get(`${racine()}/risks/${risque}/trajectoire`);
  expect(r.statusCode, r.body).toBe(200);
  return r.json();
};
const creer = async (kind: string, name: string, data: Record<string, unknown> = {}) => {
  const r = await admin.post(`${racine()}/objects`, { kind, name, data });
  expect(r.statusCode, r.body).toBe(200);
  return r.json().id as string;
};
const objet = async (id: string) => (await admin.get(`${racine()}/objects/${id}`)).json();
const modifier = async (id: string, data: Record<string, unknown>) => {
  const o = await objet(id);
  const r = await admin.put(
    `${racine()}/objects/${id}`,
    { kind: o.kind, name: o.name, data: { ...o.data, ...data } },
    { 'if-match': `"${o.version}"` },
  );
  expect(r.statusCode, r.body).toBe(200);
};
const cote = (impact: number, vraisemblance: number) => ({
  dimensions: { severity: `impact_${impact}` },
  likelihood: `likelihood_${vraisemblance}`,
  level: null,
  inputs: {},
});
const apprecier = async (brut: [number, number], residuel: [number, number], decision: 'draft' | 'approved') => {
  const corps = { ratings: { gross: cote(...brut), residual: cote(...residuel) }, rationale: 'Motif fictif', decision };
  const p = await admin.post(`${racine()}/risks/${risque}/preview`, corps);
  expect(p.statusCode, p.body).toBe(200);
  const r = await admin.post(
    `${racine()}/risks/${risque}/evaluate`,
    { ...corps, previewId: p.json().previewId, requestId: crypto.randomUUID(), confirm: 'ENREGISTRER' },
    { 'if-match': `"${(await objet(risque)).version}"` },
  );
  expect(r.statusCode, r.body).toBe(200);
};

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'tr_admin', 'admin'));
  S = (await admin.post('/api/grc/smsis', { name: 'Site fictif', scope: 'x', timezone: 'Europe/Paris' })).json().id;
  const modele = methodTemplate('custom');
  const definition = { ...modele, reevaluation: { ...modele.reevaluation, requireApproval: false } };
  const p = await admin.post(`${racine()}/methods/preview`, { id: null, definition });
  const pub = await admin.post(
    `${racine()}/methods/publish`,
    { id: null, definition, previewId: p.json().previewId, reason: 'Méthode fictive', confirm: 'PUBLIER' },
    { 'if-match': '"0"' },
  );
  expect(pub.statusCode, pub.body).toBe(200);
  methodId = pub.json().methodId;
  risque = await creer('risk', 'Intrusion fictive par accès distant', {
    description: '',
    code: 'R-07',
    ownerId: null,
    methodId,
    methodVersion: 1,
    domain: '',
    entity: '',
    scope: '',
    strategy: 'reduce',
    acceptanceReason: '',
    reviewAt: '2026-01-31',
    stages: {},
  });
});
afterAll(() => t.close());

describe('trajectoire', () => {
  it('un risque jamais apprécié : la méthode est donnée, aucun point', async () => {
    expect(await lire()).toMatchObject({
      code: 'R-07',
      nom: 'Intrusion fictive par accès distant',
      perimetre: { id: S, nom: 'Site fictif' },
      proprietaire: '',
      revue: { le: '2026-01-31', enRetard: true },
      methode: { version: 1 },
      appreciations: [],
      changements: [],
      mesures: [],
      acceptation: { etat: 'sans_objet', remonte: false },
      tronque: false,
      peut: { apprecier: true, valider: true, decider: false, traiter: true },
    });
  });

  it('chaque appréciation garde son niveau enregistré et sa case', async () => {
    await apprecier([4, 4], [4, 3], 'approved');
    await apprecier([4, 4], [2, 2], 'draft');
    const f = await lire();
    expect(f.appreciations.map((a) => [a.revision, a.validee])).toEqual([
      [2, false],
      [1, true],
    ]);
    expect(f.appreciations[1]!.brut).toMatchObject({
      gravite: 'Critique',
      vraisemblance: 'Très probable',
      case: { impact: 'impact_4', vraisemblance: 'likelihood_4' },
    });
    expect(f.appreciations[0]!.residuel).toMatchObject({
      gravite: 'Significatif',
      case: { impact: 'impact_2', vraisemblance: 'likelihood_2' },
    });
    expect(f.appreciations[0]!.par).toBe('Nom tr_admin');
  });

  it('le plan suit les traitements ; une action close ou une mesure mise en place est signalée, sans changer le niveau', async () => {
    mesure = await creer('measure', 'Double facteur fictif', { implementationState: 'planned' });
    const traitement = await creer('treatment', 'Protéger les accès distants', {
      riskRefs: ['object:' + risque],
      measureRefs: ['object:' + mesure],
      expectedEffect: 'Baisse de la vraisemblance',
    });
    const a = await admin.post(`${racine()}/treatments/${traitement}/action`, {
      name: 'Fermer les accès inutiles',
      dueAt: '2099-01-10T12:00:00.000Z',
      ownerId: null,
    });
    expect(a.statusCode, a.body).toBe(200);
    action = a.json().id;
    let f = await lire();
    expect(f.traitements).toEqual([
      { id: traitement, nom: 'Protéger les accès distants', effet: 'Baisse de la vraisemblance' },
    ]);
    expect(f.mesures).toEqual([
      { id: mesure, nom: 'Double facteur fictif', miseEnOeuvre: 'planned', tenue: { part: null, etat: 'inconnue' } },
    ]);
    expect(f.actions).toMatchObject([{ id: action, close: false, enRetard: false }]);
    expect(f.changements).toEqual([]);
    const avant = f.appreciations;
    await modifier(mesure, { implementationState: 'in_place' });
    for (const status of ['progress', 'done'])
      await modifier(action, { status, justification: 'Travail fictif terminé' });
    f = await lire();
    expect(f.changements.map((c) => [c.id, c.quoi]).sort()).toEqual(
      [
        [action, 'action_close'],
        [mesure, 'mesure_en_place'],
      ].sort(),
    );
    expect(f.appreciations).toEqual(avant);
    // Une nouvelle appréciation en tient compte : plus rien à signaler.
    await apprecier([4, 4], [2, 1], 'approved');
    expect((await lire()).changements).toEqual([]);
  });

  it('une acceptation est à reprendre si le risque est réapprécié plus haut', async () => {
    await modifier(risque, { strategy: 'accept', acceptanceReason: 'Motif fictif d’acceptation' });
    expect((await lire()).acceptation).toMatchObject({ etat: 'a_decider', le: '' });
    const r = await admin.post(
      `${racine()}/pilotage/decisions`,
      {
        ref: 'object:' + risque,
        decision: {
          requestId: crypto.randomUUID(),
          operation: 'risk_acceptance',
          result: 'accepted',
          until: '2099-06-30',
          note: 'Décision fictive et documentée',
          date: jourParis(),
          refs: [],
          step: '',
          createFinding: false,
          createAction: false,
          confirm: 'ENREGISTRER',
        },
      },
      { 'if-match': `"${(await objet(risque)).version}"` },
    );
    expect(r.statusCode, r.body).toBe(200);
    let f = await lire();
    expect(f.acceptation).toMatchObject({
      etat: 'acceptee',
      jusquau: '2099-06-30',
      par: 'Nom tr_admin',
      remonte: false,
    });
    expect(f.peut.decider).toBe(true);
    await apprecier([4, 4], [4, 4], 'draft');
    f = await lire();
    expect(f.acceptation.remonte).toBe(false);
    await apprecier([4, 4], [2, 2], 'approved');
    expect((await lire()).acceptation).toMatchObject({ etat: 'acceptee', remonte: true });
  });
});

describe('droits', () => {
  it('sans accès au périmètre, ou pour une autre fiche : introuvable', async () => {
    const lecteur = await login(t, await makeUser(t, 'tr_lecteur', 'ro'));
    expect((await lecteur.get(`${racine()}/risks/${risque}/trajectoire`)).statusCode).toBe(404);
    expect((await admin.get(`${racine()}/risks/${mesure}/trajectoire`)).statusCode).toBe(404);
  });
});
