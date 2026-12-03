/* Scénarios EBIOS RM dans la carte des risques (ADR 0118, lots 1 et 2) : mode opératoire structuré d'un scénario
   opérationnel (étapes, mesures qui les coupent, mesures de protection), état, échéance et porteur d'une mesure, dates
   d'une étude. Cibles et droits vérifiés par le serveur, If-Match, porteur sans effet sur l'accès, masquage dans
   l'assistant, liens et carte des risques. Aucune migration. Données fictives. */
import { randomUUID } from 'node:crypto';
import type { LightMyRequestResponse } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { methodTemplate } from '@suivi/shared';
import { OUTILS, type ContexteOutil } from '../src/assistant/outils.js';
import { type Agent, createTestApp, login, makeUser, sessionUser, type TestApp, type TestUser } from './helpers.js';

let t: TestApp, a: Agent, pilote: Agent, piloteSansAudit: Agent, auditeur: Agent, porteur: Agent;
let porteurUser: TestUser, adminUser: TestUser;
let P: string, autre: string, groupe: string, groupeTemp: string, groupeVide: string;
const ids: Record<string, string> = {};
const ref = (k: string) => 'object:' + ids[k];
const objet = (id: string, perimetre = P) => `/api/grc/${perimetre}/objects/${id}`;
const etag = (r: LightMyRequestResponse) => String(r.headers.etag);

async function creer(agent: Agent, kind: string, name: string, data: Record<string, unknown>, cle?: string) {
  const r = await agent.post(`/api/grc/${P}/objects`, { kind, name, data });
  if (cle && r.statusCode === 200) ids[cle] = r.json().id;
  return r;
}
/** Relit la fiche puis la modifie avec sa version courante (If-Match). */
async function modifier(agent: Agent, cle: string, change: Record<string, unknown>, lecteur: Agent = a) {
  const lu = await lecteur.get(objet(ids[cle]!));
  expect(lu.statusCode, lu.body).toBe(200);
  const o = lu.json();
  return agent.put(
    objet(o.id),
    { kind: o.kind, name: o.name, data: { ...o.data, ...change } },
    { 'if-match': etag(lu) },
  );
}
async function role(id: string, permissions: string[]) {
  await t.svc.db.q('INSERT INTO roles(id, name, permissions) VALUES ($1, $2, $3)', [
    id,
    'Rôle fictif ' + id,
    permissions,
  ]);
}
async function membre(u: TestUser) {
  const m = await a.put(`/api/grc/${P}/members`, { userId: u.id, write: true });
  expect(m.statusCode, m.body).toBeLessThan(300);
}
const scenarioOp = (extra: Record<string, unknown> = {}) => ({
  studyRef: ref('etude'),
  strategicScenarioRef: ref('strat'),
  attackSequence: 'Hameçonnage puis chiffrement des serveurs',
  ...extra,
});

