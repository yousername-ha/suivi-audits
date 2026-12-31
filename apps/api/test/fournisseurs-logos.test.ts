/* Logo des fournisseurs (ADR 0119 ; demande du RSSI du 12/12/2026, migration 109) : droits (sans droit, lecteur,
   contributeur, administrateur), CSRF, fournisseur inconnu, formats reconnus par leur signature (PNG, JPEG ; SVG, GIF, texte
   et corps vide refusés), taille bornée (256 Ko), en-têtes de l'image, contraintes de la base, journal réduit au type et à la
   taille, logo d'un fournisseur retiré (liste, contrôle des relations, identifiant réattribué), remise à vide. Images
   minimales générées ici, aucune vraie marque. */
import zlib from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LOGO_OCTETS_MAX } from '@suivi/shared';
import { controleRelations } from '../src/controle-relations.js';
import { TABLES_TRAVAIL, tablesAVider } from '../src/remise-a-vide.js';
import { createTestApp, login, makeUser, type Agent, type TestApp } from './helpers.js';

/** Image PNG valide d'un pixel (couleur fictive), construite à la main. */
function pngMinimal(): Buffer {
  const bloc = (type: string, donnees: Buffer) => {
    const longueur = Buffer.alloc(4);
    longueur.writeUInt32BE(donnees.length);
    const corps = Buffer.concat([Buffer.from(type, 'ascii'), donnees]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(corps));
    return Buffer.concat([longueur, corps, crc]);
  };
  const entete = Buffer.alloc(13);
  entete.writeUInt32BE(1, 0);
  entete.writeUInt32BE(1, 4);
  entete.writeUInt8(8, 8); // profondeur
  entete.writeUInt8(2, 9); // couleurs RVB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloc('IHDR', entete),
    bloc('IDAT', zlib.deflateSync(Buffer.from([0, 0x33, 0x66, 0x99]))),
    bloc('IEND', Buffer.alloc(0)),
  ]);
}
/** Début de fichier JPEG suivi d'octets quelconques : seule la signature est contrôlée. */
const jpeg = () => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(60, 1)]);

let t: TestApp, admin: Agent, lecteur: Agent, contributeur: Agent, sansDroit: Agent;
let fournisseur: string, autre: string;
const url = (id: string) => `/api/suppliers/${id}/logo`;
const deposer = (a: Agent, id: string, corps: Buffer | string, headers?: Record<string, string>) =>
  a.req('PUT', url(id), { body: corps, headers });
const lignesAudit = async (action: string) =>
  (
    await t.svc.db.q<{ target: string; details: Record<string, unknown> }>(
      'SELECT target, details FROM audit_log WHERE action=$1 ORDER BY id',
      [action],
    )
  ).rows;

beforeAll(async () => {
  t = await createTestApp();
  admin = await login(t, await makeUser(t, 'logo_admin', 'admin'));
  lecteur = await login(t, await makeUser(t, 'logo_lecteur', 'ro'));
  contributeur = await login(t, await makeUser(t, 'logo_contributeur', 'rw'));
  // Rôle personnalisé sans aucun droit sur les fournisseurs.
  await t.svc.db.q(
    "INSERT INTO roles(id, name, permissions) VALUES ('r_logo_sans', 'Sans fournisseurs', '{pilotage:lire,audit:lire}')",
  );
  sansDroit = await login(t, await makeUser(t, 'logo_sans_droit', 'r_logo_sans'));
  fournisseur = (await admin.post('/api/suppliers', { name: 'Hébergeur au logo fictif' })).json().id;
  autre = (await admin.post('/api/suppliers', { name: 'Éditeur au logo fictif' })).json().id;
});
afterAll(() => t.close());

