/* Vue « Scénarios » de la carte des risques (ADR 0118, lot 3) : GET /api/grc/:smsi/risk-studies/:id/scenarios assemble
   une étude EBIOS RM (scénarios, sources, parties prenantes, biens supports, événements redoutés, niveaux des risques liés,
   mesures avec état, échéance, porteur et actions liées). Porte de lecture (ADR 0083) : droit de lire la gestion des
   risques exigé, mesure illisible ni montrée ni comptée, action d'un plan restreint sans son échéance, fiche archivée
   absente. Déclarée dans l'OpenAPI. Données fictives. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { methodTemplate, type ScenariosEtudeOut } from '@suivi/shared';
import { type Agent, createTestApp, login, makeUser, type TestApp, type TestUser } from './helpers.js';

let t: TestApp, a: Agent, pilote: Agent, sansAudit: Agent, sansPilotage: Agent;
let adminUser: TestUser;
let P: string, fonction: string;
const ids: Record<string, string> = {};
const ref = (k: string) => 'object:' + ids[k];
const url = (etude = ids.etude) => `/api/grc/${P}/risk-studies/${etude}/scenarios`;

async function creer(kind: string, name: string, data: Record<string, unknown>, cle: string, extra = {}) {
  const r = await a.post(`/api/grc/${P}/objects`, { kind, name, data, ...extra });
  expect(r.statusCode, r.body).toBe(200);
  ids[cle] = r.json().id;
}
async function role(id: string, permissions: string[]) {
  await t.svc.db.q('INSERT INTO roles(id, name, permissions) VALUES ($1, $2, $3)', [
    id,
    'Rôle fictif ' + id,
    permissions,
  ]);
}
const lire = async (agent: Agent, etude?: string) => {
  const r = await agent.get(url(etude));
  expect(r.statusCode, r.body).toBe(200);
  return r.json() as ScenariosEtudeOut;
};
const jour = (n: number) => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);

beforeAll(async () => {
  t = await createTestApp();
  adminUser = await makeUser(t, 'scv_admin', 'admin');
  a = await login(t, adminUser);
  P = (
    await a.post('/api/grc/smsis', {
      name: 'Périmètre de la vue Scénarios',
      scope: 'Recette',
      timezone: 'Europe/Paris',
    })
  ).json().id;
  await role('r_scv_pilote', ['pilotage:lire', 'audit:lire', 'ecarts:lire']);
  await role('r_scv_sans_audit', ['pilotage:lire', 'ecarts:lire']);
  await role('r_scv_audit', ['audit:lire', 'ecarts:lire']);
  const comptes = [
    await makeUser(t, 'scv_pilote', 'r_scv_pilote'),
    await makeUser(t, 'scv_sans_audit', 'r_scv_sans_audit'),
    await makeUser(t, 'scv_sans_pilotage', 'r_scv_audit'),
  ];
  for (const u of comptes) {
    const m = await a.put(`/api/grc/${P}/members`, { userId: u.id, write: false });
    expect(m.statusCode, m.body).toBeLessThan(300);
  }
  const [cPilote, cSansAudit, cSansPilotage] = comptes as [
    (typeof comptes)[0],
    (typeof comptes)[0],
    (typeof comptes)[0],
  ];
  pilote = await login(t, cPilote);
  sansAudit = await login(t, cSansAudit);
  sansPilotage = await login(t, cSansPilotage);
  fonction = (
    await a.post('/api/admin/fonctions', { name: 'Fonction fictive porteuse', members: [adminUser.id] })
  ).json().id;

  // Méthode publiée (niveaux Faible, Modéré, Élevé) pour apprécier le risque lié.
  const methode = methodTemplate('ebios_rm');
  const apercu = (await a.post(`/api/grc/${P}/methods/preview`, { id: null, definition: methode })).json();
  const publiee = await a.post(
    `/api/grc/${P}/methods/publish`,
    {
      id: null,
      definition: methode,
      previewId: apercu.previewId,
      reason: 'Méthode fictive de la vue Scénarios.',
      confirm: 'PUBLIER',
    },
    { 'if-match': '"0"' },
  );
  expect(publiee.statusCode, publiee.body).toBeLessThan(300);
  const methodId = publiee.json().methodId as string;

  await creer(
    'risk_study',
    'Étude fictive des scénarios',
    { assessedAt: '2026-11-14', reviewAt: '2027-05-14' },
    'etude',
  );
  await creer('risk_study', 'Étude fictive vide', {}, 'vide');
  const S = ref('etude');
  await creer('business_asset', 'Valeur fictive', { studyRef: S }, 'vm');
  await creer('support_asset', 'Bien fictif', { studyRef: S, businessAssetRefs: [ref('vm')] }, 'bs');
  await creer(
    'feared_event',
    'Événement fictif',
    { studyRef: S, businessAssetRef: ref('vm'), gravity: 4, consequences: 'Conséquence fictive.' },
    'er',
  );
  await creer('risk_source', 'Source fictive', { studyRef: S }, 'rs');
  await creer('sr_ov', 'Couple fictif', { studyRef: S, sourceRef: ref('rs'), objective: 'Objectif fictif' }, 'cv');
  await creer('ecosystem_party', 'Partie fictive', { studyRef: S }, 'pp');
  await creer(
    'strategic_scenario',
    'Stratégique fictif',
    { studyRef: S, srOvRef: ref('cv'), fearedEventRefs: [ref('er')], partyRefs: [ref('pp')], gravity: 4 },
    'ss',
  );
  await creer('strategic_scenario', 'Stratégique à décliner', { studyRef: S, gravity: 2 }, 'ss2');
  // Mesures dans les trois états, une sans état, une archivée ensuite.
  await creer('measure', 'Mesure en place', { implementationState: 'in_place', ownerId: adminUser.id }, 'enPlace');
  await creer(
    'measure',
    'Mesure en cours',
    { implementationState: 'in_progress', dueAt: '2027-01-31', responsable: { type: 'fonction', id: fonction } },
    'enCours',
  );
  await creer('measure', 'Mesure prévue sans échéance', { implementationState: 'planned' }, 'prevue');
  await creer('measure', 'Mesure sans état', {}, 'sansEtat');
  await creer('measure', 'Mesure archivée', { implementationState: 'in_place' }, 'archivee');
  await creer(
    'operational_scenario',
    'Scénario fictif structuré',
    {
      studyRef: S,
      strategicScenarioRef: ref('ss'),
      supportAssetRefs: [ref('bs')],
      likelihood: 3,
      knowStep: 'Repérage fictif',
      knowMeasureRefs: [ref('prevue')],
      enterStep: 'Entrée fictive',
      enterMeasureRefs: [ref('enPlace'), ref('enCours'), ref('archivee')],
      exploitStep: 'Exploitation fictive',
      exploitMeasureRefs: [ref('enPlace'), ref('sansEtat')],
      protectionMeasureRefs: [ref('enCours')],
    },
    'so',
  );
  await creer(
    'operational_scenario',
    'Scénario fictif en texte libre',
    { studyRef: S, strategicScenarioRef: ref('ss'), attackSequence: 'Séquence fictive en texte libre.' },
    'libre',
  );
  await t.svc.db.q('UPDATE grc_objects SET archived=true WHERE id=$1', [ids.archivee]);
  // Risque lié au scénario structuré, apprécié (brut Élevé, résiduel Modéré).
  const risque = await a.post(`/api/grc/${P}/objects`, {
    kind: 'risk',
    name: 'Risque fictif du scénario',
    data: {
      description: '',
      code: 'RF-1',
      ownerId: null,
      methodId,
      methodVersion: 1,
      domain: 'SSI',
      entity: '',
      scope: '',
      strategy: 'reduce',
      acceptanceReason: '',
      reviewAt: null,
      stages: {},
      studyRef: S,
      scenarioRef: ref('so'),
    },
  });
  expect(risque.statusCode, risque.body).toBe(200);
  const note = (g: number, v: number) => ({
    dimensions: { severity: `impact_${g}` },
    likelihood: `likelihood_${v}`,
    level: null,
    inputs: {},
  });
  const intention = {
    ratings: { gross: note(4, 4), residual: note(3, 2) },
    rationale: 'Appréciation fictive de la vue Scénarios.',
    decision: 'draft',
  };
  const p = (await a.post(`/api/grc/${P}/risks/${risque.json().id}/preview`, intention)).json();
  const ev = await a.post(
    `/api/grc/${P}/risks/${risque.json().id}/evaluate`,
    { ...intention, previewId: p.previewId, requestId: crypto.randomUUID(), confirm: 'ENREGISTRER' },
    { 'if-match': `"${risque.json().version}"` },
  );
  expect(ev.statusCode, ev.body).toBeLessThan(300);
  // Actions liées à la mesure prévue : une ouverte du plan par défaut, une terminée, une d'un plan restreint.
  const action = async (cle: string, nom: string, dueAt: string, status: string, registreId?: string) => {
    await creer(
      'action',
      nom,
      {
        description: '',
        status: 'todo',
        ownerId: null,
        startAt: null,
        dueAt: `${dueAt}T09:00:00Z`,
        priority: 'normal',
        category: 'action',
        justification: '',
        reminderDays: 7,
        dependencies: [],
      },
      cle,
      registreId ? { registreId } : {},
    );
    // Une action ne se crée pas terminée : l'état terminal est posé directement.
    if (status !== 'todo')
      await t.svc.db.q("UPDATE grc_objects SET data=jsonb_set(data,'{status}',to_jsonb($2::text)) WHERE id=$1", [
        ids[cle],
        status,
      ]);
    const l = await a.post(`/api/grc/${P}/links`, {
      source: ref(cle),
      target: ref('prevue'),
      type: 'implements',
      note: '',
    });
    expect(l.statusCode, l.body).toBeLessThan(300);
  };
  const restreint = await a.post('/api/registres', {
    kind: 'plan_actions',
    name: 'Plan fictif restreint',
    referenceId: P,
    restreint: true,
  });
  expect(restreint.statusCode, restreint.body).toBeLessThan(300);
  await action('ouverte', 'Action fictive ouverte', jour(40), 'todo');
  await action('finie', 'Action fictive terminée', jour(5), 'done');
  await action('secrete', 'Action fictive restreinte', jour(10), 'todo', restreint.json().id);
}, 120_000);
afterAll(() => t.close());

describe('vue « Scénarios » : lecture assemblée d’une étude', () => {
  it('rend l’étude datée, une ligne par scénario opérationnel et une par scénario stratégique à décliner', async () => {
    const v = await lire(a);
    expect(v.etude).toEqual({
      id: ids.etude,
      nom: 'Étude fictive des scénarios',
      assessedAt: '2026-11-14',
      reviewAt: '2027-05-14',
    });
    expect(v.tronque).toBe(false);
    expect(v.lignes.map((l) => [l.type, l.nom]).sort()).toEqual([
      ['operationnel', 'Scénario fictif en texte libre'],
      ['operationnel', 'Scénario fictif structuré'],
      ['strategique', 'Stratégique à décliner'],
    ]);
    const so = v.lignes.find((l) => l.id === ids.so)!;
    expect(so).toMatchObject({
      strategiqueId: ids.ss,
      source: { nom: 'Source fictive', objectif: 'Objectif fictif' },
      partiesPrenantes: ['Partie fictive'],
      biensSupports: ['Bien fictif'],
      evenements: [
        {
          nom: 'Événement fictif',
          valeurMetier: 'Valeur fictive',
          gravite: { libelle: 'Critique', rang: 4 },
          consequences: 'Conséquence fictive.',
        },
      ],
      gravite: { libelle: 'Critique', rang: 4 },
      vraisemblance: { libelle: 'Très vraisemblable', rang: 3 },
    });
    expect(so.risques).toHaveLength(1);
    expect(so.risques[0]).toMatchObject({
      code: 'RF-1',
      brut: { libelle: 'Élevé', rang: 2, niveaux: 3 },
      residuel: { libelle: 'Modéré', rang: 1, niveaux: 3 },
    });
    expect(so.etapes.map((e) => [e.phase, e.libelle])).toEqual([
      ['know', 'Repérage fictif'],
      ['enter', 'Entrée fictive'],
      ['find', ''],
      ['exploit', 'Exploitation fictive'],
    ]);
    // La mesure archivée est absente des étapes et du dictionnaire.
    expect(so.etapes[1]!.mesures).toEqual([ref('enPlace'), ref('enCours')]);
    expect(so.protection).toEqual([ref('enCours')]);
    expect(Object.keys(v.mesures).sort()).toEqual(
      [ref('enPlace'), ref('enCours'), ref('prevue'), ref('sansEtat')].sort(),
    );
    expect(v.mesures[ref('enCours')]).toMatchObject({
      etat: 'in_progress',
      dueAt: '2027-01-31',
      porteur: { type: 'fonction', libelle: 'Fonction fictive porteuse' },
    });
    expect(v.mesures[ref('enPlace')]!.porteur).toEqual({ type: 'utilisateur', libelle: 'Nom scv_admin' });
    expect(v.mesures[ref('sansEtat')]).toMatchObject({ etat: '', porteur: null, actions: [] });
    const libre = v.lignes.find((l) => l.id === ids.libre)!;
    expect(libre.sequence).toBe('Séquence fictive en texte libre.');
    expect(libre.etapes.every((e) => !e.libelle && !e.mesures.length)).toBe(true);
    expect(libre.risques).toEqual([]);
  });

  it('actions liées : ouverture selon la politique ; celle d’un plan restreint n’est rendue qu’à qui le lit', async () => {
    const actionsDe = (v: ScenariosEtudeOut) => v.mesures[ref('prevue')]!.actions.map((x) => [x.nom, x.ouverte]).sort();
    expect(actionsDe(await lire(a))).toEqual([
      ['Action fictive ouverte', true],
      ['Action fictive restreinte', true],
      ['Action fictive terminée', false],
    ]);
    const v = await lire(pilote);
    expect(actionsDe(v)).toEqual([
      ['Action fictive ouverte', true],
      ['Action fictive terminée', false],
    ]);
    expect(JSON.stringify(v)).not.toContain('Action fictive restreinte');
  });

  it('sans droit de lire les mesures : aucune mesure montrée ni comptée, le reste de l’étude est rendu', async () => {
    const v = await lire(sansAudit);
    expect(v.mesures).toEqual({});
    const so = v.lignes.find((l) => l.id === ids.so)!;
    expect(so.etapes.flatMap((e) => e.mesures)).toEqual([]);
    expect(so.protection).toEqual([]);
    expect(so.etapes[1]!.libelle).toBe('Entrée fictive');
    expect(JSON.stringify(v)).not.toContain('Mesure en place');
  });

  it('refuse sans le droit de lire la gestion des risques (403), hors étude (422), étude inconnue (404)', async () => {
    expect((await sansPilotage.get(url())).statusCode).toBe(403);
    expect((await a.get(url(ids.enPlace))).statusCode).toBe(422);
    expect((await a.get(url('00000000-0000-4000-8000-00000000abcd'))).statusCode).toBe(404);
    // Compte sans rattachement au périmètre : le périmètre reste introuvable.
    const isole = await login(t, await makeUser(t, 'scv_isole', 'r_scv_pilote', { rattache: false }));
    expect((await isole.get(url())).statusCode).toBe(404);
  });

  it('étude sans scénario : aucune ligne', async () => {
    expect((await lire(a, ids.vide)).lignes).toEqual([]);
  });

  it('est déclarée dans le document OpenAPI avec son droit et son schéma de sortie', async () => {
    const doc = (await a.get('/api/openapi.json')).json();
    const op = doc.paths['/api/grc/{smsi}/risk-studies/{id}/scenarios'].get;
    expect(op['x-access']).toBe('pilotage:lire');
    expect(op.responses['200'].content['application/json'].schema).toBeTruthy();
  });
});