beforeAll(async () => {
  t = await createTestApp();
  adminUser = await makeUser(t, 'scen_admin', 'admin');
  a = await login(t, adminUser);
  P = (
    await a.post('/api/grc/smsis', { name: 'Périmètre des scénarios', scope: 'Recette', timezone: 'Europe/Paris' })
  ).json().id;
  autre = (
    await a.post('/api/grc/smsis', { name: 'Autre périmètre fictif', scope: 'Recette', timezone: 'Europe/Paris' })
  ).json().id;
  // Pilote des risques : modifie le pilotage et lit les mesures, sans les modifier.
  await role('r_scen_pilote', ['pilotage:lire', 'pilotage:modifier', 'audit:lire']);
  // Pilote sans aucun droit sur le module Audit.
  await role('r_scen_sans_audit', ['pilotage:lire', 'pilotage:modifier']);
  // Auditeur : modifie les mesures, lit le pilotage.
  await role('r_scen_auditeur', ['pilotage:lire', 'audit:lire', 'audit:modifier']);
  const piloteUser = await makeUser(t, 'scen_pilote', 'r_scen_pilote');
  const sansAuditUser = await makeUser(t, 'scen_sans_audit', 'r_scen_sans_audit');
  const auditeurUser = await makeUser(t, 'scen_auditeur', 'r_scen_auditeur');
  // Compte actif sans aucun rôle ni accès au périmètre : il sera porteur de mesures.
  porteurUser = await makeUser(t, 'scen_porteur', null, { rattache: false });
  for (const u of [piloteUser, sansAuditUser, auditeurUser]) await membre(u);
  pilote = await login(t, piloteUser);
  piloteSansAudit = await login(t, sansAuditUser);
  auditeur = await login(t, auditeurUser);
  porteur = await login(t, porteurUser);
  const nouveauGroupe = async (nom: string, membres: string[]) => {
    const id = (await t.svc.db.one<{ id: string }>('INSERT INTO groups(name) VALUES ($1) RETURNING id', [nom]))!.id;
    for (const m of membres) await t.svc.db.q('INSERT INTO user_groups(user_id, group_id) VALUES ($1, $2)', [m, id]);
    return id;
  };
  groupe = await nouveauGroupe('Équipe fictive des porteurs', [porteurUser.id]);
  groupeTemp = await nouveauGroupe('Équipe fictive temporaire', [adminUser.id]);
  groupeVide = await nouveauGroupe('Équipe fictive vide', []);

  // Étude, scénario stratégique, mesures et autres cibles.
  expect(
    (await creer(a, 'risk_study', 'Étude fictive des scénarios', { objective: 'Service fictif' }, 'etude')).statusCode,
  ).toBe(200);
  expect(
    (await creer(a, 'strategic_scenario', 'Rançongiciel fictif', { studyRef: ref('etude') }, 'strat')).statusCode,
  ).toBe(200);
  for (const [cle, nom] of [
    ['m1', 'Filtrage de la messagerie'],
    ['m2', 'Authentification multifacteur'],
    ['m3', 'Sauvegardes hors ligne'],
  ] as const)
    expect((await creer(a, 'measure', nom, { implementation: 'Fictive' }, cle)).statusCode).toBe(200);
  expect((await creer(a, 'soa', 'Applicabilité fictive', {}, 'soa')).statusCode).toBe(200);
  const ailleurs = await a.post(`/api/grc/${autre}/objects`, {
    kind: 'measure',
    name: 'Mesure d’un autre périmètre',
    data: {},
  });
  expect(ailleurs.statusCode, ailleurs.body).toBe(200);
  ids.ailleurs = ailleurs.json().id;
});
afterAll(() => t.close());