describe('lecture et dépôt', () => {
  it('aucun logo au départ : liste vide, image absente (404)', async () => {
    const l = await lecteur.get('/api/suppliers/logos');
    expect(l.statusCode, l.body).toBe(200);
    expect(l.json()).toEqual([]);
    expect((await lecteur.get(url(fournisseur))).statusCode).toBe(404);
  });
  it('refuse sans droit de lecture, et le dépôt comme le retrait au lecteur', async () => {
    for (const r of [
      await sansDroit.get('/api/suppliers/logos'),
      await sansDroit.get(url(fournisseur)),
      await deposer(sansDroit, fournisseur, pngMinimal()),
      await sansDroit.req('DELETE', url(fournisseur)),
      await deposer(lecteur, fournisseur, pngMinimal()),
      await lecteur.req('DELETE', url(fournisseur)),
    ])
      expect(r.statusCode, r.body).toBe(403);
  });
  it('exige le jeton CSRF et refuse un fournisseur absent du registre (404)', async () => {
    expect((await contributeur.req('PUT', url(fournisseur), { body: pngMinimal(), csrf: false })).statusCode).toBe(403);
    expect((await deposer(contributeur, 'SUP-999', pngMinimal())).statusCode).toBe(404);
    expect(await t.svc.db.one("SELECT 1 FROM fournisseurs_logos WHERE fournisseur_id='SUP-999'")).toBeFalsy();
  });
  it('refuse tout autre format que PNG ou JPEG (422), reconnu par la signature et non par le type annoncé', async () => {
    for (const corps of [
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      Buffer.from('GIF89a fictif'),
      Buffer.from([0x89, 0x50, 0x4e, 0x47]), // signature PNG tronquée
      Buffer.from('texte quelconque'),
    ]) {
      const r = await deposer(contributeur, fournisseur, corps);
      expect(r.statusCode, r.body).toBe(422);
      expect(r.json().error).toBe('Logo refusé : seules les images PNG et JPEG sont acceptées.');
    }
    // Corps JSON (pas un fichier) : refusé de même.
    expect((await contributeur.req('PUT', url(fournisseur), { json: { image: 'x' } })).statusCode).toBe(422);
    expect(await t.svc.db.one('SELECT 1 FROM fournisseurs_logos WHERE fournisseur_id=$1', [fournisseur])).toBeFalsy();
  });
  it('refuse un fichier de plus de 256 Ko (413), accepte 256 Ko tout juste', async () => {
    const trop = Buffer.concat([pngMinimal(), Buffer.alloc(LOGO_OCTETS_MAX)]);
    expect((await deposer(contributeur, fournisseur, trop)).statusCode).toBe(413);
    const juste = Buffer.concat([jpeg(), Buffer.alloc(LOGO_OCTETS_MAX - jpeg().length)]);
    expect(juste.length).toBe(256 * 1024);
    const r = await deposer(contributeur, autre, juste);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toMatchObject({ fournisseurId: autre, type: 'image/jpeg', taille: 262144, version: 1 });
  });
  it('dépose un PNG (contributeur) et le sert avec ses en-têtes', async () => {
    const png = pngMinimal();
    const r = await deposer(contributeur, fournisseur, png);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toMatchObject({ fournisseurId: fournisseur, type: 'image/png', taille: png.length, version: 1 });
    const img = await lecteur.get(url(fournisseur));
    expect(img.statusCode).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(img.headers['cache-control']).toBe('no-cache');
    expect(img.headers['content-security-policy']).toBe("default-src 'none'; sandbox");
    expect(img.headers['x-content-type-options']).toBe('nosniff');
    expect(img.rawPayload.equals(png)).toBe(true);
    const liste = (await lecteur.get('/api/suppliers/logos')).json();
    expect(liste.map((l: { fournisseurId: string }) => l.fournisseurId).sort()).toEqual([fournisseur, autre].sort());
    expect(liste.find((l: { fournisseurId: string }) => l.fournisseurId === fournisseur)).toMatchObject({
      type: 'image/png',
      taille: png.length,
      version: 1,
    });
  });
  it('remplace le logo : nouvelle version, nouveau type', async () => {
    const r = await deposer(contributeur, fournisseur, jpeg());
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toMatchObject({ type: 'image/jpeg', taille: jpeg().length, version: 2 });
    const img = await lecteur.get(url(fournisseur));
    expect(img.headers['content-type']).toBe('image/jpeg');
    expect(img.rawPayload.equals(jpeg())).toBe(true);
  });
  it('la base refuse aussi un contenu invalide (contraintes de la migration 109)', async () => {
    const inserer = (type: string, contenu: Buffer) =>
      t.svc.db.q(
        'INSERT INTO fournisseurs_logos(fournisseur_id, type_mime, contenu, mise_a_jour_par) VALUES ($1,$2,$3,$4)',
        ['SUP-TEST', type, contenu, 'test'],
      );
    await expect(inserer('image/svg+xml', Buffer.from('<svg/>'))).rejects.toThrow();
    await expect(inserer('image/png', jpeg())).rejects.toThrow();
    await expect(inserer('image/jpeg', pngMinimal())).rejects.toThrow();
    await expect(inserer('image/png', Buffer.alloc(0))).rejects.toThrow();
    await expect(inserer('image/png', Buffer.concat([pngMinimal(), Buffer.alloc(LOGO_OCTETS_MAX)]))).rejects.toThrow();
    expect(await t.svc.db.one("SELECT 1 FROM fournisseurs_logos WHERE fournisseur_id='SUP-TEST'")).toBeFalsy();
  });
  it('journalise le fournisseur, le type et la taille, jamais le contenu', async () => {
    expect(await lignesAudit('supplier.logo.created')).toEqual([
      { target: `legacy:suppliers:${autre}`, details: { type: 'image/jpeg', taille: 262144 } },
      { target: `legacy:suppliers:${fournisseur}`, details: { type: 'image/png', taille: pngMinimal().length } },
    ]);
    expect(await lignesAudit('supplier.logo.replaced')).toEqual([
      { target: `legacy:suppliers:${fournisseur}`, details: { type: 'image/jpeg', taille: jpeg().length } },
    ]);
    const tout = JSON.stringify(await t.svc.db.q("SELECT details FROM audit_log WHERE action LIKE 'supplier.logo.%'"));
    expect(tout).not.toContain(pngMinimal().toString('base64'));
    expect(tout).not.toContain('IHDR');
  });
});

