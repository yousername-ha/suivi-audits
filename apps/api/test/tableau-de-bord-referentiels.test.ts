/* Carte « Référentiels activés » du tableau de bord (critique « Verre » du 08/12/2026, F18) : elle lit aussi les
   référentiels rattachés depuis la Bibliothèque (ADR 0082), appliqués et actifs, avec le nom de la copie du périmètre,
   l'édition rattachée et le nombre d'exigences de la copie ; un référentiel en préparation ou désactivé n'y figure pas.
   Données fictives : aucun texte normatif. */
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { FrameworkDefinition } from '@suivi/shared';
import { createTestApp, login, makeUser, type Agent, type TestApp } from './helpers.js';

let t: TestApp, a: Agent, smsi: string, fw: string;
const definition: FrameworkDefinition = {
  name: 'Référentiel TDB-FICTIF',
  identifier: 'TDB-FICTIF',
  source: {
    organisation: 'Organisation fictive',
    document: 'Document de recette',
    url: 'https://example.invalid/recette',
    version: '1',
    date: '2026-12-08',
    license: 'Données fictives de test',
    verifiedAt: '',
    normative: false,
    status: 'organisation',
  },
  domains: [{ id: 'gouvernance', label: 'Gouvernance' }],
  requirements: ['R1', 'R2', 'R3'].map((id) => ({
    id,
    domain: 'gouvernance',
    title: `Exigence ${id}`,
    description: 'Fictif',
    applicability: 'Tout',
    measureRefs: [],
  })),
};
interface Carte {
  id: string;
  name: string;
  version: number;
  requirements: number;
}
const carte = async () => {
  const r = await a.get(`/api/grc/${smsi}/dashboard`);
  expect(r.statusCode, r.body).toBe(200);
  return (r.json().sections.frameworks as Carte[]).find((f) => f.id === fw);
};

beforeAll(async () => {
  t = await createTestApp();
  a = await login(t, await makeUser(t, 'tdb_referentiels', 'admin'));
  smsi = (
    await a.post('/api/grc/smsis', { name: 'Périmètre fictif', scope: 'Recette', timezone: 'Europe/Paris' })
  ).json().id;
  const p = await a.post('/api/library/frameworks/preview', { id: null, definition });
  expect(p.statusCode, p.body).toBe(200);
  const r = await a.post(
    '/api/library/frameworks/publish',
    {
      id: null,
      definition,
      previewId: p.json().previewId,
      reason: 'Publication fictive de recette',
      confirm: 'PUBLIER',
    },
    { 'if-match': '"0"' },
  );
  expect(r.statusCode, r.body).toBe(200);
  fw = r.json().id;
  const att = await a.put(`/api/grc/${smsi}/framework-attachments/${fw}`, { version: 1, confirm: 'RATTACHER' });
  expect(att.statusCode, att.body).toBe(200);
});
afterAll(async () => t.close());

it('un référentiel rattaché mais en préparation n’est pas compté comme activé', async () => {
  expect(await carte()).toBeUndefined();
});

it('appliqué et actif : la carte le montre, avec le nom de la copie, l’édition rattachée et ses exigences', async () => {
  const r = await a.put(`/api/grc/${smsi}/framework-attachments/${fw}/statut`, {
    statut: 'applique',
    confirm: 'APPLIQUER',
  });
  expect(r.statusCode, r.body).toBe(200);
  const copie = (await a.get(`/api/grc/${smsi}/framework-copies/${fw}`)).json() as { definition: { name: string } };
  expect(await carte()).toEqual({ id: fw, name: copie.definition.name, version: 1, requirements: 3 });
});

it('désactivé : il quitte la carte ; réactivé : il revient', async () => {
  const off = await a.put(`/api/grc/${smsi}/framework-attachments/${fw}/activation`, { enabled: false });
  expect(off.statusCode, off.body).toBe(200);
  expect(await carte()).toBeUndefined();
  await a.put(`/api/grc/${smsi}/framework-attachments/${fw}/activation`, { enabled: true });
  expect((await carte())?.requirements).toBe(3);
});