describe('mesure : état, échéance et porteur', () => {
  it('une mesure créée et modifiée comme avant reste acceptée ; ses champs sont conservés', async () => {
    const avant = {
      description: 'Mesure fictive existante',
      ownerId: null,
      status: 'draft',
      justification: 'Justification fictive',
      implementation: 'Déployée',
      verification: 'Revue annuelle',
      refs: [],
    };
    const r = await creer(a, 'measure', 'Mesure au format antérieur', avant, 'ancienne');
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().data).toMatchObject({ ...avant, implementationState: '', dueAt: '' });
    const vide = await creer(a, 'measure', 'Mesure sans données', {});
    expect(vide.statusCode, vide.body).toBe(200);
    const m = await modifier(a, 'ancienne', { implementation: 'Déployée et vérifiée' });
    expect(m.statusCode, m.body).toBe(200);
    expect(m.json().data).toMatchObject({ status: 'draft', justification: 'Justification fictive' });
  });

  it('enregistre l’état, l’échéance et un porteur groupe ; refuse les valeurs invalides (422)', async () => {
    const m = await modifier(auditeur, 'm1', {
      implementationState: 'in_progress',
      dueAt: '2027-03-31',
      responsable: { type: 'groupe', id: groupe },
    });
    expect(m.statusCode, m.body).toBe(200);
    expect(m.json().data).toMatchObject({
      implementationState: 'in_progress',
      dueAt: '2027-03-31',
      responsable: { type: 'groupe', id: groupe },
      ownerId: null,
    });
    const cas: [string, Record<string, unknown>][] = [
      ['état inconnu', { implementationState: 'termine' }],
      ['échéance inexistante', { dueAt: '2027-02-30' }],
      ['échéance au mauvais format', { dueAt: '31/03/2027' }],
      ['type de porteur inconnu', { responsable: { type: 'equipe', id: groupe } }],
      ['groupe inexistant', { responsable: { type: 'groupe', id: randomUUID() } }],
      ['groupe sans personne active', { responsable: { type: 'groupe', id: groupeVide } }],
      ['deux désignations', { ownerId: adminUser.id, responsable: { type: 'groupe', id: groupe } }],
      // Une personne doit déjà accéder au périmètre : la désignation ne lui ouvre rien.
      ['personne sans accès au périmètre', { ownerId: porteurUser.id, responsable: null }],
    ];
    for (const [nom, change] of cas) {
      const r = await modifier(a, 'm2', change);
      expect(r.statusCode, `${nom} : ${r.body}`).toBe(422);
    }
  });

  it('l’état, l’échéance et le porteur d’une mesure exigent audit:modifier', async () => {
    for (const change of [
      { implementationState: 'in_place' },
      { dueAt: '2027-01-15' },
      { responsable: { type: 'groupe', id: groupe } },
    ]) {
      expect((await modifier(pilote, 'm2', change)).statusCode).toBe(403);
      expect((await modifier(piloteSansAudit, 'm2', change)).statusCode).toBe(403);
    }
    const r = await modifier(auditeur, 'm2', { implementationState: 'in_place', dueAt: '2027-01-15' });
    expect(r.statusCode, r.body).toBe(200);
  });

  it('le porteur est un simple affichage : il n’ouvre la mesure à personne', async () => {
    // Le porteur (groupe dont il est membre) n'a aucun accès : la mesure lui reste fermée.
    expect([403, 404]).toContain((await porteur.get(objet(ids.m1!))).statusCode);
    expect([403, 404]).toContain((await porteur.get(`/api/grc/${P}/objects?kind=measure`)).statusCode);
    expect((await porteur.get('/api/registres/mes-elements')).json().items ?? []).toEqual([]);
  });

  it('une désignation déjà enregistrée ne bloque pas la mise à jour ; une nouvelle est contrôlée', async () => {
    const r = await modifier(a, 'm3', { responsable: { type: 'groupe', id: groupeTemp } });
    expect(r.statusCode, r.body).toBe(200);
    // Le groupe se vide : la mesure reste modifiable tant que la désignation ne change pas.
    await t.svc.db.q('DELETE FROM user_groups WHERE group_id = $1', [groupeTemp]);
    const maj = await modifier(a, 'm3', { implementation: 'Sauvegardes testées' });
    expect(maj.statusCode, maj.body).toBe(200);
    expect(maj.json().data.responsable).toEqual({ type: 'groupe', id: groupeTemp });
    expect((await modifier(a, 'm3', { responsable: { type: 'groupe', id: groupeVide } })).statusCode).toBe(422);
  });

  it('If-Match : une version périmée est refusée (412)', async () => {
    const lu = await a.get(objet(ids.m3!));
    const o = lu.json();
    const premiere = await a.put(
      objet(o.id),
      { kind: 'measure', name: o.name, data: { ...o.data, implementationState: 'planned' } },
      { 'if-match': etag(lu) },
    );
    expect(premiere.statusCode, premiere.body).toBe(200);
    const perimee = await a.put(
      objet(o.id),
      { kind: 'measure', name: o.name, data: { ...o.data, implementationState: 'in_place' } },
      { 'if-match': etag(lu) },
    );
    expect(perimee.statusCode).toBe(412);
  });
});

