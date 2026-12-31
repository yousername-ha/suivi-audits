/* Instance de test (ADR 0065, addendum du 15/12/2026) : « Charger les données de test » et « Tout effacer », réservées à une
   recette locale (adresse « localhost » ET double authentification désactivée) et au droit `administration:administrer`.
   Hors recette locale : état inactif et 404 sans rien toucher ; en recette locale : refus sans droit, sans jeton CSRF,
   phrase inexacte ; chargement des rubriques ; refus d'un second chargement (409) ; « Tout effacer » rend une base neuve
   (réglages compris) avec le compte recette / recette connectable, et le chargement redevient possible. Données fictives. */
import { afterAll, describe, expect, it } from 'vitest';
import { installerRecetteLocale } from '../src/recette-locale.js';
import { Agent, createTestApp, login, makeUser, type TestApp } from './helpers.js';

const E = '/api/admin/instance-de-test';
const apps: TestApp[] = [];
afterAll(async () => {
  for (const t of apps) await t.close();
});
const compter = async (t: TestApp, table: string) =>
  Number((await t.svc.db.one<{ n: string }>(`SELECT count(*)::text AS n FROM ${table}`))!.n);
const audits = async (t: TestApp, action: string) =>
  (await t.svc.db.q('SELECT 1 FROM audit_log WHERE action = $1', [action])).rowCount ?? 0;
async function recette(t: TestApp) {
  const a = new Agent(t);
  const r = await a.post('/api/auth/login', { username: 'recette', password: 'recette' });
  expect(r.statusCode, r.body).toBe(200);
  expect((await a.me()).stage).toBe('ok');
  t.svc.limits.loginByIp.reset();
  t.svc.limits.loginByUser.reset();
  return a;
}

describe('instance de test hors recette locale', () => {
  it('état inactif ; chargement et effacement répondent 404 sans rien toucher', async () => {
    const t = await createTestApp();
    apps.push(t);
    const admin = await login(t, await makeUser(t, 'idt_admin', 'admin'));
    const etat = await admin.get(E);
    expect(etat.statusCode, etat.body).toBe(200);
    expect(etat.json()).toMatchObject({ active: false, compte: 'recette', phrase: 'TOUT EFFACER' });
    const charger = await admin.post(`${E}/donnees`);
    expect(charger.statusCode).toBe(404);
    expect(charger.json().reason).toBe('recette_locale_inactive');
    expect((await admin.post(`${E}/effacement`, { confirm: 'TOUT EFFACER' })).statusCode).toBe(404);
    expect(await compter(t, 'users')).toBe(1);
    expect(await compter(t, 'vulnerabilites_machines')).toBe(0);
    expect(await audits(t, 'remise_a_vide.executee')).toBe(0);
  });
});