describe('retrait', () => {
  it('exige le droit « supprimer » (le contributeur ne l’a pas) ; 404 sans logo', async () => {
    expect((await contributeur.req('DELETE', url(fournisseur))).statusCode).toBe(403);
    const r = await admin.req('DELETE', url(fournisseur));
    expect(r.statusCode, r.body).toBe(204);
    expect((await lecteur.get(url(fournisseur))).statusCode).toBe(404);
    expect((await admin.req('DELETE', url(fournisseur))).statusCode).toBe(404);
    expect(await lignesAudit('supplier.logo.deleted')).toEqual([
      { target: `legacy:suppliers:${fournisseur}`, details: { type: 'image/jpeg', taille: jpeg().length } },
    ]);
    // Déposé de nouveau ensuite : version 1.
    expect((await deposer(contributeur, fournisseur, pngMinimal())).json().version).toBe(1);
  });
});

describe('fournisseur retiré du registre', () => {
  it('logo absent de la liste, signalé par le contrôle des relations, effacé si l’identifiant est réattribué', async () => {
    await t.svc.db.tx(async (c) => {
      await c.query('SELECT 1 FROM app_state WHERE id=1 FOR UPDATE');
      const st = (await t.svc.legacy.recompose(c))!;
      const restants = (st.data.suppliers as { id: string }[]).filter((s) => s.id !== autre);
      await t.svc.legacy.nativeWrite(c, { ...st.data, suppliers: restants }, { username: 'test' } as never, st.version);
    }, 'test');
    const liste = (await lecteur.get('/api/suppliers/logos')).json() as { fournisseurId: string }[];
    expect(liste.map((l) => l.fournisseurId)).toEqual([fournisseur]);
    expect((await deposer(contributeur, autre, pngMinimal())).statusCode).toBe(404);
    const relations = await controleRelations(t.svc);
    expect(relations.ok).toBe(false);
    expect(relations.controles.flatMap((c) => c.anomalies)).toContain(`logo : fournisseur absent du registre ${autre}`);
    // Le dernier identifiant est réattribué au fournisseur suivant : le logo de l'ancien ne lui passe pas.
    const nouveau = await admin.post('/api/suppliers', { name: 'Nouveau fournisseur au logo fictif' });
    expect(nouveau.json().id).toBe(autre);
    expect((await lecteur.get(url(autre))).statusCode).toBe(404);
    expect(await lignesAudit('supplier.logo.orphan_deleted')).toEqual([
      { target: `legacy:suppliers:${autre}`, details: { type: 'image/jpeg', taille: 262144 } },
    ]);
    expect((await controleRelations(t.svc)).ok).toBe(true);
  });
  it('un logo orphelin se retire avec le droit « supprimer »', async () => {
    await t.svc.db.q(
      'INSERT INTO fournisseurs_logos(fournisseur_id, type_mime, contenu, mise_a_jour_par) VALUES ($1,$2,$3,$4)',
      ['SUP-ORPHELIN', 'image/png', pngMinimal(), 'test'],
    );
    const liste = (await lecteur.get('/api/suppliers/logos')).json() as { fournisseurId: string }[];
    expect(liste.map((l) => l.fournisseurId)).toEqual([fournisseur]);
    expect((await admin.req('DELETE', url('SUP-ORPHELIN'))).statusCode).toBe(204);
    expect(await t.svc.db.one("SELECT 1 FROM fournisseurs_logos WHERE fournisseur_id='SUP-ORPHELIN'")).toBeFalsy();
  });
});

describe('remise à vide', () => {
  it('classe la table avec les données de travail, effacée par les deux portées', () => {
    expect(TABLES_TRAVAIL).toContain('fournisseurs_logos');
    expect(tablesAVider('travail')).toContain('fournisseurs_logos');
    expect(tablesAVider('tout')).toContain('fournisseurs_logos');
  });
});
