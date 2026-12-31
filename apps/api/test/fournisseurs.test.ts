/* Fournisseurs de l'organisation (ADR 0032, lot M4) : registre historique sans copie, critères définis par l'organisme
   (aucun fourni), évaluations immuables indépendantes des périmètres, rattachement à plusieurs périmètres. Données fictives. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FrameworkDefinition } from '@suivi/shared';
import { Agent, createTestApp, login, makeUser, type TestApp, type TestUser } from './helpers.js';

let t: TestApp,
  a: Agent,
  reader: Agent,
  contributor: Agent,
  outsider: Agent,
  outsiderUser: TestUser,
  scopeA: string,
  scopeB: string,
  restricted: string,
  fw: string,
  supplier: string,
  crit1: { id: string; version: number },
  crit2: { id: string; version: number };
const REQ = () => `requirement:${fw}:1:SUP-REQ-1`;
const evalBody = (items: { criterionId: string; meets: boolean | null; result?: string }[], extra = {}) => ({
  evaluatedAt: '2026-10-01',
  conclusion: 'Évaluation fictive de recette',
  nextReviewAt: null,
  items,
  confirm: 'ENREGISTRER',
  ...extra,
});
const critBody = (label: string, extra = {}) => ({
  label,
  description: 'Critère fictif de recette',
  purposes: ['evaluation'],
  requirementRefs: [],
  reason: 'Définition fictive de recette',
  ...extra,
});

beforeAll(async () => {
  t = await createTestApp();
  a = await login(t, await makeUser(t, 'sup_admin', 'admin'));
  const readerUser = await makeUser(t, 'sup_reader', 'ro'),
    writerUser = await makeUser(t, 'sup_writer', 'rw');
  outsiderUser = await makeUser(t, 'sup_outsider', 'rw');
  const def: FrameworkDefinition = {
    name: 'Référentiel fournisseurs fictif',
    identifier: 'SUP-FW',
    source: {
      organisation: 'Organisation fictive',
      document: 'Document de recette',
      url: 'https://example.invalid/recette',
      version: '1',
      date: '2026-10-13',
      license: 'Données fictives de test',
      verifiedAt: '',
      normative: false,
      status: 'organisation',
    },
    domains: [{ id: 'gouvernance', label: 'Gouvernance' }],
    requirements: [
      {
        id: 'SUP-REQ-1',
        domain: 'gouvernance',
        title: 'Exigence fictive',
        description: 'Fictif',
        applicability: 'Tout',
        measureRefs: [],
      },
    ],
  };
  const p = await a.post('/api/library/frameworks/preview', { id: null, definition: def });
  const r = await a.post(
    '/api/library/frameworks/publish',
    {
      id: null,
      definition: def,
      previewId: p.json().previewId,
      reason: 'Publication fictive de recette',
      confirm: 'PUBLIER',
    },
    { 'if-match': '"0"' },
  );
  fw = r.json().id;
  const mk = async (name: string, extra = {}) =>
    (await a.post('/api/grc/smsis', { name, scope: 'Recette', timezone: 'Europe/Paris', ...extra })).json()
      .id as string;
  scopeA = await mk('Périmètre fournisseurs A');
  scopeB = await mk('Périmètre fournisseurs B');
  restricted = await mk('Périmètre fournisseurs restreint');
  // Un périmètre est restreint à sa création : on y donne l'accès (la désignation ferme les sessions de la personne).
  for (const s of [scopeA, scopeB]) {
    expect((await a.put(`/api/grc/${s}/members`, { userId: writerUser.id, write: true })).statusCode).toBe(204);
    expect((await a.put(`/api/grc/${s}/members`, { userId: readerUser.id, write: false })).statusCode).toBe(204);
  }
  reader = await login(t, readerUser);
  contributor = await login(t, writerUser);
  outsider = await login(t, outsiderUser);
});
afterAll(() => t.close());

describe('registre et critères', () => {
  it('ne fournit ni fournisseur ni critère au départ', async () => {
    expect((await reader.get('/api/suppliers')).json()).toEqual([]);
    expect((await reader.get('/api/suppliers/criteria')).json()).toEqual([]);
  });
  it('crée un fournisseur dans le registre historique, sans doublon de nom', async () => {
    expect((await reader.post('/api/suppliers', { name: 'Fournisseur fictif' })).statusCode).toBe(403);
    const before = (await a.get('/api/suivi/etat')).json();
    expect((await contributor.post('/api/suppliers', { name: 'Essai', bastion: 'invalide' })).statusCode).toBe(422);
    const r = await contributor.post('/api/suppliers', { name: 'Fournisseur fictif', bastion: 'En cours' });
    expect(r.json().bastion).toBe('En cours');
    expect(r.statusCode, r.body).toBe(200);
    supplier = r.json().id;
    expect(supplier).toBe('SUP-001');
    expect((await contributor.post('/api/suppliers', { name: 'fournisseur FICTIF' })).statusCode).toBe(409);
    const after = (await a.get('/api/suivi/etat')).json();
    expect(after.suppliers.map((s: { id: string }) => s.id)).toEqual(['SUP-001']);
    expect(after.items).toEqual(before.items);
  });
  it('modifie les champs de suivi (MFA, SSO, criticité, HDS, certificats, contrôles) et calcule les états', async () => {
    expect((await reader.patch(`/api/suppliers/${supplier}`, { mfa: 'Oui' })).statusCode).toBe(403);
    expect((await contributor.patch(`/api/suppliers/${supplier}`, {})).statusCode).toBe(422);
    expect((await contributor.patch(`/api/suppliers/${supplier}`, { mfa: 'Peut-être' })).statusCode).toBe(422);
    expect((await contributor.patch('/api/suppliers/SUP-999', { mfa: 'Oui' })).statusCode).toBe(404);
    expect((await reader.patch(`/api/suppliers/${supplier}`, { bastion: 'Oui' })).statusCode).toBe(403);
    expect((await contributor.patch(`/api/suppliers/${supplier}`, { bastion: 'invalide' })).statusCode).toBe(422);
    const r = await contributor.patch(`/api/suppliers/${supplier}`, {
      saas: true,
      mfa: 'Non',
      sso: 'En cours',
      bastion: 'Oui',
      critical: 'Oui',
      hds: 'Non',
      notes: 'Note fictive',
      certs: [{ type: 'ISO 27001', validUntil: '2020-01-01' }],
      controls: [{ t: 'Vérifier la MFA', ref: 'A.8.5', freq: 12, last: '2020-01-01' }, { t: 'Revue annuelle' }],
    });
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toMatchObject({
      saas: true,
      mfa: 'Non',
      certificateState: ['Expiré', 'bad'],
      controlSummary: { enRetard: 1, aRealiser: 1, total: 2 },
    });
    const liste = (await reader.get('/api/suppliers')).json() as {
      id: string;
      sso: string;
      bastion: string;
      controls: { id: string }[];
    }[];
    const ligne = liste.find((x) => x.id === supplier)!;
    expect(ligne.bastion).toBe('Oui');
    expect(ligne.sso).toBe('En cours');
    expect(ligne.controls.every((c) => !!c.id)).toBe(true);
    // Les autres données historiques ne sont pas touchées.
    const etat = (await a.get('/api/suivi/etat')).json();
    expect(etat.suppliers).toHaveLength(1);
    expect((await contributor.patch(`/api/suppliers/${supplier}`, { name: 'Autre nom' })).statusCode).toBe(200);
    expect((await contributor.patch(`/api/suppliers/${supplier}`, { name: 'Fournisseur fictif' })).statusCode).toBe(
      200,
    );
    expect((await contributor.patch(`/api/suppliers/${supplier}`, { name: 'x' })).statusCode).toBe(422);
  });
  it('protège la fiche contre l’écrasement : If-Match facultatif sur l’empreinte de l’enregistrement (412 si elle a changé)', async () => {
    type Ligne = { id: string; notes: string; sourceSha: string };
    const lue = ((await reader.get('/api/suppliers')).json() as Ligne[]).find((x) => x.id === supplier)!;
    expect(lue.sourceSha).toMatch(/^[a-f0-9]{64}$/);
    // Deux personnes ouvrent la même fiche ; la première enregistre avec l'empreinte lue.
    const r1 = await contributor.patch(
      `/api/suppliers/${supplier}`,
      { notes: 'Note fictive A' },
      { 'if-match': `"${lue.sourceSha}"` },
    );
    expect(r1.statusCode, r1.body).toBe(200);
    const apres = r1.json() as Ligne;
    expect(apres.sourceSha).not.toBe(lue.sourceSha);
    expect(r1.headers.etag).toBe(`"${apres.sourceSha}"`);
    // L'empreinte rendue est celle de la prochaine lecture.
    expect(((await reader.get('/api/suppliers')).json() as Ligne[]).find((x) => x.id === supplier)!.sourceSha).toBe(
      apres.sourceSha,
    );
    // La seconde enregistre avec l'ancienne empreinte : refusée, rien n'est écrit.
    const r2 = await contributor.patch(
      `/api/suppliers/${supplier}`,
      { notes: 'Note fictive B' },
      { 'if-match': `"${lue.sourceSha}"` },
    );
    expect(r2.statusCode).toBe(412);
    expect(r2.json().error).toMatch(/modifiée par quelqu’un d’autre/);
    expect(((await reader.get('/api/suppliers')).json() as Ligne[]).find((x) => x.id === supplier)!.notes).toBe(
      'Note fictive A',
    );
    // En-tête illisible : 428 ; sans en-tête (édition d'un seul champ dans la liste) : modification acceptée.
    expect(
      (await contributor.patch(`/api/suppliers/${supplier}`, { notes: 'x' }, { 'if-match': '"3"' })).statusCode,
    ).toBe(428);
    expect((await contributor.patch(`/api/suppliers/${supplier}`, { notes: '' })).statusCode).toBe(200);
  });
  it('réserve la définition des critères au droit d’administration', async () => {
    expect((await contributor.post('/api/suppliers/criteria', critBody('Critère refusé'))).statusCode).toBe(403);
    const r1 = await a.post('/api/suppliers/criteria', critBody('Maîtrise de la sous-traitance'));
    expect(r1.statusCode, r1.body).toBe(200);
    crit1 = r1.json();
    const r2 = await a.post(
      '/api/suppliers/criteria',
      critBody('Mesures de sécurité', { purposes: ['selection', 'surveillance'], requirementRefs: [REQ()] }),
    );
    expect(r2.statusCode, r2.body).toBe(200);
    crit2 = r2.json();
    expect(crit2).toMatchObject({ purposes: ['selection', 'surveillance'], requirementRefs: [REQ()], version: 1 });
    expect((await a.post('/api/suppliers/criteria', critBody('MAÎTRISE de la sous-traitance'))).statusCode).toBe(409);
  });
  it('refuse une exigence absente de la bibliothèque et un usage inconnu', async () => {
    const absente = `requirement:${fw}:1:INCONNUE`;
    expect(
      (await a.post('/api/suppliers/criteria', critBody('Exigence absente', { requirementRefs: [absente] })))
        .statusCode,
    ).toBe(422);
    const version = `requirement:${fw}:9:SUP-REQ-1`;
    expect(
      (await a.post('/api/suppliers/criteria', critBody('Version absente', { requirementRefs: [version] }))).statusCode,
    ).toBe(404);
    expect(
      (await a.post('/api/suppliers/criteria', critBody('Usage inconnu', { purposes: ['note'] }))).statusCode,
    ).toBe(422);
  });
});

describe('évaluations immuables, sans périmètre', () => {
  let first: { id: string; items: unknown[] };
  it('enregistre une évaluation avec le libellé et la version du critère figés', async () => {
    expect(
      (await reader.post(`/api/suppliers/${supplier}/evaluations`, evalBody([{ criterionId: crit1.id, meets: true }])))
        .statusCode,
    ).toBe(403);
    const r = await contributor.post(
      `/api/suppliers/${supplier}/evaluations`,
      evalBody([
        { criterionId: crit1.id, meets: true, result: 'Contrat examiné' },
        { criterionId: crit2.id, meets: null },
      ]),
    );
    expect(r.statusCode, r.body).toBe(200);
    first = r.json();
    expect(first).toMatchObject({
      supplierName: 'Fournisseur fictif',
      items: expect.any(Array),
      evaluator: 'sup_writer',
    });
    expect(first.items).toHaveLength(2);
    const l = (await reader.get('/api/suppliers')).json()[0];
    expect(l.current).toMatchObject({ id: first.id, items: 2, meets: 1, notMeets: 0, notAssessed: 1 });
  });
  it('conserve l’ancienne évaluation intacte quand le critère change, puis la plus récente devient courante', async () => {
    const upd = await a.put(
      `/api/suppliers/criteria/${crit1.id}`,
      critBody('Maîtrise de la sous-traitance (révisé)', { reason: 'Libellé précisé' }),
      { 'if-match': '"1"' },
    );
    expect(upd.statusCode, upd.body).toBe(200);
    expect(upd.json().version).toBe(2);
    expect(
      (await a.put(`/api/suppliers/criteria/${crit1.id}`, critBody('Périmé'), { 'if-match': '"1"' })).statusCode,
    ).toBe(412);
    const hist = (await reader.get(`/api/suppliers/${supplier}/evaluations`)).json();
    expect(hist[0].items.find((i: { criterionId: string }) => i.criterionId === crit1.id)).toMatchObject({
      criterionLabel: 'Maîtrise de la sous-traitance',
      criterionVersion: 1,
    });
    const second = await a.post(
      `/api/suppliers/${supplier}/evaluations`,
      evalBody([{ criterionId: crit1.id, meets: false, result: 'Écart relevé' }], {
        evaluatedAt: '2026-10-10',
        nextReviewAt: '2020-01-01',
      }),
    );
    expect(second.statusCode).toBe(422);
    const ok = await a.post(
      `/api/suppliers/${supplier}/evaluations`,
      evalBody([{ criterionId: crit1.id, meets: false, result: 'Écart relevé' }], { evaluatedAt: '2026-10-10' }),
    );
    expect(ok.statusCode, ok.body).toBe(200);
    const h2 = (await reader.get(`/api/suppliers/${supplier}/evaluations`)).json();
    expect(h2.map((e: { id: string }) => e.id)).toEqual([ok.json().id, first.id]);
    expect((await reader.get('/api/suppliers')).json()[0].current.id).toBe(ok.json().id);
  });
  it('refuse les évaluations incohérentes', async () => {
    const post = (b: unknown, id = supplier) => a.post(`/api/suppliers/${id}/evaluations`, b);
    expect((await post(evalBody([{ criterionId: crit1.id, meets: true }]), 'SUP-404')).statusCode).toBe(404);
    expect(
      (await post(evalBody([{ criterionId: crit1.id, meets: true }], { evaluatedAt: '2999-01-01' }))).statusCode,
    ).toBe(422);
    expect((await post(evalBody([]))).statusCode).toBe(422);
    expect(
      (
        await post(
          evalBody([
            { criterionId: crit1.id, meets: true },
            { criterionId: crit1.id, meets: false },
          ]),
        )
      ).statusCode,
    ).toBe(422);
    expect((await post({ ...evalBody([{ criterionId: crit1.id, meets: true }]), confirm: 'OK' })).statusCode).toBe(422);
  });
  it('est immuable en base et refuse un critère retiré', async () => {
    await expect(t.svc.db.q('UPDATE sup_evaluations SET conclusion=$1', ['modifiée'])).rejects.toThrow();
    await expect(t.svc.db.q('DELETE FROM sup_evaluation_items')).rejects.toThrow();
    await expect(t.svc.db.q('DELETE FROM sup_criterion_history')).rejects.toThrow();
    const arch = await a.post(
      `/api/suppliers/criteria/${crit2.id}/archive`,
      { reason: 'Critère remplacé', confirm: 'RETIRER' },
      { 'if-match': '"1"' },
    );
    expect(arch.statusCode, arch.body).toBe(200);
    expect(arch.json().archived).toBe(true);
    expect((await a.get('/api/suppliers/criteria')).json().map((k: { id: string }) => k.id)).toEqual([crit1.id]);
    expect((await a.get('/api/suppliers/criteria?archived=true')).json()).toHaveLength(2);
    const r = await a.post(
      `/api/suppliers/${supplier}/evaluations`,
      evalBody([{ criterionId: crit2.id, meets: true }]),
    );
    expect(r.statusCode).toBe(422);
  });
});

describe('rattachement aux périmètres', () => {
  it('rattache le même fournisseur à deux périmètres sans copier l’évaluation', async () => {
    expect((await reader.put(`/api/grc/${scopeA}/suppliers/${supplier}`)).statusCode).toBe(403);
    expect((await contributor.put(`/api/grc/${scopeA}/suppliers/${supplier}`)).statusCode).toBe(200);
    expect((await contributor.put(`/api/grc/${scopeA}/suppliers/${supplier}`)).statusCode).toBe(409);
    expect((await contributor.put(`/api/grc/${scopeB}/suppliers/${supplier}`)).statusCode).toBe(200);
    expect((await contributor.put(`/api/grc/${scopeB}/suppliers/SUP-404`)).statusCode).toBe(404);
    const [la, lb] = await Promise.all(
      [scopeA, scopeB].map(async (s) => (await reader.get(`/api/grc/${s}/suppliers`)).json()),
    );
    expect(la.suppliers[0].current).toEqual(lb.suppliers[0].current);
    expect(la.summary).toEqual({ attached: 1, evaluated: 1, notEvaluated: 0, toReview: 0 });
    expect((await reader.get('/api/suppliers')).json()[0].scopes.sort()).toEqual([scopeA, scopeB].sort());
    expect((await t.svc.db.one<{ n: string }>('SELECT count(*)::text n FROM sup_evaluations'))!.n).toBe('2');
  });
  it('signale à réévaluer quand la date prévue est dépassée, dans tous les périmètres', async () => {
    const r = await a.post(
      `/api/suppliers/${supplier}/evaluations`,
      evalBody([{ criterionId: crit1.id, meets: true }], { evaluatedAt: '2025-01-01', nextReviewAt: '2025-06-01' }),
    );
    expect(r.statusCode, r.body).toBe(200);
    // La date d'évaluation la plus récente reste l'évaluation courante : 2026-10-10.
    const l = (await reader.get(`/api/grc/${scopeA}/suppliers`)).json();
    expect(l.summary.toReview).toBe(0);
    const late = await a.post(
      `/api/suppliers/${supplier}/evaluations`,
      evalBody([{ criterionId: crit1.id, meets: true }], { evaluatedAt: '2026-10-11', nextReviewAt: '2026-10-12' }),
    );
    expect(late.statusCode, late.body).toBe(200);
    for (const s of [scopeA, scopeB])
      expect((await reader.get(`/api/grc/${s}/suppliers`)).json().summary).toMatchObject({ toReview: 1 });
  });
  it('retire le rattachement sans toucher au fournisseur ni aux évaluations', async () => {
    expect((await contributor.del(`/api/grc/${scopeB}/suppliers/${supplier}`)).statusCode).toBe(204);
    expect((await contributor.del(`/api/grc/${scopeB}/suppliers/${supplier}`)).statusCode).toBe(404);
    expect((await reader.get(`/api/grc/${scopeB}/suppliers`)).json().suppliers).toEqual([]);
    expect((await reader.get(`/api/grc/${scopeA}/suppliers`)).json().suppliers).toHaveLength(1);
    expect((await reader.get(`/api/suppliers/${supplier}/evaluations`)).json().length).toBeGreaterThan(0);
    expect((await reader.get('/api/suppliers')).json()).toHaveLength(1);
  });
  it('respecte l’accès aux périmètres restreints', async () => {
    expect((await outsider.put(`/api/grc/${restricted}/suppliers/${supplier}`)).statusCode).toBe(404);
    expect((await outsider.get(`/api/grc/${restricted}/suppliers`)).statusCode).toBe(404);
    expect((await a.put(`/api/grc/${restricted}/suppliers/${supplier}`)).statusCode).toBe(200);
    const visible = (await outsider.get('/api/suppliers')).json()[0].scopes;
    expect(visible).not.toContain(restricted);
    expect((await a.get('/api/suppliers')).json()[0].scopes).toContain(restricted);
    expect(outsiderUser.id).toBeTruthy();
  });
});

describe('suite donnée à une évaluation, dans un périmètre choisi', () => {
  let evaluationId: string;
  const ref = () => `legacy:suppliers:${supplier}`;
  const suite = (
    smsi: string,
    extra: Record<string, unknown>,
    agent = contributor,
    id = evaluationId,
    sup = supplier,
  ) => agent.post(`/api/suppliers/${sup}/evaluations/${id}/follow-up`, { smsi, ...extra });
  beforeAll(async () => {
    evaluationId = (await reader.get(`/api/suppliers/${supplier}/evaluations`)).json()[0].id;
  });
  it('crée une action liée au fournisseur sans rattacher l’évaluation au périmètre', async () => {
    const r = await suite(scopeA, { kind: 'action', name: 'Traiter l’écart relevé', dueAt: '2026-12-01' });
    expect(r.statusCode, r.body).toBe(200);
    const links = (await contributor.get(`/api/grc/${scopeA}/links?ref=${encodeURIComponent(ref())}`)).json();
    expect(links.map((l: { source_ref: string }) => l.source_ref)).toContain('object:' + r.json().id);
    const o = (await contributor.get(`/api/grc/${scopeA}/objects/${r.json().id}`)).json();
    expect(o.data.description).toContain(evaluationId);
    expect(o.data.dueAt).toBe('2026-12-01T12:00:00.000Z');
    expect((await t.svc.db.one<{ n: string }>('SELECT count(*)::text n FROM sup_evaluations'))!.n).toBe('4');
  });
  it('crée une série de réévaluation qui référence le fournisseur, sans fréquence par défaut', async () => {
    expect((await suite(scopeB, { kind: 'task_series', name: 'Réévaluer le fournisseur' })).statusCode).toBe(422);
    const r = await suite(scopeB, {
      kind: 'task_series',
      name: 'Réévaluer le fournisseur',
      start: '2026-11-01',
      interval: 6,
      unit: 'month',
    });
    expect(r.statusCode, r.body).toBe(200);
    const o = (await contributor.get(`/api/grc/${scopeB}/objects/${r.json().id}`)).json();
    expect(o.data.refs).toEqual([ref()]);
    expect(o.data.recurrence).toMatchObject({ unit: 'month', interval: 6, start: '2026-11-01', active: true });
  });
  it('refuse les cas invalides ou non autorisés', async () => {
    expect((await suite(scopeA, { kind: 'action', name: 'Trop tôt', dueAt: '2020-01-01' })).statusCode).toBe(422);
    expect(
      (await suite(scopeA, { kind: 'action', name: 'Évaluation inconnue' }, contributor, crypto.randomUUID()))
        .statusCode,
    ).toBe(404);
    const other = (await a.post('/api/suppliers', { name: 'Autre fournisseur fictif' })).json().id;
    expect(
      (await suite(scopeA, { kind: 'action', name: 'Mauvais fournisseur' }, contributor, evaluationId, other))
        .statusCode,
    ).toBe(404);
    expect((await suite(scopeA, { kind: 'action', name: 'Lecture seule' }, reader)).statusCode).toBe(403);
    expect((await suite(restricted, { kind: 'action', name: 'Hors accès' }, outsider)).statusCode).toBe(404);
    expect((await suite(scopeA, { kind: 'action', name: 'x' })).statusCode).toBe(422);
  });
  it('autorise le lien manuel vers un fournisseur depuis un périmètre non commun, pas vers une fiche historique', async () => {
    const m = (
      await a.post(`/api/grc/${scopeA}/objects`, { kind: 'measure', name: 'Mesure fournisseur', data: {} })
    ).json().id;
    expect(
      (
        await a.post(`/api/grc/${scopeA}/links`, {
          source: 'object:' + m,
          target: ref(),
          type: 'related_to',
          note: 'Lien manuel',
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await a.post(`/api/grc/${scopeA}/links`, {
          source: 'object:' + m,
          target: 'legacy:findings:F-1',
          type: 'related_to',
          note: '',
        })
      ).statusCode,
    ).toBe(422);
  });
});

describe('critères et évaluations : détails (équivalence de la conversion Kysely)', () => {
  it('historique figé des critères, liste avec retirés, double retrait refusé, décompte et ordre des évaluations', async () => {
    const k = (await a.post('/api/suppliers/criteria', critBody('Plan de continuité testé'))).json();
    const m = await a.put(`/api/suppliers/criteria/${k.id}`, critBody('Plan de continuité testé chaque année'), {
      'if-match': `"${k.version}"`,
    });
    expect(m.statusCode, m.body).toBe(200);
    expect(m.json().updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    const archive = (v: number) =>
      a.post(
        `/api/suppliers/criteria/${k.id}/archive`,
        { reason: 'Critère remplacé', confirm: 'RETIRER' },
        { 'if-match': `"${v}"` },
      );
    const r = await archive(2);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toMatchObject({ archived: true, version: 3 });
    expect((await archive(3)).statusCode).toBe(409);
    const hist = await t.svc.db.q<{
      version: number;
      snapshot: { label: string; updatedAt: string; archived: boolean };
    }>('SELECT version, snapshot FROM sup_criterion_history WHERE criterion_id=$1 ORDER BY version', [k.id]);
    expect(hist.rows.map((h) => [h.version, h.snapshot.label, h.snapshot.archived])).toEqual([
      [1, 'Plan de continuité testé', false],
      [2, 'Plan de continuité testé chaque année', false],
      [3, 'Plan de continuité testé chaque année', true],
    ]);
    expect(hist.rows[2]!.snapshot.updatedAt).toBe(r.json().updatedAt);
    const actifs = (await reader.get('/api/suppliers/criteria')).json() as { id: string }[];
    const tous = (await reader.get('/api/suppliers/criteria?archived=true')).json() as { id: string; label: string }[];
    expect(actifs.some((x) => x.id === k.id)).toBe(false);
    expect(tous.some((x) => x.id === k.id)).toBe(true);
    const libelles = tous.map((x) => x.label.toLowerCase());
    expect(libelles).toEqual([...libelles].sort());
    // Décompte oui / non / non évalué et ordre : plus récente d'abord, la même date départagée par l'enregistrement.
    const a1 = (await a.post('/api/suppliers/criteria', critBody('Sauvegardes externalisées'))).json();
    const a2 = (await a.post('/api/suppliers/criteria', critBody('Journalisation conservée'))).json();
    const a3 = (await a.post('/api/suppliers/criteria', critBody('Accès d’administration tracés'))).json();
    const post = (items: { criterionId: string; meets: boolean | null }[], date = '2026-09-15') =>
      contributor.post(
        `/api/suppliers/${supplier}/evaluations`,
        evalBody(items, { evaluatedAt: date, nextReviewAt: '2027-09-15' }),
      );
    const e1 = await post([
      { criterionId: a1.id, meets: true },
      { criterionId: a2.id, meets: false },
      { criterionId: a3.id, meets: null },
    ]);
    expect(e1.statusCode, e1.body).toBe(200);
    // La réponse détaille les éléments (« items » est la liste) ; le décompte figure dans le résumé du registre.
    expect(e1.json()).toMatchObject({
      meets: 1,
      notMeets: 1,
      notAssessed: 1,
      evaluatedAt: '2026-09-15',
      nextReviewAt: '2027-09-15',
    });
    expect((e1.json().items as { meets: boolean | null }[]).map((x) => x.meets).sort()).toEqual(
      [false, null, true].sort(),
    );
    const e2 = (await post([{ criterionId: a1.id, meets: true }])).json();
    const hist2 = (await reader.get(`/api/suppliers/${supplier}/evaluations`)).json() as {
      id: string;
      evaluatedAt: string;
    }[];
    const i1 = hist2.findIndex((x) => x.id === e1.json().id),
      i2 = hist2.findIndex((x) => x.id === e2.id);
    expect(i2).toBeLessThan(i1);
    expect(hist2.every((x, i) => i === 0 || hist2[i - 1]!.evaluatedAt >= x.evaluatedAt)).toBe(true);
  });
});

describe('critères rattachés aux fournisseurs (ADR 0098)', () => {
  let k1: { id: string; version: number }, k2: { id: string; version: number };
  let s1: string, s2: string, s3: string, s4: string;
  type Ligne = {
    id: string;
    criteria: {
      id: string;
      label: string;
      archived: boolean;
      answer: { meets: boolean | null; evaluatedAt: string; evaluationId: string } | null;
    }[];
  };
  const ligne = async (id: string, agent = reader) =>
    ((await agent.get('/api/suppliers')).json() as Ligne[]).find((f) => f.id === id)!;
  const masse = (critere: string, body: unknown, agent = a) =>
    agent.post(`/api/suppliers/criteria/${critere}/suppliers`, body);
  const rattaches = async (critere: string) =>
    (
      await t.svc.db.q<{ supplier_id: string }>(
        'SELECT supplier_id FROM sup_criterion_links WHERE criterion_id=$1 ORDER BY supplier_id',
        [critere],
      )
    ).rows.map((r) => r.supplier_id);
  beforeAll(async () => {
    k1 = (await a.post('/api/suppliers/criteria', critBody('Clauses de confidentialité signées'))).json();
    k2 = (await a.post('/api/suppliers/criteria', critBody('Notification des incidents sous 24 h'))).json();
    const ajout = async (name: string) => (await a.post('/api/suppliers', { name })).json().id as string;
    s1 = await ajout('Fournisseur rattaché un');
    s2 = await ajout('Fournisseur rattaché deux');
    s3 = await ajout('Fournisseur rattaché trois');
    s4 = await ajout('Fournisseur rattaché quatre');
  });

  it('réserve la sélection en masse à l’administration, ouvre la fiche à la modification, refuse sans session', async () => {
    for (const agent of [reader, contributor]) {
      expect((await masse(k1.id, { attach: [s1] }, agent)).statusCode).toBe(403);
    }
    expect((await reader.put(`/api/suppliers/${s1}/criteria/${k1.id}`)).statusCode).toBe(403);
    expect((await reader.del(`/api/suppliers/${s1}/criteria/${k1.id}`)).statusCode).toBe(403);
    expect((await masse(k1.id, { attach: [s1] }, new Agent(t))).statusCode).toBe(401);
    expect((await new Agent(t).put(`/api/suppliers/${s1}/criteria/${k1.id}`)).statusCode).toBe(401);
    expect(await rattaches(k1.id)).toEqual([]);
  });

  it('rattache plusieurs fournisseurs en une opération, journalisée, et ignore ce qui est déjà fait', async () => {
    const r = await masse(k1.id, { attach: [s1, s2, s3] });
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toEqual({ criterionId: k1.id, attached: [s1, s2, s3], detached: [], suppliers: [s1, s2, s3] });
    const ev = await t.svc.db.one<{ username: string; details: { suppliers: string[] } }>(
      "SELECT username, details FROM audit_log WHERE action='supplier.criterion.attached' AND target=$1",
      [k1.id],
    );
    expect(ev).toMatchObject({ username: 'sup_admin' });
    expect(ev!.details.suppliers.sort()).toEqual([s1, s2, s3].sort());
    // Écart lu par l'écran : s1 déjà rattaché (ignoré), s2 détaché, s4 jamais rattaché (ignoré).
    const m = await masse(k1.id, { attach: [s1], detach: [s2, s4] });
    expect(m.statusCode, m.body).toBe(200);
    expect(m.json()).toMatchObject({ attached: [], detached: [s2], suppliers: [s1, s3] });
    expect(
      (await t.svc.db.q("SELECT 1 FROM audit_log WHERE action='supplier.criterion.attached' AND target=$1", [k1.id]))
        .rowCount,
    ).toBe(1);
    expect(
      (await t.svc.db.one<{ details: { suppliers: string[] } }>(
        "SELECT details FROM audit_log WHERE action='supplier.criterion.detached' AND target=$1",
        [k1.id],
      ))!.details.suppliers,
    ).toEqual([s2]);
  });

  it('refuse une opération incohérente et l’annule en entier si un fournisseur est absent', async () => {
    expect((await masse(k1.id, {})).statusCode).toBe(422);
    expect((await masse(k1.id, { attach: [s4], detach: [s4] })).statusCode).toBe(422);
    expect((await masse(k1.id, { attach: [s4, s4] })).statusCode).toBe(422);
    expect((await masse(crypto.randomUUID(), { attach: [s4] })).statusCode).toBe(404);
    const r = await masse(k1.id, { attach: [s4, 'SUP-404'] });
    expect(r.statusCode).toBe(404);
    expect(r.body).toContain('SUP-404');
    expect(await rattaches(k1.id)).toEqual([s1, s3]);
  });

  it('rattache et détache depuis la fiche, un seul rattachement par couple', async () => {
    const p = await a.put(`/api/suppliers/${s1}/criteria/${k2.id}`);
    expect(p.statusCode, p.body).toBe(200);
    expect(
      p
        .json()
        .criteria.map((x: { id: string }) => x.id)
        .sort(),
    ).toEqual([k1.id, k2.id].sort());
    expect((await a.put(`/api/suppliers/${s1}/criteria/${k2.id}`)).statusCode).toBe(409);
    expect((await a.put(`/api/suppliers/SUP-404/criteria/${k2.id}`)).statusCode).toBe(404);
    expect((await a.put(`/api/suppliers/${s1}/criteria/${crypto.randomUUID()}`)).statusCode).toBe(404);
    expect((await a.put(`/api/suppliers/${s1}/criteria/pas-un-uuid`)).statusCode).toBe(422);
    await expect(
      t.svc.db.q('INSERT INTO sup_criterion_links (criterion_id, supplier_id, attached_by) VALUES ($1,$2,$3)', [
        k2.id,
        s1,
        'sup_admin',
      ]),
    ).rejects.toThrow();
    expect((await a.put(`/api/suppliers/${s2}/criteria/${k2.id}`)).statusCode).toBe(200);
    expect((await a.del(`/api/suppliers/${s2}/criteria/${k2.id}`)).statusCode).toBe(204);
    expect((await a.del(`/api/suppliers/${s2}/criteria/${k2.id}`)).statusCode).toBe(404);
    expect(await rattaches(k2.id)).toEqual([s1]);
  });

  it('montre chaque critère rattaché avec la dernière réponse donnée, ou non évalué', async () => {
    const avant = await ligne(s1);
    expect(avant.criteria.map((x) => x.id).sort()).toEqual([k1.id, k2.id].sort());
    expect(avant.criteria.every((x) => x.answer === null && !x.archived)).toBe(true);
    const evaluer = async (items: { criterionId: string; meets: boolean | null }[], evaluatedAt: string) => {
      const r = await contributor.post(`/api/suppliers/${s1}/evaluations`, evalBody(items, { evaluatedAt }));
      expect(r.statusCode, r.body).toBe(200);
      return r.json().id as string;
    };
    const e1 = await evaluer(
      [
        { criterionId: k1.id, meets: true },
        { criterionId: k2.id, meets: false },
      ],
      '2026-10-01',
    );
    // Une évaluation plus récente qui ne porte pas k1 ne l'efface pas ; elle donne la réponse de k2.
    const e2 = await evaluer([{ criterionId: k2.id, meets: null }], '2026-10-05');
    // Une évaluation enregistrée après mais datée plus tôt ne remplace pas la plus récente.
    await evaluer([{ criterionId: k1.id, meets: false }], '2026-09-01');
    const l = await ligne(s1);
    const de = (id: string) => l.criteria.find((x) => x.id === id)!;
    expect(de(k1.id).answer).toEqual({ meets: true, evaluatedAt: '2026-10-01', evaluationId: e1 });
    expect(de(k2.id).answer).toEqual({ meets: null, evaluatedAt: '2026-10-05', evaluationId: e2 });
    expect(de(k1.id).label).toBe('Clauses de confidentialité signées');
    expect(l.criteria.map((x) => x.label.toLowerCase())).toEqual(l.criteria.map((x) => x.label.toLowerCase()).sort());
    // s3 : rattaché, jamais évalué ; s4 : aucun critère.
    expect((await ligne(s3)).criteria).toEqual([
      { id: k1.id, label: 'Clauses de confidentialité signées', archived: false, answer: null },
    ]);
    expect((await ligne(s4)).criteria).toEqual([]);
    // Même lecture dans un périmètre où le fournisseur est rattaché.
    expect((await contributor.put(`/api/grc/${scopeA}/suppliers/${s1}`)).statusCode).toBe(200);
    const perimetre = (await reader.get(`/api/grc/${scopeA}/suppliers`)).json().suppliers as Ligne[];
    expect(perimetre.find((f) => f.id === s1)!.criteria).toEqual(l.criteria);
  });

  it('garde rattaché un critère retiré, sans le rattacher à de nouveaux fournisseurs', async () => {
    const arch = await a.post(
      `/api/suppliers/criteria/${k1.id}/archive`,
      { reason: 'Critère remplacé', confirm: 'RETIRER' },
      { 'if-match': `"${k1.version}"` },
    );
    expect(arch.statusCode, arch.body).toBe(200);
    expect((await ligne(s1)).criteria.find((x) => x.id === k1.id)).toMatchObject({
      archived: true,
      answer: { meets: true, evaluatedAt: '2026-10-01' },
    });
    expect((await masse(k1.id, { attach: [s4] })).statusCode).toBe(409);
    expect((await a.put(`/api/suppliers/${s4}/criteria/${k1.id}`)).statusCode).toBe(409);
    expect(await rattaches(k1.id)).toEqual([s1, s3]);
    // On peut encore l'en détacher ; les évaluations passées restent intactes.
    const d = await masse(k1.id, { detach: [s3] });
    expect(d.statusCode, d.body).toBe(200);
    expect(d.json().suppliers).toEqual([s1]);
    expect((await a.del(`/api/suppliers/${s1}/criteria/${k1.id}`)).statusCode).toBe(204);
    expect((await ligne(s1)).criteria.map((x) => x.id)).toEqual([k2.id]);
    const hist = (await reader.get(`/api/suppliers/${s1}/evaluations`)).json() as {
      items: { criterionId: string }[];
    }[];
    expect(hist).toHaveLength(3);
    expect(hist.flatMap((e) => e.items.map((i) => i.criterionId))).toContain(k1.id);
  });

  it('ouvre le rattachement depuis la fiche au droit de modification (décision du RSSI)', async () => {
    const k = (await a.post('/api/suppliers/criteria', critBody('Critère rattaché par un contributeur'))).json();
    expect((await contributor.put(`/api/suppliers/${s1}/criteria/${k.id}`)).statusCode).toBe(200);
    expect(await rattaches(k.id)).toEqual([s1]);
    expect((await contributor.del(`/api/suppliers/${s1}/criteria/${k.id}`)).statusCode).toBe(204);
    expect(await rattaches(k.id)).toEqual([]);
  });
});