describe('scénario opérationnel : mode opératoire structuré', () => {
  it('enregistre les étapes nettoyées et leurs mesures ; une fiche sans les nouveaux champs reste valide', async () => {
    const sans = await creer(a, 'operational_scenario', 'Scénario au format antérieur', scenarioOp(), 'ancien');
    expect(sans.statusCode, sans.body).toBe(200);
    expect(sans.json().data).toMatchObject({ knowStep: '', knowMeasureRefs: [], protectionMeasureRefs: [] });
    const r = await creer(
      pilote,
      'operational_scenario',
      'Chiffrement fictif des serveurs',
      scenarioOp({
        knowStep: '  Recherche\ten sources \n ouvertes ',
        enterStep: 'Hameçonnage d’un administrateur',
        enterMeasureRefs: [ref('m1'), ref('m2')],
        exploitStep: 'Chiffrement des serveurs',
        exploitMeasureRefs: [ref('m2')],
        protectionMeasureRefs: [ref('m3')],
      }),
      'op',
    );
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().data).toMatchObject({
      knowStep: 'Recherche en sources ouvertes',
      enterMeasureRefs: [ref('m1'), ref('m2')],
      exploitMeasureRefs: [ref('m2')],
      protectionMeasureRefs: [ref('m3')],
      attackSequence: 'Hameçonnage puis chiffrement des serveurs',
    });
  });

  it('refuse une cible autre qu’une mesure (DdA, scénario, fiche historique) en 422', async () => {
    for (const [champ, cible] of [
      ['enterMeasureRefs', ref('soa')],
      ['protectionMeasureRefs', ref('soa')],
      ['exploitMeasureRefs', ref('strat')],
    ] as const) {
      const r = await modifier(a, 'op', { [champ]: [cible] });
      expect(r.statusCode, r.body).toBe(422);
      expect(r.json().error).toContain(`Cible non autorisée (${champ})`);
    }
    const historique = await modifier(a, 'op', { findStep: 'Rebond', findMeasureRefs: ['legacy:items:A-5.1'] });
    expect(historique.statusCode, historique.body).toBe(422);
    // Mesure d'un autre périmètre : introuvable ici.
    expect([404, 422]).toContain((await modifier(a, 'op', { protectionMeasureRefs: [ref('ailleurs')] })).statusCode);
  });

  it('une liste d’étape non vide sans libellé, un doublon ou plus de 50 mesures : 422 avec un message clair', async () => {
    const vide = await modifier(a, 'op', { knowStep: '   ', knowMeasureRefs: [ref('m1')] });
    expect(vide.statusCode).toBe(422);
    expect(vide.json().error).toContain('Décrivez l’étape « Connaître » avant d’y rattacher des mesures.');
    const doublon = await modifier(a, 'op', { protectionMeasureRefs: [ref('m3'), ref('m3')] });
    expect(doublon.statusCode).toBe(422);
    expect(doublon.json().error).toContain('Une même mesure figure deux fois dans la liste.');
    const trop = await modifier(a, 'op', {
      protectionMeasureRefs: Array.from({ length: 51 }, () => 'object:' + randomUUID()),
    });
    expect(trop.statusCode).toBe(422);
    const long = await modifier(a, 'op', { findStep: 'x'.repeat(201) });
    expect(long.statusCode).toBe(422);
  });

  it('étapes et rattachements : pilotage:modifier sur le scénario et droit de lire la mesure', async () => {
    // Le pilote lit les mesures sans pouvoir les modifier : il les rattache.
    const r = await modifier(pilote, 'op', { findStep: 'Rebond vers les serveurs', findMeasureRefs: [ref('m3')] });
    expect(r.statusCode, r.body).toBe(200);
    // Sans droit de lecture sur les mesures, le rattachement est refusé.
    const refuse = await modifier(piloteSansAudit, 'op', { knowMeasureRefs: [ref('m1')] }, a);
    expect(refuse.statusCode, refuse.body).toBe(403);
    // L'auditeur ne modifie pas le pilotage.
    expect((await modifier(auditeur, 'op', { knowStep: 'Autre étape' })).statusCode).toBe(403);
  });

  it('If-Match : une version périmée est refusée (412)', async () => {
    const lu = await a.get(objet(ids.op!));
    const o = lu.json();
    const premiere = await a.put(
      objet(o.id),
      { kind: o.kind, name: o.name, data: { ...o.data, exploitStep: 'Chiffrement et exfiltration' } },
      { 'if-match': etag(lu) },
    );
    expect(premiere.statusCode, premiere.body).toBe(200);
    const perimee = await a.put(
      objet(o.id),
      { kind: o.kind, name: o.name, data: { ...o.data, exploitStep: 'Autre' } },
      { 'if-match': etag(lu) },
    );
    expect(perimee.statusCode).toBe(412);
  });

  it('les rattachements apparaissent dans les liens de la mesure, dans les deux sens', async () => {
    const liens = await a.get(`/api/grc/${P}/links?ref=${encodeURIComponent(ref('m3'))}`);
    expect(liens.statusCode, liens.body).toBe(200);
    const entrants = (liens.json() as { source_ref: string; sens: string }[]).filter((l) => l.sens === 'entrant');
    expect(entrants.map((l) => l.source_ref)).toContain(ref('op'));
    const sortants = await a.get(`/api/grc/${P}/links?ref=${encodeURIComponent(ref('op'))}`);
    const cibles = (sortants.json() as { target_ref: string; sens: string }[])
      .filter((l) => l.sens === 'sortant')
      .map((l) => l.target_ref);
    expect(cibles).toEqual(expect.arrayContaining([ref('m1'), ref('m2'), ref('m3')]));
  });

  it('la carte des risques (et son export JSON, qui reprend la projection) porte les nouveaux champs et liens', async () => {
    const definition = methodTemplate('iso27005');
    const p = await a.post(`/api/grc/${P}/methods/preview`, { id: null, definition });
    const pub = await a.post(
      `/api/grc/${P}/methods/publish`,
      { id: null, definition, previewId: p.json().previewId, reason: 'Méthode de recette', confirm: 'PUBLIER' },
      { 'if-match': '"0"' },
    );
    expect(pub.statusCode, pub.body).toBe(200);
    const risque = await creer(a, 'risk', 'Risque fictif issu du scénario', {
      description: '',
      code: 'R-SC',
      ownerId: null,
      methodId: pub.json().methodId,
      methodVersion: 1,
      domain: '',
      entity: '',
      scope: '',
      strategy: 'reduce',
      acceptanceReason: '',
      reviewAt: null,
      stages: {},
      studyRef: ref('etude'),
      scenarioRef: ref('op'),
    });
    expect(risque.statusCode, risque.body).toBe(200);
    const carte = await a.get(`/api/grc/${P}/risk-map`);
    expect(carte.statusCode, carte.body).toBe(200);
    const m = carte.json() as {
      nodes: { ref: string; data: Record<string, unknown> }[];
      edges: { source_ref: string; target_ref: string }[];
    };
    const noeud = m.nodes.find((n) => n.ref === ref('op'));
    expect(noeud?.data).toMatchObject({
      knowStep: 'Recherche en sources ouvertes',
      protectionMeasureRefs: [ref('m3')],
    });
    expect(m.edges).toEqual(
      expect.arrayContaining([expect.objectContaining({ source_ref: ref('op'), target_ref: ref('m3') })]),
    );
  });
});

