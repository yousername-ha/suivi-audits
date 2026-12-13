/* Contacts des fournisseurs (ADR 0120 ; demande du RSSI du 12/12/2026, migration 110) : droits (sans droit, lecteur,
   contributeur, administrateur), CSRF, fournisseur inconnu, validation (au moins un nom ou un e-mail, e-mail, téléphone,
   type), ordre, If-Match (428, 412), contraintes de la base, journal sans coordonnées, contacts d'un fournisseur retiré
   (contrôle des relations, identifiant réattribué), remise à vide. Personnes et coordonnées fictives. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { controleRelations } from '../src/controle-relations.js';
import { TABLES_TRAVAIL, tablesAVider } from '../src/remise-a-vide.js';
import { createTestApp, login, makeUser, type Agent, type TestApp } from './helpers.js';

let t: TestApp, admin: Agent, lecteur: Agent, contributeur: Agent, sansDroit: Agent;
let fournisseur: string, autre: string;
const url = (id: string, contact?: string) => `/api/suppliers/${id}/contacts${contact ? `/${contact}` : ''}`;
const camille = {
  type: 'securite',
  nom: 'Exemple',
  prenom: 'Camille',
  role: 'Responsable sécurité fictif',
  email: 'camille.exemple@example.org',
  telephone: '+33 1 00 00 00 00',
};
const lignesAudit = async (action: string) =>
  (
    await t.svc.db.q<{ target: string; details: Record<string, unknown> }>(
      'SELECT target, details FROM audit_log WHERE action=$1 ORDER BY id',
      [action],
    )
  ).rows;

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'contact_admin', 'admin'));
  lecteur = await login(t, await makeUser(t, 'contact_lecteur', 'ro'));
  contributeur = await login(t, await makeUser(t, 'contact_contributeur', 'rw'));
  await t.svc.db.q(
    "INSERT INTO roles(id, name, permissions) VALUES ('r_contact_sans', 'Sans fournisseurs', '{pilotage:lire,audit:lire}')",
  );
  sansDroit = await login(t, await makeUser(t, 'contact_sans_droit', 'r_contact_sans'));
  fournisseur = (await admin.post('/api/suppliers', { name: 'Hébergeur aux contacts fictifs' })).json().id;
  autre = (await admin.post('/api/suppliers', { name: 'Éditeur aux contacts fictifs' })).json().id;
});
afterAll(() => t.close());

let premier: { id: string; version: number };

describe('lecture et ajout', () => {
  it('aucun contact au départ ; fournisseur inconnu : 404', async () => {
    const r = await lecteur.get(url(fournisseur));
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toEqual([]);
    expect((await lecteur.get(url('SUP-999'))).statusCode).toBe(404);
  });
  it('refuse sans droit de lecture, et l’ajout au lecteur', async () => {
    expect((await sansDroit.get(url(fournisseur))).statusCode).toBe(403);
    expect((await sansDroit.post(url(fournisseur), camille)).statusCode).toBe(403);
    expect((await lecteur.post(url(fournisseur), camille)).statusCode).toBe(403);
  });
  it('exige le jeton CSRF ; refuse un fournisseur absent du registre (404)', async () => {
    expect((await contributeur.req('POST', url(fournisseur), { json: camille, csrf: false })).statusCode).toBe(403);
    expect((await contributeur.post(url('SUP-999'), camille)).statusCode).toBe(404);
  });
  it('refuse un contact invalide (422)', async () => {
    for (const corps of [
      { type: 'technique', prenom: 'Camille' },
      { ...camille, email: 'pas-une-adresse' },
      { ...camille, telephone: '01 00 poste 12' },
      { ...camille, type: 'juridique' },
      { ...camille, nom: 'x'.repeat(101) },
      { ...camille, notes: 'champ inconnu' },
    ]) {
      const r = await contributeur.post(url(fournisseur), corps);
      expect(r.statusCode, JSON.stringify(corps)).toBe(422);
    }
    expect((await lecteur.get(url(fournisseur))).json()).toEqual([]);
  });
  it('ajoute des contacts (contributeur), dans l’ordre de saisie, avec leur version', async () => {
    const r = await contributeur.post(url(fournisseur), camille);
    expect(r.statusCode, r.body).toBe(201);
    expect(r.headers.etag).toBe('"1"');
    expect(r.json()).toMatchObject({ ...camille, fournisseurId: fournisseur, ordre: 0, version: 1 });
    premier = r.json();
    const b = await contributeur.post(url(fournisseur), { type: 'technique', email: 'support@example.org' });
    expect(b.json()).toMatchObject({ nom: '', prenom: '', email: 'support@example.org', ordre: 1 });
    const liste = (await lecteur.get(url(fournisseur))).json() as { email: string; misAJourPar: string }[];
    expect(liste.map((c) => c.email)).toEqual(['camille.exemple@example.org', 'support@example.org']);
    expect(liste[0]!.misAJourPar).toBe('contact_contributeur');
    expect((await lecteur.get(url(autre))).json()).toEqual([]);
  });
});

describe('modification', () => {
  it('exige If-Match (428), refuse une version périmée (412)', async () => {
    expect((await contributeur.patch(url(fournisseur, premier.id), { role: 'Autre rôle' })).statusCode).toBe(428);
    const r = await contributeur.patch(url(fournisseur, premier.id), { role: 'Autre rôle' }, { 'if-match': '"7"' });
    expect(r.statusCode).toBe(412);
    expect(r.json().current).toMatchObject({ id: premier.id, version: 1 });
  });
  it('change les seuls champs envoyés ; version + 1', async () => {
    const r = await contributeur.patch(
      url(fournisseur, premier.id),
      { telephone: '01 00 00 00 01' },
      { 'if-match': '"1"' },
    );
    expect(r.statusCode, r.body).toBe(200);
    expect(r.headers.etag).toBe('"2"');
    expect(r.json()).toMatchObject({ ...camille, telephone: '01 00 00 00 01', version: 2 });
  });
  it('revalide le contact obtenu : ni nom ni e-mail refusé ; lecteur refusé ; contact d’un autre fournisseur : 404', async () => {
    const vide = await contributeur.patch(url(fournisseur, premier.id), { nom: '', email: '' }, { 'if-match': '"2"' });
    expect(vide.statusCode).toBe(422);
    expect((await lecteur.patch(url(fournisseur, premier.id), { nom: 'X' }, { 'if-match': '"2"' })).statusCode).toBe(
      403,
    );
    expect((await contributeur.patch(url(autre, premier.id), { nom: 'X' }, { 'if-match': '"2"' })).statusCode).toBe(
      404,
    );
    expect(
      (
        await contributeur.patch(
          url(fournisseur, '00000000-0000-4000-8000-000000000000'),
          { nom: 'X' },
          { 'if-match': '"1"' },
        )
      ).statusCode,
    ).toBe(404);
  });
});

describe('contraintes de la base (migration 110)', () => {
  it('refuse type, téléphone, longueurs et contact vide hors règles', async () => {
    const inserer = (v: Record<string, string>) =>
      t.svc.db.q(
        'INSERT INTO fournisseurs_contacts(fournisseur_id, type, nom, email, telephone, mise_a_jour_par) VALUES ($1,$2,$3,$4,$5,$6)',
        ['SUP-TEST', v.type ?? 'autre', v.nom ?? 'Exemple', v.email ?? '', v.telephone ?? '', 'test'],
      );
    await expect(inserer({ type: 'juridique' })).rejects.toThrow();
    await expect(inserer({ telephone: 'abc' })).rejects.toThrow();
    await expect(inserer({ nom: 'x'.repeat(101) })).rejects.toThrow();
    await expect(inserer({ nom: '', email: '' })).rejects.toThrow();
    await expect(inserer({ nom: 'Ex\u0001emple' })).rejects.toThrow();
    expect(await t.svc.db.one("SELECT 1 FROM fournisseurs_contacts WHERE fournisseur_id='SUP-TEST'")).toBeFalsy();
  });
});

describe('journal et retrait', () => {
  it('journalise l’identifiant et le type, jamais les coordonnées', async () => {
    expect(await lignesAudit('supplier.contact.created')).toHaveLength(2);
    expect((await lignesAudit('supplier.contact.updated'))[0]).toEqual({
      target: `legacy:suppliers:${fournisseur}`,
      details: { contact: premier.id, type: 'securite' },
    });
    const tout = JSON.stringify(
      await t.svc.db.q("SELECT details FROM audit_log WHERE action LIKE 'supplier.contact.%'"),
    );
    for (const secret of ['Camille', 'Exemple', 'example.org', '00 00']) expect(tout).not.toContain(secret);
  });
  it('exige le droit « supprimer » et If-Match ; 404 ensuite', async () => {
    expect((await contributeur.del(url(fournisseur, premier.id), { 'if-match': '"2"' })).statusCode).toBe(403);
    expect((await admin.del(url(fournisseur, premier.id))).statusCode).toBe(428);
    expect((await admin.del(url(fournisseur, premier.id), { 'if-match': '"1"' })).statusCode).toBe(412);
    const r = await admin.del(url(fournisseur, premier.id), { 'if-match': '"2"' });
    expect(r.statusCode, r.body).toBe(204);
    expect((await admin.del(url(fournisseur, premier.id), { 'if-match': '"2"' })).statusCode).toBe(404);
    expect((await lecteur.get(url(fournisseur))).json()).toHaveLength(1);
    expect(await lignesAudit('supplier.contact.deleted')).toEqual([
      { target: `legacy:suppliers:${fournisseur}`, details: { contact: premier.id, type: 'securite' } },
    ]);
  });
});

describe('fournisseur retiré du registre', () => {
  it('contacts signalés par le contrôle des relations, effacés si l’identifiant est réattribué', async () => {
    await contributeur.post(url(autre), { ...camille, type: 'commercial' });
    await contributeur.post(url(autre), { type: 'facturation', email: 'factures@example.org' });
    await t.svc.db.tx(async (c) => {
      await c.query('SELECT 1 FROM app_state WHERE id=1 FOR UPDATE');
      const st = (await t.svc.legacy.recompose(c))!;
      const restants = (st.data.suppliers as { id: string }[]).filter((s) => s.id !== autre);
      await t.svc.legacy.nativeWrite(c, { ...st.data, suppliers: restants }, { username: 'test' } as never, st.version);
    }, 'test');
    expect((await lecteur.get(url(autre))).statusCode).toBe(404);
    expect((await contributeur.post(url(autre), camille)).statusCode).toBe(404);
    const relations = await controleRelations(t.svc);
    expect(relations.ok).toBe(false);
    expect(relations.controles.flatMap((c) => c.anomalies)).toContain(
      `contacts : fournisseur absent du registre ${autre} (2 contact(s))`,
    );
    const nouveau = await admin.post('/api/suppliers', { name: 'Nouveau fournisseur fictif' });
    expect(nouveau.json().id).toBe(autre);
    expect((await lecteur.get(url(autre))).json()).toEqual([]);
    expect(await lignesAudit('supplier.contact.orphans_deleted')).toEqual([
      { target: `legacy:suppliers:${autre}`, details: { contacts: 2 } },
    ]);
    expect((await controleRelations(t.svc)).ok).toBe(true);
  });
});

describe('remise à vide', () => {
  it('classe la table avec les données de travail, effacée par les deux portées', () => {
    expect(TABLES_TRAVAIL).toContain('fournisseurs_contacts');
    expect(tablesAVider('travail')).toContain('fournisseurs_contacts');
    expect(tablesAVider('tout')).toContain('fournisseurs_contacts');
  });
});
