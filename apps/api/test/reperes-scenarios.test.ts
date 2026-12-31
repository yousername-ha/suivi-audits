/* Repères enregistrés des scénarios EBIOS RM (ADR 0122, décision du RSSI du 23/12/2026, « Numéro enregistré ») : numéro
   attribué par le serveur dans la transaction de la fiche, par étude et par type, jamais réutilisé ni modifiable par le
   client ; renommage, homonymie, ajout, suppression, déplacement entre études, changement de périmètre, créations
   simultanées, absence de version supplémentaire, et reprise des études existantes par la migration 111 (ordre repris,
   rejouée sans effet). Données fictives. */
import { copyFileSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { LightMyRequestResponse } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '../src/db/db.js';
import { type Agent, createTestApp, login, makeUser, type TestApp } from './helpers.js';
import { createDatabase } from './pg.js';

let t: TestApp, a: Agent;
let P: string, autre: string;
const objets = (perimetre = P) => `/api/grc/${perimetre}/objects`;
const etag = (r: LightMyRequestResponse) => String(r.headers.etag);

async function creer(kind: string, name: string, data: Record<string, unknown>, perimetre = P) {
  const r = await a.post(objets(perimetre), { kind, name, data });
  expect(r.statusCode, r.body).toBe(200);
  return r.json() as { id: string; version: number; repere: number | null; data: Record<string, unknown> };
}
async function lire(id: string, perimetre = P) {
  const r = await a.get(`${objets(perimetre)}/${id}`);
  expect(r.statusCode, r.body).toBe(200);
  return r;
}
async function modifier(id: string, change: { name?: string; data?: Record<string, unknown> }) {
  const lu = await lire(id);
  const o = lu.json();
  const r = await a.put(
    `${objets()}/${id}`,
    { kind: o.kind, name: change.name ?? o.name, data: { ...o.data, ...change.data } },
    { 'if-match': etag(lu) },
  );
  expect(r.statusCode, r.body).toBe(200);
  return r.json() as { id: string; version: number; repere: number | null };
}
async function supprimer(id: string) {
  const lu = await lire(id);
  const r = await a.del(`${objets()}/${id}`, { 'if-match': etag(lu) });
  expect(r.statusCode, r.body).toBeLessThan(300);
}
/** Repères des scénarios opérationnels lus dans la vue d'étude, par nom. */
async function vue(etude: string, perimetre = P) {
  const r = await a.get(`/api/grc/${perimetre}/risk-studies/${etude}`);
  expect(r.statusCode, r.body).toBe(200);
  const tous = (
    r.json().ateliers as { objets: { id: string; kind: string; name: string; repere: number | null }[] }[]
  ).flatMap((x) => x.objets);
  return tous.filter((o) => o.kind === 'operational_scenario' || o.kind === 'strategic_scenario');
}

beforeAll(async () => {
  t = await createTestApp();
  a = await login(t, await makeUser(t, 'reperes_admin', 'admin'));
  P = (
    await a.post('/api/grc/smsis', { name: 'Périmètre des repères', scope: 'Recette', timezone: 'Europe/Paris' })
  ).json().id;
  autre = (
    await a.post('/api/grc/smsis', { name: 'Autre périmètre des repères', scope: 'Recette', timezone: 'Europe/Paris' })
  ).json().id;
});
afterAll(async () => t?.close());

describe('attribution par le serveur', () => {
  it('numérote à la création, par étude et par type, et expose le repère dans les lectures et la vue d’étude', async () => {
    const etude = await creer('risk_study', 'Étude fictive A', {});
    expect(etude.repere).toBeNull();
    const ref = 'object:' + etude.id;
    const strat = await creer('strategic_scenario', 'Stratégique fictif', { studyRef: ref });
    const op1 = await creer('operational_scenario', 'Zèbre fictif', { studyRef: ref });
    const op2 = await creer('operational_scenario', 'abri fictif', { studyRef: ref });
    // Suite propre à chaque type : le premier scénario opérationnel est S1 même après un scénario stratégique.
    expect([strat.repere, op1.repere, op2.repere]).toEqual([1, 1, 2]);
    expect((await lire(op2.id)).json().repere).toBe(2);
    const v = await vue(etude.id);
    expect(Object.fromEntries(v.map((o) => [o.name, o.repere]))).toEqual({
      'Stratégique fictif': 1,
      'Zèbre fictif': 1,
      'abri fictif': 2,
    });
    // Un objet d'un autre type de l'étude n'est pas numéroté.
    const ev = await creer('feared_event', 'Événement fictif', { studyRef: ref });
    expect(ev.repere).toBeNull();
  });

  it('renommage (rang alphabétique changé) et homonymie : chaque repère reste le même, sans version supplémentaire', async () => {
    const etude = await creer('risk_study', 'Étude fictive B', {});
    const ref = 'object:' + etude.id;
    const b = await creer('operational_scenario', 'Bravo fictif', { studyRef: ref });
    const c = await creer('operational_scenario', 'Charlie fictif', { studyRef: ref });
    const h1 = await creer('operational_scenario', 'Homonyme fictif', { studyRef: ref });
    const h2 = await creer('operational_scenario', 'Homonyme fictif', { studyRef: ref });
    expect([b.repere, c.repere, h1.repere, h2.repere]).toEqual([1, 2, 3, 4]);
    // « Charlie » passe en tête de l'ordre alphabétique.
    const renomme = await modifier(c.id, { name: 'AAA Charlie fictif' });
    expect(renomme.repere).toBe(2);
    expect(renomme.version).toBe(c.version + 1);
    const v = await vue(etude.id);
    expect(v.map((o) => [o.id, o.repere]).sort()).toEqual(
      [
        [b.id, 1],
        [c.id, 2],
        [h1.id, 3],
        [h2.id, 4],
      ].sort(),
    );
    // L'historique de la version porte le repère.
    const h = await a.get(`${objets()}/${c.id}/history`);
    expect(h.statusCode, h.body).toBe(200);
    expect(JSON.stringify(h.json())).toContain('"repere":2');
  });

  it('suppression (archivage) : le numéro n’est jamais réattribué, même au dernier', async () => {
    const etude = await creer('risk_study', 'Étude fictive C', {});
    const ref = 'object:' + etude.id;
    const s1 = await creer('operational_scenario', 'Un fictif', { studyRef: ref });
    const s2 = await creer('operational_scenario', 'Deux fictif', { studyRef: ref });
    await supprimer(s2.id);
    const s3 = await creer('operational_scenario', 'Trois fictif', { studyRef: ref });
    expect([s1.repere, s2.repere, s3.repere]).toEqual([1, 2, 3]);
    expect((await vue(etude.id)).map((o) => o.repere).sort()).toEqual([1, 3]);
    // L'objet archivé garde son repère.
    expect(
      (await t.svc.db.one<{ repere: number }>('SELECT repere FROM grc_objects WHERE id = $1', [s2.id]))!.repere,
    ).toBe(2);
  });

  it('rattachement tardif, déplacement, détachement et retour dans la même étude', async () => {
    const e1 = await creer('risk_study', 'Étude fictive D', {});
    const e2 = await creer('risk_study', 'Étude fictive E', {});
    const libre = await creer('operational_scenario', 'Sans étude fictif', {});
    expect(libre.repere).toBeNull();
    await creer('operational_scenario', 'Occupant fictif', { studyRef: 'object:' + e1.id });
    expect((await modifier(libre.id, { data: { studyRef: 'object:' + e1.id } })).repere).toBe(2);
    // Une simple modification ne renumérote pas.
    expect((await modifier(libre.id, { data: { description: 'Texte fictif' } })).repere).toBe(2);
    // Vers une autre étude : numéro suivant de cette étude.
    expect((await modifier(libre.id, { data: { studyRef: 'object:' + e2.id } })).repere).toBe(1);
    // Retour dans la première : numéro neuf, l'ancien (2) reste consommé.
    expect((await modifier(libre.id, { data: { studyRef: 'object:' + e1.id } })).repere).toBe(3);
    // Détaché, il garde son repère ; revenu dans la même étude, il le retrouve.
    expect((await modifier(libre.id, { data: { studyRef: null } })).repere).toBe(3);
    expect((await modifier(libre.id, { data: { studyRef: 'object:' + e1.id } })).repere).toBe(3);
    const n = await creer('operational_scenario', 'Nouveau fictif', { studyRef: 'object:' + e1.id });
    expect(n.repere).toBe(4);
  });

  it('changement de périmètre : chaque étude a sa suite, un scénario n’est pas lisible depuis un autre périmètre', async () => {
    const ici = await creer('risk_study', 'Étude fictive F', {});
    const la = await creer('risk_study', 'Étude fictive G', {}, autre);
    const s = await creer('operational_scenario', 'Ici fictif', { studyRef: 'object:' + ici.id });
    const s2 = await creer('operational_scenario', 'Là fictif', { studyRef: 'object:' + la.id }, autre);
    expect([s.repere, s2.repere]).toEqual([1, 1]);
    expect((await a.get(`${objets(autre)}/${s.id}`)).statusCode).toBe(404);
    // Une étude d'un autre périmètre est refusée comme rattachement ; aucun numéro n'est consommé.
    const r = await a.post(objets(), {
      kind: 'operational_scenario',
      name: 'Croisé fictif',
      data: { studyRef: 'object:' + la.id },
    });
    expect(r.statusCode).toBeGreaterThanOrEqual(400);
    expect((await creer('operational_scenario', 'Suivant fictif', { studyRef: 'object:' + la.id }, autre)).repere).toBe(
      2,
    );
  });

  it('le client ne peut ni imposer ni modifier le repère', async () => {
    const etude = await creer('risk_study', 'Étude fictive H', {});
    const ref = 'object:' + etude.id;
    const impose = await a.post(objets(), {
      kind: 'operational_scenario',
      name: 'Imposé fictif',
      data: { studyRef: ref },
      repere: 42,
    });
    expect(impose.statusCode).toBe(422);
    const s = await creer('operational_scenario', 'Normal fictif', { studyRef: ref, repere: 42 });
    expect(s.repere).toBe(1);
    const lu = await lire(s.id);
    const o = lu.json();
    const change = await a.put(
      `${objets()}/${s.id}`,
      { kind: o.kind, name: o.name, data: o.data, repere: 7 },
      { 'if-match': etag(lu) },
    );
    expect(change.statusCode).toBe(422);
    expect((await modifier(s.id, { data: { repere: 7 } })).repere).toBe(1);
    expect((await lire(s.id)).json().repere).toBe(1);
  });

  it('créations simultanées : numéros distincts et consécutifs', async () => {
    const etude = await creer('risk_study', 'Étude fictive I', {});
    const ref = 'object:' + etude.id;
    const reponses = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        a.post(objets(), { kind: 'operational_scenario', name: 'Simultané fictif ' + i, data: { studyRef: ref } }),
      ),
    );
    for (const r of reponses) expect(r.statusCode, r.body).toBe(200);
    expect(reponses.map((r) => r.json().repere as number).sort((x, y) => x - y)).toEqual(
      Array.from({ length: 12 }, (_, i) => i + 1),
    );
    expect(
      (await t.svc.db.one<{ dernier: number }>(
        "SELECT dernier FROM grc_reperes_etudes WHERE etude_id = $1 AND kind = 'operational_scenario'",
        [etude.id],
      ))!.dernier,
    ).toBe(12);
  });

  it('la base refuse un doublon et un repère sans étude', async () => {
    const etude = await creer('risk_study', 'Étude fictive J', {});
    const s = await creer('operational_scenario', 'Unique fictif', { studyRef: 'object:' + etude.id });
    const s2 = await creer('operational_scenario', 'Second fictif', { studyRef: 'object:' + etude.id });
    await expect(t.svc.db.q('UPDATE grc_objects SET repere = $1 WHERE id = $2', [s.repere, s2.id])).rejects.toThrow();
    await expect(t.svc.db.q('UPDATE grc_objects SET repere_etude_id = NULL WHERE id = $1', [s.id])).rejects.toThrow();
  });
});

