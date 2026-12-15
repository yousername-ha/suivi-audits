/* Page Paramètres : sections, versions, permissions, politique de sécurité appliquée, cycle d'audit, logo. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, login, makeUser, PASSWORD, seedState, type Agent, type TestApp } from './helpers.js';

let t: TestApp;
let A: Agent;
beforeAll(async () => {
  t = await createTestApp();
  A = await login(t, await makeUser(t, 'admin', 'admin'));
});
afterAll(() => t.close());

const section = async (a: Agent, s: string) => {
  const r = await a.get(`/api/settings/${s}`);
  return { ...r.json(), etag: r.headers.etag as string };
};

describe('référentiels (BUG-047, BUG-048)', () => {
  it('le référentiel complémentaire actif est désigné par son identifiant et reste actif à l’enregistrement', async () => {
    const etat = (await A.get('/api/suivi/etat')).json();
    etat.frameworks = [{ id: 'recyf-2.5', name: 'ReCyF 2.5 (fictif)', requirements: [{ id: 'R1' }] }];
    await seedState(t, etat);
    let ref = await section(A, 'referentiels');
    expect(ref.info.complementaires).toEqual([{ id: 'recyf-2.5', nom: 'ReCyF 2.5 (fictif)', exigences: 1 }]);
    const r = await A.put(
      '/api/settings/referentiels',
      { activeFw: 'recyf-2.5', entityCategory: 'importante' },
      { 'if-match': ref.etag },
    );
    expect(r.statusCode, r.body).toBe(200);
    ref = await section(A, 'referentiels');
    expect(ref.values).toEqual({ activeFw: 'recyf-2.5', entityCategory: 'importante' });
    expect(((await A.get('/api/suivi/etat')).json().frameworks as unknown[]).length).toBe(1);
  });
  it('la catégorie d’entité se remet à « Non renseignée » et le journal reflète la valeur enregistrée', async () => {
    let ref = await section(A, 'referentiels');
    const r = await A.put(
      '/api/settings/referentiels',
      { activeFw: ref.values.activeFw, entityCategory: '' },
      { 'if-match': ref.etag },
    );
    expect(r.statusCode, r.body).toBe(200);
    ref = await section(A, 'referentiels');
    expect(ref.values.entityCategory).toBe('');
    expect(ref.values.activeFw).toBe('recyf-2.5');
    const log = await t.svc.db.one<{ details: { after: { entityCategory: string } } }>(
      "SELECT details FROM audit_log WHERE action = 'settings.update' ORDER BY id DESC LIMIT 1",
    );
    expect(log!.details.after.entityCategory).toBe('');
  });
});

describe('sauvegardes (BUG-072)', () => {
  it('refuse une date de test de restauration dans le futur, accepte aujourd’hui et le passé', async () => {
    const s = await section(A, 'sauvegardes');
    const futur = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
    const refus = await A.put(
      '/api/settings/sauvegardes',
      { ...s.values, dernierTestRestauration: futur },
      { 'if-match': s.etag },
    );
    expect(refus.statusCode, refus.body).toBe(422);
    expect(refus.body).toMatch(/futur/);
    const aujourdhui = new Date().toISOString().slice(0, 10);
    const ok = await A.put(
      '/api/settings/sauvegardes',
      { ...s.values, dernierTestRestauration: aujourdhui },
      { 'if-match': s.etag },
    );
    expect(ok.statusCode, ok.body).toBe(200);
  });
});

describe('paramètres', () => {
  it('onze sections, valeurs par défaut issues de la configuration', async () => {
    const r = await A.get('/api/settings');
    expect(r.statusCode).toBe(200);
    expect(r.json().map((x: { section: string }) => x.section)).toEqual([
      'general',
      'cycle',
      'referentiels',
      'apparence',
      'notifications',
      'import_export',
      'sauvegardes',
      'conservation',
      'courriel',
      'securite',
      'etablissement',
    ]);
    const g = await section(A, 'general');
    expect(g.values.appName).toBe('Suivi des audits SMSI');
    expect(g.version).toBe(0);
    expect(g.canWrite).toBe(true);
    const ref = await section(A, 'referentiels');
    expect(ref.info.referentiels[1].exigences).toBeGreaterThan(90); // Annexe A
  });

  it('enregistrement par section avec contrôle de version, appliqué immédiatement et journalisé', async () => {
    const g = await section(A, 'general');
    const body = { ...g.values, orgName: 'Organisation de test' };
    const r = await A.put('/api/settings/general', body, { 'if-match': g.etag });
    expect(r.statusCode).toBe(200);
    expect(r.json().version).toBe(1);
    expect((await A.get('/api/auth/me')).json().orgName).toBe('Organisation de test');
    // Même version qu'avant : quelqu'un a enregistré entre-temps.
    const stale = await A.put('/api/settings/general', body, { 'if-match': g.etag });
    expect(stale.statusCode).toBe(412);
    expect(stale.json().current.version).toBe(1);
    const log = await t.svc.db.one<{ details: { before: { orgName: string }; after: { orgName: string } } }>(
      "SELECT details FROM audit_log WHERE action = 'settings.update' ORDER BY id DESC LIMIT 1",
    );
    expect(log!.details.before.orgName).not.toBe('Organisation de test');
    expect(log!.details.after.orgName).toBe('Organisation de test');
    // Validation.
    const bad = await A.put('/api/settings/general', { ...body, email: 'pas-une-adresse' }, { 'if-match': '"1"' });
    expect(bad.statusCode).toBe(422);
  });

  it('style « Verre » unique (ADR 0121) : par défaut pour tous, thème sombre, anciennes valeurs relues comme « verre »', async () => {
    const reader = await login(t, await makeUser(t, 'style_reader', 'ro'));
    const me = (await reader.get('/api/auth/me')).json();
    expect(me.appearance.style).toBe('verre');
    expect(me.appearance.theme).toBe('sombre');
    const s = await section(A, 'apparence');
    expect(s.values.style).toBe('verre');
    expect(s.values.theme).toBe('sombre');
    // Un ancien style envoyé par un client périmé est relu comme « verre » ; le thème choisi reste enregistré.
    const ancien = await A.put(
      '/api/settings/apparence',
      { ...s.values, style: 'clair', theme: 'clair' },
      { 'if-match': s.etag },
    );
    expect(ancien.statusCode, ancien.body).toBe(200);
    const apres = (await reader.get('/api/auth/me')).json().appearance;
    expect(apres.style).toBe('verre');
    expect(apres.theme).toBe('clair');
    const invalide = await A.put('/api/settings/apparence', { ...s.values, style: 'rose' }, { 'if-match': '"1"' });
    expect(invalide.statusCode).toBe(422);
    const refus = await reader.put('/api/settings/apparence', { ...s.values, theme: 'sombre' }, { 'if-match': '"1"' });
    expect(refus.statusCode).toBe(403);
    expect((await reader.get('/api/auth/me')).json().appearance.theme).toBe('clair');
    // Un enregistrement antérieur au 15/12/2026 (« sage », « clair ») ou sans style reste lisible : « verre », sans perdre
    // les autres réglages de la section.
    for (const ancienStyle of ['sage', 'clair']) {
      await t.svc.db.q(
        "UPDATE settings SET value = jsonb_set(value, '{values,style}', to_jsonb($1::text)) WHERE key = 'section:apparence'",
        [ancienStyle],
      );
      await t.svc.settings.load();
      expect(t.svc.settings.get('apparence'), ancienStyle).toMatchObject({ style: 'verre', theme: 'clair' });
      expect((await section(A, 'apparence')).values, ancienStyle).toMatchObject({ style: 'verre', theme: 'clair' });
    }
    await t.svc.db.q(
      "UPDATE settings SET value = jsonb_set(value, '{values}', (value->'values') - 'style') WHERE key = 'section:apparence'",
    );
    await t.svc.settings.load();
    expect(t.svc.settings.get('apparence')).toMatchObject({ style: 'verre', theme: 'clair' });
  });

  it('fenêtres à l’essai : barre d’accent par défaut, liseré pour tous les comptes, valeur inconnue refusée', async () => {
    const reader = await login(t, await makeUser(t, 'fenetres_reader', 'ro'));
    expect((await reader.get('/api/auth/me')).json().appearance.fenetres).toBe('barre');
    const s = await section(A, 'apparence');
    expect(s.values.fenetres).toBe('barre');
    const lisere = await A.put('/api/settings/apparence', { ...s.values, fenetres: 'lisere' }, { 'if-match': s.etag });
    expect(lisere.statusCode, lisere.body).toBe(200);
    expect((await reader.get('/api/auth/me')).json().appearance.fenetres).toBe('lisere');
    const log = await t.svc.db.one<{ details: { before: { fenetres: string }; after: { fenetres: string } } }>(
      "SELECT details FROM audit_log WHERE action = 'settings.update' ORDER BY id DESC LIMIT 1",
    );
    expect(log!.details.before.fenetres).toBe('barre');
    expect(log!.details.after.fenetres).toBe('lisere');
    const apres = await section(A, 'apparence');
    // Version précédente : If-Match obligatoire et à jour.
    const perime = await A.put(
      '/api/settings/apparence',
      { ...apres.values, fenetres: 'barre' },
      { 'if-match': s.etag },
    );
    expect(perime.statusCode).toBe(412);
    const invalide = await A.put(
      '/api/settings/apparence',
      { ...apres.values, fenetres: 'hexagone' },
      { 'if-match': apres.etag },
    );
    expect(invalide.statusCode).toBe(422);
    const refus = await reader.put(
      '/api/settings/apparence',
      { ...apres.values, fenetres: 'barre' },
      { 'if-match': apres.etag },
    );
    expect(refus.statusCode).toBe(403);
    expect((await reader.get('/api/auth/me')).json().appearance.fenetres).toBe('lisere');
    // Un enregistrement sans le champ reste lisible : barre d'accent.
    await t.svc.db.q(
      "UPDATE settings SET value = jsonb_set(value, '{values}', (value->'values') - 'fenetres') WHERE key = 'section:apparence'",
    );
    await t.svc.settings.load();
    expect(t.svc.settings.get('apparence').fenetres).toBe('barre');
  });

  it('politique de sécurité : bornes non négociables, appliquée aux mots de passe', async () => {
    const s = await section(A, 'securite');
    expect(
      (await A.put('/api/settings/securite', { ...s.values, passwordMinLength: 8 }, { 'if-match': s.etag })).statusCode,
    ).toBe(422);
    expect(
      (await A.put('/api/settings/securite', { ...s.values, mfaRequired: false }, { 'if-match': s.etag })).statusCode,
    ).toBe(422);
    const ok = await A.put('/api/settings/securite', { ...s.values, passwordMinLength: 16 }, { 'if-match': s.etag });
    expect(ok.statusCode).toBe(200);
    expect((await A.get('/api/auth/me')).json().passwordMinLength).toBe(16);
    const r = await A.post('/api/account/password', { current: PASSWORD, next: 'Court-mais-12ch' });
    expect(r.statusCode).toBe(422);
    expect(r.json().error).toMatch(/16 caractères/);
  });

  it('permissions : lecture « parametres:lire », sécurité réservée à « parametres:administrer »', async () => {
    await t.svc.db.q(
      "INSERT INTO roles(id, name, permissions) VALUES ('r_param', 'Paramètres', '{parametres:lire,parametres:modifier}')",
    );
    const p = await login(t, await makeUser(t, 'param', 'r_param'));
    const s = await section(p, 'securite');
    expect(s.canWrite).toBe(false);
    expect((await p.put('/api/settings/securite', s.values, { 'if-match': s.etag })).statusCode).toBe(403);
    const n = await section(p, 'notifications');
    expect((await p.put('/api/settings/notifications', n.values, { 'if-match': n.etag })).statusCode).toBe(200);
    // Le cycle d'audit écrit dans le module audit : il faut aussi audit:modifier.
    const c = await section(p, 'cycle');
    expect(c.canWrite).toBe(false);
    expect((await p.put('/api/settings/cycle', c.values, { 'if-match': c.etag })).statusCode).toBe(403);
    const l = await login(t, await makeUser(t, 'lect', 'lecteur'));
    expect((await l.get('/api/settings')).statusCode).toBe(403);
  });

  it('identité de l’établissement (ADR 0105) : vide au départ, écriture avec conformite:modifier, FINESS contrôlé', async () => {
    const e = await section(A, 'etablissement');
    expect(e.values).toEqual({
      raisonSociale: '',
      finessJuridique: '',
      finessGeographique: '',
      arsRattachement: '',
      contactNom: '',
      contactFonction: '',
      contactTelephone: '',
      contactCourriel: '',
      secteurNis2: '',
    });
    expect(e.canWrite).toBe(true);
    const valeurs = {
      ...e.values,
      raisonSociale: 'Centre hospitalier fictif',
      finessJuridique: '2A0000001',
      finessGeographique: '990000002',
      arsRattachement: 'ARS fictive',
      contactNom: 'Personne fictive',
      contactCourriel: 'signalement@exemple.example',
      secteurNis2: 'Santé',
    };
    expect(
      (await A.put('/api/settings/etablissement', { ...valeurs, finessJuridique: '12345' }, { 'if-match': e.etag }))
        .statusCode,
    ).toBe(422);
    const r = await A.put('/api/settings/etablissement', valeurs, { 'if-match': e.etag });
    expect(r.statusCode, r.body).toBe(200);
    expect(t.svc.settings.get('etablissement').raisonSociale).toBe('Centre hospitalier fictif');
    // parametres:modifier ne suffit pas : la rubrique relève aussi du droit conformite (comme la catégorie d'entité NIS 2).
    const p = await login(t, await makeUser(t, 'param_etab', 'r_param'));
    const s = await section(p, 'etablissement');
    expect(s.canWrite).toBe(false);
    expect((await p.put('/api/settings/etablissement', s.values, { 'if-match': s.etag })).statusCode).toBe(403);
  });

  it('cycle d’audit : enregistré dans l’état de l’outil historique', async () => {
    const c = await section(A, 'cycle');
    const r = await A.put(
      '/api/settings/cycle',
      { ...c.values, years: [2026, 2027, 2028], nextYear: 2027, nextDate: '2027-03-15' },
      { 'if-match': c.etag },
    );
    expect(r.statusCode).toBe(200);
    const st = (await A.get('/api/suivi/etat')).json();
    expect(st.years).toEqual([2026, 2027, 2028]);
    expect(st.nextDate).toBe('2027-03-15');
  });

  it('logo : sans logo de l’organisation, le logo par défaut est servi (jamais 404)', async () => {
    await A.req('DELETE', '/api/settings/logo');
    for (const method of ['GET', 'HEAD'] as const) {
      const r = await t.app.inject({ method, url: '/api/settings/logo' });
      expect(r.statusCode, method).toBe(200);
      expect(r.headers['content-type']).toContain('image/svg+xml');
      expect(r.headers['x-logo']).toBe('defaut');
    }
    expect((await t.app.inject({ method: 'GET', url: '/api/settings/logo' })).body).toContain('<svg');
    expect((await section(A, 'general')).info.logo).toBe(false);
  });

  it('logo : PNG ou JPEG uniquement, servi publiquement', async () => {
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
    expect((await A.req('PUT', '/api/settings/logo', { body: Buffer.from('<svg/>') })).statusCode).toBe(422);
    expect((await A.req('PUT', '/api/settings/logo', { body: png })).statusCode).toBe(204);
    const r = await t.app.inject({ method: 'GET', url: '/api/settings/logo' });
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-type']).toBe('image/png');
    expect(r.headers['x-logo']).toBe('organisation');
    expect((await section(A, 'general')).info.logo).toBe(true);
  });
});
