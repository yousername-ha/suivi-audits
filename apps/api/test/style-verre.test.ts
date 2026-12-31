/* Style d'instance « Verre » (refonte verre, lot 1, décision du RSSI du 26/11/2026), devenu le style unique de l'application
   (décision du RSSI du 15/12/2026, ADR 0121) : transmis à tous les comptes par /api/auth/me ; un ancien style envoyé est
   relu comme « verre » ; section réservée à la permission d'écriture sur les paramètres. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, login, makeUser, type Agent, type TestApp } from './helpers.js';

let t: TestApp;
let A: Agent;
beforeAll(async () => {
  t = await createTestApp();
  A = await login(t, await makeUser(t, 'admin_verre', 'admin'));
});
afterAll(() => t.close());

const apparence = async () => {
  const r = await A.get('/api/settings/apparence');
  return { values: r.json().values as Record<string, unknown>, etag: r.headers.etag as string };
};

describe('style global « Verre »', () => {
  it('style par défaut, lu par tous les comptes ; un ancien style envoyé reste « verre »', async () => {
    const lecteur = await login(t, await makeUser(t, 'lecteur_verre', 'ro'));
    let s = await apparence();
    expect(s.values.style).toBe('verre');
    expect((await lecteur.get('/api/auth/me')).json().appearance.style).toBe('verre');
    for (const ancien of ['sage', 'clair']) {
      s = await apparence();
      const r = await A.put('/api/settings/apparence', { ...s.values, style: ancien }, { 'if-match': s.etag });
      expect(r.statusCode, r.body).toBe(200);
      expect((await lecteur.get('/api/auth/me')).json().appearance.style, ancien).toBe('verre');
      expect((await apparence()).values.style, ancien).toBe('verre');
    }
  });

  it('refusé sans la permission d’écriture ; une valeur voisine reste invalide', async () => {
    const lecteur = await login(t, await makeUser(t, 'lecteur_verre_2', 'ro'));
    const s = await apparence();
    const refus = await lecteur.put('/api/settings/apparence', { ...s.values, style: 'verre' }, { 'if-match': s.etag });
    expect(refus.statusCode).toBe(403);
    const invalide = await A.put('/api/settings/apparence', { ...s.values, style: 'glass' }, { 'if-match': s.etag });
    expect(invalide.statusCode).toBe(422);
    expect((await apparence()).values.style).toBe('verre');
  });
});