describe('étude : date d’évaluation et prochaine revue', () => {
  it('pilotage:modifier enregistre les dates ; la revue ne précède pas l’évaluation (422)', async () => {
    const r = await modifier(pilote, 'etude', { assessedAt: '2026-12-03', reviewAt: '2027-12-03' });
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().data).toMatchObject({ assessedAt: '2026-12-03', reviewAt: '2027-12-03' });
    const avant = await modifier(a, 'etude', { assessedAt: '2026-12-03', reviewAt: '2026-11-30' });
    expect(avant.statusCode).toBe(422);
    expect(avant.json().error).toContain('La prochaine revue ne peut pas précéder la date d’évaluation de l’étude.');
    expect((await modifier(a, 'etude', { assessedAt: '2026-02-30' })).statusCode).toBe(422);
    expect((await modifier(auditeur, 'etude', { reviewAt: '2028-01-01' })).statusCode).toBe(403);
    // Vue de l'étude : les dates sont dans la fiche de l'étude.
    const vue = await a.get(`/api/grc/${P}/risk-studies/${ids.etude}`);
    expect(vue.statusCode, vue.body).toBe(200);
    expect(vue.json().etude.data).toMatchObject({ assessedAt: '2026-12-03', reviewAt: '2027-12-03' });
  });
});

describe('assistant : le porteur n’est pas transmis', () => {
  it('lire_element masque `responsable` comme `ownerId`', async () => {
    const lire = OUTILS.find((o) => o.nom === 'lire_element')!;
    const ctx = {
      g: t.svc.grc,
      user: await sessionUser(t, adminUser),
      perimetres: new Set([P]),
    } as unknown as ContexteOutil;
    const r = (await lire.executer(ctx, { perimetre: P, id: ids.m1 })) as {
      donnees: { champs: Record<string, unknown> };
    };
    expect(r.donnees.champs.responsable).toBe('responsable désigné (identité non transmise)');
    expect(JSON.stringify(r)).not.toContain(groupe);
    expect(r.donnees.champs.implementationState).toBe('in_progress');
    // Sans porteur : rien d'inventé.
    const sans = (await lire.executer(ctx, { perimetre: P, id: ids.ancienne })) as {
      donnees: { champs: Record<string, unknown> };
    };
    expect(sans.donnees.champs).not.toHaveProperty('responsable');
    expect(sans.donnees.champs.ownerId).toBeNull();
  });
});