describe('instance de test en recette locale', () => {
  it(
    'réservée aux administrateurs ; charge les rubriques, refuse un second chargement, tout efface puis recharge',
    { timeout: 600_000 },
    async () => {
      const t = await createTestApp({ PUBLIC_URL: 'https://localhost', MFA_REQUIRED: 'false' });
      apps.push(t);
      await installerRecetteLocale(t.svc, t.app);
      const lecteur = await login(t, await makeUser(t, 'idt_lecteur', 'ro'));
      let a = await recette(t);

      // Droits, CSRF, phrase.
      expect((await a.get(E)).json()).toMatchObject({ active: true, compte: 'recette', phrase: 'TOUT EFFACER' });
      expect((await lecteur.get(E)).statusCode).toBe(403);
      expect((await lecteur.post(`${E}/donnees`)).statusCode).toBe(403);
      expect((await lecteur.post(`${E}/effacement`, { confirm: 'TOUT EFFACER' })).statusCode).toBe(403);
      expect((await a.req('POST', `${E}/donnees`, { json: {}, csrf: false })).statusCode).toBe(403);
      expect(
        (await a.req('POST', `${E}/effacement`, { json: { confirm: 'TOUT EFFACER' }, csrf: false })).statusCode,
      ).toBe(403);
      const phrase = await a.post(`${E}/effacement`, { confirm: 'VIDER LES DONNÉES' });
      expect(phrase.statusCode).toBe(422);
      expect(phrase.json().reason).toBe('phrase');
      expect(await compter(t, 'users')).toBe(2);

      // Chargement : rubriques remplies, y compris celles complétées le 15/12/2026.
      const charge = await a.post(`${E}/donnees`);
      expect(charge.statusCode, charge.body).toBe(200);
      const rubriques = Object.fromEntries(
        (charge.json().rubriques as { rubrique: string; nombre: number }[]).map((r) => [r.rubrique, r.nombre]),
      );
      for (const r of [
        'Machines (Tenable fictif)',
        'Failles détectées',
        'Groupes de machines',
        'Produits surveillés',
        'Hôtes exposés (Silène fictif)',
        'Imports de l’Active Directory',
        'Instantanés des tendances',
        'Contacts des fournisseurs',
        'Décisions « Qui décide quoi »',
        'Documents et liens',
      ])
        expect(rubriques[r], r).toBeGreaterThan(0);
      for (const table of [
        'vulnerabilites_machines',
        'vulnerabilites_groupes',
        'vulnerabilites_groupe_machines',
        'vulnerabilites_produits',
        'vulnerabilites_produits_machines',
        'vulnerabilites_silene_hotes',
        'vulnerabilites_silene_constats',
        'vulnerabilites_ad_imports',
        'vulnerabilites_instantanes_mesures',
        'fournisseurs_contacts',
        'responsabilites_raci',
        'documents',
        'links',
      ])
        expect(await compter(t, table), table).toBeGreaterThan(0);
      expect(await audits(t, 'instance_de_test.donnees_chargees')).toBe(1);

      // Second chargement : refusé, l'écran propose « Tout effacer ».
      const second = await a.post(`${E}/donnees`);
      expect(second.statusCode).toBe(409);
      expect(second.json().reason).toBe('non_vide');

      // Réglages modifiés avant l'effacement : ils reviennent à l'état d'une installation neuve.
      await t.svc.db.q("UPDATE module_activation SET disabled = '{assistant}', version = version + 1");
      await t.svc.db.q('UPDATE backup_policy SET enabled = true, retention_days = 7');

      // Tout effacer : base neuve, session détruite, compte recette / recette recréé.
      const efface = await a.post(`${E}/effacement`, { confirm: 'TOUT EFFACER' });
      expect(efface.statusCode, efface.body).toBe(200);
      expect(efface.json()).toMatchObject({ compte: 'recette' });
      expect((await a.me()).stage).toBe('anon');
      expect((await t.svc.db.q<{ username: string }>('SELECT username FROM users')).rows).toEqual([
        { username: 'recette' },
      ]);
      for (const table of [
        'vulnerabilites_machines',
        'vulnerabilites_groupes',
        'vulnerabilites_produits',
        'vulnerabilites_silene_hotes',
        'fournisseurs_contacts',
        'documents',
        'links',
        'integrations',
        'groups',
      ])
        expect(await compter(t, table), table).toBe(0);
      expect((await t.svc.db.one<{ disabled: string[] }>('SELECT disabled FROM module_activation'))!.disabled).toEqual(
        [],
      );
      expect(await t.svc.db.one('SELECT enabled, retention_days FROM backup_policy')).toEqual({
        enabled: false,
        retention_days: 90,
      });
      expect(await t.svc.auth.adminExists()).toBe(true);
      expect(
        (await t.svc.db.q("SELECT 1 FROM audit_log WHERE action = 'remise_a_vide.executee' AND target = 'tout'"))
          .rowCount,
      ).toBe(1);
      expect(await audits(t, 'instance_de_test.effacee')).toBe(1);

      // Reconnexion avec recette / recette, sans changement imposé, puis rechargement possible.
      a = await recette(t);
      expect((await a.get(E)).json().active).toBe(true);
      const recharge = await a.post(`${E}/donnees`);
      expect(recharge.statusCode, recharge.body).toBe(200);
      expect(await compter(t, 'vulnerabilites_groupes')).toBeGreaterThan(0);
    },
  );
});