describe('migration 111 : reprise des études existantes', () => {
  it('numérote dans l’ordre alphabétique affiché jusqu’ici, sans toucher aux versions, et se rejoue sans effet', async () => {
    const m = await createTestApp({}, { migrate: false, dbName: await createDatabase() });
    try {
      const avant = mkdtempSync(path.join(os.tmpdir(), 'm111-'));
      for (const f of readdirSync(MIGRATIONS_DIR).filter((f) => f < '111'))
        copyFileSync(path.join(MIGRATIONS_DIR, f), path.join(avant, f));
      await m.svc.db.migrate(avant);
      const q = (sql: string, params: unknown[] = []) => m.svc.db.q(sql, params);
      await q(
        "INSERT INTO business_policy_versions (version, definition, reason, created_by) VALUES (1, '{}', 'Fictif', 'fictif')",
      );
      const smsi = (await m.svc.db.one<{ id: string }>(
        "INSERT INTO grc_smsis (name, created_by, business_version) VALUES ('Périmètre fictif', 'fictif', 1) RETURNING id",
      ))!.id;
      const objet = async (kind: string, name: string, data: Record<string, unknown>, archived = false) =>
        (await m.svc.db.one<{ id: string }>(
          `INSERT INTO grc_objects (smsi_id, kind, module, name, data, archived, version, created_by, updated_by, updated_at)
           VALUES ($1, $2, 'pilotage', $3, $4, $5, 3, 'fictif', 'fictif', '2026-12-01T10:00:00Z') RETURNING id`,
          [smsi, kind, name, data, archived],
        ))!.id;
      const etude = await objet('risk_study', 'Étude existante fictive', {});
      const vide = await objet('risk_study', 'Étude sans scénario', {});
      const ref = 'object:' + etude;
      const noms = [
        'Zèbre fictif',
        'école fictive',
        'Abri fictif',
        'Éclair fictif',
        'abri fictif',
        'Homonyme',
        'Homonyme',
      ];
      const ids: string[] = [];
      for (const n of noms) ids.push(await objet('operational_scenario', n, { studyRef: ref }));
      const archive = await objet('operational_scenario', 'Archivé fictif', { studyRef: ref }, true);
      const strat = await objet('strategic_scenario', 'Stratégique fictif', { studyRef: ref });
      const orphelin = await objet('operational_scenario', 'Orphelin fictif', { studyRef: 'object:pas-un-uuid' });
      const sansEtude = await objet('operational_scenario', 'Sans étude fictif', {});

      expect(await m.svc.db.migrate()).toContain('111_reperes_scenarios_ebios.sql');

      const lus = (
        await q('SELECT id, name, repere, repere_etude_id, version, updated_at FROM grc_objects WHERE smsi_id = $1', [
          smsi,
        ])
      ).rows as { id: string; name: string; repere: number | null; repere_etude_id: string | null; version: number }[];
      const par = new Map(lus.map((r) => [r.id, r]));
      // Ordre attendu : celui de l'écran (localeCompare français), homonymes départagés par identifiant.
      const attendu = ids
        .map((id, i) => ({ id, nom: noms[i]! }))
        .sort((x, y) => x.nom.localeCompare(y.nom, 'fr') || (x.id < y.id ? -1 : 1));
      attendu.forEach((x, i) => {
        expect(par.get(x.id)!.repere, x.nom).toBe(i + 1);
        expect(par.get(x.id)!.repere_etude_id).toBe(etude);
      });
      expect(par.get(strat)!.repere).toBe(1);
      for (const id of [archive, orphelin, sansEtude, etude, vide]) expect(par.get(id)!.repere).toBeNull();
      // Ni version ni date de modification touchées : aucun faux conflit, aucun atelier « à revoir ».
      for (const r of lus) expect(r.version).toBe(3);
      expect(
        (
          await q('SELECT count(*)::int AS n FROM grc_objects WHERE smsi_id = $1 AND updated_at <> $2', [
            smsi,
            '2026-12-01T10:00:00Z',
          ])
        ).rows[0]?.n,
      ).toBe(0);
      const compteurs = (
        await q('SELECT kind, dernier FROM grc_reperes_etudes WHERE etude_id = $1 ORDER BY kind', [etude])
      ).rows;
      expect(compteurs).toEqual([
        { kind: 'operational_scenario', dernier: 7 },
        { kind: 'strategic_scenario', dernier: 1 },
      ]);

      // Rejouée telle quelle : aucun changement.
      const instantane = async () =>
        JSON.stringify([
          (await q('SELECT id, repere, repere_etude_id, version FROM grc_objects ORDER BY id')).rows,
          (await q('SELECT * FROM grc_reperes_etudes ORDER BY etude_id, kind')).rows,
        ]);
      const premier = await instantane();
      await q(readFileSync(path.join(MIGRATIONS_DIR, '111_reperes_scenarios_ebios.sql'), 'utf8'));
      expect(await instantane()).toBe(premier);

      // Après la reprise, une création passe par le compteur : numéro suivant, jamais un numéro repris.
      await q('UPDATE grc_reperes_etudes SET dernier = 9 WHERE etude_id = $1 AND kind = $2', [
        etude,
        'operational_scenario',
      ]);
      await q('UPDATE grc_objects SET archived = false WHERE id = $1', [archive]);
      await q(readFileSync(path.join(MIGRATIONS_DIR, '111_reperes_scenarios_ebios.sql'), 'utf8'));
      // Un scénario resté sans repère est numéroté après le compteur, jamais sur un numéro libre.
      expect(
        (await m.svc.db.one<{ repere: number }>('SELECT repere FROM grc_objects WHERE id = $1', [archive]))!.repere,
      ).toBe(10);
    } finally {
      await m.close();
    }
  });
});
